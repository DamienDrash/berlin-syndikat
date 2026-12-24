<div align="center">

[Deutsch](README.md) · **English**

<img src="docs/brand/banner.jpg" alt="BERLIN SYNDIKAT – bear head and lettering in front of Berlin's night skyline with the TV tower" width="100%">

# BERLIN SYNDIKAT

**From lone wolf to crime family – an isometric pixel-art underworld game on the real map of Berlin.**

Hit the streets yourself, steal cars, run jobs – and at the same time lead a syndicate:
crew, turf, front businesses, officials on the payroll. Runs in the browser, no install –
with keyboard and mouse, gamepad or touch, in English and German.

[![Play now](https://img.shields.io/badge/%E2%96%B6%20play%20now-GitHub%20Pages-2ea44f?style=flat-square)](https://damiendrash.github.io/berlin-syndikat/)
[![Game starts](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fberlin-syndikat.goatcounter.com%2Fcounter%2Fspielstart.json&query=%24.count&style=flat-square&color=f5a623&label=game%20starts)](https://berlin-syndikat.goatcounter.com/counter/spielstart.json)
[![on itch.io](https://img.shields.io/badge/itch.io-berlin--syndikat-fa5c5c?style=flat-square&logo=itchdotio&logoColor=white)](https://damiendrash.itch.io/berlin-syndikat)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-a855f7?style=flat-square)](CONTRIBUTING.md)
![Recommended 18+](https://img.shields.io/badge/recommended-18%2B-d62828?style=flat-square)
[![Version](https://img.shields.io/badge/version-2.1.0-f4c430?style=flat-square)](CHANGELOG.en.md)
[![Tests and Pages](https://github.com/DamienDrash/berlin-syndikat/actions/workflows/pages.yml/badge.svg)](https://github.com/DamienDrash/berlin-syndikat/actions/workflows/pages.yml)
![three.js](https://img.shields.io/badge/three.js-r170-000000?style=flat-square)
![License MIT](https://img.shields.io/badge/code-MIT-3c527a?style=flat-square)
![Map data ODbL](https://img.shields.io/badge/map-%C2%A9%20OSM%20(ODbL)-7ebc6f?style=flat-square)

### [▶ Play now in your browser](https://damiendrash.github.io/berlin-syndikat/) · [Contribute](#contribute--a-community-project)

<img src="docs/screenshots/strasse.jpg" alt="Isometric pixel-art street on Sonnenallee: corner building with awnings, pedestrians, a bus and the entrance to the back room" width="100%">

</div>

> [!TIP]
> **This is a community project – contributions are explicitly welcome!**
> New missions, easter eggs, features, turfs, balancing, translations, bug hunting: every contribution counts,
> small ones too. See [Contribute](#contribute--a-community-project) and [CONTRIBUTING.md](CONTRIBUTING.md).

---

> [!WARNING]
> **Recommended for ages 18 and up.** The game contains realistic violence with firearms and knives, drug dealing,
> extortion, pimping as a game theme, corruption and coarse language. Self-rated; no USK/IARC rating yet.
> All people, groups and events are fictional.

## Contents

- [Contribute – a community project](#contribute--a-community-project)
- [The game](#the-game)
- [Screenshots](#screenshots)
- [Playing](#playing)
- [Controls](#controls)
- [How OpenStreetMap data is used](#how-openstreetmap-data-is-used)
- [Development](#development)
- [Architecture](#architecture)
- [Quality](#quality)
- [Publishing on GitHub Pages](#publishing-on-github-pages)
- [Privacy and error reports](#privacy-and-error-reports)
- [Licenses and sources](#licenses-and-sources)

## Contribute – a community project

Berlin Syndikat doesn't belong to one person – it is meant to **grow with everyone who wants to join in**.
Every contribution is welcome, especially:

| | |
|---|---|
| 🎯 **Missions and jobs** | new jobs for contacts and people on the street – heists, drives, chases, betrayal |
| 🥚 **Easter eggs** | Berlin quirks, hidden places, rare encounters, little secrets |
| ✨ **Features** | new mechanics, vehicles, weapons, buildings, mini-games, accessibility |
| 🗺️ **Turfs and districts** | more Berlin: new turfs, places, events |
| ⚖️ **Balancing** | economy, police, rivals – measurable with the balance simulation |
| 🌍 **Languages** | improve translations or add new languages |
| 🐞 **Bugs** | report them (in game: Menu → Error reports) or fix them |

**How:** suggest an idea as an [issue](https://github.com/DamienDrash/berlin-syndikat/issues/new/choose)
(templates for mission, easter egg, feature and bug) or send a pull request right away.
Where things live, how a mission is built and the rules for easter eggs are in
[CONTRIBUTING.md](CONTRIBUTING.md). Starter tasks are labelled **good first issue**.
Questions and ideas without code are welcome too.

## The game

You start **alone** on a street corner of your choice. Two layers interlock:

| Street – you play yourself | City – you lead |
|---|---|
| Walk and drive freely on **real Berlin streets** (OpenStreetMap) – on foot in an **isometric view**, in vehicles with a chase camera, top-down or from the **cockpit** with mirrors, speedometer, satnav and radio | Secure, defend and conquer **36 turfs** in 12 districts |
| **Break into any vehicle** – cars, taxis, vans, buses, police cruisers | **Crew without a cap**: recruit, hire mercenaries, blackmail, take over |
| **Jobs** from contacts and people on the street (yellow **!**) | Assign **tasks**: dealing, protection money, red light, robberies, guard duty … |
| **Melee and firearms**, vests, bandages | **Cash flow**: wages, upkeep, officials – if you can't pay, you pay the price |
| **Police** with wanted stars, pursuits, SWAT from tier 4 | **Front businesses** launder money, **officials** open doors |
| **Custody** with consequences: weakened and under surveillance | **Rivals** wage wars and make alliances – with you too |

**The world** is pixel art throughout, isometric on foot and indoors: a limited palette, hard pixels, warm pools of light at night.
Buildings that hide your character open up and show a floor plan (invented, not real homes). The TV Tower, Brandenburg Gate,
Victory Column, Memorial Church and Oberbaum Bridge have their own models. **Ten interiors** can be entered: a back room,
a corner shop and Hassan's kiosk on Sonnenallee, a club and a snack bar at Kottbusser Tor, a garage on Hermannstraße, plus a taxi office,
a boxing cellar, a restaurant and a law office. The heists have rooms of their own. Some chapters take place there, and you
can sit out the time in the back room. They stay closed while you are wanted or on a job.

**Rise through five tiers:** Lone wolf → Clique → Street gang → Syndicate → **Crime family**.
Each tier brings a tougher opponent: from the local precinct up to state and federal investigators and the federal prosecutor.

**Your character** is yours to build: looks, six attributes (melee, shooting, driving, lockpicking, charisma,
stamina) with 8 free points, home turf and background – taxi driver, small-time dealer, thug, car thief,
ex-soldier, con artist or bouncer. The rotatable preview shows them exactly as they look in the game. Attributes grow by doing and through training jobs.

**Getting started:** "Play now" drops a ready-made character a few steps from Hassan's kiosk, "Create your own character" opens the editor. Hassan's first round always takes place in your chosen home turf and teaches walking, talking, driving and losing the police; tips only appear when you need them and match keyboard, gamepad or touch. Change your look and names later at the mirror in the back room.

**Stories:** nine people you know – Hassan from the kiosk, Mehmet with his taxi, Dragan the mechanic, Kalle, Lena, Ivo, Dr. Sommerfeld, Aziz and
Inspector Overbeck – each have a story of their own in five chapters, plus one for every background. You talk, wait for night or fog,
tail people, look for clues, escort, defend, race and decide. Decisions stay with you: as income, as trouble, as a car
in the garage or in what people say later on. Everything is in the case file under “Stories”, and none of it is compulsory.

**Secret Berlin:** sixty surveillance cameras at real junctions, twelve mixtapes with original music for the car radio, twenty-four stickers
by a graffiti artist, and fifteen secrets that only show up at the right hour, in the right weather or for patient people. The case file
collects finds and rumours under “Secrets”. It doesn't give the solutions away, and neither does this page.

**A living street:** things happen on the pavement without a menu opening: a sofa blocks the junction, a pickpocket bolts, a bus breaks down.
Twenty residents follow a daily routine and remember how you behave in their neighbourhood. There are market days and four festivals, twelve jobs that only work in fog, snow,
thunderstorms or at the right hour, and a black market with its own prices in every district. The car radio and the morning paper in the back room drop hints about them.

**Big jobs:** five of them, one per tier: a betting shop, a pawnshop, a cash transport, a container in the Westhafen docks and an auction house on Kurfürstendamm.
First you scout the place yourself, then everything goes up on the pinboard in the back room: approach (quiet, loud, in disguise), people, getaway car, time and weather.
Inside there are guards with a field of view, cameras, and every time something that wasn't in the plan. Afterwards come the split, the press and the police.

**Crew and rivals:** your people have traits, a goal and someone they care about. Talk to them at the card table in the back room; twelve personal jobs
come out of it. Pay alone won't keep anyone: people who want to leave show it first. The eight rival groups have leaders you can meet on their turf and beat, ally with or bring in.

**The ending:** from tier 2 on, Detective Reimann of the state police is on your case. She can't be bought and she looks for patterns. After tier 5 one last week leads to one of four endings:
Power, Peace, Way Out or Fall. The look back lists every decision you made, and the game continues afterwards. The case file holds fifty achievements, fifteen of them hidden; they stay on your device.

**Time:** an in-game day takes about 20 minutes at 1×, and the light changes gradually with it. Accounts are settled every **round** (48 in-game minutes, about 40 seconds).

**Weather:** clear, cloudy, rain, storm, fog and snow change gradually with the game clock. Wet and snowy roads mean longer
braking distances, for you and for traffic. Fewer people are out in the rain, some with umbrellas; fog and heavy rain
shorten how far the police can see. "Reduce motion" turns lightning off and calms rain and snow.

**Goal:** 33 turfs, the Senate administration on the payroll and tier 5 – a run takes many hours. The game continues afterwards.

## Screenshots

| City map: all districts | Night in Neukölln |
|---|---|
| <img src="docs/screenshots/stadt.jpg" alt="City map with all twelve districts and control shares"> | <img src="docs/screenshots/nacht.jpg" alt="Isometric street at night with lamplight and a lit corner shop"> |

| At the Brandenburg Gate | In the cockpit |
|---|---|
| <img src="docs/screenshots/iso/etappe3-brandenburger-tor.jpg" alt="Brandenburg Gate with gatehouse and Pariser Platz in isometric pixel art"> | <img src="docs/screenshots/iso/etappe2-fahrt-cockpit.jpg" alt="Cockpit with mirrors, speedometer, radio and satnav"> |

| Back room | Garage |
|---|---|
| <img src="docs/screenshots/iso/etappe3-raum-hinterzimmer.jpg" alt="Back room as an isometric interior"> | <img src="docs/screenshots/iso/etappe3-raum-werkstatt.jpg" alt="Car repair shop as an isometric interior"> |

| Rainy night | Snow |
|---|---|
| <img src="docs/screenshots/wetter/regen-nacht.jpg" alt="Junction on a rainy night with umbrellas and reflected lights"> | <img src="docs/screenshots/wetter/schnee.jpg" alt="Snow-covered junction in Mitte with tyre tracks"> |

| Storm | Rain in the cockpit |
|---|---|
| <img src="docs/screenshots/wetter/gewitter-blitz.jpg" alt="Lightning strikes next to a junction"> | <img src="docs/screenshots/wetter/cockpit-regen.jpg" alt="Cockpit in the rain with drops and a windscreen wiper"> |

| A talk in Neukölln | Tailing someone |
|---|---|
| <img src="docs/screenshots/geschichten/gespraech.jpg" alt="Conversation with Frau Kowalke offering three replies"> | <img src="docs/screenshots/geschichten/beschatten.jpg" alt="A person being tailed turns round in the street"> |

| Night shift at the kiosk | Stories in the case file |
|---|---|
| <img src="docs/screenshots/geschichten/nachtoeffnung.jpg" alt="Night-time raid on the kiosk in the rain"> | <img src="docs/screenshots/geschichten/akte.jpg" alt="Case file with diary entries from two stories"> |

| Plänterwald | Rumours in the case file |
|---|---|
| <img src="docs/screenshots/geheimes/plaenterwald.jpg" alt="Disused Ferris wheel and carousel in a clearing"> | <img src="docs/screenshots/geheimes/akte.jpg" alt="Case file listing rumours, one of them uncovered"> |

| Morning paper in the back room | Neighbourhood party at Reuterplatz |
|---|---|
| <img src="docs/screenshots/strasse/zeitung.jpg" alt="Open newspaper with headlines, weather and market days"> | <img src="docs/screenshots/strasse/kiezfest.jpg" alt="Evening party with stalls and visitors at a junction"> |

Screenshots show the German interface; the game switches to English automatically in non-German browsers.

| Pinboard in the back room | Harbour office with guards |
|---|---|
| <img src="docs/screenshots/coups/pinnwand.jpg" alt="Pinboard with scouted details and the plan for the auction house"> | <img src="docs/screenshots/coups/hafenbuero.jpg" alt="Office at Westhafen with two guards, one with a visible field of view"> |

| Who's at the card table | Looking back after the ending |
|---|---|
| <img src="docs/screenshots/finale/spieltisch.jpg" alt="List of the crew with portraits, loyalty and traits above the conversation"> | <img src="docs/screenshots/finale/rueckblick.jpg" alt="Look back with figures and every single decision"> |

## Playing

**In the browser:** [https://damiendrash.github.io/berlin-syndikat/](https://damiendrash.github.io/berlin-syndikat/) – no install, no account. Requirements:

- a current Chrome, Edge, Firefox or Safari with **WebGL 2** and hardware acceleration enabled
- keyboard and mouse, gamepad (Xbox/PlayStation layout) or touch on phone and tablet (landscape); on desktop 1280 × 720 or more is recommended
- language: German for German browsers, English for everything else; switchable under Menu → Settings
- first start loads about 3 MB of code and city map, then map tiles as needed (up to 90 MB in total, cached in the browser)

**Play together (prototype):** up to four people share one Berlin, at the same time or whenever each of you likes. Crew, money and stories
stay with your own character, neighborhoods count for everyone. For now this only connects windows in the same browser; between devices, use a file.
How it could go online is described in [docs/mehrspieler.md](docs/mehrspieler.md) (German).

| On the street | What has been going on |
| --- | --- |
| <img src="docs/screenshots/gemeinsam/strasse.jpg" alt="A second player character with a name tag on the sidewalk"> | <img src="docs/screenshots/gemeinsam/stadt.jpg" alt="Shared city page with goal, people and news"> |

**Saves** live in the browser: autosave every 90 seconds and after every round, three more slots,
a fallback copy for each, export/import as a file. Older saves are migrated automatically.

## Controls

All keys can be rebound under **Menu → Settings → Controls**.

| Key | On foot | In a vehicle |
|---|---|---|
| `W` `A` `S` `D` / arrows | walk | gas, brake/reverse, steer |
| `Shift` | sprint | boost |
| Left click / `Space` | attack the mouse target / nearest target | `Space`: handbrake (drift) |
| `F` | break into a vehicle | get out |
| `E` | talk, wait in the back room, sell to the fence, enter and leave interiors | |
| `V` | | view: chase, cockpit, top-down |
| `G` | | change radio station |
| `R` · `1`–`9` | reload · choose weapon | |
| `X` | cancel job | |
| `Q` / `E` | rotate camera | |
| right click (double) | walk (run) to the spot, indoors too | drive to the spot, brakes for cars and people (double: fast, brakes for nobody); on your own car: get out |
| Mouse wheel | zoom | |
| `Tab` · `J` · `Esc` | street ↔ city · case file · menu and pause | |

**Gamepad:** left stick walks and steers, right stick turns the camera, `RT` gas or attack, `LT` brake or run,
`A` action, `B` handbrake or run, `X` attack, `Y` get in/out, `LB`/`RB` weapon or view and radio,
D-pad: up street ↔ city, down reload, left/right camera; `Start` pause, `Back` case file.
In menus: D-pad or left stick selects, `A` confirms, `B` goes back, `LB`/`RB` switch tabs, right stick scrolls.

The whole game can be played with just the mouse, just the keyboard (arrow keys in menus) or just the gamepad.

**Touch:** stick at the bottom left (in a vehicle up = gas, down = brake), buttons on the right; swipe to turn
the camera or pan the city map, pinch to zoom, tap to select districts and to attack on the street.

Prompts such as "Enter back room" appear at the door or character and name the control that applies right now: the bound key, gamepad button or touch button.

**Accessibility:** a highly legible typeface (Atkinson Hyperlegible), text size up to 150 %, colour palettes for protanopia, deuteranopia and tritanopia,
"reduced motion" (no blinking, shaking or CRT effects), adjustable pixel size and outlines, optional tutorial, menus fully usable by keyboard.

## How OpenStreetMap data is used

The city is not just a background map, it is **built from OpenStreetMap data**: `tools/build_osm.py` reads a
Berlin extract and generates 4,151 tiles with streets (width, lanes, type), building footprints with height and
levels, green spaces, water, rail lines and street names. At runtime the game turns them into 3D buildings,
drivable roads with traffic, collision, the minimap and the satnav. District boundaries come from OSM as well.

## Development

```bash
npm install          # once
npm run dev          # dev server on http://localhost:5173
npm test             # automated tests (Vitest)
npm run build        # production build in dist/
npm run preview      # preview the build on http://localhost:4173
npm run sim:balance  # balance simulation (computer player, takes a few minutes)
```

Only available in the dev server:

| Address | Purpose |
|---|---|
| `/?debug` | `window.__engine`, `__world`, `__ui` in the console |
| `/?shot=street` · `city` · `night` · `syndikat` · `mitte_car` · `innenraum` · `spaeti` · `club` · `werkstatt` | fixed scenes for screenshots; `innenraum` is the back room, `werkstatt` the garage. Add `&wetter=klar\|bewoelkt\|regen\|gewitter\|nebel\|schnee` for the weather and `&stunde=0…23` for the hour |
| `/?touch` | show the touch controls on a desktop browser |

**Rebuild the map** (Python 3 with `osmium`, `shapely`, `numpy`):

```bash
# put a Berlin extract from Geofabrik into data/, then:
npm run build:map
```

## Architecture

```
index.html              Skeleton: HUD, panels, dialogs, loading screen
src/main.js             Startup: WebGL check, load city map, start game, service worker
src/game.js             Wires world, game logic, UI, sound and the game loop
src/config.js           Release values: version, legal notice, age limit, repository for error reports
src/i18n/               Language detection, t(), English dictionaries (German is the source language)
src/data/               Catalogues: tiers, turfs, rivals, jobs, weapons, tasks, officials
src/data/story/         Stories: people, places, dialogue, perks (loaded after start)
src/data/secrets/       Secret Berlin: cameras, mixtapes, stickers, secrets (contains spoilers)
src/data/coups/          Big jobs: places, approaches, twists, aftermath (loaded after start)
src/data/crew/           Crew: traits, bonds, goals, personal jobs (loaded after start)
src/data/street/         Living street: events, encounters, residents, chatter, news, calendar
src/engine/
  gameState.js          Game logic (economy, crew, rivals, police, justice, jobs) – no DOM
  saveStore.js          Save slots, fallback copies, migration of old saves
  settings.js           Settings, quality levels, key bindings
  berlinWorld.js        three.js scene, camera, input, day/night, dynamic resolution
  gameClock.js          Game clock: steps, rounds, time of day and durations
  weather.js            Weather: sequence from seed and clock, wetness, snow cover, effects
  gamepad.js            Gamepad input (standard mapping)
  inputGlyphs.js        Key, gamepad and touch labels used in prompts
  driveViews.js         Chase view, cockpit with mirrors, top-down view
  streetPlayer.js       Player character on foot and in vehicles, driving physics
  iso/                  Isometric pixel style: camera, palette, materials, props, characters, cutaway, landmarks
  iso/rooms/            Interiors you can enter
  osmTiles.js           Tile streaming (500 m × 500 m) with web workers
  berlinTraffic.js      Traffic, pedestrians, trains, police
  missions.js           Street jobs, combat, car theft, wanted level
  streetLife.js         People with jobs, fences
  story.js              Stories: unlocking, conditions, consequences, decisions
  storySteps.js         Step types: talk, tail, search, escort, defend, deliver, race
  secrets.js            Secret Berlin: counting, consequences, saved state
  secretPlaces.js       Custom structures such as the Ferris wheel, old platform, garden huts
  eggs/                 Behaviour, models and sounds of the secrets (loaded after start)
  coup/                 Big jobs: rules, break-ins, scouting (loaded after start)
  crew/                 Crew: conversations, unrest, betrayal (texts loaded after start)
  multi/                shared city: document, transport, syncing, the others' characters
  finale/               the detective's pattern matching, achievements
  street/               Living street: memory, reputation, market, scenes, festivals (loaded after start)
  talk.js               Runs a conversation
  models.js             Procedural vehicle and character models (instanced)
  sound.js              Synthesised sound: effects, music, radio, city, engine, siren
  errorReport.js        Local error reports without personal data
  playCounter.js        Anonymous count of game starts (can be turned off)
src/ui/
  uiController.js       Panels, HUD, minimap, cockpit, character editor
  shell.js              Title, age gate, pause, saves, settings, legal, custody
  storyUi.js            Dialogue, speech bubbles, waiting, “Stories” tab
  streetUi.js           Radio bulletins, morning paper, price board, neighbourhood rooms
  portrait.js           Portraits: busts in the style of the characters
  tutorial.js           Tutorial: tips at the right moment
  touchControls.js      Touch stick, buttons and gestures
public/osm/             City map overview and 4,151 map tiles (ODbL)
public/sw.js            Service worker: tiles and code in the browser cache
public/brand/           Logo, favicon, app icons, preview image (Open Graph)
public/manifest.webmanifest  Installable as a web app (fullscreen, landscape)
tests/                  Vitest suite and balance simulation
tools/build_osm.py      Generates the map data from OpenStreetMap
```

**Principles**

- Game logic (`gameState.js`) knows neither the DOM nor three.js and is fully testable in Node.
- Scale: 1 world unit = 1 metre; the same projection in `tools/build_osm.py` and `src/data/berlinMapGeo.js`.
- The art style is defined in [`docs/stil-iso-pixel.md`](docs/stil-iso-pixel.md) (German): camera, pixel size, palette, light, interiors.
- All models, textures and sounds are generated in code – no third-party assets.
- Saves are versioned (`SAVE_VERSION`); every format change gets a migration step in `saveStore.js` and a test.

## Quality

| Area | Implementation |
|---|---|
| Tests | Vitest: saves and migration, custody consequences, crew tasks, 30-day economy, rival wars/alliances, promotion without dead ends, catalogue references, error-report sanitising, key bindings and prompts, game clock and daylight, weather and braking distances, translations, isometric rendering (camera, palette, props, cutaway, entrances, waterfronts) |
| Performance | City overview loaded at runtime instead of bundled, game code about 256 kB and three.js about 132 kB (gzip) in separate chunks, tile streaming in web workers, instanced models, quality levels per device, dynamic resolution to hold the frame rate, service-worker cache |
| Security | strict Content Security Policy in the build, no external scripts or fonts, the game-start counter is the only third-party address allowed, `no-referrer` |
| Robustness | per-frame errors are caught; on repetition a crash dialog with a saved game; WebGL context loss is detected; fallback copy for corrupted saves |
| Accessibility | text size, colour-blind palettes, reduced motion, visible keyboard focus, rebindable keys |

## Publishing on GitHub Pages

The workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) runs tests and the build on every push to
`main`, checks GitHub Pages' size limits and publishes `dist/`.

1. Create the repository on GitHub and push.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Before the first public release, check the **legal notice** and `GITHUB_REPO` in [`src/config.js`](src/config.js).

The build uses relative paths (`base: './'`) and therefore works under `https://<name>.github.io/<repo>/`.

## Privacy and error reports

- No accounts, no cookies, no ads, no external scripts or fonts.
- **Game starts are counted anonymously:** starting a game sends at most one request per page load to
  [GoatCounter](https://www.goatcounter.com) – with the event name, screen size and the domain of the referring page, without
  cookies, saves or names. For technical reasons your IP address and browser identification are transmitted too; GoatCounter
  does not store the IP address (details in the in-game privacy policy). Turn it off under Menu → Settings → Privacy; with "Do Not Track" nothing is ever counted.
- Saves, settings and error reports stay in the browser (`localStorage`); they can be deleted completely from the menu.
- **Error reports** are collected locally (version, browser, GPU, error location, recent actions).
  Names from the save, e-mail addresses and user paths are removed first.
  Nothing is sent unless you choose to: as a pre-filled GitHub issue that you see before submitting.
  A custom receiver (`REPORT_ENDPOINT`) is prepared and off by default.

## Licenses and sources

- **Map data:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/).
  The processed tiles in `public/osm/` are a derived database and are also under the ODbL;
  the generator script is `tools/build_osm.py`.
- **three.js** – MIT license · **Vite**, **Vitest** – MIT license (development only)
- **Fonts:** Atkinson Hyperlegible (Braille Institute) and Jersey 10 (Soft Type Project) – SIL Open Font License 1.1, texts in `public/licenses/`.
- **Graphics, sound and music in the game:** generated in code, no third-party assets.
- **Logo, app icon, teaser, banner** (`public/brand/`, `docs/brand/`): created with AI assistance (ChatGPT) for this project; an original bear motif unrelated to Berlin's coat of arms.
- **Source code:** [MIT license](LICENSE) © 2026 Damien Frigewski.
- **Excluded from MIT:** the name "Berlin Syndikat", the bear logo and brand graphics – all rights reserved. Please give forks their own name and logo.

All characters, groups, companies and officials are fictional. Places and authority names serve as a backdrop
and are deliberately altered. The game does not glorify crime.
If themes in the game weigh on you: in Germany, TelefonSeelsorge **0800 111 0 111**; elsewhere, please contact a local helpline.

**Contact:** via the [issues page](https://github.com/DamienDrash/berlin-syndikat/issues). The legal notice and privacy policy are in the game under Menu → Legal.
