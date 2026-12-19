// CINDERLINE campaign data: the Veyra ash survey, eight sorties against Cyclone Vespera.
// Every sortie is three stages (two sample rings, then the strip), so the campaign
// totals 24 stages. Names, places and numbers here are the game's own fiction.

export const PLACE = {
  field: 'VEYRA CALDERA STRIP',
  volcano: 'MOUNT VEYRA',
  storm: 'CYCLONE VESPERA',
  radio: 'INES QUILL · VEYRA TOWER',
  pilot: 'YOU · SURVEY ONE',
};

export const AIRCRAFT = [
  { id: 'moth', name: 'DV-2 ASHMOTH', role: 'twin survey trainer', topKt: 168, climb: 0.82,
    tankKg: 640, armour: 0.8, paint: '#e8b13c', trim: '#27313d', unlock: 0,
    blurb: 'Forgiving wings, small tanks. The strip hack everyone learned on.' },
  { id: 'surveyor', name: 'DV-4 SURVEYOR', role: 'ash-sampling twin', topKt: 196, climb: 1.0,
    tankKg: 880, armour: 1.0, paint: '#d95f33', trim: '#1d2733', unlock: 2,
    blurb: 'Heated sample pods and a pitot that mostly tells the truth.' },
  { id: 'basalt', name: 'KR-7 BASALT', role: 'heavy plume runner', topKt: 214, climb: 0.94,
    tankKg: 1180, armour: 1.35, paint: '#4f7d8c', trim: '#141c24', unlock: 4,
    blurb: 'Armoured belly, thirsty engines, shrugs off falling cinders.' },
  { id: 'comet', name: 'DV-9 COMETTAIL', role: 'high-altitude sampler', topKt: 238, climb: 1.22,
    tankKg: 1020, armour: 0.9, paint: '#c73e54', trim: '#f2e3c6', unlock: 6,
    blurb: 'Built to sit above the plume and sip samples at 12,000 ft.' },
];

// windKt: crosswind on final. ash: cells seeded. gateFt: ring altitude band centre.
export const SORTIES = [
  { n: 1, name: 'FIRST ASH', brief: 'Calm dawn. Learn the caldera, thread two rings, land before the kettle boils.',
    windKt: 4, ash: 1, gateFt: 2600, stormSec: 300, pay: 400,
    stages: ['Climb-out ring over the lava lake', 'Sample ring in the plume edge', 'Land on Veyra strip, heading 090'] },
  { n: 2, name: 'SULPHUR ROAD', brief: 'The plume leans east. Crosswind picks up over the basalt benches.',
    windKt: 8, ash: 2, gateFt: 3400, stormSec: 285, pay: 520,
    stages: ['Ring above Sulphur Road', 'Ring inside the yellow drift', 'Crosswind landing, crab 8 kt'] },
  { n: 3, name: 'GLASS RAIN', brief: 'Obsidian grit is falling on the north bench. It eats flaps and paint alike.',
    windKt: 10, ash: 3, gateFt: 4200, stormSec: 270, pay: 660,
    stages: ['Ring over the glass fields', 'Ring under the grit curtain', 'Land with whatever flaps remain'] },
  { n: 4, name: 'THE LONG SIP', brief: 'High samples today: the scientists want plume air from 6,000 ft, undiluted.',
    windKt: 12, ash: 3, gateFt: 6000, stormSec: 260, pay: 820,
    stages: ['Climb ring at the caldera rim', 'High ring in the plume core', 'Long descent, watch the fuel'] },
  { n: 5, name: 'VESPERA KNOCKS', brief: 'The cyclone outer bands arrive. Gusts roll off the rim without warning.',
    windKt: 16, ash: 4, gateFt: 4800, stormSec: 245, pay: 980,
    stages: ['Ring in the gust corridor', 'Ring behind the ash wall', 'Gusty landing, go-around is free'] },
  { n: 6, name: 'NIGHT FREIGHT OF ASH', brief: 'Dusk run. The strip lights are lit, the plume glows, the wind does not care.',
    windKt: 18, ash: 4, gateFt: 5200, stormSec: 235, pay: 1150,
    stages: ['Dusk ring over the glowing lake', 'Ring in the lit plume', 'Night landing on the light line'] },
  { n: 7, name: 'THE RIM IS CLOSING', brief: 'Vespera is eating the horizon. Two rings, one strip, no second chances.',
    windKt: 22, ash: 5, gateFt: 5600, stormSec: 220, pay: 1350,
    stages: ['Ring at the closing rim', 'Ring in the storm shear', 'Land before the field closes'] },
  { n: 8, name: 'LAST SIP BEFORE VESPERA', brief: 'Final sortie. The plume sample that saves the town, or the divert that saves you.',
    windKt: 26, ash: 6, gateFt: 5800, stormSec: 205, pay: 1700,
    stages: ['Ring in the ash lane', 'Final ring, plume core', 'Final approach: land/divert'] },
];

export const REFITS = [
  { id: 'pitot-heat', name: 'Pitot heater coil', cost: 180, note: 'Iced pitot error halved: +9 kt, not +18' },
  { id: 'flap-servo', name: 'Flap servo overhaul', cost: 220, note: 'Stuck flap frees itself after 20 s' },
  { id: 'engine-tune', name: 'Engine tune-up', cost: 260, note: '+8% thrust on both engines' },
  { id: 'tank', name: 'Slipper tanks', cost: 300, note: '+220 kg fuel every sortie' },
  { id: 'deice', name: 'Extra de-ice fluid', cost: 140, note: 'Start with 3 de-ice charges, not 2' },
  { id: 'belly', name: 'Basalt belly plate', cost: 320, note: 'Cinder damage to airframe −40%' },
  { id: 'props', name: 'Scimitar propellers', cost: 380, note: 'Climb rate +15%, quieter too' },
  { id: 'gyro', name: 'Storm gyro', cost: 240, note: 'Gust rolls halved in Vespera bands' },
  { id: 'pods', name: 'Heated sample pods', cost: 200, note: 'Each ring pays +60 cr sample bonus' },
  { id: 'lights', name: 'Strip light booster', cost: 120, note: 'Runway visible 1 NM further at dusk' },
  { id: 'filter', name: 'Ash intake filters', cost: 280, note: 'Ash cells choke engines half as fast' },
  { id: 'brakes', name: 'Carbon brakes', cost: 160, note: 'Landing roll 30% shorter, overshoot forgiven' },
  { id: 'radio', name: 'Clear-voice radio', cost: 100, note: 'Ines calls gust direction 5 s early' },
  { id: 'seats', name: 'Crash seats', cost: 150, note: 'Hard landing damage −50%' },
  { id: 'wingtip', name: 'Wingtip fences', cost: 210, note: 'Roll authority +20% at low speed' },
  { id: 'oil', name: 'Cold-flow oil', cost: 130, note: 'Engines keep 6% more power when hurt' },
  { id: 'map', name: 'Survey chart table', cost: 90, note: 'Ash cells marked 0.5 NM sooner' },
  { id: 'flares', name: 'Divert flares', cost: 110, note: 'Divert field pays +150 cr, always lit' },
  { id: 'spar', name: 'Spar reinforcement', cost: 340, note: 'Airframe survives one extra hard hit' },
  { id: 'coffee', name: 'Thermos of Ines coffee', cost: 40, note: 'Morale. Also +2% everything, somehow' },
];

export const FEATS = [
  'First Sip', 'Thread the Needle', 'Crab Walker', 'Glass Dodger', 'High Sipper',
  'Gust Rider', 'Dusk Runner', 'Rim Dancer', 'Last Sip', 'Greased It',
  'One Engine Wonder', 'Pitot Liar', 'Flap? What Flap?', 'Bingo Brain',
  'Diverted, Not Defeated', 'Full Pods', 'No Paint Left', 'Storm Surfer',
  'Caldera Regular', 'Ines Approves', 'Cinder Kissed', 'Fuel Miser',
  'Ring Shepherd', 'Vespera? Never Met Her',
];

// Component damage: each entry is what the pilot feels, not just a percentage.
export const COMPONENTS = [
  { id: 'flapL', name: 'LEFT FLAP', hurt: 'stuck at 10°', effect: 'rolls RIGHT when flaps lower' },
  { id: 'engineR', name: 'RIGHT ENGINE', hurt: '74% power', effect: 'thrust −14%, yaw left at full power' },
  { id: 'pitot', name: 'PITOT TUBE', hurt: 'iced over', effect: 'airspeed reads +18 kt high' },
  { id: 'windshield', name: 'WINDSHIELD', hurt: 'ash-filmed', effect: 'rings fade beyond 1.2 NM' },
  { id: 'gear', name: 'NOSE GEAR', hurt: 'bent strut', effect: 'touchdown above 95 kt collapses it' },
  { id: 'pod', name: 'SAMPLE POD', hurt: 'cracked seal', effect: 'next ring pays half sample bonus' },
];

export const RADIO_LINES = {
  start: 'Survey One, Veyra Tower. Vespera is coming — bring me that plume sample.',
  ring: 'Clean ring. Pods are singing. Next gate is lit.',
  ash: 'Ash cell ahead of you — climb or it chokes the engines, your call.',
  damage: 'I can see smoke from the tower. Tell me what still works.',
  bingo: 'That is bingo fuel, Survey One. Strip or divert — decide now, not later.',
  final: 'Field closes when Vespera lands. You are the last one out there. Come home.',
  landed: 'Wheels down. The town gets its warning because of you.',
  divert: 'Divert accepted. Oro Flats has you — alive beats heroic.',
  crash: 'Survey One, say again… Survey One?',
};
