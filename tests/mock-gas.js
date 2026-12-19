/* خادم اختبار محلي: يشغّل backend/Code.gs نفسه داخل Node مع محاكاة لخدمات Google،
   ويخدم ملفات الموقع. للاختبار فقط، ولا يُستخدم في النشر.
   التشغيل: node tests/mock-gas.js [port] */
const http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const PORT = +process.argv[2] || 8787;

function makeSheet(name) {
  const rows = [];
  const sh = {
    name, rows, rtl: false,
    getLastRow: () => rows.length,
    getLastColumn: () => rows.reduce((m, r) => Math.max(m, r.length), 0),
    getRange: (r, c, nr = 1, nc = 1) => ({
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (rows[r - 1 + i] || [])[c - 1 + j] ?? "")),
      setValues: v => { v.forEach((row, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; row.forEach((x, j) => rows[r - 1 + i][c - 1 + j] = x); }); return chain; },
      setValue: x => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = x; return chain; }
    }),
    appendRow: v => rows.push(v.slice()),
    getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
    setFrozenRows() {}, setRightToLeft() {}, hideColumns() {}
  };
  const chain = { setFontWeight: () => chain, setBackground: () => chain, setFontColor: () => chain };
  return sh;
}
const book = {};
const ss = {
  getSheetByName: n => book[n] || null, insertSheet: n => (book[n] = makeSheet(n)), getSheets: () => Object.values(book), deleteSheet: s => delete book[s.name]
};
const cacheStore = {};
const props = { TEACHER_PIN: process.env.TEACHER_PIN || "2468" };
const ctx = {
  SpreadsheetApp: { getActiveSpreadsheet: () => ss },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  CacheService: { getScriptCache: () => ({ get: k => cacheStore[k] ?? null, put: (k, v) => cacheStore[k] = v, remove: k => delete cacheStore[k] }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null }) },
  ContentService: { MimeType: { JSON: "json" }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
  Logger: { log: console.log }, console, JSON, Date, String, Number, Object, Array, Math
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "backend/Code.gs"), "utf8"), ctx);
ctx.setup();

let failNext = 0; // لمحاكاة انقطاع الخادم
const types = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".mjs": "application/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".zip": "application/zip", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".mp4": "video/mp4", ".m4a": "audio/mp4", ".srt": "text/plain; charset=utf-8", ".vtt": "text/vtt; charset=utf-8", ".ttf": "font/ttf" };
http.createServer((req, res) => {
  if (req.url.startsWith("/exec")) {
    let body = ""; req.on("data", d => body += d); req.on("end", () => {
      if (req.method === "GET" && req.url.includes("dump")) { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify(Object.fromEntries(Object.entries(book).map(([k, s]) => [k, s.rows])))); }
      if (req.url.includes("fail=")) { failNext = +req.url.split("fail=")[1]; res.writeHead(200); return res.end("ok"); }
      if (failNext > 0) { failNext--; res.writeHead(500); return res.end("down"); }
      const out = req.method === "POST" ? ctx.doPost({ postData: { contents: body } }) : ctx.doGet();
      res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }); res.end(out.text);
    });
    return;
  }
  let p = decodeURIComponent(req.url.split("?")[0].split("#")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end("404"); }
  if (p === "/js/config.js") { const t = fs.readFileSync(f, "utf8").replace(/BACKEND_URL: "[^"]*"/, `BACKEND_URL: "http://localhost:${PORT}/exec"`).replace("SYNC_INTERVAL_MS: 20000", "SYNC_INTERVAL_MS: 2000"); res.writeHead(200, { "Content-Type": types[".js"] }); return res.end(t); }
  const stat = fs.statSync(f), range = req.headers.range, type = types[path.extname(f)] || "application/octet-stream";
  if (range) {
    const [a, b] = range.replace("bytes=", "").split("-"); const s = +a, e = b ? +b : stat.size - 1;
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${s}-${e}/${stat.size}`, "Accept-Ranges": "bytes", "Content-Length": e - s + 1 });
    return fs.createReadStream(f, { start: s, end: e }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Content-Length": stat.size, "Accept-Ranges": "bytes" });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log("mock on " + PORT));
