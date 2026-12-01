/**
 * 2027 업무분장 곤란도 조사 — 응답 수신용 Apps Script
 *
 * 이 코드를 응답을 모을 구글 스프레드시트의 [확장 프로그램 > Apps Script]에 붙여 넣고
 * 웹 앱으로 배포한다. 자세한 순서는 같은 폴더의 설치방법.md 참고.
 *
 * 시트 구성
 *   응답  : 한 줄 = 한 사람이 한 업무의 한 항목에 매긴 점수
 *   의견  : 업무별 자유 의견
 *   제출  : 제출 한 건당 한 줄 (참여 인원 확인용)
 *   항목  : 평가 항목과 가중치 (설문이 보낸 최신값)
 *   요약  : 업무 단위별 평균·곤란도 점수 (제출할 때마다 다시 계산)
 *
 * 익명 원칙: 이름·이메일·IP 등 개인을 알 수 있는 정보는 받지도 저장하지도 않는다.
 */

var SHEET = { resp: '응답', comment: '의견', sub: '제출', crit: '항목', summary: '요약' };
var HEADERS = {
  resp: ['제출ID', '제출시각', '데이터버전', '단위ID', '단위명', '주요업무', '항목ID', '항목', '점수'],
  comment: ['제출ID', '제출시각', '단위ID', '단위명', '의견'],
  sub: ['제출ID', '제출시각', '데이터버전', '응답한 업무 수', '의견 수'],
  crit: ['항목ID', '항목', '적용', '가중치']
};
var LIMITS = { answers: 300, comment: 2000, text: 200 };

/** 처음 한 번 실행: 시트를 만들고 권한을 승인받는다. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ['resp', 'comment', 'sub', 'crit'].forEach(function (k) { ensureSheet_(ss, SHEET[k], HEADERS[k]); });
  var sum = ss.getSheetByName(SHEET.summary) || ss.insertSheet(SHEET.summary);
  if (sum.getLastRow() === 0) sum.getRange(1, 1).setValue('아직 응답이 없습니다.');
  return '준비 완료';
}

/** 스프레드시트 메뉴 */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('곤란도 조사')
    .addItem('요약 다시 계산', 'updateSummary')
    .addToUi();
}

/** 주소 확인용: 브라우저에서 웹 앱 주소를 열면 이 메시지가 보인다. */
function doGet() {
  return json_({ ok: true, message: '업무 곤란도 조사 응답을 받고 있습니다.' });
}

/** 설문 제출 받기 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    check_(p);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var id = Utilities.getUuid().slice(0, 8);
    var now = new Date();
    var version = text_(p.version);
    var critName = {};
    p.criteria.forEach(function (c) { critName[c.id] = text_(c.name); });

    var rows = [], comments = [];
    p.answers.forEach(function (a) {
      Object.keys(a.scores).forEach(function (cid) {
        var v = a.scores[cid];
        rows.push([id, now, version, text_(a.unit), text_(a.name), a.major ? '주요' : '', text_(cid), critName[cid] || text_(cid), Number(v)]);
      });
      var cm = String(a.comment || '').trim();
      if (cm) comments.push([id, now, text_(a.unit), text_(a.name), safe_(cm.slice(0, LIMITS.comment))]);
    });

    append_(ensureSheet_(ss, SHEET.resp, HEADERS.resp), rows);
    append_(ensureSheet_(ss, SHEET.comment, HEADERS.comment), comments);
    append_(ensureSheet_(ss, SHEET.sub, HEADERS.sub), [[id, now, version, p.answers.length, comments.length]]);
    writeCriteria_(ss, p.criteria);
    updateSummary();

    return json_({ ok: true, id: id });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

/** 업무 단위별 요약을 다시 계산해 '요약' 시트에 쓴다. */
function updateSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var resp = ensureSheet_(ss, SHEET.resp, HEADERS.resp);
  var critSheet = ensureSheet_(ss, SHEET.crit, HEADERS.crit);
  var sum = ss.getSheetByName(SHEET.summary) || ss.insertSheet(SHEET.summary);

  var crits = critSheet.getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) { return { id: String(r[0]), name: String(r[1]), weight: Number(r[3]) || 0 }; });
  var data = resp.getDataRange().getValues().slice(1).filter(function (r) { return r[0] !== ''; });
  var submissions = Math.max(ensureSheet_(ss, SHEET.sub, HEADERS.sub).getLastRow() - 1, 0);

  var commentCount = {};
  ensureSheet_(ss, SHEET.comment, HEADERS.comment).getDataRange().getValues().slice(1)
    .forEach(function (r) { if (r[2] !== '') commentCount[r[2]] = (commentCount[r[2]] || 0) + 1; });

  // 단위 → 항목 → {합, 점수 개수}, 단위 → 응답한 제출ID 집합
  var units = {}, order = [];
  data.forEach(function (r) {
    var uid = String(r[3]);
    if (!units[uid]) { units[uid] = { name: r[4], major: r[5], c: {}, who: {} }; order.push(uid); }
    var u = units[uid]; u.name = r[4]; u.major = r[5]; u.who[r[0]] = true;
    var s = u.c[r[6]] || (u.c[r[6]] = { sum: 0, n: 0 });
    if (r[8] !== '') { s.sum += Number(r[8]); s.n++; }
  });
  order.sort();

  var head = ['단위ID', '단위명', '주요업무', '응답자 수', '곤란도 점수'];
  crits.forEach(function (c) { head.push(c.name + ' 평균', c.name + ' 응답 수'); });
  head.push('의견 수');

  var table = order.map(function (uid) {
    var u = units[uid], wsum = 0, ssum = 0;
    var row = [uid, u.name, u.major, Object.keys(u.who).length, ''];
    crits.forEach(function (c) {
      var s = u.c[c.id];
      if (!s) { row.push('', ''); return; }
      var avg = s.n ? s.sum / s.n : '';
      row.push(avg === '' ? '' : round_(avg), s.n);
      if (avg !== '' && c.weight > 0) { wsum += c.weight; ssum += c.weight * avg; }
    });
    row[4] = wsum ? round_(ssum / wsum) : '';
    row.push(commentCount[uid] || 0);
    return row;
  });

  sum.clearContents();
  sum.getRange(1, 1).setValue('총 제출 ' + submissions + '건 · 계산 시각 ' +
    Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'));
  sum.getRange(2, 1).setValue('곤란도 점수 = 항목별 평균(1~5점)을 가중치로 평균한 값. 2027학년도 업무분장 편성의 기초 데이터.');
  sum.getRange(4, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  if (table.length) sum.getRange(5, 1, table.length, head.length).setValues(table);
  sum.setFrozenRows(4);
  return table.length;
}

/* ---------- 내부 도우미 ---------- */

function check_(p) {
  if (!p || !Array.isArray(p.answers) || !Array.isArray(p.criteria)) throw new Error('응답 형식이 올바르지 않습니다.');
  if (!p.answers.length) throw new Error('응답이 비어 있습니다.');
  if (p.answers.length > LIMITS.answers) throw new Error('응답이 너무 많습니다.');
  p.answers.forEach(function (a) {
    if (!a || typeof a.unit !== 'string' || !a.scores || typeof a.scores !== 'object') throw new Error('업무 응답 형식이 올바르지 않습니다.');
    Object.keys(a.scores).forEach(function (k) {
      var v = a.scores[k];
      if (!(typeof v === 'number' && v >= 1 && v <= 5 && Math.floor(v) === v)) throw new Error('점수는 1~5 사이의 정수여야 합니다.');
    });
  });
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else {
    // 열 구성이 바뀐 경우 제목 줄만 새로 맞춘다 (기존 응답 줄은 그대로)
    var width = Math.max(sh.getLastColumn(), headers.length);
    var cur = sh.getRange(1, 1, 1, width).getValues()[0];
    var want = headers.concat(new Array(width - headers.length).fill(''));
    if (cur.join('\u0001') !== want.join('\u0001')) sh.getRange(1, 1, 1, width).setValues([want]).setFontWeight('bold');
  }
  return sh;
}

function append_(sh, rows) {
  if (!rows.length) return;
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

function writeCriteria_(ss, criteria) {
  var sh = ensureSheet_(ss, SHEET.crit, HEADERS.crit);
  var rows = criteria.map(function (c) {
    return [text_(c.id), text_(c.name), c.scope === 'major' ? '주요 업무' : '그 외 업무', Number(c.weight) || 0];
  });
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.crit.length).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, HEADERS.crit.length).setValues(rows);
}

/** 짧은 글자값: 길이 제한 + 수식 주입 방지 */
function text_(v) { return safe_(String(v == null ? '' : v).slice(0, LIMITS.text)); }

/** 시트가 =, +, -, @ 로 시작하는 글을 수식으로 실행하지 않도록 막는다. */
function safe_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }

function round_(n) { return Math.round(n * 100) / 100; }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
