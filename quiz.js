// 신호·상황 즉답 도장 — 한국 도로에서 장롱면허가 가장 헷갈리는 12가지 실전 상황
window.QUIZ_QUESTIONS = [
  {
    title: '1. 전방 빨간불에서 우회전하려고 할 때',
    visual: 'red_right_ped_green',
    question: '앞 차량 신호등은 빨간불이고, 우회전해서 만나는 횡단보도는 보행자 녹색불(사람이 건너는 중)입니다. 어떻게 해야 할까요?',
    options: [
      '우회전은 원래 되니까 사람 뒤로 천천히 빠져나간다',
      '정지선에서 일시정지 후, 횡단보도 앞에서도 보행자가 다 건널 때까지 완전히 멈춰 기다린다',
      '깜빡이만 켜고 경적을 울리며 지나간다'
    ],
    answer: 1,
    explanation: '2023년 개정 도로교통법에 따라 전방 차량 신호가 적색일 때는 반드시 정지선 앞에서 일시정지해야 하며, 우회전 후 만나는 횡단보도에 보행자가 건너고 있거나 건너려 할 때도 무조건 멈춰야 합니다.',
    rule: '핵심 공식: 전방 적색불 = 일단 멈춤! + 횡단보도 보행자 있으면 무조건 정지!'
  },
  {
    title: '2. 비보호 좌회전 표지판 + 전방 빨간불',
    visual: 'unprotected_red',
    question: '교차로에 파란색 [비보호 좌회전] 표지판이 있습니다. 현재 전방 신호는 빨간불인데 맞은편 차가 한 대도 안 옵니다. 좌회전해도 될까요?',
    options: [
      '차가 안 오니까 조심히 좌회전한다',
      '절대 안 된다! 비보호 좌회전은 녹색불일 때만 가능하고, 빨간불에 가면 신호위반이다',
      '비상등을 켜고 좌회전하면 괜찮다'
    ],
    answer: 1,
    explanation: '가장 많이 헷갈리고 사고/단속이 쏟아지는 함정입니다! 비보호 좌회전은 [녹색 직진 신호]일 때 맞은편 차가 없으면 좌회전하라는 뜻이지, 빨간불에 가라는 뜻이 아닙니다.',
    rule: '핵심 공식: 비보호 좌회전 = 오직 녹색불 + 맞은편 직진차 없을 때만!'
  },
  {
    title: '3. 우회전 전용 신호등에 빨간 화살표',
    visual: 'right_arrow_red',
    question: '교차로에 3구짜리 [우회전 전용 신호등]이 따로 설치되어 있고, 지금 빨간색 우회전 화살표가 켜져 있습니다. 보행자도 없고 차도 없는데 가도 될까요?',
    options: [
      '보행자가 없으니 일시정지 후 우회전해도 된다',
      '절대 못 간다. 녹색 우회전 화살표가 켜질 때까지 무조건 기다려야 한다',
      '천천히 서행하면서 우회전한다'
    ],
    answer: 1,
    explanation: '우회전 전용 신호등이 있는 교차로에서는 보행자 유무와 상관없이 무조건 녹색 우회전 화살표가 켜져야만 우회전할 수 있습니다. 빨간 화살표에 가면 신호위반입니다.',
    rule: '핵심 공식: 우회전 전용 신호등이 있으면 = 오직 녹색 화살표일 때만 출발!'
  },
  {
    title: '4. 빙글빙글 회전교차로(로터리) 진입할 때',
    visual: 'roundabout_yield',
    question: '회전교차로에 들어가려는데 이미 안에서 돌고 있는 차가 왼쪽에서 다가옵니다. 누가 우선인가요?',
    options: [
      '먼저 코를 들이미는 차가 우선이다',
      '이미 회전교차로 안에서 돌고 있는 차가 무조건 우선이므로 양보선에서 정지한다',
      '진입하는 차가 속도가 빠르니 먼저 들어간다'
    ],
    answer: 1,
    explanation: '회전교차로는 [회전 차량 우선, 진입 차량 양보]가 철칙입니다. 진입 시 좌측 깜빡이, 나갈 출구 직전에는 우측 깜빡이를 켜세요.',
    rule: '핵심 공식: 안에서 도는 차가 왕! 진입=좌깜빡이, 탈출=우깜빡이'
  },
  {
    title: '5. 교차로 녹색불인데 건너편이 꽉 막혔을 때',
    visual: 'tailgating',
    question: '내 앞 신호등은 초록불인데, 교차로 건너편 도로에 차들이 꽉 막혀서 내가 들어가면 교차로 한가운데 멈출 것 같습니다. 어떻게 할까요?',
    options: [
      '초록불이니까 일단 들어가서 줄 서 있는다',
      '초록불이어도 정지선 앞에서 멈춰 기다린다 (꼬리물기 금지)',
      '앞차에 바짝 붙어서 어떻게든 밀고 들어간다'
    ],
    answer: 1,
    explanation: '교차로 안에 갇혀 다른 방향 신호로 바뀔 때 통행을 막는 것을 [꼬리물기]라고 하며, 녹색불이라도 교차로 진입 금지 위반(범칙금·과태료) 대상입니다.',
    rule: '핵심 공식: 초록불이어도 건너편에 내 차 1대 들어갈 자리가 없으면 정지선 대기!'
  },
  {
    title: '6. 밤에 깜빡거리는 황색 점멸 vs 적색 점멸',
    visual: 'flashing_red',
    question: '밤늦은 교차로에 [빨간불이 계속 깜빡깜빡(적색 점멸)] 거리고 있습니다. 어떻게 통과해야 할까요?',
    options: [
      '그냥 속도를 조금 줄이고(서행) 통과한다',
      '정지선 앞에서 반드시 바퀴가 완전히 멈출 때까지 일시정지한 뒤, 좌우 확인 후 출발한다',
      '신호등이 고장 났으니 그대로 달린다'
    ],
    answer: 1,
    explanation: '황색 점멸은 [서행(주의하며 통과)], 적색 점멸은 [반드시 일시정지 후 좌우 확인하고 출발]입니다. 적색 점멸에서 안 멈추고 사고 나면 중과실 책임을 크게 집니다.',
    rule: '핵심 공식: 노란 깜빡이 = 서행 / 빨간 깜빡이 = 무조건 완전 일시정지!'
  },
  {
    title: '7. 파란색 실선(중앙 버스전용차로)',
    visual: 'bus_lane',
    question: '서울 시내 8차선 도로에서 맨 왼쪽 차로가 [파란색 실선]으로 그어져 있습니다. 1종 포터로 들어가도 될까요?',
    options: [
      '1톤 화물차니까 잠깐 들어가도 된다',
      '절대 안 된다! 버스전용차로(파란 실선) 침범은 즉시 카메라 단속 대상이다',
      '비상등을 켜고 달리면 괜찮다'
    ],
    answer: 1,
    explanation: '파란색 실선은 버스전용차로입니다. 일반 승용차·화물차(포터)는 진입하면 단속됩니다. (우회전 등 합류를 위한 파란색 점선 구간에서만 일시 통과 가능)',
    rule: '핵심 공식: 파란 실선 = 버스 전용, 포터는 절대 침범 금지!'
  },
  {
    title: '8. 고속도로 가속차로에서 본선 합류할 때',
    visual: 'highway_merge',
    question: '고속도로 진입 램프를 지나 [가속차로]에 들어왔습니다. 본선 차들이 90km/h로 달리고 있습니다. 가장 안전한 합류 방법은?',
    options: [
      '무서우니까 가속차로 끝에서 완전히 멈췄다가 차가 안 올 때 들어간다',
      '가속차로에서 3→4→5단으로 본선 속도(70~90km/h)까지 충분히 가속한 뒤, 좌깜빡이 켜고 합류한다',
      '40km/h로 천천히 기어가며 바로 본선으로 핸들을 꺾는다'
    ],
    answer: 1,
    explanation: '고속도로 합류에서 가장 위험한 행동이 "무서워서 멈추거나 너무 느리게 들어가는 것"입니다. 본선 차와 속도 차이가 크면 대형 추돌 사고로 이어집니다.',
    rule: '핵심 공식: 가속차로는 멈추는 곳이 아니라 본선 속도에 맞추는 활주로!'
  },
  {
    title: '9. 교차로 직전 흰색 실선 구간에서 차선 변경',
    visual: 'solid_line',
    question: '교차로에 다 와서 내 차로가 직진 차로인데 우회전하고 싶습니다. 바닥 차선이 [흰색 실선]으로 바뀌어 있습니다.',
    options: [
      '깜빡이만 켜면 흰색 실선에서도 차선 변경해도 된다',
      '흰색 실선은 진로변경 금지 구간! 무리하게 끼어들지 말고 그냥 직진해서 다음에서 돌아간다',
      '급브레이크를 밟고 정차한 뒤 옆 차로로 끼어든다'
    ],
    answer: 1,
    explanation: '흰색 실선에서 차선을 바꾸면 진로변경 위반이며, 사고 시 가해자 과실이 매우 큽니다. 길을 잘못 들었으면 절대 급정거·급차선변경하지 말고 "한 바퀴 돌아가면 3분, 사고 나면 하루 종일"을 기억하세요!',
    rule: '핵심 공식: 실선 = 차선 변경 금지! 길 잘못 들면 그냥 직진해서 돌아가기!'
  },
  {
    title: '10. 어린이보호구역(스쿨존) 신호 없는 횡단보도',
    visual: 'school_zone',
    question: '어린이보호구역 안의 신호등 없는 횡단보도 앞입니다. 주변에 건너는 사람이 아무도 안 보입니다.',
    options: [
      '사람이 없으니 30km/h로 그대로 통과한다',
      '보행자가 없더라도 횡단보도 앞에서 무조건 일시정지 후 출발해야 한다',
      '경적을 한 번 울리고 지나간다'
    ],
    answer: 1,
    explanation: '도로교통법상 어린이보호구역 내 신호기가 없는 횡단보도에서는 보행자 유무와 관계없이 무조건 일시정지 의무가 있습니다.',
    rule: '핵심 공식: 스쿨존 + 신호 없는 횡단보도 = 사람 없어도 무조건 일시정지!'
  },
  {
    title: '11. 좁은 골목길에서 마주 오는 차를 만났을 때',
    visual: 'alley_meet',
    question: '양옆에 불법주차된 좁은 골목에서 맞은편 차와 마주쳤습니다. 내 차 오른쪽 옆에 살짝 들어갈 수 있는 빈 공간이 보입니다.',
    options: [
      '포터가 더 크니까 상대가 후진할 때까지 버틴다',
      '비상등을 켜고 내 쪽 빈 공간으로 살짝 비켜서 먼저 지나가게 양보한다',
      '사이드미러가 스치든 말든 그대로 밀고 지나간다'
    ],
    answer: 1,
    explanation: '좁은 골목 교행은 대피 공간이 가까운 쪽이 먼저 살짝 비켜주는 게 가장 빠르고 안전합니다. 좁은 곳에서는 무리하게 지나가려다 사이드미러·측면 긁힘 사고가 가장 많이 납니다.',
    rule: '핵심 공식: 빈 공간 있는 쪽이 먼저 양보 + 비상등으로 신호!'
  },
  {
    title: '12. 1종 수동 포터, 오르막 신호 대기 후 출발할 때',
    visual: 'hill_start',
    question: '언덕길 빨간불에 멈춰 있다가 초록불로 바뀌었습니다. 뒤차가 바짝 붙어 있는데 뒤로 안 밀리고 출발하려면?',
    options: [
      '브레이크에서 발을 확 떼고 천천히 클러치를 뗀다',
      '사이드브레이크를 당긴 채 1단 + 반클러치(차가 앞으로 살짝 들썩일 때) + 액셀을 밟으며 사이드를 내린다',
      '2단으로 놓고 액셀만 세게 밟는다'
    ],
    answer: 1,
    explanation: '1종 수동 포터 장롱면허가 제일 무서워하는 언덕 밀림! 사이드브레이크를 채운 상태에서 1단 반클러치로 차가 앞으로 나가려는 힘(미트 지점)을 잡은 뒤 사이드를 내리면 1cm도 안 밀립니다.',
    rule: '핵심 공식: 언덕 출발 = 사이드 당기기 → 1단 반클러치+액셀 → 차가 들썩이면 사이드 내리기!'
  }
];

window.renderQuizSVG = function renderQuizSVG(type) {
  const tl = (r, y, g, arrow = '') => `
    <g transform="translate(155,14)">
      <rect x="0" y="0" width="130" height="40" rx="10" fill="#1e293b" stroke="#475569" stroke-width="2"/>
      <circle cx="24" cy="20" r="11" fill="${r ? '#ef4444' : '#334155'}"/>
      <circle cx="56" cy="20" r="11" fill="${y ? '#f59e0b' : '#334155'}"/>
      <circle cx="88" cy="20" r="11" fill="${arrow ? '#22c55e' : '#334155'}"/>
      <circle cx="114" cy="20" r="11" fill="${g ? '#22c55e' : '#334155'}"/>
      ${arrow ? `<text x="88" y="24" text-anchor="middle" font-size="13" fill="#052e16" font-weight="900">${arrow}</text>` : ''}
    </g>`;

  const visuals = {
    red_right_ped_green: `
      <svg viewBox="0 0 440 160" width="440" height="160">
        <rect width="440" height="160" rx="10" fill="#0f172a"/>
        ${tl(true, false, false)}
        <rect x="110" y="72" width="220" height="72" fill="#334155" rx="6"/>
        <rect x="278" y="76" width="14" height="64" fill="#f8fafc" stroke-dasharray="6,6"/>
        <text x="285" y="114" text-anchor="middle" font-size="22">🚶</text>
        <rect x="135" y="96" width="66" height="30" rx="5" fill="#2563eb"/>
        <text x="168" y="116" text-anchor="middle" font-size="11" fill="#fff" font-weight="800">포터2</text>
        <path d="M210 112 Q248 112 248 138" fill="none" stroke="#fbbf24" stroke-width="4" stroke-dasharray="5,4"/>
        <text x="345" y="102" font-size="12" fill="#4ade80" font-weight="800">보행자 녹색불!</text>
      </svg>`,
    unprotected_red: `
      <svg viewBox="0 0 440 160" width="440" height="160">
        <rect width="440" height="160" rx="10" fill="#0f172a"/>
        ${tl(true, false, false)}
        <rect x="300" y="14" width="96" height="40" rx="6" fill="#1d4ed8" stroke="#93c5fd"/>
        <text x="348" y="38" text-anchor="middle" font-size="12" fill="#fff" font-weight="800">비보호 좌회전</text>
        <rect x="160" y="88" width="66" height="30" rx="5" fill="#2563eb"/>
        <text x="193" y="108" text-anchor="middle" font-size="11" fill="#fff" font-weight="800">포터2</text>
        <path d="M193 84 Q193 66 130 66" fill="none" stroke="#f87171" stroke-width="4" stroke-dasharray="5,4"/>
        <text x="80" y="135" font-size="12" fill="#fca5a5" font-weight="800">앞 신호: 빨간불 / 맞은편: 텅 빔</text>
      </svg>`,
    right_arrow_red: `
      <svg viewBox="0 0 440 160" width="440" height="160">
        <rect width="440" height="160" rx="10" fill="#0f172a"/>
        <rect x="150" y="20" width="140" height="50" rx="10" fill="#1e293b" stroke="#ef4444" stroke-width="2"/>
        <circle cx="185" cy="45" r="15" fill="#ef4444"/>
        <text x="185" y="51" text-anchor="middle" font-size="18" fill="#fff" font-weight="900">→</text>
        <circle cx="220" cy="45" r="15" fill="#334155"/>
        <circle cx="255" cy="45" r="15" fill="#334155"/>
        <text x="220" y="110" text-anchor="middle" font-size="14" fill="#fca5a5" font-weight="800">우회전 전용 신호등 = 빨간 화살표</text>
        <text x="220" y="134" text-anchor="middle" font-size="12" fill="#94a3b8">(횡단보도 보행자 없음)</text>
      </svg>`,
    roundabout_yield: `
      <svg viewBox="0 0 440 160" width="440" height="160">
        <rect width="440" height="160" rx="10" fill="#0f172a"/>
        <circle cx="220" cy="76" r="56" fill="none" stroke="#475569" stroke-width="24"/>
        <circle cx="220" cy="76" r="36" fill="#14532d" stroke="#22c55e" stroke-width="2"/>
        <text x="220" y="81" text-anchor="middle" font-size="11" fill="#bbf7d0" font-weight="800">반시계 ↺</text>
        <rect x="156" y="45" width="28" height="14" rx="3" fill="#fbbf24" transform="rotate(-40 170 52)"/>
        <rect x="205" y="130" width="32" height="18" rx="4" fill="#2563eb"/>
        <text x="330" y="90" font-size="12" fill="#fbbf24" font-weight="800">회전 차량 접근 중!</text>
      </svg>`
  };

  if (visuals[type]) return visuals[type];
  return `
    <svg viewBox="0 0 440 110" width="440" height="110">
      <rect width="440" height="110" rx="10" fill="#0f172a"/>
      <rect x="40" y="34" width="360" height="44" rx="8" fill="#1e293b" stroke="#334155"/>
      <line x1="40" y1="56" x2="400" y2="56" stroke="#fbbf24" stroke-width="2" stroke-dasharray="10,8"/>
      <rect x="105" y="42" width="66" height="28" rx="5" fill="#2563eb"/>
      <text x="138" y="60" text-anchor="middle" font-size="11" fill="#fff" font-weight="800">포터2</text>
      <text x="295" y="60" text-anchor="middle" font-size="13" fill="#38bdf8" font-weight="800">실전 판단 상황 🚦</text>
    </svg>`;
};
