/* اختبار شامل للسيناريوهات في متصفح حقيقي (Playwright + Chrome)
   يتطلب تشغيل: node tests/mock-gas.js 8787 */
const { chromium } = require(process.env.PW || "playwright");
const BASE = "http://localhost:8787";
const SHOTS = process.env.SHOTS || "/tmp/shots";
const results = [];
const check = (n, ok, info = "") => { results.push({ n, ok: !!ok, info }); console.log((ok ? "✅" : "❌") + " " + n + (info ? " — " + info : "")); };
const dump = async () => (await fetch(BASE + "/exec?dump=1")).json();
const rowsOf = (d, sheet) => (d[sheet] || []).slice(1);
const col = (d, sheet, name) => (d[sheet] || [[]])[0].indexOf(name);

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, ...opts });
  const p = await ctx.newPage();
  p.errs = [];
  p.on("pageerror", e => p.errs.push(e.message));
  p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR/.test(m.text())) p.errs.push(m.text()); });
  return { ctx, p };
}
const clickText = (p, sel, text) => p.locator(sel, { hasText: text }).first().click();
async function answerQuiz(p, text) { const re = new RegExp("^" + text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"); await p.locator("#quizCard .opt:not([disabled])").filter({ has: p.locator("span:last-child", { hasText: re }) }).first().click(); await p.waitForTimeout(300); }
async function speedMedia(p, sel) { await p.waitForSelector(sel); await p.evaluate(s => { const m = document.querySelector(s); m.muted = true; m.playbackRate = 16; return m.play(); }, sel); }

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });

  /* ================= السيناريو 1: طالبة كاملة ================= */
  const { ctx, p } = await newPage(browser);
  await p.goto(BASE + "/index.html");
  // (2) اسم فارغ أو فصل غير محدد
  await p.click("#regForm button[type=submit]");
  check("2a اسم فارغ يُرفض", (await p.textContent("#regErr")).includes("اسمك"));
  await p.fill("#nm", "ريم الاختبار");
  await p.click("#regForm button[type=submit]");
  check("2b فصل فارغ يُرفض", (await p.textContent("#regErr")).includes("فصلك"));
  await p.evaluate(() => { const s = document.getElementById("cls"); const o = document.createElement("option"); o.textContent = "ثالث 9"; s.appendChild(o); s.value = "ثالث 9"; });
  await p.click("#regForm button[type=submit]");
  check("2c فصل غير صحيح يُرفض", (await p.textContent("#regErr")).includes("ثالث 1 إلى ثالث 6"));
  await p.selectOption("#cls", "ثالث 2");
  await p.click("#regForm button[type=submit]");
  await p.waitForSelector("[data-q=pq1]");
  check("1 دخول طالبة جديدة ومعرّف جلسة فريد", await p.evaluate(() => /^ses-[0-9a-f-]{36}$/.test(Store.state.sessionId) && Store.state.studentUid.startsWith("stu-")));
  // (3) اختلاف الإجابتين ← سؤال فاصل
  await p.click('[data-q=pq1][data-v=visual]'); await p.click('[data-q=pq2][data-v=kinesthetic]');
  await p.waitForSelector("#tbBtn");
  check("3a اختلاف التفضيلين يعرض الاختيار أو السؤال الفاصل", await p.isVisible("[data-pick=visual]") && await p.isVisible("[data-pick=kinesthetic]"));
  await p.click("#tbBtn"); await p.click("[data-tb=kinesthetic]");
  await p.waitForSelector("#tSubmit", { timeout: 5000 });
  check("3b حُسم المسار بالسؤال الفاصل", await p.evaluate(() => Store.state.prefs.decidedBy === "tiebreaker" && Store.state.primaryPath === "kinesthetic"));
  // (13) القبلي: إجابة خاطئة وصحيحة، دون تغذية راجعة ودون بايت
  check("13a بايت صامت أثناء القبلي", await p.evaluate(() => document.getElementById("byteDock").classList.contains("hidden")));
  await p.click("#tSubmit");
  check("13b لا إرسال قبل الإجابة عن السؤالين", (await p.textContent("#tErr")).length > 0);
  await p.click('[data-q="0"][data-i="0"]'); await p.click('[data-q="1"][data-i="1"]');
  await p.click("#tSubmit");
  await p.waitForSelector(".stations");
  check("13c القبلي 1/2 = 50% ولا تُكشف الإجابات", await p.evaluate(() => Store.state.pre.score === 1 && Store.state.pre.pct === 50) && !(await p.content()).includes("fb-ok"));
  await p.screenshot({ path: SHOTS + "/02-map.png" });

  // ===== المحطة 1: مسار عملي (مختبر الترتيب) + إجابة صحيحة من أول مرة (6)
  await p.click('[data-o=O1]');
  await p.waitForSelector(".lab");
  for (const c of ["open()", "read() / write()", "close()"]) await p.locator(".lcard", { hasText: c }).click();
  await p.waitForSelector("#quizCard .opt");
  check("4-عملي: إكمال المختبر يفتح سؤال التحقق", await p.evaluate(() => Store.state.outcomes.O1.status === "completed"));
  check("قاعدة: إكمال النشاط ليس إتقاناً", await p.evaluate(() => !/mastered/.test(Store.state.outcomes.O1.status)));
  await answerQuiz(p, "open ثم القراءة أو الكتابة ثم close");
  check("6 صحيحة من المحاولة الأولى = إتقان مستقل", await p.evaluate(() => Store.state.outcomes.O1.status === "mastered_independent"));
  await p.screenshot({ path: SHOTS + "/03-o1-correct.png" });
  await p.waitForSelector("#nextSt"); await p.click("#nextSt");

  // ===== المحطة 2: استكشاف مسار القراءة + خطأ ثم صحيحة بعد تلميح (5)(7)
  await p.waitForSelector('[data-p=readwrite]');
  await p.click('[data-p=readwrite]');
  await p.fill("#wIn", 'f = open("notes.txt", "r")'); await p.click("#wChk");
  await p.waitForSelector("#quizCard .opt");
  check("4-قرائي + زر استكشاف مسار آخر يُسجَّل", await p.evaluate(() => Store.state.extraPaths.includes("readwrite") && Store.state.badges.includes("explorer")));
  await answerQuiz(p, "w");
  check("5 التلميح الأول يظهر بعد الخطأ", (await p.textContent("#qfb")).includes("تلميح بايت 1"));
  await answerQuiz(p, "r");
  check("7 صحيحة بعد تلميح = إتقان بمساندة", await p.evaluate(() => Store.state.outcomes.O2.status === "mastered_supported"));
  await p.waitForSelector("#nextSt"); await p.click("#nextSt");

  // ===== المحطة 3: مسار بصري (فيديو) + خطأ 3 مرات (8) ثم مراجعة وإعادة (9)
  await p.waitForSelector('[data-p=visual]');
  await p.click('[data-p=visual]');
  await speedMedia(p, "#vbox video");
  await p.waitForSelector("#quizCard .opt", { timeout: 30000 });
  check("4-بصري: مشاهدة 70% من المقطع تكمل النشاط", await p.evaluate(() => Store.state.outcomes.O3.completed.includes("visual")));
  await p.screenshot({ path: SHOTS + "/04-visual.png" });
  await answerQuiz(p, "read()"); await answerQuiz(p, "readline()"); await answerQuiz(p, "close()");
  await p.waitForTimeout(500);
  check("5 التلميح الثالث يشرح الحل", (await p.textContent("#qfb")).includes("تلميح بايت 3"));
  check("8 خاطئة بعد استنفاد المحاولات = يحتاج مراجعة", await p.evaluate(() => Store.state.outcomes.O3.needsReview && Store.state.outcomes.O3.status === "completed"));
  await p.waitForSelector("#supBtn", { timeout: 6000 });
  check("التشخيص: بايت يقترح وسيلة بديلة", (await p.textContent("#supBtn")).length > 3);
  await p.click("#supBtn");
  await p.waitForSelector(".modal #supBody");
  await p.click(".modal .x");
  await p.click("#retryBtn");
  await p.waitForSelector("#quizCard .opt");
  check("9 سؤال إعادة مختلف بعد المراجعة", (await p.textContent("#quizCard")).includes("x = f.read()"));
  await answerQuiz(p, "محتوى الملف كاملاً كنص واحد");
  check("9 نجاح الإعادة = إتقان بمساندة مع حفظ المحاولة الأولى منفصلة", await p.evaluate(() => { const o = Store.state.outcomes.O3; return o.status === "mastered_supported" && o.first.correct === false && o.retry.correct === true && Store.state.badges.includes("persist"); }));
  await p.waitForSelector("#nextSt"); await p.click("#nextSt");

  // ===== المحطة 4: مسار سمعي
  await p.waitForSelector('[data-p=auditory]');
  await p.click('[data-p=auditory]');
  await speedMedia(p, "#pathBody audio");
  await p.waitForSelector("#quizCard .opt", { timeout: 30000 });
  check("4-سمعي: الاستماع يكمل النشاط والنص المرافق ظاهر", await p.evaluate(() => Store.state.outcomes.O4.completed.includes("auditory") && document.querySelectorAll("#tr p[data-s]").length > 2));
  await p.screenshot({ path: SHOTS + "/05-audio.png" });
  await answerQuiz(p, "يتم استبدال المحتوى السابق");
  await p.waitForSelector("#nextSt"); await p.click("#nextSt");

  // ===== المحطة 5 و6: مختبرات عملية
  await p.waitForSelector("#wrun");
  await p.click("#wrun");
  await p.waitForSelector("#quizCard .opt");
  await answerQuiz(p, "a");
  await p.waitForSelector("#nextSt"); await p.click("#nextSt");
  await p.waitForSelector("#cOpen");
  await p.click("#cOpen"); await p.click("#cWrite"); await p.click("#cStop");
  await p.click("#cOpen"); await p.click("#cWrite"); await p.click("#cClose");
  await p.waitForSelector("#quizCard .opt");
  check("10 إكمال المحاكي المصغر (الإغلاق)", await p.evaluate(() => Store.state.outcomes.O6.completed.includes("kinesthetic")));
  await answerQuiz(p, "إغلاق الملف بعد الانتهاء من التعامل معه");
  await p.waitForSelector("#nextSt"); await p.click("#nextSt");
  await p.waitForSelector(".stations");

  // ===== التحدي (11)(12): اختياري، مبسّط بالسحب، والنسخة المتقدمة متاحة
  check("التحدي اختياري: القياس البعدي متاح دون أي محاولة", await p.isVisible("#toPost2") && await p.isEnabled("[data-final]"));
  await p.click("[data-final]");
  await p.waitForSelector("#runSimple");
  const fillSlots = async map => {
    await p.click("#clearSimple");
    for (const [slot, tok] of map) { await p.click(`#tokens [data-t="${tok}"]`); await p.click(`#codeboard .slot[data-s="${slot}"]`); }
  };
  await p.click("#runSimple");
  await p.waitForFunction(() => Store.state.challenge.attempts.length === 1);
  check("12a الفراغات الفارغة لا تجتاز وتعطي رسالة", await p.evaluate(() => !Store.state.challenge.passed && Store.state.challenge.attempts[0].type === "simple") && (await p.textContent("#sReport")).length > 10);
  // التعبئة بالنقر (بديل السحب) مع الوضع "w" بدل "a"
  await fillSlots([["B1", 0], ["B2", 3], ["B3", 5], ["B4", 1], ["B5", 6], ["B6", 9]]);
  await p.click("#runSimple");
  await p.waitForFunction(() => Store.state.challenge.attempts.length === 2);
  check("12b اختيار الوضع w بدل a يُكتشف (حذف الدرجات)", await p.evaluate(() => { const a = Store.state.challenge.attempts[1]; return !a.passed && !a.crit.c2 && a.crit.c1 && a.crit.c4; }) && !(await p.textContent("#sFile")).includes("85"), await p.textContent("#sFile"));
  // سحب حقيقي بالمؤشر لبطاقة "a" إلى الفراغ الرابع
  await fillSlots([["B1", 0], ["B2", 3], ["B3", 5], ["B5", 6], ["B6", 9]]);
  await p.locator('#tokens [data-t="2"]').dragTo(p.locator('#codeboard .slot[data-s="B4"]'));
  check("السحب بالمؤشر يضع البطاقة في الفراغ", await p.evaluate(() => Store.state.challenge.fill.B4 === '"a"'));
  await p.click("#runSimple");
  await p.waitForFunction(() => Store.state.challenge.attempts.length === 3);
  const fileAfter = await p.textContent("#sFile");
  check("11 اجتياز التحدي المبسّط: قراءة ثم إلحاق 95 ثم إغلاق", await p.evaluate(() => Store.state.challenge.passed && Store.state.challenge.attempts[2].score === 4) && fileAfter.includes("85") && fileAfter.trim().endsWith("95"), fileAfter.replace(/\n/g, " "));
  await p.screenshot({ path: SHOTS + "/06-challenge.png", fullPage: true });
  // النسخة المتقدمة الاختيارية (بايثون حقيقي)
  await p.click("#advBox summary");
  await p.waitForSelector("#runBtn:not([disabled])", { timeout: 120000 });
  const starter = await p.inputValue("#editor");
  const bad = starter.replace('open("grades.txt", ___)', 'open("grades.txt", "r")').replace("___(grade)", "int(grade)").replace('gr = open("grades.txt", ___)', 'gr = open("grades.txt", "w")').replace(/\n___\n/, "\ngr.close()\n");
  await p.fill("#editor", bad); await p.click("#runBtn");
  await p.waitForFunction(() => Store.state.challenge.attempts.length === 4, null, { timeout: 30000 });
  check("12c المتقدم: فتح الملف بـ w يُكتشف", await p.evaluate(() => { const a = Store.state.challenge.attempts[3]; return a.type === "advanced" && !a.passed && !a.crit.c1 && a.crit.c3; }), await p.textContent("#report"));
  const loop = bad.replace("    grade = gr.readline()\n", "");
  await p.fill("#editor", loop); await p.click("#runBtn");
  await p.waitForFunction(() => Store.state.challenge.attempts.length === 5, null, { timeout: 30000 });
  check("12d المتقدم: حلقة لا تنتهي تُوقف وتعطي رسالة", (await p.textContent("#console")).includes("بلا نهاية"));
  await p.waitForSelector("#runBtn:not([disabled])", { timeout: 120000 });
  await p.fill("#editor", bad.replace('gr = open("grades.txt", "w")', 'gr = open("grades.txt", "a")')); await p.click("#runBtn");
  await p.waitForFunction(() => Store.state.challenge.attempts.length === 6, null, { timeout: 60000 });
  check("المتقدم: الاجتياز بالمعايير الأربعة (453 و90.6 فعلياً)", await p.evaluate(() => Store.state.challenge.attempts[5].score === 4 && Store.state.challenge.attempts[5].passed));
  await p.click("[data-mode=blocks]");
  for (const id of ["b1", "b2", "b3", "d2", "b5", "b6", "b7", "b8", "b9", "b10", "b11", "b12"]) await p.click(`#pool [data-b=${id}]`);
  await p.click("#runBlocks");
  await p.waitForFunction(() => Store.state.challenge.attempts.length === 7, null, { timeout: 30000 });
  check("وضع البطاقات المتقدم: البطاقة المضللة (جمع نص) تُكتشف", (await p.textContent("#console")).includes("int()"));
  await p.click("#toPost");

  // ===== البعدي (13) + الرضا (15) + التقرير والشهادة (14)
  await p.waitForSelector("#tSubmit");
  check("13d بايت صامت أثناء البعدي", await p.evaluate(() => document.getElementById("byteDock").classList.contains("hidden")));
  await p.click('[data-q="0"][data-i="2"]'); await p.click('[data-q="1"][data-i="1"]'); await p.click("#tSubmit");
  await p.waitForSelector("#sSend");
  check("13e البعدي 2/2 والفرق +50 نقطة", await p.evaluate(() => Store.state.post.pct === 100 && Store.state.post.pct - Store.state.pre.pct === 50));
  await p.click("#sSend");
  check("15a الرضا يتطلب الإجابة", (await p.textContent("#sErr")).length > 0);
  await p.click('[data-r="5"]'); await p.click('[data-h="0"]'); await p.fill("#cmt", "تجربة ممتعة"); await p.click("#sSend");
  await p.waitForSelector(".cert");
  const cert = await p.textContent(".cert");
  check("14 الشهادة صادقة: اجتياز التحدي و6 نواتج مع ذكر المساندة", cert.includes("اجتازته") && cert.includes("6 من 6") && cert.includes("(بمساندة)"));
  await p.screenshot({ path: SHOTS + "/07-report.png", fullPage: true });
  await p.waitForTimeout(3000);
  const code = await p.evaluate(() => Store.state.resumeCode + "-" + Store.state.sessionId.slice(-6));
  const sid = await p.evaluate(() => Store.state.sessionId);

  // (17) منع التكرار: إعادة التحميل وإعادة فتح التقرير
  await p.reload(); await p.waitForTimeout(800);
  check("18a بعد إعادة التحميل لا يُعرض التقرير دون رمز (جهاز مشترك)", !(await p.isVisible(".cert")));
  await p.click("summary"); await p.fill("#resCode", code); await p.click("#resBtn");
  await p.waitForSelector(".cert"); await p.waitForTimeout(3000);
  let d = await dump();
  const sidCol = s => col(d, s, "session_id");
  const countFor = s => rowsOf(d, s).filter(r => r[sidCol(s)] === sid).length;
  check("17 لا تكرار بعد إعادة التحميل", countFor("Pre_Assessment") === 1 && countFor("Post_Assessment") === 1 && countFor("Certificates") === 1 && countFor("Learning_Impact") === 1 && countFor("Student_Data") === 1 && countFor("Satisfaction_Survey") === 1,
    ["Pre_Assessment", "Post_Assessment", "Certificates", "Learning_Impact", "Student_Data", "Formative_Assessment", "Practical_Challenge", "Learning_Progress", "Learning_Preferences", "Satisfaction_Survey"].map(s => s + "=" + countFor(s)).join(" "));
  check("الأوراق العشر مستلمة من الخادم", ["Student_Data", "Learning_Preferences", "Pre_Assessment", "Learning_Progress", "Formative_Assessment", "Practical_Challenge", "Post_Assessment", "Learning_Impact", "Satisfaction_Survey", "Certificates"].every(s => countFor(s) > 0));
  const fa = rowsOf(d, "Formative_Assessment").filter(r => r[sidCol("Formative_Assessment")] === sid);
  check("سجل تكويني لكل ناتج + سجل منفصل للإعادة", fa.length === 7);
  check("التحقق من الحفظ: لا سجلات معلّقة", await p.evaluate(() => Store.outboxSize() === 0));
  await ctx.close();

  /* ================= السيناريو 2: انقطاع الإنترنت (16) ================= */
  const B2 = await newPage(browser); const q = B2.p;
  await q.goto(BASE + "/index.html");
  await q.evaluate(() => navigator.serviceWorker.ready); await q.reload(); await q.waitForTimeout(500);
  await q.fill("#nm", "هند الاتصال"); await q.selectOption("#cls", "ثالث 5"); await q.click("#regForm button[type=submit]");
  await q.waitForSelector("[data-q=pq1]");
  await B2.ctx.setOffline(true);
  await q.click('[data-q=pq1][data-v=readwrite]'); await q.click('[data-q=pq2][data-v=readwrite]');
  await q.click("#okPref"); await q.waitForSelector("#tSubmit");
  await q.click('[data-q="0"][data-i="1"]'); await q.click('[data-q="1"][data-i="1"]'); await q.click("#tSubmit");
  await q.waitForSelector(".stations");
  const pend = await q.evaluate(() => Store.outboxSize());
  check("16a دون اتصال: السجلات محفوظة مؤقتاً مع رسالة واضحة", pend > 0 && (await q.getAttribute("#syncChip", "title")).includes("لا يوجد اتصال"), "معلّق=" + pend + " " + await q.getAttribute("#syncChip", "title") + " onLine=" + await q.evaluate(() => navigator.onLine));
  await q.reload(); await q.waitForSelector("#contBtn");
  check("16b بعد إعادة التحميل تظهر آخر مرحلة ويمكن المتابعة", (await q.textContent(".reg")).includes("خريطة الرحلة"));
  await q.click("#contBtn"); await q.waitForSelector(".stations");
  await B2.ctx.setOffline(false);
  await q.evaluate(() => window.dispatchEvent(new Event("online")));
  await q.waitForFunction(() => Store.outboxSize() === 0, null, { timeout: 15000 });
  const sid2 = await q.evaluate(() => Store.state.sessionId);
  d = await dump();
  check("16c عند عودة الاتصال تُرسل السجلات مرة واحدة", rowsOf(d, "Pre_Assessment").filter(r => r[col(d, "Pre_Assessment", "session_id")] === sid2).length === 1, JSON.stringify(Object.fromEntries(Object.keys(d).map(k => [k, rowsOf(d, k).filter(r => r.includes(sid2)).length]))));
  // خادم متعطل ثم يعود
  await fetch(BASE + "/exec?fail=2");
  await q.click('[data-o=O1]'); await q.waitForSelector("#wIn");
  await q.waitForFunction(() => Store.status().mode === "error", null, { timeout: 10000 });
  const errTitle = await q.getAttribute("#syncChip", "title");
  await q.waitForFunction(() => Store.outboxSize() === 0, null, { timeout: 30000 });
  check("16d تعطل الخادم مؤقتاً: رسالة ثم إعادة محاولة تلقائية ناجحة", errTitle.includes("ستُعاد المحاولة"), errTitle);
  await fetch(BASE + "/exec?fail=0");
  await B2.ctx.close();

  /* ================= السيناريو 3: استعادة من جهاز آخر ================= */
  const B3 = await newPage(browser); const r3 = B3.p;
  await r3.goto(BASE + "/index.html"); await r3.click("summary");
  await r3.fill("#resCode", "AAAAAAAA-000000"); await r3.click("#resBtn"); await r3.waitForTimeout(800);
  check("18b رمز خاطئ لا يكشف بيانات", (await r3.textContent("#resErr")).length > 0);
  await r3.fill("#resCode", code); await r3.click("#resBtn");
  await r3.waitForSelector(".cert", { timeout: 8000 });
  check("16e استعادة الجلسة من جهاز آخر برمزها", (await r3.textContent(".cert")).includes("ريم الاختبار"));
  await B3.ctx.close();

  /* ================= السيناريو 4: لوحة المعلمة (19)(20) ================= */
  const B4 = await newPage(browser); const t = B4.p;
  await t.goto(BASE + "/teacher.html");
  await t.fill("#pin", "0000"); await t.click("#lBtn"); await t.waitForTimeout(800);
  check("20a رمز معلمة خاطئ يُرفض", (await t.textContent("#lErr")).includes("غير صحيح"));
  const raw = await (await fetch(BASE + "/exec", { method: "POST", body: JSON.stringify({ action: "teacher", pin: "2468" }) })).json();
  check("18c بيانات المعلمة لا تتضمن لقطات الجلسات أو تجزئة الرموز", !JSON.stringify(raw).includes("state_json") && !JSON.stringify(raw).includes("resume_hash"));
  await t.fill("#pin", "2468"); await t.click("#lBtn");
  await t.waitForSelector(".kpis");
  check("20b لوحة المعلمة تعرض الطالبات من السجل المركزي", (await t.textContent("main")).includes("ريم الاختبار") && (await t.locator("svg.chart").count()) >= 8);
  await t.screenshot({ path: SHOTS + "/08-teacher.png", fullPage: true });
  const [dl] = await Promise.all([t.waitForEvent("download"), t.click("#xlsBtn")]);
  const fp = SHOTS + "/export.xlsx"; await dl.saveAs(fp);
  check("19 تصدير Excel", require("fs").statSync(fp).size > 4000, dl.suggestedFilename());
  await t.goto(BASE + "/teacher.html"); await t.click("#demoBtn"); await t.waitForSelector(".demo-banner");
  check("بيانات توضيحية معلّمة بوضوح ولا تختلط بالحقيقية", (await t.textContent(".demo-banner")).includes("ليست بيانات طالبات"));
  await t.screenshot({ path: SHOTS + "/09-teacher-demo.png", fullPage: true });
  await B4.ctx.close();

  /* ================= السيناريو 5: الأحجام (جوال، لوحي، حاسوب) ================= */
  const sizes = [[320, 640], [375, 812], [430, 932], [768, 1024], [1024, 768], [1280, 900], [1440, 900]];
  const sizeIssues = [];
  let m;
  for (const [w, h] of sizes) {
    const Bx = await newPage(browser, w < 900 ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } }); m = Bx.p;
    await m.goto(BASE + "/index.html"); await m.waitForTimeout(400);
    await m.fill("#nm", "اختبار الأحجام"); await m.selectOption("#cls", "ثالث 4"); await m.click("#regForm button[type=submit]");
    await m.waitForSelector("[data-q]");
    await m.evaluate(() => { const s = Store.state; s.prefs = { preference: "visual" }; s.primaryPath = "visual"; s.pre = { submittedAt: 1, score: 1, pct: 50 }; s.stage = "station"; s.currentStation = "O5"; Store.persist(); });
    for (const [name, prep] of [["station", null], ["challenge", () => { const s = Store.state; for (const o of CONTENT.OUTCOMES) { s.outcomes[o.id].first = { finished: true, correct: true, attempts: 1 }; s.outcomes[o.id].status = "mastered_independent"; } s.stage = "challenge"; Store.persist(); }], ["map", () => { Store.state.stage = "map"; Store.persist(); }]]) {
      if (prep) await m.evaluate(prep);
      await m.goto(BASE + "/index.html"); await m.waitForSelector("#contBtn"); await m.click("#contBtn"); await m.waitForTimeout(500);
      const r = await m.evaluate(() => {
        const ov = document.documentElement.scrollWidth > innerWidth + 1;
        const dock = document.getElementById("byteDock"), fab = document.getElementById("byteFab"), main = document.getElementById("app");
        const wide = innerWidth >= 1100, dr = dock.getBoundingClientRect(), mr = main.getBoundingClientRect(), fr = fab.getBoundingClientRect();
        const dockOk = wide ? (dr.right <= mr.left + 1 || dr.left >= mr.right - 1) && getComputedStyle(fab).display === "none"
                            : getComputedStyle(fab).display !== "none" && fr.right <= innerWidth && fr.bottom <= innerHeight && fr.width >= 44;
        const small = [...document.querySelectorAll("#app button:not([disabled]), #app .btn")].filter(b => { const q = b.getBoundingClientRect(); return q.width && q.height < 40; }).length;
        return { ov, dockOk, small };
      });
      if (r.ov || !r.dockOk || r.small) sizeIssues.push(`${w}px ${name}: ${JSON.stringify(r)}`);
      await m.screenshot({ path: `${SHOTS}/size-${w}-${name}.png` });
    }
    if (w < 1100) {
      await m.click("#byteFab"); await m.waitForTimeout(500);
      const open = await m.evaluate(() => { const d = document.getElementById("byteDock"); const r = d.getBoundingClientRect(); return d.classList.contains("open") && r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; });
      await m.click("#byteClose"); await m.waitForTimeout(500);
      const closed = await m.evaluate(() => !document.getElementById("byteDock").classList.contains("open"));
      if (!open || !closed) sizeIssues.push(`${w}px: نافذة بايت لا تُفتح/تُغلق داخل الشاشة`);
      if (w <= 760) { await m.click("#menuBtn"); const vis = await m.isVisible("#menuPop [data-m=card]"); await m.keyboard.press("Escape"); if (!vis) sizeIssues.push(`${w}px: القائمة لا تظهر`); }
    }
    m.errs.forEach(e => sizeIssues.push(`${w}px JS: ${e}`));
    await Bx.ctx.close();
  }
  check("الأحجام 320–1440: لا تمرير أفقي، بايت لا يغطي المحتوى، أزرار ≥ 40px، القائمة ونافذة بايت تعملان", sizeIssues.length === 0, sizeIssues.slice(0, 6).join(" | "));

  const allErrs = [p, q, r3, t].flatMap(x => x.errs || []);
  check("لا أخطاء JavaScript في الصفحات", allErrs.length === 0, allErrs.slice(0, 5).join(" | "));
  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  require("fs").writeFileSync(SHOTS + "/results.json", JSON.stringify(results, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error("FATAL", e); process.exit(2); });
