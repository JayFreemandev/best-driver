// 6 Real-world Korean Nightmare Scenarios for 1종 수동 포터2
window.SCENARIOS = [
  {
    id: 'intersection',
    shortName: '1. 신호·우회전·비보호',
    title: '코스 1: 헷갈리는 신호등 & 우회전·비보호 좌회전',
    speedLimit: 50,
    zoom: 0.92,
    world: { w: 2200, h: 1200 },
    spawn: { x: 540, y: 940, angle: -Math.PI / 2 },
    briefing: [
      '<strong>① 전방 적색불 우회전:</strong> 정지선 앞에서 <b>무조건 일시정지</b> → 우측 횡단보도 보행자 확인 → <b>우깜빡이(C)</b> 켜고 우회전!',
      '<strong>② 비보호 좌회전:</strong> <b>적색불에 가면 신호위반!</b> 반드시 <b>녹색불</b>이고 맞은편 직진차가 없을 때만 좌깜빡이(Z) 켜고 좌회전!',
      '<strong>1종 수동 팁:</strong> 정차할 땐 클러치(Shift)를 꼭 밟고, 출발할 땐 1단에서 천천히 떼세요.'
    ],
    missions: [
      { id: 'stop1', text: '첫 번째 교차로 적색불 정지선 일시정지' },
      { id: 'right1', text: '우깜빡이(C) 켜고 보행자 양보 후 우회전' },
      { id: 'unprotected', text: '비보호 좌회전 (녹색불 + 맞은편 확인)' },
      { id: 'goal', text: '북쪽 목적지(GOAL) 도착' }
    ],
    roads: [
      // Vertical road 1 (x: 420..620)
      { x: 420, y: 120, w: 200, h: 980, dir: 'v', lanes: 4 },
      // Horizontal main avenue (y: 440..640)
      { x: 180, y: 440, w: 1820, h: 200, dir: 'h', lanes: 4 },
      // Vertical road 2 for unprotected left (x: 1320..1520)
      { x: 1320, y: 80, w: 200, h: 960, dir: 'v', lanes: 4 }
    ],
    walls: [
      // Keep inside road bounds with curb blocks
      { x: 120, y: 60, w: 300, h: 380, label: '상가 건물' },
      { x: 620, y: 60, w: 700, h: 380, label: '아파트 단지' },
      { x: 1520, y: 60, w: 520, h: 380, label: '오피스 빌딩' },
      { x: 120, y: 640, w: 300, h: 480, label: '상가' },
      { x: 620, y: 640, w: 700, h: 480, label: '공원' },
      { x: 1520, y: 640, w: 520, h: 480, label: '병원' }
    ],
    trafficLights: [
      {
        id: 'tl1',
        x: 560, y: 420,
        stopLine: { x: 520, y: 645, w: 100, h: 24 },
        cycle: [
          { state: 'RED', ped: 'GREEN', duration: 7.5 },
          { state: 'GREEN', ped: 'RED', duration: 6.5 },
          { state: 'YELLOW', ped: 'RED', duration: 2.0 }
        ],
        label: '1번 교차로 (적색불 우회전 주의)'
      },
      {
        id: 'tl2',
        x: 1540, y: 580,
        unprotectedLeft: true,
        stopLine: { x: 1295, y: 540, w: 24, h: 100 },
        cycle: [
          { state: 'GREEN', ped: 'RED', duration: 8.0 },
          { state: 'YELLOW', ped: 'RED', duration: 2.0 },
          { state: 'RED', ped: 'GREEN', duration: 6.5 }
        ],
        label: '비보호 좌회전 (녹색불에만!)'
      }
    ],
    crosswalks: [
      { x: 628, y: 545, w: 34, h: 90, tlId: 'tl1', orient: 'v' },
      { x: 520, y: 642, w: 96, h: 28, tlId: 'tl1', orient: 'h' }
    ],
    pedestrians: [
      { x: 645, y: 550, startY: 545, endY: 635, speed: 34, dir: 1, tlId: 'tl1' }
    ],
    aiCars: [
      // Oncoming car at intersection 2 (East -> West in top half of horizontal road)
      { x: 1850, y: 495, angle: Math.PI, speed: 125, loop: { minX: 1120, maxX: 1940 }, color: '#e2e8f0', tlStop: { x: 1540, tlId: 'tl2' } },
      { x: 1980, y: 495, angle: Math.PI, speed: 125, loop: { minX: 1120, maxX: 1940 }, color: '#94a3b8', tlStop: { x: 1540, tlId: 'tl2' } }
    ],
    goal: { x: 1465, y: 180, w: 72, h: 110, label: 'GOAL' }
  },

  {
    id: 'roundabout',
    shortName: '2. 회전교차로',
    title: '코스 2: 빙글빙글 회전교차로 (로터리)',
    speedLimit: 30,
    zoom: 0.95,
    world: { w: 1400, h: 1100 },
    spawn: { x: 745, y: 940, angle: -Math.PI / 2 },
    briefing: [
      '<strong>핵심 규칙 1:</strong> 회전교차로는 <b>이미 안에서 돌고 있는 차가 무조건 우선</b>입니다! 진입 전 양보선에서 멈추고 확인하세요.',
      '<strong>핵심 규칙 2:</strong> 진입할 때는 <b>좌깜빡이(Z)</b>, 빠져나갈 출구 직전에는 <b>우깜빡이(C)</b>를 켭니다.',
      '<strong>방향:</strong> 반드시 <b>반시계 방향</b>(오른쪽으로 진입해서 왼쪽으로 돌기)으로 돌아 서쪽(왼쪽) 출구로 나가세요!'
    ],
    missions: [
      { id: 'yield', text: '양보선 앞에서 감속·회전차량 확인' },
      { id: 'enter', text: '좌깜빡이(Z) 켜고 반시계 방향 진입' },
      { id: 'exitSig', text: '서쪽 출구 직전 우깜빡이(C) 켜기' },
      { id: 'goal', text: '서쪽 출구 GOAL 통과' }
    ],
    roundabout: { cx: 700, cy: 500, innerR: 115, outerR: 245 },
    roads: [
      { x: 610, y: 700, w: 180, h: 360, dir: 'v', lanes: 2 },
      { x: 610, y: 40, w: 180, h: 250, dir: 'v', lanes: 2 },
      { x: 60, y: 410, w: 430, h: 180, dir: 'h', lanes: 2 },
      { x: 910, y: 410, w: 430, h: 180, dir: 'h', lanes: 2 }
    ],
    walls: [],
    aiCars: [
      { orbit: { cx: 700, cy: 500, r: 175, angle: 0.4, angularSpeed: -0.58 }, color: '#f8fafc' },
      { orbit: { cx: 700, cy: 500, r: 175, angle: 2.3, angularSpeed: -0.58 }, color: '#fbbf24' },
      { orbit: { cx: 700, cy: 500, r: 175, angle: 4.3, angularSpeed: -0.58 }, color: '#cbd5e1' }
    ],
    goal: { x: 140, y: 415, w: 110, h: 80, label: '서쪽 출구 GOAL' }
  },

  {
    id: 'parking',
    shortName: '3. 지하램프·후면주차',
    title: '코스 3: 빙글빙글 지하주차장 램프 & 좁은 후면주차',
    speedLimit: 20,
    zoom: 1.0,
    world: { w: 1500, h: 1100 },
    spawn: { x: 170, y: 920, angle: -Math.PI / 2 },
    briefing: [
      '<strong>① 좁은 지하 램프:</strong> 포터는 차체가 길어 안쪽 바퀴가 더 안으로 감깁니다(내륜차). <b>1~2단 저속(15km/h 이하)</b>으로 바깥쪽으로 크게 돌아 벽 긁힘을 피하세요!',
      '<strong>② 좁은 기둥 옆 후면주차:</strong> 목표 칸을 살짝 지나쳐 멈춘 뒤, 클러치(Shift) 밟고 <b>후진(R)</b>으로 바꾸고 <b>주차 센서(삐-삐-삐)</b>를 보며 천천히 넣으세요.',
      '<strong>완료 조건:</strong> 주차 칸 안에 차를 넣고 속도를 0으로 정지(사이드 Space)하면 성공!'
    ],
    missions: [
      { id: 'ramp', text: '벽 긁지 않고 좁은 램프 구간 통과' },
      { id: 'reverse', text: '후진 기어(R) 넣고 주차 칸 진입' },
      { id: 'parked', text: '기둥/옆차 접촉 없이 주차 칸에 완전 정차' }
    ],
    underground: true,
    roads: [
      // Tight S-ramp + parking hall floor
      { x: 100, y: 120, w: 1300, h: 880, dir: 'lot', lanes: 0 }
    ],
    walls: [
      // Outer boundary walls
      { x: 80, y: 100, w: 1340, h: 24, label: '외벽' },
      { x: 80, y: 980, w: 1340, h: 24, label: '외벽' },
      { x: 80, y: 100, w: 24, h: 904, label: '외벽' },
      { x: 1396, y: 100, w: 24, h: 904, label: '외벽' },
      // Spiral/S-ramp dividers (wide enough for Porter II ~34px width, passage ~140px)
      { x: 260, y: 280, w: 28, h: 700, label: '램프 내벽' },
      { x: 260, y: 280, w: 460, h: 28, label: '램프 벽' },
      { x: 460, y: 460, w: 28, h: 520, label: '램프 외벽' },
      { x: 460, y: 460, w: 260, h: 28, label: '램프 벽' },
      // Underground concrete pillars near parking bay
      { x: 1030, y: 245, w: 32, h: 32, label: '기둥' },
      { x: 1220, y: 245, w: 32, h: 32, label: '기둥' }
    ],
    parkedCars: [
      { x: 960, y: 205, angle: Math.PI / 2, color: '#94a3b8' },
      { x: 1295, y: 205, angle: Math.PI / 2, color: '#cbd5e1' },
      { x: 960, y: 740, angle: -Math.PI / 2, color: '#64748b' },
      { x: 1125, y: 740, angle: -Math.PI / 2, color: '#e2e8f0' }
    ],
    aiCars: [],
    parkingSpot: { x: 1075, y: 145, w: 135, h: 125, label: '목표 주차칸 (후면주차)' },
    goal: { x: 1075, y: 145, w: 135, h: 125, label: '주차칸', isParking: true }
  },

  {
    id: 'alley',
    shortName: '4. 좁은 골목·마주오는 차',
    title: '코스 4: 불법주차 좁은 골목길 & 마주오는 차 교행',
    speedLimit: 30,
    zoom: 1.0,
    world: { w: 1900, h: 800 },
    spawn: { x: 150, y: 410, angle: 0 },
    briefing: [
      '<strong>① 마주오는 차 교행:</strong> 좁은 골목에서 차가 마주 오면 <b>먼저 빈 공간(대피 공간)이 있는 쪽이 살짝 비켜서 양보</b>합니다. <b>비상등(X)</b>을 켜면 상대가 고마워합니다!',
      '<strong>② 골목 사각지대:</strong> 코너·불법주차 차량 사이에서 보행자/킥보드가 갑자기 튀어나옵니다. <b>20km/h 이하 서행 + 브레이크 위에 발 올리기</b>!',
      '<strong>목표:</strong> 마주오는 차를 대피 공간에서 안전하게 비켜 보내고, 보행자를 피해 골목 끝까지 통과하세요.'
    ],
    missions: [
      { id: 'pocket', text: '대피 공간(노란 구역)에 살짝 비켜 마주오는 차 교행' },
      { id: 'pedAvoid', text: '갑자기 튀어나오는 보행자 앞에서 감속·양보' },
      { id: 'goal', text: '골목 끝 GOAL 통과' }
    ],
    roads: [
      { x: 60, y: 310, w: 1780, h: 185, dir: 'h', lanes: 2 }
    ],
    walls: [
      { x: 60, y: 140, w: 1780, h: 170, label: '주택가 담벼락' },
      { x: 60, y: 495, w: 620, h: 170, label: '빌라 건물' },
      // Pull-in pocket at x: 680..880, y: 495..565!
      { x: 680, y: 565, w: 200, h: 100, label: '대피공간 벽' },
      { x: 880, y: 495, w: 960, h: 170, label: '상가 주택' }
    ],
    pocketZone: { x: 690, y: 470, w: 180, h: 85, label: '대피 공간 (양보)' },
    parkedCars: [
      { x: 380, y: 342, angle: 0, color: '#64748b' },
      { x: 520, y: 342, angle: 0, color: '#94a3b8' },
      { x: 1080, y: 342, angle: 0, color: '#475569' },
      { x: 1240, y: 462, angle: 0, color: '#94a3b8' },
      { x: 1480, y: 342, angle: 0, color: '#64748b' }
    ],
    aiCars: [
      { x: 1280, y: 410, angle: Math.PI, speed: 95, stopAtX: 160, color: '#f8fafc', oncoming: true }
    ],
    pedestrians: [
      { x: 1350, y: 325, startY: 320, endY: 485, speed: 58, dir: 1, triggerX: 1120 }
    ],
    goal: { x: 1700, y: 350, w: 100, h: 110, label: '골목 탈출 GOAL' }
  },

  {
    id: 'seoul',
    shortName: '5. 서울 8차선 시내',
    title: '코스 5: 복잡한 서울 시내 8차선 (버스전용·실선·꼬리물기)',
    speedLimit: 50,
    zoom: 0.88,
    world: { w: 2300, h: 1000 },
    spawn: { x: 170, y: 585, angle: 0 },
    briefing: [
      '<strong>① 파란 실선 = 버스전용차로:</strong> 맨 왼쪽 파란 차로에 포터가 들어가면 <b>즉시 단속(과태료 5만원)</b>입니다!',
      '<strong>② 차선 변경 원칙:</strong> 점선 구간에서만 <b>우깜빡이(C)</b>를 켜고 3초 이상 여유를 두고 한 차로씩 변경하세요. 교차로 앞 <b>흰 실선</b>에서는 변경 금지!',
      '<strong>③ 꼬리물기 금지:</strong> 신호등이 녹색이라도 교차로 건너편이 막혀 있으면 진입하지 말고 정지선에서 대기하세요.'
    ],
    missions: [
      { id: 'nobus', text: '파란 버스전용차로 침범하지 않고 주행' },
      { id: 'lanechange', text: '점선 구간에서 우깜빡이(C) 켜고 4차로로 차선 변경' },
      { id: 'signal', text: '서울 대형 교차로 신호 준수하며 통과' },
      { id: 'goal', text: '강남역 방면 GOAL 통과' }
    ],
    roads: [
      // 8-lane boulevard: y: 180..740 (4 westbound 180..460, 4 eastbound 460..740, each lane 70px)
      { x: 60, y: 180, w: 2180, h: 560, dir: 'h', lanes: 8, busLaneY: 460, busLaneH: 70 },
      // Cross street at x: 1380..1620
      { x: 1380, y: 60, w: 240, h: 880, dir: 'v', lanes: 4 }
    ],
    walls: [
      { x: 60, y: 40, w: 1320, h: 140, label: '테헤란로 빌딩' },
      { x: 1620, y: 40, w: 620, h: 140, label: '강남 타워' },
      { x: 60, y: 740, w: 1320, h: 160, label: '상가 빌딩' },
      { x: 1620, y: 740, w: 620, h: 160, label: '지하철 출구' }
    ],
    busLane: { x: 60, y: 460, w: 2180, h: 70 },
    solidLineZone: { x: 1180, y: 460, w: 200, h: 280 },
    trafficLights: [
      {
        id: 'tl_seoul',
        x: 1630, y: 730,
        stopLine: { x: 1355, y: 530, w: 24, h: 210 },
        cycle: [
          { state: 'GREEN', ped: 'RED', duration: 9.0 },
          { state: 'YELLOW', ped: 'RED', duration: 2.0 },
          { state: 'RED', ped: 'GREEN', duration: 6.0 }
        ],
        label: '서울 8차선 교차로 신호'
      }
    ],
    aiCars: [
      // Blue Seoul Bus in bus-only lane
      { x: 520, y: 495, angle: 0, speed: 120, loop: { minX: 80, maxX: 2200 }, color: '#2563eb', isBus: true, tlStop: { x: 1355, tlId: 'tl_seoul' } },
      // Eastbound city cars
      { x: 650, y: 635, angle: 0, speed: 95, loop: { minX: 80, maxX: 2200 }, color: '#e2e8f0', tlStop: { x: 1355, tlId: 'tl_seoul' } },
      { x: 1050, y: 565, angle: 0, speed: 90, loop: { minX: 80, maxX: 2200 }, color: '#94a3b8', tlStop: { x: 1355, tlId: 'tl_seoul' } },
      { x: 350, y: 705, angle: 0, speed: 85, loop: { minX: 80, maxX: 2200 }, color: '#cbd5e1', tlStop: { x: 1355, tlId: 'tl_seoul' } },
      // Westbound cars (visual realism)
      { x: 1800, y: 355, angle: Math.PI, speed: 115, loop: { minX: 80, maxX: 2200 }, color: '#94a3b8' },
      { x: 900, y: 285, angle: Math.PI, speed: 110, loop: { minX: 80, maxX: 2200 }, color: '#e2e8f0' }
    ],
    goal: { x: 2040, y: 670, w: 120, h: 68, label: '4차로 GOAL' }
  },

  {
    id: 'highway',
    shortName: '6. 고속도로 8차선 합류',
    title: '코스 6: 고속도로 8차선 합류 & 고속 차선 변경',
    speedLimit: 100,
    zoom: 0.85,
    world: { w: 3200, h: 920 },
    spawn: { x: 180, y: 760, angle: -0.22 },
    briefing: [
      '<strong>① 가속차로 핵심:</strong> 고속도로 합류할 때 무서워서 <b>멈추거나 기어가면 뒤차에 추돌</b>합니다! 가속차로에서 <b>3→4→5단 변속하며 70km/h 이상</b> 속도를 맞추세요.',
      '<strong>② 합류 & 사각지대:</strong> <b>좌깜빡이(Z)</b>를 켜고 계기판의 <b>좌 사각지대 경고등</b>이 꺼졌을 때 본선으로 부드럽게 합류하세요.',
      '<strong>③ 출구 탈출:</strong> 본선 주행 후 앞쪽 <b>IC 출구</b>에 맞춰 <b>우깜빡이(C)</b> 켜고 안전하게 빠져나가면 완료!'
    ],
    missions: [
      { id: 'accel', text: '가속차로에서 70 km/h 이상 가속 (3~5단 변속)' },
      { id: 'merge', text: '좌깜빡이(Z) 켜고 사각지대 확인 후 본선 합류' },
      { id: 'exit', text: '우깜빡이(C) 켜고 IC 출구 GOAL 통과' }
    ],
    highway: true,
    roads: [
      // 8-lane highway (4 westbound y: 120..380, 4 eastbound y: 380..640, lane height 65px)
      { x: 40, y: 120, w: 3120, h: 520, dir: 'h', lanes: 8, isHighway: true },
      // Acceleration lane & on-ramp (south side)
      { x: 60, y: 640, w: 1250, h: 170, dir: 'ramp', lanes: 1 },
      // Exit ramp (east side)
      { x: 2420, y: 640, w: 720, h: 160, dir: 'ramp', lanes: 1 }
    ],
    walls: [
      { x: 40, y: 60, w: 3120, h: 60, label: '고속도로 가드레일' },
      { x: 1310, y: 640, w: 1110, h: 180, label: '가드레일 / 방음벽' },
      { x: 40, y: 810, w: 3120, h: 60, label: '외곽 가드레일' }
    ],
    aiCars: [
      // Fast highway eastbound traffic
      { x: 620, y: 605, angle: 0, speed: 215, loop: { minX: 60, maxX: 3120 }, color: '#e2e8f0' },
      { x: 1450, y: 605, angle: 0, speed: 215, loop: { minX: 60, maxX: 3120 }, color: '#94a3b8' },
      { x: 2200, y: 605, angle: 0, speed: 215, loop: { minX: 60, maxX: 3120 }, color: '#cbd5e1' },
      { x: 350, y: 540, angle: 0, speed: 240, loop: { minX: 60, maxX: 3120 }, color: '#f8fafc' },
      { x: 1650, y: 540, angle: 0, speed: 240, loop: { minX: 60, maxX: 3120 }, color: '#fbbf24' },
      { x: 980, y: 475, angle: 0, speed: 265, loop: { minX: 60, maxX: 3120 }, color: '#38bdf8' },
      { x: 2450, y: 475, angle: 0, speed: 265, loop: { minX: 60, maxX: 3120 }, color: '#f1f5f9' },
      // Westbound highway traffic
      { x: 2600, y: 280, angle: Math.PI, speed: 250, loop: { minX: 60, maxX: 3120 }, color: '#cbd5e1' },
      { x: 1200, y: 215, angle: Math.PI, speed: 260, loop: { minX: 60, maxX: 3120 }, color: '#94a3b8' }
    ],
    goal: { x: 2920, y: 665, w: 140, h: 110, label: 'IC 출구 GOAL' }
  }
];
