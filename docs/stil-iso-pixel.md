# Stil: isometrische Pixel-Art

Schmutzig-warme Iso-Dioramen: harte Pixel, dunkle warme Konturen, wenige erdige Töne, Licht in Inseln. Alles entsteht im Code, ohne fremde Bilder. Code: `src/engine/iso/`, Bilder: `docs/screenshots/iso/`.

**Kamera.** Parallelprojektion, Neigung 35,26° (Würfelkanten im Verhältnis 2:1 wie in klassischer Iso-Grafik), rund 46 m Bildhöhe. Der Drehwinkel folgt der prägenden Straßenrichtung im Umkreis von 60 m: immer 45° zu ihrem Verlauf, von den zwei möglichen Winkeln der nähere an Norden. Grund: Berlins Straßen liegen nicht im Nordraster. Bei 45° gegen Norden steht die Sonnenallee fast senkrecht im Bild und Fassaden werden flach (`winkel-45-gegen-norden.jpg`); gegen den Straßenverlauf laufen Straße und Fassaden als Diagonalen und Eckhäuser zeigen zwei Seiten (`winkel-45-gegen-strasse.jpg`). Der Winkel wird beim Start, nach Ortswechseln und beim Aussteigen gesetzt, nicht beim Gehen, damit die Steuerung nicht kippt. Der Stadtplan bleibt genordet, Verfolger und Cockpit behalten ihre Kamera.

**Pixelgröße.** Einstellung „Fein“ (2) ist Standard: 1280×720 wird mit 640×360 gezeichnet und hart vergrößert. Kamera, Schatten und Dithering rasten auf ganze Pixel ein, darum flimmert beim Gehen nichts. „Aus“ schaltet auch die Palette ab.

**Palette.** Rund 70 Töne in Rampen (`palette.js`): Holz, Ziegel, Putz, Oliv, Stein, Asphalt, Laub, Wasser, Nacht, Licht und kleine Akzente. Jedes Bild wird darauf abgebildet, Übergänge laufen als geordnetes 4×4-Muster. Neue Farben kommen in eine Rampe, nicht einzeln in den Code.

**Konturen.** Dunkles Warmbraun statt Schwarz, ein Pixel breit: Umriss an Tiefensprüngen, schwächere Innenkanten. Abschaltbar.

**Licht.** Tags warme Sonne, helle Schattenseiten. Nachts blauviolette Grundhelligkeit und bis zu 40 warme Lichtinseln aus Laternen und Schaufenstern; innen Neonröhren und Hängelampe.

**Materialien.** Drei bis vier Tonstufen je Fläche, Muster im Shader nach Flächenart (`surfaceCodes.js`): Gehwegplatten, geflickter Asphalt, Gras, Wasser, Ziegel- und Pappdach, Mauerwerk, Holz, Metall. Fassaden aus eigenem Atlas mit 32-Pixel-Zellen. Bäume sind Laubballen mit Blattmuster.

**Requisiten.** Baukasten `propKit.js` für Straße und Innenräume. Auf der Straße verteilt `propPlacement.js` sie fest am echten Straßennetz und an Läden; sie sind reine Kulisse und blockieren nicht.

**Figuren und Fahrzeuge.** Kantige Körper mit großem Kopf, zweifach überhöht, damit sie bei 640×360 lesbar sind. Frisur, Kleidung und Gepäck kommen aus Kennungen (`figureStyle.js`), nicht aus eigenen Modellen. Licht in groben Stufen (`cellShade.js`), keine Spiegelungen; Autos in Palettentönen.

**Hausaufschnitt.** Häuser zwischen Kamera und Figur sinken als Ganzes auf 1,3 m und zeigen eine schraffierte Schnittfläche (`cutaway.js`, höchstens 10 zugleich). Bäume und Laternen bekommen nur ein kleines Guckloch. Bei „weniger Bewegung“ ohne Absenken.

**Wahrzeichen.** Eigene Modelle auf dem echten Grundriss (`landmarkSites.js`, `landmarks.js`): Fernsehturm, Brandenburger Tor, Siegessäule, Gedächtniskirche, Oberbaumbrücke. Kollision und Karte bleiben die der OSM-Daten.

**Ufer und Parks.** Kai mit Steinkante und Geländer, an Grünflächen Böschung mit Schilf. An Parkwegen Laternen, Bänke, Beete und Körbe, Büsche auf Wiesen.

**Innenräume.** `rooms/shell.js` liefert Hülle, Tür und Maße, jeder Raum nur Möbel, Hindernisse, Licht und Leute: Hinterzimmer, Späti, Club, Werkstatt. Eingang ist der nächste echte Laden am Wunschort. Reine Schauplätze ohne Belohnung.

**Etappen.** 1: Straße zu Fuß und ein Innenraum. 2: Figuren, Fahrzeuge, Aufschnitt, restliche Welt, drei weitere Räume (dieser Stand, Bilder `etappe2-*`).
