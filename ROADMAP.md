# ROADMAP · Berlin Syndikat

**Stand:** 2026-12-24 · **Fortschritt: 97 %** (gewichtet, belegt)

Browserspiel ab 18: selbst auf der echten Karte Berlins spielen und gleichzeitig ein Syndikat vom Einzelgänger zur Großfamilie führen. „Fertig“ heißt: öffentlich auf GitHub Pages spielbar, rechtlich sauber gekennzeichnet, ausbalanciert und getestet.

Referenzdokumente: [README](README.md) · [Release-Konfiguration](src/config.js)

## M1 · Kernfunktionen · Gewicht 30 · erfüllt: 28

- [x] **M1.1 Echte Berlin-Karte** — Beleg: 4.151 OSM-Kacheln in `public/osm/tiles`, Commit `517c331`
- [x] **M1.2 Fahrzeuge und Figuren im eigenen Stil** — Beleg: `src/engine/models.js`, Commit `c0a2b46`
- [x] **M1.3 Spielsystem Einzelgänger bis Großfamilie** — Beleg: Commit `85fcf31`; Durchlauf bis Sieg im Browser (2026-12-10)
- [x] **M1.4 Figur, Aufträge, Fahrzeugklau, Waffen, Crew-Aufgaben** — Beleg: Commit `bf5c4ef`, Fenstertest 2026-12-10
- [x] **M1.5 Haft-Folgen (geschwächt, Beobachtung)** — Beleg: Test „U-Haft und Beobachtung“ grün, Commit `b823bae`
- [x] **M1.6 Aufstieg ohne Festfahren** — Beleg: Tests „Kein Festfahren im Aufstieg“ grün, Commit `31af7ff`
- [x] **M1.7 Zusätzliche Aufträge** — Beleg: 6 neue Aufträge, Katalog-Test grün, Commit `81c8293`
- [x] **M1.8 Balance** — Beleg: `npm run sim:balance` 4/4 Vorleben siegen an Tag 93–130 (Stufe 5), nie pleite (2026-12-10), Commit `6948dde`; mit neuem Computerspieler und Hürden 7.000/18.000 Respekt: ohne Geschichten 100/100 Siege, Median 5,7 h (3,3–7,3), mit Geschichten 60/60 Siege, Median 5,0 h (3,1–6,8), nie pleite (2026-12-24, Commit `cc25eaf`)
- [x] **M1.9 Englische Sprachfassung** — `src/i18n/`: Deutsch bei deutscher Browsersprache, sonst Englisch, umschaltbar in den Einstellungen; README.en.md
- [x] **M1.10 Iso-Pixel-Stil** — Etappe 1 (Straße, ein Innenraum) und Etappe 2 (Figuren, Fahrzeuge, Hausaufschnitt, Wahrzeichen, Ufer, Parks, drei weitere Innenräume) und Etappe 3 (Nachbesserungen: Eingänge, Raumdetails, Club, Torhäuser, Schnittflächen, Brückenpfeiler, belebte Straße nach Ortssprung) — Beleg: [PR 1](https://github.com/DamienDrash/berlin-syndikat/pull/1), Commit `41874d5`. Regeln: [docs/stil-iso-pixel.md](docs/stil-iso-pixel.md)
- [~] **M1.11 Geschichten** — neun Bekannte mit je fünf Kapiteln und sieben Vorleben mit je zwei, zusammen 59 Kapitel, Deutsch und Englisch, alles freiwillig. Beleg: Tests in `tests/story.test.js` grün, alle 59 Kapitel mit einem Testspieler im Browser durchlaufen (2026-12-24), Branch `feature/geschichten`, nur lokal; offen: Abnahme durch Damien (siehe PO-STATUS, Frage 10)
- [~] **M1.12 Geheimes Berlin** — 60 Kameras, 12 Mixtapes, 24 Aufkleber, 15 Geheimnisse, sieben eigene Bauwerke, Reiter „Geheimes“ in der Akte, Deutsch und Englisch. Beleg: Tests in `tests/secrets.test.js` grün, jedes Geheimnis einmal im Browser ausgelöst (2026-12-24), Branch `feature/geheimes-berlin`, nur lokal; offen: Abnahme durch Damien (siehe PO-STATUS, Frage 11)
- [~] **M1.13 Lebendige Straße** — 35 Ereignisse mit Nachgeschichte, 26 Begegnungen, 12 Wetter- und Zeitaufträge, 20 Bewohner, 225 Sätze, Radio, Morgenzeitung, Märkte und Feste, sechs Räume, Schwarzmarkt je Bezirk. Beleg: Tests in `tests/street.test.js` grün, Branch `feature/lebendige-strasse`, nur lokal; offen: Abnahme durch Damien (siehe PO-STATUS, Frage 12)
- [~] **M1.14 Große Coups** — fünf Coups mit Ausspähen, Pinnwand, drei Wegen, sieben Räumen, Wendung und Nachspiel, Deutsch und Englisch. Beleg: Tests in `tests/coups.test.js` grün, alle fünf Coups im Browser bis zur Abrechnung gespielt (2026-12-24), Branch `feature/coups`, nur lokal; offen: Abnahme durch Damien (siehe PO-STATUS, Frage 13)
- [~] **M1.15 Crew, Rivalen und Finale** — Crew mit Eigenschaften, Bindungen und 12 persönlichen Aufträgen, acht Rivalen mit je drei Begegnungen und drei Wegen, Ermittlerin mit Mustererkennung, letzte Woche mit vier Enden und Rückblick, 50 Erfolge. Beleg: Tests in `tests/crew.test.js` grün, alle Rivalen-, Crew- und Finalkapitel im Browser durchlaufen (2026-12-24), Branch `feature/crew-endspiel`, nur lokal; offen: Abnahme durch Damien (siehe PO-STATUS, Frage 14)
- [~] **M1.16 Gemeinsam spielen** — lokaler Prototyp: bis zu vier Leute in einer Stadt, gleichzeitig oder zeitversetzt, Konzept in `docs/mehrspieler.md`. Beleg: `tests/multi.test.js` grün, mit zwei Fenstern im Browser geprüft (2026-12-24), Branch `feature/mehrspieler`. Offen: Verbindung über das Internet (Offene Frage 15)

## M2 · Stabilität und Qualität · Gewicht 15 · erfüllt: 13

- [x] **M2.1 Spielstände mit Plätzen, Rückfallkopie, Migration** — Beleg: 8 Tests in `tests/saveStore.test.js` grün
- [x] **M2.2 Absturzschutz** — Beleg: Fehler pro Bild abgefangen, Absturzdialog, WebGL-Verlust erkannt (`src/game.js`)
- [x] **M2.3 Fenstertest Start bis Sieg** — Beleg: Chrome, 2026-12-10, ohne Konsolenfehler, Siegbildschirm erreicht
- [~] **M2.4 Browser-Matrix** — in Arbeit: nur Chrome geprüft; Firefox, Safari, Edge offen

## M3 · Sicherheit und Datenschutz · Gewicht 15 · erfüllt: 15

- [x] **M3.1 Strenge CSP im Build** — Beleg: `vite.config.js`, Build in Chrome ohne CSP-Verstöße
- [x] **M3.2 Fehlerberichte ohne Personendaten, Senden nur auf Wunsch** — Beleg: 4 Tests in `tests/errorReport.test.js` grün
- [x] **M3.3 Datenschutzerklärung im Spiel** — Beleg: Menü → Rechtliches → Datenschutz (`src/ui/shell.js`)
- [~] **M3.4 Impressum** — bewusst akzeptiert: Name und Kontakt über GitHub-Issues, ohne Anschrift und E-Mail (Entscheidung Damien 2026-12-10, Risiko siehe Offene Frage 1)
- [~] **M3.5 Rechtliche Prüfung** — bewusst akzeptiert: Damien verzichtet auf externe Prüfung (2026-12-10); Selbstkennzeichnung 18+, verfremdete Bezeichnungen

## M4 · Tests und CI · Gewicht 10 · erfüllt: 9

- [x] **M4.1 Automatische Tests** — Beleg: `npm test` 26/26 grün (2026-12-10)
- [x] **M4.2 CI-Workflow** — Beleg: `.github/workflows/pages.yml` (Tests, Build, Größenprüfung, Deploy)
- [x] **M4.3 CI auf GitHub einmal grün** — Lauf vom 2026-12-11 grün (Tests, Build, Deploy)

## M5 · Release und Vertrieb · Gewicht 15 · erfüllt: 11

- [x] **M5.1 Marken entfernt (GTA, SimCity)** — Beleg: Commit `0628d57`
- [x] **M5.2 ODbL-Hinweis sichtbar** — Beleg: Ladebildschirm, Titel, Fußleiste, Menü → Lizenzen
- [x] **M5.3 Altersfreigabe gekennzeichnet** — Beleg: Altersabfrage 18+ beim ersten Start, Meta `rating=adult`
- [x] **M5.4 Leistung** — Beleg: Bundle 1,97 MB → 316 kB, Service Worker cacht Kacheln (Messung 2026-12-10)
- [x] **M5.5 GitHub-Repository und Pages aktivieren** — öffentlich: github.com/DamienDrash/berlin-syndikat, Spiel: damiendrash.github.io/berlin-syndikat
- [x] **M5.6 Logo, App-Icon, Favicon, Teaser** — Beleg: `public/brand/`, Manifest, Open-Graph-Bild, Titel und Ladebildschirm im Browser geprüft (2026-12-10)

## M6 · Barrierefreiheit und Gestaltung · Gewicht 10 · erfüllt: 9

- [x] **M6.1 Textgröße, Farbsehschwäche, weniger Bewegung, Tastenbelegung** — Beleg: Menü → Einstellungen
- [x] **M6.2 Ton mit Kanälen und Musik** — Beleg: `src/engine/sound.js`, Commit `cda51ae`
- [x] **M6.3 Einführung** — Beleg: `src/ui/tutorial.js`, Hassans erstes Kapitel führt in die Steuerung ein, „Sofort spielen“ im Titelmenü; mit frischem Speicher per Eingabeereignissen gespielt (2026-12-24): erstes Gespräch nach unter 10 s, Kapitel 1 nach 7:27 min (Tastatur) und 7:27 min (Touch-Ansicht 812×375)
- [x] **M6.6 Einheitliche Retro-Gestaltung (Holz/Papier-Oberfläche, Pixelwelt mit Konturen, warme Tageszeiten, Akte statt Seitenleisten)** — Beleg: Commits `d0b123c`, `e85e756`, `docs/screenshots/*`
- [x] **M6.4 Animationen und Schaden** — Treffer-Aufblitzen, Umfallen, Ein-/Aussteigen, Panik; Fahrzeuge mit Rauch, Feuer, Explosion — Beleg: `src/engine/effects.js`, Browsertest 2026-12-10
- [x] **M6.5 Bedienung per Gamepad und Touch** — Gamepad (Standardbelegung) und Touch (Stick, Knöpfe, Gesten), Handy-Querformat; Menüs per Maus/Touch
- [x] **M6.7 Lesbarkeit, Charakter-Editor, Tageslänge** — lesbare Schrift ab 14 px, Hinweise mit gültiger Taste an Tür und Figur, Editor mit echter Spielfigur, Spieltag rund 20 Minuten — Beleg: `docs/screenshots/lesbarkeit/`, `tests/gameClock.test.js`, `tests/inputGlyphs.test.js`, `tests/i18n.test.js` (2026-12-23, Branch `feature/lesbarkeit-tageslaenge`, vom Leitstand abgenommen, Veröffentlichung offen)
- [x] **M6.8 Wetter** — klar, bewölkt, Regen, Gewitter, Nebel, Schnee an der Spieluhr; Haftung, Verkehr, Passanten, Polizeisicht, Ton, Anzeige — Beleg: `docs/screenshots/wetter/`, `tests/weather.test.js` (2026-12-23, Branch `feature/wetter`, Abnahme offen)

## M7 · Dokumentation · Gewicht 5 · erfüllt: 5

- [x] **M7.3 Lizenz** — Beleg: `LICENSE` (MIT für Code; Marke und Grafiken vorbehalten; Karte ODbL), 2026-12-10

- [x] **M7.1 README** — Beleg: `README.md` mit Screenshots, Steuerung, Architektur, Lizenzen
- [x] **M7.2 Projektstand** — Beleg: `ROADMAP.md`, `PO-STATUS.md`

## Bewusst nicht im Umfang

- Mehrspieler, Konten, Server
- Steam-/Desktop-Fassung (erst nach Web-Release)
