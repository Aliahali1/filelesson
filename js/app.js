/* =========================================================
   رحلة إنقاذ الذاكرة الضائعة — منطق تطبيق الطالبة
   الإصدار 2: هوية بصرية مستقبلية ثلاثية الأبعاد، وكل الوظائف التعليمية كما هي.
   ========================================================= */
(function () {
  const C = window.CONTENT, CFG = window.APP_CONFIG, S = window.Store, B = window.Byte, I = window.Icons.icon;
  const app = document.getElementById("app");
  const esc = B.esc;
  const ST = () => S.state;
  const LETTERS = ["أ", "ب", "ج", "د"];
  const STAGES_AR = { welcome: "الترحيب", prefs: "تفضيلات التعلم", pre: "القياس القبلي", map: "خريطة الرحلة", challenge: "التحدي التطبيقي", post: "القياس البعدي", survey: "رأيك في التجربة", report: "التقرير والشهادة" };
  const MEDIA = {
    files: { video: "media/video/files-in-python.mp4", audio: "media/audio/files-lesson-narration.m4a", srt: "media/srt/files-lesson.srt", title: "فيديو الملفات في بايثون" },
    mystery: { video: "media/video/lost-data-mystery.mp4", audio: "media/audio/lost-data-narration.m4a", srt: "media/srt/lost-data.srt", title: "فيديو لغز الذاكرة الضائعة" }
  };
  const STUDENT_IMG = { stand: "media/img/student-stand.webp", typing: "media/img/student-sit_typing.webp", amazed: "media/img/student-amazed.webp", thinking: "media/img/student-thinking.webp", pointing: "media/img/student-pointing.webp", celebrate: "media/img/student-celebrate.webp" };
  /* أيقونة كل محطة تمثل مفهومها */
  const OIC = { O1: "ram", O2: "open", O3: "read", O4: "write", O5: "append", O6: "close" };
  /* خلفية كل مرحلة */
  const SCENE = { welcome: "gate", prefs: "control", pre: "control", map: "lab", station: "lab", challenge: "command", post: "command", survey: "hall", report: "hall" };
  const STATUS_CLS = { not_started: "s0", exposed: "s1", completed: "s2", mastered_supported: "s3", mastered_independent: "s4" };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- أدوات عامة ---------- */
  function say(t, mood, o) { B.say(t, mood, o); }
  function save() { S.persist(); updateChips(); }
  function setScene(k) { document.body.dataset.scene = k; }
  function go(stage, arg) {
    const s = ST();
    if (s) { s.stage = stage; save(); S.snapshot(); }
    window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
    render(arg);
    app.focus({ preventScroll: true });
  }
  function shuffleIdx(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function toast(html) {
    const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.innerHTML = html; document.body.appendChild(t);
    setTimeout(() => t.remove(), 3600);
  }
  function confetti() {
    if (reduced()) return;
    const c = document.createElement("div"); c.className = "confetti"; c.setAttribute("aria-hidden", "true");
    const cols = ["#22c7e6", "#2f5fe0", "#f2b94a", "#1fbf7a", "#8a5cf0", "#ffffff"];
    for (let i = 0; i < 46; i++) { const p = document.createElement("i"); p.style.left = Math.random() * 100 + "vw"; p.style.background = cols[i % cols.length]; p.style.animationDelay = Math.random() * .6 + "s"; c.appendChild(p); }
    document.body.appendChild(c); setTimeout(() => c.remove(), 3200);
  }
  function addXP(n, why) { const s = ST(); s.xp += n; save(); if (why) toast(`${I("star", 26)} <b>+${n} XP</b> ${why}`); }
  function award(id) {
    const s = ST(); if (s.badges.includes(id)) return;
    s.badges.push(id); save();
    const b = C.BADGES[id]; setTimeout(() => toast(`${I(b.icon, 34)} شارة جديدة: <b>${b.t}</b>`), 900);
  }
  function progressEvent(oid, path, event, detail) {
    S.record("Learning_Progress", null, { outcome: oid || "", path: path || "", event, detail: detail || "", class_name: ST().cls });
  }
  const pathLabel = p => `${I(C.PATHS[p].icon, 22)} ${C.PATHS[p].name}`;

  /* ---------- الشريط العلوي والقائمة ---------- */
  document.getElementById("brandIc").innerHTML = I("disk", 40);
  document.getElementById("xpIc").innerHTML = I("star", 18);
  document.getElementById("mapBtn").innerHTML = I("map", 30);
  document.getElementById("cardBtn").innerHTML = I("robot", 30);
  document.getElementById("a11yBtn").innerHTML = I("a11y", 30);
  document.getElementById("menuBtn").innerHTML = I("menu", 28);
  const MENU = { map: ["map", "خريطة الرحلة"], card: ["robot", "بطاقة الوكيل بايت"], a11y: ["a11y", "تكبير الخط والتباين"], teacher: ["progress", "لوحة المعلمة"] };
  document.querySelectorAll("#menuPop [data-m]").forEach(b => { const [ic, t] = MENU[b.dataset.m]; b.innerHTML = `${I(ic, 26)}<span>${t}</span>`; });
  const menuBtn = document.getElementById("menuBtn"), menuPop = document.getElementById("menuPop");
  function toggleMenu(v) { menuPop.classList.toggle("hidden", !v); menuBtn.setAttribute("aria-expanded", v); if (v) menuPop.querySelector("button:not([hidden])").focus(); }
  menuBtn.onclick = e => { e.stopPropagation(); toggleMenu(menuPop.classList.contains("hidden")); };
  document.addEventListener("click", e => { if (!menuPop.contains(e.target)) toggleMenu(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !menuPop.classList.contains("hidden")) { toggleMenu(false); menuBtn.focus(); } });
  menuPop.onclick = e => {
    const b = e.target.closest("[data-m]"); if (!b) return;
    toggleMenu(false);
    ({ map: () => { if (ST()) go("map"); }, card: agentCard, a11y: cycleA11y, teacher: () => { location.href = "teacher.html"; } })[b.dataset.m]();
  };

  function updateChips() {
    const s = ST();
    document.getElementById("whoChip").classList.toggle("hidden", !s);
    document.getElementById("xpChip").classList.toggle("hidden", !s);
    const noMap = !s || ["prefs", "pre", "post", "welcome"].includes(s.stage);
    document.getElementById("mapBtn").hidden = noMap;
    document.getElementById("mMap").hidden = noMap;
    if (s) { document.getElementById("whoChip").textContent = `${s.name} · ${s.cls}`; document.getElementById("xpVal").textContent = s.xp; }
  }
  const SYNC_T = { ok: ["cloud", "محفوظ"], local: ["laptop", "وضع محلي"], offline: ["cloudoff", "دون اتصال"], syncing: ["sync", "حفظ…"], error: ["sync", "إعادة محاولة"], pending: ["sync", "بانتظار الإرسال"] };
  S.onChange(st => { const c = document.getElementById("syncChip"); const [ic, t] = SYNC_T[st.mode] || SYNC_T.pending; c.className = "sync chip " + st.mode; c.innerHTML = `${I(ic, 18)}<span>${t}${st.pending ? ` (${st.pending})` : ""}</span>`; c.title = st.text; });
  document.getElementById("mapBtn").onclick = () => { if (ST()) go("map"); };
  function cycleA11y() {
    const b = document.body;
    if (!b.classList.contains("big-text")) b.classList.add("big-text");
    else if (!b.classList.contains("high-contrast")) b.classList.add("high-contrast");
    else b.classList.remove("big-text", "high-contrast");
    toast(b.classList.contains("high-contrast") ? "خط كبير + تباين عالٍ" : b.classList.contains("big-text") ? "خط كبير" : "الإعداد الافتراضي");
  }
  document.getElementById("a11yBtn").onclick = cycleA11y;
  document.getElementById("cardBtn").onclick = agentCard;
  function agentCard() {
    const k = B.CARD;
    modal(`<div class="row">${B.svg("explain", 90)}<h2 style="margin:0">بطاقة الوكيل: ${k.name}</h2></div><p><b>النوع:</b> ${k.kind}</p><p class="notice">${k.ai}</p>
      <div class="grid2"><div><h3>ماذا يفعل؟</h3><ul>${k.does.map(x => `<li>${x}</li>`).join("")}</ul></div><div><h3>حدوده</h3><ul>${k.limits.map(x => `<li>${x}</li>`).join("")}</ul></div></div>
      <p>${k.human}</p><p class="small muted">بياناتك تُحفظ في سجل المدرسة لدى معلمتك فقط، ولا تظهر لأي طالبة أخرى.</p>`);
  }
  function modal(html, onClose) {
    const m = document.createElement("div"); m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = `<div class="box"><button class="btn ghost sm x" aria-label="إغلاق">${I("xclose", 20)} إغلاق</button>${html}</div>`;
    const prevFocus = document.activeElement;
    const close = () => { m.querySelectorAll("video,audio").forEach(x => x.pause()); m.remove(); document.removeEventListener("keydown", onKey); if (onClose) onClose(); if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); };
    const onKey = e => { if (e.key === "Escape") close(); };
    m.querySelector(".x").onclick = close; m.onclick = e => { if (e.target === m) close(); };
    document.addEventListener("keydown", onKey);
    document.body.appendChild(m); m.querySelector(".x").focus();
    return { el: m, close };
  }

  /* ================= الشاشات ================= */
  function render(arg) {
    const s = ST();
    B.setSilent(!!s && (s.stage === "pre" || s.stage === "post"));
    updateChips();
    if (!s) { setScene("gate"); return welcome(); }
    setScene(SCENE[s.stage] || "lab");
    const fn = ({ prefs, pre: () => test("pre"), map, station: () => station(arg || s.currentStation), challenge, post: () => test("post"), survey, report })[s.stage];
    if (fn) fn(); else map();
  }

  /* ----- 1) الترحيب السينمائي والتسجيل ----- */
  function welcome() {
    setScene("gate");
    const prev = S.peekActive();
    const unfinished = prev && prev.stage !== "report";
    app.innerHTML = `
      <section class="hero">
        <div class="hero-copy">
          <h1>رحلة إنقاذ الذاكرة الضائعة</h1>
          <p class="lead">أدخلت سارة درجاتها الخمس في البرنامج، وبمجرد إيقافه اختفت كلها. انضمّي إلى بايت لاكتشاف سر الملفات في بايثون وإنقاذ البيانات للأبد.</p>
          ${prev && prev.stage === "report" ? `<div class="note info" style="margin-top:14px">${I("lock", 24)}<span>توجد على هذا الجهاز رحلة مكتملة. لعرض تقريرها أدخلي رمز الجلسة في الأسفل، أو ابدئي رحلتك الجديدة.</span></div>` : ""}
          ${unfinished ? `<div class="panel reg"><h2 style="font-size:1.2rem">لديك رحلة غير مكتملة</h2><p class="muted">باسم ${esc(prev.name)} (${esc(prev.cls)})، آخر مرحلة: ${STAGES_AR[prev.stage] || "إحدى محطات الرحلة"}.</p><div class="row"><button class="btn primary" id="contBtn">${I("arrow", 22)} متابعة رحلتي</button><button class="btn ghost" id="newBtn">بدء رحلة جديدة</button></div></div>` : ""}
          <button class="btn gold big-cta ${unfinished ? "hidden" : ""}" id="startCta" type="button">${I("gate", 34)} ابدئي المغامرة</button>
          <form id="regForm" class="panel reg ${unfinished ? "hidden" : ""}" novalidate>
            <h2 style="font-size:1.2rem">بطاقة المنقذة</h2>
            <label class="f" for="nm">اسمك</label>
            <input id="nm" type="text" autocomplete="off" maxlength="60" required placeholder="اكتبي اسمك الأول والأخير">
            <label class="f" for="cls">فصلك</label>
            <select id="cls" required><option value="">اختاري فصلك</option>${C.CLASSES.map(c => `<option>${c}</option>`).join("")}</select>
            <div class="err" id="regErr" aria-live="assertive"></div>
            <button class="btn primary" type="submit" style="margin-top:10px;width:100%">${I("arrow", 22)} بدء الرحلة</button>
            <details style="margin-top:14px"><summary class="small">لديك رمز جلسة من جهاز آخر؟</summary>
              <div class="row" style="margin-top:8px"><input id="resCode" type="text" placeholder="مثال: ABCD2345-1a2b3c" class="mono" dir="ltr" style="max-width:260px"><button class="btn ghost sm" id="resBtn" type="button">استعادة الجلسة</button></div><div class="err" id="resErr"></div></details>
          </form>
        </div>
        <div class="hero-art" aria-hidden="true"><span class="pad"></span><img class="stu" src="${STUDENT_IMG.pointing}" alt="" width="400" height="400" fetchpriority="high"><div class="byte-float">${B.svg("welcome", 150)}</div></div>
      </section>
      <section class="panel letter" aria-labelledby="letterH">
        <div class="letter-in">
          <div class="letter-art" aria-hidden="true">${I("cert", 64)}</div>
          <div>
            <h2 id="letterH">رسالة ترحيب</h2>
            <p>عزيزتي الطالبة، أهلاً بك في «رحلة إنقاذ الذاكرة الضائعة». في هذا الدرس ستكتشفين كيف تحفظ البرامج بياناتها في الملفات فلا تضيع عند إغلاقها، وستتعلمين فتح الملفات وقراءتها والكتابة فيها والإلحاق بها وإغلاقها بلغة بايثون.</p>
            <p>صمّمتُ هذه الرحلة لتناسب طريقتك في التعلم: شاهدي، أو استمعي، أو اقرئي، أو جرّبي بيدك، وسيرافقك بايت بالتلميحات خطوة بخطوة. الخطأ هنا جزء من التعلم، فحاولي بثقة، وأنا فخورة بكل خطوة تخطينها.</p>
            <p class="sign"><b>المعلمة عالية اليامي</b><br>المتوسطة السابعة والستون بمكة المكرمة</p>
          </div>
        </div>
      </section>
      <details class="panel about">
        <summary><span class="h-ic">${I("python", 44)}<span class="about-t">درس تكيفي: الملفات في بايثون</span></span><span class="about-more">اضغطي للتعرّف على الدرس</span></summary>
        <div class="about-body">
        <p class="about-lead">درس <b>الملفات Files</b> في وحدة <b>البرمجة المتقدمة بلغة Python</b>، صُمِّم درساً <b>تكيفياً</b> يراعي أنماط التعلم لدى الطالبات: تتعلمين نواتج الدرس الستة نفسها، لكن بالطريقة الأقرب إليك. تعتمد الرحلة على الأنماط الأربعة في <b>نموذج VARK</b>:</p>
        <div class="vark">
          <div class="vk">${I("video", 52)}<div><h3>البصري <span dir="ltr">(Visual)</span></h3><p>يستوعب أسرع عبر الصور، الخرائط الذهنية، الرسوم البيانية، العروض التقديمية، والفيديوهات.</p></div></div>
          <div class="vk">${I("audio", 52)}<div><h3>السمعي <span dir="ltr">(Auditory)</span></h3><p>يفضل الشرح الشفهي، النقاشات الجماعية، التسجيلات الصوتية، والبودكاست أو التكرار بصوت عالٍ.</p></div></div>
          <div class="vk">${I("comic", 52)}<div><h3>القرائي/الكتابي <span dir="ltr">(Read/Write)</span></h3><p>يرتاح في قراءة النصوص والأدلة، تدوين الملاحظات، وصياغة الملخصات والبحوث.</p></div></div>
          <div class="vk">${I("lab", 52)}<div><h3>الحركي <span dir="ltr">(Kinesthetic)</span></h3><p>يتعلم بالممارسة المباشرة، التجارب العملية، المحاكاة، الألعاب التعليمية، ولعب الأدوار.</p></div></div>
        </div>
        <p class="small muted" style="margin-top:12px">في بداية الرحلة تجيبين عن سؤالين لنعرف النمط الذي تفضلينه، ويبقى بإمكانك فتح أي مسار آخر في أي محطة. النمط يصف طريقة تفضلينها لتلقي المحتوى، ولا يحدد قدراتك.</p>
        </div>
      </details>
      <section class="feature-row" aria-label="ماذا ينتظرك">
        <div class="feature">${I("map", 48)}<div><h3>ست محطات</h3><p>لكل ناتج تعلم محطة: محتوى بالطريقة التي تفضلينها، ثم سؤال تحقق قصير.</p></div></div>
        <div class="feature">${I("robot", 48)}<div><h3>بايت يرافقك</h3><p>يلمّح ويوجّه ويقترح طرق شرح بديلة، ويصمت في القياسين القبلي والبعدي.</p></div></div>
        <div class="feature">${I("challenge", 48)}<div><h3>تحدٍّ اختياري</h3><p>اسحبي البطاقات إلى برنامج يقرأ ملف الدرجات ويلحق رقماً ثم يغلقه، ثم تقريرك وشهادتك.</p></div></div>
      </section>`;
    say("أهلاً بك! أنا بايت. اضغطي «ابدئي المغامرة» ثم اكتبي اسمك واختاري فصلك لنبدأ رحلة إنقاذ البيانات معاً.", "welcome");
    const f = document.getElementById("regForm"), cta = document.getElementById("startCta");
    // زر البدء يقود إلى بطاقة التسجيل؛ والنموذج ظاهر دائماً لمن لا يحتاج الزر
    cta.onclick = () => { f.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" }); document.getElementById("nm").focus({ preventScroll: true }); };
    f.onsubmit = e => {
      e.preventDefault();
      const nm = document.getElementById("nm").value.trim().replace(/\s+/g, " "), cls = document.getElementById("cls").value;
      const err = document.getElementById("regErr");
      if (nm.length < 2) { err.textContent = "اكتبي اسمك من فضلك (حرفان على الأقل)."; document.getElementById("nm").focus(); return; }
      if (!C.CLASSES.includes(cls)) { err.textContent = "اختاري فصلك من القائمة (ثالث 1 إلى ثالث 6)."; document.getElementById("cls").focus(); return; }
      S.newSession(nm, cls);
      ST().badges = []; award("start");
      S.snapshot();
      progressEvent("", "", "session_start", cls);
      say(B.welcome(nm), "success");
      go("prefs");
    };
    const cb = document.getElementById("contBtn");
    if (cb) {
      cb.onclick = () => { if (!S.state) S.loadActive(); const s = ST(); say(`أهلاً بعودتك يا ${esc(s.name)}! آخر مرحلة مكتملة: ${STAGES_AR[s.lastCompletedStage] || "محطة من الرحلة"}. لنكمل من حيث توقفنا.`, "encourage"); S.sync(); render(); };
      document.getElementById("newBtn").onclick = () => { S.endActive(); welcome(); };
    }
    document.getElementById("resBtn").onclick = async () => {
      const v = document.getElementById("resCode").value.trim(), e = document.getElementById("resErr");
      const [c, t] = v.split("-");
      if (!c || !t) { e.textContent = "اكتبي الرمز كاملاً كما ظهر لك (جزءان بينهما شرطة)."; return; }
      const loc = S.peekActive();
      if (loc && loc.resumeCode === c.toUpperCase() && loc.sessionId.slice(-6) === t.toLowerCase()) { S.loadActive(); say(`أهلاً بعودتك يا ${esc(ST().name)}!`, "encourage"); render(); return; }
      try { await S.resumeRemote(c, t); say(`استعدتُ رحلتك يا ${esc(ST().name)}!`, "success"); render(); }
      catch (x) { e.textContent = x.message; }
    };
  }

  /* ----- 2) تفضيلات تقديم المحتوى ----- */
  function prefs() {
    const s = ST();
    const ans = {};
    app.innerHTML = `<section class="panel"><h2 class="h-ic">${I("progress", 44)} كيف تحبين أن نقدّم لك المحتوى؟</h2>
      <p class="note info">${I("hint", 24)}<span>هذا تفضيل لطريقة عرض المحتوى في هذه التجربة فقط، وليس تصنيفاً لقدراتك. نواتج التعلم الستة واحدة للجميع، ويمكنك استكشاف أي مسار آخر في أي وقت.</span></p>
      ${C.PREF_QUESTIONS.map((q, qi) => `<div class="stack" style="margin-top:20px"><h3 id="pq${qi}">${qi + 1}. ${q.text}</h3><div class="opts" role="radiogroup" aria-labelledby="pq${qi}">${q.options.map((o, i) => `<button class="opt" type="button" role="radio" aria-checked="false" data-q="${q.id}" data-v="${o.v}"><span class="k">${LETTERS[i]}</span><span class="oic">${I(C.PATHS[o.v].icon, 34)}</span><span>${o.t}</span></button>`).join("")}</div></div>`).join("")}
      <div id="prefOut" aria-live="polite"></div></section>`;
    say("سؤالان سريعان لأعرف كيف تفضلين التعلم. لا توجد إجابة صحيحة أو خاطئة هنا.", "explain");
    app.querySelectorAll("[data-q]").forEach(b => b.onclick = () => {
      app.querySelectorAll(`[data-q="${b.dataset.q}"]`).forEach(x => { x.classList.toggle("sel", x === b); x.setAttribute("aria-checked", x === b); });
      ans[b.dataset.q] = b.dataset.v;
      if (ans.pq1 && ans.pq2) decide();
    });
    const gate = (p, attr, on) => `<button class="gate ${on ? "on" : ""}" type="button" ${attr}="${p.id}"><span class="gi">${I(p.icon, 56)}</span><b>${p.name}</b><small>${p.desc}</small></button>`;
    function decide() {
      const out = document.getElementById("prefOut");
      if (ans.pq1 === ans.pq2) {
        const p = C.PATHS[ans.pq1];
        out.innerHTML = `<div class="fb ok" style="margin-top:18px"><span class="fi">${I(p.icon, 40)}</span><div>تفضيلك في هذه التجربة: <b>${p.name}</b>، ${p.desc}.<div class="row" style="margin-top:10px"><button class="btn primary" id="okPref">اعتماد المسار والمتابعة</button></div></div></div>`;
        document.getElementById("okPref").onclick = () => commit(ans.pq1, "agreement", "");
      } else {
        const a = C.PATHS[ans.pq1], b = C.PATHS[ans.pq2];
        out.innerHTML = `<div style="margin-top:18px"><p>اختلفت إجابتاك بين <b>${a.name}</b> و<b>${b.name}</b>. اختاري بوابة المسار الذي تفضلينه، أو أجيبي سؤالاً فاصلاً.</p>
          <div class="gates" style="grid-template-columns:repeat(2,minmax(0,1fr))">${gate(a, "data-pick")}${gate(b, "data-pick")}</div>
          <button class="btn ghost" id="tbBtn">سؤال فاصل</button><div id="tb"></div></div>`;
        out.querySelectorAll("[data-pick]").forEach(x => x.onclick = () => commit(x.dataset.pick, "student_choice", ""));
        document.getElementById("tbBtn").onclick = () => {
          document.getElementById("tb").innerHTML = `<h3 style="margin-top:14px">سؤال فاصل: لو أردتِ مراجعة الفرق بين الوضعين w وa قبل الاختبار، ماذا تختارين؟</h3>
            <div class="opts">${[a, b].map(p => `<button class="opt" data-tb="${p.id}"><span class="oic">${I(p.icon, 34)}</span><span>${{ visual: "مقطع فيديو قصير أو رسم يوضح الفرق", auditory: "شرح صوتي قصير من بايت", readwrite: "ملخص مكتوب مع مثال كود", kinesthetic: "تجربة الوضعين بنفسي في المختبر" }[p.id]}</span></button>`).join("")}</div>`;
          document.querySelectorAll("[data-tb]").forEach(x => x.onclick = () => commit(x.dataset.tb, "tiebreaker", x.dataset.tb));
        };
      }
    }
    function commit(path, by, tb) {
      s.prefs = { q1: ans.pq1, q2: ans.pq2, tiebreak: tb, preference: path, decidedBy: by, at: S.now() };
      s.primaryPath = path; s.lastCompletedStage = "prefs";
      S.record("Learning_Preferences", s.sessionId, { class_name: s.cls, q1: ans.pq1, q2: ans.pq2, tiebreak: tb, preference: path, decided_by: by, note: "تفضيل لطريقة تقديم المحتوى في هذه التجربة، وليس تصنيفاً للقدرات" });
      say(`رائع! سنبدأ بـ${C.PATHS[path].name}. والآن سؤالان قصيران لنعرف ما تعرفينه قبل الرحلة. سأصمت تماماً أثناءهما، فأجيبي بما تعرفين.`, "encourage");
      setTimeout(() => go("pre"), 1400);
    }
  }

  /* ----- 3) القياس القبلي والبعدي (دون تغذية راجعة ودون بايت) ----- */
  function test(kind) {
    const s = ST(), items = kind === "pre" ? C.PRE_TEST : C.POST_TEST;
    if (s[kind] && s[kind].submittedAt) { return kind === "pre" ? go("map") : go("survey"); }
    const startedAt = S.now(), t0 = Date.now();
    const sel = {};
    app.innerHTML = `<section class="panel"><div class="row between wrap-gap"><h2 class="h-ic">${I("test", 44)} ${kind === "pre" ? "ماذا تعرفين قبل الرحلة؟" : "ماذا تعلّمتِ في الرحلة؟"}</h2><span class="tag">${kind === "pre" ? "القياس القبلي" : "القياس البعدي"}</span></div>
      <p class="note info">${I("lock", 24)}<span>سؤالان فقط. لن تظهر الإجابات الصحيحة، ولن يقدّم بايت أي تلميح. أجيبي بما تعرفين، والإجابة غير المعروفة لا تؤثر في تقييمك.</span></p>
      ${items.map((q, qi) => `<div style="margin-top:20px"><h3 id="tq${qi}">${qi + 1}. ${q.text}</h3><div class="opts" role="radiogroup" aria-labelledby="tq${qi}">${q.options.map((o, i) => `<button class="opt" type="button" role="radio" aria-checked="false" data-q="${qi}" data-i="${i}"><span class="k">${LETTERS[i]}</span><span>${esc(o)}</span></button>`).join("")}</div></div>`).join("")}
      <div class="err" id="tErr" aria-live="assertive"></div>
      <button class="btn primary" id="tSubmit" style="margin-top:12px">إرسال الإجابات</button></section>`;
    app.querySelectorAll("[data-q]").forEach(b => b.onclick = () => {
      app.querySelectorAll(`[data-q="${b.dataset.q}"]`).forEach(x => { x.classList.toggle("sel", x === b); x.setAttribute("aria-checked", x === b); });
      sel[b.dataset.q] = +b.dataset.i;
    });
    document.getElementById("tSubmit").onclick = () => {
      if (Object.keys(sel).length < items.length) { document.getElementById("tErr").textContent = "أجيبي عن السؤالين قبل الإرسال."; return; }
      const answers = items.map((q, i) => ({ id: q.id, answer: sel[i], correct: sel[i] === q.answer }));
      const score = answers.filter(a => a.correct).length;
      s[kind] = { answers, score, pct: Math.round(score / items.length * 100), startedAt, submittedAt: S.now(), seconds: Math.round((Date.now() - t0) / 1000) };
      s.lastCompletedStage = kind;
      S.record(kind === "pre" ? "Pre_Assessment" : "Post_Assessment", s.sessionId, {
        class_name: s.cls, q1_item: items[0].id, q1_answer: LETTERS[sel[0]], q1_correct: answers[0].correct ? 1 : 0,
        q2_item: items[1].id, q2_answer: LETTERS[sel[1]], q2_correct: answers[1].correct ? 1 : 0,
        score, max_score: 2, percent: s[kind].pct, started_at: startedAt, submitted_at: s[kind].submittedAt, seconds: s[kind].seconds
      });
      B.setSilent(false);
      if (kind === "pre") {
        say("شكراً! حُفظت إجاباتك. والآن تبدأ الرحلة: ست محطات، لكل محطة مفهوم من درس الملفات. ابدئي من المحطة الأولى.", "success");
        go("map");
      } else {
        say("أحسنتِ! حُفظت إجابات القياس البعدي. بقي سؤالان عن رأيك في التجربة، ثم تقريرك وشهادتك.", "encourage");
        go("survey");
      }
    };
  }

  /* ----- 4) شاشة الطالبة: خريطة الرحلة ----- */
  function stationState(oid) { return ST().outcomes[oid]; }
  function map() {
    const s = ST();
    const doneQuiz = C.OUTCOMES.filter(o => stationState(o.id).first && stationState(o.id).first.finished).length;
    const pct = Math.round(doneQuiz / 6 * 100);
    const nextO = C.OUTCOMES.find(o => !(stationState(o.id).first && stationState(o.id).first.finished));
    const allDone = doneQuiz === 6;
    const nextTask = nextO ? `المحطة ${nextO.n}: ${nextO.station}` : !s.post || !s.post.submittedAt ? (s.challenge.attempts.length ? "القياس البعدي" : "التحدي الاختياري أو القياس البعدي") : "تقريرك وشهادتك";
    app.innerHTML = `
      <section class="panel">
        <div class="journey-head">
          <div aria-hidden="true">${B.svg(allDone ? "celebrate" : "encourage", 110)}</div>
          <div>
            <div class="who"><b>${esc(s.name)}</b>${esc(s.cls)} · ${pathLabel(s.primaryPath)}</div>
            <div class="meter" style="margin-top:8px"><span>${doneQuiz} من 6 محطات</span><div class="progressbar" role="progressbar" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${doneQuiz}" aria-label="تقدّم الرحلة"><i style="width:${pct}%"></i></div><b>${pct}%</b></div>
            <p class="small muted" style="margin:6px 0 0">رمز جلستك: <b class="mono" dir="ltr">${s.resumeCode}-${s.sessionId.slice(-6)}</b> · احتفظي به للمتابعة من جهاز آخر.</p>
          </div>
        </div>
        <div class="next-task">${I(nextO ? OIC[nextO.id] : allDone && !(s.post && s.post.submittedAt) ? "test" : "cert", 46)}<div class="nt"><div class="small muted">المهمة التالية</div><b>${nextTask}</b></div>
          ${nextO ? `<button class="btn primary" id="goNext">ابدئي ${I("arrow", 20)}</button>` : ""}</div>
      </section>
      <section class="panel">
        <h2 class="h-ic">${I("map", 40)} محطات إنقاذ الذاكرة</h2>
        <div class="stations">${C.OUTCOMES.map(o => {
          const os = stationState(o.id), stt = C.STATUS[os.status];
          return `<button class="stn ${nextO && nextO.id === o.id ? "current" : ""}" data-o="${o.id}"><span class="num">المحطة ${o.n}</span>${I(OIC[o.id], 54)}<h4>${o.station}</h4><span class="sub">${o.title}</span><span class="st"><span class="pill ${STATUS_CLS[os.status]}">${stt.t}</span>${os.needsReview ? ' <span class="pill rev">يحتاج مراجعة</span>' : ""}</span></button>`;
        }).join("")}
          <button class="stn final" data-final ${!allDone ? "disabled" : ""}><span class="num">اختياري</span>${I("challenge", 54)}<h4>التحدي النهائي</h4><span class="sub">اقرئي ملف الدرجات، وألحقي رقماً، ثم أغلقيه بسحب البطاقات.</span><span class="st small">${!allDone ? "يُفتح بعد المحطات الست" : s.challenge.passed ? `${I("check", 18)} اجتزتِه` : "غير إلزامي"}</span></button>
        </div>
        ${s.post && s.post.submittedAt ? `<button class="btn secondary" id="toReport" style="margin-top:14px">${I("cert", 24)} عرض تقريري وشهادتي</button>` : allDone ? `<div class="row" style="margin-top:14px"><button class="btn primary" id="toPost2">${I("test", 24)} الانتقال إلى القياس البعدي</button><span class="small muted">التحدي النهائي اختياري، ويمكنك الانتقال مباشرة.</span></div>` : ""}
      </section>
      <section class="grid2">
        <div class="panel"><h3 class="h-ic">${I("badge", 34)} شاراتك</h3><div class="badges">${Object.entries(C.BADGES).map(([k, b]) => `<span class="badge ${s.badges.includes(k) ? "" : "off"}" title="${b.why}">${I(b.icon, 30)}<span>${b.t}</span>${s.badges.includes(k) ? "" : '<span class="sr-only">(لم تُكتسب بعد)</span>'}</span>`).join("")}</div></div>
        <div class="panel"><h3 class="h-ic">${I("book", 34)} مكتبة الرحلة</h3><div class="lib">
          <button class="lib-i" data-lib="visuals">${I("folder", 34)}<span>ملخص الدرس المصور (6 رسوم)</span></button>
          <button class="lib-i" data-lib="files">${I("video", 34)}<span>فيديو الملفات في بايثون</span></button>
          <button class="lib-i" data-lib="mystery">${I("video", 34)}<span>فيديو لغز الذاكرة الضائعة</span></button>
          <button class="lib-i" data-lib="podcast">${I("audio", 34)}<span>بودكاست: دليل قراءة وكتابة الملفات</span></button>
          <button class="lib-i" data-lib="comic">${I("comic", 34)}<span>القصة المصورة كاملة</span></button>
          <a class="lib-i" href="simulator.html" target="_blank" rel="noopener">${I("sim", 34)}<span>المحاكي التفاعلي الموسّع</span></a>
        </div></div>
      </section>`;
    app.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { s.currentStation = b.dataset.o; go("station", b.dataset.o); });
    const gn = document.getElementById("goNext"); if (gn) gn.onclick = () => { s.currentStation = nextO.id; go("station", nextO.id); };
    const fin = app.querySelector("[data-final]"); if (fin) fin.onclick = () => go("challenge");
    app.querySelectorAll("[data-lib]").forEach(a => a.onclick = e => { e.preventDefault(); library(a.dataset.lib); });
    const tr = document.getElementById("toReport"); if (tr) tr.onclick = () => go("report");
    const tp = document.getElementById("toPost2"); if (tp) tp.onclick = () => go("post");
    if (nextO) say(doneQuiz === 0 ? `ابدئي من المحطة الأولى «${nextO.station}». في كل محطة تتعلمين بطريقتك المفضلة، ثم تجيبين عن سؤال تحقق قصير.` : `أحسنتِ! أنجزتِ ${doneQuiz} من 6 محطات. المحطة التالية: «${nextO.station}».`, "encourage");
    else say(s.challenge.passed ? "أنجزتِ كل المحطات واجتزتِ التحدي! انتقلي إلى القياس البعدي." : "أنجزتِ المحطات الست! يمكنك تجربة التحدي النهائي الاختياري، أو الانتقال مباشرة إلى القياس البعدي.", "celebrate");
  }

  function library(kind) {
    if (kind === "podcast") {
      modal(`<h2 class="h-ic">${I("audio", 40)} بودكاست: دليل قراءة وكتابة الملفات في بايثون</h2><audio controls preload="none" src="media/audio/podcast-files-guide.m4a" style="width:100%"></audio>
        <p class="small muted">تسجيل صوتي من إعداد المعلمة (نحو 11 دقيقة). النص المرافق لكل مفهوم موجود داخل المحطات في المسار السمعي.</p>`);
    } else if (kind === "comic") {
      modal(`<h2 class="h-ic">${I("comic", 40)} لغز الذاكرة الضائعة: مغامرة ملفات بايثون</h2>${[1, 2, 3, 4, 5].map(n => `<img src="media/comic/page${n}.jpg" alt="الصفحة ${n} من القصة المصورة" loading="lazy" style="width:100%;margin-bottom:10px;border-radius:12px">`).join("")}<p class="note warn">تصحيح في الصفحة 5: الدالة التي تحوّل الأرقام إلى نصوص هي <code>str()</code>.</p>`);
    } else if (kind === "visuals") {
      modal(`<h2 class="h-ic">${I("folder", 40)} ملخص الدرس المصور</h2><p class="small muted">رسم واحد لكل ناتج تعلم، يلخص الفكرة الأساسية مع سطر الكود الحقيقي.</p>${C.OUTCOMES.map(o => `<h3 style="margin-top:16px">${o.n}. ${o.title}</h3><div class="lv-wrap">${Visuals.render(o.id)}</div>`).join("")}`);
    } else {
      modal(`<h2 class="h-ic">${I("video", 40)} ${MEDIA[kind].title}</h2><video controls playsinline preload="metadata" src="${MEDIA[kind].video}" style="width:100%;border-radius:12px"><track kind="captions" srclang="ar" label="العربية" src="${MEDIA[kind].srt.replace(".srt", ".vtt")}" default></video>`);
    }
    progressEvent("", kind, "library_open", kind);
  }

  /* ----- 5) المحطة: المحتوى حسب المسار + سؤال التحقق ----- */
  function station(oid) {
    const s = ST(), o = C.OUTCOMES.find(x => x.id === oid), os = stationState(oid);
    if (!o) return map();
    let current = s.primaryPath;
    app.innerHTML = `
      <section class="panel">
        <div class="station-head"><div class="si">${I(OIC[o.id], 58)}</div><div><div class="small muted">المحطة ${o.n} من 6 · ${o.station}</div><h2 style="margin:2px 0 4px">${o.title}</h2><p class="goal">${o.goal}</p></div><button class="btn ghost sm back" id="backMap">${I("map", 20)} الخريطة</button></div>
        <h3 style="margin-top:18px">اختاري بوابة التعلم</h3>
        <div class="gates" role="tablist" aria-label="مسارات التعلم">${Object.values(C.PATHS).map(p => `<button class="gate" role="tab" aria-selected="false" data-p="${p.id}">${p.id === s.primaryPath ? '<span class="star">مسارك</span>' : ""}<span class="done" data-done="${p.id}"></span><span class="gi">${I(p.icon, 54)}</span><b>${p.name}</b><small>${p.desc}</small></button>`).join("")}</div>
        <p class="path-note small muted" id="pathNote"></p>
        <div id="pathBody"></div>
        <div class="row" style="margin-top:12px"><span id="actState"></span></div>
      </section>
      <section class="panel quiz" id="quizCard"></section>`;
    document.getElementById("backMap").onclick = () => go("map");
    const tabs = app.querySelectorAll("[data-p]");
    tabs.forEach(t => t.onclick = () => openPath(t.dataset.p));
    openPath(current);
    renderQuiz();
    say(`محطة «${o.station}». ${o.goal} ${os.status === "not_started" ? "ابدئي بالمحتوى، وسيظهر سؤال التحقق بعد إكمال النشاط." : ""}`, "explain");

    function openPath(p) {
      current = p;
      setScene(p === "readwrite" ? "rw" : "lab");
      tabs.forEach(t => { const on = t.dataset.p === p; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
      document.getElementById("pathNote").textContent = p === s.primaryPath ? "أنتِ في مسارك الأساسي." : "تستكشفين مساراً إضافياً. يمكنك العودة إلى مسارك في أي وقت.";
      if (p !== s.primaryPath && !s.extraPaths.includes(p)) { s.extraPaths.push(p); award("explorer"); }
      if (!os.exposed.includes(p)) {
        os.exposed.push(p);
        progressEvent(oid, p, p === s.primaryPath ? "exposed" : "explored", "");
        if (os.status === "not_started") { os.status = "exposed"; addXP(5); }
      }
      save();
      renderPath(document.getElementById("pathBody"), o, p, () => activityDone(p));
      refreshAct();
    }
    function refreshAct() {
      const el = document.getElementById("actState");
      el.innerHTML = os.completed.length ? `<span class="done-badge">${I("check", 20)} أكملتِ نشاط التعلم (${os.completed.map(x => C.PATHS[x].short).join("، ")})</span>` : `<span class="small muted">أكملي نشاط المسار ليظهر سؤال التحقق.</span>`;
      app.querySelectorAll("[data-done]").forEach(d => d.innerHTML = os.completed.includes(d.dataset.done) ? I("check", 22, "مكتمل") : "");
    }
    function activityDone(p) {
      if (os.completed.includes(p)) return;
      os.completed.push(p);
      if (C.STATUS[os.status].rank < 2) os.status = "completed";
      progressEvent(oid, p, "activity_completed", "");
      addXP(20, "أكملتِ نشاط التعلم");
      save(); refreshAct();
      if (os.completed.length === 1 && !(os.first && os.first.finished)) {
        say("أكملتِ نشاط التعلم! تذكّري: إكمال النشاط لا يعني الإتقان. أثبتي فهمك في سؤال التحقق بالأسفل.", "encourage");
        renderQuiz();
        setTimeout(() => document.getElementById("quizCard").scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }), 400);
      }
    }

    /* ---- سؤال التحقق التكويني مع التلميحات المتدرجة ---- */
    function hintBox(n, text) { return `<div class="fb hint"><span class="fi">${I("hint", 30)}</span><div><b>تلميح بايت ${n}:</b> ${text}</div></div>`; }
    function renderQuiz() {
      const qc = document.getElementById("quizCard");
      qc.classList.remove("locked");
      if (!os.completed.length && !os.first) {
        qc.classList.add("locked");
        qc.innerHTML = `<h3 class="h-ic">${I("lock", 34)} سؤال التحقق</h3><p class="muted">يظهر بعد إكمال نشاط التعلم في أي مسار.</p>`; return;
      }
      const phase = os.first && os.first.finished ? (os.needsReview && !(os.retry && os.retry.finished) ? "retry" : "done") : "first";
      if (phase === "done") return quizSummary(qc);
      if (phase === "retry" && !os.reviewed) return reviewGate(qc);
      const item = phase === "first" ? o.quiz : o.retry;
      const rec = os[phase] || (os[phase] = { item: item.id, attempts: 0, hints: 0, firstAnswer: null, chosen: [], startedAt: Date.now(), finished: false });
      const order = rec.order || (rec.order = shuffleIdx(item.options.length));
      save();
      qc.innerHTML = `<div class="qhead"><h3 class="h-ic">${I("test", 34)} سؤال التحقق ${phase === "retry" ? "(إعادة بعد المراجعة)" : ""}</h3><span class="tag" id="attTag">المحاولة ${Math.min(rec.attempts + 1, 3)} من 3</span></div>
        <p class="q">${esc(item.text)}</p>
        <div class="opts">${order.map((i, k) => `<button class="opt ${rec.chosen.includes(i) ? "wrong struck" : ""}" data-i="${i}" ${rec.chosen.includes(i) ? "disabled" : ""}><span class="k">${LETTERS[k]}</span><span class="${/[a-z()]/.test(item.options[i]) ? "mono" : ""}">${esc(item.options[i])}</span></button>`).join("")}</div>
        <div id="qfb" aria-live="polite">${rec.hints ? hintBox(rec.hints, o.hints[rec.hints - 1]) : ""}</div>`;
      qc.querySelectorAll("[data-i]").forEach(b => b.onclick = () => answer(+b.dataset.i, b, item, rec, phase));
    }
    function answer(i, btn, item, rec, phase) {
      if (rec.finished) return;
      rec.attempts++;
      if (rec.firstAnswer === null) { rec.firstAnswer = i; rec.firstSeconds = Math.round((Date.now() - rec.startedAt) / 1000); }
      const fb = document.getElementById("qfb");
      if (i === item.answer) {
        rec.finished = true; rec.correct = true;
        btn.classList.add("right");
        const independent = phase === "first" && rec.attempts === 1;
        rec.mastery = independent ? "mastered_independent" : "mastered_supported";
        os.status = rec.mastery; os.needsReview = false;
        fb.innerHTML = `<div class="fb ok"><span class="fi">${I("check", 30)}</span><div><b>${B.praise(s.name)}</b> ${B.explain(item.id)}<br><span class="small">${independent ? "إتقان مستقل في سؤال التحقق." : "إتقان بمساندة: وصلتِ إلى الإجابة بعد التلميح."}</span></div></div>`;
        say(`${B.praise()} ${B.explain(item.id)}`, "success");
        confetti(); addXP(independent ? 50 : 30, independent ? "إتقان مستقل" : "إتقان بمساندة");
        award(o.id); if (phase === "retry") award("persist");
        finishRecord(item, rec, phase);
        setTimeout(() => quizSummary(document.getElementById("quizCard"), true), 2200);
      } else {
        rec.chosen.push(i);
        const mis = (item.mis || {})[i];
        if (mis) { s.misconceptions.push({ code: mis, item: item.id, outcome: o.id, at: S.now() }); }
        btn.classList.add("wrong", "struck"); btn.disabled = true;
        if (rec.attempts < 3) {
          rec.hints = rec.attempts; // تلميح 1 بعد الخطأ الأول، تلميح 2 بعد الثاني
          const h = o.hints[rec.hints - 1];
          fb.innerHTML = hintBox(rec.hints, h);
          say(h, "hint");
          const t = document.getElementById("attTag"); if (t) t.textContent = `المحاولة ${Math.min(rec.attempts + 1, 3)} من 3`;
          diagnoseNow(mis);
        } else {
          rec.finished = true; rec.correct = false; rec.hints = 3; rec.mastery = "needs_review";
          os.needsReview = true;
          if (phase === "first" && C.STATUS[os.status].rank < 2) os.status = "completed";
          const alt = B.suggestAlt(s.primaryPath, os.support.concat(os.completed));
          fb.innerHTML = `<div class="fb bad"><span class="fi">${I("book", 30)}</span><div><b>تلميح بايت 3 (الشرح والحل):</b> ${o.hints[2]}</div></div>
            <div class="note info" style="margin-top:8px">${I("sync", 24)}<span>هذا المفهوم يحتاج مراجعة. أقترح عليك <b>${alt.label}</b>، ثم أعيدي المحاولة بسؤال جديد.</span></div>`;
          say(`لا بأس، التعلّم محاولات! ${o.hints[2]} أقترح عليك ${alt.label} ثم نعيد المحاولة معاً.`, "error");
          finishRecord(item, rec, phase);
          setTimeout(() => renderQuiz(), 2600);
        }
      }
      save();
    }
    function diagnoseNow(mis) {
      if (!mis) return;
      const d = B.diagnose(s).find(x => x.code === mis);
      if (d && d.n >= 2) {
        const alt = B.suggestAlt(s.primaryPath, os.support.concat(os.completed));
        setTimeout(() => {
          say(`لاحظتُ تكرار «${d.t}». هل تجربين ${alt.label}؟ <button class="mini" id="altNow">افتحي الدعم</button>`, "think", { open: true });
          const b = document.getElementById("altNow"); if (b) b.onclick = () => support(alt.path);
        }, 1800);
      }
    }
    function finishRecord(item, rec, phase) {
      S.record("Formative_Assessment", `${s.sessionId}|${o.id}|${phase}`, {
        class_name: s.cls, outcome: o.id, outcome_title: o.title, item_id: item.id, phase,
        first_answer: LETTERS[rec.order.indexOf(rec.firstAnswer)] + " · " + item.options[rec.firstAnswer], first_correct: rec.firstAnswer === item.answer ? 1 : 0,
        attempts: rec.attempts, hints_used: rec.correct ? rec.attempts - 1 : 3, final_correct: rec.correct ? 1 : 0,
        response_seconds: rec.firstSeconds, mastery_status: rec.mastery, misconceptions: s.misconceptions.filter(m => m.item === item.id).map(m => m.code).join(","),
        primary_path: s.primaryPath, paths_completed: os.completed.join(","), support_used: os.support.join(",")
      });
      progressEvent(o.id, "", "quiz_" + phase, rec.mastery);
    }
    function reviewGate(qc) {
      const alt = B.suggestAlt(s.primaryPath, os.support.concat(os.completed));
      qc.innerHTML = `<h3 class="h-ic">${I("sync", 34)} مراجعة قبل إعادة المحاولة</h3><p>راجعي المفهوم بوسيلة بديلة، ثم أجيبي عن سؤال جديد يقيس الناتج نفسه. ستُسجَّل المحاولة الأولى والنتيجة النهائية كلٌّ على حدة.</p>
        <div class="row"><button class="btn secondary" id="supBtn">${I(C.PATHS[alt.path].icon, 24)} ${alt.label}</button>${Object.values(C.PATHS).filter(p => p.id !== alt.path).map(p => `<button class="btn ghost sm" data-sup="${p.id}">${I(p.icon, 20)} ${p.short}</button>`).join("")}</div>
        <div class="row" style="margin-top:12px"><button class="btn primary" id="retryBtn" disabled>أعيدي المحاولة</button> <span class="small muted">يُفتح بعد مراجعة إحدى الوسائل.</span></div>`;
      document.getElementById("supBtn").onclick = () => support(alt.path);
      qc.querySelectorAll("[data-sup]").forEach(b => b.onclick = () => support(b.dataset.sup));
      document.getElementById("retryBtn").onclick = () => { os.reviewed = true; save(); renderQuiz(); };
      if (os.support.length) document.getElementById("retryBtn").disabled = false;
    }
    function support(p) {
      if (!os.support.includes(p)) os.support.push(p);
      progressEvent(oid, p, "support_opened", "alt_modality");
      save();
      const m = modal(`<h2 class="h-ic">${I(C.PATHS[p].icon, 40)} دعم إضافي: ${o.title}</h2><div id="supBody"></div>`, () => { const r = document.getElementById("retryBtn"); if (r) r.disabled = false; });
      renderPath(m.el.querySelector("#supBody"), o, p, () => activityDone(p));
      const r = document.getElementById("retryBtn"); if (r) r.disabled = false;
    }
    function quizSummary(qc, fresh) {
      const f = os.first || {}, r = os.retry;
      const stt = C.STATUS[os.status];
      qc.innerHTML = `<h3 class="h-ic">${I(os.status.startsWith("mastered") ? "trophy" : "progress", 34)} نتيجة سؤال التحقق</h3><div class="row"><span class="pill ${STATUS_CLS[os.status]}">${stt.t}</span>${os.needsReview ? '<span class="pill rev">يحتاج مراجعة</span>' : ""}</div>
        <p class="small">المحاولة الأولى: ${f.correct && f.attempts === 1 ? "صحيحة من أول مرة" : f.correct ? `صحيحة بعد ${f.attempts - 1} تلميح` : "لم تصل إلى الإجابة"}${r ? ` · إعادة المحاولة: ${r.finished ? (r.correct ? "صحيحة" : "تحتاج مراجعة إضافية") : "لم تكتمل"}` : ""}</p>
        <div class="row">${os.needsReview && !(r && !r.finished) ? `<button class="btn secondary sm" id="reReview">مراجعة وإعادة المحاولة</button>` : ""}
        <button class="btn primary" id="nextSt">${o.n < 6 ? `المحطة التالية ${I("arrow", 20)}` : `العودة إلى الخريطة ${I("arrow", 20)}`}</button></div>`;
      document.getElementById("nextSt").onclick = () => { if (o.n < 6) { s.currentStation = C.OUTCOMES[o.n].id; go("station", s.currentStation); } else go("map"); };
      const rr = document.getElementById("reReview");
      if (rr) rr.onclick = () => { if (os.retry && os.retry.finished) { os.retry = null; } os.reviewed = false; save(); reviewGate(qc); };
      if (fresh) s.lastCompletedStage = "station_" + o.id;
    }
  }

  /* ---------- محتوى كل مسار ---------- */
  let srtCache = {};
  async function loadSrt(key) {
    if (srtCache[key]) return srtCache[key];
    try {
      const t = await (await fetch(MEDIA[key].srt)).text();
      const toS = x => { const [h, m, r] = x.split(":"); return +h * 3600 + +m * 60 + parseFloat(r.replace(",", ".")); };
      srtCache[key] = t.replace(/\r/g, "").split(/\n\n+/).map(b => b.split("\n")).filter(l => l.length >= 3).map(l => { const [a, z] = l[1].split(" --> "); return { s: toS(a), e: toS(z), t: l.slice(2).join(" ") }; });
    } catch (e) { srtCache[key] = []; }
    return srtCache[key];
  }
  /* يتتبع الثواني المشاهدة فعلياً داخل المقطع، والإكمال عند 70% */
  function trackRange(media, range, meterEl, onDone) {
    const [a, b] = range, len = b - a, seen = new Set(); let fired = false, prev = null;
    media.addEventListener("loadedmetadata", () => { if (media.currentTime < a || media.currentTime > b) media.currentTime = a; }, { once: true });
    media.addEventListener("seeking", () => { prev = null; });
    media.addEventListener("timeupdate", () => {
      const t = media.currentTime;
      if (t >= a && t <= b && !media.paused && !media.seeking) {
        // نحتسب الثواني التي مرّت فعلاً بين تحديثين متتاليين (القفز بالمؤشر لا يُحتسب)
        if (prev !== null && t > prev && t - prev <= 1.5 * Math.max(1, media.playbackRate)) { for (let x = Math.floor(prev); x <= Math.floor(t); x++) if (x >= a && x < b) seen.add(x); }
        else seen.add(Math.floor(t));
        prev = t;
      }
      if (t > b + .3) { media.pause(); media.currentTime = b; }
      const p = Math.min(100, Math.round(seen.size / len * 100));
      meterEl.querySelector("i").style.width = p + "%"; meterEl.querySelector("b").textContent = p + "%";
      if (!fired && p >= 70) { fired = true; onDone(); }
    });
    media.addEventListener("play", () => { if (media.currentTime < a - .5 || media.currentTime >= b) media.currentTime = a; });
  }
  const fmt = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
  function meterHTML(label) { return `<div class="meter media-meter"><span>${label}</span><div class="progressbar"><i style="width:0"></i></div><b>0%</b></div>`; }

  function renderPath(el, o, p, done) {
    if (p === "visual") {
      el.innerHTML = `<div class="tabs" role="tablist"><button class="tab on" data-v="files">${I("video", 22)} فيديو الملفات في بايثون (${fmt(o.video.files[0])}–${fmt(o.video.files[1])})</button><button class="tab" data-v="mystery">${I("video", 22)} فيديو لغز الذاكرة الضائعة (${fmt(o.video.mystery[0])}–${fmt(o.video.mystery[1])})</button></div>
        <div class="media" id="vbox"></div>
        <h3 class="h-ic" style="margin-top:18px">${I("folder", 30)} ملخص الدرس المصور</h3>
        <p class="small muted">رسم يلخص فكرة هذه المحطة: اقرئيه من اليمين إلى اليسار، ولاحظي سطر الكود الحقيقي أسفل كل خطوة.</p>
        <div class="lv-wrap" tabindex="0" role="button" aria-label="تكبير الرسم">${Visuals.render(o.id)}</div><p class="lv-hint small muted">اسحبي الرسم أفقياً لرؤيته كاملاً، أو انقري عليه لتكبيره.</p>`;
      const lv = el.querySelector(".lv-wrap");
      const zoom = () => modal(`<h2 class="h-ic">${I("folder", 36)} ${o.title}</h2><div class="lv-wrap">${Visuals.render(o.id)}</div>`);
      lv.onclick = zoom; lv.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); zoom(); } };
      const show = key => {
        el.querySelectorAll("[data-v]").forEach(t => t.classList.toggle("on", t.dataset.v === key));
        const r = o.video[key];
        el.querySelector("#vbox").innerHTML = `<video controls playsinline preload="metadata" src="${MEDIA[key].video}#t=${r[0]},${r[1]}"><track kind="captions" srclang="ar" label="العربية" src="${MEDIA[key].srt.replace(".srt", ".vtt")}" default></video>${meterHTML("شاهدتِ من هذا المقطع")}<p class="small muted">يكتمل النشاط بعد مشاهدة 70% من المقطع.</p>`;
        trackRange(el.querySelector("video"), r, el.querySelector(".meter"), done);
      };
      el.querySelectorAll("[data-v]").forEach(t => t.onclick = () => show(t.dataset.v));
      show("files");
    }
    if (p === "auditory") {
      const r = o.audio.range;
      el.innerHTML = `<div class="grid2"><div><h3 class="h-ic">${I("audio", 30)} شرح بصوت المعلمة (${fmt(r[0])}–${fmt(r[1])})</h3><div class="media"><audio controls preload="metadata" src="${MEDIA.files.audio}#t=${r[0]},${r[1]}"></audio></div>${meterHTML("استمعتِ")}
          <p class="small muted">يكتمل النشاط بعد الاستماع إلى 70% من المقطع. انقري على أي سطر للانتقال إليه.</p></div>
          <div><h3 class="h-ic">${I("file", 30)} النص المرافق</h3><div class="transcript" id="tr">…</div></div></div>
        <div class="note info" style="margin-top:14px">${I("robot", 34)}<div style="flex:1"><div class="row between"><b>خلاصة بايت</b>${B.hasArabicVoice() ? `<button class="btn sm secondary" id="ttsBtn">${I("sound", 20)} استمعي إلى بايت</button>` : `<span class="small muted">(لا يتوفر صوت عربي في هذا المتصفح، اقرئي الخلاصة)</span>`}</div><p style="margin:6px 0 0">${C.BYTE_TALK[o.id]}</p></div></div>
        <p class="small" style="margin-top:12px"><button class="btn ghost sm" id="podLink">${I("audio", 20)} البودكاست الكامل: دليل قراءة وكتابة الملفات في بايثون</button></p>`;
      const au = el.querySelector("audio");
      trackRange(au, r, el.querySelector(".meter"), done);
      loadSrt("files").then(lines => {
        const ls = lines.filter(l => l.e > r[0] && l.s < r[1]);
        const tr = el.querySelector("#tr");
        tr.innerHTML = ls.map(l => `<p data-s="${l.s}" tabindex="0">${esc(l.t)}</p>`).join("") || "<p>—</p>";
        tr.querySelectorAll("p[data-s]").forEach(pp => { pp.onclick = () => { au.currentTime = +pp.dataset.s; au.play(); }; pp.onkeydown = e => { if (e.key === "Enter") pp.onclick(); }; });
        au.addEventListener("timeupdate", () => { tr.querySelectorAll("p[data-s]").forEach((pp, i) => { const on = au.currentTime >= ls[i].s && au.currentTime < ls[i].e + .2; if (on && !pp.classList.contains("now")) { pp.classList.add("now"); pp.scrollIntoView({ block: "nearest" }); } else if (!on) pp.classList.remove("now"); }); });
      });
      const tb = el.querySelector("#ttsBtn"); if (tb) tb.onclick = () => B.speak(C.BYTE_TALK[o.id]);
      el.querySelector("#podLink").onclick = e => { e.preventDefault(); library("podcast"); };
    }
    if (p === "readwrite") {
      el.innerHTML = `<div class="grid2"><div class="comic">${o.comic.map(n => `<img src="media/comic/page${n}.jpg" alt="القصة المصورة، الصفحة ${n}" data-z="${n}" loading="lazy" tabindex="0">`).join("")}${o.comic.includes(5) ? `<p class="note warn">تصحيح في القصة: الدالة التي تحوّل الأرقام إلى نصوص هي <code>str()</code>.</p>` : ""}</div>
        <div><h3 class="h-ic">${I("book", 30)} الخلاصة</h3><ul class="summary">${o.summary.map(x => `<li>${esc(x).replace(/(open|close|read|readline|readlines|write|replace|str|int)\(\)/g, "<code>$1()</code>")}</li>`).join("")}</ul>
        <h3 class="h-ic">${I("code", 30)} مثال من الكود</h3><pre dir="ltr"><code>${esc(o.code)}</code></pre></div></div>
        <div class="note info" style="margin-top:14px;display:block"><h3 class="h-ic" style="margin-top:0">${I("write", 30)} نشاط الكتابة</h3><p>${o.write.prompt}</p><input type="text" class="mono" id="wIn" dir="ltr" autocomplete="off" spellcheck="false" aria-label="اكتبي سطر الكود"><div class="row" style="margin-top:8px"><button class="btn sm" id="wChk">تحقق</button><span id="wFb" class="small" aria-live="polite"></span></div></div>`;
      let tries = 0;
      el.querySelectorAll("[data-z]").forEach(im => { im.onclick = () => modal(`<img src="${im.src}" style="width:100%" alt="${im.alt}">`); im.onkeydown = e => { if (e.key === "Enter") im.onclick(); }; });
      el.querySelector("#wChk").onclick = () => {
        const v = el.querySelector("#wIn").value.replace(/[“”]/g, '"');
        tries++;
        const ok = o.write.accept.some(r => r.test(v));
        const fb = el.querySelector("#wFb");
        if (ok) { fb.innerHTML = `<span class="tag ok">${I("check", 18)} صحيح!</span>`; done(); }
        else if (tries >= 2) { fb.innerHTML = `الإجابة النموذجية: <code dir="ltr">${esc(o.write.model)}</code>، قارنيها بما كتبتِ.`; done(); }
        else fb.innerHTML = `<span class="tag warn">راجعي الخلاصة والمثال وحاولي مرة أخرى.</span>`;
      };
    }
    if (p === "kinesthetic") {
      el.innerHTML = `<div id="labHost"></div><div class="row" style="margin-top:12px"><button class="btn ghost sm" id="simBtn">${I("sim", 22)} افتحي المحاكي الموسّع (المحطة ${o.sim})</button><span class="small muted">مختبر إضافي من إعداد المعلمة.</span></div>`;
      Labs.render(el.querySelector("#labHost"), o.id, done, (t, m) => say(t, m));
      el.querySelector("#simBtn").onclick = () => {
        const m = modal(`<h2 class="h-ic">${I("sim", 40)} المحاكي التفاعلي الموسّع</h2><p class="small">انتقلي إلى المحطة ${o.sim} داخل المحاكي.</p><iframe class="sim-frame" src="simulator.html#station-${o.sim}" title="المحاكي التفاعلي"></iframe>`, () => {
          try { const chip = m.el.querySelector("iframe").contentDocument.getElementById("progress-count-chip"); if (chip) progressEvent(o.id, "kinesthetic", "simulator_progress", chip.textContent.trim()); } catch (e) {}
        });
        progressEvent(o.id, "kinesthetic", "simulator_open", "station " + o.sim);
      };
    }
  }

  /* ----- 6) التحدي التطبيقي (اختياري) ----- */
  function challenge() {
    const s = ST();
    say("التحدي اختياري! اسحبي كل بطاقة إلى الفراغ المناسب في البرنامج (أو انقري البطاقة ثم الفراغ)، ثم اضغطي «تشغيل والتحقق».", "explain");
    Challenge.render(app, {
      state: s, persist: save, say: (t, m) => say(t, m),
      onAttempt: (att, ev, errText) => {
        const rub = att.type === "advanced" ? C.CHALLENGE.rubricAdv : C.CHALLENGE.rubric;
        S.record("Practical_Challenge", `${s.sessionId}|${att.n}`, {
          class_name: s.cls, attempt_no: att.n, challenge_type: att.type || "simple", mode: att.mode,
          c1: ev.crit.c1 ? 1 : 0, c2: ev.crit.c2 ? 1 : 0, c3: ev.crit.c3 ? 1 : 0, c4: ev.crit.c4 ? 1 : 0,
          criteria: rub.map(c => c.t).join(" | "),
          score: ev.score, max_score: 4, passed: ev.passed ? 1 : 0, sum: ev.sum ?? "", average: ev.avg ?? "", error_type: att.error || "", seconds: att.seconds, code: att.code
        });
        if (ev.passed) {
          if (!s.challenge.passed) { s.challenge.passed = true; addXP(100, "اجتزتِ التحدي!"); award("challenge"); confetti(); }
          say(att.type === "advanced" ? `لغز محلول يا ${esc(s.name)}! المجموع 453 والمتوسط 90.6، والنتائج محفوظة والملف مغلق.` : `أنقذتِ الملف يا ${esc(s.name)}! قرأتِه، ثم أضفتِ 95 في نهايته دون حذف الدرجات، وأغلقتِه. أنتِ منقذة البيانات!`, "celebrate");
          s.lastCompletedStage = "challenge";
        } else {
          const failed = s.challenge.attempts.filter(a => !a.passed).length;
          const first = ev.notes[0] || errText;
          say(`${errText ? errText + " " : ""}${!errText && first ? first + " " : ""}${failed >= 2 ? "خذي وقتك، وراجعي ملخص الدرس المصور إن احتجتِ." : "عدّلي وأعيدي التشغيل، أنا معك."}`, failed >= 2 ? "think" : "error");
          if (ev.notes.some(n => /close/.test(n))) s.misconceptions.push({ code: "forgot_close", item: "challenge", outcome: "O6", at: S.now() });
          if (ev.notes.some(n => /"w"/.test(n))) s.misconceptions.push({ code: "w_vs_a", item: "challenge", outcome: "O5", at: S.now() });
        }
        save();
      },
      onDone: () => go("post")
    });
  }

  /* ----- 7) رضا المستفيدة (لا يدخل في الدرجة) ----- */
  function survey() {
    const s = ST();
    if (s.survey) return go("report");
    let rating = 0, helped = null;
    app.innerHTML = `<section class="panel"><h2 class="h-ic">${I("star", 44)} كيف كانت تجربتك؟</h2><p class="small muted">هذه الأسئلة لتطوير التجربة فقط، ولا تدخل في أي درجة.</p>
      <h3 id="sq1">1. ${C.SATISFACTION.q1}</h3><div class="row" id="stars" role="radiogroup" aria-labelledby="sq1">${[1, 2, 3, 4, 5].map(n => `<button class="btn ghost rate" data-r="${n}" role="radio" aria-checked="false" aria-label="${n} من 5">${I("star", 22)}<b>${n}</b></button>`).join("")}</div>
      <h3 style="margin-top:18px" id="sq2">2. ${C.SATISFACTION.q2}</h3><div class="row" id="helped" role="radiogroup" aria-labelledby="sq2">${C.SATISFACTION.q2opts.map((t, i) => `<button class="btn ghost" data-h="${i}" role="radio" aria-checked="false">${t}</button>`).join("")}</div>
      <label class="f" for="cmt">تعليق اختياري</label><textarea id="cmt" rows="3" maxlength="500" placeholder="ما الذي أعجبك؟ ما الذي نحسّنه؟"></textarea>
      <div class="err" id="sErr" aria-live="assertive"></div><button class="btn primary" id="sSend" style="margin-top:10px">إرسال</button></section>`;
    say("سؤالان أخيران عن رأيك في التجربة. رأيك لا يؤثر في أي درجة.", "encourage");
    const pick = (sel, attr, v) => app.querySelectorAll(sel).forEach(x => { const on = +x.dataset[attr] === v; x.classList.toggle("secondary", on); x.classList.toggle("ghost", !on); x.setAttribute("aria-checked", on); });
    app.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { rating = +b.dataset.r; pick("[data-r]", "r", rating); });
    app.querySelectorAll("[data-h]").forEach(b => b.onclick = () => { helped = +b.dataset.h; pick("[data-h]", "h", helped); });
    document.getElementById("sSend").onclick = () => {
      if (!rating || helped === null) { document.getElementById("sErr").textContent = "اختاري التقييم وأجيبي عن السؤال الثاني."; return; }
      s.survey = { rating, helped: C.SATISFACTION.q2opts[helped], comment: document.getElementById("cmt").value.trim(), at: S.now() };
      S.record("Satisfaction_Survey", s.sessionId, { class_name: s.cls, rating, helped: s.survey.helped, comment: s.survey.comment });
      s.lastCompletedStage = "survey";
      go("report");
    };
  }

  /* ----- 8) التقرير الشخصي والشهادة ----- */
  function summarize(s) {
    const mastered = C.OUTCOMES.filter(o => ["mastered_independent", "mastered_supported"].includes(s.outcomes[o.id].status));
    const indep = C.OUTCOMES.filter(o => s.outcomes[o.id].status === "mastered_independent");
    const review = C.OUTCOMES.filter(o => s.outcomes[o.id].needsReview || C.STATUS[s.outcomes[o.id].status].rank < 3);
    const hints = C.OUTCOMES.reduce((n, o) => n + ((s.outcomes[o.id].first || {}).correct ? (s.outcomes[o.id].first.attempts - 1) : (s.outcomes[o.id].first ? 3 : 0)) + ((s.outcomes[o.id].retry || {}).correct ? s.outcomes[o.id].retry.attempts - 1 : (s.outcomes[o.id].retry && s.outcomes[o.id].retry.finished ? 3 : 0)), 0);
    const best = s.challenge.best;
    return { mastered, indep, review, hints, best, pre: s.pre, post: s.post, diff: s.pre && s.post ? s.post.pct - s.pre.pct : null };
  }
  function challengeStatus(s, R) {
    if (s.challenge.passed) return "اجتازت";
    if (s.challenge.attempts.length) return "حاولت ولم تجتز بعد";
    return "لم تحاوله (اختياري)";
  }
  function report() {
    const s = ST(), R = summarize(s);
    if (!s.cert) {
      s.cert = { id: "FL-" + s.sessionId.slice(-8).toUpperCase(), issuedAt: S.now() };
      s.lastCompletedStage = "report";
      if (s.badges.length >= 1) award("start");
    }
    const minutes = Math.round(s.activeMs / 60000);
    S.record("Learning_Impact", s.sessionId, {
      class_name: s.cls, preference: s.prefs ? s.prefs.preference : "", primary_path: s.primaryPath, extra_paths: s.extraPaths.join(","),
      pre_score: s.pre ? s.pre.score : "", pre_percent: s.pre ? s.pre.pct : "", post_score: s.post ? s.post.score : "", post_percent: s.post ? s.post.pct : "", diff_pp: R.diff ?? "",
      mastered_independent: R.indep.length, mastered_supported: R.mastered.length - R.indep.length, needs_review: R.review.map(o => o.id).join(","),
      activities_completed: C.OUTCOMES.filter(o => s.outcomes[o.id].completed.length).length, challenge_best_score: R.best ? R.best.score : 0, challenge_passed: s.challenge.passed ? 1 : 0,
      challenge_attempts: s.challenge.attempts.length, hints_total: R.hints, active_minutes: minutes, xp: s.xp, badges: s.badges.join(",")
    });
    S.record("Certificates", s.sessionId, {
      cert_id: s.cert.id, student_name: s.name, class_name: s.cls, issued_at: s.cert.issuedAt, journey_completed: s.post ? 1 : 0,
      pre_percent: s.pre ? s.pre.pct : "", post_percent: s.post ? s.post.pct : "", challenge_status: challengeStatus(s, R),
      outcomes_mastered: R.mastered.map(o => o.id).join(","), outcomes_independent: R.indep.map(o => o.id).join(",")
    });
    save(); S.snapshot();
    const diag = B.diagnose(s);
    const bestRub = R.best ? (R.best.type === "advanced" ? C.CHALLENGE.rubricAdv : C.CHALLENGE.rubric) : null;
    const kpi = (ic, l, v, sub = "") => `<div class="kpi">${I(ic, 30)}<div class="l">${l}</div><div class="v">${v}</div>${sub ? `<div class="l">${sub}</div>` : ""}</div>`;
    app.innerHTML = `
      <section class="panel"><div class="row between wrap-gap"><h2 class="h-ic">${I("progress", 44)} تقرير رحلة ${esc(s.name)}</h2><div class="row noprint"><button class="btn sm" id="printAll">${I("print", 20)} طباعة التقرير</button><button class="btn ghost sm" id="rMap">${I("map", 20)} الخريطة</button></div></div>
        <div class="kpis">
          ${kpi("home", "الفصل", esc(s.cls))}
          ${kpi(C.PATHS[s.prefs.preference].icon, "تفضيل تقديم المحتوى", C.PATHS[s.prefs.preference].short)}
          ${kpi("map", "المسارات المستخدمة", [s.primaryPath].concat(s.extraPaths).map(p => C.PATHS[p].short).join("، "))}
          ${kpi("test", "القبلي", s.pre ? s.pre.score + "/2" : "—", s.pre ? s.pre.pct + "%" : "")}
          ${kpi("test", "البعدي", s.post ? s.post.score + "/2" : "—", s.post ? s.post.pct + "%" : "")}
          ${kpi("progress", "الفرق", R.diff === null ? "—" : (R.diff > 0 ? "+" : "") + R.diff, "نقطة مئوية")}
          ${kpi("challenge", "التحدي (اختياري)", R.best ? R.best.score + "/4" : "—", challengeStatus(s, R))}
          ${kpi("sync", "زمن التعلم الفعلي", minutes, "دقيقة")}
        </div>
        <p class="small muted" style="margin-top:10px">القياس القبلي والبعدي سؤالان فقط لكل منهما؛ هو مؤشر أولي للتغير، ولا يكفي وحده للحكم على إتقان النواتج الستة. أدلة الإتقان في أسئلة التحقق والتحدي أدناه.</p>
      </section>
      <section class="panel"><h3>نواتج التعلم الستة</h3><div class="scroll-x"><table class="t"><thead><tr><th>الناتج</th><th>الحالة</th><th>المحاولة الأولى</th><th>المحاولات</th><th>التلميحات</th><th>إعادة بعد المراجعة</th></tr></thead><tbody>
        ${C.OUTCOMES.map(o => { const os = s.outcomes[o.id], f = os.first || {}, r = os.retry; const stt = C.STATUS[os.status];
          return `<tr><td><b>${o.n}.</b> ${o.title}</td><td><span class="pill ${STATUS_CLS[os.status]}">${stt.t}</span>${os.needsReview ? ' <span class="pill rev">يحتاج مراجعة</span>' : ""}</td><td>${f.item ? (f.firstAnswer === o.quiz.answer ? "صحيحة" : "خاطئة") : "—"}</td><td>${f.attempts || "—"}</td><td>${f.item ? (f.correct ? f.attempts - 1 : 3) : "—"}</td><td>${r ? (r.finished ? (r.correct ? "صحيحة" : "خاطئة") : "لم تكتمل") : "—"}</td></tr>`; }).join("")}
      </tbody></table></div></section>
      <section class="grid2">
        <div class="panel"><h3 class="h-ic">${I("challenge", 30)} التحدي التطبيقي (أفضل محاولة)</h3>${R.best ? `<div class="rubric">${bestRub.map(c => `<div class="rub ${R.best.crit[c.id] ? "ok" : "no"}"><span class="s">${I(R.best.crit[c.id] ? "check" : "cross", 22, R.best.crit[c.id] ? "متحقق" : "غير متحقق")}</span><div><b>${c.t}</b></div></div>`).join("")}</div><p class="small muted">عدد المحاولات: ${s.challenge.attempts.length}</p>` : "<p>التحدي اختياري، ولم تُنفَّذ أي محاولة.</p>"}</div>
        <div class="panel"><h3 class="h-ic">${I("hint", 30)} مهارات تحتاج إلى مراجعة</h3>${R.review.length ? `<ul>${R.review.map(o => `<li>${o.title}</li>`).join("")}</ul>` : "<p>لا توجد. أحسنتِ!</p>"}
          ${diag.length ? `<p class="small"><b>ملاحظات بايت التشخيصية:</b> ${diag.slice(0, 4).map(d => `${d.t} (${d.n})`).join("، ")}</p>` : ""}</div>
      </section>
      <section class="panel"><h3 class="h-ic">${I("badge", 30)} الإنجازات والشارات</h3><div class="badges">${s.badges.map(k => C.BADGES[k]).filter(Boolean).map(b => `<span class="badge">${I(b.icon, 30)}<span>${b.t}</span></span>`).join("")}</div><p class="small">${s.xp} نقطة خبرة</p></section>
      <section class="panel cert-panel"><div class="row between wrap-gap noprint"><h3 class="h-ic">${I("cert", 34)} شهادة اجتياز رحلة التعلم</h3><button class="btn gold sm" id="printCert">${I("print", 20)} طباعة الشهادة فقط</button></div>${certificate(s, R)}</section>
      <section class="panel noprint"><p class="small">رمز جلستك للاستعادة: <b class="mono" dir="ltr">${s.resumeCode}-${s.sessionId.slice(-6)}</b> · رقم الشهادة: <b class="mono" dir="ltr">${s.cert.id}</b></p><button class="btn ghost sm" id="endBtn">إنهاء الجلسة على هذا الجهاز</button></section>`;
    document.getElementById("rMap").onclick = () => go("map");
    document.getElementById("printAll").onclick = () => window.print();
    document.getElementById("printCert").onclick = () => { document.body.classList.add("print-cert-only"); window.print(); setTimeout(() => document.body.classList.remove("print-cert-only"), 500); };
    document.getElementById("endBtn").onclick = () => { if (S.outboxSize() && S.online()) { say("ما زالت بعض السجلات بانتظار الإرسال. انتظري حتى يظهر «محفوظ» ثم أنهي الجلسة.", "error"); S.sync(); return; } S.endActive(); location.reload(); };
    const allM = R.mastered.length === 6;
    if (allM || s.challenge.passed) confetti();
    say(`هذا تقريرك يا ${esc(s.name)}! ${allM ? "أتقنتِ النواتج الستة في أسئلة التحقق." : `أتقنتِ ${R.mastered.length} من 6 نواتج، وأقترح مراجعة: ${R.review.map(o => o.title).join("، ")}.`} ${s.challenge.passed ? "واجتزتِ التحدي العملي. فخور بك!" : "والتحدي الاختياري متاح لك من الخريطة في أي وقت."}`, allM || s.challenge.passed ? "celebrate" : "encourage");
  }
  function certificate(s, R) {
    const d = new Date(s.cert.issuedAt);
    const date = d.toLocaleDateString("ar-SA-u-ca-gregory", { year: "numeric", month: "long", day: "numeric" });
    return `<div class="cert">
      <div class="small muted">${CFG.SCHOOL_NAME} · مادة المهارات الرقمية · الصف الثالث المتوسط</div>
      <div style="margin-top:8px">${I("cert", 64)}</div>
      <h2>شهادة اجتياز رحلة التعلم</h2><p>«رحلة إنقاذ الذاكرة الضائعة»، درس الملفات Files بلغة Python</p>
      <p>تشهد المعلمة بأن الطالبة</p><div class="nm">${esc(s.name)}</div><p>من فصل ${esc(s.cls)}</p>
      <p>${s.post ? "أكملت رحلة التعلم بمراحلها" : "شاركت في رحلة التعلم"}، وكانت نتائجها:</p>
      <ul>
        <li>القياس القبلي ${s.pre ? s.pre.score + "/2" : "—"} · القياس البعدي ${s.post ? s.post.score + "/2" : "—"}</li>
        <li>التحدي العملي (اختياري): ${s.challenge.passed ? "اجتازته بتحقيق المعايير الأربعة" : R.best ? `حققت ${R.best.score} من 4 معايير، ولم تجتزه بعد` : "لم تحاوله"}</li>
        <li>نواتج التعلم المتقنة في أسئلة التحقق (${R.mastered.length} من 6): ${R.mastered.length ? R.mastered.map(o => o.title + (s.outcomes[o.id].status === "mastered_supported" ? " (بمساندة)" : "")).join("، ") : "لا يوجد بعد"}</li>
      </ul>
      <div class="corner"><img class="stu-corner" src="${STUDENT_IMG.celebrate}" alt=""><div class="byte-corner" aria-hidden="true">${B.svg(s.challenge.passed || R.mastered.length === 6 ? "celebrate" : "success", 90)}</div></div>
      <div class="sig"><span>المعلمة: ${CFG.TEACHER_NAME}</span><span>رقم الشهادة: <span class="mono" dir="ltr">${s.cert.id}</span></span><span>${date}</span></div>
    </div>`;
  }

  /* ---------- البدء ---------- */
  B.mount();
  S.loadActive();   // تُحمَّل لمزامنة ما لم يُرسل، ولا تُفتح إلا باختيار الطالبة
  { document.getElementById("whoChip").classList.add("hidden"); document.getElementById("xpChip").classList.add("hidden"); welcome(); }
  S.sync();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
