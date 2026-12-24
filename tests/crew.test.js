import { describe, it, expect, beforeEach } from 'vitest';
import * as CREW from '../src/data/crew/index.js';
import { ARCS, PLACES, EPILOG } from '../src/data/story/index.js';
import { CAST } from '../src/data/story/cast.js';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { Achievements, ACH_KEY } from '../src/engine/finale/achievements.js';
import { PAY_CAP } from '../src/engine/crew/book.js';
import { STEP_KINDS } from '../src/engine/storySteps.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { endingSheet, decisions } from '../src/ui/endingUi.js';
import { sfx } from '../src/engine/sound.js';
import { makeEngine, playChapter, MemStorage } from './helpers.js';

sfx.enabled = false;
const TYPES = [...Object.keys(STEP_KINDS), 'goto', 'drive', 'hold', 'fight', 'evade'];
const walk = (n, fn, path = '') => { if (!n || typeof n !== 'object') return; fn(n, path); Object.entries(n).forEach(([k, v]) => walk(v, fn, `${path}/${k}`)); };
const rng = (seed) => { let x = seed * 7919 + 13; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
const fresh = (seed = 1) => { const { engine } = makeEngine(); engine.story.attach({ ARCS, PLACES }); engine.crewLife.rnd = rng(seed); engine.crewLife.load(CREW); return engine; };
const crew = (e, n, opts = {}) => { for (let i = 0; i < n; i++) e._addMember('schlaeger', opts); e.crewLife.ensure(); return e.crewLife.people; };

describe('Crew: Inhalte', () => {
  it('alle Texte zweisprachig und kurz, Personen, Orte und Schrittarten bekannt', () => {
    const bad = [];
    walk({ T: CREW.TRAITS, B: CREW.BONDS, G: CREW.GOALS, S: CREW.SIGNS, H: CREW.HARMLESS, W: CREW.WORRY }, (n, p) => {
      if (n.t) { if (!Array.isArray(n.t) || n.t.length !== 2 || n.t.some((x) => !x || x.length > 240)) bad.push(`${p}: Text`); }
      if (n.who && n.who !== 'ich' && !CAST[n.who]) bad.push(`${p}: ${n.who}`);
      if (n.type && !p.endsWith('/ride') && !p.endsWith('/car')) { if (!TYPES.includes(n.type)) bad.push(`${p}: ${n.type}`); if (n.at && !PLACES[n.at]) bad.push(`${p}: ${n.at}`); if (n.from && !PLACES[n.from]) bad.push(`${p}: ${n.from}`); }
      if (n.ask && !n.ask.some((o) => !o.cost && !o.if)) bad.push(`${p}: keine freie Antwort`);
    });
    expect(bad).toEqual([]);
    expect(Object.keys(CREW.GOALS)).toHaveLength(12);
  });
  it('Eigenschaften schließen einander nur mit bekannten Namen aus', () => {
    Object.values(CREW.TRAITS).forEach((x) => { x.not.forEach((k) => expect(CREW.TRAITS[k]).toBeTruthy()); expect(x.say.length).toBeGreaterThan(1); });
  });
});

describe('Crew: Persönlichkeit und Treue', () => {
  it('jede Person hat zwei verträgliche Eigenschaften, ein eigenes Ziel und eine Bindung', () => {
    const e = fresh(), all = crew(e, 12), goals = all.map((m) => m.per.goal);
    all.forEach((m) => {
      const [a, b] = m.per.traits;
      expect(a).not.toBe(b);
      expect(CREW.TRAITS[a].not.includes(b) || CREW.TRAITS[b].not.includes(a)).toBe(false);
      expect(m.per.bond && m.per.bond.uid !== m.uid && e.member(m.per.bond.uid)).toBeTruthy();
    });
    expect(new Set(goals).size).toBe(12);
  });

  it('Lohn allein hebt die Treue nicht über die Grenze', () => {
    const e = fresh(), [m] = crew(e, 1, { loyal: 60 });
    m.per.traits = ['neugierig', 'spieler'];
    for (let i = 0; i < 50; i++) e.crewLife.paid();
    expect(m.loyal).toBe(PAY_CAP);
  });

  it('ein Gespräch zählt einmal am Tag und verrät nach und nach mehr', () => {
    const e = fresh(), [m] = crew(e, 2, { loyal: 50 });
    expect(e.crewLife.known(m)).toEqual([]);
    expect(e.crewLife.talked(m)).toBeGreaterThan(0);
    expect(e.crewLife.talked(m)).toBe(0);
    e.skipMinutes(1440); e.crewLife.talked(m);
    e.skipMinutes(1440); e.crewLife.talked(m);
    expect(e.crewLife.known(m)).toHaveLength(4);
  });

  it('niemand verrät ohne mindestens drei Anzeichen und eine Frist', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const e = fresh(seed), all = crew(e, 4, { loyal: 5 }), seen = new Map(), start = new Map();
      e.state.dirtyCash = 1e6;
      const uids = all.map((m) => m.uid);
      for (let r = 0; r < 120; r++) {
        e.state.day += 1;
        const before = new Map(e.crewLife.people.map((m) => [m.uid, m.per.worry && { ...m.per.worry }]));
        e.crewLife.round();
        e.crewLife.people.forEach((m) => { m.loyal = 5; if (m.per.worry) { seen.set(m.uid, m.per.worry.signs); if (!start.has(m.uid)) start.set(m.uid, e.state.day); } });
        uids.filter((u) => before.has(u) && !e.member(u)).forEach((u) => { expect(seen.get(u)).toBeGreaterThanOrEqual(3); expect(e.state.day - start.get(u)).toBeGreaterThanOrEqual(10); });
      }
      expect(e.crewLife.people.length).toBeLessThan(4);
    }
  });

  it('wer die Unruhe rechtzeitig anspricht, behält seine Leute; falscher Alarm bleibt folgenlos', () => {
    const e = fresh(), [m] = crew(e, 1, { loyal: 10 });
    m.per.worry = { kind: 'geld', real: true, since: e.state.day, signs: 1, hint: 0 };
    expect(e.crewLife.settle(m, 'geld')).toBe(true);
    expect(m.per.worry).toBe(null);
    expect(m.loyal).toBe(40);
    m.per.worry = { kind: 'harmlos', real: false, since: e.state.day - 99, signs: 3, hint: 0 };
    e.crewLife.round();
    expect(e.member(m.uid)).toBeTruthy();
  });

  it('wer geht, fehlt den Freunden', () => {
    const e = fresh(), [a, b] = crew(e, 2, { loyal: 50 });
    a.per.bond = { k: 'freunde', uid: b.uid };
    e.removeMember(b.uid);
    expect(a.loyal).toBe(38);
    expect(a.per.bond).toBe(null);
  });
});

describe('Crew: persönliche Aufträge', () => {
  Object.keys(CREW.GOALS).forEach((goal) => {
    it(`„${CREW.GOALS[goal].title[0]}“ endet auf jedem Zweig und wirkt auf die Treue`, () => {
      const loyal = new Set();
      for (let seed = 0; seed < 12; seed++) {
        const e = fresh(seed + 1), [m] = crew(e, 1, { loyal: 40 }), r = rng(seed * 31 + 5);
        for (let i = 0; i < 8; i++) r();
        e.state.dirtyCash = 50000;
        m.per.goal = goal; m.per.met = 3;
        const run = e.crewLife.begin(m.uid);
        expect(run).toBeTruthy();
        playChapter(e, { job: run.job, from: 0 }, (n) => Math.floor(r() * n), new Set());
        expect(e.completeMission('crew', null, [])).toBeTruthy();
        expect(e.state.crewLife.quests[goal].uid).toBe(m.uid);
        expect(e.activeJob).toBe(null);
        expect(e.crewLife.questOpen(m)).toBe(false);
        loyal.add(m.loyal);
      }
      expect(loyal.size).toBeGreaterThan(1);
    });
  });
  it('abgebrochen heißt: später noch einmal', () => {
    const e = fresh(), [m] = crew(e, 1); m.per.met = 2;
    e.crewLife.begin(m.uid); e.failMission('crew', 'abgebrochen');
    expect(e.activeJob).toBe(null);
    expect(e.crewLife.questOpen(m)).toBe(true);
  });
});

describe('Rennen', () => {
  it('auf dem gestellten Rad tritt man auf dem Rad an, sonst im Auto', () => {
    const { race } = STEP_KINDS, text = ['Los', 'Go'];
    const hud = (st, inVehicle) => race.hud({ player: { inVehicle } }, { phase: 'hin', dist: 1 }, { text, ...st }).text;
    expect(hud({ ride: { type: 'bike' } }, 'bike')).toBe(text);
    expect(hud({ ride: { type: 'bike' } }, 'car')).not.toBe(text);
    expect(hud({}, 'car')).toBe(text);
    expect(hud({}, 'bike')).not.toBe(text);
  });
});

describe('KK Reimann', () => {
  let e;
  beforeEach(() => { e = fresh(); e.state.tier = 2; e.setClock(12); });
  it('schaut unter Stufe 2 nicht hin', () => { e.state.tier = 1; for (let i = 0; i < 9; i++) e.hunter.note('raub', 'mitte'); expect(e.state.hunter.deeds).toEqual([]); });
  it('erkennt Wiederholung, und Abwechslung zerstört das Muster', () => {
    for (let i = 0; i < 6; i++) e.hunter.note('raub', 'mitte');
    expect(e.state.hunter.muster).toBeTruthy();
    expect(e.hunter.label().length).toBeGreaterThan(3);
    const D = ['pankow', 'spandau', 'neukoelln', 'lichtenberg'], K = ['deal', 'fahren', 'gewalt', 'klau'];
    for (let i = 0; i < 8; i++) { e.setClock([2, 8, 13, 19][i % 4]); e.hunter.note(K[i % 4], D[i % 4]); }
    expect(e.state.hunter.muster).toBe(null);
    expect(e.state.hunter.broken).toBeGreaterThan(0);
  });
  it('sture Wiederholung endet in einer Observation', () => {
    for (let i = 0; i < 30; i++) e.hunter.note('raub', 'mitte');
    expect(e.state.hunter.acts).toBeGreaterThan(0);
    expect(e.isWatched()).toBe(true);
  });
});

describe('Rivalen auf der Karte', () => {
  it('Bündnis stärkt die Kieze im Heimatbezirk, Verrat kostet überall Ansehen', () => {
    const e = fresh(), r = e.state.rivals[0], k = e.state.kieze.find((x) => e.kiezDef(x.id).districtId === r.district);
    k.owner = 'player';
    const before = e.kiezDefense(k), other = e.state.rivals[1].relation;
    e.rivalPact(r.id, 'bund');
    expect(e.kiezDefense(k)).toBeGreaterThan(before);
    e.rivalAction(r.id, 'breakAlliance');
    expect(r.pact).toBe('gebrochen');
    expect(e.kiezDefense(k)).toBe(before);
    expect(e.state.rivals[1].relation).toBeLessThan(other);
  });
  it('besiegt räumt einen Kiez, eingebunden bringt Leute und Kieze', () => {
    const e = fresh(), [a, b] = e.state.rivals, n = (r) => e.state.kieze.filter((x) => x.owner === r.id).length;
    const na = n(a), people = e.state.crew.length;
    e.rivalPact(a.id, 'besiegt');
    expect(n(a)).toBe(na - 1);
    e.rivalPact(b.id, 'eingebunden');
    expect(n(b)).toBe(0);
    expect(b.alive).toBe(false);
    expect(e.state.crew.length).toBeGreaterThan(people);
  });
});

describe('Finale', () => {
  const play = (end) => {
    const e = fresh(), arc = ARCS.find((a) => a.week);
    e.state.story.flags.aziz_erbe = 'frieden';
    crew(e, 2, { loyal: 100 });
    let guard = 0;
    const days = [];
    while (e.story.status(arc) !== 'fertig') {
      expect(++guard).toBeLessThan(30);
      Object.assign(e.state, { tier: 5, cleanCash: 90000, dirtyCash: 90000, wanted: 0 });
      if (e.story.status(arc) === 'wartet') { e.skipMinutes(e.story.waitFor(arc) + 1); expect(e.story.status(arc)).toBe('offen'); }
      days.push(e.clockDay);
      const run = e.story.begin('sieben_tage'), last = e.story.progress('sieben_tage').ch === 6;
      const n = last ? arc.chapters[6].steps[0].options.findIndex((o) => o.id === end) : 0;
      playChapter(e, run, () => n, new Set());
      e.completeMission('story', null, []);
    }
    return { e, days };
  };
  ['herrschaft', 'friede', 'ausstieg', 'fall'].forEach((end) => {
    it(`Ende „${end}“ ist erreichbar, zeigt jede Entscheidung und lässt weiterspielen`, () => {
      const { e, days } = play(end);
      expect(days[6] - days[0]).toBeGreaterThanOrEqual(6);
      expect(e.state.story.flags.finale_ende).toBe(end);
      expect(e.ending).toBe(end);
      const res = endingSheet(e, EPILOG);
      expect(decisions(e).flatMap((a) => a.picks)).toHaveLength(e.state.story.choices.length);
      e.state.story.choices.forEach((c) => expect(res.html).toContain(ARCS.find((a) => a.id === c.arc).chapters[c.ch].title[0]));
      expect(res.lines.length).toBeGreaterThan(1);
      expect(e.isJailed()).toBe(false);
      for (let i = 0; i < 48; i++) e._advanceHour();
      expect(Number.isFinite(e.state.dirtyCash)).toBe(true);
    });
  });
  it('Friede und Ausstieg brauchen ihre Voraussetzungen, Herrschaft und Fall nicht', () => {
    const e = fresh(), o = ARCS.find((a) => a.week).chapters[6].steps[0].options;
    e.state.cleanCash = 0;
    expect(o.filter((x) => e.story.test(x.if)).map((x) => x.id)).toEqual(['herrschaft', 'fall']);
  });
});

describe('Erfolge', () => {
  it('fünfzig Stück, fünfzehn davon verdeckt, eindeutig und zweisprachig', () => {
    expect(ACHIEVEMENTS).toHaveLength(50);
    expect(ACHIEVEMENTS.filter((x) => x.hidden)).toHaveLength(15);
    expect(new Set(ACHIEVEMENTS.map((x) => x.id)).size).toBe(50);
    ACHIEVEMENTS.forEach((x) => [...x.name, ...x.desc].forEach((s) => expect(s).toBeTruthy()));
  });
  it('gelten über Spielstände hinweg und werden nur einmal gemeldet', () => {
    const st = new MemStorage(), e = fresh(), a = new Achievements(e, st);
    expect(a.check()).toEqual([]);
    e.state.stats.missions = 30;
    expect(a.check().map((x) => x.id)).toEqual(['job1', 'job25']);
    expect(a.check()).toEqual([]);
    expect(new Achievements(fresh(), st).count).toBe(2);
    st.setItem(ACH_KEY, 'kaputt');
    expect(new Achievements(e, st).count).toBe(0);
  });
});

describe('Spielstand', () => {
  it('Version 12 und Version 7 starten ohne Verlust', () => {
    const e = fresh(); crew(e, 3);
    [12, 7].forEach((v) => {
      const old = JSON.parse(JSON.stringify(e.state));
      Object.assign(old, { version: v, dirtyCash: 4321 });
      delete old.crewLife; delete old.hunter; old.crew.forEach((m) => delete m.per);
      if (v === 7) ['story', 'garage', 'secrets', 'street', 'coups'].forEach((k) => delete old[k]);
      const s = migrate(old, () => e._fresh({}));
      expect(s.version).toBe(SAVE_VERSION);
      expect(s.dirtyCash).toBe(4321);
      expect(s.crew).toHaveLength(4);
      const n = fresh(); n.state = s; n.crewLife.ensure();
      expect(n.crewLife.people.every((m) => m.per.traits.length === 2)).toBe(true);
      for (let i = 0; i < 48; i++) n._advanceHour();
    });
  });
});
