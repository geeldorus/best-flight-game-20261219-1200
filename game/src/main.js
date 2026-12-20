// CINDERLINE — ash survey over Mount Veyra. Game state, flight model, campaign.
// Eight sorties, each two sample rings and a landing, against a storm countdown.
// Damage is never just a number: every hurt component changes how she flies.

import { AIRCRAFT, SORTIES, REFITS, FEATS, RADIO_LINES } from './data.js';
import { drawWorld, seeded } from './world.js';
import { drawAircraft } from './aircraft.js';
import { drawHUD, drawTitle, drawRefit, drawEnd, drawHelp } from './hud.js';
import { ensureAudio, startEngine, updateEngine, stopEngine, sfx, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const s = {
  mode: 'title', time: 0, sortieIndex: 0, sortie: SORTIES[0],
  aircraft: AIRCRAFT[1], aircraftChoices: AIRCRAFT, unlockedAll: false,
  plane: { along: 0, lat: 0, altFt: 2400, speedKt: 120, heading: 90, bank: 0,
    pitch: 0, throttle: 0.6, vsiFpm: 0 },
  rings: [], ashCells: [], goals: [], stage: 0, nextRing: 0,
  courseLen: 9.6, stormLeft: 300, fuelKg: 800, maxFuelKg: 880,
  score: 0, credits: 600, samples: 0, sortiesFlown: 0,
  damage: {}, deice: 2, flaps: 0, gear: 0, yawInput: 0,
  refits: new Set(), refitChoices: [], featsEarned: [],
  radioText: RADIO_LINES.start, planText: '', threat: null,
  decision: { stripNm: 9.6, landFuelKg: 400, sampleCr: 0, divertNm: 3.8, repairCr: 0 },
  forecast: null, pods: true, podFallT: 0, climbT: 0, committed: false,
  rival: { name: 'RHEA VOSS · SABLE TERN', along: -0.6, lat: 0.42, altFt: 2900,
    speedKt: 154, arrived: false },
  message: '', messageT: 0, lastResult: '', nextSortie: SORTIES[1],
  won: false, endTitle: '', endText: '', help: false, paused: false,
  ashTimer: 0, gustTimer: 4, radioTimer: 0,
};

const keys = new Set();
const mouse = { down: false, x: W / 2, y: H / 2 };
const shotName = new URLSearchParams(location.search).get('shot');
let frozen = false;

function setupSortie(index) {
  s.sortieIndex = index;
  s.sortie = SORTIES[index];
  s.stage = 0; s.nextRing = 0;
  s.courseLen = 9.6;
  s.stormLeft = s.sortie.stormSec;
  s.maxFuelKg = s.aircraft.tankKg + (s.refits.has('tank') ? 220 : 0);
  s.fuelKg = s.maxFuelKg;
  s.deice = s.refits.has('deice') ? 3 : 2;
  s.damage = {}; s.flaps = 0; s.gear = 0;
  s.plane = { along: 0, lat: 0, altFt: 2300, speedKt: 122, heading: 90,
    bank: 0, pitch: 0.04, throttle: 0.66, vsiFpm: 300 };
  const gate = s.sortie.gateFt;
  s.rings = [
    { along: 3.1, lat: (seeded(index * 7 + 1) - 0.5) * 0.9, altFt: gate - 500, done: false },
    { along: 6.3, lat: (seeded(index * 7 + 2) - 0.5) * 1.1, altFt: gate + 300, done: false },
  ];
  s.ashCells = [];
  for (let i = 0; i < s.sortie.ash; i++) {
    s.ashCells.push({
      along: 1.8 + i * (7.4 / Math.max(1, s.sortie.ash)) + seeded(index * 13 + i) * 0.8,
      lat: (seeded(index * 17 + i * 3) - 0.5) * 1.5,
      altFt: gate + (seeded(index * 19 + i) - 0.5) * 1600,
      seed: index * 100 + i * 17 + 5,
    });
  }
  const ringPts = 600 + index * 140;
  s.goals = [
    { label: s.sortie.stages[0], pts: ringPts, done: false },
    { label: s.sortie.stages[1], pts: ringPts + 240, done: false },
    { label: s.sortie.stages[2], pts: 900 + index * 160, done: false },
  ];
  s.radioText = index === 7 ? RADIO_LINES.final : RADIO_LINES.start;
  s.ashTimer = 0; s.gustTimer = 3 + seeded(index) * 3;
  s.pods = true; s.podFallT = 0; s.climbT = 0; s.committed = false;
  // Rhea Voss flies the same rings for the rival survey firm, a beat behind
  // you at the start and faster every sortie — the strip pays whoever is first.
  s.rival = { name: 'RHEA VOSS · SABLE TERN', along: -0.6 - index * 0.05,
    lat: 0.42, altFt: gate + 150, speedKt: 148 + index * 5, arrived: false };
  updateDerived();
}

function awardFeat(name) {
  if (FEATS.includes(name) && !s.featsEarned.includes(name)) {
    s.featsEarned.push(name);
    showMessage(`FEAT EARNED — ${name}`);
    s.score += 150;
  }
}

function showMessage(msg) { s.message = msg; s.messageT = 2.6; }
function radio(line) { s.radioText = line; sfx.squelch(); }

function updateDerived() {
  const p = s.plane;
  const stripNm = Math.max(0, s.courseLen - p.along);
  const podFactor = s.pods ? 1 : 0.82; // pods gone: 180 kg lighter, 18% less burn
  const burnPerNm = (34 + p.throttle * 26) * podFactor;
  const hurtCount = Object.keys(s.damage).length;
  const sampleCr = s.pods ? s.sortie.pay + (s.refits.has('pods') ? 120 : 0) : 0;
  s.decision = {
    stripNm,
    landFuelKg: Math.round(s.fuelKg - stripNm * burnPerNm),
    sampleCr,
    divertNm: 3.8,
    repairCr: 180 + hurtCount * 140,
  };
  // The forecast table: four ways out of the next three minutes, each priced
  // from live state with the same arithmetic the flight model will charge.
  const groundNmPerSec = Math.max(0.02, p.speedKt / 3600 * 2.4);
  const etaSec = stripNm / groundNmPerSec;
  const baseBurnPerSec = (2.2 + p.throttle * 6.5) * (s.aircraft.topKt / 196) * podFactor;
  let ashTopFt = p.altFt + 900;
  for (const cell of s.ashCells) {
    const d = cell.along - p.along;
    if (d > -0.2 && d < 3.2) ashTopFt = Math.max(ashTopFt, cell.altFt + 900);
  }
  const climbFt = Math.max(240, ashTopFt - p.altFt);
  const climbMin = climbFt / 2600; // zoom climb rate, speed bleeds off
  const climbExtraKg = Math.round(climbMin * 60 * baseBurnPerSec * 0.5);
  const landAfterClimbKg = Math.round(s.fuelKg - climbExtraKg - stripNm * burnPerNm);
  s.forecast = {
    press: { stripNm, landFuelKg: s.decision.landFuelKg, sampleCr,
      etaSec, marginSec: s.stormLeft - etaSec },
    divert: { divertNm: 3.8, repairCr: s.decision.repairCr, sampleLostCr: sampleCr,
      landFuelKg: Math.round(s.fuelKg - 3.8 * burnPerNm) },
    climb: { targetFt: Math.round(p.altFt + climbFt), climbFt: Math.round(climbFt),
      extraKg: climbExtraKg, minutes: climbMin, landFuelKg: landAfterClimbKg,
      reachable: landAfterClimbKg > 0 },
    jettison: { weightKg: 180, savesKg: Math.round(stripNm * burnPerNm * 0.18),
      creditsLostCr: sampleCr, touchDeltaKt: -8, stallKt: 70 },
  };
  // nearest ash cell ahead becomes the labelled threat
  let best = null;
  for (const cell of s.ashCells) {
    const d = cell.along - p.along;
    if (d > -0.2 && (!best || d < best.distNm)) {
      const altGap = cell.altFt - p.altFt;
      best = {
        name: 'ASH CELL', distNm: Math.max(0.1, d),
        state: d < 1.2 ? 'CLOSING FAST' : 'DRIFTING ACROSS',
        counter: altGap > 300
          ? `stay below ${(Math.round((cell.altFt - 900) / 100) * 100).toLocaleString()} ft or swing ${cell.lat > p.lat ? 'LEFT' : 'RIGHT'} — it chokes engines and eats flaps`
          : `climb above ${(Math.round((cell.altFt + 900) / 100) * 100).toLocaleString()} ft or swing ${cell.lat > p.lat ? 'LEFT' : 'RIGHT'} — it chokes engines and eats flaps`,
      };
    }
  }
  if (s.sortie.windKt >= 16 && (!best || best.distNm > 3.4)) {
    best = { name: 'GUST FRONT', distNm: 2.8, state: `CROSSWIND ${s.sortie.windKt} KT`,
      counter: `crab ${Math.round(s.sortie.windKt * 0.55)}° into wind on final, flaps late, power ready` };
  }
  s.threat = best;
  // PLAN chain: action → consequence → objective, with exact numbers
  if (s.stage < 2) {
    const ring = s.rings[s.stage];
    const d = Math.max(0, ring.along - p.along);
    const climb = ring.altFt - p.altFt;
    s.planText = `${climb > 80 ? `Climb ${Math.round(climb)} ft` : climb < -80 ? `Descend ${Math.round(-climb)} ft` : 'Hold altitude'}` +
      ` → thread ring ${s.stage + 1} in ${d.toFixed(1)} NM (+${s.goals[s.stage].pts})` +
      ` → pods ${s.samples + 1}/16 → then strip, land with ~${s.decision.landFuelKg} kg`;
  } else {
    const sink = Math.round(Math.max(0, -p.vsiFpm));
    s.planText = `Hold ${String(Math.round(p.heading)).padStart(3, '0')}° → sink ${sink} fpm` +
      ` → touch ~${Math.max(72, Math.round(p.speedKt - 14))} kt on centreline` +
      ` → sample pays +${s.decision.sampleCr} cr, field shuts in ${Math.floor(s.stormLeft / 60)}:${String(Math.ceil(s.stormLeft % 60)).padStart(2, '0')}`;
  }
}

function startCampaign() {
  s.score = 0; s.credits = 600; s.samples = 0; s.sortiesFlown = 0;
  s.refits = new Set(); s.featsEarned = [];
  setupSortie(0);
  s.mode = 'fly';
  ensureAudio(); startEngine();
  radio(RADIO_LINES.start);
}

function endSortie(result) {
  stopEngine();
  s.sortiesFlown = s.sortieIndex + 1;
  if (s.sortieIndex >= 7) {
    s.mode = 'end';
    s.won = result === 'landed';
    if (s.won) {
      awardFeat('Last Sip');
      if (s.samples >= 16) awardFeat('Full Pods');
      s.endTitle = 'THE TOWN GOT ITS WARNING';
      s.endText = 'Wheels down on the last lit strip in the caldera, pods full of plume air, ' +
        'Vespera tearing the windsock off its pole behind you. By dawn the scientists have ' +
        'their sample, the town has its warning, and Ines has the kettle on.';
      radio(RADIO_LINES.landed); sfx.win();
    }
    return;
  }
  s.lastResult = result === 'landed' ? 'LANDED AT VEYRA' : 'DIVERTED TO ORO FLATS';
  s.nextSortie = SORTIES[s.sortieIndex + 1];
  const start = (s.sortieIndex * 3) % REFITS.length;
  s.refitChoices = [];
  for (let i = 0; i < 8; i++) s.refitChoices.push(REFITS[(start + i) % REFITS.length]);
  s.mode = 'refit';
}

function crash(title, text) {
  stopEngine(); sfx.crash();
  s.mode = 'end'; s.won = false;
  s.endTitle = title; s.endText = text;
  s.sortiesFlown = s.sortieIndex + 1;
  radio(RADIO_LINES.crash);
}

function landNow() {
  if (s.mode !== 'fly') return; // touchdown pays once, then she rolls out
  const p = s.plane;
  const gentle = p.vsiFpm > -950;
  const onSpeed = p.speedKt <= (s.refits.has('brakes') ? 118 : 108);
  const centred = Math.abs(p.lat) < 0.30;
  if (!s.gear) return crash('BELLY ON THE BASALT',
    'Gear still up, the survey twin slides down the strip in a shower of sparks. ' +
    'The sample pods survive. The aeroplane, mostly, does not. Ines is already running.');
  if (s.damage.gear && p.speedKt > 95) return crash('THE BENT STRUT FOLDS',
    'The bent nose gear takes the touchdown exactly as badly as the damage panel promised. ' +
    'She slews off into the cinders at 90 kt. Everyone walks away; the survey does not.');
  if (!centred) return crash('OFF THE STRIP',
    'Touchdown in the basalt benches beside the lights. A wing digs in, the world cartwheels, ' +
    'and Veyra keeps another aeroplane. The centreline was right there.');
  if (!onSpeed || !gentle) {
    if (s.refits.has('seats') && p.vsiFpm > -1400) {
      s.damage.gear = true;
    } else {
      return crash('TOO HOT, TOO STEEP',
        `Touchdown at ${Math.round(p.speedKt)} kt sinking ${Math.round(-p.vsiFpm)} fpm is not a landing, ` +
        'it is an arrival. The gear folds, the pods burst, and the plume keeps its secrets.');
    }
  }
  s.goals[2].done = true;
  s.score += s.goals[2].pts;
  let pay = s.pods ? s.sortie.pay + (s.rings.every(r => r.done) ? 200 : 0) : 0;
  const beatRhea = !s.rival.arrived;
  if (beatRhea) { pay += 400; s.score += 500; }
  if (s.committed) { pay += 300; s.score += 400; }
  s.credits += pay;
  sfx.thud(); sfx.stage();
  showMessage(`TOUCHDOWN — +${s.goals[2].pts} · PAY ${pay} CR` +
    (beatRhea ? ' · BEAT RHEA +400' : '') + (s.committed ? ' · PRESS-ON PAID +300' : ''));
  if (p.speedKt < 92 && gentle) awardFeat('Greased It');
  if (s.damage.engineR) awardFeat('One Engine Wonder');
  if (s.sortieIndex === 0) awardFeat('First Sip');
  if (s.sortieIndex === 5) awardFeat('Dusk Runner');
  if (s.sortieIndex === 6) awardFeat('Rim Dancer');
  radio(RADIO_LINES.landed);
  s.mode = 'landing';
  setTimeout(() => { if (s.mode === 'landing') endSortie('landed'); }, 1400);
}

function pressOn() {
  if (s.mode !== 'fly' || s.committed) return;
  s.committed = true;
  radio('Pressing on, copied. No divert now — the strip or the basalt, and +300 cr if you make it.');
  showMessage('COMMITTED — PRESS ON, DIVERT CLOSED, +300 CR ON LANDING');
  sfx.stage(); updateDerived();
}

function climbOverAsh() {
  if (s.mode !== 'fly' || s.climbT > 0) return;
  const f = s.forecast.climb;
  s.climbT = f.minutes * 60;
  showMessage(`ZOOM CLIMB TO ${f.targetFt.toLocaleString()} FT — +${f.extraKg} KG, SPEED BLEEDS`);
  radio('Climbing over the ash lane. Watch the speed, Survey One.');
  sfx.stage(); updateDerived();
}

function jettisonPods() {
  if (s.mode !== 'fly' || !s.pods) return;
  const lost = s.forecast.jettison.creditsLostCr;
  s.pods = false; s.podFallT = 2.4;
  showMessage(`PODS AWAY — −180 KG, SAMPLE −${lost.toLocaleString()} CR, STALL NOW 70 KT`);
  radio('Pods away. Lighter, slower to stall — and the scientists just felt that.');
  sfx.alarm(); updateDerived();
}

function divert() {
  if (s.mode !== 'fly') return;
  if (s.committed) {
    showMessage('DIVERT CLOSED — YOU PRESSED ON. LAND HER.');
    sfx.alarm(); return;
  }
  const cost = s.decision.repairCr - (s.refits.has('flares') ? 150 : 0);
  s.credits = Math.max(0, s.credits - Math.max(0, cost));
  awardFeat('Diverted, Not Defeated');
  radio(RADIO_LINES.divert);
  showMessage(`DIVERTED — REPAIR ${Math.max(0, cost)} CR, SAMPLE LOST`);
  sfx.stage();
  endSortie('diverted');
}

function hurtComponent() {
  const pool = ['flapL', 'engineR', 'pitot', 'windshield', 'gear', 'pod']
    .filter(id => !s.damage[id]);
  if (!pool.length) return;
  const id = pool[Math.floor(Math.random() * pool.length)];
  s.damage[id] = true;
  sfx.alarm();
  radio(RADIO_LINES.damage);
  const names = { flapL: 'LEFT FLAP STUCK AT 10°', engineR: 'RIGHT ENGINE DOWN TO 74%',
    pitot: 'PITOT ICED — SPEED READS +18 KT', windshield: 'WINDSHIELD ASH-FILMED',
    gear: 'NOSE GEAR BENT', pod: 'SAMPLE POD CRACKED' };
  showMessage(`⚠ ${names[id]}`);
  if (id === 'pitot') awardFeat('Pitot Liar');
  if (id === 'flapL') awardFeat('Flap? What Flap?');
}

function update(dt) {
  s.time += dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.mode !== 'fly' && s.mode !== 'landing') return;
  const p = s.plane;
  if (s.mode === 'landing') {
    // rollout: brakes bite, props idle, no second touchdown hiding in the loop
    p.speedKt = Math.max(0, p.speedKt - dt * 26);
    p.along += p.speedKt / 3600 * 2.4 * dt;
    p.altFt = 0; p.vsiFpm = 0; p.throttle = Math.max(0, p.throttle - dt * 0.8);
    updateEngine(p.throttle, p.speedKt, !!s.damage.engineR);
    updateDerived();
    return;
  }

  // --- controls: keys, or hold mouse and move to steer ---
  let rollIn = 0, pitchIn = 0;
  if (keys.has('arrowleft') || keys.has('a')) rollIn -= 1;
  if (keys.has('arrowright') || keys.has('d')) rollIn += 1;
  if (keys.has('arrowup')) pitchIn -= 1;
  if (keys.has('arrowdown')) pitchIn += 1;
  if (mouse.down) {
    rollIn += Math.max(-1, Math.min(1, (mouse.x - W / 2) / 260));
    pitchIn += Math.max(-1, Math.min(1, (mouse.y - H / 2) / 220));
  }
  if (keys.has('w')) p.throttle = Math.min(1, p.throttle + dt * 0.45);
  if (keys.has('s')) p.throttle = Math.max(0, p.throttle - dt * 0.45);
  s.yawInput = rollIn;

  // --- flight model with damage consequences baked in ---
  const rollAuthority = s.refits.has('wingtip') ? 1.2 : 1;
  let bankTarget = rollIn * 0.62 * rollAuthority;
  if (s.damage.flapL && s.flaps > 0.4) bankTarget += 0.16; // stuck flap rolls her right
  if (s.damage.engineR && p.throttle > 0.8) bankTarget -= 0.07;
  p.bank += (bankTarget - p.bank) * Math.min(1, dt * 3.2);
  const pitchTarget = pitchIn * 0.30;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 2.6);

  const thrust = (s.refits.has('engine-tune') ? 1.08 : 1) *
    (s.damage.engineR ? (s.refits.has('oil') ? 0.92 : 0.86) : 1);
  const targetSpeed = 52 + p.throttle * (s.aircraft.topKt - 52) * thrust
    - Math.max(0, -p.pitch) * 46 - s.flaps * 16 - s.gear * 9
    - (s.climbT > 0 ? 22 : 0) - (s.pods ? 0 : 6); // zoom climb bleeds speed; light pods-off too
  p.speedKt += (targetSpeed - p.speedKt) * Math.min(1, dt * 0.55);
  const stallKt = s.pods ? 78 : 70; // 180 kg of pods gone, she stalls 8 kt slower
  const stall = p.speedKt < stallKt;
  if (stall && Math.floor(s.time * 2) !== Math.floor((s.time - dt) * 2)) sfx.stall();

  const climbPower = s.aircraft.climb * (s.refits.has('props') ? 1.15 : 1);
  let vsi = -p.pitch * p.speedKt * 26 * climbPower - s.flaps * 120;
  if (s.climbT > 0) { s.climbT -= dt; vsi += 1700; } // forecast zoom climb, ~2,600 fpm all-in
  if (s.podFallT > 0) s.podFallT -= dt;
  if (stall) vsi -= (stallKt - p.speedKt) * 55;
  if (p.throttle < 0.25) vsi -= 260;
  p.vsiFpm += (vsi - p.vsiFpm) * Math.min(1, dt * 2.2);
  p.altFt += p.vsiFpm * dt / 60;

  p.heading = 90 + p.bank * 46 + (s.damage.engineR ? -3 : 0);
  const groundSpeedNm = p.speedKt / 3600 * 2.4; // compressed survey time
  p.along += groundSpeedNm * dt * Math.cos(p.bank * 0.5);
  p.lat += (p.bank * 0.055 + s.sortie.windKt * 0.00045) * dt * (p.speedKt / 120);

  // fuel + storm clocks (climb charges the forecast's extra half-burn)
  s.fuelKg -= dt * (2.2 + p.throttle * 6.5) * (s.aircraft.topKt / 196)
    * (s.pods ? 1 : 0.82) * (s.climbT > 0 ? 1.5 : 1);

  // Rhea races the same course: rings first, then the strip, first down wins
  const rv = s.rival;
  if (!rv.arrived) {
    rv.along += rv.speedKt / 3600 * 2.4 * dt * (1 + 0.04 * Math.sin(s.time * 0.7));
    const rvTarget = s.stage < 2 ? s.rings[s.stage] : { lat: 0, altFt: 900 };
    rv.lat += (rvTarget.lat - rv.lat) * Math.min(1, dt * 0.25);
    rv.altFt += (rvTarget.altFt - rv.altFt) * Math.min(1, dt * 0.2);
    if (rv.along >= s.courseLen) {
      rv.arrived = true;
      radio('Rhea Voss is down first, Survey One. The strip bonus is hers — bring the sample anyway.');
      showMessage('RHEA TOUCHED FIRST — STRIP BONUS GONE');
    }
  }
  s.stormLeft -= dt;
  if (s.fuelKg < 170 && s.fuelKg + dt * 8 >= 170) { radio(RADIO_LINES.bingo); awardFeat('Bingo Brain'); }
  if (s.fuelKg <= 0) {
    s.fuelKg = 0; p.throttle = 0;
    if (p.altFt <= 40) return crash('GLIDED INTO THE CALDERA',
      'Tanks dry, props windmilling, she settles into the basalt short of the lights. ' +
      'Bingo fuel means decide — the decision box had the numbers all along.');
  }
  if (s.stormLeft <= 0) {
    if (s.fuelKg > 120) { showMessage('FIELD CLOSED — FORCED DIVERT'); return divert(); }
    return crash('VESPERA TAKES THE FIELD',
      'The cyclone front rolls over the strip and the lights vanish in rain and ash. ' +
      'There is nowhere left to put her down. The storm always collects.');
  }

  // gusts in Vespera's outer bands
  s.gustTimer -= dt;
  if (s.sortie.windKt >= 14 && s.gustTimer <= 0) {
    s.gustTimer = 2.6 + Math.random() * 3.4;
    p.bank += (Math.random() - 0.5) * (s.refits.has('gyro') ? 0.16 : 0.34);
    if (s.refits.has('radio')) radio('Gust rolling off the rim — brace for the roll, Survey One.');
    awardFeat('Gust Rider');
  }

  // ash cells: cinder patter, engine choke, component damage
  let inAsh = false;
  for (const cell of s.ashCells) {
    if (Math.abs(cell.along - p.along) < 0.30 &&
        Math.abs(cell.lat - p.lat) < 0.34 &&
        Math.abs(cell.altFt - p.altFt) < 850) inAsh = true;
  }
  if (inAsh) {
    if (Math.random() < dt * 14) sfx.cinder();
    p.speedKt -= dt * (s.refits.has('filter') ? 2.2 : 4.6);
    s.ashTimer += dt;
    if (s.ashTimer > 1.35) { s.ashTimer = 0; hurtComponent(); }
  } else s.ashTimer = Math.max(0, s.ashTimer - dt);

  // rings
  if (s.stage < 2) {
    const ring = s.rings[s.stage];
    if (p.along >= ring.along) {
      const latOk = Math.abs(p.lat - ring.lat) < 0.36;
      const altOk = Math.abs(p.altFt - ring.altFt) < 780;
      if (latOk && altOk) {
        ring.done = true;
        s.goals[s.stage].done = true;
        let pts = s.goals[s.stage].pts;
        if (s.damage.pod) { pts = Math.round(pts / 2); delete s.damage.pod; }
        if (s.refits.has('pods')) s.credits += 60;
        s.score += pts; s.samples += 1;
        sfx.ring(); showMessage(`SAMPLE RING ${s.stage + 1} — +${pts}`);
        radio(RADIO_LINES.ring);
        if (Math.abs(p.lat - ring.lat) < 0.12 && Math.abs(p.altFt - ring.altFt) < 300) {
          awardFeat('Thread the Needle');
        }
        if (s.stage === 1 && s.sortieIndex === 3) awardFeat('High Sipper');
      } else {
        showMessage(`RING ${s.stage + 1} MISSED — ${!altOk ? 'WRONG ALTITUDE' : 'OFF LINE'}`);
        sfx.alarm();
      }
      s.stage += 1; s.nextRing = s.stage;
      if (s.stage === 2) radio('Strip is lit ahead of you. Gear, flaps, and bring her home.');
    }
  }

  // terrain / landing
  if (p.altFt <= 0) {
    p.altFt = 0;
    if (p.along > s.courseLen - 0.55 && p.along < s.courseLen + 0.9 && s.stage === 2) return landNow();
    return crash('INTO THE BASALT',
      'The caldera floor arrives all at once. Altitude is life out here, and the survey ' +
      'twin had run out of both. Ines marks the spot for the rescue crew.');
  }
  if (s.stage === 2 && p.along >= s.courseLen + 0.55) {
    if (p.altFt < 520) return landNow();
    // overshoot: go around, storm clock keeps eating
    p.along = s.courseLen - 3.0;
    s.stormLeft -= 18;
    showMessage('OVERSHOOT — GO AROUND (−18 s OF STORM)');
    radio('Too high over the threshold. Going around — Vespera will not wait twice.');
    sfx.alarm();
  }

  updateEngine(p.throttle, p.speedKt, !!s.damage.engineR);
  updateDerived();
}

function render() {
  c.save();
  if (s.mode === 'fly' || s.mode === 'landing') {
    c.translate(W / 2, H / 2);
    c.rotate(-s.plane.bank * 0.16);
    c.translate(-W / 2, -H / 2);
  }
  drawWorld(c, W, H, s);
  drawAircraft(c, W, H, s);
  c.restore();
  if (s.mode === 'title') drawTitle(c, W, H, s);
  else if (s.mode === 'refit') drawRefit(c, W, H, s);
  else if (s.mode === 'end') drawEnd(c, W, H, s);
  else drawHUD(c, W, H, s);
  if (s.help) drawHelp(c, W, H, s);
  if (s.paused && !s.help) {
    c.fillStyle = 'rgba(8,11,16,0.55)'; c.fillRect(0, 0, W, H);
    c.font = '900 54px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillStyle = '#ffd98a'; c.fillText('PAUSED — VESPERA WAITS FOR NO ONE', W / 2, H / 2);
    c.font = '700 20px system-ui, sans-serif'; c.fillStyle = '#f2ead8';
    c.fillText('P to resume · H for help', W / 2, H / 2 + 44);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen && !s.paused && !s.help) update(dt);
  else if (!frozen) s.time += dt * 0.0; // held breath while paused
  render();
  requestAnimationFrame(frame);
}

// ---------- input ----------
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  ensureAudio();
  if (k === 'h') { s.help = !s.help; return; }
  if (k === 'p' || k === 'escape') { s.paused = !s.paused; return; }
  if (k === 'm') { setMuted(!isMuted()); showMessage(isMuted() ? 'SOUND OFF' : 'SOUND ON'); return; }
  if (s.mode === 'title') {
    if (['1', '2', '3', '4'].includes(k)) {
      const a = AIRCRAFT[Number(k) - 1];
      if (s.unlockedAll || s.sortieIndex >= a.unlock) { s.aircraft = a; setupSortie(0); sfx.click(); }
    }
    if (k === 'enter' || k === ' ') startCampaign();
    return;
  }
  if (s.mode === 'refit' && (k === 'enter' || k === ' ')) {
    setupSortie(s.sortieIndex + 1);
    s.mode = 'fly'; startEngine();
    return;
  }
  if (s.mode === 'end' && (k === 'enter' || k === ' ')) {
    s.mode = 'title'; s.unlockedAll = true; setupSortie(0);
    return;
  }
  if (s.mode !== 'fly') return;
  if (k === 'f') {
    s.flaps = s.flaps > 0.5 ? 0 : 1;
    showMessage(s.flaps ? (s.damage.flapL ? 'FLAPS DOWN — LEFT ONE STUCK, SHE ROLLS RIGHT' : 'FLAPS DOWN') : 'FLAPS UP');
    sfx.click();
  }
  if (k === 'g') {
    s.gear = s.gear > 0.5 ? 0 : 1;
    showMessage(s.gear ? 'GEAR DOWN — THREE GREENS' : 'GEAR UP');
    sfx.click();
  }
  if (k === 'x') divert();
  if (k === 'v') pressOn();
  if (k === 'c') climbOverAsh();
  if (k === 'j') jettisonPods();
  if (k === 'r') { setupSortie(s.sortieIndex); showMessage('SORTIE RESTARTED'); }
  if (k === '1' || k === '2') spendDeice(k);
});

function spendDeice(k) {
  if (s.deice <= 0) { showMessage('DE-ICE EMPTY — WHAT YOU SEE IS WHAT YOU GET'); sfx.alarm(); return; }
  if (k === '1') {
    if (!s.damage.pitot) { showMessage('PITOT ALREADY TRUE — SAVE THE FLUID'); return; }
    delete s.damage.pitot; s.deice -= 1;
    showMessage('PITOT CLEARED — AIRSPEED TRUE AGAIN');
  } else {
    if (!s.damage.windshield) { showMessage('WINDSHIELD CLEAR — SAVE THE FLUID'); return; }
    delete s.damage.windshield; s.deice -= 1;
    showMessage('WINDSHIELD CLEARED — RINGS TO 4 NM');
  }
  sfx.stage(); updateDerived();
}

addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const pos = canvasPos(e);
  mouse.down = true; mouse.x = pos.x; mouse.y = pos.y;
  if (s.mode === 'title') {
    for (let i = 0; i < 4; i++) {
      const x = W / 2 - 470 + i * 242, y = 330;
      if (pos.x > x && pos.x < x + 228 && pos.y > y && pos.y < y + 150) {
        const a = AIRCRAFT[i];
        if (s.unlockedAll || s.sortieIndex >= a.unlock) { s.aircraft = a; setupSortie(0); sfx.click(); }
        return;
      }
    }
    startCampaign();
  } else if (s.mode === 'refit') {
    s.refitChoices.forEach((r, i) => {
      const x = 70 + (i % 4) * 292, y = 150 + Math.floor(i / 4) * 104;
      if (pos.x > x && pos.x < x + 276 && pos.y > y && pos.y < y + 92) {
        if (!s.refits.has(r.id) && s.credits >= r.cost) {
          s.credits -= r.cost; s.refits.add(r.id); sfx.buy();
          if (s.refits.size >= 5) awardFeat('Caldera Regular');
        } else sfx.alarm();
      }
    });
    if (pos.y > H - 90) {
      setupSortie(s.sortieIndex + 1); s.mode = 'fly'; startEngine();
    }
  } else if (s.mode === 'end') {
    s.mode = 'title'; s.unlockedAll = true; setupSortie(0);
  }
});
canvas.addEventListener('pointermove', (e) => {
  const pos = canvasPos(e); mouse.x = pos.x; mouse.y = pos.y;
});
addEventListener('pointerup', () => { mouse.down = false; });

// ---------- boot ----------
setupSortie(0);
s.mode = 'title';
if (shotName) {
  applyShot(s, shotName, setupSortie);
  updateDerived(); // cover numbers are the forecast table's own arithmetic
  frozen = true;
}
window.__cinderline = s; // playtest/debug handle: live state, forecast included
requestAnimationFrame(frame);
