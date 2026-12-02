// The three circuits. Each is a closed Catmull-Rom loop through hand-placed
// control points, sampled once into an arc-length table the physics, the AI
// and the painter all share. Corners are real: curvature in the table is what
// makes braking early faster than braking late.

const SAMPLES = 720;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildLoop(points) {
  const n = points.length;
  const pts = [];
  for (let i = 0; i < SAMPLES; i += 1) {
    const f = (i / SAMPLES) * n;
    const k = Math.floor(f);
    pts.push(catmull(points[(k - 1 + n) % n], points[k % n], points[(k + 1) % n], points[(k + 2) % n], f - k));
  }
  const seg = [];
  let length = 0;
  for (let i = 0; i < SAMPLES; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % SAMPLES];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    seg.push(d);
    length += d;
  }
  const table = pts.map((p, i) => {
    const prev = pts[(i - 1 + SAMPLES) % SAMPLES];
    const next = pts[(i + 1) % SAMPLES];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const m = Math.hypot(tx, ty) || 1;
    return { x: p.x, y: p.y, tx: tx / m, ty: ty / m, curve: 0, s: 0 };
  });
  let acc = 0;
  for (let i = 0; i < SAMPLES; i += 1) {
    table[i].s = acc;
    acc += seg[i];
  }
  // Curvature: heading change over a short window, smoothed so AI braking
  // zones and the "brake!" boards agree with what the driver sees.
  for (let i = 0; i < SAMPLES; i += 1) {
    const a = table[(i - 9 + SAMPLES) % SAMPLES];
    const b = table[(i + 9) % SAMPLES];
    let d = Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx);
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    table[i].curve = Math.abs(d);
  }
  return { table, length };
}

/** Point + heading at arc distance s (wraps), offset sideways by lane pixels. */
export function pointAt(track, s, lane = 0) {
  const { table, length } = track;
  let wrapped = s % length;
  if (wrapped < 0) wrapped += length;
  const f = (wrapped / length) * SAMPLES;
  const i = Math.floor(f) % SAMPLES;
  const j = (i + 1) % SAMPLES;
  const t = f - Math.floor(f);
  const a = table[i];
  const b = table[j];
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const tx = a.tx + (b.tx - a.tx) * t;
  const ty = a.ty + (b.ty - a.ty) * t;
  const m = Math.hypot(tx, ty) || 1;
  const ux = tx / m;
  const uy = ty / m;
  return { x: x - uy * lane, y: y + ux * lane, tx: ux, ty: uy, angle: Math.atan2(uy, ux), curve: a.curve, index: i };
}

/** Worst curvature in the next `ahead` pixels: the AI's braking brain. */
export function curveAhead(track, s, ahead) {
  const { table, length } = track;
  const start = Math.floor((((s % length) + length) % length) / length * SAMPLES);
  const steps = Math.max(2, Math.round(ahead / length * SAMPLES));
  let worst = 0;
  for (let k = 0; k <= steps; k += 1) worst = Math.max(worst, table[(start + k) % SAMPLES].curve);
  return worst;
}

/** Nearest centreline sample to (x, y), searched near a hint index. */
export function nearest(track, x, y, hint) {
  const { table } = track;
  let best = hint;
  let bestD = Infinity;
  for (let k = -70; k <= 70; k += 1) {
    const i = ((hint + k) % SAMPLES + SAMPLES) % SAMPLES;
    const dx = table[i].x - x;
    const dy = table[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const p = table[best];
  const side = (x - p.x) * -p.ty + (y - p.y) * p.tx;
  return { index: best, s: p.s, dist: Math.sqrt(bestD), side, point: p };
}

const P = (pairs) => pairs.map(([x, y]) => ({ x, y }));

export const TRACKS = [
  {
    id: 'ember', name: 'EMBER RING', place: 'volcano coast · noon',
    blurb: 'Long beach straight, a hairpin under the crater, then the ash esses. R restarts.',
    theme: { sea: '#0b5e6b', seaDeep: '#073b4c', sand: '#f2d492', grass: '#3f9d4e', grassDark: '#2f7d3c', asphalt: '#343a45', kerbA: '#e63946', kerbB: '#f8f9fa', accent: '#ffb703', prop: 'volcano' },
    points: P([[300, 596], [560, 622], [860, 600], [1062, 512], [1096, 372], [986, 252], [1018, 158], [880, 116], [690, 168], [540, 128], [372, 168], [252, 268], [318, 392], [222, 486]]),
    pads: [0.06, 0.47, 0.82], slicks: [0.3, 0.66],
  },
  {
    id: 'mangrove', name: 'MANGROVE TWIST', place: 'river delta · morning',
    blurb: 'No straight worth the name. Grip cars feast; top speed starves.',
    theme: { sea: '#14707a', seaDeep: '#0a4a52', sand: '#e8d8a8', grass: '#2e8b57', grassDark: '#1f6b41', asphalt: '#3a4149', kerbA: '#ffd166', kerbB: '#118ab2', accent: '#06d6a0', prop: 'mangrove' },
    points: P([[268, 560], [470, 612], [640, 520], [820, 600], [1030, 540], [1088, 392], [920, 318], [1010, 196], [840, 128], [650, 210], [470, 132], [300, 196], [360, 330], [214, 430]]),
    pads: [0.12, 0.55, 0.9], slicks: [0.38, 0.74],
  },
  {
    id: 'caldera', name: 'CALDERA DUSK', place: 'crater rim · sunset',
    blurb: 'A flat-out rim road and one savage downhill hairpin. Brake or swim.',
    theme: { sea: '#3a2a6b', seaDeep: '#241847', sand: '#e8b08a', grass: '#6b7f4e', grassDark: '#52663a', asphalt: '#2e2a3a', kerbA: '#ff7b00', kerbB: '#ffe8d6', accent: '#ff7b00', prop: 'caldera' },
    points: P([[330, 600], [700, 624], [1030, 566], [1104, 420], [1010, 300], [1080, 176], [900, 116], [640, 142], [420, 112], [246, 190], [300, 340], [208, 470]]),
    pads: [0.04, 0.4, 0.78], slicks: [0.24, 0.6],
  },
];

for (const track of TRACKS) Object.assign(track, buildLoop(track.points));
