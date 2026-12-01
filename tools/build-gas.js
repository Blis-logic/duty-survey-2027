// survey.html, admin.html + data/tasks.js → apps-script/Survey.html, apps-script/Admin.html
// Apps Script 주소로 설문(기본)과 분석 도구(?page=admin)를 띄우기 위해, 데이터 파일을 안에 넣은 한 파일을 만든다.
// survey.html, admin.html, data/tasks.js를 고친 뒤에는 이 스크립트를 실행하고 clasp push 한다.
//   node tools/build-gas.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const data = fs.readFileSync(path.join(root, 'data', 'tasks.js'), 'utf8');
const tag = '<script src="data/tasks.js"></script>';

// </script> 문자열이 데이터 안에 있으면 HTML이 깨지므로 막는다
const safeData = data.replace(/<\/script/gi, '<\\/script');

const w = {};
new Function('window', data)(w);
const endpoint = (w.TASK_DATA.survey || {}).endpoint || '';

function build(src, dest, fix){
  const html = fs.readFileSync(path.join(root, src), 'utf8');
  if (!html.includes(tag)) throw new Error(src + '에서 데이터 파일을 부르는 줄을 찾지 못했습니다: ' + tag);
  // 함수로 넘겨 바꿔야 데이터 안의 $ 기호가 치환 패턴으로 해석되지 않는다
  let out = html.replace(tag, () => '<script>\n' + safeData + '\n</script>');
  if (fix) out = fix(out);
  const file = path.join(root, 'apps-script', dest);
  fs.writeFileSync(file, '<!-- 자동 생성 파일: tools/build-gas.js 로 만든다. 직접 고치지 말 것 -->\n' + out);
  console.log('만듦:', path.relative(root, file), Math.round(out.length / 1024) + 'KB');
}

build('survey.html', 'Survey.html', out => {
  // 구형 브라우저 안내의 주소는 학교망에서도 열리는 Apps Script 주소로 바꾼다
  if (endpoint) out = out.split('https://blis-logic.github.io/duty-survey-2027/').join(endpoint);
  return out.replace('<a href=\\"check.html\\">접속 점검 페이지 열기</a>', '');
});
build('admin.html', 'Admin.html');
console.log('응답 서버:', endpoint ? '있음' : '없음');
