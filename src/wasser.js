// Ein Wasser fuer alle Welten: kleine Wellen, Spiegelung des Himmels, Sonnenglitzern, klares Flachwasser mit Lichtnetzen, Schaum am Ufer
import * as THREE from 'three';
import { patch } from './bau.js';
import { NOISE } from './muster.js';
// p: Ort in Metern, k: Staerke. Liefert die Neigung der Oberflaeche
export const WELLEN = `
float wfern = 1.; // 1 nah, 0 fern: feine Wellen verschwinden, bevor sie flimmern
float wh(vec2 p){ vec2 q = p + .35 * vec2(vn(p * .5 + uTime * .13), vn(p.yx * .5 - uTime * .11)); return vn(q * .55 + uTime * vec2(.30,.17)) * .50 + vn(mat2(.8,.6,-.6,.8) * q * 1.35 - uTime * vec2(.38,.29)) * .27 + vn(mat2(.6,-.8,.8,.6) * q * 3.1 + uTime * vec2(.62,-.47)) * .15 * wfern + vn(q * 7.3 - uTime * vec2(-.7,.9)) * .06 * wfern * wfern; }
vec3 wnorm(vec2 p, float k){ float e = .07, h = wh(p); return normalize(vec3((h - wh(p + vec2(e, 0.))) / e * k, 1., (h - wh(p + vec2(0., e))) / e * k)); }
vec3 wspiegel(vec3 r){ r.y = abs(r.y) + .015; vec3 c = mix(uHimU, uHimO, 1. - exp(-r.y * 3.2)); vec2 q = r.xz / (r.y + .22) * 1.2 + uTime * .012; float w = vn(q) * .55 + vn(q * 2.3 + 5.) * .3 + vn(q * 5.1) * .15; return mix(c, uSonF * mix(vec3(.92,.95,1.), vec3(.30,.34,.44), uNight), smoothstep(.52, .78, w) * smoothstep(.02, .3, r.y) * .6); }
float wnetz(vec2 p){ vec2 v = .5 * vec2(vn(p * 1.3 + uTime * .25), vn(p.yx * 1.3 - uTime * .22)); float a = 1. - abs(vn(p * 2.1 + v * 1.8 + uTime * .16) - vn(p * 1.9 - v * 1.6 - uTime * .14 + 7.)) * 1.6; return pow(clamp(a, 0., 1.), 9.); }
`;
export const WASSERPARS = 'uniform float uTime, uNight; uniform vec3 uHimO, uHimU, uSonR, uSonF;' + NOISE + WELLEN;
const v3 = a => `vec3(${a.map(k => k.toFixed(3))})`, f2 = v => v.toFixed(3);
// flach, tief: Eigenfarbe; truebe: wie schnell der Grund verschwindet; welle: Rauheit; spiegel: Anteil der Spiegelung; glanz: Sonnenglitzern
export function wasserstoff(K, y, { flach = [0.10, 0.46, 0.44], tief = [0.012, 0.13, 0.20], truebe = 0.75, welle = 0.55, schaum = 1, spiegel = 1, glanz = 1, netz = 1, gross = 1, eigen = 0 } = {}) {
  const n = K.RES + 1, d = new Uint8Array(n * n); for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, (y - K.heights[i]) / 5 * 255)); const tx = new THREE.DataTexture(d, n, n, THREE.RedFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.unpackAlignment = 1; tx.needsUpdate = true;
  const mat = patch(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), { see: false, vertPars: 'varying vec3 vWp;', vert: 'vWp = (modelMatrix * vec4(position, 1.)).xyz;', fragPars: 'varying vec3 vWp; uniform sampler2D uTief;' + WASSERPARS, frag: `{ vec2 p = vWp.xz; vec3 bl = cameraPosition - vWp; float weit = length(bl); bl /= weit; float te = max(abs(p.x), abs(p.y)) > ${f2(K.HALF * 0.995)} ? 5. : texture2D(uTief, (p / ${f2(K.SIZE)} + .5) * ${f2(K.RES / (K.RES + 1))} + ${f2(0.5 / (K.RES + 1))}).r * 5.;
    wfern = 1. - smoothstep(.04, .30, length(fwidth(p))); float ruhig = smoothstep(.0, .5, te), k = ${f2(welle)} * (.35 + .65 * ruhig) / (1. + weit * .03 + length(fwidth(p)) * 3.); vec3 no = wnorm(p * ${f2(gross)}, k); no = normalize(no + vec3((vn(p * .11 + uTime * .05) - .5), 0., (vn(p.yx * .13 - uTime * .04) - .5)) * .10);
    float fr = .02 + .98 * pow(1. - clamp(dot(no, bl), 0., 1.), 5.); fr = clamp(fr * ${f2(spiegel)}, 0., .92); float weg = te / max(.32, bl.y); vec3 tag = mix(vec3(1.), vec3(.13,.18,.32), uNight);
    vec3 koer = mix(${v3(flach)}, ${v3(tief)}, 1. - exp(-te * .85)) * (.82 + .5 * wh(p * .7)); float dichte = 1. - exp(-weg * ${f2(truebe)});
    float ln = wnetz(p + no.xz * te) * exp(-te * 1.1) * smoothstep(.02, .2, te) * ${f2(netz)} / (1. + weit * .05); koer += vec3(.55,.85,.70) * ln * .55; dichte = max(dichte, ln * .45);
    koer += ${v3(flach)} * pow(max(0., dot(bl.xz, -normalize(uSonR.xz + 1e-3))), 2.) * smoothstep(.45, .75, wh(p)) * .5; koer *= mix(tag, vec3(1.), ${f2(eigen)});
    vec3 rf = reflect(-bl, no), hi = wspiegel(rf); float gl = max(0., dot(rf, normalize(uSonR))); vec3 so = uSonF * (pow(gl, 420.) * 5. + pow(gl, 60.) * .35) * ${f2(glanz)};
    float a = dichte * (1. - fr) + fr; vec3 c = (koer * dichte * (1. - fr) + hi * fr) / max(a, .001); float gs = max(so.r, so.g); c += so / max(a, .25); a = clamp(a + gs, 0., 1.);
    float bz = vn(p * 7. + no.xz * 2. + uTime * .3) * .6 + vn(p * 19. - uTime * .4) * .4, zug = sin(te * 13. - uTime * .9 + vn(p * .5) * 6.), sm = smoothstep(.10, .0, te - .05 * zug) * smoothstep(.30, .62, bz + .25) + smoothstep(.65, .98, zug) * smoothstep(.55, .12, te) * smoothstep(.48, .72, bz) * .7; sm = clamp(sm, 0., 1.) * ${f2(schaum)};
    c = mix(c, vec3(.93,.96,.95) * mix(tag, vec3(1.), ${f2(eigen)}), sm); a = max(a, sm * .9) * smoothstep(.0, .035, te); diffuseColor = vec4(c, a); }` });
  const alt = mat.onBeforeCompile; mat.onBeforeCompile = s => { alt(s); s.uniforms.uTief = { value: tx }; }; return mat; }
