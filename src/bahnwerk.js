// Setzt die in den Plaenen notierten Hindernisse. Jede Welt liefert ein Thema (Materialien und Koerper), die Mechanik ist ueberall gleich
import * as THREE from 'three';
import { clamp } from './karte.js';
import { grobholz, quader } from './holzwerk.js';
import { MB, EISEN } from './minigolf.js';
import { stampfer, drehkreuz, kluft, mitfahrt, gruppe, setz } from './hindernisse.js';
import { toon } from './bau.js';
import { sprungbrett, looping, trommel, stechpuppe } from './action.js';
const PI = Math.PI;
// Werkzeugkasten, der an einer Stelle der Bahn steht und in Laufrichtung (+u) schaut
export function dort(W, u, v, w) { const c = Math.cos(w), s = Math.sin(w), U = (a, b) => [u + a * c + b * s, v - a * s + b * c]; const T = { ...W, wurzel: W, MG: { ...W.MG, yaw: W.MG.yaw + w }, welt: (a, b) => W.welt(...U(a, b)), boden: (a, b) => W.boden(...U(a, b)), lokal: (x, z) => { const [p, q] = W.lokal(x, z), X = p - u, Z = q - v; return [X * c - Z * s, X * s + Z * c]; }, teil: (a, b, r) => W.teil(...U(a, b), r),
  kasten: (a, b, hu, hv, y0, y1, r = 0) => W.kasten(...U(a, b), hu, hv, y0, y1, w + r), rund: (a, b, r, y0, y1) => W.rund(...U(a, b), r, y0, y1), drehen: (o, a, b, r = 0) => W.drehen(o, ...U(a, b), w + r), fels: (a, b, r, h) => W.fels(...U(a, b), r, h), absolut: U, drehung: w,
  ort: (a, b, y = 0, r = 0, k = 1) => a === undefined ? W.ort(u, v, 0, w) : W.ort(...U(a, b), y, w + r, k) }; T.ort(); return T; }
// Gleitender Koerper, quer zur Bahn oder laengs
export function gleiter(T, { y = 0, koerper, quer = true, hub = 0.62, l = 0.87, h = 0.86, tempo = 1, ph = 0, u = 0, v = 0, schiene = '#3b2c20' }) { const { B, welt, Y0, bewegt } = T, m = setz(T, koerper, u, v, y), o = T.kasten(u, v, l / 2, l / 2, y - 0.1, y + h), weg = hub * 2 + l * 0.7, lage = t => { const s = Math.sin(t * tempo + ph) * 1.35; return hub * clamp(s - s * s * s * 0.09, -1, 1); }, ort2 = k => quer ? welt(u, v + k) : welt(u + k, v); for (const s of [-0.2, 0.2]) B.box(schiene, quer ? [u + s, y + 0.004, v] : [u, y + 0.004, v + s], quer ? [0.05, 0.012, weg] : [weg, 0.012, 0.05], [0, 0, 0], 0);
  bewegt.push(t => { const k = lage(t), [x, z] = ort2(k), [x1, z1] = ort2(lage(t + 0.01)); m.position.set(x, Y0 + y, z); o.x = x; o.z = z; o.vx = (x1 - x) / 0.01; o.vz = (z1 - z) / 0.01; }); }
// Pendel an einem hohen Rahmen, schwingt quer ueber die Bahn
function pendel(T, th, { y, ph = 0, tempo = 1.9 }) { const { pfahl, balken, B, MG, bewegt, welt, Y0, R, holzmat } = T, o = y + 3.1; for (const s of [-1, 1]) { pfahl(0, s * 2.08, -0.4, o + 0.15, 0.24, th.holz[1]); B.solidCyl(0, s * 2.08, 0.14, -0.4, o); balken([-0.6, s * 2.08, -0.1], [0, s * 2.08, y + 1.5], 0.12, 0.12, th.holz[1], false); } balken([0, -2.4, o], [0, 2.4, o], 0.28, 0.3, th.holz[0], false);
  const M = new MB(R), H = new MB(R), L = 2.62; H.add(grobholz(L - 0.35, 0.13, 0.13, th.holz[2] || th.holz[0], 9), '#fff', [0, -(L - 0.35) / 2, 0], [1, 1, 1], [0, 0, PI / 2], 0.04); M.cyl(EISEN, [0, 0, 0], 0.16, 0.34, [0, 0, PI / 2], { n: 12 }); const kopf = th.pendel?.(T) || gruppe([(() => { const K = new MB(R); K.ball('#4a4f55', [0, 0, 0], 0.4, [0, 0, 0], 3, 0.02); for (let i = 0; i < 10; i++) { const a = i * 2.4, q = 1 - 2 * (i + 0.5) / 10, r = Math.sqrt(1 - q * q); K.cone('#777d84', [Math.cos(a) * r * 0.44, q * 0.44, Math.sin(a) * r * 0.44], 0.07, 0.17, [Math.atan2(Math.sin(a) * r, q), 0, -Math.atan2(Math.cos(a) * r, 1)], 6); } return K; })(), toon()]); kopf.position.y = -L + 0.1; const m = gruppe([H, holzmat], [M, toon()]); m.add(kopf); setz(T, m, 0, 0, o); const k = T.kasten(0, 0, 0.36, 0.38, y, y + 0.85); void MG; void Y0;
  bewegt.push(t => { const a = q => Math.sin(q * tempo + ph) * 0.62, w = a(t), v = -Math.sin(w) * (L - 0.1), v1 = -Math.sin(a(t + 0.01)) * (L - 0.1), [x, z] = welt(0, v), [x1, z1] = welt(0, v1); m.rotation.x = w; k.x = x; k.z = z; k.vx = (x1 - x) / 0.01; k.vz = (z1 - z) / 0.01; }); }
// Slalom: halbe Querwaende abwechselnd links und rechts
function querwand(T, th, { y, seite = 1, breit = 1.45 }) { const v = seite * (1.4 - breit / 2); th.wand(T, 0, v, y, breit); T.B.solidBox(0, v, 0.17, breit / 2, y - 0.3, y + 1.5); }
const DINGE = {
  block: (T, th, o) => gleiter(T, { ...o, koerper: th.block(T) }),
  laengs: (T, th, o) => gleiter(T, { hub: 1.1, ...o, quer: false, koerper: th.block(T) }),
  paar: (T, th, o) => { for (const s of [-1, 1]) gleiter(T, { ...o, u: s * (o.abstand || 1.1), ph: (o.ph || 0) + (s > 0 ? PI : 0), koerper: th.block(T) }); },
  stampfer: (T, th, o) => stampfer(T, 0, 0, o.y, { n: o.n || 3, takt: o.takt || 0, koerper: th.gewicht(T), holz: th.holz }),
  kreuz: (T, th, o) => drehkreuz(T, 0, 0, o.y, { l: 1.05, holz: th.holz[2] || th.holz[0], tempo: o.tempo || 0.7 }),
  pendel, wand: querwand,
  slalom: (T, th, o) => { const n = o.n || 3, a = o.abstand || 1.9; for (let i = 0; i < n; i++) { const Q = dort(T, (i - (n - 1) / 2) * a, 0, 0); querwand(Q, th, { y: o.y, seite: i % 2 ? -1 : 1, breit: 1.5 }); } T.ort(); },
  enge: (T, th, o) => { for (const s of [-1, 1]) { th.wand(T, 0, s * 0.98, o.y, 0.84); T.B.solidBox(0, s * 0.98, 0.17, 0.42, o.y - 0.3, o.y + 1.5); } },
  stein: (T, th, o) => th.hindernis(T, 0, 0, o.y, o),
  drei: (T, th, o) => { for (const [a, b] of [[-0.75, 0], [0.55, 0.95], [0.55, -0.95]]) th.hindernis(T, a, b, o.y, o); },
  fuenf: (T, th, o) => { for (const [a, b] of [[-1.1, 0.7], [-1.1, -0.7], [0, 0], [1.1, 0.95], [1.1, -0.95]]) th.hindernis(T, a, b, o.y, o); },
  tor: (T, th, o) => th.tor(T, 0, 0, o.y, o), bogen: (T, th, o) => th.bogen(T, 0, 0, o.y, o),
  sprung: sprungbrett, looping, puppe: stechpuppe,
  prell: (T, th, o) => trommel(T, 0, 0, o.y, o.f),
  flipper: (T, th, o) => { for (const [a, b, f] of [[-1.7, 0.95], [-1.7, -0.95], [0, 0, '#2f4c78'], [1.7, 0.95], [1.7, -0.95]]) trommel(T, a, b, o.y, f); },
  kluft: (T, th, o) => kluft(T, [0, o.y0], [o.l, o.y1], 0, th.holz),
  // Schwungpfeile: leuchten und schieben den Ball an (die Kraft steht als schub in der Teilflaeche)
  pfeile: (T, th, o) => { const f = th.pfeil || '#ffd45a', n = o.n || 3; for (let i = 0; i < n; i++) for (const s of [-1, 1]) T.F.box(f, [(i - (n - 1) / 2) * 0.62 - 0.02, o.y + 0.012, s * 0.33], [0.13, 0.014, 0.82], [0, s * -0.75, 0], 0); },
};
// Kanone: der Ball rollt hinten hinein und wird zum Ziel geschossen
export function kanone(W, { von, ziel, hoehe = 2.6, dauer = 1.5 }, th = {}) { if (th.werfer) return th.werfer(W, von, ziel, hoehe, dauer); const { R, holzmat, rauch, punkt } = W, [u, v, y] = von, a = Math.atan2(ziel[1] - v, ziel[0] - u), M = new MB(R), H = new MB(R); for (let i = 0; i < 5; i++) M.cyl(i % 2 ? '#3d4248' : '#4b5157', [0, 0.5 + i * 0.16, -0.1 + i * 0.27], 0.36 - i * 0.025, 0.34, [1.03, 0, 0], { n: 18, top: 0.95 }); M.cyl('#5d646b', [0, 1.2, 1.1], 0.33, 0.12, [1.03, 0, 0], { n: 18 }).cyl('#0c0d0f', [0, 1.235, 1.16], 0.23, 0.05, [1.03, 0, 0], { n: 16 }); for (const s of [-1, 1]) { H.add(grobholz(1.5, 0.4, 0.13, '#6b4a32', 4 + s), '#fff', [s * 0.4, 0.42, 0.2], [1, 1, 1], [0, PI / 2, 0], 0.04); for (const z of [-0.3, 0.7]) H.cyl('#5d3f2a', [s * 0.55, 0.24, z], 0.25, 0.12, [0, 0, PI / 2], { n: 14 }).cyl('#43474c', [s * 0.62, 0.24, z], 0.07, 0.06, [0, 0, PI / 2], { n: 8 }); } const m = gruppe([M, toon()], [H, holzmat]); void rauch; void punkt;
  return mitfahrt(W, { wagen: m, pfad: [[u, v, y], [u + Math.cos(a) * 0.12, v + Math.sin(a) * 0.12, y], [u + Math.cos(a) * 0.24, v + Math.sin(a) * 0.24, y]], ziel, sitz: 0.45, tempo: 1, hoehe, dauer, start: [Math.cos(a) * 1.1, 1.25, Math.sin(a) * 1.1] }); }
// Vollstaendige Bahn aus dem Plan
export function bahnAusPlan(PL, th) { return W => { W.reiter = []; W.banden(); th.vorher?.(W, PL); const [s0, s1] = PL.LINIE, w = -(PL.dir || 0) * PI / 2, y0 = PL.TEILE[0].a[2]; { const T = dort(W, ...s0, w); T.abschlag(0, 0, y0); const seite = [-1, 1].map(s => [s, [[1.3, 2.4], [1.9, 2.5], [0.6, 2.5]].find(([a, b]) => !T.teil(a, b * s, 0.9))]).find(e => e[1]) || [-1, [-0.4, 2.5]]; W.ort(); const [u, v] = T.absolut(seite[1][0], seite[1][1] * seite[0]); W.schild(u, v, w - PI / 2 + 0.4 * -seite[0], PL.nr, PL.par, y0); (W.belegt ||= []).push([u, v, 1.5]); void s1; }
  for (const d of PL.DINGE) { const T = dort(W, d.u, d.v, d.w); (DINGE[d.n] || th[d.n])(T, th, { ...d.o, y: d.y }); } W.ort(); th.nachher?.(W, PL);
  const F = PL.fahrt; const R = W.reiter; if (!F) return R.length ? verbund(R) : {}; const f = { ...F, von: PL.MARKEN[F.von], ziel: PL.MARKEN[F.nach] }; const A = F.art === 'flug' ? flug(W, f, th) : kanone(W, f, th); return R.length ? verbund([A, ...R]) : A; }; }
// Mehrere Mitfahrten auf einer Bahn: es traegt immer hoechstens eine
const verbund = L => ({ getragen: () => L.some(r => r.getragen()), neu() { L.forEach(r => r.neu()); }, fahrt(ball, dt, ton) { const da = L.find(r => r.getragen()); if (da) return da.fahrt(ball, dt, ton); let an = false; for (const r of L) if (!an) an = r.fahrt(ball, dt, ton); return an; } });
// Flug: Ballon, Geist oder Drache hebt den Ball im Bogen ueber Banden und Hindernisse und setzt ihn am Ziel ab
function flug(W, { von: a, ziel: b, hoehe = 3.2, tempo = 6 }, th) { const m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], h = Math.max(a[2], b[2]) + hoehe; return mitfahrt(W, { wagen: th.flieger(W), pfad: [a, [...m(0.04), a[2] + 1.1], [...m(0.2), h * 0.85], [...m(0.5), h], [...m(0.8), h * 0.8], [...m(0.94), b[2] + 1.5]], ziel: b, sitz: th.fliegerSitz ?? 0.3, tempo, steh: true, hoehe: 0.3, dauer: 0.5 }); }
void quader; void THREE;
