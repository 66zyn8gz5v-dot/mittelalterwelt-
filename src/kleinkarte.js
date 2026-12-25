// Landkarte fuer eine kleine Welt: Hoehenfeld, Stege, Wasser und Hindernisse, mit denselben Namen wie in karte.js
import { schubAus } from './minigolfplan.js';
import { hindernisse, collidersNear, addCollider, hit, rng, noise, clamp, lerp, smooth } from './karte.js';
export function kleinkarte({ name, SIZE, RES, hoehe, WASSER, GRENZE, start, orte = {}, PLAENE, staub }) {
  const HALF = SIZE / 2, n = RES + 1, H = new Float32Array(n * n), DECKS = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = hoehe(i / RES * SIZE - HALF, j / RES * SIZE - HALF);
  const height = (x, z) => { const u = clamp((x + HALF) / SIZE * RES, 0, RES - 0.001), v = clamp((z + HALF) / SIZE * RES, 0, RES - 0.001), i = Math.floor(u), j = Math.floor(v), k = j * n + i, a = H[k], b = H[k + 1], c = H[k + n], d = H[k + n + 1], s = u - i, t = v - j; return s + t < 1 ? a + s * (b - a) + t * (c - a) : d + (1 - s) * (c - d) + (1 - t) * (b - d); };
  const groundAt = (x, z, y) => { let h = height(x, z); for (const d of DECKS) { const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], L = dx * dx + dz * dz, t = ((x - d.a[0]) * dx + (z - d.a[1]) * dz) / L; const e = 0.004 + (d.ueber || 0) / Math.sqrt(L); if (t < -e || t > 1 + e || Math.abs((x - d.a[0]) * dz - (z - d.a[1]) * dx) > d.w * Math.sqrt(L)) continue; const dy = lerp(d.a[2], d.b[2], clamp(t)); if (y > dy - 0.35) h = Math.max(h, dy); } return h; };
  const teile = (x, z) => { for (const P of PLAENE) { const [u, v] = P.lokal(x, z), q = P.teil(u, v); if (q) return q.t; } return null; };
  return { name, SIZE, HALF, RES, heights: H, height, groundAt, DECKS, addDeck: d => (DECKS.push(d), d), addCollider, collidersNear, hit, rng, noise, clamp, lerp, smooth, GRENZE, SICHT: 1, staub,
    wasser: (x, z) => height(x, z) < WASSER ? { y: WASSER, vx: 0, vz: 0 } : null, innen: () => 0, grassAt: () => 0, streamDist: () => 99, pathDist: () => 99, glatt: (x, z) => { const t = teile(x, z); return t?.glatt ? 0.3 : t?.zaeh ? 5 : 1; }, schub: schubAus(PLAENE),
    LICHTUNGEN: [], ORTE: { start, ...orte }, an: () => hindernisse(name) };
}
// Abstand zur naechsten Bahn, damit das Gelaende dort eben bleibt und nichts im Weg steht
export const bahnAbstand = PLAENE => (x, z) => { let m = 99; for (const P of PLAENE) { const [u, v] = P.lokal(x, z); for (const t of P.TEILE) { const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], L = Math.hypot(dx, dz), l = ((u - t.a[0]) * dx + (v - t.a[1]) * dz) / L, q = Math.abs((u - t.a[0]) * dz - (v - t.a[1]) * dx) / L; m = Math.min(m, Math.hypot(Math.max(0, -l, l - L), Math.max(0, q - t.w))); } } return m; };
