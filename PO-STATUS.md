# PO-STATUS · Berlin Syndikat

**Phase:** 3 (Release-Vorbereitung)
**Fortschritt:** 97 % (belegt, siehe ROADMAP.md)
**Roadmap-Status:** Entwurf (2026-12-10) — Übernahme durch Damien steht aus
**Version:** 1.0.0 (Build siehe `git rev-parse --short HEAD`)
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
8. **Lesbarkeit, Editor und Tageslänge veröffentlichen?** Branch `feature/lesbarkeit-tageslaenge`, vom Leitstand abgenommen, nur lokal. *Default:* warten auf Damiens Zustimmung.
9. **Wetter abnehmen?** Branch `feature/wetter`, baut auf Punkt 8 auf, nur lokal. *Default:* warten.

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

## WORKER-ENDE

- *(kein Watchdog — App-Projekt)*
