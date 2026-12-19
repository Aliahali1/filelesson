/* =========================================================
   المختبرات المصغرة للمسار العملي (لكل ناتج مختبر)
   كل مختبر يستدعي done() عند تحقيق هدف النشاط.
   إكمال المختبر = إكمال نشاط تعلم، وليس دليلاً على الإتقان.
   ========================================================= */
window.Labs = (function () {
  const C = window.CONTENT;
  const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function render(el, oid, done, say) {
    const L = C.LABS[oid];
    el.innerHTML = `<div class="lab"><p>${Icons.icon("lab",26)} <b>المهمة:</b> ${L.prompt}</p><div class="labbody"></div><p class="labmsg small muted" aria-live="polite"></p></div>`;
    const body = el.querySelector(".labbody"), msg = el.querySelector(".labmsg");
    const note = (t, ok) => { msg.innerHTML = t; msg.style.color = ok ? "var(--ok)" : ""; };
    ({ order, mode, read, write, close })[L.type](body, L, done, note, say, oid);
  }

  /* O1: ترتيب دورة الملف */
  function order(body, L, done, note, say) {
    let placed = [];
    const draw = () => {
      const deck = shuffle(L.cards);
      body.innerHTML = `<div class="cards-row">${deck.map(c => `<button class="lcard" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>
        <div class="slots">${L.cards.map((_, i) => `<div class="slot" data-i="${i}">${i + 1}</div>`).join("")}</div>
        <button class="btn ghost sm" data-reset>إعادة الترتيب</button>
        <div class="tri" style="margin-top:12px"><div><div class="lbl">ذاكرة RAM (مؤقتة)</div><div class="filebox" id="ramBox">grades = [85, 90, 93, 87, 98]</div></div>
        <div><div class="lbl">ملف على القرص grades.txt (دائم)</div><div class="filebox" id="diskBox"></div></div>
        <div><div class="lbl">تجربة</div><button class="btn coral sm" id="stopBtn">⏹ إيقاف البرنامج</button><p class="small muted">أوقفي البرنامج ولاحظي ما يبقى.</p></div></div>`;
      placed = [];
      body.querySelectorAll(".lcard").forEach(b => b.onclick = () => {
        if (b.classList.contains("used")) return;
        const i = placed.length; placed.push(b.dataset.c); b.classList.add("used");
        body.querySelector(`.slot[data-i="${i}"]`).textContent = b.dataset.c;
        if (placed.length === L.cards.length) check();
      });
      body.querySelector("[data-reset]").onclick = draw;
      body.querySelector("#stopBtn").onclick = () => {
        body.querySelector("#ramBox").innerHTML = '<span class="del">grades = [85, 90, 93, 87, 98]</span>\n(مُحيت عند الإيقاف)';
        body.querySelector("#diskBox").textContent = placed.join() === L.cards.join() ? "85\n90\n93\n87\n98" : "(فارغ: لم تُحفظ البيانات في ملف)";
        say(placed.join() === L.cards.join() ? "لاحظي: RAM مُحيت، لكن الملف احتفظ بالدرجات لأنك فتحتِه وكتبتِ فيه ثم أغلقتِه." : "لاحظي: اختفت الدرجات من RAM، والملف فارغ لأننا لم نحفظها بعد. رتّبي دورة الملف ثم جرّبي مرة أخرى.", "think");
      };
    };
    const check = () => {
      const ok = placed.join() === L.cards.join();
      body.querySelectorAll(".slot").forEach((s, i) => s.classList.add(placed[i] === L.cards[i] ? "ok" : "bad"));
      if (ok) {
        body.querySelector("#diskBox").textContent = "85\n90\n93\n87\n98";
        note("ترتيب صحيح: فتح، ثم قراءة أو كتابة، ثم إغلاق. والآن الدرجات محفوظة في الملف.", true); done();
      } else note("الترتيب غير صحيح. فكّري: هل نقرأ من ملف مغلق؟ اضغطي «إعادة الترتيب».");
    };
    draw();
  }

  /* O2: اختيار الوضع لكل مهمة ومشاهدة أثره */
  function mode(body, L, done, note) {
    const solved = new Set();
    const base = ["85", "90", "93"];
    body.innerHTML = L.tasks.map((t, i) => `<div class="card soft" style="margin-bottom:10px"><b>${i + 1}. ${t.t}</b>
      <div class="row" style="margin:8px 0">${["r", "w", "a", "r+"].map(m => `<button class="btn ghost sm mono" data-t="${i}" data-m="${m}">"${m}"</button>`).join("")}</div>
      <div class="filebox" id="mf${i}" style="min-height:70px">${base.join("\n")}</div><div class="small" id="mm${i}"></div></div>`).join("");
    body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
      const i = +b.dataset.t, m = b.dataset.m, t = L.tasks[i];
      const box = body.querySelector("#mf" + i), mm = body.querySelector("#mm" + i);
      if (m === "r") box.innerHTML = base.join("\n") + "\n<span class='cur'># قراءة فقط: لم يتغير شيء</span>";
      if (m === "w") box.innerHTML = base.map(x => `<span class="del">${x}</span>`).join("\n") + "\n<span class='add'>(محتوى جديد)</span>";
      if (m === "a") box.innerHTML = base.join("\n") + "\n<span class='add'>95  ← أُضيفت في النهاية</span>";
      if (m === "r+") box.innerHTML = base.join("\n") + "\n<span class='cur'># قراءة وكتابة، ولا يُنشئ ملفاً غير موجود</span>";
      if (m === t.a) { mm.innerHTML = `<span style="color:var(--ok)">الوضع "${m}" مناسب لهذه المهمة.</span>`; solved.add(i); }
      else mm.innerHTML = `<span style="color:var(--bad)">الوضع "${m}" لا يناسب هذه المهمة. لاحظي أثره على الملف وجرّبي غيره.</span>`;
      if (solved.size === L.tasks.length) { note("أحسنتِ! اخترتِ الوضع المناسب للمهام الثلاث.", true); done(); }
    });
  }

  /* O3: دوال القراءة الثلاث */
  function read(body, L, done, note) {
    const tried = new Set(); let cur = 0;
    const content = L.lines.map((l, i) => l + (i < L.lines.length - 1 ? "\\n" : ""));
    const draw = () => body.querySelector("#rf").innerHTML = content.map((l, i) => `<span class="${i === cur ? "cur" : ""}">${esc(l)}</span>`).join("\n") + (cur >= L.lines.length ? "\n<span class='cur'>← نهاية الملف</span>" : "");
    body.innerHTML = `<div class="tri"><div><div class="lbl">cities.txt (المؤشر مظلل)</div><div class="filebox" id="rf"></div></div>
      <div><div class="lbl">الأوامر</div><div class="stack">
        <button class="btn sm mono" data-f="read">print(f.read())</button>
        <button class="btn sm mono" data-f="readline">print(f.readline())</button>
        <button class="btn sm mono" data-f="readlines">print(f.readlines())</button>
        <button class="btn ghost sm" data-f="reset">إعادة المؤشر للبداية</button></div></div>
      <div><div class="lbl">المخرجات</div><div class="console" id="ro"></div></div></div>`;
    draw();
    body.querySelectorAll("[data-f]").forEach(b => b.onclick = () => {
      const f = b.dataset.f, out = body.querySelector("#ro");
      if (f === "reset") { cur = 0; draw(); out.textContent = ""; return; }
      const rest = L.lines.slice(cur);
      if (f === "read") { out.textContent = rest.join("\n") + "\n\n# read(): نص واحد لكل ما تبقى"; cur = L.lines.length; }
      if (f === "readline") { out.textContent = (rest[0] !== undefined ? rest[0] : "''  # نص فارغ: انتهى الملف") + "\n\n# readline(): سطر واحد ويتحرك المؤشر"; cur = Math.min(cur + 1, L.lines.length); }
      if (f === "readlines") { out.textContent = "[" + rest.map((x, i) => `'${x}${cur + i < L.lines.length - 1 ? "\\n" : ""}'`).join(", ") + "]\n\n# readlines(): قائمة List، كل سطر عنصر"; cur = L.lines.length; }
      tried.add(f); draw();
      if (tried.size === 3) { note("جرّبتِ الدوال الثلاث. لاحظتِ الفرق بين النص الواحد والسطر والقائمة؟", true); done(); }
      else note(`جرّبتِ ${tried.size} من 3 دوال. أعيدي المؤشر للبداية قبل تجربة دالة جديدة.`);
    });
  }

  /* O4 / O5: الكتابة بالوضع w والإلحاق بالوضع a */
  function write(body, L, done, note, say) {
    const target = L.mode; const val = target === "w" ? "100" : "95";
    let file = ["85", "90", "93", "87", "98"]; const tried = new Set();
    body.innerHTML = `<div class="row"><label>الوضع: <select id="wm" class="mono" style="width:auto"><option value="w">"w"</option><option value="a">"a"</option></select></label>
      <label>القيمة: <input id="wv" type="text" value="${val}" style="width:90px" class="mono"></label>
      <button class="btn sm" id="wrun">تشغيل</button><button class="btn ghost sm" id="wreset">استعادة الملف</button></div>
      <pre id="wcode"></pre>
      <div class="grid2"><div><div class="lbl">grades.txt قبل</div><div class="filebox" id="wb"></div></div><div><div class="lbl">grades.txt بعد</div><div class="filebox" id="wa"></div></div></div>`;
    const m = body.querySelector("#wm"); m.value = target;
    const showCode = () => body.querySelector("#wcode").textContent = `f = open("grades.txt", "${m.value}")\nf.write("${body.querySelector("#wv").value}\\n")\nf.close()`;
    const showBefore = () => body.querySelector("#wb").textContent = file.join("\n");
    m.onchange = showCode; body.querySelector("#wv").oninput = showCode; showCode(); showBefore();
    body.querySelector("#wreset").onclick = () => { file = ["85", "90", "93", "87", "98"]; showBefore(); body.querySelector("#wa").textContent = ""; };
    body.querySelector("#wrun").onclick = () => {
      const v = body.querySelector("#wv").value.trim() || "0", mode = m.value;
      const before = file.slice();
      if (mode === "w") { file = [v]; body.querySelector("#wa").innerHTML = before.map(x => `<span class="del">${esc(x)}</span>`).join("\n") + `\n<span class="add">${esc(v)}</span>`; }
      else { file = before.concat([v]); body.querySelector("#wa").innerHTML = before.map(esc).join("\n") + `\n<span class="add">${esc(v)}</span>`; }
      tried.add(mode);
      if (mode === "w") say("لاحظي: الوضع w حذف الدرجات السابقة وبقيت القيمة الجديدة فقط.", "think");
      else say("لاحظي: الوضع a أضاف القيمة في النهاية وحافظ على الدرجات السابقة.", "happy");
      if (tried.has(target)) { note(target === "w" ? "شاهدتِ أثر الكتابة بالوضع w. جرّبي a أيضاً للمقارنة." : "شاهدتِ أثر الإلحاق بالوضع a. جرّبي w للمقارنة.", true); done(); }
      body.querySelector("#wreset").focus();
    };
  }

  /* O6: الإغلاق وأثر نسيانه */
  function close(body, L, done, note, say) {
    let buffer = [], disk = ["85", "90", "93"], open = false; const seen = new Set();
    body.innerHTML = `<div class="row">
        <button class="btn sm mono" id="cOpen">f = open("grades.txt", "a")</button>
        <button class="btn sm mono" id="cWrite">f.write("99\\n")</button>
        <button class="btn sage sm mono" id="cClose">f.close()</button>
        <button class="btn coral sm" id="cStop">⏹ إيقاف البرنامج فجأة</button>
        <button class="btn ghost sm" id="cReset">من جديد</button></div>
      <div class="tri" style="margin-top:12px"><div><div class="lbl">حالة الملف</div><div class="filebox" id="cState"></div></div>
      <div><div class="lbl">ذاكرة مؤقتة لنظام التشغيل (Buffer)</div><div class="filebox" id="cBuf"></div></div>
      <div><div class="lbl">grades.txt على القرص</div><div class="filebox" id="cDisk"></div></div></div>`;
    const draw = () => {
      body.querySelector("#cState").textContent = open ? "الملف مفتوح" : "الملف مغلق";
      body.querySelector("#cBuf").innerHTML = buffer.length ? buffer.map(x => `<span class="add">${x}  (بانتظار الحفظ)</span>`).join("\n") : "(فارغ)";
      body.querySelector("#cDisk").textContent = disk.join("\n");
    };
    draw();
    const q = s => body.querySelector(s);
    q("#cOpen").onclick = () => { open = true; draw(); };
    q("#cWrite").onclick = () => { if (!open) { say("الملف مغلق! افتحيه أولاً بالدالة open().", "concern"); return; } buffer.push("99"); draw(); };
    q("#cClose").onclick = () => {
      if (!open) return; disk = disk.concat(buffer); buffer = []; open = false; draw();
      if (disk.length > 3) { seen.add("saved"); say("ممتاز! close() ثبّتت التغييرات على القرص.", "happy"); }
      check();
    };
    q("#cStop").onclick = () => {
      if (buffer.length) { seen.add("lost"); say("أوه! توقف البرنامج قبل close() فضاعت التغييرات التي لم تُثبّت.", "concern"); }
      buffer = []; open = false; draw(); check();
    };
    q("#cReset").onclick = () => { buffer = []; disk = ["85", "90", "93"]; open = false; draw(); };
    const check = () => {
      if (seen.has("lost") && seen.has("saved")) { note("جرّبتِ الحالتين: دون إغلاق ضاعت التغييرات، ومع close() حُفظت.", true); done(); }
      else note(seen.has("saved") ? "جرّبي الآن: افتحي، اكتبي، ثم أوقفي البرنامج قبل الإغلاق." : seen.has("lost") ? "جرّبي الآن: افتحي، اكتبي، ثم استدعي f.close()." : "");
    };
  }

  return { render };
})();
