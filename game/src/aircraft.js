// The survey twin, seen from behind and slightly above: high wing, twin props,
// sample pods under the wings, tail with the Veyra survey stripe. Damage shows:
// a bent left flap, smoke from a hurt engine, ash streaks over everything.

export function drawAircraft(c, W, H, s) {
  const p = s.plane;
  const cx = W / 2 + p.bank * W * 0.05;
  const cy = H * 0.69 - p.pitch * H * 0.10 + Math.sin(s.time * 2.1) * 3;
  const S = Math.min(W, H) / 720 * 0.96; // overall scale, deliberately big in frame
  c.save();
  c.translate(cx, cy);
  c.rotate(p.bank * 0.55);
  c.scale(S, S);

  const paint = s.aircraft.paint, trim = s.aircraft.trim;
  const flapDown = s.flaps > 0.05;
  const flapLStuck = !!s.damage.flapL;
  const engineHurt = !!s.damage.engineR;

  // soft shadow blob far below (only when low)
  if (p.altFt < 1400) {
    c.save(); c.rotate(-p.bank * 0.55);
    c.fillStyle = `rgba(10,8,8,${0.34 - p.altFt / 4200})`;
    c.beginPath(); c.ellipse(0, 150 + p.altFt * 0.02, 190, 26, 0, 0, 7); c.fill();
    c.restore();
  }

  // ---- main wing (behind fuselage top) ----
  const wingGrad = c.createLinearGradient(-330, 0, 330, 0);
  wingGrad.addColorStop(0, shade(paint, -34));
  wingGrad.addColorStop(0.5, shade(paint, 26));
  wingGrad.addColorStop(1, shade(paint, -40));
  c.fillStyle = wingGrad;
  c.beginPath();
  c.moveTo(-338, -34);           // left tip leading
  c.quadraticCurveTo(-180, -52, -40, -46);
  c.lineTo(40, -46);
  c.quadraticCurveTo(180, -52, 338, -34);
  c.lineTo(330, -6);             // right tip trailing
  c.quadraticCurveTo(170, 8, 44, 4);
  c.lineTo(-44, 4);
  c.quadraticCurveTo(-170, 8, -330, -6);
  c.closePath(); c.fill();
  // wing walk stripes + registration on the right wing
  c.fillStyle = 'rgba(20,24,30,0.55)';
  c.fillRect(-120, -40, 26, 40); c.fillRect(94, -40, 26, 40);
  c.save();
  c.translate(212, -16); c.rotate(0.015);
  c.font = '800 25px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillStyle = 'rgba(18,22,28,0.8)';
  c.fillText('DV-VEYRA', 0, 0);
  c.restore();
  // ailerons deflecting with bank
  c.fillStyle = shade(paint, -52);
  const ail = p.bank * 16;
  c.beginPath();
  c.moveTo(-330, -6); c.lineTo(-238, 2); c.lineTo(-238, 2 + 12 + ail); c.lineTo(-330, -6 + 10 + ail);
  c.closePath(); c.fill();
  c.beginPath();
  c.moveTo(330, -6); c.lineTo(238, 2); c.lineTo(238, 2 + 12 - ail); c.lineTo(330, -6 + 10 - ail);
  c.closePath(); c.fill();
  // flaps: right one drops, left one may be stuck at 10 degrees
  const flapR = s.flaps * 26;
  const flapL = flapLStuck ? 8 : s.flaps * 26;
  c.fillStyle = shade(paint, -64);
  c.beginPath();
  c.moveTo(-150, 4); c.lineTo(-48, 4); c.lineTo(-48, 4 + flapL); c.lineTo(-150, 4 + flapL * 0.8);
  c.closePath(); c.fill();
  c.beginPath();
  c.moveTo(150, 4); c.lineTo(48, 4); c.lineTo(48, 4 + flapR); c.lineTo(150, 4 + flapR * 0.8);
  c.closePath(); c.fill();
  if (flapLStuck && flapDown) {
    c.strokeStyle = 'rgba(255,90,60,0.9)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(-150, 6); c.lineTo(-48, 14); c.stroke();
  }
  // nav lights
  blinkLight(c, -336, -20, '#ff4030', s.time, 0);
  blinkLight(c, 336, -20, '#35e065', s.time, 0.5);
  blinkLight(c, 0, -118, '#ff4030', s.time, 0.25);

  // ---- engine nacelles + props ----
  drawEngine(c, -168, -18, paint, trim, s, false);
  drawEngine(c, 168, -18, paint, trim, s, engineHurt);

  // ---- sample pods under the wings (until [J] throws them away) ----
  for (const side of s.pods ? [-1, 1] : []) {
    const px = side * 252;
    const podGrad = c.createLinearGradient(px - 20, 0, px + 20, 0);
    podGrad.addColorStop(0, '#8b929c'); podGrad.addColorStop(0.5, '#e8ecf0'); podGrad.addColorStop(1, '#767d87');
    c.fillStyle = podGrad;
    c.beginPath(); c.ellipse(px, 26, 21, 15, 0, 0, 7); c.fill();
    c.fillStyle = '#2c6e63'; c.fillRect(px - 21, 20, 42, 7);
    c.fillStyle = '#1d2733'; c.beginPath(); c.arc(px, 26, 6, 0, 7); c.fill();
    c.strokeStyle = 'rgba(30,36,44,0.7)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px, 12); c.lineTo(px, -4); c.stroke();
  }

  // ---- fuselage: rounded body tapering to the tail cone ----
  const bodyGrad = c.createLinearGradient(-58, 0, 58, 0);
  bodyGrad.addColorStop(0, shade(paint, -46));
  bodyGrad.addColorStop(0.38, shade(paint, 34));
  bodyGrad.addColorStop(0.62, shade(paint, 8));
  bodyGrad.addColorStop(1, shade(paint, -54));
  c.fillStyle = bodyGrad;
  c.beginPath();
  c.moveTo(0, -96);                       // nose top, far ahead
  c.quadraticCurveTo(52, -88, 56, -30);
  c.quadraticCurveTo(58, 46, 34, 96);
  c.quadraticCurveTo(18, 128, 0, 132);    // tail cone toward camera
  c.quadraticCurveTo(-18, 128, -34, 96);
  c.quadraticCurveTo(-58, 46, -56, -30);
  c.quadraticCurveTo(-52, -88, 0, -96);
  c.closePath(); c.fill();
  // cheatline stripe
  c.fillStyle = trim;
  c.beginPath();
  c.moveTo(-56, -6); c.quadraticCurveTo(0, 6, 56, -6);
  c.lineTo(52, 16); c.quadraticCurveTo(0, 28, -52, 16);
  c.closePath(); c.fill();
  // cockpit glass with sunset glint and ash film
  const glass = c.createLinearGradient(-40, -92, 40, -40);
  glass.addColorStop(0, '#9fd4e8'); glass.addColorStop(0.5, '#2c4a66'); glass.addColorStop(1, '#16283c');
  c.fillStyle = glass;
  c.beginPath();
  c.moveTo(-30, -56); c.quadraticCurveTo(0, -92, 30, -56);
  c.quadraticCurveTo(24, -36, 0, -34); c.quadraticCurveTo(-24, -36, -30, -56);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(18,24,32,0.85)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -90); c.lineTo(0, -35); c.stroke();
  c.fillStyle = 'rgba(255,205,150,0.55)';
  c.beginPath(); c.ellipse(-14, -66, 16, 7, -0.5, 0, 7); c.fill();
  if (s.damage.windshield) {
    c.fillStyle = 'rgba(120,104,92,0.5)';
    c.beginPath();
    c.moveTo(-38, -58); c.quadraticCurveTo(0, -96, 38, -58);
    c.quadraticCurveTo(30, -34, 0, -32); c.quadraticCurveTo(-30, -34, -38, -58);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(240,240,235,0.65)'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, -40, 34, Math.PI * 1.15, Math.PI * 1.75); c.stroke(); // wiper arc
  }
  // cabin windows, lit
  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1]) {
      const wy = -16 + i * 30, wx = side * (50 - i * 4);
      c.fillStyle = '#ffe2a0';
      c.beginPath(); c.ellipse(wx, wy, 6.5, 8.5, side * 0.18, 0, 7); c.fill();
      c.strokeStyle = 'rgba(20,26,34,0.8)'; c.lineWidth = 1.6; c.stroke();
    }
  }
  // ash streaks smeared back over the paint
  c.strokeStyle = 'rgba(70,60,58,0.4)'; c.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const ax = -40 + i * 13;
    c.beginPath(); c.moveTo(ax, -70 + (i % 3) * 16);
    c.quadraticCurveTo(ax * 0.8, 10, ax * 0.55, 96); c.stroke();
  }

  // ---- tail: fin + stabilisers, closest to camera, biggest ----
  c.fillStyle = shade(paint, -30);
  c.beginPath();
  c.moveTo(-168, 104); c.quadraticCurveTo(-60, 88, -16, 92);
  c.lineTo(16, 92); c.quadraticCurveTo(60, 88, 168, 104);
  c.lineTo(160, 128); c.quadraticCurveTo(0, 112, -160, 128);
  c.closePath(); c.fill();
  c.fillStyle = trim;
  c.beginPath();
  c.moveTo(-14, 128); c.lineTo(-10, 30); c.quadraticCurveTo(0, 8, 12, 30);
  c.lineTo(16, 128); c.quadraticCurveTo(0, 138, -14, 128);
  c.closePath(); c.fill();
  // fin flash: volcano triangle + survey stripe
  c.fillStyle = '#f4b266';
  c.beginPath(); c.moveTo(0, 44); c.lineTo(11, 84); c.lineTo(-9, 84); c.closePath(); c.fill();
  c.fillStyle = '#ff7a3c';
  c.beginPath(); c.arc(1, 52, 4.5, 0, 7); c.fill();
  c.fillStyle = '#5ff0c8'; c.fillRect(-11, 92, 24, 6);
  // rudder deflection with yaw
  c.fillStyle = 'rgba(16,20,26,0.5)';
  const rud = s.yawInput * 10;
  c.beginPath();
  c.moveTo(2, 40); c.lineTo(14 + rud, 46); c.lineTo(16 + rud, 124); c.lineTo(4, 130);
  c.closePath(); c.fill();

  // landing gear when down
  if (s.gear > 0.05) {
    const drop = s.gear * 44;
    c.strokeStyle = '#c9ced6'; c.lineWidth = 6;
    for (const side of [-1, 1]) {
      c.beginPath(); c.moveTo(side * 128, 16); c.lineTo(side * 136, 16 + drop); c.stroke();
      c.fillStyle = '#17191d';
      c.beginPath(); c.ellipse(side * 138, 24 + drop, 13, 17, 0, 0, 7); c.fill();
      c.fillStyle = '#9aa2ac'; c.beginPath(); c.arc(side * 138, 24 + drop, 5.5, 0, 7); c.fill();
    }
    c.beginPath(); c.moveTo(0, -52); c.lineTo(s.damage.gear ? 9 : 0, -52 + drop * 0.8); c.stroke();
    c.fillStyle = '#17191d';
    c.beginPath(); c.ellipse(s.damage.gear ? 10 : 0, -44 + drop * 0.8, 9, 12, s.damage.gear ? 0.4 : 0, 0, 7); c.fill();
  }

  // jettisoned pods tumbling away below, sample and all
  if (s.podFallT > 0) {
    const t = 2.4 - s.podFallT;
    for (const side of [-1, 1]) {
      const px = side * (252 + t * 90), py = 40 + t * t * 150;
      c.save(); c.translate(px, py); c.rotate(side * t * 2.6);
      c.fillStyle = '#c9ced6';
      c.beginPath(); c.ellipse(0, 0, 21, 15, 0, 0, 7); c.fill();
      c.fillStyle = '#2c6e63'; c.fillRect(-21, -6, 42, 7);
      c.restore();
    }
  }

  c.restore();

  // smoke / vapour trails in screen space, streaming behind
  drawTrails(c, W, H, s, cx, cy, S);
}

function drawEngine(c, x, y, paint, trim, s, hurt) {
  const nac = c.createLinearGradient(x - 34, 0, x + 34, 0);
  nac.addColorStop(0, shade(paint, -48));
  nac.addColorStop(0.45, shade(paint, 22));
  nac.addColorStop(1, shade(paint, -56));
  c.fillStyle = nac;
  c.beginPath();
  c.moveTo(x - 30, y + 34);
  c.quadraticCurveTo(x - 36, y - 44, x, y - 58);
  c.quadraticCurveTo(x + 36, y - 44, x + 30, y + 34);
  c.quadraticCurveTo(x, y + 48, x - 30, y + 34);
  c.closePath(); c.fill();
  c.fillStyle = trim; c.fillRect(x - 31, y + 12, 62, 9);
  // exhaust stacks
  c.fillStyle = '#3a332e';
  c.fillRect(x - 34, y + 22, 9, 16); c.fillRect(x + 25, y + 22, 9, 16);
  if (hurt) { // scorched cowling
    c.fillStyle = 'rgba(24,20,18,0.65)';
    c.beginPath(); c.ellipse(x + 12, y + 6, 20, 30, 0.3, 0, 7); c.fill();
  }
  // propeller disc + blades, spinning with throttle
  const spin = s.time * (14 + s.plane.throttle * 46) + (x > 0 ? 1.3 : 0);
  c.fillStyle = 'rgba(220,228,238,0.16)';
  c.beginPath(); c.ellipse(x, y - 62, 62, 24, 0, 0, 7); c.fill();
  c.strokeStyle = 'rgba(230,236,244,0.4)'; c.lineWidth = 2;
  c.beginPath(); c.ellipse(x, y - 62, 62, 24, 0, 0, 7); c.stroke();
  for (let b = 0; b < 3; b++) {
    const a = spin + b * Math.PI * 2 / 3;
    const bx = x + Math.cos(a) * 58, by = y - 62 + Math.sin(a) * 22;
    c.strokeStyle = 'rgba(24,28,34,0.85)'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y - 62); c.lineTo(bx, by); c.stroke();
    c.fillStyle = '#f4b266'; c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fill();
  }
  c.fillStyle = '#20262f'; c.beginPath(); c.arc(x, y - 62, 9, 0, 7); c.fill();
  c.fillStyle = '#c9ced6'; c.beginPath(); c.arc(x, y - 62, 3.5, 0, 7); c.fill();
}

function drawTrails(c, W, H, s, cx, cy, S) {
  const hurt = !!s.damage.engineR;
  for (const side of [-1, 1]) {
    const ex = cx + side * 168 * S, ey = cy + 34 * S;
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const wob = Math.sin(s.time * 6 - i * 0.9 + side) * 14 * t;
      const px = ex + side * t * 90 * S + wob;
      const py = ey + t * 120 * S;
      const r = (7 + t * 30) * S;
      const isSmoke = hurt && side > 0;
      const col = isSmoke ? '46,42,44' : '240,238,235';
      const alpha = (isSmoke ? 0.5 : 0.16) * (1 - t * 0.75) * (0.4 + s.plane.throttle * 0.6);
      const g = c.createRadialGradient(px, py, 1, px, py, r);
      g.addColorStop(0, `rgba(${col},${alpha})`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
    }
  }
  // wingtip vortices when pulling hard
  if (Math.abs(s.plane.pitch) > 0.16 || s.plane.speedKt < 92) {
    c.strokeStyle = 'rgba(245,245,248,0.4)'; c.lineWidth = 3;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(cx + side * 330 * S, cy - 16 * S);
      c.quadraticCurveTo(cx + side * 380 * S, cy + 60 * S, cx + side * 350 * S, cy + 150 * S);
      c.stroke();
    }
  }
}

function blinkLight(c, x, y, col, time, phase) {
  const on = (time * 1.1 + phase) % 1 < 0.14;
  const g = c.createRadialGradient(x, y, 1, x, y, on ? 26 : 9);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, on ? 26 : 9, 0, 7); c.fill();
  c.fillStyle = col; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
