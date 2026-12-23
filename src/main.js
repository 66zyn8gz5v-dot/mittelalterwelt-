// Spielschleife: Ball, Kamera, Licht und Bedienung
import * as THREE from 'three';
import * as K from './karte.js';
import { U, Bau, toon } from './bau.js';
import * as N from './natur.js';
import { buildings } from './bauten.js';
import { life, sound, spur } from './leben.js';

const $ = id => document.getElementById(id), canvas = $('bild');
const touch = matchMedia('(pointer: coarse)').matches, mobile = touch || Math.min(innerWidth, innerHeight) < 500;
$('hilfe').textContent = touch ? 'Links ziehen: rollen. Rechts ziehen: umschauen. Zwei Finger: zoomen.' : 'W A S D: rollen. Leertaste: hüpfen. Umschalt: schneller. Maus ziehen: umschauen. Mausrad: zoomen.';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.08, 1600);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
scene.fog = new THREE.Fog('#fff', 40, 900);
let ratio = Math.min(devicePixelRatio, mobile ? 1.5 : 2);
function size() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 70 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#484', 2);
sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target, hemi);

// Tageszeiten: Himmel oben/unten, Sonne, Licht, Nebel
const ZEITEN = [
  { n: 'Morgen', top: '#4a8fcb', low: '#f3dcb8', sun: '#ffe9b8', si: 2.7, dir: [0.75, 0.5, 0.42], ht: '#cfe4ff', hb: '#6d7a45', hi: 1.75, fog: '#f1dfba', near: 30, far: 780, night: 0, cl: '#fff3dd' },
  { n: 'Mittag', top: '#2a76c8', low: '#a9d6f0', sun: '#fff8e2', si: 3.1, dir: [0.35, 0.9, 0.3], ht: '#d8ecff', hb: '#768a4a', hi: 1.9, fog: '#c4e3ee', near: 60, far: 1050, night: 0, cl: '#ffffff' },
  { n: 'Abend', top: '#6a63a8', low: '#ffae6b', sun: '#ffb066', si: 2.9, dir: [-0.8, 0.34, 0.35], ht: '#d9b8d8', hb: '#6a5640', hi: 1.95, fog: '#eaa57c', near: 30, far: 720, night: 0.35, cl: '#ffc9a8' },
  { n: 'Nacht', top: '#081230', low: '#274575', sun: '#c9dcff', si: 1.15, dir: [-0.45, 0.7, -0.5], ht: '#6f92d8', hb: '#24384a', hi: 1.15, fog: '#263f6b', near: 20, far: 560, night: 1, cl: '#7186b4' },
].map(z => ({ ...z, top: new THREE.Color(z.top), low: new THREE.Color(z.low), sun: new THREE.Color(z.sun), ht: new THREE.Color(z.ht), hb: new THREE.Color(z.hb), fog: new THREE.Color(z.fog), cl: new THREE.Color(z.cl), dir: new THREE.Vector3(...z.dir).normalize() }));
let zeit = 0, sky, glow; const jetzt = { ...ZEITEN[0], dir: ZEITEN[0].dir.clone() }; for (const k of ['top', 'low', 'sun', 'ht', 'hb', 'fog', 'cl']) jetzt[k] = jetzt[k].clone();
const DUNKEL = new THREE.Color('#33414f'), WARM = new THREE.Color('#ffc861');
function licht(k) {
  const z = ZEITEN[zeit]; for (const c of ['top', 'low', 'sun', 'ht', 'hb', 'fog', 'cl']) jetzt[c].lerp(z[c], k); for (const c of ['si', 'hi', 'near', 'far', 'night']) jetzt[c] = K.lerp(jetzt[c], z[c], k); jetzt.dir.lerp(z.dir, k).normalize();
  sky.u.top.value.copy(jetzt.top); sky.u.low.value.copy(jetzt.low); sky.u.sun.value.copy(jetzt.sun); sky.u.dir.value.copy(jetzt.dir); U.uNight.value = jetzt.night; sky.u.cl.value.copy(jetzt.cl); sky.u.fogc.value.copy(jetzt.fog);
  sun.color.copy(jetzt.sun); sun.intensity = jetzt.si; hemi.color.copy(jetzt.ht); hemi.groundColor.copy(jetzt.hb); hemi.intensity = jetzt.hi; scene.fog.color.copy(jetzt.fog); scene.fog.near = jetzt.near; scene.fog.far = jetzt.far; glow.color.copy(DUNKEL).lerp(WARM, K.smooth(0, 0.35, jetzt.night));
}

// ---- Ball ----
const RAD = 0.13, ball = { p: new THREE.Vector3(), v: new THREE.Vector3(), ground: false, wet: false }, spin = new THREE.Quaternion();
let ballMesh, schatten; const hoch = new THREE.Vector3(0, 1, 0), neig = new THREE.Vector3(0, 1, 0);
function kontakt() { const { p } = ball, g = K.groundAt(p.x, p.z, p.y - RAD), e = 0.1; let gx = (K.groundAt(p.x + e, p.z, g + 0.1) - K.groundAt(p.x - e, p.z, g + 0.1)) / (2 * e), gz = (K.groundAt(p.x, p.z + e, g + 0.1) - K.groundAt(p.x, p.z - e, g + 0.1)) / (2 * e); if (Math.abs(gx) > 1.6 || Math.abs(gz) > 1.6) gx = gz = 0; neig.set(-gx, 1, -gz).normalize(); const h = p.y - g - RAD / neig.y; schatten.position.set(p.x, g, p.z).addScaledVector(neig, 0.008); schatten.quaternion.setFromUnitVectors(hoch, neig); schatten.material.uniforms.k.value = 1 - K.smooth(0, 0.7, h); schatten.visible = !ball.wet && h < 0.7; }
function makeBall() {
  const g = new THREE.SphereGeometry(RAD, 48, 32), p = g.attributes.position, v = new THREE.Vector3(), dots = [], c = []; const n = 150; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y); dots.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let m = 0; for (const d of dots) m = Math.max(m, v.dot(d)); const k = K.smooth(0.9945, 0.9985, m), red = Math.abs(v.y) < 0.13; const col = new THREE.Color(red ? '#d8402d' : '#fffdf4').multiplyScalar(1 - k * 0.2); c.push(col.r, col.g, col.b); v.multiplyScalar(RAD * (1 - k * 0.03)); p.setXYZ(i, v.x, v.y, v.z); }
  // weicher Kontaktschatten, damit der Ball sichtbar aufliegt
  schatten = new THREE.Mesh(new THREE.CircleGeometry(RAD * 1.5, 28).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float k; varying vec2 u; void main(){ gl_FragColor = vec4(.05, .06, .03, smoothstep(1., .15, length(u)) * .55 * k); }' })); scene.add(schatten);
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); ballMesh = new THREE.Mesh(g, toon({}, { see: false })); ballMesh.castShadow = true; scene.add(ballMesh);
}
const keys = {}, stick = { x: 0, y: 0 }; let yaw = 0, pitch = 0.3, dist = 2.3, shown = 2.3, mode = 'titel', audio = null, jump = false, idle = 0;
const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), nrm = new THREE.Vector3();

function step(dt) {
  const { p, v } = ball; let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y;
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; } const s = Math.sin(yaw), c = Math.cos(yaw), acc = (ball.ground ? 15 : 5) * (keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > 0.97 ? 1.7 : 1);
  v.x += (ix * c + iz * s) * acc * dt; v.z += (-ix * s + iz * c) * acc * dt; v.y -= 13 * dt;
  const dr = Math.exp(-dt * (ball.ground ? 1.25 : 0.15)); v.x *= dr; v.z *= dr;
  // im Bach treibt der Ball
  const wasWet = ball.wet; ball.wet = p.y - RAD * 0.4 < K.WATER && K.height(p.x, p.z) < K.WATER; if (ball.wet) { v.y += (K.WATER + 0.02 - p.y) * 95 * dt; v.y *= Math.exp(-5 * dt); v.x += (0.9 - v.x) * 0.9 * dt; v.z += (0.36 * Math.cos(p.x * 0.045 + 0.5) * 0.9 - v.z) * 0.9 * dt; if (!wasWet && v.y < -1.5) audio?.splash(); }
  if (jump && (ball.ground || ball.wet)) { v.y = 4.6; ball.ground = false; } jump = false;
  p.addScaledVector(v, dt);
  // Boden: Neigung aus drei Hoehenproben
  ball.ground = false; const g = K.groundAt(p.x, p.z, p.y - RAD), e = 0.12;
  if (p.y - RAD * 1.6 < g) {
    let gx = (K.groundAt(p.x + e, p.z, g + 0.1) - K.groundAt(p.x - e, p.z, g + 0.1)) / (2 * e), gz = (K.groundAt(p.x, p.z + e, g + 0.1) - K.groundAt(p.x, p.z - e, g + 0.1)) / (2 * e); if (Math.abs(gx) > 1.6 || Math.abs(gz) > 1.6) gx = gz = 0;
    nrm.set(-gx, 1, -gz).normalize(); const soll = g + RAD / nrm.y; // am Hang liegt der Mittelpunkt hoeher
    if (p.y < soll) { p.y = soll; const vn = v.dot(nrm); if (vn < 0) { v.addScaledVector(nrm, -vn * (vn < -2.2 ? 1.38 : 1)); if (vn < -2.2) audio?.bump(-vn * 0.7); } ball.ground = true; } else if (p.y < soll + 0.03) ball.ground = true;
    if (ball.ground && il < 0.05 && v.lengthSq() < 0.06 && nrm.y > 0.93) v.multiplyScalar(0.8);
  }
  // in Mulden stoesst die Kugel seitlich an: acht Punkte unter dem Ball pruefen
  if (ball.ground) for (let i = 0; i < 8; i++) { const d = RAD * 0.72, h = K.groundAt(p.x + Math.cos(i * 0.785) * d, p.z + Math.sin(i * 0.785) * d, p.y - RAD), y = h + RAD * 0.694; if (y > p.y && y - p.y < 0.12) p.y = y; }
  for (const o of K.collidersNear(p.x, p.z)) { const h = K.hit(o, p, RAD); if (!h) continue; nrm.set(h[0], h[1], h[2]); p.addScaledVector(nrm, h[3]); const vn = v.dot(nrm); if (vn < 0) { v.addScaledVector(nrm, -vn * (h[1] > 0.7 ? (vn < -2 ? 1.35 : 1) : 1.68)); if (vn < -1.2) audio?.bump(-vn); } if (h[1] > 0.6) ball.ground = true; }
  const r = Math.hypot(p.x, p.z); if (r > 113) { p.x *= 113 / r; p.z *= 113 / r; const vr = (v.x * p.x + v.z * p.z) / 113; if (vr > 0) { v.x -= vr * p.x / 113 * 1.5; v.z -= vr * p.z / 113 * 1.5; } }
  e1.set(v.z, 0, -v.x); const w = e1.length(); if (w > 0.001) spin.premultiply(q1.setFromAxisAngle(e1.divideScalar(w), w / RAD * dt)).normalize();
}
function reise(o) { ball.p.set(o.x, 0, o.z); ball.p.y = (o.y ? K.groundAt(o.x, o.z, o.y) : K.groundAt(o.x, o.z, K.height(o.x, o.z) + 0.4)) + RAD + 0.05; ball.v.set(0, 0, 0); yaw = o.yaw; pitch = 0.22; letzter = o.name; zeige(o.name); snap = true; }

// ---- Kamera ----
let snap = true; const look = new THREE.Vector3();
function kamera(dt, t) {
  if (mode === 'titel') { const a = t * 0.035 + 0.35; camera.position.set(Math.sin(a) * 34 + 4, 36 + Math.sin(t * 0.1) * 3, 30 + Math.cos(a) * 26); camera.lookAt(0, 33, -85); U.uBallView.value.set(0, 0, 0); return; }
  shown += (dist - shown) * Math.min(1, dt * 8); e2.copy(ball.p); e2.y += 0.16 + shown * 0.07; snap ? look.copy(e2) : look.lerp(e2, 1 - Math.exp(-dt * 18)); snap = false;
  let d = shown; const dx = Math.sin(yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = Math.cos(yaw) * Math.cos(pitch);
  // nie durch den Boden schauen
  let y = look.y + dy * d; for (const f of [0.35, 0.7, 1]) y = Math.max(y, look.y + (K.groundAt(look.x + dx * d * f, look.z + dz * d * f, look.y + 0.5) + 0.22 - look.y) / f);
  camera.position.set(look.x + dx * d, y, look.z + dz * d); camera.lookAt(look); camera.updateMatrixWorld(); U.uBallView.value.copy(ball.p).applyMatrix4(camera.matrixWorldInverse);
}

// ---- Bedienung ----
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (/^(Arrow|Space)/.test(e.code) && mode === 'spiel' && e.target.tagName !== 'BUTTON') e.preventDefault(); keys[e.code] = true; if (e.code === 'Space' && !e.repeat && e.target.tagName !== 'BUTTON') jump = true; if (e.code === 'Escape') orteAuf(false); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const ptr = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', e => { if (mode !== 'spiel') return; orteAuf(false); canvas.setPointerCapture(e.pointerId); const move = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && ![...ptr.values()].some(p => p.move); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, move }); if (move) { $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; } pinch = 0; });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return;
  if (p.move) { let x = (e.clientX - p.x0) / 50, y = (e.clientY - p.y0) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; $('stick').firstChild.style.transform = `translate(${x * 45}px,${y * 45}px)`; return; }
  const looks = [...ptr.values()].filter(q => !q.move); const ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY;
  if (looks.length === 2) { const d = Math.hypot(looks[0].x - looks[1].x, looks[0].y - looks[1].y); if (pinch) dist = K.clamp(dist * pinch / d, 0.9, 16); pinch = d; return; }
  const k = e.pointerType === 'mouse' ? 0.005 : 0.0075; yaw -= (p.x - ox) * k; pitch = K.clamp(pitch + (p.y - oy) * k, -0.45, 1.45); });
const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (p?.move) { stick.x = stick.y = 0; $('stick').hidden = true; $('stick').firstChild.style.transform = ''; } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); dist = K.clamp(dist * Math.exp(e.deltaY * 0.0012), 0.9, 16); }, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault());
function orteAuf(a) { $('orte').hidden = !a; $('b-orte').setAttribute('aria-expanded', a); }
$('b-orte').onclick = () => orteAuf($('orte').hidden); $('b-zeit').onclick = () => { zeit = (zeit + 1) % 4; $('zeit').textContent = ZEITEN[zeit].n; };
$('b-ton').onclick = () => { const a = audio ? audio.toggle() : false; $('b-ton').textContent = a ? 'Ton an' : 'Ton aus'; $('b-ton').setAttribute('aria-pressed', a); }; $('b-sprung').onpointerdown = () => { jump = true; };
const ziele = [...Object.values(K.ORTE), ...K.LICHTUNGEN.map((l, i) => ({ name: `Lichtung ${i + 1}: ${l.name}`, x: l.a[0], z: l.a[1], yaw: Math.atan2(l.a[0] - l.b[0], l.a[1] - l.b[1]), r: 12 }))];
for (const o of ziele) { const b = document.createElement('button'); b.textContent = o.name; b.onclick = () => { reise(o); orteAuf(false); canvas.focus(); }; $('orte').append(b); }
let letzter = '', aus; function zeige(t) { $('ortsname').textContent = t; $('ortsname').classList.add('da'); clearTimeout(aus); aus = setTimeout(() => $('ortsname').classList.remove('da'), 2400); }
$('b-los').onclick = () => { mode = 'spiel'; $('start').hidden = true; $('leiste').hidden = false; $('b-sprung').hidden = !touch; try { audio = sound(); } catch { audio = null; } reise(K.ORTE.start); canvas.tabIndex = -1; canvas.focus(); };

// ---- Aufbau und Schleife ----
const frame = () => new Promise(r => setTimeout(r, 20));
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('600 40px "Grenze Gotisch"'), document.fonts.load('600 18px Grenze')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* Ersatzschrift reicht */ }
  await frame(); N.initTextures(); sky = N.sky(scene, mobile); N.terrain(scene); N.water(scene); await frame(); glow = buildings(scene).glow; await frame(); N.forest(scene, mobile); await frame();
  const setGrass = N.grass(scene, mobile), live = life(scene, mobile); makeBall(); licht(1);
  let last = performance.now(), t = 0, acc = 0, q = 1, slow = 0, n = 0;
  const STEP = 1 / 240;
  function loop(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; t += dt; U.uTime.value = t;
    if (mode === 'spiel') { acc += dt; while (acc >= STEP) { step(STEP); acc -= STEP; } ballMesh.position.copy(ball.p); ballMesh.quaternion.copy(spin); kontakt(); spur.v = Math.hypot(ball.v.x, ball.v.z); spur.ground = ball.ground; spur.wet = ball.wet;
      if (++n % 30 === 0) for (const o of ziele) if (!o.r && Math.hypot(ball.p.x - o.x, ball.p.z - o.z) < 7 && (!o.y || Math.abs(ball.p.y - o.y) < 9) && letzter !== o.name) { letzter = o.name; zeige(o.name); break; } }
    kamera(dt, t); licht(Math.min(1, dt * 1.6));
    const f = mode === 'spiel' ? ball.p : camera.position; U.uBall.value.copy(ball.p); U.uCenter.value.set(f.x - Math.sin(yaw) * 5, f.z - Math.cos(yaw) * 5);
    const R = mode === 'spiel' ? K.clamp(22 + dist * 2.2, 22, 55) : 75, sc = sun.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix(); }
    const g = R * 2 / sun.shadow.mapSize.x * 8; sun.target.position.set(Math.round(f.x / g) * g, mode === 'spiel' ? Math.round(f.y / g) * g : 15, Math.round((f.z - (mode === 'spiel' ? 0 : 50)) / g) * g); sun.position.copy(sun.target.position).addScaledVector(jetzt.dir, 120);
    sky.dome.position.copy(camera.position); live(dt, t, f, camera.position, jetzt.dir, jetzt.night); drehen(dt); N.updateChunks(camera.position, q);
    audio?.update(ball.p, Math.hypot(ball.v.x, ball.v.z), ball.ground, jetzt.night, t); renderer.render(scene, camera);
    // zu langsame Geraete bekommen weniger Gras und eine groebere Aufloesung
    slow = slow * 0.97 + raw * 0.03; if (t > 4 && slow > 0.027 && q > 0.45) { q -= 0.18; setGrass(q); ratio = Math.max(0.8, ratio * 0.84); size(); slow = 0.018; }
    requestAnimationFrame(loop);
  }
  const { drehend, schwingend } = await import('./bauten.js'); const drehen = dt => { drehend.forEach(m => { m.rotation.z -= dt * 0.55; }); schwingend.forEach(([m, a], i) => { m.rotation.z = Math.sin(t * 1.7 + i) * a; m.rotation.x = Math.sin(t * 1.3 + i * 2) * a * 0.6; }); };
  $('b-los').disabled = false; $('b-los').textContent = 'Losrollen'; requestAnimationFrame(loop);
  window.welt = { THREE, scene, RAD, ball, reise, K, renderer, set: o => { if (o.yaw !== undefined) yaw = o.yaw; if (o.pitch !== undefined) pitch = o.pitch; if (o.dist) dist = shown = o.dist; if (o.zeit !== undefined) { zeit = o.zeit; licht(1); } if (o.keys) Object.assign(keys, o.keys); snap = true; }, step };
})().catch(e => { console.error(e); $('b-los').textContent = 'Die Welt konnte nicht geladen werden'; });
