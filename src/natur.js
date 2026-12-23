// Wald, Gras, Wasser, Himmel und Ferne
import * as THREE from 'three';
import * as K from './karte.js';
import { U, Bau, toon, patch } from './bau.js';
const { SIZE, HALF, RES, MASK, lerp, smooth, clamp } = K;

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;
const GROUND = NOISE + `
uniform sampler2D uMask;
vec3 groundCol(vec2 p, float slope){
  vec4 m = texture2D(uMask, p / ${SIZE}. + .5);
  float a = vn(p * .11), b = vn(p * .8 + 7.), c = vn(p * 5.);
  vec3 g = mix(vec3(.13,.33,.09), vec3(.24,.46,.11), smoothstep(.35,.6, a + b * .25 - .1));
  vec3 soil = mix(vec3(.30,.17,.075), vec3(.40,.24,.10), step(.5, c));
  g = mix(g, soil, smoothstep(.60,.64, vn(p * .16 + 31.) * .8 + b * .22) * (1. - m.b));
  g = mix(g, vec3(.36,.58,.14) * (.92 + .12 * step(.5, b)), m.b * .85);
  vec3 way = mix(vec3(.62,.42,.21), vec3(.70,.50,.27), step(.45, b));
  way = mix(way, vec3(.50,.33,.16), step(.72, c));
  g = mix(g, way, smoothstep(.4,.55, m.g));
  vec3 rock = mix(vec3(.34,.33,.33), vec3(.45,.43,.41), step(.5, b));
  return mix(g, rock, smoothstep(.72,.9, slope));
}`;

export function initTextures() {
  U.uMask.value = new THREE.DataTexture(K.mask, MASK, MASK);
  U.uMask.value.magFilter = U.uMask.value.minFilter = THREE.LinearFilter; U.uMask.value.needsUpdate = true;
  const half = new Uint16Array(K.heights.length);
  for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(K.heights[i]);
  const t = U.uHeight.value = new THREE.DataTexture(half, RES + 1, RES + 1, THREE.RedFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
}
const HEIGHT = `uniform sampler2D uHeight; float hAt(vec2 p){ return texture2D(uHeight, ((p + ${HALF}.) / ${SIZE}. * ${RES}. + .5) / ${RES + 1}.).r; }\n`;

function groundMaterial(far) {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vSl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vSl = 1. - normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vW; varying float vSl;' + GROUND)
      .replace('#include <color_fragment>', far
        ? `float fa = vn(vW.xz * .05); diffuseColor.rgb = mix(vec3(.15,.33,.12), vec3(.27,.47,.15), smoothstep(.45,.55, fa));`
        : `diffuseColor.rgb = groundCol(vW.xz, vSl * 3.2);
           float wet = smoothstep(.15, -.25, vW.y + .35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55,.45,.28), wet);
           diffuseColor.rgb *= 1. - .16 * smoothstep(.5,.62, vn(vW.xz * .018 + uTime * .012));`);
  };
  m.customProgramCacheKey = () => 'ground' + far;
  return m;
}

export function terrain(scene) {
  const n = RES + 1, pos = new Float32Array(n * n * 3), idx = new Uint32Array(RES * RES * 6);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pos.set([i / RES * SIZE - HALF, K.heights[j * n + i], j / RES * SIZE - HALF], (j * n + i) * 3);
  let k = 0;
  for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) { const a = j * n + i; idx.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], k); k += 6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, groundMaterial(false)); m.receiveShadow = true; scene.add(m);

  // Land bis zum Horizont
  const A = 240, radii = []; for (let r = 104; r < 900; r *= 1.055) radii.push(r);
  const P = [], I = [];
  radii.forEach((r, i) => { for (let j = 0; j <= A; j++) {
    const a = j / A * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const inside = Math.max(Math.abs(x), Math.abs(z)) < HALF + 1;
    P.push(x, K.withStream(x, z, K.base(x, z)) - (inside ? 1.6 : 0.05), z);
    if (i && j) { const q = i * (A + 1) + j, p = q - A - 1; I.push(p - 1, p, q - 1, p, q, q - 1); }
  } });
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setIndex(I); f.computeVertexNormals();
  scene.add(new THREE.Mesh(f, groundMaterial(true)));
}

// ---------- Baeume ----------
const DARK = new THREE.Color('#1d4a2c'), MID = new THREE.Color('#2f7038'), TIP = new THREE.Color('#6aa544');
function firGeometry(rand, { h, R, start, layers, tr, seg = 16, low = false, tone = 0 }) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  const tri = (a, b, d) => { for (const v of [a, b, d]) { pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); col.push(v[6], v[7], v[8]); } };
  // Stamm mit Borkenrillen und Wurzelanlauf
  const ts = low ? 6 : 20, rings = low ? [0, 1] : [0, 0.015, 0.045, 0.12, 0.35, 1];
  const T = (i, j) => {
    const a = i / ts * Math.PI * 2, y = rings[j], root = low ? 0 : Math.exp(-y * 42);
    const groove = low ? 0 : (i % 2 ? 1 : -1) * 0.055;
    const r = tr * (1 - y * 0.88) * (1 + groove + root * (0.45 + 0.5 * Math.cos(a * 5)));
    c.set(i % 2 ? '#7a4f2e' : '#5b3821'); if (!low && y < 0.05) c.lerp(new THREE.Color('#5d8a34'), 0.55 * (i % 3 ? 1 : 0.2));
    return [Math.cos(a) * r, y * h * 0.97 - (j ? 0 : 0.8), Math.sin(a) * r, Math.cos(a), 0.1, Math.sin(a), c.r, c.g, c.b];
  };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < ts; i++) { const a = T(i, j), b = T(i + 1, j), d = T(i, j + 1), e = T(i + 1, j + 1); tri(a, d, b); tri(b, d, e); }
  // Astkraenze: gezackte, haengende Kegel mit hellen Spitzen
  for (let l = 0; l < layers; l++) {
    const t = l / (layers - 1), y0 = lerp(h * start, h * 0.93, Math.pow(t, 0.92)), rr = lerp(R, R * 0.2, Math.pow(t, 0.85)) * (0.9 + rand() * 0.2);
    const hh = lerp(h * 0.17, h * 0.1, t), off = rand() * 6.28, tiltx = (rand() - 0.5) * rr * 0.12;
    const V = (i, j) => {
      const a = i / seg * Math.PI * 2 + off, z = i % 2 ? 1 : 0.7;
      const r = [0.02, 0.5, 1][j] * rr * (j === 2 ? z : j === 1 ? 0.92 + 0.08 * z : 1);
      const y = [hh, hh * 0.34, -(i % 2 ? hh * 0.2 : 0)][j] + y0 + Math.cos(a) * tiltx * j * 0.5;
      j === 0 ? c.copy(DARK) : j === 1 ? c.copy(MID) : c.copy(MID).lerp(TIP, i % 2 ? 0.95 : 0.25);
      c.offsetHSL(tone, 0, (t - 0.5) * 0.05);
      return [Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8, c.r, c.g, c.b];
    };
    c.copy(DARK).multiplyScalar(0.55); const u = [0, y0 + hh * 0.22, 0, 0, -1, 0, c.r, c.g, c.b];
    for (let i = 0; i < seg; i++) {
      tri(V(i, 0), V(i + 1, 1), V(i, 1)); tri(V(i, 1), V(i + 1, 1), V(i, 2)); tri(V(i + 1, 1), V(i + 1, 2), V(i, 2));
      if (!low) { const a = V(i, 2), b = V(i + 1, 2); for (const v of [a, b]) { v[3] = 0; v[4] = -1; v[5] = 0; v[6] = u[6] * 1.5; v[7] = u[7] * 1.5; v[8] = u[8] * 1.5; } tri(u, a, b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
function oakGeometry(rand, low) {
  const B = new Bau(rand);
  B.cyl('#6d4a2f', [0, 5, 0], 0.95, 12, [0, 0, 0], { n: low ? 5 : 12, top: 0.6 });
  if (!low) for (let i = 0; i < 5; i++) { const a = i * 1.26; B.cone('#64432a', [Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1], 0.5, 2.2, [0, -a, 0.9], 6); B.cyl('#6d4a2f', [Math.cos(a) * 1.8, 11, Math.sin(a) * 1.8], 0.32, 5, [0, -a, -0.7], { n: 6, top: 0.6 }); }
  const blobs = [[0, 17, 0, 5.2], [4, 14, 1, 3.8], [-3.6, 14.4, 2, 3.9], [1, 14, -4, 3.9], [-2, 13.6, -3.4, 3.3], [1.4, 13.4, 4.2, 3.5]];
  for (const [x, y, z, r] of blobs) { const s = new THREE.IcosahedronGeometry(1, low ? 1 : 2), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = 0.9 + 0.25 * K.noise(p.getX(i) * 3 + x + 9, p.getY(i) * 3 + p.getZ(i) * 2 + 9); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f); }
    B.add(s, ['#5f9a34', '#74ab3a', '#4f8a32'][Math.floor(rand() * 3)], [x, y, z], [r, r, r]); }
  return B.geometry();
}

const chunks = [];
const CH = 40;
// Verteilt Instanzen in Kacheln, damit nur Sichtbares gezeichnet wird. far = Sichtweite
function scatter(scene, geo, mat, list, { far = 1e9, near = 0, shadow = true, tint = 0.12 } = {}) {
  const by = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const p of list) { const k = Math.floor(p.x / CH) + ',' + Math.floor(p.z / CH); by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
  for (const [k, ps] of by) {
    const im = new THREE.InstancedMesh(geo, mat, ps.length), [a, b] = k.split(',').map(Number);
    ps.forEach((p, i) => {
      q.setFromEuler(e.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'));
      im.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s * (p.sy || 1), p.s)));
      const v = 1 + (p.v ?? Math.random() - 0.5) * 2 * tint; im.setColorAt(i, c.setRGB(v, v * (1 + ((p.v ?? 0)) * 0.05), v * 0.98));
    });
    im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
    chunks.push({ im, x: (a + 0.5) * CH, z: (b + 0.5) * CH, far, near });
  }
}
export function updateChunks(cam, quality) {
  for (const c of chunks) { const d = Math.max(Math.abs(cam.x - c.x), Math.abs(cam.z - c.z)) - CH / 2; c.im.visible = d < c.far * (c.near ? 1 : c.far < 200 ? quality : 1) && d >= c.near; }
}

const free = (x, z, m = 0) => K.streamDist(x, z) > 5.5 + m && K.pathDist(x, z) > 2.6 + m && K.clearDist(x, z) > 1.2 + m && K.PLAETZE.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + m);

export function forest(scene, mobile) {
  const R = K.rng(7), sway = a => ({ vertPars: '', vert: `#ifdef USE_INSTANCING
    float ph = instanceMatrix[3].x * .13 + instanceMatrix[3].z * .17; float hh = position.y * ${a};
    transformed.x += (sin(uTime * .9 + ph) + .4 * sin(uTime * 2.3 + ph * 3. + position.y * .4)) * hh * hh;
    transformed.z += cos(uTime * .7 + ph) * hh * hh * .7;\n#endif` });
  const firMat = toon({ side: THREE.DoubleSide }, sway('.018')), smallMat = toon({ side: THREE.DoubleSide }, sway('.28'));
  const LOD = mobile ? 28 : 46;

  const kinds = [
    { h: 40, R: 5.6, start: 0.34, layers: 10, tr: 1.25 }, { h: 34, R: 5.2, start: 0.27, layers: 9, tr: 1.05, tone: 0.015 },
    { h: 47, R: 6, start: 0.42, layers: 10, tr: 1.45, tone: -0.02 }, { h: 16, R: 3.6, start: 0.1, layers: 7, tr: 0.42, tone: 0.02 },
  ], lists = kinds.map(() => []), oaks = [];
  const S = 6.6;
  for (let gx = -HALF; gx < HALF; gx += S) for (let gz = -HALF; gz < HALF; gz += S) {
    const x = gx + (R() * 0.8 + 0.1) * S, z = gz + (R() * 0.8 + 0.1) * S, r = Math.hypot(x, z), v = R(), w = R(), s = 0.82 + R() * 0.4, ry = R() * 6.28;
    if (r > 119 || !free(x, z, 0.9)) continue;
    const dens = K.noise(x * 0.035 + 80, z * 0.035 + 20);
    if (r < 104 && w > 0.42 + dens * 0.75) continue;
    // Sichtschneise: vom Start zur Burg und rund um den Burgberg bleibt es licht
    if (Math.abs(x) < 9 && z > -40 && z < 55) continue;
    if (Math.hypot(x, z + 85) < 62 && w > 0.18) continue;
    const edge = Math.min(K.clearDist(x, z), K.pathDist(x, z)), y = K.height(x, z) - 0.15;
    if (edge > 3 && dens < 0.42 && v < 0.3) { oaks.push({ x, y, z, s: s * 0.95, ry, v: R() - 0.5 }); K.addCollider({ x, z, r: 1.0 * s, y0: y - 2, y1: y + 12 }); continue; }
    const k = v < 0.32 ? 0 : v < 0.6 ? 1 : v < 0.8 ? 2 : 3;
    lists[k].push({ x, y, z, s, ry, v: R() - 0.5 }); K.addCollider({ x, z, r: kinds[k].tr * s * 1.12, y0: y - 2, y1: y + kinds[k].h * s });
  }
  // Riesentannen des Baumwipfelpfads
  for (const [x, z] of [[-16, 46], [-34, 47], [-52, 50]]) { const y = K.height(x, z) - 0.3; lists[2].push({ x, y, z, s: 1.12, ry: x, v: 0 }); K.addCollider({ x, z, r: 1.6, y0: y - 2, y1: y + 50 }); }
  kinds.forEach((k, i) => {
    scatter(scene, firGeometry(K.rng(i + 3), k), firMat, lists[i], { far: LOD });
    scatter(scene, firGeometry(K.rng(i + 3), { ...k, seg: 8, layers: Math.ceil(k.layers * 0.6), low: true }), firMat, lists[i], { near: LOD, shadow: false });
  });
  scatter(scene, oakGeometry(K.rng(5), false), firMat, oaks, { far: LOD });
  scatter(scene, oakGeometry(K.rng(5), true), firMat, oaks, { near: LOD, shadow: false });

  // Ferner Wald bis zum Horizont
  const farList = [];
  for (let i = 0; i < (mobile ? 2200 : 5200); i++) {
    const a = R() * 6.283, r = 120 + Math.pow(R(), 1.5) * 420, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.max(Math.abs(x), Math.abs(z)) < HALF && r < 121 || K.streamDist(x, z) < 9 || K.noise(x * 0.02 + 3, z * 0.02) < 0.3) continue;
    farList.push([x, K.withStream(x, z, K.base(x, z)) - 1, z, 0.8 + R() * 0.7, R()]);
  }
  const fb = new Bau(R); fb.cone('#2c6336', [0, 13, 0], 5.6, 20, [0, 0, 0], 6, 0).cone('#3f7d3c', [0, 24, 0], 4.2, 16, [0, 1, 0], 6, 0).cyl('#5b3821', [0, 2, 0], 1, 6, [0, 0, 0], { n: 5 });
  const fm = new THREE.InstancedMesh(fb.geometry(), toon(), farList.length), mm = new THREE.Matrix4(), cc = new THREE.Color();
  farList.forEach(([x, y, z, s, v], i) => { fm.setMatrixAt(i, mm.makeScale(s, s * (0.9 + v * 0.4), s).setPosition(x, y, z)); fm.setColorAt(i, cc.setScalar(0.85 + v * 0.35)); });
  fm.frustumCulled = false; scene.add(fm);

  // ---------- Unterholz: aus Ballsicht riesig ----------
  const spots = (n, seed, ok, make) => { const r = K.rng(seed), out = []; for (let i = 0; i < n * 6 && out.length < n; i++) { const x = (r() - 0.5) * 226, z = (r() - 0.5) * 226; if (Math.hypot(x, z) < 113 && ok(x, z, r)) out.push({ x, z, y: K.height(x, z), ry: r() * 6.28, s: 1, v: r() - 0.5, ...make(r) }); } return out; };
  const q = mobile ? 0.5 : 1, wood = (x, z) => free(x, z, -0.6);
  const plane = (w, segs, f) => { // gebogenes, spitz zulaufendes Blatt
    const p = [], n = [], ix = []; for (let i = 0; i <= segs; i++) { const t = i / segs, [y, d, b] = f(t); p.push(-w * b, y, d, 0, y - w * b * 0.35, d, w * b, y, d); n.push(-0.4, 0.9, 0, 0, 1, 0, 0.4, 0.9, 0); if (i) { const a = i * 3; for (const o of [0, 1]) ix.push(a - 3 + o, a - 2 + o, a + o, a - 2 + o, a + 1 + o, a + o); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; };
  // Farn mit einzelnen Fiedern
  { const B = new Bau(K.rng(1)), leaf = plane(0.06, 1, t => [0, t * 0.3, 1 - t * 0.85]);
    for (let f = 0; f < 8; f++) { const a = f * 0.785 + (f % 2) * 0.2, L = 1 + (f % 3) * 0.18; for (let i = 1; i < 10; i++) { const t = i / 9, d = t * L, y = Math.sin(t * 2.3) * 0.75 * L, sz = (1 - t * 0.8) * 1.15;
      for (const side of [-1, 1]) B.add(leaf, t > 0.7 ? '#8fc24a' : i % 2 ? '#5d9c3a' : '#4f8c36', [Math.sin(a) * d, y, Math.cos(a) * d], [sz, 1, sz], [0.15, a + side * 1.25, 0]); } }
    scatter(scene, B.geometry(), smallMat, spots(1500 * q, 11, wood, r => ({ s: 0.6 + r() * 0.9 })), { far: 42, shadow: false }); }
  // Fliegenpilze und Waldpilze
  { const B = new Bau(K.rng(2)); for (const [x, z, s] of [[0, 0, 1], [0.32, 0.2, 0.55], [-0.22, 0.28, 0.4]]) { B.cyl('#f4ead2', [x, 0.2 * s, z], 0.07 * s, 0.5 * s, [0, 0, x * 0.3], { n: 9, top: 0.7 }).cyl('#fff8e6', [x, 0.33 * s, z], 0.11 * s, 0.03 * s, [0, 0, 0], { top: 0.6 });
      B.ball('#d8321f', [x, 0.42 * s, z], [0.27 * s, 0.19 * s, 0.27 * s], [0, 0, 0], 2); for (let i = 0; i < 9; i++) { const a = i * 2.4, e = 0.25 + (i / 9) * 1.0; B.ball('#fff6e4', [x + Math.sin(e) * Math.cos(a) * 0.265 * s, (0.42 + Math.cos(e) * 0.185) * s, z + Math.sin(e) * Math.sin(a) * 0.265 * s], 0.032 * s, [0, 0, 0], 1); } }
    const l = spots(260 * q, 12, wood, r => ({ s: 0.7 + r() * 1.5 })); l.forEach(p => K.addCollider({ x: p.x, z: p.z, r: 0.07 * p.s, y0: p.y, y1: p.y + 0.5 * p.s })); scatter(scene, B.geometry(), smallMat, l, { far: 50 });
    const D = new Bau(K.rng(3)); for (const [x, z, s] of [[0, 0, 1], [0.2, 0.1, 0.7], [0.05, 0.22, 0.8], [-0.17, 0.08, 0.5]]) D.cyl('#e8d3a6', [x, 0.12 * s, z], 0.04 * s, 0.3 * s).ball('#b5713a', [x, 0.27 * s, z], [0.14 * s, 0.09 * s, 0.14 * s]);
    scatter(scene, D.geometry(), smallMat, spots(420 * q, 13, wood, r => ({ s: 0.6 + r() * 1.1 })), { far: 45 }); }
  // Bemooste Felsen
  { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, c = [], N = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.78 + 0.45 * K.noise(x * 1.7 + 5, y * 1.7 + z * 1.3 + 5); p.setXYZ(i, x * f, y * f * 0.75, z * f); }
    g.computeVertexNormals(); for (let i = 0; i < p.count; i += 3) { const ny = g.attributes.normal.getY(i), col = new THREE.Color(ny > 0.62 ? '#6f9c3c' : ny > 0.1 ? '#a19a90' : '#7c766f'); for (let k = 0; k < 3; k++) c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const l = spots(330, 14, (x, z) => free(x, z, 0.2) || (K.streamDist(x, z) > 2 && K.streamDist(x, z) < 6 && K.pathDist(x, z) > 3), r => ({ s: 0.25 + Math.pow(r(), 3) * 2.6 }));
    l.forEach(o => K.addCollider({ x: o.x, z: o.z, r: 0.82 * o.s, y0: o.y - 1, y1: o.y + 0.55 * o.s })); scatter(scene, g, toon(), l, { far: 110 });
    const peb = spots(1500 * q, 15, (x, z) => K.pathDist(x, z) < 3 && K.streamDist(x, z) > 4 || K.streamDist(x, z) < 5, r => ({ s: 0.03 + r() * 0.09 })); scatter(scene, g, toon(), peb, { far: 26, shadow: false }); }
  // Tannenzapfen, Eicheln, Zweige
  { const B = new Bau(K.rng(4)); for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const a = j * 1.047 + i * 0.52, r = Math.sin((i + 1.2) / 8.4 * 3.14) * 0.13; B.ball(i % 2 ? '#8a5630' : '#a56c3d', [Math.cos(a) * r, Math.sin(a) * r + 0.12, i * 0.065 - 0.2], [0.055, 0.055, 0.05], [0, 0, 0], 1); } 
    scatter(scene, B.geometry(), toon(), spots(700 * q, 16, wood, r => ({ s: 0.7 + r() * 0.7 })), { far: 26 });
    const T = new Bau(K.rng(6)).cyl('#6b4528', [0, 0.04, 0], 0.035, 1.5, [0, 0, 1.57], { n: 5, top: 0.5 }).cyl('#6b4528', [0.25, 0.05, 0.16], 0.02, 0.5, [0, 0.7, 1.5], { n: 4, top: 0.4 });
    scatter(scene, T.geometry(), toon(), spots(600 * q, 17, wood, r => ({ s: 0.5 + r() })), { far: 30 }); }
  // Umgestuerzte Staemme und Baumstuempfe
  { const B = new Bau(K.rng(8)).cyl('#6b4a30', [0, 0.5, 0], 0.62, 8, [0, 0, 1.57], { n: 14, top: 0.8 }).cyl('#d9b27a', [-4.01, 0.5, 0], 0.55, 0.03, [0, 0, 1.57], { n: 14 }).cyl('#c0935a', [-4.03, 0.5, 0], 0.3, 0.03, [0, 0, 1.57], { n: 14 }).cyl('#6b4a30', [1.5, 1.2, 0.2], 0.15, 1.5, [0.4, 0, -0.5], { n: 7, top: 0.5 });
    for (let i = 0; i < 9; i++) B.ball('#6f9c3c', [i * 0.8 - 3.2, 1.0, (i % 3 - 1) * 0.15], [0.55, 0.14, 0.4], [0, i, 0], 1);
    const l = spots(34, 18, (x, z) => free(x, z, 3.5), () => ({})); l.forEach(p => { p.y -= 0.1; K.addCollider({ x: p.x, z: p.z, hx: 4, hz: 0.5, c: Math.cos(p.ry), s: Math.sin(p.ry), y0: p.y - 1, y1: p.y + 1.05 }); }); scatter(scene, B.geometry(), toon(), l, { far: 120 });
    const S2 = new Bau(K.rng(9)).cyl('#6b4a30', [0, 0.3, 0], 0.95, 1.2, [0, 0, 0], { n: 16, top: 0.8 }).cyl('#e0bb84', [0, 0.905, 0], 0.72, 0.03, [0, 0, 0], { n: 16, top: 1 }).cyl('#c79a60', [0, 0.92, 0], 0.48, 0.03, [0, 0, 0], { n: 16, top: 1 }).cyl('#e0bb84', [0, 0.935, 0], 0.26, 0.03, [0, 0, 0], { n: 12, top: 1 });
    for (let i = 0; i < 5; i++) S2.cone('#604127', [Math.cos(i * 1.26), 0.05, Math.sin(i * 1.26)], 0.3, 1.3, [0, -i * 1.26, 1.1], 6);
    const s = spots(50, 19, (x, z) => free(x, z, 0.6), r => ({ s: 0.7 + r() * 0.8 })); s.forEach(p => K.addCollider({ x: p.x, z: p.z, r: 0.85 * p.s, y0: p.y - 1, y1: p.y + 0.93 * p.s })); scatter(scene, S2.geometry(), toon(), s, { far: 100 }); }
  // Buesche mit Beeren
  { const B = new Bau(K.rng(10)); for (let i = 0; i < 8; i++) { const a = i * 0.9; B.ball(['#4d8b35', '#5f9f3b', '#417b34'][i % 3], [Math.cos(a) * 0.6, 0.5 + (i % 3) * 0.28, Math.sin(a) * 0.6], [0.62, 0.5, 0.62], [0, a, 0], 1); } for (let i = 0; i < 16; i++) { const a = i * 2.4; B.ball(i % 2 ? '#c8322b' : '#e2543a', [Math.cos(a) * 1.13, 0.45 + (i % 5) * 0.16, Math.sin(a) * 1.13], 0.065, [0, 0, 0], 1); }
    scatter(scene, B.geometry(), smallMat, spots(330 * q, 20, (x, z) => free(x, z, 0.4), r => ({ s: 0.8 + r() * 1.1 })), { far: 90 }); }
  // Blumen
  const flower = (petal, mid, n, big) => { const B = new Bau(K.rng(21)); for (let k = 0; k < 4; k++) { const x = Math.cos(k * 2) * 0.22 * (k ? 1 : 0), z = Math.sin(k * 2) * 0.22 * (k ? 1 : 0), h = 0.42 + k * 0.06; B.cyl('#5b9438', [x, h / 2, z], 0.012, h, [0, 0, 0], { n: 4 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283; B.ball(petal, [x + Math.cos(a) * big, h, z + Math.sin(a) * big], [big * 0.75, big * 0.25, big * 0.45], [0, -a, 0.25], 1); } B.ball(mid, [x, h + 0.01, z], big * 0.5, [0, 0, 0], 1); } return B.geometry(); };
  const sunny = (x, z, r) => K.grassAt(x, z) > 0.2 && (K.clearDist(x, z) < 1.5 ? r() < 0.8 : r() < 0.16) && K.streamDist(x, z) > 5;
  [['#ffffff', '#f7c52f', 9, 0.055], ['#5b7fe0', '#f3e27a', 5, 0.05], ['#f0c22c', '#d98a1c', 6, 0.045], ['#d86aa8', '#ffe08a', 5, 0.055]].forEach((f, i) => scatter(scene, flower(...f), smallMat, spots(620 * q, 30 + i, sunny, r => ({ s: 0.8 + r() * 0.8 })), { far: 45, shadow: false }));
  // Schilf am Bach
  { const B = new Bau(K.rng(22)); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + i * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.3 + (i % 4) * 0.25; B.cone(i % 2 ? '#7fae45' : '#6a9a3c', [x, h / 2, z], 0.035, h, [0, 0, x * 0.4], 4); if (i % 3 === 0) B.cyl('#7a4a28', [x * 0.8, h, z], 0.05, 0.32, [0, 0, 0], { n: 7 }); }
    scatter(scene, B.geometry(), smallMat, spots(420 * q, 23, (x, z) => { const d = K.streamDist(x, z); return d > 3.3 && d < 4.7 && Math.abs(x) > 4; }, r => ({ s: 0.7 + r() * 0.7 })), { far: 80 }); }
  // Seerosen auf dem Teich
  { const B = new Bau(K.rng(24)); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 2 + (i * 1.7) % 7, x = -84 + Math.cos(a) * r, z = 7 + Math.sin(a) * r; B.cyl('#5c9a45', [x, K.WATER + 0.05, z], 0.55 + (i % 3) * 0.12, 0.04, [0, a, 0], { n: 12 }); if (i % 3 === 0) for (let k = 0; k < 6; k++) B.ball('#f7c6dc', [x + Math.cos(k * 1.047) * 0.13, K.WATER + 0.16, z + Math.sin(k * 1.047) * 0.13], [0.13, 0.05, 0.08], [0, -k * 1.047, 0.6], 1); }
    scene.add(B.mesh(toon())); }
}

// ---------- Gras ----------
export function grass(scene, mobile) {
  const layers = [], make = (count, L, w, hs) => {
    const g = new THREE.InstancedBufferGeometry(), p = [], n = [], t = [], R = K.rng(L);
    for (let b = 0; b < 4; b++) { const a = b * 1.7 + 0.4, ca = Math.cos(a), sa = Math.sin(a), ox = Math.cos(b * 2.1) * 0.09, oz = Math.sin(b * 2.1) * 0.09, h = 0.7 + (b % 3) * 0.17;
      const V = (s, y) => { const k = w * (1 - y * y * 0.85) * s, lean = y * y * 0.22; p.push(ox + ca * k + sa * lean, y * h, oz - sa * k + ca * lean); n.push(0, 1, 0); t.push(y); };
      V(-1, 0); V(1, 0); V(-1, 0.55); V(1, 0); V(1, 0.55); V(-1, 0.55); V(-1, 0.55); V(1, 0.55); V(0, 1); }
    const off = new Float32Array(count * 2), rnd = new Float32Array(count * 2); for (let i = 0; i < count; i++) { off[i * 2] = R() * L; off[i * 2 + 1] = R() * L; rnd[i * 2] = R(); rnd[i * 2 + 1] = R(); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1));
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 2)); g.instanceCount = count;
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 aOff, aRnd; attribute float aT; uniform float uTime; uniform vec2 uCenter; uniform vec3 uBall; varying vec3 vG; varying float vT;` + HEIGHT + GROUND)
        .replace('#include <begin_vertex>', `
        vec2 w = aOff + ${L.toFixed(1)} * floor((uCenter - aOff) / ${L.toFixed(1)} + .5);
        vec4 mk = texture2D(uMask, w / ${SIZE}. + .5);
        float edge = 1. - smoothstep(${(L * 0.36).toFixed(1)}, ${(L * 0.49).toFixed(1)}, max(abs(w.x - uCenter.x), abs(w.y - uCenter.y)));
        float hgt = mk.r * ${hs} * (.6 + aRnd.x * .75) * edge * step(.09, mk.r);
        float an = aRnd.y * 6.283, cs = cos(an), sn = sin(an);
        vec3 lp = position * vec3(1., hgt, 1.); lp.xz = mat2(cs, -sn, sn, cs) * lp.xz * (hgt > .01 ? 1. : 0.);
        float y0 = hAt(w);
        // Windboeen laufen als Wellen durch die Wiese
        float gust = vn(w * .09 - uTime * vec2(.55, .3)); float bend = (gust - .35) * .75 + sin(uTime * 2.6 + w.x * 1.3 + w.y) * .08;
        lp.xz += vec2(.85, .5) * bend * aT * aT * hgt;
        vec2 away = w - uBall.xz; float dist = length(away); float push = (1. - smoothstep(.12, .75, dist)) * step(abs(y0 - uBall.y), 1.2);
        lp.xz += away / max(dist, .05) * push * aT * .45; lp.y *= 1. - push * .75;
        vec3 transformed = vec3(w.x + lp.x, y0 + lp.y - .02, w.y + lp.z);
        vT = aT; vG = groundCol(w, 0.) * (.86 + aRnd.x * .24) ; vG = mix(vG, vG * vec3(1.45, 1.38, 1.1) + vec3(.05,.06,.0), aT * (.55 + .7 * smoothstep(.5,.8, gust)));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; varying float vT;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vG * mix(.72, 1.05, vT);')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'grass' + L;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh); layers.push([g, count]);
  };
  mobile ? (make(15000, 40, 0.026, 0.95), make(7000, 12, 0.016, 0.62)) : (make(46000, 66, 0.028, 0.95), make(22000, 16, 0.016, 0.62));
  return q => layers.forEach(([g, n]) => { g.instanceCount = Math.floor(n * q); });
}

// ---------- Wasser ----------
export function water(scene) {
  const m = new THREE.MeshLambertMaterial({ transparent: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime;' + HEIGHT + NOISE)
      .replace('#include <color_fragment>', `
        bool inside = max(abs(vW.x), abs(vW.z)) < ${HALF - 1}.; float dep = inside ? vW.y - hAt(vW.xz) : 1.;
        vec2 f = vW.xz; f.y -= 8. * sin(f.x * .045 + .5);
        float a = vn(f * vec2(.7, 2.2) - vec2(uTime * 1.1, 0.)), b = vn(f * vec2(1.6, 4.) - vec2(uTime * 1.7, 3.));
        vec3 c = mix(vec3(.25,.68,.72), vec3(.07,.40,.56), smoothstep(.2, 1.1, dep));
        c = mix(c, vec3(.55,.88,.88), step(.80, a * .6 + b * .5) * .8);
        float foam = step(dep, .12 + .16 * vn(f * 3. + uTime * .5)); c = mix(c, vec3(.94,.99,.97), foam);
        diffuseColor = vec4(c, mix(.72, .93, smoothstep(0., 1., dep) + foam));`);
  };
  const w = new THREE.Mesh(new THREE.PlaneGeometry(420, 60).rotateX(-Math.PI / 2), m); w.position.set(0, K.WATER, 10); w.receiveShadow = true; scene.add(w);
}

// ---------- Himmel ----------
export function sky(scene) {
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, night: U.uNight, uTime: U.uTime };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: NOISE + `varying vec3 d; uniform vec3 top, low, sun, dir; uniform float night, uTime;
      void main(){ vec3 n = normalize(d); vec3 c = mix(low, top, smoothstep(-.02, .55, n.y));
        float s = dot(n, dir); c += sun * (pow(max(s, 0.), 10.) * .28); c = mix(c, sun, smoothstep(.9972, .9976, s)); c = mix(c, sun, smoothstep(.988,.9885, s) * .22);
        vec2 q = vec2(atan(n.z, n.x) * 60., n.y * 60.); vec2 id = floor(q); float r = h21(id); float st = step(.975, r) * (1. - smoothstep(.06, .16, length(fract(q) - .5))) * step(.03, n.y);
        c += st * night * (.6 + .4 * sin(uTime * 2. + r * 900.)); gl_FragColor = vec4(c, 1.); 
        #include <colorspace_fragment>
      }` }));
  dome.renderOrder = -10; scene.add(dome);
  const R = K.rng(77), B = new Bau(R), cm = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: '#8899aa', emissiveIntensity: 0.35 });
  const clouds = new THREE.Group();
  for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + R() * 0.3, r = 420 + R() * 420, s = 18 + R() * 24; B.at(Math.cos(a) * r, 175 + R() * 150, Math.sin(a) * r, -a);
    for (let k = 0; k < 7; k++) B.ball('#ffffff', [(R() - 0.5) * s * 0.6, (R() - 0.3) * s * 0.35, (k - 3) * s * 0.55], [s * 0.6, s * (0.62 - Math.abs(k - 3) * 0.12), s * 0.62], [0, 0, 0], 2, 0.02); }
  clouds.add(new THREE.Mesh(B.geometry(), cm)); scene.add(clouds);
  // Berge am Horizont mit Schneekappen
  const N = new Bau(R);
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R() * 0.1, r = 760 + R() * 160, h = 130 + R() * 170, w = 90 + R() * 70; N.at(Math.cos(a) * r, 0, Math.sin(a) * r, R() * 6);
    N.cone(i % 2 ? '#6f8fa6' : '#7f9db0', [0, h / 2 - 10, 0], w, h, [0, 0, 0], 7, 0.04); if (h > 190) N.cone('#f3f8fb', [0, h - 10 - h * 0.13, 0], w * 0.27, h * 0.27, [0, 0, 0], 7, 0.01); }
  scene.add(new THREE.Mesh(N.geometry(), toon()));
  return { u, dome, clouds, cm };
}
