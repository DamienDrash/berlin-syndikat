# Contributing · Mitmachen

**English below · Deutsch weiter unten**

Berlin Syndikat is meant to be a **community project**. Everyone is welcome to shape the game: new jobs and
missions, easter eggs, features, turfs, balancing, translations, art, sound, bug fixes, ideas. You don't need to
be a pro – small contributions are just as welcome as big ones.

## Ways to contribute

| You want to … | Start here |
|---|---|
| Suggest a mission, easter egg or feature | open an issue with the matching template |
| Report a bug | in-game **Menu → Error reports** creates a pre-filled issue, or use the bug template |
| Write a new street job | `src/data/streetCatalog.js` → `MISSIONS` (see below) |
| Add a random event for the city map | `src/data/gameCatalog.js` → `EVENTS` |
| Hide an easter egg | anywhere – see the rules below |
| Improve balancing | `src/data/gameCatalog.js` (tiers, rackets, fronts, officials) and `npm run sim:balance` |
| Translate or polish English text | `src/i18n/en/*.js` (keys are the German originals) |
| Build props, interiors or landmarks | `src/engine/iso/`; the style rules are in `docs/stil-iso-pixel.md` (German) |
| Pick something ready to start | issues labelled **good first issue** or **help wanted** |

## Getting started

```bash
git clone https://github.com/DamienDrash/berlin-syndikat.git
cd berlin-syndikat
npm install
npm run dev        # http://localhost:5173  (add ?debug for window.__engine / __world)
npm test           # must stay green
```

Useful dev URLs: `/?shot=street&debug` starts directly on the street, `/?touch` shows the touch controls,
`/?shot=innenraum`, `spaeti`, `club` and `werkstatt` start inside the four interiors.

## Writing a mission

A street job is a list of steps. Step types: `goto` (walk/drive to a marker at a distance range in metres),
`hold` (stay in place for some seconds), `fight` (enemies), `evade` (lose the police), `drive` (driving task),
`steal` (break into a car).

```js
{ id: 'my_job', cat: 'raub', name: 'Kiosk-Coup', minTier: 1, desc: 'One sentence, gritty and short.',
  steps: [
    { type: 'goto', dist: [120, 260], text: 'Go to the kiosk' },
    { type: 'hold', secs: 4, wantedOnStart: 2, text: 'Empty the till' },
    { type: 'evade', text: 'Lose the cops' }
  ],
  reward: { dirty: 900, respect: 10, inf: 5 } }
```

Then add its `id` to the `pool` of a contact (`CONTACTS`) or street character (`STREET_NPCS`) so someone offers it.
Texts are written in German in the catalogue; add the English translation of every new text to
`src/i18n/en/data.js`. If you only speak one of the two languages, write that one – someone will help with the other.

## Easter eggs

Hidden things are very welcome: references to Berlin culture, secret places, funny encounters, rare events.
Rules: no real private persons, no hate, no copyrighted material (no copied characters, logos, music or text from
other games, films or brands), keep it fitting the 18+ crime tone without glorifying it. Mention in the pull
request where to find it – we keep a secret list for maintainers, not in the README.

## Pull requests

- One topic per pull request, a short description of what and why.
- `npm test` and `npm run build` must pass (CI checks both).
- For gameplay changes: say how you tested it (and run `npm run sim:balance` for economy changes).
- Saves are versioned: format changes need a migration step in `src/engine/saveStore.js` and a test.
- All assets are generated in code. Please don't add third-party images, sounds or fonts unless the license is
  compatible (CC0, CC-BY, OFL, MIT) and you note the source.
- By contributing you agree that your code is released under the [MIT license](LICENSE). The name
  "Berlin Syndikat", the bear logo and brand graphics stay excluded from MIT.

## Code of conduct

Be kind and constructive. The game is about crime; the community isn't. Harassment, discrimination and personal
attacks are not tolerated in issues, pull requests or discussions.

---

# Mitmachen (Deutsch)

Berlin Syndikat soll ein **Community-Projekt** werden. Alle sind eingeladen, das Spiel mitzugestalten: neue
Aufträge und Missionen, Easter Eggs, Features, Kieze, Balancing, Übersetzungen, Grafik, Ton, Fehlerbehebungen,
Ideen. Profi sein musst du nicht – kleine Beiträge sind genauso willkommen wie große.

| Du willst … | Hier geht's los |
|---|---|
| eine Mission, ein Easter Egg oder ein Feature vorschlagen | Issue mit der passenden Vorlage öffnen |
| einen Fehler melden | im Spiel **Menü → Fehlerberichte** (füllt das Issue vor) oder die Fehler-Vorlage |
| einen Straßenauftrag schreiben | `src/data/streetCatalog.js` → `MISSIONS` (Beispiel oben) |
| ein Ereignis für die Stadtkarte bauen | `src/data/gameCatalog.js` → `EVENTS` |
| ein Easter Egg verstecken | überall – Regeln siehe oben |
| am Balancing drehen | `src/data/gameCatalog.js` und `npm run sim:balance` |
| Texte übersetzen oder verbessern | `src/i18n/en/*.js` (Schlüssel sind die deutschen Originaltexte) |
| Requisiten, Innenräume oder Wahrzeichen bauen | `src/engine/iso/`; Stilregeln in `docs/stil-iso-pixel.md` |
| direkt loslegen | Issues mit **good first issue** oder **help wanted** |

Ablauf: `npm install`, `npm run dev`, Änderung machen, `npm test` und `npm run build` grün halten, Pull Request
mit kurzer Beschreibung. Neue Texte schreibst du auf Deutsch in den Katalog und auf Englisch in
`src/i18n/en/`; wer nur eine Sprache kann, schreibt die – den Rest ergänzen andere.

Mit einem Beitrag stimmst du zu, dass dein Code unter der [MIT-Lizenz](LICENSE) steht. Name, Bärenlogo und
Markengrafiken sind davon ausgenommen. Umgangston: freundlich und konstruktiv – das Spiel handelt von
Kriminalität, die Community nicht.
