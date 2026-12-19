/**
 * رحلة إنقاذ الذاكرة الضائعة — الخادم الوسيط (Google Apps Script)
 * ------------------------------------------------------------
 * - يستقبل سجلات الطالبات ويحفظها في 10 أوراق داخل جدول Google.
 * - يمنع التكرار: كل سجل له مفتاح (record_key)؛ إن وُجد يُحدَّث الصف بدل إضافة صف جديد.
 * - يعيد للموقع قائمة السجلات المحفوظة فعلاً (تأكيد الحفظ من الخادم).
 * - لوحة المعلمة لا تقرأ البيانات إلا بعد التحقق من رمز المعلمة المحفوظ في خصائص السكربت.
 * - لا توجد في الموقع أي مفاتيح سرية.
 *
 * الإعداد: شغّلي الدالة setup() مرة واحدة، ثم ضعي رمز المعلمة في
 * إعدادات المشروع ← خصائص السكربت: TEACHER_PIN
 */

var SHEETS = {
  Student_Data: ['session_id', 'student_uid', 'student_name', 'class_name', 'started_at', 'last_seen', 'stage', 'last_completed_stage', 'primary_path', 'active_minutes', 'completed_at', 'resume_tag', 'resume_hash', 'app_version', 'state_json'],
  Learning_Preferences: ['session_id', 'student_uid', 'class_name', 'q1', 'q2', 'tiebreak', 'preference', 'decided_by', 'note'],
  Pre_Assessment: ['session_id', 'student_uid', 'class_name', 'q1_item', 'q1_answer', 'q1_correct', 'q2_item', 'q2_answer', 'q2_correct', 'score', 'max_score', 'percent', 'started_at', 'submitted_at', 'seconds'],
  Learning_Progress: ['session_id', 'student_uid', 'class_name', 'outcome', 'path', 'event', 'detail'],
  Formative_Assessment: ['session_id', 'student_uid', 'class_name', 'outcome', 'outcome_title', 'item_id', 'phase', 'first_answer', 'first_correct', 'attempts', 'hints_used', 'final_correct', 'response_seconds', 'mastery_status', 'misconceptions', 'primary_path', 'paths_completed', 'support_used'],
  Practical_Challenge: ['session_id', 'student_uid', 'class_name', 'attempt_no', 'mode', 'c1_mode', 'c2_read_convert', 'c3_sum_avg', 'c4_save_close', 'score', 'max_score', 'passed', 'sum', 'average', 'error_type', 'seconds', 'code'],
  Post_Assessment: ['session_id', 'student_uid', 'class_name', 'q1_item', 'q1_answer', 'q1_correct', 'q2_item', 'q2_answer', 'q2_correct', 'score', 'max_score', 'percent', 'started_at', 'submitted_at', 'seconds'],
  Learning_Impact: ['session_id', 'student_uid', 'class_name', 'preference', 'primary_path', 'extra_paths', 'pre_score', 'pre_percent', 'post_score', 'post_percent', 'diff_pp', 'mastered_independent', 'mastered_supported', 'needs_review', 'activities_completed', 'challenge_best_score', 'challenge_passed', 'challenge_attempts', 'hints_total', 'active_minutes', 'xp', 'badges'],
  Satisfaction_Survey: ['session_id', 'student_uid', 'class_name', 'rating', 'helped', 'comment'],
  Certificates: ['session_id', 'student_uid', 'cert_id', 'student_name', 'class_name', 'issued_at', 'journey_completed', 'pre_percent', 'post_percent', 'challenge_status', 'outcomes_mastered', 'outcomes_independent']
};
var META = ['record_key', 'event_id', 'saved_at', 'client_at'];
var MAX_CELL = 45000;

/** إنشاء الأوراق والعناوين (شغّليها مرة واحدة من المحرر) */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var head = META.concat(SHEETS[name]);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#2b3350').setFontColor('#ffffff');
      sh.setFrozenRows(1);
      sh.setRightToLeft(true);
    }
  });
  var def = ss.getSheetByName('Sheet1') || ss.getSheetByName('الورقة1');
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
  var sd = ss.getSheetByName('Student_Data');
  if (sd) sd.hideColumns(META.length + SHEETS.Student_Data.indexOf('state_json') + 1);
  if (!PropertiesService.getScriptProperties().getProperty('TEACHER_PIN')) {
    Logger.log('تذكير: أضيفي خاصية TEACHER_PIN من إعدادات المشروع ← خصائص السكربت.');
  }
}

function doGet() {
  return json({ ok: true, service: 'filelesson', time: new Date().toISOString() });
}

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json({ ok: false, error: 'bad json' }); }
  try {
    if (body.action === 'save') return json(save(body.records || []));
    if (body.action === 'resume') return json(resume(body));
    if (body.action === 'teacher') return json(teacher(body));
    return json({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  }
}

/* ---------------- الحفظ دون تكرار ---------------- */
function save(records) {
  if (!Array.isArray(records) || records.length > 60) return { ok: false, error: 'too many records' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var cache = {}, saved = [];
    records.forEach(function (r) {
      if (!r || !SHEETS[r.sheet] || !r.eventId || !r.data) return;
      if (!/^ses-[0-9a-f-]{36}$/.test(String(r.data.session_id || ''))) return;
      var c = cache[r.sheet] || (cache[r.sheet] = loadSheet(ss, r.sheet));
      var key = String(r.key || r.eventId).slice(0, 200);
      var row = {};
      row.record_key = key; row.event_id = String(r.eventId).slice(0, 80); row.saved_at = new Date().toISOString(); row.client_at = String(r.at || '').slice(0, 40);
      Object.keys(r.data).forEach(function (k) {
        if (!/^[a-z0-9_]{1,40}$/.test(k)) return;
        var v = r.data[k];
        if (v !== null && typeof v === 'object') v = JSON.stringify(v);
        if (typeof v === 'string') { v = v.slice(0, MAX_CELL); if (/^[=+\-@]/.test(v)) v = "'" + v; }
        row[k] = v;
        if (c.head.indexOf(k) < 0) { c.head.push(k); c.sh.getRange(1, c.head.length).setValue(k).setFontWeight('bold'); }
      });
      var values = c.head.map(function (h) { return row[h] === undefined ? '' : row[h]; });
      var at = c.index[key];
      if (at) c.sh.getRange(at, 1, 1, values.length).setValues([values]);
      else { c.sh.appendRow(values); c.index[key] = c.sh.getLastRow(); }
      saved.push(r.eventId);
    });
    return { ok: true, saved: saved };
  } finally {
    lock.releaseLock();
  }
}

function loadSheet(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh) { setup(); sh = ss.getSheetByName(name); }
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  var index = {};
  var n = sh.getLastRow();
  if (n > 1) {
    var keys = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) index[String(keys[i][0])] = i + 2;
  }
  return { sh: sh, head: head, index: index };
}

/* ---------------- استعادة الجلسة برمزها ---------------- */
function resume(body) {
  var tag = String(body.resume_tag || '').toLowerCase(), hash = String(body.resume_hash || '');
  if (!/^[0-9a-f]{6}$/.test(tag) || !/^[0-9a-f]{64}$/.test(hash)) return { ok: false, error: 'رمز غير صالح' };
  var cache = CacheService.getScriptCache(), ck = 'res_' + tag, tries = Number(cache.get(ck) || 0);
  if (tries >= 8) return { ok: false, error: 'محاولات كثيرة، حاولي بعد 10 دقائق' };
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Student_Data');
  var data = sh.getDataRange().getValues(), head = data[0];
  var iT = head.indexOf('resume_tag'), iH = head.indexOf('resume_hash'), iS = head.indexOf('state_json');
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][iT]) === tag && String(data[i][iH]) === hash) return { ok: true, state_json: String(data[i][iS]) };
  }
  cache.put(ck, String(tries + 1), 600);
  return { ok: false, error: 'لم نجد جلسة بهذا الرمز' };
}

/* ---------------- بيانات لوحة المعلمة (محمية برمز) ---------------- */
function teacher(body) {
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('t_fail') || 0);
  if (fails >= 5) return { ok: false, error: 'محاولات خاطئة كثيرة، حاولي بعد 10 دقائق' };
  var pin = PropertiesService.getScriptProperties().getProperty('TEACHER_PIN');
  if (!pin) return { ok: false, error: 'لم يُضبط رمز المعلمة TEACHER_PIN في خصائص السكربت' };
  if (String(body.pin || '') !== String(pin)) { cache.put('t_fail', String(fails + 1), 600); return { ok: false, error: 'رمز غير صحيح' }; }
  cache.remove('t_fail');
  var ss = SpreadsheetApp.getActiveSpreadsheet(), out = {};
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name); out[name] = [];
    if (!sh || sh.getLastRow() < 2) return;
    var v = sh.getDataRange().getValues(), head = v[0];
    for (var i = 1; i < v.length; i++) {
      var o = {};
      for (var j = 0; j < head.length; j++) {
        if (head[j] === 'state_json' || head[j] === 'resume_hash') continue;
        var x = v[i][j]; o[head[j]] = x instanceof Date ? x.toISOString() : x;
      }
      out[name].push(o);
    }
  });
  return { ok: true, sheets: out };
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
