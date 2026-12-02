// Ember Coast GP tuning: field size, race length, car handling and shared colours.
// The whole circuit fits one 1280x720 frame, so a single screenshot shows the
// track shape, every rival, the finish line and the instruments at once.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const LAPS = 3;
export const ROAD_HALF = 47; // half the asphalt width, in pixels
export const BARRIER = ROAD_HALF + 34; // grass verge before the tyre wall bites

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Trebuchet MS", system-ui, sans-serif';

// Three player cars that genuinely play differently: pick grip, balance or legs.
export const GARAGE = [
  {
    id: 'kancil', name: 'KANCIL', tag: 'balanced all-rounder', shape: 'wedge',
    colour: '#ffb703', trim: '#7a2d12', topSpeed: 346, accel: 256, grip: 8.6, steer: 2.95,
    bars: [3, 3, 3],
  },
  {
    id: 'walet', name: 'WALET', tag: 'featherweight grip king', shape: 'teardrop',
    colour: '#2ec4b6', trim: '#073b4c', topSpeed: 322, accel: 278, grip: 11.4, steer: 3.35,
    bars: [2, 4, 5],
  },
  {
    id: 'badak', name: 'BADAK', tag: 'heavy, huge top speed', shape: 'muscle',
    colour: '#ef476f', trim: '#3a0ca3', topSpeed: 378, accel: 230, grip: 6.5, steer: 2.5,
    bars: [5, 2, 2],
  },
];

// Five rivals, each told apart by silhouette first and colour second.
export const RIVALS = [
  { name: 'SARI', shape: 'buggy', colour: '#f4f1de', trim: '#e07a5f', pace: 0.985, lane: -18 },
  { name: 'BIMO', shape: 'fin', colour: '#4361ee', trim: '#b8f7ff', pace: 0.972, lane: 16 },
  { name: 'RATU', shape: 'pickup', colour: '#06d6a0', trim: '#073b4c', pace: 0.96, lane: -8 },
  { name: 'DAMAR', shape: 'wedge', colour: '#9b5de5', trim: '#f15bb5', pace: 0.948, lane: 22 },
  { name: 'LINTANG', shape: 'teardrop', colour: '#ff7b00', trim: '#370617', pace: 0.936, lane: -24 },
];

export const BEST_KEY = 'ember-coast-gp.best-lap';
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '--:--.-';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
