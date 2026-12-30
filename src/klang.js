// Klang: Abschlag, Bande, Loch und Hintergrundmusik. Alles wird im Browser berechnet, keine Tondateien
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const puffer = (A, sek, f) => { const n = Math.floor(A.sampleRate * sek), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); f(d, n, A.sampleRate); return b; };
// Angeschlagener Koerper: jede Eigenschwingung [Hz, Lautstaerke, Abklingzeit s] klingt fuer sich aus, dazu ein kurzes Aufprallgeraeusch [Lautstaerke, Abklingzeit, Helligkeit 0..1]
const anschlag = (A, sek, toene, [rl, rz, hell]) => puffer(A, sek, (d, n, R) => { let tief = 0, max = 0; for (let i = 0; i < n; i++) { const t = i / R, w = Math.random() * 2 - 1; tief += (w - tief) * (0.05 + hell * 0.9); let s = tief * rl * Math.exp(-t / rz); for (const [f, l, z] of toene) s += Math.sin(TAU * f * t) * l * Math.exp(-t / z); d[i] = s * Math.min(1, t / 0.0004) * Math.min(1, (n - i) / 200); max = Math.max(max, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= max; });
// Gezupfte Saite nach Karplus und Strong
const saite = (A, midi, sek, weich) => puffer(A, sek, (d, n, R) => { const f = 440 * 2 ** ((midi - 69) / 12), P = R / f - 0.5, N = Math.floor(P), bruch = P - N, k = new Float32Array(N + 2); let l = 0, max = 0; for (let i = 0; i < k.length; i++) { l += (Math.random() * 2 - 1 - l) * weich; k[i] = l; }
  const zupf = Math.floor(N * 0.18), r = k.slice(); for (let i = 0; i < k.length; i++) k[i] = r[i] - r[(i + zupf) % k.length]; // Zupfstelle nahe am Steg
  const halt = Math.pow(0.001, 1 / (f * sek * 1.15)); for (let i = 0; i < n; i++) { if (i < k.length) { d[i] = k[i]; continue; } const a = d[i - N] * (1 - bruch) + d[i - N - 1] * bruch, b = d[i - N - 1] * (1 - bruch) + (d[i - N - 2] || 0) * bruch; d[i] = (a + b) * 0.5 * halt; }
  let m = 0; for (const x of d) m += x / n; for (let i = 0; i < n; i++) { d[i] = (d[i] - m) * Math.min(1, i / 40) * Math.min(1, (n - i) / (R * 0.15)); max = Math.max(max, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= max; });

// Musik: eigene kleine Weise im 6/8-Takt, D dorisch. Je Takt Tonhoehe und Dauer in Achteln
const WEISE = {
  A: { h: 'D C D A F C A D', m: [[69, 2, 74, 1, 74, 2, 76, 1], [77, 2, 76, 1, 74, 2, 72, 1], [74, 2, 76, 1, 77, 2, 79, 1], [76, 3, 69, 3], [81, 2, 79, 1, 77, 2, 76, 1], [79, 2, 77, 1, 76, 2, 72, 1], [76, 1, 74, 1, 72, 1, 71, 2, 69, 1], [74, 6]] },
  B: { h: 'F C D A G F A D', m: [[81, 3, 77, 2, 79, 1], [79, 3, 76, 3], [77, 2, 76, 1, 74, 2, 76, 1], [76, 4, 72, 2], [79, 2, 77, 1, 74, 2, 71, 1], [77, 2, 76, 1, 72, 3], [76, 2, 77, 1, 76, 1, 74, 1, 72, 1], [74, 6]] },
  C: { h: 'D G D C F C G D', m: [[69, 3, 74, 3], [71, 3, 74, 3], [77, 3, 74, 3], [76, 6], [72, 3, 77, 3], [79, 3, 76, 3], [74, 2, 76, 1, 74, 2, 71, 1], [74, 6]] },
};
const AKKORD = { D: [50, 57, 62, 65], C: [48, 55, 60, 64], A: [45, 52, 57, 60], F: [53, 60, 65, 69], G: [43, 50, 59, 62] }, GRIFF = [[0, 1, 2, 3, 2, 1], [0, 2, 3, 1, 3, 2], [0, 1, 3, 2, 3, 1]];
// Ablauf: Teil, Melodie auf der Laute, Melodie auf der Floete, Handtrommel
const ABLAUF = [['A', 1, 0, 0], ['A', 1, 0, 1], ['B', 0, 1, 1], ['A', 0.6, 0.7, 1], ['C', 1, 0, 0], ['C', 0.5, 0.8, 0], ['B', 0.6, 1, 1], ['A', 1, 0, 0]];
// Jede Welt spielt die Weise auf ihre Art. Tonarten: welcher Ton wird verschoben (Halbton ueber C), dazu passende Begleitung
const TONART = {
  dorisch: { t: {}, ak: AKKORD }, // ruhig, altertuemlich
  hell: { t: { 5: 6 }, ak: { ...AKKORD, D: [50, 57, 62, 66], F: [54, 57, 62, 66] } }, // festlich, mit grosser Terz
  dunkel: { t: { 11: 10 }, ak: { ...AKKORD, G: [43, 50, 58, 62] } }, // Moll
  orient: { t: { 4: 3, 5: 6, 11: 10 }, ak: Object.fromEntries('DCAFG'.split('').map(k => [k, [50, 57, 62, 69]])) }, // liegender Grundton, morgenlaendische Leiter
};
// hoch in Halbtoenen, E = Dauer einer Achtel in s, laute/floete/trommel = wie stark sie mitspielen
const welt = (ton, hoch, E, laute, floete, trommel) => ({ ton: TONART[ton], hoch, E, laute, floete, trommel });
const STIMMUNG = { wald: welt('dorisch', 0, 0.27, 1, 1, 0.8), eis: welt('dorisch', 3, 0.31, 0.8, 1.2, 0), hoehle: welt('dunkel', -4, 0.34, 0.9, 1, 0), pirat: welt('hell', 0, 0.215, 1, 1.1, 1.4), wolke: welt('hell', 5, 0.32, 0.7, 1.2, 0), spuk: welt('dunkel', -5, 0.36, 0.8, 1.2, 0.5), vulkan: welt('dunkel', -3, 0.25, 1, 0.9, 1.6), wueste: welt('orient', -2, 0.27, 1, 1.2, 1.2), see: welt('hell', -2, 0.35, 0.9, 0.9, 0), hochland: welt('dorisch', 0, 0.235, 0.8, 1.4, 1.1), turnier: welt('hell', 2, 0.205, 1.1, 1.1, 1.6) };
export function musik(A, ziel, welche) {
  const S = {}, saiteFuer = m => { const g = Math.round(m / 3) * 3; return [S[g] ||= saite(A, g, g < 58 ? 2.6 : 2, g < 58 ? 0.35 : 0.5), 2 ** ((m - g) / 12)]; };
  const fell = anschlag(A, 0.5, [[82, 1, 0.13], [131, 0.4, 0.08], [196, 0.15, 0.05]], [0.35, 0.012, 0.15]), raum = A.createConvolver(), hall = A.createGain(), rein = A.createGain(); hall.gain.value = 0.28; { const n = Math.floor(A.sampleRate * 1.5), b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * 0.35; d[i] = l * Math.exp(-i / n * 6); } } raum.buffer = b; } rein.connect(ziel); rein.connect(raum).connect(hall).connect(ziel);
  const seite = p => { const s = A.createStereoPanner(); s.pan.value = p; s.connect(rein); return s; }, links = seite(-0.28), rechts = seite(0.22), mitte = seite(0);
  const spiele = (b, t, v, rate, wo) => { const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(wo); s.start(t); };
  const zupfe = (m, t, v, wo) => { const [b, r] = saiteFuer(m); spiele(b, t, v, r, wo); };
  const floete = (m, t, dauer, v) => { const f = 440 * 2 ** ((m - 69) / 12), g = A.createGain(), zit = A.createOscillator(), zg = A.createGain(), e = t + dauer * 0.94; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.07); g.gain.linearRampToValueAtTime(v * 0.75, Math.max(t + 0.08, e - 0.06)); g.gain.linearRampToValueAtTime(0, e + 0.06); g.connect(rechts); zit.frequency.value = 4.8; zg.gain.setValueAtTime(0, t); zg.gain.linearRampToValueAtTime(f * 0.006, t + 0.35); zit.connect(zg); zit.start(t); zit.stop(e + 0.1); for (const [n, l] of [[1, 1], [2, 0.16], [3, 0.07]]) { const o = A.createOscillator(), h = A.createGain(); o.frequency.value = f * n; h.gain.value = l; zg.connect(o.frequency); o.connect(h).connect(g); o.start(t); o.stop(e + 0.1); } };
  let teil = 0, takt = 0, wann = 0;
  const einTakt = () => { const [name, laute, fl, tr] = ABLAUF[teil], W = WEISE[name], { hoch, E, ton, laute: sl, floete: sf, trommel: st } = STIMMUNG[welche()] || STIMMUNG.wald, stimm = n => (ton.t[n % 12] ?? n % 12) - n % 12 + n + hoch, ak = ton.ak[W.h.split(' ')[takt]], gr = GRIFF[(takt + teil) % GRIFF.length], ruhig = name === 'C', schluss = teil === ABLAUF.length - 1 && takt === 7, m = () => (Math.random() - 0.5) * 0.012;
    if (schluss) ak.forEach((n, i) => zupfe(n + hoch, wann + i * 0.07, 0.2, links)); else gr.forEach((k, i) => { if (!ruhig || i % 2 === 0) zupfe(ak[k] + hoch, wann + i * E + Math.abs(m()), (i === 0 ? 0.24 : i === 3 ? 0.17 : 0.12) * (0.9 + Math.random() * 0.2), links); });
    const M = W.m[takt]; let t = wann; for (let i = 0; i < M.length; i += 2) { const d = M[i + 1] * E; if (laute) zupfe(stimm(M[i]), t + Math.abs(m()), 0.34 * laute * sl * (0.9 + Math.random() * 0.2), mitte); if (fl) floete(stimm(M[i]), t, d, 0.085 * fl * sf); t += d; }
    if (tr && st && !schluss) for (const [k, v, h] of [[0, 0.3, 1], [3, 0.17, 1.12], ...(takt % 2 ? [[5, 0.1, 1.25]] : []), ...(st > 1.3 ? [[2, 0.07, 1.3]] : [])]) spiele(fell, wann + k * E, v * st, h, mitte);
    wann += 6 * E; if (++takt > 7) { takt = 0; if (++teil >= ABLAUF.length) { teil = 0; wann += 7; } } };
  return { bis(T) { if (!wann) wann = 0.1; while (wann < T) einTakt(); }, neu() { teil = takt = 0; wann = 0; } };
}
export function effekte(A, ziel) {
  // Schlaegerkopf trifft Ball: heller, sehr kurzer Klack. Der kraeftige Schlag knallt haerter
  const putt = anschlag(A, 0.16, [[1420, 0.8, 0.014], [2650, 0.55, 0.009], [4300, 0.25, 0.005], [310, 0.5, 0.012]], [0.7, 0.0022, 0.8]), abschlag = anschlag(A, 0.3, [[2180, 0.55, 0.02], [3460, 0.6, 0.026], [5230, 0.35, 0.015], [7600, 0.18, 0.009], [840, 0.5, 0.012], [190, 0.7, 0.018]], [1.5, 0.0035, 1]);
  const holz = anschlag(A, 0.22, [[420, 1, 0.026], [980, 0.5, 0.014], [1730, 0.25, 0.008]], [0.5, 0.003, 0.4]), becher = anschlag(A, 0.22, [[610, 1, 0.03], [1240, 0.55, 0.02], [2330, 0.25, 0.01]], [0.4, 0.002, 0.6]), rasen = anschlag(A, 0.2, [[105, 1, 0.03], [170, 0.4, 0.018]], [0.8, 0.02, 0.12]), trommel = anschlag(A, 0.6, [[128, 1, 0.12], [204, 0.5, 0.08], [291, 0.25, 0.05]], [0.5, 0.008, 0.3]), platsch = puffer(A, 0.7, (d, n, R) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / R, w = Math.random() * 2 - 1, k = 0.5 * Math.exp(-t * 6) + 0.05; a += (w - a) * k; b += (a - b) * 0.02; d[i] = (a - b) * Math.min(1, t / 0.006) * Math.exp(-t / 0.13) * 1.6 * Math.min(1, (n - i) / 400); } });
  const spiel = (b, v, rate = 1, t = A.currentTime) => { const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.97 + Math.random() * 0.06); g.gain.value = v; s.connect(g).connect(ziel); s.start(t); return s; };
  const saiten = [74, 77, 81, 86].map(m => saite(A, m, 1.8, 0.6)); let zuletzt = 0;
  return {
    schlag(k) { const h = smooth(0.15, 0.6, k), t = A.currentTime; if (h < 1) spiel(putt, (0.3 + k * 0.6) * (1 - h), 0.95 + k * 0.15, t); if (h > 0) spiel(abschlag, (0.35 + k * 0.55) * h, 0.92 + k * 0.12, t); },
    bump(v) { const t = A.currentTime; if (t - zuletzt < 0.14) return; zuletzt = t; spiel(holz, Math.min(0.5, 0.03 + v * 0.045), 0.9 + Math.min(0.25, v * 0.02)); },
    boden(v) { const t = A.currentTime; if (t - zuletzt < 0.14) return; zuletzt = t; spiel(rasen, Math.min(0.4, v * 0.04)); },
    trommel() { spiel(trommel, 0.55); },
    loch() { const t = A.currentTime; [[0, 0.5], [0.11, 0.34], [0.19, 0.22], [0.245, 0.13], [0.28, 0.07]].forEach(([d, v], i) => spiel(becher, v, 1 + (i % 2) * 0.09, t + d)); saiten.forEach((b, i) => spiel(b, 0.2, 1, t + 0.55 + i * 0.11).playbackRate.value = 1); },
    splash() { spiel(platsch, 0.6); },
    // kleine Fanfare auf der Laute fuer die Ergebnistafel
    sieg() { const t = A.currentTime + 0.1; [[0, 0], [1, 0.16], [2, 0.32], [3, 0.48], [2, 0.72], [3, 0.88], [0, 0.9], [1, 0.92]].forEach(([i, d]) => { spiel(saiten[i], 0.26, 1, t + d).playbackRate.value = 1; }); },
  };
}
// Ein ganzer Durchgang als fertige Aufnahme. So entstehen die Dateien in musik/; im Spiel wird nur gerechnet, wenn eine fehlt
export const musikFertig = async name => { const sek = ABLAUF.length * 8 * 6 * (STIMMUNG[name] || STIMMUNG.wald).E + 6, C = window.OfflineAudioContext || window.webkitOfflineAudioContext; let A; try { A = new C(2, Math.floor(sek * 32000), 32000); } catch { A = new C(2, Math.floor(sek * 44100), 44100); } musik(A, A.destination, () => name).bis(sek - 6.5); return A.startRendering(); };
export function sound(welt) { // welt() liefert die gerade gespielte Karte
  const A = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' }), out = A.createGain(), grenze = A.createDynamicsCompressor(), eff = A.createGain(), mus = A.createGain(); out.gain.value = 0.8; grenze.threshold.value = -9; grenze.ratio.value = 8; grenze.attack.value = 0.002; out.connect(grenze).connect(A.destination); eff.connect(out); mus.gain.value = 0; mus.connect(out);
  const E = effekte(A, eff), KEY = 'mittelalterwelt-musik'; let an = true, laut = true; try { an = localStorage.getItem(KEY) !== 'aus'; } catch { /* ohne Speicher geht es auch */ }
  const sicht = () => { if (document.hidden) A.suspend(); else A.resume(); }; document.addEventListener('visibilitychange', sicht); for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (A.state !== 'running' && !document.hidden) A.resume(); });
  const musikLaut = () => mus.gain.setTargetAtTime(an ? 1.1 : 0, A.currentTime, an ? 0.8 : 0.15); musikLaut();
  let quelle = null, fuer = ''; const spielMusik = async name => { if (name === fuer || !an) return; fuer = name; if (quelle) { const alt = quelle; quelle = null; alt.g.gain.setTargetAtTime(0, A.currentTime, 0.4); alt.s.stop(A.currentTime + 2.5); } try { const f = await fetch(`musik/${name}.mp3`).catch(() => null), b = f?.ok ? await A.decodeAudioData(await f.arrayBuffer()) : await musikFertig(name); if (fuer !== name) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; s.connect(g).connect(mus); s.start(); quelle = { s, g }; } catch (e) { console.warn('Musik', e); } };
  return { ...E, A,
    toggle() { laut = !laut; out.gain.setTargetAtTime(laut ? 0.8 : 0, A.currentTime, 0.05); return laut; },
    get musik() { return an; }, musikUm() { an = !an; try { localStorage.setItem(KEY, an ? 'an' : 'aus'); } catch { /* egal */ } musikLaut(); return an; },
    // Umgebungsgeraeusche gibt es bewusst keine, nur Schlaege und Musik
    update() { spielMusik(welt().name); },
  };
}
