/* =========================================================
   التحدي التطبيقي: «أنقذي ملف درجات الطالبات!»
   يُشغَّل الكود فعلياً ببايثون (Pyodide) داخل المتصفح،
   ثم يُتحقق من المخرجات وحالة الملفات وفق Rubric من أربعة معايير.
   ========================================================= */
window.Challenge = (function () {
  const C = window.CONTENT, CH = C.CHALLENGE;
  const GRADES_TXT = CH.grades.join("\n") + "\n";
  let worker = null, wReady = false, wFailed = false, pending = {}, seq = 0, readyWaiters = [];

  function startWorker() {
    if (worker) return;
    wReady = false; wFailed = false;
    try { worker = new Worker("js/py-worker.js", { type: "module" }); } catch (e) { wFailed = true; return; }
    worker.onmessage = ev => {
      const d = ev.data;
      if (d.ready) { wReady = true; readyWaiters.splice(0).forEach(f => f(true)); window.dispatchEvent(new Event("py-ready")); return; }
      if (d.loadError) { wFailed = true; readyWaiters.splice(0).forEach(f => f(false)); return; }
      if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; }
    };
    worker.onerror = () => { wFailed = true; readyWaiters.splice(0).forEach(f => f(false)); };
  }
  function whenReady(ms = 90000) {
    if (wReady) return Promise.resolve(true);
    if (wFailed) return Promise.resolve(false);
    return new Promise(res => { readyWaiters.push(res); setTimeout(() => res(wReady), ms); });
  }
  function runPy(code, timeoutMs = 6000) {
    return new Promise(res => {
      const id = ++seq;
      const t = setTimeout(() => {
        // حلقة لا تنتهي: نوقف العامل ونعيد تشغيله
        delete pending[id]; worker.terminate(); worker = null; startWorker();
        res({ ok: true, result: { stdout: "", error: { type: "Timeout", msg: "انتهى وقت التنفيذ", line: null }, opened: [], files: {}, vars: {} } });
      }, timeoutMs);
      pending[id] = d => { clearTimeout(t); res(d); };
      worker.postMessage({ id, code, grades: GRADES_TXT });
    });
  }

  /* ---------- رسائل خطأ تعليمية ---------- */
  function teachError(err, code) {
    if (!err) return "";
    const L = err.line ? ` (السطر ${err.line})` : "";
    const m = err.msg || "";
    if (/'___'/.test(m) || (err.type === "SyntaxError" && /___/.test(code))) return `ما زالت في البرنامج فراغات ___ لم تُكمليها${L}. ضعي مكان كل فراغ ما يناسبه.`;
    if (err.type === "Timeout") return "استمرت الحلقة بلا نهاية. هل نسيتِ تحديث grade = gr.readline() داخل الحلقة؟";
    if (err.type === "TypeError" && /int.*str|str.*int|can only concatenate/.test(m)) return `تحاولين جمع نص مع عدد${L}. الدرجات المقروءة من الملف نصوص، فحوّليها بالدالة int() قبل الجمع، وحوّلي الأعداد بالدالة str() قبل الكتابة.`;
    if (err.type === "ValueError" && /int\(\)/.test(m)) return `الدالة int() لم تستطع تحويل قيمة${L}. تأكدي أنك تحوّلين سطر الدرجة فقط.`;
    if (err.type === "FileNotFoundError") return `لم يُعثر على الملف${L}. تأكدي من كتابة الاسم grades.txt بدقة، وأن الملف في المجلد نفسه.`;
    if (err.type === "UnsupportedOperation" && /not readable/.test(m)) return `فتحتِ الملف بوضع لا يسمح بالقراءة${L}. للقراءة استخدمي الوضع "r".`;
    if (err.type === "UnsupportedOperation" && /not writable/.test(m)) return `فتحتِ الملف بوضع لا يسمح بالكتابة${L}. للإلحاق استخدمي الوضع "a".`;
    if (err.type === "ValueError" && /closed file/.test(m)) return `تحاولين القراءة أو الكتابة في ملف مغلق${L}. افتحيه أولاً بالدالة open().`;
    if (err.type === "ZeroDivisionError") return `القسمة على صفر${L}: يبدو أن عدد الدرجات count بقي 0. هل تزيدينه داخل الحلقة؟`;
    if (err.type === "NameError") return `يوجد اسم غير معرّف${L}: ${m}. تأكدي من كتابة أسماء المتغيرات والدوال بدقة.`;
    if (err.type === "IndentationError" || err.type === "TabError") return `مشكلة في المسافات البادئة${L}. الأسطر داخل الحلقة تبدأ بأربع مسافات.`;
    if (err.type === "SyntaxError") return `خطأ في كتابة الأمر${L}. راجعي الأقواس وعلامات التنصيص والنقطتين بعد while أو for.`;
    return `ظهر خطأ ${err.type}${L}: ${m}`;
  }

  /* ---------- التقييم وفق Rubric ---------- */
  function evaluate(code, r) {
    const crit = { c1: false, c2: false, c3: false, c4: false }, notes = [];
    const opened = r.opened || [], files = r.files || {};
    const gradesOpens = opened.filter(o => /grades\.txt$/.test(o.file));
    const readOpen = gradesOpens.some(o => /^r(t)?$/.test(o.mode) || o.mode === "");
    const wroteGradesW = gradesOpens.some(o => /w/.test(o.mode));
    const appendGrades = gradesOpens.some(o => /a/.test(o.mode));
    const otherFiles = Object.keys(files).filter(f => f !== "grades.txt");
    const otherWrite = opened.some(o => !/grades\.txt$/.test(o.file) && /[wa]/.test(o.mode));
    const out = r.stdout || "";
    const has = (s, x) => new RegExp("(^|[^0-9.])" + x.replace(".", "\\.") + "([^0-9]|$)").test(s);
    const gradesNow = files["grades.txt"] || "";
    const originalKept = gradesNow.startsWith(GRADES_TXT) || gradesNow.startsWith(GRADES_TXT.trim());

    // 1) اختيار وضع فتح الملف
    crit.c1 = readOpen && !wroteGradesW && (appendGrades || otherWrite);
    if (!readOpen) notes.push("افتحي grades.txt بالوضع \"r\" لقراءة الدرجات.");
    if (wroteGradesW) notes.push("فتحتِ grades.txt بالوضع \"w\" فحُذفت الدرجات الأصلية! للإضافة دون حذف استخدمي \"a\".");
    if (readOpen && !wroteGradesW && !appendGrades && !otherWrite) notes.push("لم تفتحي ملفاً لحفظ النتائج. افتحي grades.txt بالوضع \"a\" لإلحاق النتائج.");

    // 2) القراءة والتحويل العددي
    const usesInt = /\bint\s*\(/.test(code);
    const readFn = /\.(readline|readlines|read)\s*\(|for\s+\w+\s+in\s+\w+/.test(code);
    const sumOk = Object.values(r.vars || {}).some(v => v === CH.sum);
    crit.c2 = readOpen && readFn && usesInt && sumOk && !(r.error && r.error.type === "TypeError");
    if (!usesInt) notes.push("لم تُحوَّل الدرجات إلى أعداد. استخدمي int() على كل سطر مقروء.");
    else if (!sumOk) notes.push("لم يصل المجموع إلى 453. تأكدي من قراءة الأسطر الخمسة كلها وجمعها.");

    // 3) صحة المجموع والمتوسط في المخرجات
    crit.c3 = has(out, "453") && has(out, "90.6");
    if (!crit.c3) notes.push(`المخرجات يجب أن تُظهر المجموع 453 والمتوسط 90.6. ${has(out, "453") ? "المجموع ظهر، والمتوسط لم يظهر صحيحاً." : ""}`);

    // 4) حفظ النتائج وإغلاق الملف
    const savedIn = [gradesNow, ...otherFiles.map(f => files[f])].some(t => has(t, "453") && has(t, "90.6"));
    const allClosed = opened.length > 0 && opened.every(o => o.closed);
    crit.c4 = savedIn && originalKept && allClosed;
    if (!savedIn) notes.push("النتائج لم تُحفظ في الملف. اكتبيها بالدالة write() بعد تحويلها بالدالة str().");
    if (!originalKept) notes.push("الدرجات الأصلية لم تعد موجودة في grades.txt.");
    if (!allClosed && opened.length) notes.push("يوجد ملف لم يُغلق. استدعي close() بعد الانتهاء من كل ملف.");

    const score = Object.values(crit).filter(Boolean).length;
    return { crit, score, passed: score === 4, notes, sum: sumOk ? CH.sum : "", avg: has(out, "90.6") ? CH.avg : "" };
  }

  /* ---------- الواجهة ---------- */
  function render(root, ctx) {
    startWorker();
    const st = ctx.state.challenge;
    const draft = st.draft || CH.starter;
    root.innerHTML = `
      <div class="card">
        <span class="kicker">التحدي التطبيقي النهائي</span>
        <h2>🏆 أنقذي ملف درجات الطالبات!</h2>
        <div class="grid2">
          <div>
            <p>لديك ملف <code>grades.txt</code> يحتوي على الدرجات:</p>
            <div class="filebox" style="min-height:0">85\n90\n93\n87\n98</div>
            <ol class="small">
              <li>افتحي الملف بالطريقة الصحيحة.</li><li>اقرئي البيانات.</li><li>حوّلي الدرجات النصية إلى أعداد صحيحة.</li>
              <li>احسبي المجموع.</li><li>احسبي المتوسط.</li><li>ألحقي النتائج بالملف (أو بملف نتائج) بالطريقة المناسبة.</li><li>أغلقي الملف.</li>
            </ol>
          </div>
          <div>
            <h3>معايير الاجتياز (Rubric)</h3>
            <div class="rubric" id="rubric">${CH.rubric.map(c => `<div class="rub" data-c="${c.id}"><span class="s">؟</span><div><b>${c.t}</b><div class="small muted">${c.d}</div></div></div>`).join("")}</div>
            <p class="small muted">الاجتياز يتطلب تحقق المعايير الأربعة. يمكنك إعادة المحاولة بلا حد.</p>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="tabs" role="tablist"><button class="tab on" data-mode="code">✍️ محرر الكود</button><button class="tab" data-mode="blocks">🧩 وضع البطاقات (ترتيب الأسطر)</button></div>
        <div id="pyStatus" class="notice small">⏳ جارٍ تجهيز بيئة بايثون داخل المتصفح (مرة واحدة فقط)…</div>
        <div id="modeCode">
          <textarea class="editor" id="editor" spellcheck="false" aria-label="محرر كود بايثون">${draft.replace(/</g, "&lt;")}</textarea>
          <div class="row" style="margin-top:10px"><button class="btn gold" id="runBtn" disabled>▶ تشغيل والتحقق</button><button class="btn ghost sm" id="resetCode">استعادة الكود الأولي</button></div>
        </div>
        <div id="modeBlocks" class="hidden">
          <p class="small">انقري على البطاقات بالترتيب لبناء البرنامج. انتبهي: بعض البطاقات خاطئة! انقري على سطر في البرنامج لإزالته.</p>
          <div class="grid2"><div><div class="lbl">البطاقات</div><div class="blocks" id="pool"></div></div><div><div class="lbl">برنامجك</div><div class="blocks" id="prog"></div></div></div>
          <div class="row" style="margin-top:10px"><button class="btn gold" id="runBlocks" disabled>▶ تشغيل والتحقق</button><button class="btn ghost sm" id="clearBlocks">مسح البرنامج</button></div>
        </div>
        <h3 style="margin-top:16px">شاشة التنفيذ</h3>
        <div class="console" id="console">بانتظار التشغيل…</div>
        <div class="grid2" style="margin-top:10px"><div><div class="lbl">grades.txt بعد التشغيل</div><div class="filebox" id="fileAfter"></div></div><div id="report"></div></div>
      </div>
      <div class="card soft row between noprint"><span id="chNext" class="small muted">بعد محاولة واحدة على الأقل يمكنك الانتقال إلى القياس البعدي، ويبقى التحدي متاحاً لإعادة المحاولة.</span>
        <button class="btn sage" id="toPost" ${st.attempts.length ? "" : "disabled"}>الانتقال إلى القياس البعدي ←</button></div>`;

    const $ = s => root.querySelector(s);
    const ed = $("#editor");
    ed.addEventListener("keydown", e => {
      if (e.key === "Tab") { e.preventDefault(); const s = ed.selectionStart; ed.setRangeText("    ", s, ed.selectionEnd, "end"); }
    });
    ed.addEventListener("input", () => { st.draft = ed.value; ctx.persist(); });
    $("#resetCode").onclick = () => { ed.value = CH.starter; st.draft = CH.starter; ctx.persist(); };
    root.querySelectorAll("[data-mode]").forEach(t => t.onclick = () => {
      root.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === t));
      $("#modeCode").classList.toggle("hidden", t.dataset.mode !== "code");
      $("#modeBlocks").classList.toggle("hidden", t.dataset.mode !== "blocks");
      if (t.dataset.mode === "blocks") ctx.say("في وضع البطاقات تبنين البرنامج بترتيب الأسطر. فكّري: ماذا نفعل أولاً بالملف؟ وانتبهي للبطاقات المضللة!", "hint");
    });
    $("#toPost").onclick = ctx.onDone;

    // البطاقات
    let prog = [];
    const pool = CH.blocks.slice().sort(() => Math.random() - .5);
    const drawBlocks = () => {
      $("#pool").innerHTML = pool.map(b => `<div class="blk ${prog.includes(b.id) ? "used" : ""}" data-b="${b.id}">${b.code.replace(/</g, "&lt;")}</div>`).join("");
      $("#prog").innerHTML = prog.length ? prog.map((id, i) => `<div class="blk in" data-p="${i}">${CH.blocks.find(b => b.id === id).code.replace(/</g, "&lt;")}</div>`).join("") : '<div class="small muted">ابدئي بالنقر على أول سطر.</div>';
      $("#pool").querySelectorAll("[data-b]").forEach(el => el.onclick = () => { if (!prog.includes(el.dataset.b)) { prog.push(el.dataset.b); drawBlocks(); } });
      $("#prog").querySelectorAll("[data-p]").forEach(el => el.onclick = () => { prog.splice(+el.dataset.p, 1); drawBlocks(); });
    };
    drawBlocks();
    $("#clearBlocks").onclick = () => { prog = []; drawBlocks(); };

    whenReady().then(ok => {
      if (ok) { $("#pyStatus").innerHTML = "✅ بيئة بايثون جاهزة. الكود يُشغَّل فعلياً داخل متصفحك."; $("#runBtn").disabled = false; $("#runBlocks").disabled = false; }
      else { $("#pyStatus").innerHTML = "⚠️ تعذّر تشغيل بايثون على هذا الجهاز. استخدمي «وضع البطاقات»، وسيُتحقق من ترتيب الأسطر مباشرة."; $("#runBlocks").disabled = false; }
    });

    async function attempt(code, mode) {
      const btns = [$("#runBtn"), $("#runBlocks")]; btns.forEach(b => b.disabled = true);
      $("#console").textContent = "⏳ جارٍ التشغيل…";
      const t0 = Date.now();
      let r, ev;
      if (wReady) {
        const d = await runPy(code);
        if (!d.ok) { $("#console").innerHTML = `<span class="e">تعذّر التشغيل: ${d.error}</span>`; btns.forEach(b => b.disabled = false); return; }
        r = d.result; ev = evaluate(code, r);
      } else {
        ({ r, ev } = offlineBlocks(prog));
      }
      const errText = teachError(r.error, code);
      $("#console").innerHTML = (r.stdout ? r.stdout.replace(/</g, "&lt;") : "") + (errText ? `<span class="e">\n⚠ ${errText}</span>` : "") || "(لا توجد مخرجات)";
      $("#fileAfter").textContent = r.files && r.files["grades.txt"] !== undefined ? r.files["grades.txt"] : "(الملف غير موجود)";
      CH.rubric.forEach(c => { const el = root.querySelector(`.rub[data-c="${c.id}"]`); el.classList.toggle("ok", ev.crit[c.id]); el.classList.toggle("no", !ev.crit[c.id]); el.querySelector(".s").textContent = ev.crit[c.id] ? "✓" : "✗"; });
      $("#report").innerHTML = `<div class="${ev.passed ? "fb-ok" : "fb-bad"}"><b>النتيجة: ${ev.score} من 4 معايير</b>${ev.passed ? "<br>🎉 اجتزتِ التحدي!" : ""}${ev.notes.length ? "<ul class='small'>" + ev.notes.map(n => `<li>${n}</li>`).join("") + "</ul>" : ""}</div>`;
      const att = { n: st.attempts.length + 1, mode, crit: ev.crit, score: ev.score, passed: ev.passed, sum: ev.sum, avg: ev.avg, error: r.error ? r.error.type : "", seconds: Math.round((Date.now() - t0) / 1000), at: new Date().toISOString(), code: code.slice(0, 3000) };
      st.attempts.push(att);
      if (!st.best || ev.score > st.best.score) st.best = att;
      ctx.onAttempt(att, ev, errText);
      $("#toPost").disabled = false;
      btns.forEach(b => b.disabled = false);
      if (!wReady && !wFailed) { $("#runBtn").disabled = true; $("#pyStatus").innerHTML = "⏳ جارٍ إعادة تجهيز بايثون بعد إيقاف الحلقة…"; }
    }
    window.addEventListener("py-ready", () => { const b = root.querySelector("#runBtn"); if (b) { b.disabled = false; $("#pyStatus").innerHTML = "✅ بيئة بايثون جاهزة. الكود يُشغَّل فعلياً داخل متصفحك."; } });
    $("#runBtn").onclick = () => attempt(ed.value, "code");
    $("#runBlocks").onclick = () => {
      if (!prog.length) { ctx.say("ابني البرنامج أولاً بالنقر على البطاقات بالترتيب.", "hint"); return; }
      attempt(prog.map(id => CH.blocks.find(b => b.id === id).code).join("\n") + "\n", "blocks");
    };
  }

  /* تحقق احتياطي لوضع البطاقات عند تعذر تشغيل بايثون: يقارن الترتيب بالبرنامج المرجعي */
  function offlineBlocks(prog) {
    const ref = CH.blocks.filter(b => !b.distractor).sort((a, b) => a.order - b.order).map(b => b.id);
    const has = id => prog.includes(id), idx = id => prog.indexOf(id);
    const crit = {
      c1: has("b1") && has("b9") && !has("d1") && idx("b1") < idx("b3"),
      c2: has("b3") && has("b4") && !has("d2") && idx("b3") === idx("b4") - 1,
      c3: has("b6") && has("b7") && has("b8") && idx("b4") < idx("b6") && idx("b6") < idx("b7"),
      c4: has("b10") && has("b11") && has("b12") && has("b5") && idx("b9") < idx("b10") && idx("b11") < idx("b12")
    };
    const exact = prog.join() === ref.join();
    if (exact) Object.keys(crit).forEach(k => crit[k] = true);
    const score = Object.values(crit).filter(Boolean).length;
    const notes = exact ? [] : ["(تحقق احتياطي من ترتيب الأسطر لأن بايثون لم يعمل على هذا الجهاز)"].concat(!crit.c1 ? ["راجعي أوضاع الفتح: r للقراءة وa للإلحاق."] : [], !crit.c2 ? ["حوّلي كل سطر بالدالة int() داخل الحلقة."] : [], !crit.c4 ? ["لا تنسي إغلاق الملف بعد القراءة وبعد الكتابة."] : []);
    return { r: { stdout: exact ? "The sum of the grades is: 453\nThe average of the grades is: 90.6\n" : "", error: null, files: {} }, ev: { crit, score, passed: score === 4, notes, sum: exact ? 453 : "", avg: exact ? 90.6 : "" } };
  }

  return { render, evaluate, teachError, startWorker };
})();
