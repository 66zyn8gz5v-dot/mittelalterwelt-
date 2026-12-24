// Grundriss der Minigolfbahn. Reine Daten ohne Grafik, weil auch die Landkarte ihn braucht (kein Gras unter der Bahn).
// u laeuft laengs, v quer. y ist die Hoehe ueber dem Boden der Lichtung.
export const MG = { x: 31, z: 72, yaw: -Math.atan2(12, 26), y: 0 };
const c = Math.cos(MG.yaw), s = Math.sin(MG.yaw);
export const welt = (u, v) => [MG.x + u * c + v * s, MG.z - u * s + v * c];
export const lokal = (x, z) => { const dx = x - MG.x, dz = z - MG.z; return [dx * c - dz * s, dx * s + dz * c]; };
export const MUEHLE = [6.5, 17.2]; // rote Holzmuehle neben der Bahn
const H = 0.3, H2 = 1.0;
// Teilflaechen: Mittellinie a -> b mit halber Breite w, art fuer das Aussehen, form fuer abgeschraegte Ecken
export const TEILE = [
  { a: [-19.5, 7, H], b: [-12.6, 7, H], w: 1.4 },
  { a: [-12.6, 7, H], b: [-5.4, 7, H], w: 2.8, form: [[-12.6, 5.6], [-11.2, 4.2], [-6.8, 4.2], [-5.4, 5.6], [-5.4, 8.4], [-6.8, 9.8], [-11.2, 9.8], [-12.6, 8.4]] },
  { a: [-5.4, 7, H], b: [13.6, 7, H], w: 1.4 },
  { a: [13.6, 7, H], b: [16.4, 7, H], w: 1.4, form: [[13.6, 5.6], [16.4, 5.6], [16.4, 7], [15, 8.4], [13.6, 8.4]] },
  { a: [15, 5.6, H], b: [15, 3.5, 0.85], w: 1.4 }, { a: [15, 3.5, 0.85], b: [15, 1.4, H], w: 1.4 },
  { a: [16.4, 0, H], b: [13.6, 0, H], w: 1.4, form: [[13.6, -1.4], [15, -1.4], [16.4, 0], [16.4, 1.4], [13.6, 1.4]] },
  { a: [13.6, 0, H], b: [11, 0, H], w: 1.4 },
  { a: [11, 0, H], b: [5, 0, H], w: 2.9, art: 'diele' },
  { a: [5, 0, H], b: [-12.6, 0, H], w: 1.4 },
  { a: [-12.6, 0, H], b: [-15.4, 0, H], w: 1.4, form: [[-12.6, -1.4], [-15.4, -1.4], [-15.4, 0], [-14, 1.4], [-12.6, 1.4]] },
  { a: [-14, -1.4, H], b: [-14, -5.6, H], w: 1.4 },
  { a: [-15.4, -7, H], b: [-12.6, -7, H], w: 1.4, form: [[-15.4, -5.6], [-15.4, -7], [-14, -8.4], [-12.6, -8.4], [-12.6, -5.6]] },
  { a: [-12.6, -7, H], b: [4.5, -7, H], w: 1.4 },
  { a: [4.5, -7, H], b: [7, -7, H2], w: 1.4, art: 'bohle' },
  { a: [7, -7, H2], b: [17, -7, H2], w: 2.9 },
  // Abkuerzungen: Holzgasse zum Eimer, Rutsche am anderen Ende, Balken ueber den Teich
  { a: [-2.5, 5.95, H], b: [1.05, 3.9, 0.85], w: 0.42, art: 'bohle', neben: 1 },
  { a: [1.25, -4.1, 1.15], b: [1.25, -5.75, 0.34], w: 0.5, art: 'bohle', neben: 1 },
  { a: [-7, -1.3, H], b: [-7, -1.55, 0.38], w: 0.4, art: 'bohle', neben: 1 }, { a: [-7, -1.55, 0.38], b: [-7, -5.66, 0.6], w: 0.3, art: 'balken', neben: 1 },
];
export const LINIE = [[-18.4, 7], [-12.6, 7], [-9, 5.1], [-5.4, 7], [4, 7], [15, 7], [15, 3.5], [15, 0], [11, 0], [8, 0], [5, 0], [-2, 0], [-14, 0], [-14, -3.5], [-14, -7], [-6, -7], [1, -7], [4.5, -7], [7, -7], [14.6, -7.6]];
export const LOCH = [14.6, -7.6, H2], TEICH = { u: -7.4, v: -3.5, ru: 4.3, rv: 1.75, y: -0.12 }, HAUS = { u: 8, v: 0, hu: 3, hv: 2.9 };
export function teil(u, v, rand = 0) { // Teilflaeche unter einem Punkt, dazu Hoehe
  let best = null; for (const t of TEILE) { const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], L = Math.hypot(dx, dz), l = ((u - t.a[0]) * dx + (v - t.a[1]) * dz) / L, q = Math.abs((u - t.a[0]) * dz - (v - t.a[1]) * dx) / L; if (l < -rand || l > L + rand || q > t.w + rand) continue; const k = Math.min(1, Math.max(0, l / L)), y = t.a[2] + (t.b[2] - t.a[2]) * k; if (!best || y > best.y) best = { t, y }; } return best; }
// kein Gras unter Bahn, Haus, Muehle; Teich in der Lichtung
export const bedeckt = (x, z) => { const [u, v] = lokal(x, z); return Math.abs(u) < 21 && Math.abs(v) < 12 && (!!teil(u, v, 0.42) || Math.hypot((u - TEICH.u) / (TEICH.ru + 0.3), (v - TEICH.v) / (TEICH.rv + 0.3)) < 1); };
export function mulde(x, z) { const [u, v] = lokal(x, z), e = Math.hypot((u - TEICH.u) / TEICH.ru, (v - TEICH.v) / TEICH.rv); return e < 1.12 ? 0.75 * Math.min(1, (1.12 - e) * 3.5) : 0; }
