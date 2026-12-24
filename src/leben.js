// Tiere, Feuer, Rauch, Schmetterlinge, Gluehwuermchen, Lichtstrahlen und Klang
import * as THREE from 'three';
import { rng, lerp, smooth, noise, clamp } from './karte.js';
import { U, Bau, toon } from './bau.js';
const R = rng(321);

function hirsch() { const b = new Bau(R), c = '#a9683a'; b.ball(c, [0, 1.35, 0], [0.4, 0.45, 0.85]).ball('#f1dcb8', [0, 1.2, -0.72], [0.25, 0.28, 0.2]); for (const x of [-0.22, 0.22]) for (const z of [-0.5, 0.5]) b.cyl('#8a522c', [x, 0.5, z], 0.075, 1.1, [0, 0, 0], { n: 6, top: 1.3 }); for (let i = 0; i < 8; i++) b.ball('#f1dcb8', [(i % 2 ? 1 : -1) * 0.3, 1.5 + (i % 3) * 0.07, i * 0.13 - 0.5], 0.05, [0, 0, 0], 1);
  const k = new Bau(R); k.cyl(c, [0, 0.35, 0.18], 0.17, 0.9, [0.45, 0, 0], { n: 8, top: 0.75 }).ball(c, [0, 0.85, 0.45], [0.2, 0.2, 0.32]).ball('#3b2418', [0, 0.82, 0.76], 0.07); for (const s of [-1, 1]) { k.ball('#1b1410', [s * 0.17, 0.92, 0.55], 0.045).ball(c, [s * 0.28, 1.02, 0.3], [0.16, 0.06, 0.09]).cyl('#e4cf9f', [s * 0.2, 1.35, 0.25], 0.035, 0.7, [-0.2, 0, -s * 0.4], { n: 5 }).cyl('#e4cf9f', [s * 0.4, 1.5, 0.25], 0.028, 0.4, [0.3, 0, -s * 1.1], { n: 5 }).cyl('#e4cf9f', [s * 0.33, 1.75, 0.2], 0.026, 0.4, [-0.4, 0, s * 0.2], { n: 5 }); } return [b, k, [0, 1.6, 0.6]]; }
function hase() { const b = new Bau(R), c = '#b98d62'; b.ball(c, [0, 0.24, 0], [0.17, 0.19, 0.27]).ball('#ffffff', [0, 0.26, -0.27], 0.085); for (const s of [-1, 1]) b.ball(c, [s * 0.13, 0.1, -0.08], [0.07, 0.09, 0.17]); const k = new Bau(R); k.ball(c, [0, 0.06, 0.08], [0.13, 0.13, 0.15]).ball('#e88ab8', [0, 0.05, 0.225], 0.025); for (const s of [-1, 1]) k.ball(c, [s * 0.06, 0.3, 0], [0.04, 0.19, 0.03], [-0.25, 0, -s * 0.15]).ball('#1b1410', [s * 0.1, 0.09, 0.15], 0.025); return [b, k, [0, 0.36, 0.2]]; }

const RAUSCH = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }`;
// Lodernde Zeichentrick-Flammen, warmer Schein und Funken. Alles laeuft im Shader.
function flammen(scene, feuer) {
  const n = feuer.length, quad = new THREE.PlaneGeometry(1, 1), F = new Float32Array(n * 4); feuer.forEach((f, i) => F.set(f, i * 4));
  const inst = (per, base) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'uv']) g.setAttribute(k, base.attributes[k]); const a = new Float32Array(n * per * 4), id = new Float32Array(n * per); for (let i = 0; i < n * per; i++) { a.set(F.subarray((i % n) * 4, (i % n) * 4 + 4), i * 4); id[i] = i; } g.setAttribute('f', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('id', new THREE.InstancedBufferAttribute(id, 1)); g.instanceCount = n * per; return g; };
  const add = (g, m, o) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = o; scene.add(x); };
  const u = { uTime: U.uTime, uNight: U.uNight }, head = 'attribute vec4 f; attribute float id; uniform float uTime, uNight; varying vec2 u; varying float s, a;';
  add(inst(1, quad), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: head + `void main(){ u = vec2(uv.x * 2. - 1., uv.y); s = id * 7.3 + f.x; a = 1.;
      vec3 r = normalize(cross(vec3(0,1,0), cameraPosition - f.xyz)); vec3 w = f.xyz + r * position.x * f.w * 1.75 + vec3(0,1,0) * ((position.y + .5) * f.w * 2.9 - f.w * .55); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: RAUSCH + `uniform float uTime; varying vec2 u; varying float s; void main(){ float y = u.y, t = uTime;
      float x = u.x + (vn(vec2(s, y * 2.2 - t * 2.4)) - .5) * y * 1.5 + sin(t * 3.1 + s) * .1 * y;
      float w = .74 * pow(y + .015, .42) * pow(max(0., 1.02 - y), .85) * 1.55; float puls = .88 + .22 * vn(vec2(t * 4.5, s));
      float n = vn(vec2(x * 3.2 + s, y * 4.2 - t * 3.6)) * .65 + vn(vec2(x * 7. - s, y * 8. - t * 5.6)) * .35;
      float v = 1. - abs(x) / max(w * puls, .001) - n * (.18 + y * 1.15) + (1. - y) * .22; if (v < .03) discard;
      vec3 c = vec3(.93,.23,.07); c = mix(c, vec3(1.,.50,.10), step(.17, v)); c = mix(c, vec3(1.,.79,.23), step(.40, v)); c = mix(c, vec3(1.,.96,.72), step(.68, v)); gl_FragColor = vec4(c, 1.); }` }), 2);
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u };
  add(inst(1, quad), new THREE.ShaderMaterial({ ...glow, vertexShader: RAUSCH + head + `void main(){ u = uv * 2. - 1.; s = id; float k = vn(vec2(uTime * 6., id * 4.)); a = mix(.14, .30, uNight) * (.75 + .5 * k); vec4 v = viewMatrix * vec4(f.xyz + vec3(0., f.w * .4, 0.), 1.); v.xy += position.xy * f.w * (6.2 + k); v.z += f.w * .4; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec2 u; varying float a; void main(){ float d = max(0., 1. - length(u)); gl_FragColor = vec4(vec3(1., .52, .16) * d * d * a, 1.); }' }), 3);
  add(inst(9, quad), new THREE.ShaderMaterial({ ...glow, vertexShader: head + `void main(){ u = uv * 2. - 1.; s = id; float q = fract(sin(id * 12.98) * 43758.5), l = fract(uTime * (.35 + q * .45) + q * 9.); a = (1. - l) * step(.04, l);
      vec3 w = f.xyz + vec3(sin(uTime * 2.3 + id * 5.) * .35 * l + (q - .5) * .5 + l * l * .9, .3 + l * (3. + q * 2.), cos(uTime * 1.9 + id * 3.) * .35 * l) * f.w; vec4 v = viewMatrix * vec4(w, 1.); v.xy += position.xy * (.05 + f.w * .07) * (1. - l * .6); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec2 u; varying float a; void main(){ if (length(u) > 1.) discard; gl_FragColor = vec4(mix(vec3(1.,.35,.08), vec3(1.,.85,.4), a) * min(1., a * 2.), 1.); }' }), 4);
}
// Springbrunnen, fallende Blaetter, Staub hinter dem Ball und Ringe im Wasser
export const spur = { v: 0, ground: false, wet: false, y: 0 };
const draussen = [];
function kleinkram(scene, mobile, alt, K) {
  const o = new THREE.Object3D(), c = new THREE.Color(), nd = 96;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 5), new THREE.MeshLambertMaterial({ color: '#c9f3f7', emissive: '#4aa0ac', emissiveIntensity: 0.5 }), nd); drops.frustumCulled = false; scene.add(drops);
  const nl = mobile ? 40 : 110, lg = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(0.13, 0.2, 1, 1); lg.index = q.index; lg.setAttribute('position', q.attributes.position); lg.setAttribute('uv', q.attributes.uv); lg.setAttribute('r', new THREE.InstancedBufferAttribute(new Float32Array(nl * 4).map(() => R()), 4)); lg.instanceCount = nl;
  const leaves = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uBall: U.uBall, uNight: U.uNight }, vertexShader: `attribute vec4 r; uniform float uTime; uniform vec3 uBall; varying vec2 u; varying float k; void main(){ u = uv * 2. - 1.; k = r.w; vec3 L = vec3(36., 13., 36.); vec3 p = r.xyz * L + vec3(uTime * .7 + sin(uTime * 1.1 + r.w * 30.) * .8, -uTime * (.55 + r.w * .5), cos(uTime * .9 + r.w * 20.) * .8); p = mod(p - uBall + L * .5, L) - L * .5 + uBall; float a = uTime * (1.2 + r.w * 2.) + r.x * 9., b = sin(uTime * 1.7 + r.y * 9.) * 1.1; vec3 q = position; q.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.yz; q.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.); }`,
    fragmentShader: 'uniform float uNight; varying vec2 u; varying float k; void main(){ if (abs(u.x) > (1. - u.y * u.y) * .85) discard; vec3 c = k < .4 ? vec3(.86,.62,.16) : k < .7 ? vec3(.83,.40,.14) : vec3(.55,.68,.20); c *= abs(u.x) < .1 ? .8 : 1.; gl_FragColor = vec4(c * mix(1., .4, uNight), 1.); }' })); leaves.frustumCulled = false; scene.add(leaves);
  const np = 46, puffs = [], pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial(), np); for (let i = 0; i < np; i++) { puffs.push({ l: 1, p: new THREE.Vector3(), v: new THREE.Vector3() }); pm.setColorAt(i, c.set('#fff')); } pm.frustumCulled = false; scene.add(pm);
  const rings = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eafcff', transparent: true, depthWrite: false })); m.visible = false; m.userData.l = 1; scene.add(m); return m; });
  // Windfaeden: geschwungene helle Linien, die mit der Boe durchs Bild ziehen
  const nw = 7, wg = new THREE.InstancedBufferGeometry(), wq = new THREE.PlaneGeometry(1, 1, 60, 1); wg.index = wq.index; wg.setAttribute('position', wq.attributes.position); wg.setAttribute('uv', wq.attributes.uv); wg.setAttribute('r', new THREE.InstancedBufferAttribute(new Float32Array(nw * 4).map(() => R()), 4)); wg.instanceCount = nw;
  const wind = new THREE.Mesh(wg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uBall: U.uBall, uNight: U.uNight }, vertexShader: `attribute vec4 r; uniform float uTime; uniform vec3 uBall; varying float a;
    void main(){ float T = uTime * (.11 + r.w * .06) + r.x * 5., k = floor(T), f = T - k; vec2 q = fract(sin(vec2(k * 12.9 + r.x * 78., k * 39.3 + r.y * 45.)) * 43758.5) - .5; float u = uv.x, L = 11.;
    float loop = smoothstep(.45, .8, u), an = loop * 6.283; vec3 p = vec3(u * L - (1. - cos(an)) * .1 - sin(an) * .9 , sin(u * 7. + r.z * 6.) * .28 + (1. - cos(an)) * .55, sin(u * 4. + r.w * 9.) * .5);
    vec2 di = vec2(.85, .53); vec3 w = uBall + vec3(q.x * 24., 1.1 + r.z * 3.2, q.y * 24.) + vec3(di.x * (p.x - 6.) - di.y * p.z, p.y, di.y * (p.x - 6.) + di.x * p.z); float s = f * 1.9 - .25; a = smoothstep(s - .42, s - .1, u) * smoothstep(s + .04, s - .04, u) * smoothstep(0., .12, u) * smoothstep(1., .9, u);
    vec4 v = viewMatrix * vec4(w, 1.); v.y += position.y * .045 * a; gl_Position = projectionMatrix * v; }`, fragmentShader: 'uniform float uNight; varying float a; void main(){ gl_FragColor = vec4(vec3(1.), a * mix(.55, .22, uNight)); }' })); wind.frustumCulled = false; scene.add(wind); draussen.push(leaves, wind);
  let next = 0, pi = 0, rn = 0, ri = 0;
  return (dt, t, ball) => {
    // Strahl ueber dem Falken und Spritzer dort, wo das Wasser aufschlaegt
    if (alt && Math.hypot(ball.x + 2.5, ball.z + 85) < 60) { for (let i = 0; i < nd; i++) { const q = (i * 0.618) % 1, l = (t * (1.1 + q * 0.7) + q * 7) % 1; o.rotation.set(0, 0, 0); if (i < 40) { const a = i * 2.4, d = 0.1 + l * 0.52; o.position.set(-2.5 + Math.cos(a) * d, 36.2 + l * 2.6 - l * l * 3.4, -85 + Math.sin(a) * d); o.scale.setScalar(0.8 - l * 0.25); } else { const k = Math.floor(t * (1.1 + q * 0.7) + q * 7), a = i * 2.4 + k * 1.7, oben = i % 4 === 0, d = (oben ? 0.9 : 1.48) + l * 0.3 * (q - 0.2); o.position.set(-2.5 + Math.cos(a) * d, (oben ? 34.24 : 32.76) + l * 1.5 - l * l * 1.6, -85 + Math.sin(a) * d); o.scale.setScalar(0.75 * (1 - l * 0.5)); } o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; }
    if (spur.ground && !spur.wet && spur.v > 2.6 && t > next) { next = t + 0.045; const p = puffs[pi]; p.l = 0; p.p.set(ball.x + (Math.random() - 0.5) * 0.14, ball.y - 0.1, ball.z + (Math.random() - 0.5) * 0.14); p.v.set((Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.7); p.s = 0.03 + Math.min(0.05, spur.v * 0.006); pm.setColorAt(pi, c.set(K.grassAt(ball.x, ball.z) > 0.15 ? '#8fbf4d' : '#dcc39a')); pm.instanceColor.needsUpdate = true; pi = (pi + 1) % np; }
    puffs.forEach((p, i) => { p.l += dt * 1.9; const s = p.l < 1 ? p.s * Math.sin(Math.min(1, p.l * 1.15 + 0.12) * 3.1) * 1.5 : 0; p.p.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 2.5); o.position.copy(p.p); o.rotation.set(0, i, 0); o.scale.setScalar(Math.max(0, s)); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); }); pm.instanceMatrix.needsUpdate = true;
    if (spur.wet && t > rn) { rn = t + 0.55; const r = rings[ri++ % 5]; r.userData.l = 0; r.position.set(ball.x, spur.y + 0.025, ball.z); r.visible = true; }
    for (const r of rings) { r.userData.l += dt * 0.6; const l = r.userData.l; if (l > 1) { r.visible = false; continue; } r.scale.setScalar(0.16 + l * 1.1); r.material.opacity = (1 - l) * 0.8; }
  };
}

// welt: { K, feuer, rauch, lampen, folgt }. Mit folgt wandern Tiere, Falter und Strahlen mit dem Ball durch die grosse Karte
export function life(scene, mobile, { K, feuer, rauch, lampen, folgt = false }) {
  const um = (v, m, L) => folgt ? m + ((v - m) % L + L * 1.5) % L - L / 2 : v;
  const mat = toon(), herd = [];
  const put = (make, x, z, s, sp, jump, shy) => { const [b, k, o] = make(), g = new THREE.Group(), h = k.mesh(mat); h.position.set(...o); g.add(b.mesh(mat), h); g.scale.setScalar(s); g.position.set(x, 0, z); scene.add(g); herd.push({ g, h, hx: x, hz: z, a: R() * 6, t: R() * 5, go: 0, sp, jump, shy, ph: 0 }); };
  for (const [x, z] of [[-40, 33], [-46, 37], [40, -18], [48, 36], [46, 55]]) put(hirsch, x, z, 1, 6, 0.9, 7);
  for (const [x, z] of [[5, 58], [-5, 66], [24, 69], [-36, 62], [-52, 34], [-50, -18], [38, 40], [-38, -58], [42, -52], [4, -50]]) put(hase, x, z, 1.15, 4, 0.5, 4.5);

  flammen(scene, feuer); const extra = kleinkram(scene, mobile, !folgt, K);
  const lights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ff9a45', 0, 16, 1.4); scene.add(l); return l; });
  feuer.lamps = []; lampen.forEach(([x, y, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd879' })); m.position.set(x, y, z); scene.add(m); feuer.lamps.push([x, y, z, 0.6]); });

  // Rauch
  const NP = 9, smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ color: '#f3f0ea', transparent: true, opacity: 0.55, depthWrite: false }), rauch.length * NP); smoke.frustumCulled = false; scene.add(smoke);

  // Schmetterlinge
  const nb = mobile ? 30 : 70, wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.07, .16, 0, -.13, .13, 0, .02, 0, 0, -.02, .13, 0, .02, .1, 0, .13, 0, 0, -.07, -.13, 0, .02, -.16, 0, -.13, 0, 0, -.02, -.1, 0, .13, -.13, 0, .02], 3));
  const flies = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), nb), fd = []; const cols = ['#ffd23f', '#ff8a3d', '#ffffff', '#7fb2ff', '#ff9ec7'];
  flies.material.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * 1.3 * sin(uTime * 16. + instanceMatrix[3].y * 9.);'); };
  for (let i = 0; i < nb; i++) { const l = K.LICHTUNGEN[i % 9], t = R(); fd.push(folgt ? [R() * 90, R() * 90, R() * 9] : [lerp(l.a[0], l.b[0], t) + (R() - 0.5) * 12, lerp(l.a[1], l.b[1], t) + (R() - 0.5) * 12, R() * 9]); flies.setColorAt(i, new THREE.Color(cols[i % 5])); } flies.frustumCulled = false; scene.add(flies);

  // Pollen am Tag, Gluehwuermchen in der Nacht: folgen dem Ball
  const nP = mobile ? 160 : 420, pg = new THREE.BufferGeometry(), pa = new Float32Array(nP * 3).map(() => R()); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uBall: U.uBall, uNight: U.uNight }, vertexShader: `uniform float uTime, uNight; uniform vec3 uBall; varying float a; void main(){ vec3 L = vec3(44., 14., 44.); vec3 p = position * L + vec3(uTime * .5, sin(uTime * .3 + position.x * 40.) * 1.2, sin(uTime * .4 + position.y * 50.)); p = mod(p - uBall + L * .5, L) - L * .5 + uBall; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float tw = .5 + .5 * sin(uTime * 2.4 + position.z * 90.); a = mix(.35, tw, uNight) * smoothstep(22., 10., length(p - uBall)); gl_PointSize = min(mix(26., 62., uNight) / -v.z, 22.); }`, fragmentShader: `uniform float uNight; varying float a; void main(){ float d = length(gl_PointCoord - .5); float s = smoothstep(.5, .1, d); gl_FragColor = vec4(mix(vec3(1., .95, .7), vec3(.75, 1., .3), uNight) * s * a, s * a); }` });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; scene.add(pts);

  // Sonnenstrahlen zwischen den Staemmen
  const rays = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0.1 }, uTime: U.uTime }, vertexShader: 'varying vec2 u; varying float f, s; void main(){ u = uv; vec4 v = modelViewMatrix * instanceMatrix * vec4(position, 1.); s = instanceMatrix[3].x; f = smoothstep(4., 14., -v.z) * smoothstep(90., 40., -v.z); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float k, uTime; varying vec2 u; varying float f, s; void main(){ float a = smoothstep(0., .4, u.x) * smoothstep(1., .6, u.x) * smoothstep(0., .25, u.y) * smoothstep(1., .45, u.y); gl_FragColor = vec4(vec3(1., .88, .55) * a * f * k * (.7 + .3 * sin(uTime * .5 + s)), 1.); }' }), 46);
  const rp = []; while (rp.length < 46) { if (folgt) { rp.push([R() * 180, 0, R() * 180, 2 + R() * 3]); continue; } const x = (R() - 0.5) * 180, z = (R() - 0.5) * 180; if (K.pathDist(x, z) < 10 && K.pathDist(x, z) > 2.5 && Math.hypot(x, z + 85) > 45) rp.push([x, K.height(x, z) - 1, z, 2 + R() * 3]); } rays.frustumCulled = false; scene.add(rays);

  // Voegel am Himmel
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.5, 0, 0, .5, 1.6, 0, .1, 0, 0, .5, 0, 0, -.5, -1.6, 0, .1], 3)); const birds = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: '#2e3440', side: THREE.DoubleSide }), 14); birds.material.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * .6 * sin(uTime * 5. + instanceMatrix[3].x);'); }; birds.frustumCulled = false; scene.add(birds);

  const o = new THREE.Object3D();
  return (dt, t, ball, cam, sunDir, night) => {
    for (const a of herd) {
      if (folgt) { const hx = um(a.hx, ball.x, 150), hz = um(a.hz, ball.z, 150); if (Math.hypot(hx - a.hx, hz - a.hz) > 1) { a.hx = hx; a.hz = hz; a.g.position.set(hx, 0, hz); a.weg = K.art(hx, hz) === 4 || K.belegt(hx, hz) || Math.abs(K.roh(hx, hz) - K.roh(hx + 4, hz)) > 3; } if (a.weg) { a.g.visible = false; continue; } }
      const p = a.g.position, dx = p.x - ball.x, dz = p.z - ball.z, d = Math.hypot(dx, dz);
      if (d > 70) { a.g.visible = false; continue; } a.g.visible = true; a.t -= dt;
      const flee = d < a.shy; if (flee) { a.a = Math.atan2(dx, dz); a.go = 0.8; } else if (a.t < 0) { a.t = 2 + Math.random() * 5; a.go = Math.random() < 0.5 ? 1 + Math.random() : 0; a.a = Math.hypot(p.x - a.hx, p.z - a.hz) > 7 ? Math.atan2(a.hx - p.x, a.hz - p.z) : Math.random() * 6.28; }
      if (a.go > 0) { a.go -= dt; const v = a.sp * (flee ? 1 : 0.35) * dt, nx = p.x + Math.sin(a.a) * v, nz = p.z + Math.cos(a.a) * v; if (K.streamDist(nx, nz) > 5 && !K.collidersNear(nx, nz).some(c => K.hit(c, { x: nx, y: p.y + 0.4, z: nz }, 0.4))) { p.x = nx; p.z = nz; } else a.a += 1.5; a.ph += dt * (flee ? 13 : 8); }
      else a.ph = 0;
      let da = a.a - a.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); a.g.rotation.y += da * Math.min(1, dt * 7);
      const j = Math.abs(Math.sin(a.ph)); p.y = K.height(p.x, p.z) + j * a.jump * (flee ? 1 : 0.4); a.g.rotation.x = -Math.cos(a.ph) * j * 0.25; a.h.rotation.x = a.go > 0 || flee ? 0 : (Math.sin(t * 0.5 + a.hx) > 0 ? 1.0 + Math.sin(t * 5) * 0.06 : Math.sin(t * 1.3 + a.hx) * 0.08); a.h.rotation.y = a.go > 0 ? 0 : Math.sin(t * 0.7 + a.hz) * 0.4;
    }
    extra(dt, t, ball, cam, night); if (folgt) { const d = K.innen(ball.x, ball.z, ball.y) < 0.5; for (const m of draussen) m.visible = d; flies.visible = d && ball.y - K.height(ball.x, ball.z) < 9; rays.visible = d; pts.visible = d; }
    const near = [...feuer, ...(feuer.lamps || [])].map(f => [Math.hypot(f[0] - ball.x, f[1] - ball.y, f[2] - ball.z), f]).sort((a, b) => a[0] - b[0]);
    lights.forEach((l, i) => { const n = near[i]; if (n) { l.position.set(n[1][0], n[1][1] + 0.3, n[1][2]); l.intensity = smooth(26, 14, n[0]) === 0 && n[0] > 26 ? 0 : (5 + 13 * night) * Math.min(1, 0.25 + n[1][3] * 1.8) * (1 - smooth(14, 26, n[0])) * (0.82 + 0.3 * noise(t * 7 + i * 31, i * 5) + 0.12 * (noise(t * 19, i * 9) - 0.5)); l.position.x += (noise(t * 5, i) - 0.5) * 0.12; } });
    rauch.forEach(([x, y, z], i) => { for (let k = 0; k < NP; k++) { const u = (t * 0.11 + k / NP + i * 0.13) % 1; o.position.set(x + u * u * 4 + Math.sin(u * 9 + i) * 0.3, y + u * 7, z + u * 1.4); o.rotation.set(u * 3, k, 0); o.scale.setScalar((0.35 + u * 2.1) * (1 - smooth(0.7, 1, u))); o.updateMatrix(); smoke.setMatrixAt(i * NP + k, o.matrix); } }); smoke.instanceMatrix.needsUpdate = true;
    fd.forEach(([x, z, p], i) => { const px = um(x, ball.x, 90) + Math.sin(t * 0.5 + p) * 3 + Math.sin(t * 1.7 + p) * 0.6, pz = um(z, ball.z, 90) + Math.cos(t * 0.4 + p * 2) * 3; o.position.set(px, (folgt ? K.groundAt(px, pz, ball.y + 3) : K.height(px, pz)) + 0.8 + Math.sin(t * 1.9 + p) * 0.35, pz); o.rotation.set(0, Math.sin(t * 0.5 + p) * 3, 0); o.scale.setScalar(night > 0.6 ? 0 : 1); o.updateMatrix(); flies.setMatrixAt(i, o.matrix); }); flies.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 14; i++) { const a = t * 0.07 + (i > 7 ? 2.4 : 0) + (i % 7) * 0.05, r = 85 + (i % 7) * 5 + (i > 7 ? 40 : 0); o.position.set((folgt ? ball.x : 0) + Math.cos(a) * r, (folgt ? ball.y + 45 : 78) + (i % 3) * 3 + Math.sin(t + i) * 1.4, (folgt ? ball.z : -30) + Math.sin(a) * r); o.rotation.set(0, -a + Math.PI, 0); o.scale.setScalar(1.1); o.updateMatrix(); birds.setMatrixAt(i, o.matrix); } birds.instanceMatrix.needsUpdate = true;
    // Strahlen kippen mit der Sonne und zeigen immer zur Kamera
    const hy = Math.atan2(cam.x - ball.x, cam.z - ball.z), lean = Math.atan2(sunDir.x * Math.cos(hy) - sunDir.z * Math.sin(hy), Math.max(0.35, sunDir.y));
    rp.forEach(([x, y, z, w], i) => { if (folgt) { x = um(x, ball.x, 180); z = um(z, ball.z, 180); y = K.art(x, z) === 1 && Math.hypot(x - ball.x, z - ball.z) > 14 && !K.belegt(x, z) ? K.height(x, z) - 1 : -9999; } o.position.set(x, y, z); o.rotation.set(0, hy, -lean, 'YXZ'); o.scale.set(w, 26, 1); o.updateMatrix(); rays.setMatrixAt(i, o.matrix); }); rays.instanceMatrix.needsUpdate = true; rays.material.uniforms.k.value = 0.2 * (1 - night) * (1 - smooth(0.55, 0.95, sunDir.y));
  };
}

// ---------- Klang: alles wird live erzeugt ----------
export function sound(welt) { // welt() liefert die gerade gespielte Karte
  const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(); out.gain.value = 0.7; out.connect(A.destination);
  const buf = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = l * 6; }
  const loop = (type, f, q) => { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = A.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(Math.random() * 2); return g.gain; };
  const wind = loop('lowpass', 420, 0.4), brook = loop('bandpass', 1300, 0.7), roll = loop('bandpass', 320, 1), fire = loop('highpass', 1800, 0.5);
  const beep = (f0, f1, t, dur, v, type = 'sine') => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); };
  let next = 0, on = true;
  return {
    toggle() { on = !on; out.gain.setTargetAtTime(on ? 0.7 : 0, A.currentTime, 0.05); return on; },
    bump(v) { const t = A.currentTime, k = Math.min(0.5, v * 0.05); beep(420, 130, t, 0.11, k, 'triangle'); beep(1500, 700, t, 0.03, k * 0.4, 'square'); },
    schlag(k) { const t = A.currentTime; beep(900, 260, t, 0.07, 0.16 + k * 0.25, 'triangle'); beep(2600, 900, t, 0.025, 0.08 + k * 0.1, 'square'); },
    loch() { const t = A.currentTime; beep(300, 180, t, 0.12, 0.2, 'triangle'); [523, 659, 784, 1047].forEach((f, i) => beep(f, f * 0.995, t + 0.25 + i * 0.13, 0.4, 0.12, 'triangle')); },
    splash() { const t = A.currentTime; for (let i = 0; i < 6; i++) beep(300 + Math.random() * 500, 900 + Math.random() * 500, t + i * 0.04, 0.09, 0.07); },
    update(ball, speed, ground, night, t) { const { K, feuer, folgt } = welt();
      const T = A.currentTime, set = (p, v) => p.setTargetAtTime(v, T, 0.15); set(wind, 0.07 + 0.035 * Math.sin(t * 0.4) + Math.min(0.12, Math.max(0, ball.y - (folgt ? 280 : 25)) * 0.002)); set(brook, Math.max(0.22 * (1 - smooth(3, 28, K.streamDist(ball.x, ball.z))), 0.2 * (1 - smooth(2, 13, folgt ? 99 : Math.hypot(ball.x + 2.5, ball.y - 32, ball.z + 85))))); set(roll, ground ? Math.min(0.3, speed * 0.028) : 0);
      set(fire, 0.12 * (1 - smooth(2, 9, feuer.reduce((m, f) => Math.min(m, Math.hypot(f[0] - ball.x, f[1] - ball.y, f[2] - ball.z)), 99))));
      if (T > next) { if (night > 0.5) { for (let i = 0; i < 4; i++) beep(4300, 4200, T + i * 0.055, 0.04, 0.014); next = T + 0.5 + Math.random(); if (Math.random() < 0.07) { beep(420, 360, T, 0.35, 0.05); beep(400, 330, T + 0.5, 0.6, 0.05); } } else { const f = 2100 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) beep(f * (1 + 0.25 * Math.random()), f * (0.8 + 0.5 * Math.random()), T + i * 0.13, 0.1, 0.02); next = T + 0.8 + Math.random() * 3.2; } }
    },
  };
}
