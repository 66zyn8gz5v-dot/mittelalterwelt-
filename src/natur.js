// Wald, Gras, Wasser, Himmel und Ferne
import * as THREE from 'three';
import * as K from './karte.js';
import { U, Bau, toon, patch, laubBild, laubKugel } from './bau.js';
const { SIZE, HALF, RES, MASK, lerp, smooth, clamp } = K;

import { NOISE, FELSMUSTER, RINDE } from './muster.js';
import { felsblock } from './holzwerk.js';
import { pflanzenBild, pflanzenMat, polster, schopf } from './pflanzen.js';
export { NOISE };
const GROUND = NOISE + `
uniform sampler2D uMask; uniform vec2 uMitte, uM;
vec2 muv(vec2 p){ return (p - uMitte) * uM.x + uM.y; }
vec3 groundCol(vec2 p, float slope){
  vec4 m = texture2D(uMask, muv(p));
  float a = vn(p * .11), b = vn(p * .8 + 7.), c = vn(p * 5.);
  vec3 g = mix(vec3(.085,.205,.055), vec3(.155,.300,.080), smoothstep(.35,.6, a + b * .25 - .1));
  vec3 soil = mix(vec3(.30,.17,.075), vec3(.40,.24,.10), step(.5, c));
  g = mix(g, soil, smoothstep(.66,.80, vn(p * .16 + 31.) * .8 + b * .22) * (1. - m.b) * .28);
  g = mix(g, mix(vec3(.115,.265,.060), vec3(.190,.350,.085), a * .7 + b * .3), m.b * .85);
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
const HEIGHT = `uniform sampler2D uHeight; uniform float uHBasis; HM float hAt(vec2 p){ return uHBasis + texture2D(uHeight, ((p - uMitte + ${HALF}.) / ${SIZE}. * ${RES}. + .5) / ${RES + 1}.).r; }\n`;

export function groundMaterial(far) {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vSl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vSl = 1. - normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec2 uCenter; varying vec3 vW; varying float vSl;' + GROUND)
      .replace('#include <color_fragment>', far
        ? `float fa = vn(vW.xz * .05); diffuseColor.rgb = mix(vec3(.15,.33,.12), vec3(.27,.47,.15), smoothstep(.45,.55, fa));`
        : `diffuseColor.rgb = groundCol(vW.xz, vSl * 3.2); float gm = smoothstep(.12, .4, texture2D(uMask, muv(vW.xz)).r), gd = max(abs(vW.x - uCenter.x), abs(vW.z - uCenter.y));
           diffuseColor.rgb *= mix(1., mix(.60, .86, smoothstep(22., 36., gd)), gm) * (.86 + .28 * vn(vW.xz * vec2(13., 7.)) * (1. - smoothstep(8., 40., gd)) + .1 * vn(vW.xz * 1.3));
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
  const m = new THREE.Mesh(g, groundMaterial(false)); m.receiveShadow = true; m.name = 'boden'; scene.add(m);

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
// Gemalter Tannenzweig: Mittelast, Seitentriebe, Nadeln, helle Spitzen. Unten rechts bleibt ein weisses Feld fuer den Stamm.
export function zweigBild() {
  const W = 512, c = document.createElement('canvas'); c.width = c.height = W * 2; const g = c.getContext('2d'), r = K.rng(12); g.scale(2, 2); g.lineCap = 'round';
  const farbe = t => { const a = [27, 62, 38], b = [62, 104, 50], d = [112, 146, 72], k = t < 0.6 ? t / 0.6 : (t - 0.6) / 0.4, p = t < 0.6 ? a : b, q = t < 0.6 ? b : d; return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k + (r() - 0.5) * 20)).join()})`; };
  const trieb = (x0, y0, a, len, nl, t0) => { const n = Math.ceil(len / 1.35); let x = x0, y = y0; const pts = [];
    for (let i = 0; i <= n; i++) { pts.push([x, y, a, i / n]); a += Math.sin(a) * -0.012; x += Math.sin(a) * len / n; y -= Math.cos(a) * len / n; }
    for (const lage of [0, 1]) for (const [px, py, pa, t] of pts) for (const s of [-1, 1]) { const na = pa + s * (0.95 - t * 0.45 + (r() - 0.5) * 0.35), l = nl * (1 - t * 0.3) * (0.65 + r() * 0.7) * (lage ? 0.78 : 1); g.strokeStyle = farbe(Math.min(1, t0 + t * 0.55 + lage * 0.16)); g.lineWidth = lage ? 1.15 : 1.9; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(na) * l, py - Math.cos(na) * l); g.stroke(); }
    g.strokeStyle = '#6b4a2c'; g.lineWidth = 3; g.beginPath(); pts.slice(0, Math.ceil(n * 0.7)).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  for (let i = 0; i < 16; i++) { const t = i / 16, y = 500 - t * 425; for (const s of [-1, 1]) trieb(240, y, s * (1.12 - t * 0.35), (212 - t * 165) * (0.68 + r() * 0.42) * (i === 0 ? 0.7 : 1), 27 - t * 6, t * 0.28); }
  trieb(240, 508, 0, 470, 26, 0.1); g.fillStyle = '#fff'; g.fillRect(480, 480, 32, 32);
  const im = g.getImageData(0, 0, W * 2, W * 2), p = im.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = 42; p[i + 1] = 78; p[i + 2] = 42; } // kein dunkler Saum
  const m = new THREE.DataTexture(new Uint8Array(p.buffer), W * 2, W * 2); m.flipY = false; m.colorSpace = THREE.SRGBColorSpace; m.generateMipmaps = true; m.minFilter = THREE.LinearMipmapLinearFilter; m.magFilter = THREE.LinearFilter; m.anisotropy = 4; m.needsUpdate = true; return m;
}
// krumm: Biegung des Stammes, rinde: [unten, oben], stummel: Zahl toter Aeste, schirm: Kiefer mit flacher Krone, wild: Unregelmaessigkeit der Krone
export function firGeometry(rand, { h, R, start, layers, tr, low = false, fern = false, tone = 0, krumm = 0.008, rinde = ['#5a4030', '#5f4534'], stummel = 9, schirm = false, wild = 0.22 }) {
  const pos = [], nor = [], col = [], uv = [], c = new THREE.Color(), ph = rand() * 6.28, dreh = rand() * 6.28;
  const biege = y => { const t = Math.max(0, y / h), k = krumm * h * (Math.sin(t * 5.2 + ph) - Math.sin(ph) + t * 0.8) * Math.min(1, t * 6); return [Math.cos(dreh) * k, Math.sin(dreh) * k + krumm * h * 0.5 * Math.sin(t * 8.1) * t]; };
  const tri = (...vs) => { for (const v of vs) { const b = biege(v[1]); pos.push(v[0] + b[0], v[1], v[2] + b[1]); nor.push(v[3], v[4], v[5]); col.push(v[6], v[7], v[8]); uv.push(v[9], v[10]); } };
  const c0 = new THREE.Color(rinde[0]), c1 = new THREE.Color(rinde[1]), rx = i => 0.945 + 0.045 * i;
  // Stamm: Wurzelanlauf in Lappen, Beulen und Wuelste, nie ganz rund
  const ts = fern ? 4 : low ? 7 : 22, rings = fern ? [0, 1] : low ? [0, 0.03, 0.35, 1] : [0, 0.008, 0.02, 0.04, 0.07, 0.11, 0.16, 0.23, 0.31, 0.42, 0.55, 0.75, 1], lap = 4 + Math.floor(rand() * 3), beul = [...Array(5)].map(() => [rand() * 6.28, 0.04 + rand() * 0.4, 0.10 + rand() * 0.12]);
  const T = (i, j) => { const a = i / ts * 6.2832, y = rings[j], wz = fern ? 0 : Math.exp(-y * h / (tr * 1.5)); let q = 1 + wz * (0.42 + 0.62 * Math.pow(Math.max(0, Math.cos(a * lap + ph)), 2)); if (!low && !fern) { q += 0.05 * Math.sin(a * 3 + y * 19 + ph) + 0.035 * Math.sin(a * 5 - y * 31); for (const [ba, by, bs] of beul) { const d = Math.atan2(Math.sin(a - ba), Math.cos(a - ba)); q += bs * Math.exp(-d * d * 5 - Math.pow((y - by) * h / tr, 2) * 0.5); } }
    const r = tr * (1 - y * 0.88) * q; c.lerpColors(c0, c1, smooth(0.12, 0.5, y)).multiplyScalar(1 - 0.35 * smooth(start, start + 0.25, y)); return [Math.cos(a) * r, y * h * 0.97 - (j ? 0 : 0.8), Math.sin(a) * r, Math.cos(a), 0.1, Math.sin(a), c.r, c.g, c.b, rx(1 - Math.abs(2 * i / ts - 1)), 0.97]; };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < ts; i++) { const a = T(i, j), b = T(i + 1, j), d = T(i, j + 1), e = T(i + 1, j + 1); tri(a, d, b); tri(b, d, e); }
  // Tote Aeste und Stummel unter der Krone
  if (!low && !fern) for (let i = 0; i < stummel; i++) { const y = h * (0.05 + (start + 0.08 - 0.05) * (i + rand()) / stummel), a = i * 2.4 + rand(), L = tr * (rand() < 0.4 ? 0.7 + rand() * 0.6 : 1.6 + rand() * 2.6), r0 = tr * (0.10 + rand() * 0.09), ca = Math.cos(a), sa = Math.sin(a), hebt = rand() * 0.5 - 0.15, rs = tr * (1 - y / h * 0.88) * 0.85, q = (k, w) => { const d = rs + L * k, rr = r0 * (1 - k * 0.72), u = Math.cos(w), v = Math.sin(w); c.copy(c0).multiplyScalar(0.8); return [ca * d - sa * u * rr, y + hebt * L * k * k + v * rr, sa * d + ca * u * rr, -sa * u, v, ca * u, c.r, c.g, c.b, rx(0.5 + 0.2 * u), 0.97]; }; for (const [k0, k1] of [[0, 0.5], [0.5, 1]]) for (let w = 0; w < 5; w++) { const a0 = w * 1.2566, a1 = (w + 1) * 1.2566; tri(q(k0, a0), q(k0, a1), q(k1, a0)); tri(q(k0, a1), q(k1, a1), q(k1, a0)); } }
  // Astquirle mit Luecken und Vorlieben, dazu kurze dunkle Zweige innen: kein glatter Kern
  const N = fern ? 6 : low ? Math.ceil(layers * 1.6) : Math.round(layers * 2.2), top = h * 0.97, seite = rand() * 6.28;
  const zweig = (y0, a, len, w, lift, t, seg, sh, warm) => { const ca = Math.cos(a), sa = Math.sin(a), V = (k, s) => { const u = k / seg, d = u * len, y = y0 + len * (lift * u + 0.2 * Math.sin(u * 2.4) - 0.36 * u * u) - Math.abs(s) * w * (low ? 0.6 + 0.85 * u : 0.3 + 0.5 * u), v = 0.56 + 0.5 * u; c.setRGB(v * sh * warm, v * sh, v * sh * 0.95).offsetHSL(tone, 0, (t - 0.5) * 0.06); return [ca * d - sa * w * s, y, sa * d + ca * w * s, ca * 0.62 - sa * s * 0.35, 0.72, sa * 0.62 + ca * s * 0.35, c.r, c.g, c.b, (240 + s * 225) / 512, (508 - u * 500) / 512]; };
    for (let k = 0; k < seg; k++) for (const s of [-1, 1]) { const p = V(k, 0), q = V(k + 1, 0), o = V(k, s), e = V(k + 1, s); s > 0 ? (tri(p, o, q), tri(q, o, e)) : (tri(p, q, o), tri(q, e, o)); } };
  for (let l = 0; l < N; l++) { const t = N > 1 ? l / (N - 1) : 0, y0 = lerp(h * start, h * (schirm ? 0.93 : 0.955), Math.pow(t, 0.94)) + (rand() - 0.5) * h * 0.02 * (1 - t), prof = schirm ? R * (0.62 + 0.5 * Math.sin(Math.min(1, t * 1.05 + 0.18) * 2.6)) : lerp(R * 1.12, R * 0.24, Math.pow(t, 0.82)), L = prof * (0.9 + rand() * 0.18), n = Math.round(lerp(fern ? 5 : low ? 8 : 10, fern ? 4 : low ? 6 : 5, t)), off = rand() * 6.28, wk = 1 - wild + rand() * wild * 2;
    for (let i = 0; i < n; i++) { const a = off + (i + (rand() - 0.5) * 0.7) / n * 6.283, gunst = 1 + wild * 0.9 * Math.cos(a - seite - y0 * 0.12), weg = rand(), yv = (rand() - 0.5) * h * 0.045 * (1 - t), len = L * wk * gunst * (0.66 + rand() * 0.55), sh = 0.74 + rand() * 0.42, warm = 0.95 + rand() * 0.16, lift = schirm ? 0.1 + rand() * 0.5 : lerp(-0.16, 0.42, t) + (rand() - 0.5) * 0.16;
      if (weg < wild * 0.35 && t < 0.8) continue; zweig(y0 + yv, a, len, len * lerp(low ? 0.5 : 0.4, 0.42, t) * (schirm ? 1.25 : 1), lift, t, low || fern ? 1 : 3, sh, warm); }
    if (!fern) for (let i = 0; i < (low ? 3 : 5); i++) { const a = off + 1 + i * (low ? 2.094 : 1.257) + rand() * 0.5, len = L * 0.52; zweig(y0 + h * 0.012 + rand() * h * 0.02, a, len, len * 0.62, 0.35 + rand() * 0.4, t, 1, 0.42 + rand() * 0.12, 0.95); } }
  for (const a of [0, 1.05, 2.1]) { const w = h * 0.013, H = h * 0.075, ca = Math.cos(a), sa = Math.sin(a), q = (s, u) => [ca * w * s, top - H * 0.45 + H * u, sa * w * s, -sa, 0.5, ca, 1, 1, 1, (240 + s * 200) / 512, (508 - u * 500) / 512]; tri(q(-1, 0), q(1, 0), q(1, 1)); tri(q(-1, 0), q(1, 1), q(-1, 1)); }
  const g = new THREE.BufferGeometry();
  for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z));
  return g;
}
// Laubbaum: Stamm teilt sich in geschwungene Aeste, jeder traegt eigene Blaetterpolster. art 0 Bergahorn (breit), 1 Buche (hoch, glatter grauer Stamm)
const zylUv = {};
export function laubbaumGeometry(rand, low, art = 0) {
  const birke = art === 2, d = birke ? 0.4 : art ? 0.85 : 1, B = new Bau(rand); B.weiss = true; const rinde = [['#6a4e38', '#5c4331'], ['#77705f', '#6b6557'], ['#d9d3c4', '#cfc8b8']][art], H = [6.5, 9.5, 8.5][art], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  const ast = (a, b, r0, r1, n) => { const w = b.clone().sub(a), L = w.length(); q.setFromUnitVectors(up, w.divideScalar(L)); e.setFromQuaternion(q, 'YXZ'); const m = a.clone().add(b).multiplyScalar(0.5), von = B.uv.length; B.cyl(rinde[Math.floor(rand() * 2)], [m.x, m.y, m.z], r0, L * 1.05, [e.x, e.y, e.z], { n, top: r1 / r0, v: 0.05 }); const U0 = zylUv[n] ||= new THREE.CylinderGeometry(1, 1, 1, n).toNonIndexed().attributes.uv; for (let i = 0; i < U0.count; i++) B.uv[von + i * 2] = 0.0045 + 0.006 * (1 - Math.abs(2 * U0.getX(i) - 1)) * Math.min(1, r0); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), n0 = low ? 7 : 16, ph = rand() * 6.28, kr = birke ? 0.55 : art ? 0.4 : 0.75;
  // geschwungener Stamm aus sechs Stuecken, unten breit
  const st = low ? 3 : 6, P = [...Array(st + 1)].map((_, i) => { const t = i / st; return V(Math.sin(t * 4.2 + ph) * kr * t - Math.sin(ph) * kr * t, t * (H + 1) - 1, Math.cos(t * 3.3 + ph) * kr * t * 0.8); }), rad = t => d * (0.98 - t * 0.4 + 0.5 * Math.exp(-t * 9)); for (let i = 0; i < st; i++) ast(P[i], P[i + 1], rad(i / st), rad((i + 1) / st), n0); const k2 = P[st];
  if (!low) { for (let i = 0; i < 7; i++) { const a = i * 0.898 + rand() * 0.4, w = d * (1.5 + rand() * 0.9); ast(V(Math.cos(a) * w, -0.35, Math.sin(a) * w), V(Math.cos(a) * d * 0.55, 1.1 + rand() * 0.7, Math.sin(a) * d * 0.55), 0.2 * d, 0.36 * d, 7); } for (let i = 0; i < 5; i++) { const t = 0.3 + rand() * 0.6, p = P[Math.round(t * st)], a = rand() * 6.28, L = 0.7 + rand() * 1.5; ast(p, V(p.x + Math.cos(a) * L * 1.2, p.y + L * (0.2 + rand() * 0.6), p.z + Math.sin(a) * L * 1.2), 0.17 * d + 0.03, 0.05, 6); } }
  const polster = [], arme = [6, 5, 6][art]; for (let i = 0; i < arme; i++) { const a = i / arme * 6.283 + rand() * 0.8, w = [4.6, 3.1, 1.9][art] * (0.75 + rand() * 0.5), y = H + [2.4, 3.6, 2.2][art] + rand() * 2.2, m = V(k2.x + Math.cos(a) * w * 0.5, H + 1.2 + rand() * 0.7, k2.z + Math.sin(a) * w * 0.5), z = V(Math.cos(a) * w, y, Math.sin(a) * w); if (!low) { ast(k2, m, 0.42 * d, 0.3 * d, 8); ast(m, z, 0.3 * d, 0.1 * d + 0.02, 7); for (const s of [-1, 1]) ast(m, V(z.x - s * z.z * 0.4, y - 0.6 + rand(), z.z + s * z.x * 0.4), 0.18 * d, 0.05, 5); } else ast(k2, z, 0.36 * d, 0.1 * d, 4);
    polster.push([z.x, y, z.z, [2.6, 2.3, 1.5][art] * (0.8 + rand() * 0.4)]); polster.push([z.x * 0.72 - z.z * 0.42, y + [2.1, 3.4, 2.3][art], z.z * 0.72 + z.x * 0.42, [2.3, 2.3, 1.4][art] * (0.8 + rand() * 0.4)]); }
  const hoch = [6.9, 11.5, 8.2][art]; polster.push([0.4, H + hoch, -0.3, birke ? 1.4 : 2.6], [0.5, H + hoch * 0.7, -0.4, birke ? 1.7 : 3.1]); if (art) polster.push([-0.4, H + hoch * 0.48, 0.5, birke ? 1.5 : 3.0]); ast(k2, V(0.3, H + hoch * 0.8, 0), 0.6 * d, 0.1, low ? 5 : 8); if (!low) for (let i = 0; i < 8; i++) { const a = i * 0.9 + 0.4, w = [6.1, 3.9, 2.6][art] * (0.8 + rand() * 0.35); polster.push([Math.cos(a) * w, H + 0.6 + rand() * [4, 8, 6][art], Math.sin(a) * w, (birke ? 0.8 : 1.15) + rand() * 0.6]); }
  polster.forEach(([x, y, z, r], i) => B.add(laubKugel(low ? 13 : 28, i % 7 + 3, { gross: low ? 0.72 : 0.5, flach: 0.74, kern: low ? 0.6 : 0.4 }), new THREE.Color().setHSL([0.27, 0.282, 0.235][art] + (rand() - 0.5) * 0.02, birke ? 0.32 : 0.2, 0.93), [x, y, z], [r, r, r], [0, i * 1.3, 0], 0.1));
  return B.geometry();
}

const chunks = [];
const CH = 40;
// Verteilt Instanzen in Kacheln, damit nur Sichtbares gezeichnet wird. far = Sichtweite
function streuen(scene, geo, mat, list, { far = 1e9, near = 0, shadow = true, tint = 0.12, tief } = {}) {
  const by = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const p of list) { const k = Math.floor(p.x / CH) + ',' + Math.floor(p.z / CH); by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
  for (const [k, ps] of by) {
    const im = new THREE.InstancedMesh(geo, mat, ps.length), [a, b] = k.split(',').map(Number);
    ps.forEach((p, i) => {
      q.setFromEuler(e.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'));
      im.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s * (p.sy || 1), p.s)));
      const v = 1 + (p.v ?? Math.random() - 0.5) * 2 * tint; im.setColorAt(i, c.setRGB(v, v * (1 + ((p.v ?? 0)) * 0.05), v * 0.98));
    });
    if (tief) im.customDepthMaterial = tief; im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
    chunks.push({ im, x: (a + 0.5) * CH, z: (b + 0.5) * CH, far, near });
  }
}
export function updateChunks(cam, quality) {
  for (const c of chunks) { const d = Math.max(Math.abs(cam.x - c.x), Math.abs(cam.z - c.z)) - CH / 2; c.im.visible = d < c.far * (c.near ? 1 : c.far < 200 ? quality : 1) && d >= c.near; }
}

const free = (x, z, m = 0) => K.streamDist(x, z) > 5.5 + m && K.pathDist(x, z) > 2.6 + m && K.clearDist(x, z) > 1.2 + m && K.PLAETZE.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + m);

// Mit sammler werden nur die Formen und Materialien uebergeben, verteilt wird dann woanders
export function forest(scene, mobile, sammler) {
  const scatter = sammler || ((...a) => streuen(...a));
  const R = K.rng(7);
  // Eine gemeinsame Windboe laeuft ueber Gras, Buesche und Baeume
  const BOE = NOISE + 'float boe(vec2 w){ return vn(w * .045 - uTime * vec2(.42, .23)) + .35 * vn(w * .13 - uTime * vec2(.9, .5)); }\n';
  const small = { vertPars: BOE, vert: `#ifdef USE_INSTANCING
    vec2 wo = instanceMatrix[3].xz; float ph = wo.x * .53 + wo.y * .71, hh = position.y * .30, bo = boe(wo);
    vec2 kipp = vec2(.8, .5) * (bo * 1.5 - .45) + .28 * vec2(sin(uTime * 2.7 + ph + position.x * 2.), cos(uTime * 2.1 + ph)) * (.4 + bo);
    vec3 loc = transpose(mat3(instanceMatrix)) * vec3(kipp.x, 0., kipp.y) / max(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), .01); transformed.xz += loc.xz * hh * hh;\n#endif` };
  const baum = zweig => ({ vertPars: BOE + 'varying vec2 vT; varying vec3 vWo;', vert: `vT = uv; vWo = position;
#ifdef USE_INSTANCING
    vec2 wo = instanceMatrix[3].xz; float ph = wo.x * .13 + wo.y * .17, bo = boe(wo), hh = position.y * .02;
    vec3 lean = vec3(.8, 0., .5) * ((bo - .35) * 1.9 + .32 * sin(uTime * 1.15 + ph)) + vec3(-.3, 0., .5) * .35 * sin(uTime * .8 + ph * 2.);
    transformed.xz += (transpose(mat3(instanceMatrix)) * lean).xz * hh * hh;
    ${zweig ? `float weg = (.93 - uv.y) * step(uv.x, .93); if (weg > 0.) { float an = atan(position.z, position.x) * 3. + position.y * .7; weg *= weg; transformed.y += (sin(uTime * 2.1 + ph * 5. + an) * .22 + sin(uTime * 4.7 + an * 2.) * .07) * weg * (.35 + bo * 1.5); transformed.xz += vec2(sin(uTime * 1.7 + an), cos(uTime * 1.9 + an)) * .12 * weg * (.3 + bo); }` : `float bl = smoothstep(7., 12., position.y); transformed += vec3(sin(uTime * 2.3 + position.y * 1.7 + ph), sin(uTime * 2.9 + position.x * 1.3), cos(uTime * 2. + position.z * 1.5)) * .13 * bl * (.3 + bo);`}\n#endif` });
  const tree = baum(true), laubbaum = baum(false), blaetter = laubBild();
  const bild = zweigBild(), firMat = toon({ color: '#f1ecbc', side: THREE.DoubleSide, map: bild, alphaTest: 0.42 }, { ...tree, fragPars: 'varying vec2 vT; varying vec3 vWo;' + NOISE, frag: RINDE('vT.x > .94 && vT.y > .94', '(vT.x - .945) * 40.') }), oakMat = toon({ side: THREE.DoubleSide, map: blaetter, alphaTest: 0.45 }, { ...laubbaum, fragPars: 'varying vec2 vT; varying vec3 vWo;' + NOISE, frag: RINDE('vT.x > .0040 && vT.x < .0112 && vT.y > .975', '(vT.x - .0045) * 480.') }), buschMat = toon({ side: THREE.DoubleSide, map: blaetter, alphaTest: 0.45 }, small), smallMat = toon({ side: THREE.DoubleSide }, small);
  const firTief = patch(new THREE.MeshDepthMaterial({ map: bild, alphaTest: 0.42, side: THREE.DoubleSide }), { ...tree, see: false }), oakTief = patch(new THREE.MeshDepthMaterial({ map: blaetter, alphaTest: 0.45, side: THREE.DoubleSide }), { ...laubbaum, see: false });
  // Stamm und breiter Wurzelanlauf
  const wurzel = (x, y, z, r, h) => { K.addCollider({ x, z, r: r * 1.12, y0: y - 2, y1: y + h }); K.addCollider({ x, z, r: r * 1.62, y0: y - 2, y1: y + 0.75 }); };
  const LOD = mobile ? 28 : 46;

  const kinds = [
    { h: 21, R: 4.3, start: 0.17, layers: 8, tr: 0.52, krumm: 0.006 }, { h: 17, R: 3.9, start: 0.13, layers: 7, tr: 0.46, tone: 0.015, krumm: 0.016, rinde: ['#4f453c', '#5b5046'], stummel: 12 },
    { h: 26, R: 4.4, start: 0.27, layers: 9, tr: 0.66, tone: -0.02, krumm: 0.009, rinde: ['#5e3f2c', '#6b4a35'], stummel: 16 }, { h: 9, R: 2.5, start: 0.08, layers: 6, tr: 0.24, tone: 0.02, stummel: 3 },
    { h: 47, R: 6, start: 0.42, layers: 10, tr: 1.45, tone: -0.02, krumm: 0.004, stummel: 22 }, // Riesen am Baumwipfelpfad
    { h: 23, R: 4.6, start: 0.62, layers: 5, tr: 0.56, tone: 0.01, krumm: 0.022, rinde: ['#5a4434', '#9a5c34'], stummel: 14, schirm: true, wild: 0.36 }, // Kiefer: langer roetlicher Stamm, Schirm oben
    { h: 15, R: 3.7, start: 0.34, layers: 5, tr: 0.5, tone: 0.02, krumm: 0.034, rinde: ['#4a4139', '#57493c'], stummel: 15, wild: 0.5 }, // vom Wind gedrueckte Fichte
  ], lists = kinds.map(() => []), oaks = [];
  const S = 6.6;
  if (!sammler) for (let gx = -HALF; gx < HALF; gx += S) for (let gz = -HALF; gz < HALF; gz += S) {
    const x = gx + (R() * 0.8 + 0.1) * S, z = gz + (R() * 0.8 + 0.1) * S, r = Math.hypot(x, z), v = R(), w = R(), s = 0.82 + R() * 0.4, ry = R() * 6.28;
    if (r > 119 || !free(x, z, 0.9)) continue;
    const dens = K.noise(x * 0.035 + 80, z * 0.035 + 20);
    if (r < 104 && w > 0.3 + dens * 0.62) continue;
    // Sichtschneise: vom Start zur Burg und rund um den Burgberg bleibt es licht
    if (Math.abs(x) < 9 && z > -40 && z < 55) continue;
    if (Math.hypot(x, z + 85) < 62 && w > 0.18) continue;
    const edge = Math.min(K.clearDist(x, z), K.pathDist(x, z)), y = K.height(x, z) - 0.15;
    if (edge > 3 && dens < 0.42 && v < 0.3) { oaks.push({ x, y, z, s: s * 0.95, ry, v: R() - 0.5 }); K.addCollider({ x, z, r: 1.0 * s, y0: y - 2, y1: y + 12 }); continue; }
    const a = ((v * 7919) % 1 + 1) % 1, k = a < 0.24 ? 0 : a < 0.42 ? 1 : a < 0.58 ? 2 : a < 0.70 ? 3 : a < 0.88 ? 5 : 6;
    lists[k].push({ x, y, z, s, ry, v: R() - 0.5 }); wurzel(x, y, z, kinds[k].tr * s, kinds[k].h * s);
  }
  // Riesentannen des Baumwipfelpfads
  if (!sammler) for (const [x, z] of [[-16, 46], [-34, 47], [-52, 50]]) { const y = K.height(x, z) - 0.3; lists[4].push({ x, y, z, s: 1.12, ry: x, v: 0 }); wurzel(x, y, z, 1.45 * 1.12, 50); }
  kinds.forEach((k, i) => {
    scatter(scene, firGeometry(K.rng(i + 3), k), firMat, lists[i], { far: LOD, tief: firTief, name: 'tanne' + i });
    scatter(scene, firGeometry(K.rng(i + 3), { ...k, low: true }), firMat, lists[i], { near: LOD, shadow: false, name: 'tanneFern' + i });
  });
  for (const art of [0, 1, 2]) { const l = oaks.filter((_, i) => i % 3 === art); scatter(scene, laubbaumGeometry(K.rng(5 + art), false, art), oakMat, l, { far: LOD, tief: oakTief, name: 'laub' + art });
    scatter(scene, laubbaumGeometry(K.rng(5 + art), true, art), oakMat, l, { near: LOD, shadow: false, name: 'laubFern' + art }); }

  // Ferner Wald bis zum Horizont
  const farList = [];
  if (!sammler) for (let i = 0; i < (mobile ? 1500 : 3900); i++) {
    const a = R() * 6.283, r = 120 + Math.pow(R(), 1.5) * 420, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.max(Math.abs(x), Math.abs(z)) < HALF && r < 121 || K.streamDist(x, z) < 9 || K.noise(x * 0.02 + 3, z * 0.02) < 0.3) continue;
    farList.push([x, K.withStream(x, z, K.base(x, z)) - 1, z, 0.5 + R() * 0.45, R()]);
  }
  // Der Saum direkt hinter der Karte bekommt richtige Tannen, erst dahinter reichen einfache Formen
  const saum = []; for (let i = farList.length; i--;) { const [x, y, z, w, v] = farList[i]; if (Math.hypot(x, z) < 185) { if (!mobile || i % 2) saum.push({ x, y: y + 0.6, z, s: 0.8 + w * 0.6, ry: v * 6.28, v: v - 0.5 }); farList.splice(i, 1); } }
  scatter(scene, firGeometry(K.rng(4), { ...kinds[1], low: true }), firMat, saum, { shadow: false, name: 'saum' });
  const fb = firGeometry(K.rng(8), { h: 33, R: 6.4, start: 0.08, layers: 4, tr: 0.9, fern: true });
  const fm = new THREE.InstancedMesh(fb, firMat, farList.length), mm = new THREE.Matrix4(), cc = new THREE.Color();
  farList.forEach(([x, y, z, s, v], i) => { fm.setMatrixAt(i, mm.makeScale(s, s * (0.9 + v * 0.4), s).setPosition(x, y, z)); fm.setColorAt(i, cc.setScalar(0.85 + v * 0.35)); });
  fm.frustumCulled = false; if (!sammler) scene.add(fm);

  // ---------- Unterholz: aus Ballsicht riesig ----------
  const spots = (n, seed, ok, make) => { if (sammler) return []; const r = K.rng(seed), out = []; for (let i = 0; i < n * 6 && out.length < n; i++) { const x = (r() - 0.5) * 226, z = (r() - 0.5) * 226; if (Math.hypot(x, z) < 113 && ok(x, z, r)) out.push({ x, z, y: K.height(x, z), ry: r() * 6.28, s: 1, v: r() - 0.5, ...make(r) }); } return out; };
  const q = mobile ? 0.5 : 1, wood = (x, z) => free(x, z, -0.6);
  const plane = (w, segs, f) => { // gebogenes, spitz zulaufendes Blatt
    const p = [], n = [], ix = []; for (let i = 0; i <= segs; i++) { const t = i / segs, [y, d, b] = f(t); p.push(-w * b, y, d, 0, y - w * b * 0.35, d, w * b, y, d); n.push(-0.4, 0.9, 0, 0, 1, 0, 0.4, 0.9, 0); if (i) { const a = i * 3; for (const o of [0, 1]) ix.push(a - 3 + o, a - 2 + o, a + o, a - 2 + o, a + 1 + o, a + o); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; };
  // Farn mit einzelnen Fiedern
  { const B = new Bau(K.rng(1)), leaf = plane(0.06, 1, t => [0, t * 0.3, 1 - t * 0.85]);
    for (let f = 0; f < 8; f++) { const a = f * 0.785 + (f % 2) * 0.2, L = 1 + (f % 3) * 0.18; for (let i = 1; i < 10; i++) { const t = i / 9, d = t * L, y = Math.sin(t * 2.3) * 0.75 * L, sz = (1 - t * 0.8) * 1.15;
      for (const side of [-1, 1]) B.add(leaf, t > 0.7 ? '#8fc24a' : i % 2 ? '#5d9c3a' : '#4f8c36', [Math.sin(a) * d, y, Math.cos(a) * d], [sz, 1, sz], [0.15, a + side * 1.25, 0]); } }
    scatter(scene, schopf('farn', 7, 1.0, 0.75, 5), pflanzenMat(true), spots(190 * q, 11, wood, r => ({ s: 0.5 + r() * 0.75 })), { far: 55, name: 'farn', shadow: false }); }
  // Fliegenpilze und Waldpilze
  { const B = new Bau(K.rng(2)); for (const [x, z, s] of [[0, 0, 1], [0.32, 0.2, 0.55], [-0.22, 0.28, 0.4]]) { B.cyl('#f4ead2', [x, 0.2 * s, z], 0.07 * s, 0.5 * s, [0, 0, x * 0.3], { n: 9, top: 0.7 }).cyl('#fff8e6', [x, 0.33 * s, z], 0.11 * s, 0.03 * s, [0, 0, 0], { top: 0.6 });
      B.ball('#d8321f', [x, 0.42 * s, z], [0.27 * s, 0.19 * s, 0.27 * s], [0, 0, 0], 2); for (let i = 0; i < 9; i++) { const a = i * 2.4, e = 0.25 + (i / 9) * 1.0; B.ball('#fff6e4', [x + Math.sin(e) * Math.cos(a) * 0.265 * s, (0.42 + Math.cos(e) * 0.185) * s, z + Math.sin(e) * Math.sin(a) * 0.265 * s], 0.032 * s, [0, 0, 0], 1); } }
    const l = spots(90 * q, 12, wood, r => ({ s: 0.7 + r() * 1.5 })); l.forEach(p => K.addCollider({ x: p.x, z: p.z, r: 0.07 * p.s, y0: p.y, y1: p.y + 0.5 * p.s })); scatter(scene, B.geometry(), smallMat, l, { far: 50, name: 'fliegenpilz' });
    const D = new Bau(K.rng(3)); for (const [x, z, s] of [[0, 0, 1], [0.2, 0.1, 0.7], [0.05, 0.22, 0.8], [-0.17, 0.08, 0.5]]) D.cyl('#e8d3a6', [x, 0.12 * s, z], 0.04 * s, 0.3 * s).ball('#b5713a', [x, 0.27 * s, z], [0.14 * s, 0.09 * s, 0.14 * s]);
    scatter(scene, D.geometry(), smallMat, spots(150 * q, 13, wood, r => ({ s: 0.6 + r() * 1.1 })), { far: 45, name: 'pilz' }); }
  // Bemooste Felsen
  { const FARBE = new THREE.Color('#8d867d'), F3 = [41, 42, 43].map(i => { const g = felsblock(i, 6, true), c = g.attributes.color; for (let k = 0; k < c.count; k++) c.setXYZ(k, c.getX(k) * FARBE.r, c.getY(k) * FARBE.g, c.getZ(k) * FARBE.b); return g; }), fm = toon({}, FELSMUSTER), kg = felsblock(44, 1, true);
    const l = spots(210, 14,  (x, z) => free(x, z, 0.2) || (K.streamDist(x, z) > 2 && K.streamDist(x, z) < 6 && K.pathDist(x, z) > 3), r => ({ s: 0.25 + Math.pow(r(), 3) * 2.6 }));
    for (let i = l.length; i--;) if (K.pathDist(l[i].x, l[i].z) < 1.7 + l[i].s * 1.05) l.splice(i, 1); // Wege bleiben frei
    l.forEach(o => K.addCollider({ x: o.x, z: o.z, r: 1.02 * o.s, b: 0.77 * o.s, y0: o.y, y1: o.y })); F3.forEach((g, i) => scatter(scene, g, fm, l.filter((_, k) => k % 3 === i), { far: 110, name: 'fels' + (i || '') }));
    const peb = spots(1500 * q, 15, (x, z) => K.pathDist(x, z) < 3 && K.streamDist(x, z) > 4 || K.streamDist(x, z) < 5, r => ({ s: 0.03 + r() * 0.09 })); scatter(scene, kg, toon({ color: '#a39a8c' }), peb, { far: 26, name: 'kiesel', shadow: false }); }
  // Tannenzapfen, Eicheln, Zweige
  { const B = new Bau(K.rng(4)); for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const a = j * 1.047 + i * 0.52, r = Math.sin((i + 1.2) / 8.4 * 3.14) * 0.13; B.ball(i % 2 ? '#8a5630' : '#a56c3d', [Math.cos(a) * r, Math.sin(a) * r + 0.12, i * 0.065 - 0.2], [0.055, 0.055, 0.05], [0, 0, 0], 1); } 
    scatter(scene, B.geometry(), toon(), spots(700 * q, 16, wood, r => ({ s: 0.7 + r() * 0.7 })), { far: 26, name: 'zapfen' });
    const T = new Bau(K.rng(6)).cyl('#6b4528', [0, 0.04, 0], 0.035, 1.5, [0, 0, 1.57], { n: 5, top: 0.5 }).cyl('#6b4528', [0.25, 0.05, 0.16], 0.02, 0.5, [0, 0.7, 1.5], { n: 4, top: 0.4 });
    scatter(scene, T.geometry(), toon(), spots(600 * q, 17, wood, r => ({ s: 0.5 + r() })), { far: 30, name: 'zweig' }); }
  // Umgestuerzte Staemme und Baumstuempfe
  { const B = new Bau(K.rng(8)).cyl('#6b4a30', [0, 0.5, 0], 0.62, 8, [0, 0, 1.57], { n: 14, top: 0.8 }).cyl('#d9b27a', [-4.01, 0.5, 0], 0.55, 0.03, [0, 0, 1.57], { n: 14 }).cyl('#c0935a', [-4.03, 0.5, 0], 0.3, 0.03, [0, 0, 1.57], { n: 14 }).cyl('#6b4a30', [1.5, 1.2, 0.2], 0.15, 1.5, [0.4, 0, -0.5], { n: 7, top: 0.5 });
    for (let i = 0; i < 9; i++) B.ball('#6f9c3c', [i * 0.8 - 3.2, 1.0, (i % 3 - 1) * 0.15], [0.55, 0.14, 0.4], [0, i, 0], 1);
    const l = spots(34, 18, (x, z) => free(x, z, 3.5), () => ({})); l.forEach(p => { p.y -= 0.1; K.addCollider({ x: p.x, z: p.z, hx: 4, hz: 0.6, c: Math.cos(p.ry), s: Math.sin(p.ry), y0: p.y - 1, y1: p.y + 1.13 }); }); scatter(scene, B.geometry(), toon(), l, { far: 120, name: 'stamm' });
    const S2 = new Bau(K.rng(9)).cyl('#6b4a30', [0, 0.3, 0], 0.95, 1.2, [0, 0, 0], { n: 16, top: 0.8 }).cyl('#e0bb84', [0, 0.905, 0], 0.72, 0.03, [0, 0, 0], { n: 16, top: 1 }).cyl('#c79a60', [0, 0.92, 0], 0.48, 0.03, [0, 0, 0], { n: 16, top: 1 }).cyl('#e0bb84', [0, 0.935, 0], 0.26, 0.03, [0, 0, 0], { n: 12, top: 1 });
    for (let i = 0; i < 5; i++) S2.cone('#604127', [Math.cos(i * 1.26), 0.05, Math.sin(i * 1.26)], 0.3, 1.3, [0, -i * 1.26, 1.1], 6);
    const s = spots(50, 19, (x, z) => free(x, z, 0.6), r => ({ s: 0.7 + r() * 0.8 })); s.forEach(p => K.addCollider({ x: p.x, z: p.z, r: 0.85 * p.s, y0: p.y - 1, y1: p.y + 0.93 * p.s })); scatter(scene, S2.geometry(), toon(), s, { far: 100, name: 'stumpf' }); }
  // Buesche mit Beeren
  { const B = new Bau(K.rng(10)); B.weiss = true; for (let i = 0; i < 5; i++) { const a = i * 1.257, o = i ? 0.62 : 0; B.add(laubKugel(15, i + 20, { gross: 0.56 }), '#fff', [Math.cos(a) * o, i ? 0.52 : 0.95, Math.sin(a) * o], [0.72, 0.68, 0.72], [0, a, 0], 0.1); } for (let i = 0; i < 18; i++) { const a = i * 2.4, k = 0.35 + (i % 5) * 0.2; B.ball(i % 2 ? '#c8322b' : '#e2543a', [Math.cos(a) * (1.38 - k * 0.42), k, Math.sin(a) * (1.38 - k * 0.42)], 0.06, [0, 0, 0], 1); }
    scatter(scene, B.geometry(), buschMat, spots(34 * q, 20, (x, z) => free(x, z, 0.4), r => ({ s: 0.8 + r() * 1.1 })), { far: 90, name: 'busch' }); }
  // Blumen
  const flower = (petal, mid, n, big) => { const B = new Bau(K.rng(21)); for (let k = 0; k < 4; k++) { const x = Math.cos(k * 2) * 0.22 * (k ? 1 : 0), z = Math.sin(k * 2) * 0.22 * (k ? 1 : 0), h = 0.42 + k * 0.06; B.cyl('#5b9438', [x, h / 2, z], 0.012, h, [0, 0, 0], { n: 4 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283; B.ball(petal, [x + Math.cos(a) * big, h, z + Math.sin(a) * big], [big * 0.75, big * 0.25, big * 0.45], [0, -a, 0.25], 1); } B.ball(mid, [x, h + 0.01, z], big * 0.5, [0, 0, 0], 1); } return B.geometry(); };
  const sunny = (x, z, r) => K.grassAt(x, z) > 0.2 && (K.clearDist(x, z) < 1.5 ? r() < 0.8 : r() < 0.16) && K.streamDist(x, z) > 5;
  const pfl = pflanzenMat(true); scatter(scene, schopf('klee', 4, 1.3, 1.6, 3), pfl, spots(120 * q, 91, (x, z) => free(x, z, 0.5), r => ({ s: 0.25 + r() * 0.35 })), { far: 40, name: 'klee', shadow: false });
  [['#ffffff', '#f7c52f', 9, 0.055], ['#5b7fe0', '#f3e27a', 5, 0.05], ['#f0c22c', '#d98a1c', 6, 0.045], ['#d86aa8', '#ffe08a', 5, 0.055]].forEach((f, i) => { for (const v of [0, 1]) scatter(scene, polster(['weiss', 'blau', 'gelb', 'rot'][i], v ? 4 : 8, i * 3 + v, 0.42), pfl, spots(80 * q, 30 + i + v * 40, sunny, r => ({ s: 0.7 + r() * 0.9 })), { far: 60, name: 'blume' + i + (v || ''), shadow: false }); });
  // Schilf am Bach
  { const B = new Bau(K.rng(22)); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + i * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.3 + (i % 4) * 0.25; B.cone(i % 2 ? '#7fae45' : '#6a9a3c', [x, h / 2, z], 0.035, h, [0, 0, x * 0.4], 4); if (i % 3 === 0) B.cyl('#7a4a28', [x * 0.8, h, z], 0.05, 0.32, [0, 0, 0], { n: 7 }); }
    scatter(scene, B.geometry(), smallMat, spots(420 * q, 23, (x, z) => { const d = K.streamDist(x, z); return d > 3.3 && d < 4.7 && Math.abs(x) > 4; }, r => ({ s: 0.7 + r() * 0.7 })), { far: 80, name: 'schilf' }); }
  // Seerosen auf dem Teich
  { const B = new Bau(K.rng(24)); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 2 + (i * 1.7) % 7, x = -84 + Math.cos(a) * r, z = 7 + Math.sin(a) * r; B.cyl('#5c9a45', [x, K.WATER + 0.05, z], 0.55 + (i % 3) * 0.12, 0.04, [0, a, 0], { n: 12 }); if (i % 3 === 0) for (let k = 0; k < 6; k++) B.ball('#f7c6dc', [x + Math.cos(k * 1.047) * 0.13, K.WATER + 0.16, z + Math.sin(k * 1.047) * 0.13], [0.13, 0.05, 0.08], [0, -k * 1.047, 0.6], 1); }
    if (!sammler) scene.add(B.mesh(toon())); }
}

// ---------- Gras ----------
export function grass(scene, mobile) {
  const layers = [], tex = { value: pflanzenBild() }, make = (count, L, breit, hoch, karten) => {
    const g = new THREE.InstancedBufferGeometry(), p = [], n = [], t = [], R = K.rng(L);
    for (let i = 0; i < karten; i++) { const a = i / karten * 6.283 + R() * 0.7, ca = Math.cos(a), sa = Math.sin(a), b = breit * (0.8 + R() * 0.45), h = 0.72 + R() * 0.4, ne = 0.42 + R() * 0.42; const V = (x, y) => { const q = -0.1 + y * y * ne * breit; p.push(-sa * (x - 0.5) * b + ca * q, y * h * (1 - 0.18 * y), ca * (x - 0.5) * b + sa * q); n.push(ca * 0.3 * y, 1, sa * 0.3 * y); t.push(x, y, i); }; for (let k = 0; k < 2; k++) { const y0 = k / 2, y1 = (k + 1) / 2; V(0, y0); V(1, y0); V(1, y1); V(0, y0); V(1, y1); V(0, y1); } }
    const off = new Float32Array(count * 2), rnd = new Float32Array(count * 2); for (let i = 0; i < count; i++) { off[i * 2] = R() * L; off[i * 2 + 1] = R() * L; rnd[i * 2] = R(); rnd[i * 2 + 1] = R(); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 3));
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 2)); g.instanceCount = count;
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.36, alphaToCoverage: true });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uPfl: tex });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 aOff, aRnd; attribute vec3 aT; uniform float uTime; uniform vec2 uCenter; uniform vec3 uBall; varying vec3 vG; varying vec3 vT;` + HEIGHT.replace('HM', 'uniform vec2 uMitte;') + GROUND.replace('uniform vec2 uMitte, uM;', 'uniform vec2 uM;'))
        .replace('#include <begin_vertex>', `
        vec2 w = aOff + ${L.toFixed(1)} * floor((uCenter - aOff) / ${L.toFixed(1)} + .5);
        vec4 mk = texture2D(uMask, muv(w)); float eng = min(min(texture2D(uMask, muv(w + vec2(.55, 0.))).r, texture2D(uMask, muv(w - vec2(.55, 0.))).r), min(texture2D(uMask, muv(w + vec2(0., .55))).r, texture2D(uMask, muv(w - vec2(0., .55))).r));
        float edge = 1. - smoothstep(${(L * 0.38).toFixed(1)}, ${(L * 0.49).toFixed(1)}, max(abs(w.x - uCenter.x), abs(w.y - uCenter.y)));
        // Kuppen und Senken, dazwischen einzelne hohe Bueschel: nichts ist gleich
        float busch = vn(w * .42 + 60.) * .6 + vn(w * 1.5) * .4, wild = pow(aRnd.x, 3.); float hgt = smoothstep(.02, .42, mk.r) * ${hoch} * (.74 + busch * .34 + wild * .16) * edge * step(.09, mk.r);
        float nah = smoothstep(.5, 1.7, distance(w, cameraPosition.xz)); hgt *= mix(.25, 1., nah);
        float an = aRnd.y * 6.283, cs = cos(an), sn = sin(an), wb = mix(.42, 1., smoothstep(.05, .5, eng)) * (.7 + aRnd.x * .6);
        vec3 lp = position * vec3(wb, hgt, wb); lp.xz = mat2(cs, -sn, sn, cs) * lp.xz * (hgt > .02 ? 1. : 0.);
        float y0 = hAt(w); vec2 stg = vec2(hAt(w + vec2(.5, 0.)) - hAt(w - vec2(.5, 0.)), hAt(w + vec2(0., .5)) - hAt(w - vec2(0., .5))); lp *= 1. - smoothstep(.8, 1.3, abs(stg.x) + abs(stg.y)); lp.y += dot(lp.xz, stg);
        // Windboeen laufen als Wellen durch die Wiese
        float gust = vn(w * .09 - uTime * vec2(.84, .46)) * .75 + .3 * vn(w * .045 - uTime * vec2(.42, .23)); float bend = (gust - .3) * .75 + sin(uTime * 2.3 + w.x * 1.3 + w.y) * .07 + sin(uTime * 5. + aRnd.x * 40.) * .03 * gust;
        lp.xz += vec2(.85, .5) * bend * aT.y * aT.y * hgt; lp.x += sin(uTime * 3.4 + aT.z * 2. + aRnd.y * 30.) * .02 * aT.y;
        vec2 away = w - uBall.xz; float dist = length(away); float push = (1. - smoothstep(.15, .9, dist)) * step(abs(y0 - uBall.y), 1.2);
        lp.xz += away / max(dist, .05) * push * aT.y * .5; lp.y *= 1. - push * .75;
        vec3 transformed = vec3(w.x + lp.x, y0 + lp.y - .04, w.y + lp.z);
        float sorte = aRnd.x > .8 ? 2. : step(.5, fract(aRnd.y * 7. + aT.z * .37)); vT = vec3((sorte + .012 + (mod(aT.z, 2.) < 1. ? aT.x : 1. - aT.x) * .976) * .25, .506 + aT.y * .488, aT.y);
        // Farbe vom Boden, mit warmen, kuehlen und trockenen Flecken
        float fl = vn(w * .23 + 90.), tr = smoothstep(.62, .85, vn(w * .31 + 140.)) * .55 + step(.93, aRnd.y) * .35; vG = groundCol(w, 0.) * (.86 + aRnd.x * .26) * mix(.86, 1.16, busch); vG *= mix(vec3(.84,1.,1.12), vec3(1.2,1.03,.82), smoothstep(.3, .7, fl)); vG = mix(vG, vec3(.30,.30,.115), tr * .6); vG *= 1. + (smoothstep(.45, .85, gust) - .3) * .28 * aT.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; varying vec3 vT; uniform sampler2D uPfl;')
        .replace('#include <color_fragment>', 'vec4 pf = texture2D(uPfl, vT.xy); vec2 pd = fwidth(vT.xy) * vec2(2048., 1024.); diffuseColor.a = pf.a * (1. + clamp(log2(max(pd.x, pd.y)), 0., 5.) * .22); diffuseColor.rgb = vG * (.50 + pf.rgb * 1.45) * mix(.50, 1.16, smoothstep(0., .85, vT.z));')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'wiese' + L;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = 'wiese'; scene.add(mesh); layers.push([g, count]);
  };
  mobile ? (make(3000, 26, 0.95, 0.40, 4), make(4000, 74, 1.7, 0.46, 3)) : (make(8200, 32, 0.9, 0.40, 5), make(12500, 110, 1.7, 0.46, 4));
  return q => layers.forEach(([g, n]) => { g.instanceCount = Math.floor(n * q); });
}

// ---------- Wasser ----------
export function water(scene) {
  const m = new THREE.MeshLambertMaterial({ transparent: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime;' + HEIGHT.replace('HM', 'uniform vec2 uMitte;') + NOISE)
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

// ---------- Himmel: ziehende Wolken mit Licht und Schatten, Mond, Sterne, Milchstrasse ----------
// Polarlicht: wehende Vorhaenge am Nachthimmel, abends erst ein Hauch
const POLARLICHT = `if (night > .02 && n.y > .02) { vec3 au = vec3(0.); for (int i = 0; i < 3; i++) { float fi = float(i); vec2 p = n.xz / (n.y + .28) * (1.1 + fi * .35); float w = fbm(vec2(p.x * .8 + uTime * .021 + fi * 7., uTime * .015 + fi), 3) * 2.2, d = p.y + (w - 1.) * 1.3 + fi * .55 - .3, vor = smoothstep(-.02, .10, d) * exp(-max(d, 0.) * 2.6), st = .45 + .75 * n2(vec2(p.x * 11. + w * 6., uTime * .5 + fi)); au += mix(vec3(.10,.95,.52), vec3(.50,.22,.95), smoothstep(.05, .8, d)) * vor * st * (.62 - fi * .14); } c += au * smoothstep(.02, .30, n.y) * night * night * .85; }`;
export function sky(scene, mobile, berge = true, polar = false) {
  const n = 256, d = new Uint8Array(n * n), r0 = K.rng(4242); for (let i = 0; i < d.length; i++) d[i] = r0() * 255;
  const tex = new THREE.DataTexture(d, n, n, THREE.RedFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, fogc: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, night: U.uNight, uTime: U.uTime, tn: { value: tex } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low, sun, dir, cl, fogc; uniform float night, uTime; uniform sampler2D tn;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.-2.*f); return texture2D(tn, (i + f + .5) / 256.).r; }
      const mat2 R = mat2(1.6, 1.2, -1.2, 1.6);
      float fbm(vec2 p, int o){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { if (i >= o) break; s += a * n2(p); p = R * p + 3.1; a *= .5; } return s; }
      float dens(vec2 p, int o){ p *= 1.25; vec2 w = vec2(n2(p * .7 + 9.), n2(p * .7 + 31.)) * .7; float c = fbm(p + w, o); return smoothstep(.56, .80, c + (n2(p * .22 + 5.) - .5) * .34); }
      void main(){ vec3 n = normalize(d); float y = max(n.y, 0.), s = max(dot(n, dir), 0.);
        // Luft: oben satt, am Horizont dunstig, um die Sonne warm
        vec3 c = mix(low, top, 1. - exp(-y * 3.6)); c = mix(c, fogc, exp(-y * 14.) * .75); float day = 1. - night;
        c += sun * (pow(s, 6.) * .13 + pow(s, 48.) * .28) * mix(1., .45, night);
        // Sterne und Milchstrasse
        if (night > .05) { vec3 q = n * 95.; vec3 id = floor(q); float r = h(id.xy + id.z * 7.13); float st = step(.985, r) * smoothstep(.42, .0, length(fract(q) - .5)); c += st * night * (.55 + .45 * sin(uTime * (1. + r * 3.) + r * 900.)) * mix(vec3(.75,.85,1.), vec3(1.,.88,.7), fract(r * 77.)) * smoothstep(.02, .2, y) * 1.3;
          float band = exp(-pow(dot(n, normalize(vec3(.55, .35, -.76))) * 3.4, 2.)); vec2 mp = vec2(atan(n.x, n.z) * 3., n.y * 4.); c += band * night * smoothstep(.05, .35, y) * vec3(.20,.22,.34) * pow(fbm(mp * 2.4, 5) * 1.35, 2.2); }
        // Sonne oder Mond
        float disc = smoothstep(.99925, .99945, s); if (night > .5) { disc = smoothstep(.9986, .9988, s); vec3 e = normalize(cross(dir, vec3(0,1,0))); vec2 m = vec2(dot(n, e), n.y - dir.y) * 70.; c = mix(c, vec3(.93,.95,1.) * (.74 + .3 * smoothstep(.35, .6, fbm(m + 4., 4))), disc); } else c = mix(c, vec3(1.,.98,.9), disc);
        // hohe Schleierwolken
        if (n.y > .015) { vec2 p = n.xz / (n.y + .16); float ci = smoothstep(.48, .85, fbm(vec2(p.x * 1.1 + p.y * .5, p.y * 3.4) * 1.3 + uTime * .004, 4)); c = mix(c, cl * (1. + pow(s, 8.) * .3), ci * .28 * smoothstep(.05, .35, y));
          // Haufenwolken, zur Sonne hin beleuchtet
          vec2 q = p * 1.35 + vec2(uTime * .011, uTime * .006); float a = dens(q, ${mobile ? 4 : 6}); if (a > .003) { vec2 l = normalize(dir.xz + 1e-3) * .13; float b = dens(q + l, ${mobile ? 3 : 4}), b2 = dens(q + l * 2.4, 3); float sh = exp(-(b * 1.15 + b2 * .75)); float edge = 1. - a;
            vec3 dark = mix(top * .55 + low * .42, cl, .34), lit = cl * 1.06 + sun * pow(s, 7.) * .35 * edge; vec3 k = mix(dark, lit, clamp(sh * 1.12 + edge * .22, 0., 1.)); k = mix(k, fogc, exp(-y * 7.) * .55); c = mix(c, k, a * smoothstep(.015, .14, n.y) * .97); } }
        ${polar ? POLARLICHT : ''}
        c += (h(gl_FragCoord.xy) - .5) / 500.; gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  if (!berge) return { u, dome };
  const R = K.rng(77);
  // Berge am Horizont mit Schneekappen
  const N = new Bau(R);
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R() * 0.1, r = 760 + R() * 160, h = 130 + R() * 170, w = 90 + R() * 70; N.at(Math.cos(a) * r, 0, Math.sin(a) * r, R() * 6);
    N.cone(i % 2 ? '#6f8fa6' : '#7f9db0', [0, h / 2 - 10, 0], w, h, [0, 0, 0], 7, 0.04); if (h > 190) N.cone('#f3f8fb', [0, h - 10 - h * 0.13, 0], w * 0.27, h * 0.27, [0, 0, 0], 7, 0.01); }
  scene.add(new THREE.Mesh(N.geometry(), toon()));
  return { u, dome };
}
