# Ember Coast GP

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/zavonlame/ember-coast-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/zavonlame/ember-coast-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Race the volcano ring. Brake late, drift the ash, beat five rivals home.

A complete top-down racing game in plain canvas: three circuits (Ember Ring,
Mangrove Twist, Caldera Dusk), three cars that play differently (balanced
Kancil, grip-king Walet, heavy top-speed Badak), five AI rivals that brake for
corners and rubber-band so the field stays close, countdown start, lap and
position timing, ember boost pads, slippery ash slicks, handbrake drifting
with smoke and skid marks, synthesised engine/skid sound, and an itemised
results table. The whole circuit fits one frame, so the track shape, every
car, the chequered finish line, lap counter and speed readout read at a glance.

Entry for the make.fun bounty
[best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000)
— "Make the best racing game", $100 shared by the 50 best entries.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. No build step, no network.

- Garage: `←`/`→` track, `↑`/`↓` car, `Enter`/click to race
- Drive: `WASD` or arrows; `Space` handbrake drift
- `P`/`Esc` pause, `R` restart, `H` help, `M` sound on/off
- Brake at the 100 boards; orange ember pads boost; pale ash is slippery

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`.

## Source layout

One clear job per file under `game/src/`:

- `config.js` — field, race length, garage and rival specs, colours
- `tracks.js` — the three circuits as arc-length spline tables
- `world.js` — physics, AI, laps, collisions, particles
- `render.js` — sea, island, circuit, props, cars, effects
- `hud.js` — timing bar, standings, speed, garage, results, help
- `input.js` — keyboard and mouse
- `audio.js` — synthesised engine, skid and jingles (no audio files)
- `shots.js` — deterministic screenshot staging (`?shot=cover|title|drift|results`)
- `main.js` — boot, fixed-step loop, screen flow

MIT licensed. Original idea, art, sounds and names.
