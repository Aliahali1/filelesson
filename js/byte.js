/* =========================================================
   بايت Byte — وكيل تعليمي قائم على قواعد تعليمية محددة
   لا يتصل بأي نموذج ذكاء اصطناعي، ولا يرسل بيانات لأي خدمة خارجية.
   ========================================================= */
window.Byte = (function () {
  const C = window.CONTENT;

  /* ---------- الهوية البصرية: روبوت لؤلؤي بعينين سماويتين ---------- */
  function svg(mood = "neutral", size = 120) {
    const eyes = {
      neutral: `<rect x="62" y="70" width="16" height="22" rx="8" class="b-eye"/><rect x="102" y="70" width="16" height="22" rx="8" class="b-eye"/>`,
      happy:   `<path d="M60 84 q10 -14 20 0" class="b-eyeline"/><path d="M100 84 q10 -14 20 0" class="b-eyeline"/>`,
      cheer:   `<path d="M58 86 q12 -18 24 0" class="b-eyeline"/><path d="M98 86 q12 -18 24 0" class="b-eyeline"/><circle cx="54" cy="96" r="5" fill="#ff9db5" opacity=".55"/><circle cx="126" cy="96" r="5" fill="#ff9db5" opacity=".55"/>`,
      think:   `<rect x="62" y="74" width="16" height="16" rx="8" class="b-eye"/><rect x="102" y="70" width="16" height="22" rx="8" class="b-eye"/><circle cx="140" cy="44" r="4" class="b-dot"/><circle cx="150" cy="32" r="5.5" class="b-dot"/><circle cx="162" cy="18" r="7" class="b-dot"/>`,
      concern: `<path d="M60 74 l18 6" class="b-eyeline"/><path d="M120 74 l-18 6" class="b-eyeline"/><rect x="63" y="80" width="14" height="14" rx="7" class="b-eye"/><rect x="103" y="80" width="14" height="14" rx="7" class="b-eye"/>`,
      hint:    `<rect x="62" y="70" width="16" height="22" rx="8" class="b-eye"/><rect x="102" y="72" width="16" height="18" rx="8" class="b-eye"/><path d="M146 26 l6 -10 l6 10 z" fill="#ffd54a"/><circle cx="152" cy="34" r="9" fill="#ffd54a" opacity=".9"/>`
    };
    const mouth = {
      neutral: `<path d="M82 104 q8 6 16 0" class="b-mouth"/>`,
      happy:   `<path d="M78 102 q12 12 24 0" class="b-mouth"/>`,
      cheer:   `<path d="M76 100 q14 18 28 0 z" class="b-mouthfill"/>`,
      think:   `<path d="M84 106 h12" class="b-mouth"/>`,
      concern: `<path d="M80 108 q10 -7 20 0" class="b-mouth"/>`,
      hint:    `<path d="M80 103 q10 8 20 0" class="b-mouth"/>`
    };
    const arms = mood === "cheer"
      ? `<path d="M40 150 q-22 -24 -18 -52" class="b-arm"/><path d="M140 150 q22 -24 18 -52" class="b-arm"/><circle cx="22" cy="96" r="8" class="b-hand"/><circle cx="158" cy="96" r="8" class="b-hand"/>`
      : mood === "hint"
      ? `<path d="M40 152 q-16 14 -12 34" class="b-arm"/><path d="M140 150 q24 -10 26 -38" class="b-arm"/><circle cx="28" cy="188" r="8" class="b-hand"/><circle cx="166" cy="110" r="8" class="b-hand"/>`
      : `<path d="M40 152 q-16 14 -12 34" class="b-arm"/><path d="M140 152 q16 14 12 34" class="b-arm"/><circle cx="28" cy="188" r="8" class="b-hand"/><circle cx="152" cy="188" r="8" class="b-hand"/>`;
    return `<svg class="byte-svg mood-${mood}" width="${size}" height="${size * 1.25}" viewBox="0 0 180 225" role="img" aria-label="بايت">
      <defs>
        <radialGradient id="bPearl" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef3f6"/><stop offset="1" stop-color="#c3ced6"/></radialGradient>
        <linearGradient id="bSilver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f6f8"/><stop offset=".5" stop-color="#a9b6c0"/><stop offset="1" stop-color="#7d8b96"/></linearGradient>
        <linearGradient id="bVisor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2a36"/><stop offset="1" stop-color="#0b131b"/></linearGradient>
        <radialGradient id="bShadow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5b7f95" stop-opacity=".35"/><stop offset="1" stop-color="#5b7f95" stop-opacity="0"/></radialGradient>
        <filter id="bGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <ellipse cx="90" cy="214" rx="46" ry="8" fill="url(#bShadow)" class="b-shadow"/>
      <g class="b-body">
        ${arms}
        <path d="M46 146 q0 -14 14 -16 h60 q14 2 14 16 v28 q0 22 -44 26 q-44 -4 -44 -26z" fill="url(#bPearl)" stroke="#b5c2cb" stroke-width="1.5"/>
        <rect x="70" y="150" width="40" height="22" rx="8" fill="#dfe8ee" stroke="#b5c2cb"/>
        <circle cx="90" cy="161" r="6" fill="#5ce1f0" filter="url(#bGlow)" class="b-core"/>
        <rect x="80" y="124" width="20" height="10" rx="4" fill="url(#bSilver)"/>
        <g class="b-head">
          <rect x="84" y="14" width="12" height="16" rx="5" fill="url(#bSilver)"/>
          <circle cx="90" cy="12" r="6" fill="#5ce1f0" filter="url(#bGlow)" class="b-antenna"/>
          <rect x="30" y="28" width="120" height="98" rx="46" fill="url(#bPearl)" stroke="#b5c2cb" stroke-width="1.5"/>
          <ellipse cx="30" cy="80" rx="10" ry="18" fill="#9fbfae" stroke="#7e9c8c"/>
          <ellipse cx="150" cy="80" rx="10" ry="18" fill="#9fbfae" stroke="#7e9c8c"/>
          <circle cx="30" cy="80" r="4" fill="#5ce1f0" filter="url(#bGlow)"/>
          <circle cx="150" cy="80" r="4" fill="#5ce1f0" filter="url(#bGlow)"/>
          <rect x="44" y="52" width="92" height="64" rx="28" fill="url(#bVisor)"/>
          <path d="M56 60 q20 -8 44 -4" stroke="#ffffff" stroke-opacity=".18" stroke-width="5" fill="none" stroke-linecap="round"/>
          <g filter="url(#bGlow)">${eyes[mood] || eyes.neutral}${mouth[mood] || mouth.neutral}</g>
        </g>
      </g>
    </svg>`;
  }

  /* ---------- لوحة بايت (فقاعة الحديث) ---------- */
  let dock, bubble, avatar, speakBtn, silent = false, lastText = "";
  function mount() {
    dock = document.getElementById("byteDock");
    if (!dock) return;
    dock.innerHTML = `
      <div class="byte-avatar" id="byteAvatar" aria-hidden="true">${svg("happy", 96)}</div>
      <div class="byte-bubble" id="byteBubble" role="status" aria-live="polite">
        <div class="byte-name">بايت <small>رفيقك في رحلة الإنقاذ</small></div>
        <div class="byte-text" id="byteText"></div>
        <div class="byte-actions">
          <button class="mini" id="byteSpeak" type="button" title="استمعي إلى بايت">🔊 استمعي</button>
          <button class="mini" id="byteHide" type="button" title="تصغير">—</button>
        </div>
      </div>`;
    bubble = document.getElementById("byteBubble");
    avatar = document.getElementById("byteAvatar");
    speakBtn = document.getElementById("byteSpeak");
    speakBtn.onclick = () => speak(lastText);
    document.getElementById("byteHide").onclick = () => dock.classList.toggle("collapsed");
    avatar.onclick = () => dock.classList.toggle("collapsed");
    if (!("speechSynthesis" in window)) speakBtn.hidden = true;
  }

  function say(text, mood = "neutral", opts = {}) {
    if (!dock) mount();
    if (!dock) return;
    if (silent && !opts.force) return;
    lastText = text.replace(/<[^>]+>/g, "");
    dock.classList.remove("hidden", "collapsed");
    avatar.innerHTML = svg(mood, 96);
    avatar.classList.remove("pop"); void avatar.offsetWidth; avatar.classList.add("pop");
    document.getElementById("byteText").innerHTML = text;
    if (opts.speak) speak(lastText);
    // على الشاشات الصغيرة تُطوى الفقاعة تلقائياً حتى لا تغطي المحتوى (تُفتح بالنقر على بايت)
    clearTimeout(say._t);
    if (window.innerWidth < 700) say._t = setTimeout(() => dock.classList.add("collapsed"), 9000);
  }

  /* أثناء الاختبار القبلي والبعدي يصمت بايت تماماً */
  function setSilent(v) {
    silent = v;
    if (!dock) mount();
    if (dock) dock.classList.toggle("hidden", v);
    if (v && "speechSynthesis" in window) speechSynthesis.cancel();
  }

  let arVoice = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return null;
    const vs = speechSynthesis.getVoices();
    arVoice = vs.find(v => /^ar(-|_)SA/i.test(v.lang)) || vs.find(v => /^ar/i.test(v.lang)) || null;
    return arVoice;
  }
  if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function hasArabicVoice() { return !!(arVoice || pickVoice()); }
  function speak(text, onend) {
    if (!("speechSynthesis" in window)) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ar-SA"; if (arVoice || pickVoice()) u.voice = arVoice;
    u.rate = 0.95;
    if (onend) u.onend = onend;
    speechSynthesis.speak(u);
    return true;
  }

  /* ---------- التلميحات المتدرجة (3 درجات) ---------- */
  function hintFor(outcomeId, level) {
    const o = C.OUTCOMES.find(x => x.id === outcomeId);
    return o ? o.hints[Math.min(level, 2)] : "";
  }

  /* ---------- التغذية الراجعة التفسيرية ---------- */
  const EXPLAIN = {
    F1: "الترتيب open ثم القراءة أو الكتابة ثم close هو دورة حياة الملف: لا قراءة قبل الفتح، والإغلاق يثبّت العمل.",
    F1b: "لا يمكن الكتابة في ملف قبل فتحه، لذلك تبدأ سارة بالدالة open().",
    F2: "الوضع r يفتح الملف للقراءة فقط وهو الوضع الافتراضي، فلا يتغير محتوى الملف.",
    F2b: 'open("cities.txt", "r") يفتح الملف للقراءة فقط، فيبقى محتواه كما هو.',
    F3: "readlines() تعيد جميع أسطر الملف في صورة قائمة List، كل سطر عنصر مستقل.",
    F3b: "read() تعيد محتوى الملف كاملاً كنص واحد، بخلاف readlines() التي تعيد قائمة.",
    F4: "الوضع w يمسح محتوى الملف الموجود ثم يكتب الجديد، لذلك يُستبدل المحتوى السابق.",
    F4b: "بعد فتح الملف بالوضع w يُمسح القديم، فيبقى السطر الذي كُتب فقط.",
    F5: "الوضع a (Append) يُلحق الدرجة الجديدة بنهاية الملف ويحافظ على الدرجات السابقة.",
    F5b: "الوضع a يضيف حضور اليوم الجديد في النهاية دون حذف الأيام السابقة.",
    F6: "close() تغلق الملف بعد الانتهاء من التعامل معه وتثبّت التغييرات على القرص.",
    F6b: "نستدعي close() بعد الانتهاء من القراءة أو الكتابة لتثبيت التغييرات."
  };
  const PRAISE = ["إجابة رائعة!", "أحسنتِ يا مهندسة البيانات!", "ممتاز! تفكير دقيق.", "رائع! هذا هو الفهم الصحيح."];
  function praise(name) {
    const p = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    return name ? p.replace("!", ` يا ${name}!`) : p;
  }
  function explain(itemId) { return EXPLAIN[itemId] || ""; }

  /* ---------- التشخيص: يجمع المفاهيم الخاطئة ويقترح وسيلة بديلة ---------- */
  const ALT_ORDER = { visual: ["kinesthetic", "auditory", "readwrite"], auditory: ["visual", "readwrite", "kinesthetic"], readwrite: ["visual", "kinesthetic", "auditory"], kinesthetic: ["visual", "readwrite", "auditory"] };
  const ALT_LABEL = { visual: "مشاهدة رسم توضيحي ومقطع قصير", auditory: "الاستماع إلى شرح مختصر", readwrite: "قراءة مثال مكتوب", kinesthetic: "إجراء تجربة داخل المختبر" };
  function diagnose(state) {
    const counts = {};
    (state.misconceptions || []).forEach(m => { counts[m.code] = (counts[m.code] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([code, n]) => ({ code, n, t: (C.MISCONCEPTIONS[code] || {}).t || code, outcome: (C.MISCONCEPTIONS[code] || {}).outcome }));
  }
  /* اقتراح وسيلة بديلة تختلف عن المسار الأساسي وعن ما جُرّب سابقاً لهذا الناتج */
  function suggestAlt(primary, triedForOutcome = []) {
    const order = ALT_ORDER[primary] || ["visual", "kinesthetic", "readwrite", "auditory"];
    const pick = order.find(p => !triedForOutcome.includes(p)) || order[0];
    return { path: pick, label: ALT_LABEL[pick] };
  }

  /* ---------- رسائل الترحيب والتوجيه ---------- */
  function welcome(name) {
    return `مرحباً يا <b>${esc(name)}</b>! أنا بايت، رفيقك في رحلة إنقاذ البيانات. اختفت درجات سارة من البرنامج، ومهمتنا اكتشاف سر الملفات وإنقاذها. هل أنت مستعدة؟`;
  }
  function esc(s) { return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  /* بطاقة الوكيل: إفصاح صادق عن طبيعته وحدوده */
  const CARD = {
    name: "بايت Byte",
    kind: "وكيل تعليمي قائم على قواعد تعليمية محددة مسبقاً (Rule-based Pedagogical Agent)",
    ai: "لا يستخدم نموذج ذكاء اصطناعي متصلاً، ولا يرسل أي بيانات إلى خدمات ذكاء اصطناعي خارجية.",
    does: ["يرحب ويوجّه في كل مرحلة", "يقدم ثلاث درجات من التلميح بعد الإجابة الخاطئة", "يرصد الأخطاء المتكررة ويقترح وسيلة شرح بديلة", "يقدم تغذية راجعة تفسيرية ويحتفل بالإنجاز"],
    limits: ["لا يتدخل ولا يلمّح في الاختبار القبلي والبعدي", "لا يمنح شارة إتقان دون دليل أداء", "لا يخلط بين تفضيل التعلم ومستوى القدرة", "لا يخترع معلومات من خارج درس الملفات"],
    human: "المعلمة هي صاحبة القرار التربوي، وتطّلع على كل السجلات في لوحة التحكم."
  };

  return { svg, mount, say, setSilent, speak, hasArabicVoice, hintFor, explain, praise, diagnose, suggestAlt, welcome, CARD, esc };
})();
