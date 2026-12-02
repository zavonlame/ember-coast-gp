// Boot and the one loop: fixed-step simulation, canvas scaled to the window,
// screens for garage / countdown / race / pause / help / results.
// ?seed=N fixes the field; ?shot=cover|title|drift|results stages a scene.
import { BEST_KEY, FIELD, GARAGE, STEP } from './config.js';
import { createWorld, PHASE_COUNT, PHASE_DONE, PHASE_RACE } from './world.js';
import { drawScene } from './render.js';
import { drawCountdown, drawHelp, drawHud, drawResults, drawTitle } from './hud.js';
import { ACT_CONFIRM, ACT_DOWN, ACT_HELP, ACT_LEFT, ACT_MUTE, ACT_PAUSE, ACT_RESTART, ACT_RIGHT, ACT_UP, createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { TRACKS } from './tracks.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const world = createWorld(seed);
const audio = createAudio();
const ui = { trackIndex: 0, carIndex: 0, screen: 'title', paused: false, help: false };

function readBest() {
  try { return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window */ }
}
let bestLap = readBest();

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function paint(time) {
  drawScene(ctx, world, time);
  if (ui.screen === 'title') drawTitle(ctx, world, ui, time);
  else if (ui.screen === 'results') { drawHud(ctx, world, bestLap); drawResults(ctx, world, bestLap); }
  else {
    drawHud(ctx, world, bestLap);
    if (world.phase === PHASE_COUNT) drawCountdown(ctx, world);
    if (ui.paused) {
      ctx.fillStyle = 'rgba(6,14,24,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.font = '64px "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb703';
      ctx.fillText('PAUSED', FIELD.width / 2, 360);
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText('P resume · ESC garage', FIELD.width / 2, 398);
    }
  }
  if (ui.help) drawHelp(ctx);
}

if (shot) {
  const scene = stageShot(shot, world);
  ui.screen = scene.screen;
  if (scene.trackIndex !== undefined) ui.trackIndex = scene.trackIndex;
  if (scene.carIndex !== undefined) ui.carIndex = scene.carIndex;
  let painted = 0;
  const frame = () => {
    paint(12.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  };
  requestAnimationFrame(frame);
} else {
  const input = createInput(canvas);
  world.setup(ui.trackIndex, ui.carIndex);
  status.textContent = 'Ember Coast GP. Choose a track and car, press Enter to race.';
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function toGarage() {
    ui.screen = 'title';
    ui.paused = false;
    world.setup(ui.trackIndex, ui.carIndex);
    status.textContent = 'Garage. Arrow keys choose, Enter races.';
  }

  function launch() {
    audio.unlock();
    world.setup(ui.trackIndex, ui.carIndex);
    ui.screen = 'race';
    ui.paused = false;
    world.startCountdown();
    status.textContent = `Countdown on ${TRACKS[ui.trackIndex].name} in the ${GARAGE[ui.carIndex].name}.`;
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACT_MUTE) status.textContent = audio.toggleMute() ? 'Sound off.' : 'Sound on.';
    if (actions & ACT_HELP) ui.help = !ui.help;
    if (ui.help) return;
    if (ui.screen === 'title') {
      if (actions & ACT_LEFT) ui.trackIndex = (ui.trackIndex + TRACKS.length - 1) % TRACKS.length;
      if (actions & ACT_RIGHT) ui.trackIndex = (ui.trackIndex + 1) % TRACKS.length;
      if (actions & ACT_UP) ui.carIndex = (ui.carIndex + GARAGE.length - 1) % GARAGE.length;
      if (actions & ACT_DOWN) ui.carIndex = (ui.carIndex + 1) % GARAGE.length;
      if (click) {
        for (let i = 0; i < 3; i += 1) {
          const x = 150 + i * 340;
          if (click.x >= x && click.x <= x + 320 && click.y >= 182 && click.y <= 350) ui.trackIndex = i;
          if (click.x >= x && click.x <= x + 320 && click.y >= 398 && click.y <= 556) ui.carIndex = i;
        }
      }
      if (actions & (ACT_LEFT | ACT_RIGHT | ACT_UP | ACT_DOWN)) world.setup(ui.trackIndex, ui.carIndex);
      else if (actions & ACT_CONFIRM) launch();
    } else if (ui.screen === 'race') {
      if (actions & ACT_RESTART) launch();
      else if (actions & ACT_PAUSE) {
        if (ui.paused) toGarage();
        else ui.paused = true;
      } else if (ui.paused && (actions & ACT_CONFIRM)) ui.paused = false;
    } else if (ui.screen === 'results') {
      if (actions & ACT_PAUSE) toGarage();
      else if (actions & ACT_CONFIRM) launch();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    elapsed += dt;
    handleActions();
    if (ui.screen === 'race' && !ui.paused && !ui.help) {
      accumulator += dt;
      while (accumulator >= STEP) {
        world.step(STEP, input.drive());
        accumulator -= STEP;
        for (const event of world.events) {
          audio.event(event);
          if (event === 'finish') {
            ui.screen = 'results';
            if (world.player.bestLap < (bestLap || Infinity)) {
              bestLap = world.player.bestLap;
              saveBest(bestLap);
            }
            status.textContent = `Finished P${world.player.place}. Enter races again.`;
          }
          if (event === 'lap') status.textContent = `Lap ${world.player.lap} of 3, position ${world.player.place}.`;
        }
        if (world.phase === PHASE_DONE) break;
      }
    } else {
      accumulator = 0;
    }
    audio.update(world.player.speed, world.player.drifting, ui.screen === 'race' && world.phase === PHASE_RACE);
    paint(elapsed);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ui.screen === 'race' && world.phase === PHASE_RACE) ui.paused = true;
  });
  requestAnimationFrame(frame);
}
