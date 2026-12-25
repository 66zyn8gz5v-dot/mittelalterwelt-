// Die Landkarte: Hoehen, Wege, Bach, Lichtungen und Hindernisse. Reine Daten, ohne Grafik.
import { bedeckt, mulde, teichstand, MUEHLE, welt as mgWelt, B2, B3, B4, B5, B6, PLAENE, schubAus } from './minigolfplan.js';
export const SIZE = 240, HALF = SIZE / 2, RES = 256, MASK = 512, WATER = -0.6;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

// Lichtungen: Platz fuer die spaeteren Bahnen. Jede ist ein Streifen von a nach b mit Radius r.
export const LICHTUNGEN = [
  { name: 'Am Waldrand', a: [18, 66], b: [44, 78], r: 12.5 },
  { name: 'Köhlerlager', a: [-28, 58], b: [-52, 72], r: 8 },
  { name: 'Bachwiese', a: [-26, 31], b: [-64, 36], r: 8 },
  { name: 'Heidelbeerschlag', a: [30, 42], b: [54, 34], r: 8 },
  { name: 'Mühlenhang', a: [-42, -16], b: [-70, -24], r: 8 },
  { name: 'Steinkreis', a: [32, -12], b: [56, -22], r: 8 },
  { name: 'Tannengrund', a: [-34, -48], b: [-46, -78], r: 8 },
  { name: 'Alte Ruine', a: [34, -46], b: [58, -60], r: 8 },
  { name: 'Unter der Burg', a: [-10, -48], b: [12, -50], r: 9 },
];
// die kleineren Bahnen liegen eben auf eigenen Lichtungen, Bahn 1 (Waldrand) hat Vorrang
LICHTUNGEN.push(...[B2, B3, B4, B5, B6].map(P => ({ name: P.name, a: P.welt(-6, 0), b: P.welt(4, 0), r: P.r, eben: 1 })));

export const ORTE = {
  start: { name: 'Waldlichtung', x: 0, z: 62, yaw: 0 },
  bruecke: { name: 'Brücke', x: 0, z: 27, yaw: 0 },
  burg: { name: 'Burghof', x: 0, z: -66, yaw: 0 },
  gaenge: { name: 'Burggänge', x: -25, z: -79, yaw: 0 },
  turm: { name: 'Bergfried', x: 17, z: -92, yaw: 3.5, y: 54 },
  wipfel: { name: 'Baumwipfelpfad', x: -16, z: 43.6, yaw: 1.4, y: 30 },
  muehle: { name: 'Windmühle', x: -56, z: -26, yaw: 0.5 },
  lager: { name: 'Lager', x: -52, z: 72, yaw: 0.95 },
  steinkreis: { name: 'Steinkreis', x: 54, z: -20, yaw: -1.2 },
  ruine: { name: 'Ruine', x: 54, z: -58, yaw: -0.9 },
};

// Freigehaltene Kreise fuer Bauwerke (x, z, Radius)
export const PLAETZE = [[0, -85, 39], [-64, -44, 9], [-66, 82, 9], [72, -28, 9], [72, -70, 10], [0, 62, 9], [-16, 46, 6], [-34, 47, 6], [-52, 50, 6], [...mgWelt(...MUEHLE), 4]];

export const WEGE = [
  [[0, 80], [0, 62], [2, 46], [0, 30], [0, 0], [-3, -20], [14, -30], [22, -40], [12, -50], [0, -49], [0, -58], [0, -68]],
  [[0, 62], [4, 66.5], [9.4, 69.8]],
  [[0, 62], [-14, 56], [-28, 58]],
  [[-52, 72], [-60, 78], [-65, 80]],
  [[1, 44], [-12, 36], [-26, 31]],
  [[2, 46], [16, 46], [30, 42]],
  [[54, 34], [64, 39], [78, 44]],
  [[-2, -14], [-22, -12], [-42, -16]],
  [[-58, -22], [-62, -32], [-64, -38]],
  [[-1, -8], [16, -8], [32, -12]],
  [[56, -22], [61, -24], [65, -25.5]],
  [[-10, -48], [-22, -46], [-34, -48]],
  [[12, -50], [24, -46], [34, -46]],
  [[58, -60], [62, -63], [65, -66]],
];

export const streamZ = x => 10 + 8 * Math.sin(x * 0.045 + 0.5);
const POND = [-84, 7, 10];
export function streamDist(x, z) {
  const s = 0.36 * Math.cos(x * 0.045 + 0.5);
  return Math.min(Math.abs(z - streamZ(x)) / Math.hypot(1, s), Math.max(0, Math.hypot(x - POND[0], z - POND[1]) - POND[2]));
}
export function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
  return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t];
}
export function pathDist(x, z) {
  let d = 1e9;
  for (const w of WEGE) for (let i = 1; i < w.length; i++) d = Math.min(d, segDist(x, z, w[i - 1], w[i])[0]);
  return d;
}
// Abstand zum Rand der naechsten Lichtung (negativ = innerhalb)
export function clearDist(x, z) {
  let d = 1e9;
  for (const l of LICHTUNGEN) d = Math.min(d, segDist(x, z, l.a, l.b)[0] - l.r);
  return d;
}

// Hoehe ohne Bach und Wege; gilt auch weit ausserhalb der Karte
export function base(x, z) {
  let h = 2.5 + noise(x * 0.021 + 9, z * 0.021 + 4) * 11 + noise(x * 0.07, z * 0.07) * 1.8;
  h = lerp(h, 32, 1 - smooth(37, 74, Math.hypot(x, z + 85)));
  h = lerp(h, 18, 1 - smooth(9, 36, Math.hypot(x + 64, z + 44)));
  for (const [px, pz, r, y] of [[78, 44, 15, 6], [-66, 82, 7, 8], [72, -28, 8, 9], [72, -70, 9, 13], [0, 62, 8, 7]])
    h = lerp(h, y, 1 - smooth(r, r + 16, Math.hypot(x - px, z - pz)));
  const d = Math.hypot(x, z);
  return h + smooth(150, 420, d) * noise(x * 0.008 + 30, z * 0.008 + 7) * 75;
}
export function withStream(x, z, h) {
  const d = streamDist(x, z);
  h = lerp(h, 0.3, 1 - smooth(5, 26, d));
  return lerp(h, -1.9, 1 - smooth(1.8, 5, d));
}
function withClearings(x, z) {
  let h = base(x, z);
  for (const l of [...LICHTUNGEN.slice(1), LICHTUNGEN[0]]) {
    const [d, t] = segDist(x, z, l.a, l.b);
    if (d < l.r + 10) h = lerp(h, lerp(l.ha, l.hb, t), 1 - smooth(l.r - 1, l.r + 10, d));
  }
  return h;
}
function rawHeight(x, z) {
  let h = withClearings(x, z), sum = 0, w = 0;
  for (const s of STUECKE) {
    const [d, t] = segDist(x, z, s.a, s.b);
    if (d < 8) { const k = 1 - smooth(2.4, 8, d); sum += lerp(s.ha, s.hb, t) * k * k; w += k * k; }
  }
  if (w) h = lerp(h, sum / w, Math.min(1, w));
  return withStream(x, z, h) - mulde(x, z);
}
for (const l of LICHTUNGEN) { l.ha = base(...l.a); l.hb = base(...l.b); } for (const l of LICHTUNGEN) if (l.eben || l === LICHTUNGEN[0]) l.ha = l.hb = (l.ha + l.hb) / 2; // die Minigolfbahn liegt eben
const STUECKE = WEGE.flatMap(w => w.slice(1).map((b, i) => ({ a: w[i], b, ha: withClearings(...w[i]), hb: withClearings(...b) })));

export const heights = new Float32Array((RES + 1) ** 2);
for (let j = 0; j <= RES; j++) for (let i = 0; i <= RES; i++)
  heights[j * (RES + 1) + i] = rawHeight(i / RES * SIZE - HALF, j / RES * SIZE - HALF);

export function height(x, z) {
  const u = clamp((x + HALF) / SIZE * RES, 0, RES - 0.001), v = clamp((z + HALF) / SIZE * RES, 0, RES - 0.001);
  const i = Math.floor(u), j = Math.floor(v), k = j * (RES + 1) + i;
  // genau dieselben Dreiecke wie im sichtbaren Gelaende, sonst sinkt der Ball ein
  const a = heights[k], b = heights[k + 1], c = heights[k + RES + 1], d = heights[k + RES + 2], s = u - i, t = v - j;
  return s + t < 1 ? a + s * (b - a) + t * (c - a) : d + (1 - s) * (c - d) + (1 - t) * (b - d);
}

// Maske: R Grashoehe, G Weg, B Lichtung
export const mask = new Uint8Array(MASK * MASK * 4);
for (let j = 0; j < MASK; j++) for (let i = 0; i < MASK; i++) {
  const x = (i + 0.5) / MASK * SIZE - HALF, z = (j + 0.5) / MASK * SIZE - HALF, k = (j * MASK + i) * 4;
  const wob = (noise(x * 0.6, z * 0.6) - 0.5) * 1.3;
  let way = 1 - smooth(1.1, 2.1, pathDist(x, z) + wob);
  way = Math.max(way, (1 - smooth(28, 30, Math.abs(x) + wob)) * (1 - smooth(23, 25, Math.abs(z + 85) + wob)));
  way = Math.max(way, 1 - smooth(3, 4.2, Math.hypot(x + 66, z - 82) + wob));
  const clear = 1 - smooth(-1.6, 0.6, clearDist(x, z) + wob);
  let g = lerp(0.5 + 0.5 * noise(x * 0.16 + 50, z * 0.16), 0.42, clear);
  if (bedeckt(x, z)) g = 0;
  g *= (1 - way) * smooth(-0.35, 0.2, height(x, z));
  mask[k] = g * 255; mask[k + 1] = way * 255; mask[k + 2] = clear * 255; mask[k + 3] = 255;
}
export function grassAt(x, z) {
  const i = clamp(Math.floor((x + HALF) / SIZE * MASK), 0, MASK - 1), j = clamp(Math.floor((z + HALF) / SIZE * MASK), 0, MASK - 1);
  return mask[(j * MASK + i) * 4] / 255;
}

// Bruecke: ein sanfter Bogen ueber den Bach
export const BRIDGE = { x: 0, z: streamZ(0), half: 8, w: 1.5 };
export function bridgeY(z) {
  const t = clamp((z - BRIDGE.z) / BRIDGE.half, -1, 1);
  const e = height(BRIDGE.x, BRIDGE.z + Math.sign(t || 1) * BRIDGE.half);
  return lerp(Math.max(height(0, BRIDGE.z - 8), height(0, BRIDGE.z + 8)) + 0.9, e, t * t);
}
// Stege und Rampen: Streifen {a:[x,z,y], b:[x,z,y], w} oder Scheiben {x,z,r,y}
export const DECKS = [];
export const addDeck = d => (DECKS.push(d), d);
export function groundAt(x, z, y) {
  let h = height(x, z);
  if (Math.abs(x - BRIDGE.x) < BRIDGE.w && Math.abs(z - BRIDGE.z) < BRIDGE.half) {
    const b = bridgeY(z);
    if (y > b - 0.35) h = Math.max(h, b);
  }
  for (const d of DECKS) {
    let dy;
    if (d.r) { if (Math.hypot(x - d.x, z - d.z) > d.r) continue; dy = d.y; }
    else {
      const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], L = dx * dx + dz * dz;
      const t = ((x - d.a[0]) * dx + (z - d.a[1]) * dz) / L;
      const e = 0.02 + (d.ueber || 0) / Math.sqrt(L); if (t < -e || t > 1 + e || Math.abs((x - d.a[0]) * dz - (z - d.a[1]) * dx) > d.w * Math.sqrt(L)) continue;
      dy = lerp(d.a[2], d.b[2], clamp(t));
    }
    if (y > dy - 0.35) h = Math.max(h, dy);
  }
  return h;
}

// Hindernisse: stehende Zylinder {x,z,r,y0,y1} und gedrehte Quader {x,z,hx,hz,c,s,y0,y1}
const CELL = 8, gitter = { wald: new Map(), alpen: new Map() }; let grid = gitter.wald;
export const hindernisse = welt => { grid = gitter[welt] ||= new Map(); };
export function addCollider(c) {
  const R = c.r ?? Math.hypot(c.hx, c.hz);
  for (let i = Math.floor((c.x - R - 1) / CELL); i <= Math.floor((c.x + R + 1) / CELL); i++)
    for (let j = Math.floor((c.z - R - 1) / CELL); j <= Math.floor((c.z + R + 1) / CELL); j++) {
      const k = i * 100003 + j;
      grid.has(k) ? grid.get(k).push(c) : grid.set(k, [c]);
    }
}
export const collidersNear = (x, z) => grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) || [];

// Kugel gegen Hindernis: liefert [nx, ny, nz, Eindringtiefe] oder null
export function hit(c, p, r) {
  let dx = p.x - c.x, dz = p.z - c.z;
  if (c.b) { // Felsen: flachgedrueckte Kugel
    const dy = p.y - c.y0, a2 = c.r * c.r, b2 = c.b * c.b, k = Math.sqrt((dx * dx + dz * dz) / a2 + dy * dy / b2) || 1e-6;
    const gx = dx / a2, gy = dy / b2, gz = dz / a2, g = Math.hypot(gx, gy, gz) || 1e-6, d = k * (k - 1) / g;
    return d < r ? [gx / g, gy / g, gz / g, r - d] : null;
  }
  const cy = clamp(p.y, c.y0, c.y1);
  let ex, ez;
  if (c.r !== undefined) {
    const d = Math.hypot(dx, dz) || 1e-6, m = Math.min(d, c.r);
    if (d < c.r && cy === p.y) return [dx / d, 0, dz / d, c.r - d + r];
    ex = dx - dx / d * m; ez = dz - dz / d * m;
  } else {
    const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
    const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz);
    let ox = lx - qx, oz = lz - qz;
    if (!ox && !oz && cy === p.y) {
      const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz);
      const n = px < pz ? [Math.sign(lx) || 1, 0] : [0, Math.sign(lz) || 1];
      return [n[0] * c.c + n[1] * c.s, 0, -n[0] * c.s + n[1] * c.c, Math.min(px, pz) + r];
    }
    ex = ox * c.c + oz * c.s; ez = -ox * c.s + oz * c.c;
  }
  const ey = p.y - cy, d = Math.hypot(ex, ey, ez);
  return d < r && d > 1e-6 ? [ex / d, ey / d, ez / d, r - d] : null;
}

// Fliessendes Wasser fuer die Spielphysik: Spiegel und Stroemung oder null
export const GRENZE = 113, SICHT = 1;
export const STUBEN = [];
export const schub = schubAus(PLAENE);
export const wasser = (x, z) => mulde(x, z) > 0.12 ? { y: teichstand(x, z), vx: 0, vz: 0 } : height(x, z) < WATER ? { y: WATER, vx: 0.9, vz: 0.36 * Math.cos(x * 0.045 + 0.5) * 0.9 } : null;
export const innen = (x, z, y) => { for (const s of STUBEN) { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z; if (Math.abs(dx * c - dz * q) < s.hu && Math.abs(dx * q + dz * c) < s.hv && y > s.y - 1 && y < s.y + 2.4) return 0.3; } return 0; };
export const bachAbstand = streamDist;
