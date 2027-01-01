// 1종 수동 포터2 장롱면허 탈출 시뮬레이터 — Main Engine
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const audio = new window.PorterAudio();
  const fpvRenderer = new window.PorterFirstPersonRenderer();

  // DOM refs
  const stageButtonsEl = document.getElementById('stage-buttons');
  const missionListEl = document.getElementById('mission-list');
  const coachBanner = document.getElementById('coach-banner');
  const coachIcon = document.getElementById('coach-icon');
  const coachTitle = document.getElementById('coach-title');
  const coachDesc = document.getElementById('coach-desc');
  const hudRpm = document.getElementById('hud-rpm');
  const barRpm = document.getElementById('bar-rpm');
  const hudEngineState = document.getElementById('hud-engine-state');
  const hudSpeed = document.getElementById('hud-speed');
  const barSpeed = document.getElementById('bar-speed');
  const hudLimit = document.getElementById('hud-limit');
  const hudScore = document.getElementById('hud-score');
  const hudCleared = document.getElementById('hud-cleared');
  const gearHint = document.getElementById('gear-hint');
  const stallOverlay = document.getElementById('stall-overlay');
  const stallReason = document.getElementById('stall-reason');
  const sensorHud = document.getElementById('sensor-hud');
  const sensorDist = document.getElementById('sensor-dist');
  const bsmLeft = document.getElementById('bsm-left');
  const bsmRight = document.getElementById('bsm-right');

  const eventDialog = document.getElementById('event-dialog');
  const dialogBadge = document.getElementById('dialog-badge');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogBody = document.getElementById('dialog-body');
  const dialogPrimaryBtn = document.getElementById('dialog-primary-btn');
  const dialogSecondaryBtn = document.getElementById('dialog-secondary-btn');
  const helpDialog = document.getElementById('help-dialog');

  const toggleManual = document.getElementById('toggle-manual');
  const manualModeLabel = document.getElementById('manual-mode-label');
  const btnViewMode = document.getElementById('btn-view-mode');

  // Constants
  const PX_PER_METER = 18;
  const KMH_TO_PX = (1000 / 3600) * PX_PER_METER; // 1 km/h = 5 px/s
  const GEAR_MAX_KMH = { '-1': 25, 0: 0, 1: 28, 2: 50, 3: 75, 4: 100, 5: 125 };
  const GEAR_ACCEL = { '-1': 15, 0: 0, 1: 22, 2: 18, 3: 15, 4: 12, 5: 9 };

  // State
  let currentStageIndex = 0;
  let clearedStages = new Set();
  let manualMode = true;
  let viewMode = 'fpv'; // 'fpv' (1인칭 운전석) | 'top' (탑뷰)
  let bsmLeftAlert = false;
  let bsmRightAlert = false;
  let paused = true;
  let dialogAction = 'briefing'; // 'briefing' | 'crash' | 'clear'
  let score = 100;
  let simTime = 0;
  let lastFrame = performance.now();
  let blinkPhase = false;
  let lastBlinkTick = 0;

  const keys = {};
  const touchPedals = { clutch: false, brake: false, gas: false };

  let stage = null;
  let car = null;
  let aiCars = [];
  let peds = [];
  let tlStates = {};
  let missionDone = {};
  let stageFlags = {};
  let camera = { x: 0, y: 0 };

  function makeCar(spawn) {
    return {
      x: spawn.x,
      y: spawn.y,
      angle: spawn.angle,
      speedKmh: 0,
      steer: 0,
      gear: manualMode ? 0 : 1,
      rpm: 800,
      clutch: 0,
      brake: 0,
      gas: 0,
      handbrake: false,
      stalled: false,
      leftSig: false,
      rightSig: false,
      hazard: false,
      length: 84,
      width: 32
    };
  }

  // Build stage selector buttons
  function renderStageButtons() {
    stageButtonsEl.innerHTML = '';
    window.SCENARIOS.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-btn' + (idx === currentStageIndex ? ' active' : '') + (clearedStages.has(sc.id) ? ' cleared' : '');
      btn.textContent = sc.shortName;
      btn.addEventListener('click', () => loadStage(idx, false));
      stageButtonsEl.appendChild(btn);
    });
    hudCleared.innerHTML = `완료 <strong>${clearedStages.size}/${window.SCENARIOS.length}</strong>`;
  }

  function renderMissions() {
    missionListEl.innerHTML = '';
    stage.missions.forEach((m) => {
      const li = document.createElement('li');
      li.className = missionDone[m.id] ? 'done' : '';
      li.textContent = (missionDone[m.id] ? '✅ ' : '⬜ ') + m.text;
      missionListEl.appendChild(li);
    });
  }

  function setCoach(type, icon, title, desc) {
    // Silent in autonomous exam mode (no live spoilers/hints)
    coachBanner.classList.add('hidden');
  }

  function loadStage(idx, showBriefing = true) {
    currentStageIndex = idx;
    stage = window.SCENARIOS[idx];
    car = makeCar(stage.spawn);
    score = 100;
    simTime = 0;
    missionDone = {};
    stageFlags = {
      stoppedAtTL1: false,
      stopTimer1: 0,
      yieldedRoundabout: false,
      enteredRoundabout: false,
      passedRamp: false,
      usedReverse: false,
      usedPocket: false,
      oncomingPassed: false,
      busViolated: false,
      laneChangedOk: false,
      accelReached: false,
      mergedHighway: false,
      lastViolationTime: -10
    };

    // Clone AI & pedestrians
    aiCars = (stage.aiCars || []).map((a) => ({
      ...a,
      curSpeed: a.speed || 0,
      orbit: a.orbit ? { ...a.orbit } : null
    }));
    peds = (stage.pedestrians || []).map((p) => ({
      ...p,
      active: !p.triggerX
    }));

    tlStates = {};
    (stage.trafficLights || []).forEach((tl) => {
      tlStates[tl.id] = { idx: 0, timer: 0, state: tl.cycle[0].state, ped: tl.cycle[0].ped };
    });

    camera.x = car.x;
    camera.y = car.y;

    hudLimit.textContent = `제한 ${stage.speedLimit} km/h`;
    hudScore.innerHTML = `안전점수 <strong>${score}</strong>`;
    stallOverlay.classList.add('hidden');
    sensorHud.classList.toggle('hidden', !(stage.id === 'parking' || stage.id === 'alley'));

    renderStageButtons();
    renderMissions();
    updateShifterUI();
    updateSignalButtons();

    setCoach('info', '🚚', stage.title, manualMode ? 'Shift(클러치) 밟고 1단(1) 변속 후 출발하세요.' : '자동 보조 모드: W(액셀) / S(브레이크) / A·D(조향)');

    if (showBriefing) {
      openBriefingDialog();
    } else {
      paused = false;
    }
  }

  function openBriefingDialog() {
    paused = true;
    dialogAction = 'briefing';
    dialogBadge.className = 'dialog-badge';
    dialogBadge.textContent = '코스 브리핑';
    dialogTitle.textContent = stage.title;
    dialogBody.innerHTML = `
      <ul>${stage.briefing.map((b) => `<li>${b}</li>`).join('')}</ul>
      <p style="color:#93c5fd;margin-top:6px;">💡 조작: <strong>W/S</strong> 가속·브레이크 · <strong>A/D</strong> 핸들 · <strong>Shift+1~5/R</strong> 기어 · <strong>Z/C/X</strong> 깜빡이·비상등</p>
    `;
    dialogPrimaryBtn.textContent = '출발하기';
    dialogSecondaryBtn.classList.add('hidden');
    if (!eventDialog.open) eventDialog.showModal();
  }

  function triggerFail(title, reason, lawTip) {
    if (paused) return;
    paused = true;
    audio.crash();
    dialogAction = 'crash';
    dialogBadge.className = 'dialog-badge danger';
    dialogBadge.textContent = '사고 / 법규 위반';
    dialogTitle.textContent = title;
    dialogBody.innerHTML = `
      <p>${reason}</p>
      <div class="help-tip"><strong>📌 실제 도로 생존 법칙:</strong> ${lawTip}</div>
    `;
    dialogPrimaryBtn.textContent = '이 코스 다시 도전 (R)';
    dialogSecondaryBtn.classList.add('hidden');
    if (!eventDialog.open) eventDialog.showModal();
  }

  function triggerClear() {
    if (paused) return;
    paused = true;
    audio.clear();
    clearedStages.add(stage.id);
    renderStageButtons();
    dialogAction = 'clear';
    dialogBadge.className = 'dialog-badge ok';
    dialogBadge.textContent = '코스 클리어!';
    dialogTitle.textContent = `🎉 ${stage.shortName} 통과!`;
    const hasNext = currentStageIndex < window.SCENARIOS.length - 1;
    dialogBody.innerHTML = `
      <p>안전 점수 <strong>${score}점</strong>으로 <strong>${stage.title}</strong>를 안전하게 완주했습니다!</p>
      <p>실제 도로에서도 지금처럼 <strong>속도 줄이기 → 깜빡이 → 눈으로 확인</strong> 순서만 지키면 절대 사고 나지 않습니다.</p>
    `;
    dialogPrimaryBtn.textContent = '다시 연습하기';
    if (hasNext) {
      dialogSecondaryBtn.textContent = '다음 코스 →';
      dialogSecondaryBtn.classList.remove('hidden');
    } else {
      dialogSecondaryBtn.classList.add('hidden');
    }
    if (!eventDialog.open) eventDialog.showModal();
  }

  function deductScore(points, title, msg) {
    if (simTime - stageFlags.lastViolationTime < 2.2) return;
    stageFlags.lastViolationTime = simTime;
    score = Math.max(0, score - points);
    hudScore.innerHTML = `안전점수 <strong>${score}</strong>`;
    setCoach('warn', '⚠️', title, msg);
  }

  // Native <dialog> close handling (reset returnValue per Modern Web Guidance)
  eventDialog.addEventListener('close', () => {
    const val = eventDialog.returnValue;
    eventDialog.returnValue = '';
    if (dialogAction === 'crash') {
      loadStage(currentStageIndex, false);
    } else if (dialogAction === 'clear') {
      if (val === 'secondary' && currentStageIndex < window.SCENARIOS.length - 1) {
        loadStage(currentStageIndex + 1, false);
      } else {
        loadStage(currentStageIndex, false);
      }
    } else {
      paused = false;
      audio.startEngine();
    }
  });

  helpDialog.addEventListener('close', () => {
    helpDialog.returnValue = '';
  });

  // Shifter & Manual Gear Logic
  function shiftGear(targetGear) {
    if (!car || car.stalled) return;
    if (targetGear < -1 || targetGear > 5) return;
    if (manualMode) {
      const clutchDown = keys['ShiftLeft'] || keys['ShiftRight'] || touchPedals.clutch;
      if (!clutchDown && Math.abs(car.speedKmh) > 3 && targetGear !== 0) {
        setCoach('warn', '🦶', '클러치(Shift)를 밟고 변속하세요!', '주행 중 기어를 바꿀 때는 왼발 클러치(Shift)를 밟아야 기어가 부드럽게 들어갑니다.');
        return;
      }
      if (targetGear === -1 && car.speedKmh > 4) {
        setCoach('danger', '🛑', '주행 중 후진(R) 불가!', '완전히 정차(속도 0)한 뒤 후진 기어를 넣으세요.');
        return;
      }
    }
    car.gear = targetGear;
    audio.shiftClick();
    updateShifterUI();
  }

  function updateShifterUI() {
    document.querySelectorAll('.gear-btn').forEach((btn) => {
      const g = Number(btn.dataset.gear);
      btn.classList.toggle('active', car && g === car.gear);
    });
    if (!car) return;
    if (!manualMode) {
      gearHint.textContent = '초보 자동 보조 중 (R=후진, W=전진)';
    } else if (car.gear === 0) {
      gearHint.textContent = '중립(N) — Shift 밟고 1단(1) 넣기';
    } else if (car.gear === -1) {
      gearHint.textContent = '후진(R) — 천천히 반클러치 후진';
    } else {
      gearHint.textContent = `${car.gear}단 주행 중 (최적 ~${GEAR_MAX_KMH[car.gear]} km/h)`;
    }
  }

  function updateSignalButtons() {
    if (!car) return;
    document.getElementById('btn-left-sig').classList.toggle('active', car.leftSig);
    document.getElementById('btn-right-sig').classList.toggle('active', car.rightSig);
    document.getElementById('btn-hazard').classList.toggle('active', car.hazard);
    document.getElementById('btn-handbrake').classList.toggle('brake-on', car.handbrake);
  }

  function igniteEngine() {
    if (!car) return;
    car.stalled = false;
    car.rpm = 850;
    car.gear = manualMode ? 0 : 1;
    stallOverlay.classList.add('hidden');
    audio.ignite();
    updateShifterUI();
    setCoach('ok', '🔑', '재시동 완료!', '당황하지 마세요! 1단 넣고 천천히 출발하면 됩니다.');
  }

  function stallEngine(reason) {
    if (car.stalled) return;
    car.stalled = true;
    car.speedKmh = 0;
    car.rpm = 0;
    audio.stall();
    stallReason.textContent = reason;
    stallOverlay.classList.remove('hidden');
  }

  // Physics & Simulation Update
  function updateTrafficLights(dt) {
    (stage.trafficLights || []).forEach((tl) => {
      const st = tlStates[tl.id];
      st.timer += dt;
      const cur = tl.cycle[st.idx];
      if (st.timer >= cur.duration) {
        st.timer = 0;
        st.idx = (st.idx + 1) % tl.cycle.length;
        st.state = tl.cycle[st.idx].state;
        st.ped = tl.cycle[st.idx].ped;
      }
    });
  }

  function updateAI(dt) {
    aiCars.forEach((ai) => {
      if (ai.orbit) {
        ai.orbit.angle += ai.orbit.angularSpeed * dt;
        ai.x = ai.orbit.cx + Math.cos(ai.orbit.angle) * ai.orbit.r;
        ai.y = ai.orbit.cy + Math.sin(ai.orbit.angle) * ai.orbit.r;
        ai.angle = ai.orbit.angle - Math.PI / 2;
        return;
      }

      let targetSpeed = ai.speed;

      // Stop at traffic light if RED
      if (ai.tlStop) {
        const st = tlStates[ai.tlStop.tlId];
        if (st && st.state !== 'GREEN') {
          const dist = Math.abs(ai.x - ai.tlStop.x);
          const approaching = (Math.cos(ai.angle) > 0 && ai.x < ai.tlStop.x) || (Math.cos(ai.angle) < 0 && ai.x > ai.tlStop.x);
          if (approaching && dist < 85) targetSpeed = 0;
        }
      }

      // Oncoming car in alley yields politely if player is dead ahead & stopped
      if (ai.oncoming) {
        if (ai.x <= ai.stopAtX) {
          targetSpeed = 0;
        } else {
          const dx = ai.x - car.x;
          const dy = Math.abs(ai.y - car.y);
          if (dx > 0 && dx < 125 && dy < 42) {
            targetSpeed = 0;
          }
        }
      }

      ai.curSpeed += (targetSpeed - ai.curSpeed) * Math.min(1, dt * 6);
      ai.x += Math.cos(ai.angle) * ai.curSpeed * dt;
      ai.y += Math.sin(ai.angle) * ai.curSpeed * dt;

      if (ai.loop) {
        if (Math.cos(ai.angle) > 0 && ai.x > ai.loop.maxX) ai.x = ai.loop.minX;
        if (Math.cos(ai.angle) < 0 && ai.x < ai.loop.minX) ai.x = ai.loop.maxX;
      }
    });

    // Pedestrians
    peds.forEach((p) => {
      if (p.triggerX && car.x > p.triggerX) p.active = true;
      if (p.tlId) {
        const st = tlStates[p.tlId];
        if (st && st.ped === 'GREEN') {
          p.y += p.dir * p.speed * dt;
          if (p.y > p.endY) p.dir = -1;
          if (p.y < p.startY) p.dir = 1;
        } else {
          // Move back to curb
          if (p.y > p.startY + 4 && p.y < p.endY - 4) {
            p.y += p.dir * p.speed * 1.4 * dt;
          }
        }
      } else if (p.active) {
        p.y += p.dir * p.speed * dt;
        if (p.y > p.endY) p.dir = -1;
        if (p.y < p.startY) p.dir = 1;
      }
    });
  }

  function updateCar(dt) {
    const gasIn = (keys['KeyW'] || keys['ArrowUp'] || touchPedals.gas) ? 1 : 0;
    const brakeIn = (keys['KeyS'] || keys['ArrowDown'] || touchPedals.brake) ? 1 : 0;
    const clutchIn = (keys['ShiftLeft'] || keys['ShiftRight'] || touchPedals.clutch) ? 1 : 0;
    const steerLeft = (keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0;
    const steerRight = (keys['KeyD'] || keys['ArrowRight']) ? 1 : 0;

    car.gas = gasIn;
    car.brake = brakeIn;
    car.clutch = manualMode ? clutchIn : 0;

    if (car.stalled) {
      car.speedKmh *= Math.max(0, 1 - dt * 5);
      audio.updateEngine(0, true);
      return;
    }

    // Auto-assist gear selection
    if (!manualMode) {
      if (car.gear !== -1) {
        const s = Math.max(0, car.speedKmh);
        car.gear = s < 22 ? 1 : s < 42 ? 2 : s < 65 ? 3 : s < 88 ? 4 : 5;
        updateShifterUI();
      }
    }

    const dir = car.gear === -1 ? -1 : 1;
    const maxKmh = GEAR_MAX_KMH[car.gear] || 0;
    const accelRate = GEAR_ACCEL[car.gear] || 0;

    // Stall check in manual mode
    if (manualMode && car.gear !== 0 && !clutchIn) {
      // Starting in too high gear (3~5) from standstill
      if (car.gear >= 3 && Math.abs(car.speedKmh) < 6 && gasIn > 0) {
        stallEngine(`${car.gear}단에서 바로 출발하려다 시동이 꺼졌습니다! 출발은 반드시 1단(1)에서 하세요.`);
        return;
      }
      // Braking to a full stop without clutch in gear
      if (brakeIn > 0 && Math.abs(car.speedKmh) < 2.2 && Math.abs(car.speedKmh) > 0.15) {
        stallEngine('정차할 때 클러치(Shift)를 밟지 않아 시동이 꺼졌습니다! 멈출 때는 브레이크 + 클러치(Shift)를 함께 밟으세요.');
        return;
      }
    }

    if (car.handbrake) {
      car.speedKmh *= Math.max(0, 1 - dt * 9);
      if (Math.abs(car.speedKmh) < 0.4) car.speedKmh = 0;
      if (manualMode && gasIn > 0 && car.gear !== 0 && !clutchIn) {
        setCoach('warn', '🅿️', '사이드브레이크가 채워져 있습니다!', 'Space 키를 눌러 사이드브레이크를 풀고 출발하세요.');
      }
    } else {
      // Acceleration when clutch released & gear engaged
      if (car.gear !== 0 && (!manualMode || !clutchIn)) {
        if (gasIn > 0) {
          if (car.gear === -1) {
            car.speedKmh = Math.max(-maxKmh, car.speedKmh - accelRate * dt);
          } else {
            car.speedKmh = Math.min(maxKmh, car.speedKmh + accelRate * dt);
          }
        } else {
          // Gentle diesel creep in 1st or R, mild engine braking otherwise
          if ((car.gear === 1 || car.gear === -1) && brakeIn === 0 && Math.abs(car.speedKmh) < 6) {
            car.speedKmh += dir * 4.5 * dt;
          } else {
            car.speedKmh *= Math.max(0, 1 - dt * 0.85);
          }
        }
      } else {
        // Coasting in neutral or clutch pressed
        car.speedKmh *= Math.max(0, 1 - dt * 0.45);
      }

      // Braking
      if (brakeIn > 0) {
        const brakeForce = 46 * dt;
        if (Math.abs(car.speedKmh) <= brakeForce) {
          car.speedKmh = 0;
        } else {
          car.speedKmh -= Math.sign(car.speedKmh) * brakeForce;
        }
      }
    }

    // RPM calculation
    if (car.gear === 0 || (manualMode && clutchIn)) {
      const targetRpm = 800 + gasIn * 2400;
      car.rpm += (targetRpm - car.rpm) * Math.min(1, dt * 8);
    } else {
      const ratio = Math.abs(car.speedKmh) / Math.max(1, maxKmh);
      const targetRpm = Math.min(4400, 820 + ratio * 3000 + gasIn * 380);
      car.rpm += (targetRpm - car.rpm) * Math.min(1, dt * 10);
    }
    audio.updateEngine(car.rpm, false);

    // Steering (bicycle model)
    const targetSteer = (steerRight - steerLeft) * 0.52;
    car.steer += (targetSteer - car.steer) * Math.min(1, dt * 11);

    const speedPx = car.speedKmh * KMH_TO_PX;
    if (Math.abs(speedPx) > 0.5) {
      const wheelbase = 52;
      const angularVel = (speedPx / wheelbase) * Math.tan(car.steer);
      car.angle += angularVel * dt;
    }

    car.x += Math.cos(car.angle) * speedPx * dt;
    car.y += Math.sin(car.angle) * speedPx * dt;

    // Keep inside world bounds
    car.x = Math.max(30, Math.min(stage.world.w - 30, car.x));
    car.y = Math.max(30, Math.min(stage.world.h - 30, car.y));
  }

  // Geometry helpers (OBB vs AABB/Circle)
  function getCarCorners(c) {
    const hw = (c.length || 80) / 2 - 4;
    const hh = (c.width || 30) / 2 - 3;
    const cos = Math.cos(c.angle);
    const sin = Math.sin(c.angle);
    return [
      { x: c.x + hw * cos - hh * sin, y: c.y + hw * sin + hh * cos },
      { x: c.x + hw * cos + hh * sin, y: c.y + hw * sin - hh * cos },
      { x: c.x - hw * cos + hh * sin, y: c.y - hw * sin - hh * cos },
      { x: c.x - hw * cos - hh * sin, y: c.y - hw * sin + hh * cos }
    ];
  }

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function distToRect(px, py, r) {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
    const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  }

  function checkCollisionsAndRules(dt, nowMs) {
    const corners = getCarCorners(car);
    let minObstaclePx = 999;

    // 1. Walls
    for (const w of (stage.walls || [])) {
      for (const pt of corners) {
        const d = distToRect(pt.x, pt.y, w);
        if (d < minObstaclePx) minObstaclePx = d;
        if (pointInRect(pt.x, pt.y, w)) {
          triggerFail(
            `💥 ${w.label || '벽면'} 접촉 사고!`,
            '차체 앞모서리나 뒷바퀴 안쪽(내륜차)이 벽/기둥에 닿았습니다.',
            '포터2는 차체가 길어 좁은 커브에서 바깥쪽으로 크게 돌아야 합니다. 1단 저속으로 천천히 회전하세요.'
          );
          return;
        }
      }
    }

    // 2. Roundabout central island & outer boundary
    if (stage.roundabout) {
      const rb = stage.roundabout;
      const distCenter = Math.hypot(car.x - rb.cx, car.y - rb.cy);
      if (distCenter < rb.innerR + 14) {
        triggerFail(
          '💥 회전교차로 중앙 교통섬 충돌!',
          '회전교차로 중앙 화단(교통섬)에 부딪혔습니다.',
          '회전교차로는 30km/h 이하 저속으로 반시계 방향으로 크게 돌아야 합니다.'
        );
        return;
      }
    }

    // 3. Parked cars
    for (const pc of (stage.parkedCars || [])) {
      const d = Math.hypot(car.x - pc.x, car.y - pc.y) - 42;
      if (d < minObstaclePx) minObstaclePx = Math.max(0, d);
      if (Math.hypot(car.x - pc.x, car.y - pc.y) < 42) {
        triggerFail(
          '💥 주차된 차량 접촉 사고!',
          '좁은 공간에서 옆에 주차된 차량과 접촉했습니다.',
          '좁은 주차장·골목길에서는 10km/h 이하로 서행하며 주차 센서(삐-삐-삐) 소리가 빨라지면 즉시 멈추고 핸들을 반대로 수정하세요.'
        );
        return;
      }
    }

    // 4. Moving AI cars + BSM detection
    let bsmL = false;
    let bsmR = false;
    for (const ai of aiCars) {
      const hitDist = ai.isBus ? 54 : 42;
      const dist = Math.hypot(car.x - ai.x, car.y - ai.y);
      if (dist < hitDist) {
        triggerFail(
          '💥 다른 차량과 충돌!',
          stage.id === 'roundabout'
            ? '회전교차로 안에서 돌고 있는 우선 차량과 충돌했습니다.'
            : stage.id === 'highway'
              ? '고속도로 본선 차량과 속도를 맞추지 못해 충돌했습니다.'
              : '주변 차량의 진로를 확인하지 못해 충돌했습니다.',
          stage.id === 'roundabout'
            ? '회전교차로는 이미 안에서 돌고 있는 차가 무조건 우선입니다. 양보선에서 멈추고 차가 지나간 뒤 들어가세요.'
            : '차선 변경·합류 전에는 반드시 깜빡이(3초 전) + 사이드미러·사각지대 경고등을 확인하세요.'
        );
        return;
      }
      // BSM check (cars beside/slightly behind)
      const relX = (ai.x - car.x) * Math.cos(car.angle) + (ai.y - car.y) * Math.sin(car.angle);
      const relY = -(ai.x - car.x) * Math.sin(car.angle) + (ai.y - car.y) * Math.cos(car.angle);
      if (relX > -170 && relX < 75 && Math.abs(relY) > 25 && Math.abs(relY) < 115) {
        if (relY < 0) bsmL = true;
        else bsmR = true;
      }
    }
    bsmLeftAlert = bsmL;
    bsmRightAlert = bsmR;
    bsmLeft.classList.toggle('alert', bsmL);
    bsmRight.classList.toggle('alert', bsmR);

    // 5. Pedestrians
    for (const p of peds) {
      if (Math.hypot(car.x - p.x, car.y - p.y) < 34) {
        triggerFail(
          '🚨 보행자 접촉 사고 (중과실)!',
          '횡단보도 또는 골목길 보행자와 부딪혔습니다.',
          '횡단보도에 보행자가 건너고 있거나 건너려 할 때는 신호와 관계없이 무조건 일시정지해야 합니다.'
        );
        return;
      }
    }

    // Parking sensor update
    if (!sensorHud.classList.contains('hidden')) {
      const meters = minObstaclePx / PX_PER_METER;
      sensorDist.textContent = meters < 6 ? `${meters.toFixed(1)} m` : '안전';
      const bars = [1, 2, 3, 4].map((i) => document.getElementById(`sbar-${i}`));
      bars.forEach((b) => (b.className = 'sbar'));
      if (meters < 2.6) {
        bars[0].classList.add('green');
        if (meters < 1.8) bars[1].classList.add('yellow');
        if (meters < 1.1) bars[2].classList.add('yellow');
        if (meters < 0.65) bars[3].classList.add('red');
        audio.parkingBeep(meters, nowMs);
      }
    }

    // Stage-specific Korean traffic rules & missions
    evaluateStageLogic(dt);
  }

  function completeMission(id) {
    if (!missionDone[id]) {
      missionDone[id] = true;
      renderMissions();
    }
  }

  function evaluateStageLogic(dt) {
    const g = stage.goal;

    if (stage.id === 'intersection') {
      const tl1 = tlStates['tl1'];
      const tl2 = tlStates['tl2'];

      // Check stop before TL1 when RED
      if (car.x < 620 && car.y > 640 && car.y < 760) {
        if (tl1.state === 'RED') {
          if (Math.abs(car.speedKmh) < 1.5) {
            stageFlags.stopTimer1 += dt;
            if (stageFlags.stopTimer1 > 0.4) {
              stageFlags.stoppedAtTL1 = true;
              completeMission('stop1');
              setCoach('ok', '✅', '일시정지 완료! 이제 우측 횡단보도 확인', '우측 보행자가 지나갔으면 우깜빡이(C) 켜고 천천히 우회전하세요.');
            }
          } else if (!stageFlags.stoppedAtTL1) {
            setCoach('danger', '🛑', '전방 적색불! 정지선 앞에 멈추세요', '적색불 우회전은 무조건 바퀴가 완전히 멈출 때까지 일시정지해야 합니다.');
          }
        } else {
          stageFlags.stoppedAtTL1 = true;
          completeMission('stop1');
          setCoach('ok', '🟢', '녹색불입니다! 우깜빡이(C) 켜고 우회전', '우측 횡단보도 보행자만 주의하며 우회전하세요.');
        }
      }

      // Passed TL1 right turn
      if (car.x > 660 && car.y > 460 && car.y < 640) {
        if (!stageFlags.stoppedAtTL1 && tl1.state === 'RED') {
          triggerFail(
            '🚨 적색불 우회전 일시정지 위반!',
            '전방 차량 신호등이 빨간불인데 정지선 앞에서 멈추지 않고 바로 우회전했습니다.',
            '전방 적색불에서 우회전할 때는 반드시 바퀴가 완전히 멈출 때까지 일시정지한 뒤, 횡단보도 보행자를 확인하고 진행해야 합니다.'
          );
          return;
        }
        completeMission('right1');
      }

      // Check unprotected left violation at TL2
      if (car.x > 1325 && car.x < 1520 && car.y < 520 && car.y > 380) {
        if (tl2.state === 'RED') {
          triggerFail(
            '🚨 비보호 좌회전 신호위반!',
            '전방 신호가 빨간불일 때 비보호 좌회전을 했습니다.',
            '비보호 좌회전은 오직 [녹색불]일 때 맞은편 직진차가 없을 때만 가능합니다. 빨간불에 가면 신호위반!'
          );
          return;
        }
        completeMission('unprotected');
      }
    }

    if (stage.id === 'roundabout') {
      const rb = stage.roundabout;
      const dist = Math.hypot(car.x - rb.cx, car.y - rb.cy);
      if (car.y > 700 && car.y < 820) {
        if (Math.abs(car.speedKmh) < 12) {
          stageFlags.yieldedRoundabout = true;
          completeMission('yield');
        }
        setCoach('info', '🔄', '회전교차로 양보선 — 왼쪽에서 오는 차 확인!', '회전 중인 차가 지나가면 좌깜빡이(Z) 켜고 반시계 방향(오른쪽)으로 진입하세요.');
      }
      if (dist < rb.outerR && dist > rb.innerR) {
        if (!stageFlags.enteredRoundabout) {
          stageFlags.enteredRoundabout = true;
          completeMission('enter');
        }
        if (car.x < rb.cx && car.y < rb.cy + 40) {
          setCoach('ok', '➡️', '서쪽 출구 직전! 우깜빡이(C) 켜고 나가세요', '회전교차로에서 빠져나갈 때는 우측 깜빡이(C)를 켜는 게 정석입니다.');
          if (car.rightSig) completeMission('exitSig');
        }
      }
    }

    if (stage.id === 'parking') {
      if (car.x > 740) {
        stageFlags.passedRamp = true;
        completeMission('ramp');
        setCoach('info', '🅿️', '목표 주차칸 도착! 후진(R)으로 후면주차하세요', '주차칸을 지나쳐 멈춘 뒤 Shift+R로 후진 기어를 넣고 센서를 보며 천천히 넣으세요.');
      }
      if (car.gear === -1 && car.x > 740) {
        completeMission('reverse');
      }
      if (pointInRect(car.x, car.y, g) && Math.abs(car.speedKmh) < 0.8) {
        completeMission('parked');
        triggerClear();
        return;
      }
    }

    if (stage.id === 'alley') {
      if (pointInRect(car.x, car.y, stage.pocketZone)) {
        stageFlags.usedPocket = true;
        completeMission('pocket');
        setCoach('ok', '👍', '대피 공간 양보 성공!', '마주오는 차가 지나간 뒤 천천히 출발하세요. 앞쪽 코너 보행자 주의!');
      } else if (car.x < 720 && aiCars[0] && aiCars[0].x > car.x) {
        setCoach('warn', '🚗', '앞에서 차가 마주 옵니다!', '오른쪽 노란 [대피 공간]으로 살짝 비켜 비상등(X) 켜고 양보하세요.');
      }
      if (car.x > 1380) {
        completeMission('pedAvoid');
      }
    }

    if (stage.id === 'seoul') {
      // Bus-only lane check
      if (pointInRect(car.x, car.y, stage.busLane)) {
        triggerFail(
          '🚨 중앙 버스전용차로 침범 (과태료 5만원)!',
          '파란색 실선(버스전용차로)에 포터가 진입했습니다.',
          '서울 시내 파란 실선 차로는 버스 전용입니다. 일반 승용차·화물차는 절대 진입하면 안 됩니다.'
        );
        return;
      }
      if (car.x > 900) completeMission('nobus');
      if (car.y > 655 && car.x < 1200) {
        completeMission('lanechange');
      }
      // Solid line violation near intersection
      if (pointInRect(car.x, car.y, stage.solidLineZone) && Math.abs(car.steer) > 0.22) {
        triggerFail(
          '🚨 백색 실선 진로변경 위반!',
          '교차로 직전 흰색 실선 구간에서 차선을 변경했습니다.',
          '교차로 앞 흰색 실선은 진로변경 금지 구간입니다. 점선 구간에서 미리 깜빡이를 켜고 차선을 바꾸거나, 놓쳤다면 직진해서 돌아가야 합니다.'
        );
        return;
      }
      const tl = tlStates['tl_seoul'];
      if (car.x > 1375 && car.x < 1560 && tl.state === 'RED') {
        triggerFail(
          '🚨 서울 대형 교차로 신호위반!',
          '적색 신호에 교차로 정지선을 넘어 진입했습니다.',
          '큰 교차로일수록 황색불이 켜지면 무리하게 밟지 말고 정지선 앞에 서는 것이 안전합니다.'
        );
        return;
      }
      if (car.x > 1640) completeMission('signal');
    }

    if (stage.id === 'highway') {
      if (car.speedKmh >= 68) {
        stageFlags.accelReached = true;
        completeMission('accel');
      }
      if (car.y > 635 && car.x < 1250) {
        setCoach(
          car.speedKmh >= 68 ? 'ok' : 'warn',
          '🛣️',
          car.speedKmh >= 68 ? '속도 충분! 좌깜빡이(Z) + 좌 사각지대 확인 후 합류!' : `가속차로입니다! 70km/h 이상 가속하세요 (현재 ${Math.round(car.speedKmh)}km/h)`,
          '고속도로 합류는 멈추지 말고 3→4→5단으로 속도를 맞춰 부드럽게 들어가는 게 핵심입니다.'
        );
      }
      if (car.y < 630 && car.x > 400 && car.x < 2450) {
        if (!stageFlags.mergedHighway) {
          stageFlags.mergedHighway = true;
          completeMission('merge');
          if (!car.leftSig) {
            deductScore(10, '합류 시 좌깜빡이(Z) 미점등 (-10점)', '고속도로 합류할 때는 반드시 좌깜빡이를 켜서 본선 차에 알려야 합니다.');
          }
        }
        if (car.x > 2000) {
          setCoach('ok', '➡️', '앞쪽 IC 출구입니다! 우깜빡이(C) 켜고 나가세요', '오른쪽 IC 출구 램프로 부드럽게 감속하며 빠져나가세요.');
        }
      }
      if (car.x > 2450 && car.y > 640 && car.rightSig) {
        completeMission('exit');
      }
    }

    // Standard Goal Check
    if (!g.isParking && pointInRect(car.x, car.y, g)) {
      completeMission('goal');
      completeMission('exit');
      triggerClear();
    }
  }

  // Rendering
  function drawRoad(r) {
    ctx.save();
    ctx.fillStyle = r.dir === 'lot' ? '#252e3a' : '#2b3440';
    ctx.fillRect(r.x, r.y, r.w, r.h);

    if (r.dir === 'lot') {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      for (let gx = r.x; gx < r.x + r.w; gx += 60) {
        ctx.beginPath(); ctx.moveTo(gx, r.y); ctx.lineTo(gx, r.y + r.h); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (r.dir === 'ramp') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.moveTo(r.x + 20, r.y + r.h / 2);
      ctx.lineTo(r.x + r.w - 20, r.y + r.h / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }

    // Center yellow double line
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    if (r.dir === 'h') {
      const midY = r.y + r.h / 2;
      ctx.beginPath();
      ctx.moveTo(r.x, midY - 3); ctx.lineTo(r.x + r.w, midY - 3);
      ctx.moveTo(r.x, midY + 3); ctx.lineTo(r.x + r.w, midY + 3);
      ctx.stroke();

      // Lane dashes
      const laneH = r.h / r.lanes;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 16]);
      for (let i = 1; i < r.lanes; i++) {
        if (i === r.lanes / 2) continue;
        const ly = r.y + i * laneH;
        ctx.beginPath(); ctx.moveTo(r.x, ly); ctx.lineTo(r.x + r.w, ly); ctx.stroke();
      }
      ctx.setLineDash([]);

      // Bus-only blue lane
      if (r.busLaneY) {
        ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
        ctx.fillRect(r.x, r.busLaneY, r.w, r.busLaneH);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(r.x, r.busLaneY + r.busLaneH);
        ctx.lineTo(r.x + r.w, r.busLaneY + r.busLaneH);
        ctx.stroke();
        ctx.fillStyle = '#93c5fd';
        ctx.font = 'bold 16px sans-serif';
        for (let bx = r.x + 120; bx < r.x + r.w - 100; bx += 380) {
          ctx.fillText('버스전용 (진입금지)', bx, r.busLaneY + 41);
        }
      }
    } else {
      const midX = r.x + r.w / 2;
      ctx.beginPath();
      ctx.moveTo(midX - 3, r.y); ctx.lineTo(midX - 3, r.y + r.h);
      ctx.moveTo(midX + 3, r.y); ctx.lineTo(midX + 3, r.y + r.h);
      ctx.stroke();

      const laneW = r.w / r.lanes;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 16]);
      for (let i = 1; i < r.lanes; i++) {
        if (i === r.lanes / 2) continue;
        const lx = r.x + i * laneW;
        ctx.beginPath(); ctx.moveTo(lx, r.y); ctx.lineTo(lx, r.y + r.h); ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawRoundabout(rb) {
    ctx.save();
    ctx.fillStyle = '#2b3440';
    ctx.beginPath(); ctx.arc(rb.cx, rb.cy, rb.outerR, 0, Math.PI * 2); ctx.fill();

    // Dashed inner lane circle
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);
    ctx.beginPath(); ctx.arc(rb.cx, rb.cy, (rb.innerR + rb.outerR) / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // Green central island
    ctx.fillStyle = '#14532d';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(rb.cx, rb.cy, rb.innerR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#dcfce7';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('회전차량 우선', rb.cx, rb.cy - 6);
    ctx.fillText('↺ 반시계 방향', rb.cx, rb.cy + 18);

    // Yield line at south entrance
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rb.cx + 5, rb.cy + rb.outerR - 6, 82, 8);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('▼ 양보', rb.cx + 46, rb.cy + rb.outerR + 22);
    ctx.restore();
  }

  function drawTrafficLight(tl) {
    const st = tlStates[tl.id];
    ctx.save();
    // Stop line
    if (tl.stopLine) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(tl.stopLine.x, tl.stopLine.y, tl.stopLine.w, tl.stopLine.h > 30 ? tl.stopLine.h : 7);
    }

    // Traffic light housing
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tl.x - 56, tl.y - 20, 112, 34, 8);
    ctx.fill(); ctx.stroke();

    const bulbs = [
      { cx: tl.x - 36, on: st.state === 'RED', color: '#ef4444' },
      { cx: tl.x - 12, on: st.state === 'YELLOW', color: '#f59e0b' },
      { cx: tl.x + 12, on: false, color: '#22c55e' },
      { cx: tl.x + 36, on: st.state === 'GREEN', color: '#22c55e' }
    ];
    bulbs.forEach((b) => {
      ctx.fillStyle = b.on ? b.color : '#1e293b';
      ctx.beginPath(); ctx.arc(b.cx, tl.y - 3, 9, 0, Math.PI * 2); ctx.fill();
    });

    if (tl.unprotectedLeft) {
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(tl.x - 48, tl.y - 46, 96, 22);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('비보호 좌회전', tl.x, tl.y - 31);
    }
    ctx.restore();
  }

  function drawPorter(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(-c.length / 2 + 4, -c.width / 2 + 4, c.length, c.width, 6);
    ctx.fill();

    // Front wheels (steerable)
    ctx.fillStyle = '#0f172a';
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(c.length / 2 - 14, side * (c.width / 2 + 1));
      ctx.rotate(c.steer);
      ctx.fillRect(-7, -3, 14, 6);
      ctx.restore();
    });

    // Cargo bed (rear 60% of Porter II)
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-c.length / 2, -c.width / 2, c.length * 0.62, c.width, 3);
    ctx.fill(); ctx.stroke();

    // Cargo bed ribs
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    for (let rx = -c.length / 2 + 10; rx < -c.length / 2 + c.length * 0.6; rx += 10) {
      ctx.beginPath(); ctx.moveTo(rx, -c.width / 2 + 3); ctx.lineTo(rx, c.width / 2 - 3); ctx.stroke();
    }

    // Porter II iconic Blue Cab (front 38%)
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(c.length * 0.12, -c.width / 2, c.length * 0.38, c.width, [2, 7, 7, 2]);
    ctx.fill(); ctx.stroke();

    // Windshield
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(c.length * 0.32, -c.width / 2 + 4, 10, c.width - 8);

    // Side mirrors
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(c.length * 0.36, -c.width / 2 - 5, 5, 5);
    ctx.fillRect(c.length * 0.36, c.width / 2, 5, 5);

    // Headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(c.length / 2 - 3, -c.width / 2 + 3, 4, 6);
    ctx.fillRect(c.length / 2 - 3, c.width / 2 - 9, 4, 6);

    // Brake & Reverse lights
    ctx.fillStyle = c.brake > 0 ? '#ff2a2a' : '#7f1d1d';
    ctx.fillRect(-c.length / 2 - 1, -c.width / 2 + 3, 3, 7);
    ctx.fillRect(-c.length / 2 - 1, c.width / 2 - 10, 3, 7);
    if (c.gear === -1) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-c.length / 2 - 1, -4, 3, 8);
    }

    // Blinkers
    if (blinkPhase) {
      ctx.fillStyle = '#f59e0b';
      if (c.leftSig || c.hazard) {
        ctx.beginPath();
        ctx.arc(c.length / 2 - 2, -c.width / 2 + 2, 4.5, 0, Math.PI * 2);
        ctx.arc(-c.length / 2 + 2, -c.width / 2 + 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (c.rightSig || c.hazard) {
        ctx.beginPath();
        ctx.arc(c.length / 2 - 2, c.width / 2 - 2, 4.5, 0, Math.PI * 2);
        ctx.arc(-c.length / 2 + 2, c.width / 2 - 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawOtherCar(ac) {
    ctx.save();
    ctx.translate(ac.x, ac.y);
    ctx.rotate(ac.angle);
    const len = ac.isBus ? 116 : 68;
    const wid = ac.isBus ? 34 : 28;
    ctx.fillStyle = ac.color || '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-len / 2, -wid / 2, len, wid, 6);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(len * 0.14, -wid / 2 + 4, 11, wid - 8);
    if (ac.isBus) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('서울버스', -8, 4);
    }
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!stage || !car) return;

    if (viewMode === 'fpv' && fpvRenderer.enabled) {
      fpvRenderer.render(ctx, stage, car, aiCars, peds, tlStates, simTime, blinkPhase, bsmLeftAlert, bsmRightAlert);
      return;
    }
    fpvRenderer.hideWebGL();
    ctx.fillStyle = '#141c24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Smooth camera
    camera.x += (car.x - camera.x) * 0.12;
    camera.y += (car.y - camera.y) * 0.12;

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(stage.zoom || 1, stage.zoom || 1);
    ctx.translate(-camera.x, -camera.y);

    // Background terrain
    ctx.fillStyle = stage.underground ? '#11161d' : '#18241d';
    ctx.fillRect(0, 0, stage.world.w, stage.world.h);

    // Roads
    (stage.roads || []).forEach(drawRoad);
    if (stage.roundabout) drawRoundabout(stage.roundabout);

    // Solid line zone visual (Seoul stage)
    if (stage.solidLineZone) {
      const sz = stage.solidLineZone;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      for (let ly = sz.y + 70; ly < sz.y + sz.h; ly += 70) {
        ctx.beginPath(); ctx.moveTo(sz.x, ly); ctx.lineTo(sz.x + sz.w, ly); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('실선(차선변경 금지)', sz.x + 24, sz.y + 130);
    }

    // Pocket zone (Alley stage)
    if (stage.pocketZone) {
      const pz = stage.pocketZone;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.fillRect(pz.x, pz.y, pz.w, pz.h);
      ctx.strokeRect(pz.x, pz.y, pz.w, pz.h);
      ctx.setLineDash([]);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pz.label, pz.x + pz.w / 2, pz.y + pz.h / 2 + 5);
    }

    // Crosswalks
    (stage.crosswalks || []).forEach((cw) => {
      const st = tlStates[cw.tlId];
      ctx.fillStyle = st && st.ped === 'GREEN' ? 'rgba(74, 222, 128, 0.35)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect(cw.x, cw.y, cw.w, cw.h);
      ctx.fillStyle = '#f8fafc';
      if (cw.orient === 'v') {
        for (let y = cw.y + 6; y < cw.y + cw.h - 6; y += 14) ctx.fillRect(cw.x + 4, y, cw.w - 8, 7);
      } else {
        for (let x = cw.x + 6; x < cw.x + cw.w - 6; x += 14) ctx.fillRect(x, cw.y + 4, 7, cw.h - 8);
      }
    });

    // Walls & buildings
    (stage.walls || []).forEach((w) => {
      ctx.fillStyle = stage.underground ? '#334155' : '#1e293b';
      ctx.strokeStyle = stage.underground ? '#94a3b8' : '#334155';
      ctx.lineWidth = 2;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      if (w.label && w.w > 70 && w.h > 40) {
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(w.label, w.x + w.w / 2, w.y + w.h / 2 + 5);
      }
    });

    // Goal / Parking bay
    const g = stage.goal;
    ctx.save();
    ctx.fillStyle = 'rgba(34, 197, 94, 0.22)';
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.strokeRect(g.x, g.y, g.w, g.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(g.label || 'GOAL', g.x + g.w / 2, g.y + g.h / 2 + 5);
    ctx.restore();

    // Traffic Lights
    (stage.trafficLights || []).forEach(drawTrafficLight);

    // Parked & AI Cars
    (stage.parkedCars || []).forEach(drawOtherCar);
    aiCars.forEach(drawOtherCar);

    // Pedestrians
    peds.forEach((p) => {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚶', p.x, p.y + 5);
    });

    // Player Porter II
    drawPorter(car);

    ctx.restore();
  }

  function updateHUD() {
    if (!car) return;
    hudRpm.textContent = (car.rpm / 1000).toFixed(1);
    barRpm.style.width = `${Math.min(100, (car.rpm / 4500) * 100)}%`;
    hudEngineState.textContent = car.stalled
      ? '⚠️ 시동 꺼짐 (K로 재시동)'
      : car.rpm > 3500
        ? '⚡ 고회전! 윗단 변속 권장'
        : '엔진 정상 · 디젤';

    const spd = Math.round(Math.abs(car.speedKmh));
    hudSpeed.textContent = spd;
    barSpeed.style.width = `${Math.min(100, (spd / 120) * 100)}%`;

    document.getElementById('bar-clutch').style.width = `${car.clutch * 100}%`;
    document.getElementById('bar-brake').style.width = `${car.brake * 100}%`;
    document.getElementById('bar-gas').style.width = `${car.gas * 100}%`;
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    // Blinker tick every 420ms
    if (now - lastBlinkTick > 420) {
      lastBlinkTick = now;
      blinkPhase = !blinkPhase;
      if (!paused && car && (car.leftSig || car.rightSig || car.hazard)) {
        audio.blinkerTick(blinkPhase);
      }
    }

    if (!paused) {
      simTime += dt;
      updateTrafficLights(dt);
      updateAI(dt);
      updateCar(dt);
      checkCollisionsAndRules(dt, now);
    }

    render();
    updateHUD();
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    if (eventDialog.open || helpDialog.open) return;
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!car) return;

    if (e.code === 'Digit0' || e.code === 'KeyN') shiftGear(0);
    if (e.code === 'Digit1') shiftGear(1);
    if (e.code === 'Digit2') shiftGear(2);
    if (e.code === 'Digit3') shiftGear(3);
    if (e.code === 'Digit4') shiftGear(4);
    if (e.code === 'Digit5') shiftGear(5);
    if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) {
      if (keys['ShiftLeft'] || keys['ShiftRight'] || Math.abs(car.speedKmh) < 2) {
        shiftGear(-1);
      } else {
        loadStage(currentStageIndex, false);
      }
    }
    if (e.code === 'KeyE') shiftGear(Math.min(5, car.gear + 1));
    if (e.code === 'KeyQ') shiftGear(Math.max(-1, car.gear - 1));
    if (e.code === 'KeyZ') {
      car.leftSig = !car.leftSig;
      if (car.leftSig) { car.rightSig = false; car.hazard = false; }
      updateSignalButtons();
    }
    if (e.code === 'KeyC') {
      car.rightSig = !car.rightSig;
      if (car.rightSig) { car.leftSig = false; car.hazard = false; }
      updateSignalButtons();
    }
    if (e.code === 'KeyX') {
      car.hazard = !car.hazard;
      if (car.hazard) { car.leftSig = false; car.rightSig = false; }
      updateSignalButtons();
    }
    if (e.code === 'Space') {
      car.handbrake = !car.handbrake;
      updateSignalButtons();
    }
    if (e.code === 'KeyH') audio.horn();
    if (e.code === 'KeyK') igniteEngine();
    if (e.code === 'KeyV') toggleViewMode();
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // UI Button bindings
  document.querySelectorAll('.gear-btn').forEach((btn) => {
    btn.addEventListener('click', () => shiftGear(Number(btn.dataset.gear)));
  });

  const bindPedal = (id, name) => {
    const el = document.getElementById(id);
    const down = (e) => { e.preventDefault(); touchPedals[name] = true; el.classList.add('pressed'); };
    const up = () => { touchPedals[name] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  bindPedal('pedal-clutch', 'clutch');
  bindPedal('pedal-brake', 'brake');
  bindPedal('pedal-gas', 'gas');

  document.getElementById('btn-left-sig').addEventListener('click', () => {
    car.leftSig = !car.leftSig; if (car.leftSig) { car.rightSig = false; car.hazard = false; } updateSignalButtons();
  });
  document.getElementById('btn-right-sig').addEventListener('click', () => {
    car.rightSig = !car.rightSig; if (car.rightSig) { car.leftSig = false; car.hazard = false; } updateSignalButtons();
  });
  document.getElementById('btn-hazard').addEventListener('click', () => {
    car.hazard = !car.hazard; if (car.hazard) { car.leftSig = false; car.rightSig = false; } updateSignalButtons();
  });
  document.getElementById('btn-handbrake').addEventListener('click', () => {
    car.handbrake = !car.handbrake; updateSignalButtons();
  });
  document.getElementById('btn-horn').addEventListener('click', () => audio.horn());
  document.getElementById('btn-key').addEventListener('click', igniteEngine);
  document.getElementById('btn-ignite').addEventListener('click', igniteEngine);
  document.getElementById('btn-briefing').addEventListener('click', openBriefingDialog);
  document.getElementById('btn-restart').addEventListener('click', () => loadStage(currentStageIndex, false));
  document.getElementById('btn-help').addEventListener('click', () => helpDialog.showModal());
  document.getElementById('btn-sound').addEventListener('click', (e) => {
    const muted = audio.toggleMute();
    e.currentTarget.textContent = muted ? '🔇' : '🔊';
  });

  function toggleViewMode() {
    viewMode = viewMode === 'fpv' ? 'top' : 'fpv';
    btnViewMode.textContent = viewMode === 'fpv' ? '👁️ 1인칭 운전석 (V)' : '🗺️ 위에서 보기 (V)';
    btnViewMode.classList.toggle('active-view', viewMode === 'fpv');
  }
  btnViewMode.addEventListener('click', toggleViewMode);

  toggleManual.addEventListener('change', () => {
    manualMode = toggleManual.checked;
    manualModeLabel.textContent = manualMode ? '1종 수동 모드' : '초보 자동 보조';
    if (!manualMode && car.stalled) igniteEngine();
    updateShifterUI();
  });

  // Tabs (Drive vs Quiz Dojo)
  const viewDrive = document.getElementById('view-drive');
  const viewQuiz = document.getElementById('view-quiz');
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const isQuiz = btn.dataset.tab === 'quiz';
      viewDrive.classList.toggle('hidden', isQuiz);
      viewQuiz.classList.toggle('hidden', !isQuiz);
      if (isQuiz) {
        paused = true;
        audio.stopEngine();
        renderQuiz();
      } else {
        paused = false;
      }
    });
  });

  // Quiz Dojo Logic
  let quizIdx = 0;
  let quizScore = 0;
  const quizProgress = document.getElementById('quiz-progress');
  const quizScoreEl = document.getElementById('quiz-score');
  const quizTitle = document.getElementById('quiz-title');
  const quizVisual = document.getElementById('quiz-visual');
  const quizQuestion = document.getElementById('quiz-question');
  const quizOptions = document.getElementById('quiz-options');
  const quizFeedback = document.getElementById('quiz-feedback');
  const quizFeedbackHead = document.getElementById('quiz-feedback-head');
  const quizFeedbackBody = document.getElementById('quiz-feedback-body');
  const quizRuleBox = document.getElementById('quiz-rule-box');
  const btnQuizNext = document.getElementById('btn-quiz-next');

  function renderQuiz() {
    const q = window.QUIZ_QUESTIONS[quizIdx];
    quizProgress.textContent = `문제 ${quizIdx + 1} / ${window.QUIZ_QUESTIONS.length}`;
    quizScoreEl.textContent = `정답 ${quizScore}개`;
    quizTitle.textContent = q.title;
    quizVisual.innerHTML = window.renderQuizSVG(q.visual);
    quizQuestion.textContent = q.question;
    quizFeedback.classList.add('hidden');
    quizOptions.innerHTML = '';

    q.options.forEach((opt, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt-btn';
      b.textContent = `${i + 1}. ${opt}`;
      b.addEventListener('click', () => {
        const allBtns = quizOptions.querySelectorAll('button');
        allBtns.forEach((el, idx) => {
          el.disabled = true;
          if (idx === q.answer) el.classList.add('correct');
          else if (idx === i) el.classList.add('wrong');
        });
        const ok = i === q.answer;
        if (ok) {
          quizScore++;
          audio.clear();
          quizFeedbackHead.textContent = '✅ 정답입니다! 실제 도로에서도 이렇게 판단하세요.';
          quizFeedbackHead.className = 'quiz-feedback-head ok';
        } else {
          audio.stall();
          quizFeedbackHead.textContent = '❌ 실제 도로에서 사고/단속이 제일 많이 나는 함정입니다!';
          quizFeedbackHead.className = 'quiz-feedback-head bad';
        }
        quizScoreEl.textContent = `정답 ${quizScore}개`;
        quizFeedbackBody.textContent = q.explanation;
        quizRuleBox.textContent = q.rule;
        btnQuizNext.textContent = quizIdx === window.QUIZ_QUESTIONS.length - 1 ? '처음부터 다시 풀기 ↻' : '다음 상황 →';
        quizFeedback.classList.remove('hidden');
      });
      quizOptions.appendChild(b);
    });
  }

  btnQuizNext.addEventListener('click', () => {
    if (quizIdx === window.QUIZ_QUESTIONS.length - 1) {
      quizIdx = 0;
      quizScore = 0;
    } else {
      quizIdx++;
    }
    renderQuiz();
  });

  // Boot directly into autonomous driving (no spoiler briefing popup)
  loadStage(0, false);
  requestAnimationFrame(loop);
})();
