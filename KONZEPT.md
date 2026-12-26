# Konzept

## Aktueller Stand: Minigolf im Wald
Entscheidung vom 24.12.2026: Neuschwanstein wird nicht mehr gebraucht. Stattdessen echte Minigolfbahnen mit Holzbanden, kleinen Hindernissen und viel Detail drumherum. Die Bahn selbst bleibt frei, die Umgebung ist voll.

Drei Bahnen liegen auf einer Karte mitten im Wald, jede in Sichtweite der anderen. Kein Dorf.

- **Bahn 1** (Par 8): Windmühle mit Tunnel, zwei halbe Stämme, Kehre mit Hügel, Fachwerkhäuschen im Minigolfstil mit Tunnel, bewegte Holzklötze, Pendel, Drehkreuz, Fässchen, Burgtor mit Fallgitter. Abkürzungen: Holzgasse zum Eimer am Seil, schmaler Balken über den Teich.
- **Bahn 2** (Par 5): Hügel, hohler Stamm, zwei Reihen Stampfer. Abkürzung: Floß über den Teich.
- **Bahn 3** (Par 5): Hangbahn in Stufen, Schieber, Drehkreuz, Fässchen. Abkürzung: Katapult aufs Grün.

Aussehen (Vorgabe vom 24.12.2026, Vorbild ist das Titelbild von „Golf With Your Friends“): rustikal, matt, eher dunkel, nicht fröhlich bunt und nicht zu sauber. Gras sind weiche gemalte Büschel, keine Halme. Holz mittelbraun mit großen geschnitzten Schwüngen, Felsen dunkel und kantig mit Moos. Schilder sind ein schiefes Brett am Pfosten, darauf nur „Bahn 1“ und „Par 8“.

Ball: Hut, Muster und Farbe sind frei kombinierbar. Gegeneinander: 2 bis 4 Leute an einem Gerät.

Über den Banden liegt ein unsichtbarer Schutz, damit der Ball selten hinausfliegt. Draußen gibt es einen Strafschlag.

## Weitere Umgebungen
- **Eisberg**: Insel im Nordmeer, eingefrorenes Schiff, Schneefall, nachts Polarlicht. Bahn 1 (Par 7): Schneemänner, Iglu, gleitende Eisblöcke, Eistor, Eiszapfen-Stampfer, Glatteis; Abkürzung mit dem Schlitten. Bahn 2 (Par 5): Stufen hinab, Brücke über die Kluft; Abkürzung über ein schmales Brett.
- **Höhle**: Tropfsteine, leuchtende Kristalle, See, altes Bergwerk. Bahn 1 (Par 7): Kristalle, Stampfer, fahrende Loren, Stollen; Abkürzung mit der Lore. Bahn 2 (Par 5): durch das Drachengerippe, Goldhaufen, Brücke über die Kluft.
- Bahnverläufe stehen als kurze Wegbeschreibung in `src/weltenplan.js`; Banden und Stufen entstehen daraus von selbst.

- Jede Umgebung hat jetzt sechs Bahnen, zusammen 66. Die Höhle ist dafür gewachsen, Bahn 6 im Wald liegt unter dem Baumhaus.
- **Pirateninsel** (6 Bahnen): Palmen, Totenkopffelsen, Schiff; Abkürzungen mit der Kanone.
- **Wolkenreich** (6): schwebende Inseln mit Marmorbahnen, Tempel, Ballons, Regenbogen.
- **Spukmoor** (6): nebliger Friedhof, Spukhaus, Sensenpendel, Särge; ein Gespenst trägt den Ball.
- **Vulkan** (6): Basaltbahnen über dem Lavasee, Zwergenschmiede, Geysir als Abkürzung. Feuer ist nicht der Favorit, deshalb bleibt es bei einer Welt.
- **Wüste** (6): Pyramiden, Tempelruine mit Sphinx, Oase mit Zelten. Bahn 6 führt durch eine begehbare Pyramide: innen Fackeln, Säulen und Sarkophage, die Außenhülle wird unsichtbar, sobald der Ball drin ist. Treibsand (`zaeh` im Bahnplan) bremst den Ball stark. Abkürzungen: fliegender Teppich auf Bahn 1, Sandwirbel auf Bahn 5.
- **Unterwasserwelt** (6): Korallenriff, versunkener Tempel, gesunkenes Schiff, Lichtnetze auf allem (`unterWasser` in `bau.js`). Strömungen schieben den Ball. Abkürzungen: U-Boot auf Bahn 1, Blasenquelle auf Bahn 5. Keine Fische, weil Tiere auf Wunsch entfernt sind.
- **Hochland** (6): die Welt der langen Bahnen (73 bis 120 m, Par 5 bis 8). Heidehügel, langer See mit Steg und Kahn, Burgruine, Steinkreis, Trockenmauern, Kiefern und Birken. Das Gelände schmiegt sich an die Bahnhöhe an (`bahnhoehe` in `src/hochland.js`). Abkürzung: Kanone auf Bahn 5.
- **Turnierplatz / Action-Golf** (6): Stechbahn, Tribünen, Zelte und Burg. Schwungpfeile, Sprungbretter über Gräben (werfen immer sicher hinüber), Loopings, Prelltrommeln (der Stoß wird je Schlag schwächer), Stechpuppen und ein Katapult als Abkürzung auf Bahn 3 und 6. Bauteile in `src/action.js`; was den Ball trägt, steht in `W.reiter`.
- Alle Welten teilen sich ein Wasser (`src/wasser.js`): Wellen, Himmelsspiegelung, Sonnenglitzern, klares Flachwasser, Schaum am Ufer. Wunsch: recht realistisch.

Tiere sind auf Wunsch entfernt, der Waldboden ist überwiegend Rasen.

Der Rest dieses Dokuments beschreibt die ältere Planung.

## Festgelegt
- Der Spieler ist der Golfball. Gespielt wird in 3D mit Banden, Kollision und Einlochen, ähnlich wie „Golf With Your Friends“.
- Zuerst entsteht die große Version: realistisch kleiner Ball, riesige Bäume, Weitblick. Eine Minigolf-Version mit kleinerer Burg folgt später.
- Stil: leichter Zeichentrick mit bewegtem Gras und viel Liebe zum Detail, auch neben der Bahn. In der Ferne darf es einfacher sein.
- Himmel eher realistisch. Tannenzweige und Laub etwas feiner als reiner Zeichentrick, aber nicht übertrieben. Viel Bewegung durch Wind.
- Die Bahnen sind breit. Innen liegt kurzer Golfrasen, die Banden sind Steinmauern oder Holzbalken, außen wächst hoher Waldrasen oder liegt Waldboden.
- Gespielt wird im Wald, auf dem Weg zur Burg und in der Burg. Die Burg ist groß und verwinkelt, ihre Gänge sind selbst Bahnen.

- Hauptkarte ist das echte Gebiet um Neuschwanstein und Hohenschwangau. 1 Meter sind 2 Einheiten, der Ball ist etwa dreimal so groß wie ein echter Golfball. Die erste Waldkarte bleibt als zweite Karte erhalten.
- Im Schloss sollen mehrere lange Bahnen Platz haben. Naturgesetze beachten: Wasser fließt bergab und trägt den Ball mit, auch als Teil von Bahnen.

## Neuschwanstein-Karte (`src/alpen/`)
- `daten.js` wird mit `werkzeug/daten_packen.py` erzeugt: Höhen (Terrain Tiles), Wege, Bäche, Seen, Häuser (OpenStreetMap über Overture), Bodenarten (ESA WorldCover). Quellenangabe auf dem Startbildschirm muss bleiben.
- `karte.js`: Höhe an jedem Punkt (`roh`), mitwanderndes feines Fenster rund um den Ball, Bäche und Rinnen mit Strömung (`wasser`), Startplätze (`ORTE`), Schlosskoordinaten in Metern (`vonUV`, `zuUV`).
- `natur.js`: vier Geländestufen, Wald in drei Stufen (nah, mittel, Bilder in der Ferne), Unterholz, Wasser. `bauten.js`: beide Schlösser, Dorf, Brücken.
- Vereinfacht: Höhendaten sind nur auf rund 30 m genau, der Burgfels ist von Hand herausgearbeitet. Fassaden und Innenräume sind frei nach dem Vorbild gebaut, Hohenschwangau hat noch keine Innenräume.
- Das Schloss ist begehbar: Torbau, zwei Höfe, Galerien, Ritterhaus, Kemenate, Palas (Säulenhalle, Thronsaal, Sängersaal), Turm mit Wendelrampe bis zur Aussicht.
- `innen.js`: Wandmalerei, Dielen, Mosaik, Gemälde, Buntglas, Kamine, Rüstungen und Möbel (frei erfunden, vom Vorbild inspiriert). Möbel sind fest, zwischen ihnen bleibt Platz für Bahnen.
- Dorf mit Maibaum, Kutsche, Gärten, Holzstapeln. Hohenschwangau mit Blumenbeeten. Steile Bachstrecken sind Wasserfälle mit Becken (`FAELLE`).
- Kleinteile werden in der Ferne ausgeblendet (`sicht` in `bauten.js`). Nach jeder Änderung auch mit echten Tasten und Bildausgabe testen, nicht nur die Physik.

## Golf (`src/golf.js`, `src/alpen/bahnen.js`)
- Zielen mit der Kamera, Kraft pendelt beim Halten, Loslassen schlägt. Zurücksetzen und Aus kosten einen Strafschlag. Ruht der Ball neben der Bahn, ist er im Aus. Bestwerte liegen im Browser.
- Vier Bahnen: Der Königsweg (Hof, Rampe, Drehkreuz, Säulenhalle, Par 8), Durch die Pöllat (Holzrutsche, Strömung, Rinne, Grün auf Stelzen, Par 5), Die Wendelrampe (Sängersaal bis Thronsaal, Par 6), Der Rittergang (Par 5).
- Schlossbahnen erscheinen nur, während man sie spielt (Feld `bahn` an Böden und Hindernissen, `K.spiel.bahn`). Die Bachbahn steht immer; unter ihr wachsen weder Gras noch Bäume.
- Das Par richtet sich nach einem ungenauen Testspieler (Zielfehler, schwankende Kraft), nicht nach dem besten.
- Bewegliche Hindernisse: `dreh(dt)` an der Bahn, `om` (Drehgeschwindigkeit) am Hindernis schiebt den Ball mit.
- `mulde` hält den Ball in Kurven in der Mitte. Ohne sie bremst ihn die Turmwand fast aus.
- Neue Bahn: Punkte in `bahnenBauen` eintragen, dann mit echter Physik durchspielen. Rinnen im Gelände brauchen überall Luft zum Boden und dürfen nie steigen.

## Nächste Schichten (Neuschwanstein)
1. Kritik des Nutzers einarbeiten.
2. Weitere Bahnen (Auffahrt, Hohenschwangau, Alpsee), mehr bewegliche Hindernisse, mehrere Spieler.

## Alte Waldkarte
- Wald, Bach, Dorf, Windmühle, Lager, Steinkreis, Ruine, Baumwipfelpfad und Burg mit Gängen, Thronsaal, Wehrgang und Bergfried.
- Realistischer Wolkenhimmel mit Mond und Sternen, gemeinsamer Wind für Gras, Büsche und Bäume, lodernde Feuer, Springbrunnen und Ziehbrunnen.
- Neun Lichtungen mit Schildern als Platz für Bahnen.
- Frei rollender Ball mit Kollision.

## Frühere Ideen für die Waldkarte
1. Golfschlag (zielen, Kraft, Zurücksetzen im Aus) und eine Probebahn „Am Waldrand“ mit Golfrasen, Steinmauer, Holzbalken und Loch.
2. Eine Probebahn durch die Burggänge und Entwürfe für den Weg zur Burg.
3. Durchspielen, Fehler beheben, Leistung verbessern, offene Fragen sammeln.

## Offen
- Wie viele Bahnen soll eine Runde haben?
- Allein, reihum an einem Gerät oder online? Online braucht einen Server.
- Frei rollen als eigener Erkundungsmodus behalten?


Zielen: Um den Ball liegt ein dünner Kreis, davon geht eine schmale, kantige Linie in Schussrichtung ab (`src/pfeil.js`). Sie folgt dem Boden, steigt über Erhebungen und färbt sich mit der Kraft. Geschossen wird durch Zurückziehen am Ball oder mit der Schlagtaste.

Wind: Gras und Blumen aller Welten nutzen `src/windgras.js` (ziehende, leichte Böen). Bauteile für Himmelsinseln, Bäche, Ballons und Pavillons stehen in `src/wolkendeko.js`.
