// 독립 편집 파일 만들기: 지금 설문 결과를 넣은 2027 업무분장 편집기 HTML 한 파일
//   node tools/build-standalone.js [출력 파일] [--results 결과파일.json]
// - 결과: 기본은 응답 서버의 보기 전용 결과(viewData, 자유 의견 제외)를 받아 넣는다.
//         --results 로 분석 도구에서 내려받은 결과 JSON을 넣을 수도 있다.
// - 출력: 기본은 저장소 밖(상위 폴더)의 2027_업무분장_편집기.html. 결과가 들어 있으므로 저장소에 올리지 말 것.
// - 같은 이름의 편집기 파일이 이미 있으면 그 안에 저장된 편집 내용(편성안·계산 기준)은 그대로 옮기고 결과만 새로 넣는다.
// - 만든 파일은 인터넷 없이 열리고, 'HTML에 저장'을 누르면 바뀐 내용이 그 HTML 파일 안에 저장된다.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const args = process.argv.slice(2);
const ri = args.indexOf('--results');
const resultsFile = ri >= 0 ? args.splice(ri, 2)[1] : null;
const out = path.resolve(args[0] || path.join(root, '..', '2027_업무분장_편집기.html'));

const RES_KEY = 'duty-admin-results-v1';

async function getResults(){
  if (resultsFile) return JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
  const w = {}; new Function('window', fs.readFileSync(path.join(root, 'data', 'tasks.js'), 'utf8'))(w);
  const ep = (w.TASK_DATA.survey || {}).endpoint;
  if (!ep) throw new Error('data/tasks.js에 응답 서버 주소가 없습니다.');
  const res = await fetch(ep, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action: 'viewData'}), redirect: 'follow'});
  const o = JSON.parse(await res.text());
  if (!o.ok) throw new Error(o.error || '결과를 받지 못했습니다.');
  return o;
}

(async () => {
  const admin = path.join(root, 'apps-script', 'Admin.html');
  if (!fs.existsSync(admin)) throw new Error('먼저 node tools/build-gas.js 를 실행하세요.');
  let html = fs.readFileSync(admin, 'utf8').replace(/^<!--[^\n]*-->\n/, '');
  const R = await getResults();
  delete R.view; R.comments = R.comments || [];
  // 이미 있는 편집기 파일의 편집 내용 이어받기
  let prev = {};
  if (fs.existsSync(out)) {
    const m = fs.readFileSync(out, 'utf8').match(/<script id="embedded-state" type="application\/json">([\s\S]*?)<\/script>/);
    if (m) { try { prev = JSON.parse(m[1]) || {}; } catch (e) { prev = {}; } }
  }
  const store = Object.assign({}, prev.store || {}, {[RES_KEY]: R});
  const kept = Object.keys(store).filter(k => k !== RES_KEY);
  const state = {savedAt: prev.savedAt || null, fileName: path.basename(out, '.html'),
    source: {note: resultsFile ? '결과 파일에서 만듦' : '응답 서버 결과로 만듦', builtAt: new Date().toISOString()}, store};
  if (kept.length) console.log('이어받은 편집 내용:', kept.join(', '));
  const json = JSON.stringify(state).replace(/</g, '\\u003c');
  if (!html.includes('<body>')) throw new Error('Admin.html에서 <body>를 찾지 못했습니다.');
  html = html.replace('<body>', () => '<body>\n<script id="embedded-state" type="application/json">' + json + '</script>');
  fs.writeFileSync(out, html);
  console.log('만듦:', out, Math.round(html.length / 1024) + 'KB', '· 제출', R.summary && R.summary.submissions, '명');
})().catch(e => { console.error('실패:', e.message); process.exit(1); });
