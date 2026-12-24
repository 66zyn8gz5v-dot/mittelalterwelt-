// Baukasten: setzt viele einfache Formen zu einem einzigen farbigen Netz zusammen.
import * as THREE from 'three';
import { addCollider } from './karte.js';

export const U = {
  uTime: { value: 0 }, uBall: { value: new THREE.Vector3() }, uBallView: { value: new THREE.Vector3(0, 0, 0) },
  uCenter: { value: new THREE.Vector2() }, uMask: { value: null }, uHeight: { value: null }, uNight: { value: 0 },
  uMitte: { value: new THREE.Vector2() }, uM: { value: new THREE.Vector2(1 / 240, 0.5) }, uHBasis: { value: 0 },
};

const ramp = new THREE.DataTexture(new Uint8Array([92, 92, 96, 108, 160, 214, 246, 255]), 8, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;

// Alles zwischen Kamera und Ball wird gepunktet durchsichtig, damit der Ball immer zu sehen ist.
export function patch(mat, { vertPars = '', vert = '', see = true, fragPars = '', frag = '' } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\n' + vertPars)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
    if (frag) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fragPars).replace('#include <color_fragment>', '#include <color_fragment>\n' + frag);
    if (see) s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBallView;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float bb = dot(uBallView, uBallView);
        if (bb > .01) {
          vec3 vp = -vViewPosition; float tt = dot(vp, uBallView) / bb;
          if (tt < .93 && length(vp - uBallView * max(tt, 0.)) < .85 && dot(vp - uBallView, viewMatrix[1].xyz) > .0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 4.) > .5) discard;
        }`);
  };
  mat.customProgramCacheKey = () => vertPars + vert + see + frag;
  return mat;
}
export const toon = (o = {}, p) => patch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o }), p);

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
      gc ? this.col.push(gc.getX(i) * l, gc.getY(i) * l, gc.getZ(i) * l) : this.col.push(C.r * l, C.g * l, C.b * l);
      this.weiss && !geo.userData.laub ? this.uv.push(0.006, 0.988) : u ? this.uv.push(u.getX(i), u.getY(i)) : this.uv.push(0, 0);
    }
    return this;
  }
  box(c, p, s, r, v) { return this.add(G.box(), c, p, s, r, v); }
  cyl(c, p, r, h, rot, { n = 10, top = 1, v } = {}) { return this.add(G.cyl(n, top), c, p, [r, h, r], rot, v); }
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
  const blatt = (x, y, a, L, hell) => { g.save(); g.translate(x, y); g.rotate(a); const h = 88 + r() * 16; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.5, -L * 0.2, L * 0.42, -L * 0.75, 0, -L); g.bezierCurveTo(-L * 0.42, -L * 0.75, -L * 0.5, -L * 0.2, 0, 0); g.fillStyle = ton(h, 48, hell); g.fill(); g.clip(); g.fillStyle = ton(h - 8, 52, hell + 9); g.fillRect(0, -L, L, L); g.strokeStyle = ton(h, 45, hell - 9); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L); g.stroke(); g.restore(); };
  for (let i = 0; i < 95; i++) { const k = i / 95, a = i * 2.4, d = Math.sqrt(1 - k) * 185; blatt(256 + Math.cos(a) * d, 262 + Math.sin(a) * d, a + 1.571 + (r() - 0.5) * 1.1, 56 + r() * 18, 27 + k * 20 + r() * 5); }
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
  const kern = new THREE.IcosahedronGeometry(kr, 1), kp = kern.attributes.position; for (let i = 0; i < kp.count; i++) { v.fromBufferAttribute(kp, i); pos.push(v.x, v.y * flach, v.z); v.normalize(); nor.push(v.x, v.y, v.z); const h = 0.5 + v.y * 0.1; col.push(0.13 * h, 0.30 * h, 0.09 * h); uv.push(0.006, 0.988); }
  for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.9, a = i * 2.39996 + r() * 0.4, k = Math.sqrt(Math.max(0, 1 - y * y)); N.set(Math.cos(a) * k, y, Math.sin(a) * k); A.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(N).normalize(); Bv.crossVectors(N, A); const s = gross * (0.85 + r() * 0.4), o = 0.84 + r() * 0.16, l = (0.74 + 0.3 * (y * 0.5 + 0.5)) * (0.9 + r() * 0.25), kipp = (r() - 0.5) * 0.7;
    const P = (x, z) => { v.copy(N).multiplyScalar(o + x * kipp * s * 0.5 - (x * x + z * z) * s * 0.10).addScaledVector(A, x * s).addScaledVector(Bv, z * s); pos.push(v.x, v.y * flach, v.z); v.copy(N).addScaledVector(A, x * 0.3).addScaledVector(Bv, z * 0.3).normalize(); nor.push(v.x, v.y, v.z); col.push(l, l, l * 0.95); uv.push(0.25 + x * 0.235, 0.488 + z * 0.47); };
    P(-1, -1); P(1, -1); P(1, 1); P(-1, -1); P(1, 1); P(-1, 1); }
  const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); g.userData.laub = true; return g;
}
export const efeuBlatt = (() => { const g = new THREE.PlaneGeometry(1, 1, 1, 3).toNonIndexed(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 0.52 + u.getX(i) * 0.46); g.userData.laub = true; return g; })();
