// Karte rund um Neuschwanstein und Hohenschwangau. 1 Meter = 2 Einheiten, Osten = +x, Sueden = +z, y = (Hoehe ueber NN - 800) * 2.
import * as D from './daten.js';
import { clamp, lerp, smooth, noise, collidersNear as feste } from '../karte.js';
export { rng, clamp, lerp, smooth, noise, addCollider, hit } from '../karte.js';
// Hindernisse, die mit dem Wald nachgeladen werden (Baeume, Felsen, Staemme)
const bew = new Map(); export const beweglichLeeren = () => bew.clear();
export function beweglich(c) { const R = c.r ?? Math.hypot(c.hx, c.hz); for (let i = Math.floor((c.x - R - 1) / 8); i <= Math.floor((c.x + R + 1) / 8); i++) for (let j = Math.floor((c.z - R - 1) / 8); j <= Math.floor((c.z + R + 1) / 8); j++) { const k = i * 100003 + j, l = bew.get(k); l ? l.push(c) : bew.set(k, [c]); } }
export function collidersNear(x, z) { const a = feste(x, z), b = bew.get(Math.floor(x / 8) * 100003 + Math.floor(z / 8)); return b ? a.length ? a.concat(b) : b : a; }
export const SIZE = 240, HALF = SIZE / 2, RES = 256, MASK = 257, M = 2, NN = 800, GRENZE = 2560, ZELLE = SIZE / RES, SICHT = 6;
const auf = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const lesen = d => ({ n: Math.round(2 * d.R / d.C) + 1, R: d.R * M, C: d.C * M, h: auf(d.h, Int16Array), b: auf(d.b, Uint8Array) });
const nah = lesen(D.NAH), fern = lesen(D.FERN);
export const NAH = nah, FERN = fern;
// weiche Flaeche durch die Messpunkte (kubischer B-Spline)
function flaeche(g, x, z) {
  const u = clamp((x + g.R) / g.C, 1, g.n - 3.001), v = clamp((z + g.R) / g.C, 1, g.n - 3.001), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, n = g.n, h = g.h;
  const a0 = (1 - s) ** 3 / 6, a1 = (3 * s * s * s - 6 * s * s + 4) / 6, a3 = s * s * s / 6, a2 = 1 - a0 - a1 - a3, b0 = (1 - t) ** 3 / 6, b1 = (3 * t * t * t - 6 * t * t + 4) / 6, b3 = t * t * t / 6, b2 = 1 - b0 - b1 - b3;
  const z4 = k => h[k - 1] * a0 + h[k] * a1 + h[k + 1] * a2 + h[k + 2] * a3, k = j * n + i;
  return ((z4(k - n) * b0 + z4(k) * b1 + z4(k + n) * b2 + z4(k + 2 * n) * b3) * 0.05 + 700 - NN) * M;
}
export function grund(x, z) {
  const r = Math.max(Math.abs(x), Math.abs(z)), e = nah.R - 60; if (r < e - 200) return flaeche(nah, x, z);
  return r > e ? flaeche(fern, x, z) : lerp(flaeche(nah, x, z), flaeche(fern, x, z), smooth(e - 200, e, r));
}
// Bodenart: 0 Wiese, 1 Wald, 2 Fels, 3 lichtes Gruen, 4 Wasser, 5 Ort
export function art(x, z) { const g = Math.max(Math.abs(x), Math.abs(z)) < nah.R ? nah : fern; const i = clamp(Math.round((x + g.R) / g.C), 0, g.n - 1), j = clamp(Math.round((z + g.R) / g.C), 0, g.n - 1); return g.b[j * g.n + i]; }

// ---- Schloss-Koordinaten in Metern: u laeuft vom Torbau nach Westen zum Palas, v nach Norden ----
export const BURG = { x: 489.4 * M, z: -123.1 * M, c: -0.91755, s: 0.39762, yaw: Math.atan2(-0.39762, -0.91755), tor: (937.5 - NN) * M, lo: (941 - NN) * M, hi: (945 - NN) * M };
export const zuUV = (x, z) => { const a = (x - BURG.x) / M, b = (z - BURG.z) / M; return [a * BURG.c + b * BURG.s, -a * BURG.s + b * BURG.c]; };
export const vonUV = (u, v) => [BURG.x + (u * BURG.c - v * BURG.s) * M, BURG.z + (u * BURG.s + v * BURG.c) * M];
export const HOHEN = { x: -519.5 * M, z: 104 * M, y: (858 - NN) * M };
const kasten = (u, v, cu, cv, hu, hv) => { const a = Math.abs(u - cu) - hu, b = Math.abs(v - cv) - hv; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
export const hofHoehe = u => u < -40 ? lerp(BURG.tor, BURG.lo, clamp((u + 67) / 14)) : lerp(BURG.lo, BURG.hi, clamp((u + 30) / 16));
const hofBoden = (u, v) => { const h = hofHoehe(u); if (u > -5) return h; const s = v > -5.7 && u < -13 ? BURG.lo : h; return v > -0.4 ? Math.min(h, lerp(BURG.lo, BURG.hi, clamp((u + 19) / 12))) : Math.min(h, s); };
function burgberg(x, z, h) {
  if (Math.abs(x - BURG.x) < 230 && Math.abs(z - BURG.z) < 200) {
    const [u, v] = zuUV(x, z), d = Math.min(kasten(u, v, 7, -9, 71, 21), kasten(u, v, -66, -9, 6, 5));
    if (d < 60) { const k = noise(x * 0.05, z * 0.05), H = hofBoden(u, v) - 0.5, frei = smooth(-62, -40, u); // Felssporn: rundherum faellt der Berg steil ab
      h = lerp(h, Math.min(h, H - Math.max(0, d - 1.5) * (1.7 + k * 1.6)), frei * (1 - smooth(22 + k * 8, 60, d))); h = lerp(H, h, smooth(0.6, 5 + k * 7, d)); }
  }
  const e = Math.hypot((x - HOHEN.x) / 1.35, z - HOHEN.z); if (e < 95) h = lerp(HOHEN.y - 0.4, h, smooth(44, 92, e));
  return h;
}
const gelaende = (x, z) => burgberg(x, z, grund(x, z));

// ---- Linien im Raster: Wege, Baeche, Ufer ----
const Z = 24, raster = [new Map(), new Map(), new Map(), new Map()], key = (i, j) => (i + 4000) * 8000 + j + 4000;
function rein(k, s, r) { const m = raster[k]; for (let i = Math.floor((Math.min(s.ax, s.bx) - r) / Z); i <= Math.floor((Math.max(s.ax, s.bx) + r) / Z); i++) for (let j = Math.floor((Math.min(s.az, s.bz) - r) / Z); j <= Math.floor((Math.max(s.az, s.bz) + r) / Z); j++) { const q = key(i, j), l = m.get(q); l ? l.push(s) : m.set(q, [s]); } }
const nahe = (k, x, z) => raster[k].get(key(Math.floor(x / Z), Math.floor(z / Z)));
const LEER = [];
function teilen(l, schritt) { const o = []; for (let i = 1; i + 3 < l.length; i += 2) { const ax = l[i] * M, az = l[i + 1] * M, bx = l[i + 2] * M, bz = l[i + 3] * M, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / schritt)); for (let k = i === 1 ? 0 : 1; k <= n; k++) o.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]); } return o; }
const [tx, tz] = vonUV(-62, -9), [t2x, t2z] = vonUV(-83, -8);
export const ZUSATZWEGE = [[2.6, tx / M, tz / M, t2x / M, t2z / M]];
export const WEGE = [];
for (const w of [...D.WEGE, ...ZUSATZWEGE]) {
  const p = teilen(w, 7), b = Math.max(1.5, w[0] * 0.95), [u0, v0] = zuUV(...p[p.length >> 1]);
  if (kasten(u0, v0, 7, -9, 69, 19) < 0) continue; // Wege im Schloss baue ich selbst
  let h = p.map(q => gelaende(q[0], q[1])); for (let r = 0; r < 3; r++) h = h.map((v, i) => i && i < h.length - 1 ? (h[i - 1] + v * 2 + h[i + 1]) / 4 : v);
  // Die Auffahrt steigt gleichmaessig bis vor das Tor
  h = h.map((v, i) => { const [u, w2] = zuUV(...p[i]), d = Math.hypot(u + 66, w2 + 9); return Math.max(v, Math.min(BURG.tor, v + 30, BURG.tor - Math.max(0, d - 6) * 0.42)); });
  const weg = { b, p, h, art: w[0] }; WEGE.push(weg);
  for (let i = 1; i < p.length; i++) rein(0, { ax: p[i - 1][0], az: p[i - 1][1], bx: p[i][0], bz: p[i][1], ha: h[i - 1], hb: h[i], b, weg, i }, b + 9);
}
// Baeche fliessen immer bergab: der Wasserspiegel wird bachabwaerts nie wieder hoeher
export const FAELLE = []; // Wasserfaelle: steile Strecken werden zu Stufen mit ruhigen Becken
export const BAECHE = D.BAECHE.map(w => {
  let p = teilen(w, 5); if (grund(...p[0]) < grund(...p[p.length - 1])) p.reverse();
  let y = 1e9; const h = p.map(q => (y = Math.min(y - 0.012, gelaende(q[0], q[1]) - 0.7))), N = 6;
  for (let g = 0; g + N < h.length; g += N) { const e = h[g + N - 1]; if (h[g] - e > 2.2) for (let i = 0; i < N; i++) h[g + i] = e + (N - 1 - i) * 0.012; if (g && h[g - 1] - h[g] > 2.5) FAELLE.push([p[g][0], h[g], p[g][1], h[g - 1] - h[g], w[0] > 2 ? 3.4 : 1.7]); }
  const b = w[0] > 2 ? 3.4 : 1.7, bach = { b, p, h };
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), f = (h[i - 1] - h[i]) / L; rein(1, { ax: p[i - 1][0], az: p[i - 1][1], bx: p[i][0], bz: p[i][1], ha: h[i - 1], hb: h[i], b, L, f, bach, i }, b + 34); }
  return bach;
});
export const SEEN = D.SEEN.map(s => { const p = []; for (let i = 1; i < s.length; i += 2) p.push([s[i] * M, s[i + 1] * M]); return { y: (s[0] - NN) * M, p, nah: p.some(q => Math.max(Math.abs(q[0]), Math.abs(q[1])) < nah.R) }; });
for (const s of SEEN) if (s.nah) s.p.forEach((a, i) => { const b = s.p[(i + 1) % s.p.length]; if (Math.max(Math.abs(a[0]), Math.abs(a[1])) < nah.R + 400) rein(2, { ax: a[0], az: a[1], bx: b[0], bz: b[1], see: s }, 40); });
const drin = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
let T = 0; const ab = (s, x, z) => { const dx = s.bx - s.ax, dz = s.bz - s.az; T = clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(x - s.ax - dx * T, z - s.az - dz * T); };
export function wegAbstand(x, z) { let d = 99; for (const s of nahe(0, x, z) || LEER) d = Math.min(d, ab(s, x, z) - s.b); return d; }
// unter Golfbahnen waechst kein hohes Gras
export const grasFrei = (x, z) => { for (const s of nahe(3, x, z) || LEER) if (ab(s, x, z) < s.w + 1) return true; return false; };
// Dorfbahn hinter den Haeusern: Hauptweg vor und nach dem Bauernhaus, Planke zum Eimer, Balken ueber den Teich
export const DORF = { haus: 254, eimer: [[400, -750], [237, -785.4]], vor: [[478, -753, 2.6], [456, -755, 2.6], [430, -761, 2.6], [405, -760, 2.6], [380, -767, 2.6], [346, -773, 2.6], [315, -772, 2.6], [290, -781, 2.6], [262, -786, 2.6], [235, -785, 2.8], [213, -795, 2.6], [196, -788, 2.4]], nach: [[127, -786, 2.4], [108, -806, 2.5], [84, -815, 2.6], [62, -818, 2.8], [44, -815, 3.4]], planke: [[421, -759.2], [411, -754.5], [401.6, -750.7]], balken: [[208, -794.2], [192, -800], [164, -802], [138, -799], [120.5, -794]] };
const DB = [[...DORF.vor, [174, -770], [142, -767], ...DORF.nach], DORF.planke, DORF.balken]; export function dorfbahnAbstand(x, z) { if (x < 20 || x > 500 || z < -850 || z > -720) return 99; let d = 99; for (const l of DB) for (let i = 1; i < l.length; i++) d = Math.min(d, ab({ ax: l[i - 1][0], az: l[i - 1][1], bx: l[i][0], bz: l[i][1] }, x, z)); return d; }
export const STUBEN = [], PLAETZE = [];
export const TEICH = { x: 164, z: -802, r: 10 };
export const ohneGras = (s, w) => rein(3, { ...s, w }, w + 3);
// Stroemung auf einem Stueck Bach festlegen
export const tempo = (bach, i, j, v) => { for (const l of raster[1].values()) for (const s of l) if (s.bach === bach && s.i >= i && s.i <= j) s.v = v; };
// gerade gespielte Golfbahn: deren Boeden und Banden gelten nur dann
export const spiel = { bahn: null };
export function bachAbstand(x, z) { let d = 99; for (const s of nahe(1, x, z) || LEER) d = Math.min(d, ab(s, x, z) - s.b); return d; }
function ufer(x, z) { let d = 1e9, see = null; for (const s of nahe(2, x, z) || LEER) { const e = ab(s, x, z); if (e < d) { d = e; see = s.see; } } if (see) return [drin(see.p, x, z) ? -d : d, see]; if (art(x, z) === 4) { for (const s of SEEN) if (s.nah && drin(s.p, x, z)) return [-60, s]; } return null; }
export const seeAbstand = (x, z) => ufer(x, z)?.[0] ?? 99;

// Ist der Ball in einem der Saele oder Gaenge? 0 draussen, 1 drinnen
export function innen(x, z, y) { for (const s of STUBEN) { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.a), q = Math.sin(s.a); if (Math.abs(dx * c + dz * q) < s.hl && Math.abs(dz * c - dx * q) < s.hb && y > s.y - 1 && y < s.y + 8) return 1; } if (Math.abs(x - BURG.x) > 230 || Math.abs(z - BURG.z) > 200) return 0; const [u, v] = zuUV(x, z), h = (y - BURG.hi) / M; if (h < -5 || h > 33) return 0; const a = (u - 62.6) * 0.978 - (v + 9.6) * 0.208, b = (u - 62.6) * 0.208 + (v + 9.6) * 0.978;
  return u > 18 && u < 51 && v > -15 && v < 0.2 || Math.abs(a) < 11.5 && Math.abs(b) < 10.6 || Math.hypot(u - 59.45, v - 7.33) < 4.6 || h < 6 && (v > 0.2 && v < 3.9 && u > -26.2 && u < 19.9 || u > -11.5 && u < 15 && v > 3.9 && v < 13 || u > -8 && u < 15.7 && v < -18.9 && v > -28.7) || h < 4 && u < -53 && u > -62 && Math.abs(v + 9) < 2.5 ? 1 : 0; }
export const burgNaehe = (x, z) => Math.min(kasten(...zuUV(x, z), 7, -9, 71, 21) * M, Math.hypot((x - HOHEN.x) / 1.35, z - HOHEN.z) - 48);
// grobe Hoehe fuer die Ferne: unter Wasserflaechen liegt der Grund sicher tiefer
export const grob = (x, z) => { const h = gelaende(x, z); if (art(x, z) !== 4) return h; for (const s of SEEN) if (drin(s.p, x, z)) return Math.min(h, s.y - 9); return h - 1; };
// ---- endgueltige Hoehe an einem Punkt ----
export const info = { weg: 99, bach: 99, see: 99 };
export function roh(x, z) {
  let h = gelaende(x, z), s = 0, w = 0, dw = 99, db = 99;
  const fest = Math.abs(x - BURG.x) < 230 && Math.abs(z - BURG.z) < 200 ? smooth(2, 14, kasten(...zuUV(x, z), 7, -9, 71, 21)) : 1;
  h += ((noise(x * 0.055, z * 0.055) - 0.5) * 2.6 + (noise(x * 0.17 + 40, z * 0.17) - 0.5) * 0.7) * fest;
  for (const q of nahe(0, x, z) || LEER) { const d = ab(q, x, z) - q.b; if (d < 8) { const k = 1 - smooth(0.3, 8, d); s += lerp(q.ha, q.hb, T) * k * k; w += k * k; if (d < dw) dw = d; } }
  if (w) h = lerp(h, s / w, Math.min(1, w));
  const u = ufer(x, z); info.see = 99;
  if (u) { const [d, see] = u; info.see = d; h = d < 0 ? see.y - 0.15 - Math.min(9, -d * 0.32) : lerp(Math.max(see.y - 0.15 + d * 0.16, Math.min(h, see.y + d * 1.2)), h, smooth(14, 40, d)); }
  let lo = 1e9, hi = -1e9; for (const q of nahe(1, x, z) || LEER) { const d = ab(q, x, z) - q.b, y = lerp(q.ha, q.hb, T); if (d < db) db = d; lo = Math.min(lo, d < 0 ? y - 0.15 - 0.75 * Math.min(1, -d / q.b * 1.6) : y - 0.15 + d * 1.0); if (d > 0) hi = Math.max(hi, y + 0.25 - Math.max(0, d - 2.5) * 0.8); }
  if (db < 90) { if (db > 0.6) h = Math.max(h, hi); h = Math.min(h, lo); }
  if (Math.abs(x - TEICH.x) < 24 && Math.abs(z - TEICH.z) < 24) { const e = Math.hypot(x - TEICH.x, z - TEICH.z); TEICH.y ??= 16.5; if (e < TEICH.r + 9) h = lerp(e < TEICH.r ? TEICH.y - 0.15 - 1.3 * (1 - (e / TEICH.r) ** 2) : TEICH.y + 0.15, h, smooth(TEICH.r, TEICH.r + 9, e)); }
  info.weg = dw; info.bach = db; return h;
}

// ---- Fenster rund um den Ball: feines Gelaende, wandert mit ----
const N1 = RES + 1;
export const fenster = { i0: 0, j0: 0, heights: new Float32Array(N1 * N1), mask: new Uint8Array(N1 * N1 * 4), da: false, nr: 0 };
export const heights = fenster.heights, mask = fenster.mask;
let neu = null, alt = { heights: new Float32Array(N1 * N1), mask: new Uint8Array(N1 * N1 * 4) };
function knoten(x, z, k, H, A) {
  const h = H[k] = roh(x, z), a = art(x, z), wald = a === 1, wob = (noise(x * 0.6, z * 0.6) - 0.5) * 1.1;
  let way = 1 - smooth(-0.5, 0.7, info.weg + wob); const wiese = wald || a === 2 ? 0 : 1;
  let g = lerp(0.5 + 0.5 * noise(x * 0.16 + 50, z * 0.16), 0.36 + 0.2 * noise(x * 0.05, z * 0.05), wiese);
  if (Math.abs(x - BURG.x) < 230 && Math.abs(z - BURG.z) < 200) { const [u, v] = zuUV(x, z); way = Math.max(way, 1 - smooth(-3, -1, kasten(u, v, -72, -9, 12, 4))); if (kasten(u, v, 7, -9, 71, 21) < -1) g = 0; }
  if (Math.hypot((x - HOHEN.x) / 1.35, z - HOHEN.z) < 45) g = 0;
  for (const p of PLAETZE) { const e = Math.hypot(x - p.x, z - p.z) + wob; if (e < p.r + 1) way = Math.max(way, 1 - smooth(p.r - 1, p.r + 1, e)); } if (Math.hypot(x - TEICH.x, z - TEICH.z) < TEICH.r + 0.4) g = 0;
  g *= (1 - way) * smooth(0.2, 1.4, info.bach) * smooth(1, 4, info.see); if (a === 2) g *= 0.3;
  for (const s of nahe(3, x, z) || LEER) if (ab(s, x, z) < s.w + 0.7) g = 0;
  k *= 4; A[k] = g * 255; A[k + 1] = way * 255; A[k + 2] = wiese * 150; A[k + 3] = 255; return h;
}
export function fensterBauen(x, z, ms) { // ms = 0: sofort fertig; liefert true, sobald ein neues Fenster gilt
  const F = fenster, ci = Math.round(x / ZELLE / 8) * 8, cj = Math.round(z / ZELLE / 8) * 8;
  if (!neu) { if (F.da && Math.max(Math.abs(ci - F.i0), Math.abs(cj - F.j0)) < 30) return false; neu = { i0: ci, j0: cj, j: 0 }; }
  if (!ms && (neu.i0 !== ci || neu.j0 !== cj)) neu = { i0: ci, j0: cj, j: 0 };
  const t0 = performance.now(), H = alt.heights, A = alt.mask, di = neu.i0 - F.i0, dj = neu.j0 - F.j0;
  for (; neu.j < N1; neu.j++) {
    if (ms && performance.now() - t0 > ms) return false;
    const j = neu.j, oj = j + dj; for (let i = 0; i < N1; i++) { const k = j * N1 + i, oi = i + di;
      if (F.da && oi >= 0 && oi < N1 && oj >= 0 && oj < N1) { const o = oj * N1 + oi; H[k] = F.heights[o]; A[k * 4] = F.mask[o * 4]; A[k * 4 + 1] = F.mask[o * 4 + 1]; A[k * 4 + 2] = F.mask[o * 4 + 2]; A[k * 4 + 3] = 255; }
      else knoten((neu.i0 + i - RES / 2) * ZELLE, (neu.j0 + j - RES / 2) * ZELLE, k, H, A); }
  }
  F.heights.set(H); F.mask.set(A); F.i0 = neu.i0; F.j0 = neu.j0; F.da = true; F.nr++; neu = null; return true;
}
const merk = new Map();
function punkt(i, j) {
  const a = i - fenster.i0 + RES / 2, b = j - fenster.j0 + RES / 2; if (fenster.da && a >= 0 && a <= RES && b >= 0 && b <= RES) return fenster.heights[b * N1 + a];
  const k = (i + 40000) * 80001 + j + 40000; let h = merk.get(k); if (h === undefined) { if (merk.size > 60000) merk.clear(); merk.set(k, h = roh(i * ZELLE, j * ZELLE)); } return h;
}
// dieselben Dreiecke wie im sichtbaren Gelaende
export function height(x, z) { const u = x / ZELLE, v = z / ZELLE, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, b = punkt(i + 1, j), c = punkt(i, j + 1); if (s + t < 1) { const a = punkt(i, j); return a + s * (b - a) + t * (c - a); } const d = punkt(i + 1, j + 1); return d + (1 - s) * (c - d) + (1 - t) * (b - d); }
export function grassAt(x, z) { const a = Math.round(x / ZELLE) - fenster.i0 + RES / 2, b = Math.round(z / ZELLE) - fenster.j0 + RES / 2; return a < 0 || b < 0 || a > RES || b > RES ? 0 : fenster.mask[(b * N1 + a) * 4] / 255; }

// ---- Boeden, Rampen, Bruecken ----
const decks = new Map(); export const DECKS = [];
export function addDeck(d) { DECKS.push(d); const xs = d.r ? [d.x - d.r, d.x + d.r] : [Math.min(d.a[0], d.b[0]) - d.w, Math.max(d.a[0], d.b[0]) + d.w], zs = d.r ? [d.z - d.r, d.z + d.r] : [Math.min(d.a[1], d.b[1]) - d.w, Math.max(d.a[1], d.b[1]) + d.w];
  for (let i = Math.floor(xs[0] / 8); i <= Math.floor(xs[1] / 8); i++) for (let j = Math.floor(zs[0] / 8); j <= Math.floor(zs[1] / 8); j++) { const k = key(i, j), l = decks.get(k); l ? l.push(d) : decks.set(k, [d]); } return d; }
export function groundAt(x, z, y) {
  let h = height(x, z); const l = decks.get(key(Math.floor(x / 8), Math.floor(z / 8))); if (!l) return h;
  for (const d of l) { if (d.bahn && d.bahn !== spiel.bahn) continue; let dy;
    if (d.r) { const e = Math.hypot(x - d.x, z - d.z); if (e > d.r || e < (d.r0 || 0)) continue; dy = d.y; }
    else { const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], L = dx * dx + dz * dz, t = ((x - d.a[0]) * dx + (z - d.a[1]) * dz) / L; if (t < 0 || t > 1 || Math.abs((x - d.a[0]) * dz - (z - d.a[1]) * dx) > d.w * Math.sqrt(L)) continue; dy = lerp(d.a[2], d.b[2], t) + (d.bogen || 0) * 4 * t * (1 - t); }
    if (y > dy - 0.35 && dy > h) h = dy; }
  return h;
}
// Rinnen im Schloss tragen den Ball genauso wie die Baeche
export const RINNEN = [];
const strom = { y: 0, vx: 0, vz: 0 };
export function wasser(x, z, y) {
  for (const r of RINNEN) { const d = ab(r, x, z); if (d < r.b && Math.abs(y - lerp(r.ha, r.hb, T)) < 1.2) { strom.y = lerp(r.ha, r.hb, T); strom.vx = (r.bx - r.ax) / r.L * r.v; strom.vz = (r.bz - r.az) / r.L * r.v; return strom; } }
  if (Math.hypot(x - TEICH.x, z - TEICH.z) < TEICH.r) { strom.y = TEICH.y; strom.vx = strom.vz = 0.05; return strom; }
  let best = 0, q = null, t = 0; for (const s of nahe(1, x, z) || LEER) { const d = ab(s, x, z) - s.b; if (d < best) { best = d; q = s; t = T; } }
  if (q) { const v = q.v || clamp((q.b > 3 ? 2.2 : 1.1) + Math.sqrt(Math.max(0, q.f)) * 9, 1.1, 7), mitte = Math.min(1, -best / q.b * 2); strom.y = lerp(q.ha, q.hb, t); const dx = (q.bx - q.ax) / q.L, dz = (q.bz - q.az) / q.L, px = q.ax + (q.bx - q.ax) * t - x, pz = q.az + (q.bz - q.az) * t - z; strom.vx = dx * v * (0.4 + 0.6 * mitte) + px * 0.25; strom.vz = dz * v * (0.4 + 0.6 * mitte) + pz * 0.25; return strom; }
  if (art(x, z) === 4 || nahe(2, x, z)) { const u = ufer(x, z); if (u && u[0] < 0) { strom.y = u[1].y; strom.vx = 0.1; strom.vz = 0.05; return strom; } }
  return null;
}
// Wo ein Weg einen Bach kreuzt, kommt spaeter eine Bruecke hin
export const BRUECKEN = [];
for (const w of WEGE) for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i]; for (const s of nahe(1, (ax + bx) / 2, (az + bz) / 2) || LEER) { const d = (bx - ax) * (s.bz - s.az) - (bz - az) * (s.bx - s.ax); if (!d) continue; const t = ((s.ax - ax) * (s.bz - s.az) - (s.az - az) * (s.bx - s.ax)) / d, v = ((s.ax - ax) * (bz - az) - (s.az - az) * (bx - ax)) / d; if (t < 0 || t > 1 || v < 0 || v > 1) continue; const L = Math.hypot(bx - ax, bz - az); BRUECKEN.push({ x: lerp(ax, bx, t), z: lerp(az, bz, t), dx: (bx - ax) / L, dz: (bz - az) / L, w: w.b, wasser: lerp(s.ha, s.hb, v), b: s.b, y: lerp(w.h[i - 1], w.h[i], t) }); } }

export const HAEUSER = D.HAEUSER;
const uv = (name, u, v, yaw, y) => { const [x, z] = vonUV(u, v); return { name, x, z, yaw: BURG.yaw + yaw, y }; };
// Startplatz auf dem naechsten Weg, Blick zum Ziel
function amWeg(name, x, z, zx, zz) { let best = 1e9, q = [x, z]; for (const w of WEGE) for (const p of w.p) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; q = p; } } return { name, x: q[0], z: q[1], yaw: Math.atan2(q[0] - zx, q[1] - zz) }; }
const marie = BRUECKEN.filter(b => b.y - b.wasser > 14).sort((a, b) => Math.hypot(a.x - 964, a.z - 344) - Math.hypot(b.x - 964, b.z - 344))[0], bach = BAECHE.filter(b => b.b > 3).sort((a, b) => b.p.length - a.p.length)[0], bq = bach.p.findIndex(q => Math.hypot(q[0] - 1236, q[1] - 607) < 6), b0 = bach.p[bq], b1 = bach.p[bq + 4];
const hy = 34 * Math.PI / 180, hof = (u, v) => [HOHEN.x + (u * Math.cos(hy) + v * Math.sin(hy)) * M, HOHEN.z + (-u * Math.sin(hy) + v * Math.cos(hy)) * M], [hx, hz] = hof(15, 15);
const wf = FAELLE.filter(f => f[4] > 2 && Math.hypot(f[0] - marie.x, f[2] - marie.z) < 400).sort((a, b) => b[3] - a[3])[0], wi = bach.p.findIndex(q => q[0] === wf[0] && q[1] === wf[2]), wq = bach.p[wi + 1], wo = bach.p[wi - 1];
export const ORTE = {
  start: uv('Unterer Schlosshof', -33, -9, Math.PI / 2, BURG.lo + 1),
  tor: uv('Vor dem Torbau', -76, -9, -Math.PI / 2),
  oben: uv('Oberer Schlosshof', -10, -9, -Math.PI / 2, BURG.hi + 1),
  halle: uv('Palas: Säulenhalle', 21, -7.5, -Math.PI / 2, BURG.hi + 1),
  thron: uv('Palas: Thronsaal', 54, -7.6, -1.36, BURG.hi + 12 * M + 1),
  saenger: uv('Palas: Sängersaal', 26, -7.5, -Math.PI / 2, BURG.hi + 24 * M + 1),
  aussicht: uv('Turm: Aussicht', 61.5, 12.6, 3.3, BURG.hi + 43 * M + 1),
  dorf: amWeg('Dorf Hohenschwangau', -330, 170, HOHEN.x, HOHEN.z),
  hohen: { name: 'Schloss Hohenschwangau', x: hx, z: hz, y: HOHEN.y + 1, yaw: Math.atan2(hx - HOHEN.x, hz - HOHEN.z) + 0.5 },
  see: amWeg('Am Alpsee', -1120, 640, -1500, 900),
  bruecke: { name: 'Marienbrücke', x: marie.x, z: marie.z, y: marie.y + 14, yaw: Math.atan2(marie.x - BURG.x, marie.z - BURG.z) },
  wildbach: { name: 'Im Wildbach Pöllat', x: b0[0], z: b0[1], yaw: Math.atan2(b0[0] - b1[0], b0[1] - b1[1]) },
  fall: { name: 'Pöllat-Wasserfall', x: wq[0], z: wq[1], y: wf[1] + 0.6, yaw: Math.atan2(wq[0] - wo[0], wq[1] - wo[1]) },
  schlucht: amWeg('Untere Pöllatschlucht', 1290, -500, 1280, -200),
  dorf2: amWeg('Dorf am Schlossberg', 60, -735, 200, -700),
  wiese: amWeg('Wiesen im Norden', 100, -1150, 300, 300),
};
// Blickschneise von der Marienbruecke zum Schloss
export const sichtFrei = (x, z, spitze) => { const dx = BURG.x - marie.x, dz = BURG.z - marie.z, L = Math.hypot(dx, dz), t = ((x - marie.x) * dx + (z - marie.z) * dz) / L / L; if (t < -0.03 || t > 1) return true; const d = Math.abs((x - marie.x) * dz - (z - marie.z) * dx) / L; return d > 9 + t * 60 || spitze < lerp(marie.y - 4, BURG.lo - 6, t); };
export const LICHTUNGEN = [];
export const streamDist = bachAbstand, pathDist = (x, z) => wegAbstand(x, z) + 1.5;
export let belegt = () => false; export const setBelegt = f => { belegt = f; };
