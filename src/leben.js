// Tiere, Feuer, Rauch, Schmetterlinge, Gluehwuermchen, Lichtstrahlen und Klang
import * as THREE from 'three';
import * as K from './karte.js';
import { U, Bau, toon } from './bau.js';
import { feuer, rauch, lampen } from './bauten.js';
const R = K.rng(321);

function hirsch() { const b = new Bau(R), c = '#a9683a'; b.ball(c, [0, 1.35, 0], [0.4, 0.45, 0.85]).ball('#f1dcb8', [0, 1.2, -0.72], [0.25, 0.28, 0.2]); for (const x of [-0.22, 0.22]) for (const z of [-0.5, 0.5]) b.cyl('#8a522c', [x, 0.5, z], 0.075, 1.1, [0, 0, 0], { n: 6, top: 1.3 }); for (let i = 0; i < 8; i++) b.ball('#f1dcb8', [(i % 2 ? 1 : -1) * 0.3, 1.5 + (i % 3) * 0.07, i * 0.13 - 0.5], 0.05, [0, 0, 0], 1);
  const k = new Bau(R); k.cyl(c, [0, 0.35, 0.18], 0.17, 0.9, [0.45, 0, 0], { n: 8, top: 0.75 }).ball(c, [0, 0.85, 0.45], [0.2, 0.2, 0.32]).ball('#3b2418', [0, 0.82, 0.76], 0.07); for (const s of [-1, 1]) { k.ball('#1b1410', [s * 0.17, 0.92, 0.55], 0.045).ball(c, [s * 0.28, 1.02, 0.3], [0.16, 0.06, 0.09]).cyl('#e4cf9f', [s * 0.2, 1.35, 0.25], 0.035, 0.7, [-0.2, 0, -s * 0.4], { n: 5 }).cyl('#e4cf9f', [s * 0.4, 1.5, 0.25], 0.028, 0.4, [0.3, 0, -s * 1.1], { n: 5 }).cyl('#e4cf9f', [s * 0.33, 1.75, 0.2], 0.026, 0.4, [-0.4, 0, s * 0.2], { n: 5 }); } return [b, k, [0, 1.6, 0.6]]; }
function hase() { const b = new Bau(R), c = '#b98d62'; b.ball(c, [0, 0.24, 0], [0.17, 0.19, 0.27]).ball('#ffffff', [0, 0.26, -0.27], 0.085); for (const s of [-1, 1]) b.ball(c, [s * 0.13, 0.1, -0.08], [0.07, 0.09, 0.17]); const k = new Bau(R); k.ball(c, [0, 0.06, 0.08], [0.13, 0.13, 0.15]).ball('#e88ab8', [0, 0.05, 0.225], 0.025); for (const s of [-1, 1]) k.ball(c, [s * 0.06, 0.3, 0], [0.04, 0.19, 0.03], [-0.25, 0, -s * 0.15]).ball('#1b1410', [s * 0.1, 0.09, 0.15], 0.025); return [b, k, [0, 0.36, 0.2]]; }

export function life(scene, mobile) {
  const mat = toon(), herd = [];
  const put = (make, x, z, s, sp, jump, shy) => { const [b, k, o] = make(), g = new THREE.Group(), h = k.mesh(mat); h.position.set(...o); g.add(b.mesh(mat), h); g.scale.setScalar(s); g.position.set(x, 0, z); scene.add(g); herd.push({ g, h, hx: x, hz: z, a: R() * 6, t: R() * 5, go: 0, sp, jump, shy, ph: 0 }); };
  for (const [x, z] of [[-40, 33], [-46, 37], [40, -18], [48, 36], [30, 74]]) put(hirsch, x, z, 1, 6, 0.9, 7);
  for (const [x, z] of [[5, 58], [-5, 66], [24, 69], [-36, 62], [-52, 34], [-50, -18], [38, 40], [-38, -58], [42, -52], [4, -50]]) put(hase, x, z, 1.15, 4, 0.5, 4.5);

  // Feuer
  const flames = [], fg = [['#ff7a1f', 1], ['#ffc13d', 0.66], ['#fff2b0', 0.34]].map(([c, s]) => [new THREE.SphereGeometry(0.5 * s, 7, 6).translate(0, 0.35 * s, 0), new THREE.MeshBasicMaterial({ color: c })]);
  fg.forEach(([g, m], k) => { g.attributes.position.array.forEach((_, i, a) => { if (i % 3 === 1 && a[i] > 0.35) { const t = 1 - (a[i] - 0.2) * 0.9; a[i - 1] *= Math.max(0.1, t); a[i + 1] *= Math.max(0.1, t); a[i] *= 1.7; } }); const im = new THREE.InstancedMesh(g, m, feuer.length); im.frustumCulled = false; scene.add(im); flames.push(im); });
  const lights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ff9a45', 0, 16, 1.4); scene.add(l); return l; });
  lampen.forEach(([x, y, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd879' })); m.position.set(x, y, z); scene.add(m); feuer.lamps = (feuer.lamps || []); feuer.lamps.push([x, y, z, 0.6]); });

  // Rauch
  const NP = 9, smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ color: '#f3f0ea', transparent: true, opacity: 0.55, depthWrite: false }), rauch.length * NP); smoke.frustumCulled = false; scene.add(smoke);

  // Schmetterlinge
  const nb = mobile ? 30 : 70, wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.07, .16, 0, -.13, .13, 0, .02, 0, 0, -.02, .13, 0, .02, .1, 0, .13, 0, 0, -.07, -.13, 0, .02, -.16, 0, -.13, 0, 0, -.02, -.1, 0, .13, -.13, 0, .02], 3));
  const flies = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), nb), fd = []; const cols = ['#ffd23f', '#ff8a3d', '#ffffff', '#7fb2ff', '#ff9ec7'];
  flies.material.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * 1.3 * sin(uTime * 16. + instanceMatrix[3].y * 9.);'); };
  for (let i = 0; i < nb; i++) { const l = K.LICHTUNGEN[i % 9], t = R(); fd.push([K.lerp(l.a[0], l.b[0], t) + (R() - 0.5) * 12, K.lerp(l.a[1], l.b[1], t) + (R() - 0.5) * 12, R() * 9]); flies.setColorAt(i, new THREE.Color(cols[i % 5])); } flies.frustumCulled = false; scene.add(flies);

  // Pollen am Tag, Gluehwuermchen in der Nacht: folgen dem Ball
  const nP = mobile ? 160 : 420, pg = new THREE.BufferGeometry(), pa = new Float32Array(nP * 3).map(() => R()); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uBall: U.uBall, uNight: U.uNight }, vertexShader: `uniform float uTime, uNight; uniform vec3 uBall; varying float a; void main(){ vec3 L = vec3(44., 14., 44.); vec3 p = position * L + vec3(uTime * .5, sin(uTime * .3 + position.x * 40.) * 1.2, sin(uTime * .4 + position.y * 50.)); p = mod(p - uBall + L * .5, L) - L * .5 + uBall; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float tw = .5 + .5 * sin(uTime * 2.4 + position.z * 90.); a = mix(.35, tw, uNight) * smoothstep(22., 10., length(p - uBall)); gl_PointSize = min(mix(26., 62., uNight) / -v.z, 22.); }`, fragmentShader: `uniform float uNight; varying float a; void main(){ float d = length(gl_PointCoord - .5); float s = smoothstep(.5, .1, d); gl_FragColor = vec4(mix(vec3(1., .95, .7), vec3(.75, 1., .3), uNight) * s * a, s * a); }` });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; scene.add(pts);

  // Sonnenstrahlen zwischen den Staemmen
  const rays = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0.1 }, uTime: U.uTime }, vertexShader: 'varying vec2 u; varying float f, s; void main(){ u = uv; vec4 v = modelViewMatrix * instanceMatrix * vec4(position, 1.); s = instanceMatrix[3].x; f = smoothstep(4., 14., -v.z) * smoothstep(90., 40., -v.z); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float k, uTime; varying vec2 u; varying float f, s; void main(){ float a = smoothstep(0., .4, u.x) * smoothstep(1., .6, u.x) * smoothstep(0., .25, u.y) * smoothstep(1., .45, u.y); gl_FragColor = vec4(vec3(1., .88, .55) * a * f * k * (.7 + .3 * sin(uTime * .5 + s)), 1.); }' }), 46);
  const rp = []; while (rp.length < 46) { const x = (R() - 0.5) * 180, z = (R() - 0.5) * 180; if (K.pathDist(x, z) < 10 && K.pathDist(x, z) > 2.5 && Math.hypot(x, z + 85) > 45) rp.push([x, K.height(x, z) - 1, z, 2 + R() * 3]); } rays.frustumCulled = false; scene.add(rays);

  // Voegel am Himmel
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.5, 0, 0, .5, 1.6, 0, .1, 0, 0, .5, 0, 0, -.5, -1.6, 0, .1], 3)); const birds = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: '#2e3440', side: THREE.DoubleSide }), 14); birds.material.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * .6 * sin(uTime * 5. + instanceMatrix[3].x);'); }; birds.frustumCulled = false; scene.add(birds);

  const o = new THREE.Object3D();
  return (dt, t, ball, cam, sunDir, night) => {
    for (const a of herd) {
      const p = a.g.position, dx = p.x - ball.x, dz = p.z - ball.z, d = Math.hypot(dx, dz);
      if (d > 70) { a.g.visible = false; continue; } a.g.visible = true; a.t -= dt;
      const flee = d < a.shy; if (flee) { a.a = Math.atan2(dx, dz); a.go = 0.8; } else if (a.t < 0) { a.t = 2 + Math.random() * 5; a.go = Math.random() < 0.5 ? 1 + Math.random() : 0; a.a = Math.hypot(p.x - a.hx, p.z - a.hz) > 7 ? Math.atan2(a.hx - p.x, a.hz - p.z) : Math.random() * 6.28; }
      if (a.go > 0) { a.go -= dt; const v = a.sp * (flee ? 1 : 0.35) * dt, nx = p.x + Math.sin(a.a) * v, nz = p.z + Math.cos(a.a) * v; if (K.streamDist(nx, nz) > 5 && !K.collidersNear(nx, nz).some(c => K.hit(c, { x: nx, y: p.y + 0.4, z: nz }, 0.4))) { p.x = nx; p.z = nz; } else a.a += 1.5; a.ph += dt * (flee ? 13 : 8); }
      else a.ph = 0;
      let da = a.a - a.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); a.g.rotation.y += da * Math.min(1, dt * 7);
      const j = Math.abs(Math.sin(a.ph)); p.y = K.height(p.x, p.z) + j * a.jump * (flee ? 1 : 0.4); a.g.rotation.x = -Math.cos(a.ph) * j * 0.25; a.h.rotation.x = a.go > 0 || flee ? 0 : (Math.sin(t * 0.5 + a.hx) > 0 ? 1.0 + Math.sin(t * 5) * 0.06 : Math.sin(t * 1.3 + a.hx) * 0.08); a.h.rotation.y = a.go > 0 ? 0 : Math.sin(t * 0.7 + a.hz) * 0.4;
    }
    flames.forEach((im, k) => { feuer.forEach(([x, y, z, s], i) => { const f = 1 + 0.22 * Math.sin(t * 11 + i * 3 + k) + 0.12 * Math.sin(t * 23 + i); o.position.set(x + Math.sin(t * 9 + i + k) * 0.03 * s, y - 0.12 * s, z); o.rotation.set(0, t * 2, Math.sin(t * 7 + i) * 0.1); o.scale.set(s, s * f, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; });
    const near = [...feuer, ...(feuer.lamps || [])].map(f => [Math.hypot(f[0] - ball.x, f[1] - ball.y, f[2] - ball.z), f]).sort((a, b) => a[0] - b[0]);
    lights.forEach((l, i) => { const n = near[i]; if (n) { l.position.set(n[1][0], n[1][1] + 0.3, n[1][2]); l.intensity = K.smooth(26, 14, n[0]) === 0 && n[0] > 26 ? 0 : (6 + 26 * night) * (1 - K.smooth(14, 26, n[0])) * (0.9 + 0.1 * Math.sin(t * 13 + i * 2)); } });
    rauch.forEach(([x, y, z], i) => { for (let k = 0; k < NP; k++) { const u = (t * 0.11 + k / NP + i * 0.13) % 1; o.position.set(x + u * u * 4 + Math.sin(u * 9 + i) * 0.3, y + u * 7, z + u * 1.4); o.rotation.set(u * 3, k, 0); o.scale.setScalar((0.35 + u * 2.1) * (1 - K.smooth(0.7, 1, u))); o.updateMatrix(); smoke.setMatrixAt(i * NP + k, o.matrix); } }); smoke.instanceMatrix.needsUpdate = true;
    fd.forEach(([x, z, p], i) => { const px = x + Math.sin(t * 0.5 + p) * 3 + Math.sin(t * 1.7 + p) * 0.6, pz = z + Math.cos(t * 0.4 + p * 2) * 3; o.position.set(px, K.height(px, pz) + 0.8 + Math.sin(t * 1.9 + p) * 0.35, pz); o.rotation.set(0, Math.sin(t * 0.5 + p) * 3, 0); o.scale.setScalar(night > 0.6 ? 0 : 1); o.updateMatrix(); flies.setMatrixAt(i, o.matrix); }); flies.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 14; i++) { const a = t * 0.07 + (i > 7 ? 2.4 : 0) + (i % 7) * 0.05, r = 85 + (i % 7) * 5 + (i > 7 ? 40 : 0); o.position.set(Math.cos(a) * r, 78 + (i % 3) * 3 + Math.sin(t + i) * 1.4, Math.sin(a) * r - 30); o.rotation.set(0, -a + Math.PI, 0); o.scale.setScalar(1.1); o.updateMatrix(); birds.setMatrixAt(i, o.matrix); } birds.instanceMatrix.needsUpdate = true;
    // Strahlen kippen mit der Sonne und zeigen immer zur Kamera
    const hy = Math.atan2(cam.x - ball.x, cam.z - ball.z), lean = Math.atan2(sunDir.x * Math.cos(hy) - sunDir.z * Math.sin(hy), Math.max(0.35, sunDir.y));
    rp.forEach(([x, y, z, w], i) => { o.position.set(x, y, z); o.rotation.set(0, hy, -lean, 'YXZ'); o.scale.set(w, 26, 1); o.updateMatrix(); rays.setMatrixAt(i, o.matrix); }); rays.instanceMatrix.needsUpdate = true; rays.material.uniforms.k.value = 0.2 * (1 - night) * (1 - K.smooth(0.55, 0.95, sunDir.y));
  };
}

// ---------- Klang: alles wird live erzeugt ----------
export function sound() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(); out.gain.value = 0.7; out.connect(A.destination);
  const buf = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = l * 6; }
  const loop = (type, f, q) => { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = A.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(Math.random() * 2); return g.gain; };
  const wind = loop('lowpass', 420, 0.4), brook = loop('bandpass', 1300, 0.7), roll = loop('bandpass', 320, 1), fire = loop('highpass', 1800, 0.5);
  const beep = (f0, f1, t, dur, v, type = 'sine') => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); };
  let next = 0, on = true;
  return {
    toggle() { on = !on; out.gain.setTargetAtTime(on ? 0.7 : 0, A.currentTime, 0.05); return on; },
    bump(v) { const t = A.currentTime, k = Math.min(0.5, v * 0.05); beep(420, 130, t, 0.11, k, 'triangle'); beep(1500, 700, t, 0.03, k * 0.4, 'square'); },
    splash() { const t = A.currentTime; for (let i = 0; i < 6; i++) beep(300 + Math.random() * 500, 900 + Math.random() * 500, t + i * 0.04, 0.09, 0.07); },
    update(ball, speed, ground, night, t) {
      const T = A.currentTime, set = (p, v) => p.setTargetAtTime(v, T, 0.15); set(wind, 0.07 + 0.035 * Math.sin(t * 0.4) + Math.max(0, ball.y - 25) * 0.002); set(brook, 0.22 * (1 - K.smooth(3, 28, K.streamDist(ball.x, ball.z)))); set(roll, ground ? Math.min(0.3, speed * 0.028) : 0);
      set(fire, 0.12 * (1 - K.smooth(2, 9, feuer.reduce((m, f) => Math.min(m, Math.hypot(f[0] - ball.x, f[1] - ball.y, f[2] - ball.z)), 99))));
      if (T > next) { if (night > 0.5) { for (let i = 0; i < 4; i++) beep(4300, 4200, T + i * 0.055, 0.04, 0.014); next = T + 0.5 + Math.random(); if (Math.random() < 0.07) { beep(420, 360, T, 0.35, 0.05); beep(400, 330, T + 0.5, 0.6, 0.05); } } else { const f = 2100 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) beep(f * (1 + 0.25 * Math.random()), f * (0.8 + 0.5 * Math.random()), T + i * 0.13, 0.1, 0.02); next = T + 0.8 + Math.random() * 3.2; } }
    },
  };
}
