// Real WebGL 3D Korean Street Renderer (Three.js) — Bongo Vans, Porters, Seoul Buses, Taxis & Korean Storefronts
window.PorterFirstPersonRenderer = class PorterFirstPersonRenderer {
  constructor() {
    this.webglCanvas = document.getElementById('webgl-canvas');
    this.enabled = Boolean(window.THREE && this.webglCanvas);
    this.scene = null;
    this.camera = null;
    this.revCamera = null;
    this.renderer = null;
    this.stageId = null;
    this.aiMeshes = [];
    this.pedMeshes = [];
    this.tlBulbs = {};
    this.signTextures = {};
    this.scale = 1 / 18; // 18 px = 1 meter in Three.js world

    if (this.enabled) {
      try {
        this.initThree();
      } catch (err) {
        console.warn('WebGL init failed, falling back:', err);
        this.enabled = false;
      }
    }
  }

  initThree() {
    const THREE = window.THREE;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.webglCanvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(1080, 580, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = false;

    this.camera = new THREE.PerspectiveCamera(62, 1080 / 580, 0.2, 260);
    this.revCamera = new THREE.PerspectiveCamera(78, 260 / 145, 0.2, 140);
  }

  makeKoreanSignTexture(text, bgColor, fgColor) {
    const key = `${text}|${bgColor}|${fgColor}`;
    if (this.signTextures[key]) return this.signTextures[key];
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = bgColor;
    g.fillRect(0, 0, 256, 64);
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 4;
    g.strokeRect(3, 3, 250, 58);
    g.fillStyle = fgColor;
    g.font = 'bold 34px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 128, 34);
    const tex = new window.THREE.CanvasTexture(c);
    this.signTextures[key] = tex;
    return tex;
  }

  makeBuildingTexture(baseColor) {
    const key = `bldg|${baseColor}`;
    if (this.signTextures[key]) return this.signTextures[key];
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = baseColor;
    g.fillRect(0, 0, 256, 256);
    // Floor ledges
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 6);
    // Korean office/apartment windows
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = (row + col) % 3 === 0 ? '#93c5fd' : '#1e293b';
        g.fillRect(14 + col * 60, 14 + row * 64, 42, 36);
        g.strokeStyle = '#475569';
        g.lineWidth = 2;
        g.strokeRect(14 + col * 60, 14 + row * 64, 42, 36);
      }
    }
    const tex = new window.THREE.CanvasTexture(c);
    tex.wrapS = window.THREE.RepeatWrapping;
    tex.wrapT = window.THREE.RepeatWrapping;
    this.signTextures[key] = tex;
    return tex;
  }

  makePillarTexture() {
    if (this.signTextures.pillar) return this.signTextures.pillar;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#64748b';
    g.fillRect(0, 0, 128, 256);
    // Yellow/black safety hazard stripes on lower half (Korean underground garage pillar!)
    g.fillStyle = '#facc15';
    g.fillRect(0, 150, 128, 106);
    g.fillStyle = '#111827';
    for (let i = -128; i < 256; i += 28) {
      g.beginPath();
      g.moveTo(i, 256); g.lineTo(i + 14, 256); g.lineTo(i + 64, 150); g.lineTo(i + 50, 150);
      g.closePath(); g.fill();
    }
    const tex = new window.THREE.CanvasTexture(c);
    this.signTextures.pillar = tex;
    return tex;
  }

  // Create distinct 3D Korean vehicle meshes: Porter, Bongo van, Seoul Bus, Seoul Taxi, Sedan
  createVehicleMesh(kind, colorHex) {
    const THREE = window.THREE;
    const group = new THREE.Group();
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
    wheelGeo.rotateZ(Math.PI / 2);

    const addWheels = (zFront, zRear, halfW) => {
      [[-halfW, zFront], [halfW, zFront], [-halfW, zRear], [halfW, zRear]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, darkMat);
        w.position.set(wx, 0.36, wz);
        group.add(w);
      });
    };

    // Note: in Three.js, local +X = forward direction (matches world angle 0 = +X)
    if (kind === 'bus') {
      const blueMat = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
      const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.3, 2.05), blueMat);
      body.position.set(0, 1.5, 0);
      group.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.28, 2.0), whiteMat);
      roof.position.set(0, 2.72, 0);
      group.add(roof);
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.9, 2.08), glassMat);
      winBand.position.set(0.05, 1.95, 0);
      group.add(winBand);
      // Bus LED sign
      const led = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: this.makeKoreanSignTexture('402 강남역', '#0f172a', '#4ade80') }));
      led.rotation.y = Math.PI / 2;
      led.position.set(3.22, 2.35, 0);
      group.add(led);
      // Headlights & Taillights
      [-0.7, 0.7].forEach((z) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.35), headMat);
        hl.position.set(3.21, 0.85, z); group.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.35), tailMat);
        tl.position.set(-3.21, 0.9, z); group.add(tl);
      });
      wheelGeo.rotateY(Math.PI / 2);
      [[-2.0, -0.95], [-2.0, 0.95], [2.0, -0.95], [2.0, 0.95]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, darkMat);
        w.position.set(wx, 0.38, wz); group.add(w);
      });
      return group;
    }

    if (kind === 'porter') {
      // Hyundai Porter II / Kia Bongo III 1-ton truck!
      const cabMat = new THREE.MeshLambertMaterial({ color: colorHex || 0x1d4ed8 });
      const bedMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
      const cargoMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
      // Cab-over front
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.55, 1.75), cabMat);
      cab.position.set(1.45, 1.25, 0);
      group.add(cab);
      // Windshield
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 1.58), glassMat);
      win.position.set(2.26, 1.55, 0);
      group.add(win);
      // Cargo bed
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.55, 1.78), bedMat);
      bed.position.set(-0.9, 0.85, 0);
      group.add(bed);
      // Cardboard cargo boxes inside bed
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.8), cargoMat);
      box1.position.set(-0.5, 1.45, -0.3);
      group.add(box1);
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.75), new THREE.MeshLambertMaterial({ color: 0xd97706 }));
      box2.position.set(-1.5, 1.38, 0.25);
      group.add(box2);
      // Lights
      [-0.62, 0.62].forEach((z) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.34), headMat);
        hl.position.set(2.29, 0.8, z); group.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.32), tailMat);
        tl.position.set(-2.34, 0.72, z); group.add(tl);
      });
    } else if (kind === 'bongo_van') {
      // Korean Bongo / Starex / Carnival Van (봉고차 승합차!)
      const vanMat = new THREE.MeshLambertMaterial({ color: colorHex || 0xe2e8f0 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.55, 1.82), vanMat);
      body.position.set(0, 1.2, 0);
      group.add(body);
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.62, 1.85), glassMat);
      winBand.position.set(0.1, 1.58, 0);
      group.add(winBand);
      [-0.65, 0.65].forEach((z) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.34), headMat);
        hl.position.set(2.31, 0.82, z); group.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.25, 0.32), tailMat);
        tl.position.set(-2.31, 0.9, z); group.add(tl);
      });
    } else {
      // Korean Sedan or Seoul Orange Taxi
      const isTaxi = kind === 'taxi';
      const bodyMat = new THREE.MeshLambertMaterial({ color: isTaxi ? 0xf97316 : (colorHex || 0xcbd5e1) });
      const lower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.78, 1.76), bodyMat);
      lower.position.set(0, 0.74, 0);
      group.add(lower);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.62, 1.58), bodyMat);
      cabin.position.set(-0.15, 1.4, 0);
      group.add(cabin);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 1.6), glassMat);
      glass.position.set(-0.15, 1.4, 0);
      group.add(glass);
      if (isTaxi) {
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.52), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        sign.position.set(-0.1, 1.82, 0);
        group.add(sign);
      }
      [-0.62, 0.62].forEach((z) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.34), headMat);
        hl.position.set(2.11, 0.78, z); group.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.34), tailMat);
        tl.position.set(-2.11, 0.8, z); group.add(tl);
      });
    }

    // Wheels (oriented along X travel axis)
    const wGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12);
    wGeo.rotateX(Math.PI / 2);
    [[-1.35, -0.85], [-1.35, 0.85], [1.35, -0.85], [1.35, 0.85]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wGeo, darkMat);
      w.position.set(wx, 0.34, wz);
      group.add(w);
    });

    return group;
  }

  createPedestrianMesh() {
    const THREE = window.THREE;
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshLambertMaterial({ color: 0xfed7aa }));
    head.position.y = 1.56;
    g.add(head);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.26), new THREE.MeshLambertMaterial({ color: 0xe11d48 }));
    torso.position.y = 1.06;
    g.add(torso);
    const legGeo = new THREE.BoxGeometry(0.16, 0.68, 0.18);
    const legMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const legL = new THREE.Mesh(legGeo, legMat);
    legL.position.set(-0.11, 0.36, 0);
    const legR = new THREE.Mesh(legGeo, legMat);
    legR.position.set(0.11, 0.36, 0);
    g.add(legL, legR);
    g.userData = { legL, legR };
    return g;
  }

  buildStageScene(stage, aiCars, peds) {
    const THREE = window.THREE;
    const s = this.scale;
    this.stageId = stage.id;
    this.aiMeshes = [];
    this.pedMeshes = [];
    this.tlBulbs = {};

    const scene = new THREE.Scene();
    if (stage.underground) {
      scene.background = new THREE.Color(0x0c1118);
      scene.fog = new THREE.Fog(0x0c1118, 14, 75);
    } else {
      scene.background = new THREE.Color(0x7fb3e8);
      scene.fog = new THREE.Fog(0x9bc4ec, 45, 190);
    }

    // Lighting
    const hemi = new THREE.HemisphereLight(stage.underground ? 0xdbeafe : 0xe0f2fe, 0x1e293b, stage.underground ? 0.95 : 0.85);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, stage.underground ? 0.45 : 0.9);
    dir.position.set(40, 80, 30);
    scene.add(dir);

    // Ground plane
    const gw = stage.world.w * s + 120;
    const gh = stage.world.h * s + 120;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(gw, gh),
      new THREE.MeshLambertMaterial({ color: stage.underground ? 0x1f2937 : 0x263829 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((stage.world.w * s) / 2, -0.04, (stage.world.h * s) / 2);
    scene.add(ground);

    // Underground concrete ceiling + fluorescent lights
    if (stage.underground) {
      const ceil = new THREE.Mesh(
        new THREE.PlaneGeometry(gw, gh),
        new THREE.MeshLambertMaterial({ color: 0x111827, side: THREE.DoubleSide })
      );
      ceil.rotation.x = Math.PI / 2;
      ceil.position.set((stage.world.w * s) / 2, 4.6, (stage.world.h * s) / 2);
      scene.add(ceil);

      const lampMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
      for (let lx = 10; lx < stage.world.w * s; lx += 14) {
        for (let lz = 10; lz < stage.world.h * s; lz += 14) {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.35), lampMat);
          lamp.position.set(lx, 4.5, lz);
          scene.add(lamp);
        }
      }
    }

    const addFlatRect = (x, y, w, h, color, yPos = 0.01) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w * s, h * s),
        new THREE.MeshLambertMaterial({ color })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set((x + w / 2) * s, yPos, (y + h / 2) * s);
      scene.add(m);
    };

    // Roads + Korean markings
    (stage.roads || []).forEach((r) => {
      const col = r.dir === 'lot' ? 0x2b3441 : r.dir === 'ramp' ? 0x374151 : 0x2d3542;
      addFlatRect(r.x, r.y, r.w, r.h, col, 0.0);

      if (r.dir === 'h') {
        const midY = r.y + r.h / 2;
        addFlatRect(r.x, midY - 3, r.w, 2.2, 0xfacc15, 0.02);
        addFlatRect(r.x, midY + 1.5, r.w, 2.2, 0xfacc15, 0.02);
        const laneH = r.h / r.lanes;
        for (let i = 1; i < r.lanes; i++) {
          if (i === r.lanes / 2) continue;
          const ly = r.y + i * laneH;
          for (let dx = r.x; dx < r.x + r.w; dx += 54) {
            addFlatRect(dx, ly - 1, Math.min(26, r.x + r.w - dx), 2, 0xf8fafc, 0.02);
          }
        }
        if (r.busLaneY) {
          addFlatRect(r.x, r.busLaneY, r.w, r.busLaneH, 0x1d4ed8, 0.015);
          addFlatRect(r.x, r.busLaneY + r.busLaneH - 2, r.w, 3.5, 0x60a5fa, 0.025);
        }
      } else if (r.dir === 'v') {
        const midX = r.x + r.w / 2;
        addFlatRect(midX - 3, r.y, 2.2, r.h, 0xfacc15, 0.02);
        addFlatRect(midX + 1.5, r.y, 2.2, r.h, 0xfacc15, 0.02);
        const laneW = r.w / r.lanes;
        for (let i = 1; i < r.lanes; i++) {
          if (i === r.lanes / 2) continue;
          const lx = r.x + i * laneW;
          for (let dy = r.y; dy < r.y + r.h; dy += 54) {
            addFlatRect(lx - 1, dy, 2, Math.min(26, r.y + r.h - dy), 0xf8fafc, 0.02);
          }
        }
      }
    });

    // Roundabout ring & green Korean central island
    if (stage.roundabout) {
      const rb = stage.roundabout;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rb.innerR * s, rb.outerR * s, 40),
        new THREE.MeshLambertMaterial({ color: 0x2d3542, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(rb.cx * s, 0.01, rb.cy * s);
      scene.add(ring);

      const island = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.innerR * s, rb.innerR * s, 0.7, 36),
        new THREE.MeshLambertMaterial({ color: 0x166534 })
      );
      island.position.set(rb.cx * s, 0.35, rb.cy * s);
      scene.add(island);

      // Decorative trees in roundabout center
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const tx = rb.cx * s + Math.cos(ang) * (rb.innerR * s * 0.45);
        const tz = rb.cy * s + Math.sin(ang) * (rb.innerR * s * 0.45);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 8), new THREE.MeshLambertMaterial({ color: 0x78350f }));
        trunk.position.set(tx, 1.2, tz);
        const foliage = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), new THREE.MeshLambertMaterial({ color: 0x22c55e }));
        foliage.position.set(tx, 2.5, tz);
        scene.add(trunk, foliage);
      }
    }

    // Solid lines, pocket, crosswalks, goal
    if (stage.solidLineZone) {
      const sz = stage.solidLineZone;
      for (let ly = sz.y + 70; ly < sz.y + sz.h; ly += 70) {
        addFlatRect(sz.x, ly - 1.5, sz.w, 3, 0xffffff, 0.025);
      }
    }
    if (stage.pocketZone) {
      const pz = stage.pocketZone;
      addFlatRect(pz.x, pz.y, pz.w, pz.h, 0xca8a04, 0.02);
    }
    (stage.crosswalks || []).forEach((cw) => {
      if (cw.orient === 'v') {
        for (let y = cw.y + 5; y < cw.y + cw.h - 5; y += 14) addFlatRect(cw.x + 3, y, cw.w - 6, 7, 0xf8fafc, 0.025);
      } else {
        for (let x = cw.x + 5; x < cw.x + cw.w - 5; x += 14) addFlatRect(x, cw.y + 3, 7, cw.h - 6, 0xf8fafc, 0.025);
      }
    });
    if (stage.goal) {
      const g = stage.goal;
      addFlatRect(g.x, g.y, g.w, g.h, 0x16a34a, 0.03);
      // Glowing green corner bollards so GOAL is unmistakable in 3D!
      const postMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      [[g.x, g.y], [g.x + g.w, g.y], [g.x, g.y + g.h], [g.x + g.w, g.y + g.h]].forEach(([px, py]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 8), postMat);
        post.position.set(px * s, 0.9, py * s);
        scene.add(post);
      });
    }

    // Korean Storefronts, Buildings, Underground Walls & Pillars
    const koreanSigns = [
      ['김밥천국', '#ea580c', '#ffffff'],
      ['GS25 편의점', '#0284c7', '#ffffff'],
      ['CU 편의점', '#6d28d9', '#a3e635'],
      ['서울 약국', '#15803d', '#ffffff'],
      ['공인중개사', '#1d4ed8', '#fef08a'],
      ['치킨·호프', '#b91c1c', '#fef08a'],
      ['강남 정형외과', '#0369a1', '#ffffff'],
      ['세탁소', '#0f766e', '#ffffff'],
      ['커피·베이커리', '#78350f', '#fef3c7'],
      ['포터 정비소', '#334155', '#38bdf8']
    ];
    const bldgColors = ['#475569', '#57534e', '#3f4f63', '#64748b', '#52525b'];

    (stage.walls || []).forEach((w, idx) => {
      const bw = w.w * s;
      const bd = w.h * s;
      const cx = (w.x + w.w / 2) * s;
      const cz = (w.y + w.h / 2) * s;
      const isPillar = w.w < 50 && w.h < 50;
      const isGuardrail = !stage.underground && (w.h <= 65 || w.w <= 65);
      const bh = stage.underground ? (isPillar ? 4.5 : 4.2) : isGuardrail ? 1.4 : (7 + (idx % 3) * 4.5);

      let mat;
      if (isPillar) {
        mat = new THREE.MeshLambertMaterial({ map: this.makePillarTexture() });
      } else if (stage.underground || isGuardrail) {
        mat = new THREE.MeshLambertMaterial({ color: stage.underground ? 0x475569 : 0x64748b });
      } else {
        const tex = this.makeBuildingTexture(bldgColors[idx % bldgColors.length]);
        mat = new THREE.MeshLambertMaterial({ map: tex });
      }

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      mesh.position.set(cx, bh / 2, cz);
      scene.add(mesh);

      // Attach vibrant Korean street signboards on city buildings!
      if (!stage.underground && !isGuardrail && bw > 5 && bd > 5) {
        const [txt, bg, fg] = koreanSigns[idx % koreanSigns.length];
        const signTex = this.makeKoreanSignTexture(txt, bg, fg);
        const signMat = new THREE.MeshBasicMaterial({ map: signTex });
        const sw = Math.min(7.5, bw * 0.65);
        const sh = 1.6;
        // Front & back signboards
        const s1 = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), signMat);
        s1.position.set(cx, 3.1, cz + bd / 2 + 0.08);
        const s2 = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), signMat);
        s2.rotation.y = Math.PI;
        s2.position.set(cx, 3.1, cz - bd / 2 - 0.08);
        scene.add(s1, s2);

        // Street trees along sidewalks
        const treeCount = Math.min(4, Math.floor(bw / 10));
        for (let t = 0; t < treeCount; t++) {
          const tx = (w.x * s) + 3 + t * 10;
          const tz = cz + (idx % 2 === 0 ? bd / 2 + 1.1 : -bd / 2 - 1.1);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 6), new THREE.MeshLambertMaterial({ color: 0x78350f }));
          trunk.position.set(tx, 1.1, tz);
          const crown = new THREE.Mesh(new THREE.SphereGeometry(1.25, 8, 8), new THREE.MeshLambertMaterial({ color: 0x16a34a }));
          crown.position.set(tx, 2.8, tz);
          scene.add(trunk, crown);
        }
      }
    });

    // Korean 4-bulb Overhead Traffic Light Gantries (NO text labels underneath!)
    (stage.trafficLights || []).forEach((tl) => {
      if (tl.stopLine) {
        addFlatRect(tl.stopLine.x, tl.stopLine.y, tl.stopLine.w, tl.stopLine.h > 30 ? tl.stopLine.h : 7, 0xf8fafc, 0.028);
      }
      const gx = tl.x * s;
      const gz = tl.y * s;
      const poleMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.2, 8), poleMat);
      pole.position.set(gx, 3.1, gz);
      scene.add(pole);

      const box = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.95, 0.55), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
      box.position.set(gx, 5.6, gz);
      // Orient box facing approaching player
      if (tl.id === 'tl2' || tl.id === 'tl_seoul') box.rotation.y = Math.PI / 2;
      scene.add(box);

      const bulbGeo = new THREE.SphereGeometry(0.28, 12, 12);
      const mkBulb = (ox) => {
        const m = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: 0x1e293b }));
        m.position.set(ox, 0, 0.22);
        box.add(m);
        const mBack = new THREE.Mesh(bulbGeo, m.material);
        mBack.position.set(ox, 0, -0.22);
        box.add(mBack);
        return m;
      };
      this.tlBulbs[tl.id] = {
        red: mkBulb(-1.2),
        yellow: mkBulb(-0.4),
        arrow: mkBulb(0.4),
        green: mkBulb(1.2)
      };

      if (tl.unprotectedLeft) {
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.8, 0.12),
          new THREE.MeshBasicMaterial({ map: this.makeKoreanSignTexture('비보호 좌회전', '#1d4ed8', '#ffffff') })
        );
        sign.position.set(0, 0.98, 0);
        box.add(sign);
      }
    });

    // Parked vehicles (mix of Porters, Bongo vans, Taxis, Sedans!)
    const parkKinds = ['porter', 'bongo_van', 'sedan', 'taxi'];
    (stage.parkedCars || []).forEach((pc, i) => {
      const m = this.createVehicleMesh(parkKinds[i % parkKinds.length], pc.color);
      m.position.set(pc.x * s, 0, pc.y * s);
      m.rotation.y = -pc.angle;
      scene.add(m);
    });

    // Moving AI vehicles (Seoul Buses, Porters, Bongo Vans, Taxis, Sedans!)
    const aiKinds = ['bongo_van', 'porter', 'taxi', 'sedan'];
    aiCars.forEach((ai, i) => {
      const kind = ai.isBus ? 'bus' : aiKinds[i % aiKinds.length];
      const m = this.createVehicleMesh(kind, ai.color);
      m.position.set(ai.x * s, 0, ai.y * s);
      m.rotation.y = -ai.angle;
      scene.add(m);
      this.aiMeshes.push(m);
    });

    // Pedestrians
    peds.forEach((p) => {
      const m = this.createPedestrianMesh();
      m.position.set(p.x * s, 0, p.y * s);
      scene.add(m);
      this.pedMeshes.push(m);
    });

    this.scene = scene;
  }

  drawCabOverlay(ctx, stage, car, blinkPhase, bsmL, bsmR, W, H) {
    const vibY = car.stalled ? 0 : Math.sin(performance.now() * 0.04) * Math.min(2.0, Math.abs(car.speedKmh) * 0.02 + 0.3);
    ctx.save();
    ctx.translate(0, vibY);

    // Porter II A-pillars & roof trim
    ctx.fillStyle = '#0c1118';
    ctx.fillRect(0, 0, W, 14);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(62, 0); ctx.lineTo(32, H - 110); ctx.lineTo(0, H - 110);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W, 0); ctx.lineTo(W - 62, 0); ctx.lineTo(W - 32, H - 110); ctx.lineTo(W, H - 110);
    ctx.closePath(); ctx.fill();

    // Side mirrors with BSM alert
    const drawMirror = (x, y, w, h, label, alert) => {
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = alert ? '#f97316' : '#475569';
      ctx.lineWidth = alert ? 3 : 2;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
      ctx.fillStyle = alert ? '#fb923c' : '#64748b';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(alert ? '⚠️ 사각지대 차!' : label, x + w / 2, y + h / 2 + 4);
    };
    drawMirror(8, H - 230, 92, 62, '좌 미러 안전', bsmL);
    drawMirror(W - 100, H - 230, 92, 62, '우 미러 안전', bsmR);

    // Porter II Dashboard
    const dashY = H - 114;
    const grad = ctx.createLinearGradient(0, dashY, 0, H);
    grad.addColorStop(0, '#1e2530');
    grad.addColorStop(1, '#0b0f17');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, dashY + 14);
    ctx.quadraticCurveTo(W * 0.28, dashY - 20, W * 0.45, dashY + 4);
    ctx.lineTo(W, dashY + 14);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (blinkPhase) {
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 22px sans-serif';
      if (car.leftSig || car.hazard) ctx.fillText('◀', W * 0.24, dashY + 26);
      if (car.rightSig || car.hazard) ctx.fillText('▶', W * 0.36, dashY + 26);
    }

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.roundRect(W * 0.265, dashY + 6, 94, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = car.gear === -1 ? '#f87171' : '#38bdf8';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    const gTxt = car.gear === -1 ? 'R' : car.gear === 0 ? 'N' : `${car.gear}단`;
    ctx.fillText(`${gTxt} · ${Math.round(Math.abs(car.speedKmh))}`, W * 0.265 + 47, dashY + 29);

    // Rotating Porter II Steering Wheel
    const wheelX = W * 0.31;
    const wheelY = H - 20;
    const wheelR = 110;
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(car.steer * 2.8);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, wheelR + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, -wheelR - 7); ctx.lineTo(0, -wheelR + 7); ctx.stroke();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-wheelR + 10, 0); ctx.lineTo(wheelR - 10, 0);
    ctx.moveTo(0, 0); ctx.lineTo(0, wheelR - 10);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PORTER II', 0, 4);
    ctx.restore();

    ctx.restore();
  }

  drawMiniMap(ctx, stage, car, aiCars, W, H) {
    const mw = 185;
    const mh = 122;
    const mx = W - mw - 12;
    const my = H - mh - 124;

    ctx.save();
    ctx.fillStyle = 'rgba(11, 17, 26, 0.88)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(mx + 2, my + 2, mw - 4, mh - 4, 8); ctx.clip();

    const scale = Math.min((mw - 16) / stage.world.w, (mh - 16) / stage.world.h);
    const ox = mx + (mw - stage.world.w * scale) / 2;
    const oy = my + (mh - stage.world.h * scale) / 2;

    ctx.fillStyle = '#334155';
    (stage.roads || []).forEach((r) => ctx.fillRect(ox + r.x * scale, oy + r.y * scale, r.w * scale, r.h * scale));
    if (stage.roundabout) {
      const rb = stage.roundabout;
      ctx.beginPath(); ctx.arc(ox + rb.cx * scale, oy + rb.cy * scale, rb.outerR * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14532d';
      ctx.beginPath(); ctx.arc(ox + rb.cx * scale, oy + rb.cy * scale, rb.innerR * scale, 0, Math.PI * 2); ctx.fill();
    }
    if (stage.busLane) {
      const b = stage.busLane;
      ctx.fillStyle = 'rgba(37,99,235,0.6)';
      ctx.fillRect(ox + b.x * scale, oy + b.y * scale, b.w * scale, b.h * scale);
    }
    if (stage.goal) {
      const g = stage.goal;
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(ox + g.x * scale, oy + g.y * scale, Math.max(6, g.w * scale), Math.max(6, g.h * scale));
    }
    ctx.fillStyle = '#f8fafc';
    aiCars.forEach((ai) => {
      ctx.beginPath(); ctx.arc(ox + ai.x * scale, oy + ai.y * scale, 2.5, 0, Math.PI * 2); ctx.fill();
    });
    const px = ox + car.x * scale;
    const py = oy + car.y * scale;
    ctx.translate(px, py);
    ctx.rotate(car.angle);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(7, 0); ctx.lineTo(-5, -4); ctx.lineTo(-3, 0); ctx.lineTo(-5, 4);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  hideWebGL() {
    if (this.webglCanvas) this.webglCanvas.style.visibility = 'hidden';
  }

  render(ctx, stage, car, aiCars, peds, tlStates, simTime, blinkPhase, bsmL, bsmR) {
    if (!this.enabled) return;
    this.webglCanvas.style.visibility = 'visible';

    if (this.stageId !== stage.id || this.aiMeshes.length !== aiCars.length || this.pedMeshes.length !== peds.length) {
      this.buildStageScene(stage, aiCars, peds);
    }

    const s = this.scale;

    // Update AI vehicles
    aiCars.forEach((ai, i) => {
      const m = this.aiMeshes[i];
      if (!m) return;
      m.position.set(ai.x * s, 0, ai.y * s);
      m.rotation.y = -ai.angle;
    });

    // Update Pedestrians with walking animation
    peds.forEach((p, i) => {
      const m = this.pedMeshes[i];
      if (!m) return;
      m.position.set(p.x * s, 0, p.y * s);
      const swing = Math.sin(simTime * 9) * 0.45;
      m.userData.legL.rotation.x = swing;
      m.userData.legR.rotation.x = -swing;
    });

    // Update Traffic Light bulbs
    (stage.trafficLights || []).forEach((tl) => {
      const b = this.tlBulbs[tl.id];
      const st = tlStates[tl.id];
      if (!b || !st) return;
      b.red.material.color.setHex(st.state === 'RED' ? 0xef4444 : 0x1e293b);
      b.yellow.material.color.setHex(st.state === 'YELLOW' ? 0xf59e0b : 0x1e293b);
      b.green.material.color.setHex(st.state === 'GREEN' ? 0x22c55e : 0x1e293b);
    });

    // Position 1st-person Porter II cab camera (high driver seat!)
    const camX = (car.x + Math.cos(car.angle) * 20) * s;
    const camZ = (car.y + Math.sin(car.angle) * 20) * s;
    const lookX = camX + Math.cos(car.angle) * 30;
    const lookZ = camZ + Math.sin(car.angle) * 30;
    this.camera.position.set(camX, 1.95, camZ);
    this.camera.lookAt(lookX, 1.55, lookZ);

    const W = ctx.canvas.width;
    const H = ctx.canvas.height;

    // Render full 3D main viewport
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, W, H);
    this.renderer.render(this.scene, this.camera);

    // Draw 2D Porter II Cockpit Overlay + Mini-map on #game-canvas
    this.drawCabOverlay(ctx, stage, car, blinkPhase, bsmL, bsmR, W, H);
    this.drawMiniMap(ctx, stage, car, aiCars, W, H);

    // If Reverse gear (R): render real 3D rear camera pip!
    if (car.gear === -1) {
      const rw = 260;
      const rh = 145;
      const rx = Math.round(W / 2 - rw / 2 + 120);
      const ry = 12; // WebGL y is from bottom
      const rxTop = H - ry - rh;

      const revX = (car.x - Math.cos(car.angle) * 42) * s;
      const revZ = (car.y - Math.sin(car.angle) * 42) * s;
      this.revCamera.position.set(revX, 1.45, revZ);
      this.revCamera.lookAt(revX - Math.cos(car.angle) * 25, 0.7, revZ - Math.sin(car.angle) * 25);

      this.renderer.setScissorTest(true);
      this.renderer.setScissor(rx, ry, rw, rh);
      this.renderer.setViewport(rx, ry, rw, rh);
      this.renderer.render(this.scene, this.revCamera);
      this.renderer.setScissorTest(false);

      // Clear cockpit over pip area so WebGL reverse cam shows through, then draw guide lines
      ctx.clearRect(rx, rxTop, rw, rh);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(rx, rxTop, rw, rh);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(rx, rxTop - 20, rw, 20);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('📷 3D 후방카메라 (R 후진 중)', rx + 8, rxTop - 6);

      const bend = car.steer * 55;
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.2, rxTop + rh);
      ctx.quadraticCurveTo(rx + rw * 0.28 + bend, rxTop + rh * 0.65, rx + rw * 0.34 + bend * 1.4, rxTop + rh * 0.48);
      ctx.moveTo(rx + rw * 0.8, rxTop + rh);
      ctx.quadraticCurveTo(rx + rw * 0.72 + bend, rxTop + rh * 0.65, rx + rw * 0.66 + bend * 1.4, rxTop + rh * 0.48);
      ctx.stroke();
    }
  }
};
