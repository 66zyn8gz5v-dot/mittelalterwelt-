// Grundrisse fuer Eisberg und Hoehle. Reine Daten
import { weg } from './bahnbau.js';
export const E1 = weg({ id: 'eis1', name: 'Bahn 1', par: 7, saat: 21, tipp: 'Rechts in der ersten Bucht steht ein Schlitten. Rollt der Ball hinein, geht es bergab.', x: 0, z: 12, yaw: 0, su: 19, sv: 12, r: 14,
  start: [-17, 7, 0, 0.3], schritte: [['g', 5], ['raum', 4.4, 2.6], ['g', 4], ['g', 3, 0.7], ['g', 8], ['r'], ['g', 4.2], ['r'], ['g', 3], ['g', 3, -0.7], ['g', 6], ['raum', 4, 2.5], ['g', 2.5], ['l'], ['g', 3], ['l'], ['g', 8], ['g', 3, 0, { glatt: 1 }], ['raum', 7, 2.7], ['loch', 1.9, -0.8]],
  luecken: [[-9.8, 4.4, 0.62]], neben: [{ a: [-9.8, 4.42, 0.3], b: [-9.8, 3.72, 0.27], w: 0.55 }] });
export const E2 = weg({ id: 'eis2', name: 'Bahn 2', par: 5, saat: 52, tipp: 'Auf der zweiten Stufe führt ein schmales Brett direkt hinunter zum Loch.', x: 1, z: -13, yaw: 0, su: 17, sv: 9, r: 12,
  start: [15, 5, 2, 2.6], schritte: [['g', 5], ['g', 4, -0.9], ['g', 2], ['g', 4, -0.9], ['g', 3], ['raum', 4.4, 2.6], ['g', 3], ['l'], ['g', 3.6], ['l'], ['g', 4], ['g', 2.2, 0.6], ['luft', 2.2, -0.6], ['g', 4], ['raum', 6.6, 2.7], ['loch', 1.8, -0.7]],
  luecken: [[5, 3.6, 0.6], [5, 1.3, 0.6]], neben: [{ a: [-4.2, -1.4, 1.4], b: [-2, -1.4, 0.8], w: 0.85 }, { a: [5, 3.62, 1.7], b: [5, 1.28, 0.81], w: 0.5 }] });
export const H1 = weg({ id: 'hoehle1', name: 'Bahn 1', par: 7, saat: 63, tipp: 'Rechts hinter den Stampfern wartet eine Lore.', x: -2, z: 6, yaw: 0, su: 19, sv: 13, r: 14,
  start: [-14, -8, 0, 0.3], schritte: [['g', 5], ['raum', 5, 2.6], ['g', 5], ['l'], ['g', 7], ['l'], ['g', 3, 0.8], ['g', 6], ['r'], ['g', 2.6], ['r'], ['g', 9], ['g', 4, -0.8], ['raum', 5, 2.6], ['g', 1.5], ['r'], ['g', 5], ['raum', 6.5, 2.7], ['loch', 1.8, 0.6]],
  luecken: [[3.8, -4, 0.62]], neben: [{ a: [3.78, -4, 0.3], b: [4.5, -4, 0.27], w: 0.55 }] });
export const H2 = weg({ id: 'hoehle2', name: 'Bahn 2', par: 5, saat: 88, tipp: 'Mitten durch den alten Drachen, dann mit Schwung über die Kluft.', x: 0, z: -15, yaw: 0, su: 17, sv: 8, r: 12,
  start: [-15, 4, 0, 1.2], schritte: [['g', 5], ['g', 3, -0.6], ['g', 8], ['raum', 5, 2.6], ['g', 2], ['r'], ['g', 3.4], ['r'], ['g', 5], ['g', 2.4, 0.5], ['luft', 2, -0.5], ['g', 4], ['raum', 6.6, 2.7], ['loch', 1.9, 0.8]],
  neben: [{ a: [0.6, -2.2, 1.1], b: [-1.4, -2.2, 0.6], w: 0.85 }] });
