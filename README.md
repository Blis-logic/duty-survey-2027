# 2027학년도 업무분장 곤란도 조사

교직원이 2026학년도 업무의 곤란도를 익명으로 평가하는 도구입니다. 결과는 2027학년도 업무분장 편성을 위한 기초 데이터로 활용합니다.

| 파일 | 용도 |
|---|---|
| `survey.html` | 교사용 설문. 주요 업무 → 기타 업무 순서로 곤란도(1~5점)와 자유 의견 |
| `editor.html` | 담당자용 편집기. 업무·측정 단위·배정 묶음·평가 항목·설문 문구 편집 |
| `admin.html` | 담당자용 분석·편성 도구. 관리자 키로 결과를 불러와 제출 현황·업무별 곤란도를 보고, 2027 교사별 업무를 배정·균형 점검·분장표 출력 |
| `data/tasks.js` | 업무 데이터와 설문 설정. 편집기로 고치고 저장 |
| `apps-script/` | 응답을 구글 스프레드시트에 저장하는 Apps Script와 설치 방법. `Survey.html`은 자동 생성 파일 |
| `check.html` | 다른 컴퓨터에서 설문이 안 열릴 때 원인을 점검하는 페이지 |
| `tools/build-gas.js` | `survey.html`과 데이터를 합쳐 `apps-script/Survey.html`을 만든다 |

## 설문 주소

- **기본(학교망용)**: Apps Script 웹 앱 주소(`data/tasks.js`의 `survey.endpoint`). 학교망에서 github.io가 막혀도 열립니다.
- **예비**: GitHub Pages 주소.
- `survey.html`이나 `data/tasks.js`를 고친 뒤에는 `node tools/build-gas.js` → `apps-script` 폴더에서 `clasp push` → `clasp update-deployment <배포ID>` 순서로 반영합니다.

- 이름과 4자리 비밀번호는 중복 제출 방지와 중간 저장 불러오기에만 쓰입니다. 이름은 서버에서 복원할 수 없는 값으로 암호화되어 저장되고, 설문 결과에는 반영되지 않습니다.
- 응답은 구글 스프레드시트에 저장되고, 저장소에는 응답이 올라가지 않습니다.
