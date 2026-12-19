// The Veyra caldera, painted in canvas: dusk sky, the volcano and its plume,
// basalt benches with lava cracks, the strip, sample rings and ash cells.
// Pseudo-3D chase view — the world slides past a plane that stays near centre.

export function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const lerp = (a, b, t) => a + (b - a) * t;

export function drawWorld(c, W, H, s) {
  const horizon = H * 0.42 + s.plane.pitch * H * 0.55;
  drawSky(c, W, H, horizon, s);
  drawStormWall(c, W, H, horizon, s);
  drawVolcano(c, W, H, horizon, s);
  drawClouds(c, W, H, horizon, s);
  drawGround(c, W, H, horizon, s);
  drawRunway(c, W, H, horizon, s);
  drawRings(c, W, H, horizon, s);
  drawAshCells(c, W, H, horizon, s);
  drawParticles(c, W, H, s);
}

function drawSky(c, W, H, horizon, s) {
  const g = c.createLinearGradient(0, 0, 0, horizon + 40);
  const dusk = s.sortieIndex >= 5 ? 1 : s.sortieIndex / 6;
  g.addColorStop(0, dusk > 0.7 ? '#1c2a4a' : '#2e4a72');
  g.addColorStop(0.45, dusk > 0.7 ? '#5a3a5e' : '#7a6a8a');
  g.addColorStop(0.78, '#d97b4a');
  g.addColorStop(1, '#f4b266');
  c.fillStyle = g; c.fillRect(0, 0, W, horizon + 42);
  // low sun, left of the volcano
  const sx = W * 0.16 - s.plane.lat * 30, sy = horizon - H * 0.16;
  const sg = c.createRadialGradient(sx, sy, 4, sx, sy, 130);
  sg.addColorStop(0, 'rgba(255,236,190,0.95)');
  sg.addColorStop(0.25, 'rgba(255,190,110,0.55)');
  sg.addColorStop(1, 'rgba(255,160,90,0)');
  c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 130, 0, 7); c.fill();
  c.fillStyle = '#ffe9bd'; c.beginPath(); c.arc(sx, sy, 26, 0, 7); c.fill();
  // early stars up high on later sorties
  if (s.sortieIndex >= 4) {
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const x = seeded(i * 3 + 1) * W, y = seeded(i * 7 + 2) * horizon * 0.5;
      c.fillRect(x, y, seeded(i) > 0.8 ? 2 : 1.4, 1.4);
    }
  }
}

function drawStormWall(c, W, H, horizon, s) {
  // Cyclone Vespera: a bruised wall of cloud eating the right horizon,
  // creeping left as the storm timer runs down.
  const closeness = 1 - Math.max(0, Math.min(1, s.stormLeft / 260));
  const wallX = W * (0.99 - closeness * 0.42);
  const g = c.createLinearGradient(wallX - 260, 0, W, 0);
  g.addColorStop(0, 'rgba(38,44,66,0)');
  g.addColorStop(0.55, 'rgba(34,40,62,0.82)');
  g.addColorStop(1, 'rgba(22,26,44,0.97)');
  c.fillStyle = g; c.fillRect(wallX - 260, 0, W - wallX + 260, horizon + 30);
  for (let i = 0; i < 26; i++) {
    const px = wallX + seeded(i * 11) * (W - wallX + 60) - 30;
    const py = seeded(i * 13 + 4) * horizon * 0.92;
    const r = 46 + seeded(i * 17) * 95;
    const cg = c.createRadialGradient(px, py, 4, px, py, r);
    const shade = i % 3 === 0 ? '70,78,104' : '44,50,74';
    cg.addColorStop(0, `rgba(${shade},0.85)`);
    cg.addColorStop(1, `rgba(${shade},0)`);
    c.fillStyle = cg; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
  }
  // rain streaks slanting under the wall
  c.strokeStyle = 'rgba(170,190,220,0.35)'; c.lineWidth = 1.4;
  c.beginPath();
  for (let i = 0; i < 60; i++) {
    const rx = wallX + seeded(i * 19 + Math.floor(s.time * 2)) * (W - wallX);
    const ry = horizon * 0.55 + seeded(i * 23) * horizon * 0.5;
    c.moveTo(rx, ry); c.lineTo(rx - 14, ry + 34);
  }
  c.stroke();
  // lightning flicker deep in the wall
  if (seeded(Math.floor(s.time * 1.7)) > 0.86) {
    c.strokeStyle = 'rgba(255,244,190,0.9)'; c.lineWidth = 2.4;
    const lx = wallX + 90 + seeded(Math.floor(s.time * 1.7) + 9) * 160;
    c.beginPath(); c.moveTo(lx, horizon * 0.3);
    c.lineTo(lx - 16, horizon * 0.52); c.lineTo(lx + 8, horizon * 0.55);
    c.lineTo(lx - 22, horizon * 0.82); c.stroke();
  }
}

function drawVolcano(c, W, H, horizon, s) {
  const vx = W * 0.25 - s.plane.lat * 46;
  const peakY = horizon - H * 0.265;
  const baseHalf = W * 0.235;
  // far rim ridge
  c.fillStyle = '#4a3d55';
  c.beginPath();
  c.moveTo(0, horizon + 6);
  for (let x = 0; x <= W; x += 64) {
    c.lineTo(x, horizon - 26 - seeded(x * 0.13) * 54 - Math.max(0, 60 - Math.abs(x - vx) * 0.12));
  }
  c.lineTo(W, horizon + 6); c.closePath(); c.fill();
  // the cone itself, sunlit left face, shadowed right
  const cone = (x0, x1, col) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(vx - 34, peakY); c.lineTo(vx + 34, peakY);
    c.lineTo(x1, horizon + 14); c.lineTo(x0, horizon + 14);
    c.closePath(); c.fill();
  };
  cone(vx - baseHalf, vx + 6, '#6b4a4a');
  cone(vx - 6, vx + baseHalf * 0.92, '#3d3049');
  // snow-and-ash cap streaks
  c.strokeStyle = 'rgba(240,226,210,0.5)'; c.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const t = i / 8, gx = vx - 30 + t * 60;
    c.beginPath(); c.moveTo(gx, peakY + 4);
    c.lineTo(gx + (t - 0.5) * 150, peakY + 66 + seeded(i * 5) * 40); c.stroke();
  }
  // lava threads down the flank
  c.strokeStyle = 'rgba(255,120,50,0.85)'; c.lineWidth = 2.6;
  for (let i = 0; i < 5; i++) {
    let lx = vx - 18 + i * 10, ly = peakY + 8;
    c.beginPath(); c.moveTo(lx, ly);
    for (let k = 0; k < 6; k++) {
      lx += (seeded(i * 31 + k) - 0.35) * 46; ly += 26 + seeded(i * 7 + k) * 16;
      c.lineTo(lx, ly);
    }
    c.stroke();
  }
  // glowing crater
  const cg = c.createRadialGradient(vx, peakY, 2, vx, peakY, 60);
  cg.addColorStop(0, 'rgba(255,190,90,0.95)');
  cg.addColorStop(1, 'rgba(255,110,40,0)');
  c.fillStyle = cg; c.beginPath(); c.arc(vx, peakY, 60, 0, 7); c.fill();
  // the ash plume: stacked puffs leaning with the wind, lit orange beneath
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const px = vx + t * t * W * 0.34 + Math.sin(s.time * 0.4 + i) * 8;
    const py = peakY - 8 - t * H * 0.085;
    const r = 22 + t * 78;
    const pg = c.createRadialGradient(px, py + r * 0.3, 4, px, py, r);
    pg.addColorStop(0, `rgba(255,${150 - t * 40},90,${0.5 - t * 0.16})`);
    pg.addColorStop(0.45, `rgba(92,80,98,${0.78 - t * 0.26})`);
    pg.addColorStop(1, 'rgba(80,72,90,0)');
    c.fillStyle = pg; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
  }
}

function drawClouds(c, W, H, horizon, s) {
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? 12 : 8;
    for (let i = 0; i < n; i++) {
      const drift = (s.time * (3 + layer * 5) + seeded(i * 41 + layer * 7) * W * 1.4) % (W * 1.4);
      const x = W * 1.2 - drift - s.plane.lat * (20 + layer * 40);
      const y = horizon * (0.16 + seeded(i * 43 + layer) * 0.55) - layer * 26;
      const r = (34 + seeded(i * 47) * 60) * (1 + layer * 0.7);
      const g = c.createRadialGradient(x, y, 4, x, y, r);
      const warm = layer === 0 ? '255,205,170' : '235,220,225';
      g.addColorStop(0, `rgba(${warm},${0.5 - layer * 0.14})`);
      g.addColorStop(1, `rgba(${warm},0)`);
      c.fillStyle = g;
      c.beginPath(); c.ellipse(x, y, r * 1.7, r * 0.52, 0, 0, 7); c.fill();
    }
  }
}

function groundY(horizon, H, depth) { // depth 0 = horizon, 1 = under the camera
  return horizon + Math.pow(depth, 1.9) * (H - horizon + 60);
}

function drawGround(c, W, H, horizon, s) {
  const g = c.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, '#7a5a4a');
  g.addColorStop(0.35, '#5d4638');
  g.addColorStop(1, '#33261f');
  c.fillStyle = g; c.fillRect(0, horizon, W, H - horizon);
  const cx = W / 2 - s.plane.lat * W * 0.30;
  const scroll = (s.plane.along * 2.2) % 1;
  // basalt bench bands rushing toward the camera
  for (let i = 0; i < 22; i++) {
    const d0 = (i + scroll) / 22, d1 = (i + 1 + scroll) / 22;
    const y0 = groundY(horizon, H, d0), y1 = groundY(horizon, H, d1);
    const band = Math.floor(s.plane.along * 2.2) + i;
    c.fillStyle = band % 3 === 0 ? 'rgba(46,36,34,0.55)' : band % 3 === 1 ? 'rgba(112,78,54,0.35)' : 'rgba(84,66,52,0.4)';
    c.fillRect(0, y0, W, Math.max(1, y1 - y0));
    // lava cracks glowing in some bands
    if (seeded(band * 3.7) > 0.55) {
      c.strokeStyle = `rgba(255,${110 + seeded(band) * 60},40,${0.25 + d0 * 0.6})`;
      c.lineWidth = 1 + d0 * 3;
      c.beginPath();
      let lx = seeded(band * 9.1) * W;
      c.moveTo(lx, y0);
      for (let k = 0; k < 4; k++) { lx += (seeded(band + k * 3) - 0.5) * 190; c.lineTo(lx, lerp(y0, y1, (k + 1) / 4)); }
      c.stroke();
    }
    // scattered basalt columns / boulders
    for (let k = 0; k < 5; k++) {
      const bx = seeded(band * 13 + k * 7) * W;
      const bh = 3 + d0 * d0 * 46 * (0.5 + seeded(band + k));
      c.fillStyle = 'rgba(30,24,26,0.75)';
      c.fillRect(bx, y1 - bh, 3 + d0 * 12, bh);
      c.fillStyle = 'rgba(255,170,110,0.35)';
      c.fillRect(bx, y1 - bh, 2, bh);
    }
  }
  // perspective furrows converging on the course line
  c.strokeStyle = 'rgba(20,16,14,0.18)'; c.lineWidth = 2;
  for (let i = -9; i <= 9; i++) {
    c.beginPath();
    c.moveTo(cx + i * W * 0.035, horizon + 2);
    c.lineTo(cx + i * W * 0.34, H + 20);
    c.stroke();
  }
  // the lava lake, left of course
  const lakeX = cx - W * 0.38, lakeY = groundY(horizon, H, 0.24);
  const lg = c.createRadialGradient(lakeX, lakeY, 6, lakeX, lakeY, W * 0.20);
  lg.addColorStop(0, 'rgba(255,170,70,0.9)');
  lg.addColorStop(0.6, 'rgba(230,90,35,0.75)');
  lg.addColorStop(1, 'rgba(160,50,25,0)');
  c.fillStyle = lg;
  c.beginPath(); c.ellipse(lakeX, lakeY, W * 0.13, H * 0.034, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(60,30,20,0.8)'; c.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.ellipse(lakeX, lakeY, W * (0.05 + i * 0.026), H * (0.014 + i * 0.008), 0, seeded(i) * 3, seeded(i) * 3 + 4);
    c.stroke();
  }
  // sulphur mineral pools, teal against the basalt
  for (let i = 0; i < 5; i++) {
    const px = cx + (seeded(i * 53 + 2) - 0.5) * W * 1.15;
    const py = groundY(horizon, H, 0.18 + seeded(i * 59) * 0.5);
    const pr = W * (0.035 + seeded(i * 61) * 0.05);
    const pg = c.createRadialGradient(px, py, 2, px, py, pr);
    pg.addColorStop(0, 'rgba(94,216,196,0.75)');
    pg.addColorStop(0.7, 'rgba(52,150,140,0.5)');
    pg.addColorStop(1, 'rgba(40,110,105,0)');
    c.fillStyle = pg;
    c.beginPath(); c.ellipse(px, py, pr, pr * 0.26, 0, 0, 7); c.fill();
  }
  // the sulphur road winding to the camp
  c.strokeStyle = 'rgba(232,205,160,0.5)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx - W * 0.42, H + 10);
  c.quadraticCurveTo(cx - W * 0.18, groundY(horizon, H, 0.55), cx + W * 0.10, groundY(horizon, H, 0.36));
  c.quadraticCurveTo(cx + W * 0.24, groundY(horizon, H, 0.28), cx + W * 0.30, horizon + 8);
  c.stroke();
  // survey camp: tents, tower, windsock near the strip
  drawCamp(c, W, H, horizon, s, cx);
}

function drawCamp(c, W, H, horizon, s, cx) {
  const baseY = groundY(horizon, H, 0.42);
  const bx = cx + W * 0.185;
  const scale = 0.8 + Math.max(0, 1 - Math.abs(s.plane.along - s.courseLen) / 6) * 0.7;
  // hangar
  c.fillStyle = '#3a3f4a';
  c.beginPath();
  c.moveTo(bx, baseY); c.lineTo(bx, baseY - 34 * scale);
  c.quadraticCurveTo(bx + 52 * scale, baseY - 62 * scale, bx + 104 * scale, baseY - 34 * scale);
  c.lineTo(bx + 104 * scale, baseY); c.closePath(); c.fill();
  c.fillStyle = '#ffd98a';
  for (let i = 0; i < 4; i++) c.fillRect(bx + (12 + i * 24) * scale, baseY - 24 * scale, 11 * scale, 13 * scale);
  // tower with lit cab — Ines is in there
  const tx = bx + 132 * scale;
  c.fillStyle = '#2c3038'; c.fillRect(tx, baseY - 78 * scale, 15 * scale, 78 * scale);
  c.fillStyle = '#ffe2a0'; c.fillRect(tx - 7 * scale, baseY - 96 * scale, 29 * scale, 20 * scale);
  c.fillStyle = '#23262e'; c.fillRect(tx - 9 * scale, baseY - 102 * scale, 33 * scale, 7 * scale);
  if (Math.floor(s.time * 1.4) % 2 === 0) {
    c.fillStyle = '#ff5545'; c.beginPath(); c.arc(tx + 7 * scale, baseY - 108 * scale, 4, 0, 7); c.fill();
  }
  // tents
  for (let i = 0; i < 4; i++) {
    const ex = bx - (40 + i * 34) * scale, ey = baseY + 4 * scale;
    c.fillStyle = i % 2 ? '#c96f3a' : '#8a9a5b';
    c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + 13 * scale, ey - 20 * scale);
    c.lineTo(ex + 26 * scale, ey); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,220,150,0.9)';
    c.beginPath(); c.moveTo(ex + 9 * scale, ey); c.lineTo(ex + 13 * scale, ey - 11 * scale);
    c.lineTo(ex + 17 * scale, ey); c.closePath(); c.fill();
  }
  // windsock, streaming with the crosswind
  const wx = cx - W * 0.20, wy = groundY(horizon, H, 0.5);
  c.strokeStyle = '#d8d2c4'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx, wy - 64); c.stroke();
  const flap = Math.sin(s.time * 7) * 5;
  c.fillStyle = '#e86a2e';
  c.beginPath(); c.moveTo(wx, wy - 64);
  c.lineTo(wx + 52, wy - 58 + flap); c.lineTo(wx + 52, wy - 46 + flap);
  c.lineTo(wx, wy - 50); c.closePath(); c.fill();
  c.fillStyle = '#f4ead8'; c.fillRect(wx + 18, wy - 62 + flap * 0.4, 12, 13);
}

export function projectAhead(W, H, horizon, s, distNm, latNm, altFt) {
  // Where a point ahead of the plane lands on screen.
  const d = Math.max(0.04, distNm);
  const scale = 1 / (0.22 + d * 0.85);
  const x = W / 2 + (latNm - s.plane.lat) * W * 0.34 * scale - s.plane.bank * 60 * scale;
  const y = horizon + (s.plane.altFt - altFt) * 0.045 * scale + (1 - scale) * H * 0.10;
  return { x, y, scale };
}

function drawRunway(c, W, H, horizon, s) {
  const dist = s.courseLen - s.plane.along;
  if (dist > 7) return;
  const near = projectAhead(W, H, horizon, s, Math.max(0.12, dist), 0, 0);
  const far = projectAhead(W, H, horizon, s, Math.max(0.4, dist + 1.1), 0, 0);
  const wNear = 190 * near.scale + 30, wFar = 190 * far.scale + 8;
  const yNear = Math.min(H + 40, near.y + 120 * near.scale);
  // strip surface
  c.fillStyle = '#26262b';
  c.beginPath();
  c.moveTo(near.x - wNear, yNear); c.lineTo(near.x + wNear, yNear);
  c.lineTo(far.x + wFar, far.y); c.lineTo(far.x - wFar, far.y);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(240,230,210,0.85)'; c.lineWidth = Math.max(1.5, 4 * near.scale);
  c.beginPath();
  c.moveTo(near.x - wNear, yNear); c.lineTo(far.x - wFar, far.y);
  c.moveTo(near.x + wNear, yNear); c.lineTo(far.x + wFar, far.y);
  c.stroke();
  // centreline dashes + threshold bars
  c.fillStyle = 'rgba(245,240,225,0.92)';
  for (let i = 0; i < 9; i++) {
    const t = i / 9, t2 = t + 0.045;
    const p1 = projectAhead(W, H, horizon, s, Math.max(0.12, dist + t * 1.1), 0, 0);
    const p2 = projectAhead(W, H, horizon, s, Math.max(0.12, dist + t2 * 1.1), 0, 0);
    const wdt = Math.max(1.5, 9 * p1.scale);
    c.beginPath();
    c.moveTo(p1.x - wdt, p1.y + 120 * p1.scale); c.lineTo(p1.x + wdt, p1.y + 120 * p1.scale);
    c.lineTo(p2.x + wdt * 0.7, p2.y + 120 * p2.scale); c.lineTo(p2.x - wdt * 0.7, p2.y + 120 * p2.scale);
    c.closePath(); c.fill();
  }
  // edge lights, amber, marching into the murk
  for (let i = 0; i <= 10; i++) {
    const p = projectAhead(W, H, horizon, s, Math.max(0.12, dist + (i / 10) * 1.1), 0, 0);
    const wdt = 190 * p.scale + 14;
    const yy = p.y + 120 * p.scale;
    const r = Math.max(1.6, 5.5 * p.scale);
    for (const side of [-1, 1]) {
      const lg = c.createRadialGradient(p.x + side * wdt, yy, 1, p.x + side * wdt, yy, r * 3.4);
      lg.addColorStop(0, 'rgba(255,205,110,0.95)');
      lg.addColorStop(1, 'rgba(255,170,70,0)');
      c.fillStyle = lg; c.beginPath(); c.arc(p.x + side * wdt, yy, r * 3.4, 0, 7); c.fill();
    }
  }
  // PAPI lights: two red two white means on glidepath
  const papi = projectAhead(W, H, horizon, s, Math.max(0.3, dist + 0.25), -0.16, 0);
  const idealAlt = Math.max(0, dist) * 320;
  const diff = s.plane.altFt - idealAlt;
  const whites = diff > 260 ? 4 : diff > 90 ? 3 : diff > -90 ? 2 : diff > -260 ? 1 : 0;
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i < whites ? '#fff6e0' : '#ff4030';
    c.beginPath(); c.arc(papi.x + i * 15, papi.y + 60 * papi.scale, 4.6, 0, 7); c.fill();
  }
}

function drawRings(c, W, H, horizon, s) {
  s.rings.forEach((ring, i) => {
    if (ring.done) return;
    const dist = ring.along - s.plane.along;
    if (dist < -0.2 || dist > 8) return;
    const p = projectAhead(W, H, horizon, s, Math.max(0.1, dist), ring.lat, ring.altFt);
    const r = Math.max(9, 118 * p.scale);
    const isNext = i === s.nextRing;
    const fade = s.damage.windshield && dist > 1.2 ? 0.35 : 1;
    c.save(); c.globalAlpha = fade;
    // glow halo
    const g = c.createRadialGradient(p.x, p.y, r * 0.7, p.x, p.y, r * 1.5);
    g.addColorStop(0, 'rgba(90,230,200,0)');
    g.addColorStop(0.8, isNext ? 'rgba(90,230,200,0.35)' : 'rgba(120,180,255,0.22)');
    g.addColorStop(1, 'rgba(90,230,200,0)');
    c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, r * 1.5, 0, 7); c.fill();
    c.strokeStyle = isNext ? '#5ff0c8' : '#7fb8e8';
    c.lineWidth = Math.max(2.5, 9 * p.scale);
    c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = Math.max(1.2, 3 * p.scale);
    c.beginPath(); c.arc(p.x, p.y, r * 0.88, 0, 7); c.stroke();
    // spinning sample vanes on the ring
    for (let k = 0; k < 6; k++) {
      const a = s.time * 1.6 + k * Math.PI / 3;
      const vx = p.x + Math.cos(a) * r, vy = p.y + Math.sin(a) * r;
      c.fillStyle = '#ffd98a';
      c.beginPath(); c.arc(vx, vy, Math.max(2, 7 * p.scale), 0, 7); c.fill();
    }
    if (isNext && dist > 0.25) {
      c.font = `700 ${Math.max(13, 22 * p.scale)}px system-ui, sans-serif`;
      c.textAlign = 'center';
      c.fillStyle = 'rgba(10,16,20,0.65)';
      const label = `SAMPLE RING ${i + 1} · ${dist.toFixed(1)} NM · ${ring.altFt.toLocaleString()} FT`;
      const tw = c.measureText(label).width;
      c.fillRect(p.x - tw / 2 - 8, p.y - r - 34 * p.scale, tw + 16, 26 * p.scale + 6);
      c.fillStyle = '#c8ffe9';
      c.fillText(label, p.x, p.y - r - 34 * p.scale + 20 * p.scale + 4);
    }
    c.restore();
  });
}

function drawAshCells(c, W, H, horizon, s) {
  s.ashCells.forEach((cell) => {
    const dist = cell.along - s.plane.along;
    if (dist < -0.3 || dist > 8) return;
    const p = projectAhead(W, H, horizon, s, Math.max(0.15, dist), cell.lat, cell.altFt);
    const r = Math.max(16, 150 * p.scale);
    for (let i = 0; i < 12; i++) {
      const px = p.x + (seeded(cell.seed + i * 3) - 0.5) * r * 1.5;
      const py = p.y + (seeded(cell.seed + i * 5) - 0.5) * r * 0.9;
      const pr = r * (0.34 + seeded(cell.seed + i) * 0.4);
      const g = c.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(0, 'rgba(38,32,40,0.96)');
      g.addColorStop(0.7, 'rgba(58,48,54,0.78)');
      g.addColorStop(1, 'rgba(80,66,66,0)');
      c.fillStyle = g; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill();
    }
    // ember sparks inside the cell
    c.fillStyle = 'rgba(255,150,70,0.9)';
    for (let i = 0; i < 14; i++) {
      const px = p.x + (seeded(cell.seed * 2 + i * 7 + Math.floor(s.time * 3)) - 0.5) * r * 1.4;
      const py = p.y + (seeded(cell.seed * 3 + i * 11) - 0.5) * r * 0.8;
      c.fillRect(px, py, 2.4, 2.4);
    }
  });
}

function drawParticles(c, W, H, s) {
  // cinders streaming past the camera, faster with airspeed
  const n = 46;
  c.fillStyle = 'rgba(255,190,130,0.75)';
  for (let i = 0; i < n; i++) {
    const speed = 0.25 + s.plane.speedKt / 260;
    const t = (seeded(i * 29) + s.time * speed * (0.6 + seeded(i * 31))) % 1;
    const ang = seeded(i * 37) * Math.PI * 2;
    const rad = t * Math.max(W, H) * 0.72;
    const x = W / 2 + Math.cos(ang) * rad;
    const y = H * 0.46 + Math.sin(ang) * rad * 0.62;
    const len = 2 + t * 15;
    c.globalAlpha = 0.15 + t * 0.6;
    c.fillRect(x, y, len, 1.8);
  }
  c.globalAlpha = 1;
}
