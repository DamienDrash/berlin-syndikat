<div align="center">

**Deutsch** · [English](README.en.md)

<img src="docs/brand/banner.jpg" alt="BERLIN SYNDIKAT – Bärenkopf und Schriftzug vor nächtlicher Berliner Skyline mit Fernsehturm" width="100%">

# BERLIN SYNDIKAT

**Vom Einzelgänger zur Großfamilie – ein Unterwelt-Spiel in isometrischer Pixel-Art auf der echten Karte Berlins.**

Selbst auf der Straße spielen, Autos knacken, Aufträge erledigen – und gleichzeitig ein Syndikat führen:
Crew, Reviere, Tarnfirmen, Beamte auf der Gehaltsliste. Läuft im Browser, ohne Installation –
mit Tastatur und Maus, Gamepad oder Touch, auf Deutsch und Englisch.

[![Jetzt spielen](https://img.shields.io/badge/%E2%96%B6%20jetzt%20spielen-GitHub%20Pages-2ea44f?style=flat-square)](https://damiendrash.github.io/berlin-syndikat/)
[![Spielstarts](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fberlin-syndikat.goatcounter.com%2Fcounter%2Fspielstart.json&query=%24.count&style=flat-square&color=f5a623&label=Spielstarts)](https://berlin-syndikat.goatcounter.com/counter/spielstart.json)
[![auf itch.io](https://img.shields.io/badge/itch.io-berlin--syndikat-fa5c5c?style=flat-square&logo=itchdotio&logoColor=white)](https://damiendrash.itch.io/berlin-syndikat)
[![Mitmachen erwünscht](https://img.shields.io/badge/mitmachen-erw%C3%BCnscht-a855f7?style=flat-square)](CONTRIBUTING.md)
![Empfohlen ab 18](https://img.shields.io/badge/empfohlen%20ab-18-d62828?style=flat-square)
[![Version](https://img.shields.io/badge/version-2.1.0-f4c430?style=flat-square)](CHANGELOG.md)
[![Tests und Pages](https://github.com/DamienDrash/berlin-syndikat/actions/workflows/pages.yml/badge.svg)](https://github.com/DamienDrash/berlin-syndikat/actions/workflows/pages.yml)
![three.js](https://img.shields.io/badge/three.js-r170-000000?style=flat-square)
![Lizenz MIT](https://img.shields.io/badge/Code-MIT-3c527a?style=flat-square)
![Kartendaten ODbL](https://img.shields.io/badge/Karte-%C2%A9%20OSM%20(ODbL)-7ebc6f?style=flat-square)

### [▶ Jetzt im Browser spielen](https://damiendrash.github.io/berlin-syndikat/) · [Mitmachen](#mitmachen--ein-community-projekt)

<img src="docs/screenshots/strasse.jpg" alt="Isometrische Pixel-Art-Straße an der Sonnenallee: Eckhaus mit Markisen, Passanten, Bus und Eingang zum Hinterzimmer" width="100%">

</div>

> [!TIP]
> **Das ist ein Community-Projekt – mitmachen ist ausdrücklich erwünscht!**
> Neue Missionen, Easter Eggs, Features, Kieze, Balancing, Übersetzungen, Fehler finden: Jeder Beitrag zählt,
> auch kleine. Wie es geht, steht unter [Mitmachen](#mitmachen--ein-community-projekt) und in der [CONTRIBUTING.md](CONTRIBUTING.md).

---

> [!WARNING]
> **Empfohlen ab 18 Jahren.** Das Spiel enthält realistische Gewalt mit Schuss- und Stichwaffen, Drogenhandel,
> Erpressung, Zuhälterei als Spielthema, Korruption und grobe Sprache. Selbstkennzeichnung; eine Einstufung durch
> USK/IARC liegt noch nicht vor. Alle Personen, Gruppen und Handlungen sind frei erfunden.

## Inhalt

- [Mitmachen – ein Community-Projekt](#mitmachen--ein-community-projekt)
- [Das Spiel](#das-spiel)
- [Bilder](#bilder)
- [Spielen](#spielen)
- [Steuerung](#steuerung)
- [Wie OpenStreetMap-Daten genutzt werden](#wie-openstreetmap-daten-genutzt-werden)
- [Entwicklung](#entwicklung)
- [Architektur](#architektur)
- [Qualität](#qualität)
- [Veröffentlichung auf GitHub Pages](#veröffentlichung-auf-github-pages)
- [Datenschutz und Fehlerberichte](#datenschutz-und-fehlerberichte)
- [Lizenzen und Quellen](#lizenzen-und-quellen)

## Mitmachen – ein Community-Projekt

Berlin Syndikat gehört nicht einer Person, sondern soll **mit allen wachsen, die Lust darauf haben**.
Ich freue mich über jeden Beitrag – besonders über:

| | |
|---|---|
| 🎯 **Missionen und Aufträge** | neue Jobs für Kontakte und Leute auf der Straße – Coups, Fahrten, Verfolgungen, Verrat |
| 🥚 **Easter Eggs** | Berliner Eigenheiten, versteckte Orte, seltene Begegnungen, kleine Geheimnisse |
| ✨ **Features** | neue Mechaniken, Fahrzeuge, Waffen, Gebäude, Minispiele, Barrierefreiheit |
| 🗺️ **Kieze und Bezirke** | mehr Berlin: neue Reviere, Orte, Ereignisse |
| ⚖️ **Balancing** | Wirtschaft, Polizei, Rivalen – mit der Balance-Simulation messbar |
| 🌍 **Sprachen** | Übersetzungen verbessern oder neue Sprachen hinzufügen |
| 🐞 **Fehler** | melden (im Spiel: Menü → Fehlerberichte) oder beheben |

**So geht's:** Idee als [Issue](https://github.com/DamienDrash/berlin-syndikat/issues/new/choose) vorschlagen
(Vorlagen für Mission, Easter Egg, Feature und Fehler) oder direkt einen Pull Request schicken.
Wo was liegt, wie eine Mission aufgebaut ist und welche Regeln für Easter Eggs gelten, steht in der
[CONTRIBUTING.md](CONTRIBUTING.md). Einstiegsaufgaben sind mit **good first issue** markiert.
Fragen und Ideen sind auch ohne Code willkommen.

## Das Spiel

Du beginnst **allein** an einer Straßenecke deiner Wahl. Zwei Ebenen greifen ineinander:

| Straße – du spielst selbst | Stadt – du führst |
|---|---|
| Frei laufen und fahren auf **echten Berliner Straßen** (OpenStreetMap) – zu Fuß in **isometrischer Schrägsicht**, im Fahrzeug mit Verfolgerkamera, Draufsicht oder im **Cockpit** mit Spiegeln, Tacho, Navi und Radio | **36 Kieze** in 12 Bezirken sichern, verteidigen, erobern |
| **Jedes Fahrzeug knacken** – Autos, Taxis, Transporter, Busse, Streifenwagen | **Crew ohne Obergrenze**: anwerben, Söldner, Erpressung, Übernahme |
| **Aufträge** von Kontakten und Leuten auf der Straße (gelbes **!**) | **Aufgaben** zuweisen: Dealen, Schutzgeld, Rotlicht, Überfälle, Wache … |
| **Nah- und Schusswaffen**, Westen, Verbandszeug | **Kasse**: Löhne, Unterhalt, Beamte – wer nicht zahlt, trägt die Folgen |
| **Polizei** mit Fahndungssternen, Verfolgung, ab Stufe 4 SEK | **Tarnfirmen** waschen Geld, **Beamte** öffnen Türen |
| **U-Haft** mit Folgen: geschwächt und unter Beobachtung | **Rivalen** führen Kriege, schließen Bündnisse – auch mit dir |

**Die Welt** ist durchgehend Pixel-Art, zu Fuß und in Innenräumen isometrisch: begrenzte Farbpalette, harte Pixel, warme Lichtinseln
bei Nacht. Häuser, die deine Figur verdecken, klappen auf und zeigen einen Grundriss (erfunden, keine echten Wohnungen).
Fernsehturm, Brandenburger Tor, Siegessäule, Gedächtniskirche und Oberbaumbrücke haben eigene Modelle. **Zehn Innenräume**
sind begehbar: Hinterzimmer, Späti und Hassans Kiosk an der Sonnenallee, Club und Imbiss am Kottbusser Tor, Werkstatt an der Hermannstraße,
dazu Taxizentrale, Boxkeller, Restaurant und Kanzlei. Die Coups haben eigene Räume.
Einige Kapitel spielen dort, im Hinterzimmer kann man Zeit absitzen. Sie bleiben zu, solange du gesucht wirst oder ein Auftrag läuft.

**Aufstieg in fünf Stufen:** Einzelgänger → Clique → Straßenbande → Syndikat → **Großfamilie**.
Mit jeder Stufe wird auch die Gegenseite härter: vom Polizeiabschnitt bis zu LKA, BKA und Bundesanwaltschaft.

**Deine Figur** stellst du zu Beginn selbst zusammen: Aussehen, sechs Eigenschaften (Nahkampf, Schießen, Fahren,
Knacken, Charisma, Ausdauer) mit 8 freien Punkten, Startkiez und Vorleben – Taxifahrer, Kleindealer, Schläger,
Autoknacker, Ex-Soldat, Kleinbetrüger oder Türsteher. Die drehbare Vorschau zeigt sie so, wie sie im Spiel aussieht. Eigenschaften wachsen durch Tun und Training-Aufträge.

**Einstieg:** „Sofort spielen“ startet mit fertiger Figur ein paar Schritte vor Hassans Kiosk, „Eigene Figur erstellen“ öffnet den Editor. Hassans erste Runde liegt immer im gewählten Startkiez und führt in Laufen, Reden, Fahren und Fahndung ein; Tipps erscheinen erst, wenn man sie braucht, passend zu Tastatur, Gamepad oder Touch. Aussehen und Namen ändert man später am Spiegel im Hinterzimmer.

**Geschichten:** Neun Bekannte – Hassan vom Kiosk, Mehmet mit seinem Taxi, der Schrauber Dragan, Kalle, Lena, Ivo, Dr. Sommerfeld, Aziz und
Kommissar Overbeck – haben je eine eigene Geschichte in fünf Kapiteln, dazu kommt eine zu jedem Vorleben. Man redet, wartet auf Nacht oder Nebel,
beschattet, sucht Spuren, begleitet, verteidigt, fährt Rennen und entscheidet. Entscheidungen bleiben: als Einnahme, als Ärger, als Wagen
in der Garage oder in dem, was die Leute später sagen. Alles steht in der Akte unter „Geschichten“, nichts davon ist Pflicht.

**Geheimes Berlin:** Sechzig Überwachungskameras an echten Kreuzungen, zwölf Mixtapes mit eigener Musik fürs Autoradio, vierundzwanzig Aufkleber
einer Sprüherin und fünfzehn Geheimnisse, die nur zur richtigen Zeit, beim richtigen Wetter oder für Geduldige da sind. Die Akte sammelt
unter „Geheimes“ Fundstücke und Gerüchte. Lösungen stehen dort nicht, und hier auch nicht.

**Lebendige Straße:** Auf dem Gehweg passiert etwas, ohne dass ein Menü aufgeht: ein Sofa blockiert die Kreuzung, ein Taschendieb rennt, ein Bus bleibt liegen.
Zwanzig Bewohner haben einen Tagesablauf und merken sich, wie man sich im Kiez benimmt. Es gibt Markttage und vier Feste, zwölf Aufträge, die nur bei Nebel, Schnee,
Gewitter oder zur richtigen Stunde gehen, und einen Schwarzmarkt mit eigenen Preisen je Bezirk. Hinweise darauf kommen aus dem Autoradio und aus der Morgenzeitung im Hinterzimmer.

**Große Coups:** Fünf große Dinger, eines je Stufe: Wettbüro, Pfandhaus, Geldtransporter, Container im Westhafen und ein Auktionshaus am Kurfürstendamm.
Erst sieht man sich den Ort selbst an, dann hängt alles an der Pinnwand im Hinterzimmer: Weg (leise, laut, getarnt), Leute, Fluchtwagen, Uhrzeit und Wetter.
Drinnen gibt es Wachen mit Blickfeld, Kameras und jedes Mal etwas, das nicht im Plan stand. Danach kommen Abrechnung, Presse und Fahndung.

**Crew und Rivalen:** Deine Leute haben Eigenschaften, ein Ziel und jemanden, an dem ihnen etwas liegt. Am Spieltisch im Hinterzimmer kann man mit ihnen reden; zwölf persönliche
Aufträge ergeben sich daraus. Lohn allein hält niemanden: Wer gehen will, zeigt es vorher. Die acht Rivalengruppen haben Anführer, die man in ihrem Revier trifft und besiegen, zum Verbündeten machen oder einbinden kann.

**Finale:** Ab Stufe 2 ermittelt KK Reimann vom LKA. Sie ist nicht käuflich und sucht nach Mustern. Nach Stufe 5 läuft eine letzte Woche, die auf eines von vier Enden zusteuert:
Herrschaft, Friede, Ausstieg oder Fall. Der Rückblick nennt jede Entscheidung, danach geht das Spiel weiter. In der Akte stehen fünfzig Erfolge, fünfzehn davon verdeckt; sie bleiben auf dem Gerät.

**Zeit:** Ein Spieltag dauert bei 1× rund 20 Minuten, das Licht wandert fließend mit. Abgerechnet wird je **Runde** (48 Spielminuten, rund 40 Sekunden).

**Wetter:** klar, bewölkt, Regen, Gewitter, Nebel und Schnee wechseln fließend mit der Spieluhr. Nasse und verschneite Straßen
verlängern den Bremsweg, für dich und den Verkehr. Bei Regen sind weniger Leute unterwegs, manche mit Schirm; Nebel und Starkregen
verkürzen die Sicht der Polizei. „Weniger Bewegung“ schaltet Blitze ab und beruhigt den Niederschlag.

**Ziel:** 33 Kieze, die Senatsverwaltung auf der Gehaltsliste und Stufe 5 – ein Durchgang dauert viele Stunden. Danach geht es weiter.

## Bilder

| Stadtplan: alle Bezirke | Nacht in Neukölln |
|---|---|
| <img src="docs/screenshots/stadt.jpg" alt="Stadtplan mit allen zwölf Bezirken und Kontrollanteilen"> | <img src="docs/screenshots/nacht.jpg" alt="Nächtliche Straße in Isometrie mit Laternenlicht und beleuchtetem Späti"> |

| Am Brandenburger Tor | Im Cockpit |
|---|---|
| <img src="docs/screenshots/iso/etappe3-brandenburger-tor.jpg" alt="Brandenburger Tor mit Torhaus und Pariser Platz in isometrischer Pixel-Art"> | <img src="docs/screenshots/iso/etappe2-fahrt-cockpit.jpg" alt="Cockpit mit Spiegeln, Tacho, Radio und Navi"> |

| Hinterzimmer | Werkstatt |
|---|---|
| <img src="docs/screenshots/iso/etappe3-raum-hinterzimmer.jpg" alt="Hinterzimmer als isometrischer Innenraum"> | <img src="docs/screenshots/iso/etappe3-raum-werkstatt.jpg" alt="Autowerkstatt als isometrischer Innenraum"> |

| Regennacht | Schnee |
|---|---|
| <img src="docs/screenshots/wetter/regen-nacht.jpg" alt="Nächtliche Kreuzung bei Regen mit Schirmen und spiegelnden Lichtern"> | <img src="docs/screenshots/wetter/schnee.jpg" alt="Verschneite Kreuzung in Mitte mit Reifenspuren"> |

| Gewitter | Regen im Cockpit |
|---|---|
| <img src="docs/screenshots/wetter/gewitter-blitz.jpg" alt="Blitz schlägt neben einer Kreuzung ein"> | <img src="docs/screenshots/wetter/cockpit-regen.jpg" alt="Cockpit bei Regen mit Tropfen und Scheibenwischer"> |

| Gespräch in Neukölln | Beschatten |
|---|---|
| <img src="docs/screenshots/geschichten/gespraech.jpg" alt="Gespräch mit Frau Kowalke mit drei Antworten zur Wahl"> | <img src="docs/screenshots/geschichten/beschatten.jpg" alt="Eine Person dreht sich beim Beschatten auf der Straße um"> |

| Nachtöffnung am Kiosk | Geschichten in der Akte |
|---|---|
| <img src="docs/screenshots/geschichten/nachtoeffnung.jpg" alt="Nächtlicher Überfall auf den Kiosk bei Regen"> | <img src="docs/screenshots/geschichten/akte.jpg" alt="Akte mit den Tagebucheinträgen zweier Geschichten"> |

| Plänterwald | Gerüchte in der Akte |
|---|---|
| <img src="docs/screenshots/geheimes/plaenterwald.jpg" alt="Stillgelegtes Riesenrad und Karussell auf einer Lichtung"> | <img src="docs/screenshots/geheimes/akte.jpg" alt="Akte mit einer Liste von Gerüchten, eines davon gelüftet"> |

| Morgenzeitung im Hinterzimmer | Kiezfest am Reuterplatz |
|---|---|
| <img src="docs/screenshots/strasse/zeitung.jpg" alt="Aufgeschlagene Zeitung mit Schlagzeilen, Wetter und Markttagen"> | <img src="docs/screenshots/strasse/kiezfest.jpg" alt="Abendliches Fest mit Ständen und Besuchern auf einer Kreuzung"> |

| Pinnwand im Hinterzimmer | Hafenbüro mit Wachen |
|---|---|
| <img src="docs/screenshots/coups/pinnwand.jpg" alt="Pinnwand mit Ausgespähtem und Plan für das Auktionshaus"> | <img src="docs/screenshots/coups/hafenbuero.jpg" alt="Büro im Westhafen mit zwei Wachen, eine mit sichtbarem Blickfeld"> |

| Wer gerade am Spieltisch sitzt | Rückblick nach dem Finale |
|---|---|
| <img src="docs/screenshots/finale/spieltisch.jpg" alt="Liste der Crew mit Porträts, Treue und Eigenschaften über dem Gespräch"> | <img src="docs/screenshots/finale/rueckblick.jpg" alt="Rückblick mit Zahlen und den einzelnen Entscheidungen"> |

## Spielen

**Im Browser:** [https://damiendrash.github.io/berlin-syndikat/](https://damiendrash.github.io/berlin-syndikat/) – ohne Installation, ohne Konto. Voraussetzungen:

- aktueller Chrome, Edge, Firefox oder Safari mit **WebGL 2** und eingeschalteter Hardwarebeschleunigung
- Tastatur und Maus, Gamepad (Xbox-/PlayStation-Belegung) oder Touch auf Handy und Tablet (Querformat); am Rechner empfohlen ab 1280 × 720
- Sprache: Deutsch bei deutschem Browser, sonst Englisch; umstellbar unter Menü → Einstellungen
- beim ersten Start ca. 3 MB Code und Stadtplan, danach Kartenkacheln nach Bedarf (insgesamt bis 90 MB, werden im Browser zwischengespeichert)

**Gemeinsam spielen (Prototyp):** Bis zu vier Leute teilen sich ein Berlin, gleichzeitig oder jede Person, wann sie mag. Crew, Geld und Geschichten
bleiben bei der eigenen Figur, die Kieze zählen für alle. Bisher verbindet das nur Fenster im selben Browser, zwischen Geräten hilft eine Datei.
Wie es ins Internet käme, steht in [docs/mehrspieler.md](docs/mehrspieler.md).

| Auf der Straße | Was sich getan hat |
| --- | --- |
| <img src="docs/screenshots/gemeinsam/strasse.jpg" alt="Eine zweite Spielfigur mit Namensschild auf dem Gehweg"> | <img src="docs/screenshots/gemeinsam/stadt.jpg" alt="Seite der gemeinsamen Stadt mit Ziel, Personen und Neuigkeiten"> |

**Spielstände** liegen im Browser: Autosave alle 90 Sekunden und nach jeder Runde, drei weitere Plätze,
je eine Rückfallkopie, Export/Import als Datei. Ältere Spielstände werden automatisch übernommen.

## Steuerung

Alle Tasten sind unter **Menü → Einstellungen → Steuerung** frei belegbar.

| Taste | zu Fuß | im Fahrzeug |
|---|---|---|
| `W` `A` `S` `D` / Pfeile | laufen | Gas, Bremse/Rückwärts, lenken |
| `Shift` | sprinten | Boost |
| Linksklick / `Leertaste` | Angriff auf Mausziel / nächstes Ziel | `Leertaste`: Handbremse (driften) |
| `F` | Fahrzeug knacken | aussteigen |
| `E` | ansprechen, im Hinterzimmer warten, beim Hehler verkaufen, Räume betreten und verlassen | |
| `V` | | Ansicht: Verfolger, Cockpit, Draufsicht |
| `G` | | Radiosender wechseln |
| `R` · `1`–`9` | nachladen · Waffe wählen | |
| `X` | Auftrag abbrechen | |
| `Q` / `E` | Kamera drehen | |
| Rechtsklick (doppelt) | zum Ziel gehen (rennen), auch in Räumen | zum Ziel fahren, bremst vor Wagen und Leuten (doppelt: schnell, ohne Rücksicht); auf den eigenen Wagen: aussteigen |
| Mausrad | zoomen | |
| `Tab` · `J` · `Esc` | Straße ↔ Stadt · Akte · Menü und Pause | |

**Gamepad:** linker Stick laufen und lenken, rechter Stick Kamera, `RT` Gas bzw. Angriff, `LT` Bremse bzw. rennen,
`A` Aktion, `B` Handbremse bzw. rennen, `X` Angriff, `Y` ein-/aussteigen, `LB`/`RB` Waffe bzw. Ansicht und Radio,
Steuerkreuz: hoch Straße ↔ Stadt, runter nachladen, links/rechts Kamera; `Start` Pause, `Back` Akte.
In Menüs: Steuerkreuz oder linker Stick wählt aus, `A` bestätigt, `B` zurück, `LB`/`RB` Reiter, rechter Stick rollt.

Das Spiel lässt sich ganz mit der Maus, ganz mit der Tastatur (Menüs mit den Pfeiltasten) oder ganz mit dem Gamepad spielen.

**Touch:** Stick links unten (im Fahrzeug hoch = Gas, runter = Bremse), Knöpfe rechts; Wischen dreht die Kamera
bzw. verschiebt die Stadtkarte, zwei Finger zoomen, Tippen wählt Bezirke und greift auf der Straße an.

Hinweise wie „Hinterzimmer betreten“ stehen an Tür oder Figur und nennen die Taste, die gerade gilt: belegte Taste, Gamepad- oder Touch-Knopf.

**Barrierefreiheit:** gut lesbare Schrift (Atkinson Hyperlegible), Textgröße bis 150 %, Farbpaletten für Protanopie, Deuteranopie und Tritanopie,
„Weniger Bewegung“ (keine Blink-, Wackel- und Röhreneffekte), Pixelgröße und Konturen einstellbar, Einführung abschaltbar, vollständig per Tastatur bedienbare Menüs.

## Wie OpenStreetMap-Daten genutzt werden

Die Stadt ist nicht nur Hintergrundkarte, sie wird **aus OpenStreetMap-Daten gebaut**: `tools/build_osm.py` liest
einen Berlin-Auszug und erzeugt 4.151 Kacheln mit Straßen (Breite, Spuren, Typ), Gebäudegrundrissen samt Höhe und
Stockwerken, Grünflächen, Gewässern, Gleisen und Straßennamen. Im Spiel werden daraus zur Laufzeit 3D-Gebäude,
befahrbare Straßen mit Verkehr, die Kollision, die Minikarte und das Navi. Bezirksgrenzen stammen ebenfalls aus OSM.

## Entwicklung

```bash
npm install          # einmalig
npm run dev          # Entwicklungsserver auf http://localhost:5173
npm test             # automatische Tests (Vitest)
npm run build        # fertiger Build in dist/
npm run preview      # Build lokal ansehen auf http://localhost:4173
npm run sim:balance  # Balance-Simulation (Computerspieler, dauert einige Minuten)
```

Nur im Entwicklungsserver verfügbar:

| Adresse | Zweck |
|---|---|
| `/?debug` | `window.__engine`, `__world`, `__ui` in der Konsole |
| `/?shot=street` · `city` · `night` · `syndikat` · `mitte_car` · `innenraum` · `spaeti` · `club` · `werkstatt` | feste Szenen für Screenshots; `innenraum` ist das Hinterzimmer. Zusätzlich `&wetter=klar\|bewoelkt\|regen\|gewitter\|nebel\|schnee` und `&stunde=0…23` |
| `/?touch` | Touch-Steuerung auch im Desktop-Browser zeigen |

**Karte neu erzeugen** (Python 3 mit `osmium`, `shapely`, `numpy`):

```bash
# Berlin-Auszug von Geofabrik nach data/ legen, dann:
npm run build:map
```

## Architektur

```
index.html              Gerüst: HUD, Panels, Dialoge, Ladebildschirm
src/main.js             Start: WebGL-Prüfung, Stadtplan laden, Spiel starten, Service Worker
src/game.js             Verdrahtung von Welt, Spiellogik, Oberfläche, Ton und Spielschleife
src/config.js           Release-Werte: Version, Impressum, Altersgrenze, Repository für Fehlerberichte
src/i18n/               Spracherkennung, t(), englische Wörterbücher (Deutsch ist Quellsprache)
src/data/               Kataloge: Stufen, Kieze, Rivalen, Aufträge, Waffen, Aufgaben, Beamte
src/data/story/         Geschichten: Figuren, Orte, Gespräche, Vorteile (wird nachgeladen)
src/data/secrets/       Geheimes Berlin: Kameras, Mixtapes, Aufkleber, Geheimnisse (enthält Lösungen)
src/data/coups/          Große Coups: Orte, Wege, Wendungen, Nachspiel (wird nachgeladen)
src/data/crew/           Crew: Eigenschaften, Bindungen, Ziele, persönliche Aufträge (wird nachgeladen)
src/data/street/         Lebendige Straße: Ereignisse, Begegnungen, Bewohner, Sätze, Meldungen, Kalender
src/engine/
  gameState.js          Spiellogik (Wirtschaft, Crew, Rivalen, Polizei, Justiz, Aufträge) – ohne DOM
  saveStore.js          Speicherplätze, Rückfallkopien, Migration alter Spielstände
  settings.js           Einstellungen, Grafikstufen, Tastenbelegung
  berlinWorld.js        three.js-Szene, Kamera, Eingabe, Tag/Nacht, dynamische Auflösung
  gameClock.js          Spieluhr: Schritte, Runden, Uhrzeit und Dauern
  weather.js            Wetter: Ablauf aus Startwert und Uhr, Nässe, Schneedecke, Auswirkungen
  gamepad.js            Gamepad-Eingabe (Standardbelegung)
  inputGlyphs.js        Beschriftung der Tasten, Gamepad- und Touch-Knöpfe in Hinweisen
  driveViews.js         Verfolger, Cockpit mit Spiegeln, Draufsicht
  streetPlayer.js       Spielfigur zu Fuß und im Fahrzeug, Fahrphysik
  iso/                  Iso-Pixel-Stil: Kamera, Palette, Materialien, Requisiten, Figuren, Hausaufschnitt, Wahrzeichen
  iso/rooms/            begehbare Innenräume
  osmTiles.js           Kachel-Streaming (500 m × 500 m) mit Web Workern
  berlinTraffic.js      Verkehr, Passanten, Bahnen, Polizei
  missions.js           Aufträge auf der Straße, Kampf, Fahrzeugklau, Fahndung
  streetLife.js         Leute mit Aufträgen, Hehler
  story.js              Geschichten: Freischaltung, Bedingungen, Folgen, Entscheidungen
  storySteps.js         Schrittarten: Gespräch, Beschatten, Suchen, Begleiten, Verteidigen, Liefern, Rennen
  secrets.js            Geheimes Berlin: Zählung, Folgen, Spielstand
  secretPlaces.js       eigene Bauwerke wie Riesenrad, alter Bahnsteig, Lauben
  eggs/                 Ablauf, Modelle und Töne der Geheimnisse (wird nachgeladen)
  coup/                 Große Coups: Regelwerk, Einbruch, Ausspähen (wird nachgeladen)
  crew/                 Crew: Gespräche, Unruhe, Verrat (Inhalte werden nachgeladen)
  multi/                gemeinsame Stadt: Dokument, Leitung, Abgleich, Figuren der anderen
  finale/               Ermittlerin mit Mustererkennung, Erfolge
  street/               Lebendige Straße: Gedächtnis, Ruf, Markt, Szenen, Feste (wird nachgeladen)
  talk.js               Ablauf eines Gesprächs
  models.js             prozedurale Fahrzeug- und Figurenmodelle (instanziert)
  sound.js              synthetischer Ton: Effekte, Musik, Stadt, Motor, Sirene
  errorReport.js        lokale Fehlerberichte ohne personenbezogene Daten
  playCounter.js        anonyme Zählung von Spielstarts (abschaltbar)
src/ui/
  uiController.js       Panels, HUD, Minimap, Charakter-Editor
  shell.js              Titel, Altersabfrage, Pause, Spielstände, Einstellungen, Rechtliches, U-Haft
  storyUi.js            Gespräche, Sprechblasen, Warten, Reiter „Geschichten“
  streetUi.js           Radiomeldungen, Morgenzeitung, Preistafel, Räume im Kiez
  portrait.js           Porträts: Büsten im Stil der Figuren
  tutorial.js           Einführung: Tipps im passenden Moment
  touchControls.js      Touch-Stick, Knöpfe und Gesten
public/osm/             Stadtplan-Übersicht und 4.151 Kartenkacheln (ODbL)
public/sw.js            Service Worker: Kacheln und Code im Browser-Cache
public/brand/           Logo, Favicon, App-Icons, Vorschaubild (Open Graph)
public/manifest.webmanifest  Installierbar als Web-App (Vollbild, Querformat)
tests/                  Vitest-Suite und Balance-Simulation
tools/build_osm.py      Erzeugt die Kartendaten aus OpenStreetMap
```

**Grundsätze**

- Spiellogik (`gameState.js`) kennt weder DOM noch three.js und ist vollständig in Node testbar.
- Maßstab 1 Welteinheit = 1 Meter; dieselbe Projektion in `tools/build_osm.py` und `src/data/berlinMapGeo.js`.
- Der Grafikstil ist in [`docs/stil-iso-pixel.md`](docs/stil-iso-pixel.md) festgelegt: Kamera, Pixelgröße, Palette, Licht, Räume.
- Alle Modelle, Texturen und Klänge entstehen im Programm – keine fremden Assets.
- Spielstände sind versioniert (`SAVE_VERSION`); jede Änderung am Format bekommt eine Migrationsstufe in `saveStore.js` und einen Test.

## Qualität

| Bereich | Umsetzung |
|---|---|
| Tests | Vitest: Spielstände und Migration, Haft-Folgen, Crew-Aufgaben, 30-Tage-Wirtschaft, Rivalen-Kriege/Bündnisse, Aufstieg ohne Festfahren, Katalog-Verweise, Fehlerbericht-Bereinigung, Tastenbelegung und Tastenhinweise, Spieluhr und Tageslicht, Wetter und Bremswege, Übersetzungen, Iso-Darstellung (Kamera, Palette, Requisiten, Hausaufschnitt, Eingänge, Ufer) |
| Leistung | Kartenübersicht zur Laufzeit statt im Bundle, Spielcode rund 256 kB und three.js rund 132 kB (gzip) in getrennten Paketen, Kachel-Streaming in Web Workern, instanzierte Modelle, Grafikstufen nach Gerät, dynamische Auflösung zum Halten der Bildrate, Service-Worker-Cache |
| Sicherheit | strenge Content-Security-Policy im Build, keine externen Skripte oder Schriften, einzige erlaubte Fremdadresse ist der Spielstart-Zähler, `no-referrer` |
| Robustheit | Fehler pro Bild werden abgefangen; bei Wiederholung Absturzdialog mit gesichertem Spielstand; WebGL-Verlust wird erkannt; Rückfallkopie bei beschädigtem Spielstand |
| Barrierefreiheit | Textgröße, Farbsehschwäche-Paletten, reduzierte Bewegung, sichtbarer Tastaturfokus, frei belegbare Tasten |

## Veröffentlichung auf GitHub Pages

Der Workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) führt bei jedem Push auf `main` Tests und
Build aus, prüft die Größengrenzen von GitHub Pages und veröffentlicht `dist/`.

1. Repository auf GitHub anlegen und pushen.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Vor dem ersten öffentlichen Release in [`src/config.js`](src/config.js) das **Impressum** ausfüllen und `GITHUB_REPO` prüfen.

Der Build verwendet relative Pfade (`base: './'`) und funktioniert deshalb unter `https://<name>.github.io/<repo>/`.

## Datenschutz und Fehlerberichte

- Keine Konten, keine Cookies, keine Werbung, keine externen Skripte oder Schriften.
- **Spielstarts werden anonym gezählt:** Beim Start eines Spiels geht höchstens einmal pro Seitenaufruf eine Anfrage an
  [GoatCounter](https://www.goatcounter.com) – mit Ereignisname, Bildschirmgröße und Domain der verweisenden Seite, ohne Cookies,
  Spielstand oder Namen. Technisch bedingt werden auch IP-Adresse und Browserkennung übertragen; die IP-Adresse speichert
  GoatCounter nicht (Einzelheiten in der Datenschutzerklärung im Spiel). Abschaltbar unter Menü → Einstellungen → Datenschutz; bei „Do Not Track“ wird nie gezählt.
- Spielstände, Einstellungen und Fehlerberichte bleiben im Browser (`localStorage`); im Menü vollständig löschbar.
- **Fehlerberichte** werden lokal gesammelt (Version, Browser, Grafikkarte, Fehlerstelle, letzte Aktionen).
  Namen aus dem Spielstand, E-Mail-Adressen und Benutzerpfade werden vorher entfernt.
  Gesendet wird nur auf Wunsch: als vorausgefülltes GitHub-Issue, das man vor dem Absenden sieht.
  Ein eigener Empfänger (`REPORT_ENDPOINT`) ist vorbereitet, standardmäßig aus.

## Lizenzen und Quellen

- **Kartendaten:** © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/).
  Die aufbereiteten Kacheln in `public/osm/` sind eine abgeleitete Datenbank und stehen ebenfalls unter der ODbL;
  das Erzeugungsskript liegt unter `tools/build_osm.py`.
- **three.js** – MIT-Lizenz · **Vite**, **Vitest** – MIT-Lizenz (nur Entwicklung)
- **Schriften:** Atkinson Hyperlegible (Braille Institute) und Jersey 10 (Soft Type Project) – SIL Open Font License 1.1, Texte in `public/licenses/`.
- **Grafik, Ton, Musik im Spiel:** im Programm erzeugt, keine fremden Assets.
- **Logo, App-Icon, Teaser, Banner** (`public/brand/`, `docs/brand/`): KI-gestützt erstellt (ChatGPT) für dieses Projekt, eigenes Bärenmotiv ohne Bezug zum Berliner Landeswappen.
- **Quellcode:** [MIT-Lizenz](LICENSE) © 2026 Damien Frigewski.
- **Ausgenommen von MIT:** Name „Berlin Syndikat“, Bärenlogo und Markengrafiken – alle Rechte vorbehalten. Forks bitte mit eigenem Namen und Logo.

Alle Figuren, Gruppen, Firmen und Amtsträger sind frei erfunden. Orte und Behördenbezeichnungen dienen als Kulisse
und sind bewusst verfremdet. Das Spiel verherrlicht keine Kriminalität.
Wenn dich Themen des Spiels belasten: Telefonseelsorge **0800 111 0 111** · Sucht & Drogen Hotline **01806 313031**.

**Kontakt:** über die [Issues-Seite](https://github.com/DamienDrash/berlin-syndikat/issues). Impressum und Datenschutzerklärung stehen im Spiel unter Menü → Rechtliches.
