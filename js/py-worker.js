/* عامل بايثون: يشغّل كود الطالبة في Pyodide داخل المتصفح (دون خادم)
   ويرجع المخرجات وحالة الملفات للتحقق الفعلي من النتائج. */
import { loadPyodide } from "../vendor/pyodide/pyodide.mjs";
let py = null;
const ready = (async () => {
  py = await loadPyodide({ indexURL: new URL("../vendor/pyodide/", self.location.href).href });
  return true;
})();

const HARNESS = `
import builtins, io, sys, json, os, traceback
def __run(src, grades):
    for fn in os.listdir('.'):
        if fn.endswith('.txt'):
            os.remove(fn)
    with open('grades.txt', 'w') as f:
        f.write(grades)
    opened = []
    real_open = builtins.open
    def tracking_open(file, mode='r', *a, **k):
        fh = real_open(file, mode, *a, **k)
        opened.append((str(file), mode, fh))
        return fh
    out = io.StringIO()
    g = {'__name__': '__main__'}
    err = None
    builtins.open = tracking_open
    old = sys.stdout
    sys.stdout = out
    try:
        exec(compile(src, 'challenge.py', 'exec'), g)
    except BaseException as e:
        line = None
        if isinstance(e, SyntaxError):
            line = e.lineno
        else:
            for fr in traceback.extract_tb(e.__traceback__):
                if fr.filename == 'challenge.py':
                    line = fr.lineno
        err = {'type': type(e).__name__, 'msg': str(e), 'line': line}
    finally:
        sys.stdout = old
        builtins.open = real_open
    closed = [{'file': f, 'mode': m, 'closed': h.closed} for (f, m, h) in opened]
    for (f, m, h) in opened:
        try:
            h.close()
        except Exception:
            pass
    files = {}
    for fn in os.listdir('.'):
        if fn.endswith('.txt'):
            with real_open(fn) as fh:
                files[fn] = fh.read()
    nums = {}
    for k, v in g.items():
        if not k.startswith('__') and isinstance(v, (int, float)) and not isinstance(v, bool):
            nums[k] = v
    return json.dumps({'stdout': out.getvalue(), 'error': err, 'opened': closed, 'files': files, 'vars': nums})
`;

self.onmessage = async (ev) => {
  const { id, code, grades } = ev.data;
  try {
    await ready;
    if (!py.globals.get("__run")) py.runPython(HARNESS);
    const fn = py.globals.get("__run");
    const out = fn(code, grades);
    self.postMessage({ id, ok: true, result: JSON.parse(out) });
  } catch (e) {
    self.postMessage({ id, ok: false, error: String(e && e.message || e) });
  }
};
self.postMessage({ hello: true });
ready.then(() => self.postMessage({ ready: true })).catch(e => self.postMessage({ loadError: String(e) }));
