/* عامل الخدمة: يحفظ واجهة الموقع لتفتح دون اتصال، فتستعيد الطالبة جلستها بعد الانقطاع.
   لا يخزّن بيانات الطالبات (تبقى في التخزين المحلي حتى تأكيد الخادم)،
   ولا يخزّن طلبات الحفظ إلى Google. */
const VERSION = "fl-v2.0.0";
const CORE = [
  "./", "index.html", "teacher.html", "simulator.html", "css/style.css", "css/teacher.css",
  "js/config.js", "js/icons.js", "js/visuals.js", "js/content.js", "js/byte.js", "js/store.js", "js/labs.js", "js/challenge.js", "js/app.js", "js/teacher.js", "js/py-worker.js",
  "fonts/IBMPlexSansArabic-Regular.ttf", "fonts/IBMPlexSansArabic-SemiBold.ttf", "fonts/IBMPlexSansArabic-Bold.ttf", "fonts/IBMPlexMono-Regular.ttf",
  "media/img/student-pointing.webp", "media/scenes/gate.svg", "media/scenes/control.svg", "media/scenes/lab.svg", "media/scenes/rw.svg", "media/scenes/command.svg", "media/scenes/hall.svg", "media/img/student-celebrate.webp", "media/srt/files-lesson.srt", "media/srt/lost-data.srt"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;           // طلبات الحفظ وGoogle لا تُلمس
  if (/\.(mp4|m4a)$/.test(url.pathname) || req.headers.has("range")) return;  // الوسائط تُبث مباشرة
  const isCode = /\.(html|js|mjs|css|json)$/.test(url.pathname) || url.pathname.endsWith("/");
  if (isCode) {
    // الشبكة أولاً لضمان أحدث نسخة، والذاكرة عند الانقطاع
    e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
  } else {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok && r.status === 200) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; })));
  }
});
