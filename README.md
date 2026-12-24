# mittelalterwelt-

Eine mittelalterliche Waldwelt im Zeichentrickstil, gesehen aus der Höhe eines Golfballs. Sie ist die Grundlage für ein Golfspiel nach Art von „Golf With Your Friends“.

**Starten:** Der Ordner braucht einen kleinen Webserver, zum Beispiel `python3 -m http.server`, dann `http://localhost:8000` öffnen. Es gibt keinen Bauschritt.

**Golf:** Maus ziehen oder A und D zum Zielen, Leertaste oder Schlagknopf halten und loslassen zum Schlagen, R setzt zurück (ein Strafschlag).

**Freies Rollen:** W A S D rollen, Leertaste hüpfen, Umschalt schneller, Maus ziehen umschauen, Mausrad zoomen. Am Handy links ziehen zum Rollen, rechts ziehen zum Umschauen.

| Datei | Inhalt |
|---|---|
| `src/minigolf.js` | Minigolfbahn: Banden, Hindernisse, Abkürzungen, Haus, Deko, Tiere |
| `src/holzwerk.js` | Grobe Balken, Stümpfe, Felsen, Grasbüschel, Blumen |
| `src/minigolfplan.js` | Grundriss der Bahn als reine Daten |
| `src/golf.js` | Zielen, Schlagen, Zählen, Einlochen |
| `src/karte.js` | Höhen, Wege, Bach, Lichtungen, Hindernisse, Stege |
| `src/bau.js` | Baukasten für Formen und Zeichentrick-Material |
| `src/natur.js` | Gelände, Bäume, Gras, Wasser, Himmel |
| `src/bauten.js` | Burg, Dorf, Mühle, Baumwipfelpfad |
| `src/leben.js` | Tiere, Feuer, Rauch, Klang |
| `src/main.js` | Ballphysik, Kamera, Bedienung |

Der Plan steht in [KONZEPT.md](KONZEPT.md).

## Karten
- **Wald mit Minigolfbahn** (`src/waldwelt.js`): das aktuelle Spiel.
- **Neuschwanstein** (`src/alpen/`): zurückgestellt, nicht mehr im Menü. Nur noch über `?karte=alpen` erreichbar.

Kartendaten © OpenStreetMap-Mitwirkende (ODbL) über Overture Maps. Höhendaten: Terrain Tiles (Mapzen; EU-DEM, SRTM). Bodenarten: ESA WorldCover.
