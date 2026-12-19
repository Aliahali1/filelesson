/* =========================================================
   التخزين والمزامنة
   - معرّف فريد لكل طالبة (جهاز) ولكل جلسة؛ الاسم ليس مفتاحاً.
   - كل سجل يحمل معرف حدث ومفتاح سجل؛ الخادم يحدّث بدل أن يكرر.
   - التخزين المحلي وسيلة مؤقتة للاستعادة فقط، والحفظ المركزي هو المرجع.
   - لا يُعدّ السجل محفوظاً إلا بعد تأكيد الخادم.
   ========================================================= */
window.Store = (function () {
  const CFG = window.APP_CONFIG;
  const LS_ACTIVE = "fl_active_session";
  const LS_UID = "fl_student_uid";
  const LS_LOCALDB = "fl_local_db";      // يُستخدم فقط في الوضع المحلي (دون خادم)

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  function code(n = 8) {
    const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    return [...crypto.getRandomValues(new Uint8Array(n))].map(x => A[x % A.length]).join("");
  }
  async function sha256(s) {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  const now = () => new Date().toISOString();
  const online = () => !!CFG.BACKEND_URL;

  let state = null, outbox = [], syncing = false, listeners = [];
  const keyState = id => `fl_state_${id}`;
  const keyOut = id => `fl_outbox_${id}`;

  function studentUid() {
    let u = localStorage.getItem(LS_UID);
    if (!u) { u = "stu-" + uuid(); localStorage.setItem(LS_UID, u); }
    return u;
  }

  function newSession(name, cls) {
    const id = "ses-" + uuid();
    state = {
      v: 1, sessionId: id, studentUid: studentUid(), resumeCode: code(8),
      name, cls, startedAt: now(), lastSeen: now(), stage: "prefs",
      prefs: null, pre: null, post: null, survey: null, cert: null,
      primaryPath: null, extraPaths: [], outcomes: {}, misconceptions: [],
      xp: 0, badges: [], challenge: { attempts: [], passed: false, best: null },
      activeMs: 0, lastCompletedStage: "welcome"
    };
    window.CONTENT.OUTCOMES.forEach(o => {
      state.outcomes[o.id] = { status: "not_started", exposed: [], completed: [], first: null, retry: null, needsReview: false, support: [] };
    });
    outbox = [];
    localStorage.setItem(LS_ACTIVE, id);
    persist();
    return state;
  }

  function persist() {
    if (!state) return;
    state.lastSeen = now();
    try {
      localStorage.setItem(keyState(state.sessionId), JSON.stringify(state));
      localStorage.setItem(keyOut(state.sessionId), JSON.stringify(outbox));
    } catch (e) { console.warn("persist failed", e); }
  }

  function loadActive() {
    const id = localStorage.getItem(LS_ACTIVE);
    if (!id) return null;
    try {
      const s = JSON.parse(localStorage.getItem(keyState(id)) || "null");
      if (!s) return null;
      state = s;
      outbox = JSON.parse(localStorage.getItem(keyOut(id)) || "[]");
      return state;
    } catch (e) { return null; }
  }
  function peekActive() {
    const id = localStorage.getItem(LS_ACTIVE);
    if (!id) return null;
    try { return JSON.parse(localStorage.getItem(keyState(id)) || "null"); } catch (e) { return null; }
  }
  function endActive() { localStorage.removeItem(LS_ACTIVE); }

  /* إضافة سجل إلى صندوق الإرسال
     sheet: اسم الورقة، key: مفتاح السجل الفريد (للتحديث بدل التكرار) */
  function record(sheet, key, data) {
    if (!state) return;
    const rec = { eventId: uuid(), sheet, key: key || null, at: now(), data: Object.assign({ session_id: state.sessionId, student_uid: state.studentUid }, data) };
    // إذا كان هناك سجل غير مُرسل بالمفتاح نفسه نستبدله (يبقى الأحدث فقط)
    if (rec.key) outbox = outbox.filter(r => !(r.sheet === sheet && r.key === rec.key));
    outbox.push(rec);
    persist();
    emit();
    scheduleSync(300);
  }

  /* لقطة الجلسة في Student_Data تسمح بالاستعادة من جهاز آخر برمز الجلسة */
  async function snapshot() {
    if (!state) return;
    const h = await sha256(state.resumeCode + "|" + state.sessionId.slice(-6));
    const slim = Object.assign({}, state); delete slim.resumeCode;
    record("Student_Data", state.sessionId, {
      student_name: state.name, class_name: state.cls, started_at: state.startedAt, last_seen: now(),
      stage: state.stage, last_completed_stage: state.lastCompletedStage, primary_path: state.primaryPath || "",
      active_minutes: Math.round(state.activeMs / 60000 * 10) / 10, completed_at: state.cert ? state.cert.issuedAt : "",
      resume_hash: h, resume_tag: state.sessionId.slice(-6), app_version: CFG.APP_VERSION, state_json: JSON.stringify(slim)
    });
  }

  let syncTimer = null;
  function scheduleSync(ms) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, ms); }

  async function sync() {
    if (!state || syncing || !outbox.length) { emit(); return; }
    if (!online()) { localArchive(); emit(); return; }
    if (!navigator.onLine) { emit("offline"); return; }
    syncing = true; emit("syncing");
    const batch = outbox.slice(0, 40);
    try {
      const res = await fetch(CFG.BACKEND_URL, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "save", records: batch.map(r => ({ eventId: r.eventId, sheet: r.sheet, key: r.key, at: r.at, data: r.data })) })
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || "save failed");
      const saved = new Set(j.saved || []);
      outbox = outbox.filter(r => !saved.has(r.eventId));
      lastOk = now();
      persist();
      syncing = false; emit("ok");
      if (outbox.length) scheduleSync(500);
    } catch (e) {
      syncing = false; lastErr = String(e.message || e); emit("error");
      scheduleSync(CFG.SYNC_INTERVAL_MS);
    }
  }
  let lastOk = null, lastErr = null;

  /* الوضع المحلي: أرشيف على الجهاز نفسه لتجربة لوحة المعلمة (ليس بديلاً للحفظ المركزي) */
  function localArchive() {
    if (online() || !outbox.length) return;
    let db = {};
    try { db = JSON.parse(localStorage.getItem(LS_LOCALDB) || "{}"); } catch (e) { db = {}; }
    outbox.forEach(r => {
      db[r.sheet] = db[r.sheet] || {};
      const k = r.key || r.eventId;
      db[r.sheet][k] = Object.assign({ record_key: k, event_id: r.eventId, saved_at: r.at }, r.data);
    });
    localStorage.setItem(LS_LOCALDB, JSON.stringify(db));
    outbox = []; persist();
  }

  function status() {
    if (!online()) return { mode: "local", pending: outbox.length, text: "وضع محلي للتجربة: البيانات محفوظة على هذا الجهاز فقط" };
    if (!navigator.onLine) return { mode: "offline", pending: outbox.length, text: `لا يوجد اتصال. ${outbox.length} سجل بانتظار الإرسال وسيُرسل تلقائياً عند عودة الاتصال` };
    if (syncing) return { mode: "syncing", pending: outbox.length, text: "جارٍ الحفظ في السجل المركزي…" };
    if (lastErr && outbox.length) return { mode: "error", pending: outbox.length, text: `تعذّر الحفظ مؤقتاً، ستُعاد المحاولة تلقائياً (${outbox.length} سجل)` };
    if (outbox.length) return { mode: "pending", pending: outbox.length, text: `${outbox.length} سجل بانتظار الإرسال` };
    return { mode: "ok", pending: 0, text: lastOk ? "كل إجاباتك محفوظة في السجل المركزي ✓" : "متصل بالسجل المركزي" };
  }
  function onChange(fn) { listeners.push(fn); }
  function emit() { const s = status(); listeners.forEach(f => { try { f(s); } catch (e) {} }); }

  window.addEventListener("online", () => { emit(); scheduleSync(200); });
  window.addEventListener("offline", () => emit());
  setInterval(() => { if (outbox.length) sync(); }, CFG.SYNC_INTERVAL_MS);

  /* استعادة الجلسة من الخادم برمز الجلسة (من جهاز آخر) */
  async function resumeRemote(codeStr, tag) {
    if (!online()) throw new Error("الاستعادة من جهاز آخر تتطلب ربط الموقع بالسجل المركزي.");
    const c = String(codeStr || "").trim().toUpperCase(), t = String(tag || "").trim().toLowerCase();
    const h = await sha256(c + "|" + t);
    const res = await fetch(CFG.BACKEND_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "resume", resume_hash: h, resume_tag: t }) });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || "تعذّرت الاستعادة");
    const s = JSON.parse(j.state_json);
    s.resumeCode = c;
    state = s; outbox = [];
    localStorage.setItem(LS_ACTIVE, s.sessionId);
    persist();
    return state;
  }

  /* عدّاد الوقت الفعلي (يتوقف عند إخفاء الصفحة) */
  let tick = Date.now();
  setInterval(() => {
    const t = Date.now();
    if (state && document.visibilityState === "visible" && state.stage !== "report") { state.activeMs += Math.min(t - tick, 15000); }
    tick = t;
  }, 5000);
  document.addEventListener("visibilitychange", () => { tick = Date.now(); if (state) persist(); });

  return {
    get state() { return state; }, newSession, loadActive, peekActive, endActive, persist, record, snapshot, sync, status, onChange,
    resumeRemote, uuid, now, online, LS_LOCALDB, outboxSize: () => outbox.length
  };
})();
