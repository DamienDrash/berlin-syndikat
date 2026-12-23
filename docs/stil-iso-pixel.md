# Stil: isometrische Pixel-Art

Schmutzig-warme Iso-Dioramen: harte Pixel, dunkle warme Konturen, wenige erdige Töne, Licht in Inseln. Alles entsteht im Code, ohne fremde Bilder. Code: `src/engine/iso/`, Bilder: `docs/screenshots/iso/`.

**Kamera.** Parallelprojektion, Neigung 35,26° (Würfelkanten im Verhältnis 2:1 wie in klassischer Iso-Grafik), rund 46 m Bildhöhe. Der Drehwinkel folgt der prägenden Straßenrichtung im Umkreis von 60 m: immer 45° zu ihrem Verlauf, von den zwei möglichen Winkeln der nähere an Norden. Grund: Berlins Straßen liegen nicht im Nordraster. Bei 45° gegen Norden steht die Sonnenallee fast senkrecht im Bild und Fassaden werden flach (`winkel-45-gegen-norden.jpg`); gegen den Straßenverlauf laufen Straße und Fassaden als Diagonalen und Eckhäuser zeigen zwei Seiten (`winkel-45-gegen-strasse.jpg`). Der Winkel wird beim Start, nach Ortswechseln und beim Aussteigen gesetzt, nicht beim Gehen, damit die Steuerung nicht kippt. Der Stadtplan bleibt genordet, Verfolger und Cockpit behalten ihre Kamera.

**Pixelgröße.** Einstellung „Fein“ (2) ist Standard: 1280×720 wird mit 640×360 gezeichnet und hart vergrößert. Kamera, Schatten und Dithering rasten auf ganze Pixel ein, darum flimmert beim Gehen nichts. „Aus“ schaltet auch die Palette ab.

**Palette.** Rund 70 Töne in Rampen (`palette.js`): Holz, Ziegel, Putz, Oliv, Stein, Asphalt, Laub, Wasser, Nacht, Licht und kleine Akzente. Jedes Bild wird darauf abgebildet, Übergänge laufen als geordnetes 4×4-Muster. Neue Farben kommen in eine Rampe, nicht einzeln in den Code.

**Konturen.** Dunkles Warmbraun statt Schwarz, ein Pixel breit: Umriss an Tiefensprüngen, schwächere Innenkanten. Abschaltbar.

**Licht.** Tags warme Sonne, helle Schattenseiten. Nachts blauviolette Grundhelligkeit und bis zu 40 warme Lichtinseln aus Laternen und Schaufenstern; innen Neonröhren und Hängelampe. Farben und Stärken folgen der Uhr fließend zwischen Nacht, Dämmerung, goldener Stunde und Tag (`daylight.js`); ein Tag dauert bei 1× rund 20 Minuten.

**Wetter.** `weather.js` bestimmt den Ablauf allein aus Startwert und Spieluhr, `weatherView.js` zeichnet ihn. Regen und Schnee sind einzelne Pixel in Weltkoordinaten, höchstens zwei Pixel breit; die Zahl folgt der Grafikstufe. Wolken dämpfen die Sonne, Schatten der Wolken wandern über die Straße. Nasse Flächen werden dunkler, Pfützen spiegeln das fertige Bild, Lampen ziehen Lichtstreifen. Schnee liegt auf allem, was nach oben zeigt; Fahrspuren bleiben matschig. Für Schnee und Nebel kommt eine kühle Rampe hinzu (`WINTER_PALETTE`), bei allen anderen Lagen gilt die warme Palette unverändert. Innenräume und Charakter-Vorschau bleiben trocken (`withoutWeather`). Bei „weniger Bewegung“ keine Blitze, halb so viel und langsamerer Niederschlag, kaum Wind. Bilder: `docs/screenshots/wetter/`.

**Materialien.** Drei bis vier Tonstufen je Fläche, Muster im Shader nach Flächenart (`surfaceCodes.js`): Gehwegplatten, geflickter Asphalt, Gras, Wasser, Ziegel- und Pappdach, Mauerwerk, Holz, Metall. Fassaden aus eigenem Atlas mit 32-Pixel-Zellen. Bäume sind Laubballen mit Blattmuster.

**Requisiten.** Baukasten `propKit.js` für Straße und Innenräume. Auf der Straße verteilt `propPlacement.js` sie fest am echten Straßennetz und an Läden; sie sind reine Kulisse und blockieren nicht.

**Figuren und Fahrzeuge.** Kantige Körper mit großem Kopf, zweifach überhöht, damit sie bei 640×360 lesbar sind. Frisur, Kleidung und Gepäck kommen aus Kennungen (`figureStyle.js`), nicht aus eigenen Modellen. Licht in groben Stufen (`cellShade.js`), keine Spiegelungen; Autos in Palettentönen.

**Schrift.** Atkinson Hyperlegible für alles, was man lesen oder drücken muss: nichts unter 14 px, Fließtext ab 16 px bei 100 %. Die Pixelschrift Jersey 10 nur für Zahlen und große Titel. Größen kommen aus den Stufen `--t-s` bis `--t-h`, nicht als feste Pixelwerte.

**Aktionshinweise.** Papierkarte mit dunkler Tastenkappe, am Ort der Handlung (Tür, Person, Figur) und nie außerhalb des Bilds. Die Kappe zeigt immer, was gerade gilt: belegte Taste, Gamepad- oder Touch-Knopf (`inputGlyphs.js`).

**Charakter-Vorschau.** Dieselbe Figur und derselbe Bildfilter wie im Spiel, auf einem kleinen Straßen-Diorama (`characterPreview.js`).

**Hausaufschnitt.** Häuser zwischen Kamera und Figur sinken als Ganzes auf 1,3 m (`cutaway.js`, höchstens 10 zugleich). Die Schnittfläche zeigt einen gedämpften Grundriss mit Flur, Zimmern und Möbeln entlang der Hausachse, bei Wahrzeichen Quadermauerwerk (`floorPlan` in `surface.js`). Er ist erfunden, keine echten Grundrisse. Das Haus mit einem Raumeingang bleibt stehen, solange die Figur davor steht. Bäume und Laternen bekommen nur ein kleines Guckloch. Bei „weniger Bewegung“ ohne Absenken.

**Wahrzeichen.** Eigene Modelle auf dem echten Grundriss (`landmarkSites.js`, `landmarks.js`): Fernsehturm, Brandenburger Tor mit Torhäusern und Nachbarpalais, Siegessäule, Gedächtniskirche, Oberbaumbrücke. Kollision und Karte bleiben die der OSM-Daten.

**Ufer und Parks.** Kai mit Steinkante und Geländer, an Grünflächen Böschung mit Schilf. Brückenpfeiler haben weder Kai noch Geländer, auch wenn eine Kachelgrenze sie teilt (`piers.js`). An Parkwegen Laternen, Bänke, Beete und Körbe, Büsche auf Wiesen.

**Innenräume.** `rooms/shell.js` liefert Hülle, Tür und Maße, jeder Raum nur Möbel, Hindernisse, Licht und Leute: Hinterzimmer, Späti, Club, Werkstatt. Kleinteile und Gebrauchsspuren kommen aus `rooms/details.js`. Der Club hat kühle Wände und mehrere Lichtfarben statt nur Rot. Eingang ist ein echter Laden nahe am Wunschort, dessen Front zur Kamera zeigt und nicht verdeckt ist; davor steht ein Portal mit Leuchtschild und freier Zone (`entrance.js`). Reine Schauplätze ohne Belohnung.

**Etappen.** 1: Straße zu Fuß und ein Innenraum. 2: Figuren, Fahrzeuge, Aufschnitt, restliche Welt, drei weitere Räume (Bilder `etappe2-*`). 3: sichtbare Eingänge, dichtere Räume, hellerer Club, Torhäuser, Grundrisse, Brückenpfeiler (dieser Stand, Bilder `etappe3-*`).
