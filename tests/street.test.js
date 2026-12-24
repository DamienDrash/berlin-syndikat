import { describe, it, expect } from 'vitest';
import * as DATA from '../src/data/street/index.js';
import { PERKS } from '../src/data/story/perks.js';
import { CONTACTS } from '../src/data/streetCatalog.js';
import { DISTRICTS, CREW_ROLES } from '../src/data/gameCatalog.js';
import { EVENT_PAUSE, freshStreet } from '../src/engine/street.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { offsetFor } from '../src/engine/gameClock.js';
import { makeEngine } from './helpers.js';

const { STREET_EVENTS, NEWS, FILLER, GOODS, SHOCKS, ADS } = DATA;
const FX = ['dirty', 'clean', 'respect', 'heat', 'wanted', 'kompromat', 'xp', 'trust', 'rel', 'strength', 'inf', 'crewLoyal', 'perk', 'set', 'add', 'recruit', 'raub', 'stock', 'discount'];
const pair = (x, where) => { expect(Array.isArray(x) && x.length === 2 && x.every((s) => typeof s === 'string' && s.trim().length > 1), where).toBe(true); };
const setDay = (e, day, h = 12) => { e.state.clockOffset = offsetFor(e.state, day, h * 60); };
export const checkFx = (f, where) => {
  if (!f) return;
  Object.keys(f).forEach((k) => expect(FX, `${where}: ${k}`).toContain(k));
  if (f.recruit) expect(CREW_ROLES.some((r) => r.id === f.recruit), `${where}: ${f.recruit}`).toBe(true);
  if (f.perk) expect(PERKS[f.perk], where).toBeTruthy();
  Object.keys(f.trust || {}).forEach((id) => expect(CONTACTS.some((c) => c.id === id), `${where}: ${id}`).toBe(true));
  Object.keys(f.stock || {}).forEach((id) => expect(GOODS.some((g) => g.id === id), where).toBe(true));
};
const engine = () => { const { engine: e } = makeEngine(); e.street.attach(DATA); return e; };

describe('Ereignisse der Straße', () => {
  it('sind vollständig, zweisprachig und verweisen richtig', () => {
    expect(STREET_EVENTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(STREET_EVENTS.map((x) => x.id)).size).toBe(STREET_EVENTS.length);
    STREET_EVENTS.forEach((ev) => {
      [ev.title, ev.text, ev.tag].forEach((x) => pair(x, ev.id));
      expect(ev.choices.length, ev.id).toBeGreaterThanOrEqual(2);
      ev.choices.forEach((o, i) => {
        pair(o.t, `${ev.id} ${i}`); pair(o.out, `${ev.id} ${i}`); checkFx(o.fx, `${ev.id} ${i}`);
        // Was der Text über die Akte sagt, stimmt mit der Wirkung überein
        const said = o.out[0].match(/Akte ([–+])(\d+)/), told = o.out[1].match(/[Ff]ile ([–+])(\d+)/);
        const heat = o.fx?.heat || 0;
        expect(said ? Number(said[2]) * (said[1] === '+' ? 1 : -1) : 0, `${ev.id} ${i} Akte`).toBe(heat);
        expect(told ? Number(told[2]) * (told[1] === '+' ? 1 : -1) : 0, `${ev.id} ${i} file`).toBe(heat);
      });
      // eine Antwort ist immer bezahlbar
      expect(ev.choices.some((o) => !o.cost), ev.id).toBe(true);
      if (ev.after) {
        const before = STREET_EVENTS.find((x) => x.id === ev.after[0]);
        expect(before, ev.id).toBeTruthy();
        ev.after[1].forEach((i) => expect(before.choices[i], ev.id).toBeTruthy());
      }
    });
  });

  it('genug für den Anfang und für ganz oben', () => {
    const e = engine();
    expect(STREET_EVENTS.filter((x) => !x.after && !x.if?.tier).length).toBeGreaterThanOrEqual(5);
    expect(STREET_EVENTS.filter((x) => !x.after && x.if?.tier === 5).length).toBeGreaterThanOrEqual(6);
    setDay(e, 3, 22);
    expect(STREET_EVENTS.filter((x) => e.street.usable(x)).length).toBeGreaterThanOrEqual(5);
  });

  it('keines kommt zweimal in zehn Spieltagen', () => {
    const e = engine(), last = {};
    e.cb.onEvent = () => {};
    e.state.tier = 3; e.state.dirtyCash = 1e6;
    for (let day = 1; day <= 60; day++) for (let i = 0; i < 4; i++) {
      setDay(e, day, 6 + i * 4);
      e._maybeEvent();
      const ev = e.activeEvent;
      if (!ev) continue;
      if (last[ev.id]) expect(day - last[ev.id], ev.id).toBeGreaterThanOrEqual(EVENT_PAUSE);
      last[ev.id] = day;
      expect(e.resolveEventChoice(ev.choices.findIndex((c) => e.eventChoiceUsable(c)))).toBeTruthy();
    }
    expect(Object.keys(last).length).toBeGreaterThan(12);
  });

  it('die Nachgeschichte folgt nur der passenden Entscheidung', () => {
    const e = engine(), dank = STREET_EVENTS.find((x) => x.id === 'geldboerse_dank'), arger = STREET_EVENTS.find((x) => x.id === 'geldboerse_aerger');
    setDay(e, 2);
    expect(e.street.usable(dank)).toBe(false);
    e.street.opened('geldboerse'); e.street.picked('geldboerse', 1);
    setDay(e, 4); expect(e.street.usable(dank)).toBe(false);
    setDay(e, 5); expect(e.street.usable(dank)).toBe(true); expect(e.street.usable(arger)).toBe(false);
    expect(e.street.nextEvent().id).toBe('geldboerse_dank');
    e.street.opened('geldboerse_dank');
    setDay(e, 30); expect(e.street.usable(dank)).toBe(false);
  });
});

describe('Nachrichten', () => {
  it('jede Tat hat Radio und Zeitung in beiden Sprachen', () => {
    Object.entries(NEWS).forEach(([k, n]) => { n.r.forEach((x) => pair(x, k)); n.z.forEach((z) => z.forEach((x) => pair(x, k))); });
    [...FILLER.r, ...FILLER.z.flat(), ...ADS, ...SHOCKS.map((s) => s.t)].forEach((x) => pair(x, 'Füllung'));
  });

  it('die Zeitung berichtet am Morgen über den Vortag, das Radio einmal', () => {
    const e = engine();
    setDay(e, 3, 10); e.street.tick();
    e.street.note('raub', 'spandau');
    expect(e.street.bulletin().kind).not.toBe('news');       // zu frisch
    setDay(e, 3, 11);
    const b = e.street.bulletin();
    expect(b.kind).toBe('news'); expect(b.text).toContain('Spandau');
    expect(e.street.bulletin().kind).not.toBe('news');
    setDay(e, 4, 7); e.street.tick();
    const p = e.street.paper();
    expect(p.day).toBe(3); expect(p.items.length).toBeGreaterThanOrEqual(4); expect(p.items[0].mine).toBe(true);
    p.items.forEach((x) => expect(x.head + x.sub).not.toMatch(/[{}]/));
  });
});

describe('Schwarzmarkt', () => {
  it('Preise unterscheiden sich je Bezirk, schwanken und reagieren auf Nachrichten', () => {
    const e = engine();
    setDay(e, 2);
    GOODS.forEach((g) => {
      const now = DISTRICTS.map((d) => e.street.price(g.id, d.id));
      expect(new Set(now).size, g.id).toBeGreaterThan(4);
      expect(Math.max(...now) / Math.min(...now)).toBeLessThan(2.4);
      expect(DISTRICTS.some((d) => e.street.price(g.id, d.id, 2) !== e.street.price(g.id, d.id, 6))).toBe(true);
    });
    const before = e.street.price('kippen', 'mitte');
    e.street.shock('zoll');
    expect(e.street.price('kippen', 'mitte')).toBeGreaterThan(before * 1.4);
  });

  it('Hin- und Herhandeln am selben Ort lohnt nie, zwischen Bezirken schon', () => {
    const e = engine();
    setDay(e, 2); e.state.dirtyCash = 10000; e.state.tier = 5;
    DISTRICTS.forEach((d) => GOODS.forEach((g) => { const cash = e.state.dirtyCash; e.street.trade(g.id, d.id, 8); e.street.trade(g.id, d.id, -8); expect(e.state.dirtyCash, `${g.id} ${d.id}`).toBeLessThanOrEqual(cash); }));
    const list = e.street.overview('technik'), cash = e.state.dirtyCash;
    e.street.trade('technik', list.at(-1).id, 8); e.street.trade('technik', list[0].id, -8);
    expect(e.state.dirtyCash).toBeGreaterThan(cash);
  });

  it('Tasche und Kasse begrenzen, Festnahme leert die Tasche', () => {
    const e = engine();
    e.state.dirtyCash = 1e6;
    e.street.trade('kippen', 'mitte', 99);
    expect(e.street.carried).toBe(e.street.capacity);
    expect(e.street.trade('kippen', 'mitte', 1).ok).toBe(false);
    e.bossArrested();
    expect(e.street.carried).toBe(0);
    expect(e.street.trade('kippen', 'mitte', -1).ok).toBe(false);
  });
});

describe('Spielstand', () => {
  it('Version 10 bekommt das Gedächtnis der Straße dazu', () => {
    const e = engine(), old = structuredClone(e.state);
    delete old.street; old.version = 10; old.respect = 77;
    const s = migrate(old, () => e._fresh({}));
    expect(s.version).toBe(SAVE_VERSION); expect(s.respect).toBe(77); expect(s.street).toEqual(freshStreet());
  });
});
