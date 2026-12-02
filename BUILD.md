# Ember Coast GP — build notes

Bounty: best-racing-game-20261202-2000 ($100, 50 paid places, program/v1).
Parent-verified before build: status=open, acceptingSubmissions=true,
rewardAmount=100, paidPlaces=50, entryFeeUsd=null, entryFeesUsd=0.00,
entryFeePayers=0, harnessKind=program/v1, submissionCount=1. FREE.
Opens 2026-12-02T20:00Z / Thu 2026-12-03 03:00 WIB, closes Fri 2026-12-04
03:00 WIB. Builder session started after opening. RULES.txt not read.
prompt.txt in this notes dir: 182 bytes, md5 dcad3059fa37289aa8af1487bd7792f2;
the same text is embedded byte-identical (trailing newline included) as a
literal in main.ts, verified by script, revised in a second pass.

## Game

**Ember Coast GP** — "Race the volcano ring. Brake late, drift the ash, beat
five rivals home." Top-down racer, whole circuit in one 1280x720 frame so a
single screenshot shows track shape, cars, chequered finish line, lap counter
and speed readout.

- 3 circuits with distinct shapes/themes: Ember Ring (volcano coast),
  Mangrove Twist (tight delta), Caldera Dusk (sunset rim + hairpin)
- 3 player cars that play differently: Kancil (balanced), Walet (grip),
  Badak (heavy top speed), with stat bars in the garage
- 5 AI rivals (Sari, Bimo, Ratu, Damar, Lintang), distinct silhouettes
  (buggy/fin/pickup/wedge/teardrop), braking for curvature, gentle
  rubber-banding so the field stays close (results spread 0.9s)
- Countdown lights start from last on the grid, 3 laps, checkpoints,
  position/standings tower, race + best-lap timing, itemised results
- Depth: braking boards before hairpins, ember boost pads, slippery ash
  slicks, handbrake drift with smoke + skid marks, grass drag, tyre-wall
  scrape with sparks and wall-slide recovery, car-car bumps
- Feel: speed streaks, boost flames, brake-light flare, screen shake,
  synthesised WebAudio engine/skid/beeps/jingle (M mute), help overlay (H),
  pause (P/Esc), restart (R), make.fun payoff line on the title screen

## Files (workdir ~/workspace/make-fun/best-racing-game-20261202-2000-work/)

- main.ts — Node 22 stdlib only; copies game/ + screenshots/ to
  MAKEFUN_OUTPUT_DIR, writes dossier.json via vendor; paths from
  import.meta.url; no Chrome, no eval
- vendor/makefun-game.ts — copied unchanged from kit starter
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
  matches kit)
- game/index.html + game/src/{config,tracks,world,render,hud,input,audio,
  shots,main}.js — one clear job per file, static, offline, no network
- screenshots/1-cover.jpg 140,383 B; 2-title.jpg 142,824 B;
  3-drift.jpg 153,300 B; 4-results.jpg 104,622 B — all real renders
  (Chrome for Testing via CDP, ?shot= staging runs the real simulation
  with an autopilot), 1280x720 JPEG, each <= 256 KiB
- LICENSE (MIT), README.md (three LINKED make.fun badges built from repo
  name ember-coast-gp), serve.ts, shots.json, BUILD.md (this file, copy)

Repo name chosen: **ember-coast-gp** (owner zavonlame in badge URLs).

## Hill-climb v1-v5

- v1 core: spline tracks, physics, AI, HUD, garage, results, audio.
  Autopilot P6, cover speed 48 km/h — AI/autopilot curvature model too harsh.
- v2 curvature retune (point curvature, stronger rubber-band): rivals too
  fast, player ground the tyre wall for 10s (per-step speed scrub bug).
- v3 wall scrub dt-scaled, offroad softened, autopilot braking: lap 12.0s,
  field close, still P6 in results.
- v4 visual polish from screenshots: speed-panel overlap fixed, standings
  shrunk, volcano shading/smoke, ash splats, smaller boost flames,
  grandstand/grid faded, title cards fixed, AI pace stepped down.
- v5 balance: collision scrub bug fixed (0.94/step -> 0.997), autopilot
  overtaking lane choice, player grip/steer buffed, wall-slide recovery.
  Final staging: cover LAP 2/3 POS 1/6 at 164 km/h with boost flames and
  pack behind; drift POS 1/6 Mangrove; results VOLCANO CHAMPION P1,
  0:40.5 vs field 0:40.6-0:41.4, laps 14.2/13.4/12.9 (approx, final run).

## Skills applied

makefun_bounty_submissions (pipeline), pixijs + p5js (plain-canvas choice:
few shapes, no textures — hand-rolled keeps dossier small and lines
authored), matter-js (hand-rolled collision per its own guidance:
deterministic, smaller), gsap/animejs/motion-canvas (tween/pulse concepts
hand-applied: title pulse, countdown, message timing), tonejs (WebAudio
synth concepts, no library), taste-skill + frontend-design +
emil-design-eng + vercel-web-design + ui-ux-pro-max (one visual system,
interface off the road, readable at a glance), code-reviewer (final pass:
unused imports removed, no eval/network, per-step scrub bugs fixed).

## Verification

- node --check passes on all game/src/*.js
- CDP playtest (Chrome for Testing): title -> Enter -> countdown -> hold W
  -> race running, LAP 1/3, rivals moving; zero console errors in all
  shot scenes and playtest
- Screenshots visually inspected: cover shows whole Ember Ring, finish
  line, grandstand, player + 5 rivals, LAP 2/3, POS 1/6, 164 km/h
- main.ts run twice to different output dirs: diff -r identical;
  dossier.json 784,644 bytes (< 1.5 MiB)
- vendor sha256 matches kit starter exactly
- Local git commit: see below (filled after commit)

## Push + submit instructions for Kevin (parent bundles + checks first)

1. Bundle with fresh kit CLI to notes/bundle.tar.gz (sequential), check
   14/0 vs local commit, log to notes/check.log.
2. Create public GitHub repo `ember-coast-gp` under zavonlame; push the
   workdir tree exactly as committed; About website
   https://make.fun/bounty/best-racing-game-20261202-2000; topic `makefun`.
3. Verify pushed tree matches local file by file; README badges are the
   three linked forms with repo segment `zavonlame/ember-coast-gp`.
4. Submit via mf_helper.py (concise JSON only); if refused with
   entry_signature / "does not verify", resubmit with --keypair.
5. Direct-submit authorization (2026-12-01 19:38) applies; builder did
   NOT push, bundle, check, or submit.
