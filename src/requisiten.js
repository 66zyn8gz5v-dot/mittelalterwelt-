// Heu, Wagenraeder, Heuwagen, Waesche, Schindeldaecher: Formen, die mehrere Karten brauchen
import * as THREE from 'three';
import { Bau, U, patch, toon } from './bau.js';
import { NOISE } from './muster.js';
import { noise, rng } from './karte.js';
const PI = Math.PI, C = new THREE.Color();
const fertig = (P, N, T, F) => { const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', F, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); return g; };
const STROH = ['#8a6a24', '#b8913a', '#d2ae52', '#e4c873', '#f0dc98', '#a8a04a'].map(c => new THREE.Color(c));

// Ein Haufen aus vielen gebogenen Halmen ueber einem dunklen Kern. kante: Halme haengen ueber den Rand
export function heuhaufen(rx, ry, rz, n = 1100, saat = 1) {
  const R = rng(saat * 77 + 5), P = [], N = [], T = [], F = [], v = new THREE.Vector3(), q = new THREE.Vector3(), a1 = new THREE.Vector3(), b1 = new THREE.Vector3();
  const hoch = (x, z) => { const d = Math.pow(Math.pow(Math.abs(x), 2.6) + Math.pow(Math.abs(z), 2.6), 1 / 2.6); return d >= 1 ? -0.12 : Math.pow(1 - Math.pow(d, 2.4), 0.62) * (0.8 + 0.34 * noise(x * 2.3 + saat * 5, z * 2.3 + 9)); };
  const ort = (x, z, o) => o.set(x * rx, hoch(x, z) * ry, z * rz), nor = (x, z, o) => { const e = 0.05, hx = (hoch(x + e, z) - hoch(x - e, z)) * ry / (2 * e * rx), hz = (hoch(x, z + e) - hoch(x, z - e)) * ry / (2 * e * rz); return o.set(-Math.max(-3, Math.min(3, hx)), 1, -Math.max(-3, Math.min(3, hz))).normalize(); };
  const m = 16; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const g = (a, b) => [(a / m) * 2 - 1, (b / m) * 2 - 1]; for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) { const [x, z] = g(a, b); ort(x, z, v); nor(x, z, q); P.push(v.x, v.y - 0.02, v.z); N.push(q.x, q.y, q.z); T.push(1, 1); C.copy(STROH[1]).lerp(STROH[0], 0.35 + 0.5 * noise(x * 9, z * 9)); F.push(C.r, C.g, C.b); } }
  for (let i = 0; i < n; i++) { const w = R() * 6.283, d = Math.sqrt(R()) * 1.0, x = Math.cos(w) * d, z = Math.sin(w) * d, rand = d > 0.86; ort(x, z, v); nor(x, z, q); a1.set(R() - 0.5, (R() - 0.5) * 0.5 - (rand ? 0.5 : 0), R() - 0.5); if (rand) { a1.x += x * 0.5; a1.z += z * 0.5; } a1.addScaledVector(q, -a1.dot(q) * (rand ? 0.4 : 0.85)).normalize(); b1.crossVectors(q, a1).normalize();
    const L = 0.16 + R() * 0.3, br = 0.0055 + R() * 0.0065, heb = 0.015 + R() * 0.075, bog = (R() - 0.5) * 0.35, wip = R() < 0.18 ? 0.35 : 0.06; C.copy(STROH[1 + Math.floor(R() * R() * 4.9)]).multiplyScalar(0.78 + R() * 0.4); const [r, g, b] = [C.r, C.g, C.b];
    const pt = (t, s) => { const u = (t - 0.35) * L, bo = bog * L * t * t, y = heb * (0.4 + t) + wip * t * t * L - (rand ? L * 0.8 * t * t : 0); P.push(v.x + a1.x * u + b1.x * (bo + s * br) + q.x * y, v.y + a1.y * u + b1.y * (bo + s * br) + q.y * y, v.z + a1.z * u + b1.z * (bo + s * br) + q.z * y); N.push(q.x + b1.x * s * 0.35, q.y + 0.2, q.z + b1.z * s * 0.35); T.push(0, t); const k = 0.72 + 0.42 * t; F.push(r * k, g * k, b * k); };
    for (let k = 0; k < 3; k++) { const t0 = k / 3, t1 = (k + 1) / 3; pt(t0, -1); pt(t0, 1); pt(t1, 1); pt(t0, -1); pt(t1, 1); pt(t1, -1); } }
  return fertig(P, N, T, F);
}
// Runder Heuballen, liegt laengs x
export function heuballen(r = 0.7, b = 1.2, n = 1000, saat = 1) {
  const R = rng(saat * 41 + 3), P = [], N = [], T = [], F = [], seg = 26;
  const V = (p, n0, c, k) => { P.push(...p); N.push(...n0); T.push(1, 1); F.push(c.r * k, c.g * k, c.b * k); };
  for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, c = (i + 1) / seg * 2 * PI, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(c), Math.sin(c)]; for (const [x, w] of [[-b / 2, A], [b / 2, A], [b / 2, B], [-b / 2, A], [b / 2, B], [-b / 2, B]]) V([x, w[0] * r, w[1] * r], [0, w[0], w[1]], STROH[1], 0.8); for (const s of [-1, 1]) for (const w of s > 0 ? [[0, 0], A, B] : [[0, 0], B, A]) V([s * b / 2, w[0] * r, w[1] * r], [s, 0, 0], STROH[0], 0.9); }
  for (let i = 0; i < n; i++) { const stirn = i % 3 === 0, a = R() * 6.283, c = STROH[1 + Math.floor(R() * R() * 4.9)], h = 0.8 + R() * 0.35, L = 0.16 + R() * 0.26, w = 0.0055 + R() * 0.006, s = R() < 0.5 ? -1 : 1, rr = stirn ? (0.08 + Math.floor(R() * 8) / 8 * 0.88 + R() * 0.03) * r : r, x0 = stirn ? s * b / 2 : (R() - 0.5) * b, sch = (R() - 0.5) * 0.3, ab = R() < 0.12 ? 0.09 : 0.02;
    const pt = (t, q) => { const an = a + t * L / Math.max(rr, 0.12), hr = stirn ? rr : rr + 0.012 + ab * t, x = stirn ? x0 + s * (0.012 + ab * t) : x0 + sch * t * L + q * w, r2 = stirn ? hr + q * w : hr; P.push(x, Math.cos(an) * r2, Math.sin(an) * r2); const g = stirn ? [s, Math.cos(an) * 0.25 * q, 0] : [q * 0.3, Math.cos(an), Math.sin(an)]; N.push(...g); T.push(0, t); F.push(c.r * h, c.g * h, c.b * h); };
    for (let k = 0; k < 2; k++) { pt(k / 2, -1); pt(k / 2, 1); pt((k + 1) / 2, 1); pt(k / 2, -1); pt((k + 1) / 2, 1); pt((k + 1) / 2, -1); } }
  return fertig(P, N, T, F);
}
export const heuMaterial = () => toon({ side: THREE.DoubleSide }, { vert: 'if (uv.x < .5) transformed.xz += vec2(sin(uTime * 2.1 + position.x * 9.), cos(uTime * 1.7 + position.z * 9.)) * .012 * uv.y * uv.y;', fragPars: NOISE, frag: 'diffuseColor.rgb *= 1.04;' });

// Speichenrad, Achse entlang z, Radius 1
export function wagenrad(speichen = 10) {
  const b = new Bau(rng(9)), n = 20; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI; b.box(i % 4 < 2 ? '#8a5a35' : '#7d4f2d', [Math.cos(a) * 0.87, Math.sin(a) * 0.87, 0], [0.17, 0.288, 0.15], [0, 0, a], 0.05).box('#565b61', [Math.cos(a) * 0.975, Math.sin(a) * 0.975, 0], [0.045, 0.318, 0.165], [0, 0, a], 0.04); if (i % 5 === 0) for (const s of [-1, 1]) b.box('#565b61', [Math.cos(a) * 0.87, Math.sin(a) * 0.87, s * 0.078], [0.15, 0.06, 0.012], [0, 0, a]); }
  for (let i = 0; i < speichen; i++) { const a = i / speichen * 2 * PI; b.cyl('#94623a', [Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0], 0.052, 0.7, [0, 0, a - PI / 2], { n: 7, top: 0.72, v: 0.08 }).ball('#94623a', [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0], [0.066, 0.066, 0.06], [0, 0, 0], 1); }
  b.cyl('#74492b', [0, 0, 0], 0.18, 0.34, [PI / 2, 0, 0], { n: 14 }); for (const s of [-1, 1]) b.cyl('#565b61', [0, 0, s * 0.13], 0.192, 0.045, [PI / 2, 0, 0], { n: 14 }).cyl('#74492b', [0, 0, s * 0.2], 0.12, 0.1, [PI / 2, 0, 0], { n: 12 }).cyl('#3d4146', [0, 0, s * 0.255], 0.06, 0.03, [PI / 2, 0, 0], { n: 8 });
  return b.geometry();
}
// Leiterwagen in einen Baukasten setzen (Massstab liegt im Baukasten), Heu kommt in den Heu-Baukasten
let RAD, HEU; export function leiterwagen(B, H, holz = '#94623a') {
  RAD ||= wagenrad(); HEU ||= heuhaufen(1.18, 0.85, 0.66, 1700, 3); const dk = '#74492b';
  for (let i = 0; i < 5; i++) B.box(i % 2 ? holz : '#a06c42', [0, 0.78, (i - 2) * 0.2], [2.3, 0.07, 0.19], [0, 0, 0], 0.1); for (const x of [-0.72, 0.72]) B.box(dk, [x, 0.7, 0], [0.13, 0.13, 1.5]).box(dk, [x, 0.56, 0], [0.16, 0.16, 1.0]);
  for (const s of [-1, 1]) { const kipp = s * 0.22; for (const [y, z] of [[0.86, 0.52], [1.36, 0.63]]) B.cyl(holz, [0, y, s * z], 0.045, 2.6, [0, 0, PI / 2], { n: 8 }); for (let i = 0; i < 9; i++) B.cyl('#a87443', [(i - 4) * 0.29, 1.11, s * 0.575], 0.026, 0.54, [kipp, 0, 0], { n: 6 }); for (const x of [-1.12, 1.12]) B.box(dk, [x, 1.08, s * 0.57], [0.08, 0.72, 0.08], [kipp, 0, 0]);
    for (const [x, r] of [[-0.72, 0.56], [0.72, 0.5]]) B.add(RAD, '#fff', [x, r, s * 0.79], [r, r, 0.62], [0, 0, x * 2 + s], 0.05); B.box(dk, [1.95, 0.55, s * 0.26], [1.75, 0.075, 0.075], [0, s * 0.03, -0.16]); }
  B.box(dk, [2.72, 0.42, 0], [0.08, 0.08, 0.62]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.cyl('#a87443', [s * 1.14, 1.1, (i - 1.5) * 0.26], 0.024, 0.55, [0, 0, -s * 0.12], { n: 6 });
  H.add(HEU, '#fff', [0, 0.92, 0], [1, 1, 1], [0, 0, 0], 0);
  // Heugabel steckt im Haufen
  B.cyl('#a87443', [-0.4, 2.0, 0.18], 0.022, 1.3, [0.25, 0, 0.42], { n: 7 }).solidBox(0, 0, 1.25, 0.78, 0, 1.7);
}
export function streuheu(H, R, n = 130, rad = 1.4) { // einzelne Halme am Boden
  const g = (streuheu.g ||= new THREE.PlaneGeometry(0.34, 0.012, 3, 1).rotateX(-PI / 2).toNonIndexed()); for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * rad; H.add(g, '#' + STROH[1 + Math.floor(R() * 4)].getHexString(), [Math.cos(a) * d, 0.03 + R() * 0.05, Math.sin(a) * d], [0.6 + R() * 0.8, 1, 1], [(R() - 0.5) * 0.4, R() * 6.28, (R() - 0.5) * 0.5], 0.15); } }

// Waeschestuecke mit Schnitt, Saum und Falten. Breite/Hoehe 1; uv.y = 1 haengt an der Leine
const BAHN = (grenzen, nx, ny, saat, opt = {}) => { const P = [], N = [], T = [], F = [], f = (i, j) => { const t = j / ny, [l, r, oben = 0] = grenzen(t), u = i / nx, x = l + (r - l) * u, y = -t + (opt.oben ? opt.oben(u) * (1 - t) : oben), falt = t * 0.75 + 0.18, k1 = 9 + saat % 4, z = (Math.sin(x * k1 + saat + t * 1.4) * 0.030 + Math.sin(x * k1 * 2.3 + saat * 2 - t) * 0.011) * falt + Math.sin(t * 5 + saat) * 0.012, dz = (Math.cos(x * k1 + saat + t * 1.4) * 0.030 * k1 + Math.cos(x * k1 * 2.3 + saat * 2 - t) * 0.011 * k1 * 2.3) * falt, rand = Math.min(u, 1 - u) * (r - l) < 0.028 || t > 0.965 || (opt.hals && t < 0.03), str = opt.streifen && Math.floor(y * opt.streifen + 50) % 2 ? 1 : 0; return { p: [x, y, z], n: [-dz, 0.05, 1], t: [u, 1 - t], c: (rand ? 0.8 : 1) * (0.86 + z * 4.5), s: str }; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) { const v = f(a, b), l = Math.hypot(...v.n); P.push(...v.p); N.push(...v.n.map(q => q / l)); T.push(...v.t); const k = v.c; F.push(k, k * (v.s ? 0.55 : 1), k * (v.s ? 0.5 : 1)); } return [P, N, T, F]; };
const vereint = l => fertig(...[0, 1, 2, 3].map(i => l.flatMap(x => x[i])));
const verschoben = ([P, N, T, F], fn, uvy) => { const Q = []; for (let i = 0; i < P.length; i += 3) Q.push(...fn(P[i], P[i + 1], P[i + 2])); const T2 = T.slice(); if (uvy) for (let i = 1; i < T2.length; i += 2) T2[i] = uvy(T2[i]); return [Q, N, T2, F]; };
export const WAESCHE = {
  laken: s => vereint([BAHN(() => [-0.5, 0.5], 18, 14, s)]),
  handtuch: s => vereint([BAHN(() => [-0.5, 0.5], 10, 12, s, { streifen: 7 })]),
  hemd: s => { const aermel = v => verschoben(BAHN(t => [-0.13 + t * 0.015, 0.13 - t * 0.02], 5, 8, s + 3), (x, y, z) => { const a = v * 0.62, c = Math.cos(a), n = Math.sin(a); return [v * 0.40 + x * c - y * n * 0.62, -0.085 + x * n * 0.9 + y * c * 0.62, z]; }, q => 0.45 + q * 0.5); return vereint([BAHN(t => [-0.36 - t * 0.04 + Math.max(0, 0.12 - t) * 0.6, 0.36 + t * 0.04 - Math.max(0, 0.12 - t) * 0.6], 14, 14, s, { hals: 1, oben: u => -Math.exp(-Math.pow((u - 0.5) * 7, 2)) * 0.13 }), aermel(-1), aermel(1)]); },
  hose: s => { const bein = v => BAHN(t => { const g = Math.max(0, t - 0.28) * 0.1; return v < 0 ? [-0.34 - g * 0.3, -0.005 - g] : [0.005 + g, 0.34 + g * 0.3]; }, 7, 14, s + v); return vereint([bein(-1), bein(1)]); },
  socke: s => vereint([BAHN(t => [-0.5, 0.5 + Math.max(0, t - 0.62) * 2.3], 5, 9, s)]),
};
// Gewebter Stoff: Kette und Schuss, Saum mit Naht, verblichene und fleckige Stellen. Falten werden nach der echten Neigung schattiert
export const stoffFrag = { fragPars: NOISE + 'varying vec2 vS;', frag: `{ vec2 fa = vS * vec2(96., 118.), z = fract(fa) - .5, id = floor(fa); float fw = max(fwidth(fa.x), fwidth(fa.y)), nah = 1. - smoothstep(.25, 1.1, fw), ob = mod(id.x + id.y, 2.), fd = mix(cos(z.x * 3.1416), cos(z.y * 3.1416), ob) * mix(1., .82, ob), dick = vn(vec2(vS.x * 5., id.y * .9)) * .5 + vn(vec2(id.x * .9, vS.y * 5.)) * .5;
  vec3 c = diffuseColor.rgb; c *= mix(1., .62 + .5 * fd, nah * .75) * (.86 + .28 * dick); float al = vn(vS * 3.1 + 5.) * .6 + vn(vS * 9.) * .4; c = mix(c, c * .62 + .10, smoothstep(.50, .80, al) * .38); c *= 1. - .30 * smoothstep(.58, .80, vn(vS * vec2(4.3, 2.) + 21.)); vec2 r2 = min(vS, 1. - vS); float r = min(r2.x, r2.y); if (max(vS.x, vS.y) > .001) { c *= 1. - .22 * smoothstep(.050, .038, r); float st = step(.045, r) * step(r, .058) * step(.45, fract((r2.x < r2.y ? vS.y : vS.x) * 34.)); c = mix(c, c * .55, st * .8 * nah); }
  vec3 nn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), li = normalize((viewMatrix * vec4(.45, .75, .5, 0.)).xyz); c *= .80 + .34 * abs(dot(nn, li)); diffuseColor.rgb = c; }` };

// Rauch: weiche, sich waelzende Schwaden als Bildflaechen, im Shader beleuchtet
export function rauchsaeulen(scene, rauch, mobile) {
  const NP = mobile ? 12 : 20, n = rauch.length * NP; if (!n) return; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), a = new Float32Array(n * 4), id = new Float32Array(n); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  rauch.forEach((r, i) => { for (let k = 0; k < NP; k++) { a.set([r[0], r[1], r[2], (NP - 1 - k) / NP], (i * NP + k) * 4); id[i * NP + k] = i * 17.3 + k * 3.7; } }); g.setAttribute('f', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('id', new THREE.InstancedBufferAttribute(id, 1)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uNight: U.uNight }, vertexShader: NOISE + `attribute vec4 f; attribute float id; uniform float uTime; varying vec2 u; varying float l, s; void main(){ u = uv * 2. - 1.; float NPf = ${NP}.; s = id; l = fract(uTime * .055 + f.w + f.x * .13);
      float wi = l * l; vec3 w = f.xyz + vec3(wi * 5.5 + (vn(vec2(l * 3.5 - uTime * .12, f.z)) - .5) * 2.4 * l, l * 7.5 - wi * 1.2 - .15, wi * 2.4 + (vn(vec2(l * 3.5 - uTime * .12, f.x + 9.)) - .5) * 2. * l); float gr = .55 + l * 3.1; vec4 v = viewMatrix * vec4(w, 1.); v.xy += position.xy * gr; gl_Position = projectionMatrix * v; }`,
    fragmentShader: NOISE + `uniform float uTime, uNight; varying vec2 u; varying float l, s; float f3(vec2 p){ return vn(p) * .54 + vn(p * 2.1 + 3.) * .28 + vn(p * 4.3 + 7.) * .18; } void main(){ float r = length(u); vec2 p = u * (1.3 + l * .9) + s; float w = f3(p + vec2(0., -uTime * .22) + (f3(p * .8 + uTime * .1) - .5) * 1.6); float d = smoothstep(1., .15, r + (w - .5) * .95); d *= d; float a = d * smoothstep(0., .07, l) * pow(1. - l, 1.35) * .62; if (a < .006) discard;
      float hell = smoothstep(-.7, .8, u.y * .55 + u.x * .5 + (w - .5) * 1.9); vec3 c = mix(vec3(.42,.43,.47), vec3(.95,.94,.92), hell * (.55 + .45 * l)); c = mix(c, vec3(.30,.27,.25), (1. - smoothstep(0., .22, l)) * .45); c *= mix(vec3(1.), vec3(.30,.37,.55), uNight); gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return m;
}
void patch;
