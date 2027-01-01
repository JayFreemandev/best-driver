// 1st-Person Porter II Cockpit 3D Perspective Renderer + Mini-Map + Reverse Camera
window.PorterFirstPersonRenderer = class PorterFirstPersonRenderer {
  constructor() {
    this.fov = 520;
    this.camH = 34; // High cab-over Porter II driver eye height
    this.near = 10;
  }

  // Transform world (x, y, z) to camera space (fwd, right, up)
  toCam(wx, wy, wz, cx, cy, cosA, sinA, camH) {
    const dx = wx - cx;
    const dy = wy - cy;
    return {
      fwd: dx * cosA + dy * sinA,
      right: -dx * sinA + dy * cosA,
      z: wz - camH
    };
  }

  // Sutherland-Hodgman clip polygon in camera space against fwd >= near
  clipNear(pts) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const aIn = a.fwd >= this.near;
      const bIn = b.fwd >= this.near;
      if (aIn && bIn) {
        out.push(b);
      } else if (aIn && !bIn) {
        const t = (this.near - a.fwd) / (b.fwd - a.fwd);
        out.push({ fwd: this.near, right: a.right + (b.right - a.right) * t, z: a.z + (b.z - a.z) * t });
      } else if (!aIn && bIn) {
        const t = (this.near - a.fwd) / (b.fwd - a.fwd);
        out.push({ fwd: this.near, right: a.right + (b.right - a.right) * t, z: a.z + (b.z - a.z) * t });
        out.push(b);
      }
    }
    return out;
  }

  project(pt, W, horizonY, fov) {
    const scale = fov / pt.fwd;
    return {
      x: W / 2 + pt.right * scale,
      y: horizonY - pt.z * scale
    };
  }

  drawWorldPoly(ctx, worldPts, fill, stroke, lineW, cam, W, horizonY, fov) {
    const camPts = worldPts.map((p) => this.toCam(p.x, p.y, p.z || 0, cam.x, cam.y, cam.cos, cam.sin, cam.h));
    const clipped = this.clipNear(camPts);
    if (clipped.length < 3) return;
    ctx.beginPath();
    clipped.forEach((p, i) => {
      const s = this.project(p, W, horizonY, fov);
      if (i === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    });
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW || 1.5;
      ctx.stroke();
    }
  }

  drawWorldSegment(ctx, x1, y1, x2, y2, color, width, cam, W, horizonY, fov) {
    let a = this.toCam(x1, y1, 0.3, cam.x, cam.y, cam.cos, cam.sin, cam.h);
    let b = this.toCam(x2, y2, 0.3, cam.x, cam.y, cam.cos, cam.sin, cam.h);
    if (a.fwd < this.near && b.fwd < this.near) return;
    if (a.fwd < this.near) {
      const t = (this.near - a.fwd) / (b.fwd - a.fwd);
      a = { fwd: this.near, right: a.right + (b.right - a.right) * t, z: a.z + (b.z - a.z) * t };
    } else if (b.fwd < this.near) {
      const t = (this.near - b.fwd) / (a.fwd - b.fwd);
      b = { fwd: this.near, right: b.right + (a.right - b.right) * t, z: b.z + (a.z - b.z) * t };
    }
    const sa = this.project(a, W, horizonY, fov);
    const sb = this.project(b, W, horizonY, fov);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(sa.x, sa.y);
    ctx.lineTo(sb.x, sb.y);
    ctx.stroke();
  }

  drawRectGround(ctx, r, fill, stroke, cam, W, horizonY, fov) {
    this.drawWorldPoly(ctx, [
      { x: r.x, y: r.y, z: 0 },
      { x: r.x + r.w, y: r.y, z: 0 },
      { x: r.x + r.w, y: r.y + r.h, z: 0 },
      { x: r.x, y: r.y + r.h, z: 0 }
    ], fill, stroke, 2, cam, W, horizonY, fov);
  }

  drawBox3D(ctx, x, y, w, h, heightZ, topColor, frontColor, sideColor, cam, W, horizonY, fov) {
    const corners = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h }
    ];
    // 4 vertical faces sorted by distance to camera
    const faces = [
      { pts: [corners[0], corners[1]], color: frontColor },
      { pts: [corners[1], corners[2]], color: sideColor },
      { pts: [corners[2], corners[3]], color: frontColor },
      { pts: [corners[3], corners[0]], color: sideColor }
    ].map((f) => {
      const mx = (f.pts[0].x + f.pts[1].x) / 2;
      const my = (f.pts[0].y + f.pts[1].y) / 2;
      return { ...f, dist: Math.hypot(mx - cam.x, my - cam.y) };
    }).sort((a, b) => b.dist - a.dist);

    faces.forEach((f) => {
      this.drawWorldPoly(ctx, [
        { x: f.pts[0].x, y: f.pts[0].y, z: 0 },
        { x: f.pts[1].x, y: f.pts[1].y, z: 0 },
        { x: f.pts[1].x, y: f.pts[1].y, z: heightZ },
        { x: f.pts[0].x, y: f.pts[0].y, z: heightZ }
      ], f.color, 'rgba(15,23,42,0.45)', 1, cam, W, horizonY, fov);
    });

    // Roof
    this.drawWorldPoly(ctx, corners.map((c) => ({ x: c.x, y: c.y, z: heightZ })), topColor, 'rgba(255,255,255,0.08)', 1, cam, W, horizonY, fov);
  }

  drawVehicle3D(ctx, v, cam, W, horizonY, fov) {
    const len = v.isBus ? 112 : 66;
    const wid = v.isBus ? 34 : 28;
    const bodyH = v.isBus ? 46 : 24;
    const cos = Math.cos(v.angle);
    const sin = Math.sin(v.angle);
    const hw = len / 2;
    const hh = wid / 2;

    const base = [
      { x: v.x + hw * cos - hh * sin, y: v.y + hw * sin + hh * cos }, // Front-Right
      { x: v.x + hw * cos + hh * sin, y: v.y + hw * sin - hh * cos }, // Front-Left
      { x: v.x - hw * cos + hh * sin, y: v.y - hw * sin - hh * cos }, // Rear-Left
      { x: v.x - hw * cos - hh * sin, y: v.y - hw * sin + hh * cos }  // Rear-Right
    ];

    const cMain = v.color || '#cbd5e1';
    const cSide = v.isBus ? '#1d4ed8' : '#94a3b8';

    const faces = [
      { a: base[0], b: base[1], color: cMain, kind: 'front' },
      { a: base[1], b: base[2], color: cSide, kind: 'side' },
      { a: base[2], b: base[3], color: cMain, kind: 'rear' },
      { a: base[3], b: base[0], color: cSide, kind: 'side' }
    ].map((f) => ({
      ...f,
      dist: Math.hypot((f.a.x + f.b.x) / 2 - cam.x, (f.a.y + f.b.y) / 2 - cam.y)
    })).sort((a, b) => b.dist - a.dist);

    faces.forEach((f) => {
      this.drawWorldPoly(ctx, [
        { x: f.a.x, y: f.a.y, z: 3 },
        { x: f.b.x, y: f.b.y, z: 3 },
        { x: f.b.x, y: f.b.y, z: bodyH },
        { x: f.a.x, y: f.a.y, z: bodyH }
      ], f.color, '#0f172a', 1.2, cam, W, horizonY, fov);

      // Windshield / Headlights / Taillights
      if (f.kind === 'front' || f.kind === 'rear') {
        const winZ1 = bodyH * 0.55;
        const winZ2 = bodyH * 0.92;
        this.drawWorldPoly(ctx, [
          { x: f.a.x + (f.b.x - f.a.x) * 0.12, y: f.a.y + (f.b.y - f.a.y) * 0.12, z: winZ1 },
          { x: f.a.x + (f.b.x - f.a.x) * 0.88, y: f.a.y + (f.b.y - f.a.y) * 0.88, z: winZ1 },
          { x: f.a.x + (f.b.x - f.a.x) * 0.88, y: f.a.y + (f.b.y - f.a.y) * 0.88, z: winZ2 },
          { x: f.a.x + (f.b.x - f.a.x) * 0.12, y: f.a.y + (f.b.y - f.a.y) * 0.12, z: winZ2 }
        ], '#1e293b', null, 0, cam, W, horizonY, fov);

        const lampColor = f.kind === 'front' ? '#fef08a' : '#ef4444';
        [[0.08, 0.28], [0.72, 0.92]].forEach(([t1, t2]) => {
          this.drawWorldPoly(ctx, [
            { x: f.a.x + (f.b.x - f.a.x) * t1, y: f.a.y + (f.b.y - f.a.y) * t1, z: 7 },
            { x: f.a.x + (f.b.x - f.a.x) * t2, y: f.a.y + (f.b.y - f.a.y) * t2, z: 7 },
            { x: f.a.x + (f.b.x - f.a.x) * t2, y: f.a.y + (f.b.y - f.a.y) * t2, z: 12 },
            { x: f.a.x + (f.b.x - f.a.x) * t1, y: f.a.y + (f.b.y - f.a.y) * t1, z: 12 }
          ], lampColor, null, 0, cam, W, horizonY, fov);
        });
      }
    });

    // Roof
    this.drawWorldPoly(ctx, base.map((p) => ({ x: p.x, y: p.y, z: bodyH })), cMain, '#1e293b', 1, cam, W, horizonY, fov);
  }

  drawPedestrian3D(ctx, p, simTime, cam, W, horizonY, fov) {
    const c = this.toCam(p.x, p.y, 0, cam.x, cam.y, cam.cos, cam.sin, cam.h);
    if (c.fwd < this.near || c.fwd > 900) return;
    const base = this.project(c, W, horizonY, fov);
    const top = this.project({ fwd: c.fwd, right: c.right, z: 28 - cam.h }, W, horizonY, fov);
    const h = Math.max(8, base.y - top.y);
    const w = h * 0.38;
    const bob = Math.sin(simTime * 10) * (h * 0.04);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, w * 0.7, h * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(base.x - w / 2, top.y + h * 0.25 + bob, w, h * 0.45);
    // Legs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(base.x - w * 0.4, top.y + h * 0.7, w * 0.32, h * 0.3);
    ctx.fillRect(base.x + w * 0.08, top.y + h * 0.7, w * 0.32, h * 0.3);
    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(base.x, top.y + h * 0.14 + bob, h * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTrafficLight3D(ctx, tl, st, cam, W, horizonY, fov) {
    const c = this.toCam(tl.x, tl.y, 0, cam.x, cam.y, cam.cos, cam.sin, cam.h);
    if (c.fwd < 18 || c.fwd > 1100) return;
    const base = this.project(c, W, horizonY, fov);
    const top = this.project({ fwd: c.fwd, right: c.right, z: 92 - cam.h }, W, horizonY, fov);
    const poleH = base.y - top.y;
    const scale = Math.max(0.28, Math.min(1.6, fov / c.fwd));

    // Pole
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(2, 6 * scale);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();

    // Overhead 4-bulb Korean traffic light box
    const bw = 112 * scale;
    const bh = 30 * scale;
    const bx = top.x - bw / 2;
    const by = top.y - bh / 2;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6 * scale);
    ctx.fill();
    ctx.stroke();

    const r = 8.5 * scale;
    const bulbs = [
      { ox: 0.16, on: st.state === 'RED', col: '#ef4444' },
      { ox: 0.39, on: st.state === 'YELLOW', col: '#f59e0b' },
      { ox: 0.61, on: false, col: '#22c55e' },
      { ox: 0.84, on: st.state === 'GREEN', col: '#22c55e' }
    ];
    bulbs.forEach((b) => {
      ctx.fillStyle = b.on ? b.col : '#1e293b';
      ctx.beginPath();
      ctx.arc(bx + bw * b.ox, by + bh / 2, r, 0, Math.PI * 2);
      ctx.fill();
      if (b.on) {
        ctx.fillStyle = b.col + '44';
        ctx.beginPath();
        ctx.arc(bx + bw * b.ox, by + bh / 2, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    if (tl.unprotectedLeft && scale > 0.35) {
      const sw = 92 * scale;
      const sh = 22 * scale;
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(top.x - sw / 2, by - sh - 4 * scale, sw, sh);
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.max(9, Math.round(12 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('비보호 좌회전', top.x, by - sh / 2 + 1 * scale);
    }

    // Countdown / status label when close
    if (poleH > 40) {
      ctx.fillStyle = st.state === 'RED' ? '#fca5a5' : st.state === 'YELLOW' ? '#fde68a' : '#86efac';
      ctx.font = `bold ${Math.max(10, Math.round(12 * scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(st.state === 'RED' ? '적색불' : st.state === 'YELLOW' ? '황색불' : '녹색불', top.x, by + bh + 14 * scale);
    }
  }

  renderWorldFromCamera(ctx, stage, car, aiCars, peds, tlStates, simTime, W, H, cam, horizonY, fov) {
    // 1. Sky / Underground ceiling
    if (stage.underground) {
      const ceil = ctx.createLinearGradient(0, 0, 0, horizonY);
      ceil.addColorStop(0, '#090d12');
      ceil.addColorStop(1, '#1e293b');
      ctx.fillStyle = ceil;
      ctx.fillRect(0, 0, W, horizonY);
      // Ceiling fluorescent strips
      ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(W * (0.1 + i * 0.16), horizonY * 0.25 + (i % 2) * 18, 70, 5);
      }
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, '#0f294a');
      sky.addColorStop(0.65, '#3b6ea5');
      sky.addColorStop(1, '#93c5fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, horizonY);

      // Subtle Seoul city skyline on horizon (rotates smoothly with car.angle!)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      const shift = ((-cam.angle / (Math.PI * 2)) * W * 2) % W;
      for (let i = -2; i < 16; i++) {
        const bx = (i * 95 + shift + W * 2) % (W + 190) - 95;
        const bh = 24 + ((i * 37) % 52);
        ctx.fillRect(bx, horizonY - bh, 64, bh);
      }
    }

    // 2. Ground plane
    ctx.fillStyle = stage.underground ? '#1b232d' : '#1b2a20';
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // 3. Roads & markings
    (stage.roads || []).forEach((r) => {
      const roadCol = r.dir === 'lot' ? '#252e3a' : r.dir === 'ramp' ? '#334155' : '#2d3748';
      this.drawRectGround(ctx, r, roadCol, null, cam, W, horizonY, fov);

      if (r.dir === 'h') {
        const midY = r.y + r.h / 2;
        this.drawWorldSegment(ctx, r.x, midY - 2, r.x + r.w, midY - 2, '#facc15', 3, cam, W, horizonY, fov);
        this.drawWorldSegment(ctx, r.x, midY + 2, r.x + r.w, midY + 2, '#facc15', 3, cam, W, horizonY, fov);

        const laneH = r.h / r.lanes;
        for (let i = 1; i < r.lanes; i++) {
          if (i === r.lanes / 2) continue;
          const ly = r.y + i * laneH;
          for (let dx = r.x; dx < r.x + r.w; dx += 54) {
            this.drawWorldSegment(ctx, dx, ly, Math.min(r.x + r.w, dx + 26), ly, 'rgba(255,255,255,0.75)', 2, cam, W, horizonY, fov);
          }
        }
        if (r.busLaneY) {
          this.drawRectGround(ctx, { x: r.x, y: r.busLaneY, w: r.w, h: r.busLaneH }, 'rgba(37, 99, 235, 0.35)', '#3b82f6', cam, W, horizonY, fov);
        }
      } else if (r.dir === 'v') {
        const midX = r.x + r.w / 2;
        this.drawWorldSegment(ctx, midX - 2, r.y, midX - 2, r.y + r.h, '#facc15', 3, cam, W, horizonY, fov);
        this.drawWorldSegment(ctx, midX + 2, r.y, midX + 2, r.y + r.h, '#facc15', 3, cam, W, horizonY, fov);

        const laneW = r.w / r.lanes;
        for (let i = 1; i < r.lanes; i++) {
          if (i === r.lanes / 2) continue;
          const lx = r.x + i * laneW;
          for (let dy = r.y; dy < r.y + r.h; dy += 54) {
            this.drawWorldSegment(ctx, lx, dy, lx, Math.min(r.y + r.h, dy + 26), 'rgba(255,255,255,0.75)', 2, cam, W, horizonY, fov);
          }
        }
      }
    });

    // Roundabout ring & island
    if (stage.roundabout) {
      const rb = stage.roundabout;
      const segs = 28;
      for (let i = 0; i < segs; i++) {
        const a1 = (i / segs) * Math.PI * 2;
        const a2 = ((i + 1) / segs) * Math.PI * 2;
        this.drawWorldPoly(ctx, [
          { x: rb.cx + Math.cos(a1) * rb.innerR, y: rb.cy + Math.sin(a1) * rb.innerR, z: 0 },
          { x: rb.cx + Math.cos(a1) * rb.outerR, y: rb.cy + Math.sin(a1) * rb.outerR, z: 0 },
          { x: rb.cx + Math.cos(a2) * rb.outerR, y: rb.cy + Math.sin(a2) * rb.outerR, z: 0 },
          { x: rb.cx + Math.cos(a2) * rb.innerR, y: rb.cy + Math.sin(a2) * rb.innerR, z: 0 }
        ], '#2d3748', null, 0, cam, W, horizonY, fov);
      }
      // Central island curb
      for (let i = 0; i < segs; i++) {
        const a1 = (i / segs) * Math.PI * 2;
        const a2 = ((i + 1) / segs) * Math.PI * 2;
        this.drawWorldPoly(ctx, [
          { x: rb.cx + Math.cos(a1) * rb.innerR, y: rb.cy + Math.sin(a1) * rb.innerR, z: 0 },
          { x: rb.cx + Math.cos(a2) * rb.innerR, y: rb.cy + Math.sin(a2) * rb.innerR, z: 0 },
          { x: rb.cx + Math.cos(a2) * rb.innerR, y: rb.cy + Math.sin(a2) * rb.innerR, z: 14 },
          { x: rb.cx + Math.cos(a1) * rb.innerR, y: rb.cy + Math.sin(a1) * rb.innerR, z: 14 }
        ], '#15803d', '#052e16', 1, cam, W, horizonY, fov);
      }
    }

    // Stop lines, solid lines, pocket, crosswalks, goal
    (stage.trafficLights || []).forEach((tl) => {
      if (tl.stopLine) {
        this.drawRectGround(ctx, tl.stopLine, 'rgba(255,255,255,0.85)', null, cam, W, horizonY, fov);
      }
    });
    if (stage.solidLineZone) {
      const sz = stage.solidLineZone;
      for (let ly = sz.y + 70; ly < sz.y + sz.h; ly += 70) {
        this.drawWorldSegment(ctx, sz.x, ly, sz.x + sz.w, ly, '#ffffff', 4, cam, W, horizonY, fov);
      }
    }
    if (stage.pocketZone) {
      this.drawRectGround(ctx, stage.pocketZone, 'rgba(250, 204, 21, 0.32)', '#facc15', cam, W, horizonY, fov);
    }
    (stage.crosswalks || []).forEach((cw) => {
      const st = tlStates[cw.tlId];
      this.drawRectGround(ctx, cw, st && st.ped === 'GREEN' ? 'rgba(74,222,128,0.4)' : 'rgba(255,255,255,0.38)', '#f8fafc', cam, W, horizonY, fov);
    });
    if (stage.goal) {
      this.drawRectGround(ctx, stage.goal, 'rgba(34, 197, 94, 0.32)', '#22c55e', cam, W, horizonY, fov);
    }

    // 4. Depth-sorted 3D Objects (walls, parked cars, AI cars, pedestrians, traffic lights)
    const drawables = [];
    (stage.walls || []).forEach((w) => {
      const cx = w.x + w.w / 2;
      const cy = w.y + w.h / 2;
      const dist = Math.hypot(cx - cam.x, cy - cam.y);
      if (dist < 1350) {
        const isPillar = w.w < 50 && w.h < 50;
        const heightZ = stage.underground ? (isPillar ? 95 : 70) : (w.h > 80 && w.w > 80 ? 115 : 28);
        drawables.push({
          dist,
          draw: () => this.drawBox3D(
            ctx, w.x, w.y, w.w, w.h, heightZ,
            stage.underground ? '#334155' : '#1e293b',
            isPillar ? '#f59e0b' : (stage.underground ? '#475569' : '#334155'),
            isPillar ? '#d97706' : (stage.underground ? '#3b485b' : '#263244'),
            cam, W, horizonY, fov
          )
        });
      }
    });

    (stage.parkedCars || []).forEach((pc) => {
      const dist = Math.hypot(pc.x - cam.x, pc.y - cam.y);
      if (dist < 1100) drawables.push({ dist, draw: () => this.drawVehicle3D(ctx, pc, cam, W, horizonY, fov) });
    });

    aiCars.forEach((ai) => {
      const dist = Math.hypot(ai.x - cam.x, ai.y - cam.y);
      if (dist < 1200) drawables.push({ dist, draw: () => this.drawVehicle3D(ctx, ai, cam, W, horizonY, fov) });
    });

    peds.forEach((p) => {
      const dist = Math.hypot(p.x - cam.x, p.y - cam.y);
      if (dist < 900) drawables.push({ dist, draw: () => this.drawPedestrian3D(ctx, p, simTime, cam, W, horizonY, fov) });
    });

    (stage.trafficLights || []).forEach((tl) => {
      const dist = Math.hypot(tl.x - cam.x, tl.y - cam.y);
      if (dist < 1100) drawables.push({ dist: dist - 30, draw: () => this.drawTrafficLight3D(ctx, tl, tlStates[tl.id], cam, W, horizonY, fov) });
    });

    drawables.sort((a, b) => b.dist - a.dist);
    drawables.forEach((d) => d.draw());
  }

  drawCabOverlay(ctx, stage, car, aiCars, blinkPhase, bsmL, bsmR, W, H) {
    // Subtle road speed vibration
    const vibY = car.stalled ? 0 : Math.sin(performance.now() * 0.04) * Math.min(2.2, Math.abs(car.speedKmh) * 0.02 + 0.35);

    ctx.save();
    ctx.translate(0, vibY);

    // Top roof trim + A-pillars (Porter II cab-over windshield frame)
    ctx.fillStyle = '#0c1118';
    ctx.fillRect(0, 0, W, 16);
    // Left A-pillar
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(68, 0); ctx.lineTo(36, H - 115); ctx.lineTo(0, H - 115);
    ctx.closePath(); ctx.fill();
    // Right A-pillar
    ctx.beginPath();
    ctx.moveTo(W, 0); ctx.lineTo(W - 68, 0); ctx.lineTo(W - 36, H - 115); ctx.lineTo(W, H - 115);
    ctx.closePath(); ctx.fill();

    // Left & Right Side Mirrors with live BSM alert!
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
    drawMirror(8, H - 235, 92, 64, '좌 미러 안전', bsmL);
    drawMirror(W - 100, H - 235, 92, 64, '우 미러 안전', bsmR);

    // Porter II Dashboard Hood
    const dashY = H - 118;
    const grad = ctx.createLinearGradient(0, dashY, 0, H);
    grad.addColorStop(0, '#1e2530');
    grad.addColorStop(1, '#0b0f17');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, dashY + 14);
    ctx.quadraticCurveTo(W * 0.28, dashY - 22, W * 0.45, dashY + 4);
    ctx.lineTo(W, dashY + 14);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dashboard Blinker Arrows
    if (blinkPhase) {
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 22px sans-serif';
      if (car.leftSig || car.hazard) ctx.fillText('◀', W * 0.24, dashY + 26);
      if (car.rightSig || car.hazard) ctx.fillText('▶', W * 0.36, dashY + 26);
    }

    // Center Gear & Speed mini cluster on dash
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.roundRect(W * 0.265, dashY + 6, 94, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = car.gear === -1 ? '#f87171' : '#38bdf8';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    const gTxt = car.gear === -1 ? 'R' : car.gear === 0 ? 'N' : `${car.gear}단`;
    ctx.fillText(`${gTxt} · ${Math.round(Math.abs(car.speedKmh))}`, W * 0.265 + 47, dashY + 29);

    // Rotating Porter II Steering Wheel (left driver seat position)
    const wheelX = W * 0.31;
    const wheelY = H - 22;
    const wheelR = 112;
    const wheelRot = car.steer * 2.8;

    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(wheelRot);
    // Outer rim
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, wheelR + 7, 0, Math.PI * 2); ctx.stroke();
    // Top center alignment stripe (helpful for beginners!)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, -wheelR - 7); ctx.lineTo(0, -wheelR + 7); ctx.stroke();
    // Spokes
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-wheelR + 10, 0); ctx.lineTo(wheelR - 10, 0);
    ctx.moveTo(0, 0); ctx.lineTo(0, wheelR - 10);
    ctx.stroke();
    // Horn hub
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

  drawReverseCamera(ctx, stage, car, aiCars, peds, tlStates, simTime, W, H) {
    const camW = 260;
    const camH = 145;
    const cx = W / 2 - camW / 2 + 120;
    const cy = H - camH - 12;

    ctx.save();
    ctx.fillStyle = '#090d14';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cx - 4, cy - 22, camW + 8, camH + 26, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('📷 후방카메라 (R 후진 중)', cx + 6, cy - 6);

    ctx.beginPath();
    ctx.rect(cx, cy, camW, camH);
    ctx.clip();
    ctx.translate(cx, cy);

    const revAngle = car.angle + Math.PI;
    const revCam = {
      x: car.x - Math.cos(car.angle) * 35,
      y: car.y - Math.sin(car.angle) * 35,
      angle: revAngle,
      cos: Math.cos(revAngle),
      sin: Math.sin(revAngle),
      h: 26
    };
    this.renderWorldFromCamera(ctx, stage, car, aiCars, peds, tlStates, simTime, camW, camH, revCam, camH * 0.38, 175);

    // Dynamic parking guide lines
    const bend = car.steer * 55;
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(camW * 0.2, camH);
    ctx.quadraticCurveTo(camW * 0.28 + bend, camH * 0.65, camW * 0.34 + bend * 1.4, camH * 0.48);
    ctx.moveTo(camW * 0.8, camH);
    ctx.quadraticCurveTo(camW * 0.72 + bend, camH * 0.65, camW * 0.66 + bend * 1.4, camH * 0.48);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.beginPath();
    ctx.moveTo(camW * 0.24, camH * 0.85);
    ctx.lineTo(camW * 0.76, camH * 0.85);
    ctx.stroke();

    ctx.restore();
  }

  drawMiniMap(ctx, stage, car, aiCars, tlStates, W, H) {
    const mw = 185;
    const mh = 122;
    const mx = W - mw - 12;
    const my = H - mh - 124; // Above right mirror/sensor area

    ctx.save();
    ctx.fillStyle = 'rgba(11, 17, 26, 0.88)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fill(); ctx.stroke();

    ctx.beginPath(); ctx.roundRect(mx + 2, my + 2, mw - 4, mh - 4, 8); ctx.clip();

    const scale = Math.min((mw - 16) / stage.world.w, (mh - 16) / stage.world.h);
    const ox = mx + (mw - stage.world.w * scale) / 2;
    const oy = my + (mh - stage.world.h * scale) / 2;

    // Roads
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
    // AI dots
    ctx.fillStyle = '#f8fafc';
    aiCars.forEach((ai) => {
      ctx.beginPath(); ctx.arc(ox + ai.x * scale, oy + ai.y * scale, 2.5, 0, Math.PI * 2); ctx.fill();
    });
    // Player arrow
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

  render(ctx, stage, car, aiCars, peds, tlStates, simTime, blinkPhase, bsmL, bsmR) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const horizonY = H * 0.43;

    // Eye slightly forward in Porter II cab
    const cam = {
      x: car.x + Math.cos(car.angle) * 20,
      y: car.y + Math.sin(car.angle) * 20,
      angle: car.angle,
      cos: Math.cos(car.angle),
      sin: Math.sin(car.angle),
      h: this.camH
    };

    this.renderWorldFromCamera(ctx, stage, car, aiCars, peds, tlStates, simTime, W, H, cam, horizonY, this.fov);
    this.drawCabOverlay(ctx, stage, car, aiCars, blinkPhase, bsmL, bsmR, W, H);
    if (car.gear === -1) {
      this.drawReverseCamera(ctx, stage, car, aiCars, peds, tlStates, simTime, W, H);
    }
    this.drawMiniMap(ctx, stage, car, aiCars, tlStates, W, H);
  }
};
