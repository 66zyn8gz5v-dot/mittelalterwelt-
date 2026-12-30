// Bahn 2 (Floss, hohler Stamm, Stampfer) und Bahn 3 (Hangbahn mit Schiebern, Drehkreuz und Katapult)
import * as THREE from 'three';
import * as K from './karte.js';
import { B2, B3 } from './minigolfplan.js';
import { grobholz, stumpf } from './holzwerk.js';
import { MB, HOLZ, HOLZ2, DUNKEL, HELL, EISEN, STEIN } from './minigolf.js';
import { toon, U } from './bau.js';
import { HOLZMUSTER, DEKO } from './muster.js';
const { lerp, noise } = K, PI = Math.PI, weich = x => x * x * (3 - 2 * x);

// Hohler Stamm entlang x: aussen Rinde, innen dunkel, an den Enden Jahresringe
function hohlstamm(L, ra, ri, saat = 1) {
  const n = 44, m = 7, P = [], N = [], T = [], C = [], q = (a, x) => ra * (0.94 + noise(Math.cos(a) * 2.3 + saat * 7 + 40, Math.sin(a) * 2.3 + x * 0.7 + 40) * 0.17 + noise(a * 5.5 + 90, x * 0.8 + saat) * 0.07), qi = (a, x) => ri * (0.96 + noise(Math.cos(a) * 2 + 80, Math.sin(a) * 2 + x + saat) * 0.08);
  const V = (r, a, x, nx, nr, u, v, f) => { P.push(x, Math.sin(a) * r, Math.cos(a) * r); N.push(nx, Math.sin(a) * nr, Math.cos(a) * nr); T.push(u, v); C.push(...f); };
  const flach = (A, B2, C2, D2) => { for (const w of [A, C2, B2, A, D2, C2]) V(...w); };
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, R1 = '#5a3f2c', c = new THREE.Color(R1), d = new THREE.Color('#2c1d13'), fa = [c.r, c.g, c.b], fi = [d.r, d.g, d.b], ring = [1.35, 1.27, 1.12];
    for (let j = 0; j < m; j++) { const x = (j / m - 0.5) * L, y = ((j + 1) / m - 0.5) * L; flach([q(a, x), a, x, 0, 1, x + 9, a * ra, fa], [q(b, x), b, x, 0, 1, x + 9, b * ra, fa], [q(b, y), b, y, 0, 1, y + 9, b * ra, fa], [q(a, y), a, y, 0, 1, y + 9, a * ra, fa]); flach([qi(a, x), a, x, 0, -1, x + 9, a * ri, fi], [qi(a, y), a, y, 0, -1, y + 9, a * ri, fi], [qi(b, y), b, y, 0, -1, y + 9, b * ri, fi], [qi(b, x), b, x, 0, -1, x + 9, b * ri, fi]); }
    for (const s of [-1, 1]) { const x = s * L / 2, e = (r, w) => [r, w, x, s, 0, 20 + Math.cos(w) * r * 0.45, -20 + Math.sin(w) * r * 0.45, ring], l = [e(qi(a, x), a), e(q(a, x), a), e(q(b, x), b), e(qi(b, x), b)]; flach(...(s < 0 ? l.reverse() : l)); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); g.userData.ton = true; return g;
}
// Baut etwas, durch das man hindurchspielt: fest zu sehen; erst wenn der Ball darin liegt oder dahinter verschwindet, wird das Ganze sanft durchsichtig
function durchspiel(W, teile, u, v, y, { l, r, y: ym }) {
  const netze = teile.map(([M, mat]) => W.teilnetz(M, mat, u, v, y)), haupt = netze[0], a = new THREE.Vector3(), b = new THREE.Vector3(), S = { k: 1, t: 0 };
  const drin = (x, y, z, m) => Math.abs(x) < l + m && Math.hypot(y - ym, z) < r + m;
  haupt.onBeforeRender = (_, __, cam) => { const t = performance.now(), dt = Math.min(0.1, (t - S.t) / 1000); S.t = t; b.copy(U.uBall.value); haupt.worldToLocal(b); haupt.worldToLocal(a.setFromMatrixPosition(cam.matrixWorld)); let zu = false;
    if (U.uBallView.value.lengthSq() > 0.01) { zu = drin(b.x, b.y, b.z, -0.4); for (let i = 0; i < 12 && !zu; i++) { const f = i / 12; zu = drin(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f, 0); } }
    S.k += ((zu ? 0.26 : 1) - S.k) * (1 - Math.exp(-dt * 7)); if (S.k > 0.995) S.k = 1; for (const m of netze) { m.material.opacity = S.k; m.material.depthWrite = S.k > 0.6; } };
  return netze;
}
// Natur rund um eine Bahn: Felsen, Blumen, Pilze, Buesche, Stubben; alles neben der Spielflaeche
export function wildnis(W, PL, { felsen = 13, blumen = 11, buesche = 9 }) {
  const { R, fels, nest, busch, pilz, boden, HZ, teil, imTeich, rund } = W, orte = [], platz = (rand, enge) => { for (let i = 0; i < 60; i++) { const u = (R() * 2 - 1) * PL.su * 1.08, v = (R() * 2 - 1) * (PL.sv + 1.5); if (teil(u, v, 0.55 + rand) || imTeich(u, v, 0.3 + rand) || Math.hypot(u - PL.LINIE[0][0] + 1, v - PL.LINIE[0][1]) < 3.2 || orte.some(o => Math.hypot(u - o[0], v - o[1]) < enge + o[2])) continue; orte.push([u, v, enge]); return [u, v]; } return null; };
  for (let i = 0; i < felsen; i++) { const s = i < 3 ? 1.1 + R() * 0.7 : 0.4 + R() * 0.5, p = platz(s, s); if (!p) continue; fels(p[0], p[1], s, 0.8 + R() * 0.25); if (s > 0.6) { const a = R() * 6.28, q = [p[0] + Math.cos(a) * s * 1.2, p[1] + Math.sin(a) * s * 1.2]; if (!teil(q[0], q[1], 1) && !imTeich(q[0], q[1], 0.5)) fels(q[0], q[1], s * 0.5, 0.8); } }
  for (let i = 0; i < blumen; i++) { const p = platz(0.5, 0.6); if (p) nest(p[0], p[1], 6 + Math.floor(R() * 7), 0.6, ['rot', 'rot', 'weiss', 'gelb', 'blau'][i % 5]); }
  for (let i = 0; i < buesche; i++) { const r = 0.4 + R() * 0.45, p = platz(r, r); if (p) busch(p[0], p[1], r, boden(...p), i % 3 ? 0 : '#c9252f'); }
  for (let i = 0; i < 4; i++) { const p = platz(0.4, 0.4); if (p) for (let k = 0; k < 5; k++) { const u = p[0] + (R() - 0.5) * 0.8, v = p[1] + (R() - 0.5) * 0.8; if (!teil(u, v, 0.5)) { W.ort(u, v, boden(u, v)); pilz(0, 0, 0.6 + R() * 0.8, i % 2 ? '#8a5a34' : '#a8392b'); W.ort(); } } }
  for (let i = 0; i < 3; i++) { const p = platz(0.5, 0.5); if (p) { const h = 0.4 + R() * 0.3, y = boden(...p); HZ.add(stumpf(0.34 + R() * 0.12, h, '#5a3d28', i + 9), '#fff', [p[0], y + h / 2 - 0.08, p[1]], [1, 1, 1], [0, R() * 6, 0], 0.06); rund(p[0], p[1], 0.4, y - 0.2, y + h); } }
}
export const holzstoss = (W, u, v, w) => { const { ort, boden, HZ, B, R, pick } = W; ort(u, v, boden(u, v), w); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) HZ.add(grobholz(1.7, 0.27, 0.27, pick(['#6b4a32', '#5d3f2a', '#74533a']), r * 7 + i + 2), '#fff', [(R() - 0.5) * 0.12, 0.13 + r * 0.24, (i - (4 - r) / 2) * 0.28], [1, 1, 1], [i, 0, 0], 0.05); B.solidBox(0, 0, 0.9, 0.72, 0, 0.85); ort(); };

export function bahn2(W) {
  const { B, HZ, mach, abschlag, schild, wickel, laterne, bank, ort, punkt, kasten, balken, pfahl, seil, teilnetz, bewegt, teich, fels, grasrand, block, haeuschen, welt, lokal, R, pick, Y0, MG, boden, g } = W, h = 0.3, HO = 0.42;
  mach([[-12, 2.6], [-12, 5.4], [-8.4, 5.4], [-6.2, 5.4, 0.8], [-5.2, 5.4, 0.8], [-3, 5.4], [7.4, 5.4], [8.8, 4], [8.8, -4], [7.4, -5.4], [-5, -5.4], [-6.4, -6.6], [-12, -6.6], [-12, -1.4], [-6.4, -1.4], [-5, -2.6], [-1.6, -2.6]], 1, HO, [0, 1]);
  mach([[-12, 2.6], [-8.4, 2.6], [-6.2, 2.6, 0.8], [-5.2, 2.6, 0.8], [-3, 2.6], [-1.6, 2.6]], -1, HO); mach([[-0.4, 2.6], [6, 2.6], [6, -2.6], [-0.4, -2.6]], -1, HO);
  abschlag(-10.9, 4); schild(-9.6, 1.6, -PI / 2 + 0.4, 2, B2.par); wickel(-10.4, 5.63, 0, 0.5); wickel(4.6, -5.63, 0, 0.5, 4);

  // Hohler Baumstamm: steht wie ein kleines Haus auf der Bahn, gespielt wird mittendurch
  { const u = 2.5, v = 4, L = 3.1, M = new MB(R), MO = new MB(R); M.add(hohlstamm(L, 1.24, 0.82, 3), '#fff', [0, 0.42, 0], [1, 1, 1], [0, 0, 0], 0.02);
    for (const s of [-1, 1]) HZ.solidBox(u, v + s * 1.05, L / 2, 0.37, 0, 2.0); HZ.solidBox(u, v, L / 2, 1.05, h + 1.16, h + 1.66);
    // Aststummel, Moospolster und Baumpilze
    M.add(grobholz(1.0, 0.24, 0.24, '#5a3f2c', 14), '#fff', [0.55, 1.95, 0.15], [1, 1, 1], [0.3, 0, 1.1], 0.03).add(grobholz(0.6, 0.18, 0.18, '#5a3f2c', 15), '#fff', [-0.75, 1.5, -0.75], [1, 1, 1], [-0.9, 0, 1.4], 0.03);
    for (let i = 0; i < 11; i++) { const a = (i * 0.618 % 1 - 0.5) * 1.5; MO.ball(['#5b6f34', '#4c5f2d', '#66793b'][i % 3], [-1.25 + i * 0.25, 0.42 + Math.cos(a) * 1.21, Math.sin(a) * 1.21], [0.3, 0.09, 0.25], [a, i, 0], 2, 0.1); }
    for (const [x, a, r] of [[-1.0, 1.25, 0.2], [-0.72, 1.42, 0.15], [0.9, 1.3, 0.17], [0.3, -1.3, 0.2], [0.62, -1.42, 0.14]]) MO.ball('#c08a52', [x, 0.42 + Math.cos(a) * 1.24, Math.sin(a) * 1.24], [r, 0.05, r], [0, 0, 0], 2, 0.05);
    durchspiel(W, [[M, toon({ transparent: true }, { ...HOLZMUSTER, see: false })], [MO, toon({ transparent: true }, { ...DEKO, see: false })]], u, v, h, { l: L / 2, r: 1.25, y: 0.42 }); }

  // Stampfer: drei schwere Pfosten, die nacheinander niedergehen
  for (const [u, takt] of [[3.6, 0], [0.7, 1.4]]) { for (const s of [-1, 1]) { pfahl(u, -4 + s * 2.05, -0.4, 3.0, 0.24, HOLZ2); B.solidCyl(u, -4 + s * 2.05, 0.14, -0.4, 3); balken([u - 0.55, -4 + s * 2.05, -0.1], [u, -4 + s * 2.05, 1.5], 0.12, 0.12, HOLZ2, false); } balken([u, -6.35, 2.95], [u, -1.65, 2.95], 0.3, 0.34, HOLZ, false); balken([u, -6.2, 1.9], [u, -1.8, 1.9], 0.16, 0.4, HOLZ2, false);
    for (let i = 0; i < 3; i++) { const v = -4.92 + i * 0.92, M = new MB(R); M.add(grobholz(1.5, 0.72, 0.4, pick(['#6b4a32', '#74533a']), i + 31), '#fff', [0, 0.78, 0], [1, 1, 1], [0, PI / 2, PI / 2], 0.03); for (const y of [0.16, 0.42]) M.box(EISEN, [0, y, 0], [0.45, 0.09, 0.78], [0, 0, 0], 0.03); const m = teilnetz(M, W.holzmat, u, v, h), o = kasten(u, v, 0.2, 0.42, h, h + 1.5), [x, z] = welt(u, v); let hub = 1.1;
      bewegt.push((t, dt, p) => { const f = ((t + takt + i * 1.15) / 3.45) % 1, frei = Math.hypot(p.x - x, p.z - z) > 0.62; if (f < 0.42) hub = frei || hub > 1 ? Math.max(0.02, hub - (frei ? dt * 5 : 0)) : hub; else hub = Math.min(1.1, hub + dt * 1.5); m.position.y = Y0 + h + hub; o.y0 = Y0 + h + hub; o.y1 = o.y0 + 1.5; }); } }
  // Bewegte Kloetze in der Kurve und vor dem Gruen
  block(7.4, 0.6, h, { quer: false, ph: 0 }); block(-3.6, -4, h, { ph: 1.2, tempo: 0.9 });
  // Prellholz vor dem Gruen
  for (const [u, v] of [[-7.6, -2.7], [-8.3, -5.3]]) { HZ.add(stumpf(0.3, 0.55, '#5f412b', 5), '#fff', [u, h + 0.22, v], [1, 1, 1], [0, u, 0], 0.03); B.solidCyl(u, v, 0.3, 0, h + 0.55); }

  // Teich mit Floss am Seil
  teich(B2.TEICH, -3.6, u => Math.abs(u + 1) < 0.75, [[-4.2, 0.6, 1], [-3.4, -0.7, 0], [2.1, 0.5, 1], [1.5, -0.8, 0], [-4.6, -0.3, 0]]);
  const q = [-1, 1.42], z = [-1, -1.42], y = B2.TEICH.y + 0.14, FL = new MB(R); for (let i = 0; i < 5; i++) FL.add(grobholz(1.02, 0.2, 0.2, pick(['#6b4a32', '#5d3f2a', '#74533a']), i + 41), '#fff', [(i - 2) * 0.21, 0, 0], [1, 1, 1], [i * 1.3, PI / 2, 0], 0.05); for (const s of [-1, 1]) FL.box('#cdb98f', [0, 0.1, s * 0.34], [1.06, 0.03, 0.06], [0, 0, 0], 0.03).cyl(HOLZ2, [s * 0.5, 0.42, 0.42 * -1], 0.035, 0.75, [0, 0, 0], { n: 7 }); FL.cyl(HOLZ2, [0, 0.62, -0.42], 0.03, 1.02, [0, 0, PI / 2], { n: 7 });
  const m = teilnetz(FL, W.holzmat, ...q, y), S = { t: -1, da: 0 }; for (const s of [-1, 1]) pfahl(-1.72, s * 2.05, -0.5, 1.15, 0.13, HOLZ2); seil([-1.72, 0.95, 2.05], [-1.72, 0.95, -2.05], 0.22, 0.02, '#cdb98f');
  const stell = (k, t) => { const [x, zz] = welt(q[0], lerp(q[1], z[1], k)); m.position.set(x, Y0 + y + Math.sin(t * 1.7) * 0.015, zz); m.rotation.x = Math.sin(t * 1.3) * 0.025; m.rotation.z = Math.sin(t * 1.1 + 1) * 0.03; }; let uhr = 0; bewegt.push(t => { uhr = t; });

  wildnis(W, B2, { felsen: 15, blumen: 5, buesche: 1 }); laterne(-7.6, 1.5); laterne(9.9, -2.4); laterne(-3.4, -6.7); bank(1.5, 6.9, PI); holzstoss(W, 11, 4.4, 0.5);
  grasrand(16, 11);
  void g; void boden; void HELL; void DUNKEL; void punkt; void ort; void MG; void fels;
  return { getragen: () => S.t >= 0, neu() { S.t = -1; }, fahrt(ball, dt, ton) {
    if (S.t < 0) { S.da = Math.max(0, S.da - dt * 0.4); stell(weich(S.da), uhr); if (S.da > 0) return false; const [u, v] = lokal(ball.p.x, ball.p.z); if (Math.abs(u + 1) < 0.6 && v < 2.0 && v > 0.7 && ball.p.y < Y0 + 1.1) { S.t = 0; ton(); } else return false; }
    S.t += dt; const k = weich(Math.min(1, Math.max(0, (S.t - 0.45) / 3))); stell(k, uhr); const [x, zz] = welt(q[0], lerp(q[1], z[1], k)), f = Math.min(1, dt * 9); ball.p.set(lerp(ball.p.x, x, S.t < 0.4 ? f : 1), lerp(ball.p.y, Y0 + y + 0.25, f), lerp(ball.p.z, zz, S.t < 0.4 ? f : 1)); ball.v.set(0, 0, 0); ball.ground = false;
    if (S.t > 3.6) { S.t = -1; S.da = 1; const [x1, z1] = welt(-1, -2.25); ball.p.set(x1, Y0 + h + 0.16, z1); ball.v.set(-Math.sin(MG.yaw) * 1.9 - Math.cos(MG.yaw) * 1.3, 0, -Math.cos(MG.yaw) * 1.9 + Math.sin(MG.yaw) * 1.3); } return true; } };
}

export function bahn3(W) {
  const { B, HZ, mach, abschlag, schild, wickel, laterne, bank, kasten, rund, balken, pfahl, seil, teilnetz, drehen, bewegt, grasrand, block, haeuschen, welt, lokal, R, pick, Y0, MG, fass } = W, HO = 0.42;
  mach([[-4.65, 1.6, 1.5], [-9.4, 1.6, 1.5], [-9.4, 4.4, 1.5], [-1, 4.4, 1.5], [2, 4.4, 0.9], [6.4, 4.4, 0.9], [7.8, 3, 0.9], [7.8, -3, 0.9], [6.4, -4.4, 0.9], [2, -4.4, 0.9], [-1, -4.4], [-5, -4.4], [-6.4, -5.6], [-11, -5.6], [-11, -0.4], [-6.4, -0.4], [-5, -1.6], [-1, -1.6], [2, -1.6, 0.9], [5, -1.6, 0.9], [5, 1.6, 0.9], [2, 1.6, 0.9], [-1, 1.6, 1.5], [-3.35, 1.6, 1.5]], 1, HO);
  abschlag(-8.3, 3, 1.5); schild(-10.6, 1.0, -PI / 2 + 0.45, 3, B3.par); wickel(-2.4, 4.63, 0, 1.7); wickel(3.4, -4.63, 0, 1.1, 4);

  // Bewegte Kloetze, versetzt im Takt
  block(-6.0, 3, 1.5, { ph: 0 }); block(-2.1, 3, 1.5, { ph: 2.2, farbe: '#3f5a6b' }); block(3.8, 3, 0.9, { ph: 1.1, tempo: 1.2 });
  // Drehkreuz in der Kurve
  { const M = new MB(R), l = 0.78, o = [0, 1].map(() => { const k = kasten(6.4, 0, 1.05, 1.05, 0.94, 1.36); k.hx = l; k.hz = 0.09; k.om = 0.7; return k; }); for (const w of [0, PI / 2]) M.add(grobholz(l * 2, 0.24, 0.17, '#74533a', 61), '#fff', [0, 0.24, 0], [1, 1, 1], [0, w, 0], 0.03); M.add(grobholz(0.75, 0.32, 0.32, '#5d3f2a', 62), '#fff', [0, 0.36, 0], [1, 1, 1], [0, 0, PI / 2], 0.03).cyl(EISEN, [0, 0.6, 0], 0.2, 0.06, [0, 0, 0], { n: 12 }); const m = teilnetz(M, W.holzmat, 6.4, 0, 0.9); rund(6.4, 0, 0.17, 0.6, 1.7); bewegt.push(t => { m.rotation.y = MG.yaw + t * 0.7; o.forEach((k, i) => drehen(k, 6.4, 0, t * 0.7 + i * PI / 2)); }); }
  // Fass und Stubben auf dem Weg nach unten
  fass(-2.6, -3.7, 0.62, 0.3); fass(-3.6, -2.3, 0.62, 0.3); HZ.add(stumpf(0.32, 0.55, '#5f412b', 7), '#fff', [-7.6, 0.52, -4.3], [1, 1, 1], [0, 1, 0], 0.03); B.solidCyl(-7.6, -4.3, 0.32, 0, 0.85);

  // Katapult: Rahmen, Wurfarm mit Loeffel, Gegengewicht aus Stein
  const pv = 0.05, py = 2.0; for (const s of [-1, 1]) { balken([-4 + s * 0.52, pv - 0.75, -0.2], [-4 + s * 0.52, pv, py + 0.12], 0.16, 0.14, HOLZ2, false); balken([-4 + s * 0.52, pv + 0.45, -0.2], [-4 + s * 0.52, pv, py + 0.12], 0.16, 0.14, HOLZ2, false); balken([-4 + s * 0.52, pv - 0.85, 0.15], [-4 + s * 0.52, pv + 0.8, 0.15], 0.18, 0.18, HOLZ, false); B.solidBox(-4 + s * 0.52, pv - 0.15, 0.09, 0.45, -0.2, py); balken([-4 + s * 0.58, 1.55, 1.75], [-4 + s * 0.58, 0.6, 1.72], 0.3, 0.1, HOLZ, true); } balken([-4.6, pv, py], [-3.4, pv, py], 0.13, 0.13, HOLZ2, false);
  const A = new MB(R); A.add(grobholz(2.0, 0.17, 0.17, '#6b4a32', 71), '#fff', [0, 0, 0.35], [1, 1, 1], [0, PI / 2, 0], 0.03); for (let i = 0; i < 9; i++) { const w = i / 9 * 2 * PI; A.box(HOLZ, [Math.cos(w) * 0.24, 0.05, 1.32 + Math.sin(w) * 0.24], [0.06, 0.16, 0.19], [0, -w, 0], 0.05); } A.cyl(HOLZ2, [0, -0.02, 1.32], 0.25, 0.05, [0, 0, 0], { n: 12 }); for (const [x, yy, zz, r] of [[0, -0.18, -0.72, 0.3], [0.14, -0.05, -0.62, 0.2]]) A.ball(STEIN[1], [x, yy, zz], r); A.box('#cdb98f', [0, 0, -0.62], [0.2, 0.2, 0.09], [0, 0, 0], 0.02).box('#cdb98f', [0, 0, 0.05], [0.2, 0.2, 0.1], [0, 0, 0], 0.02);
  const arm = teilnetz(A, W.holzmat, -4, pv, py), ruh = 0.36, wurf = -1.5, S = { t: -1, a: ruh, von: null }, ziel = [-7.3, -2.3], LAD = 1.0, SCHW = 0.2, FLUG = 1.15; let uhr = 0; bewegt.push((t, dt) => { uhr = t; if (S.t < 0 && S.a < ruh) S.a = Math.min(ruh, S.a + dt * 0.7); arm.rotation.x = S.a; });
  const spitze = () => { const v = pv + Math.cos(S.a) * 1.32 + Math.sin(S.a) * 0.18, [x, z] = welt(-4, v); return [x, Y0 + py - Math.sin(S.a) * 1.32 + Math.cos(S.a) * 0.18, z]; };

  wildnis(W, B3, { felsen: 18, blumen: 5, buesche: 1 }); laterne(-6.6, 5.6); laterne(9.0, 0.6); laterne(-3.2, -5.6); bank(3.2, 6, PI); holzstoss(W, -13, -4.5, 1.2); seil([-6.24, 1.84, 5.6], [-6.24, 1.8, 5.7], 0.01);
  grasrand(16, 11);
  void uhr;
  return { getragen: () => S.t >= 0, neu() { S.t = -1; }, fahrt(ball, dt, ton) {
    if (S.t < 0) { if (S.a < ruh) return false; const [u, v] = lokal(ball.p.x, ball.p.z); if (Math.abs(u + 4) < 0.5 && v < 1.62 && v > 0.9 && ball.p.y > Y0 + 1.2 && ball.p.y < Y0 + 2.4) S.t = 0; else return false; }
    S.t += dt; ball.ground = false; ball.v.set(0, 0, 0);
    if (S.t < LAD) { S.a = ruh + Math.sin(S.t * 40) * 0.012 * S.t; const p = spitze(), f = Math.min(1, dt * 10); ball.p.set(lerp(ball.p.x, p[0], f), lerp(ball.p.y, p[1], f), lerp(ball.p.z, p[2], f)); return true; }
    if (S.t < LAD + SCHW) { const k = (S.t - LAD) / SCHW; S.a = lerp(ruh, wurf, k * k); ball.p.set(...spitze()); S.von = null; return true; }
    S.a = wurf; if (!S.von) { S.von = spitze(); ton(); } const k = Math.min(1, (S.t - LAD - SCHW) / FLUG), [x, z] = welt(...ziel), y1 = Y0 + 0.3 + 0.16; ball.p.set(lerp(S.von[0], x, k), lerp(S.von[1], y1, k) + 2.6 * 4 * k * (1 - k) * 0.5, lerp(S.von[2], z, k)); ball.v.set((x - S.von[0]) / FLUG, -3, (z - S.von[2]) / FLUG);
    if (k >= 1) { S.t = -1; ball.v.multiplyScalar(0.4); ball.v.y = 1.2; } return true; } };
}
