# CINDERLINE — Ash Survey over Mount Veyra

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/geeldorus/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/geeldorus/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

An entry for the [make.fun](https://make.fun/bounty/best-flight-game-20261219-1200)
best-flight-game bounty: a complete browser flight game with no build step and no network.

You fly the survey twin that samples Mount Veyra's ash plume so the caldera town below —
lit windows, clock tower, ground crew and all — gets its evacuation warning, while Rhea
Voss in the Sable Tern races you ring to ring for the strip bonus. Eight sorties,
twenty-four stages, four aircraft, twenty refits and twenty-four feats — all against
Cyclone Vespera's countdown to close the field. Ines Quill talks you down from Veyra
Tower; the storm does not negotiate.

## How it plays

- **Sorties:** thread two teal sample rings, then land on Veyra Caldera Strip before the
  storm timer runs out. Crosswind, ash cells and gusts grow every sortie.
- **Damage with consequences:** a left flap stuck at 10° rolls you right when flaps lower,
  a right engine at 74% costs 14% thrust and yaws you, an iced pitot reads +18 kt high,
  an ash-filmed windshield hides distant rings, a bent nose gear folds above 95 kt.
- **Forecast table, four ways out:** press on [V] (commit — divert closes, +300 cr if
  you make it), divert to Oro Flats [X], zoom-climb over the ash [C], or jettison the
  sample pods [J] — each row priced exactly from live state: fuel on landing, sample
  kept or lost, storm margin, repair bill, climb cost in kg and minutes, whether the
  ring or strip is still reachable, weight and stall-speed change. Every row is a real
  key, and the flight model charges what the table promised.
- **The rival in the scene:** Rhea Voss flies the same rings in the teal Sable Tern,
  tagged with her gap and intent, dashed race line to the threshold. Touch first for
  +400 cr; let her land first and the bonus is hers.
- **Threats labelled properly:** the plume leaning onto the strip, the nearest ash
  cell and Vespera's front all carry in-world tags — distance, state and counter.
  The PLAN line chains action → consequence → objective with live numbers. De-ice
  fluid has two exact uses; you rarely have enough for both.
- **Between sorties:** spend credits on 20 refits (pitot heater, ash filters, storm gyro,
  heated pods…), unlock four aircraft, and chase 24 feats.

## Controls

| Input | Action |
|---|---|
| ← → / A D | roll (bank turns you) |
| ↑ ↓ | pitch |
| W / S | throttle |
| Mouse hold + move | steer |
| F / G | flaps / landing gear |
| 1 / 2 | spend de-ice (pitot / windshield) |
| V | press on — commit, divert closes, +300 cr on landing |
| X | divert to Oro Flats (repair bill, sample lost) |
| C | zoom-climb over the ash lane (extra fuel, speed bleeds) |
| J | jettison sample pods (−180 kg, sample lost, stall 70 kt) |
| P / H / M / R | pause / help / mute / restart sortie |

## Run it

Serve `game/` with any static server and open `index.html` — or just open the file.
Screenshot states: `?shot=cover`, `?shot=title`, `?shot=play`, `?shot=end`
(the cover is sortie 8's final approach, never an opening state).

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

## Layout

- `game/src/data.js` — campaign: sorties, aircraft, refits, feats, damage table
- `game/src/world.js` — the painted caldera: volcano, leaning plume, storm wall, the
  lit caldera town, terraced fields, rival Sable Tern, strip, rings, in-world tags
- `game/src/aircraft.js` — the survey twin, damage and all, pods that can be thrown away
- `game/src/hud.js` — goals, damage consequences, forecast table, instruments, screens
- `game/src/main.js` — flight model, campaign logic, input
- `game/src/audio.js` — synthesised engine, radio squelch and chimes (no audio files)
- `game/src/shots.js` — deterministic screenshot states
- `main.ts` — make.fun hand-in program

MIT licensed. Original names, art and sound; no external assets.
