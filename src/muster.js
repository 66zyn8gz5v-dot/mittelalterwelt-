// Gemalte Oberflaechen, alles im Shader: Holz, Stein, Putz und allgemeine Pinselstruktur
export const NOISE = `
float h21(vec2 p){ p = mod(p, 1024.); p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;
const HOLZ = `if (vT.y < -5.) { vec2 q = vT - vec2(20., -20.); float r = length(q + vec2(.03, .02)) + (vn(q * 7. + 40.) - .5) * .05, an = atan(q.y, q.x);
    float ring = abs(fract(r * 15.) - .5) * 2., riss = smoothstep(.035, .0, abs(sin(an * 2.5 + 1.)) * r) * step(.05, r); vec3 h = mix(vec3(.80,.55,.27), vec3(.62,.37,.16), smoothstep(.15, .3, r)) * (.9 + .2 * vn(q * 30. + 50.));
    diffuseColor.rgb = mix(h, h * vec3(.52,.45,.38), max(smoothstep(.55, .95, ring) * .75, riss) * nah); }
  else { vec2 p = vT; vec2 zelle = floor(vec2(p.x * .42, p.y / .42)); float zu = h21(zelle * 3.7 + 11.); vec2 m = (vec2(fract(p.x * .42) - .5, fract(p.y / .42) - .5) - (zu - .5) * .4) * vec2(2.38, .42); float ast = exp(-dot(m * vec2(.8, 2.), m * vec2(.8, 2.)) * 95.) * step(.55, zu);
    // geschnitzte Schwuenge: dunkle Kerbe, daneben ein heller Grat
    float lauf = p.y * 5.2 + (vn(vec2(p.x * .62, p.y * 1.3)) - .5) * 5.2 + (vn(vec2(p.x * 1.9 + 7., p.y * 3.)) - .5) * 1.1 + ast * 2.8, nr = floor(lauf), f = fract(lauf), da = smoothstep(.30, .55, vn(vec2(p.x * .8 + 9., nr * 3.3))), br = .5 + .5 * vn(vec2(p.x * 2.3, nr * 5.1));
    float kerbe = (1. - smoothstep(.0, .13 * br, f)) * da, grat = smoothstep(.09 * br, .17, f) * (1. - smoothstep(.17, .42, f)) * da, fein = vn(vec2(p.x * 3.5, p.y * 95.)), flaeche = vn(vec2(p.x * .55, p.y * 2.1 + 40.));
    vec3 c = diffuseColor.rgb * (.74 + .5 * flaeche); c = mix(c, c * vec3(1.05,.94,.84), smoothstep(.5, .8, vn(p * vec2(.4, 1.2) + 30.)));
    c *= 1. + (fein - .5) * .22 * nah; c = mix(c, c * 1.42 + vec3(.022,.014,.005), grat * .8 * mix(.45, 1., nah)); c = mix(c, c * vec3(.30,.25,.22), kerbe * mix(.35, .95, nah)); c = mix(c, c * vec3(.40,.31,.26), smoothstep(.5, .95, ast)); c *= 1. - .30 * smoothstep(.72, .9, vn(p * vec2(1.6, 4.) + 77.)); diffuseColor.rgb = c; }`;
// Nur Holz; vT = Laengeneinheiten entlang der Maserung, Stirnholz bei v < -5
export const HOLZMUSTER = { vertPars: 'varying vec2 vT;', vert: 'vT = uv;', fragPars: 'varying vec2 vT;' + NOISE, frag: `{ float fw = max(fwidth(vT.x), fwidth(vT.y)), nah = 1. - smoothstep(.012, .06, fw);
  ${HOLZ} }` };
const STEIN = `float st = vn(sp * .9) * .6 + vn(sq * 2.3 + 7.) * .4, ko = vn(sp * 31.) * .5 + vn(sq * 57.) * .5, la = vn(vec2(sq.x * 1.1, sp.y * 6.5 + vn(sq * 1.5) * 2.)), ri = abs(vn(sp * 1.25 + vn(sq * 3.1) * .9 + 13.) - .5), r2 = abs(vn(sq * 3.4 + vn(sp * 6.) * .5 + 41.) - .5);
    diffuseColor.rgb *= (.70 + .52 * st) * (1. + ((ko - .5) * .30 + (la - .5) * .22) * nah); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16,1.0,.82), smoothstep(.45, .75, vn(sq * .8 + 3.)) * .7);
    diffuseColor.rgb *= 1. - .62 * smoothstep(.016, .0, ri) * nah * step(.42, vn(sp * .7 + 21.)) - .35 * smoothstep(.02, .0, r2) * nah * step(.55, vn(sq * 1.3 + 5.)); diffuseColor.rgb *= 1. + .30 * smoothstep(.018, .03, ri) * (1. - smoothstep(.03, .055, ri)) * nah; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.35,.27), smoothstep(.74, .80, vn(sp * 4.3 + 60.) * .7 + vn(sq * 11.) * .3) * .55 * nah);`;
const METALL = `float kr = vn(vec2(sp.x * 90., sq.y * 7.)) * .6 + vn(vec2(sp.x * 23., sq.x * 60.)) * .4, ro = smoothstep(.52, .78, vn(sp * 9.) * .6 + vn(sq * 27.) * .4); diffuseColor.rgb *= (.72 + .55 * kr); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24,.115,.05) * (.7 + .7 * kr), ro * .55);`;
const ORT = 'vec2 sp = vec2(vWo.x + vWo.z * .73, vWo.y * 1.1 + vWo.z * .31), sq = vec2(vWo.z - vWo.x * .61, vWo.y + vWo.x * .27);';
// Fels, mit Moos auf der Oberseite
export const FELSMUSTER = { vertPars: 'varying vec3 vWo, vNo;', vert: `vNo = normal; vWo = position;
  #ifdef USE_INSTANCING
    vNo = normalize(mat3(instanceMatrix) * normal); vWo = (instanceMatrix * vec4(position, 1.)).xyz;
  #endif`, fragPars: 'varying vec3 vWo, vNo;' + NOISE, frag: `{ float fw = length(fwidth(vWo)), nah = 1. - smoothstep(.02, .12, fw); ${ORT} ${STEIN}
  float mo = smoothstep(.80, 1.02, vNo.y + (vn(vWo.xz * 3.1) - .5) * .7 + (vn(vWo.xz * 13.) - .5) * .35 - .12); vec3 mc = mix(vec3(.05,.10,.03), vec3(.155,.23,.07), vn(vWo.xz * 34.) * .6 + vn(vWo.xz * 9.) * .4); diffuseColor.rgb = mix(diffuseColor.rgb, mc, mo * .92); }` };
// Standard fuer alle Bauteile: erkennt am Farbton, was es ist. Kanten und Zylinder aus dem Baukasten tragen Holzkoordinaten (u > 15).
export const DEKO = { vertPars: 'varying vec2 vT; varying vec3 vWo;', vert: 'vT = uv; vWo = position;', fragPars: 'varying vec2 vT; varying vec3 vWo;' + NOISE, frag: `{ vec3 c0 = diffuseColor.rgb; float mx = max(c0.r, max(c0.g, c0.b)), mn = min(c0.r, min(c0.g, c0.b)), sat = (mx - mn) / max(mx, .001), wfw = length(fwidth(vWo)), nah = 1. - smoothstep(.02, .14, wfw); ${ORT}
  bool mark = vT.x > 15.;
  if (mark && c0.r > c0.g * 1.42 && c0.r < c0.g * 5. && c0.g > c0.b * 1.45) { float fw = max(fwidth(vT.x), fwidth(vT.y)); nah = 1. - smoothstep(.012, .06, fw); ${HOLZ} }
  else if (sat < .34 && c0.b > c0.r * 1.05 && mx < .5) { ${METALL} }
  else if (sat < .34 && mx < .66) { ${STEIN} }
  else if (sat < .52 && mn > .26 && c0.r > c0.b) { float w = vn(sp * .55) * .6 + vn(sq * 1.6) * .4, kelle = vn(vec2(sp.x * 3. + sp.y * 2., sp.y * 9. - sp.x * 2.)), ko = vn(sp * 26.); // Putz: Wolken, Kellenstriche, Korn
    diffuseColor.rgb *= (.80 + .30 * w) * (1. + ((kelle - .5) * .20 + (ko - .5) * .12) * nah); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.92,.80,.60), smoothstep(.52, .8, vn(sq * .8 + 17.)) * .6); }
  else { float a = vn(sp * 2.1), b = vn(vec2(sp.x * 16., sq.y * 5.)), k = 0.; if (mark && vT.y > -5.) k = (vn(vec2(vT.x * 2.5, vT.y * 42.)) - .5) * .34; diffuseColor.rgb *= (.84 + .28 * a) * (1. + ((b - .5) * .16 + k) * nah); } }` };

// Baumrinde: tiefe Risse und Platten, bei heller Rinde Birke. C = Laenge um den Stamm, Hoehe aus vWo.y. Farbe kommt aus vColor
export const RINDE = (feld, C) => `if (${feld}) { float C = ${C}, hy = vWo.y, fw = fwidth(hy) + .5 * length(fwidth(vWo.xz)), nah = 1. - smoothstep(.03, .22, fw); vec3 b = vColor.rgb, c; float li = dot(b, vec3(.33));
    if (li > .42) { float st = vn(vec2(C * 1.6, hy * 7.)) * .6 + vn(vec2(C * 5., hy * 22.)) * .4, kn = vn(vec2(C * 1.1 + 5., hy * .9)); c = b * (.82 + .3 * vn(vec2(C * 2., hy * 1.3))); c = mix(c, vec3(.055,.048,.042), smoothstep(.60, .70, st) * .9); c = mix(c, vec3(.05,.042,.036), smoothstep(.70, .80, kn)); c = mix(c, vec3(.16,.13,.10), smoothstep(1.7, .1, hy) * smoothstep(.3, .6, vn(vec2(C * 4., hy * 2.5)))); }
    else { float w = (vn(vec2(C * 1.1, hy * .55)) - .5) * 2.4 + (vn(vec2(C * 3.4, hy * 1.7)) - .5) * .9, l = C * 4.2 + w, id = floor(l), f = abs(fract(l) - .5) * 2., q = hy * 1.25 + h21(vec2(id, 3.)) * 7. + (vn(vec2(C * 6., hy * 2.)) - .5) * .5, g = abs(fract(q) - .5) * 2., platte = smoothstep(.10, .34, 1. - f) * smoothstep(.04, .16, 1. - g), ton = h21(vec2(id, floor(q)));
      float grat = smoothstep(.16, .36, 1. - f) * (1. - smoothstep(.36, .62, 1. - f)), fein = vn(vec2(C * 34., hy * 7.));
      c = b * (.70 + .62 * ton); c *= 1. + (fein - .5) * .55 * nah; c *= mix(1., .86 + .34 * vn(vec2(C * 9., hy * 11.)), nah); c = mix(c, c * 1.5 + .012, grat * .55); c = mix(b * vec3(.20,.17,.15), c, mix(.55 + .45 * platte, platte, nah));
      c = mix(c, vec3(.20,.225,.16) * (.7 + .6 * fein), smoothstep(.66, .80, vn(vec2(C * 2.2 + 30., hy * 1.5))) * .6 * platte); }
    float mo = smoothstep(2.6, .2, hy) * smoothstep(.34, .66, vn(vec2(C * 1.3 + 60., hy * .7)) + .22 * vn(vec2(C * 9., hy * 6.))); c = mix(c, vec3(.075,.125,.035) * (.6 + .9 * vn(vec2(C * 26., hy * 21.))), mo * .85);
    diffuseColor = vec4(c, 1.); }`;

// ---------- Eis, Schnee, Hoehlenstein ----------
const WELTORT = { vertPars: 'varying vec3 vWo, vNo;', vert: 'mat4 wm = modelMatrix;\n#ifdef USE_INSTANCING\n wm = modelMatrix * instanceMatrix;\n#endif\n vWo = (wm * vec4(position, 1.)).xyz; vNo = normalize(mat3(wm) * normal);' };
const FELD = 'varying vec3 vWo, vNo;' + NOISE;
// Eis: tiefes Blau im Inneren, weisse Spruenge, Blaeschen, Reif oben und ein heller Rand zur Kamera hin
export const EISMUSTER = { ...WELTORT, fragPars: FELD, frag: `{ vec3 n = normalize(vNo), bl = normalize(cameraPosition - vWo); float fw = length(fwidth(vWo)), nah = 1. - smoothstep(.02, .16, fw); vec2 sp = vec2(vWo.x + vWo.z * .73, vWo.y * 1.1 + vWo.z * .31), sq = vec2(vWo.z - vWo.x * .61, vWo.y + vWo.x * .27);
  vec2 tief = sp - bl.xy * .35; float w = vn(tief * .9) * .6 + vn(tief * 2.7 + 9.) * .4, r1 = abs(vn(sp * 1.1 + vn(sq * 2.3) * .8 + 3.) - .5), r2 = abs(vn(tief * 2.6 + vn(sq * 4.) * .6 + 31.) - .5), rand = pow(1. - abs(dot(n, bl)), 2.2);
  vec3 c = diffuseColor.rgb * mix(vec3(.42,.62,.80), vec3(1.12,1.10,1.06), w); c = mix(c, vec3(.86,.95,1.), smoothstep(.022, .0, r1) * .75 * step(.35, vn(sp * .6 + 5.))); c = mix(c, vec3(.75,.90,1.), smoothstep(.03, .0, r2) * .35 * nah); c += vec3(.5,.62,.7) * smoothstep(.80, .92, vn(sq * 23.)) * .16 * nah;
  c = mix(c, vec3(.74,.90,1.), rand * .55); float reif = smoothstep(.55, .95, n.y + (vn(vWo.xz * 5.) - .5) * .5); c = mix(c, vec3(.86,.92,.97), reif * .75); diffuseColor.rgb = c; }` };
// Schnee: weiche Verwehungen, blaue Schatten, einzelne Glitzerpunkte; an steilen Stellen kommt blaues Eis durch
export const SCHNEEMUSTER = { ...WELTORT, fragPars: FELD + 'uniform float uTime;', frag: `{ vec3 n = normalize(vNo), bl = normalize(cameraPosition - vWo); float fw = length(fwidth(vWo.xz)), nah = 1. - smoothstep(.012, .07, fw), d = vn(vWo.xz * vec2(.55, 1.5) + vn(vWo.xz * .4) * 2.), rip = vn(vec2(vWo.x * 1.1 + vWo.z * .5, vWo.z * 4.6 - vWo.x * 1.6) + vn(vWo.xz * .9) * 1.6), ko = vn(vWo.xz * 60.) * .5 + vn(vWo.xz * 23.) * .5;
  vec3 s = mix(vec3(.60,.71,.84), vec3(.90,.93,.96), .35 + .45 * d + (rip - .5) * .35); s *= 1. + (ko - .5) * .16 * nah; vec2 z = vWo.xz * 26.; vec2 id = floor(z); float g = step(.972, h21(id)) * smoothstep(.32, .05, length(fract(z) - .5)) * pow(.5 + .5 * sin(h21(id + 7.) * 40. + dot(bl, vec3(17., 9., 23.)) * 3.), 6.); s += g * 1.1 * (1. - smoothstep(.004, .02, fw));
  float steil = 1. - smoothstep(.50, .74, n.y + (vn(vWo.xz * .8 + vWo.y * .5) - .5) * .25), sch = vn(vec2(vWo.y * 2.6 + vn(vWo.xz * .3) * 3., (vWo.x + vWo.z) * .12)), ri = abs(vn(vec2((vWo.x - vWo.z) * .85, vWo.y * .16 + 9.)) * .8 + vn(vec2((vWo.x - vWo.z) * 2.6, vWo.y * .5)) * .2 - .5); vec3 e = mix(vec3(.16,.38,.55), vec3(.46,.70,.84), sch); e = mix(e, vec3(.72,.88,.96), smoothstep(.022, .0, ri) * .55); s = mix(s, e, steil); diffuseColor.rgb = s * vColor.rgb; }` };
// Hoehlenstein: grosse Schichten, nasse dunkle Bahnen, Sinter und etwas Moosglimmen am Boden
export const HOEHLENSTEIN = { ...WELTORT, fragPars: FELD, frag: `{ vec3 n = normalize(vNo); float fw = length(fwidth(vWo)), nah = 1. - smoothstep(.03, .25, fw), an = atan(vWo.z, vWo.x) * 26.; vec2 q = mix(vec2(an, vWo.y), vWo.xz, smoothstep(.5, .8, abs(n.y))); float a = vn(q * .35) * .55 + vn(q * 1.1 + 4.) * .3 + vn(q * 3.7 + 8.) * .15, sc = vn(vec2(q.x * .10, vWo.y * 1.5 + vn(q * .22) * 1.6)), ri = abs(vn(q * vec2(.62, .5) + 13.) * .82 + vn(q * 2.7) * .18 - .5) + .05 * step(vn(q * .3 + 50.), .5), r2 = abs(vn(q * 1.7 + 2.) * .8 + vn(q * 6.) * .2 - .5) + .06 * step(vn(q * .6 + 20.), .55), ko = vn(q * 17.) * .5 + vn(q * 41.) * .5, na = smoothstep(.55, .8, vn(vec2(q.x * .9, q.y * .12 + 30.)));
  vec3 c = mix(vec3(.105,.088,.082), vec3(.30,.245,.20), a * .7 + sc * .4); c *= 1. + (ko - .5) * .45 * nah; c *= 1. - .34 * smoothstep(.014, .0, ri); c *= 1. - .35 * smoothstep(.018, .0, r2) * nah; c *= 1. + .30 * smoothstep(.014, .024, ri) * (1. - smoothstep(.024, .045, ri)); c *= .78 + .44 * vn(q * 9.); c = mix(c, c * vec3(.45,.55,.68), na * .7 * (1. - smoothstep(.6, .9, n.y))); diffuseColor.rgb = c * vColor.rgb; }` };
// Leuchtender Kristall: ohne Licht gerechnet, Flaechen verschieden hell, innen pulsierend
export const KRISTALL = { see: false, ...WELTORT, fragPars: FELD + 'uniform float uTime;', frag: `{ vec3 n = normalize(vNo), bl = normalize(cameraPosition - vWo); float f = abs(dot(n, bl)), ad = vn(vec2(vWo.x + vWo.z, vWo.y) * 5. - bl.xy * 1.4), pu = .85 + .15 * sin(uTime * 1.1 + vWo.x * 1.7 + vWo.z); vec3 c = diffuseColor.rgb; c = c * (.34 + .72 * f * f + .45 * ad) * pu + c * pow(1. - f, 3.) * .9; c += vec3(.55) * smoothstep(.74, .86, ad) * .5; diffuseColor.rgb = c; }` };
