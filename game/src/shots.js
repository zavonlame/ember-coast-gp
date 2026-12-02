// Screenshot staging behind ?shot=cover|title|drift|results. Each scene runs
// the real simulation with an autopilot driver, so every frame is a genuine
// moment of the game and the same seed always stages the same picture.
import { STEP, clamp, wrapAngle } from './config.js';
import { curveAhead, pointAt } from './tracks.js';
import { PHASE_COUNT, PHASE_DONE, PHASE_RACE } from './world.js';

/** Drive like a decent player: aim at a lookahead point, brake for bends. */
export function autopilot(world) {
  const car = world.player;
  let lane = Math.sin(world.time * 0.4) * 12;
  for (const rival of world.cars) {
    if (rival.isPlayer) continue;
    const ahead = rival.progress - car.progress;
    if (ahead > 0 && ahead < 85) lane = rival.lane > 0 ? -26 : 26;
  }
  const look = pointAt(world.track, car.s + 68 + Math.abs(car.speed) * 0.24, lane);
  const wanted = Math.atan2(look.y - car.y, look.x - car.x);
  const diff = wrapAngle(wanted - car.angle);
  const curve = curveAhead(world.track, car.s + car.speed * 0.35, 190);
  const target = 352 * clamp(1.18 - curve * 1.02, 0.4, 1);
  return {
    steer: clamp(diff * 2.4, -1, 1),
    throttle: car.speed > target + 8 ? -1 : 1,
    hand: curve > 0.55 && car.speed > 215,
  };
}

function run(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, autopilot(world));
}

function beginRace(world, trackIndex, carIndex) {
  world.setup(trackIndex, carIndex);
  world.startCountdown();
  // Burn through the countdown so staging time is pure racing.
  for (let i = 0; i < 60 * 6 && world.phase === PHASE_COUNT; i += 1) {
    world.step(STEP, { steer: 0, throttle: 0, hand: false });
  }
}

/**
 * Stage a named scene on `world`; returns the screen the main loop should
 * paint over it ('race', 'title' or 'results') plus menu choices for title.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    world.setup(0, 0);
    return { screen: 'title', trackIndex: 0, carIndex: 1 };
  }
  if (name === 'drift') {
    // Mangrove Twist, mid-race, handbrake smoke in the tight stuff.
    beginRace(world, 1, 1);
    run(world, 22);
    return { screen: 'race' };
  }
  if (name === 'results') {
    beginRace(world, 0, 0);
    for (let i = 0; i < 60 * 240 && world.phase !== PHASE_DONE; i += 1) {
      world.step(STEP, autopilot(world));
    }
    run(world, 1.2);
    return { screen: 'results' };
  }
  // Cover: lap 2 on Ember Ring, pack still close, finish line in frame.
  beginRace(world, 0, 0);
  run(world, 15);
  if (world.phase === PHASE_RACE && world.player.lap < 2) run(world, 6);
  return { screen: 'race' };
}
