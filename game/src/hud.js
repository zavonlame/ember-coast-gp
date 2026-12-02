// Instruments and screens. Every panel sits on the sea margin or in a corner
// so the interface never covers the road: top timing bar, standings tower,
// big speed readout, countdown lights, title garage and results table.
import { FIELD, FONT, FONT_DISPLAY, GARAGE, LAPS, clamp, fmtTime } from './config.js';
import { TRACKS } from './tracks.js';
import { drawCar } from './render.js';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.fillStyle = `rgba(10,18,28,${alpha})`;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, colour = '#fff', align = 'left', display = false) {
  ctx.save();
  ctx.font = `${display ? '' : 'bold '}${size}px ${display ? FONT_DISPLAY : FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawHud(ctx, world, bestLap) {
  const player = world.player;
  // Top timing bar.
  panel(ctx, 14, 10, 1252, 54);
  text(ctx, world.track.name, 30, 45, 24, '#ffb703', 'left', true);
  text(ctx, `LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 430, 46, 27, '#fff', 'center', true);
  text(ctx, `POS ${player.place ?? 6}/6`, 585, 46, 27, player.place <= 3 ? '#06d6a0' : '#fff', 'center', true);
  text(ctx, fmtTime(world.time), 745, 46, 27, '#fff', 'center', true);
  text(ctx, `BEST ${fmtTime(Math.min(player.bestLap, bestLap || Infinity))}`, 960, 44, 19, '#a8dadc', 'center');
  text(ctx, 'H help · M sound', 1248, 44, 15, '#c9d4e0', 'right');

  // Standings tower, left margin.
  panel(ctx, 14, 76, 152, 196, 0.78);
  text(ctx, 'STANDINGS', 28, 100, 14, '#ffb703');
  world.standings.forEach((car, i) => {
    const y = 126 + i * 24;
    ctx.fillStyle = car.colour;
    ctx.fillRect(28, y - 11, 14, 12);
    text(ctx, `${i + 1}. ${car.name}`, 50, y, 16, car.isPlayer ? '#ffb703' : '#eef4f8');
  });

  // Speed readout, bottom-right, off the road.
  const kmh = Math.round(Math.abs(player.speed) * 0.62);
  panel(ctx, 1052, 596, 214, 110, 0.85);
  text(ctx, String(kmh), 1152, 674, 52, player.boost > 0 ? '#ff7b00' : '#fff', 'center', true);
  text(ctx, 'km/h', 1152, 692, 16, '#a8dadc', 'center');
  // Rev bar.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(1072, 606, 174, 9);
  ctx.fillStyle = kmh > 185 ? '#ef476f' : '#ffb703';
  ctx.fillRect(1072, 606, 174 * clamp(kmh / 232, 0, 1), 9);
  if (player.drifting) text(ctx, 'DRIFT!', 1152, 588, 19, '#ffd166', 'center', true);
  else if (player.offRoad) text(ctx, 'OFF ROAD', 1152, 588, 17, '#ef476f', 'center', true);
  else if (player.boost > 0) text(ctx, 'BOOST!', 1152, 588, 19, '#ff7b00', 'center', true);

  if (world.messageT > 0 && world.message) {
    text(ctx, world.message, FIELD.width / 2, 118, 40, '#ffb703', 'center', true);
  }
}

export function drawCountdown(ctx, world) {
  const n = Math.ceil(world.countT);
  panel(ctx, FIELD.width / 2 - 150, 92, 300, 118, 0.85);
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 - 62 + i * 62, 132, 24, 0, Math.PI * 2);
    ctx.fillStyle = n <= 3 - i ? '#e63946' : 'rgba(255,255,255,0.18)';
    if (n <= 3 - i) { ctx.shadowColor = '#e63946'; ctx.shadowBlur = 18; }
    ctx.fill();
    ctx.restore();
  }
  text(ctx, n > 0 ? String(n) : 'GO!', FIELD.width / 2, 196, 34, '#fff', 'center', true);
  text(ctx, 'Hold W — launch on green!', FIELD.width / 2, 232, 16, '#a8dadc', 'center');
}

export function drawTitle(ctx, world, ui, time) {
  // Dim the circuit behind the garage so the track still shows through.
  ctx.fillStyle = 'rgba(6,14,24,0.52)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'EMBER COAST GP', FIELD.width / 2, 96, 64, '#ffb703', 'center', true);
  text(ctx, 'Race the volcano ring. Brake late, drift the ash, beat five rivals home.', FIELD.width / 2, 128, 20, '#eef4f8', 'center');
  text(ctx, 'Built for make.fun — the 50 fastest share $100. First place takes the volcano.', FIELD.width / 2, 154, 16, '#a8dadc', 'center');

  // Track cards.
  TRACKS.forEach((track, i) => {
    const x = 150 + i * 340;
    const selected = ui.trackIndex === i;
    panel(ctx, x, 182, 320, 168, selected ? 0.94 : 0.78);
    if (selected) {
      ctx.save();
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(x, 182, 320, 168, 12); ctx.stroke();
      ctx.restore();
    }
    // Mini circuit outline.
    ctx.save();
    ctx.translate(x + 160, 266);
    ctx.scale(0.21, 0.21);
    ctx.translate(-640, -380);
    ctx.beginPath();
    track.table.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.strokeStyle = track.theme.accent;
    ctx.lineWidth = 26;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
    text(ctx, track.name, x + 160, 210, 21, selected ? '#ffb703' : '#fff', 'center', true);
    text(ctx, track.place, x + 160, 326, 14, '#a8dadc', 'center');
  });
  text(ctx, TRACKS[ui.trackIndex].blurb, FIELD.width / 2, 378, 17, '#eef4f8', 'center');

  // Car cards with stat bars.
  GARAGE.forEach((car, i) => {
    const x = 150 + i * 340;
    const selected = ui.carIndex === i;
    panel(ctx, x, 398, 320, 158, selected ? 0.94 : 0.78);
    if (selected) {
      ctx.save();
      ctx.strokeStyle = car.colour; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(x, 398, 320, 158, 12); ctx.stroke();
      ctx.restore();
    }
    ctx.save(); ctx.translate(x + 82, 452); ctx.scale(1.7, 1.7); ctx.translate(-(x + 82), -452);
    drawCar(ctx, { ...car, x: x + 82, y: 452, angle: -0.12, isPlayer: false, braking: false }, time);
    ctx.restore();
    text(ctx, car.name, x + 150, 444, 26, car.colour, 'left', true);
    text(ctx, car.tag, x + 150, 468, 14, '#c9d4e0');
    const labels = ['SPEED', 'PUNCH', 'GRIP'];
    labels.forEach((label, r) => {
      const y = 494 + r * 20;
      text(ctx, label, x + 28, y + 4, 12, '#a8dadc');
      for (let b = 0; b < 5; b += 1) {
        ctx.fillStyle = b < car.bars[r] ? car.colour : 'rgba(255,255,255,0.16)';
        ctx.fillRect(x + 96 + b * 34, y - 6, 28, 10);
      }
    });
  });

  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, '← → track · ↑ ↓ car · ENTER / CLICK to race', FIELD.width / 2, 606, 24, '#fff', 'center', true);
  ctx.restore();
  text(ctx, 'WASD / arrows drive · SPACE handbrake drift · ember pads boost · ash is slippery', FIELD.width / 2, 640, 16, '#c9d4e0', 'center');
  text(ctx, '3 laps · 6 cars · brake at the 100 boards or meet the tyre wall', FIELD.width / 2, 666, 16, '#c9d4e0', 'center');
}

export function drawResults(ctx, world, bestLap) {
  ctx.fillStyle = 'rgba(6,14,24,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 330, 96, 620, 520, 0.94);
  const place = world.player.place;
  const headline = place === 1 ? 'VOLCANO CHAMPION!' : place <= 3 ? 'ON THE PODIUM!' : `FINISHED P${place}`;
  text(ctx, headline, FIELD.width / 2, 158, 42, '#ffb703', 'center', true);
  text(ctx, `${world.track.name} · ${LAPS} laps · your best lap ${fmtTime(Math.min(world.player.bestLap, bestLap || Infinity))}`, FIELD.width / 2, 190, 17, '#a8dadc', 'center');

  world.standings.forEach((car, i) => {
    const y = 238 + i * 42;
    if (car.isPlayer) {
      ctx.fillStyle = 'rgba(255,183,3,0.16)';
      ctx.fillRect(362, y - 26, 556, 36);
    }
    ctx.fillStyle = car.colour;
    ctx.fillRect(378, y - 16, 20, 16);
    text(ctx, `${i + 1}`, 430, y, 22, '#fff', 'center', true);
    text(ctx, car.name, 462, y, 21, car.isPlayer ? '#ffb703' : '#eef4f8');
    const shown = car.finished ? fmtTime(car.finishTime) : `+${Math.max(0, (world.player.progress - car.progress) / 300).toFixed(1)}s back`;
    text(ctx, shown, 902, y, 19, '#c9d4e0', 'right');
  });

  text(ctx, 'YOUR LAPS', 378, 512, 15, '#ffb703');
  const laps = world.player.lapTimes.length ? world.player.lapTimes : [world.player.finishTime];
  laps.forEach((lap, i) => {
    text(ctx, `Lap ${i + 1}  ${fmtTime(lap)}`, 378 + i * 170, 542, 18, '#eef4f8');
  });
  text(ctx, 'ENTER race again · ESC garage', FIELD.width / 2, 588, 19, '#fff', 'center', true);
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(6,14,24,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 360, 150, 560, 420, 0.96);
  text(ctx, 'HOW TO RACE', FIELD.width / 2, 208, 34, '#ffb703', 'center', true);
  const lines = [
    'W / ↑  accelerate        S / ↓  brake & reverse',
    'A D / ← →  steer         SPACE  handbrake drift',
    'P / ESC  pause           M  sound on/off',
    '',
    'Brake at the 100 boards: corners reward patience.',
    'Orange ember pads give a flame boost.',
    'Pale ash slicks steal your grip — drift through.',
    'Grass slows you; the tyre wall scrapes speed off.',
    'The pack rubber-bands, so no lead is ever safe.',
    'Finish 3 laps ahead of Sari, Bimo, Ratu,',
    'Damar and Lintang to take the volcano.',
  ];
  lines.forEach((line, i) => text(ctx, line, FIELD.width / 2, 252 + i * 30, 18, '#eef4f8', 'center'));
}
