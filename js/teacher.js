/* =========================================================
   لوحة المعلمة: مؤشرات، رسوم، مقارنة وصفية للمسارات، تصدير Excel
   البيانات تُجلب من الخادم بعد التحقق من رمز المعلمة على الخادم نفسه.
   ========================================================= */
(function () {
  const C = window.CONTENT, CFG = window.APP_CONFIG;
  const root = document.getElementById("tapp");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SHEETS = ["Student_Data", "Learning_Preferences", "Pre_Assessment", "Learning_Progress", "Formative_Assessment", "Practical_Challenge", "Post_Assessment", "Learning_Impact", "Satisfaction_Survey", "Certificates"];
  const PCOL = { visual: "#2bb5c8", auditory: "#e3ae4f", readwrite: "#7f9e8a", kinesthetic: "#ee7f55" };
  let RAW = null, SOURCE = "", FILTER = "all";
  const STAGE_AR = { prefs: "التفضيلات", pre: "القبلي", map: "الخريطة", station: "المحطات", challenge: "التحدي", post: "البعدي", survey: "الرضا", report: "أكملت" };

  /* ---------------- الدخول ---------------- */
  function login() {
    root.innerHTML = `<section class="panel login"><h2 class="h-ic">${Icons.icon("lock", 40)} دخول المعلمة</h2>
      ${CFG.BACKEND_URL ? `<p class="small muted">يُتحقق من الرمز على خادم Google، ولا يُحفظ في هذه الصفحة.</p>
      <label class="f" for="pin">رمز المعلمة</label><input id="pin" type="password" autocomplete="current-password" inputmode="numeric">
      <div class="err" id="lErr"></div><button class="btn gold" id="lBtn">دخول</button>` : `<p class="notice small">الموقع غير مربوط بعد بجدول Google (BACKEND_URL فارغ في js/config.js). يمكنك عرض بيانات التجارب المحفوظة على هذا الجهاز فقط.</p>
      <button class="btn sage" id="localBtn">عرض بيانات هذا الجهاز</button>`}
      <hr style="margin:20px 0;border:0;border-top:1px solid #eee"><p class="small">لتجربة شكل اللوحة قبل مشاركة الطالبات:</p>
      <button class="btn ghost sm" id="demoBtn">عرض بيانات توضيحية مصطنعة</button><p class="small muted">البيانات التوضيحية مولّدة عشوائياً، ليست بيانات طالبات، ولا تُحفظ في أي مكان.</p></section>`;
    const lb = document.getElementById("lBtn");
    if (lb) {
      const go = async () => {
        const pin = document.getElementById("pin").value.trim(), err = document.getElementById("lErr");
        if (!pin) { err.textContent = "اكتبي الرمز."; return; }
        lb.disabled = true; err.textContent = "جارٍ التحقق…";
        try {
          const r = await fetch(CFG.BACKEND_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "teacher", pin }) });
          const j = await r.json();
          if (!j.ok) throw new Error(j.error || "رمز غير صحيح");
          RAW = j.sheets; SOURCE = "server"; dashboard();
        } catch (e) { err.textContent = e.message; lb.disabled = false; }
      };
      lb.onclick = go; document.getElementById("pin").onkeydown = e => { if (e.key === "Enter") go(); };
    }
    const lo = document.getElementById("localBtn");
    if (lo) lo.onclick = () => { RAW = localData(); SOURCE = "local"; dashboard(); };
    document.getElementById("demoBtn").onclick = () => { RAW = demoData(60); SOURCE = "demo"; dashboard(); };
  }
  function localData() {
    let db = {}; try { db = JSON.parse(localStorage.getItem("fl_local_db") || "{}"); } catch (e) {}
    const out = {}; SHEETS.forEach(s => out[s] = Object.values(db[s] || {})); return out;
  }

  /* ---------------- بيانات توضيحية مصطنعة (معلَّمة بوضوح) ---------------- */
  function demoData(n) {
    const R = () => Math.random(), pick = a => a[Math.floor(R() * a.length)];
    const out = {}; SHEETS.forEach(s => out[s] = []);
    const paths = ["visual", "auditory", "readwrite", "kinesthetic"];
    for (let i = 0; i < n; i++) {
      const sid = "DEMO-" + (1000 + i), cls = pick(C.CLASSES), pref = pick(paths), ab = R();
      const pre = (R() < .35 + ab * .2 ? 1 : 0) + (R() < .3 + ab * .2 ? 1 : 0), post = Math.min(2, pre + (R() < .55 + ab * .3 ? 1 : 0));
      const mins = Math.round(25 + R() * 30);
      out.Student_Data.push({ session_id: sid, student_name: "طالبة توضيحية " + (i + 1), class_name: cls, stage: "report", active_minutes: mins, primary_path: pref });
      out.Learning_Preferences.push({ session_id: sid, preference: pref, decided_by: pick(["agreement", "student_choice", "tiebreaker"]) });
      out.Pre_Assessment.push({ session_id: sid, score: pre, percent: pre * 50 });
      out.Post_Assessment.push({ session_id: sid, score: post, percent: post * 50 });
      let hints = 0, mi = 0, ms = 0;
      C.OUTCOMES.forEach(o => {
        const p = R() + ab * .4; const st = p > .9 ? "mastered_independent" : p > .5 ? "mastered_supported" : "needs_review";
        const h = st === "mastered_independent" ? 0 : st === "mastered_supported" ? 1 + (R() > .6 ? 1 : 0) : 3; hints += h;
        if (st === "mastered_independent") mi++; if (st === "mastered_supported") ms++;
        out.Formative_Assessment.push({ session_id: sid, outcome: o.id, phase: "first", mastery_status: st, final_correct: st === "needs_review" ? 0 : 1, hints_used: h, attempts: h === 3 ? 3 : h + 1 });
        out.Learning_Progress.push({ session_id: sid, outcome: o.id, path: pref, event: "activity_completed" });
      });
      const cs = Math.min(4, Math.round(ab * 3 + R() * 2));
      out.Practical_Challenge.push({ session_id: sid, attempt_no: 1, score: cs, passed: cs === 4 ? 1 : 0 });
      out.Satisfaction_Survey.push({ session_id: sid, rating: Math.min(5, Math.max(2, Math.round(3.6 + R() * 1.8))), helped: pick(C.SATISFACTION.q2opts.slice(0, 3)) });
      out.Learning_Impact.push({ session_id: sid, class_name: cls, primary_path: pref, pre_percent: pre * 50, post_percent: post * 50, diff_pp: (post - pre) * 50, hints_total: hints, active_minutes: mins, challenge_best_score: cs, challenge_passed: cs === 4 ? 1 : 0, mastered_independent: mi, mastered_supported: ms });
    }
    return out;
  }

  /* ---------------- بناء نموذج كل طالبة ---------------- */
  const num = v => (v === "" || v === null || v === undefined || isNaN(+v)) ? null : +v;
  const mean = a => { const b = a.filter(x => x !== null && !isNaN(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };
  const sd = a => { const b = a.filter(x => x !== null); if (b.length < 2) return null; const m = mean(b); return Math.sqrt(b.reduce((s, x) => s + (x - m) ** 2, 0) / (b.length - 1)); };
  const f1 = x => x === null ? "—" : (Math.round(x * 10) / 10).toString();
  function model() {
    const by = (sheet) => { const m = {}; (RAW[sheet] || []).forEach(r => { (m[r.session_id] = m[r.session_id] || []).push(r); }); return m; };
    const pref = by("Learning_Preferences"), pre = by("Pre_Assessment"), post = by("Post_Assessment"), form = by("Formative_Assessment"), ch = by("Practical_Challenge"), sat = by("Satisfaction_Survey"), prog = by("Learning_Progress"), imp = by("Learning_Impact");
    const ids = new Set((RAW.Student_Data || []).map(r => r.session_id));
    Object.keys(pref).forEach(k => ids.add(k));
    return [...ids].map(id => {
      const sd0 = (RAW.Student_Data || []).find(r => r.session_id === id) || {};
      const p = (pref[id] || [])[0] || {}, pr = (pre[id] || [])[0], po = (post[id] || [])[0], im = (imp[id] || [])[0] || {};
      const outcomes = {};
      C.OUTCOMES.forEach(o => {
        const rows = (form[id] || []).filter(r => r.outcome === o.id);
        const first = rows.find(r => r.phase === "first"), retry = rows.find(r => r.phase === "retry");
        let st = first ? first.mastery_status : null;
        if (retry && +retry.final_correct === 1) st = "mastered_supported";
        const hints = rows.reduce((s, r) => s + (num(r.hints_used) || 0), 0);
        const acts = (prog[id] || []).filter(r => r.outcome === o.id && r.event === "activity_completed").length;
        outcomes[o.id] = { status: st, firstCorrect: first ? +first.first_correct === 1 || first.mastery_status === "mastered_independent" : null, hints, activity: acts > 0 || !!first };
      });
      const chs = (ch[id] || []).map(r => num(r.score)).filter(x => x !== null);
      const s = (sat[id] || [])[0];
      return {
        id, demo: String(id).startsWith("DEMO"), name: sd0.student_name || "", cls: sd0.class_name || im.class_name || "", stage: sd0.stage || "",
        pref: p.preference || "", path: sd0.primary_path || im.primary_path || p.preference || "", extra: String(im.extra_paths || "").split(",").filter(Boolean),
        pre: pr ? num(pr.percent) : null, post: po ? num(po.percent) : null, minutes: num(sd0.active_minutes ?? im.active_minutes),
        outcomes, chBest: chs.length ? Math.max(...chs) : null, chPassed: (ch[id] || []).some(r => +r.passed === 1), chAttempts: (ch[id] || []).length,
        rating: s ? num(s.rating) : null, helped: s ? s.helped : null,
        hints: Object.values(outcomes).reduce((a, o) => a + o.hints, 0)
      };
    });
  }

  /* ---------------- رسوم SVG بسيطة ---------------- */
  function bars(items, opt = {}) {
    const W = 520, H = 240, pad = { l: 36, r: 10, t: 22, b: 46 }, max = opt.max ?? Math.max(1, ...items.map(i => i.v || 0));
    const bw = (W - pad.l - pad.r) / Math.max(1, items.length);
    const y = v => H - pad.b - (v / max) * (H - pad.t - pad.b);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.title || "")}">
      <line class="axis" x1="${pad.l}" x2="${W - pad.r}" y1="${H - pad.b}" y2="${H - pad.b}"/>
      ${[0, .5, 1].map(f => `<text x="${pad.l - 6}" y="${y(max * f) + 4}" text-anchor="end">${f1(max * f)}</text><line class="axis" stroke-dasharray="3 4" x1="${pad.l}" x2="${W - pad.r}" y1="${y(max * f)}" y2="${y(max * f)}"/>`).join("")}
      ${items.map((it, i) => { const x = pad.l + i * bw + bw * .18, w = bw * .64, v = it.v ?? 0; return `<rect x="${x}" y="${y(v)}" width="${w}" height="${Math.max(0, H - pad.b - y(v))}" rx="6" fill="${it.c || "#2b3350"}"><title>${esc(it.l)}: ${f1(it.v)}</title></rect>
        <text class="v" x="${x + w / 2}" y="${y(v) - 6}" text-anchor="middle">${it.v === null ? "—" : f1(v)}${opt.unit || ""}</text>
        <text x="${x + w / 2}" y="${H - pad.b + 16}" text-anchor="middle">${esc(it.l)}</text>${it.sub ? `<text x="${x + w / 2}" y="${H - pad.b + 32}" text-anchor="middle" style="font-size:10px">${esc(it.sub)}</text>` : ""}`; }).join("")}
    </svg>`;
  }
  function stacked(rows, keys, colors, labels) {
    const W = 520, rowH = 30, pad = { l: 150, r: 10, t: 10 }, H = pad.t + rows.length * rowH + 10;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="مستوى تحقق النواتج">${rows.map((r, i) => {
      const tot = keys.reduce((s, k) => s + (r[k] || 0), 0) || 1; let x = pad.l;
      return `<text x="${pad.l - 8}" y="${pad.t + i * rowH + 19}" text-anchor="end">${esc(r.label)}</text>` + keys.map((k, j) => { const w = (r[k] || 0) / tot * (W - pad.l - pad.r); const s = `<rect x="${x}" y="${pad.t + i * rowH + 4}" width="${w}" height="${rowH - 8}" fill="${colors[j]}"><title>${labels[j]}: ${r[k] || 0}</title></rect>${w > 22 ? `<text x="${x + w / 2}" y="${pad.t + i * rowH + 19}" text-anchor="middle" style="fill:#fff;font-weight:700">${r[k]}</text>` : ""}`; x += w; return s; }).join("");
    }).join("")}</svg><div class="legend">${labels.map((l, j) => `<span><i style="background:${colors[j]}"></i>${l}</span>`).join("")}</div>`;
  }
  function scatter(pts, xl, yl) {
    const W = 520, H = 260, pad = { l: 44, r: 14, t: 14, b: 40 };
    const mx = Math.max(1, ...pts.map(p => p.x)), my = 100;
    const X = v => pad.l + v / mx * (W - pad.l - pad.r), Y = v => H - pad.b - v / my * (H - pad.t - pad.b);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(xl)} و${esc(yl)}">
      <line class="axis" x1="${pad.l}" x2="${W - pad.r}" y1="${H - pad.b}" y2="${H - pad.b}"/><line class="axis" x1="${pad.l}" x2="${pad.l}" y1="${pad.t}" y2="${H - pad.b}"/>
      ${[0, 50, 100].map(v => `<text x="${pad.l - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join("")}
      ${[0, Math.round(mx / 2), mx].map(v => `<text x="${X(v)}" y="${H - pad.b + 16}" text-anchor="middle">${v}</text>`).join("")}
      <text x="${W / 2}" y="${H - 4}" text-anchor="middle">${esc(xl)}</text><text x="12" y="${H / 2}" transform="rotate(-90 12 ${H / 2})" text-anchor="middle">${esc(yl)}</text>
      ${pts.map(p => `<circle cx="${X(p.x) + (Math.random() - .5) * 6}" cy="${Y(p.y) + (Math.random() - .5) * 6}" r="5" fill="${p.c || "#2b3350"}" fill-opacity=".6"><title>${esc(p.t || "")}</title></circle>`).join("")}
    </svg>`;
  }
  function pearson(xs, ys) {
    const n = xs.length; if (n < 3) return null;
    const mx = mean(xs), my = mean(ys); let a = 0, b = 0, c = 0;
    for (let i = 0; i < n; i++) { a += (xs[i] - mx) * (ys[i] - my); b += (xs[i] - mx) ** 2; c += (ys[i] - my) ** 2; }
    return b && c ? a / Math.sqrt(b * c) : null;
  }

  /* ---------------- اللوحة ---------------- */
  function dashboard() {
    document.getElementById("logoutBtn").classList.remove("hidden");
    document.getElementById("logoutBtn").onclick = () => { RAW = null; location.reload(); };
    const chip = document.getElementById("srcChip"); chip.classList.remove("hidden");
    chip.innerHTML = { server: Icons.icon("cloud", 18) + " السجل المركزي", local: Icons.icon("laptop", 18) + " بيانات هذا الجهاز", demo: Icons.icon("lab", 18) + " بيانات توضيحية" }[SOURCE];
    const all = model();
    const S = FILTER === "all" ? all : all.filter(s => s.cls === FILTER);
    const n = S.length;
    const withPP = S.filter(s => s.pre !== null && s.post !== null);
    const mPre = mean(withPP.map(s => s.pre)), mPost = mean(withPP.map(s => s.post));
    const classes = C.CLASSES.map(c => ({ l: c, v: S.filter(s => s.cls === c).length, c: "#7f9e8a" }));
    const prefD = Object.values(C.PATHS).map(p => ({ l: p.short, v: S.filter(s => s.pref === p.id).length, c: PCOL[p.id] }));
    const pathD = Object.values(C.PATHS).map(p => ({ l: p.short, v: S.filter(s => s.path === p.id).length, c: PCOL[p.id], sub: `+${S.filter(s => s.extra.includes(p.id)).length} استكشاف` }));
    const actD = C.OUTCOMES.map(o => ({ l: "ن" + o.n, v: n ? Math.round(S.filter(s => s.outcomes[o.id].activity).length / n * 100) : 0, c: "#e3ae4f" }));
    const outRows = C.OUTCOMES.map(o => ({ label: o.n + ". " + o.title, ind: S.filter(s => s.outcomes[o.id].status === "mastered_independent").length, sup: S.filter(s => s.outcomes[o.id].status === "mastered_supported").length, rev: S.filter(s => s.outcomes[o.id].status === "needs_review").length, none: S.filter(s => !s.outcomes[o.id].status).length }));
    const chD = [0, 1, 2, 3, 4].map(k => ({ l: k + "/4", v: S.filter(s => s.chBest === k).length, c: k === 4 ? "#2f7d5b" : "#46506e" }));
    const rated = S.filter(s => s.rating !== null);
    const satD = [1, 2, 3, 4, 5].map(k => ({ l: k + " نجوم", v: rated.filter(s => s.rating === k).length, c: "#e3ae4f" }));
    const sc = S.filter(s => s.post !== null);
    const r = pearson(sc.map(s => s.hints), sc.map(s => s.post));
    const done = S.filter(s => s.stage === "report").length;
    const totalHints = S.reduce((a, s) => a + s.hints, 0);

    root.innerHTML = `
      ${SOURCE === "demo" ? `<div class="demo-banner">بيانات توضيحية مصطنعة لتجربة اللوحة فقط — ليست بيانات طالبات حقيقية</div>` : ""}
      <section class="panel"><div class="row between"><h2>مؤشرات الأداء</h2>
        <div class="filters"><label>الفصل: <select id="fCls"><option value="all">كل الفصول</option>${C.CLASSES.map(c => `<option ${FILTER === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
        <button class="btn gold sm" id="xlsBtn">⬇️ تصدير Excel</button>${SOURCE === "server" ? `<button class="btn ghost sm" id="reload">تحديث</button>` : ""}</div></div>
        <div class="kpis" style="margin-top:12px">
          <div class="kpi"><div class="l">عدد الطالبات</div><div class="v">${n}</div><div class="l">أكملت الرحلة: ${done}</div></div>
          <div class="kpi"><div class="l">متوسط القبلي</div><div class="v">${f1(mPre)}%</div><div class="l">ن = ${withPP.length}</div></div>
          <div class="kpi"><div class="l">متوسط البعدي</div><div class="v">${f1(mPost)}%</div><div class="l">ن = ${withPP.length}</div></div>
          <div class="kpi"><div class="l">مقدار التغير</div><div class="v">${mPre === null ? "—" : (mPost - mPre >= 0 ? "+" : "") + f1(mPost - mPre)}</div><div class="l">نقطة مئوية</div></div>
          <div class="kpi"><div class="l">متوسط زمن التعلم</div><div class="v">${f1(mean(S.map(s => s.minutes)))}</div><div class="l">دقيقة</div></div>
          <div class="kpi"><div class="l">اجتياز التحدي</div><div class="v">${n ? Math.round(S.filter(s => s.chPassed).length / n * 100) : 0}%</div><div class="l">متوسط الدرجة ${f1(mean(S.map(s => s.chBest)))} / 4</div></div>
          <div class="kpi"><div class="l">التلميحات</div><div class="v">${f1(n ? totalHints / n : null)}</div><div class="l">متوسط لكل طالبة</div></div>
          <div class="kpi"><div class="l">رضا المستفيدات</div><div class="v">${f1(mean(rated.map(s => s.rating)))}/5</div><div class="l">ن = ${rated.length}</div></div>
        </div>
        <p class="small muted" style="margin-top:8px">القياس القبلي والبعدي سؤالان لكل منهما: مؤشر أولي للتغير فقط، ولا يكفي للحكم على إتقان النواتج الستة.</p>
      </section>
      <section class="tgrid">
        <div class="panel"><h3>1. مقارنة متوسط القبلي والبعدي (%)</h3>${bars([{ l: "القبلي", v: mPre, c: "#9aa6ae" }, { l: "البعدي", v: mPost, c: "#2f7d5b" }], { max: 100, unit: "%" })}</div>
        <div class="panel"><h3>توزيع الفصول</h3>${bars(classes)}</div>
        <div class="panel"><h3>2. توزيع تفضيلات تقديم المحتوى</h3>${bars(prefD)}<p class="small muted">تفضيل لطريقة العرض في هذه التجربة، وليس تصنيفاً للقدرات.</p></div>
        <div class="panel"><h3>3. توزيع المسارات التعليمية</h3>${bars(pathD)}</div>
        <div class="panel"><h3>4. نسب إكمال الأنشطة لكل ناتج (%)</h3>${bars(actD, { max: 100, unit: "%" })}</div>
        <div class="panel"><h3>5. مستوى تحقق كل ناتج تعلم</h3>${stacked(outRows, ["ind", "sup", "rev", "none"], ["#2f7d5b", "#6fae8f", "#b8432a", "#c9c3b4"], ["إتقان مستقل", "إتقان بمساندة", "يحتاج مراجعة", "لم يُجب"])}</div>
        <div class="panel"><h3>6. توزيع درجات التحدي العملي (أفضل محاولة)</h3>${bars(chD)}</div>
        <div class="panel"><h3>7. رضا الطالبات</h3>${bars(satD)}<p class="small">المتوسط: <b>${f1(mean(rated.map(s => s.rating)))}</b> من 5 · ساعدتها التجربة على الفهم: ${C.SATISFACTION.q2opts.map(o => `${o} (${rated.filter(s => s.helped === o).length})`).join("، ")}</p></div>
        <div class="panel"><h3>8. العلاقة الوصفية بين التلميحات والأداء البعدي</h3>${scatter(sc.map(s => ({ x: s.hints, y: s.post, c: PCOL[s.path], t: `${s.hints} تلميح · ${s.post}%` })), "عدد التلميحات", "البعدي %")}
          <p class="small">معامل ارتباط بيرسون الوصفي: <b>${r === null ? "—" : f1(r * 100) / 100}</b> (ن = ${sc.length}). علاقة وصفية فقط، والبعدي سؤالان، فلا يُستنتج منها سبب.</p></div>
      </section>
      <section class="panel"><h2>التحليل المقارن للمسارات (وصفي واستكشافي)</h2>
        <div class="caveat"><b>ضوابط القراءة:</b> المقارنة وصفية واستكشافية، وليست إثباتاً للسببية. الطالبات اخترن مساراتهن ذاتياً، والاختيار الذاتي قد يرتبط بخصائص أخرى تؤثر في النتائج. لا يُستنتج أن مساراً أفضل لاختلاف المتوسطات، ولا يُعدّ تفضيل التعلم سبباً مباشراً للتحصيل. انتبهي لأعداد كل مجموعة؛ المجموعات الأقل من 5 لا تُقرأ.</div>
        <div class="scroll-x" style="margin-top:12px"><table class="t"><thead><tr><th>المسار</th><th class="num">ن</th><th class="num">متوسط التحسن (ن.م)</th><th class="num">الانحراف</th><th class="num">متوسط الزمن (د)</th><th class="num">إكمال المسار</th><th class="num">نواتج متقنة (من 6)</th><th class="num">إتقان مستقل</th><th class="num">متوسط التحدي</th><th class="num">اجتياز التحدي</th></tr></thead><tbody>
          ${Object.values(C.PATHS).map(p => { const G = S.filter(s => s.path === p.id), gp = G.filter(s => s.pre !== null && s.post !== null), small = G.length < 5;
            const md = mean(gp.map(s => s.post - s.pre)), mast = mean(G.map(s => Object.values(s.outcomes).filter(o => /mastered/.test(o.status || "")).length)), ind = mean(G.map(s => Object.values(s.outcomes).filter(o => o.status === "mastered_independent").length));
            return `<tr ${small ? 'style="opacity:.55"' : ""}><td><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${PCOL[p.id]}"></i> ${Icons.icon(p.icon, 18)} ${p.name}${small ? ' <span class="small">(عدد قليل)</span>' : ""}</td><td class="num">${G.length}</td><td class="num">${f1(md)}</td><td class="num">${f1(sd(gp.map(s => s.post - s.pre)))}</td><td class="num">${f1(mean(G.map(s => s.minutes)))}</td><td class="num">${G.length ? Math.round(G.filter(s => s.stage === "report").length / G.length * 100) : 0}%</td><td class="num">${f1(mast)}</td><td class="num">${f1(ind)}</td><td class="num">${f1(mean(G.map(s => s.chBest)))}</td><td class="num">${G.length ? Math.round(G.filter(s => s.chPassed).length / G.length * 100) : 0}%</td></tr>`; }).join("")}
        </tbody></table></div></section>
      <section class="panel"><h2>سجل الطالبات</h2><p class="small muted">انقري على صف لعرض التفاصيل. يظهر الاسم للمعلمة فقط.</p>
        <div class="scroll-x"><table class="t"><thead><tr><th>الطالبة</th><th>الفصل</th><th>المسار</th><th class="num">قبلي</th><th class="num">بعدي</th>${C.OUTCOMES.map(o => `<th class="num" title="${o.title}">ن${o.n}</th>`).join("")}<th class="num">التحدي</th><th class="num">تلميحات</th><th class="num">دقائق</th><th>المرحلة</th></tr></thead><tbody>
          ${S.map(s => `<tr class="clickable" data-id="${esc(s.id)}"><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td>${s.path ? C.PATHS[s.path].short : ""}</td><td class="num">${s.pre ?? "—"}</td><td class="num">${s.post ?? "—"}</td>${C.OUTCOMES.map(o => { const st = s.outcomes[o.id].status; const m = { mastered_independent: ["#2f7d5b", "م"], mastered_supported: ["#6fae8f", "س"], needs_review: ["#b8432a", "ر"] }[st] || ["#c9c3b4", "–"]; return `<td class="num"><span class="pill" style="background:${m[0]}" title="${st ? C.STATUS[st] ? C.STATUS[st].t : "يحتاج مراجعة" : "لم يُجب"}">${m[1]}</span></td>`; }).join("")}<td class="num">${s.chBest === null ? "—" : s.chBest + "/4"}${s.chPassed ? " ✓" : ""}</td><td class="num">${s.hints}</td><td class="num">${s.minutes ?? "—"}</td><td class="small">${esc(STAGE_AR[s.stage] || s.stage)}</td></tr>`).join("") || `<tr><td colspan="16">لا توجد سجلات بعد.</td></tr>`}
        </tbody></table></div><p class="small muted">م = إتقان مستقل · س = إتقان بمساندة · ر = يحتاج مراجعة · – = لم يُجب</p></section>`;
    document.getElementById("fCls").onchange = e => { FILTER = e.target.value; dashboard(); };
    document.getElementById("xlsBtn").onclick = () => exportXlsx(S);
    const rl = document.getElementById("reload"); if (rl) rl.onclick = () => { login(); };
    root.querySelectorAll("tr[data-id]").forEach(tr => tr.onclick = () => detail(all.find(s => s.id === tr.dataset.id)));
  }

  function detail(s) {
    const rows = SHEETS.map(sh => [sh, (RAW[sh] || []).filter(r => r.session_id === s.id)]).filter(([, r]) => r.length);
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="box"><button class="btn ghost sm x">إغلاق</button><h2>${esc(s.name)} · ${esc(s.cls)}</h2>
      ${rows.map(([sh, rs]) => `<h3>${sh}</h3><div class="scroll-x"><table class="t"><thead><tr>${Object.keys(rs[0]).filter(k => !["state_json", "resume_hash", "code"].includes(k)).map(k => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${rs.map(r => `<tr>${Object.keys(rs[0]).filter(k => !["state_json", "resume_hash", "code"].includes(k)).map(k => `<td>${esc(r[k])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`).join("")}
      ${(RAW.Practical_Challenge || []).filter(r => r.session_id === s.id && r.code).slice(-1).map(r => `<h3>آخر كود في التحدي</h3><pre><code>${esc(r.code)}</code></pre>`).join("")}</div>`;
    m.querySelector(".x").onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
    document.body.appendChild(m);
  }

  /* ---------------- تصدير Excel ---------------- */
  function exportXlsx(S) {
    if (!window.XLSX) { alert("مكتبة Excel لم تُحمّل بعد، حاولي بعد لحظات."); return; }
    const wb = XLSX.utils.book_new();
    const summary = S.map(s => {
      const o = {}; C.OUTCOMES.forEach(x => { o["الناتج " + x.n] = s.outcomes[x.id].status ? (C.STATUS[s.outcomes[x.id].status] || { t: "يحتاج مراجعة" }).t : "لم يُجب"; });
      return Object.assign({ "معرف الجلسة": s.id, "الطالبة": s.name, "الفصل": s.cls, "التفضيل": s.pref ? C.PATHS[s.pref].short : "", "المسار": s.path ? C.PATHS[s.path].short : "", "مسارات إضافية": s.extra.map(p => C.PATHS[p] ? C.PATHS[p].short : p).join("، "), "القبلي %": s.pre, "البعدي %": s.post, "الفرق (ن.م)": s.pre !== null && s.post !== null ? s.post - s.pre : null }, o, { "أفضل درجة تحدٍّ /4": s.chBest, "اجتازت التحدي": s.chPassed ? "نعم" : "لا", "محاولات التحدي": s.chAttempts, "التلميحات": s.hints, "الدقائق": s.minutes, "الرضا /5": s.rating, "ساعدتها التجربة": s.helped, "المرحلة": s.stage });
    });
    const ws = XLSX.utils.json_to_sheet(summary); ws["!views"] = [{ RTL: true }];
    XLSX.utils.book_append_sheet(wb, ws, "Summary");
    SHEETS.forEach(sh => {
      const ids = new Set(S.map(s => s.id));
      const rows = (RAW[sh] || []).filter(r => ids.has(r.session_id)).map(r => { const c = Object.assign({}, r); delete c.state_json; delete c.resume_hash; return c; });
      const w = XLSX.utils.json_to_sheet(rows.length ? rows : [{ "لا توجد بيانات": "" }]); w["!views"] = [{ RTL: true }];
      XLSX.utils.book_append_sheet(wb, w, sh.slice(0, 31));
    });
    const note = XLSX.utils.aoa_to_sheet([["ملاحظات منهجية"], [SOURCE === "demo" ? "تحذير: هذه بيانات توضيحية مصطنعة وليست بيانات طالبات." : "مصدر البيانات: " + (SOURCE === "server" ? "السجل المركزي" : "جهاز محلي")], ["القياس القبلي والبعدي سؤالان لكل منهما: مؤشر أولي للتغير فقط."], ["المقارنة بين المسارات وصفية واستكشافية؛ المسارات اختيرت ذاتياً، ولا تُستنتج منها السببية."], ["الإتقان المستقل = صحيحة من أول محاولة دون تلميح؛ الإتقان بمساندة = صحيحة بعد تلميح أو بعد المراجعة."], ["تاريخ التصدير: " + new Date().toLocaleString("ar-SA")]]);
    note["!views"] = [{ RTL: true }];
    XLSX.utils.book_append_sheet(wb, note, "Notes");
    XLSX.writeFile(wb, `filelesson-results-${new Date().toISOString().slice(0, 10)}${SOURCE === "demo" ? "-DEMO" : ""}.xlsx`);
  }

  document.getElementById("brandIc").innerHTML = Icons.icon("progress", 40);
  login();
})();
