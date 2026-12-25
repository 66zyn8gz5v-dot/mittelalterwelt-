// Zielpfeil: liegt wie ein Band auf dem Boden, steigt ueber Rampen, Stufen und Banden und faerbt sich mit der Kraft
import * as THREE from 'three';
const N = 56, M = 4, SPITZE = 0.62, BREIT = 0.42, HEBEN = 0.045, STEIL = 0.75, SANFT = 0.2; // Reihen, Spalten, Laenge der Spitze, halbe Bandbreite, Abstand zum Boden, Anstieg vor und Gefaelle hinter Hindernissen
const VERT = 'attribute vec2 lage; varying vec2 q; void main(){ q = lage; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FRAG = `uniform float uL, uK, uZ, uDeck; varying vec2 q;
float kasten(vec2 p, vec2 a, vec2 b, float r){ vec2 c = (a + b) * .5, d = abs(p - c) - (b - a) * .5 + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float spitze(vec2 p){ p.y = abs(p.y); vec2 a = vec2(uL - ${SPITZE}, .29), b = vec2(uL, 0.), n = normalize(vec2(a.y, b.x - a.x)); return max(dot(p - b, n), a.x - p.x); }
vec3 farbe(float k){ vec3 c = mix(vec3(.24,.78,.27), vec3(.98,.86,.18), smoothstep(.05, .40, k)); c = mix(c, vec3(1.,.50,.08), smoothstep(.40, .70, k)); return mix(c, vec3(.92,.10,.10), smoothstep(.70, .97, k)); }
void main(){ float d = min(kasten(q, vec2(.24, -.085), vec2(uL - ${SPITZE} + .06, .085), .08), spitze(q) - .025), w = max(fwidth(d), .002);
  float innen = 1. - smoothstep(-w, w, d), rand = 1. - smoothstep(-w, w, d - .038), schatten = (1. - smoothstep(.0, .11, d - .03)) * .34;
  float t = clamp((q.x - .24) / (uL - .24), 0., 1.); vec3 c = mix(vec3(1.,.97,.86), farbe(uK * (.25 + .75 * t)), smoothstep(.0, .06, uK));
  c *= 1. + .12 * smoothstep(.10, .0, abs(q.y)) + smoothstep(.85, 1., uK) * .14 * sin(uZ * 22.); vec3 f = mix(vec3(.10,.07,.04), mix(vec3(1.,.98,.92), c, innen), rand);
  float a = max(rand, schatten) * smoothstep(.16, .30, q.x) * uDeck; if (a < .01) discard; gl_FragColor = vec4(pow(f, vec3(2.2)), a);
  #include <colorspace_fragment>
}`;
export function zielpfeil() {
  const g = new THREE.BufferGeometry(), n = (N + 1) * (M + 1), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), Q = new THREE.BufferAttribute(new Float32Array(n * 2), 2), I = [], uL = { value: 1.8 }, uK = { value: 0 }, uZ = { value: 0 }, gruppe = new THREE.Group();
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } g.setAttribute('position', P); g.setAttribute('lage', Q); g.setIndex(I);
  // zweimal zeichnen: deutlich, wo er frei liegt, und zart, wo etwas davor steht
  for (const [deck, fn, ord] of [[0.38, THREE.GreaterDepth, 8], [0.97, THREE.LessEqualDepth, 9]]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uL, uK, uZ, uDeck: { value: deck } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthFunc: fn, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.renderOrder = ord; m.frustumCulled = false; gruppe.add(m); }
  const H = Array.from({ length: M + 1 }, () => new Float32Array(N + 1));
  // Hoehe an einer Stelle: Boden, Bruecken und feste Banden; bewegte Hindernisse zaehlen nicht
  const oben = (K, x, z, y) => { const h = K.groundAt(x, z, y + 0.55); let o = h; for (const c of K.collidersNear(x, z)) { if (c.vx !== undefined || c.vz !== undefined || c.om || !((c.y0 ?? -99) < h + 0.2 && (c.y1 ?? 99) > h + 0.12)) continue; const dx = x - c.x, dz = z - c.z; if (c.hx ? Math.abs(dx * c.c - dz * c.s) < c.hx && Math.abs(dx * c.s + dz * c.c) < c.hz : Math.hypot(dx, dz) < c.r) o = Math.max(o, Math.min(c.y1 ?? 99, h + 0.5)); } return [h, o]; };
  gruppe.zeichne = (K, p, unten, yaw, kraft, dt) => { const L = 1.85 + kraft * 5, ende = L + 0.14, fx = -Math.sin(yaw), fz = -Math.cos(yaw), s = ende / N; uL.value = L; uK.value = kraft; uZ.value += dt;
    for (let j = 0; j <= M; j++) { const w = (j / M * 2 - 1) * BREIT, h = H[j]; let y = unten; for (let i = 0; i <= N; i++) { const [b, o] = oben(K, p.x + fx * i * s - fz * w, p.z + fz * i * s + fx * w, y); y = Math.max(b, y - 0.3); h[i] = o; }
      for (let i = 1; i <= N; i++) h[i] = Math.max(h[i], h[i - 1] - SANFT * s); for (let i = N - 1; i >= 0; i--) h[i] = Math.max(h[i], h[i + 1] - STEIL * s); }
    for (let i = 0; i <= N; i++) { let m = -1e9; for (let j = 0; j <= M; j++) m = Math.max(m, H[j][i]); for (let j = 0; j <= M; j++) { const w = (j / M * 2 - 1) * BREIT, k = i * (M + 1) + j; P.setXYZ(k, p.x + fx * i * s - fz * w, Math.max(H[j][i], m - 0.1) + HEBEN, p.z + fz * i * s + fx * w); Q.setXY(k, i * s, w); } } P.needsUpdate = Q.needsUpdate = true; };
  return gruppe;
}
