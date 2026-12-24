// Burg, Dorf, Muehle, Baumwipfelpfad und alles, was Menschen gebaut haben
import * as THREE from 'three';
import * as K from './karte.js';
import { U, Bau, toon, patch, laubBild, laubKugel, efeuBlatt } from './bau.js';

import { felsblock } from './holzwerk.js';
import { heuballen, leiterwagen, heuMaterial } from './requisiten.js';
const STONE = ['#a9a196', '#b7ae9f', '#968e84', '#c2b8a6'], WOOD = '#8a5a34', DARKW = '#5e3b22', ROOF = '#b5452f', BLUE = '#39568c';
const R = K.rng(99), pick = a => a[Math.floor(R() * a.length)];
const TUCH = new Bau(R), B = new Bau(R), GLOW = new Bau(R), FLAG = new Bau(R), LAUB = new Bau(R), GLUT = new Bau(R), HE = new Bau(R); LAUB.weiss = true;
export const feuer = [], rauch = [], drehend = [], lampen = [], schwingend = [], brunnen = [];

// ---- Bausteine ----
function mauer(x0, z0, x1, z1, h, { t = 0.7, y = 0, zinnen = true, y0 = 1 } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = Math.cos(a), s = Math.sin(a);
  const P = (u, yy, v) => [cx + u * c + v * s, yy, cz - u * s + v * c];
  B.box('#a1998d', P(0, y + (h - y0) / 2, 0), [L, h + y0, t * 2], [0, a, 0], 0.02);
  B.box('#8b8378', P(0, y + 0.18, 0), [L + 0.1, 0.36, t * 2 + 0.3], [0, a, 0], 0.03);
  for (let i = 0; i < L * h * 0.6; i++) { const side = i % 2 ? 1 : -1, w = 0.5 + R() * 0.7; B.box(pick(STONE), P((R() - 0.5) * (L - w), y + 0.5 + R() * (h - 0.9), side * t), [w, 0.26 + R() * 0.2, 0.12], [0, a, 0]); }
  if (zinnen) { B.box('#b7ae9f', P(0, y + h, 0), [L, 0.22, t * 2 + 0.28], [0, a, 0], 0.03); const n = Math.max(1, Math.round(L / 1.9)); for (let i = 0; i < n; i++) B.box(pick(STONE), P((i + 0.5) / n * L - L / 2, y + h + 0.5, 0), [L / n * 0.56, 0.85, t * 2 + 0.05], [0, a, 0]); }
  LAUB.at(...B.o, B.yaw); for (let k = 0; k < L / 11; k++) { const u = (R() - 0.5) * (L - 2.6), v = R() < 0.5 ? 1 : -1; efeu((du, yy, out) => P(u + du, y + yy, (t + out) * v), a + (v < 0 ? Math.PI : 0), h * (0.45 + R() * 0.45), 1.1); }
  B.solidBox(cx, cz, L / 2 + 0.03, t + 0.06, y - y0, y + h + (zinnen ? 0.6 : 0), a); if (t > 0.1) B.solidBox(cx, cz, L / 2 + 0.05, t + 0.15, y - y0, y + 0.36, a);
}
// Efeu: ueberlappende Ranken, unten breit, nach oben schmaler
function efeu(P, yaw, hoch, breit) { const n = Math.ceil(hoch * 7); for (let i = 0; i < n; i++) { const f = i / n, g = 0.75 + R() * 0.5; LAUB.add(efeuBlatt, new THREE.Color().setScalar(0.8 + R() * 0.35), P(Math.sin(f * 6) * 0.3 + (R() - 0.5) * 2 * breit * (1.05 - f), f * hoch + 0.2, 0.09 + R() * 0.1), [g, g * 1.15, 1], [-0.16 - R() * 0.2, yaw + (R() - 0.5) * 0.5, (R() - 0.5) * 0.9], 0.05); } }
function turm(x, z, r, h, { dach = ROOF, y = 0, zinnen = false } = {}) {
  B.cyl('#a1998d', [x, y + h / 2 - 0.5, z], r, h + 1, [0, 0, 0], { n: 18, top: 0.94, v: 0.02 }).cyl('#8b8378', [x, y + 0.3, z], r * 1.1, 0.8, [0, 0, 0], { n: 18 });
  for (let i = 0; i < h * r * 1.7; i++) { const a = R() * 6.28, yy = R() * (h - 1) + 0.6, q = r * (1 - 0.06 * yy / h); B.box(pick(STONE), [x + Math.cos(a) * q, y + yy, z + Math.sin(a) * q], [0.14, 0.3 + R() * 0.2, 0.55 + R() * 0.5], [0, -a, 0]); }
  B.cyl('#b7ae9f', [x, y + h, z], r * 1.18, 0.9, [0, 0, 0], { n: 18 });
  for (let i = 0; i < 10; i++) { const a = i * 0.628; B.box(pick(STONE), [x + Math.cos(a) * r * 1.08, y + h + 0.85, z + Math.sin(a) * r * 1.08], [0.4, 0.9, r * 0.34], [0, -a, 0]); }
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5, yy = y + h * (0.45 + (i % 2) * 0.28), q = r * 0.965; B.box('#6f675d', [x + Math.cos(a) * q, yy, z + Math.sin(a) * q], [0.2, 1.7, 0.8], [0, -a, 0]); GLOW.box('#ffffff', [x + Math.cos(a) * (q + 0.07), yy, z + Math.sin(a) * (q + 0.07)], [0.12, 1.3, 0.4], [0, -a, 0], 0); }
  if (!zinnen) {
    for (let k = 0; k < 4; k++) B.cone(k % 2 ? dach : new THREE.Color(dach).offsetHSL(0, 0, 0.045), [x, y + h + 1 + r * (0.95 + k * 0.62), z], r * (1.4 - k * 0.32), r * 1.5, [0, k * 0.3, 0], 14, 0.02);
    B.cyl(DARKW, [x, y + h + r * 4.1, z], 0.07, 3.4, [0, 0, 0], { n: 5 }); fahne(x, y + h + r * 4.1 + 1.1, z, dach === BLUE ? '#e4b93c' : '#d6402c');
  }
  B.solidCyl(x, z, r + 0.07, y - 2, y + h + 1); B.solidCyl(x, z, r * 1.1, y - 2, y + 0.7);
}
const flagGeo = new THREE.PlaneGeometry(1, 1, 10, 2).translate(0.5, 0, 0);
function fahne(x, y, z, col, w = 2.6, h = 1.3) { FLAG.add(flagGeo, col, [x, y, z], [w, h, 1], [0, 0.5, 0], 0); FLAG.add(flagGeo, '#f6ecd2', [x, y, z + 0.005], [w * 0.98, h * 0.26, 1], [0, 0.5, 0], 0); }
const tuecher = {};
function tuch(col) { // Wappentuch mit Kreuz, Goldsaum und zwei Zipfeln, fein unterteilt zum Wehen
  if (tuecher[col]) return tuecher[col];
  const g = new THREE.PlaneGeometry(1.3, 3.4, 26, 68).toNonIndexed(), p = g.attributes.position, c = [], keep = [], C = new THREE.Color();
  for (let i = 0; i < p.count; i += 6) { let x = 0, y = 0; for (let k = 0; k < 6; k++) { x += p.getX(i + k) / 6; y += p.getY(i + k) / 6; }
    const low = -1.2 - 0.5 * (1 - Math.abs(Math.abs(x) - 0.325) / 0.325); if (y < low) continue;
    const gold = y < low + 0.16 || Math.abs(x) > 0.56 || (Math.abs(x) < 0.11 && y > -0.75 && y < 0.95) || (Math.abs(y - 0.4) < 0.11 && Math.abs(x) < 0.38); C.set(gold ? '#f2cf5b' : col); for (let k = 0; k < 6; k++) { keep.push(i + k); c.push(C.r, C.g, C.b); } }
  const o = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n], v = []; for (const k of keep) for (let q = 0; q < a.itemSize; q++) v.push(a.array[k * a.itemSize + q]); o.setAttribute(n, new THREE.Float32BufferAttribute(v, a.itemSize)); }
  o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return tuecher[col] = o;
}
function banner(x, y, z, yaw, col) { TUCH.add(tuch(col), col, [x, y, z + 0.03], [1, 1, 1], [0, yaw, 0], 0); B.cyl(DARKW, [x, y + 1.7, z + 0.03], 0.06, 1.7, [0, yaw, 1.571], { n: 6 }); }
function fackel(x, y, z) { B.cyl(DARKW, [x, y, z], 0.07, 0.8, [0, 0, 0], { n: 6, top: 1 }).cyl('#4a4743', [x, y + 0.38, z], 0.13, 0.2, [0, 0, 0], { n: 8, top: 1 }); const [wx, wz] = B.world(x, z); feuer.push([wx, B.o[1] + y + 0.65, wz, 0.42]); }
function steg(a, b, w, { pfosten = true, gelaender = false, boden = 0 } = {}) { // Holzsteg mit Bohlen, lokale Koordinaten
  const [ax, az] = B.world(a[0], a[1]), [bx, bz] = B.world(b[0], b[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), pitch = -Math.atan2(b[2] - a[2], L);
  K.addDeck({ a: [ax, az, B.o[1] + a[2]], b: [bx, bz, B.o[1] + b[2]], w });
  const n = Math.max(1, Math.ceil(L / 0.36)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; B.box(i % 3 ? '#a87342' : '#96643a', [K.lerp(a[0], b[0], t), K.lerp(a[2], b[2], t) - 0.05, K.lerp(a[1], b[1], t)], [w * 2 + (i % 2) * 0.07, 0.1, L / n * 0.93], [pitch, yaw, 0], 0.09); }
  const c = Math.cos(yaw), s = Math.sin(yaw), len = Math.hypot(L, b[2] - a[2]);
  for (const o of [-w, w]) { B.box(DARKW, [(a[0] + b[0]) / 2 + c * o, (a[2] + b[2]) / 2 - 0.16, (a[1] + b[1]) / 2 - s * o], [0.16, 0.2, len], [pitch, yaw, 0]);
    if (gelaender) { for (const t of [0.02, 0.5, 0.98]) B.cyl(WOOD, [K.lerp(a[0], b[0], t) + c * o, K.lerp(a[2], b[2], t) + 0.35, K.lerp(a[1], b[1], t) - s * o], 0.055, 0.9, [0, 0, 0], { n: 6, top: 1 }); B.cyl('#c9a873', [(a[0] + b[0]) / 2 + c * o, (a[2] + b[2]) / 2 + 0.68, (a[1] + b[1]) / 2 - s * o], 0.035, len, [pitch + 1.571, yaw, 0], { n: 5, top: 1 }); }
    if (pfosten) for (const t of [0.1, 0.9]) { const h = K.lerp(a[2], b[2], t) - boden; if (h > 0.4) B.cyl(DARKW, [K.lerp(a[0], b[0], t) + c * o * 0.9, boden + h / 2 - 0.15, K.lerp(a[1], b[1], t) - s * o * 0.9], 0.12, h, [0, 0, 0], { n: 6, top: 1 }).solidCyl(K.lerp(a[0], b[0], t) + c * o * 0.9, K.lerp(a[1], b[1], t) - s * o * 0.9, 0.13, boden - 1, boden + h - 0.25); } }
}
function fass(x, z, s = 1, y = 0) { B.cyl('#9a6638', [x, y + 0.27 * s, z], 0.42 * s, 0.55 * s, [3.1416, 0, 0], { n: 12, top: 0.86 }).cyl('#9a6638', [x, y + 0.8 * s, z], 0.42 * s, 0.55 * s, [0, 0, 0], { n: 12, top: 0.86 }); for (const h of [0.2, 0.54, 0.88]) B.cyl('#55504b', [x, y + h * s, z], (h === 0.54 ? 0.44 : 0.41) * s, 0.07 * s, [0, 0, 0], { n: 12, top: 1 }); B.cyl('#7d5230', [x, y + 1.08 * s, z], 0.33 * s, 0.03, [0, 0, 0], { n: 12 }); B.solidCyl(x, z, 0.43 * s, y, y + 1.08 * s); }
function kiste(x, z, s, yaw = 0, y = 0) { B.box('#b07c47', [x, y + s / 2, z], [s, s, s], [0, yaw, 0]); const c = Math.cos(yaw), n = Math.sin(yaw); for (const o of [0.08, 0.92]) B.box(WOOD, [x, y + s * o, z], [s * 1.06, s * 0.13, s * 1.06], [0, yaw, 0]); B.solidBox(x, z, s * 0.53, s * 0.53, y, y + s, yaw); }
let BALLEN; function heu(x, z, yaw = 0) { BALLEN ||= heuballen(); HE.at(...B.o, B.yaw).add(BALLEN, '#fff', [x, 0.68, z], [1, 1, 1], [R() * 6, yaw, 0], 0.05); B.solidBox(x, z, 0.65, 0.7, 0, 1.4, yaw); }
const prism = (() => { const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); })();
function dach(y, w, h, d, col) { // Satteldach mit Schindelreihen, First entlang z
  B.add(prism, '#6a4429', [0, y, 0], [w * 0.96, h * 0.96, d * 0.97]);
  // Giebel mit senkrechten Brettern, dunkle Streben
  for (const s of [-1, 1]) { const m = Math.round(w / 0.34); for (let i = 0; i < m; i++) { const q = (i + 0.5) / m * 2 - 1, H = h * 0.95 * (1 - Math.abs(q)); if (H > 0.12) B.box(i % 3 ? '#9a6a40' : '#8a5c36', [q * w * 0.47, y + H / 2, s * d * 0.487], [w * 0.95 / m * 0.95, H, 0.09], [0, 0, 0], 0.09); } B.box(DARKW, [0, y + h * 0.42, s * d * 0.5], [w * 0.55, 0.2, 0.14]).box(DARKW, [0, y + h * 0.45, s * d * 0.503], [0.2, h * 0.9, 0.14]); }
  const L = Math.hypot(w / 2, h), a = Math.atan2(h, w / 2), n = Math.ceil(L / 0.42), sp = Math.round(d / 0.46), sack = Math.min(0.22, d * 0.022);
  for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const t = (i + 0.3) / n; for (let k = 0; k < sp; k++) { const q = (k + 0.5 + (i % 2) * 0.5) / sp - 0.5, z = q * d * 1.05; if (Math.abs(z) > d * 0.53) continue; B.box(col, [s * (w / 2) * (1 - t) * 1.06, y + h * t + 0.06 - sack * Math.cos(q * PI) + (R() - 0.5) * 0.035, z], [L / n * 1.42, 0.075, d * 1.05 / sp * 0.95], [0, (R() - 0.5) * 0.07, -s * a + s * (0.1 + (R() - 0.5) * 0.05)], R() < 0.07 ? 0.3 : 0.13); } } for (const e of [-1, 1]) B.box('#7a4f2f', [s * w * 0.265, y + h * 0.5 - 0.06, e * d * 0.532], [L * 1.08, 0.24, 0.12], [0, 0, -s * a]); }
  B.cyl(DARKW, [0, y + h + 0.05, 0], 0.15, d * 1.08, [1.571, 0, 0], { n: 6, top: 1 });
}
const PI = Math.PI, MAUER = [31, 32, 33, 34].map(i => felsblock(i, 3, true));
function haus(x, z, yaw, w, d, col = ROOF, stock = 2) {
  B.at(x, K.height(x, z) - 0.1, z, yaw); const h = stock * 2.9;
  B.box('#8b8378', [0, 0.35, 0], [w + 0.1, 1.4, d + 0.1]); for (const q of [-1, 1]) for (let r = 0; r < 3; r++) { for (const [len, x] of [[w, 0], [d, 1]]) { const m = Math.round(len / 0.62); for (let i = 0; i <= m; i++) { const o = ((i + (r % 2) * 0.5) / m - 0.5) * (len + 0.1); if (Math.abs(o) > len / 2 + 0.12) continue; B.add(MAUER[(i * 3 + r * 5) % 4], pick(STONE), x ? [q * (w / 2 + 0.08), 0.02 + r * 0.38, o] : [o, 0.02 + r * 0.38, q * (d / 2 + 0.08)], x ? [0.2, 0.23, 0.36] : [0.36, 0.23, 0.2], [0, 0, 0], 0.1); } } }
  B.box('#f3e4c3', [0, h / 2 + 0.9, 0], [w, h, d], [0, 0, 0], 0.03);
  if (stock > 1) B.box('#f3e4c3', [0, 0.9 + h * 0.76, 0], [w + 0.7, h * 0.48, d + 0.7], [0, 0, 0], 0.03);
  for (let s = 0; s < stock; s++) { const o = s ? 0.36 : 0.02, y0 = 0.9 + s * 2.9, W = w / 2 + o, D = d / 2 + o;
    for (const yy of [y0 + 0.1, y0 + 2.8]) { for (const q of [-1, 1]) { B.box(DARKW, [0, yy, q * D], [W * 2 + 0.2, 0.24, 0.16]).box(DARKW, [q * W, yy, 0], [0.16, 0.24, D * 2 + 0.2]); } }
    for (const q of [-1, 1]) for (let i = 0; i <= 4; i++) { B.box(DARKW, [(i / 4 - 0.5) * 2 * W, y0 + 1.45, q * D], [0.2, 2.9, 0.16]); if (i < 4) B.box(DARKW, [q * W, y0 + 1.45, ((i + 0.5) / 4 - 0.5) * 2 * D], [0.16, 2.9, 0.2]); }
    for (const q of [-1, 1]) for (const i of [-1, 1]) B.box(DARKW, [i * W * 0.75, y0 + 1.45, q * D], [0.15, 3, 0.13], [0, 0, i * 0.42]);
    for (const q of [-1, 1]) for (const i of s ? [-0.25, 0.25] : [0.25]) { B.box(WOOD, [i * 2 * W, y0 + 1.6, q * (D + 0.03)], [1.05, 1.25, 0.16]); GLOW.at(...B.o, yaw).box('#fff', [i * 2 * W, y0 + 1.6, q * (D + 0.07)], [0.8, 1, 0.14], [0, 0, 0], 0); B.box(DARKW, [i * 2 * W, y0 + 1.6, q * (D + 0.09)], [0.08, 1, 0.16]).box(DARKW, [i * 2 * W, y0 + 1.6, q * (D + 0.09)], [0.8, 0.08, 0.16]);
      B.box('#3d7a4a', [i * 2 * W - 0.68, y0 + 1.6, q * (D + 0.06)], [0.36, 1.2, 0.1]).box('#3d7a4a', [i * 2 * W + 0.68, y0 + 1.6, q * (D + 0.06)], [0.36, 1.2, 0.1]);
      B.box(WOOD, [i * 2 * W, y0 + 0.9, q * (D + 0.18)], [1.1, 0.2, 0.3]); for (let k = 0; k < 5; k++) B.ball(['#e2543a', '#f2c43c', '#e88ab8'][k % 3], [i * 2 * W - 0.4 + k * 0.2, y0 + 1.07, q * (D + 0.2)], 0.11, [0, 0, 0], 1); } }
  B.box('#7a4b2a', [-w * 0.22, 1.9, d / 2 + 0.06], [1.3, 2.2, 0.18]).box(DARKW, [-w * 0.22, 3.05, d / 2 + 0.08], [1.6, 0.2, 0.22]).ball('#e4b93c', [-w * 0.22 + 0.42, 1.85, d / 2 + 0.18], 0.07).box('#8b8378', [-w * 0.22, 0.5, d / 2 + 0.6], [1.7, 0.6, 0.9]);
  dach(h + 0.85, w + 2, w * 0.72, d + 1.7, col);
  const cx = w * 0.27, cy = h + 0.9 + w * 0.6; B.box('#a1998d', [cx, cy, -d * 0.2], [0.8, 2.4, 0.8]).box('#8b8378', [cx, cy + 1.2, -d * 0.2], [1, 0.25, 1]);
  LAUB.at(...B.o, yaw); efeu((du, yy, o) => [w / 2 + 0.06 + o + (yy > 3.4 && stock > 1 ? 0.36 : 0), yy + 0.4, d * 0.22 + du], 1.571, h * 0.85, 1.3); efeu((du, yy, o) => [w * 0.42 + du * 0.6, yy + 0.4, -d / 2 - 0.06 - o - (yy > 3.4 && stock > 1 ? 0.36 : 0)], Math.PI, h * 0.6, 1.1);
  for (const [bx, bz] of [[-w * 0.44, d / 2 + 0.9], [w * 0.5, d / 2 + 0.8]]) { LAUB.add(laubKugel(18, 4), '#fff', [bx, 0.5, bz], [0.75, 0.75, 0.75], [0, R() * 6, 0], 0.1); for (let k = 0; k < 7; k++) B.ball(k % 2 ? '#f7a8c4' : '#fff3d6', [bx + Math.cos(k * 2.4) * 0.66, 0.5 + (k % 4) * 0.17, bz + Math.sin(k * 2.4) * 0.66], 0.08, [0, 0, 0], 1); }
  const [rx, rz] = B.world(cx, -d * 0.2); rauch.push([rx, B.o[1] + cy + 1.4, rz]);
  B.solidBox(0, 0, w / 2 + 0.15, d / 2 + 0.15, -1, h + 3);
}
function schild(scene, x, z, yaw, text) {
  const y = K.height(x, z); B.at(x, y, z, yaw).cyl(WOOD, [0, 0.8, 0], 0.09, 2, [0, 0, 0.03], { n: 7 }).box('#c08a52', [0, 1.45, 0.08], [2.1, 0.62, 0.1], [0, 0, 0.03]).ball('#6f9c3c', [0, 0.05, 0], [0.3, 0.12, 0.3], [0, 0, 0], 1); B.solidCyl(0, 0, 0.1, -1, 2);
  const c = document.createElement('canvas'); c.width = 512; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#c99558'; g.fillRect(0, 0, 512, 150); g.strokeStyle = '#a8743d'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 14 + i * 25); g.bezierCurveTo(150, 4 + i * 27, 330, 34 + i * 22, 512, 14 + i * 25); g.stroke(); }
  g.fillStyle = '#3a2212'; let s = 74; do g.font = `600 ${s -= 3}px "Grenze Gotisch", serif`; while (g.measureText(text).width > 470); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 78);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 0.54), new THREE.MeshLambertMaterial({ map: t })); m.position.set(x + Math.sin(yaw) * 0.14, y + 1.45, z + Math.cos(yaw) * 0.14); m.rotation.set(0, yaw, 0.03); scene.add(m);
}

// ---- Wasser im Brunnen ----
const KOPF = `uniform float uTime, uNight; varying vec2 u; varying vec3 q;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }`;
const VS = 'varying vec2 u; varying vec3 q; void main(){ u = uv; q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', NACHT = 'c *= mix(vec3(1.), vec3(.34,.44,.68), uNight);';
const spiegel = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNight: U.uNight, wo: { value: 1.45 } }, vertexShader: VS, fragmentShader: KOPF + `uniform float wo; void main(){ float r = length(q.xz), t = uTime; vec2 p = q.xz;
  vec3 c = mix(vec3(.10,.50,.62), vec3(.24,.70,.78), smoothstep(.4, 2.2, r)); float n = vn(p * 3. + t * .5) * .5 + vn(p * 5.5 - t * .8) * .5; c = mix(c, vec3(.45,.86,.90), smoothstep(.52, .60, n) * .6);
  float w = sin((abs(r - wo) * 15. - t * 7.) + n * 2.2); c = mix(c, vec3(.88,.98,1.), smoothstep(.62, .8, w) * exp(-abs(r - wo) * 1.9) * .85);
  float foam = smoothstep(.26, .02, abs(r - wo) + (n - .5) * .22); c = mix(c, vec3(1.), foam); c = mix(c, vec3(1.), step(.93, vn(p * 9. + vec2(t * .9, -t * .7))) * .6); ${NACHT} gl_FragColor = vec4(c, 1.); }` });
const still = spiegel.clone(); still.uniforms = { uTime: U.uTime, uNight: U.uNight, wo: { value: 0.12 } };
const vorhang = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uNight: U.uNight }, vertexShader: VS, fragmentShader: KOPF + `void main(){ float y = 1. - u.y, x = u.x, t = uTime; float a = vn(vec2(x * 46., y * 1.6 - t * 2.6)), b = vn(vec2(x * 90., y * 3.4 - t * 4.2)); float v = a * .65 + b * .35; float loch = smoothstep(.30 + y * .20, .36 + y * .20, v); vec3 c = mix(vec3(.38,.78,.86), vec3(.72,.94,.98), step(.5, v)); c = mix(c, vec3(1.), step(.64, v) + step(.93, y + v * .12)); ${NACHT} gl_FragColor = vec4(c, loch * mix(.62, .95, step(.5, v))); }` });
const WASSER = [];
const dreh = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 36);
function springbrunnen(x, z) {
  // Stufe, achteckiges Becken mit Feldern, Eckpfosten und Kugeln
  B.cyl('#a1998d', [x, 0.08, z], 3.3, 0.24, [0, 0.3927, 0], { n: 8, top: 0.96 }); B.cyl('#8b8378', [x, 0.3, z], 2.75, 0.5, [0, 0.3927, 0], { n: 8, top: 1 });
  for (let i = 0; i < 8; i++) { const a = i * 0.7854, c = Math.cos(a), s = Math.sin(a), e = a + 0.3927; B.box('#b7ae9f', [x + c * 2.42, 0.58, z + s * 2.42], [0.3, 0.8, 2.0], [0, -a, 0], 0.03).box('#968e84', [x + c * 2.56, 0.55, z + s * 2.56], [0.08, 0.42, 1.35], [0, -a, 0]).box('#c9bfae', [x + c * 2.44, 1.0, z + s * 2.44], [0.52, 0.16, 2.16], [0, -a, 0], 0.03).ball('#d3a640', [x + c * 2.62, 0.56, z + s * 2.62], [0.06, 0.13, 0.13], [0, -a, 0]);
    B.box('#c2b8a6', [x + Math.cos(e) * 2.66, 0.6, z + Math.sin(e) * 2.66], [0.42, 1.05, 0.42], [0, -e, 0]).ball('#c9bfae', [x + Math.cos(e) * 2.66, 1.27, z + Math.sin(e) * 2.66], 0.19); B.solidBox(x + c * 2.42, z + s * 2.42, 0.28, 1.1, -1, 1.08, -a); }
  // Saeule mit zwei Schalen, obenauf ein goldener Falke
  B.cyl('#a1998d', [x, 0.75, z], 0.62, 0.5, [0, 0, 0], { n: 12, top: 0.8 }); B.add(dreh([[0.5, 0], [0.34, 0.12], [0.24, 0.5], [0.3, 0.85], [0.2, 0.95], [0, 0.96]]), '#c2b8a6', [x, 0.95, z]); B.add(dreh([[0, 0], [0.3, 0], [0.85, 0.16], [1.3, 0.44], [1.36, 0.5], [1.3, 0.54], [1.2, 0.46], [0, 0.4]]), '#c9bfae', [x, 1.75, z], [1, 1, 1], [0, 0, 0], 0.02);
  B.add(dreh([[0.32, 0], [0.18, 0.12], [0.13, 0.5], [0.2, 0.72], [0, 0.74]]), '#c2b8a6', [x, 2.2, z]); B.add(dreh([[0, 0], [0.18, 0], [0.5, 0.12], [0.74, 0.3], [0.78, 0.35], [0.72, 0.37], [0, 0.29]]), '#c9bfae', [x, 2.85, z], [1, 1, 1], [0, 0, 0], 0.02); for (let i = 0; i < 12; i++) B.ball('#d3a640', [x + Math.cos(i * 0.5236) * 1.3, 2.17, z + Math.sin(i * 0.5236) * 1.3], 0.065, [0, 0, 0], 1);
  B.cyl('#b7ae9f', [x, 3.25, z], 0.16, 0.4).ball('#e4b93c', [x, 3.75, z], [0.19, 0.3, 0.2]).ball('#e4b93c', [x, 4.12, z + 0.05], 0.15).cone('#c98f22', [x, 4.1, z + 0.24], 0.05, 0.15, [1.7, 0, 0], 6); for (const s of [-1, 1]) B.ball('#d3a52e', [x + s * 0.34, 3.92, z - 0.05], [0.34, 0.12, 0.1], [0, 0, s * 0.85]).ball('#e4b93c', [x + s * 0.44, 3.78, z - 0.07], [0.3, 0.09, 0.08], [0, 0, s * 0.6]);
  for (let i = 0; i < 10; i++) B.cyl('#f0c94a', [x + Math.cos(i * 2.4) * (0.9 + i * 0.1), 0.6, z + Math.sin(i * 2.4) * (0.9 + i * 0.1)], 0.06, 0.02, [0.1, 0, 0], { n: 8, top: 1 });
  B.solidCyl(x, z, 2.4, -1, 0.66).solidCyl(x, z, 0.6, 0, 3.4).solidCyl(x, z, 1.3, 2.0, 2.3);
  const [wx, wz] = B.world(x, z), y = B.o[1]; brunnen.push([wx, y, wz]);
  WASSER.push([new THREE.CircleGeometry(2.42, 40).rotateX(-1.5708), spiegel, wx, y + 0.76, wz], [new THREE.CircleGeometry(1.24, 32).rotateX(-1.5708), still, wx, y + 2.24, wz], [new THREE.CircleGeometry(0.72, 24).rotateX(-1.5708), still, wx, y + 3.18, wz]);
  const fall = (r0, y0, y1, w) => dreh([0, 0.12, 0.3, 0.5, 0.75, 1].reverse().map(t => [r0 + w * Math.sqrt(t), y0 - (y0 - y1) * t])); WASSER.push([fall(1.33, 2.29, 0.76, 0.16), vorhang, wx, y, wz], [fall(0.76, 3.21, 2.24, 0.12), vorhang, wx, y, wz]);
}
function ziehbrunnen(x, z) {
  for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) { const a = (i + (j % 2) * 0.5) * 0.4488; B.box(pick(STONE), [x + Math.cos(a) * 1.42, 0.12 + j * 0.24, z + Math.sin(a) * 1.42], [0.4, 0.225, 0.6], [0, -a, 0]); } for (let i = 0; i < 12; i++) { const a = i * 0.5236; B.box(pick(['#c2b8a6', '#b7ae9f']), [x + Math.cos(a) * 1.42, 1.06, z + Math.sin(a) * 1.42], [0.56, 0.16, 0.74], [0, -a, 0]); } B.cyl('#5d574f', [x, 0.4, z], 1.24, 1, [0, 0, 0], { n: 20, top: 1 });
  for (const s of [-1, 1]) B.box(DARKW, [x + s * 1.42, 2.05, z], [0.2, 2.1, 0.22]).box(DARKW, [x + s * 1.2, 2.9, z], [0.14, 0.8, 0.14], [0, 0, s * 0.8]); B.cyl(WOOD, [x, 2.55, z], 0.15, 2.9, [0, 0, 1.571], { n: 10, top: 1 }).cyl(DARKW, [x + 1.68, 2.4, z], 0.04, 0.4, [0, 0, 0], { n: 5, top: 1 }).cyl(DARKW, [x + 1.82, 2.22, z], 0.045, 0.3, [0, 0, 1.571], { n: 5, top: 1 }); for (let i = 0; i < 6; i++) B.cyl('#d9bd84', [x - 0.25 + i * 0.1, 2.55, z], 0.19, 0.08, [0, 0, 1.571], { n: 10, top: 1 });
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) B.box(pick([ROOF, '#a33c29', '#c4523a']), [x + (i - 3) * 0.56 + (j % 2) * 0.12, 3.95 - j * 0.27, z + s * (0.2 + j * 0.38)], [0.54, 0.08, 0.52], [s * 0.62, 0, 0], 0.1); B.cyl(DARKW, [x, 4.08, z], 0.09, 4.2, [0, 0, 1.571], { n: 6, top: 1 });
  LAUB.at(...B.o, B.yaw); efeu((du, yy, o) => { const a = 2.2 + du * 0.7; return [x + Math.cos(a) * (1.62 + o), yy, z + Math.sin(a) * (1.62 + o)]; }, -2.2 + 1.571, 0.95, 1); B.solidCyl(x, z, 1.68, -1, 1.14);
  const [wx, wz] = B.world(x, z), y = B.o[1]; WASSER.push([new THREE.CircleGeometry(1.26, 28).rotateX(-1.5708), still, wx, y + 0.86, wz]);
  const E = new Bau(R); E.cyl('#d9bd84', [0, -0.35, 0], 0.025, 0.7, [0, 0, 0], { n: 5, top: 1 }).cyl('#9a6638', [0, -0.98, 0], 0.27, 0.44, [3.1416, 0, 0], { n: 12, top: 0.82 }).cyl('#55504b', [0, -0.86, 0], 0.28, 0.06, [0, 0, 0], { n: 12, top: 1 }).cyl('#55504b', [0, -1.1, 0], 0.25, 0.06, [0, 0, 0], { n: 12, top: 1 }).cyl('#4fb3c4', [0, -0.75, 0], 0.23, 0.02, [0, 0, 0], { n: 12, top: 1 }); for (const s of [-1, 1]) E.cyl('#55504b', [s * 0.13, -0.7, 0], 0.018, 0.33, [0, 0, s * 0.85], { n: 4, top: 1 }); schwingend.push([E, wx, y + 2.45, wz, 0.13]);
}

// ---- Die Burg: 56 x 46 Meter, Hoefe und verwinkelte Gaenge ----
function burg() {
  const Y = 32; for (const b of [B, GLOW, FLAG, TUCH]) b.at(0, Y, -85, 0);
  const X = 28, Z = 23, H = 9;
  // Pflaster in den Gaengen und Hoefen
  for (let j = 0; j < 44; j++) for (let i = 0; i < 40; i++) { const x = (i + 0.5 + (j % 2) * 0.5) * 1.36 - 27.4, z = j - 21.5; if (x > 27 || R() < 0.07 || (x > -8 && x < 3 && z > -8 && z < 7 && R() < 0.7)) continue; B.box(pick(['#b3a78f', '#a99d85', '#bcb097', '#a19680']), [x, -0.038, z], [1.27 - R() * 0.1, 0.1, 0.91 - R() * 0.07], [0, (R() - 0.5) * 0.05, 0], 0.05); }
  K.addDeck({ a: [0, -107, Y + 0.012], b: [0, -62.5, Y + 0.012], w: 27.5 });
  // Aussenmauern, Tor nach Sueden
  mauer(-X, -Z, X, -Z, H, { t: 1, y0: 8 }); mauer(-X, -Z, -X, Z, H, { t: 1, y0: 8 }); mauer(X, -Z, X, Z, H, { t: 1, y0: 8 }); mauer(-X, Z, -6.5, Z, H, { t: 1, y0: 5 }); mauer(6.5, Z, X, Z, H, { t: 1, y0: 5 });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) turm(x * (X + 2.2), z * (Z + 2.2), 3.6, 14, { dach: x * z > 0 ? BLUE : ROOF, y: 0 });
  turm(-5.6, Z + 0.4, 2.5, 12.5, { dach: BLUE }); turm(5.6, Z + 0.4, 2.5, 12.5, { dach: BLUE });
  B.box('#a1998d', [0, 7.6, Z], [8, 4, 2.4]); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; B.box(pick(STONE), [Math.cos(a) * 3.15, 4 + Math.sin(a) * 1.75, Z], [1.1, 0.75, 2.7], [0, 0, a]); }
  for (let i = 0; i < 4; i++) B.box(pick(STONE), [i * 2 - 3, 10, Z], [1.1, 0.9, 2.4]);
  B.solidBox(0, Z, 4, 1.2, 5.4, 10); for (let i = 0; i < 7; i++) B.cone('#4a4743', [i * 0.9 - 2.7, 5, Z], 0.1, 0.8, [3.1416, 0, 0], 5).box('#4a4743', [i * 0.9 - 2.7, 5.8, Z], [0.13, 1.2, 0.13]);
  banner(-5.6, 8, Z + 3.1, 0, '#c23b2a'); banner(5.6, 8, Z + 3.1, 0, '#c23b2a'); fackel(-3.2, 2.4, Z + 1.7); fackel(3.2, 2.4, Z + 1.7);
  // Innere Mauern: Vorhof | drei Schlangengaenge | Kreuzgarten | Thronsaal | Turmhof
  const h = 5.2, o = { t: 0.55, zinnen: true };
  mauer(-21.7, 8, 8, 8, h, o); mauer(14, 8, X, 8, h, o);
  mauer(-21.7, 8, -21.7, -3, h, o); mauer(-15.4, -9, -15.4, 2, h, o); mauer(-9, 8, -9, -3, h, o);
  mauer(-X, -9, -3, -9, h, o); mauer(2, -9, 4, -9, h, o); mauer(4, 8, 4, -13, h, o); mauer(4, -18, 4, -Z, h, o);
  // Holzbalken und Bogen ueber den Gaengen, Fackeln, Wimpel
  for (const [x, zs] of [[-24.9, [5, 0, -5]], [-18.5, [4, -1, -6]], [-12.2, [5, 0, -5]]]) for (const z of zs) { B.box(DARKW, [x, h + 0.2, z], [6.6, 0.4, 0.4]); for (const s of [-1, 1]) B.box(DARKW, [x + s * 2.5, h - 0.5, z], [0.24, 1.7, 0.24], [0, 0, -s * 0.8]); }
  for (const [x, z] of [[-22.4, 3], [-26.8, -4], [-21, -1], [-16.1, -5], [-14.7, 0], [-9.7, 4], [-8.3, -1], [3.3, 3], [-26.8, -14], [-14, -9.7], [-5, -21.8], [-20, -21.8], [4.7, -5], [26.8, 0], [10, 8.7], [-12, 8.7], [-25, 21.8], [20, 21.8]]) fackel(x, 2.3, z);
  for (const [x, z, y] of [[-17, 8.65, 3.4], [-4, 8.65, 3.4], [22, 8.65, 3.4]]) banner(x, y, z, 0, '#39568c');
  // Tore zwischen den Hoefen
  for (const [x, z, yaw, w] of [[11, 8, 0, 6], [-24.8, 8, 0, 6.2], [-0.5, -9, 0, 5], [4, -15.5, 1.571, 5]]) { const c = Math.cos(yaw), s = Math.sin(yaw); B.box('#b7ae9f', [x, h + 0.1, z], [w + 0.6, 0.9, 1.5], [0, yaw, 0]); for (const q of [-1, 1]) B.box(pick(STONE), [x + c * q * (w / 2 - 0.35), h - 0.75, z - s * q * (w / 2 - 0.35)], [0.7, 1.1, 1.3], [0, yaw, q * 0.6]); }
  // Vorhof: Brunnen, Marktstaende, Stroh
  ziehbrunnen(-9, 15);
  for (const [x, z, c1] of [[14, 13.5, '#c23b2a'], [20, 13.5, '#39568c'], [-18, 13.5, '#3d7a4a']]) { for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(WOOD, [x + a * 1.6, 1.4, z + b * 1.1], [0.14, 2.8, 0.14]); B.box('#b07c47', [x, 0.9, z], [3.2, 0.2, 1.6]).box(WOOD, [x, 0.4, z], [3, 0.8, 1.4]); for (let i = 0; i < 6; i++) B.box(i % 2 ? '#f4ead2' : c1, [x - 1.5 + i * 0.6, 2.95, z], [0.6, 0.09, 2.9], [0.22, 0, 0], 0.02); for (let i = 0; i < 12; i++) B.ball(['#d8432e', '#e9b23a', '#7fae45'][i % 3], [x - 1.2 + (i % 6) * 0.48, 1.12, z - 0.3 + Math.floor(i / 6) * 0.55], 0.16, [0, 0, 0], 1); B.solidBox(x, z, 1.6, 0.8, 0, 1); }
  heu(24.5, 11, 0.4); heu(23.2, 12.8, 1.2); fass(-24, 18); fass(-22.9, 18.6, 0.8); fass(-24.3, 19.4, 0.9); kiste(8, 19.5, 1.1, 0.3); kiste(9.4, 19.9, 0.8, 0.8);
  // Kreuzgarten mit Springbrunnen
  springbrunnen(-2.5, 0);
  for (const [x, z] of [[-6.7, 5.7], [1.8, 5.7], [-6.7, -6.6], [1.8, -6.6]]) { B.box('#7d5230', [x, 0.25, z], [1.8, 0.5, 1.8]); LAUB.at(0, Y, -85, 0).add(laubKugel(40, 9, { gross: 0.42, flach: 1 }), '#fff', [x, 1.25, z], [0.95, 1, 0.95], [0, x, 0], 0.05); for (let i = 0; i < 8; i++) B.ball('#e86a86', [x + Math.cos(i * 2.4) * 0.92, 0.95 + (i % 4) * 0.2, z + Math.sin(i * 2.4) * 0.92], 0.1, [0, 0, 0], 1); B.solidBox(x, z, 0.9, 0.9, -1, 1.6); }
  // Thronsaal: Teppich, Saeulen, Thron
  B.box('#a92c2c', [-9, -0.022, -16], [30, 0.08, 3.2], [0, 0, 0], 0).box('#e4b93c', [-9, -0.018, -14.5], [30, 0.08, 0.2]).box('#e4b93c', [-9, -0.018, -17.5], [30, 0.08, 0.2]);
  for (let i = 0; i < 5; i++) for (const z of [-12.2, -19.8]) { const x = -21 + i * 5.4; B.cyl('#c2b8a6', [x, 3, z], 0.55, 6, [0, 0, 0], { n: 12, top: 0.9 }).box('#a1998d', [x, 0.25, z], [1.5, 0.5, 1.5]).box('#a1998d', [x, 6, z], [1.5, 0.5, 1.5]); B.solidCyl(x, z, 0.75, -1, 6.2); }
  for (let i = 0; i < 5; i++) B.box(DARKW, [-21 + i * 5.4, 6.45, -16], [0.45, 0.45, 9.6]);
  B.box('#968e84', [-25.6, 0.2, -16], [2.8, 0.45, 5]).box('#7a4b2a', [-26, 1.1, -16], [1.3, 1.4, 1.6]).box('#7a4b2a', [-26.6, 2.4, -16], [0.3, 3, 1.6]).box('#a92c2c', [-26.4, 2.3, -16], [0.1, 2.2, 1.1]).ball('#e4b93c', [-26.6, 4, -16.7], 0.2).ball('#e4b93c', [-26.6, 4, -15.3], 0.2); B.solidBox(-25.6, -16, 1.4, 2.5, -1, 0.42); B.solidBox(-26.2, -16, 0.7, 0.8, 0, 3.8);
  banner(-14, 6.6, -21.9, 0, '#c23b2a'); banner(-6, 6.6, -21.9, 0, '#39568c');
  // Bergfried mit umlaufender Rampe bis zur Aussichtsplattform
  const kx = 17, kz = -9, kh = 20, q = 5, e = 6.1;
  for (const [a, b, c, d] of [[-q, -q, q, -q], [q, -q, q, q], [q, q, -q, q], [-q, q, -q, -q]]) mauer(kx + a, kz + b, kx + c, kz + d, kh - 0.02, { t: 0.05, zinnen: false });
  B.box('#a1998d', [kx, kh / 2 - 0.55, kz], [q * 2, kh + 0.9, q * 2], [0, 0, 0], 0); B.solidBox(kx, kz, q, q, -1, kh - 0.05);
  const cs = [[-e, e], [e, e], [e, -e], [-e, -e]]; for (let i = 0; i < 8; i++) { const a = cs[i % 4], b = cs[(i + 1) % 4]; steg([kx + a[0], kz + a[1], i * kh / 8], [kx + b[0], kz + b[1], (i + 1) * kh / 8], 0.95, { gelaender: true, pfosten: i < 4 }); K.addDeck({ x: kx + b[0], z: kz + b[1] - 85, r: 1.25, y: Y + (i + 1) * kh / 8 }); B.box('#96643a', [kx + b[0], (i + 1) * kh / 8 - 0.06, kz + b[1]], [2.1, 0.12, 2.1]); }
  K.addDeck({ a: [kx, kz - q - 85, Y + kh], b: [kx, kz + q - 85, Y + kh], w: q }); B.box('#b7ae9f', [kx, kh - 0.03, kz], [q * 2 + 0.3, 0.06, q * 2 + 0.3]); K.addDeck({ a: [kx - e, kz + e - 85, Y + kh], b: [kx - q + 1, kz + q - 86, Y + kh], w: 1 }); B.box('#96643a', [kx - q - 0.3, kh - 0.07, kz + q + 0.3], [2.4, 0.12, 1.8], [0, 0.785, 0]);
  for (let i = 0; i < 24; i++) { const s = Math.floor(i / 6), t = (i % 6) / 5 * 2 - 1, p = [[t, -1], [1, t], [-t, 1], [-1, -t]][s]; if (p[0] < -0.5 && p[1] > 0.5) continue; B.box(pick(STONE), [kx + p[0] * (q - 0.25), kh + 0.3, kz + p[1] * (q - 0.25)], [0.95, i % 2 ? 0.55 : 0.95, 0.95]); B.solidBox(kx + p[0] * (q - 0.25), kz + p[1] * (q - 0.25), 0.5, 0.5, kh, kh + 0.6); }
  B.cyl(DARKW, [kx, kh + 3, kz], 0.12, 6, [0, 0, 0], { n: 6 }); fahne(kx, kh + 5, kz, '#e4b93c', 4.2, 2.1); B.solidCyl(kx, kz, 0.15, kh, kh + 5);
  for (const [a, b, yaw] of [[0, q, 0], [q, 0, 1.571], [0, -q, 0], [-q, 0, 1.571]]) for (const yy of [6.4, 11.6, 16.4]) GLOW.box('#fff', [kx + a * 1.02, yy, kz + b * 1.02], [0.7, 1.4, 0.14], [0, yaw, 0], 0);
  // Wehrgang auf den Mauern
  const w = 6.6, a = 26, b = 21; steg([4.5, b, 0], [a, b, w], 0.95, { gelaender: true });
  for (const [p, r2] of [[[a, b], [a, -b]], [[a, -b], [-a, -b]], [[-a, -b], [-a, b]], [[-a, b], [-9, b]]]) { const n = 4; for (let i = 0; i < n; i++) steg([K.lerp(p[0], r2[0], i / n), K.lerp(p[1], r2[1], i / n), w], [K.lerp(p[0], r2[0], (i + 1) / n), K.lerp(p[1], r2[1], (i + 1) / n), w], 0.95); }
  for (const [x, z] of [[a, b], [a, -b], [-a, -b], [-a, b]]) { K.addDeck({ x, z: z - 85, r: 1.4, y: Y + w }); B.box('#96643a', [x, w - 0.06, z], [2, 0.12, 2]); }
}

// ---- Baumwipfelpfad: Wendelsteg um die Riesentanne, Plattformen, Haengebruecken ----
function wipfel() {
  const T = [[-16, 46], [-34, 47], [-52, 50]], y0 = K.height(-16, 46), top = [y0 + 14, y0 + 15.5, y0 + 17.5]; B.at(0, 0, 0);
  const n = 30, r = 3.7, P = i => { const a = 1.9 + i * 0.42, y = i === 0 ? K.height(-16 + Math.cos(a) * r, 46 + Math.sin(a) * r) : K.lerp(y0 + 0.2, top[0], i / n); return [-16 + Math.cos(a) * r, 46 + Math.sin(a) * r, y]; };
  for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); steg(a, b, 0.95, { gelaender: false, pfosten: i < 6, boden: y0 - 1 }); K.addDeck({ x: b[0], z: b[1], r: 1, y: b[2] }); B.cyl(DARKW, [(b[0] - 16) / 2, b[2] - 0.7, (b[1] + 46) / 2], 0.08, 3.4, [0, -(1.9 + (i + 1) * 0.42), 1.2], { n: 5, top: 1 }); }
  T.forEach(([x, z], k) => { const y = top[k], R0 = k === 2 ? 4.6 : 3.4; K.addDeck({ x, z, r: R0, y }); for (let i = 0; i < 26; i++) { const o = (i + 0.5) / 26 * 2 - 1, l = Math.sqrt(1 - o * o) * R0 * 2; B.box(i % 3 ? '#a87342' : '#96643a', [x + o * R0, y - 0.07, z], [R0 / 13 * 0.94, 0.12, l]); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785; B.cyl(DARKW, [x + Math.cos(a) * R0 * 0.55, y - 1.3, z + Math.sin(a) * R0 * 0.55], 0.12, 3.2, [0, -a, -0.85], { n: 6, top: 1 }); }
    lampen.push([x + 1.9, y + 1.9, z + 1.2]); B.cyl(DARKW, [x + 1.9, y + 1.2, z + 1.2], 0.06, 2.4, [0, 0, 0], { n: 5 }); });
  for (let k = 0; k < 2; k++) { const [ax, az] = T[k], [bx, bz] = T[k + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, s0 = 3, s1 = L - (k ? 4.2 : 3), N = 10; const Q = i => { const t = i / N, d = K.lerp(s0, s1, t); return [ax + ux * d, az + uz * d, K.lerp(top[k], top[k + 1], t) - Math.sin(t * Math.PI) * 0.75]; }; for (let i = 0; i < N; i++) steg(Q(i), Q(i + 1), 0.8, { gelaender: true, pfosten: false }); }
  // Baumhaus auf der letzten Plattform
  const y = top[2]; B.at(-54.3, y, 48.2, 0.7); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(DARKW, [a * 1.1, 1, b * 1.1], [0.16, 2, 0.16]); B.box('#a87342', [0, 1, -1.1], [2.2, 2, 0.1]).box('#a87342', [-1.1, 0.5, 0], [0.1, 1, 2.2]); dach(2, 3.2, 1.3, 3, '#5d8a34'); B.solidBox(0, -1.1, 1.1, 0.1, 0, 2).solidBox(-1.1, 0, 0.1, 1.1, 0, 1);
}

function dorf() {
  haus(71, 37, 0.5, 6.5, 8, ROOF); haus(83, 34.5, -0.3, 7, 8, BLUE); haus(89, 45, -1.57, 7, 9, ROOF, 3); haus(82, 55, 3.3, 6.5, 8, '#8a5a34'); haus(70, 53, 2.4, 6, 7, ROOF);
  B.at(78, K.height(78, 44), 44); ziehbrunnen(0, 0);
  fass(4, -4); fass(4.9, -4.6, 0.8); kiste(-5, 3, 1.1, 0.5); heu(6, 5, 0.7); fackel(-3, 1.6, -5); fackel(5, 1.6, 2);
  // Heuwagen
  { class Gross extends Bau {} void Gross; const g = new Bau(R), h = new Bau(R), [x, z] = [70, 45], y = K.height(x, z); leiterwagen(g, h); g.solidBox; const kopie = (von, nach) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(von.pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(von.nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(von.uv, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(von.col, 3)); nach.at(x, y, z, 0.4).add(q, '#fff', [0, 0, 0], [1.35, 1.35, 1.35], [0, 0, 0], 0); }; kopie(g, B); kopie(h, HE); B.solidBox(0, 0, 1.75, 1.05, 0, 2.4); }
  // Zaun
  for (let i = 0; i < 26; i++) { const a = -0.5 + i * 0.12, x = 78 + Math.cos(a) * 19, z = 46 + Math.sin(a) * 17, y = K.height(x, z); B.at(x, y, z, -a).cyl(WOOD, [0, 0.4, 0], 0.09, 1.3, [0, 0, 0], { n: 6 }); for (const h of [0.45, 0.85]) B.box('#a87342', [0, h, 1.1], [0.07, 0.13, 2.4]); }
}

function muehle(scene) {
  const x = -64, z = -44, y = K.height(x, z); for (const b of [B, GLOW]) b.at(x, y, z, 0.3);
  B.cyl('#a1998d', [0, 1.2, 0], 3.8, 3.4, [0, 0, 0], { n: 16, top: 0.92 }); for (let i = 0; i < 34; i++) { const a = R() * 6.28; B.box(pick(STONE), [Math.cos(a) * 3.62, 0.3 + R() * 2.3, Math.sin(a) * 3.62], [0.16, 0.36, 0.8], [0, -a, 0]); }
  B.cyl('#f3e4c3', [0, 6.4, 0], 3.3, 7.4, [0, 0, 0], { n: 12, top: 0.76, v: 0.01 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; B.box(DARKW, [Math.cos(a) * 2.93, 6.4, Math.sin(a) * 2.93], [0.2, 7.5, 0.22], [0, -a, 0.107]); } B.cyl(DARKW, [0, 6.4, 0], 2.97, 0.25, [0, 0, 0], { n: 12, top: 1 });
  B.cyl(DARKW, [0, 10.1, 0], 2.8, 0.35, [0, 0, 0], { n: 12, top: 1 }); for (let k = 0; k < 3; k++) B.cone(k % 2 ? '#a33c29' : ROOF, [0, 11.4 + k * 0.7, 0], 3 - k * 0.7, 2.4, [0, k, 0], 12, 0.02);
  B.box('#7a4b2a', [0, 1.4, 3.6], [1.4, 2.4, 0.3]).cyl(DARKW, [0, 9.4, 3.2], 0.28, 2.6, [1.571, 0, 0], { n: 8, top: 1 }); GLOW.box('#fff', [0, 6.6, 2.95], [0.8, 1.1, 0.2], [0, 0, 0], 0); B.solidCyl(0, 0, 3.8, -2, 11);
  fass(4.6, 1.5); fass(4.9, 2.6, 0.8); for (let i = 0; i < 5; i++) B.ball('#e8d6ae', [-4.4 + (i % 2) * 0.6, 0.35 + Math.floor(i / 3) * 0.5, 1 + (i % 3) * 0.6], [0.4, 0.33, 0.5], [0, i, 0], 1);
  const W = new Bau(R); W.ball(DARKW, [0, 0, 0], 0.45); for (let i = 0; i < 4; i++) { const a = i * 1.571, c = Math.cos(a), s = Math.sin(a), p = (r, o, z0) => [c * r - s * o, s * r + c * o, z0]; W.box(DARKW, p(3.7, 0, 0), [7.4, 0.22, 0.2], [0, 0, a]); W.box('#f6ecd2', p(4.3, 0.75, 0.03), [5.6, 1.4, 0.05], [0.12, 0, a], 0.02); for (let k = 0; k < 7; k++) W.box(WOOD, p(1.6 + k * 0.92, 0.72, 0.08), [0.08, 1.5, 0.08], [0, 0, a]); W.box(WOOD, p(4.3, 1.45, 0.08), [5.6, 0.08, 0.08], [0, 0, a]); }
  const m = W.mesh(toon()); const [wx, wz] = B.world(0, 4.5); m.position.set(wx, y + 9.4, wz); m.rotation.order = 'YXZ'; m.rotation.y = 0.3; scene.add(m); drehend.push(m);
}

function lager() {
  const x = -66, z = 82, y = K.height(x, z); B.at(x, y, z);
  for (let i = 0; i < 10; i++) { const a = i * 0.628; B.ball(pick(STONE), [Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95], [0.27, 0.22, 0.27], [0, i, 0], 1); } for (let i = 0; i < 5; i++) B.cyl(DARKW, [Math.cos(i * 1.257) * 0.3, 0.35, Math.sin(i * 1.257) * 0.3], 0.1, 1.2, [0, -i * 1.257, 0.75], { n: 6 }); B.solidCyl(0, 0, 0.95, -1, 0.3); feuer.push([x, y + 0.6, z, 1.25]);
  for (const s of [-1, 1]) B.cyl(DARKW, [s * 1.3, 0.9, 0], 0.07, 2, [0, 0, 0], { n: 5 }); B.cyl(DARKW, [0, 1.85, 0], 0.05, 2.8, [0, 0, 1.571], { n: 5, top: 1 }); rauch.push([x, y + 2.3, z]); { const E = new Bau(R); E.cyl('#55504b', [0, -0.2, 0], 0.016, 0.4, [0, 0, 0], { n: 4, top: 1 }).ball('#3b3a3c', [0, -0.68, 0], [0.38, 0.32, 0.38]).cyl('#4a484a', [0, -0.45, 0], 0.32, 0.08, [0, 0, 0], { n: 14, top: 1 }).cyl('#c9793a', [0, -0.405, 0], 0.27, 0.02, [0, 0, 0], { n: 14, top: 1 }); for (const s of [-1, 1]) E.cyl('#55504b', [s * 0.15, -0.4, 0], 0.016, 0.42, [0, 0, s * 0.8], { n: 4, top: 1 }); schwingend.push([E, x, y + 1.85, z, 0.09]); }
  for (let i = 0; i < 26; i++) GLUT.at(x, y, z).ball('#ffffff', [Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.75, 0.05 + R() * 0.07, Math.sin(i * 2.4) * Math.sqrt(i / 26) * 0.75], [0.09 + R() * 0.05, 0.07, 0.09], [0, i, 0], 1);
  for (const [a, c1] of [[0.9, '#c23b2a'], [2.4, '#39568c'], [3.9, '#d9a03a']]) { const tx = x + Math.cos(a) * 6, tz = z + Math.sin(a) * 6; B.at(tx, K.height(tx, tz), tz, 0); for (let i = 0; i < 10; i++) { const g = new THREE.ConeGeometry(2.3, 3.2, 1, 1, true, i * 0.6283, 0.6283); B.add(g, i % 2 ? '#f4ead2' : c1, [0, 1.55, 0], [1, 1, 1], [0, 0, 0], 0.02); } B.ball('#e4b93c', [0, 3.2, 0], 0.14); B.solidCyl(0, 0, 1.6, -1, 2.4); }
  B.at(x, y, z); for (const a of [0, 1.7, 5.2]) B.cyl('#8a5a34', [Math.cos(a) * 2.6, 0.25, Math.sin(a) * 2.6], 0.3, 1.9, [0, -a + 1.571, 1.571], { n: 9, top: 1 }).solidBox(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0.95, 0.3, -1, 0.55, -a + 1.571); fass(3.4, -2.2); kiste(-3.6, -1.8, 0.9, 0.4);
}

function ruinen() {
  const x = 72, z = -28; B.at(x, K.height(x, z), z); for (let i = 0; i < 9; i++) { const a = i * 0.698, h = 3.4 + (i % 3) * 0.5; B.box(pick(['#8f9590', '#a2a8a1']), [Math.cos(a) * 6, h / 2 - 0.3, Math.sin(a) * 6], [0.9, h, 1.7], [0, -a, (R() - 0.5) * 0.12]).ball('#6f9c3c', [Math.cos(a) * 6, h - 0.3, Math.sin(a) * 6], [0.55, 0.14, 0.95], [0, -a, 0], 1); B.solidBox(Math.cos(a) * 6, Math.sin(a) * 6, 0.45, 0.85, -1, h - 0.3, -a); if (i % 3 === 0) { const b = a + 0.349; B.box('#a2a8a1', [Math.cos(b) * 5.75, 3.55, Math.sin(b) * 5.75], [1, 0.6, 5], [0, -b, 0]); } }
  B.box('#8f9590', [0, 0.45, 0], [2.6, 0.9, 1.5], [0, 0.4, 0]).ball('#6f9c3c', [0.5, 0.9, 0], [0.8, 0.1, 0.5], [0, 0, 0], 1); B.solidBox(0, 0, 1.3, 0.75, -1, 0.9, 0.4);
  B.at(72, K.height(72, -70), -70, 0.4); const o = { zinnen: false, y0: 2 }; mauer(-6, -5, 2, -5, 5.5, o); mauer(2, -5, 6, -5, 2.4, o); mauer(-6, -5, -6, 1, 4, o); mauer(-6, 1, -6, 5, 1.4, o); mauer(6, -1, 6, 5, 1.8, o); turm(6, -5, 1.7, 5, { zinnen: true }); for (let i = 0; i < 16; i++) B.box(pick(STONE), [(R() - 0.5) * 11, 0.12, (R() - 0.5) * 9], [0.8, 0.5, 0.6], [R(), R() * 3, R()]);
}

function bruecke() {
  const { z, half, w } = K.BRIDGE; B.at(0, 0, 0); const n = 44; for (let i = 0; i < n; i++) { const t0 = z - half + i / n * half * 2, zz = t0 + half / n, y = K.bridgeY(zz), p = Math.atan2(K.bridgeY(t0) - K.bridgeY(t0 + half * 2 / n), half * 2 / n); B.box(i % 3 ? '#a87342' : '#96643a', [0, y - 0.06, zz], [w * 2 + 0.2, 0.12, half * 2 / n * 0.94], [p, 0, 0], 0.1);
    for (const s of [-1, 1]) { B.box(DARKW, [s * w, y - 0.22, zz], [0.2, 0.26, half * 2 / n * 1.05], [p, 0, 0]).cyl('#c9a873', [s * w, y + 0.85, zz], 0.05, half * 2 / n * 1.1, [p + 1.571, 0, 0], { n: 5, top: 1 }); if (i % 6 === 2) { B.cyl(WOOD, [s * w, y + 0.45, zz], 0.09, 1.1, [0, 0, 0], { n: 7, top: 1 }).ball('#c08a52', [s * w, y + 1.05, zz], 0.13); } } }
  for (const q of [-3, 3]) for (const s of [-1, 1]) B.cyl(DARKW, [s * w * 0.9, -0.4, z + q], 0.2, 4, [0, 0, s * 0.06], { n: 8, top: 1 });
}

export function buildings(scene) {
  burg(); wipfel(); dorf(); muehle(scene); lager(); ruinen(); bruecke();
  K.LICHTUNGEN.forEach((l, i) => { if (!i) return; /* dort steht die Minigolfbahn mit eigenem Schild */ const dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], L = Math.hypot(dx, dz), x = l.a[0] - dz / L * 4.5 - dx / L * 5, z = l.a[1] + dx / L * 4.5 - dz / L * 5; schild(scene, x, z, Math.atan2(-dx, -dz), `${i + 1}. ${l.name}`); });
  schild(scene, 2.6, 57, 0, 'Zur Burg'); schild(scene, 2.4, 27, 0, 'Bachbrücke'); schild(scene, -10.5, 41, 0, 'Wipfelpfad');
  const bau = B.mesh(toon({ side: THREE.DoubleSide })); bau.name = 'bau'; scene.add(bau);
  scene.add(HE.mesh(heuMaterial()));
  scene.add(TUCH.mesh(toon({ side: THREE.DoubleSide }, { vert: 'float tw = 1. - uv.y; float tp = uTime * 1.7 + position.x * 1.9; transformed.z += (.10 + sin(tp - tw * 4.) * .13 + sin(uTime * 3.1 + position.x * 4. - tw * 7.) * .05) * tw; transformed.x += sin(tp * .7) * .06 * tw;' })));
  const laubVert = { vert: 'float lb = step(.02, uv.x); float lw = uTime * 2.2 + position.x * 2.1 + position.z * 1.7 + position.y * 1.3; float boe = .5 + .5 * sin(uTime * .5 + position.x * .12); transformed += normal * lb * (sin(lw) * .035 + .03) * (.4 + boe) + vec3(0., sin(lw * 1.3) * .025, 0.) * lb;' };
  const laub = LAUB.mesh(toon({ side: THREE.DoubleSide, map: laubBild(), alphaTest: 0.45 }, laubVert)); laub.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ map: laubBild(), alphaTest: 0.45, side: THREE.DoubleSide }), { ...laubVert, see: false }); scene.add(laub);
  for (const [g, m, x, y, z] of WASSER) { const w = new THREE.Mesh(g, m); w.position.set(x, y, z); scene.add(w); }
  schwingend.forEach((e, i) => { const m = e[0].mesh(toon()); m.position.set(e[1], e[2], e[3]); scene.add(m); schwingend[i] = [m, e[4]]; });
  scene.add(new THREE.Mesh(GLUT.geometry(), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, vertexShader: 'varying vec3 q; void main(){ q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uTime; varying vec3 q; void main(){ float k = .5 + .28 * sin(uTime * 1.9 + q.x * 13. + q.z * 9.) + .22 * sin(uTime * 4.3 + q.z * 21.); gl_FragColor = vec4(mix(vec3(.42,.07,.03), vec3(1.,.55,.13), k), 1.); }' })));
  const glow = new THREE.MeshBasicMaterial({ color: '#35424f' }); scene.add(new THREE.Mesh(GLOW.geometry(), glow));
  scene.add(FLAG.mesh(toon({ side: THREE.DoubleSide }, { vert: 'float fw = uv.x; transformed.z += sin(uTime * 5. - uv.x * 6. + position.x) * .32 * fw; transformed.y += sin(uTime * 3. - uv.x * 4.) * .12 * fw - fw * .1;' })));
  return { glow };
}
