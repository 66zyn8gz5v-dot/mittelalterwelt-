// Setzt die erste, frei erfundene Waldkarte zusammen
import * as K from './karte.js';
import * as N from './natur.js';
import { U } from './bau.js';
import { life } from './leben.js';
import * as G from './bauten.js';
import { bauBahn } from './minigolf.js';
import { MG, B1, B2, B3, B4, B5, B6 } from './minigolfplan.js';
import { bahn1 } from './bahn1.js';
import { bahn2, bahn3 } from './bahnen.js';
import { waldthema, waldstil } from './waldbahnen.js';
import { bahnAusPlan } from './bahnwerk.js';
export async function bauen(scene, mobile, renderer, pause) {
  K.hindernisse('wald'); N.initTextures(); const maske = U.uMask.value, hoehe = U.uHeight.value, sky = N.sky(scene, mobile); N.terrain(scene); N.water(scene); await pause('Der Wald wächst …');
  const { glow } = G.buildings(scene); await pause('Die Bahn wird gebaut …'); const minis = [[B1, bahn1], [B2, bahn2], [B3, bahn3], [B4], [B5], [B6]].map(([P, f]) => bauBahn(scene, G, glow, P, f || bahnAusPlan(P, waldthema()), f ? {} : waldstil())); await pause('Der Wald wächst …'); N.forest(scene, mobile); await pause('Gleich geht es los …');
  const setGrass = N.grass(scene, mobile), daten = { K, feuer: G.feuer, rauch: G.rauch, lampen: G.lampen };
  return { K, daten, bahnen: minis.map(m => m.b), glow, sky, setGrass, live: life(scene, mobile, daten), aktiv() { K.hindernisse('wald'); U.uMask.value = maske; U.uHeight.value = hoehe; U.uMitte.value.set(0, 0); U.uM.value.set(1 / K.SIZE, 0.5); U.uHBasis.value = 0; }, ortswechsel() {},
    bild(f, t, dt, cam, q, golf) { minis.forEach(m => m.bild(t, dt, f, golf === m.b)); N.updateChunks(cam, q); G.drehend.forEach(m => { m.rotation.z -= dt * 0.55; }); G.schwingend.forEach(([m, a], i) => { m.rotation.z = Math.sin(t * 1.7 + i) * a; m.rotation.x = Math.sin(t * 1.3 + i * 2) * a * 0.6; }); },
    titel(camera, t) { const a = -1.75 + Math.sin(t * 0.05) * 0.55, r = 19 + Math.sin(t * 0.07) * 2, [bx, bz] = B1.welt(-4, 2); camera.position.set(bx + Math.sin(a) * r, MG.y + 4.6 + Math.sin(t * 0.1) * 0.8, bz + Math.cos(a) * r); camera.lookAt(bx, MG.y + 0.8, bz); if (innerWidth > 700) camera.rotateY(0.24); else camera.rotateX(-0.42); return { x: MG.x, y: MG.y, z: MG.z }; } };
}
