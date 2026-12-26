// Bahnen aus einer Wegbeschreibung: Schritte wie "gerade", "links", "Raum" werden zu Teilflaechen, Linie und Banden
import { plan } from './minigolfplan.js';
// Jeder Schritt darf Hindernisse tragen: {d: [[Name, Stelle 0..1, seitlich, {Angaben}], ...]}
// schritte: ['bl' / 'br', Winkel, Innenradius] Bogen, ['g', Laenge, Hoehenaenderung, {glatt, zaeh, schub}] gerade, ['raum', Laenge, halbe Breite], ['l'] / ['r'] Ecke, ['luft', Laenge, Hoehenaenderung, {steg}] Kluft mit oder ohne Bruecke, ['loch', zurueck, seitlich]
export function weg({ start: [u, v, dir, y], w = 1.4, schritte, neben = [], luecken = [], ...rest }) {
  let wi = dir * Math.PI / 2; const DINGE = [], MARKEN = {}, KLUEFTE = [], TEILE = [], LINIE = [[u + Math.cos(wi) * 1.1, v + Math.sin(wi) * 1.1]], LUECKEN = [...luecken]; let LOCH, d = [Math.cos(wi), Math.sin(wi)]; const erst = dir, vor = L => { u += d[0] * L; v += d[1] * L; }, P = (l, q) => [u + d[0] * l - d[1] * q, v + d[1] * l + d[0] * q];
  const ding = (l, L, y0, y1) => { for (const [n, t = 0.5, s = 0, o = {}] of l || []) { const e = { n, u: u + d[0] * L * t - d[1] * s, v: v + d[1] * L * t + d[0] * s, y: y0 + (y1 - y0) * t, w: -wi, o }; if (n === 'marke') MARKEN[o] = [e.u, e.v, e.y]; else DINGE.push(e); } };
  for (const [art, a, b = 0, opt = {}] of schritte) {
    ding(opt.d, art === 'bl' || art === 'br' || art === 'l' || art === 'r' ? 2 * w : a, y, art === 'raum' ? y : y + b);
    if (art === 'g') { const A = [u, v, y]; vor(a); y = +(y + b).toFixed(4); TEILE.push({ a: A, b: [u, v, y], w, ...opt }); LINIE.push([u, v]); }
    else if (art === 'raum') { const c = Math.min(1.2, b - w + 0.01), A = [u, v, y], form = [P(0, -w), P(c, -b), P(a - c, -b), P(a, -w), P(a, w), P(a - c, b), P(c, b), P(0, w)]; LINIE.push(P(a / 2, 0)); vor(a); TEILE.push({ a: A, b: [u, v, y], w: b, form }); LINIE.push([u, v]); }
    else if (art === 'bl' || art === 'br') { const s = art === 'bl' ? 1 : -1, n = Math.max(1, Math.round(a / 18)), f = a / n * Math.PI / 180, ri = b || 1.2; for (let i = 0; i < n; i++) { const c = P(0, s * (ri + w)), q = P(0, s * w), p = P(0, -s * w), w2 = wi + s * f, dr = (x, z) => { const X = x - c[0], Z = z - c[1], C = Math.cos(s * f), S = Math.sin(s * f); return [c[0] + X * C - Z * S, c[1] + X * S + Z * C]; }, m = dr(u, v); TEILE.push({ a: [u, v, y], b: [...m, y], w, ueber: w * Math.sin(f / 2) + 0.02, form: s > 0 ? [q, p, dr(...p), dr(...q)] : [p, q, dr(...q), dr(...p)] }); LINIE.push(m); [u, v] = m; wi = w2; d = [Math.cos(wi), Math.sin(wi)]; } }
    else if (art === 'l' || art === 'r') { wi += (art === 'l' ? 1 : -1) * Math.PI / 2; const n = [Math.cos(wi), Math.sin(wi)], m = [u + d[0] * w, v + d[1] * w], E = (i, j) => [m[0] + (d[0] * i + n[0] * j) * w, m[1] + (d[1] * i + n[1] * j) * w]; TEILE.push({ a: [u, v, y], b: [u + d[0] * 2 * w, v + d[1] * 2 * w, y], w, form: [E(-1, 1), E(-1, -1), E(0, -1), E(1, 0), E(1, 1)] }); LINIE.push(m); u = m[0] + n[0] * w; v = m[1] + n[1] * w; d = n; }
    else if (art === 'luft') { const A = [u, v, y]; KLUEFTE.push({ u: u + d[0] * a / 2, v: v + d[1] * a / 2, wi, l: a }); LUECKEN.push([u, v, w + 0.01]); vor(a); DINGE.push({ n: opt.sprung ? 'sprung' : 'kluft', u: A[0], v: A[1], y: 0, w: -wi, o: { l: a, y0: A[2], y1: y + b } }); if (opt.steg) TEILE.push({ a: A, b: [u, v, y + b], w: opt.steg, neben: 1, art: 'bohle' }); LUECKEN.push([u, v, w + 0.01]); y = +(y + b).toFixed(4); LINIE.push([u, v]); }
    else if (art === 'loch') { const q = P(-a, b); LOCH = [q[0], q[1], y]; LINIE.pop(); LINIE.pop(); LINIE.push(q); }
  }
  return plan({ ...rest, dir: erst, DINGE, MARKEN, KLUEFTE, LINIE, LOCH, LUECKEN, TEILE: [...TEILE, ...neben.map(t => ({ neben: 1, art: 'bohle', ...t }))] });
}
// Kurzform: nur Mitte, Drehung und Schritte angeben, der Grundriss wird selbst zentriert und vermessen
export function bahn({ mitte: [x, z], yaw = 0, y = 0.3, dir = 0, schritte, nr, ...r }) {
  const f = (u, v) => weg({ nr, name: 'Bahn ' + nr, x, z, yaw, su: 1, sv: 1, r: 1, ...r, schritte, start: [u, v, dir, y] }), P = f(0, 0), B = [99, 99, -99, -99];
  for (const t of P.TEILE) for (const [u, v] of t.form || [t.a, t.b]) { const w = t.form ? 0 : t.w; B[0] = Math.min(B[0], u - w); B[1] = Math.min(B[1], v - w); B[2] = Math.max(B[2], u + w); B[3] = Math.max(B[3], v + w); }
  const Q = f(-(B[0] + B[2]) / 2, -(B[1] + B[3]) / 2); Q.su = (B[2] - B[0]) / 2 + 1.5; Q.sv = (B[3] - B[1]) / 2 + 1.5; Q.r = Math.max(10, Math.min(15, Math.hypot(Q.su, Q.sv) * 0.62)); return Q;
}
// Aussenkanten aller Teilflaechen als zusammenhaengende Zuege; Innenseite liegt links der Laufrichtung
export function umriss({ TEILE, LUECKEN = [] }) {
  const F = TEILE.filter(t => !t.neben).map(t => { const [au, av, ay] = t.a, [bu, bv, by] = t.b, L = Math.hypot(bu - au, bv - av), du = (bu - au) / L, dv = (bv - av) / L; let p = t.form || [[au + dv * t.w, av - du * t.w], [bu + dv * t.w, bv - du * t.w], [bu - dv * t.w, bv + du * t.w], [au - dv * t.w, av + du * t.w]], A = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; A += q[0] * r[1] - r[0] * q[1]; }); if (A < 0) p = [...p].reverse(); return { p, y: (u, v) => ay + (by - ay) * ((u - au) * du + (v - av) * dv) / L }; });
  const drin = (f, u, v) => f.p.every((a, i) => { const b = f.p[(i + 1) % f.p.length]; return (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]) > -1e-6; });
  const S = [], stufen = [];
  for (const f of F) f.p.forEach((a, i) => { const b = f.p[(i + 1) % f.p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, T = [0, L], p = t => [a[0] + du * t, a[1] + dv * t];
    for (const g of F) if (g !== f) for (const q of g.p) { const t = (q[0] - a[0]) * du + (q[1] - a[1]) * dv; if (t > 0.01 && t < L - 0.01 && Math.abs((q[0] - a[0]) * dv - (q[1] - a[1]) * du) < 0.02) T.push(t); }
    for (const [u, v, r] of LUECKEN) { const t = (u - a[0]) * du + (v - a[1]) * dv, q = Math.abs((u - a[0]) * dv - (v - a[1]) * du); if (q < 0.2) for (const s of [t - r, t + r]) if (s > 0.01 && s < L - 0.01) T.push(s); }
    T.sort((x, y) => x - y); for (let k = 1; k < T.length; k++) { if (T[k] - T[k - 1] < 0.02) continue; const m = p((T[k] + T[k - 1]) / 2), o = [m[0] + dv * 0.06, m[1] - du * 0.06], nb = F.find(g => g !== f && drin(g, o[0], o[1])), A = p(T[k - 1]), B = p(T[k]), s = [[...A, f.y(...A)], [...B, f.y(...B)]];
      if (nb) { if (f.y(...m) - nb.y(...o) > 0.12) stufen.push(s); continue; } if (LUECKEN.some(([u, v, r]) => Math.hypot(m[0] - u, m[1] - v) < r)) { stufen.push(s); continue; } S.push(s); } });
  // Stuecke aneinanderhaengen, gerade Fortsetzungen zusammenfassen
  const nah = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03 && Math.abs(a[2] - b[2]) < 0.05, zuege = []; while (S.length) { const z = [...S.shift()]; for (let neu = true; neu;) { neu = false; for (let i = 0; i < S.length; i++) if (nah(z.at(-1), S[i][0])) { z.push(S.splice(i, 1)[0][1]); neu = true; break; } else if (nah(z[0], S[i][1])) { z.unshift(S.splice(i, 1)[0][0]); neu = true; break; } } zuege.push(z); }
  const gerade = (a, b, c) => { const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]); return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 0.01 * l1 * l2 && Math.abs((b[2] - a[2]) / l1 - (c[2] - b[2]) / l2) < 0.01; };
  return { stufen, zuege: zuege.map(z => { const zu = nah(z[0], z.at(-1)); if (zu) { z.pop(); let k = 0, L = 0; z.forEach((a, i) => { const b = z[(i + 1) % z.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; k = i; } }); const a = z[k], b = z[(k + 1) % z.length], m = [0, 1, 2].map(i => (a[i] + b[i]) / 2); z = [m, ...z.slice(k + 1), ...z.slice(0, k + 1), m]; } for (let i = z.length - 2; i > 0; i--) if (gerade(z[i - 1], z[i], z[i + 1])) z.splice(i, 1); return { punkte: z, zu }; }) };
}
