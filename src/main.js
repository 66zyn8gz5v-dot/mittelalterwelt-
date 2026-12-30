// Spielschleife: Ball, Kamera, Licht und Bedienung
import { kacheln } from './kacheln.js';
import * as THREE from 'three';
import { lerp, smooth, clamp } from './karte.js';
import { U } from './bau.js';
import { spur } from './leben.js';
import { sound } from './klang.js';
import { golf } from './golf.js';
import { figur, wahl, merke, vorschau, MUSTER, HUETE, TOENE } from './ballmode.js';
// Die Karten werden erst geladen, wenn man sie braucht
const KARTEN = { alpen: () => import('./alpen/welt.js'), wald: () => import('./waldwelt.js'), eis: () => import('./eiswelt.js'), hoehle: () => import('./hoehlenwelt.js'), pirat: () => import('./pirateninsel.js'), wolke: () => import('./wolkenwelt.js'), spuk: () => import('./spukwelt.js'), vulkan: () => import('./vulkanwelt.js'), wueste: () => import('./wuestenwelt.js'), see: () => import('./seewelt.js'), hochland: () => import('./hochland.js'), turnier: () => import('./turnier.js') }, welten = {};
let W = null, K = null, scene = null;

const $ = id => document.getElementById(id), canvas = $('bild');
const touch = matchMedia('(pointer: coarse)').matches, mobile = touch || Math.min(innerWidth, innerHeight) < 500;
$('hilfe').textContent = touch ? 'Golf: Finger irgendwo auflegen, nach hinten ziehen, loslassen. Der Ball fliegt in die Gegenrichtung. Zwei Finger drehen die Sicht. Frei rollen: links ziehen rollt, rechts ziehen schaut um.' : 'Golf: Irgendwo klicken, nach hinten ziehen, loslassen. Der Ball fliegt in die Gegenrichtung. Rechte Maustaste oder A und D drehen die Sicht. Frei rollen: W A S D, Leertaste hüpft.';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
const camera = new THREE.PerspectiveCamera(58, 1, 0.08, 1600);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
// Grafikstufen: 0 ist die schoenste. Tablets fangen in der Mitte an; die passende Stufe wird gemerkt
const STUFEN = mobile ? [[1.4, 1], [1.15, 0.9], [1, 0.75], [0.85, 0.6], [0.7, 0.45]] : [[2, 1], [1.5, 1], [1.2, 0.86], [1, 0.7], [0.85, 0.5]]; let gst = mobile ? 2 : 0; try { const a = localStorage.getItem('mittelalterwelt-stufe2'); if (a !== null && STUFEN[+a]) gst = +a; } catch { /* dann ohne Merken */ }
let ratio = Math.min(devicePixelRatio, STUFEN[gst][0]);
function size() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 70 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#484', 2);
{ const sch = sun.shadow, alt = sch.updateMatrices; sch.updateMatrices = function (...a) { W?.kach?.schattenAn(); return alt.apply(this, a); }; }
sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 4096); sun.shadow.radius = mobile ? 1.6 : 2.6; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;

// Tageszeiten: Himmel oben/unten, Sonne, Licht, Nebel
const ZEITEN = [
  { n: 'Morgen', top: '#4a8fcb', low: '#f3dcb8', sun: '#ffe9b8', si: 2.7, dir: [0.75, 0.5, 0.42], ht: '#cfe4ff', hb: '#6d7a45', hi: 1.75, fog: '#f1dfba', near: 30, far: 780, night: 0, cl: '#fff3dd' },
  { n: 'Mittag', top: '#1d55a8', low: '#9dbfcb', sun: '#ffe9bd', si: 3.9, dir: [0.68, 0.58, 0.44], ht: '#a9c8ea', hb: '#4c5a34', hi: 1.25, fog: '#9ab5bd', near: 26, far: 430, night: 0, cl: '#ffffff' },
  { n: 'Abend', top: '#6a63a8', low: '#ffae6b', sun: '#ffb066', si: 2.9, dir: [-0.8, 0.34, 0.35], ht: '#d9b8d8', hb: '#6a5640', hi: 1.95, fog: '#eaa57c', near: 30, far: 720, night: 0.35, cl: '#ffc9a8' },
  { n: 'Nacht', top: '#081230', low: '#274575', sun: '#c9dcff', si: 1.15, dir: [-0.45, 0.7, -0.5], ht: '#6f92d8', hb: '#24384a', hi: 1.15, fog: '#263f6b', near: 20, far: 560, night: 1, cl: '#7186b4' },
], mitFarben = l => l.map(z => ({ ...z, top: new THREE.Color(z.top), low: new THREE.Color(z.low), sun: new THREE.Color(z.sun), ht: new THREE.Color(z.ht), hb: new THREE.Color(z.hb), fog: new THREE.Color(z.fog), cl: new THREE.Color(z.cl), dir: new THREE.Vector3(...z.dir).normalize() }));
const STANDARD = mitFarben(ZEITEN); let zeit = 1; const jetzt = { ...STANDARD[1], dir: STANDARD[1].dir.clone() }; for (const k of ['top', 'low', 'sun', 'ht', 'hb', 'fog', 'cl']) jetzt[k] = jetzt[k].clone();
const DUNKEL = new THREE.Color('#33414f'), WARM = new THREE.Color('#ffc861'), KERZEN = new THREE.Color('#ffe3b0'); let drin = 0;
function licht(k) {
  const z = (W.zeiten || STANDARD)[zeit]; for (const c of ['top', 'low', 'sun', 'ht', 'hb', 'fog', 'cl']) jetzt[c].lerp(z[c], k); for (const c of ['si', 'hi', 'near', 'far', 'night']) jetzt[c] = lerp(jetzt[c], z[c], k); jetzt.dir.lerp(z.dir, k).normalize();
  const { sky, glow } = W; sky.u.top.value.copy(jetzt.top); sky.u.low.value.copy(jetzt.low); sky.u.sun.value.copy(jetzt.sun); sky.u.dir.value.copy(jetzt.dir); U.uNight.value = jetzt.night; sky.u.cl.value.copy(jetzt.cl); sky.u.fogc.value.copy(jetzt.fog); U.uHimO.value.copy(jetzt.top); U.uHimU.value.copy(jetzt.low).lerp(jetzt.fog, 0.5); U.uSonR.value.copy(jetzt.dir); U.uSonF.value.copy(jetzt.sun);
  drin += ((mode === 'spiel' ? K.innen(ball.p.x, ball.p.z, ball.p.y) : 0) - drin) * k;
  sun.color.copy(jetzt.sun); sun.intensity = jetzt.si; hemi.color.copy(jetzt.ht); hemi.groundColor.copy(jetzt.hb); hemi.color.lerp(KERZEN, drin * 0.6); hemi.groundColor.lerp(KERZEN, drin * 0.45); hemi.intensity = lerp(jetzt.hi, 2.7, drin); scene.fog.color.copy(jetzt.fog); if (scene.fog.isFog) { scene.fog.near = jetzt.near; scene.fog.far = jetzt.far; } else scene.fog.density = 1 / (jetzt.far * 9); glow.color.copy(DUNKEL).lerp(WARM, smooth(0, 0.35, jetzt.night));
}

// ---- Ball ----
const RAD = 0.13, ball = { p: new THREE.Vector3(), v: new THREE.Vector3(), ground: false, wet: false }, spin = new THREE.Quaternion();
let ballMesh, fig, schatten; const andere = []; const hoch = new THREE.Vector3(0, 1, 0), neig = new THREE.Vector3(0, 1, 0);
function kontakt() { const { p } = ball, g = K.groundAt(p.x, p.z, p.y - RAD), e = 0.1; let gx = (K.groundAt(p.x + e, p.z, g + 0.1) - K.groundAt(p.x - e, p.z, g + 0.1)) / (2 * e), gz = (K.groundAt(p.x, p.z + e, g + 0.1) - K.groundAt(p.x, p.z - e, g + 0.1)) / (2 * e); if (Math.abs(gx) > 1.6 || Math.abs(gz) > 1.6) gx = gz = 0; neig.set(-gx, 1, -gz).normalize(); const h = p.y - g - RAD / neig.y; schatten.position.set(p.x, g, p.z).addScaledVector(neig, 0.008); schatten.quaternion.setFromUnitVectors(hoch, neig); schatten.material.uniforms.k.value = 1 - smooth(0, 0.7, h); schatten.visible = !ball.wet && h < 0.7 && h > -0.05; }
function makeBall() {
  // weicher Kontaktschatten, damit der Ball sichtbar aufliegt
  schatten = new THREE.Mesh(new THREE.CircleGeometry(RAD * 1.5, 28).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float k; varying vec2 u; void main(){ gl_FragColor = vec4(.05, .06, .03, smoothstep(1., .15, length(u)) * .55 * k); }' }));
  fig = figur(RAD, wahl); ballMesh = fig.g; if (mobile) ballMesh.traverse(m => { m.castShadow = false; });
}
const keys = {}, stick = { x: 0, y: 0 }; let yaw = 0, pitch = 0.3, dist = 2.3, shown = 2.3, mode = 'titel', audio = null, jump = false, idle = 0;
const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), nrm = new THREE.Vector3();

// Golf: eigene Regeln, sobald eine Bahn gespielt wird
const G = golf({ ball, RAD, setzen: o => reise(o, true), ansicht: a => { zielYaw = a; }, meldung: t => zeige(t), ton: (n, k) => audio?.[n]?.(k) }); let START = /[?&]karte=(alpen|eis|hoehle|pirat|wolke|spuk|vulkan|wueste|see|hochland|turnier)/.exec(location.search)?.[1] || 'wald'; let zielYaw = null;
const boden = (x, z, y) => G.boden(K, x, z, y);
function step(dt) {
  if (G.an && G.vorher(dt)) { if (ball.wirbel) { e1.set(ball.v.z, 0, -ball.v.x).normalize(); spin.premultiply(q1.setFromAxisAngle(e1, ball.wirbel * dt)).normalize(); } return; }
  const { p, v } = ball; let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y; if (G.an) ix = iz = 0;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; } const s = Math.sin(yaw), c = Math.cos(yaw), acc = (ball.ground ? 15 : 5) * (keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > 0.97 ? 1.7 : 1);
  v.x += (ix * c + iz * s) * acc * dt; v.z += (-ix * s + iz * c) * acc * dt; v.y -= 13 * dt;
  if (G.an) G.bremse(dt); else { const dr = Math.exp(-dt * (ball.ground ? 1.25 : 0.15)); v.x *= dr; v.z *= dr; }
  // im Bach treibt der Ball
  const wasWet = ball.wet, w0 = K.wasser(p.x, p.z, p.y); ball.wet = !!w0 && p.y - RAD * 0.4 < w0.y && p.y > w0.y - 12; if (ball.wet) { spur.y = w0.y; const zug = 0.9 + Math.hypot(w0.vx, w0.vz) * 0.5; v.y += (w0.y + 0.02 - p.y) * 95 * dt; v.y *= Math.exp(-5 * dt); v.x += (w0.vx - v.x) * zug * dt; v.z += (w0.vz - v.z) * zug * dt; if (!wasWet && v.y < -1.5) audio?.splash(); }
  if (jump && !G.an && (ball.ground || ball.wet)) { v.y = 4.6; ball.ground = false; } jump = false;
  p.addScaledVector(v, dt);
  // Boden: Neigung aus drei Hoehenproben
  ball.ground = false; const g = boden(p.x, p.z, p.y - RAD), e = 0.12;
  if (p.y - RAD * 1.6 < g) {
    let gx = (boden(p.x + e, p.z, g + 0.1) - boden(p.x - e, p.z, g + 0.1)) / (2 * e), gz = (boden(p.x, p.z + e, g + 0.1) - boden(p.x, p.z - e, g + 0.1)) / (2 * e); if (Math.abs(gx) > 1.6 || Math.abs(gz) > 1.6) gx = gz = 0;
    nrm.set(-gx, 1, -gz).normalize(); const soll = g + RAD / nrm.y; // am Hang liegt der Mittelpunkt hoeher
    if (p.y < soll) { p.y = soll; const vn = v.dot(nrm); if (vn < 0) { v.addScaledVector(nrm, -vn * (vn < -2.2 ? 1.38 : 1)); if (vn < -2.2) audio?.boden(-vn); } ball.ground = true; } else if (p.y < soll + 0.03) ball.ground = true;
    if (ball.ground && il < 0.05 && v.lengthSq() < 0.06 && nrm.y > 0.93) v.multiplyScalar(0.8);
  }
  // in Mulden stoesst die Kugel seitlich an: acht Punkte unter dem Ball pruefen
  if (ball.ground) for (let i = 0; i < 8; i++) { const d = RAD * 0.72, h = boden(p.x + Math.cos(i * 0.785) * d, p.z + Math.sin(i * 0.785) * d, p.y - RAD), y = h + RAD * 0.694; if (y > p.y && y - p.y < 0.12) p.y = y; }
  for (const o of K.collidersNear(p.x, p.z)) { if (o.bahn && o.bahn !== K.spiel?.bahn) continue; const h = K.hit(o, p, RAD); if (!h) continue; nrm.set(h[0], h[1], h[2]); p.addScaledVector(nrm, h[3]); const vn = v.dot(nrm) - (o.om ? o.om * ((p.z - o.z) * h[0] - (p.x - o.x) * h[2]) : 0) - (o.vx ? o.vx * h[0] + o.vz * h[2] : 0); if (vn < 0) { v.addScaledVector(nrm, -vn * (h[1] > 0.7 ? (vn < -2 ? 1.35 : 1) : 1.68)); if (o.prall && h[1] < 0.6 && vn < -0.4) { ball.np = (ball.np || 0) + 1; v.addScaledVector(nrm, o.prall * Math.pow(0.8, ball.np)); o.stoss(); audio?.trommel(); } else if (vn < -1) audio?.[h[1] > 0.7 ? 'boden' : 'bump'](-vn); } if (h[1] > 0.6) ball.ground = true; }
  if (K.TIEFE && p.y < K.TIEFE && !G.an) reise(K.ORTE.start); const r = Math.hypot(p.x, p.z), g0 = K.GRENZE; if (r > g0) { p.x *= g0 / r; p.z *= g0 / r; const vr = (v.x * p.x + v.z * p.z) / g0; if (vr > 0) { v.x -= vr * p.x / g0 * 1.5; v.z -= vr * p.z / g0 * 1.5; } }
  e1.set(v.z, 0, -v.x); const w = e1.length(); if (w > 0.001) spin.premultiply(q1.setFromAxisAngle(e1.divideScalar(w), w / RAD * dt)).normalize();
  if (G.an) G.schritt(dt);
}
function reise(o, still) { if (!still && G.an) golfEnde(); W.ortswechsel(o.x, o.z); ball.p.set(o.x, 0, o.z); ball.p.y = (o.y ? K.groundAt(o.x, o.z, o.y) : K.groundAt(o.x, o.z, K.height(o.x, o.z) + 0.4)) + RAD + 0.05; ball.v.set(0, 0, 0); yaw = o.yaw; pitch = 0.22; letzter = o.name; zeige(o.name); snap = true; zielYaw = null; }

// ---- Kamera ----
let snap = true, senk = 0, blick = { x: 0, y: 0, z: 0 }; const look = new THREE.Vector3();
function kamera(dt, t) {
  if (feier) { feier += dt; blick = W.titel(camera, feier * 1.6); U.uBallView.value.set(0, 0, 0); return; }
  if (mode === 'titel') { blick = W.titel(camera, t); U.uBallView.value.set(0, 0, 0); return; }
  if (G.an) { // Blick folgt der Bahn oder der Stroemung, bis man selbst dreht
    const dreh = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), nick = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (dreh) { yaw -= dreh * dt * (keys.ShiftLeft || keys.ShiftRight ? 0.3 : 1.1); zielYaw = null; } pitch = clamp(pitch + nick * dt * 0.8, -0.2, 1.4);
    if (!G.bereit && !G.fertig && !ptr.size) zielYaw = G.richtung() ?? zielYaw; if (zielYaw !== null) { const d = Math.atan2(Math.sin(zielYaw - yaw), Math.cos(zielYaw - yaw)); yaw += d * (1 - Math.exp(-dt * (G.bereit ? 4 : 2.2))); if (Math.abs(d) < 0.004) zielYaw = null; } if (schwenk !== null && ziel !== null) yaw += Math.atan2(Math.sin(schwenk - yaw), Math.cos(schwenk - yaw)) * (1 - Math.exp(-dt * 3.2)); G.bild(dt, ziel ?? yaw); }
  // eingelocht: die Kamera beugt sich ueber das Loch, bis es weitergeht
  const drin = G.an && G.fertig && ball.p.y < G.b.loch.y; senk += ((drin ? 1 : 0) - senk) * (1 - Math.exp(-dt * (drin ? 3.2 : 9))); if (!drin && snap) senk = 0; const pk = pitch + (Math.max(1.12, pitch) - pitch) * senk;
  shown += (dist - shown) * Math.min(1, dt * 8); e2.copy(ball.p); e2.y += (0.16 + shown * 0.07) * (1 - senk); if (drin) e2.y = G.b.loch.y - 0.1; snap ? look.copy(e2) : look.lerp(e2, 1 - Math.exp(-dt * 18)); snap = false;
  let d = shown + (Math.min(shown, 2.3) - shown) * senk; const dx = Math.sin(yaw) * Math.cos(pk), dy = Math.sin(pk), dz = Math.cos(yaw) * Math.cos(pk);
  // nie durch den Boden schauen
  let y = look.y + dy * d; for (const f of [0.35, 0.7, 1]) y = Math.max(y, look.y + (K.groundAt(look.x + dx * d * f, look.z + dz * d * f, look.y + 0.5) + 0.22 - look.y) / f);
  camera.position.set(look.x + dx * d, y, look.z + dz * d); camera.lookAt(look); camera.updateMatrixWorld(); U.uBallView.value.copy(ball.p).applyMatrix4(camera.matrixWorldInverse);
}

// ---- Bedienung ----
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (/^(Arrow|Space)/.test(e.code) && mode === 'spiel' && !/BUTTON|INPUT/.test(e.target.tagName)) e.preventDefault(); if (e.target.tagName === 'INPUT' || !$('wahl').hidden) { if (e.code === 'Escape') $('wahl').hidden = true; return; } keys[e.code] = true; if (e.code === 'Space' && !e.repeat && e.target.tagName !== 'BUTTON') { if (G.an) G.halten(); else jump = true; } if (e.code === 'KeyR' && !e.repeat && G.an) G.zurueck(true); if (e.code === 'Escape') { orteAuf(false); bahnenAuf(false); menueAuf(false); G.abbrechen(); ziel = null; } });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') G.los(yaw); }); addEventListener('blur', () => { if (G.laden) G.abbrechen(); for (const k in keys) keys[k] = false; });
const ptr = new Map(); let pinch = 0, ziel = null, schwenk = null;
// Schleuder: Finger irgendwo auflegen, ziehen, loslassen. Der Ball fliegt genau entgegen der Zugrichtung (bezogen auf das Bild), die Kamera bleibt dabei stehen.
// Umschauen: zwei Finger, rechte Maustaste oder A und D; solange der Ball rollt auch ein Finger
const schleudern = (p, e) => { const dx = e.clientX - p.x0, dy = e.clientY - p.y0, l = Math.hypot(dx, dy); if (l < 8 && G.laden !== 2) return; if (G.ziehen(clamp((l - 8) / clamp(Math.min(innerWidth, innerHeight) * 0.42, 120, 280), 0, 1)) && l > 8) { p.yaw0 ??= yaw; const w = Math.atan2(dx, dy); ziel = p.yaw0 + w; schwenk = p.yaw0 + 0.7 * Math.sin(w) * Math.min(1, (l - 8) / 45); } };
canvas.addEventListener('pointerdown', e => { if (mode !== 'spiel') return; orteAuf(false); bahnenAuf(false); menueAuf(false); canvas.setPointerCapture(e.pointerId); const zug = G.an && G.bereit && !G.laden && !ptr.size && !e.button; if (zug || !G.an || !G.bereit) zielYaw = null; const move = !G.an && e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && ![...ptr.values()].some(p => p.move); if (ptr.size) { for (const p of ptr.values()) p.zug = false; if (G.laden === 2) G.abbrechen(); ziel = null; } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, move, zug }); if (move) { $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; } pinch = 0; });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return;
  if (p.move) { let x = (e.clientX - p.x0) / 50, y = (e.clientY - p.y0) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; $('stick').firstChild.style.transform = `translate(${x * 45}px,${y * 45}px)`; return; }
  if (p.zug) { schleudern(p, e); return; }
  const looks = [...ptr.values()].filter(q => !q.move), ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY;
  if (looks.length === 2) { const d = Math.hypot(looks[0].x - looks[1].x, looks[0].y - looks[1].y); if (pinch) dist = clamp(dist * pinch / d, 0.9, 16); pinch = d; }
  const k = (e.pointerType === 'mouse' ? 0.005 : 0.0075) / looks.length; zielYaw = null; yaw -= (p.x - ox) * k; pitch = clamp(pitch + (p.y - oy) * k, -0.45, 1.45); });
canvas.addEventListener('pointermove', e => { if (!ptr.size && e.pointerType === 'mouse') canvas.style.cursor = mode === 'spiel' && G.an && G.bereit ? 'grab' : ''; });
const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (p?.zug && G.laden === 2) { if (e.type === 'pointerup') { schleudern(p, e); G.los(ziel ?? yaw); } else G.abbrechen(); } if (p?.zug) { if (p.yaw0 !== undefined && G.bereit) zielYaw = p.yaw0; ziel = schwenk = null; } if (p?.move) { stick.x = stick.y = 0; $('stick').hidden = true; $('stick').firstChild.style.transform = ''; } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); dist = clamp(dist * Math.exp(e.deltaY * 0.0012), 0.9, 16); }, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault());
function menueAuf(a) { $('leiste').classList.toggle('auf', a); $('b-menue').setAttribute('aria-expanded', a); }
$('b-menue').onclick = () => { const a = !$('leiste').classList.contains('auf'); orteAuf(false); bahnenAuf(false); menueAuf(a); }; $('leiste').addEventListener('click', e => { if (e.target.closest('#b-golf,#b-ball2,#b-orte,#g-zurueck,#g-raus')) menueAuf(false); });
function orteAuf(a) { if (a) bahnenAuf(false); $('orte').hidden = !a; $('b-orte').setAttribute('aria-expanded', a); }
$('b-orte').onclick = () => orteAuf($('orte').hidden); $('b-zeit').onclick = () => { zeit = (zeit + 1) % 4; $('zeit').textContent = ZEITEN[zeit].n; };
$('b-ton').onclick = () => { const a = audio ? audio.toggle() : false; $('b-ton').textContent = a ? 'Ton an' : 'Ton aus'; $('b-ton').setAttribute('aria-pressed', a); }; const malMusik = () => { $('b-musik').textContent = audio && !audio.musik ? 'Musik aus' : 'Musik an'; $('b-musik').setAttribute('aria-pressed', !audio || audio.musik); }; $('b-musik').onclick = () => { audio?.musikUm(); malMusik(); }; $('b-sprung').onpointerdown = () => { jump = true; };
// ---- Golf-Bedienung ----
$('g-zurueck').onclick = () => { G.zurueck(true); canvas.focus(); }; $('g-raus').onclick = $('g-frei').onclick = () => { golfEnde(); canvas.focus(); }; $('g-nochmal').onclick = () => golfStart(G.b); $('g-weiter').onclick = () => { if (G.amZiel()) tafelAuf(); else golfStart(W.bahnen[W.bahnen.indexOf(G.b) + 1]); };
// ---- Ende einer Welt: Rundflug und Ergebnistafel ----
let feier = 0;
const zelle = (art, text, klasse) => { const e = document.createElement(art); e.textContent = text; if (klasse) e.className = klasse; return e; }, zuPar = d => d === 0 ? '±0' : d > 0 ? `+${d}` : `−${-d}`;
function tafelAuf() {
  const E = G.ergebnis(), L = E.leute, s = L[0], gleich = !E.allein && L[1] && L[0].summe === L[1].summe, T = $('e-tabelle'); feier = 0.001; G.pfeil.visible = false; $('g-ende').hidden = $('golf').hidden = true; $('leiste').hidden = true; menueAuf(false);
  $('e-titel').textContent = E.allein ? (E.voll ? 'Geschafft!' : 'Am Ziel!') : gleich ? 'Gleichstand!' : `${s.name} gewinnt!`;
  const schnitt = s.zuPar / Math.max(1, s.n), sterne = schnitt <= 0 ? 3 : schnitt <= 1.5 ? 2 : 1; $('e-sterne').hidden = !E.allein || !E.voll; $('e-sterne').setAttribute('aria-label', `${sterne} von 3 Sternen`); [...$('e-sterne').children].forEach((x, i) => x.classList.toggle('an', i < sterne));
  $('e-text').textContent = E.allein ? `${WELTEN[W.name]}: ${s.summe} Schläge, ${s.zuPar === 0 ? 'genau Par' : s.zuPar < 0 ? `${-s.zuPar} unter Par` : `${s.zuPar} über Par`}.` + (E.rekord ? ' Neuer Rekord!' : E.voll ? ` Deine beste Runde: ${E.best}.` : ` ${s.n} von ${W.bahnen.length} Bahnen gespielt.`) : `${WELTEN[W.name]}, ${s.n} von ${W.bahnen.length} Bahnen gespielt.`;
  T.textContent = ''; const reihe = (kopf, werte, summe, klasse) => { const r = document.createElement('tr'); if (klasse) r.className = klasse; const k = zelle('th', kopf); k.scope = 'row'; r.append(k, ...werte, zelle('td', summe, 'summe')); T.append(r); return r; };
  { const r = document.createElement('tr'); r.append(zelle('th', 'Bahn'), ...W.bahnen.map((b, i) => zelle('th', i + 1)), zelle('th', 'Gesamt')); T.append(r); } reihe('Par', E.par.map(p => zelle('td', p)), E.par.reduce((a, b) => a + b, 0), 'par');
  for (const l of L) { const r = reihe(l.name, l.werte.map((w, i) => zelle('td', w || '–', !w ? '' : w < E.par[i] ? 'gut' : w > E.par[i] ? 'ueber' : '')), l.summe, 'wer'); if (l.farbe) r.style.setProperty('--f', l.farbe); } if (E.allein) reihe('Zu Par', s.werte.map((w, i) => zelle('td', w ? zuPar(w - E.par[i]) : '')), zuPar(s.zuPar), 'par');
  const namen = Object.keys(WELTEN).filter(n => n !== 'alpen'), naechste = namen[(namen.indexOf(W.name) + 1) % namen.length]; $('e-weiter').textContent = `Weiter: ${WELTEN[naechste]}`; $('e-weiter').onclick = async () => { const alle = runde?.leute, knopf = [...$('ergebnis').querySelectorAll('button')]; knopf.forEach(b => { b.disabled = true; }); $('e-weiter').textContent = `${WELTEN[naechste]} lädt …`; await new Promise(f => setTimeout(f, 30)); try { START = naechste; malWelt(); await holen(naechste); if (alle) runde = { leute: alle.map(q => ({ ...q, summe: 0, werte: {} })), dran: 0, bahnen: 0 }; tafelZu(); golfStart(W.bahnen[0]); } catch (e) { console.error(e); $('e-weiter').textContent = 'Noch einmal versuchen'; } knopf.forEach(b => { b.disabled = false; }); };
  const offen = G.offen(); $('e-offen').hidden = !offen; $('e-offen').onclick = () => { tafelZu(); golfStart(offen); };
  $('konfetti').textContent = ''; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (let i = 0; i < 26; i++) { const k = document.createElement('i'); k.style.cssText = `left:${(i * 37 + 5) % 100}%;background:${['#e0a324', '#c23b2a', '#f7ebcb', '#4a9b52', '#3b78d0'][i % 5]};animation-delay:${-(i * 0.73 % 5)}s;animation-duration:${4 + i * 7 % 5 * 0.5}s`; $('konfetti').append(k); }
  $('ergebnis').hidden = false; audio?.sieg?.(); $('e-weiter').focus({ preventScroll: true });
}
function tafelZu() { feier = 0; $('ergebnis').hidden = true; $('konfetti').textContent = ''; $('leiste').hidden = false; snap = true; canvas.focus(); }
$('e-nochmal').onclick = () => { G.neueTour(W); tafelZu(); golfStart(W.bahnen[0]); };
$('e-menue').onclick = () => { tafelZu(); golfEnde(); G.neueTour(null); mode = 'titel'; $('leiste').hidden = true; $('b-sprung').hidden = true; START = W.name; malWelt(); for (const k of KNOEPFE) $(k).disabled = false; $('b-los').textContent = 'Golf spielen'; $('start').hidden = false; filmAb(START); };
// ---- Gegeneinander: jeder hat seinen Ball, die der anderen liegen sichtbar auf der Bahn ----
G.sprung = () => { snap = true; }; G.wechsel = r => { const s = r.leute[r.dran]; fig.zieh(s); r.leute.forEach((x, i) => { const f = andere[i] ||= figur(RAD, x); f.zieh(x); f.g.visible = i !== r.dran && !!x.p && !x.fertig; if (x.p) f.g.position.copy(x.p); scene.add(f.g); }); for (let i = r.leute.length; i < andere.length; i++) andere[i].g.visible = false; };
const FARBE = ['#d8402d', '#3b78d0', '#e0a324', '#4a9b52']; let leute = [], jetztDran = 0, runde = null, danach = null;
function wahlAuf(gegen, dann) { danach = dann; orteAuf(false); bahnenAuf(false); jetztDran = 0; if (gegen && !leute.length) leute = [{ name: 'Rot', ...wahl, ton: 0 }, { name: 'Blau', muster: 2, hut: 1, ton: 6 }].map((s, i) => ({ ...s, farbe: FARBE[i] })); $('w-titel').textContent = gegen ? 'Gegeneinander' : 'Dein Ball'; $('w-los').textContent = gegen ? 'Los geht’s' : 'Fertig'; $('w-zu').hidden = !gegen; $('w-leute').hidden = !gegen; $('wahl').dataset.gegen = gegen ? 1 : ''; malWahl(); $('wahl').hidden = false; $('w-los').focus({ preventScroll: true }); }
function malWahl(nurBall) { const gegen = !!$('wahl').dataset.gegen, ich = gegen ? leute[jetztDran] : { ...wahl }, bild = vorschau(ich.ton ?? 0), nimm = () => { if (!gegen) { merke(ich); if (!G.runde) fig.zieh(wahl); } };
  for (const [art, L] of [['hut', HUETE], ['muster', MUSTER]]) { const E = $('w-' + art); E.textContent = ''; L.forEach(([n], i) => { const b = document.createElement('button'), m = document.createElement('img'); m.src = bild[art][i]; m.alt = ''; b.append(m, n); b.setAttribute('aria-pressed', ich[art] === i); b.onclick = () => { ich[art] = i; nimm(); for (const [k, c] of [...E.children].entries()) c.setAttribute('aria-pressed', k === i); }; E.append(b); }); }
  { const E = $('w-ton'); E.textContent = ''; TOENE.forEach(([n, f], i) => { const b = document.createElement('button'); b.style.background = f; b.title = n; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', ich.ton === i); b.onclick = () => { ich.ton = i; nimm(); [...E.children].forEach((c, k) => c.setAttribute('aria-pressed', k === i)); const v = vorschau(i).muster; [...$('w-muster').children].forEach((c, k) => { c.firstChild.src = v[k]; }); }; E.append(b); }); }
  if (!gegen || nurBall === true) return; const E = $('w-leute'); E.textContent = ''; leute.forEach((s, i) => { const d = document.createElement('div'), n = document.createElement('input'); d.style.setProperty('--f', s.farbe); d.className = i === jetztDran ? 'jetzt' : ''; n.value = s.name; n.maxLength = 12; n.setAttribute('aria-label', `Name Spieler ${i + 1}`); n.onfocus = () => { if (jetztDran !== i) { jetztDran = i; malWahl(true); [...E.querySelectorAll('div')].forEach((c, k) => { c.className = k === i ? 'jetzt' : ''; }); } }; n.oninput = () => { s.name = n.value.trim() || `Spieler ${i + 1}`; }; d.append(n); if (leute.length > 2) { const x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', `${s.name} entfernen`); x.onclick = () => { leute.splice(i, 1); leute.forEach((q, k) => { q.farbe = FARBE[k]; }); jetztDran = 0; malWahl(); }; d.append(x); } E.append(d); });
  if (leute.length < 4) { const p = document.createElement('button'); p.textContent = '+ Mitspieler'; p.onclick = () => { const i = leute.length; leute.push({ name: ['Rot', 'Blau', 'Gelb', 'Grün'].find(n => !leute.some(s => s.name === n)) || `Spieler ${i + 1}`, muster: [0, 2, 4, 3][i], hut: [0, 1, 2, 4][i], ton: [0, 6, 2, 4][i], farbe: FARBE[i] }); jetztDran = i; malWahl(); }; E.append(p); } }
$('w-zu').onclick = () => { $('wahl').hidden = true; }; $('w-los').onclick = () => { $('wahl').hidden = true; danach?.(); };
$('b-ball').onclick = $('b-ball2').onclick = () => wahlAuf(false, () => { if (mode === 'spiel') canvas.focus(); }); $('b-gegen').onclick = () => wahlAuf(true, () => { runde = { leute: leute.map(s => ({ ...s, summe: 0 })), dran: 0, bahnen: 0 }; los(START, true); });
function golfStart(b, r = runde) { $('g-weiter').hidden = W.bahnen.length < 2; orteAuf(false); bahnenAuf(false); G.start(W, b, r); scene.add(G.pfeil); pitch = 0.32; dist = Math.max(dist, 4.2); $('b-sprung').hidden = true; canvas.focus(); }
function golfEnde() { G.ende(); runde = null; G.runde = null; andere.forEach(f => { f.g.visible = false; }); fig.zieh(wahl); $('b-sprung').hidden = !touch; }
function bahnenAuf(a) { if (a) orteAuf(false); $('bahnen').hidden = !a; $('b-golf').setAttribute('aria-expanded', a); if (!a) return; $('bahnen').textContent = ''; for (const [i, b] of W.bahnen.entries()) { const k = document.createElement('button'), w = G.bestwert(b.id); k.textContent = `${i + 1}. ${b.name}`; const s = document.createElement('small'); s.textContent = `Par ${b.par}, ${b.laenge} m` + (w ? `, Bestwert ${w}` : ''); k.append(s); k.onclick = () => golfStart(b); $('bahnen').append(k); } for (const n in WELTEN) if (n !== W.name) { const k = document.createElement('button'); k.className = 'welt'; k.textContent = `Zur Umgebung ${WELTEN[n]}`; k.onclick = () => waehle(n); $('bahnen').append(k); } }
$('b-golf').onclick = () => bahnenAuf($('bahnen').hidden);
let ziele = [];
function orteListe() { ziele = [...Object.values(K.ORTE), ...K.LICHTUNGEN.map((l, i) => ({ name: `Lichtung ${i + 1}: ${l.name}`, x: l.a[0], z: l.a[1], yaw: Math.atan2(l.a[0] - l.b[0], l.a[1] - l.b[1]), r: 12 }))]; $('orte').textContent = '';
  const knopf = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; $('orte').append(b); return b; };
  for (const o of ziele) knopf(o.name, () => { reise(o); orteAuf(false); canvas.focus(); }); }
let letzter = '', aus; function zeige(t) { $('ortsname').textContent = t; $('ortsname').classList.add('da'); clearTimeout(aus); aus = setTimeout(() => $('ortsname').classList.remove('da'), 2400); }
async function los(name, spielen) { const zu = a => { for (const k of KNOEPFE) $(k).disabled = a; }; zu(true); if (film.paused) { filmNr++; filmHalt?.abort(); } /* langsames Netz: das Spiel geht vor */ clearTimeout(spaeter); try { audio ||= sound(() => W); } catch { audio = null; } malMusik(); // Ton gleich beim Antippen anlegen, spaeter erlaubt es der Browser nicht mehr
  $('b-los').textContent = 'Gleich geht es los …'; await new Promise(r => setTimeout(r, 30)); try { await holen(name, t => { $('b-los').textContent = t; }); } catch (e) { console.error(e); zu(false); $('b-los').textContent = 'Noch einmal versuchen'; return; }
  mode = 'spiel'; $('start').hidden = true; $('leiste').hidden = false; $('b-sprung').hidden = !touch; reise(K.ORTE.start); canvas.tabIndex = -1; canvas.focus(); if (spielen) golfStart(W.bahnen[0]); filmAus(); }
// Umgebung waehlen: im Startmenue laeuft die gewaehlte Welt gleich im Hintergrund, im Spiel geht es auf Bahn 1 weiter
const WELTEN = { wald: 'Wald', eis: 'Eisberg', hoehle: 'Höhle', pirat: 'Pirateninsel', wolke: 'Wolkenreich', spuk: 'Spukmoor', vulkan: 'Vulkan', wueste: 'Wüste', see: 'Unterwasser', hochland: 'Hochland', turnier: 'Action-Golf' }, ANZAHL = { wald: 6, eis: 6, hoehle: 6, pirat: 6, wolke: 6, spuk: 6, vulkan: 6, wueste: 6, see: 6, hochland: 6, turnier: 6 }, KNOEPFE = ['b-los', 'b-frei', 'b-gegen', 'b-ball'];
const malWelt = () => { for (const b of $('umgebung').children) b.setAttribute('aria-pressed', b.dataset.welt === START); };
// Startmenue: ein fertiger kleiner Film der Bahn ist sofort da, die 3D-Welt laedt dahinter
const FILM = !/[?&]film=0/.test(location.search), film = $('film'); let filmNr = 0;
let filmUrl = null, filmHalt = null; film.muted = true; film.defaultMuted = true;
async function filmAb(name) { const nr = ++filmNr; film.hidden = !FILM || name === 'alpen'; if (film.hidden) return; film.classList.add('still'); film.poster = `filme/${name}.webp`; film.removeAttribute('src'); film.load(); filmHalt?.abort(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const halt = filmHalt = new AbortController();
  let u = `filme/${name}.mp4`; try { const a = await fetch(u, { signal: halt.signal }); if (a.ok) u = URL.createObjectURL(new Blob([await a.arrayBuffer()], { type: 'video/mp4' })); } catch { /* dann direkt */ } if (nr !== filmNr) return; if (filmUrl) URL.revokeObjectURL(filmUrl); filmUrl = u.startsWith('blob:') ? u : null; film.src = u; filmLos(); }
// Im Stromsparmodus startet ein Film erst nach einer Beruehrung; bis dahin schwenkt das Standbild langsam
const filmLos = () => { if (!film.hidden && film.paused && film.getAttribute('src')) film.play().catch(() => {}); };
film.addEventListener('playing', () => film.classList.remove('still')); film.addEventListener('canplay', filmLos); for (const e of ['pointerdown', 'touchend', 'click']) addEventListener(e, filmLos, { passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) filmLos(); });
const filmAus = () => requestAnimationFrame(() => requestAnimationFrame(() => { filmNr++; film.hidden = true; film.pause(); film.removeAttribute('src'); film.load(); }));
// Eine Welt nach der anderen laden; wer wartet, bekommt den Fortschritt gesagt
let lauf = null, melde = null, spaeter = 0;
async function holen(name, sag) { while (W?.name !== name) { melde = sag; if (lauf) await lauf.catch(() => {}); else { lauf = wechseln(name, t => melde?.(t)).finally(() => { lauf = null; }); await lauf; } } }
const vorladen = warte => { clearTimeout(spaeter); spaeter = setTimeout(() => { if (mode !== 'titel' || W?.name === START) return; if (lauf) lauf.catch(() => {}).then(() => vorladen(300)); else holen(START).catch(e => console.error(e)); }, warte); };
async function waehle(name) { if (mode === 'spiel') { if (laedt || name === W?.name) return; START = name; malWelt(); bahnenAuf(false); zeige(`${WELTEN[name]} lädt …`); await holen(name); golfStart(W.bahnen[0]); return; }
  if (name === START || $('b-los').disabled) return; START = name; malWelt(); filmAb(name); vorladen(1500); }
for (const n in WELTEN) { const b = document.createElement('button'), m = document.createElement('img'), t = document.createElement('b'), k = document.createElement('small'); b.dataset.welt = n; m.src = `bilder/${n}.webp`; m.alt = ''; t.textContent = WELTEN[n]; k.textContent = `${ANZAHL[n]} Bahnen`; b.append(m, t, k); b.onclick = () => waehle(n); $('umgebung').append(b); } malWelt();
$('b-los').onclick = () => los(START, true); $('b-frei').onclick = () => los(START);

// ---- Karten laden und wechseln ----
const pauseMit = sag => t => { sag?.(t); return new Promise(r => setTimeout(r, 20)); };
let q = STUFEN[gst][1], laedt = false, bilder = 0;
async function wechseln(name, sag) {
  if (W?.name === name) return; if (G.an) golfEnde(); const alt = [W, K, scene]; laedt = true;
  try {
    if (!welten[name]) { const sc = new THREE.Scene(), pause = pauseMit(sag); sc.fog = name === 'alpen' ? new THREE.FogExp2('#fff', 0.0001) : new THREE.Fog('#fff', 40, 900); await pause('Karte lädt …'); const w = await (await KARTEN[name]()).bauen(sc, mobile, renderer, pause), kach = name === 'alpen' || /[?&]kacheln=0/.test(location.search) ? null : await kacheln(sc, () => pause('Gleich geht es los …'), mobile); welten[name] = { kach, ...w, zeiten: w.zeiten && mitFarben(w.zeiten), scene: sc, name }; }
    W = welten[name]; K = W.K; scene = W.scene; W.aktiv(); scene.add(sun, sun.target, hemi, schatten, ballMesh); camera.near = K.SICHT > 1 ? 0.16 : 0.08; camera.far = K.SICHT > 1 ? 30000 : 1600; camera.updateProjectionMatrix(); W.setGrass(q); licht(1); orteListe(); $('b-zeit').hidden = !!W.immer; $('b-golf').hidden = !W.bahnen; bahnenAuf(false); if (mode === 'spiel') renderer.compile(scene, camera); W.kach?.vorbereiten(renderer, camera).catch(e => console.error(e));
  } catch (e) { [W, K, scene] = alt; W?.aktiv(); laedt = false; throw e; }
  laedt = false;
}

// ---- Aufbau und Schleife ----
(async () => {
  KARTEN[START]?.().catch(() => {}); filmAb(START); try { await Promise.race([Promise.all([document.fonts.load('600 40px "Grenze Gotisch"'), document.fonts.load('600 18px Grenze')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* Ersatzschrift reicht */ }
  makeBall(); $('quellen').hidden = START !== 'alpen'; for (const k of KNOEPFE) $(k).disabled = false; $('b-los').textContent = 'Golf spielen';
  let last = performance.now(), t = 0, acc = 0, n = 0; const takte = []; let vor = null, ruhe = 1, halt = false;
  // Gemessen wird der mittlere Takt ueber 80 Bilder. Zu langsam: eine Stufe schlichter. Bringt das nichts (Stromsparmodus zeigt nur 30 Bilder), geht es zurueck und bleibt so
  const stelle = s => { gst = s; ratio = Math.min(devicePixelRatio, STUFEN[s][0]); q = STUFEN[s][1]; W.setGrass(q); size(); ruhe = 1; };
  function messen() { const m = [...takte].sort((a, b) => a - b)[takte.length >> 1]; takte.length = 0; $('takt').textContent = `${Math.round(1 / m)} Bilder je Sekunde, Grafikstufe ${STUFEN.length - gst} von ${STUFEN.length}`; if (ruhe-- > 0 || halt) return;
    if (m <= 0.0195) { if (vor) try { localStorage.setItem('mittelalterwelt-stufe2', gst); } catch { /* dann ohne Merken */ } vor = null; return; }
    // Der Bildschirm zeigt nur ganze Takte, deshalb darf eine Stufe auch einmal scheinbar nichts bringen
    vor ||= { m, s: gst, umsonst: -1 }; if (m > vor.m * 0.93) vor.umsonst++; else { vor.umsonst = 0; vor.m = m; }
    if (vor.umsonst >= 3 || gst === STUFEN.length - 1) { halt = true; if (vor.umsonst >= 2 && Math.abs(m - 1 / 30) < 0.0015) stelle(vor.s); return; } stelle(gst + 1); }
  const STEP = 1 / 240;
  function loop(now) {
    requestAnimationFrame(loop); if (laedt || !W || (mode === 'titel' && !film.hidden)) { last = now; return; }
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; t += dt; U.uTime.value = t;
    if (mode === 'spiel') { acc += dt; while (acc >= STEP) { step(STEP); acc -= STEP; } ballMesh.position.copy(ball.p); fig.kugel.quaternion.copy(spin); if (G.laden) { const k = G.kraft, z = k * k * 0.012, sy = ziel ?? yaw; q1.setFromAxisAngle(e1.set(Math.cos(sy), 0, -Math.sin(sy)), dt * (2 + k * 26)); spin.premultiply(q1).normalize(); ballMesh.position.x += Math.sin(sy) * k * 0.04 + (Math.random() - 0.5) * z; ballMesh.position.z += Math.cos(sy) * k * 0.04 + (Math.random() - 0.5) * z; } fig.bild(dt, ball.v, yaw); kontakt(); spur.wet = ball.wet;
      if (++n % 30 === 0 && !G.an) for (const o of ziele) if (!o.r && Math.hypot(ball.p.x - o.x, ball.p.z - o.z) < 7 && (!o.y || Math.abs(ball.p.y - o.y) < 9) && letzter !== o.name) { letzter = o.name; zeige(o.name); break; } }
    kamera(dt, t); licht(Math.min(1, dt * 1.6));
    const f = mode === 'spiel' && !feier ? ball.p : blick; U.uBall.value.copy(ball.p); U.uCenter.value.set(f.x - Math.sin(yaw) * 5, f.z - Math.cos(yaw) * 5); const weit = K.SICHT > 1 && mode !== 'spiel';
    const R = mode === 'spiel' ? (feier ? 45 : clamp(22 + dist * 2.2, 22, 55)) : weit ? 190 : 75, sc = sun.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 1; sc.far = weit ? 900 : 260; sc.updateProjectionMatrix(); }
    const g = R * 2 / sun.shadow.mapSize.x * 8; sun.target.position.set(Math.round(f.x / g) * g, Math.round(f.y / g) * g, Math.round(f.z / g) * g); sun.position.copy(sun.target.position).addScaledVector(jetzt.dir, weit ? 420 : 120);
    W.sky.dome.position.copy(camera.position); W.live(dt, t, f, camera.position, jetzt.dir, jetzt.night); W.bild(f, t, dt, camera.position, q, G.an && G.b); W.kach?.bild(camera.position, mode === 'spiel' && !feier ? ball.p : null, q);
    { const alle = mobile || gst > 2 ? 3 : 1; renderer.shadowMap.autoUpdate = alle === 1; if (alle > 1 && bilder++ % alle === 0) renderer.shadowMap.needsUpdate = true; } // die Welt steht fast still, der Ball hat unten seinen eigenen weichen Schatten
    audio?.update(); renderer.render(scene, camera); W.kach?.schattenAus();
    if (raw < 0.25 && mode === 'spiel') takte.push(raw); if (takte.length >= 80) messen();
  }
  requestAnimationFrame(loop); new Promise(r => { film.addEventListener('playing', r, { once: true }); setTimeout(r, film.hidden ? 0 : 2500); }).then(() => vorladen(400)); while (!W) await new Promise(r => setTimeout(r, 200));
  window.welt = { G, golfStart, THREE, RAD, ball, reise, renderer, camera, wechseln, get scene() { return scene; }, get K() { return K; }, get W() { return W; }, titel: a => { mode = a ? 'titel' : 'spiel'; }, set: o => { if (o.yaw !== undefined) yaw = o.yaw; if (o.pitch !== undefined) pitch = o.pitch; if (o.dist) dist = shown = o.dist; if (o.zeit !== undefined) { zeit = o.zeit; $('zeit').textContent = ZEITEN[zeit].n; licht(1); } if (o.keys) Object.assign(keys, o.keys); snap = true; }, step };
})().catch(e => { console.error(e); $('b-los').textContent = 'Die Welt konnte nicht geladen werden'; });
