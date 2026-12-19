/* =========================================================
   بايت Byte — وكيل تعليمي قائم على قواعد تعليمية محددة
   لا يتصل بأي نموذج ذكاء اصطناعي، ولا يرسل بيانات لأي خدمة خارجية.
   ========================================================= */
window.Byte = (function () {
  const C = window.CONTENT;

  /* ---------- الهوية البصرية: روبوت ثلاثي الأبعاد بثماني حالات ----------
     الخامات من مكتبة الأيقونات (لؤلؤي، فضي، سماوي) فيبقى العالم البصري واحداً. */
  const ALIAS = { neutral: "explain", happy: "encourage", cheer: "success", concern: "error" };
  function arm(side, pose) {
    // side: 1 يمين الشكل، -1 يساره. pose: down | up | wave | point | chin | thumb
    const sx = side > 0 ? 136 : 44;
    const P = {
      down:  `M${sx} 150 q${12 * side} 16 ${8 * side} 36`,
      up:    `M${sx} 146 q${22 * side} -18 ${20 * side} -54`,
      wave:  `M${sx} 146 q${26 * side} -10 ${30 * side} -46`,
      point: `M${sx} 148 q${30 * side} 4 ${40 * side} -8`,
      chin:  `M${sx} 150 q${-6 * side} 20 ${-28 * side} -6`,
      thumb: `M${sx} 150 q${22 * side} 4 ${26 * side} -20`
    }[pose];
    const end = { down: [sx + 8 * side, 186], up: [sx + 20 * side, 92], wave: [sx + 30 * side, 100], point: [sx + 40 * side, 140], chin: [sx - 28 * side, 144], thumb: [sx + 26 * side, 130] }[pose];
    return `<path d="${P}" stroke="url(#gMetal)" stroke-width="13" fill="none" stroke-linecap="round"/><path d="${P}" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round" transform="translate(-2 -2)"/>
      <circle cx="${end[0]}" cy="${end[1]}" r="9.5" fill="url(#gPearl)" stroke="#a9b8c6"/>${pose === "thumb" ? `<rect x="${end[0] - 3}" y="${end[1] - 17}" width="6" height="12" rx="3" fill="url(#gPearl)" stroke="#a9b8c6"/>` : ""}${pose === "wave" ? `<path d="M${end[0] + 12 * side} ${end[1] - 14} q${6 * side} 6 0 14 M${end[0] + 18 * side} ${end[1] - 20} q${8 * side} 10 0 24" stroke="#5ee7ff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>` : ""}`;
  }
  function svg(mood = "explain", size = 120) {
    mood = ALIAS[mood] || mood;
    const E = {
      welcome:   { eyes: "arc", mouth: "smile", l: "down", r: "wave" },
      think:     { eyes: "up", mouth: "flat", l: "chin", r: "down", extra: "dots" },
      explain:   { eyes: "open", mouth: "talk", l: "down", r: "point" },
      hint:      { eyes: "open", mouth: "smile", l: "down", r: "up", extra: "bulb" },
      success:   { eyes: "arc", mouth: "open", l: "up", r: "up", extra: "spark" },
      error:     { eyes: "tilt", mouth: "wobble", l: "chin", r: "down", extra: "q" },
      encourage: { eyes: "arc", mouth: "smile", l: "down", r: "thumb" },
      celebrate: { eyes: "star", mouth: "open", l: "up", r: "up", extra: "confetti" }
    }[mood] || { eyes: "open", mouth: "smile", l: "down", r: "down" };
    const eyeL = 74, eyeR = 106, ey = 82;
    const eyes = {
      open: `<rect x="${eyeL - 7}" y="${ey - 11}" width="14" height="22" rx="7"/><rect x="${eyeR - 7}" y="${ey - 11}" width="14" height="22" rx="7"/>`,
      arc:  `<path d="M${eyeL - 9} ${ey + 4} q9 -14 18 0M${eyeR - 9} ${ey + 4} q9 -14 18 0" class="b-line"/>`,
      up:   `<rect x="${eyeL - 6}" y="${ey - 13}" width="12" height="15" rx="6"/><rect x="${eyeR - 6}" y="${ey - 13}" width="12" height="15" rx="6"/>`,
      tilt: `<path d="M${eyeL - 9} ${ey - 10} l16 5M${eyeR + 9} ${ey - 10} l-16 5" class="b-line" style="stroke-width:4"/><rect x="${eyeL - 6}" y="${ey - 3}" width="12" height="14" rx="6"/><rect x="${eyeR - 6}" y="${ey - 3}" width="12" height="14" rx="6"/>`,
      star: [eyeL, eyeR].map(x => `<path d="M${x} ${ey - 11}l3 7 7 1-5 5 1.5 7-6.5-3.5-6.5 3.5 1.5-7-5-5 7-1z"/>`).join("")
    }[E.eyes];
    const mouth = {
      smile: `<path d="M80 102 q10 9 20 0" class="b-line" style="stroke-width:4"/>`,
      talk: `<ellipse cx="90" cy="103" rx="7" ry="4.5"/>`,
      flat: `<path d="M83 104 h14" class="b-line" style="stroke-width:4"/>`,
      open: `<path d="M78 99 q12 16 24 0z"/>`,
      wobble: `<path d="M80 105 q5 -4 10 0 t10 0" class="b-line" style="stroke-width:3.5"/>`
    }[E.mouth];
    const extra = {
      dots: `<g fill="#c9d8e6"><circle cx="146" cy="44" r="4"/><circle cx="156" cy="31" r="5.5"/><circle cx="168" cy="16" r="7.5"/></g>`,
      bulb: `<g transform="translate(150 22)"><circle r="12" fill="url(#gGold)" filter="url(#fGlow)"/><rect x="-5" y="11" width="10" height="7" rx="2" fill="url(#gMetal)"/><path d="M-4 3l4-7 4 7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`,
      spark: `<g fill="#5ee7ff" filter="url(#fGlow)"><path d="M24 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M158 30l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z"/></g>`,
      q: `<text x="148" y="46" font-size="30" font-weight="700" fill="#8ff3ff" font-family="sans-serif">?</text><path d="M134 66 q4 8 0 12 q-4 -4 0 -12z" fill="#8ff3ff" opacity=".8"/>`,
      confetti: `<g>${[[20, 30, "#f2b94a"], [36, 12, "#22c7e6"], [150, 14, "#8a5cf0"], [164, 40, "#1fbf7a"], [12, 70, "#f26b4f"], [170, 76, "#f2b94a"]].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="7" height="11" rx="2" fill="${c}" transform="rotate(${i * 37} ${x} ${y})"/>`).join("")}</g>`
    }[E.extra] || "";
    return `<svg class="byte-svg mood-${mood}" width="${size}" height="${Math.round(size * 1.25)}" viewBox="0 0 180 225" role="img" aria-label="بايت: ${{ welcome: "يلوّح مرحباً", think: "يفكر", explain: "يشرح", hint: "يقدم تلميحاً", success: "يحتفل بالنجاح", error: "يفكر في الخطأ", encourage: "يشجعك", celebrate: "يحتفل بإكمال الرحلة" }[mood] || "بايت"}">
      <ellipse cx="90" cy="216" rx="46" ry="7" fill="#06102b" opacity=".28" class="b-shadow"/>
      <g class="b-body">
        ${arm(-1, E.l)}${arm(1, E.r)}
        <path d="M46 146 q0 -16 16 -18 h56 q16 2 16 18 v26 q0 24 -44 28 q-44 -4 -44 -28z" fill="url(#gPearl)" stroke="#a9b8c6" stroke-width="1.4"/>
        <path d="M54 150 q36 10 72 0" stroke="#22c7e6" stroke-width="2.4" fill="none" opacity=".75" filter="url(#fGlow)"/>
        <path d="M60 186 q30 8 60 0" stroke="#22c7e6" stroke-width="2" fill="none" opacity=".55"/>
        <rect x="72" y="156" width="36" height="20" rx="9" fill="url(#gNavy)"/>
        <circle cx="90" cy="166" r="6" fill="#5ee7ff" filter="url(#fGlow)" class="b-core"/>
        <rect x="78" y="122" width="24" height="10" rx="4" fill="url(#gMetal)"/>
        <g class="b-head">
          <rect x="85" y="12" width="10" height="16" rx="4" fill="url(#gMetal)"/>
          <circle cx="90" cy="10" r="7" fill="url(#gCyan)" filter="url(#fGlow)" class="b-antenna"/>
          <rect x="28" y="26" width="124" height="100" rx="48" fill="url(#gPearl)" stroke="#a9b8c6" stroke-width="1.4"/>
          <path d="M44 40 q46 -18 92 0" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>
          <ellipse cx="28" cy="78" rx="10" ry="19" fill="url(#gMetal)"/><ellipse cx="152" cy="78" rx="10" ry="19" fill="url(#gMetal)"/>
          <circle cx="28" cy="78" r="4" fill="#5ee7ff" filter="url(#fGlow)"/><circle cx="152" cy="78" r="4" fill="#5ee7ff" filter="url(#fGlow)"/>
          <rect x="42" y="52" width="96" height="64" rx="28" fill="url(#gNavy)" stroke="#1b2a55" stroke-width="2"/>
          <path d="M54 60 q22 -7 46 -4" stroke="#fff" stroke-opacity=".16" stroke-width="6" fill="none" stroke-linecap="round"/>
          <g class="b-face" fill="#5ee7ff" filter="url(#fGlow)">${eyes}${mouth}</g>
        </g>
        ${extra}
      </g>
    </svg>`;
  }

  /* ---------- لوحة بايت ----------
     الحاسوب (≥1100px): بطاقة ثابتة بجانب المحتوى.
     الجوال واللوحي: زر عائم صغير يفتح نافذة مساعدة قابلة للإغلاق ولا تغطي المحتوى تلقائياً. */
  let dock, avatar, fab, speakBtn, silent = false, lastText = "", lastMood = "welcome";
  const wide = () => window.matchMedia("(min-width: 1100px)").matches;
  function mount() {
    dock = document.getElementById("byteDock");
    fab = document.getElementById("byteFab");
    if (!dock) return;
    const I = window.Icons ? window.Icons.icon : () => "";
    dock.innerHTML = `
      <div class="byte-card" role="status" aria-live="polite">
        <div class="byte-avatar" id="byteAvatar">${svg("welcome", 120)}</div>
        <div class="byte-name">بايت <small>رفيقك في رحلة الإنقاذ</small></div>
        <div class="byte-text" id="byteText"></div>
        <div class="byte-actions">
          <button class="mini" id="byteSpeak" type="button">${I("sound", 20)} استمعي</button>
          <button class="mini byte-sheet-close" id="byteClose" type="button">${I("xclose", 20)} إغلاق</button>
        </div>
      </div>`;
    avatar = document.getElementById("byteAvatar");
    speakBtn = document.getElementById("byteSpeak");
    speakBtn.onclick = () => speak(lastText);
    document.getElementById("byteClose").onclick = () => openSheet(false);
    if (!("speechSynthesis" in window)) speakBtn.hidden = true;
    if (fab) {
      fab.innerHTML = `<span class="dot"></span>${svg("welcome", 64)}`;
      fab.onclick = () => openSheet(!dock.classList.contains("open"));
    }
    document.addEventListener("keydown", e => { if (e.key === "Escape" && dock.classList.contains("open")) openSheet(false); });
  }
  function openSheet(v) {
    if (!dock) return;
    dock.classList.toggle("open", v);
    if (fab) { fab.setAttribute("aria-expanded", v); if (v) fab.classList.remove("new"); }
    if (v) { clearTimeout(say._t); say._t = setTimeout(() => { if (!wide()) openSheet(false); }, 12000); }
  }

  function say(text, mood = "explain", opts = {}) {
    if (!dock) mount();
    if (!dock) return;
    if (silent && !opts.force) return;
    lastText = text.replace(/<[^>]+>/g, "");
    lastMood = mood;
    dock.classList.remove("hidden");
    if (fab) { fab.classList.remove("hidden"); fab.innerHTML = `<span class="dot"></span>${svg(mood, 64)}`; }
    avatar.innerHTML = svg(mood, 120);
    avatar.classList.remove("pop"); void avatar.offsetWidth; avatar.classList.add("pop");
    document.getElementById("byteText").innerHTML = text;
    if (opts.speak) speak(lastText);
    // على الشاشات الصغيرة: لا تُفتح النافذة تلقائياً إلا للرسائل المهمة (تلميح، خطأ، احتفال)
    if (!wide()) {
      if (opts.open) openSheet(true);
      else if (fab && !dock.classList.contains("open")) fab.classList.add("new");
    }
  }

  /* أثناء الاختبار القبلي والبعدي يصمت بايت تماماً */
  function setSilent(v) {
    silent = v;
    if (!dock) mount();
    if (dock) { dock.classList.toggle("hidden", v); if (v) dock.classList.remove("open"); }
    if (fab) fab.classList.toggle("hidden", v);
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

  return { svg, mount, say, setSilent, openSheet, speak, hasArabicVoice, hintFor, explain, praise, diagnose, suggestAlt, welcome, CARD, esc };
})();
