// Golfbahnen auf der Neuschwanstein-Karte: Rasenband mit Einfassung, Loch, Fahne. Laengen in Einheiten (2 = 1 Meter).
// Bahnen im Schloss sind nur da, solange man sie spielt (Feld "bahn" an Boeden und Hindernissen). Die Bachbahn steht immer.
import * as THREE from 'three';
import * as K from './karte.js';
import { Bau, toon, U } from '../bau.js';
import { addCollider } from '../karte.js';
import { NOISE } from '../natur.js';
import { belege } from './bauten.js';
const { lerp, clamp, M } = K, HOLZ = '#9a6b3e', HOLZ2 = '#7f5530', STEIN = '#c9bba0', STEIN2 = '#b3a58b';
const wq = 12 * Math.PI / 180, W2 = (a, b) => [62.6 + a * Math.cos(wq) + b * Math.sin(wq), -9.6 - a * Math.sin(wq) + b * Math.cos(wq)];

// Punkte [x, z, halbe Breite, y?] zu einer weichen Linie mit gleichmaessigen Schritten machen
function weich(pts, schritt = 1.6) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[3] ?? 0, p[1])), false, 'centripetal'), n = pts.length - 1, L = c.getLengths(n * 40), ges = L.at(-1), m = Math.max(2, Math.round(ges / schritt)), o = [], v = new THREE.Vector3(); let j = 0;
  for (let i = 0; i <= m; i++) { const s = i / m * ges; while (j < L.length - 2 && L[j + 1] < s) j++; const t = Math.min(1, (j + (s - L[j]) / (L[j + 1] - L[j] || 1)) / (n * 40)), k = Math.min(n - 1, Math.floor(t * n)); c.getPoint(t, v); o.push({ x: v.x, z: v.z, y: v.y, w: lerp(pts[k][2], pts[k + 1][2], t * n - k) }); }
  return o;
}
const messen = l => { let s = 0; l.forEach((p, i) => { if (i) s += Math.hypot(p.x - l[i - 1].x, p.z - l[i - 1].z); p.s = s; }); return l; };
const richtung = (l, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / d, (b.z - a.z) / d]; };

export const BAHNEN = [];
export function bahnenBauen(scene) {
  const R = K.rng(77), rasen = toon({ side: THREE.DoubleSide }, { vertPars: 'varying vec2 vT; varying vec3 vWo;', vert: 'vT = uv; vWo = position;', fragPars: 'varying vec2 vT; varying vec3 vWo;' + NOISE, frag: `{ float w = fwidth(vT.y), st = smoothstep(-w, w, sin(vT.y * 1.2)), n = vn(vWo.xz * 9.) * .5 + vn(vWo.xz * 24.) * .5, nah = 1. - smoothstep(.05, .3, w); diffuseColor.rgb *= mix(.90, 1.08, st) * mix(1., .84 + .32 * n, nah) * (.95 + .1 * vn(vWo.xz * .7)); diffuseColor.rgb *= 1. - .28 * smoothstep(.86, 1., abs(vT.x)); }` });
  const wehen = toon({ side: THREE.DoubleSide }, { see: false, vert: 'float fa = uv.x; transformed.y += sin(uTime * 5. - fa * 5.) * .12 * fa; transformed.z += cos(uTime * 4. - fa * 4.) * .22 * fa;' });

  // eine Bahn aus Teilstuecken: { l: Linie, rand: Hoehe der Einfassung oder 0, art: 'holz' | 'stein', rasen, wasser }
  function bahn(id, name, par, teile, immer, tipp) {
    const g = new THREE.Group(), B = new Bau(R), P = [], N = [], UV = [], C = [], marke = immer ? undefined : id, gruen = new THREE.Color(); let s0 = 0; const linie = [];
    const deck = d => K.addDeck({ ...d, bahn: marke }), klotz = (x, z, hx, hz, yaw, y0, y1) => addCollider({ x, z, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), y0, y1, bahn: marke });
    const balken = (a, b, ya, yb, dick, hoch, c, tief = 0.25) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return; const yaw = -Math.atan2(dz, dx), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, my = (ya + yb) / 2, st = Math.atan2(yb - ya, L); B.box(c, [mx, my + (hoch - tief) / 2, mz], [L * 1.03 + 0.04, hoch + tief, dick], [0, yaw, st], 0.05); klotz(mx, mz, L / 2 + 0.03, dick / 2, yaw, Math.min(ya, yb) - tief, my + hoch); };
    teile.forEach((t, ti) => { const l = messen(t.l), farbe = t.farbe || '#6cb846';
      const rechts = l.map((p, i) => { const [dx, dz] = richtung(l, i); return [-dz, dx]; });
      if (t.rasen !== false) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], ra = rechts[i - 1], rb = rechts[i], q = (p, r, s) => [p.x + r[0] * p.w * s, p.y, p.z + r[1] * p.w * s]; gruen.set(farbe); const v = [q(a, ra, -1), q(a, ra, 1), q(b, rb, 1), q(b, rb, -1)], u = [[-1, s0 + a.s], [1, s0 + a.s], [1, s0 + b.s], [-1, s0 + b.s]]; const st = (b.y - a.y) / (b.s - a.s || 1), nl = Math.hypot(st, 1), [dx, dz] = richtung(l, i); for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...v[k]); N.push(-dx * st / nl, 1 / nl, -dz * st / nl); UV.push(...u[k]); C.push(gruen.r, gruen.g, gruen.b); }
          const L = Math.hypot(b.x - a.x, b.z - a.z), ex = (b.x - a.x) / L, ez = (b.z - a.z) / L, turn = Math.abs(ra[0] * rb[1] - ra[1] * rb[0]), o = 0.12 + Math.max(a.w, b.w) * turn * 0.7; deck({ a: [a.x - ex * o, a.z - ez * o, a.y - st * o], b: [b.x + ex * o, b.z + ez * o, b.y + st * o], w: Math.max(a.w, b.w) + 0.1 });
          if (t.hoch) { const yaw = -Math.atan2(ez, ex), sti = Math.atan2(b.y - a.y, L); B.box(HOLZ2, [(a.x + b.x) / 2, (a.y + b.y) / 2 - 0.2, (a.z + b.z) / 2], [L * 1.06, 0.3, (a.w + b.w) + 0.3], [0, yaw, sti], 0.08); } }
      if (t.rand) for (const s of [-1, 1]) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = t.dick || 0.34, q = (p, r) => [p.x + r[0] * (p.w + d / 2) * s, p.z + r[1] * (p.w + d / 2) * s]; if (t.luecke?.(a, s)) continue; balken(q(a, rechts[i - 1]), q(b, rechts[i]), a.y, b.y, d, t.rand, t.art === 'stein' ? (i % 2 ? STEIN : STEIN2) : (i % 3 ? HOLZ : HOLZ2)); }
      for (const [ende, i, vz] of [['anfang', 0, -1], ['ende', l.length - 1, 1]]) if (t[ende]) { const p = l[i], r = rechts[i], [dx, dz] = richtung(l, i), d = t.dick || 0.34, x = p.x + dx * vz * d / 2, z = p.z + dz * vz * d / 2, w = p.w + d; balken([x - r[0] * w, z - r[1] * w], [x + r[0] * w, z + r[1] * w], p.y, p.y, d, t.rand || 0.45, t.art === 'stein' ? STEIN : HOLZ); }
      // Stuetzen bis zum Boden
      if (t.hoch) for (let i = 0; i < l.length; i += 4) for (const s of [-1, 1]) { const p = l[i], x = p.x + rechts[i][0] * (p.w + 0.1) * s, z = p.z + rechts[i][1] * (p.w + 0.1) * s, h = K.roh(x, z) - 0.8; if (p.y - h > 1) { B.cyl(HOLZ2, [x, (p.y + h) / 2 - 0.2, z], 0.17, p.y - h, [0, 0, 0], { n: 7 }); addCollider({ x, z, r: 0.17, y0: h, y1: p.y - 0.4, bahn: marke }); if (s > 0 && p.y - h > 3) { const x2 = p.x - rechts[i][0] * (p.w + 0.1), z2 = p.z - rechts[i][1] * (p.w + 0.1), L = Math.hypot(x2 - x, z2 - z), hh = Math.min(p.y - h - 1, 4); B.box(HOLZ2, [(x + x2) / 2, p.y - 0.6 - hh / 2, (z + z2) / 2], [Math.hypot(L, hh), 0.16, 0.12], [0, -Math.atan2(z2 - z, x2 - x), Math.atan2(hh, L)], 0.04); } } }
      if (t.wasser) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; K.RINNEN.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, ha: a.y + 0.42, hb: b.y + 0.42, b: a.w, L: Math.hypot(b.x - a.x, b.z - a.z), v: t.wasser }); }
      if (immer) l.forEach((p, i) => { if (i) { const a = l[i - 1]; K.ohneGras({ ax: a.x, az: a.z, bx: p.x, bz: p.z }, p.w); } for (let d = -p.w - 5; d <= p.w + 5; d += 4) for (const e of [-4, 0, 4]) belege(p.x + rechts[i][0] * d + rechts[i][1] * e, p.z + rechts[i][1] * d - rechts[i][0] * e); });
      l.forEach(p => linie.push({ x: p.x, y: p.y, z: p.z, w: p.w + (t.frei || 0), s: s0 + p.s, frei: t.frei, mulde: t.mulde })); s0 += l.at(-1).s; if (ti < teile.length - 1) s0 += Math.hypot(teile[ti + 1].l[0].x - l.at(-1).x, teile[ti + 1].l[0].z - l.at(-1).z); });
    // Abschlag, Loch und Fahne
    const l0 = teile[0].l, e = teile.at(-1).l, a = l0[1], le = e.at(-1), k = e.findIndex(p => p.s > le.s - Math.max(2.4, le.w * 1.0)), lp = e[Math.max(0, k)], loch = { x: lp.x, y: lp.y, z: lp.z, r: 0.33 };
    const [tx, tz] = richtung(l0, 1); for (const s of [-1, 1]) B.ball('#e2b13c', [a.x - tz * s * (a.w - 0.45), a.y + 0.12, a.z + tx * s * (a.w - 0.45)], 0.16);
    const sch = new THREE.Mesh(new THREE.CircleGeometry(loch.r, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#12180f', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), ring = new THREE.Mesh(new THREE.RingGeometry(loch.r, loch.r + 0.05, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fdf8e8', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); for (const m of [sch, ring]) { m.position.set(loch.x, loch.y + 0.012, loch.z); g.add(m); }
    const fahne = new THREE.Group(), F = new Bau(R); F.cyl('#f6f0de', [0, 2.6, 0], 0.045, 5.2, [0, 0, 0], { n: 8 }).ball('#e2b13c', [0, 5.25, 0], 0.11); const fm = new THREE.Mesh(F.geometry(), toon({}, { see: false })), tuch = new THREE.PlaneGeometry(1.9, 1.05, 14, 3).translate(0.98, 4.6, 0); { const p = tuch.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) - 0.03) / 1.9; p.setY(i, 4.6 + (p.getY(i) - 4.6) * (1 - u * 0.75)); const f = new THREE.Color('#d8402d'); c.push(f.r, f.g, f.b); } tuch.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
    const tm = new THREE.Mesh(tuch, wehen); fm.castShadow = tm.castShadow = true; tm.frustumCulled = false; fahne.add(fm, tm); fahne.position.set(loch.x, loch.y, loch.z); g.add(fahne);
    if (P.length) { const h = new THREE.BufferGeometry(); for (const [n, d, k2] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2], ['color', C, 3]]) h.setAttribute(n, new THREE.Float32BufferAttribute(d, k2)); const m = new THREE.Mesh(h, rasen); m.receiveShadow = true; m.name = 'boden'; g.add(m); }
    const o = { id, name, par, tipp, immer, g, B, balken, klotz, deck, loch, fahne, linie, laenge: Math.round(s0 / M), start: { x: a.x, z: a.z, y: a.y + 1, yaw: Math.atan2(-tx, -tz), name } };
    o.fertig = () => { const m = new THREE.Mesh(B.geometry(), toon()); m.castShadow = m.receiveShadow = true; g.add(m); g.visible = !!immer; scene.add(g); BAHNEN.push(o); };
    return o;
  }
  // Schlossbahn: Punkte in Schlossmetern, Hoehe wird vom Boden abgenommen
  const burg = (pts, y0) => { let y = K.BURG.hi + y0 * M; const l = weich(pts.map(([u, v, w]) => [...K.vonUV(u, v), w * M])); for (const p of l) { y = K.groundAt(p.x, p.z, y + 0.7); let h = y; for (const s of [-0.8, 0.8]) for (const [dx, dz] of [[1, 0], [0, 1]]) { const q = K.groundAt(p.x + dx * s, p.z + dz * s, y + 0.4); if (Math.abs(q - y) < 0.3) h = Math.max(h, q); } p.y = h + 0.05; } return l; }, L0 = (K.BURG.lo - K.BURG.hi) / M;

  // 1: vom unteren Hof ueber die Rampe durch die Saeulenhalle
  let b = bahn('koenig', 'Der Königsweg', 8, [{ l: burg([[-50, -14.4, 1.5], [-42, -14.4, 1.5], [-36, -12.6, 1.5], [-31, -9.4, 1.5], [-22, -9, 1.5], [-12, -9, 1.5], [-4, -6.6, 1.5], [4, -6, 1.5], [12, -7, 1.5], [18, -7.5, 1.5], [30, -7.5, 1.6], [48, -7.5, 1.6], [W2(-11, 0)[0], W2(-11, 0)[1], 1.6], [...W2(-4, 0), 2.2], [...W2(3.4, 0), 3]], L0), rand: 0.34, art: 'stein', anfang: 1, ende: 1 }], false, 'Mit Schwung die Rampe hoch, am Drehkreuz vorbei, dann durch die Säulenhalle.');
  const pfosten = (u, v, y, r = 0.42, h = 1.1) => { const [x, z] = K.vonUV(u, v), yy = K.BURG.hi + y * M; b.B.cyl('#8f5f36', [x, yy + h / 2, z], r, h, [0, 0, 0], { n: 14 }).cyl('#5a5651', [x, yy + h * 0.25, z], r * 1.04, 0.09, [0, 0, 0], { n: 14 }).cyl('#5a5651', [x, yy + h * 0.78, z], r * 1.04, 0.09, [0, 0, 0], { n: 14 }); addCollider({ x, z, r, y0: yy - 0.2, y1: yy + h, bahn: b.id }); };
  pfosten(-42, -14.1, L0); pfosten(1, -5.6, 0); pfosten(27, -7.9, 0); pfosten(38, -6.9, 0);
  { // Drehkreuz: zwei Balken auf einer Nabe, schieben den Ball beim Drehen mit
    const [qx, qz] = K.vonUV(-9, -8.2), p = b.linie.reduce((m, q) => Math.hypot(q.x - qx, q.z - qz) < Math.hypot(m.x - qx, m.z - qz) ? q : m), D = new Bau(R), arme = [0, 1].map(i => { const c = { x: p.x, z: p.z, hx: 2.05, hz: 0.14, c: 1, s: 0, y0: p.y + 0.05, y1: p.y + 0.6, bahn: b.id, om: 0.9, w0: i * Math.PI / 2 }; addCollider(c); return c; });
    for (const i of [0, 1]) D.box(i ? HOLZ : '#b5482f', [0, 0.33, 0], [4.1, 0.5, 0.28], [0, i * Math.PI / 2, 0], 0.05); D.cyl(HOLZ2, [0, 0.55, 0], 0.3, 1.1, [0, 0, 0], { n: 12 }).ball('#e2b13c', [0, 1.2, 0], 0.2);
    const m = new THREE.Mesh(D.geometry(), toon()); m.castShadow = m.receiveShadow = true; m.position.set(p.x, p.y, p.z); b.g.add(m); let w = 0;
    b.dreh = dt => { w += 0.9 * dt; m.rotation.y = w; for (const c of arme) { c.c = Math.cos(w + c.w0); c.s = Math.sin(w + c.w0); } }; b.dreh(0); }
  b.fertig();

  // 2: Hochebene, Holzrutsche in die Poellat, Stroemung unter der Marienbruecke, Rinne zum Gruen
  const eben = l => { const h = l.map(p => { let m = -1e9; for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) m = Math.max(m, K.roh(p.x + dx * p.w, p.z + dz * p.w)); return m + 0.12; }); for (let r = 0; r < 12; r++) for (let i = 1; i < h.length - 1; i++) h[i] = Math.max(h[i], (h[i - 1] + h[i + 1]) / 2 * 0.6 + h[i] * 0.4); l.forEach((p, i) => { p.y = h[i]; }); return l; };
  const fluss = K.BAECHE.filter(q => q.b > 3).sort((p, q) => q.p.length - p.p.length)[0], nahI = (x, z) => fluss.p.reduce((m, q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], i0 = nahI(979, 402), i1 = nahI(987.5, 314); K.tempo(fluss, i0 - 6, i1 + 1, 5.5);
  const oben = eben(weich([[929, 512, 2.6], [927, 498, 2.6], [932, 484, 2.6], [942, 474, 2.6], [943, 463, 2.6], [937, 452, 2.6], [941, 441, 2.6], [950, 435, 2.2]])), yo = oben.at(-1).y;
  const rutsche = weich([[950, 435, 2.2, yo], [954.5, 432, 2, yo - 0.35], [958.5, 428.5, 1.9, yo - 1.9], [966, 420, 1.8, yo - 7.6], [972.5, 410, 1.8, yo - 13.6], [977, 400, 1.8, fluss.h[i0] + 0.7]]);
  const treib = fluss.p.slice(i0, i1 + 1).map((q, i) => ({ x: q[0], z: q[1], y: fluss.h[i0 + i], w: 3.4 })), m = treib.at(-1), wy = m.y - 0.42;
  const rin = weich([[m.x, m.z, 0.8, wy], [990, 303, 0.8, wy - 0.2], [991, 290, 0.8, wy - 0.8], [991, 277, 0.8, wy - 1.7], [986, 267, 0.8, wy - 2.9], [974, 261.5, 0.8, wy - 5], [958, 257.5, 0.8, wy - 7.3], [950, 254.5, 0.8, wy - 8.2], [943, 250, 0.8, wy - 9.4], [937, 243, 0.8, wy - 12], [931.5, 235.5, 0.8, wy - 14.8]]), re = rin.at(-1);
  const gr = weich([[re.x - 0.9, re.z - 1.1, 2.2, re.y - 0.25], [925, 231.5, 3.4, re.y - 0.3], [914, 230.5, 3.6, re.y - 0.3]]);
  b = bahn('bach', 'Durch die Pöllat', 5, [{ l: oben, rand: 0.5, anfang: 1 }, { l: rutsche, rand: 1.3, hoch: 1, farbe: '#b08a55' }, { l: treib, rasen: false, frei: 5 }, { l: rin, rand: 1.1, hoch: 1, dick: 0.26, farbe: '#8a6238', wasser: 6.5, frei: 1 }, { l: gr, rand: 0.6, hoch: 1, ende: 1 }], true, 'Triff die Holzrutsche. Danach trägt dich der Bach.');
  { const p = treib.at(-1), i = i1, [dx, dz] = [fluss.p[i][0] - fluss.p[i - 2][0], fluss.p[i][1] - fluss.p[i - 2][1]], L = Math.hypot(dx, dz), ex = dx / L, ez = dz / L; // zwei Baumstaemme lenken den Ball in die Rinne
    for (const s of [-1, 1]) { const auss = [p.x - ez * s * 4.6 - ex * 5.2, p.z + ex * s * 4.6 - ez * 5.2], inn = [p.x - ez * s * 0.92, p.z + ex * s * 0.92]; b.balken(auss, inn, p.y - 0.1, p.y - 0.1, 0.5, 0.75, HOLZ, 0.8); }
    const g0 = gr[0]; for (const s of [-1, 1]) { const [a, c] = richtung(gr, 0); b.balken([g0.x - c * s * 0.95, g0.z + a * s * 0.95], [g0.x - c * s * 2.5, g0.z + a * s * 2.5], g0.y, g0.y, 0.34, 0.6, HOLZ); } }
  b.fertig();

  // 3: aus dem Saengersaal die Wendelrampe hinab in den Thronsaal
  const [cu, cv] = W2(-6.6, 15.9), dt = W2(-6.6, 10.6), zu = Math.atan2(dt[1] - cv, dt[0] - cu), hi = K.BURG.hi, saal = burg([[23.6, -7.5, 1.6], [36, -7.5, 1.6], [48, -7.5, 1.5], [...W2(-11, 0), 1.5], [...W2(-8, 1.2), 1.4], [...W2(-6.6, 4.4), 1.3], [...W2(-6.6, 8), 1.3], [...W2(-6.6, 11.6), 1.2]], 24), n = 78, sp = [];
  for (let i = 0; i <= n - 1; i++) { const a = zu - i / n * 3 * 6.2832, [x, z] = K.vonUV(cu + Math.cos(a) * 2.75, cv + Math.sin(a) * 2.75); sp.push({ x, z, y: hi + (24 - i / n * 12) * M + 0.05, w: 1.7 * M }); }
  b = bahn('turm', 'Die Wendelrampe', 6, [{ l: saal, rand: 0.34, art: 'stein', anfang: 1 }, { l: sp, mulde: 1 }, { l: burg([[...W2(-6.6, 11.6), 1.3], [...W2(-6.6, 8), 1.3], [...W2(-6.2, 4.4), 1.5], [...W2(-3.6, 1.2), 2], [...W2(0, 0), 2.4], [...W2(3.4, 0), 2.6]], 12), rand: 0.55, art: 'stein', ende: 1 }], false, 'Gefühlvoll durch die Turmtür, dann rollt der Ball von allein.');
  { const y = hi + 12 * M + 0.05, P = (r, a) => K.vonUV(cu + Math.cos(zu + a) * r, cv + Math.sin(zu + a) * r), p = P(4.7, 0), q = P(1.5, 0); b.balken(P(0.9, 0.28), P(4.5, -0.36), y, y, 0.4, 1.3, HOLZ, 0.9); // schraeges Brett lenkt den Ball durch die Tuer
    b.deck({ a: [...p, y], b: [...q, y], w: 1.25 * M }); b.B.box('#6cb846', [(p[0] + q[0]) / 2, y - 0.04, (p[1] + q[1]) / 2], [Math.hypot(p[0] - q[0], p[1] - q[1]), 0.08, 2.5 * M], [0, -Math.atan2(q[1] - p[1], q[0] - p[0]), 0], 0.02); const e = zu + 0.5, y2 = hi + (24 + 0.5 / 6.2832 * 4) * M, Q = r => K.vonUV(cu + Math.cos(e) * r, cv + Math.sin(e) * r); b.balken(Q(0.9), Q(4.5), y2, y2, 0.4, 0.9, HOLZ, 0.8); } b.fertig();

  // 4: kurzer Gang mit scharfer Ecke ins Ritterhaus
  b = bahn('gang', 'Der Rittergang', 5, [{ l: burg([[-25, 1.75, 0.8], [-20, 1.75, 0.8], [-8, 1.75, 0.8], [5.6, 1.75, 0.8], [7.9, 2.3, 0.85], [8.3, 4, 0.85], [6.6, 4.98, 0.75], [2, 4.95, 0.75], [-5, 4.95, 0.75], [-8.6, 5.6, 1]], L0), rand: 0.34, art: 'stein', anfang: 1, ende: 1 }], false, 'Den Gang hinauf und über die Bande ins Ritterhaus.'); b.fertig();
  return BAHNEN;
}
// Lage auf der Bahn: Abstand zur Mittellinie, Fortschritt, Hoehe
export function lage(b, p) { let best = null; const l = b.linie; for (let i = 1; i < l.length; i++) { const a = l[i - 1], c = l[i], dx = c.x - a.x, dz = c.z - a.z, L = dx * dx + dz * dz || 1, t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / L), y = lerp(a.y, c.y, t), d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t), e = Math.hypot(d, Math.max(0, Math.abs(p.y - y) - 0.8)); if (!best || e < best.e) best = { e, d, y, w: lerp(a.w, c.w, t), s: lerp(a.s, c.s, t), frei: c.frei, mulde: a.mulde && c.mulde, i, dx, dz, qx: p.x - a.x - dx * t, qz: p.z - a.z - dz * t }; } const n = l.length - 1, vor = (e, f) => { const L = Math.hypot(e.x - f.x, e.z - f.z) || 1; return ((p.x - e.x) * (e.x - f.x) + (p.z - e.z) * (e.z - f.z)) / L; }; // hinter Anfang oder Ende ist auch Aus
  best.auf = best.d < best.w + 0.35 && !(best.i === n && vor(l[n], l[n - 1]) > 0.3) && !(best.i === 1 && vor(l[0], l[1]) > 0.3) && p.y > best.y - 1.2 && p.y < best.y + 6; return best; }
