// Landschaft rund um Neuschwanstein: Gelaende in vier Feinheitsstufen, Wald, Unterholz und Wasser
import * as THREE from 'three';
import * as K from './karte.js';
import * as N from '../natur.js';
import { U, toon } from '../bau.js';
const { lerp, smooth, clamp, RES, SIZE, HALF } = K, F = K.fenster, n1 = RES + 1;
const gitterIndex = n => { const I = new Uint32Array((n - 1) * (n - 1) * 6); let k = 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], k); k += 6; } return new THREE.BufferAttribute(I, 1); };
function netz(n) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setIndex(gitterIndex(n)); return g; }
const C0 = new THREE.Color(), WALD = new THREE.Color('#29502c'), WIESE = new THREE.Color('#79a83c'), FELS = new THREE.Color('#a39d92'), BUSCH = new THREE.Color('#5f9136'), ORT = new THREE.Color('#86a552'), ALM = new THREE.Color('#7f9a52'), UFER = new THREE.Color('#8f8a62'), WEG = new THREE.Color('#b79460');
function farbe(x, z, y, ny, weg) { const a = K.art(x, z); C0.copy(a === 1 ? WALD : a === 2 ? FELS : a === 3 ? BUSCH : a === 4 ? UFER : a === 5 ? ORT : WIESE); if (y > 1500) C0.lerp(ALM, smooth(1500, 1850, y)); if (y > 1900) C0.lerp(FELS, smooth(1900, 2300, y) * 0.8); C0.lerp(FELS, smooth(0.40, 0.55, 1 - ny)); if (weg < 0.5) C0.lerp(WEG, 0.8); const v = 0.93 + K.noise(x * 0.02, z * 0.02) * 0.14; return C0.multiplyScalar(v); }
const loecher = []; // jede grobe Stufe laesst innen Platz fuer die feinere
function fernMaterial(loch) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.loch = loch; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 loch;' + N.NOISE).replace('#include <color_fragment>', '#include <color_fragment>\nif (max(abs(vW.x - loch.x), abs(vW.z - loch.y)) < loch.z) discard; float fl = vn(vW.xz * .06) * .6 + vn(vW.xz * .23) * .4; diffuseColor.rgb *= .84 + .32 * fl;'); };
  m.customProgramCacheKey = () => 'alpenfern'; return m;
}
class Stufe { // wanderndes grobes Gelaendenetz
  constructor(scene, zelle, n, hoehe, wege) { Object.assign(this, { c: zelle, n, hoehe, wege, loch: { value: new THREE.Vector3() }, i0: 0, j0: 0, da: false, neu: null }); this.H = new Float32Array((n + 2) * (n + 2)); this.W = new Float32Array((n + 2) * (n + 2)); this.g = netz(n); const m = new THREE.Mesh(this.g, fernMaterial(this.loch)); m.frustumCulled = false; m.receiveShadow = false; scene.add(m); this.half = (n - 1) / 2 * zelle; }
  bauen(x, z, ms) {
    const { c, n } = this, ci = Math.round(x / c), cj = Math.round(z / c);
    if (!this.neu) { if (this.da && Math.max(Math.abs(ci - this.i0), Math.abs(cj - this.j0)) < n * 0.09) return false; this.neu = { i0: ci, j0: cj, j: 0 }; } if (!ms) this.neu = { i0: ci, j0: cj, j: 0 };
    const q = this.neu, t0 = performance.now(), w = n + 2, h2 = (n - 1) / 2;
    for (; q.j < w; q.j++) { if (ms && performance.now() - t0 > ms) return false; const zz = (q.j0 + q.j - 1 - h2) * c; for (let i = 0; i < w; i++) { const k = q.j * w + i; this.H[k] = this.hoehe((q.i0 + i - 1 - h2) * c, zz); this.W[k] = this.wege ? K.info.weg : 99; } }
    const P = this.g.attributes.position, Q = this.g.attributes.normal, A = this.g.attributes.color, H = this.H;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, a = (j + 1) * w + i + 1, x1 = (q.i0 + i - h2) * c, z1 = (q.j0 + j - h2) * c, nx = (H[a - 1] - H[a + 1]) / (2 * c), nz = (H[a - w] - H[a + w]) / (2 * c), l = 1 / Math.hypot(nx, 1, nz); P.setXYZ(k, x1, H[a], z1); Q.setXYZ(k, nx * l, l, nz * l); const f = farbe(x1, z1, H[a], l, this.W[a]); A.setXYZ(k, f.r, f.g, f.b); }
    P.needsUpdate = Q.needsUpdate = A.needsUpdate = true; this.i0 = q.i0; this.j0 = q.j0; this.mx = q.i0 * c; this.mz = q.j0 * c; this.da = true; this.neu = null; return true;
  }
}
export function gelaende(scene) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n1 * n1 * 3), Q = new Float32Array(n1 * n1 * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setIndex(gitterIndex(n1));
  const m = new THREE.Mesh(g, N.groundMaterial(false)); m.receiveShadow = true; m.frustumCulled = false; m.name = 'boden'; scene.add(m);
  const maske = new THREE.DataTexture(F.mask, n1, n1); maske.magFilter = maske.minFilter = THREE.LinearFilter; const half = new Uint16Array(n1 * n1), ht = new THREE.DataTexture(half, n1, n1, THREE.RedFormat, THREE.HalfFloatType); ht.magFilter = ht.minFilter = THREE.LinearFilter;
  // Moos im Tal, heller Kalkfels in der Hoehe: Werte fuer Boden- und Grasfarben kommen aus der Maske
  const uebernehmen = () => { const H = F.heights, c = K.ZELLE, mx = F.i0 * c, mz = F.j0 * c, basis = H[(RES / 2) * n1 + RES / 2];
    for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const k = j * n1 + i, l = i ? k - 1 : k, r = i < RES ? k + 1 : k, o = j ? k - n1 : k, u = j < RES ? k + n1 : k, nx = (H[l] - H[r]) / (2 * c), nz = (H[o] - H[u]) / (2 * c), q = 1 / Math.hypot(nx, 1, nz); P[k * 3] = mx + i * c - HALF; P[k * 3 + 1] = H[k]; P[k * 3 + 2] = mz + j * c - HALF; Q[k * 3] = nx * q; Q[k * 3 + 1] = q; Q[k * 3 + 2] = nz * q; half[k] = THREE.DataUtils.toHalfFloat(clamp(H[k] - basis, -60000, 60000)); }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = maske.needsUpdate = ht.needsUpdate = true; U.uMitte.value.set(mx, mz); U.uHBasis.value = basis; s1.loch.value.set(mx, mz, HALF - 4.2); };
  const s1 = Object.assign(new Stufe(scene, 3.75, 256, K.roh, true), { fein: { value: new THREE.Vector3() } }), s2 = new Stufe(scene, 16, 224, K.grob), s3 = new Stufe(scene, 150, 250, K.grob);
  // Strassen und Wege bleiben auch jenseits des feinen Gelaendes sichtbar
  { const P2 = [], C2 = []; for (const w of K.WEGE) { if (w.art < 1.8) continue; const f = new THREE.Color(w.art > 2.9 ? '#c9b48e' : '#b99b6c'), b = w.b * 1.15; for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L * b, nz = (bx - ax) / L * b, y = (x, z, h) => Math.max(K.grob(x, z), h) + 1.1, ya = y(ax, az, w.h[i - 1]), yb = y(bx, bz, w.h[i]), q = [[ax + nx, ya, az + nz], [ax - nx, ya, az - nz], [bx - nx, yb, bz - nz], [bx + nx, yb, bz + nz]]; for (const k of [0, 2, 1, 0, 3, 2]) { P2.push(...q[k]); C2.push(f.r, f.g, f.b); } } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(C2, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(P2.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const m2 = fernMaterial(s1.fein); m2.side = THREE.DoubleSide; m2.polygonOffset = true; m2.polygonOffsetFactor = m2.polygonOffsetUnits = -4; const n2 = new THREE.Mesh(g2, m2); n2.name = 'strassen'; n2.frustumCulled = false; scene.add(n2); }
  const aktiv = () => { U.uMask.value = maske; U.uHeight.value = ht; U.uM.value.set(RES / (SIZE * n1), 0.5); if (F.da) uebernehmen(); };
  const ringe = () => { s1.fein.value.set(s1.mx, s1.mz, HALF - 6); s2.loch.value.set(s1.mx, s1.mz, s1.half - 20); s3.loch.value.set(s2.mx, s2.mz, s2.half - 170); };
  return { aktiv, update(x, z, sofort) { if (sofort) { K.fensterBauen(x, z, 0); uebernehmen(); s1.bauen(x, z, 0); s2.bauen(x, z, 0); if (!s3.da) s3.bauen(0, 0, 0); ringe(); return; }
    if (K.fensterBauen(x, z, 2.5)) uebernehmen(); else if (s1.bauen(x, z, 2)) ringe(); else if (s2.bauen(x, z, 1.5)) ringe(); } };
}

// ---------- Wald ----------
const TZ = 64, tkey = (i, j) => (i + 500) * 1000 + j + 500;
const h2 = (x, y, s) => { let a = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); a = Math.imul(a ^ (a >>> 13), 1274126177); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
export function wald(scene, mobile, renderer, belegt) {
  const teile = {}; N.forest(scene, mobile, (_, geo, mat, list, o) => { teile[o.name] = { geo, mat, ...o }; });
  const ARTEN = [{ n: 'tanne0', f: 'tanneFern0', r: 1.25, h: 40, b: 14 }, { n: 'tanne1', f: 'tanneFern1', r: 1.05, h: 34, b: 13 }, { n: 'tanne2', f: 'tanneFern2', r: 1.45, h: 47, b: 15 }, { n: 'laub0', f: 'laubFern0', r: 0.95, h: 17.5, b: 17 }, { n: 'laub1', f: 'laubFern1', r: 0.95, h: 24.5, b: 13 }];
  // --- alle Baeume der Gegend stehen fest, gezeichnet wird je nach Entfernung ---
  const baeume = new Map(), fern = new Map(), FK = 640, S = 11.5, G = K.NAH.R - 40; let zahl = 0;
  const dazu = (x, y, z, s, a, v, tal) => { const k = tkey(Math.floor(x / FK), Math.floor(z / FK)); let l = fern.get(k); if (!l) fern.set(k, l = []); l.push(x, y, z, s, a, v); if (tal) { const q = tkey(Math.floor(x / TZ), Math.floor(z / TZ)), t = { x, y, z, s, a, v, ry: v * 40 }, m = baeume.get(q); m ? m.push(t) : baeume.set(q, [t]); } zahl++; };
  for (let gi = Math.floor(-G / S); gi < G / S; gi++) for (let gj = Math.floor(-G / S); gj < G / S; gj++) {
    const x = (gi + 0.1 + h2(gi, gj, 1) * 0.8) * S, z = (gj + 0.1 + h2(gi, gj, 2) * 0.8) * S, b = K.art(x, z), w = h2(gi, gj, 3), v = h2(gi, gj, 4); if (b === 4 || b === 1 && w > 0.93 || b === 3 && w > 0.03 || b === 0 && w > 0.005 || b === 5 && w > 0.035 || b === 2 && w > 0.12) continue;
    if (K.wegAbstand(x, z) < 1.8 || K.bachAbstand(x, z) < 2.5 || belegt(x, z)) continue; const y = K.roh(x, z), nb = K.burgNaehe(x, z); if (K.info.see < 5 || nb < 14 || nb < 60 && w > 0.25 + nb * 0.007) continue;
    const hoch = smooth(180, 520, y), laub = b === 1 ? K.noise(x * 0.012 + 60, z * 0.012 + 9) * 0.75 * (1 - hoch) : b === 5 || b === 3 || b === 0 ? 0.75 * (1 - hoch) : 0.1; let a, s = 0.85 + h2(gi, gj, 5) * 0.55;
    if (h2(gi, gj, 6) < laub) { a = v < 0.5 ? 3 : 4; s *= 1.75; } else { a = Math.floor(v * 3); s *= 1.32 * (1 - 0.35 * smooth(1100, 1900, y)); if (y > 1950 && w > 0.3) continue; }
    if (!K.sichtFrei(x, z, y + ARTEN[a].h * s)) continue;
    dazu(x, y - 0.2, z, s * lerp(0.5, 1, smooth(14, 130, nb)), a, h2(gi, gj, 7), true);
  }
  const G2 = mobile ? 4200 : 7000, S2 = 27; for (let gi = -Math.ceil(G2 / S2); gi < G2 / S2; gi++) for (let gj = -Math.ceil(G2 / S2); gj < G2 / S2; gj++) { const x = (gi + h2(gi, gj, 11)) * S2, z = (gj + h2(gi, gj, 12)) * S2; if (Math.max(Math.abs(x), Math.abs(z)) < G) continue; const b = K.art(x, z); if (b !== 1 && h2(gi, gj, 13) > 0.02) continue; const y = K.grund(x, z); if (y > 2000 || b === 4) continue; dazu(x, y - 2, z, 1.55 + h2(gi, gj, 14) * 0.6, Math.floor(h2(gi, gj, 15) * 3), h2(gi, gj, 16), false); }
  // --- Bilder der Baeume fuer die Ferne ---
  const W = 256, Hh = 512, rt = new THREE.WebGLRenderTarget(W * 5, Hh, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }), sz = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200), alt = renderer.getClearColor(new THREE.Color()), altA = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(rt); renderer.setClearColor('#2f6234', 0); rt.scissorTest = true; const ar = renderer.autoClear; renderer.autoClear = false; rt.scissor.set(0, 0, W * 5, Hh); rt.viewport.set(0, 0, W * 5, Hh); renderer.setRenderTarget(rt); renderer.clear();
  ARTEN.forEach((a, i) => { const m = new THREE.Mesh(teile[a.n].geo, new THREE.MeshBasicMaterial({ map: teile[a.n].mat.map, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide })); sz.add(m); cam.left = -a.b / 2; cam.right = a.b / 2; cam.bottom = 0; cam.top = a.h * 1.02; cam.position.set(0, 0, 90); cam.updateProjectionMatrix(); rt.viewport.set(i * W, 0, W, Hh); rt.scissor.set(i * W, 0, W, Hh); renderer.setRenderTarget(rt); renderer.render(sz, cam); sz.remove(m); m.material.dispose(); });
  renderer.setRenderTarget(null); renderer.setClearColor(alt, altA); renderer.autoClear = ar; renderer.shadowMap.enabled = sh;
  const NAHE = mobile ? 30 : 50, MITTE = mobile ? 120 : 230, kamera = { value: new THREE.Vector2() }, q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const fm = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: rt.texture, alphaTest: 0.36 });
  fm.onBeforeCompile = s => { s.uniforms.auge = kamera; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aO; attribute vec2 aA; uniform vec2 auge; varying float vL, vH; const vec2 GR[5] = vec2[5](${ARTEN.map(a => `vec2(${a.b.toFixed(1)}, ${(a.h * 1.02).toFixed(2)})`).join()});`)
    .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((aA.x + .5 + (uv.x - .5) * (aA.y > .5 ? -.98 : .98)) / 5., uv.y);')
    .replace('#include <beginnormal_vertex>', 'vec2 zu = normalize(cameraPosition.xz - aO.xz); vec3 objectNormal = normalize(vec3(zu.x * .55 + zu.y * position.x * .9, .75, zu.y * .55 - zu.x * position.x * .9));')
    .replace('#include <begin_vertex>', `float weit = distance(aO.xz, auge); vec2 gr = GR[int(aA.x + .5)] * aO.w; vec3 transformed = aO.xyz + vec3(zu.y * position.x * gr.x, position.y * gr.y, -zu.x * position.x * gr.x) * step(${(MITTE - 4).toFixed(1)}, weit); vL = .86 + fract(aA.y * 7.) * .3; vH = position.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL, vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vL * mix(.62, 1.18, vH) * vec3(.94, .92, 1.02);').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  for (const l of fern.values()) { const n = l.length / 6, g = new THREE.InstancedBufferGeometry(), o = new Float32Array(n * 4), a = new Float32Array(n * 2), box = new THREE.Box3(), v = new THREE.Vector3(); g.index = q.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, q.attributes[k]); for (let i = 0; i < n; i++) { o.set(l.slice(i * 6, i * 6 + 4), i * 4); a[i * 2] = l[i * 6 + 4]; a[i * 2 + 1] = l[i * 6 + 5]; box.expandByPoint(v.set(o[i * 4], o[i * 4 + 1] + 25, o[i * 4 + 2])); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 2)); g.instanceCount = n; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 60; { const m = new THREE.Mesh(g, fm); m.name = 'fernwald'; scene.add(m); } }
  fern.clear();

  // --- nahe und mittlere Baeume werden beim Rollen nachgefuellt ---
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), Fb = new THREE.Color();
  const vorrat = (t, max, schatten) => { const im = new THREE.InstancedMesh(t.geo, t.mat, max); im.setColorAt(0, Fb.set('#fff')); im.frustumCulled = false; im.castShadow = schatten; im.receiveShadow = true; if (t.tief) im.customDepthMaterial = t.tief; im.count = 0; im.name = t.name || 'baum'; scene.add(im); return im; };
  const setz = (im, x, y, z, s, ry, v, tint = 0.12, sy = 1, ton = 1) => { if (im.count >= im.instanceMatrix.count) return; const i = im.count++; im.setMatrixAt(i, M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), Sc.set(s, s * sy, s))); const f = (1 + (v - 0.5) * 2 * tint) * ton; im.setColorAt(i, Fb.setRGB(f * (ton < 1 ? 0.96 : 1), f * (ton < 1 ? 0.94 : 1), f)); };
  const fertig = im => { im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; im.visible = im.count > 0; };
  const nahM = ARTEN.map(a => vorrat(teile[a.n], 220, true)), mitM = ARTEN.map(a => vorrat(teile[a.f], mobile ? 500 : 1300, false));
  // Unterholz: feste Plaetze im Raster, je Art eigene Dichte und Bedingung
  const f = mobile ? 0.55 : 1, imWald = (x, z) => K.art(x, z) === 1 && K.wegAbstand(x, z) > 0.8 && K.bachAbstand(x, z) > 1.2, flach = (x, z) => Math.abs(K.height(x + 1, z) - K.height(x - 1, z)) < 1 && Math.abs(K.height(x, z + 1) - K.height(x, z - 1)) < 1, offen = (x, z) => K.grassAt(x, z) > 0.2 && K.art(x, z) !== 1 && flach(x, z);
  const UNTER = [['farn', 0.040, imWald, 0.6, 0.9], ['fliegenpilz', 0.006, imWald, 0.7, 1.5, 'pilz'], ['pilz', 0.010, imWald, 0.6, 1.1], ['fels', 0.010, (x, z) => { const b = K.bachAbstand(x, z); return K.wegAbstand(x, z) > 3.2 && (K.art(x, z) !== 0 || b < 6) && b > 0.3 && K.art(x, z) !== 5; }, 0.25, -2.6, 'fels'], ['kiesel', 0.045, (x, z) => K.wegAbstand(x, z) < 1.4 || Math.abs(K.bachAbstand(x, z)) < 1.6, 0.03, 0.09], ['zapfen', 0.024, imWald, 0.7, 0.7], ['zweig', 0.02, imWald, 0.5, 1], ['stamm', 0.0009, (x, z) => K.art(x, z) === 1 && K.wegAbstand(x, z) > 5 && K.bachAbstand(x, z) > 5, 1, 0, 'stamm'], ['stumpf', 0.0016, (x, z) => K.art(x, z) === 1 && K.wegAbstand(x, z) > 2.5 && K.bachAbstand(x, z) > 2, 0.7, 0.8, 'stumpf'], ['busch', 0.0075, (x, z) => (K.art(x, z) === 1 || K.art(x, z) === 3) && K.wegAbstand(x, z) > 1.6 && K.bachAbstand(x, z) > 1.5, 0.8, 1.1],
    ...[0, 1, 2, 3].map(i => ['blume' + i, 0.02, offen, 0.8, 0.8]), ['schilf', 0.05, (x, z) => { const s = K.seeAbstand(x, z), b = K.bachAbstand(x, z); return s > -2.5 && s < 0.8 || b > 0.2 && b < 1 && h2(x | 0, z | 0, 5) < 0.25; }, 0.7, 0.7]]
    .map(([n, d, ok, s0, s1, koll], nr) => ({ t: teile[n], d: d * (n === 'fels' || n === 'stamm' ? 1 : f), ok, s0, s1, koll, nr: nr + 30, R: Math.min(mobile ? 60 : 110, teile[n].far) })).map(o => ({ ...o, c: 1 / Math.sqrt(o.d), im: vorrat(o.t, Math.ceil(o.d * o.R * o.R * 4.4) + 20, o.t.shadow !== false) }));
  let lx = 1e9, lz = 1e9, mx = 1e9, mz = 1e9;
  const fuellen = (x, z) => {
    K.beweglichLeeren(); nahM.forEach(m => { m.count = 0; });
    for (let i = Math.floor((x - NAHE) / TZ); i <= Math.floor((x + NAHE) / TZ); i++) for (let j = Math.floor((z - NAHE) / TZ); j <= Math.floor((z + NAHE) / TZ); j++) for (const t of baeume.get(tkey(i, j)) || []) if (Math.hypot(t.x - x, t.z - z) < NAHE + 8) { setz(nahM[t.a], t.x, t.y, t.z, t.s, t.ry, t.v, 0.12, 1, 0.9); const r = ARTEN[t.a].r * t.s; K.beweglich({ x: t.x, z: t.z, r: r * 1.1, y0: t.y - 3, y1: t.y + 40 }); K.beweglich({ x: t.x, z: t.z, r: r * 1.55, y0: t.y - 3, y1: t.y + 0.8 }); }
    nahM.forEach(fertig);
    for (const o of UNTER) { const { im, c, R: r, nr } = o; im.count = 0; for (let i = Math.floor((x - r) / c); i <= (x + r) / c; i++) for (let j = Math.floor((z - r) / c); j <= (z + r) / c; j++) { const px = (i + h2(i, j, nr)) * c, pz = (j + h2(i, j, nr + 50)) * c; if (Math.hypot(px - x, pz - z) > r || belegt(px, pz) || !o.ok(px, pz)) continue; const w = h2(i, j, nr + 100), s = o.s0 + (o.s1 < 0 ? w * w * w * -o.s1 : w * o.s1), y = K.height(px, pz), ry = w * 43;
        if (o.koll === 'fels') K.beweglich({ x: px, z: pz, r: 1.02 * s, b: 0.77 * s, y0: y, y1: y }); else if (o.koll === 'pilz') K.beweglich({ x: px, z: pz, r: 0.07 * s, y0: y, y1: y + 0.5 * s }); else if (o.koll === 'stamm') K.beweglich({ x: px, z: pz, hx: 4, hz: 0.6, c: Math.cos(ry), s: Math.sin(ry), y0: y - 1, y1: y + 1.03 }); else if (o.koll === 'stumpf') K.beweglich({ x: px, z: pz, r: 0.85 * s, y0: y - 1, y1: y + 0.93 * s });
        setz(im, px, o.koll === 'stamm' ? y - 0.1 : y, pz, s, ry, h2(i, j, nr + 150)); } fertig(im); }
  };
  const mitte = (x, z) => { mitM.forEach(m => { m.count = 0; }); for (let i = Math.floor((x - MITTE) / TZ); i <= Math.floor((x + MITTE) / TZ); i++) for (let j = Math.floor((z - MITTE) / TZ); j <= Math.floor((z + MITTE) / TZ); j++) for (const t of baeume.get(tkey(i, j)) || []) { const d = Math.hypot(t.x - x, t.z - z); if (d < MITTE && d >= NAHE + 8 - 0) setz(mitM[t.a], t.x, t.y, t.z, t.s, t.ry, t.v, 0.12, 1, 0.86 - 0.12 * smooth(NAHE, MITTE, d)); } mitM.forEach(fertig); kamera.value.set(x, z); };
  return { zahl, teile, update(x, z, sofort) { if (sofort || Math.hypot(x - lx, z - lz) > 7) { lx = x; lz = z; fuellen(x, z); mitte(x, z); } } };
}

// ---------- Wasser ----------
export function gewaesser(scene) {
  const kopf = '#include <common>\nattribute vec3 aF; varying vec3 vF; varying vec3 vW;', P = [], Fl = [], I = [];
  const band = (p, h, b, m = 1) => { let L = 0; const a = P.length / 3; p.forEach((q, i) => { const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)], dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz) || 1, f = Math.max(0, (h[Math.max(0, i - 1)] - h[Math.min(h.length - 1, i + 1)]) / l); if (i) L += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], h[i] - h[i - 1]); for (const s of [-1, 1]) { P.push(q[0] - dz / l * s * (b + 0.25), h[i], q[1] + dx / l * s * (b + 0.25)); Fl.push(s, L, f); } if (i) { const k = a + i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); };
  K.BAECHE.forEach(w => band(w.p, w.h, w.b)); K.RINNEN.forEach(r => { band([[r.ax, r.az], [r.bx, r.bz]], [r.ha, r.hb], r.b - 0.2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(Fl, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ transparent: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', kopf).replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF; vW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vF, vW;' + N.NOISE).replace('#include <color_fragment>', `
      float v = 1.6 + sqrt(max(vF.z, 0.)) * 7., st = clamp(vF.z * 1.6, 0., 1.); vec2 q = vec2(vF.x * 2.4, vF.y * .55 - uTime * v * .55);
      float a = vn(q * vec2(1.3, .7) + 9.), b = vn(q * vec2(3., 1.5)), c = vn(q * vec2(6., 2.2) + 4.); float ab = abs(vF.x);
      vec3 col = mix(vec3(.10,.44,.50), vec3(.30,.70,.68), smoothstep(.3, 1., ab)); col = mix(col, vec3(.60,.90,.88), step(.66, a * .55 + b * .45) * .55);
      float schaum = step(.80 - st * .34, b * .5 + c * .5 + ab * .12) + step(.93 + .05 * a, ab); col = mix(col, vec3(.95,.99,.98), clamp(schaum, 0., 1.)); float fall = smoothstep(.45, .9, vF.z); if (fall > 0.) { float r = vn(vec2(vF.x * 7., vF.y * .16 - uTime * 1.5)), r2 = vn(vec2(vF.x * 15. + 3., vF.y * .3 - uTime * 2.6)), r3 = vn(vec2(vF.x * 3. + 8., vF.y * .5 - uTime * 3.2)); float k = r * .45 + r2 * .35 + r3 * .2; vec3 fc = mix(vec3(.30,.66,.70), vec3(.58,.86,.88), step(.38, k)); fc = mix(fc, vec3(.84,.96,.97), step(.5, k)); fc = mix(fc, vec3(1.), step(.62, k)); col = mix(col, fc, fall); }
      diffuseColor = vec4(col, mix(.74, .95, clamp(st + schaum, 0., 1.)));`); };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; scene.add(mesh);
  // Gischt am Fuss der Wasserfaelle
  if (K.FAELLE.length) { const gp = [], ga = []; for (const [x, y, z, d, b] of K.FAELLE) { const n = Math.min(60, Math.round(d * 7)); for (let i = 0; i < n; i++) { gp.push(x + (h2(i, x | 0, 3) - 0.5) * b * 2.4, y + 0.1, z + (h2(i, z | 0, 4) - 0.5) * b * 2.4); ga.push(h2(i, x | 0, 5), Math.min(7, 1.5 + d * 0.5)); } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('aG', new THREE.Float32BufferAttribute(ga, 2));
    const gm = new THREE.PointsMaterial({ color: '#f4fbfb', transparent: true, depthWrite: false, size: 3.4, opacity: 0.32 }); gm.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute vec2 aG; varying float vA;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = fract(uTime * (.22 + aG.x * .16) + aG.x * 9.); transformed.y += aG.y * (ph * 1.3 - ph * ph * .8); transformed.x += sin(aG.x * 40. + uTime * .7) * ph * 1.6 + ph * 1.4; transformed.z += cos(aG.x * 70. + uTime * .5) * ph * 1.6; vA = sin(ph * 3.1416) * (.5 + .5 * aG.x);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <color_fragment>', 'diffuseColor.a *= vA * smoothstep(.5, .1, length(gl_PointCoord - .5));'); };
    const gi = new THREE.Points(gg, gm); gi.frustumCulled = false; gi.renderOrder = 2; scene.add(gi); }
  const sm = new THREE.MeshLambertMaterial({ transparent: true }); sm.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vW;' + N.NOISE).replace('#include <color_fragment>', `vec3 bl = normalize(cameraPosition - vW); float fl = pow(1. - max(bl.y, 0.), 3.), d = distance(cameraPosition, vW), nah = exp(-d * .012);
      float a = vn(vW.xz * .35 + uTime * vec2(.35, .2)), b = vn(vW.xz * 1.1 - uTime * vec2(.3, .5)), g = vn(vW.xz * .012 + uTime * .02); vec3 c = mix(vec3(.05,.30,.40), vec3(.12,.50,.55), g); c = mix(c, vec3(.55,.75,.88), fl * .75); c = mix(c, vec3(.72,.93,.95), step(.74, a * .55 + b * .45) * (.12 + .5 * nah)); diffuseColor = vec4(c, .93);`); };
  for (const s of K.SEEN) { const p = s.p.slice(); if (Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.1) p.pop(); let A = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; }); const o = Math.sign(A) * 1.4, r = p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return new THREE.Vector2(q[0] + dz / l * o, -(q[1] - dx / l * o)); });
    const w = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(r)).rotateX(-Math.PI / 2), sm); w.position.y = s.nah ? s.y : Math.max(s.y, K.grund(r[0].x, -r[0].y)) + 2; w.renderOrder = 1; w.receiveShadow = true; scene.add(w); }
}
