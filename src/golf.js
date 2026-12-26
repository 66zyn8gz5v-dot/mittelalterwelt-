// Golfspiel: zielen, Kraft waehlen, Bahnwertung, Zuruecksetzen, Einlochen
import * as THREE from 'three';
import { zielpfeil } from './pfeil.js';
import { LOCHTIEFE } from './minigolf.js';
const $ = id => document.getElementById(id), VMAX = 25, KEY = 'mittelalterwelt-golf';
let best = {}; try { best = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* ohne Speicher geht es auch */ }
export const tempoAus = k => 1.4 + Math.pow(k, 1.35) * (VMAX - 1.4);
export function golf({ ball, RAD, setzen, ansicht, meldung, ton }) {
  const G = { an: false, b: null, schlaege: 0, bereit: false, laden: 0, kraft: 0, fertig: false, weg: false, welt: null, runde: null }, letzte = new THREE.Vector3(); let ruhe = 0, abseits = 0, nass = 0, zeit = 0, tGeladen = 0;
  // Zielpfeil
  const pfeil = zielpfeil(); pfeil.visible = false; G.pfeil = pfeil;
  const wer = () => G.runde && G.runde.leute[G.runde.dran];
  const tafel = () => { if (!G.b) return; const r = G.runde; $('g-liste').hidden = !r; if (r) { $('g-liste').textContent = ''; r.leute.forEach((s, i) => { const e = document.createElement('li'), n = document.createElement('b'); e.style.setProperty('--f', s.farbe); if (i === r.dran && !G.fertig) e.className = 'dran'; n.textContent = s.name; e.append(n, ` ${i === r.dran ? G.schlaege : s.schlaege}${s.fertig ? ' ✓' : ''}`); $('g-liste').append(e); }); } $('g-name').textContent = G.b.name; $('g-stand').textContent = `Schläge: ${G.schlaege}  ·  Par ${G.b.par}`; };
  const knopf = () => { $('b-schlag').disabled = !G.bereit; $('b-schlag').firstElementChild.textContent = G.bereit ? (G.laden ? 'Loslassen' : 'Schlag halten') : 'Ball rollt …'; };
  G.start = (welt, b, runde = null) => { G.ende(); b.neu?.(); G.runde = runde; if (runde) { runde.dran = 0; runde.leute.forEach(s => Object.assign(s, { p: null, letzte: null, schlaege: 0, fertig: false })); G.wechsel?.(runde); } Object.assign(G, { an: true, welt, b, schlaege: 0, fertig: false, bereit: false, laden: 0, kraft: 0 }); if (welt.K.spiel) welt.K.spiel.bahn = b.id; b.g.visible = true; b.fahne.visible = true; ruhe = abseits = nass = 0; setzen(b.start); letzte.copy(ball.p); $('golf').hidden = false; $('g-ende').hidden = true; $('g-tipp').textContent = b.tipp || ''; tafel(); knopf(); meldung(runde ? `${wer().name} beginnt` : b.name); };
  // Gegeneinander: nach jedem Schlag ist der Naechste dran
  const weiter = () => { const r = G.runde; if (!r) return false; const s = wer(); s.p = ball.p.clone(); s.letzte = letzte.clone(); s.schlaege = G.schlaege; let n = -1; for (let i = 1; i <= r.leute.length; i++) { const k = (r.dran + i) % r.leute.length; if (!r.leute[k].fertig) { n = k; break; } } if (n < 0) return false; const allein = n === r.dran; r.dran = n; const z = wer(); G.schlaege = z.schlaege; G.fertig = false; G.bereit = false; G.laden = 0; ruhe = abseits = nass = zeit = 0; if (!allein) { ball.v.set(0, 0, 0); if (z.p) { ball.p.copy(z.p); letzte.copy(z.letzte); G.welt.ortswechsel(ball.p.x, ball.p.z); G.bereit = true; blick(); } else { setzen(G.b.start); letzte.copy(ball.p); } G.wechsel?.(r); G.sprung?.(); meldung(`${z.name} ist dran`); } else G.bereit = true; tafel(); knopf(); return true; };
  const grenze = () => G.runde && G.schlaege >= G.b.par + 8;
  G.ende = () => { if (!G.an) return; G.an = false; pfeil.visible = false; if (G.b && !G.b.immer) G.b.g.visible = false; if (G.welt.K.spiel) G.welt.K.spiel.bahn = null; $('golf').hidden = true; $('g-ende').hidden = true; };
  G.schlag = (yaw, k) => { if (!G.an || !G.bereit || G.fertig) return false; letzte.copy(ball.p); ball.np = 0; const v = tempoAus(k); ball.v.set(-Math.sin(yaw) * v, 0, -Math.cos(yaw) * v); G.schlaege++; G.bereit = false; G.laden = 0; G.kraft = 0; ruhe = abseits = nass = zeit = 0; $('g-tipp').textContent = ''; ton('schlag', k); try { navigator.vibrate?.(12 + k * 25); } catch { /* egal */ } tafel(); knopf(); return true; };
  G.halten = () => { if (G.an && G.bereit && !G.laden) { G.laden = 1; tGeladen = 0; G.kraft = 0; $('g-balken').classList.add('da'); knopf(); } };
  // Ziehen: Ball anfassen und nach hinten ziehen, z = 0..1 ist die Zugstrecke
  G.ziehen = z => { if (!G.an || !G.bereit) return false; if (!G.laden) { G.halten(); G.laden = 2; } if (G.laden === 2) G.kraft = Math.pow(z, 1.35); return G.laden === 2; };
  const leer = () => { $('g-balken').classList.remove('da', 'voll'); ton('spannen', 0); };
  G.abbrechen = () => { G.laden = 0; G.kraft = 0; leer(); knopf(); };
  G.los = yaw => { if (!G.laden) return; const k = G.kraft; leer(); if (k < 0.03) G.abbrechen(); else G.schlag(yaw, k); };
  G.zurueck = (strafe, text) => { if (!G.an || G.fertig) return; G.b.neu?.(); ball.p.copy(letzte); ball.v.set(0, 0, 0); G.welt.ortswechsel(ball.p.x, ball.p.z); if (strafe) G.schlaege++; ruhe = abseits = nass = 0; G.laden = 0; if (G.runde) { if (grenze()) wer().fertig = true; if (!weiter()) { fertigRunde(); return; } if (text) meldung(`${text}. ${wer().name} ist dran`); return; } G.bereit = true; blick(); tafel(); knopf(); if (text) meldung(text); };
  const blick = () => { const l = G.b.lage(ball.p), P = G.b.linie; let i = l.i; while (i < P.length - 1 && P[i].s < l.s + 7) i++; const L = G.b.loch, nah = Math.hypot(L.x - ball.p.x, L.z - ball.p.z) < 11 && Math.abs(L.y - ball.p.y) < 3, z = nah ? L : P[i]; if (Math.hypot(z.x - ball.p.x, z.z - ball.p.z) > 0.6) ansicht(Math.atan2(ball.p.x - z.x, ball.p.z - z.z)); };
  // Boden mit Loch, wird statt K.groundAt gefragt
  G.boden = (K, x, z, y) => { const L = G.an && G.b.loch; if (L && Math.abs(y - L.y) < 1 && Math.hypot(x - L.x, z - L.z) < L.r) return L.y - LOCHTIEFE; return K.groundAt(x, z, y); };
  // vor jedem Physikschritt: bewegte Hindernisse; true, solange der Ball getragen wird
  G.vorher = dt => { G.b.dreh?.(dt, ball.p); if (!G.b.fahrt?.(ball, dt)) return false; G.bereit = false; ruhe = abseits = nass = 0; zeit = Math.max(0, zeit - dt); return true; };
  // nach jedem Physikschritt
  G.schritt = dt => { const { p, v } = ball, b = G.b, L = b.loch, d = Math.hypot(p.x - L.x, p.z - L.z), sp = Math.hypot(v.x, v.z); zeit += dt;
    if (d < L.r + 0.05 && p.y < L.y + RAD * 0.7 && p.y > L.y - 1) { const m = L.r - RAD; if (d > m && p.y < L.y) { const nx = (p.x - L.x) / d, nz = (p.z - L.z) / d, vn = v.x * nx + v.z * nz; p.x = L.x + nx * m; p.z = L.z + nz * m; if (vn > 0) { v.x -= nx * vn * 1.4; v.z -= nz * vn * 1.4; } } if (!G.fertig && p.y < L.y - 0.12) geschafft(); }
    if (G.fertig) return;
    if (!G.bereit) { const l = b.lage(p);
      // Laufmulde: in der Mitte tiefer, haelt den Ball in der Kurve
      if (l.mulde && l.auf && ball.ground) { const n = Math.hypot(l.dx, l.dz), ex = l.dx / n, ez = l.dz / n, quer = -v.x * ez + v.z * ex, k = 9 * dt; v.x += ez * quer * k - l.qx * k * 1.6; v.z -= ex * quer * k + l.qz * k * 1.6; }
      if (l.auf || ball.wet && l.frei) abseits = 0; else if (ball.ground || ball.wet || p.y < l.y - 6) { abseits += dt; if (abseits > 1.3) { G.zurueck(true, 'Aus! Ein Strafschlag'); return; } }
      nass = ball.wet ? nass + dt : 0; if (nass > 70 || zeit > 110) { G.zurueck(false, 'Neu aufgelegt'); return; }
      ruhe = ball.ground && !ball.wet && sp < 0.14 && Math.abs(v.y) < 0.3 ? ruhe + dt : 0; if (ruhe > 0.35 && !l.auf) { G.zurueck(true, 'Aus! Ein Strafschlag'); return; } if (ruhe > 0.35) { v.set(0, 0, 0); if (grenze()) { meldung(`${wer().name}: Schlaggrenze erreicht`); wer().fertig = true; if (!weiter()) fertigRunde(); return; } if (weiter()) return; G.bereit = true; blick(); knopf(); } } };
  // Rollen auf Rasen: fester Widerstand plus etwas Luft, abseits der Bahn bremst es staerker
  G.bremse = dt => { const { v } = ball, sb = ball.ground && G.welt.K.schub?.(ball.p.x, ball.p.z); if (sb && Math.hypot(v.x, v.z) < 17) { v.x += sb[0] * dt; v.z += sb[1] * dt; } const sp = Math.hypot(v.x, v.z); if (sp < 1e-4) return; const rau = abseits > 0, f = Math.max(0, 1 - (ball.ground ? ((rau ? 4 : 1.5) + sp * (rau ? 1.2 : 0.27)) * (G.welt.K.glatt?.(ball.p.x, ball.p.z) ?? 1) : sp * 0.03) * dt / sp); v.x *= f; v.z *= f; };
  function fertigRunde() { const r = G.runde; G.fertig = true; G.bereit = false; r.leute.forEach(s => { s.summe += s.schlaege; }); r.bahnen++; const l = [...r.leute].sort((a, b) => a.summe - b.summe), gleich = l[0].summe === l[1].summe; $('g-titel').textContent = gleich ? 'Gleichstand!' : `${l[0].name} führt!`; $('g-text').textContent = ''; $('g-rang').textContent = ''; for (const s of l) { const e = document.createElement('li'), n = document.createElement('b'), w = document.createElement('span'); e.style.setProperty('--f', s.farbe); n.textContent = s.name; w.textContent = r.bahnen > 1 ? `${s.schlaege} Schläge, gesamt ${s.summe}` : `${s.schlaege} Schläge`; e.append(n, w); $('g-rang').append(e); } tafel(); setTimeout(() => { if (G.fertig && G.an) $('g-ende').hidden = false; }, 2300); }
  function geschafft() { if (G.runde) { G.fertig = true; G.bereit = false; pfeil.visible = false; wer().fertig = true; wer().schlaege = G.schlaege; ton('loch'); meldung(`${wer().name}: eingelocht mit ${G.schlaege}`); tafel(); const r = G.runde; if (r.leute.every(s => s.fertig)) fertigRunde(); else setTimeout(() => { if (G.an && G.runde === r && G.fertig) weiter(); }, 2300); return; } $('g-rang').textContent = ''; G.fertig = true; G.bereit = false; pfeil.visible = false; const n = G.schlaege, p = G.b.par, alt = best[G.b.id]; if (!alt || n < alt) { best[G.b.id] = n; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* egal */ } }
    ton('loch'); $('g-titel').textContent = n === 1 ? 'Hole-in-one!' : n < p ? 'Unter Par!' : n === p ? 'Genau Par' : 'Eingelocht'; $('g-text').textContent = `${n} ${n === 1 ? 'Schlag' : 'Schläge'} auf „${G.b.name}“, Par ${p}. Dein Bestwert: ${best[G.b.id]}.`; setTimeout(() => { if (G.fertig && G.an) $('g-ende').hidden = false; }, 2300); $('b-schlag').firstElementChild.textContent = 'Eingelocht'; $('b-schlag').disabled = true; }
  G.bestwert = id => best[id];
  G.bild = (dt, yaw) => { if (!G.an) return; if (G.laden) { // erst sachte, dann immer schneller; oben kurz halten, dann laesst die Kraft wieder nach
      if (G.laden === 1) { tGeladen += dt; const T = 2.1, f = tGeladen % (T * 2 + 0.25), x = f < T ? f / T : f < T + 0.25 ? 1 : 1 - (f - T - 0.25) / T; G.kraft = Math.pow(x, 1.7); } $('g-balken').style.setProperty('--k', G.kraft); $('g-balken').classList.toggle('voll', G.kraft > 0.9); ton('spannen', G.kraft); }
    const L = G.b.loch, d = Math.hypot(ball.p.x - L.x, ball.p.z - L.z); G.b.fahne.position.y += (L.y + (d < 5 || G.fertig ? 2.9 : 0) - G.b.fahne.position.y) * Math.min(1, dt * 4);
    pfeil.visible = G.bereit && !G.fertig; if (pfeil.visible) pfeil.zeichne(G.welt.K, ball.p, ball.p.y - RAD, yaw, G.kraft, dt); };
  return G;
}
