// Deterministic screenshot states (?shot=cover|title|play|end). Each one puts the
// real game into an exact moment — the cover is the last sortie's final approach,
// never an opening state — so screenshots are honest renders of the game's code.

import { RADIO_LINES } from './data.js';

export function applyShot(s, name, setupSortie) {
  if (name === 'title') {
    setupSortie(0);
    s.mode = 'title';
    s.unlockedAll = true;
    s.plane.altFt = 3200; s.plane.speedKt = 132; s.plane.throttle = 0.62;
    s.plane.along = s.courseLen - 5.2; s.stormLeft = 268;
    s.rival.along = s.plane.along + 1.5; s.rival.lat = 0.34; s.rival.altFt = 3450;
    s.time = 14.2;
    return;
  }
  if (name === 'play') {
    setupSortie(2);
    s.mode = 'fly';
    s.stage = 1; s.nextRing = 1;
    s.rings[0].done = true;
    s.goals[0].done = true;
    s.samples = 5; s.score = 5240; s.credits = 1180;
    s.featsEarned = ['First Sip', 'Thread the Needle', 'Crab Walker', 'Glass Dodger', 'Pitot Liar'];
    s.damage = { pitot: true };
    s.fuelKg = 512; s.deice = 2; s.stormLeft = 252;
    s.plane.altFt = 4380; s.plane.speedKt = 141; s.plane.heading = 88;
    s.plane.lat = -0.05;
    s.rings[1].lat = 0.28; s.rings[1].altFt = 4500; s.plane.bank = -0.18; s.plane.pitch = 0.05;
    s.plane.throttle = 0.71; s.plane.vsiFpm = 640;
    s.plane.along = s.rings[1].along - 2.2;
    s.rival.along = s.plane.along + 0.8; s.rival.lat = 0.30; s.rival.altFt = 4650;
    s.radioText = RADIO_LINES.ash;
    s.time = 9.6;
    return;
  }
  if (name === 'end') {
    setupSortie(7);
    s.mode = 'end'; s.won = true;
    s.score = 21980; s.credits = 940; s.samples = 16; s.sortiesFlown = 8;
    s.featsEarned = ['First Sip', 'Thread the Needle', 'Crab Walker', 'Glass Dodger',
      'High Sipper', 'Gust Rider', 'Dusk Runner', 'Rim Dancer', 'Last Sip',
      'Greased It', 'One Engine Wonder', 'Pitot Liar', 'Bingo Brain', 'Full Pods',
      'Storm Surfer', 'Caldera Regular', 'Ines Approves', 'Vespera? Never Met Her'];
    s.endTitle = 'THE TOWN GOT ITS WARNING';
    s.endText = 'Wheels down on the last lit strip in the caldera, pods full of plume air, ' +
      'Vespera tearing the windsock off its pole behind you. By dawn the scientists have their ' +
      'sample, the town has its warning, and Ines has the kettle on. Eight sorties, one storm, ' +
      'and the survey twin — bent flap, tired engine and all — brought everybody home.';
    s.radioText = RADIO_LINES.landed;
    s.plane.altFt = 2600; s.plane.speedKt = 124; s.plane.throttle = 0.55;
    s.plane.along = s.courseLen - 3.4; s.stormLeft = 96;
    s.time = 21.4;
    return;
  }
  // cover (default): sortie 8, final approach, everything on the line
  setupSortie(7);
  s.mode = 'fly';
  s.stage = 2; s.nextRing = 2;
  s.rings[0].done = true; s.rings[1].done = true;
  s.goals[0].done = true; s.goals[1].done = true;
  s.samples = 16; s.score = 18420; s.credits = 640;
  s.featsEarned = ['First Sip', 'Thread the Needle', 'Crab Walker', 'Glass Dodger',
    'High Sipper', 'Gust Rider', 'Dusk Runner', 'Rim Dancer', 'Pitot Liar',
    'One Engine Wonder', 'Flap? What Flap?', 'Bingo Brain', 'Full Pods',
    'Storm Surfer', 'Caldera Regular', 'Cinder Kissed', 'Ring Shepherd'];
  s.damage = { flapL: true, engineR: true, pitot: true };
  s.fuelKg = 212; s.deice = 1; s.stormLeft = 227;
  s.flaps = 1; s.gear = 1;
  s.plane.altFt = 1240; s.plane.speedKt = 118; s.plane.heading = 92;
  s.plane.lat = 0.07; s.plane.bank = 0.10; s.plane.pitch = -0.045;
  s.plane.throttle = 0.58; s.plane.vsiFpm = -520;
  s.plane.along = s.courseLen - 1.6;
  // ash cell hanging over final, Rhea diving for the same strip ahead-right:
  // the cover shows the threat and the race, not just the instruments
  s.ashCells = [{ along: s.plane.along + 1.05, lat: -0.42, altFt: 1900, seed: 777 }];
  s.rival.along = s.plane.along + 0.75; s.rival.lat = 0.30; s.rival.altFt = 1900;
  s.radioText = RADIO_LINES.final;
  s.time = 17.8;
}
