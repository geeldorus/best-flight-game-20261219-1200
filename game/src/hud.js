// Cockpit HUD and screens: goals with scores, per-component damage consequences,
// the priced divert-vs-press-on box, threat labels, radio line, PLAN chain,
// a row of eight lit instruments and the campaign totals strip.

import { PLACE, COMPONENTS } from './data.js';

const INK = '#f2ead8';
const DIM = '#b9c2cc';
const TEAL = '#5ff0c8';
const AMBER = '#ffb35c';
const RED = '#ff6a55';

export function panel(c, x, y, w, h, alpha = 0.78) {
  c.fillStyle = `rgba(13,18,26,${alpha})`;
  roundRect(c, x, y, w, h, 12); c.fill();
  c.strokeStyle = 'rgba(255,200,140,0.35)'; c.lineWidth = 1.6;
  roundRect(c, x, y, w, h, 12); c.stroke();
}

export function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function txt(c, str, x, y, size, col = INK, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px system-ui, sans-serif`;
  c.textAlign = align; c.fillStyle = col;
  c.fillText(str, x, y);
}

export function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function drawHUD(c, W, H, s) {
  drawTopBar(c, W, s);
  drawGoalsPanel(c, s);
  drawDamagePanel(c, s);
  drawThreatPanel(c, W, s);
  drawDecisionPanel(c, W, s);
  drawPlanAndRadio(c, W, H, s);
  drawInstruments(c, W, H, s);
  drawTotalsStrip(c, W, H, s);
  if (s.message && s.messageT > 0) {
    c.save(); c.globalAlpha = Math.min(1, s.messageT);
    txt(c, s.message, W / 2, 118, 34, TEAL, 'center', 800);
    c.restore();
  }
  if (s.plane.speedKt < (s.pods ? 78 : 70) && s.plane.altFt > 60) {
    if (Math.floor(s.time * 3) % 2 === 0) txt(c, '⚠ STALL — NOSE DOWN, POWER UP', W / 2, 152, 24, RED, 'center', 800);
  }
}

function drawTopBar(c, W, s) {
  c.fillStyle = 'rgba(10,14,20,0.85)'; c.fillRect(0, 0, W, 56);
  c.fillStyle = AMBER; c.fillRect(0, 56, W, 3);
  txt(c, `SORTIE ${s.sortieIndex + 1}/8 · ${s.sortie.name}`, 18, 37, 25, INK, 'left', 800);
  txt(c, `${s.aircraft.name} · ${PLACE.field}`, 18, 53, 12.5, DIM, 'left', 600);
  // storm countdown, centre, impossible to miss
  const urgent = s.stormLeft < 75;
  const pulse = urgent && Math.floor(s.time * 2.4) % 2 === 0;
  txt(c, `${PLACE.storm} CLOSES FIELD IN`, W / 2, 22, 13, pulse ? RED : AMBER, 'center', 800);
  txt(c, fmtClock(s.stormLeft), W / 2, 52, 34, pulse ? RED : '#ffd98a', 'center', 800);
  txt(c, `SCORE ${s.score.toLocaleString()}`, W - 18, 30, 22, TEAL, 'right', 800);
  txt(c, `${s.credits.toLocaleString()} CR · SAMPLES ${s.samples}/16 · FEATS ${s.featsEarned.length}/24`,
    W - 18, 51, 13, DIM, 'right', 700);
}

function drawGoalsPanel(c, s) {
  const x = 14, y = 70, w = 308;
  panel(c, x, y, w, 138);
  txt(c, `GOALS ${s.goals.filter(g => g.done).length}/${s.goals.length}`, x + 14, y + 27, 17, AMBER, 'left', 800);
  txt(c, `STAGE ${Math.min(3, s.stage + 1)}/3`, x + w - 14, y + 27, 14, TEAL, 'right', 800);
  s.goals.forEach((g, i) => {
    const gy = y + 56 + i * 27;
    c.fillStyle = g.done ? TEAL : 'rgba(255,255,255,0.16)';
    roundRect(c, x + 14, gy - 14, 18, 18, 4); c.fill();
    if (g.done) txt(c, '✓', x + 23, gy + 1, 15, '#0c1a16', 'center', 900);
    txt(c, g.label, x + 42, gy + 1, 13, g.done ? DIM : INK, 'left', g.done ? 600 : 700);
    txt(c, g.done ? `+${g.pts}` : `${g.pts}`, x + w - 14, gy + 1, 14.5, g.done ? TEAL : DIM, 'right', 800);
  });
}

function drawDamagePanel(c, s) {
  const hurt = COMPONENTS.filter(comp => s.damage[comp.id]);
  const x = 14, y = 218, w = 308, h = 34 + Math.max(1, hurt.length) * 40;
  panel(c, x, y, w, h, 0.8);
  txt(c, hurt.length ? `⚠ DAMAGE — WHAT IT DOES TO YOU` : 'AIRFRAME SOUND', x + 14, y + 25, 15,
    hurt.length ? RED : TEAL, 'left', 800);
  if (!hurt.length) {
    txt(c, 'All components answering. Keep it that way.', x + 14, y + 50, 13.5, DIM, 'left', 600);
    return;
  }
  hurt.forEach((comp, i) => {
    const dy = y + 52 + i * 40;
    txt(c, `${comp.name} — ${comp.hurt}`, x + 14, dy, 15, '#ffd2c4', 'left', 800);
    txt(c, `→ ${comp.effect}`, x + 14, dy + 19, 13.5, AMBER, 'left', 700);
  });
}

function drawThreatPanel(c, W, s) {
  const w = 352, x = W - w - 14, y = 70;
  panel(c, x, y, w, 104, 0.8);
  txt(c, 'NEAREST THREAT', x + 14, y + 25, 14, RED, 'left', 800);
  const t = s.threat;
  if (t) {
    txt(c, `${t.name} ${t.distNm.toFixed(1)} NM · ${t.state}`, x + 14, y + 52, 17, INK, 'left', 800);
    wrapText(c, `Counter: ${t.counter}`, x + 14, y + 76, w - 28, 14, TEAL, 19);
  } else {
    txt(c, 'Ash lane clear ahead', x + 14, y + 52, 17, TEAL, 'left', 800);
    txt(c, 'Counter: hold course, watch the plume lean', x + 14, y + 76, 14, DIM, 'left', 600);
  }
}

function drawDecisionPanel(c, W, s) {
  // The forecast table: four playable ways out, each with its exact outcome.
  const w = 352, x = W - w - 14, y = 182;
  const f = s.forecast;
  panel(c, x, y, w, 290, 0.86);
  txt(c, 'FORECAST — 4 WAYS OUT, PRICED EXACTLY', x + 14, y + 25, 14.5, AMBER, 'left', 800);
  const goalWord = s.stage < 2 ? `ring ${s.stage + 1}` : 'strip';
  const rows = [
    { key: 'V', col: TEAL, bg: 'rgba(95,240,200,0.14)', live: !s.committed,
      title: `[V] PRESS ON → VEYRA STRIP ${f.press.stripNm.toFixed(1)} NM`,
      detail: `land ~${f.press.landFuelKg} kg · sample +${f.press.sampleCr.toLocaleString()} cr · margin ${f.press.marginSec >= 0 ? '+' : '−'}${fmtClock(Math.abs(f.press.marginSec))}`,
      note: s.committed ? 'COMMITTED — divert closed, +300 cr on landing'
        : 'commit: divert closes, +300 cr if you make it' },
    { key: 'X', col: AMBER, bg: 'rgba(255,179,92,0.14)', live: !s.committed,
      title: `[X] DIVERT → ORO FLATS ${f.divert.divertNm.toFixed(1)} NM`,
      detail: `repair ${f.divert.repairCr} cr · sample lost · land ~${f.divert.landFuelKg} kg`,
      note: s.committed ? 'closed — you pressed on' : 'safe field, alive beats heroic' },
    { key: 'C', col: '#cfe8ff', bg: 'rgba(140,190,255,0.13)', live: s.climbT <= 0,
      title: `[C] CLIMB OVER ASH → ${f.climb.targetFt.toLocaleString()} FT`,
      detail: `+${f.climb.extraKg} kg fuel · ${f.climb.minutes.toFixed(1)} min · ${goalWord} ${f.climb.reachable ? 'YES' : 'NO'}, land ~${f.climb.landFuelKg} kg`,
      note: s.climbT > 0 ? 'zoom climb running — speed bleeding' : 'zoom climb, speed bleeds 22 kt' },
    { key: 'J', col: '#ffb3d9', bg: 'rgba(255,150,200,0.12)', live: s.pods,
      title: `[J] JETTISON SAMPLE PODS −${f.jettison.weightKg} KG`,
      detail: s.pods
        ? `saves ${f.jettison.savesKg} kg · −${f.jettison.creditsLostCr.toLocaleString()} cr · touch −8 kt, stall 70`
        : 'pods gone — already light, stall 70 kt',
      note: s.pods ? 'lighter and slower to stall, sample is gone' : 'nothing left to throw' },
  ];
  rows.forEach((r, i) => {
    const ry = y + 34 + i * 59;
    c.save();
    if (!r.live) c.globalAlpha = 0.45;
    c.fillStyle = r.bg; roundRect(c, x + 10, ry, w - 20, 55, 8); c.fill();
    if (i === 0 && s.committed) {
      c.strokeStyle = TEAL; c.lineWidth = 2; roundRect(c, x + 10, ry, w - 20, 55, 8); c.stroke();
    }
    txt(c, r.title, x + 20, ry + 19, 14.5, r.col, 'left', 800);
    txt(c, r.detail, x + 20, ry + 36, 12.5, INK, 'left', 650);
    txt(c, r.note, x + 20, ry + 50, 10.5, DIM, 'left', 600);
    c.restore();
  });
  txt(c, `DE-ICE ×${s.deice}: [1] pitot → true speed · [2] glass → rings 4 NM`,
    x + 14, y + 282, 12.5, '#cfe8ff', 'left', 700);
}

function drawPlanAndRadio(c, W, H, s) {
  const y = H - 148;
  panel(c, W / 2 - 475, y, 950, 34, 0.82);
  txt(c, 'PLAN  ', W / 2 - 459, y + 23, 15, AMBER, 'left', 900);
  txt(c, s.planText, W / 2 - 397, y + 23, 14.5, INK, 'left', 700);
  // radio line, bottom-left above instruments
  panel(c, 14, y - 46, 560, 38, 0.8);
  txt(c, `RADIO · ${PLACE.radio}:`, 28, y - 30, 13, TEAL, 'left', 800);
  txt(c, `“${s.radioText}”`, 28, y - 13, 14, INK, 'left', 600);
  // controls reminder, bottom-right
  panel(c, W - 374, y - 46, 360, 38, 0.72);
  txt(c, '←→ roll · ↑↓ pitch · W/S throttle · F flaps · G gear', W - 360, y - 30, 13, DIM, 'left', 700);
  txt(c, 'V press on · X divert · C climb ash · J jettison pods', W - 360, y - 13, 13, DIM, 'left', 600);
}

function gauge(c, x, y, r, label, value, frac, col, sub) {
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 4, x, y, r);
  g.addColorStop(0, '#2c3644'); g.addColorStop(1, '#11161e');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,200,140,0.55)'; c.lineWidth = 2; c.stroke();
  // tick arc
  c.strokeStyle = col; c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r - 6, Math.PI * 0.75, Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5);
  c.stroke();
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 4;
    c.strokeStyle = 'rgba(240,235,220,0.6)'; c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
    c.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    c.stroke();
  }
  txt(c, value, x, y + 4, 19, INK, 'center', 800);
  txt(c, label, x, y + r + 15, 11.5, DIM, 'center', 800);
  if (sub) txt(c, sub, x, y + 19, 10.5, col, 'center', 700);
}

function drawInstruments(c, W, H, s) {
  const p = s.plane;
  const y = H - 82, r = 30;
  panel(c, W / 2 - 452, H - 120, 904, 90, 0.84);
  const shownSpeed = Math.round(p.speedKt + (s.damage.pitot ? (s.refits.has('pitot-heat') ? 9 : 18) : 0));
  const items = [
    ['AIRSPEED KT', String(shownSpeed), shownSpeed / 260, s.damage.pitot ? RED : TEAL,
      s.damage.pitot ? 'READS HIGH!' : ''],
    ['ALTITUDE FT', Math.round(p.altFt).toLocaleString(), p.altFt / 12000, TEAL, ''],
    ['HEADING', `${String(Math.round(p.heading)).padStart(3, '0')}°`, p.heading / 360, AMBER, ''],
    ['VERT FPM', `${p.vsiFpm >= 0 ? '+' : ''}${Math.round(p.vsiFpm / 10) * 10}`,
      0.5 + p.vsiFpm / 4000, p.vsiFpm < -900 ? RED : TEAL, ''],
    ['FUEL KG', String(Math.max(0, Math.round(s.fuelKg))), s.fuelKg / s.maxFuelKg,
      s.fuelKg < 160 ? RED : AMBER, s.fuelKg < 160 ? 'BINGO' : ''],
    ['THROTTLE', `${Math.round(p.throttle * 100)}%`, p.throttle, AMBER,
      s.damage.engineR ? 'R ENG 74%' : ''],
    ['WIND KT', String(s.sortie.windKt), s.sortie.windKt / 32, '#cfe8ff', 'CROSS →'],
    ['STORM', fmtClock(s.stormLeft), s.stormLeft / 300, s.stormLeft < 75 ? RED : AMBER, 'TO CLOSE'],
  ];
  items.forEach((it, i) => {
    gauge(c, W / 2 - 392 + i * 112, y, r, it[0], it[1], it[2], it[3], it[4]);
  });
}

function drawTotalsStrip(c, W, H, s) {
  c.fillStyle = 'rgba(8,11,16,0.92)'; c.fillRect(0, H - 27, W, 27);
  txt(c, '8 SORTIES · 24 STAGES · 4 AIRCRAFT · 20 REFITS · 24 FEATS · ONE STORM',
    W / 2, H - 8, 15, '#ffd98a', 'center', 800);
}

export function wrapText(c, str, x, y, maxW, size, col, lineH) {
  c.font = `600 ${size}px system-ui, sans-serif`;
  c.textAlign = 'left'; c.fillStyle = col;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (c.measureText(trial).width > maxW && line) {
      c.fillText(line, x, ly); ly += lineH; line = word;
    } else line = trial;
  }
  if (line) c.fillText(line, x, ly);
  return ly;
}

// ---------- full screens (drawn over the live world) ----------

export function drawTitle(c, W, H, s) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(10,14,24,0.25)');
  g.addColorStop(0.62, 'rgba(10,14,24,0.55)');
  g.addColorStop(1, 'rgba(8,10,16,0.88)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  txt(c, 'CINDERLINE', W / 2, 128, 92, '#ffd98a', 'center', 900);
  txt(c, 'ASH SURVEY OVER MOUNT VEYRA — EIGHT SORTIES BEFORE CYCLONE VESPERA CLOSES THE FIELD',
    W / 2, 162, 17, TEAL, 'center', 800);
  panel(c, W / 2 - 470, 190, 940, 118, 0.82);
  wrapText(c, 'You fly the survey twin that samples Veyra\'s ash plume so the caldera town gets its ' +
    'evacuation warning — while Rhea Voss races you ring to ring for the strip bonus. Pick from ' +
    'the forecast table: press on, divert, climb over the ash, or jettison the pods, every ' +
    'outcome priced exactly. Ines Quill talks you down. The storm does not negotiate.',
    W / 2 - 440, 222, 880, 17, INK, 25);
  // aircraft cards
  s.aircraftChoices.forEach((a, i) => {
    const x = W / 2 - 470 + i * 242, y = 330, w = 228, h = 150;
    const locked = s.sortieIndex < a.unlock && !s.unlockedAll;
    const sel = s.aircraft.id === a.id;
    panel(c, x, y, w, h, sel ? 0.94 : 0.8);
    if (sel) { c.strokeStyle = TEAL; c.lineWidth = 3; roundRect(c, x, y, w, h, 12); c.stroke(); }
    c.fillStyle = a.paint; roundRect(c, x + 14, y + 14, w - 28, 16, 6); c.fill();
    txt(c, locked ? `🔒 ${a.name}` : a.name, x + 14, y + 58, 18, locked ? DIM : INK, 'left', 800);
    txt(c, a.role, x + 14, y + 79, 13, AMBER, 'left', 700);
    txt(c, `${a.topKt} kt · ${a.tankKg} kg fuel`, x + 14, y + 101, 13.5, DIM, 'left', 600);
    wrapText(c, locked ? `Unlocks at sortie ${a.unlock + 1}` : a.blurb, x + 14, y + 122, w - 28, 12.5, DIM, 16);
    txt(c, `KEY ${i + 1}`, x + w - 14, y + 58, 12, TEAL, 'right', 800);
  });
  txt(c, 'ENTER / CLICK — FLY SORTIE 1: FIRST ASH', W / 2, 540, 30, TEAL, 'center', 900);
  txt(c, '←→ roll · ↑↓ pitch · W/S throttle · F flaps · G gear · V/X/C/J forecast · 1/2 de-ice · H help',
    W / 2, 576, 16, INK, 'center', 700);
  txt(c, '8 SORTIES · 24 STAGES · 4 AIRCRAFT · 20 REFITS · 24 FEATS', W / 2, 606, 16, '#ffd98a', 'center', 800);
  drawTotalsStrip(c, W, H, s);
}

export function drawRefit(c, W, H, s) {
  c.fillStyle = 'rgba(8,11,16,0.78)'; c.fillRect(0, 0, W, H);
  txt(c, `SORTIE ${s.sortieIndex + 1} FLOWN — ${s.lastResult}`, W / 2, 66, 34, TEAL, 'center', 900);
  txt(c, `Next: SORTIE ${s.sortieIndex + 2}/8 · ${s.nextSortie.name} — ${s.nextSortie.brief}`,
    W / 2, 98, 16, INK, 'center', 700);
  txt(c, `You have ${s.credits.toLocaleString()} CR · score ${s.score.toLocaleString()} · ` +
    `samples ${s.samples}/16 · feats ${s.featsEarned.length}/24. Click a refit to fit it.`,
    W / 2, 124, 15, DIM, 'center', 600);
  s.refitChoices.forEach((r, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 70 + col * 292, y = 150 + row * 104, w = 276, h = 92;
    const owned = s.refits.has(r.id);
    const afford = s.credits >= r.cost;
    panel(c, x, y, w, h, owned ? 0.95 : 0.85);
    if (owned) { c.strokeStyle = TEAL; c.lineWidth = 2.5; roundRect(c, x, y, w, h, 12); c.stroke(); }
    txt(c, owned ? `✓ ${r.name}` : r.name, x + 14, y + 28, 16, owned ? TEAL : INK, 'left', 800);
    wrapText(c, r.note, x + 14, y + 50, w - 28, 13, DIM, 17);
    txt(c, owned ? 'FITTED' : `${r.cost} CR`, x + w - 14, y + 28, 15,
      owned ? TEAL : afford ? AMBER : RED, 'right', 800);
  });
  txt(c, 'ENTER — FLY THE NEXT SORTIE', W / 2, H - 52, 27, TEAL, 'center', 900);
  drawTotalsStrip(c, W, H, s);
}

export function drawEnd(c, W, H, s) {
  c.fillStyle = s.won ? 'rgba(10,26,22,0.55)' : 'rgba(30,12,10,0.62)';
  c.fillRect(0, 0, W, H);
  txt(c, s.won ? 'THE TOWN GOT ITS WARNING' : s.endTitle, W / 2, 150, 56,
    s.won ? TEAL : RED, 'center', 900);
  panel(c, W / 2 - 420, 186, 840, 268, 0.88);
  wrapText(c, s.endText, W / 2 - 386, 226, 772, 18, INK, 27);
  const rows = [
    ['FINAL SCORE', s.score.toLocaleString()],
    ['SORTIES FLOWN', `${s.sortiesFlown}/8`],
    ['ASH SAMPLES', `${s.samples}/16`],
    ['FEATS EARNED', `${s.featsEarned.length}/24`],
    ['CREDITS LEFT', `${s.credits.toLocaleString()} CR`],
    ['AIRCRAFT', s.aircraft.name],
  ];
  rows.forEach((r, i) => {
    const x = W / 2 - 386 + (i % 3) * 268, y = 348 + Math.floor(i / 3) * 50;
    txt(c, r[0], x, y, 13, DIM, 'left', 800);
    txt(c, r[1], x, y + 27, 24, '#ffd98a', 'left', 800);
  });
  if (s.featsEarned.length) {
    txt(c, `Feats: ${s.featsEarned.slice(-6).join(' · ')}`, W / 2, 486, 15, TEAL, 'center', 700);
  }
  txt(c, 'ENTER — FLY THE SURVEY AGAIN', W / 2, 548, 28, TEAL, 'center', 900);
  txt(c, `“${s.radioText}” — ${PLACE.radio}`, W / 2, 588, 16, INK, 'center', 600);
  drawTotalsStrip(c, W, H, s);
}

export function drawHelp(c, W, H, s) {
  c.fillStyle = 'rgba(8,11,16,0.82)'; c.fillRect(0, 0, W, H);
  panel(c, W / 2 - 430, 90, 860, 520, 0.94);
  txt(c, 'HOW TO FLY THE SURVEY', W / 2, 140, 34, '#ffd98a', 'center', 900);
  const lines = [
    'Goal each sortie: thread both teal sample rings, then land on Veyra strip (heading ~090)',
    'before Cyclone Vespera closes the field. Eight sorties, twenty-four stages, one storm.',
    '',
    '← → or A/D — roll (bank turns you)      ↑ ↓ — pitch      W/S — throttle',
    'Mouse — hold and move to steer          F — flaps       G — landing gear',
    '1 / 2 — spend de-ice fluid              P — pause       H — this help',
    'Forecast table, four priced ways out:  V — press on (commit, +300 cr, no divert)',
    'X — divert to Oro Flats   C — zoom-climb over ash   J — jettison sample pods',
    'Rhea Voss races you to the strip every sortie: touch first for +400 cr.',
    '',
    'Ash cells hurt components, and every hurt component changes how she flies:',
    'a stuck flap rolls you, a hurt engine yaws you, an iced pitot lies about speed.',
    'The damage panel always says exactly what each wound does. Read it before final.',
    '',
    'Landing: gear down, flaps down, under 105 kt, gentle sink, on the centreline.',
    'Too fast, too steep or off the strip and the caldera keeps the aeroplane.',
    'Fuel is bingo when the gauge says so — the decision box prices both ways out.',
  ];
  lines.forEach((line, i) => {
    txt(c, line, W / 2 - 396, 176 + i * 24, 15.5, i === 0 ? INK : DIM, 'left', i < 2 ? 700 : 600);
  });
  txt(c, 'H or P — BACK TO THE SKY', W / 2, 578, 20, TEAL, 'center', 800);
}
