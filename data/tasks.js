// 업무분장 기준 데이터. 편집기(editor.html)에서 열어 고치고 저장한다.
window.TASK_DATA = {
  "meta": {
    "title": "2027학년도 업무분장 곤란도 조사",
    "source": "2026 업무분장(변경).hwp (2026.2.6.)",
    "updated": "2026-12-01"
  },
  "survey": {
    "endpoint": "https://script.google.com/macros/s/AKfycbzpJxflz5rinDMMqnQyUhtV_A3rLJ4cE85gEuKtV_-q8tv-Nazcb5_DwIQv4ZQDrw/exec",
    "intro": "2026학년도에 운영한 업무의 곤란도를 조사합니다. 결과는 2027학년도 업무분장을 공정하게 나누는 기준으로 씁니다. 응답은 익명으로 처리하며, 본인이 맡았던 업무인지도 묻지 않습니다.",
    "scaleLabels": [
      "매우 낮음",
      "낮음",
      "보통",
      "높음",
      "매우 높음"
    ],
    "unknownLabel": "잘 모름",
    "commentEnabled": true,
    "commentLabel": "이 업무에 대한 의견 (선택)",
    "commentPlaceholder": "어려운 점, 업무를 나누거나 합치는 방법, 개선 아이디어 등을 자유롭게 적어 주세요. 이름이나 본인을 알 수 있는 내용은 적지 마세요.",
    "commentMaxLength": 500,
    "closingMessage": "응답해 주셔서 감사합니다. 결과는 업무분장 협의 자료로만 사용합니다."
  },
  "rules": [
    "모든 업무는 파편화하여 곤란도를 측정한다.",
    "성격이 같은 파편은 측정 단위로 묶는다. 상위 분류(A1, A2, B1 …)가 다르면 묶지 않는다.",
    "다른 담당자의 업무를 돕는 '지원' 업무는 파편 목록에서 제외한다.",
    "2027 배정 때 측정 단위를 쪼갤 수 있다. 쪼개면 단위 곤란도를 파편 수로 똑같이 나눈다.",
    "한 파편이 여러 배정 묶음에 속할 수 있지만 실제 배정과 곤란도 합산은 한 번만 한다.",
    "2027 배정 시 교사의 교과는 고려하지 않는다.",
    "설문은 익명이며 본인 담당 업무 여부도 묻지 않는다."
  ],
  "majorRules": [
    "연중 계속되거나 처리량이 많다.",
    "회계·채용·개인정보처럼 감사나 민원 위험이 있다.",
    "NEIS 등 전문 지식이 필요하다.",
    "학교 전체 일정이나 다른 교사의 업무에 직접 영향을 준다."
  ],
  "criteria": [
    {
      "id": "c1",
      "name": "업무량(시간)",
      "desc": "1년간 드는 총 시간과 반복 빈도",
      "weight": 1,
      "scope": "major"
    },
    {
      "id": "c2",
      "name": "난이도(전문성)",
      "desc": "규정·NEIS 등 알아야 하는 정도, 처음 맡아도 할 수 있는지",
      "weight": 1,
      "scope": "major"
    },
    {
      "id": "c3",
      "name": "책임·민원 부담",
      "desc": "실수했을 때 파장, 외부(학부모·타교·교육청) 대응, 감사 위험",
      "weight": 1,
      "scope": "major"
    },
    {
      "id": "c4",
      "name": "시기 집중도",
      "desc": "학기 초·방학 등 특정 시기에 일이 몰리는 정도",
      "weight": 1,
      "scope": "major"
    },
    {
      "id": "c0",
      "name": "종합 곤란도",
      "desc": "이 업무의 전반적인 어려움",
      "weight": 1,
      "scope": "other"
    }
  ],
  "excluded": [
    {
      "dept": "교무기획부",
      "role": "부장",
      "tasks": "교무기획부 기획 / 교육계획서 수립 / 학칙 및 제규정 관리 / 인사자문위원회 및 교무위원회 운영 / 학교행사 및 회의 실시 / 교원 성과 관리(다면평가·성과급) / 교원 정원관리 / 교직원 훈·포상 / 학교자체평가 / 교권보호 / 타 부서 소관 외 업무",
      "surveyNote": "부장 업무는 곤란도를 측정하지 않습니다."
    },
    {
      "dept": "교육과정부",
      "role": "부장",
      "tasks": "교육과정부 기획 / 교육과정 편성 / 교육과정 담당자 협의회 주관 / 강좌 개설 및 시간표 작성 / 교육과정위원회 운영 / NEIS 수업 과목·수강 학생 편성 / 신설 과목 개발 및 적용 / 소관 업무 총괄",
      "surveyNote": "부장 업무는 곤란도를 측정하지 않습니다."
    },
    {
      "dept": "온라인공동교육과정부",
      "role": "부장",
      "tasks": "2027 신설 부서. 역할 미정.",
      "surveyNote": "2027학년도에 새로 생기는 부서로, 부장의 역할은 아직 정해지지 않아 곤란도를 측정하지 않습니다."
    }
  ],
  "groups": [
    {
      "code": "A1",
      "dept": "교무기획부",
      "role": "교무·학생"
    },
    {
      "code": "A2",
      "dept": "교무기획부",
      "role": "강사"
    },
    {
      "code": "A3",
      "dept": "교무기획부",
      "role": "일과"
    },
    {
      "code": "B1",
      "dept": "교육과정부",
      "role": "홍보·교과서"
    },
    {
      "code": "B2",
      "dept": "교육과정부",
      "role": "공동교육과정Ⅰ"
    },
    {
      "code": "B3",
      "dept": "교육과정부",
      "role": "공동교육과정Ⅱ"
    },
    {
      "code": "C0",
      "dept": "교육연구정보부(2027 폐지)",
      "role": "부장"
    },
    {
      "code": "C1",
      "dept": "교육연구정보부(2027 폐지)",
      "role": "평가"
    },
    {
      "code": "C2",
      "dept": "교육연구정보부(2027 폐지)",
      "role": "정보"
    }
  ],
  "fragments": [
    {
      "id": "A1-01",
      "group": "A1",
      "name": "교육계획서 작성",
      "origin": "1. 교육계획서 및 학교요람 작성",
      "note": ""
    },
    {
      "id": "A1-02",
      "group": "A1",
      "name": "학교요람 작성",
      "origin": "1. 교육계획서 및 학교요람 작성",
      "note": ""
    },
    {
      "id": "A1-03",
      "group": "A1",
      "name": "학생생활기록부 운영·연수·관리",
      "origin": "2. 학생생활기록부 운영·관리",
      "note": ""
    },
    {
      "id": "A1-06",
      "group": "A1",
      "name": "각종 교무자료 작성 및 준비",
      "origin": "4. 각종 교무자료 작성 및 준비",
      "note": ""
    },
    {
      "id": "A1-07",
      "group": "A1",
      "name": "교육통계",
      "origin": "5. 교육통계",
      "note": ""
    },
    {
      "id": "A1-08",
      "group": "A1",
      "name": "학생생활 업무",
      "origin": "6. 학생생활·안전 업무",
      "note": ""
    },
    {
      "id": "A1-09",
      "group": "A1",
      "name": "학생안전 업무",
      "origin": "6. 학생생활·안전 업무",
      "note": ""
    },
    {
      "id": "A1-10",
      "group": "A1",
      "name": "보건",
      "origin": "7. 보건",
      "note": ""
    },
    {
      "id": "A2-01",
      "group": "A2",
      "name": "기간제 교사 채용",
      "origin": "1. 기간제 및 강사 채용 업무",
      "note": ""
    },
    {
      "id": "A2-02",
      "group": "A2",
      "name": "강사 채용",
      "origin": "1. 기간제 및 강사 채용 업무",
      "note": ""
    },
    {
      "id": "A2-03",
      "group": "A2",
      "name": "강사 관리",
      "origin": "2. 강사 관리",
      "note": ""
    },
    {
      "id": "A2-04",
      "group": "A2",
      "name": "강사 연수",
      "origin": "3. 강사 연수",
      "note": ""
    },
    {
      "id": "A2-05",
      "group": "A2",
      "name": "강사 수당 지급",
      "origin": "4. 강사 수당지급",
      "note": "B2-07(공동교육과정 강사 수당)과 범위 겹침 확인"
    },
    {
      "id": "A2-06",
      "group": "A2",
      "name": "NEIS 시스템 전반 관리",
      "origin": "5. NEIS 시스템 전반 관리",
      "note": ""
    },
    {
      "id": "A2-07",
      "group": "A2",
      "name": "교강사 NEIS 등록 및 관리",
      "origin": "6. 교강사 NEIS 등록 및 관리",
      "note": ""
    },
    {
      "id": "A2-08",
      "group": "A2",
      "name": "의무연수 관리",
      "origin": "7. 각종 연수 관리(의무, 자율연수)",
      "note": ""
    },
    {
      "id": "A2-09",
      "group": "A2",
      "name": "자율연수 관리",
      "origin": "7. 각종 연수 관리(의무, 자율연수)",
      "note": ""
    },
    {
      "id": "A3-01",
      "group": "A3",
      "name": "학기별 수업계획 작성",
      "origin": "1. 학기별 수업계획 작성",
      "note": ""
    },
    {
      "id": "A3-02",
      "group": "A3",
      "name": "NEIS 기초시간표 편성",
      "origin": "2. NEIS 기초, 전체시간표 편성",
      "note": ""
    },
    {
      "id": "A3-03",
      "group": "A3",
      "name": "NEIS 전체시간표 편성",
      "origin": "2. NEIS 기초, 전체시간표 편성",
      "note": ""
    },
    {
      "id": "A3-04",
      "group": "A3",
      "name": "일과 진행",
      "origin": "3. 일과 진행 및 결·보강 조치",
      "note": ""
    },
    {
      "id": "A3-05",
      "group": "A3",
      "name": "결·보강 조치",
      "origin": "3. 일과 진행 및 결·보강 조치",
      "note": ""
    },
    {
      "id": "A3-06",
      "group": "A3",
      "name": "수업 일수·시수 통계 및 확보",
      "origin": "4. 수업 일수·시수 통계 및 확보",
      "note": ""
    },
    {
      "id": "A3-07",
      "group": "A3",
      "name": "참여학교 일정표(학사일정·행사) 관리 및 안내",
      "origin": "5. 참여학교 일정표(학사일정, 학교 행사 등) 관리 및 안내",
      "note": ""
    },
    {
      "id": "A3-08",
      "group": "A3",
      "name": "학교 일지 작성",
      "origin": "6. 학교 일지, 학교현황 작성",
      "note": ""
    },
    {
      "id": "A3-09",
      "group": "A3",
      "name": "학교현황 작성",
      "origin": "6. 학교 일지, 학교현황 작성",
      "note": ""
    },
    {
      "id": "A3-10",
      "group": "A3",
      "name": "월간 계획 수립",
      "origin": "7. 월간 계획 수립",
      "note": ""
    },
    {
      "id": "A3-11",
      "group": "A3",
      "name": "관리교사·협력교사 관리",
      "origin": "8. 관리교사·협력교사 관리",
      "note": ""
    },
    {
      "id": "A3-12",
      "group": "A3",
      "name": "독서 교육",
      "origin": "9. 독서·인성 교육",
      "note": ""
    },
    {
      "id": "A3-13",
      "group": "A3",
      "name": "인성 교육",
      "origin": "9. 독서·인성 교육",
      "note": ""
    },
    {
      "id": "B1-01",
      "group": "B1",
      "name": "학교행사 주관",
      "origin": "1. 학교행사 주관",
      "note": ""
    },
    {
      "id": "B1-02",
      "group": "B1",
      "name": "홍보 기획·운영",
      "origin": "2. 홍보, 교육과정 설명회, 수업나눔 기획 및 운영 관리",
      "note": ""
    },
    {
      "id": "B1-03",
      "group": "B1",
      "name": "교육과정 설명회 기획·운영",
      "origin": "2. 홍보, 교육과정 설명회, 수업나눔 기획 및 운영 관리",
      "note": ""
    },
    {
      "id": "B1-04",
      "group": "B1",
      "name": "수업나눔 기획·운영",
      "origin": "2. 홍보, 교육과정 설명회, 수업나눔 기획 및 운영 관리",
      "note": ""
    },
    {
      "id": "B1-05",
      "group": "B1",
      "name": "대학 연계 교육과정 운영",
      "origin": "3. 대학 연계 교육과정 운영",
      "note": ""
    },
    {
      "id": "B1-06",
      "group": "B1",
      "name": "과목 개발",
      "origin": "4. 과목 개발 및 과목 안내서 제작",
      "note": ""
    },
    {
      "id": "B1-07",
      "group": "B1",
      "name": "과목 안내서 제작",
      "origin": "4. 과목 개발 및 과목 안내서 제작",
      "note": ""
    },
    {
      "id": "B1-08",
      "group": "B1",
      "name": "홈페이지 관리",
      "origin": "5. 홈페이지, 홍보채널, 전광판 관리",
      "note": ""
    },
    {
      "id": "B1-09",
      "group": "B1",
      "name": "홍보채널 관리",
      "origin": "5. 홈페이지, 홍보채널, 전광판 관리",
      "note": ""
    },
    {
      "id": "B1-10",
      "group": "B1",
      "name": "전광판 관리",
      "origin": "5. 홈페이지, 홍보채널, 전광판 관리",
      "note": ""
    },
    {
      "id": "B1-11",
      "group": "B1",
      "name": "교과서 관련 업무",
      "origin": "6. 교과서 관련 업무",
      "note": ""
    },
    {
      "id": "B2-01",
      "group": "B2",
      "name": "과목 개설 및 교사 수요조사·개설 과목 확정",
      "origin": "1-1) 과목 개설 및 교사 수요조사 - 개설 과목 확정",
      "note": ""
    },
    {
      "id": "B2-02",
      "group": "B2",
      "name": "학생 모집",
      "origin": "1-2) 학생 모집 및 NEIS 편제 등록",
      "note": ""
    },
    {
      "id": "B2-03",
      "group": "B2",
      "name": "NEIS 편제 등록",
      "origin": "1-2) 학생 모집 및 NEIS 편제 등록",
      "note": ""
    },
    {
      "id": "B2-04",
      "group": "B2",
      "name": "타교 수강생 관리",
      "origin": "1-3) 타교 수강생 관리 등 수강포기자 관리",
      "note": ""
    },
    {
      "id": "B2-05",
      "group": "B2",
      "name": "수강포기자 관리",
      "origin": "1-3) 타교 수강생 관리 등 수강포기자 관리",
      "note": ""
    },
    {
      "id": "B2-06",
      "group": "B2",
      "name": "공동교육과정 강사 관리",
      "origin": "1-4) 강사 관리 및 수당 관련 (공동교육과정)",
      "note": ""
    },
    {
      "id": "B2-07",
      "group": "B2",
      "name": "공동교육과정 강사 수당",
      "origin": "1-4) 강사 관리 및 수당 관련 (공동교육과정)",
      "note": ""
    },
    {
      "id": "B2-08",
      "group": "B2",
      "name": "여름학기 공동교육과정 업무 전반",
      "origin": "2. 여름학기 공동교육과정 업무 전반",
      "note": ""
    },
    {
      "id": "B3-01",
      "group": "B3",
      "name": "수업계획서 취합",
      "origin": "1-1) 수업계획서 취합, 수강신청 (공동교육과정)",
      "note": ""
    },
    {
      "id": "B3-02",
      "group": "B3",
      "name": "수강신청",
      "origin": "1-1) 수업계획서 취합, 수강신청 (공동교육과정)",
      "note": ""
    },
    {
      "id": "B3-03",
      "group": "B3",
      "name": "공동교육과정 교과서 구입",
      "origin": "1-2) 교과서 및 재료구입 (공동교육과정)",
      "note": ""
    },
    {
      "id": "B3-04",
      "group": "B3",
      "name": "공동교육과정 재료 구입",
      "origin": "1-2) 교과서 및 재료구입 (공동교육과정)",
      "note": ""
    },
    {
      "id": "B3-05",
      "group": "B3",
      "name": "학생 출결관리",
      "origin": "1-3) 학생출결관리 및 이수확인",
      "note": ""
    },
    {
      "id": "B3-06",
      "group": "B3",
      "name": "이수확인",
      "origin": "1-3) 학생출결관리 및 이수확인",
      "note": ""
    },
    {
      "id": "B3-07",
      "group": "B3",
      "name": "생활기록부 자료 전송 관리",
      "origin": "1-4) 자료 전송 관리 - 생활기록부",
      "note": ""
    },
    {
      "id": "B3-08",
      "group": "B3",
      "name": "겨울학기 공동교육과정 업무 전반",
      "origin": "2. 겨울학기 공동교육과정 업무 전반",
      "note": ""
    },
    {
      "id": "C0-04",
      "group": "C0",
      "name": "학습공동체(교과개발·융합수업) 운영",
      "origin": "5. 학습공동체(교과개발, 융합수업 등) 운영",
      "note": ""
    },
    {
      "id": "C0-05",
      "group": "C0",
      "name": "정보공시",
      "origin": "6. 정보공시",
      "note": ""
    },
    {
      "id": "C1-01",
      "group": "C1",
      "name": "평가 계획 수립 (공동교육과정 포함)",
      "origin": "1-1) 평가 계획 수립",
      "note": ""
    },
    {
      "id": "C1-02",
      "group": "C1",
      "name": "평가 실시·관리·운영",
      "origin": "1-2) 평가 실시·관리·운영",
      "note": ""
    },
    {
      "id": "C1-03",
      "group": "C1",
      "name": "성적 결과 검토",
      "origin": "1-3) 성적 결과 검토",
      "note": ""
    },
    {
      "id": "C1-04",
      "group": "C1",
      "name": "최소성취수준 관련 업무",
      "origin": "2. 최소성취수준 관련 업무",
      "note": ""
    },
    {
      "id": "C1-05",
      "group": "C1",
      "name": "선행학습 관련 업무",
      "origin": "3. 선행학습 관련 업무",
      "note": ""
    },
    {
      "id": "C1-06",
      "group": "C1",
      "name": "장학",
      "origin": "4. 장학",
      "note": ""
    },
    {
      "id": "C2-01",
      "group": "C2",
      "name": "개인정보 보호 및 관리",
      "origin": "1. 개인정보 보호 및 관리",
      "note": ""
    },
    {
      "id": "C2-02",
      "group": "C2",
      "name": "사이버보안",
      "origin": "2. 사이버보안, 정보윤리, 네트워크 관리",
      "note": ""
    },
    {
      "id": "C2-03",
      "group": "C2",
      "name": "정보윤리",
      "origin": "2. 사이버보안, 정보윤리, 네트워크 관리",
      "note": ""
    },
    {
      "id": "C2-04",
      "group": "C2",
      "name": "네트워크 관리",
      "origin": "2. 사이버보안, 정보윤리, 네트워크 관리",
      "note": ""
    },
    {
      "id": "C2-05",
      "group": "C2",
      "name": "소프트웨어(SW) 구매 및 관리",
      "origin": "3. 소프트웨어(SW), 기자재, 물품 시설 구매 및 관리",
      "note": ""
    },
    {
      "id": "C2-06",
      "group": "C2",
      "name": "기자재 구매 및 관리",
      "origin": "3. 소프트웨어(SW), 기자재, 물품 시설 구매 및 관리",
      "note": "C2-08(방송·기자재)과 겹침 확인"
    },
    {
      "id": "C2-07",
      "group": "C2",
      "name": "물품·시설 구매 및 관리",
      "origin": "3. 소프트웨어(SW), 기자재, 물품 시설 구매 및 관리",
      "note": ""
    },
    {
      "id": "C2-08",
      "group": "C2",
      "name": "방송·기자재 관리 및 운영",
      "origin": "4. 방송·기자재 관리 및 운영",
      "note": ""
    },
    {
      "id": "C2-12",
      "group": "C2",
      "name": "온라인 수업시스템 관리 및 지원(다채움, ZOOM)",
      "origin": "7. 온라인 수업시스템 관리 및 지원(다채움, ZOOM)",
      "note": ""
    }
  ],
  "units": [
    {
      "id": "U01",
      "group": "A1",
      "name": "교육계획서·학교요람 작성",
      "major": false,
      "reason": "",
      "fragments": [
        "A1-01",
        "A1-02"
      ]
    },
    {
      "id": "U02",
      "group": "A1",
      "name": "학생생활기록부 운영·연수·관리",
      "major": true,
      "reason": "1, 2, 3",
      "fragments": [
        "A1-03"
      ]
    },
    {
      "id": "U04",
      "group": "A1",
      "name": "각종 교무자료 작성",
      "major": false,
      "reason": "",
      "fragments": [
        "A1-06"
      ]
    },
    {
      "id": "U05",
      "group": "A1",
      "name": "교육통계",
      "major": false,
      "reason": "",
      "fragments": [
        "A1-07"
      ]
    },
    {
      "id": "U06",
      "group": "A1",
      "name": "학생생활·안전·보건",
      "major": false,
      "reason": "1, 2",
      "fragments": [
        "A1-08",
        "A1-09",
        "A1-10"
      ]
    },
    {
      "id": "U07",
      "group": "A2",
      "name": "강사채용·관리·수당",
      "major": true,
      "reason": "2, 4",
      "fragments": [
        "A2-01",
        "A2-02",
        "A2-03",
        "A2-04",
        "A2-05"
      ]
    },
    {
      "id": "U09",
      "group": "A2",
      "name": "NEIS 시스템 관리·교강사 NEIS 등록",
      "major": true,
      "reason": "3, 4",
      "fragments": [
        "A2-06",
        "A2-07"
      ]
    },
    {
      "id": "U10",
      "group": "A2",
      "name": "의무·자율연수 관리",
      "major": false,
      "reason": "",
      "fragments": [
        "A2-08",
        "A2-09"
      ]
    },
    {
      "id": "U12",
      "group": "A3",
      "name": "일과·시간표",
      "major": true,
      "reason": "3, 4",
      "fragments": [
        "A3-01",
        "A3-02",
        "A3-03",
        "A3-04",
        "A3-05",
        "A3-06",
        "A3-07"
      ]
    },
    {
      "id": "U15",
      "group": "A3",
      "name": "학교일지·학교현황 작성·월간 계획",
      "major": false,
      "reason": "",
      "fragments": [
        "A3-08",
        "A3-09",
        "A3-10"
      ]
    },
    {
      "id": "U16",
      "group": "A3",
      "name": "관리교사관리",
      "major": true,
      "reason": "",
      "fragments": [
        "A3-11"
      ]
    },
    {
      "id": "U17",
      "group": "A3",
      "name": "독서·인성 교육",
      "major": false,
      "reason": "",
      "fragments": [
        "A3-12",
        "A3-13"
      ]
    },
    {
      "id": "U18",
      "group": "B1",
      "name": "학교행사 주관·수업나눔",
      "major": false,
      "reason": "2, 4",
      "fragments": [
        "B1-01",
        "B1-04"
      ]
    },
    {
      "id": "U19",
      "group": "B1",
      "name": "홍보·교육과정 설명회",
      "major": true,
      "reason": "1, 2",
      "fragments": [
        "B1-02",
        "B1-03"
      ]
    },
    {
      "id": "U20",
      "group": "B1",
      "name": "대학 연계·과목 개발·과목 안내서",
      "major": true,
      "reason": "1, 4",
      "fragments": [
        "B1-05",
        "B1-06",
        "B1-07"
      ]
    },
    {
      "id": "U21",
      "group": "B1",
      "name": "홈페이지·홍보채널·전광판 관리",
      "major": true,
      "reason": "",
      "fragments": [
        "B1-08",
        "B1-09",
        "B1-10"
      ]
    },
    {
      "id": "U22",
      "group": "B1",
      "name": "교과서 관련 업무",
      "major": false,
      "reason": "",
      "fragments": [
        "B1-11"
      ]
    },
    {
      "id": "U24",
      "group": "B2",
      "name": "공동 교육과정Ⅰ",
      "major": true,
      "reason": "2, 4",
      "fragments": [
        "B2-01",
        "B2-02",
        "B2-03",
        "B2-04",
        "B2-05",
        "B2-06",
        "B2-07",
        "B2-08"
      ]
    },
    {
      "id": "U29",
      "group": "B3",
      "name": "공동교육과정 Ⅱ",
      "major": true,
      "reason": "1, 4",
      "fragments": [
        "B3-01",
        "B3-02",
        "B3-03",
        "B3-04",
        "B3-05",
        "B3-06",
        "B3-07",
        "B3-08"
      ]
    },
    {
      "id": "U33",
      "group": "C0",
      "name": "학습공동체 운영",
      "major": false,
      "reason": "",
      "fragments": [
        "C0-04"
      ]
    },
    {
      "id": "U34",
      "group": "C0",
      "name": "정보공시",
      "major": false,
      "reason": "",
      "fragments": [
        "C0-05"
      ]
    },
    {
      "id": "U35",
      "group": "C1",
      "name": "평가 계획·실시·성적 검토, 최소성취수준·선행학습",
      "major": true,
      "reason": "1, 2, 4",
      "fragments": [
        "C1-01",
        "C1-02",
        "C1-03",
        "C1-04",
        "C1-05"
      ]
    },
    {
      "id": "U37",
      "group": "C1",
      "name": "장학",
      "major": false,
      "reason": "",
      "fragments": [
        "C1-06"
      ]
    },
    {
      "id": "U38",
      "group": "C2",
      "name": "개인정보·사이버보안·정보윤리·네트워크",
      "major": true,
      "reason": "2, 3",
      "fragments": [
        "C2-01",
        "C2-02",
        "C2-03",
        "C2-04"
      ]
    },
    {
      "id": "U39",
      "group": "C2",
      "name": "SW·기자재·물품 구매, 방송·온라인 수업시스템 관리",
      "major": true,
      "reason": "1, 2",
      "fragments": [
        "C2-05",
        "C2-06",
        "C2-07",
        "C2-08",
        "C2-12"
      ]
    }
  ],
  "bundles": [
    {
      "id": "K1",
      "name": "공동교육과정Ⅰ",
      "fragments": [
        "B2-01",
        "B2-02",
        "B2-03",
        "B2-04",
        "B2-05",
        "B2-06",
        "B2-07",
        "B2-08"
      ]
    },
    {
      "id": "K2",
      "name": "공동교육과정Ⅱ",
      "fragments": [
        "B3-01",
        "B3-02",
        "B3-03",
        "B3-04",
        "B3-05",
        "B3-06",
        "B3-07",
        "B3-08"
      ]
    },
    {
      "id": "K3",
      "name": "강사 운영",
      "fragments": [
        "A2-01",
        "A2-02",
        "A2-03",
        "A2-04",
        "A2-05",
        "B2-06",
        "B2-07"
      ]
    },
    {
      "id": "K4",
      "name": "시간표·수강 편성",
      "fragments": [
        "A3-02",
        "A3-03"
      ]
    },
    {
      "id": "K5",
      "name": "평가",
      "fragments": [
        "C1-01",
        "C1-02",
        "C1-03"
      ]
    },
    {
      "id": "K6",
      "name": "홍보",
      "fragments": [
        "B1-02",
        "B1-03",
        "B1-04",
        "B1-08",
        "B1-09",
        "B1-10"
      ]
    },
    {
      "id": "K7",
      "name": "학교행사",
      "fragments": [
        "B1-01"
      ]
    }
  ]
};
