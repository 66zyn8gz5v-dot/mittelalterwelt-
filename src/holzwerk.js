// Grobe, von Hand behauene Balken, Baumstuempfe, Felsen, Grasbueschel und Blumen fuer die Minigolfbahn. Nur Formen und Muster.
import * as THREE from 'three';
import { HOLZMUSTER } from './muster.js';
import { noise, rng } from './karte.js';
const C = new THREE.Color(), WEISS = new THREE.Color('#c99a5e'), PI = Math.PI;
const fertig = (P, N, T, F) => { const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', F, 3]]) if (a) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); return g; };

// Balken laengs x. Kanten rund gefast und leicht unregelmaessig, oben hell abgegriffen, unten dunkel. uv in Laengeneinheiten; Stirnholz liegt bei v < -5.
export function grobholz(L, h, d, farbe, saat = 1) {
  const f = Math.min(h, d) * 0.1, q = [[-d / 2 + f, h / 2], [d / 2 - f, h / 2], [d / 2, h / 2 - f], [d / 2, -h / 2 + f], [d / 2 - f, -h / 2], [-d / 2 + f, -h / 2], [-d / 2, -h / 2 + f], [-d / 2, h / 2 - f]];
  const P = [], N = [], T = [], F = [], n = Math.max(1, Math.round(L / 0.4)), basis = new THREE.Color(farbe), wb = Math.min(h, d) * 0.026;
  const pt = (k, i) => { const x = -L / 2 + L * k / n, e = k === 0 || k === n ? 0.35 : 1, a = q[i % 8], r = 1 + 0; return [x, a[1] * r + (noise(x * 1.3 + saat * 9.1, i * 3.7 + saat) - 0.5) * 2 * wb * e - (k === 0 || k === n ? Math.sign(a[1]) * wb : 0), a[0] * r + (noise(x * 1.1 + saat * 5.3 + 40, i * 2.9 + saat) - 0.5) * 2 * wb * e]; };
  const nor = i => { const a = q[(i + 8) % 8], b = q[(i + 9) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [0, (b[0] - a[0]) / l, -(b[1] - a[1]) / l]; };
  let um = saat * 1.37; const farb = (i) => { const y = q[i % 8][1] / h + 0.5; C.copy(basis).multiplyScalar(0.6 + 0.42 * y); if (y > 0.75) C.lerp(WEISS, y < 0.98 ? 0.5 : 0.0); return [C.r, C.g, C.b]; };
  for (let i = 0; i < 8; i++) { const a = q[i], b = q[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), fase = i % 2, na = fase ? nor(i - 1) : nor(i), nb = fase ? nor(i + 1) : nor(i), ca = farb(i), cb = farb(i + 1);
    for (let k = 0; k < n; k++) { const V = (kk, s) => { P.push(...pt(kk, i + s)); N.push(...(s ? nb : na)); T.push(L * kk / n + saat * 3.1, um + (s ? l : 0)); F.push(...(s ? cb : ca)); }; V(k, 0); V(k + 1, 1); V(k + 1, 0); V(k, 0); V(k, 1); V(k + 1, 1); } um += l;
    for (const s of [-1, 1]) { const k = s > 0 ? n : 0, A = pt(k, i), B = pt(k, i + 1); for (const p of s > 0 ? [[A[0], 0, 0], A, B] : [[A[0], 0, 0], B, A]) { P.push(...p); N.push(s, 0, 0); T.push(p[2] + 20, p[1] - 20); F.push(1, 1, 1); } } }
  return fertig(P, N, T, F);
}
// Stehender Stumpf mit Rinde und Jahresringen obenauf
export function stumpf(r, h, farbe, saat = 1) {
  const P = [], N = [], T = [], F = [], n = 18, c = new THREE.Color(farbe), rad = i => r * (0.94 + 0.13 * noise((i % n) * 0.9 + saat * 7, saat));
  const pt = (i, y, k = 1) => { const a = i / n * 2 * PI; return [Math.cos(a) * rad(i) * k, y, Math.sin(a) * rad(i) * k]; }, fa = 0.045;
  for (let i = 0; i < n; i++) { const na = [Math.cos(i / n * 2 * PI), 0, Math.sin(i / n * 2 * PI)], nb = [Math.cos((i + 1) / n * 2 * PI), 0, Math.sin((i + 1) / n * 2 * PI)];
    const wand = (y0, y1, k0, k1, hell0, hell1, ny) => { const V = (j, o) => { const y = o ? y1 : y0, e = j ? nb : na; P.push(...pt(i + j, y, o ? k1 : k0)); N.push(e[0], ny, e[2]); T.push(y + saat * 2.3, (i + j) / n * 2 * PI * r + saat); const l = o ? hell1 : hell0; F.push(c.r * l, c.g * l, c.b * l); }; V(0, 0); V(0, 1); V(1, 1); V(0, 0); V(1, 1); V(1, 0); };
    wand(-h, 0 - fa, 1.05, 1, 0.55, 1, 0); wand(-fa, 0, 1, 0.93, 1.25, 1.45, 0.8);
    for (const p of [[0, 0, 0], pt(i + 1, 0, 0.93), pt(i, 0, 0.93)]) { P.push(...p); N.push(0, 1, 0); T.push(p[0] + 20, p[2] - 20); F.push(1, 1, 1); } }
  return fertig(P, N, T, F);
}
// Maserung: tief gekerbte, geschwungene Linien mit hellen Raendern, Aeste, Risse; Stirnholz hell mit Ringen
export { HOLZMUSTER };

// Felsblock: Kugel, von zufaelligen Ebenen beschlagen, mit hellen Kanten
export function felsblock(saat, fein = 13, grau = false) {
  const R = rng(saat * 31 + 7), E = []; for (let i = 0; i < 11; i++) { const y = R() * 1.7 - 0.75, a = R() * 6.283, k = Math.sqrt(1 - Math.min(1, y * y)); E.push([Math.cos(a) * k, y, Math.sin(a) * k, 0.68 + R() * 0.3]); } E.push([0.15, 0.98, 0.1, 0.62]);
  const g = new THREE.IcosahedronGeometry(1, fein), p = g.attributes.position, F = [], v = new THREE.Vector3(), N = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const l = E.map(e => [Math.max(0, e[0] * v.x + e[1] * v.y + e[2] * v.z) / e[3], e]).sort((a, b) => b[0] - a[0]), [m, e] = l[0], [m2, e2] = l[1], r = 1 / Math.max(m, 0.6), naehe = Math.max(0, 1 - (m - m2) * (fein > 6 ? 22 : 10)), t = naehe * 0.5;
    v.multiplyScalar(r * (1 - naehe * naehe * 0.035)); p.setXYZ(i, v.x, v.y, v.z); const n = new THREE.Vector3(e[0] * (1 - t) + e2[0] * t, e[1] * (1 - t) + e2[1] * t, e[2] * (1 - t) + e2[2] * t).normalize(); N.push(n.x, n.y, n.z);
    if (grau) { const h = (0.72 + 0.3 * noise(e[0] * 9 + 20, e[2] * 9 + 20) + naehe * naehe * 0.3) * (0.62 + 0.45 * Math.min(1, Math.max(0, v.y + 0.8))); F.push(h, h, h); continue; }
    C.set('#5b524a').multiplyScalar(0.72 + 0.32 * noise(e[0] * 9 + 20, e[2] * 9 + 20) + 0.2 * Math.max(0, n.y)); C.lerp(new THREE.Color('#978a7a'), naehe * naehe * 0.5); C.multiplyScalar(0.55 + 0.45 * Math.min(1, Math.max(0, v.y + 0.9))); F.push(C.r, C.g, C.b); }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(F, 3)); g.userData.ton = grau; return g;
}
// Dichtes Grasbueschel mit gebogenen Halmen
export function bueschel(saat, halme = 46) {
  const R = rng(saat), P = [], N = [], T = [], F = [], c0 = new THREE.Color('#2c4f18'), c1 = new THREE.Color('#4f7f2a'), c2 = new THREE.Color('#86a544');
  for (let i = 0; i < halme; i++) { const a = i * 2.4 + R() * 0.6, o = Math.sqrt(i / halme), nx = Math.cos(a), nz = Math.sin(a), h = (0.95 - o * 0.35) * (0.8 + R() * 0.4), aus = 0.12 + o * 0.55 + R() * 0.12, w = 0.017 + R() * 0.011, fu = o * 0.16;
    const V = (t, s) => { const b = w * (1 - Math.pow(t, 1.8)) * s, d = fu + aus * t * t; P.push(nx * d - nz * b, h * (t - 0.22 * aus * t * t), nz * d + nx * b); N.push(nx * 0.45, 0.85, nz * 0.45); T.push(0, t); t < 0.5 ? C.lerpColors(c0, c1, t * 2) : C.lerpColors(c1, c2, t * 2 - 1); F.push(C.r, C.g, C.b); };
    const st = [0, 0.4, 0.75, 1]; for (let k = 0; k < 3; k++) { V(st[k], -1); V(st[k], 1); V(st[k + 1], 1); if (k < 2) { V(st[k], -1); V(st[k + 1], 1); V(st[k + 1], -1); } } }
  return fertig(P, N, T, F);
}
// Rote Sternblume mit gelber Mitte, zwei Blattkraenze
export function rotblume() {
  const P = [], N = [], T = [], F = [], innen = new THREE.Color('#7d0f16'), aussen = new THREE.Color('#e02c36'), gelb = new THREE.Color('#ffc93a'), dreh = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const V = (p, c, n = [0, 1, 0]) => { P.push(...p); N.push(...n); T.push(0, 0); F.push(c.r, c.g, c.b); };
  for (const [n, r, y, o] of [[11, 1, 0.12, 0], [9, 0.68, 0.24, 0.3]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + o, b = 2.4 / n; const m = dreh(a, 0.12, y * 0.4), l = dreh(a - b, r * 0.68, y), k = dreh(a + b, r * 0.68, y), s = dreh(a, r, y + 0.06), mi = dreh(a, r * 0.6, y - 0.05), q = [Math.cos(a) * 0.3, 0.95, Math.sin(a) * 0.3];
    for (const t of [[m, mi, l], [m, k, mi], [l, mi, s], [mi, k, s]]) for (const p of t) V(p, p === m ? innen : aussen, q); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = (i + 1) / 10 * 6.283; V([0, 0.36, 0], gelb); V(dreh(b, 0.24, 0.22), gelb); V(dreh(a, 0.24, 0.22), gelb); }
  return fertig(P, N, T, F);
}

// Behauener Mauerstein: Laenge in x, Unterkante bei y = 0, Hoehe links und rechts darf verschieden sein (Boeschung)
// Flaechen, die nie zu sehen sind, weglassen: BoxGeometry-Gruppen 2 und 3 sind Ober- und Unterseite
function ohneDeckel(g, weg) { if (weg) { const i = [...g.index.array], [o, u] = [g.groups[2], g.groups[3]]; g.setIndex([...i.slice(0, o.start), ...i.slice(u.start + u.count)]); } return g.toNonIndexed(); }
export function quader(l, hl, hr, d, saat = 1, rau = 0.016, seiten = false) { // seiten: ohne Ober- und Unterseite, fuer Steine mitten in der Mauer
  const R = rng(saat * 57 + 3), h = Math.max(hl, hr), r = Math.min(0.05, h * 0.28, l * 0.28), g = ohneDeckel(new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), seiten), p = g.attributes.position, half = [l / 2, h / 2, d / 2], N = [], F = [], mal = {};
  const stufe = (a, k) => { const w = p.array[k * 3 + a], H = half[a]; return Math.abs(w) > 0.99 ? Math.sign(w) * H : Math.sign(w) * (H - r); };
  for (let i = 0; i < p.count; i++) { const v = [0, 1, 2].map(a => stufe(a, i)), q = v.map((w, a) => Math.max(r - half[a], Math.min(half[a] - r, w))), n = v.map((w, a) => w - q[a]), L = Math.hypot(...n) || 1, k = v.map(w => w.toFixed(3)).join(), z = mal[k] ||= [R() - 0.5, R() - 0.5, R() - 0.5];
    const o = q.map((w, a) => w + n[a] / L * r + z[a] * rau * 2), t = (o[0] / l + 0.5), hh = hl + (hr - hl) * t; p.setXYZ(i, o[0], (o[1] / h + 0.5) * hh, o[2]); N.push(n[0] / L + z[0] * 0.35, n[1] / L + z[1] * 0.35, n[2] / L + z[2] * 0.35); const f = 0.86 + z[1] * 0.16 + (o[1] / h) * 0.2; F.push(f, f, f); }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(F, 3)); g.userData.ton = true; return g;
}
