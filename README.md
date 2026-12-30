# mittelalterwelt-

Eine mittelalterliche Waldwelt im Zeichentrickstil, gesehen aus der Höhe eines Golfballs. Sie ist die Grundlage für ein Golfspiel nach Art von „Golf With Your Friends“.

**Starten:** Der Ordner braucht einen kleinen Webserver, zum Beispiel `python3 -m http.server`, dann `http://localhost:8000` öffnen. Es gibt keinen Bauschritt.

**Golf:** Wie eine Schleuder: irgendwo auf den Bildschirm drücken, nach hinten ziehen, loslassen. Der Ball fliegt entgegen der Zugrichtung, je weiter gezogen, desto kräftiger. Zwei Finger, rechte Maustaste oder A und D drehen die Sicht; die Kamera folgt sonst dem Verlauf der Bahn. Leertaste halten geht auch, R setzt zurück (ein Strafschlag). Alles Weitere steckt im Menüknopf oben links.

**Freies Rollen:** W A S D rollen, Leertaste hüpfen, Umschalt schneller, Maus ziehen umschauen, Mausrad zoomen. Am Handy links ziehen zum Rollen, rechts ziehen zum Umschauen.

| Datei | Inhalt |
|---|---|
| `src/minigolf.js` | Baukasten für Bahnen: Banden, Rasen, Teich, Schild, bewegte Klötze, Häuschen, Spielregeln |
| `src/bahnbau.js`, `src/weltenplan.js` | Bahnen aus Wegbeschreibungen, Grundrisse aller Umgebungen außer Wald |
| `src/bahnwerk.js`, `src/waldbahnen.js` | Hindernisse und Abkürzungen aus dem Plan, Aussehen der Waldbahnen 4 und 5 |
| `src/weltenbau.js` | Gemeinsamer Baukasten für Umgebungen: Gelände, Meer, Himmel, Streuung |
| `src/pirateninsel.js`, `src/wolkenwelt.js`, `src/spukwelt.js`, `src/vulkanwelt.js`, `src/wuestenwelt.js`, `src/seewelt.js`, `src/hochland.js`, `src/turnier.js` | Pirateninsel, Wolkenreich, Spukmoor, Vulkan, Wüste, Unterwasserwelt, Hochland mit langen Bahnen, Turnierplatz (Action-Golf) |
| `src/action.js` | Sprungbrett, Looping, Prelltrommel, Stechpuppe, Katapult |
| `src/ballmode.js`, `src/huete.js` | Ballmuster und Auswahl, alle Hüte mit ihren Stoffen |
| `src/schiffbau.js`, `src/wasser.js`, `src/windgras.js` | Schiffe und Wracks aus einzelnen Planken, Wasser für alle Welten, Gras, Schilf und Tang |
| `src/wasser.js` | gemeinsames Wasser aller Welten |
| `src/hindernisse.js` | Stampfer, Drehkreuz, Mitfahrt, Lore, Schlitten |
| `src/eiswelt.js`, `src/hoehlenwelt.js`, `src/kleinkarte.js` | Die Umgebungen Eisberg und Höhle samt Gelände |
| `src/bahn1.js`, `src/bahnen.js` | Inhalt von Bahn 1 sowie Bahn 2 und 3 |
| `src/muster.js` | Gemalte Oberflächen: Holz, Fels, Metall, Putz |
| `src/pflanzen.js` | Gemaltes Gras, Blumen, Farn, Klee |
| `src/requisiten.js` | Heu, Wagen, Wäsche, Rauch |
| `src/form.js` | Weiche Körper aus Querschnitten (für Hüte) |
| `src/holzwerk.js` | Grobe Balken, Stümpfe, Felsen, Grasbüschel, Blumen |
| `src/minigolfplan.js` | Grundrisse der Bahnen als reine Daten |
| `src/golf.js` | Zielen, Schlagen, Zählen, Einlochen |
| `src/karte.js` | Höhen, Wege, Bach, Lichtungen, Hindernisse, Stege |
| `src/bau.js` | Baukasten für Formen und Zeichentrick-Material |
| `src/natur.js` | Gelände, Bäume, Gras, Wasser, Himmel |
| `src/bauten.js` | Burg, Mühle, Baumwipfelpfad |
| `src/leben.js` | Feuer, Rauch, Blätter |
| `src/klang.js` | Abschlag, Bande, Loch, Abspielen der Musik; enthält auch die Noten, aus denen die Dateien entstanden sind |
| `#ergebnis` in `index.html`, `tafelAuf` in `src/main.js` | Ergebnistafel am Ende einer Welt, allein und gegeneinander |
| `src/kacheln.js` | Leistung: zerlegt große Netze in Kacheln, zeichnet nur Sichtbares, vereinfacht Fernes |
| `musik/`, `filme/` | fertige Musik je Welt; Standbild und kurzer Film je Welt für das Startmenü, damit es sofort da ist |
| `src/main.js` | Ballphysik, Kamera, Bedienung |

Der Plan steht in [KONZEPT.md](KONZEPT.md).

## Karten
- **Wald mit drei Minigolfbahnen** (`src/waldwelt.js`): das aktuelle Spiel.
- **Neuschwanstein** (`src/alpen/`): zurückgestellt, nicht mehr im Menü. Nur noch über `?karte=alpen` erreichbar.

Kartendaten © OpenStreetMap-Mitwirkende (ODbL) über Overture Maps. Höhendaten: Terrain Tiles (Mapzen; EU-DEM, SRTM). Bodenarten: ESA WorldCover.
