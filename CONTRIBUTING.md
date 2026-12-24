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
| Write a story with characters and decisions | `src/data/story/` (see “Writing a story”) |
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

## Adding a secret (spoilers ahead)

Secrets ("eggs") have an entry in `src/data/secrets/eggs.js` (name, rumour, epilogue, condition in `WHEN`), their dialogue in
`eggTexts.js` and a small class in `src/engine/eggs/index.js` with `where()`, `start()`, `tick(dt)`, `hint()`, `use()` and `stop()`.
Anything you hear must also be visible, and motion must respect `settings.values.reduceMotion`. The rumour hints, it never explains.
The maintainer keeps the full list of solutions privately, outside this repository.
Please keep solutions out of issues, pull request titles, commit messages, the README and screenshots.

## Adding life to the street

Everything lives in `src/data/street/`: `events.js` (random events, with `later` for consequences), `meets.js` (encounters played in the world, no menu),
`residents.js` (people with a daily routine), `chatter.js` (one-liners of passers-by), `news.js` (radio and paper), `calendar.js` (markets, festivals, district props).
Jobs tied to weather, hours or weekdays are in `src/data/weatherJobs.js`; give them a `when` window. Texts are pairs `[German, English]`.
Goods are generic on purpose, and companies are made up. `tests/street.test.js` checks places, language pairs and that every spot in a room can be reached from its door.

## Planning a big job

Big jobs live in `src/data/coups/index.js`: things to scout (`marks`), one step list per approach (`ways`), a `twist`, the aftermath and the headlines.
Their rooms are in `src/engine/iso/rooms/coups.js`; `b.heist` holds the guards' rounds, cameras, tasks and the exit. The rules are in `src/engine/coup/heist.js` and run without graphics.
`tests/coups.test.js` sends two test players through every break-in: one fights, the other waits until nobody is looking. Keep the crimes vague; this is not a manual.

## Crew, rivals and the ending

Crew traits, bonds and the twelve personal jobs are in `src/data/crew/index.js`; the person in question speaks as `crew`. The rules (loyalty, warning signs, betrayal) are in `src/engine/crew/book.js`:
nobody leaves without at least three signs the player could have noticed. Rival arcs are in `src/data/story/rivalen.js`, the detective and the last week in `finale.js`, the closing lines per ending in `EPILOG`.
A new achievement goes into `src/data/achievements.js` with a `test(state, engine)`; keep the texts free of solutions if it is `hidden`. `tests/crew.test.js` plays every personal job and all four endings.

## Writing a story

Stories live in `src/data/story/`, one file per character. `hassan.js` is the pattern to copy; `cast.js` holds people,
`places.js` real places (latitude/longitude), `perks.js` lasting effects. Register a new file in `index.js`.
Every text is a pair `[German, English]`. Use the helpers from `dsl.js`:

```js
import { says, ICH, ERZ, opt, ask, when, flag } from './dsl.js';
const H = says('hassan');                       // someone from cast.js; ICH = the player, ERZ = narrator

export default {
  id: 'my_story', contact: 'kiosk_hassan',      // or  who: 'some_cast_id'  for someone who isn't a contact
  title: ['Titel', 'Title'],
  chapters: [{
    title: ['Kapitel', 'Chapter'],
    when: { tier: 1, jobs: 3 },                 // opens from this tier and after this many jobs
    note: ['Tagebuch vorher', 'Diary before'],  // must not give the ending away
    after: [{ if: flag('my_choice', 'help'), t: ['Danach', 'Afterwards'] }],
    steps: [ /* see below */ ],
    reward: { dirty: 300, respect: 10, trust: { kiosk_hassan: 1 } }
  }]
};
```

**Lines:** `H('Na?', 'Well?')`, `ask(opt(…), opt(…))` for a question, `hub(…)` for several questions in any order
(an option with `exit: true` ends it), `when(condition, lines, otherLines)`, `fx({…})` for an effect in passing.
An option may carry its own lines plus `{ cost, if, fx, exit }`. All branches flow back into the shared list, so there are no dead ends.

**Steps** – every step has `type` and `text`; `if` skips it when the condition fails, `need: { hours, weather }` pauses
the story until the time is right, `save: true` makes it a checkpoint.

| `type` | What happens | Fields |
|---|---|---|
| `talk` | conversation | `lines`, `who`, `at` (place; without it right where you stand), `phone`, `room` (interior) |
| `choice` | decision that is remembered as `id` | `id`, `options: [{ id, t, lines, fx, if, cost }]`, otherwise like `talk` |
| `goto`, `drive`, `hold` | go, drive, stay | `at` instead of `dist`; `secs`; `ride: { type, color, tough }` (`tough: 4` = a quarter of the damage) |
| `fight` | fight | `enemies: { count, hp, weapon, look, boss, bossWho, bossWeapon, dummy }` (`hp` and `boss` are hit points, `bossWho` says who the boss is), `alone`, `giveWeapon`, `duel: 'flag'` (stores `gewonnen`, `verloren` or `abgebrochen`) |
| `tail` | follow unnoticed | `from`, `to`, `who`, `car: { type, color }`, `speed` |
| `chase` | catch someone | like `tail` |
| `search` | look for clues | `at`, `radius`, `spots: [{ key, lines }]` (`key: true` is the one that counts), `guards`, `guardLook` |
| `escort` | walk someone home | `at`, `who`, `waves: [0.4, 0.8]` (share of the way), `enemies` |
| `defend` | hold a place | `at`, `secs`, `waves`, `hp`, `helpers: { flag, max, looks }`, `enemies` |
| `deliver` | drive something fragile | `at`, `ride`, `cargo`, `fragile`, `score: 'flag'` (condition 0–100), `consume` |
| `race` | race | `points: [places]`, `rivals: [{ who, car, speed }]`, `ride`, `flag` |

**Conditions:** `flag('x')`, `flag('x', 'value')`, `atLeast('x', 2)`, `not(…)`, `any(…)`, or an object with `tier`, `jobs`,
`respect`, `heat`, `crew`, `kieze`, `bg`, `official`, `perk`, `arc`, `wanted`, `hours`, `weather`.
**Effects:** `dirty`, `clean`, `respect`, `heat`, `wanted`, `kompromat`, `xp`, `discount`, `trust`, `rel`, `strength`, `inf`,
`crewLoyal`, `set`, `add`, `perk`, `unperk`, `garage`, `news`.

**Rules:** two or three short sentences per bubble. Everything is invented: no real people, families, firms or brands;
real places are fine. Nobody's origin is the joke. A decision costs something on both sides. No instructions for real
crimes. On foot, tails should be 180–430 m and chases 400–1600 m; `tests/story.test.js` checks this, along with every
branch, place, person and translation. Try it out with `/?shot=street&debug`; `__engine.state.story.arcs.my_story = { ch: 2, step: 0, done: false, jobs: 0 }`
jumps to a chapter.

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
| eine Geschichte mit Figuren und Entscheidungen schreiben | `src/data/story/`, Vorlage `hassan.js`; alle Schritte und Felder stehen oben unter „Writing a story“ |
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
