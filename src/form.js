// Weiche Koerper aus verschmolzenen Rundformen, zum Beispiel fuer Huete
import * as THREE from 'three';
import { lerp, clamp } from './karte.js';

// Formen: { a, b, r, s, f, k } = Kapsel von a nach b mit Radien r und s, oder { a, e } = Ellipsoid. f Farbe, k Weichheit der Naht
export function form(teile, fein = 0.03, malen) {
  const T = teile.map(t => ({ ...t, b: t.b || t.a, s: t.s ?? t.r, c: new THREE.Color(t.f), k: t.k ?? 0.06 })), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const t of T) for (let i = 0; i < 3; i++) { const m = t.e ? Math.max(...t.e) : Math.max(t.r, t.s); lo[i] = Math.min(lo[i], t.a[i] - m, t.b[i] - m); hi[i] = Math.max(hi[i], t.a[i] + m, t.b[i] + m); }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / fein) + 5), o = lo.map(l => l - 2 * fein), D = new Float32Array(n[0] * n[1] * n[2]);
  const dist = (t, x, y, z) => { const [ax, ay, az] = t.a; if (t.e) { const c = Math.cos(t.w || 0), s = Math.sin(t.w || 0), X = x - ax, Y = (y - ay) * c + (z - az) * s, Z = (z - az) * c - (y - ay) * s, c2 = Math.cos(t.q || 0), s2 = Math.sin(t.q || 0), X2 = X * c2 + Y * s2, Y2 = Y * c2 - X * s2, [p, q, r] = t.e, k0 = Math.hypot(X2 / p, Y2 / q, Z / r), k1 = Math.hypot(X2 / (p * p), Y2 / (q * q), Z / (r * r)); return k1 < 1e-6 ? -Math.min(p, q, r) : k0 * (k0 - 1) / k1; }
    const bx = t.b[0] - ax, by = t.b[1] - ay, bz = t.b[2] - az, l = bx * bx + by * by + bz * bz, h = l ? clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l) : 0; return Math.hypot(x - ax - bx * h, y - ay - by * h, z - az - bz * h) - lerp(t.r, t.s, h); };
  const feld = (x, y, z) => { let d = 9; for (const t of T) { const e = dist(t, x, y, z), k = t.k, h = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
  const id = (i, j, k) => i + n[0] * (j + n[1] * k); for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[id(i, j, k)] = feld(o[0] + i * fein, o[1] + j * fein, o[2] + k * fein);
  const P = [], N = [], F = [], I = [], V = new Int32Array(D.length).fill(-1), c = new THREE.Color();
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0; const w = (a, b, q) => D[id(i + a, j + b, k + q)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { let u = w(0, a, b), v = w(1, a, b); if (u < 0 !== v < 0) { sx += u / (u - v); sy += a; sz += b; m++; } u = w(a, 0, b); v = w(a, 1, b); if (u < 0 !== v < 0) { sx += a; sy += u / (u - v); sz += b; m++; } u = w(a, b, 0); v = w(a, b, 1); if (u < 0 !== v < 0) { sx += a; sy += b; sz += u / (u - v); m++; } }
    if (!m) continue; const x = o[0] + (i + sx / m) * fein, y = o[1] + (j + sy / m) * fein, z = o[2] + (k + sz / m) * fein, e = fein * 0.6; V[id(i, j, k)] = P.length / 3; P.push(x, y, z);
    const nx = feld(x + e, y, z) - feld(x - e, y, z), ny = feld(x, y + e, z) - feld(x, y - e, z), nz = feld(x, y, z + e) - feld(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1; N.push(nx / l, ny / l, nz / l);
    let W = 0; c.setRGB(0, 0, 0); for (const t of T) { const q = Math.max(0, dist(t, x, y, z)) + 0.004, g = 1 / Math.pow(q, 3); W += g; c.r += t.c.r * g; c.g += t.c.g * g; c.b += t.c.b * g; } c.multiplyScalar(1 / W); malen?.(c, x, y, z, ny / l, nz / l); F.push(c.r, c.g, c.b); }
  const ecke = (a, b, d, e, um) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; um ? I.push(a, d, b, b, d, e) : I.push(a, b, d, b, e, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const u = D[id(i, j, k)] < 0; if (u !== D[id(i + 1, j, k)] < 0) ecke(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j - 1, k)], V[id(i, j, k)], !u); if (u !== D[id(i, j + 1, k)] < 0) ecke(V[id(i - 1, j, k - 1)], V[id(i, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], u); if (u !== D[id(i, j, k + 1)] < 0) ecke(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i - 1, j, k)], V[id(i, j, k)], !u); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); return g;
}
