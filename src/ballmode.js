// Baelle und Huete: Muster fuer den Ball, Kopfbedeckungen, Auswahl mit kleinen Vorschaubildern
import * as THREE from 'three';
import { Bau, toon } from './bau.js';
import { NOISE } from './muster.js';
import { smooth, rng, noise } from './karte.js';
import { HUETE, LOSE, STOFFE, HAUPTSTOFF } from './huete.js';
export { HUETE };
const PI = Math.PI, C = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k), KEY = 'mittelalterwelt-ball-2';
// Farben, mit denen jedes Muster gemalt werden kann
export const TOENE = [['Rot', '#b8382b'], ['Orange', '#cc6a26'], ['Gelb', '#d9a631'], ['Hellgrün', '#7f9f3f'], ['Tannengrün', '#2f6a45'], ['Türkis', '#3a8f8d'], ['Blau', '#34609f'], ['Violett', '#694688'], ['Rosa', '#c4718c'], ['Braun', '#77492c'], ['Schwarz', '#2c2b2d'], ['Weiß', '#efe9dc']];
const W = '#f1ecdf', hell = f => { const h = {}; new THREE.Color(f).getHSL(h); return h.l; }, gegen = f => hell(f) > 0.6 ? '#33302f' : W;
// Muster: Name, (Richtung v, Farbe f) => Farbe, eigene Farbe
export const MUSTER = [
  ['Streifen', (v, f) => new THREE.Color(Math.abs(v.y) < 0.15 || Math.abs(Math.abs(v.y) - 0.27) < 0.035 ? f : gegen(f)), 0],
  ['Einfarbig', (v, f) => new THREE.Color(f), 6],
  ['Ritter', (v, f) => new THREE.Color(Math.abs(v.y) < 0.09 ? '#cfa03a' : (v.x > 0) === (v.y > 0) ? f : gegen(f)), 6],
  ['Rauten', (v, f) => { const a = Math.atan2(v.z, v.x) / PI * 4, b = Math.asin(Math.max(-1, Math.min(1, v.y))) / PI * 6, k = Math.floor(a + b) + Math.floor(a - b); return Math.abs(v.y) > 0.93 ? new THREE.Color('#cfa03a') : new THREE.Color(k % 2 ? f : gegen(f)); }, 4],
  ['Strudel', (v, f) => new THREE.Color(Math.sin(Math.atan2(v.z, v.x) * 3 + v.y * 5) > 0 ? f : gegen(f)), 5],
  ['Sterne', (v, f) => { let m = 0; const R = rng(5); for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, a = i * 2.4 + R(), r = Math.sqrt(1 - y * y); m = Math.max(m, (v.x * Math.cos(a) * r + v.y * y + v.z * Math.sin(a) * r - 0.988 - R() * 0.006) * 260); } return C(C(f, '#17161c', 0.25 + 0.35 * smooth(-0.6, 0.8, v.y)), '#ffe9a3', Math.min(1, Math.max(0, m))); }, 7],
  ['Holz', (v, f) => { const q = Math.hypot(v.x * 1.1 + v.y * 0.15, v.z) * 7 + noise(v.x * 3 + 9, v.y * 3 + 9) * 2.2; return C(C(f, '#c08a55', 0.3), C(f, '#24150c', 0.62), smooth(0.55, 0.95, q % 1)); }, 9],
  ['Metall', (v, f) => C(f, '#fff3cf', smooth(0.4, 0.6, noise(v.x * 5 + 20, v.y * 5 + v.z * 4 + 20)) * 0.25), 2],
];
export const farbeVon = w => TOENE[w.ton ?? MUSTER[w.muster || 0][2]]?.[1] || TOENE[0][1];
export function ballform(rad, nr, farbe) {
  const g = new THREE.SphereGeometry(rad, 80, 56), p = g.attributes.position, v = new THREE.Vector3(), dots = [], c = [], f = (MUSTER[nr] || MUSTER[0])[1]; for (let i = 0; i < 150; i++) { const y = 1 - (i + 0.5) / 75, a = i * 2.39996, r = Math.sqrt(1 - y * y); dots.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let m = 0; for (const d of dots) { const q = v.x * d[0] + v.y * d[1] + v.z * d[2]; if (q > m) m = q; } const k = smooth(0.9945, 0.9985, m), o = f(v, farbe).multiplyScalar(1 - k * 0.2); c.push(o.r, o.g, o.b); v.multiplyScalar(rad * (1 - k * 0.035)); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
// Stoff der Huete: die Materialnummer steht je Ecke in uv.x (siehe huete.js)
const stoff = (nr, bieg) => { const m = toon({ side: THREE.DoubleSide }, { see: false, vertPars: 'varying vec3 vL; varying vec2 vM; uniform vec3 uBieg;', vert: `vL = position; vM = uv; { float lw = ${LOSE[nr] || '0.'}; transformed += uBieg * lw; }`, fragPars: 'varying vec3 vL; varying vec2 vM;' + NOISE, frag: `{ vec3 c0 = diffuseColor.rgb, hn = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), vb = normalize(vViewPosition); float nah = 1. - smoothstep(.03, .16, length(fwidth(vL))), rim = 1. - abs(dot(hn, vb)); int ar = vM.x > 5. ? int(vM.x - 9.5) : ${HAUPTSTOFF[nr] || 0};
  ${Object.entries(STOFFE).map(([k, f]) => `if (ar == ${k}) { ${f} }`).join(' else ')} }` }), alt = m.onBeforeCompile; m.onBeforeCompile = s => { alt(s); s.uniforms.uBieg = bieg; }; return m; };
// Ein Ball mit Hut: ball rollt, hut bleibt oben
export function figur(rad, wahl) {
  const g = new THREE.Group(), kugel = new THREE.Mesh(new THREE.BufferGeometry(), toon({}, { see: false })), kopf = new THREE.Group(), bieg = { value: new THREE.Vector3() }, tempo = new THREE.Vector3(), zug = new THREE.Vector3(); kugel.castShadow = true; kugel.renderOrder = 3; g.add(kugel, kopf); let M = '', H = -1, vx = 0, vz = 0, h = 0, hv = 0, dreher = 0; const kipp = new THREE.Vector3(), kt = new THREE.Vector3(), oben = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), dr = new THREE.Quaternion();
  const F = { g, kugel, kopf, bieg, zieh(w = {}) { const { muster = 0, hut = 0 } = w, f = farbeVon(w), k = muster + f; if (k !== M) { M = k; kugel.geometry.dispose(); kugel.geometry = ballform(rad, muster, f); } if (hut !== H) { H = hut; for (const c of [...kopf.children]) { kopf.remove(c); c.geometry.dispose(); c.material.dispose(); } const f = HUETE[H]?.[1]; if (f) { const b = new Bau(rng(4)); f(b); const m = b.mesh(stoff(H, bieg)); m.scale.setScalar(rad); m.renderOrder = 3; kopf.add(m); } } return F; },
    // Hut als gedaempfte Feder: neigt sich, schwingt nach, huepft und dreht sich bei harten Stoessen; Zipfel und Bommel schlenkern eigens
    bild(dt, v, yaw) { dt = Math.min(dt, 0.04); const dx = v.x - vx, dz = v.z - vz, stoss = Math.hypot(dx, dz), B = bieg.value; vx = v.x; vz = v.z; const n = Math.max(1, Math.ceil(dt / 0.01)), e = dt / n; kt.x -= dx * 0.55; kt.z -= dz * 0.55; if (stoss > 2.2 && h < 0.01) { hv = Math.min(1.6, 0.35 + stoss * 0.12); dreher += Math.min(9, stoss) * (dx * v.z - dz * v.x > 0 ? 1 : -1); }
      const ya = yaw + PI, c = Math.cos(ya), s = Math.sin(ya); zug.set(c * -dx + s * dz, 0, -s * dx - c * dz).multiplyScalar(0.75); tempo.add(zug); tempo.y += Math.min(4, stoss) * 0.5;
      for (let i = 0; i < n; i++) { kt.x += ((-v.x * 0.03 - kipp.x) * 190 - kt.x * 13) * e; kt.z += ((-v.z * 0.03 - kipp.z) * 190 - kt.z * 13) * e; kipp.addScaledVector(kt, e); tempo.addScaledVector(B, -120 * e).multiplyScalar(1 - 5.5 * e); B.addScaledVector(tempo, e); hv -= 9 * e; h = Math.max(0, h + hv * e); if (h === 0) hv = hv < -0.5 ? -hv * 0.3 : 0; } kipp.clampLength(0, 0.5); B.clampLength(0, 0.6); dreher *= Math.exp(-dt * 3.2);
      oben.set(kipp.x, 1, kipp.z).normalize(); q.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, oben); kopf.quaternion.copy(q).multiply(dr.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, ya + dreher)); kopf.position.y = h; } };
  return F.zieh(wahl);
}
export let wahl = { muster: 0, hut: 0, ton: 0 }; try { const w = JSON.parse(localStorage.getItem(KEY)); if (MUSTER[w?.muster] && HUETE[w?.hut] && TOENE[w?.ton]) wahl = w; } catch { /* Standardball */ }
export function merke(w) { wahl = { ...w }; try { localStorage.setItem(KEY, JSON.stringify(wahl)); } catch { /* egal */ } }
// Vorschaubilder, einmal gerechnet
let bilder, letzter = -1; export function vorschau(ton = 0) {
  if (bilder && letzter === ton) return bilder; const r = new THREE.WebGLRenderer({ alpha: true, antialias: true }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 0.1, 50), l = new THREE.DirectionalLight('#fff2d4', 3.4); r.setPixelRatio(1); r.setSize(176, 176, false); l.position.set(3, 5, 5); s.add(l, new THREE.HemisphereLight('#cfe4ff', '#6b7a45', 1.7)); const f = figur(1, {}); s.add(f.g); f.kugel.rotation.set(0.25, 0.5, 0.18); f.kopf.rotation.y = 0.45;
  const mach = (w, y, d) => { f.zieh(w); c.position.set(0, y + d * 0.22, d); c.lookAt(0, y, 0); r.render(s, c); return r.domElement.toDataURL(); }; letzter = ton; bilder = { muster: MUSTER.map((_, i) => mach({ muster: i, hut: 0, ton }, 0, 5.2)), hut: bilder?.hut || HUETE.map((_, i) => mach({ muster: 1, hut: i, ton: 11 }, 0.5, 8.4)) }; r.dispose(); r.forceContextLoss(); return bilder;
}
