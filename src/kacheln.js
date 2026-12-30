// Leistung: grosse Netze werden beim Laden in Kacheln zerlegt. Gezeichnet wird nur, was im Bild oder im Schattenbereich liegt.
// Je Kachel gibt es groebere Fassungen fuer die Ferne (nahe Punkte werden zusammengelegt, es entstehen keine Loecher).
import * as THREE from 'three';
import { ohneSicht } from './bau.js';
const STUFEN = [[0, 0], [6.5, 0.045], [17, 0.1], [36, 0.2]];


// Punkte je Groesse zusammenlegen: liefert fuer jeden Punkt die Nummer seines Haeufchens und dessen Mitte
function haufen(p, n, g) {
  const cap = 1 << Math.ceil(Math.log2(n * 2 + 16)), tab = new Int32Array(cap).fill(-1), kx = [], ky = [], kz = [], sum = [], zahl = [], nr = new Int32Array(n);
  for (let i = 0; i < n; i++) { const x = Math.round(p.getX(i) / g), y = Math.round(p.getY(i) / g), z = Math.round(p.getZ(i) / g); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (cap - 1), k; while ((k = tab[h]) >= 0 && (kx[k] !== x || ky[k] !== y || kz[k] !== z)) h = (h + 1) & (cap - 1); if (k < 0) { k = tab[h] = kx.length; kx.push(x); ky.push(y); kz.push(z); sum.push(0, 0, 0); zahl.push(0); } sum[k * 3] += p.getX(i); sum[k * 3 + 1] += p.getY(i); sum[k * 3 + 2] += p.getZ(i); zahl[k]++; nr[i] = k; }
  return { nr, sum, zahl };
}
// Dreiecke einer Kachel als sparsames Netz: gleiche Punkte nur einmal
function netz(geo, ecken, H) {
  const A = Object.entries(geo.attributes), F32 = A.map(([, a]) => [a.array, a.itemSize]), U32 = F32.map(([a, n]) => a.BYTES_PER_ELEMENT === 4 ? [new Uint32Array(a.buffer, a.byteOffset, a.length), n] : [a, n]), nor = geo.attributes.normal, cap = 1 << Math.ceil(Math.log2(ecken.length * 2 + 16)), tab = new Int32Array(cap).fill(-1), von = [], hs = [], I = [];
  const achse = i => { const x = nor.getX(i), y = nor.getY(i), z = nor.getZ(i), a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); return a > b && a > c ? (x > 0 ? 0 : 1) : b > c ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5; };
  const punkt = i => { let h = 7; if (H) h = Math.imul(H.nr[i] * 6 + (nor ? achse(i) : 0), 2654435761 | 0); else for (let q = 0; q < U32.length; q++) { const a = U32[q][0], n = U32[q][1]; for (let k = i * n, z = k + n; k < z; k++) h = Math.imul(h ^ a[k], 16777619) ^ (h >>> 13); } h ^= h >>> 15; let s = h & (cap - 1), k; while ((k = tab[s]) >= 0) { if (hs[k] === h && gleich(von[k], i)) return k; s = (s + 1) & (cap - 1); } k = tab[s] = von.length; von.push(i); hs.push(h); return k; };
  const gleich = (a, b) => { if (H) return H.nr[a] === H.nr[b] && (!nor || achse(a) === achse(b)); for (let q = 0; q < U32.length; q++) { const t = U32[q][0], n = U32[q][1]; for (let k = 0; k < n; k++) if (t[a * n + k] !== t[b * n + k]) return false; } return true; };
  for (let i = 0; i < ecken.length; i += 3) { const [a, b, c] = [ecken[i], ecken[i + 1], ecken[i + 2]]; if (H && (H.nr[a] === H.nr[b] || H.nr[b] === H.nr[c] || H.nr[a] === H.nr[c])) continue; I.push(punkt(a), punkt(b), punkt(c)); }
  const g = new THREE.BufferGeometry();
  for (const [n, a] of A) { const s = a.itemSize, F = new a.array.constructor(von.length * s); for (let i = 0; i < von.length; i++) for (let k = 0; k < s; k++) F[i * s + k] = H && n === 'position' ? H.sum[H.nr[von[i]] * 3 + k] / H.zahl[H.nr[von[i]]] : a.array[von[i] * s + k]; g.setAttribute(n, new THREE.BufferAttribute(F, s, a.normalized)); }
  g.setIndex(von.length > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); return g;
}
// Teilt nur dort weiter, wo viel liegt: wenige grosse Kacheln am Rand, kleine an den Bahnen
function teile(l, ort, kosten, genug, klein, x = 0, z = 0, g = 512, aus = []) {
  if (kosten(l) <= genug || g <= klein) { aus.push(l); return aus; } const V = [[], [], [], []], h = g / 2; for (const e of l) { const [a, b] = ort(e); V[(a > x ? 1 : 0) + (b > z ? 2 : 0)].push(e); }
  V.forEach((v, i) => { if (v.length) teile(v, ort, kosten, genug, klein, x + (i & 1 ? h / 2 : -h / 2), z + (i & 2 ? h / 2 : -h / 2), h, aus); }); return aus;
}
const gewoehnlich = m => m.isMesh && !m.isSkinnedMesh && m.frustumCulled && !Array.isArray(m.material) && !m.material.transparent && !Object.values(m.geometry.attributes).some(a => a.isInterleavedBufferAttribute) && !m.geometry.isInstancedBufferGeometry && !m.geometry.groups.length;

export async function kacheln(scene, pause, mobile) { const beginn = performance.now();
  const T = [], L = []; scene.updateMatrixWorld(true); scene.traverse(m => { if (gewoehnlich(m)) L.push(m); }); let uhr = performance.now(); const M = new THREE.Matrix4(), c = new THREE.Color();
  const fertig = (alt, k, extra) => { k.name = alt.name; k.castShadow = alt.castShadow; k.receiveShadow = alt.receiveShadow; k.renderOrder = alt.renderOrder; if (alt.customDepthMaterial) k.customDepthMaterial = alt.customDepthMaterial; k.matrixAutoUpdate = false; T.push({ m: k, kugel: new THREE.Sphere(), voll: alt.material, frei: null, stufe: 0, dicht: 0, ...extra }); return k; };
  for (const m of L) {
    if (performance.now() - uhr > 60) { await pause(); uhr = performance.now(); }
    const g = m.geometry;
    if (m.isInstancedMesh) {
      if (m.count < 12 || Object.values(g.attributes).some(a => a.isInstancedBufferAttribute) || m.instanceMatrix.usage !== THREE.StaticDrawUsage) continue; m.computeBoundingSphere(); if (m.boundingSphere.radius < 30) continue; if (!g.boundingBox) g.computeBoundingBox();
      const E = m.instanceMatrix.array, je = (g.index ? g.index.count : g.attributes.position.count) / 3, Z = teile(Array.from({ length: m.count }, (_, i) => i), i => [E[i * 16 + 12], E[i * 16 + 14]], l => l.length * je, 14000, 20); const mi = m.material; // Formen ohne eigene Fernfassung bekommen eine
      if (!g.userData.fern && je > 240 && !mi.alphaTest && !mi.map && g.attributes.normal) { const s = Math.min(0.14, (g.boundingBox.max.y - g.boundingBox.min.y) * 0.09), n = je * 3, l = Array.from({ length: n }, (_, i) => g.index ? g.index.getX(i) : i), f = netz(g, l, haufen(g.attributes.position, g.attributes.position.count, s)); if (f.index.count < n * 0.7 && f.index.count > 60) g.userData.fern = f; }
      if (Z.length < 2 && !g.userData.fern) continue;
      const klein = g.boundingBox.max.y < 0.6, gruppe = new THREE.Group();
      for (const l of Z) { const k = new THREE.InstancedMesh(g, m.material, l.length); l.forEach((i, j) => { m.getMatrixAt(i, M); k.setMatrixAt(j, M); if (m.instanceColor) { m.getColorAt(i, c); k.setColorAt(j, c); } }); k.computeBoundingSphere(); k.boundingSphere.radius += 0.6; gruppe.add(fertig(m, k, { nah: g, fern: g.userData.fern, zahl: l.length, halm: klein && !m.castShadow })); }
      m.count = 0; m.visible = false; gruppe.position.copy(m.position); gruppe.quaternion.copy(m.quaternion); gruppe.scale.copy(m.scale); m.parent.add(gruppe); continue;
    }
    const p = g.attributes.position, idx = g.index?.array, n = idx ? idx.length : p.count; if (n < 18000) continue; g.computeBoundingSphere(); if (g.boundingSphere.radius < 9) continue;
    const mat = m.material, einfach = !mat.alphaTest && !mat.map && g.attributes.normal, D = i => idx ? idx[i] : i, H = einfach ? STUFEN.map(([, s]) => s ? haufen(p, p.count, s) : null) : [null], Z = teile(Array.from({ length: n / 3 }, (_, i) => i * 3), i => { const a = D(i), b = D(i + 1), d = D(i + 2); return [(p.getX(a) + p.getX(b) + p.getX(d)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(d)) / 3]; }, l => l.length, 12000, 13);
    for (const z of Z) { const l = []; for (const i of z) l.push(D(i), D(i + 1), D(i + 2));
      const S = H.map(h => netz(g, l, h)), k = new THREE.Mesh(S[0], mat); S[0].computeBoundingSphere(); S[0].computeBoundingBox(); S[0].boundingSphere.radius += 0.7; for (const s of S) s.boundingSphere = S[0].boundingSphere; m.add(fertig(m, k, { geo: S }));
      if (performance.now() - uhr > 60) { await pause(); uhr = performance.now(); }
    }
    m.geometry = new THREE.BufferGeometry(); for (const [n, t] of Object.entries(g.attributes)) m.geometry.setAttribute(n, new THREE.BufferAttribute(new t.array.constructor(0), t.itemSize, t.normalized)); // gleiche Merkmale, sonst wird das Material ein zweites Mal uebersetzt
     m.geometry.boundingSphere = new THREE.Sphere(); m.castShadow = false; g.dispose();
  }
  const quer = new THREE.Vector3(), ziel = new THREE.Vector3(), strahl = new THREE.Ray(), lokal = new THREE.Ray(), inv = new THREE.Matrix4(), P = new THREE.Vector3(); let bereit = false, nr = 0;
  // Verdeckt diese Kachel den Ball? Strahl gegen alle Dreiecke, ohne Speicher anzulegen
  const verdeckt = (g, r, weit) => { const p = g.attributes.position.array, I = g.index.array, ox = r.origin.x, oy = r.origin.y, oz = r.origin.z, dx = r.direction.x, dy = r.direction.y, dz = r.direction.z;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = p[a], y = p[a + 1], z = p[a + 2], ex = p[b] - x, ey = p[b + 1] - y, ez = p[b + 2] - z, fx = p[c] - x, fy = p[c + 1] - y, fz = p[c + 2] - z, hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, D = ex * hx + ey * hy + ez * hz; if (D > -1e-9 && D < 1e-9) continue; const k = 1 / D, sx = ox - x, sy = oy - y, sz = oz - z, u = k * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = k * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue; const t = k * (fx * qx + fy * qy + fz * qz); if (t > 0 && t < weit) return true; } return false; };
  // Kleinkram, der in der Ferne nur noch ein paar Bildpunkte gross waere, wird gar nicht erst gezeichnet
  const KLEIN = []; { const meine = new Set(T.map(t => t.m)); scene.traverse(m => { if (!(m.isMesh || m.isPoints) || meine.has(m) || !m.frustumCulled || !m.geometry.attributes.position?.count || m.geometry.isInstancedBufferGeometry) return; if (m.isInstancedMesh) { m.computeBoundingSphere(); if (m.boundingSphere.radius > 6) return; KLEIN.push({ m, r: m.boundingSphere.radius }); return; } if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const w = m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis(); if (w > 0 && w < 6) KLEIN.push({ m, r: w }); }); }
  // Fuer die Schatten reichen die groben Fassungen. Getauscht wird kurz vor dem Schattenbild; das Hauptbild hat seine Netze da schon beisammen
  const S = []; for (const t of T) { if (!t.m.castShadow) continue; if (mobile && /^(gelaende|boden|fernland)$/.test(t.m.name)) { t.m.castShadow = false; continue; } if (t.geo?.[1] || t.fern) S.push(t); }
  return {
    schattenAn() { for (const t of S) { t.vor = t.m.geometry; t.m.geometry = t.geo ? t.geo[Math.min(t.geo.length - 1, t.stufe + 1)] : t.fern; } },
    schattenAus() { for (const t of S) if (t.vor) { t.m.geometry = t.vor; t.vor = null; } },
    T, dauer: performance.now() - beginn,
    // Fassungen ohne Durchsicht-Pruefung im Hintergrund uebersetzen; erst danach werden sie benutzt
    async vorbereiten(renderer, camera) { const G = new THREE.Group(), M2 = new Map(); for (const t of T) { const f = ohneSicht(t.voll); if (!f) continue; t.frei = f; const k = f.uuid + !!t.nah + t.m.receiveShadow; if (!M2.has(k)) { M2.set(k, 1); const d = t.nah ? new THREE.InstancedMesh(t.nah, f, 1) : new THREE.Mesh(t.geo[0], f); if (t.m.instanceColor) d.setColorAt(0, c.set('#fff')); d.receiveShadow = t.m.receiveShadow; G.add(d); } } await renderer.compileAsync(G, camera, scene); bereit = true; },
    bild(cam, ball, q) { nr++; const fak = (0.55 + q * 0.45) * (mobile ? 0.88 : 1); if (nr % 8 === 1) for (const k of KLEIN) { const e = k.m.matrixWorld.elements, d = Math.hypot(e[12] - cam.x, e[13] - cam.y, e[14] - cam.z) - 6; k.m.layers.mask = d * 0.016 > k.r * fak ? 0 : 1; }
      if (nr % 3 === 1) for (const t of T) { const m = t.m, B = m.isInstancedMesh ? m.boundingSphere : t.geo[0].boundingSphere; t.kugel.copy(B).applyMatrix4(m.matrixWorld); const d = Math.max(0, cam.distanceTo(t.kugel.center) - t.kugel.radius) / fak;
        if (t.geo) { let s = 0; for (let i = 1; i < t.geo.length; i++) if (d > STUFEN[i][0] * (t.stufe >= i ? 0.88 : 1)) s = i; if (s !== t.stufe) { t.stufe = s; m.geometry = t.geo[s]; } } else if (t.fern) { const s = d > (t.stufe ? 15 : 18) ? 1 : 0; if (s !== t.stufe) { t.stufe = s; m.geometry = s ? t.fern : t.nah; } } else if (t.halm) m.count = Math.ceil(t.zahl * Math.max(0.3, Math.min(1, 1.25 - d / 48)) * fak); }
      if (!bereit) return; if (ball) { // je Bild ein Strahl, reihum neben und ueber den Ball
        const k = nr % 6; quer.set(ball.z - cam.z, 0, cam.x - ball.x).normalize(); ziel.copy(ball).addScaledVector(quer, (k % 3 - 1) * 0.42); ziel.y += k < 3 ? 0.12 : 0.45; strahl.origin.copy(cam); strahl.direction.subVectors(ziel, cam); const weit = strahl.direction.length() * 0.95; strahl.direction.normalize();
        for (const t of T) { if (!t.frei || !t.geo || strahl.distanceSqToPoint(t.kugel.center) > t.kugel.radius ** 2 || cam.distanceTo(t.kugel.center) - t.kugel.radius > weit) continue; lokal.copy(strahl).applyMatrix4(inv.copy(t.m.matrixWorld).invert()); const B = t.geo[0].boundingBox; if (!B.containsPoint(lokal.origin) && (!lokal.intersectBox(B, P) || P.distanceTo(lokal.origin) > weit)) continue; if (verdeckt(t.geo[0], lokal, weit)) t.dicht = nr + 14; } }
      for (const t of T) if (t.frei) { const w = t.dicht > nr ? t.voll : t.frei; if (t.m.material !== w) t.m.material = w; } },
  };
}
