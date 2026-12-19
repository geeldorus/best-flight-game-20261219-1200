# CINDERLINE — Ash Survey over Mount Veyra

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/geeldorus/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/geeldorus/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

An entry for the [make.fun](https://make.fun/bounty/best-flight-game-20261219-1200)
best-flight-game bounty: a complete browser flight game with no build step and no network.

You fly the survey twin that samples Mount Veyra's ash plume so the town below gets its
evacuation warning. Eight sorties, twenty-four stages, four aircraft, twenty refits and
twenty-four feats — all against Cyclone Vespera's countdown to close the field. Ines Quill
talks you down from Veyra Tower; the storm does not negotiate.

## How it plays

- **Sorties:** thread two teal sample rings, then land on Veyra Caldera Strip before the
  storm timer runs out. Crosswind, ash cells and gusts grow every sortie.
- **Damage with consequences:** a left flap stuck at 10° rolls you right when flaps lower,
  a right engine at 74% costs 14% thrust and yaws you, an iced pitot reads +18 kt high,
  an ash-filmed windshield hides distant rings, a bent nose gear folds above 95 kt.
- **Priced decisions:** the bingo box always shows both ways out with exact numbers —
  press on and land with ~X kg keeping the sample, or divert to Oro Flats and pay the
  repair bill. De-ice fluid has two exact uses; you rarely have enough for both.
- **Threats labelled properly:** every ash cell and gust front shows distance, state and
  its counter. The PLAN line chains action → consequence → objective with live numbers.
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
| X | divert to Oro Flats |
| P / H / M / R | pause / help / mute / restart sortie |

## Run it

Serve `game/` with any static server and open `index.html` — or just open the file.
Screenshot states: `?shot=cover`, `?shot=title`, `?shot=play`, `?shot=end`
(the cover is sortie 8's final approach, never an opening state).

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

## Layout

- `game/src/data.js` — campaign: sorties, aircraft, refits, feats, damage table
- `game/src/world.js` — the painted caldera: volcano, plume, storm wall, strip, rings
- `game/src/aircraft.js` — the survey twin, damage and all
- `game/src/hud.js` — goals, damage consequences, decision box, instruments, screens
- `game/src/main.js` — flight model, campaign logic, input
- `game/src/audio.js` — synthesised engine, radio squelch and chimes (no audio files)
- `game/src/shots.js` — deterministic screenshot states
- `main.ts` — make.fun hand-in program

MIT licensed. Original names, art and sound; no external assets.
