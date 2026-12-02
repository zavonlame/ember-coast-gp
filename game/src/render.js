// Painter: sea, island, circuit, props, cars and effects on one canvas.
// The island is drawn as layered strokes along the centreline (sand, grass,
// kerbs, asphalt), so the memorable track shape reads from any screenshot.
import { FIELD, FONT, FONT_DISPLAY, ROAD_HALF, clamp } from './config.js';
import { pointAt } from './tracks.js';

function seeded(seed) {
  let s = seed >>> 0 || 7;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function traceLoop(ctx, table) {
  ctx.beginPath();
  ctx.moveTo(table[0].x, table[0].y);
  for (let i = 1; i < table.length; i += 1) ctx.lineTo(table[i].x, table[i].y);
  ctx.closePath();
}

function strokeLoop(ctx, table, width, colour, dash) {
  ctx.save();
  ctx.lineWidth = width;
  ctx.strokeStyle = colour;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  traceLoop(ctx, table);
  ctx.stroke();
  ctx.restore();
}

function drawSea(ctx, theme, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, theme.sea);
  g.addColorStop(1, theme.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  const rand = seeded(41);
  for (let i = 0; i < 46; i += 1) {
    const x = rand() * FIELD.width;
    const y = rand() * FIELD.height;
    const w = 18 + rand() * 34;
    const bob = Math.sin(time * 0.7 + i) * 2;
    ctx.beginPath();
    ctx.arc(x, y + bob, w / 2, Math.PI * 1.08, Math.PI * 1.62);
    ctx.stroke();
  }
  ctx.restore();
}

function distToTrack(track, x, y) {
  let best = Infinity;
  for (let i = 0; i < track.table.length; i += 6) {
    const p = track.table[i];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function palm(ctx, x, y, scale, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(lean * 8 * scale, -12 * scale, lean * 14 * scale, -22 * scale);
  ctx.stroke();
  ctx.strokeStyle = '#1e7a34';
  ctx.lineWidth = 3 * scale;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + lean;
    ctx.beginPath();
    ctx.moveTo(lean * 14 * scale, -22 * scale);
    ctx.quadraticCurveTo(
      lean * 14 * scale + Math.cos(a) * 13 * scale, -22 * scale + Math.sin(a) * 7 * scale - 5 * scale,
      lean * 14 * scale + Math.cos(a) * 21 * scale, -22 * scale + Math.sin(a) * 12 * scale + 3 * scale,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawProps(ctx, world) {
  const { track } = world;
  const rand = seeded(900 + world.trackIndex * 131);
  // Trees and rocks scattered on the grass, kept clear of the asphalt.
  for (let i = 0; i < 90; i += 1) {
    const x = 90 + rand() * 1100;
    const y = 96 + rand() * 590;
    const d = distToTrack(track, x, y);
    if (d < ROAD_HALF + 26 || d > ROAD_HALF + 96) continue;
    if (rand() < 0.72) palm(ctx, x, y, 0.75 + rand() * 0.6, rand() - 0.5);
    else {
      ctx.fillStyle = 'rgba(90,84,74,0.9)';
      ctx.beginPath();
      ctx.ellipse(x, y, 7 + rand() * 8, 5 + rand() * 5, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The landmark each circuit is named for, in the infield.
  const cx = 640;
  const cy = 372;
  if (distToTrack(track, cx, cy) > ROAD_HALF + 66) {
    if (track.theme.prop === 'mangrove') {
      ctx.fillStyle = 'rgba(20,112,122,0.75)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 92, 52, 0.2, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 9; i += 1) palm(ctx, cx - 70 + i * 17, cy - 26 + (i % 3) * 24, 1.05, (i % 2 ? 0.4 : -0.4));
    } else {
      const g = ctx.createRadialGradient(cx - 18, cy - 30, 8, cx, cy, 96);
      g.addColorStop(0, '#8a6a52'); g.addColorStop(0.55, '#5d4633'); g.addColorStop(1, '#3c2d21');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(cx, cy, 98, 70, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b1d12';
      ctx.beginPath(); ctx.ellipse(cx, cy - 16, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff6b1a';
      ctx.beginPath(); ctx.ellipse(cx, cy - 16, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.ellipse(cx - 4, cy - 18, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 4;
      for (const r of [46, 64, 82]) { ctx.beginPath(); ctx.ellipse(cx, cy - 8, r, r * 0.62, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
      ctx.fillStyle = 'rgba(240,240,245,0.5)';
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.arc(cx - 6 + i * 9, cy - 44 - i * 11, 9 + i * 3.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#ff6b1a';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx + 12, cy - 4); ctx.quadraticCurveTo(cx + 44, cy + 26, cx + 74, cy + 44); ctx.stroke();
    }
  }
  // Grandstand + flags beside the start line.
  const start = pointAt(track, 0, -(ROAD_HALF + 56));
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  ctx.fillStyle = '#264653';
  ctx.fillRect(-64, -20, 128, 34);
  const crowd = seeded(7);
  const cols = ['#ffb703', '#ef476f', '#2ec4b6', '#f8f9fa', '#ff7b00'];
  for (let r = 0; r < 3; r += 1) {
    for (let i = 0; i < 26; i += 1) {
      ctx.fillStyle = cols[Math.floor(crowd() * cols.length)];
      ctx.fillRect(-60 + i * 4.7, -16 + r * 9, 3.4, 5);
    }
  }
  ctx.fillStyle = '#f8f9fa';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('EMBER COAST GP', 0, 26);
  ctx.restore();
}

function drawTrack(ctx, world) {
  const { track } = world;
  const theme = track.theme;
  const table = track.table;
  strokeLoop(ctx, table, ROAD_HALF * 2 + 168, theme.sand);
  strokeLoop(ctx, table, ROAD_HALF * 2 + 128, theme.grassDark);
  strokeLoop(ctx, table, ROAD_HALF * 2 + 104, theme.grass);
  // Mown stripes on the grass verge.
  strokeLoop(ctx, table, ROAD_HALF * 2 + 104, 'rgba(255,255,255,0.05)', [46, 46]);
  // Kerbs: alternating blocks hugging the asphalt edge.
  strokeLoop(ctx, table, ROAD_HALF * 2 + 15, theme.kerbB);
  strokeLoop(ctx, table, ROAD_HALF * 2 + 15, theme.kerbA, [30, 30]);
  strokeLoop(ctx, table, ROAD_HALF * 2, theme.asphalt);
  // Tyre-polished racing line.
  strokeLoop(ctx, table, ROAD_HALF * 1.25, 'rgba(0,0,0,0.16)');
  strokeLoop(ctx, table, 4, 'rgba(255,255,255,0.55)', [26, 30]);

  // Ash slicks: pale slippery patches.
  for (const f of track.slicks) {
    const p = pointAt(track, f * track.length, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(196,188,174,0.42)';
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-24, 10, 20, 13, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(26, -9, 18, 12, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,112,100,0.55)';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('ASH', 0, 4);
    ctx.restore();
  }
  // Ember boost pads: glowing chevrons.
  for (const f of track.pads) {
    const p = pointAt(track, f * track.length, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.shadowColor = '#ff7b00';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(255,123,0,0.88)';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 17 - 7, -24);
      ctx.lineTo(i * 17 + 9, 0);
      ctx.lineTo(i * 17 - 7, 24);
      ctx.lineTo(i * 17 - 15, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // Braking boards before the tightest bends.
  const boards = [];
  for (let i = 0; i < table.length; i += 24) {
    if (table[i].curve > 0.52 && boards.every((b) => Math.abs(b - i) > 90)) boards.push(i);
  }
  ctx.font = `bold 13px ${FONT_DISPLAY}`;
  for (const i of boards.slice(0, 4)) {
    const p = pointAt(track, table[i].s - 105, ROAD_HALF + 24);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(-15, -11, 30, 22);
    ctx.strokeStyle = '#c1121f';
    ctx.lineWidth = 3;
    ctx.strokeRect(-15, -11, 30, 22);
    ctx.fillStyle = '#c1121f';
    ctx.textAlign = 'center';
    ctx.fillText('100', 0, 5);
    ctx.restore();
  }
  // Finish line: chequered band across the road, start gantry posts.
  const start = pointAt(track, 0, 0);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  const cell = (ROAD_HALF * 2) / 8;
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
      ctx.fillRect(-9 + r * 9, -ROAD_HALF + c * cell, 9, cell);
    }
  }
  ctx.fillStyle = '#22223b';
  ctx.fillRect(-4, -ROAD_HALF - 16, 8, 14);
  ctx.fillRect(-4, ROAD_HALF + 2, 8, 14);
  ctx.restore();
  // Grid slots.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const slot = pointAt(track, -34 - Math.floor(i / 2) * 44, i % 2 === 0 ? -20 : 20);
    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.rotate(slot.angle);
    ctx.strokeRect(-19, -11, 38, 22);
    ctx.restore();
  }
  ctx.restore();
}

const SHAPES = {
  wedge: [[19, 0], [8, -9], [-14, -10], [-18, -5], [-18, 5], [-14, 10], [8, 9]],
  teardrop: [[19, 0], [10, -7], [-6, -10], [-17, -6], [-19, 0], [-17, 6], [-6, 10], [10, 7]],
  muscle: [[18, -8], [18, 8], [10, 11], [-16, 11], [-19, 6], [-19, -6], [-16, -11], [10, -11]],
  buggy: [[16, -6], [16, 6], [6, 9], [-12, 9], [-16, 4], [-16, -4], [-12, -9], [6, -9]],
  fin: [[20, 0], [6, -8], [-10, -8], [-19, -3], [-19, 3], [-10, 8], [6, 8]],
  pickup: [[18, -9], [18, 9], [8, 10], [-17, 10], [-18, -10], [8, -10]],
};

export function drawCar(ctx, car, time) {
  ctx.save();
  ctx.translate(car.x, car.y);
  // Shadow first, offset down-right so cars sit on the road.
  ctx.save();
  ctx.translate(4, 6);
  ctx.rotate(car.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 0, 21, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.rotate(car.angle);
  // Wheels.
  ctx.fillStyle = '#14151a';
  const wheel = (x, y, big) => ctx.fillRect(x - (big ? 7 : 5), y - 3, big ? 14 : 10, 6);
  wheel(12, -11, car.shape === 'buggy'); wheel(12, 11, car.shape === 'buggy');
  wheel(-12, -11, car.shape === 'buggy' || car.shape === 'muscle');
  wheel(-12, 11, car.shape === 'buggy' || car.shape === 'muscle');
  // Body silhouette.
  const pts = SHAPES[car.shape] || SHAPES.wedge;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = car.colour;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Centre stripe + cabin.
  ctx.fillStyle = car.trim;
  ctx.fillRect(-16, -2.6, 32, 5.2);
  ctx.fillStyle = '#17202b';
  ctx.beginPath();
  if (car.shape === 'pickup') ctx.rect(-2, -7, 13, 14);
  else ctx.ellipse(-2, 0, 9, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(168,218,255,0.85)';
  ctx.beginPath(); ctx.ellipse(3, 0, 4.4, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Rear wing on the racers that wear one.
  if (['wedge', 'fin', 'buggy'].includes(car.shape)) {
    ctx.fillStyle = car.trim;
    ctx.fillRect(-20, -13, 5, 26);
  }
  if (car.shape === 'fin') {
    ctx.fillStyle = car.trim;
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-18, -2); ctx.lineTo(-18, 2); ctx.closePath(); ctx.fill();
  }
  // Brake lights flare; headlights glow.
  ctx.fillStyle = car.braking ? '#ff1744' : '#8d0801';
  if (car.braking) { ctx.shadowColor = '#ff1744'; ctx.shadowBlur = 12; }
  ctx.fillRect(-19, -8, 3, 5);
  ctx.fillRect(-19, 3, 3, 5);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3b0';
  ctx.fillRect(16, -7, 3, 4);
  ctx.fillRect(16, 3, 3, 4);
  ctx.restore();

  if (car.isPlayer) {
    const bob = Math.sin(time * 5) * 2;
    ctx.save();
    ctx.translate(car.x, car.y - 30 + bob);
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(0, 9); ctx.lineTo(-8, -4); ctx.lineTo(8, -4); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText('YOU', 0, -8);
    ctx.fillText('YOU', 0, -8);
    ctx.restore();
  }
}

function drawEffects(ctx, world) {
  for (const s of world.skids) {
    ctx.fillStyle = `rgba(18,18,22,${clamp(0.5 - s.age * 0.03, 0, 0.5)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of world.particles) {
    const t = p.age / p.life;
    const colours = {
      smoke: `rgba(235,235,240,${0.55 * (1 - t)})`,
      dust: `rgba(196,164,110,${0.5 * (1 - t)})`,
      ash: `rgba(170,162,150,${0.6 * (1 - t)})`,
      spark: `rgba(255,196,0,${1 - t})`,
      flame: `rgba(255,${Math.round(140 - t * 90)},20,${0.85 * (1 - t)})`,
    };
    ctx.fillStyle = colours[p.kind] || colours.smoke;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.kind === 'spark' ? 0.35 : 0.6 + t * 0.9), 0, Math.PI * 2);
    ctx.fill();
  }
  // Speed streaks at the frame edges when the player is flying.
  const speed = Math.abs(world.player.speed);
  if (speed > 250 && world.phase === 'race') {
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${clamp((speed - 250) / 420, 0, 0.35)})`;
    ctx.lineWidth = 2;
    const rand = seeded(Math.floor(world.time * 24));
    for (let i = 0; i < 16; i += 1) {
      const edge = rand();
      const x = edge < 0.5 ? rand() * 130 : FIELD.width - rand() * 130;
      const y = rand() * FIELD.height;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (edge < 0.5 ? 34 : -34), y + 6); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawScene(ctx, world, time) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 2, (Math.random() - 0.5) * world.shake * 2);
  }
  drawSea(ctx, world.track.theme, time);
  drawTrack(ctx, world);
  drawProps(ctx, world);
  drawEffects(ctx, world);
  const order = [...world.cars].sort((a, b) => a.y - b.y);
  for (const car of order) drawCar(ctx, car, time);
  ctx.restore();
}
