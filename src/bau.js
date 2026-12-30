// Baukasten: setzt viele einfache Formen zu einem einzigen farbigen Netz zusammen.
import * as THREE from 'three';
import { addCollider } from './karte.js';
import { DEKO } from './muster.js';

// Matter Gesamtton fuer alles: etwas weniger Saettigung, sattere Tiefen
THREE.ShaderChunk.colorspace_fragment = `{ vec3 k = max(gl_FragColor.rgb, 0.); float l = dot(k, vec3(.2126, .7152, .0722)); k = mix(vec3(l), k, .84); vec3 q = min(k, 1.); k = mix(k, q * q * (3. - 2. * q), .22) * .93; gl_FragColor.rgb = k * vec3(1.02, 1., .965); }
` + THREE.ShaderChunk.colorspace_fragment;

export const U = {
  uTime: { value: 0 }, uBall: { value: new THREE.Vector3() }, uBallView: { value: new THREE.Vector3(0, 0, 0) },
  uCenter: { value: new THREE.Vector2() }, uMask: { value: null }, uHeight: { value: null }, uNight: { value: 0 },
  uMitte: { value: new THREE.Vector2() }, uM: { value: new THREE.Vector2(1 / 240, 0.5) }, uHBasis: { value: 0 },
  uHimO: { value: new THREE.Color('#2a6fb0') }, uHimU: { value: new THREE.Color('#bcd2da') }, uSonR: { value: new THREE.Vector3(0.5, 0.7, 0.4) }, uSonF: { value: new THREE.Color('#fff') }, // Himmel und Sonne fuer Spiegelungen
};

const ramp = new THREE.DataTexture(new Uint8Array([92, 92, 96, 108, 160, 214, 246, 255]), 8, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;

// Unter Wasser: tanzende Lichtnetze auf allem, was nach oben zeigt. Gilt fuer Materialien, die gebaut werden, solange an steht
export const unterWasser = { an: false };
const NETZ = `{ vec2 p = mod(vKw.xz * .55 + vKw.y * vec2(.21, .13), 6.28318) - 250., i = p; float c = 1., te = uTime * .55; for (int n = 0; n < 3; n++) { float t = te * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + t) / .005), p.y / (cos(i.y + t) / .005))); } c = pow(abs(1.17 - pow(c / 3., 1.4)), 8.); vec3 wn = inverseTransformDirection(normal, viewMatrix); outgoingLight += diffuseColor.rgb * vec3(.75, 1., .95) * min(c, 1.4) * .85 * smoothstep(-.1, .8, wn.y); }
`;
// Das Zufallsmuster steckt fertig in einer kleinen Tabelle: je Feld die vier Eckwerte. Ein Nachschlagen statt vier Berechnungen, das Bild bleibt gleich
const RAU = (() => { const n = 256, f = v => v - Math.floor(v), h = (x, y) => { let a = f((x & 255) * 123.34), b = f((y & 255) * 456.21); const d = a * (a + 45.32) + b * (b + 45.32); a += d; b += d; return f(a * b); }, W = new Float32Array(n * n), D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) W[y * n + x] = h(x, y) * 255; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, x1 = (x + 1) & 255, y1 = (y + 1) & 255; D[i] = W[y * n + x]; D[i + 1] = W[y * n + x1]; D[i + 2] = W[y1 * n + x]; D[i + 3] = W[y1 * n + x1]; } const t = new THREE.DataTexture(D, n, n); t.needsUpdate = true; return { value: t }; })();
const VN = /float vn\(vec2 p\)\{[^}]*\}/, VNT = 'uniform sampler2D uRau; float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.-2.*f); vec4 q = texelFetch(uRau, ivec2(i) & 255, 0); vec2 m = mix(q.xz, q.yw, f.x); return mix(m.x, m.y, f.y); }';
const schnell = q => /[?&]rau=0/.test(location.search) ? q : q.replace(VN, VNT);
// Alles zwischen Kamera und Ball wird gepunktet durchsichtig, damit der Ball immer zu sehen ist.
export function patch(mat, { vertPars = '', vert = '', see = true, fragPars = '', frag = '' } = {}) {
  const nass = unterWasser.an && mat.isMeshToonMaterial;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uRau: RAU });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\n' + vertPars)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
    if (frag) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fragPars).replace('#include <color_fragment>', '#include <color_fragment>\n' + frag);
    if (nass) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKw;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 kw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nkw = instanceMatrix * kw;\n#endif\nvKw = (modelMatrix * kw).xyz; }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKw;' + (/uniform float[^;]*uTime/.test(fragPars) && frag ? '' : '\nuniform float uTime;')).replace('#include <opaque_fragment>', NETZ + '#include <opaque_fragment>'); }
    if (see) s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBallView;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float bb = dot(uBallView, uBallView);
        if (bb > .01) {
          vec3 vp = -vViewPosition; float tt = dot(vp, uBallView) / bb;
          if (tt < .93 && length(vp - uBallView * max(tt, 0.)) < .85 && dot(vp - uBallView, viewMatrix[1].xyz) > .0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 4.) > .5) discard;
        }`);
    s.vertexShader = schnell(s.vertexShader); s.fragmentShader = schnell(s.fragmentShader);
  };
  mat.customProgramCacheKey = () => vertPars + vert + see + frag + nass;
  if (see) DOPPEL.set(mat, () => { const war = unterWasser.an; unterWasser.an = nass; const z = patch(mat.clone(), { vertPars, vert, see: false, fragPars, frag }); unterWasser.an = war; if (mat.emissive) z.emissive = mat.emissive; z.color = mat.color; return z; });
  return mat;
}
// Zwilling ohne Durchsicht-Pruefung: damit kann die Grafikeinheit Verdecktes frueh weglassen
const DOPPEL = new WeakMap(), ZWILLING = new WeakMap();
export function ohneSicht(mat) { if (mat.alphaTest || mat.transparent) return null; if (!ZWILLING.has(mat)) ZWILLING.set(mat, DOPPEL.get(mat)?.() || null); return ZWILLING.get(mat); }
export const toon = (o = {}, p = o.map ? undefined : DEKO) => patch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o }), p);

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const C = new THREE.Color();
const cache = {};
const unit = (k, f) => cache[k] ||= (g => g.index ? g.toNonIndexed() : g)(f());
const G = {
  box: () => unit('box', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (n, t) => unit(`cyl${n}_${t}`, () => new THREE.CylinderGeometry(t, 1, 1, n)),
  cone: n => unit('cone' + n, () => new THREE.ConeGeometry(1, 1, n)),
  ball: d => unit('ball' + d, () => { const g = new THREE.SphereGeometry(1, d * 6, d * 4); return g; }),
};

export class Bau {
  constructor(rand = Math.random) { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.rand = rand; this.base = new THREE.Matrix4(); this.yaw = 0; this.o = [0, 0, 0]; }
  at(x, y, z, yaw = 0) { this.o = [x, y, z]; this.yaw = yaw; this.base.makeRotationY(yaw).setPosition(x, y, z); return this; }
  add(geo, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0], vary = 0.06) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)).premultiply(this.base);
    const N = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, gc = g.attributes.color;
    C.set(color); const l = 1 + (this.rand() - 0.5) * 2 * vary;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(v.x, v.y, v.z);
      gc ? (geo.userData.ton ? this.col.push(gc.getX(i) * l * C.r, gc.getY(i) * l * C.g, gc.getZ(i) * l * C.b) : this.col.push(gc.getX(i) * l, gc.getY(i) * l, gc.getZ(i) * l)) : this.col.push(C.r * l, C.g * l, C.b * l);
      this.weiss && !geo.userData.laub ? this.uv.push(0.006, 0.988) : u ? this.uv.push(u.getX(i), u.getY(i)) : this.uv.push(0, 0);
    }
    return this;
  }
  // Holzkoordinaten: u laeuft entlang der laengsten Kante, Stirnseiten liegen bei v < -5
  maser(von, art, s, n) { if (this.weiss) return; const m = this.s || 1, u = this.uv, k = 16 + (this.nr = ((this.nr || 0) * 7 + 5) % 97) * 1.31, q = this.nr * 0.77;
    if (art === 'box') { const L = s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2, A = [[2, 1], [0, 2], [0, 1]]; for (let i = von; i < u.length / 2; i++) { const [a, b] = A[Math.floor((i - von) / 12)], x = u[i * 2] * s[a] * m, y = u[i * 2 + 1] * s[b] * m; if (a === L) { u[i * 2] = x + k; u[i * 2 + 1] = y + q; } else if (b === L) { u[i * 2] = y + k; u[i * 2 + 1] = x + q; } else { u[i * 2] = 20 + x - s[a] * m / 2; u[i * 2 + 1] = -20 + y - s[b] * m / 2; } } }
    else for (let i = von; i < u.length / 2; i++) { const x = u[i * 2], y = u[i * 2 + 1]; if (i - von < n * 6) { u[i * 2] = y * s[1] * m + k; u[i * 2 + 1] = x * 6.283 * s[0] * m + q; } else { u[i * 2] = 20 + (x - 0.5) * 2 * s[0] * m; u[i * 2 + 1] = -20 + (y - 0.5) * 2 * s[0] * m; } } }
  box(c, p, s, r, v) { const a = this.uv.length / 2; this.add(G.box(), c, p, s, r, v); this.maser(a, 'box', s); return this; }
  cyl(c, p, r, h, rot, { n = 10, top = 1, v } = {}) { const a = this.uv.length / 2; this.add(G.cyl(n, top), c, p, [r, h, r], rot, v); this.maser(a, 'cyl', [r, h], n); return this; }
  cone(c, p, r, h, rot, n = 10, v) { return this.add(G.cone(n), c, p, [r, h, r], rot, v); }
  ball(c, p, s, rot, d = 2, v) { return this.add(G.ball(d), c, p, Array.isArray(s) ? s : [s, s, s], rot, v); }
  world(x, z) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.o[0] + x * c + z * s, this.o[2] - x * s + z * c]; }
  solidBox(x, z, hx, hz, y0, y1, yaw = 0) {
    const [wx, wz] = this.world(x, z), a = this.yaw + yaw;
    addCollider({ x: wx, z: wz, hx, hz, c: Math.cos(a), s: Math.sin(a), y0: this.o[1] + y0, y1: this.o[1] + y1 }); return this;
  }
  solidCyl(x, z, r, y0, y1) { const [wx, wz] = this.world(x, z); addCollider({ x: wx, z: wz, r, y0: this.o[1] + y0, y1: this.o[1] + y1 }); return this; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}

// ---------- Laub: gemalte Blaetterbueschel (links) und Efeuranken (rechts) ----------
let laubTex;
export function laubBild() {
  if (laubTex) return laubTex;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const ton = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
  const blatt = (x, y, a, L, hell) => { g.save(); g.translate(x, y); g.rotate(a); const h = 82 + r() * 26; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.5, -L * 0.2, L * 0.42, -L * 0.75, 0, -L); g.bezierCurveTo(-L * 0.42, -L * 0.75, -L * 0.5, -L * 0.2, 0, 0); g.fillStyle = ton(h, 48, hell); g.fill(); g.clip(); g.fillStyle = ton(h - 8, 52, hell + 9); g.fillRect(0, -L, L, L); g.strokeStyle = ton(h, 45, hell - 9); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L); g.stroke(); g.restore(); };
  g.strokeStyle = '#4c3a22'; for (let i = 0; i < 13; i++) { const a = i * 0.483 + r() * 0.3; g.lineWidth = 4; g.beginPath(); g.moveTo(256, 256); g.quadraticCurveTo(256 + Math.cos(a) * 110, 256 + Math.sin(a) * 110 + 14, 256 + Math.cos(a + 0.2) * 205, 256 + Math.sin(a + 0.2) * 205); g.stroke(); } for (let i = 0; i < 230; i++) { const k = i / 230, a = i * 2.4 + r(), d = Math.pow(1 - k, 0.55) * (165 + r() * 52); blatt(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, a + 1.571 + (r() - 0.5) * 1.9, 27 + r() * 17, 20 + k * 19 + r() * 11); }
  const efeu = (x, y, R, a, hell) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * 6.283, w = R * (0.62 + 0.38 * Math.pow(Math.abs(Math.cos(t * 2.5)), 1.4)) * (Math.abs(t - 3.1416) < 0.5 ? 0.62 : 1); g.lineTo(Math.sin(t) * w, -Math.cos(t) * w); } g.fillStyle = ton(105 + r() * 14, 42, hell); g.fill(); g.strokeStyle = ton(82, 45, hell + 20); g.lineWidth = 2; for (const b of [0, 1.25, -1.25]) { g.beginPath(); g.moveTo(0, R * 0.4); g.lineTo(Math.sin(b) * R * 0.72, -Math.cos(b) * R * 0.72); g.stroke(); } g.restore(); };
  g.strokeStyle = '#6b5232'; g.lineWidth = 6; g.beginPath(); g.moveTo(768, 6); g.bezierCurveTo(700, 170, 840, 320, 768, 500); g.stroke();
  for (let i = 0; i < 34; i++) { const t = i / 34, y = 42 + t * 420, w = 150 * (1 - t * 0.55); efeu(768 + (i % 2 ? 1 : -1) * r() * w, y, 40 + r() * 13 - t * 9, Math.PI + (r() - 0.5) * 1.3, 24 + r() * 17); }
  g.fillStyle = '#fff'; g.fillRect(0, 0, 12, 12);
  const im = g.getImageData(0, 0, 1024, 512), p = im.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = 78; p[i + 1] = 124; p[i + 2] = 52; }
  const o = new Uint8Array(p.length); for (let y = 0; y < 512; y++) o.set(p.subarray(y * 4096, y * 4096 + 4096), (511 - y) * 4096);
  const m = laubTex = new THREE.DataTexture(o, 1024, 512); m.colorSpace = THREE.SRGBColorSpace; m.generateMipmaps = true; m.minFilter = THREE.LinearMipmapLinearFilter; m.magFilter = THREE.LinearFilter; m.anisotropy = 4; m.needsUpdate = true; return m;
}
// Kugel aus Blaetterbuescheln um einen dunklen Kern. n = Zahl der Bueschel
export function laubKugel(n, seed = 1, { gross = 0.62, flach = 0.85, kern: kr = 0.8 } = {}) {
  const pos = [], nor = [], col = [], uv = []; let q = seed * 7919 + 13; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const N = new THREE.Vector3(), A = new THREE.Vector3(), Bv = new THREE.Vector3(), v = new THREE.Vector3();
  const kern = new THREE.IcosahedronGeometry(kr * 0.74, 1), kp = kern.attributes.position; for (let i = 0; i < kp.count; i++) { v.fromBufferAttribute(kp, i); pos.push(v.x, v.y * flach, v.z); v.normalize(); nor.push(v.x, v.y, v.z); const h = 0.5 + v.y * 0.1; col.push(0.13 * h, 0.30 * h, 0.09 * h); uv.push(0.002, 0.995); }
  // Buckel und Luecken: kein Strauch ist rund
  const buckel = [...Array(7)].map(() => { const a = r() * 6.283, y = r() * 1.3 - 0.35, k = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * k, y, Math.sin(a) * k, 0.16 + r() * 0.3]; }), form = v => { let o = 0.72; for (const b of buckel) o += b[3] * Math.pow(Math.max(0, v.x * b[0] + v.y * b[1] + v.z * b[2]), 5); return Math.min(1.22, o); }; n = Math.round(n * 2.3); gross *= 0.68;
  for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.9, a = i * 2.39996 + r() * 0.4, k = Math.sqrt(Math.max(0, 1 - y * y)); N.set(Math.cos(a) * k, y, Math.sin(a) * k); A.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(N).normalize(); Bv.crossVectors(N, A); const s = gross * (0.85 + r() * 0.4), o = form(N) * (0.8 + r() * 0.24), l = (0.52 + 0.56 * (y * 0.5 + 0.5)) * (0.74 + o * 0.28) * (0.82 + r() * 0.38), kipp = (r() - 0.5) * 1.7;
    const P = (x, z) => { v.copy(N).multiplyScalar(o + x * kipp * s * 0.5 - (x * x + z * z) * s * 0.10).addScaledVector(A, x * s).addScaledVector(Bv, z * s); pos.push(v.x, v.y * flach, v.z); v.copy(N).addScaledVector(A, x * 0.3).addScaledVector(Bv, z * 0.3).normalize(); nor.push(v.x, v.y, v.z); col.push(l, l, l * 0.95); uv.push(0.25 + x * 0.235, 0.488 + z * 0.47); };
    P(-1, -1); P(1, -1); P(1, 1); P(-1, -1); P(1, 1); P(-1, 1); }
  const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); g.userData.laub = true; return g;
}
export const efeuBlatt = (() => { const g = new THREE.PlaneGeometry(1, 1, 1, 3).toNonIndexed(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 0.52 + u.getX(i) * 0.46); g.userData.laub = true; return g; })();
