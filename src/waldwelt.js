// Setzt die erste, frei erfundene Waldkarte zusammen
import * as K from './karte.js';
import * as N from './natur.js';
import { U } from './bau.js';
import { life } from './leben.js';
import * as G from './bauten.js';
import { minigolf } from './minigolf.js';
import { MG } from './minigolfplan.js';
export async function bauen(scene, mobile, renderer, pause) {
  K.hindernisse('wald'); N.initTextures(); const maske = U.uMask.value, hoehe = U.uHeight.value, sky = N.sky(scene, mobile); N.terrain(scene); N.water(scene); await pause('Der Wald wächst …');
  const { glow } = G.buildings(scene); await pause('Die Bahn wird gebaut …'); const mini = minigolf(scene, G, glow); await pause('Der Wald wächst …'); N.forest(scene, mobile); await pause('Gleich geht es los …');
  const setGrass = N.grass(scene, mobile), daten = { K, feuer: G.feuer, rauch: G.rauch, lampen: G.lampen };
  return { K, daten, bahnen: [mini.b], glow, sky, setGrass, live: life(scene, mobile, daten), aktiv() { K.hindernisse('wald'); U.uMask.value = maske; U.uHeight.value = hoehe; U.uMitte.value.set(0, 0); U.uM.value.set(1 / K.SIZE, 0.5); U.uHBasis.value = 0; }, ortswechsel() {},
    bild(f, t, dt, cam, q, golf) { mini.bild(t, dt, f, golf); N.updateChunks(cam, q); G.drehend.forEach(m => { m.rotation.z -= dt * 0.55; }); G.schwingend.forEach(([m, a], i) => { m.rotation.z = Math.sin(t * 1.7 + i) * a; m.rotation.x = Math.sin(t * 1.3 + i * 2) * a * 0.6; }); },
    titel(camera, t) { const a = t * 0.05 + 2.6, r = 21 + Math.sin(t * 0.07) * 4; camera.position.set(MG.x + Math.sin(a) * r, MG.y + 9 + Math.sin(t * 0.1) * 2, MG.z + Math.cos(a) * r); camera.lookAt(MG.x, MG.y + 0.5, MG.z); return { x: MG.x, y: MG.y, z: MG.z }; } };
}
