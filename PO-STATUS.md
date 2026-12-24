# PO-STATUS · Berlin Syndikat

**Phase:** 3 (Release-Vorbereitung)
**Fortschritt:** 97 % (belegt, siehe ROADMAP.md)
**Roadmap-Status:** Entwurf (2026-12-10) — Übernahme durch Damien steht aus
**Version:** 2.1.0, siehe [CHANGELOG.md](CHANGELOG.md) (Build siehe `git rev-parse --short HEAD`)
**Vertrieb:** in Entwicklung
**Plattformen:** Web (Chrome, Edge, Firefox, Safari mit WebGL 2)

---

## Freigaben und Entscheidungen von Damien

- 2026-12-10: Keine externe rechtliche Prüfung vor Release.
- 2026-12-10: Impressum mit Name und Kontakt über GitHub-Issues, ohne Anschrift und E-Mail.
- 2026-12-10: Quellcode unter MIT-Lizenz.
- 2026-12-10: GTA/SimCity entfernen, ODbL nennen, Altersfreigabe 18 kennzeichnen, Bezeichnungen nah am Original aber verfremdet, Pflichtangaben, Fenstertest, U-Haft mit Schwächung und Beobachtung, Tutorial, Menüs, Migration, Git mit historischen Commits, Tests, Leistung, GitHub Pages, Fehlerberichte, Feinschliff.

## Offene Fragen

1. **Impressum um Anschrift und E-Mail ergänzen?** Steht nur Name plus GitHub-Issues, ist das Impressum nach § 5 DDG unvollständig, falls die Pflicht greift (für ein kostenloses Hobbyprojekt umstritten); Folge wäre ein Abmahnrisiko. *Default:* so lassen; bei Einnahmen (Spenden, Werbung) oder Abmahnung c/o-Anschrift und Projekt-E-Mail nachtragen.
2. ~~**GitHub-Repository öffentlich anlegen und pushen (GO-1)?**~~ **Erledigt** — Repository öffentlich, GitHub Pages live (2026-12-11).
3. ~~**Medienrechtliche Prüfung vor Release?**~~ **Erledigt** — Damien: keine externe Prüfung (2026-12-10).
4. ~~**Grafiken: Stil an das Spiel angleichen?**~~ **Erledigt** — zweite Fassung im Spielstil mit eigenem Bären eingebunden (2026-12-10).
6. ~~Spieldauer verlängern~~ – entschieden (Damien, 10.12.2026): wesentlich länger. Umgesetzt: Stufenhürden und Sieg (33 Kieze) angehoben, Simulation 470–1170 Spieltage ≈ 5–12 h bei 1×-Tempo.
5. ~~**Lizenz des Quellcodes?**~~ **Erledigt** — MIT für Code, Name/Logo vorbehalten, Karte ODbL (2026-12-10).
7. ~~**Iso-Pixel-Stil: Etappe 3 abnehmen und in `main` übernehmen?**~~ **Erledigt** — Damien hat die Übernahme freigegeben; [PR 1](https://github.com/DamienDrash/berlin-syndikat/pull/1) gemergt und veröffentlicht (2026-12-23).
8. ~~**Lesbarkeit, Editor und Tageslänge veröffentlichen?**~~ **Erledigt** — in `main` (vor Merge-Commit `108106c`).
9. ~~**Wetter abnehmen?**~~ **Erledigt** — in `main`, PR 4, Merge-Commit `108106c`.
10. ~~**Geschichten abnehmen und veröffentlichen?**~~ **Erledigt** — Damien hat die Veröffentlichung am 2026-12-24 freigegeben, erschienen mit Version 2.0.0.
11. ~~**Geheimes Berlin abnehmen und veröffentlichen?**~~ **Erledigt** — Damien hat die Veröffentlichung am 2026-12-24 freigegeben, erschienen mit Version 2.0.0.
12. ~~**Lebendige Straße abnehmen und veröffentlichen?**~~ **Erledigt** — Damien hat die Veröffentlichung am 2026-12-24 freigegeben, erschienen mit Version 2.0.0.
13. ~~**Große Coups abnehmen und veröffentlichen?**~~ **Erledigt** — Damien hat die Veröffentlichung am 2026-12-24 freigegeben, erschienen mit Version 2.0.0.
14. ~~**Crew, Rivalen und Finale abnehmen und veröffentlichen?**~~ **Erledigt** — Damien hat die Veröffentlichung am 2026-12-24 freigegeben, erschienen mit Version 2.0.0.
15. **Gemeinsam spielen über das Internet?** Der Prototyp verbindet nur Fenster eines Browsers. Für mehr braucht es einen kleinen Vermittlungsserver, Zugangsschlüssel und eine ergänzte Datenschutzerklärung (`docs/mehrspieler.md`). *Default:* beim lokalen Prototyp bleiben.
16. ~~**Lange Fahrten in den Geschichten abkürzen lassen?**~~ **Erledigt** — Damien hat am 2026-12-24 beauftragt, alle gefundenen Fehler zu beheben; Vorspulen ab 3 km in Version 2.1.0.

## ESKALIERT-Flags

- *(keine)*

## Abweichungen zwischen Plan und Code

- *(keine bekannt)*

## Tageslog

### 2026-12-10
- Git eingerichtet, Historie aus Sicherungen und Zeitstempeln in 5 Commits nachgebildet.
- Release-Paket umgesetzt: Hülle (Altersabfrage, Titel, Pause, Spielstände, Einstellungen, Rechtliches), Fehlerberichte, Ton, Leistung, Service Worker, Pages-Workflow, 26 Tests, README.
- Markengrafiken (zweite Fassung) eingebunden: Logo, Favicon, App-Icons, Manifest, Vorschaubild, README-Banner.
- Balance-Simulation: Aufstieg blieb ohne Geldspritzen auf Stufe 2 hängen; behoben (freie Kieze bleiben, Kontakt-Aufträge in Nachbarkiezen).
- Fenstertest bis zum Sieg; Fix: Aufstieg konnte festfahren, wenn Rivalen alle freien Kieze besetzten.
- Karte genordet. Impressum (Name, Kontakt über GitHub) und MIT-Lizenz eingetragen.
- Neugestaltung im Retro-Stil: Holz-/Papier-Oberfläche, Pixel-Icons und Porträts, Akte (J) statt Seitenleisten, Pixelwelt mit Konturen, warme Tageszeiten, nähere Kamera, größere Figuren. Screenshots erneuert.
- Eigene Figuren im Retro-Stil (großer Kopf, Augen, Wipp-Gang), doppelt so viele Passanten in Sichtweite, Panik bei Schüssen. Passanten und Fahrzeuge nehmen Schaden; Autos rauchen, brennen und explodieren; Unfälle mit dem eigenen Wagen. Ein-/Aussteige-Animationen, ruhigeres Abendlicht.
- Fahren neu: Fahrphysik (Gas, Bremse/Rückwärts, Lenken relativ zum Fahrzeug, Trägheit, Handbremse/Drift, Rutschen an Wänden), drei Ansichten (Verfolger, Cockpit mit Rück- und Außenspiegeln, Tacho, Gang, Lenkrad, Radio mit 6 Sendern, Navi; Draufsicht), Cockpit-Extras je Fahrzeug (Taxameter, Polizeifunk, Liniendisplay, Drehzahl).
- Spieldauer verlängert: Aufstiegshürden deutlich höher (Stufe 5: 14.000 Respekt, 40 Leute, 22 Kieze), Sieg mit 33 Kiezen; Balance-Bot braucht 5–12 h.
- Englische Sprachfassung (automatisch nach Browsersprache, Umschalter in den Einstellungen), README.en.md; Gamepad- und Touch-Steuerung mit Handy-Layout; Recherche Verbreitungskanäle (Ergebnis in der Antwort an Damien).
- 2026-12-11: Öffentliches Repo + GitHub Pages live; Commit-Adressen vorher auf GitHub-noreply umgestellt. Community-Teil (README, CONTRIBUTING, Issue-Vorlagen, Labels, Discussions). PRs: bobeff/open-source-games#173, osmlab/awesome-openstreetmap#248, Trilarion/opensourcegames#528. itch.io live (damiendrash.itch.io/berlin-syndikat, bettet die Pages-Version ein). three.js-Forum Showcase eingereicht (wartet auf Moderator). weeklyOSM: OSMBC-Artikel 49730 für WN856. OSM-Wiki: Vorschlag auf Talk:Games. Gamedev.js-Mail gesendet. Offen: Antworten abwarten, dann README-Abzeichen ergänzen.
- 2026-12-11: Anonyme Zählung von Spielstarts über GoatCounter (Konto berlin-syndikat, öffentlicher Zähler an), Abzeichen in den READMEs, Datenschutzerklärung ergänzt. Zugang: Damiens eigenes GoatCounter-Konto (nicht im Tresor).

### 2026-12-23
- Iso-Pixel-Stil, Etappe 1 (Branch `feature/iso-pixel-stil`): Straße als Iso-Schrägsicht 45° zum Straßenverlauf, begrenzte Palette, Materialmuster, Requisiten und Lichtinseln, begehbares Hinterzimmer an der Sonnenallee. Stilregeln in `docs/stil-iso-pixel.md`, Bilder in `docs/screenshots/iso/`. Bildzeit gegenüber vorher ohne messbaren Unterschied.
- Iso-Pixel-Stil, Etappe 2 (gleicher Branch): Figuren und Fahrzeuge, Hausaufschnitt, fünf Wahrzeichen, Ufer, Parkausstattung, Werkstatt, Späti und Club. Bildzeit gegenüber Etappe 1 höchstens 0,3 ms Unterschied, Spielpaket gzip rund 158 statt 147 kB.
- Iso-Pixel-Stil, Etappe 3 (gleicher Branch): Eingänge aller vier Räume sichtbar, Räume mit mehr Kleinteilen, Club heller, Torhäuser und Palais am Brandenburger Tor, Grundrisse statt Schraffur in Schnittflächen, keine Geländerringe an den Pfeilern der Oberbaumbrücke, Straße nach Ortssprüngen sofort belebt. Bildzeit gepaart gegen Etappe 2 (4 Paare, 640×360, Mac stark ausgelastet): Straße Tag 4,85 statt 4,8 ms, Nacht 5,25 statt 5,6 ms, Cockpit 6,6 statt 6,45 ms, Räume rund 1,4 statt 1,25 ms. Spielpaket gzip rund 167 statt 158 kB.
- Iso-Pixel-Stil in `main` übernommen ([PR 1](https://github.com/DamienDrash/berlin-syndikat/pull/1), Commit `41874d5`), GitHub Pages neu veröffentlicht. Noch nicht geprüft: echte Handys, Safari, Firefox.
- Lesbarkeit, Editor, Tageslänge (Branch `feature/lesbarkeit-tageslaenge`, lokal): Atkinson Hyperlegible statt Pixelify Sans, Aktionshinweise mit gültiger Taste, neuer Editor mit Iso-Vorschau, Spieltag 19,2 statt 0,64 Minuten bei unverändertem Wirtschaftstakt („Runde“), Spielstand-Version 6. Behoben: vier Abstürze durch verdeckte Übersetzungsfunktion (Aufstieg, Überfall durch Rivalen, Zeitablauf, Fahrzeugabgabe), U-Haft-Karte ohne Hintergrund, Rechtstext zu Schriften. Balance: 15 von 16 Läufen siegen, nie pleite; alter Stand (nur um den Absturz bereinigt) ebenfalls 15 von 16. Nicht geprüft: echte Handys, echtes Gamepad, Safari, Firefox.
- Wetter (Branch `feature/wetter`, lokal): sechs Zustände, Ablauf allein aus Startwert und Spieluhr, Spielstand-Version 7. Bildzeit gepaart klar gegen Wetter (Stufe Mittel, 640×360, GPU-Abschluss erzwungen, Rechnerlast 60–100): Regen +0,1 ms (980 Paare, 55 s), Gewitter 0,0 ms, Schnee +0,1 ms (je 22 s). Spielpaket gzip rund 180 statt 172 kB. Balance-Pflichtlauf: 5 von 6 Läufen siegen, nie pleite; ein Lauf endete auf Stufe 5 mit 36 Kiezen, aber ohne genug Beamte. Nicht geprüft: Klang nach Gehör, echte Handys, Safari, Firefox, Aufträge von Hand bei Schnee.

### 2026-12-24
- Einstieg: „Sofort spielen“ mit fertiger Figur, Hassans erstes Kapitel als Einführung (Tipps je nach Eingabegerät, Verwarnung statt U-Haft, haltbarer Wagen), Spiegel im Hinterzimmer für Aussehen und Namen, Ziele liegen auf echten Straßen statt in Hinterhöfen. Alte Spielstände bekommen die Einführung nicht noch einmal. Durchgespielt mit simulierten Tasten und Berührungen, nicht auf echtem Handy.
- Geschichten (Branch `feature/geschichten`, lokal): feste Orte, Gespräche mit Antworten, endgültige Entscheidungen und neue Schrittarten (reden, beschatten, verfolgen, durchsuchen, liefern, Rennen, verteidigen, begleiten, Zweikampf); 59 Kapitel, Reiter „Geschichten“ in der Akte, Warten, eigene Wagen, Spielstand mit Migration. Anleitung in `CONTRIBUTING.md`, Bilder in `docs/screenshots/geschichten/`.
- Dabei behoben: Geldwäsche leerte die Lohnkasse; der Computerspieler blieb in rund 3 % der Läufe auf Stufe 2 hängen. Respekthürden Stufe 4 und 5 auf 7.000 und 18.000 angehoben.
- Bildzeit gegen `main` (Stufe Mittel, 512×384, GPU-Abschluss erzwungen, abwechselnd in zwei Tabs, je Stand rund 60 s, Stände zwischen den Tabs getauscht): 4,8 gegen 4,8 ms und 6,0 gegen 6,0 ms. Spielpaket gzip 203 statt 180 kB, Geschichtentexte 72 kB werden nachgeladen.
- Noch nicht geprüft: echte Handys, Safari, Firefox, echtes Gamepad; die Kapitel hat ein Testspieler durchlaufen, kein Mensch.
- Geheimes Berlin (Branch `feature/geheimes-berlin`, lokal): 60 Kameras an echten Kreuzungen, 12 Mixtapes, 24 Aufkleber mit Ausstellung im Hinterzimmer, 15 Geheimnisse, sieben eigene Bauwerke, Spielstand-Version 10. Jedes Geheimnis einmal im Browser ausgelöst, mit simulierten Tasten sowie gestellter Uhr und gestelltem Wetter; die Wege dorthin wurden übersprungen. Dabei behoben: Brückenort lag am Ufer, ein Tier lief übers Wasser, Bahnsteigkante war durchlässig.
- Bildzeit gegen `feature/geschichten` (Stufe Mittel, 512×384, GPU-Abschluss erzwungen, abwechselnd in zwei Tabs, 64 s): Sonnenallee 4,95 gegen 4,8 ms, Plänterwald nachts 4,85 gegen 4,7 ms. Spielpaket gzip 228 statt 206 kB, die Geheimnisse (21 kB) werden nachgeladen.
- Noch nicht geprüft: Klang mit den Ohren, echte Handys, Safari, Firefox, echtes Gamepad.
- Große Coups (Branch `feature/coups`, lokal): Regelwerk, Einbrüche mit Wachen, Kameras und Verdacht, sieben Räume, Ausspähen, Pinnwand, Abrechnung und Presse, Spielstand-Version 12. Wettbüro mit simulierten Tasten vom Ausspähen bis zur Abrechnung gespielt; Geldtransporter und Container mit einem Testspieler, der die Wege überspringt; Pfandhaus und Auktionshaus nur ohne Grafik im Test. Balance: 20 von 20 Läufen siegen, nie pleite, Median 5,0 h (ohne Coups 5,5 h); die schnellsten Läufe liegen bei 3,9 h, weil die Simulation Coups ohne Spielzeit rechnet.
- Crew, Rivalen und Finale (Branch `feature/crew-endspiel`, lokal): 12 persönliche Aufträge, 24 Rivalenkapitel, 4 Kapitel mit KK Reimann, 7 Finaltage, vier Enden, 50 Erfolge, Reviermerkmale, Spielstand-Version 13. Alle Kapitel hat ein Testspieler in der echten Welt durchlaufen, der die Wege überspringt; Rivalen auf zwei von drei Wegen. Balance: 20 von 20 Läufen siegen, nie pleite, Median 5,0 h (3,3–5,9). Dabei behoben: Ein Rennen auf dem Fahrrad ließ sich nicht starten.
- Durchspielen und Bedienung (Branch `feature/mehrspieler`, lokal): Testspieler hat nachgeholt, was oben noch als offen steht: Rivalen auf dem dritten Weg, Geschichten von Mehmet, Dragan, Lena, Ivo, Sommerfeld und Overbeck bis zum Ende, alle 12 Wetteraufträge, Pfandhaus und Auktionshaus samt Räumen. Er überspringt Wege auf der Straße und Kämpfe. Neu: Rechtsklick geht und fährt, Menüs mit Gamepad und Pfeiltasten, Esc schließt den Spiegel.
- Bildzeit gegen `feature/geheimes-berlin` (Stufe Mittel, 640×356, GPU-Abschluss erzwungen, abwechselnd in zwei Browsern, Mac stark ausgelastet): Tag 4,5 gegen 4,35 ms (40 s), Hermannplatz abends 4,85 gegen 5,05 ms (30 s).
- Noch nicht geprüft: Klang mit den Ohren, echte Handys, Safari, Firefox, echtes Gamepad; kein Mensch hat eine Geschichte ganz gespielt.
- Von Damien beim Spielen gemeldet, beides behoben (Branch `feature/mehrspieler`, lokal): (1) Ab Mauerpark führte der erste Auftrag 7,2 km weit zur Sonnenallee. Hassans erste Runde liegt jetzt im gewählten Startkiez, Treffpunkte nach Weglänge im Straßennetz berechnet (`tools/intro_spots.mjs`), geprüft für alle 36 Kieze; ab dem zweiten Kapitel spielt Hassans Geschichte weiter in Neukölln, mit Taxi-Angebot. (2) Leere Fläche statt Häusern: Der Testserver war beendet worden, und das Spiel strich jede fehlgeschlagene Kachel für immer. Jetzt fragt es erneut nach und sagt Bescheid, wenn die Stadt nicht lädt (`tests/osmTiles.test.js`).
- Je Geschichte ein Kapitel ohne Abkürzungen: eine Spielhilfe mit echten Klicks und Tasten, gestellt ist nur die Startlage. Geschafft: Hassan, Kalle, Ivo, Lena, Aziz, Dragan, Sommerfeld, KK Reimann, letzte Woche, sieben Rivalen, sieben Vorleben. Dabei behoben: unter anderem Streifen bei Bagatellen, verlorene Auftragswagen nach Haft, in Mauern hängende Gegner, Fußgänger vor dem Wagen bei der Mausfahrt. Nicht geschafft, trotz 25 bis 45 Minuten Laufzeit: Mehmet 1 (bis zur Fahrt mit Wenzel, Abschnitt 8 von 9), Overbeck 4 (Fahrt mit im Einsatz, drei Festnahmen) und Viktor 1 (Paket einmal zugestellt, Schlussgespräch nie erreicht). Die Spielhilfe rempelt viel und fährt den Wagen zu Schrott; ob die Fahrten für Menschen zu schwer sind, ist offen.
- Befund: 13 von 22 Fahrten in den Geschichten sind länger als 4 km Luftlinie, die längste (Ivo 3) 22 km; nach einer Festnahme beginnt die Fahrt von vorn. Behoben in 2.1.0: Fahrten über 3 km lassen sich nach den ersten Metern bis 900 m vors Ziel vorspulen, auch nach einer Festnahme. Danach ohne Abkürzungen geschafft: Viktor 1, Overbeck 4, Ivo 3 (22 km) je im ersten Anlauf, Mehmet 1 in einem von zwei Durchgängen (der andere lief 900 m vor dem Ziel in die Zeitgrenze der Prüfung).
- Version 2.0.0 mit [CHANGELOG.md](CHANGELOG.md); 1.1.0 und 1.2.0 rückwirkend vergeben. Von Damien am 2026-12-24 zur Veröffentlichung freigegeben.

## WORKER-ENDE

- *(kein Watchdog — App-Projekt)*
