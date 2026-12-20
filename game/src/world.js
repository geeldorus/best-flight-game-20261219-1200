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
  drawTown(c, W, H, horizon, s);
  drawRunway(c, W, H, horizon, s);
  drawRings(c, W, H, horizon, s);
  drawAshCells(c, W, H, horizon, s);
  drawRival(c, W, H, horizon, s);
  if (s.mode === 'fly' || s.mode === 'landing') drawSceneLabels(c, W, H, horizon, s);
  drawParticles(c, W, H, s);
}

// Small in-world tag: dark plate, two lines, leader to the thing it names.
function sceneTag(c, x, y, w, line1, line2, col, leadX, leadY) {
  c.strokeStyle = 'rgba(255,220,170,0.65)'; c.lineWidth = 1.6;
  c.setLineDash([5, 4]);
  c.beginPath(); c.moveTo(x + w / 2, y + 21); c.lineTo(leadX, leadY); c.stroke();
  c.setLineDash([]);
  c.fillStyle = 'rgba(10,14,20,0.78)';
  c.beginPath(); c.roundRect(x, y, w, 42, 8); c.fill();
  c.strokeStyle = col; c.lineWidth = 1.4;
  c.beginPath(); c.roundRect(x, y, w, 42, 8); c.stroke();
  c.textAlign = 'left';
  c.font = '800 13px system-ui, sans-serif'; c.fillStyle = '#f2ead8';
  c.fillText(line1, x + 11, y + 18);
  c.font = '650 11.5px system-ui, sans-serif'; c.fillStyle = '#b9c2cc';
  c.fillText(line2, x + 11, y + 34);
}

function drawSceneLabels(c, W, H, horizon, s) {
  const vx = W * 0.27 - s.plane.lat * 46;
  const peakY = horizon - H * 0.265;
  // the plume, leaning onto the strip, named where it hangs
  sceneTag(c, W * 0.335, 84, 308,
    'ASH PLUME · LEANING ONTO THE STRIP',
    'counter: stay below 1,200 ft or swing LEFT',
    'rgba(255,150,80,0.8)', vx + W * 0.27, peakY - 42);
  // Vespera's front, with its distance, advancing over the right horizon
  const frontNm = (s.stormLeft / 60 * 1.5).toFixed(1);
  const shut = `${Math.floor(s.stormLeft / 60)}:${String(Math.ceil(s.stormLeft % 60)).padStart(2, '0')}`;
  sceneTag(c, W * 0.56, 138, 196,
    `VESPERA FRONT ${frontNm} NM`,
    `rain closing · shuts ${shut}`,
    'rgba(150,175,230,0.8)', W * 0.70, 92);
  // nearest ash cell, labelled in the scene itself
  if (s.threat && s.threat.name === 'ASH CELL') {
    let cell = null, best = 1e9;
    for (const cl of s.ashCells) {
      const d = cl.along - s.plane.along;
      if (d > -0.2 && d < best) { best = d; cell = cl; }
    }
    if (cell) {
      const p = projectAhead(W, H, horizon, s, Math.max(0.15, best), cell.lat, cell.altFt);
      const swing = cell.lat > s.plane.lat ? 'LEFT' : 'RIGHT';
      sceneTag(c, Math.max(336, Math.min(W - 640, p.x - 120)), 140, 252,
        `ASH CELL ${best.toFixed(1)} NM · ${s.threat.state}`,
        `counter: swing ${swing} or drop below 1,200 ft`,
        'rgba(255,106,85,0.85)', p.x, p.y - 60);
    }
  }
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
  const closeness = 1 - Math.max(0, Math.min(1, s.stormLeft / 300));
  const wallX = W * (0.99 - closeness * 0.46);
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
  const vx = W * 0.27 - s.plane.lat * 46;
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
  // the ash plume: stacked puffs leaning with the wind, lit orange beneath,
  // its head hanging over the strip — the twist you can see closing in
  for (let i = 0; i < 44; i++) {
    const t = i / 43;
    const px = vx + t * t * W * 0.30 + Math.sin(s.time * 0.4 + i) * 9;
    const py = peakY - 8 - t * H * 0.075 + t * t * H * 0.05;
    const r = 27 + t * 104;
    const pg = c.createRadialGradient(px, py + r * 0.3, 4, px, py, r);
    pg.addColorStop(0, `rgba(255,${150 - t * 40},90,${0.55 - t * 0.18})`);
    pg.addColorStop(0.4, `rgba(48,40,58,${0.97 - t * 0.28})`);
    pg.addColorStop(1, 'rgba(58,50,68,0)');
    c.fillStyle = pg; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
  }
  // ash curtain falling from the plume head toward the strip, ember-lit
  const headX = vx + W * 0.30, headY = peakY - H * 0.025;
  for (let i = 0; i < 90; i++) {
    const fx = headX - 150 + seeded(i * 7 + 3) * 300;
    const fall = (seeded(i * 11 + 5) + s.time * 0.05) % 1;
    const fy = headY + 30 + fall * (horizon - headY - 10);
    c.fillStyle = `rgba(${200 + seeded(i) * 55},${130 + seeded(i * 3) * 60},80,${0.5 * (1 - fall)})`;
    c.fillRect(fx + fall * 46, fy, 2.6, 7 + fall * 10);
  }
  const cg2 = c.createLinearGradient(headX - 170, 0, headX + 170, 0);
  cg2.addColorStop(0, 'rgba(52,44,58,0)');
  cg2.addColorStop(0.5, 'rgba(52,44,58,0.5)');
  cg2.addColorStop(1, 'rgba(52,44,58,0)');
  c.fillStyle = cg2;
  c.fillRect(headX - 170, headY + 24, 340, horizon - headY - 8);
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
  // terraced fields and crop patches filling the mid-ground both sides:
  // the caldera is farmed, not empty — contour bands, irrigation glints
  for (let row = 0; row < 7; row++) {
    const d0 = 0.10 + row * 0.075, d1 = d0 + 0.07;
    const y0 = groundY(horizon, H, d0), y1 = groundY(horizon, H, d1);
    const gap = 46 + row * 30;
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? -20 : cx + gap;
      const x1 = side < 0 ? cx - gap : W + 20;
      const cols = ['rgba(94,122,62,0.55)', 'rgba(168,140,72,0.5)',
        'rgba(70,104,66,0.55)', 'rgba(140,108,58,0.5)'];
      c.fillStyle = cols[(row + (side > 0 ? 2 : 0)) % 4];
      c.beginPath();
      c.moveTo(x0, y0); c.lineTo(x1, y0 + (side < 0 ? 5 : -3));
      c.lineTo(x1, y1); c.lineTo(x0, y1 + 4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(38,30,24,0.55)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x0, y1); c.lineTo(x1, y1); c.stroke();
      // crop rows
      c.strokeStyle = 'rgba(30,42,26,0.35)'; c.lineWidth = 1.2;
      for (let k = 1; k < 4; k++) {
        const yy = y0 + (y1 - y0) * k / 4;
        c.beginPath(); c.moveTo(x0 + 8, yy); c.lineTo(x1 - 8, yy + (side < 0 ? 3 : -2)); c.stroke();
      }
      // irrigation channel glinting along some terraces
      if (row % 2 === 0) {
        c.strokeStyle = 'rgba(140,220,210,0.5)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x0 + 14, y0 + 3); c.lineTo(x1 - 14, y0 + 1); c.stroke();
      }
    }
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

// The caldera town the sample is for: lit windows, a clock tower, parked
// survey twins, ground crew, carts on the sulphur road, boats on the pool.
// Three perspective rows flanking the strip so the mid-ground is inhabited.
function drawTown(c, W, H, horizon, s) {
  const cx = W / 2 - s.plane.lat * W * 0.30;
  const roofCols = ['#7a3b2e', '#5d4a68', '#8a5a34', '#4a5d6b', '#96422e'];
  const wallCols = ['#cbb79a', '#b7a58e', '#d8c4a4', '#a89a88', '#c4a888'];
  const rows = [
    { dy: 30, n: 30, hMin: 13, hMax: 22, gap: 52 },
    { dy: 66, n: 24, hMin: 20, hMax: 34, gap: 88 },
    { dy: 116, n: 19, hMin: 36, hMax: 58, gap: 148 },
  ];
  rows.forEach((row, ri) => {
    const baseY = horizon + row.dy;
    // street with lamps along the row
    c.strokeStyle = 'rgba(30,26,28,0.6)'; c.lineWidth = 3 + ri * 2;
    c.beginPath(); c.moveTo(0, baseY + 3); c.lineTo(W, baseY + 3); c.stroke();
    for (let i = 0; i < row.n; i++) {
      const hx = seeded(ri * 101 + i * 13 + 7) * W;
      if (Math.abs(hx - cx) < row.gap) continue; // keep the strip clear
      const hw = (16 + seeded(i * 7 + ri) * 20) * (1 + ri * 0.45);
      const hh = row.hMin + seeded(i * 11 + ri * 3) * (row.hMax - row.hMin);
      c.fillStyle = wallCols[Math.floor(seeded(i * 5 + ri) * wallCols.length)];
      c.fillRect(hx, baseY - hh, hw, hh);
      c.fillStyle = roofCols[Math.floor(seeded(i * 9 + ri) * roofCols.length)];
      c.beginPath();
      c.moveTo(hx - 3, baseY - hh); c.lineTo(hx + hw / 2, baseY - hh - hh * 0.42);
      c.lineTo(hx + hw + 3, baseY - hh); c.closePath(); c.fill();
      // lit windows — people are home, waiting on the warning
      const wins = 2 + Math.floor(seeded(i * 17 + ri) * 4);
      for (let k = 0; k < wins; k++) {
        const wx = hx + 3 + seeded(i * 23 + k * 7 + ri) * (hw - 8);
        const wy = baseY - hh + 4 + seeded(i * 29 + k * 3) * (hh - 10);
        c.fillStyle = seeded(k + i) > 0.25 ? '#ffd98a' : '#9fd4e8';
        c.fillRect(wx, wy, 3.4 + ri, 4.4 + ri);
      }
      if (seeded(i * 31 + ri) > 0.72) { // chimney smoke
        c.fillStyle = 'rgba(220,215,210,0.35)';
        c.beginPath();
        c.arc(hx + hw * 0.75, baseY - hh - hh * 0.5, 4 + ri * 2, 0, 7); c.fill();
      }
    }
    for (let i = 0; i < 16; i++) { // street lamps
      const lx = seeded(ri * 57 + i * 19) * W;
      if (Math.abs(lx - cx) < row.gap - 8) continue;
      const lg = c.createRadialGradient(lx, baseY - 6 - ri * 4, 1, lx, baseY - 6 - ri * 4, 13 + ri * 5);
      lg.addColorStop(0, 'rgba(255,210,130,0.9)'); lg.addColorStop(1, 'rgba(255,190,100,0)');
      c.fillStyle = lg; c.beginPath(); c.arc(lx, baseY - 6 - ri * 4, 13 + ri * 5, 0, 7); c.fill();
    }
  });
  // clock tower, left of the strip — the town's heartbeat
  const tx = cx - 212, ty = horizon + 104;
  c.fillStyle = '#8a7a68'; c.fillRect(tx, ty - 96, 30, 96);
  c.fillStyle = '#5d4a68';
  c.beginPath(); c.moveTo(tx - 5, ty - 96); c.lineTo(tx + 15, ty - 128);
  c.lineTo(tx + 35, ty - 96); c.closePath(); c.fill();
  c.fillStyle = '#ffe9bd'; c.beginPath(); c.arc(tx + 15, ty - 80, 11, 0, 7); c.fill();
  c.strokeStyle = '#3a2e22'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(tx + 15, ty - 80); c.lineTo(tx + 15, ty - 88);
  c.moveTo(tx + 15, ty - 80); c.lineTo(tx + 21, ty - 77); c.stroke();
  c.fillStyle = '#ffd98a'; c.fillRect(tx + 9, ty - 52, 12, 16);
  // water tower, right side
  const wx2 = cx + 238, wy2 = horizon + 92;
  c.strokeStyle = '#4a4038'; c.lineWidth = 4;
  c.beginPath();
  c.moveTo(wx2 - 16, wy2); c.lineTo(wx2 - 8, wy2 - 52);
  c.moveTo(wx2 + 16, wy2); c.lineTo(wx2 + 8, wy2 - 52); c.stroke();
  c.fillStyle = '#6b7d8a';
  c.beginPath(); c.ellipse(wx2, wy2 - 64, 27, 17, 0, 0, 7); c.fill();
  c.fillStyle = '#54636e'; c.fillRect(wx2 - 27, wy2 - 64, 54, 7);
  // sulphur pool with boats, left mid-ground
  const poolX = cx - 252, poolY = horizon + 58;
  const pg = c.createRadialGradient(poolX, poolY, 4, poolX, poolY, 96);
  pg.addColorStop(0, 'rgba(110,230,210,0.85)'); pg.addColorStop(1, 'rgba(40,120,115,0)');
  c.fillStyle = pg;
  c.beginPath(); c.ellipse(poolX, poolY, 96, 21, 0, 0, 7); c.fill();
  for (let i = 0; i < 3; i++) {
    const bx = poolX - 52 + i * 48, by = poolY - 3 + (i % 2) * 6;
    c.fillStyle = '#3a2e26';
    c.beginPath(); c.moveTo(bx - 15, by); c.lineTo(bx + 15, by);
    c.lineTo(bx + 9, by + 7); c.lineTo(bx - 9, by + 7); c.closePath(); c.fill();
    c.strokeStyle = '#d8d2c4'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - 20); c.stroke();
    c.fillStyle = i % 2 ? '#f2ead8' : '#e86a2e';
    c.beginPath(); c.moveTo(bx, by - 20); c.lineTo(bx + 11, by - 2); c.lineTo(bx, by - 2);
    c.closePath(); c.fill();
    c.fillStyle = '#ffd98a'; c.fillRect(bx - 2, by - 4, 4, 4);
  }
  // parked survey twins waiting out the storm, both sides of the strip
  drawParkedTwin(c, cx - 302, horizon + 140, 1, '#4f7d8c');
  drawParkedTwin(c, cx + 262, horizon + 166, -1, '#c73e54');
  // ground crew in hi-vis + follow-me truck with flashing beacon
  drawCrew(c, cx - 168, horizon + 176, s, 6);
  drawCrew(c, cx + 176, horizon + 182, s, 5);
  const trx = cx + 128, tryY = horizon + 190;
  c.fillStyle = '#e8b13c'; c.fillRect(trx, tryY - 17, 46, 15);
  c.fillStyle = '#27313d'; c.fillRect(trx + 32, tryY - 26, 15, 11);
  c.fillStyle = '#17191d';
  c.beginPath(); c.arc(trx + 10, tryY - 1, 6, 0, 7); c.arc(trx + 37, tryY - 1, 6, 0, 7); c.fill();
  if (Math.floor(s.time * 2.2) % 2 === 0) {
    c.fillStyle = '#ffb35c'; c.beginPath(); c.arc(trx + 39, tryY - 30, 5, 0, 7); c.fill();
  }
  // carts with headlights on the sulphur road
  for (let i = 0; i < 3; i++) {
    const gx = cx - 330 + i * 92, gy = horizon + 148 + i * 17;
    c.fillStyle = '#5d4a38'; c.fillRect(gx, gy - 11, 30, 11);
    c.fillStyle = '#17191d';
    c.beginPath(); c.arc(gx + 7, gy + 1, 5, 0, 7); c.arc(gx + 24, gy + 1, 5, 0, 7); c.fill();
    const hg = c.createRadialGradient(gx + 32, gy - 6, 1, gx + 32, gy - 6, 17);
    hg.addColorStop(0, 'rgba(255,236,190,0.95)'); hg.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = hg; c.beginPath(); c.arc(gx + 32, gy - 6, 17, 0, 7); c.fill();
  }
}

function drawParkedTwin(c, x, y, flip, paint) {
  c.save(); c.translate(x, y); c.scale(flip, 1);
  c.fillStyle = 'rgba(10,8,8,0.35)';
  c.beginPath(); c.ellipse(0, 6, 62, 8, 0, 0, 7); c.fill();
  c.fillStyle = paint;
  c.beginPath(); c.ellipse(0, -14, 46, 13, 0, 0, 7); c.fill(); // fuselage
  c.fillRect(-58, -30, 104, 8); // wing
  c.fillRect(-50, -44, 7, 22); // fin
  c.fillStyle = '#1d2733';
  c.beginPath(); c.ellipse(30, -20, 13, 7, 0, 0, 7); c.fill(); // glass
  c.fillStyle = '#ffe2a0'; c.fillRect(-16, -19, 6, 6); c.fillRect(-4, -19, 6, 6);
  c.strokeStyle = '#c9ced6'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-24, -6); c.lineTo(-24, 4); c.moveTo(24, -6); c.lineTo(24, 4); c.stroke();
  c.fillStyle = '#17191d';
  c.beginPath(); c.arc(-24, 6, 6, 0, 7); c.arc(24, 6, 6, 0, 7); c.fill();
  c.restore();
}

function drawCrew(c, x, y, s, n) {
  for (let i = 0; i < n; i++) {
    const px = x + (seeded(i * 13 + x) - 0.5) * 74;
    const py = y + (seeded(i * 7 + x) - 0.5) * 12;
    const bob = Math.sin(s.time * 3 + i * 1.7) * 1.2;
    c.fillStyle = '#2c3038'; c.fillRect(px - 2.4, py - 9 + bob, 4.8, 9); // legs
    c.fillStyle = '#ff8c2e'; c.fillRect(px - 3.4, py - 19 + bob, 6.8, 11); // hi-vis
    c.fillStyle = '#e8c39a'; c.beginPath(); c.arc(px, py - 23 + bob, 3.6, 0, 7); c.fill();
    if (i === 0) { // marshaller wands up
      c.strokeStyle = '#ff5545'; c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(px - 3, py - 17 + bob); c.lineTo(px - 11, py - 28 + bob);
      c.moveTo(px + 3, py - 17 + bob); c.lineTo(px + 11, py - 28 + bob);
      c.stroke();
    }
  }
}

// Rhea Voss in the Sable Tern, racing the same rings — visible in the scene,
// intent tagged, dashed race line to the threshold she is diving for.
function drawRival(c, W, H, horizon, s) {
  const rv = s.rival;
  const dist = rv.along - s.plane.along;
  if (dist < -0.4 || dist > 6.5 || rv.arrived) return;
  const p = projectAhead(W, H, horizon, s, Math.max(0.18, dist), rv.lat, rv.altFt);
  const sc = Math.max(0.24, Math.min(1.15, p.scale)) * 0.74;
  // race line to the strip threshold
  const th = projectAhead(W, H, horizon, s,
    Math.max(0.15, s.courseLen - s.plane.along), 0, 0);
  c.strokeStyle = 'rgba(95,240,200,0.4)'; c.lineWidth = 2; c.setLineDash([7, 7]);
  c.beginPath(); c.moveTo(p.x, p.y + 16 * sc);
  c.lineTo(th.x, th.y + 90 * th.scale); c.stroke(); c.setLineDash([]);
  c.save(); c.translate(p.x, p.y); c.scale(sc, sc);
  c.rotate(0.10 + Math.sin(s.time * 1.8) * 0.03);
  // wing + nacelles + prop discs
  c.fillStyle = '#2e7d74';
  c.beginPath();
  c.moveTo(-118, -12); c.quadraticCurveTo(0, -26, 118, -12);
  c.lineTo(112, 2); c.quadraticCurveTo(0, 10, -112, 2); c.closePath(); c.fill();
  for (const side of [-1, 1]) {
    c.fillStyle = '#25665e';
    c.beginPath(); c.ellipse(side * 58, 2, 17, 26, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(220,228,238,0.20)';
    c.beginPath(); c.ellipse(side * 58, -26, 30, 11, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(230,236,244,0.5)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(side * 58, -26, 30, 11, 0, 0, 7); c.stroke();
  }
  // fuselage, cream over teal, tail toward camera
  const bg = c.createLinearGradient(-24, 0, 24, 0);
  bg.addColorStop(0, '#cbbf9f'); bg.addColorStop(0.5, '#f4ead8'); bg.addColorStop(1, '#b3a582');
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(0, -52); c.quadraticCurveTo(24, -44, 25, -8);
  c.quadraticCurveTo(24, 34, 0, 48); c.quadraticCurveTo(-24, 34, -25, -8);
  c.quadraticCurveTo(-24, -44, 0, -52); c.closePath(); c.fill();
  c.fillStyle = '#2e7d74'; c.fillRect(-25, -4, 50, 9);
  c.fillStyle = '#1d3a4a';
  c.beginPath(); c.ellipse(0, -34, 14, 12, 0, 0, 7); c.fill();
  c.fillStyle = '#ffe2a0';
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.ellipse(-19, -8 + i * 15, 3.4, 4.6, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(19, -8 + i * 15, 3.4, 4.6, 0, 0, 7); c.fill();
  }
  c.fillStyle = '#25665e';
  c.beginPath();
  c.moveTo(-64, 40); c.quadraticCurveTo(0, 30, 64, 40);
  c.lineTo(58, 52); c.quadraticCurveTo(0, 44, -58, 52); c.closePath(); c.fill();
  c.fillStyle = '#1d2733';
  c.beginPath(); c.moveTo(-6, 48); c.lineTo(-4, 6); c.lineTo(6, 6); c.lineTo(7, 48);
  c.closePath(); c.fill();
  c.fillStyle = '#ffd98a'; c.fillRect(-5, 22, 11, 5);
  // nav lights
  c.fillStyle = '#ff4030'; c.beginPath(); c.arc(-116, -8, 4, 0, 7); c.fill();
  c.fillStyle = '#35e065'; c.beginPath(); c.arc(116, -8, 4, 0, 7); c.fill();
  c.restore();
  if (s.mode === 'fly' || s.mode === 'landing') {
    const gap = Math.abs(dist).toFixed(1);
    const where = dist >= 0 ? `${gap} NM AHEAD` : `${gap} NM BEHIND YOU`;
    const intent = s.stage < 2
      ? `Sable Tern diving for ring ${s.stage + 1} · first +400 cr`
      : 'Sable Tern diving for the strip · first +400 cr';
    sceneTag(c, Math.max(336, Math.min(W - 640, p.x - 130)), Math.max(188, p.y - 104), 262,
      `RHEA VOSS — ${where}`, intent,
      'rgba(95,240,200,0.85)', p.x, p.y - 34 * sc);
  }
}

function drawCamp(c, W, H, horizon, s, cx) {
  const baseY = groundY(horizon, H, 0.42);
  const bx = cx + W * 0.115;
  const scale = 0.8 + Math.max(0, 1 - Math.abs(s.plane.along - s.courseLen) / 6) * 0.7;
  // hangar
  c.fillStyle = '#3a3f4a';
  c.beginPath();
  c.moveTo(bx, baseY); c.lineTo(bx, baseY - 34 * scale);
  c.quadraticCurveTo(bx + 52 * scale, baseY - 62 * scale, bx + 104 * scale, baseY - 34 * scale);
  c.lineTo(bx + 104 * scale, baseY); c.closePath(); c.fill();
  c.fillStyle = '#ffd98a';
  for (let i = 0; i < 4; i++) c.fillRect(bx + (12 + i * 24) * scale, baseY - 24 * scale, 11 * scale, 13 * scale);
  // fuel drums, crates and a windsock-side fire tender by the hangar door
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i % 2 ? '#8a4a2e' : '#4f7d8c';
    c.fillRect(bx - 58 * scale + i * 13 * scale, baseY - 15 * scale, 10 * scale, 15 * scale);
  }
  c.fillStyle = '#6b5138';
  c.fillRect(bx + 112 * scale, baseY - 18 * scale, 22 * scale, 18 * scale);
  c.fillRect(bx + 118 * scale, baseY - 34 * scale, 17 * scale, 16 * scale);
  // tower with lit cab — Ines is in there, between strip and hangar
  const tx = bx - 44 * scale;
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
  // approach light line running out from the threshold toward the camera,
  // sequenced flashers racing you down final
  for (let i = 0; i < 7; i++) {
    const p = projectAhead(W, H, horizon, s, Math.max(0.08, dist - 0.12 - i * 0.16), 0, 0);
    const yy = p.y + 120 * p.scale;
    const seq = Math.floor(s.time * 3 - i) % 7 === 0;
    const r = Math.max(2, (seq ? 8 : 4.5) * p.scale);
    const lg = c.createRadialGradient(p.x, yy, 1, p.x, yy, r * 3);
    lg.addColorStop(0, seq ? 'rgba(255,255,240,1)' : 'rgba(255,230,180,0.85)');
    lg.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(p.x, yy, r * 3, 0, 7); c.fill();
    c.strokeStyle = 'rgba(216,210,196,0.7)'; c.lineWidth = Math.max(1, 2.4 * p.scale);
    c.beginPath(); c.moveTo(p.x - 16 * p.scale, yy); c.lineTo(p.x + 16 * p.scale, yy); c.stroke();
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
    const r = Math.max(18, 188 * p.scale);
    // bruised halo so the cell reads against sky and ground alike
    const halo = c.createRadialGradient(p.x, p.y, r * 0.3, p.x, p.y, r * 1.35);
    halo.addColorStop(0, 'rgba(30,24,36,0.55)');
    halo.addColorStop(1, 'rgba(30,24,36,0)');
    c.fillStyle = halo; c.beginPath(); c.arc(p.x, p.y, r * 1.35, 0, 7); c.fill();
    for (let i = 0; i < 16; i++) {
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
    for (let i = 0; i < 24; i++) {
      const px = p.x + (seeded(cell.seed * 2 + i * 7 + Math.floor(s.time * 3)) - 0.5) * r * 1.4;
      const py = p.y + (seeded(cell.seed * 3 + i * 11) - 0.5) * r * 0.8;
      c.fillRect(px, py, 3.2, 3.2);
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
