// Bahn 4 und 5 im Wald: entstehen aus dem Plan, Aussehen wie die ersten drei Bahnen
import { toon } from './bau.js';
import { GESTEIN } from './muster.js';
import { stumpf, grobholz } from './holzwerk.js';
import { STEIN, HOLZ, HOLZ2 } from './minigolf.js';
import { bahnAbstand } from './kleinkarte.js';
import { B4, B5, B6 } from './minigolfplan.js';
import { grundthema, steinbogen, ringsum } from './weltenbau.js';
import { wildnis, holzstoss } from './bahnen.js';
let stoff; const fels = () => stoff ||= toon({}, GESTEIN), ab = bahnAbstand([B4, B5, B6]);
export const waldstil = () => ({ netze: { WS: fels() } });
export const waldthema = () => ({ ...grundthema({ mat: 'WS', stoff: fels(), ton: STEIN, holz: [HOLZ, HOLZ2, '#74533a'], pfeil: '#f0c652' }),
  wand(T, u, v, y, breit) { for (let r = 0; r < 3; r++) T.HZ.add(grobholz(breit + (r % 2 ? 0 : 0.05), 0.235, 0.26, ['#6d4a31', '#614029', '#775238'][r], r + Math.floor(T.R() * 40)), '#fff', [u, 0 + y + 0.1 + r * 0.225, v], [1, 1, 1], [0, Math.PI / 2, 0], 0.05); for (const s of [-1, 1]) T.HZ.add(stumpf(0.17, 0.85, '#5f412b', 5 + s), '#fff', [u, y + 0.4, v + s * (breit / 2 - 0.12)], [1, 1, 1], [0, 1, 0], 0.04); },
  hindernis(T, u, v, y) { const k = Math.floor(T.R() * 3); if (k === 0) { T.HZ.add(stumpf(0.34, 0.6, '#5f412b', 7), '#fff', [u, y + 0.27, v], [1, 1, 1], [0, T.R() * 6, 0], 0.03); T.rund(u, v, 0.34, y - 0.2, y + 1); } else if (k === 1) T.fass(u, v, 0.8, y); else { T.WS.ball('#8a8378', [u, y + 0.24, v], [0.4, 0.4, 0.36], [0, T.R() * 6, 0]); T.rund(u, v, 0.38, y - 0.2, y + 1); } },
  tor(T, u, v, y) { const [a, b] = T.absolut(u, v); T.wurzel.haeuschen(a, b, y, T.drehung, { s: 1.12, laden: '#4f6f8a' }); T.ort(); }, bogen(T, u, v, y) { for (const k of [-0.5, 0.5]) steinbogen(T, 'WS', STEIN, u + k, v, y); },
  nachher(W, PL) { ringsum(W, PL, ab, 10, (u, v) => W.laterne(u, v, W.boden(u, v) + 1.9)); wildnis(W, PL, { felsen: 16, blumen: 5, buesche: 1 }); holzstoss(W, -PL.su + 0.4, PL.sv - 0.6, 1.0); W.grasrand(PL.su + 2.5, PL.sv + 2.5); } });
