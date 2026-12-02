// Race simulation: player physics (throttle, brake, handbrake drift, grass,
// tyre wall, ember boost pads, ash slicks), five AI rivals that brake for
// curvature and rubber-band gently so the field stays close, lap/checkpoint
// timing, collisions, skid marks and particles. Pure state, no drawing.
import { BARRIER, GARAGE, LAPS, RIVALS, ROAD_HALF, clamp, wrapAngle } from './config.js';
import { TRACKS, nearest, pointAt } from './tracks.js';

export const PHASE_GRID = 'grid';
export const PHASE_COUNT = 'count';
export const PHASE_RACE = 'race';
export const PHASE_DONE = 'done';

function makeCar(spec, isPlayer) {
  return {
    name: spec.name, shape: spec.shape, colour: spec.colour, trim: spec.trim,
    isPlayer, x: 0, y: 0, angle: 0, vx: 0, vy: 0, speed: 0,
    s: 0, lane: spec.lane ?? 0, hint: 0, lap: 1, progress: 0,
    checkpoint: 0, lapStart: 0, lapTimes: [], bestLap: Infinity,
    finished: false, finishTime: 0, braking: false, drifting: false,
    offRoad: false, boost: 0, scrape: 0, pace: spec.pace ?? 1, wobble: Math.random() * 9,
  };
}

export function createWorld(seed = 1) {
  let rngState = seed >>> 0 || 1;
  const rand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };

  const world = {
    trackIndex: 0, carIndex: 0, track: TRACKS[0], phase: PHASE_GRID,
    time: 0, countT: 0, cars: [], player: null, particles: [], skids: [],
    message: '', messageT: 0, shake: 0, events: [], standings: [],
  };

  function gridSlot(i) {
    // Two-by-three grid behind the line; player starts last and earns places.
    const row = Math.floor(i / 2);
    const col = i % 2 === 0 ? -20 : 20;
    return { s: -34 - row * 44, lane: col };
  }

  world.setup = (trackIndex, carIndex) => {
    world.trackIndex = trackIndex;
    world.carIndex = carIndex;
    world.track = TRACKS[trackIndex];
    world.phase = PHASE_GRID;
    world.time = 0;
    world.countT = 0;
    world.particles = [];
    world.skids = [];
    world.message = '';
    world.events = [];
    const player = makeCar({ ...GARAGE[carIndex], name: 'YOU' }, true);
    player.spec = GARAGE[carIndex];
    const rivals = RIVALS.map((r) => makeCar(r, false));
    world.cars = [...rivals, player];
    world.player = player;
    world.cars.forEach((car, i) => {
      const slot = gridSlot(i);
      const p = pointAt(world.track, slot.s, slot.lane);
      car.x = p.x; car.y = p.y; car.angle = p.angle;
      car.s = slot.s; car.lane = slot.lane; car.hint = p.index;
      car.progress = slot.s;
      car.wobble = rand() * 9;
    });
    updateStandings();
  };

  world.startCountdown = () => {
    if (world.phase !== PHASE_GRID) return;
    world.phase = PHASE_COUNT;
    world.countT = 3.999;
    world.events.push('count');
  };

  function say(text) {
    world.message = text;
    world.messageT = 2.2;
  }

  function puff(x, y, kind, n, spread = 26) {
    for (let i = 0; i < n; i += 1) {
      world.particles.push({
        x, y, vx: (rand() - 0.5) * spread, vy: (rand() - 0.5) * spread,
        life: 0.45 + rand() * 0.5, age: 0, kind, size: 5 + rand() * 9,
      });
    }
    if (world.particles.length > 420) world.particles.splice(0, world.particles.length - 420);
  }

  function updateStandings() {
    world.standings = [...world.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    world.standings.forEach((car, i) => { car.place = i + 1; });
  }

  function crossLine(car) {
    const lapTime = world.time - car.lapStart;
    if (car.lap >= 1 && lapTime > 5) {
      car.lapTimes.push(lapTime);
      car.bestLap = Math.min(car.bestLap, lapTime);
    }
    car.lapStart = world.time;
    car.checkpoint = 0;
    if (car.lap >= LAPS) {
      car.finished = true;
      car.finishTime = world.time;
      if (car.isPlayer) {
        world.phase = PHASE_DONE;
        say('FINISH!');
        world.events.push('finish');
      }
    } else {
      car.lap += 1;
      if (car.isPlayer) {
        say(car.lap === LAPS ? 'FINAL LAP!' : `LAP ${car.lap} / ${LAPS}`);
        world.events.push('lap');
      }
    }
  }

  function trackProgress(car, prevS) {
    const len = world.track.length;
    const frac = ((car.s % len) + len) % len / len;
    if (frac > 0.22 && frac < 0.4) car.checkpoint = Math.max(car.checkpoint, 1);
    if (frac > 0.47 && frac < 0.65) car.checkpoint = Math.max(car.checkpoint, 2);
    if (frac > 0.72 && frac < 0.9) car.checkpoint = Math.max(car.checkpoint, 3);
    // Crossing the line forwards only counts with all checkpoints visited.
    if (Math.floor(prevS / len) < Math.floor(car.s / len) && car.s > 0 && car.checkpoint >= 3 && !car.finished) crossLine(car);
    car.progress = car.s + (car.finished ? len : 0);
  }

  function stepPlayer(dt, input) {
    const car = world.player;
    const spec = car.spec;
    const near = nearest(world.track, car.x, car.y, car.hint);
    car.hint = near.index;
    const prevS = car.s;
    // Unwrap arc position relative to last step so laps count cleanly.
    let delta = near.s - (((car.s % world.track.length) + world.track.length) % world.track.length);
    if (delta > world.track.length / 2) delta -= world.track.length;
    if (delta < -world.track.length / 2) delta += world.track.length;
    car.s += delta;
    car.offRoad = near.dist > ROAD_HALF;

    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    let fwd = car.vx * fx + car.vy * fy;
    let lat = -car.vx * fy + car.vy * fx;

    const onSlick = world.track.slicks.some((f) => Math.abs(((car.s / world.track.length) % 1 + 1) % 1 - f) < 0.012) && !car.offRoad;
    const grip = (input.hand ? spec.grip * 0.16 : spec.grip) * (onSlick ? 0.35 : 1);
    lat *= Math.exp(-grip * dt);
    car.drifting = Math.abs(lat) > 52 && Math.abs(fwd) > 90;

    const steerAuthority = clamp(Math.abs(fwd) / 130, 0, 1) * (input.hand ? 1.35 : 1);
    car.angle += input.steer * spec.steer * steerAuthority * dt * (fwd < -4 ? -1 : 1);

    const top = spec.topSpeed * (car.offRoad ? 0.52 : 1) * (car.boost > 0 ? 1.38 : 1);
    car.braking = input.throttle < 0 && fwd > 12;
    if (input.throttle > 0) fwd += spec.accel * (1 - clamp(fwd / top, 0, 1) * 0.72) * dt;
    else if (input.throttle < 0) fwd -= (fwd > 8 ? 330 : 130) * dt;
    fwd -= fwd * (car.offRoad ? 0.55 : 0.16) * dt;
    if (car.boost > 0) {
      car.boost -= dt;
      fwd += 300 * dt;
      puff(car.x - fx * 20, car.y - fy * 20, 'flame', 1, 8);
    }
    fwd = clamp(fwd, -95, Math.min(top * 1.08, spec.topSpeed * 1.42));

    // Ember pads: drive over one for a flame boost.
    if (!car.offRoad && !car.finished) {
      for (const f of world.track.pads) {
        const at = ((car.s / world.track.length) % 1 + 1) % 1;
        if (Math.abs(at - f) < 0.008 && Math.abs(near.side) < 30 && car.boost <= 0) {
          car.boost = 1.15;
          world.events.push('boost');
          say('EMBER BOOST!');
        }
      }
    }

    const nfx = Math.cos(car.angle);
    const nfy = Math.sin(car.angle);
    car.vx = nfx * fwd - nfy * lat;
    car.vy = nfy * fwd + nfx * lat;
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.speed = fwd;

    // Tyre wall: scrape, sparks, speed scrubbed — never a dead stop.
    const after = nearest(world.track, car.x, car.y, car.hint);
    car.hint = after.index;
    if (after.dist > BARRIER) {
      const p = after.point;
      const dx = car.x - p.x;
      const dy = car.y - p.y;
      const m = Math.hypot(dx, dy) || 1;
      car.x = p.x + dx / m * BARRIER;
      car.y = p.y + dy / m * BARRIER;
      const outward = car.vx * dx / m + car.vy * dy / m;
      if (outward > 0) { car.vx -= dx / m * outward * 1.25; car.vy -= dy / m * outward * 1.25; }
      const scrub = Math.exp(-1.7 * dt); car.vx *= scrub; car.vy *= scrub;
      // Slide along the wall: nose eases toward the track direction so a
      // scrape costs speed, never the whole race.
      const tangent = Math.atan2(p.ty, p.tx);
      const facing = Math.abs(wrapAngle(tangent - car.angle)) <= Math.PI / 2 ? tangent : tangent + Math.PI;
      car.angle += wrapAngle(facing - car.angle) * Math.min(1, 2.6 * dt);
      car.scrape = 0.25;
      world.shake = Math.min(3, world.shake + 1.6);
      puff(car.x, car.y, 'spark', 4, 70);
      world.events.push('scrape');
    } else if (car.scrape > 0) car.scrape -= dt;

    if (car.drifting || (input.hand && Math.abs(fwd) > 120)) {
      puff(car.x - nfx * 14, car.y - nfy * 14, onSlick ? 'ash' : 'smoke', 2, 18);
      world.skids.push({ x: car.x - nfx * 12 - nfy * 8, y: car.y - nfy * 12 + nfx * 8, age: 0 });
      world.skids.push({ x: car.x - nfx * 12 + nfy * 8, y: car.y - nfy * 12 - nfx * 8, age: 0 });
      if (world.skids.length > 900) world.skids.splice(0, world.skids.length - 900);
    }
    if (car.offRoad && Math.abs(fwd) > 60) puff(car.x, car.y, 'dust', 1, 30);
    trackProgress(car, prevS);
  }

  function stepRival(dt, car) {
    const len = world.track.length;
    const curve = pointAt(world.track, car.s + 60 + car.speed * 0.5, 0).curve;
    // Brake early for tight bends: target speed falls with curvature.
    let target = 264 * car.pace * clamp(1.22 - curve * 0.95, 0.42, 1);
    // Rubber band: the pack breathes around the player, never runs away.
    const gap = car.progress - world.player.progress;
    target *= clamp(1 - gap / 3400, 0.88, 1.07);
    if (car.finished) target = Math.min(target, 190);
    car.braking = target < car.speed - 26;
    const rate = car.braking ? 300 : 205;
    car.speed += clamp(target - car.speed, -rate * dt, rate * dt);
    const prevS = car.s;
    car.s += car.speed * dt;
    if (prevS % len > car.s % len && car.s > 0) { /* wrapped below via trackProgress */ }
    const wander = Math.sin(world.time * 0.35 + car.wobble) * 9;
    const laneNow = clamp(car.lane + wander, -30, 30);
    const p = pointAt(world.track, car.s, laneNow);
    car.x = p.x; car.y = p.y;
    car.angle = p.angle + clamp((laneNow - car.lane) * 0.004, -0.12, 0.12) + (curve > 0.42 ? 0.16 : 0);
    car.drifting = curve > 0.5 && car.speed > 170;
    if (car.drifting && rand() < 0.5) puff(car.x, car.y, 'smoke', 1, 14);
    // Rivals cross the line by arc position each lap.
    const lapBase = (car.lap - 1) * len;
    if (car.s >= lapBase + len && !car.finished) {
      car.checkpoint = 3;
      crossLine(car);
    }
    car.progress = car.s + (car.finished ? len : 0);
    car.lapStart = car.lapStart || 0;
  }

  function collide() {
    for (let i = 0; i < world.cars.length; i += 1) {
      for (let j = i + 1; j < world.cars.length; j += 1) {
        const a = world.cars[i];
        const b = world.cars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 30 * 30 || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (30 - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        if (a.isPlayer || b.isPlayer) {
          world.player.vx *= 0.997; world.player.vy *= 0.997;
          world.shake = Math.min(3, world.shake + 0.8);
          puff((a.x + b.x) / 2, (a.y + b.y) / 2, 'spark', 3, 50);
          world.events.push('bump');
        }
      }
    }
  }

  world.step = (dt, input) => {
    world.events = [];
    if (world.messageT > 0) world.messageT -= dt;
    world.shake = Math.max(0, world.shake - dt * 7);
    for (const p of world.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    world.particles = world.particles.filter((p) => p.age < p.life);
    for (const s of world.skids) s.age += dt;
    world.skids = world.skids.filter((s) => s.age < 14);

    if (world.phase === PHASE_COUNT) {
      const before = Math.ceil(world.countT);
      world.countT -= dt;
      const after = Math.ceil(world.countT);
      if (after !== before && after >= 0) world.events.push(after === 0 ? 'go' : 'count');
      if (world.countT <= 0) {
        world.phase = PHASE_RACE;
        world.time = 0;
        for (const car of world.cars) car.lapStart = 0;
        say('GO!');
      }
      return;
    }
    if (world.phase !== PHASE_RACE && world.phase !== PHASE_DONE) return;
    world.time += dt;
    if (!world.player.finished) stepPlayer(dt, input);
    else {
      const look = pointAt(world.track, world.player.s + 90, 0);
      const diff = wrapAngle(Math.atan2(look.y - world.player.y, look.x - world.player.x) - world.player.angle);
      stepPlayer(dt, { steer: clamp(diff * 2.2, -1, 1), throttle: 0.35, hand: false });
    }
    for (const car of world.cars) if (!car.isPlayer) stepRival(dt, car);
    collide();
    updateStandings();
  };

  world.setup(0, 0);
  return world;
}

