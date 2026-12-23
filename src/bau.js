// Baukasten: setzt viele einfache Formen zu einem einzigen farbigen Netz zusammen.
import * as THREE from 'three';
import { addCollider } from './karte.js';

export const U = {
  uTime: { value: 0 }, uBall: { value: new THREE.Vector3() }, uBallView: { value: new THREE.Vector3(0, 0, 0) },
  uCenter: { value: new THREE.Vector2() }, uMask: { value: null }, uHeight: { value: null }, uNight: { value: 0 },
};

const ramp = new THREE.DataTexture(new Uint8Array([105, 105, 175, 235, 255]), 5, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

// Alles zwischen Kamera und Ball wird gepunktet durchsichtig, damit der Ball immer zu sehen ist.
export function patch(mat, { vertPars = '', vert = '', see = true } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\n' + vertPars)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
    if (see) s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBallView;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float bb = dot(uBallView, uBallView);
        if (bb > .01) {
          vec3 vp = -vViewPosition; float tt = dot(vp, uBallView) / bb;
          if (tt < .93 && length(vp - uBallView * max(tt, 0.)) < .85 && dot(vp - uBallView, viewMatrix[1].xyz) > .0 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 4.) > .5) discard;
        }`);
  };
  mat.customProgramCacheKey = () => vertPars + vert + see;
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
      u ? this.uv.push(u.getX(i), u.getY(i)) : this.uv.push(0, 0);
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
