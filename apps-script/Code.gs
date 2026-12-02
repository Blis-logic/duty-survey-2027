/**
 * 2027 업무분장 곤란도 조사 — 응답 수신용 Apps Script
 *
 * 이 코드를 응답을 모을 구글 스프레드시트의 [확장 프로그램 > Apps Script]에 붙여 넣고
 * 웹 앱으로 배포한다. 자세한 순서는 같은 폴더의 설치방법.md 참고.
 *
 * 시트 구성
 *   응답    : 한 줄 = 한 사람이 한 업무의 한 항목에 매긴 점수   (이름 정보 없음)
 *   의견    : 업무별 자유 의견                                  (이름 정보 없음)
 *   제출    : 제출 한 건당 한 줄 (참여 인원 확인용)              (이름 정보 없음)
 *   항목    : 평가 항목과 가중치
 *   요약    : 업무 단위별 평균·곤란도 점수
 *   참여자  : 중복 제출 방지·중간 저장용. 이름은 비밀키로 HMAC 처리한 값만 저장(복원 불가)
 *
 * 이름 처리 원칙
 *   - 이름은 저장하지 않는다. 서버 비밀키(스크립트 속성 NAME_SECRET)로 HMAC-SHA256 처리한 값만 '참여자' 시트에 둔다.
 *   - 점수·의견이 기록되는 결과 시트(응답·의견·제출·요약)에는 이름이나 그 변환값을 남기지 않는다.
 *   - 다른 사람이 내 이름으로 응답을 열지 못하도록 숫자 4자리 비밀번호를 함께 확인한다.
 */

var SHEET = { resp: '응답', comment: '의견', sub: '제출', crit: '항목', summary: '요약', people: '참여자' };
var HEADERS = {
  resp: ['제출ID', '제출시각', '데이터버전', '단위ID', '단위명', '주요업무', '항목ID', '항목', '점수', '선택한 시기', '방학 근무 수'],
  comment: ['제출ID', '제출시각', '단위ID', '단위명', '의견'],
  sub: ['제출ID', '제출시각', '데이터버전', '응답한 업무 수', '의견 수'],
  crit: ['항목ID', '항목', '적용', '가중치'],
  people: ['이름키(암호화·복원 불가)', '비밀번호 확인값', '상태', '처음 시각', '마지막 저장', '제출ID', '저장 내용', '실패 횟수', '잠금 해제 시각']
};
var P = { key: 0, pin: 1, status: 2, created: 3, saved: 4, subId: 5, data: 6, fails: 7, lockUntil: 8 };
var LIMITS = { answers: 300, comment: 2000, text: 200, data: 45000, fails: 5, lockMinutes: 10 };

/** 처음 한 번 실행: 시트를 만들고 권한을 승인받는다. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ['resp', 'comment', 'sub', 'crit', 'people'].forEach(function (k) { ensureSheet_(ss, SHEET[k], HEADERS[k]); });
  var sum = ss.getSheetByName(SHEET.summary) || ss.insertSheet(SHEET.summary);
  if (sum.getLastRow() === 0) sum.getRange(1, 1).setValue('아직 응답이 없습니다.');
  secret_();
  adminKey_();
  return '준비 완료';
}

/** 스프레드시트 메뉴 */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('곤란도 조사')
    .addItem('요약 다시 계산', 'updateSummary')
    .addItem('비밀번호 초기화(선생님 요청 시)', 'resetPin')
    .addItem('관리자 키 보기(분석 도구 처음 설정용)', 'showAdminKey')
    .addItem('관리자 계정 초기화(비밀번호 분실 시)', 'resetAdminAccount')
    .addToUi();
}

/** 메뉴: 분석·편성 도구(admin.html)에 넣을 관리자 키를 보여 준다. */
function showAdminKey() {
  SpreadsheetApp.getUi().alert('관리자 키',
    adminKey_() + '\n\n분석·편성 도구에 이 키를 넣으면 결과를 불러올 수 있습니다.\n키가 있으면 누구나 결과를 볼 수 있으니 다른 사람과 공유하지 마세요.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/* ---------- 관리자 계정(아이디·비밀번호)과 로그인 유지 ---------- */
var SESSION_DAYS = 30, ADMIN_FAILS = 5, ADMIN_LOCK_MIN = 10;

function adminAccount_() {
  var s = PropertiesService.getScriptProperties().getProperty('ADMIN_ACCOUNT');
  return s ? JSON.parse(s) : null;
}
function saveAdminAccount_(a) { PropertiesService.getScriptProperties().setProperty('ADMIN_ACCOUNT', JSON.stringify(a)); }
function pwHash_(id, pw) { return hmac_('admin|' + id + '|' + pw); }

/** 처음 한 번: 관리자 키로 아이디·비밀번호를 만든다(이미 있으면 키로 바꾼다). */
function adminSetup_(p) {
  if (!p.key || String(p.key) !== adminKey_()) throw new Error('관리자 키가 맞지 않습니다. 응답 시트 메뉴의 관리자 키를 확인해 주세요.');
  var id = String(p.id || '').trim(), pw = String(p.pw || '');
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(id)) throw new Error('아이디는 영문·숫자·._- 로 3~30자로 정해 주세요.');
  if (pw.length < 8) throw new Error('비밀번호는 8자 이상으로 정해 주세요.');
  saveAdminAccount_({ id: id, hash: pwHash_(id, pw), fails: 0, lockUntil: 0 });
  PropertiesService.getScriptProperties().deleteProperty('ADMIN_SESSIONS');
  return newSession_(id);
}

function adminLogin_(p) {
  var a = adminAccount_();
  if (!a) throw new Error('관리자 계정이 아직 없습니다. 처음 설정을 먼저 해 주세요.');
  var now = Date.now();
  if (a.lockUntil && a.lockUntil > now) throw new Error('비밀번호를 여러 번 틀려 잠겼습니다. ' + ADMIN_LOCK_MIN + '분 뒤에 다시 시도해 주세요.');
  var id = String(p.id || '').trim();
  if (id !== a.id || pwHash_(id, String(p.pw || '')) !== a.hash) {
    a.fails = (a.fails || 0) + 1;
    if (a.fails >= ADMIN_FAILS) { a.fails = 0; a.lockUntil = now + ADMIN_LOCK_MIN * 60000; }
    saveAdminAccount_(a);
    throw new Error('아이디 또는 비밀번호가 맞지 않습니다.');
  }
  a.fails = 0; a.lockUntil = 0; saveAdminAccount_(a);
  return newSession_(id);
}

function sessions_() {
  var s = PropertiesService.getScriptProperties().getProperty('ADMIN_SESSIONS');
  var o = s ? JSON.parse(s) : {}, now = Date.now();
  Object.keys(o).forEach(function (k) { if (o[k] < now) delete o[k]; });
  return o;
}
function newSession_(id) {
  var o = sessions_(), token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var keys = Object.keys(o).sort(function (x, y) { return o[x] - o[y]; });
  while (keys.length >= 20) delete o[keys.shift()];      // 오래된 로그인부터 정리
  o[token] = Date.now() + SESSION_DAYS * 864e5;
  PropertiesService.getScriptProperties().setProperty('ADMIN_SESSIONS', JSON.stringify(o));
  return { ok: true, token: token, id: id, expires: new Date(o[token]).toISOString() };
}
function dropSession_(token) {
  var o = sessions_(); delete o[token];
  PropertiesService.getScriptProperties().setProperty('ADMIN_SESSIONS', JSON.stringify(o));
}
/** 관리자 요청 확인: 로그인 토큰 또는 관리자 키 */
function adminAuth_(p) {
  if (p.token && sessions_()[String(p.token)]) return true;
  if (p.key && String(p.key) === adminKey_()) return true;
  throw new Error('로그인이 필요합니다. 다시 로그인해 주세요.');
}

/** 메뉴: 관리자 계정을 지운다(비밀번호를 잊었을 때). 이후 관리자 키로 다시 만든다. */
function resetAdminAccount() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('관리자 계정 초기화', '관리자 아이디·비밀번호와 모든 로그인 유지 상태를 지웁니다. 분석 도구에서 관리자 키로 계정을 다시 만들어야 합니다. 계속할까요?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var props = PropertiesService.getScriptProperties();
  props.deleteProperty('ADMIN_ACCOUNT'); props.deleteProperty('ADMIN_SESSIONS');
  ui.alert('초기화했습니다.');
}

/** 결과 조회용 관리자 키. 처음 한 번 만들어 스크립트 속성에 둔다. */
function adminKey_() {
  var props = PropertiesService.getScriptProperties();
  var k = props.getProperty('ADMIN_KEY');
  if (!k) { k = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8); props.setProperty('ADMIN_KEY', k); }
  return k;
}

/**
 * 주소를 열면 설문 화면을 보여 준다(학교망에서 github.io가 막혀도 쓸 수 있도록).
 *   ?ping=1 : 연결 확인용 JSON
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.ping) return json_({ ok: true, message: '업무 곤란도 조사 응답을 받고 있습니다.' });
  var page = e && e.parameter && e.parameter.page;
  if (page === 'view') {
    // 읽기 전용 공유 화면: 분석 도구 화면을 '보기 전용'으로 연다(로그인 없음, 수정 기능 없음)
    var html = HtmlService.createHtmlOutputFromFile('Admin').getContent().replace("'__VIEW_OFF__'", "'__VIEW_ON__'");
    return HtmlService.createHtmlOutput(html)
      .setTitle('2027 업무분장 결과 공유(보기 전용)')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  var admin = page === 'admin';
  return HtmlService.createHtmlOutputFromFile(admin ? 'Admin' : 'Survey')
    .setTitle(admin ? '업무분장 분석·편성 도구' : '2027학년도 업무분장 편성을 위한 업무 곤란도 조사')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * 설문 요청 받기
 *   login  : {name, pin}            → 처음이면 등록, 있으면 저장된 응답을 돌려줌
 *   save   : {name, pin, draft}     → 중간 저장
 *   adminStatus / adminSetup {key,id,pw} / adminLogin {id,pw} / adminLogout {token} → 관리자 계정·로그인 유지
 *   admin  : {token 또는 key}       → 분석·편성 도구용 결과(이름 정보 없음)
 *   resetPin : {key, name}          → 비밀번호 초기화(이름은 암호화 값으로만 찾고 저장하지 않음). 관리자 키 필요
 *   submit : {name, pin, answers, criteria, version, draft} → 최종 제출(이전 제출이 있으면 대체)
 *            answers[i] = {unit, name, major, scores:{항목ID: 1~5}, detail:{항목ID: [선택한 시기 이름]}, comment}
 */
function doPost(e) {
  return json_(handle_((e && e.postData && e.postData.contents) || '{}'));
}

/** Apps Script에서 띄운 설문 화면이 google.script.run 으로 부르는 함수(같은 처리, 결과를 객체로 돌려줌) */
function surveyApi(text) {
  return handle_(String(text || '{}'));
}

/** 모든 요청의 공통 처리. 항상 {ok: …} 객체를 돌려준다. */
function handle_(text) {
  // 보기 전용 공유 요청은 시트를 읽기만 하므로 잠금 없이 바로 처리(여러 사람이 동시에 봐도 설문 저장을 막지 않음)
  var pv = null;
  try { pv = JSON.parse(text); } catch (ignore) {}
  if (pv && (pv.action === 'viewData' || pv.action === 'viewPlan')) {
    try { return pv.action === 'viewData' ? viewData_() : viewPlan_(); }
    catch (err) { return { ok: false, error: String(err && err.message || err) }; }
  }
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var p = JSON.parse(text);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = String(p.action || '');
    if (action === 'adminStatus') return { ok: true, hasAccount: !!adminAccount_() };
    if (action === 'adminSetup') return adminSetup_(p);
    if (action === 'adminLogin') return adminLogin_(p);
    if (action === 'adminLogout') { dropSession_(String(p.token || '')); return { ok: true }; }
    if (action === 'publishPlan' || action === 'unpublishPlan') {
      adminAuth_(p);
      return action === 'publishPlan' ? publishPlan_(p.plan) : unpublishPlan_();
    }
    if (action === 'admin' || action === 'resetPin') {
      adminAuth_(p);
      if (action === 'admin') return adminData_(ss);
      return resetPinByName_(ss, p.name);
    }
    if (['login', 'save', 'submit'].indexOf(action) < 0) throw new Error('알 수 없는 요청입니다. 설문 페이지를 새로 고쳐 주세요.');

    var who = login_(ss, p.name, p.pin);
    var rec = who.rec, now = new Date();

    if (action === 'login') {
      return ({ ok: true, status: rec[P.subId] ? 'submitted' : (rec[P.data] ? 'draft' : 'new'),
        draft: rec[P.data] ? JSON.parse(rec[P.data]) : null, savedAt: rec[P.saved] ? new Date(rec[P.saved]).toISOString() : null });
    }

    if (action === 'save') {
      var draft = checkDraft_(p.draft);
      rec[P.data] = draft; rec[P.saved] = now;
      if (!rec[P.subId]) rec[P.status] = '작성 중';
      writePerson_(who);
      return { ok: true, savedAt: now.toISOString() };
    }

    // submit
    check_(p);
    var id = Utilities.getUuid().slice(0, 8);
    var version = text_(p.version);
    var critName = {};
    p.criteria.forEach(function (c) { critName[c.id] = text_(c.name); });
    var rows = [], comments = [];
    p.answers.forEach(function (a) {
      var detail = a.detail || {}, vac = a.vacation || {};
      Object.keys(a.scores).forEach(function (cid) {
        var d = Array.isArray(detail[cid]) ? detail[cid].slice(0, 12).map(function (x) { return String(x).slice(0, 20); }).join(', ') : '';
        var v = cid in vac ? Math.max(0, Math.min(12, Math.floor(Number(vac[cid]) || 0))) : '';
        rows.push([id, now, version, text_(a.unit), text_(a.name), a.major ? '주요' : '', text_(cid), critName[cid] || text_(cid), round_(Number(a.scores[cid])), safe_(d), v]);
      });
      var cm = String(a.comment || '').trim().slice(0, LIMITS.comment);
      if (cm) comments.push([id, now, text_(a.unit), text_(a.name), safe_(cm)]);
    });
    var saved = checkDraft_(p.draft || {});

    var replaced = false;
    if (rec[P.subId]) { removeSubmission_(ss, String(rec[P.subId])); replaced = true; }
    append_(ensureSheet_(ss, SHEET.resp, HEADERS.resp), rows);
    append_(ensureSheet_(ss, SHEET.comment, HEADERS.comment), comments);
    append_(ensureSheet_(ss, SHEET.sub, HEADERS.sub), [[id, now, version, p.answers.length, comments.length]]);
    writeCriteria_(ss, p.criteria);

    rec[P.status] = '제출 완료'; rec[P.subId] = id; rec[P.saved] = now; rec[P.data] = saved;
    writePerson_(who);
    updateSummary();
    return { ok: true, replaced: replaced };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

/** 업무 단위별 요약을 계산한다(시트에 쓰지 않음). 요약 시트와 분석 도구가 함께 쓴다. */
function computeSummary_(ss) {
  var resp = ensureSheet_(ss, SHEET.resp, HEADERS.resp);
  var critSheet = ensureSheet_(ss, SHEET.crit, HEADERS.crit);

  var crits = critSheet.getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] !== ''; })
    .map(function (r) { return { id: String(r[0]), name: String(r[1]), weight: Number(r[3]) || 0 }; });
  var data = resp.getDataRange().getValues().slice(1).filter(function (r) { return r[0] !== ''; });
  var submissions = ensureSheet_(ss, SHEET.sub, HEADERS.sub).getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] !== ''; }).length;

  var commentCount = {};
  ensureSheet_(ss, SHEET.comment, HEADERS.comment).getDataRange().getValues().slice(1)
    .forEach(function (r) { if (r[2] !== '') commentCount[r[2]] = (commentCount[r[2]] || 0) + 1; });

  // 단위 → 항목별 합계, 단위 → 제출ID별 {항목: 점수}, 방학 근무
  var weight = {};
  crits.forEach(function (c) { weight[c.id] = c.weight; });
  var units = {}, order = [];
  data.forEach(function (r) {
    var uid = String(r[3]);
    if (!units[uid]) { units[uid] = { name: r[4], major: r[5], c: {}, subs: {}, vac: {}, periods: {} }; order.push(uid); }
    var u = units[uid]; u.name = r[4]; u.major = r[5];
    var sub = u.subs[r[0]] || (u.subs[r[0]] = {});
    if (r[9]) String(r[9]).replace(/^'/, '').split(', ').forEach(function (pn) { if (pn) u.periods[pn] = (u.periods[pn] || 0) + 1; });
    if (r[8] === '') return;
    var v = Number(r[8]);
    sub[r[6]] = v;
    var s = u.c[r[6]] || (u.c[r[6]] = { sum: 0, n: 0 });
    s.sum += v; s.n++;
    if (r[10] !== '' && r[10] != null) u.vac[r[0]] = Number(r[10]) > 0;
  });
  order.sort();

  var head = ['단위ID', '단위명', '주요업무', '응답자 수', '곤란도 점수(절사평균)', '단순 평균', '표준편차', '비고'];
  crits.forEach(function (c) { head.push(c.name + ' 평균'); });
  head.push('방학 근무 응답률', '의견 수');

  var rawScores = {}, periodCounts = {}, critRaw = {};
  var table = order.map(function (uid) {
    var u = units[uid];
    // 한 사람의 이 업무 곤란도 = 그 사람이 매긴 항목 점수의 가중 평균
    var scores = Object.keys(u.subs).map(function (sid) {
      var w = 0, s = 0, x = u.subs[sid];
      Object.keys(x).forEach(function (cid) { var k = weight[cid] || 0; if (k > 0) { w += k; s += k * x[cid]; } });
      return w ? s / w : null;
    }).filter(function (v) { return v !== null; });
    rawScores[uid] = scores.map(round_);
    periodCounts[uid] = u.periods;
    // 항목별 1인 점수 목록(분석 도구의 항목별 신뢰구간용)
    critRaw[uid] = {};
    Object.keys(u.subs).forEach(function (sid) {
      Object.keys(u.subs[sid]).forEach(function (cid) { (critRaw[uid][cid] = critRaw[uid][cid] || []).push(u.subs[sid][cid]); });
    });
    var st = stats_(scores);
    var notes = [];
    if (st.n < 10) notes.push('응답 10명 미만: 참고용');
    if (st.sd >= 1) notes.push('의견 차이 큼: 협의 필요');
    var row = [uid, u.name, u.major, st.n, st.trim, st.mean, st.sd, notes.join(' / ')];
    crits.forEach(function (c) { var s = u.c[c.id]; row.push(s && s.n ? round_(s.sum / s.n) : ''); });
    var vk = Object.keys(u.vac);
    row.push(vk.length ? round_(vk.filter(function (k) { return u.vac[k]; }).length / vk.length * 100) + '%' : '');
    row.push(commentCount[uid] || 0);
    return row;
  });
  return { head: head, table: table, submissions: submissions, crits: crits, rawScores: rawScores, periodCounts: periodCounts, critRaw: critRaw };
}

/** 업무 단위별 요약을 다시 계산해 '요약' 시트에 쓴다. */
function updateSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sum = ss.getSheetByName(SHEET.summary) || ss.insertSheet(SHEET.summary);
  var r = computeSummary_(ss), head = r.head, table = r.table, submissions = r.submissions;
  sum.clearContents();
  sum.getRange(1, 1).setValue('총 제출 ' + submissions + '명 · 계산 시각 ' +
    Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'));
  sum.getRange(2, 1).setValue('곤란도 점수 = 한 사람이 매긴 항목 점수의 가중 평균(1~5점)을 모아, 응답 10명 이상이면 위·아래 10%를 뺀 절사평균. ' +
    '가중치는 항목 시트 참고. 방학 근무 응답률은 가산점 검토용. 2027학년도 업무분장 편성의 기초 데이터.');
  sum.getRange(4, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  if (table.length) sum.getRange(5, 1, table.length, head.length).setValues(table);
  sum.setFrozenRows(4);
  return table.length;
}

/**
 * 분석·편성 도구에 보내는 결과. 이름이나 이름키는 넣지 않는다.
 *   summary  : 요약 표(head, rows)
 *   raw      : 업무별 1인 곤란도 목록(분포용, 순서 섞음)
 *   critRaw  : 업무별·항목별 1인 점수 목록(항목마다 따로 섞음)
 *   vectors  : 업무별 1인 응답 묶음(항목 점수+고른 시기, 섞음). 읽기 전용
 *   periods  : 업무별 시기 선택 수
 *   comments : 업무별 의견(제출ID 없이)
 *   people   : 상태별 인원, 날짜별 제출 수
 */
function adminData_(ss) {
  var r = computeSummary_(ss);
  // 제출 순서로 사람을 짐작하지 못하도록 업무별 점수 순서를 섞는다
  Object.keys(r.rawScores).forEach(function (k) { shuffle_(r.rawScores[k]); });
  // 항목별 점수도 항목마다 따로 섞어, 한 사람의 항목 점수끼리 이어 볼 수 없게 한다
  Object.keys(r.critRaw).forEach(function (k) { Object.keys(r.critRaw[k]).forEach(function (c) { shuffle_(r.critRaw[k][c]); }); });
  var comments = ensureSheet_(ss, SHEET.comment, HEADERS.comment).getDataRange().getValues().slice(1)
    .filter(function (x) { return x[0] !== ''; })
    .map(function (x) { return { unit: String(x[2]), name: String(x[3]), text: String(x[4]).replace(/^'/, '') }; });
  var tz = Session.getScriptTimeZone(), byDate = {};
  ensureSheet_(ss, SHEET.sub, HEADERS.sub).getDataRange().getValues().slice(1).forEach(function (x) {
    if (x[0] === '' || !x[1]) return;
    var d = Utilities.formatDate(new Date(x[1]), tz, 'yyyy-MM-dd'); byDate[d] = (byDate[d] || 0) + 1;
  });
  var status = { started: 0, drafting: 0, submitted: 0 };
  ensureSheet_(ss, SHEET.people, HEADERS.people).getDataRange().getValues().slice(1).forEach(function (x) {
    if (x[P.key] === '') return;
    if (x[P.subId]) status.submitted++; else if (x[P.data]) status.drafting++; else status.started++;
  });
  return {
    ok: true, generatedAt: new Date().toISOString(),
    summary: { head: r.head, rows: r.table, submissions: r.submissions },
    criteria: r.crits, raw: r.rawScores, critRaw: r.critRaw, vectors: responseVectors_(ss), periods: r.periodCounts, comments: comments,
    people: { status: status, byDate: byDate }
  };
}

/* =========================================================
 * 보기 전용 공유(2026-12-02)
 *   viewData   : 로그인 없이 결과 분석용 요약(adminData_와 같되 자유 의견은 빼고, 30초 캐시). 시트를 읽기만 한다.
 *   viewPlan   : 관리자가 공유한 2027 편성안(스크립트 속성에 나눠 저장한 것)을 돌려준다.
 *   publishPlan / unpublishPlan : 관리자 로그인 필요. 응답 시트는 건드리지 않고 스크립트 속성만 쓴다.
 * ========================================================= */
/* global CacheService */
var SHARE = { meta: 'SHARE_PLAN_META', chunk: 'SHARE_PLAN_', size: 2500, maxBytes: 300000 };

function viewData_() {
  var cache = null, hit = null;
  try { cache = CacheService.getScriptCache(); hit = cache.get('VIEW_DATA'); } catch (ignore) {}
  if (hit) return JSON.parse(hit);
  var d = adminData_(SpreadsheetApp.getActiveSpreadsheet());
  d.comments = [];   // 자유 의견은 문장으로 사람을 짐작할 수 있어 공유 화면에서는 빼기
  d.view = true;
  var s = JSON.stringify(d);
  if (cache && s.length < 90000) { try { cache.put('VIEW_DATA', s, 30); } catch (ignore) {} }
  return d;
}

function viewPlan_() {
  var props = PropertiesService.getScriptProperties(), meta = props.getProperty(SHARE.meta);
  if (!meta) return { ok: true, plan: null };
  var m = JSON.parse(meta), s = '';
  for (var i = 0; i < m.n; i++) s += props.getProperty(SHARE.chunk + i) || '';
  return { ok: true, plan: JSON.parse(s), at: m.at };
}

function publishPlan_(plan) {
  var s = typeof plan === 'string' ? plan : JSON.stringify(plan || null);
  JSON.parse(s);   // 형식 확인
  if (Utilities.newBlob(s).getBytes().length > SHARE.maxBytes) throw new Error('공유할 편성안이 너무 큽니다.');
  var props = PropertiesService.getScriptProperties(), old = props.getProperty(SHARE.meta), add = {}, n = 0;
  for (var i = 0; i < s.length; i += SHARE.size) add[SHARE.chunk + (n++)] = s.slice(i, i + SHARE.size);
  var at = new Date().toISOString();
  add[SHARE.meta] = JSON.stringify({ n: n, at: at });
  props.setProperties(add);
  if (old) { for (var j = n; j < JSON.parse(old).n; j++) props.deleteProperty(SHARE.chunk + j); }
  return { ok: true, at: at };
}

function unpublishPlan_() {
  var props = PropertiesService.getScriptProperties(), old = props.getProperty(SHARE.meta);
  if (old) { for (var j = 0; j < JSON.parse(old).n; j++) props.deleteProperty(SHARE.chunk + j); }
  props.deleteProperty(SHARE.meta);
  return { ok: true };
}

/**
 * 분석 도구의 곤란도 계산용: 업무별로 한 사람이 낸 항목 점수와 고른 시기를 한 묶음으로 돌려준다.
 * 시트를 읽기만 하고 쓰지 않는다. 제출ID·시각은 넣지 않고, 업무마다 순서를 섞어 사람을 이어 볼 수 없게 한다.
 *   vectors[단위ID] = [{s: {항목ID: 점수}, p: [고른 시기 이름]}, …]
 */
function responseVectors_(ss) {
  var sh = ss.getSheetByName(SHEET.resp);
  if (!sh || sh.getLastRow() < 2) return {};
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.resp.length).getValues();
  var by = {};
  vals.forEach(function (r) {
    if (r[0] === '' || r[8] === '') return;
    var uid = String(r[3]), k = String(r[0]);
    var u = by[uid] || (by[uid] = {});
    var v = u[k] || (u[k] = { s: {}, p: [] });
    v.s[String(r[6])] = Number(r[8]);
    if (r[9]) String(r[9]).replace(/^'/, '').split(', ').forEach(function (n) { if (n && v.p.indexOf(n) < 0) v.p.push(n); });
  });
  var out = {};
  Object.keys(by).forEach(function (uid) { out[uid] = shuffle_(Object.keys(by[uid]).map(function (k) { return by[uid][k]; })); });
  return out;
}

/** 메뉴: 비밀번호를 잊은 선생님의 비밀번호를 초기화한다. 다음 접속 때 새 비밀번호로 정해진다. */
function resetPin() {
  var ui = SpreadsheetApp.getUi();
  var res = ui.prompt('비밀번호 초기화', '비밀번호를 잊은 선생님의 이름을 설문에 입력한 그대로 적어 주세요.\n(이름은 저장하지 않고 암호화 값으로만 찾습니다)', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  var out = resetPinByName_(SpreadsheetApp.getActiveSpreadsheet(), res.getResponseText());
  ui.alert(out.ok ? out.message : out.error);
}

/** 이름으로 참여자를 찾아 비밀번호와 잠금을 초기화한다. 저장된 응답은 그대로 둔다. */
function resetPinByName_(ss, name) {
  var n = normName_(name);
  if (n.length < 2 || n.length > 20) return { ok: false, error: '이름을 2~20자로 입력해 주세요.' };
  var who = findPerson_(ss, nameKey_(n));
  if (!who) return { ok: false, error: '이 이름으로 시작한 응답이 없습니다. 설문에 입력한 이름 그대로(교과를 붙였다면 붙여서) 적었는지 확인해 주세요.' };
  var status = who.rec[P.subId] ? '제출 완료' : (who.rec[P.data] ? '작성 중' : '시작');
  who.rec[P.pin] = ''; who.rec[P.fails] = 0; who.rec[P.lockUntil] = '';
  writePerson_(who);
  return { ok: true, status: status, message: '초기화했습니다(상태: ' + status + '). 그 선생님이 같은 이름과 새 비밀번호로 들어오면 저장된 응답을 그대로 이어서 할 수 있습니다.' };
}

/* ---------- 이름·비밀번호 ---------- */

function login_(ss, name, pin) {
  var n = normName_(name);
  if (n.length < 2 || n.length > 20) throw new Error('이름을 2~20자로 입력해 주세요.');
  pin = String(pin == null ? '' : pin);
  if (!/^\d{4}$/.test(pin)) throw new Error('비밀번호는 숫자 4자리로 입력해 주세요.');
  var key = nameKey_(n), pinCheck = hmac_(key + '|' + pin);
  var now = new Date();
  var who = findPerson_(ss, key);
  if (!who) {
    var sh = ensureSheet_(ss, SHEET.people, HEADERS.people);
    var rec = [key, pinCheck, '시작', now, '', '', '', 0, ''];
    append_(sh, [rec]);
    return { sh: sh, row: sh.getLastRow(), rec: rec };
  }
  var r = who.rec;
  if (r[P.lockUntil] && new Date(r[P.lockUntil]) > now) {
    throw new Error('비밀번호를 여러 번 틀려 잠시 잠겼습니다. ' + LIMITS.lockMinutes + '분 뒤에 다시 시도해 주세요.');
  }
  var changed = false;
  if (!r[P.pin]) { r[P.pin] = pinCheck; changed = true; }   // 담당자가 초기화한 경우: 새 비밀번호로 정함
  else if (r[P.pin] !== pinCheck) {
    r[P.fails] = (Number(r[P.fails]) || 0) + 1;
    var left = LIMITS.fails - r[P.fails];
    if (left <= 0) { r[P.fails] = 0; r[P.lockUntil] = new Date(now.getTime() + LIMITS.lockMinutes * 60000); }
    writePerson_(who);
    throw new Error(left > 0
      ? '이 이름으로 이미 시작한 응답이 있는데 비밀번호가 맞지 않습니다. (남은 기회 ' + left + '번) 같은 이름의 선생님이 있다면 이름 뒤에 교과를 붙여 입력해 주세요. 예: 김민수수학'
      : '비밀번호를 여러 번 틀려 ' + LIMITS.lockMinutes + '분 동안 잠겼습니다.');
  }
  if (Number(r[P.fails]) || r[P.lockUntil]) changed = true;
  r[P.fails] = 0; r[P.lockUntil] = '';
  // 새 비밀번호·실패 횟수 초기화는 바로 저장한다(저장하지 않으면 다음 접속 때 아무 비밀번호나 통과됨)
  if (changed) writePerson_(who);
  return who;
}

function findPerson_(ss, key) {
  var sh = ensureSheet_(ss, SHEET.people, HEADERS.people);
  var vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) {
    if (vals[i][P.key] === key) {
      var rec = vals[i].slice(0, HEADERS.people.length);
      while (rec.length < HEADERS.people.length) rec.push('');
      return { sh: sh, row: i + 1, rec: rec };
    }
  }
  return null;
}

function writePerson_(who) {
  who.sh.getRange(who.row, 1, 1, HEADERS.people.length).setValues([who.rec]);
}

/** 공백을 없애고 유니코드 정규화한 이름 (저장하지 않음) */
function normName_(name) { return String(name == null ? '' : name).normalize('NFC').replace(/\s+/g, ''); }
function nameKey_(n) { return hmac_('name|' + n); }

function hmac_(v) {
  var sig = Utilities.computeHmacSha256Signature(v, secret_(), Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '');
}

/** 이름 암호화에 쓰는 비밀키. 처음 한 번 만들어 스크립트 속성에 둔다(시트에는 없음). */
function secret_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('NAME_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('NAME_SECRET', s); }
  return s;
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
      if (!(typeof v === 'number' && v >= 1 && v <= 5)) throw new Error('점수는 1~5 사이여야 합니다.');
    });
  });
}

/** 1~5점 척도 문항의 답 */
function checkScore_(v) {
  if (!(typeof v === 'number' && v >= 1 && v <= 5 && Math.floor(v) === v)) throw new Error('점수는 1~5 사이의 정수여야 합니다.');
}

/** 중간 저장 내용: {단위ID: {항목ID: 점수 또는 [시기ID…], comment: 글}} */
function checkDraft_(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('저장할 내용이 올바르지 않습니다.');
  var keys = Object.keys(d);
  if (keys.length > LIMITS.answers) throw new Error('저장할 내용이 너무 많습니다.');
  var clean = {};
  keys.forEach(function (u) {
    var a = d[u]; if (!a || typeof a !== 'object') return;
    var o = clean[String(u).slice(0, 20)] = {};
    Object.keys(a).forEach(function (k) {
      if (k === 'comment') { var c = String(a[k] || '').slice(0, LIMITS.comment); if (c) o.comment = c; }
      else if (Array.isArray(a[k])) {
        if (a[k].length > 12) throw new Error('시기 선택이 너무 많습니다.');
        o[String(k).slice(0, 20)] = a[k].map(function (x) { return String(x).slice(0, 20); });
      }
      else { checkScore_(a[k]); o[String(k).slice(0, 20)] = a[k]; }
    });
  });
  var s = JSON.stringify(clean);
  if (s.length > LIMITS.data) throw new Error('저장할 내용이 너무 깁니다. 의견을 조금 줄여 주세요.');
  return s;
}

/** 이전 제출을 결과 시트에서 지운다(다시 제출하면 대체). */
function removeSubmission_(ss, id) {
  [[SHEET.resp, HEADERS.resp], [SHEET.comment, HEADERS.comment], [SHEET.sub, HEADERS.sub]].forEach(function (x) {
    var sh = ensureSheet_(ss, x[0], x[1]);
    var vals = sh.getDataRange().getValues();
    if (vals.length < 2) return;
    var keep = vals.slice(1).filter(function (r) { return String(r[0]) !== id; });
    if (keep.length === vals.length - 1) return;
    var width = vals[0].length;
    sh.getRange(2, 1, vals.length - 1, width).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, width).setValues(keep);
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

function shuffle_(a) {
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

function round_(n) { return Math.round(n * 100) / 100; }

/** 응답 수·단순 평균·절사평균(10명 이상이면 위·아래 10% 제외)·표준편차(표본) */
function stats_(xs) {
  var n = xs.length;
  if (!n) return { n: 0, mean: '', trim: '', sd: '' };
  var sorted = xs.slice().sort(function (a, b) { return a - b; });
  var mean = xs.reduce(function (a, b) { return a + b; }, 0) / n;
  var cut = n >= 10 ? Math.floor(n * 0.1) : 0;
  var kept = sorted.slice(cut, n - cut);
  var trim = kept.reduce(function (a, b) { return a + b; }, 0) / kept.length;
  var sd = n > 1 ? Math.sqrt(xs.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / (n - 1)) : 0;
  return { n: n, mean: round_(mean), trim: round_(trim), sd: round_(sd) };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
