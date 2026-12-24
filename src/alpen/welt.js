// Setzt die Neuschwanstein-Karte zusammen
import * as K from './karte.js';
import * as N from './natur.js';
import * as G from './bauten.js';
import * as Alt from '../natur.js';
import { life } from '../leben.js';
import { tiere } from './dorf.js';
import { Bau, toon } from '../bau.js';
import { bahnenBauen, lage } from './bahnen.js';
import { hindernisse } from '../karte.js';
export async function bauen(scene, mobile, renderer, pause) {
  hindernisse('alpen'); K.setBelegt(G.belegt);
  let n = 0; const { glow } = G.bauen(scene), bahnen = bahnenBauen(scene); for (const b of bahnen) b.lage = p => lage(b, p); const vieh = tiere(scene, toon, Bau, K.rng(9)); await pause('Der Wald wächst …');
  const land = N.gelaende(scene); land.aktiv(); land.update(K.BURG.x, K.BURG.z, true); N.gewaesser(scene); await pause('Der Wald wächst …');
  const wald = N.wald(scene, mobile, renderer, G.belegt); wald.update(K.BURG.x, K.BURG.z, true); await pause('Gleich geht es los …');
  const sky = Alt.sky(scene, mobile, false), setGrass = Alt.grass(scene, mobile), daten = { K, feuer: G.feuer, rauch: G.rauch, lampen: G.lampen, folgt: true };
  return { K, daten, bahnen, glow, sky, setGrass, live: life(scene, mobile, daten), aktiv() { hindernisse('alpen'); land.aktiv(); },
    ortswechsel(x, z) { G.sicht(x, z); land.update(x, z, true); wald.update(x, z, true); }, bild(f, t, dt, cam) { land.update(f.x, f.z); wald.update(f.x, f.z); vieh(t, f); if (cam && n++ % 12 === 0) G.sicht(cam.x, cam.z); }, baeume: wald.zahl,
    titel(camera, t) { const a = t * 0.02 + 0.9, c = K.BURG, r = 470 + Math.sin(t * 0.05) * 60; camera.position.set(c.x + Math.sin(a) * r, c.hi + 110 + Math.sin(t * 0.07) * 25, c.z - Math.cos(a) * r); camera.lookAt(c.x - 20, c.hi + 28 - (camera.aspect < 1 ? 150 : 45), c.z + 10); return { x: c.x, y: c.hi, z: c.z }; } };
}
