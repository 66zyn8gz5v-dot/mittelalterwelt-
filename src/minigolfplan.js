// Grundrisse der Waldbahnen. Reine Daten ohne Grafik, weil auch die Landkarte sie braucht (kein Gras unter der Bahn).
// u laeuft laengs, v quer. y ist die Hoehe ueber dem Boden der Lichtung.
import { bahn } from './bahnbau.js';
const H = 0.3, H2 = 1.0;
export function plan({ x, z, yaw, su, sv, r, ...P }) {
  const MG = { x, z, yaw, y: 0 }, c = Math.cos(yaw), s = Math.sin(yaw), T = P.TEICH, imTeich = (u, v, rand = 0) => !!T && Math.hypot((u - T.u) / (T.ru + rand), (v - T.v) / (T.rv + rand)) < 1;
  // Teilflaeche unter einem Punkt, dazu Hoehe
  const teil = (u, v, rand = 0) => { let best = null; for (const t of P.TEILE) { const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], L = Math.hypot(dx, dz), l = ((u - t.a[0]) * dx + (v - t.a[1]) * dz) / L, q = Math.abs((u - t.a[0]) * dz - (v - t.a[1]) * dx) / L; const e = rand + (t.ueber || 0); if (l < -e || l > L + e || q > t.w + rand) continue; const k = Math.min(1, Math.max(0, l / L)), y = t.a[2] + (t.b[2] - t.a[2]) * k; if (!best || y > best.y) best = { t, y }; } return best; };
  return { ...P, MG, su, sv, r, teil, imTeich, welt: (u, v) => [x + u * c + v * s, z - u * s + v * c], lokal: (X, Z) => { const dx = X - x, dz = Z - z; return [dx * c - dz * s, dx * s + dz * c]; } };
}
// Teilflaechen: Mittellinie a -> b mit halber Breite w, art fuer das Aussehen, form fuer abgeschraegte Ecken, neben fuer Abkuerzungen
export const MUEHLE = [6.5, 12.6], HAUS = { u: 8, v: 0 }; // kleine rote Muehle neben Bahn 1, Haeuschen auf der Bahn
export const B1 = plan({ id: 'wald1', name: 'Bahn 1', par: 8, saat: 404, tipp: 'Durch die Mühle geht es schneller. Und schau dir die schmale Holzgasse links an.', x: 31, z: 72, yaw: -Math.atan2(12, 26), su: 21, sv: 12, r: 12.5,
  TEICH: { u: -7.4, v: -3.5, ru: 4.3, rv: 1.75, y: -0.12 }, LOCH: [14.6, -7.6, H2],
  LINIE: [[-18.4, 7], [-12.6, 7], [-9, 5.1], [-5.4, 7], [4, 7], [15, 7], [15, 3.5], [15, 0], [11, 0], [8, 0], [5, 0], [-2, 0], [-14, 0], [-14, -3.5], [-14, -7], [-6, -7], [1, -7], [4.5, -7], [7, -7], [14.6, -7.6]],
  TEILE: [
  { a: [-19.5, 7, H], b: [-12.6, 7, H], w: 1.4 },
  { a: [-12.6, 7, H], b: [-5.4, 7, H], w: 2.8, form: [[-12.6, 5.6], [-11.2, 4.2], [-6.8, 4.2], [-5.4, 5.6], [-5.4, 8.4], [-6.8, 9.8], [-11.2, 9.8], [-12.6, 8.4]] },
  { a: [-5.4, 7, H], b: [13.6, 7, H], w: 1.4 },
  { a: [13.6, 7, H], b: [16.4, 7, H], w: 1.4, form: [[13.6, 5.6], [16.4, 5.6], [16.4, 7], [15, 8.4], [13.6, 8.4]] },
  { a: [15, 5.6, H], b: [15, 3.5, 0.85], w: 1.4 }, { a: [15, 3.5, 0.85], b: [15, 1.4, H], w: 1.4 },
  { a: [16.4, 0, H], b: [13.6, 0, H], w: 1.4, form: [[13.6, -1.4], [15, -1.4], [16.4, 0], [16.4, 1.4], [13.6, 1.4]] },
  { a: [13.6, 0, H], b: [11, 0, H], w: 1.4 },
  { a: [11, 0, H], b: [5, 0, H], w: 2.5, form: [[11, -1.4], [9.9, -2.5], [6.1, -2.5], [5, -1.4], [5, 1.4], [6.1, 2.5], [9.9, 2.5], [11, 1.4]] },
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
] });
// Bahn 2: ueber den Huegel, durch den hohlen Stamm, unter den Stampfern durch; das Floss kuerzt ab
export const B2 = plan({ id: 'wald2', name: 'Bahn 2', par: 5, saat: 77, tipp: 'Links hinter dem Hügel wartet ein Floß.', x: B1.welt(15, -24)[0], z: B1.welt(15, -24)[1], yaw: B1.MG.yaw + 0.22, su: 13.5, sv: 8.5, r: 10,
  TEICH: { u: -1, v: 0, ru: 4.6, rv: 1.8, y: -0.1 }, LOCH: [-10.4, -4.8, H],
  LINIE: [[-10.9, 4], [-7, 4], [-2.6, 4], [2.5, 4], [7.4, 4], [7.4, 0], [7.4, -4], [2, -4], [-4, -4], [-8, -4.2], [-10.4, -4.8]],
  TEILE: [
    { a: [-12, 4, H], b: [-8.4, 4, H], w: 1.4 }, { a: [-8.4, 4, H], b: [-6.2, 4, 0.8], w: 1.4 }, { a: [-6.2, 4, 0.8], b: [-5.2, 4, 0.8], w: 1.4 }, { a: [-5.2, 4, 0.8], b: [-3, 4, H], w: 1.4 }, { a: [-3, 4, H], b: [6, 4, H], w: 1.4 },
    { a: [6, 4, H], b: [8.8, 4, H], w: 1.4, form: [[6, 2.6], [8.8, 2.6], [8.8, 4], [7.4, 5.4], [6, 5.4]] },
    { a: [7.4, 2.6, H], b: [7.4, -2.6, H], w: 1.4 },
    { a: [8.8, -4, H], b: [6, -4, H], w: 1.4, form: [[6, -5.4], [7.4, -5.4], [8.8, -4], [8.8, -2.6], [6, -2.6]] },
    { a: [6, -4, H], b: [-5, -4, H], w: 1.4 },
    { a: [-5, -4, H], b: [-6.4, -4, H], w: 2.6, form: [[-5, -5.4], [-6.4, -6.6], [-6.4, -1.4], [-5, -2.6]] },
    { a: [-6.4, -4, H], b: [-12, -4, H], w: 2.6 },
    { a: [-1, 2.62, H], b: [-1, 1.95, 0.2], w: 0.55, art: 'bohle', neben: 1 }, { a: [-1, -1.95, H], b: [-1, -2.62, H], w: 0.55, art: 'bohle', neben: 1 },
  ] });
// Bahn 3: am Hang, in Stufen nach unten; das Katapult wirft bis aufs Gruen
export const B3 = plan({ id: 'wald3', name: 'Bahn 3', par: 5, saat: 151, tipp: 'Durch die Lücke links liegt der Löffel vom Katapult.', x: B1.welt(-19, 29)[0], z: B1.welt(-19, 29)[1], yaw: B1.MG.yaw - 0.18, su: 13, sv: 8, r: 10,
  LOCH: [-9.2, -4.3, H],
  LINIE: [[-8.3, 3], [-4, 3], [0.5, 3], [6.4, 3], [6.4, 0], [6.4, -3], [1, -3], [-3.5, -3], [-6.6, -3], [-9.2, -4.3]],
  TEILE: [
    { a: [-9.4, 3, 1.5], b: [-1, 3, 1.5], w: 1.4 }, { a: [-1, 3, 1.5], b: [2, 3, 0.9], w: 1.4 }, { a: [2, 3, 0.9], b: [5, 3, 0.9], w: 1.4 },
    { a: [5, 3, 0.9], b: [7.8, 3, 0.9], w: 1.4, form: [[5, 1.6], [7.8, 1.6], [7.8, 3], [6.4, 4.4], [5, 4.4]] },
    { a: [6.4, 1.6, 0.9], b: [6.4, -1.6, 0.9], w: 1.4 },
    { a: [7.8, -3, 0.9], b: [5, -3, 0.9], w: 1.4, form: [[5, -1.6], [5, -4.4], [6.4, -4.4], [7.8, -3], [7.8, -1.6]] },
    { a: [5, -3, 0.9], b: [2, -3, 0.9], w: 1.4 }, { a: [2, -3, 0.9], b: [-1, -3, H], w: 1.4 }, { a: [-1, -3, H], b: [-5, -3, H], w: 1.4 },
    { a: [-5, -3, H], b: [-6.4, -3, H], w: 2.6, form: [[-5, -4.4], [-6.4, -5.6], [-6.4, -0.4], [-5, -1.6]] },
    { a: [-6.4, -3, H], b: [-11, -3, H], w: 2.6 },
    { a: [-4, 1.62, 1.5], b: [-4, 0.95, 1.46], w: 0.55, art: 'bohle', neben: 1 },
  ] });
const [X4, Z4] = [87, 50], [X5, Z5] = [-36, 92];
export const B4 = bahn({ id: 'wald4', nr: 4, par: 6, saat: 204, tipp: 'Rechts in der ersten Bucht steht eine Holzkanone der Waldarbeiter.', mitte: [X4, Z4], yaw: B1.MG.yaw + 0.5, fahrt: { art: 'kanone', von: 'a', nach: 'b', hoehe: 4 }, schritte: [['g', 5], ['raum', 5.4, 2.7, { d: [['marke', 0.55, -1.65, 'a'], ['drei', 0.45, 0.6]] }], ['g', 4, 0.6], ['g', 4, 0, { d: [['pendel', 0.5]] }], ['bl', 180, 1.6], ['g', 6, 0, { d: [['tor', 0.5]] }], ['luft', 2.2, -0.3, { steg: 1.02 }], ['g', 4, -0.3], ['br', 180, 1.5], ['g', 5, 0, { d: [['slalom', 0.5, 0, { n: 2 }]] }], ['raum', 6.2, 2.7, { d: [['marke', 0.3, 0, 'b']] }], ['loch', 1.8, 0.8]] });
export const B5 = bahn({ id: 'wald5', nr: 5, par: 6, saat: 205, tipp: 'Hier hilft die Bande: Die Kurven nehmen den Ball von allein mit.', mitte: [X5, Z5], yaw: 0.3, schritte: [['g', 5, 0, { d: [['stein', 0.75, 0.75]] }], ['bl', 90, 2], ['g', 5, 0, { d: [['stampfer', 0.5]] }], ['br', 90, 1.6], ['raum', 5.6, 2.7, { d: [['fuenf', 0.5]] }], ['bl', 180, 1.7], ['g', 6, 0, { d: [['paar', 0.5]] }], ['g', 3, 0.7], ['g', 4, 0, { d: [['bogen', 0.5]] }], ['g', 3, -0.7], ['raum', 6.2, 2.7, { d: [['kreuz', 0.27]] }], ['loch', 1.7, -0.8]] });
export const B6 = bahn({ id: 'wald6', nr: 6, par: 6, saat: 206, tipp: 'Durch das alte Tor und dann mit Ruhe über die Holzbrücke.', mitte: [-46, 36], yaw: 0.12, schritte: [['g', 6, 0, { d: [['paar', 0.65]] }], ['bl', 180, 2], ['g', 4, 0, { d: [['tor', 0.5]] }], ['raum', 5.6, 2.7, { d: [['kreuz', 0.5]] }], ['g', 3.4, 0.6], ['br', 180, 1.9], ['luft', 2.4, -0.6, { steg: 1.02 }], ['g', 5, 0, { d: [['pendel', 0.5]] }], ['raum', 6.2, 2.7, { d: [['stein', 0.28, 0.6]] }], ['loch', 1.8, -0.8]] });
export const PLAENE = [B1, B2, B3, B4, B5, B6], { MG, welt, lokal, teil, TEICH, LINIE, TEILE, LOCH } = B1;
// kein Gras unter Bahn und Teich; Teiche liegen in einer Mulde
export const bedeckt = (x, z) => PLAENE.some(P => { const [u, v] = P.lokal(x, z); return Math.abs(u) < P.su && Math.abs(v) < P.sv && (!!P.teil(u, v, 0.42) || P.imTeich(u, v, 0.3)); });
export function mulde(x, z) { for (const P of PLAENE) if (P.TEICH) { const [u, v] = P.lokal(x, z), T = P.TEICH, e = Math.hypot((u - T.u) / T.ru, (v - T.v) / T.rv); if (e < 1.12) return 0.75 * Math.min(1, (1.12 - e) * 3.5); } return 0; }
export const teichstand = (x, z) => { for (const P of PLAENE) if (P.TEICH) { const [u, v] = P.lokal(x, z); if (P.imTeich(u, v, 0.6)) return P.MG.y + P.TEICH.y; } return 0; };

// Schwungpfeile: Beschleunigung der Teilflaeche unter dem Ball
export const schubAus = P0 => (x, z) => { for (const P of P0) { const [u, v] = P.lokal(x, z); if (Math.abs(u) > P.su + 1 || Math.abs(v) > P.sv + 1) continue; const t = P.teil(u, v)?.t; if (t) { if (!t.schub) return null; const L = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]), [x0, z0] = P.welt(t.a[0], t.a[1]), [x1, z1] = P.welt(t.b[0], t.b[1]); return [(x1 - x0) / L * t.schub, (z1 - z0) / L * t.schub]; } } return null; };
