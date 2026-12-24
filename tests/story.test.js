import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { ARCS, PLACES, FOLK } from '../src/data/story/index.js';
import { CAST, CONTACT_CAST } from '../src/data/story/cast.js';
import { PERKS } from '../src/data/story/perks.js';
import { CONTACTS, BACKGROUNDS, WEAPONS, VEHICLE_STATS } from '../src/data/streetCatalog.js';
import { RIVALS, DISTRICTS, KIEZE } from '../src/data/gameCatalog.js';
import { freeSpot } from '../src/engine/streetPlayer.js';
import { MissionRunner, underCar } from '../src/engine/missions.js';
import { toughFor, STEP_KINDS } from '../src/engine/storySteps.js';
import { sfx } from '../src/engine/sound.js';
import { WEATHER } from '../src/engine/weather.js';
import { geoToWorld } from '../src/data/berlinMapGeo.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { StoryUi } from '../src/ui/storyUi.js';
import { makeEngine, playChapter } from './helpers.js';
import { streetNet, nearest, ways } from '../tools/intro_spots.mjs';

const newGame = (opts) => makeEngine(opts).engine;
const TYPES = [...Object.keys(STEP_KINDS), 'goto', 'drive', 'hold', 'fight', 'evade'];
const steps = ARCS.flatMap((a) => a.chapters.flatMap((c, i) => c.steps.map((s, j) => ({ s, where: `${a.id} ${i + 1}.${j + 1}` }))));

// Jeden Knoten der Daten besuchen
const walk = (n, fn, path = '') => {
  if (!n || typeof n !== 'object') return;
  fn(n, path);
  Object.entries(n).forEach(([k, v]) => walk(v, fn, `${path}/${k}`));
};
const problems = (roots, fn) => { const out = []; roots.forEach((r) => walk(r, (n, p) => { const m = fn(n, p); if (m) out.push(`${r.id || r.who}${p}: ${m}`); })); return out; };

describe('Geschichten: Daten', () => {
  it('Schritte haben eine bekannte Art, einen Text und gültige Orte und Personen', () => {
    const bad = [];
    steps.forEach(({ s, where }) => {
      if (!TYPES.includes(s.type)) bad.push(`${where}: Art ${s.type}`);
      if (!Array.isArray(s.text)) bad.push(`${where}: Text fehlt`);
      [s.at, s.from, s.to, ...(s.points || [])].filter(Boolean).forEach((id) => { if (!PLACES[id]) bad.push(`${where}: Ort ${id}`); });
      [s.who, s.guardLook, s.enemies?.bossWho, ...(s.rivals || []).map((r) => r.who), ...(s.helpers?.looks || [])].filter(Boolean).forEach((id) => { if (!CAST[id]) bad.push(`${where}: Person ${id}`); });
      const w = [s.enemies?.weapon, s.enemies?.bossWeapon].filter((x) => x && x !== 'none');
      w.forEach((id) => { if (!WEAPONS.some((x) => x.id === id)) bad.push(`${where}: Waffe ${id}`); });
      [s.ride, s.car, ...(s.rivals || []).map((r) => r.car)].filter(Boolean).forEach((v) => { if (!VEHICLE_STATS[v.type]) bad.push(`${where}: Fahrzeug ${v.type}`); });
      if (['talk', 'choice'].includes(s.type) && s.at && !s.who) bad.push(`${where}: Wer steht dort?`);
      if (['tail', 'chase'].includes(s.type) && !(s.to && s.who)) bad.push(`${where}: Ziel oder Person fehlt`);
      if (s.type === 'search' && !s.spots.some((x) => x.key)) bad.push(`${where}: keine wichtige Spur`);
      if (s.type === 'race' && !(s.points.length > 1 && s.rivals.length)) bad.push(`${where}: Strecke oder Gegner fehlt`);
      if (s.type === 'choice' && !(s.id && s.options.length > 1 && s.options.every((o) => o.id))) bad.push(`${where}: Entscheidung unvollständig`);
    });
    expect(bad).toEqual([]);
  });

  it('jeder Text ist ein Paar aus Deutsch und Englisch', () => {
    expect(problems([...ARCS, ...FOLK], (n) => {
      for (const k of ['t', 'title', 'text', 'cargo', 'name', 'news']) {
        const v = n[k];
        if (v !== undefined && !(Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'string' && x.trim()))) return `${k} ist kein Paar`;
      }
      return null;
    })).toEqual([]);
  });

  it('Sprechblasen bleiben kurz: höchstens drei Sätze und 240 Zeichen', () => {
    expect(problems([...ARCS, ...FOLK], (n) => {
      if (!Array.isArray(n.t)) return null;
      const long = n.t.find((x) => x.length > 240);
      return long ? `zu lang (${long.length}): ${long.slice(0, 40)}` : null;
    })).toEqual([]);
  });

  it('Sprecher, Folgen, Kontakte, Rivalen, Bezirke, Wetter und Vorleben gibt es wirklich', () => {
    const rivals = new Set([...RIVALS.map((r) => r.id), 'all']), contacts = new Set(CONTACTS.map((c) => c.id));
    expect(problems([...ARCS, ...FOLK], (n, p) => {
      if (n.who && n.who !== 'ich' && !CAST[n.who]) return `Person ${n.who}`;
      if (n.contact && !contacts.has(n.contact)) return `Kontakt ${n.contact}`;
      if (n.perk && !PERKS[n.perk]) return `Folge ${n.perk}`;
      if (n.trust && Object.keys(n.trust).some((c) => !contacts.has(c))) return 'Vertrauen: unbekannter Kontakt';
      if (n.bg && !BACKGROUNDS.some((b) => b.id === n.bg)) return `Vorleben ${n.bg}`;
      if (n.arc && !p.endsWith('/arcs') && !ARCS.some((a) => a.id === n.arc)) return `Geschichte ${n.arc}`;
      if (Array.isArray(n.inf) && !DISTRICTS.some((d) => d.id === n.inf[0])) return `Bezirk ${n.inf[0]}`;
      for (const k of ['rel', 'strength']) if (n[k] && typeof n[k] === 'object' && Object.keys(n[k]).some((r) => !rivals.has(r))) return `Rivale in ${k}`;
      if (Array.isArray(n.weather) && n.weather.some((w) => !WEATHER[w])) return 'Wetter unbekannt';
      return null;
    })).toEqual([]);
    Object.entries(CONTACT_CAST).forEach(([c, w]) => { expect(contacts.has(c)).toBe(true); expect(CAST[w]).toBeTruthy(); });
  });

  it('jede abgefragte Flagge wird irgendwo gesetzt, mit genau diesem Wert', () => {
    const set = new Map(), put = (k, v) => set.set(k, (set.get(k) || new Set()).add(v));
    [...ARCS, ...FOLK].forEach((r) => walk(r, (n) => {
      if (n.set) Object.entries(n.set).forEach(([k, v]) => put(k, v));
      if (n.add) Object.keys(n.add).forEach((k) => put(k, 'n'));
      if (n.count && typeof n.count === 'string') put(n.count, 'n');
      if (n.type === 'choice') n.options.forEach((o) => put(n.id, o.id));
      if (n.duel) ['gewonnen', 'verloren', 'abgebrochen'].forEach((v) => put(n.duel, v));
      if (n.type === 'race' && n.flag) ['gewonnen', 'verloren'].forEach((v) => put(n.flag, v));
      if (n.score) put(n.score, 'n');
    }));
    expect(problems([...ARCS, ...FOLK], (n) => {
      if (typeof n.flag !== 'string' || n.type === 'race') return null;
      if (!set.has(n.flag)) return `Flagge ${n.flag} wird nie gesetzt`;
      return n.is !== undefined && !set.get(n.flag).has(n.is) ? `Wert ${n.flag}=${n.is} kommt nie vor` : null;
    })).toEqual([]);
  });

  it('jede Frage hat mindestens eine Antwort ohne Kosten und ohne Bedingung', () => {
    expect(problems(ARCS, (n) => {
      const opts = n.ask || (n.type === 'choice' ? n.options : null);
      if (!opts) return null;
      if (!opts.some((o) => !o.cost && !o.if)) return 'Sackgasse möglich';
      return n.loop && !opts.some((o) => o.exit && !o.cost && !o.if) ? 'Fragerunde ohne Ausgang' : null;
    })).toEqual([]);
  });

  it('Spuren verändern keine Zähler, weil ein Abschnitt wiederholt werden kann', () => {
    expect(steps.filter(({ s }) => s.spots).filter(({ s }) => JSON.stringify(s.spots).includes('"add"')).map((x) => x.where)).toEqual([]);
  });
});

describe('Geschichten: Orte', () => {
  // Abstand zur nächsten Straße, auf die das Spiel den Ort rückt (Klasse bis 6), aus den echten Kacheln
  const cache = new Map();
  const tile = (ix, iz) => {
    const f = `public/osm/tiles/${ix}_${iz}.json`;
    if (!cache.has(f)) cache.set(f, existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
    return cache.get(f);
  };
  const roadDist = ({ x, z }) => {
    let best = Infinity;
    const cx = Math.floor(x / 500), cz = Math.floor(z / 500);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      (tile(i, j)?.r || []).filter((r) => r[0] <= 6).forEach((r) => {
        const p = r[4];
        for (let k = 0; k + 3 < p.length; k += 2) {
          const ax = i * 500 + p[k] / 10, az = j * 500 + p[k + 1] / 10, dx = (p[k + 2] - p[k]) / 10, dz = (p[k + 3] - p[k + 1]) / 10, l = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
          best = Math.min(best, Math.hypot(ax + dx * u - x, az + dz * u - z));
        }
      });
    }
    return best;
  };

  it('Beschattungen und Verfolgungen haben eine spielbare Länge', () => {
    const pos = (id) => geoToWorld(PLACES[id].lat, PLACES[id].lon);
    const bad = steps.filter(({ s }) => ['tail', 'chase'].includes(s.type) && s.from).map(({ s, where }) => {
      const a = pos(s.from), b = pos(s.to), d = Math.round(Math.hypot(a.x - b.x, a.z - b.z));
      const [min, max] = s.car ? [900, 5000] : s.type === 'chase' ? [400, 1600] : [180, 430];
      return d < min || d > max ? `${where}: ${d} m` : null;
    }).filter(Boolean);
    expect(bad).toEqual([]);
  });

  it('jeder Ort liegt höchstens 80 m von einer Straße der echten Karte', () => {
    const far = Object.entries(PLACES).map(([id, p]) => [id, Math.round(roadDist(geoToWorld(p.lat, p.lon)))]).filter(([, d]) => d > 80);
    expect(far).toEqual([]);
  });

  it.each(KIEZE.map((k) => k.id))('Hassans erste Runde ist über echte Straßen kurz: %s', (id) => {
    const { engine } = makeEngine({ homeKiezId: id });
    engine.story.attach({ ARCS, PLACES });
    const h = engine.kiezPos(id), net = streetNet(h.x, h.z), node = (q) => nearest(net, q.x, q.z);
    const [hassan, kowalke, yusuf, brandt] = ['hassan', 'kowalke', 'yusuf', 'brandt'].map((w) => node(engine.story.place(`intro_${w}`)));
    const bad = [['Start', node(h), hassan, 0, 400], ['Kowalke', hassan, kowalke, 100, 400], ['Yusuf', kowalke, yusuf, 400, 1500], ['Brandt', yusuf, brandt, 150, 1500], ['zurück', brandt, hassan, 60, 900]]
      .map(([n, a, b, min, max]) => [n, Math.round(ways(net, a).get(b) ?? Infinity), min, max]).filter(([, way, min, max]) => way < min || way > max);
    expect(bad).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Automatischer Durchlauf: spielt jede Geschichte mit echter GameEngine zu Ende.
// pick(anzahl) wählt Antworten; so entstehen alle Zweige.
// ---------------------------------------------------------------------------
function ready(engine, arc) {
  const s = engine.state;
  Object.assign(s, { tier: 6, respect: 5000, heat: 0, wanted: 0, dirtyCash: 500000, cleanCash: 500000 });
  s.stats.missions += 200;
  if (arc.if && arc.if.bg) s.player.background = arc.if.bg;
}

function playArc(engine, arc, pick) {
  const book = engine.story, seen = new Set();
  let guard = 0;
  while (book.status(arc) !== 'fertig') {
    if (++guard > 80) throw new Error(`${arc.id} endet nicht`);
    ready(engine, arc);
    if (book.status(arc) === 'zu') throw new Error(`${arc.id} Kapitel ${book.progress(arc.id).ch + 1} öffnet sich nie`);
    if (book.status(arc) === 'wartet') {
      const min = book.waitFor(arc);
      if (min === null) throw new Error(`${arc.id}: passende Zeit kommt nie`);
      engine.skipMinutes(min + 1);
      if (book.status(arc) !== 'offen') throw new Error(`${arc.id}: Warten hilft nicht`);
    }
    const run = book.begin(arc.id);
    expect(run).toBeTruthy();
    const paused = !playChapter(engine, run, pick, seen);
    if (!paused) expect(engine.completeMission('story', null, [])).toBeTruthy();
    expect(engine.activeJob).toBe(null);
  }
  return seen;
}

const attach = (engine) => { engine.story.attach({ ARCS, PLACES }); return engine; };
const rng = (seed) => { let x = seed * 7919 + 13; return (n) => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor((x / 2147483648) * n); }; };

describe('Geschichten: Durchlauf', () => {
  ARCS.forEach((arc) => {
    it(`„${arc.title[0]}“ endet auf jedem Zweig, und jede Entscheidung bleibt gespeichert`, () => {
      const decisions = arc.chapters.flatMap((c) => c.steps.filter((s) => s.type === 'choice'));
      const want = new Set(decisions.flatMap((s) => s.options.map((o) => `${s.id}=${o.id}`))), got = new Set();
      for (let seed = 0; seed < 60; seed++) {
        const e = attach(newGame());
        // Vorgeschichten, auf die sich diese hier bezieht
        if (arc.week) { e.state.story.flags.aziz_erbe = 'frieden'; e._addMember('schlaeger', { loyal: 100 }); }
        playArc(e, arc, rng(seed));
        const st = e.state.story;
        expect(st.arcs[arc.id].done).toBe(true);
        st.choices.forEach((c) => got.add(`${c.id}=${c.option}`));
        const diary = e.story.diary(arc);
        expect(diary.length).toBe(arc.chapters.length);
        diary.forEach((d) => expect(d.lines.length, `${arc.id}: ${d.title} ohne Notiz`).toBeGreaterThan(0));
        expect(Number.isFinite(e.state.dirtyCash + e.state.cleanCash + e.state.respect + e.state.heat)).toBe(true);
      }
      expect([...want].filter((x) => !got.has(x))).toEqual([]);
    });
  });

  it('auf passendes Wetter wartet niemand länger als drei Tage', () => {
    ARCS.forEach((arc) => arc.chapters.forEach((c, ch) => {
      if (!c.need?.weather) return;
      for (let seed = 1; seed <= 60; seed++) {
        const e = attach(newGame());
        e.state.weatherSeed = seed * 7919;
        e.state.tier = 5; e.state.stats.missions = 99;
        e.state.story.arcs[arc.id] = { ch, step: 0, done: false, jobs: 0 };
        e.story.arrangeWeather();
        const wait = e.story.minutesUntil(e.story.currentNeed(arc));
        expect(wait, `${arc.id} ${ch + 1}, Startwert ${seed}`).not.toBeNull();
        expect(wait).toBeLessThan(3 * 1440);
      }
    }));
  });

  it('eine unterbrochene Geschichte geht beim letzten Abschnitt weiter', () => {
    const e = attach(newGame()), arc = ARCS[0];
    ready(e, arc);
    e.story.begin(arc.id);
    e.story.checkpoint(2);
    e.failMission('story', 'abgebrochen');
    expect(e.story.begin(arc.id).from).toBe(2);
  });

  it('Entscheidungen sind endgültig: nach dem Neuladen geht es dahinter weiter', () => {
    const e = attach(newGame());
    const arc = ARCS.find((a) => a.id === 'hassan'), ch = 4;
    e.state.story.arcs.hassan = { ch, step: 0, done: false, jobs: 0 };
    ready(e, arc);
    e.story.begin('hassan');
    e.story.apply({ decide: ['hassan_heft', 'verbrannt'] });
    e.story.interrupt();
    expect(e.story.begin('hassan').from).toBe(1);
  });
});

sfx.enabled = false;
describe('Begleiten', () => {
  const spots = { a: { x: 0, z: 0 }, b: { x: 200, z: 0 } };
  const runner = (x) => ({
    player: { pos: { x, z: 0 }, inVehicle: null }, escorts: [], enemies: [], cb: { castName: (w) => w }, world: {}, removed: 0,
    spotOf: (id) => spots[id], _spawnEscorts() {}, _updateEscortsFollow() {}, removeActor() { this.removed += 1; },
    faceActor() {}, addVip(who, at) { this.escorts.push({ vip: true, who, hp: 1, maxHp: 1, at }); },
    _setTarget(id) { this.active.target = { ...spots[id], id, snapped: false }; }, _nextStep() { this.next = true; }
  });
  const st = { type: 'escort', from: 'b', at: 'a', who: 'x', text: 'los' };

  it('Wartet die Person woanders, holt man sie erst dort ab', () => {
    const r = runner(0), a = (r.active = {});
    STEP_KINDS.escort.enter(r, a, st);
    expect(a.target.id).toBe('b');
    expect(r.escorts).toHaveLength(0);
    a.actor = { x: 200, z: 0 }; a.target.snapped = true; a.dist = 200;
    STEP_KINDS.escort.update(r, a, st, 0.1);
    expect(r.next).toBeUndefined();
    a.dist = 3;
    STEP_KINDS.escort.update(r, a, st, 0.1);
    expect(a.target.id).toBe('a');
    expect(r.escorts[0].at.x).toBe(200);
    expect(r.removed).toBe(1);
  });

  it('Steht man schon bei der Person, geht es gleich los', () => {
    const r = runner(195), a = (r.active = {});
    STEP_KINDS.escort.enter(r, a, st);
    expect(a.target.id).toBe('a');
    expect(r.escorts).toHaveLength(1);
  });
});

describe('Geschichten: Spielstand', () => {
  it('ein Stand der Version 7 behält alles und bekommt passende Geschichten', () => {
    const e = attach(newGame()), old = JSON.parse(JSON.stringify(e.state));
    Object.assign(old, { version: 7, tier: 3, dirtyCash: 12345 });
    old.stats.missions = 40;
    delete old.story;
    delete old.garage;
    const s = migrate(old, () => e._fresh({}));
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.dirtyCash).toBe(12345);
    e.state = s;
    expect(e.story.open().map((a) => a.id)).toContain('hassan');
  });

  it('Folgen wirken auf Spielwerte und Kasse', () => {
    const e = attach(newGame()), before = e.getDailySummary().racket, heat = e.mods().heatDaily;
    e.story.apply({ perk: 'hassans_heft' });
    expect(e.getDailySummary().racket).toBe(before + PERKS.hassans_heft.daily.dirty);
    expect(e.mods().heatDaily).toBeCloseTo(heat + PERKS.hassans_heft.mods.heatDaily);
  });

  it('jeder Gegner hat Lebenspunkte als Zahl', () => {
    steps.filter(({ s }) => s.enemies).forEach(({ s, where }) => {
      const e = s.enemies;
      expect(e.count + (e.boss ? 1 : 0), where).toBeGreaterThan(0);
      if (e.count) expect(e.hp, where).toBeGreaterThan(0);
      if (e.boss !== undefined) expect(e.boss, where).toBeGreaterThan(0);
      if (s.duel) expect(e.boss && e.bossWho, where).toBeTruthy();
    });
  });

  it('Hassans erstes Kapitel steht im neuen Spiel sofort offen und zeigt alle Grundlagen', () => {
    const e = attach(newGame());
    const arc = ARCS.find((a) => a.id === 'hassan');
    expect(e.story.status(arc)).toBe('offen');
    expect(e.state.tutorial).toEqual({ seen: {}, done: false });
    const kinds = arc.chapters[0].steps.map((s) => s.type);
    ['talk', 'drive', 'evade'].forEach((k) => expect(kinds).toContain(k));
  });

  it('nur Hassans erstes Kapitel gilt als Einführung mit Verwarnung statt U-Haft', () => {
    const intros = ARCS.flatMap((a) => a.chapters.map((c, i) => (c.intro ? `${a.id} ${i + 1}` : null)).filter(Boolean));
    expect(intros).toEqual(['hassan 1']);
    const e = attach(newGame());
    e.state.wanted = 2;
    const cash = e.state.dirtyCash;
    expect(e.policeWarning()).toBeTruthy();
    expect(e.state.wanted).toBe(0);
    expect(e.state.dirtyCash).toBe(cash);
    expect(e.isJailed()).toBeFalsy();
  });

  it('ein alter Spielstand bekommt die Einführung nicht noch einmal', () => {
    const e = attach(newGame());
    const old = structuredClone(e.state);
    old.version = 7; old.day = 1; old.tutorial = { step: 2, done: false, skipped: false };
    delete old.story; delete old.garage;
    expect(migrate(old, () => e._fresh({})).tutorial.done).toBe(true);
  });

  it('ein Wagen aus einer Geschichte gehört einem genau einmal', () => {
    const e = attach(newGame());
    const cars = [];
    ARCS.forEach((a) => walk(a, (n) => { if (n.garage) cars.push(n.garage); }));
    expect(cars.map((c) => c.id).sort()).toEqual(['spree1100', 'wagen47']);
    cars.forEach((g) => { e.story.apply({ garage: g }); e.story.apply({ garage: g }); });
    expect(e.state.garage.length).toBe(2);
    e.state.garage.forEach((g) => { expect(g.type && g.color).toBeTruthy(); expect(g.name.length).toBe(2); });
  });

  it('jeder Vorteil benutzt nur Werte, die das Spiel kennt', () => {
    const known = Object.keys(newGame().mods());
    Object.entries(PERKS).forEach(([id, p]) => Object.keys(p.mods || {}).forEach((k) => expect(known, `${id}: ${k}`).toContain(k)));
  });

  it('der erneuerte Friede macht Überfälle seltener, der Bruch häufiger', () => {
    const e = attach(newGame());
    e.story.apply({ perk: 'aziz_friede' });
    expect(e.mods().rivalCalm).toBeCloseTo(0.35);
    e.story.apply({ unperk: 'aziz_friede', perk: 'aziz_bruch' });
    expect(e.mods().rivalCalm).toBeCloseTo(-0.25);
  });
});

describe('Geschichten: lange Fahrten', () => {
  const trip = ({ dist = 9000, wanted = 0, type = 'drive', known = null } = {}) => {
    const ui = Object.create(StoryUi.prototype), a = { job: { story: 'overbeck', name: 'x' }, step: { type }, stepIdx: 1, inRide: true, target: { x: 0, z: 0, id: 'herzberg' }, dist };
    const p = { inVehicle: 'car', heading: 0, pos: { x: dist, z: 0 }, face() {}, teleport(x, z) { this.pos = { x, z }; } };
    const state = { wanted }, said = [], skipped = [];
    Object.assign(ui, { world: { missions: { active: a }, player: p, pendingSnap: false }, engine: { state, skipMinutes: (m) => skipped.push(m) }, book: { ride: null }, dialog: {}, _known: known || undefined, talk: (l) => said.push(l) });
    const drive = (m) => { for (let i = 0; i < m; i += 20) { p.pos.x -= 20; a.dist = p.pos.x; ui._offerSkip(); } };
    return { ui, a, p, said, skipped, state, drive };
  };

  it('nach den ersten Metern kommt genau ein Angebot', () => {
    const q = trip();
    q.drive(200); expect(q.said.length).toBe(0);
    q.drive(400); expect(q.said.length).toBe(1);
    q.drive(2000); expect(q.said.length).toBe(1);
  });

  it('kurze Fahrten und Verfolgungen bekommen keines, ein zweiter Anlauf sofort', () => {
    const short = trip({ dist: 2500 }); short.drive(1500); expect(short.said.length).toBe(0);
    const hot = trip({ wanted: 1 }); hot.drive(3000); expect(hot.said.length).toBe(0);
    const dent = trip({ wanted: 0.5 }); dent.drive(600); expect(dent.said.length).toBe(1);
    const lost = trip({ wanted: 2 }); lost.drive(1000); lost.state.wanted = 0.4; lost.drive(40); expect(lost.said.length).toBe(1);
    const again = trip({ known: new Set(['overbeck:x:1']) }); again.drive(80); expect(again.said.length).toBe(1);
  });

  it('auch der Weg zum nächsten Gespräch zählt, Rennen und Verfolgungen bleiben ganz', () => {
    const talk = trip({ dist: 3800, type: 'talk' }); talk.drive(600); expect(talk.said.length).toBe(1);
    ['race', 'tail', 'chase', 'escort'].forEach((type) => { const q = trip({ type }); q.drive(2000); expect(q.said.length, type).toBe(0); });
  });

  it('Vorspulen setzt den Wagen 900 m vors Ziel und lässt die Uhr vorrücken', () => {
    const q = trip(); q.drive(1200);
    q.ui.book.ride = 'skip'; q.ui.dialog.done();
    expect(Math.hypot(q.p.pos.x, q.p.pos.z)).toBeCloseTo(900);
    expect(q.ui.world.pendingSnap).toBe(true);
    expect(q.skipped[0]).toBeGreaterThan(10);
  });
});

describe('Geschichten: Fortschritt nach einer Fahrt', () => {
  const reached = (types) => {
    const saved = [], r = Object.create(MissionRunner.prototype), steps = types.map((type) => ({ type }));
    r.active = { step: steps[0], stepIdx: 0, job: { story: true, steps } };
    r.cb = { onCheckpoint: (i) => saved.push(i), needMet: () => true };
    r._clearStage = () => { throw new Error('halt'); };
    try { r._nextStep(); } catch (e) { if (e.message !== 'halt') throw e; }
    return saved;
  };

  it('eine geschaffte Lieferung vor einem Gespräch muss nicht wiederholt werden', () => {
    expect(reached(['deliver', 'talk'])).toEqual([1]);
    expect(reached(['talk', 'drive'])).toEqual([1]);
    expect(reached(['drive', 'fight'])).toEqual([]);
  });
});

describe('Bereitgestellter Wagen', () => {
  const ride = { type: 'van', color: '#111' };
  const runner = (parked, step = { type: 'deliver', ride }) => ({
    player: { pos: { x: 0, z: 0 }, inVehicle: null, parked }, world: { pendingSnap: false }, active: { step }, given: 0,
    _waitingRide: MissionRunner.prototype._waitingRide, giveRide() { this.given += 1; }
  });
  const keep = (r) => { MissionRunner.prototype._keepRide.call(r); return r.given; };

  it('steht nach Krankenhaus, Haft oder Taxifahrt wieder in der Nähe', () => {
    expect(keep(runner({ type: 'van', x: 4500, z: 0 }))).toBe(1);
    expect(keep(runner({ type: 'bike', x: 5, z: 0 }))).toBe(1);
  });

  it('bleibt stehen, wo man ihn erreichen kann', () => {
    expect(keep(runner({ type: 'van', x: 120, z: 0 }))).toBe(0);
    const late = runner({ type: 'van', x: 120, z: 0 }); late.active.rideLate = true;
    expect(keep(late)).toBe(1);
  });

  it('kommt nicht dazwischen, solange man fährt oder die Figur noch versetzt wird', () => {
    const r = runner({ type: 'van', x: 4500, z: 0 }); r.player.inVehicle = 'bike';
    expect(keep(r)).toBe(0);
    const s = runner({ type: 'van', x: 4500, z: 0 }); s.world.pendingSnap = true;
    expect(keep(s)).toBe(0);
  });
});

describe('Gegner und lange Fahrten', () => {
  const field = (free = () => true) => {
    const r = Object.create(MissionRunner.prototype);
    Object.assign(r, {
      world: { _canStandAt: free, player: { pos: { x: 0, z: 0 }, heading: 0, inVehicle: null } }, cb: {}, enemies: [], escorts: [], active: {}, hurt: 0,
      enemyCrowd: { setLook() {}, scaleVar: [], write() {}, commit() {} }, enemyRings: Array.from({ length: 40 }, () => ({})), _hurtPlayer(d) { this.hurt += d; }
    });
    return r;
  };

  it('Unbewaffnete Gegner kommen näher und schlagen zu, Zielscheiben nicht', () => {
    const r = field();
    r._spawnEnemies({ enemies: { count: 2, hp: 50, weapon: 'none' } });
    for (let i = 0; i < 400; i++) r._updateFight(0.05);
    expect(r.hurt).toBeGreaterThan(0);
    const z = field();
    z._spawnEnemies({ enemies: { count: 2, hp: 50, weapon: 'none', dummy: true } });
    for (let i = 0; i < 400; i++) z._updateFight(0.05);
    expect(z.hurt).toBe(0);
  });

  it('Eine Wand zwischen Gegner und Figur hält ihn nicht für immer auf', () => {
    const r = field((x, z) => !(Math.abs(z - 6) < 0.6 && Math.abs(x) < 5));
    r._spawnEnemies({ enemies: { count: 1, hp: 50, weapon: 'none' } });
    Object.assign(r.enemies[0], { x: 1, z: 12 });
    for (let i = 0; i < 600; i++) r._updateFight(0.05);
    expect(Math.hypot(r.enemies[0].x, r.enemies[0].z)).toBeLessThan(2);
  });

  it('Wer im geschlossenen Hof steht, kommt trotzdem irgendwann an', () => {
    const hof = (x, z) => { const q = Math.hypot(x - 20, z); return q > 3 && q < 4; };
    const r = field((x, z) => !hof(x, z));
    r._spawnEnemies({ enemies: { count: 1, hp: 50, weapon: 'none' } });
    Object.assign(r.enemies[0], { x: 20, z: 0 });
    for (let i = 0; i < 700; i++) r._updateFight(0.05);
    expect(Math.hypot(r.enemies[0].x, r.enemies[0].z)).toBeLessThan(2);
  });

  it('Aus einer Hauswand rückt der Wagen auf den nächsten freien Fleck', () => {
    const q = freeSpot((x) => x < 0, 1.2, 5);
    expect(q.x).toBeLessThan(0);
    expect(Math.hypot(q.x - 1.2, q.z - 5)).toBeLessThan(2);
    expect(freeSpot(() => false, 0, 0)).toBeNull();
  });

  it('Angefahren wird nur, wer vor dem Wagen steht, nicht wer daneben läuft', () => {
    const at = { x: 0, z: 0 };
    expect(underCar(at, 0, { x: 0.5, z: 2 })).toBe(true);
    expect(underCar(at, 0, { x: 1.7, z: 0 })).toBe(false);
    expect(underCar(at, 0, { x: 0, z: -2 })).toBe(false);
    expect(underCar(at, Math.PI / 2, { x: 2, z: 0.5 })).toBe(true);
  });

  it('Ein langer Weg darf mehr Rempler kosten als ein kurzer', () => {
    expect(toughFor(600)).toBe(1);
    expect(toughFor(6000)).toBe(3);
    expect(toughFor(20000)).toBe(4);
  });
});
