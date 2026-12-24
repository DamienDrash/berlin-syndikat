import { describe, it, expect } from 'vitest';
import * as DATA from '../src/data/street/index.js';
import { PERKS } from '../src/data/story/perks.js';
import { CONTACTS } from '../src/data/streetCatalog.js';
import { DISTRICTS, CREW_ROLES } from '../src/data/gameCatalog.js';
import { EVENT_PAUSE, freshStreet } from '../src/engine/street/book.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { offsetFor } from '../src/engine/gameClock.js';
import { MEETS, LOOKS } from '../src/data/street/meets.js';
import { CHATTER } from '../src/data/street/chatter.js';
import { RESIDENTS, RESIDENT_CAST } from '../src/data/street/residents.js';
import { PLACES } from '../src/data/story/places.js';
import { KITS } from '../src/engine/street/kits.js';
import { WEATHER_JOBS, openNow, whenText } from '../src/data/weatherJobs.js';
import { MARKETS, FEASTS, SETS, TRADERS, YEAR, feastOn, marketsOn } from '../src/data/street/calendar.js';
import { KIEZ_ROOMS } from '../src/engine/iso/rooms/kiez.js';
import { W, D, DOOR_Z } from '../src/engine/iso/rooms/shell.js';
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

describe('Begegnungen, Sätze und Bewohner', () => {
  it('mindestens 25 Begegnungen, vollständig und mit gültigen Verweisen', () => {
    expect(MEETS.length).toBeGreaterThanOrEqual(25);
    expect(new Set(MEETS.map((m) => m.id)).size).toBe(MEETS.length);
    MEETS.forEach((m) => {
      pair(m.name, m.id);
      m.who.forEach(([look]) => expect(look === null || LOOKS[look], `${m.id}: ${look}`).toBeTruthy());
      m.props.forEach(([k]) => expect(k.startsWith('car:') || KITS[k], `${m.id}: ${k}`).toBeTruthy());
      m.say.forEach(([i, x]) => { expect(m.who[i], m.id).toBeTruthy(); pair(x, m.id); });
      expect(m.opts.length, m.id).toBeGreaterThanOrEqual(2);
      m.opts.forEach((o) => {
        [o.t, o.out].forEach((x) => pair(x, m.id));
        [o, o.fail].filter(Boolean).forEach((x) => { checkFx(x.fx, m.id); });
        expect(typeof o.at === 'number' ? m.who[o.at] : m.props[Number(o.at.slice(1))], `${m.id}: ${o.at}`).toBeTruthy();
        if (o.act) { expect(['hold', 'catch', 'lead', 'fetch', 'bet'], m.id).toContain(o.act.kind); if (o.act.kit) expect(KITS[o.act.kit]).toBeTruthy(); }
        if (o.act?.kind === 'bet' || o.act?.kind === 'catch') pair(o.fail?.out, `${m.id} fail`);
      });
      // Helfen und Ausnutzen stehen beide zur Wahl
      expect(m.opts.some((o) => (o.rep || 0) > 0), m.id).toBe(true);
      expect(m.opts.some((o) => (o.rep || 0) <= 0), m.id).toBe(true);
      if (m.left) { expect(m.who[m.left.out[0]]).toBeTruthy(); pair(m.left.out[1], m.id); }
    });
  });

  it('mindestens 200 verschiedene Sätze der Passanten', () => {
    const all = CHATTER.flatMap((g) => g.lines.map((x) => { pair(x, g.id); expect(x[0].length, x[0]).toBeLessThan(110); return x[0]; }));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThanOrEqual(200);
    DISTRICTS.forEach((d) => expect(CHATTER.some((g) => g.d === d.id), d.id).toBe(true));
    CHATTER.filter((g) => g.deed).forEach((g) => expect(NEWS[g.deed], g.id).toBeTruthy());
  });

  it('zwanzig Bewohner mit Tagesablauf an echten Orten', () => {
    expect(RESIDENTS.length).toBe(20);
    RESIDENTS.forEach((r) => {
      expect(RESIDENT_CAST[r.who], r.who).toBeTruthy();
      expect(DISTRICTS.some((d) => d.id === r.d), r.who).toBe(true);
      r.spots.forEach((q) => { expect(PLACES[q.at], `${r.who}: ${q.at}`).toBeTruthy(); expect(q.hours.length).toBe(2); });
      pair(r.gut, r.who); pair(r.schlecht, r.who);
      expect(r.lines.length, r.who).toBeGreaterThanOrEqual(3);
      expect(r.lines.some((x) => !x.if), r.who).toBe(true);
      r.lines.forEach((x) => pair(x.t, r.who));
    });
  });

  it('der Ruf im Bezirk folgt den Taten und verblasst', () => {
    const e = engine();
    setDay(e, 2, 10); e.street.tick();
    e.street.addRep('mitte', 14); expect(e.street.mood('mitte')).toBe('gut');
    e.state.clockOffset += 60; e.street.note('raub', 'mitte'); expect(e.street.rep('mitte')).toBe(10); expect(e.street.mood('mitte')).toBe('');
    e.street.addRep('mitte', -30); expect(e.street.mood('mitte')).toBe('schlecht');
    for (let d = 3; d < 40; d++) { setDay(e, d, 10); e.street.tick(); }
    expect(e.street.mood('mitte')).toBe('');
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

describe('Wetter- und Zeitaufträge', () => {
  it('zwölf Aufträge mit Fenster, Auftraggeber, Belohnung und beiden Sprachen', () => {
    expect(WEATHER_JOBS).toHaveLength(12);
    WEATHER_JOBS.forEach((m) => {
      expect(m.name.length, m.id).toBeGreaterThan(3);
      expect(m.from.every((c) => CONTACTS.some((x) => x.id === c)), m.id).toBe(true);
      expect(Boolean(m.when.weather || m.when.hours || m.when.days), m.id).toBe(true);
      expect(whenText(m.when).length, m.id).toBeGreaterThan(3);
      expect((m.reward.dirty || 0) + (m.reward.clean || 0), m.id).toBeGreaterThan(0);
    });
  });

  it('Fenster öffnen und schließen nach Wetter, Uhr und Wochentag', () => {
    expect(openNow({ weather: ['nebel'] }, { weather: 'klar', hour: 5, day: 1 })).toBe(false);
    expect(openNow({ hours: [22, 4] }, { weather: 'klar', hour: 2, day: 1 })).toBe(true);
    expect(openNow({ hours: [4, 7] }, { weather: 'klar', hour: 7, day: 1 })).toBe(false);
    expect(openNow({ days: [7] }, { weather: 'klar', hour: 12, day: 14 })).toBe(true);
    expect(openNow({ days: [7] }, { weather: 'klar', hour: 12, day: 15 })).toBe(false);
  });

  it('werden nur im Fenster angeboten und verfallen danach', () => {
    const e = engine();
    CONTACTS.forEach((c) => e.meetContact(c.id, true));
    e.weather; e._weather.force('schnee');
    let o = null;
    for (let i = 0; i < 80 && !o; i++) { e._windowOffers(); o = e.openOffers().find((x) => e.missionTpl(x.tplId).when); }
    expect(o).toBeTruthy();
    expect(e.windowOpen(e.missionTpl(o.tplId))).toBe(true);
    expect(e.canStartMission(o.uid).ok).toBe(true);
    const tpl = e.missionTpl(o.tplId);
    if (tpl.when.weather) {
      e._weather.force('klar');
      expect(e.canStartMission(o.uid).ok).toBe(false);
      e._windowOffers();
      expect(o.status).toBe('abgelaufen');
    }
  });
});

describe('Kalender, Räume und Markt', () => {
  it('Märkte, Feste, Ausstattung und Händler stehen an bekannten Orten', () => {
    [...MARKETS.map((m) => m.at), ...FEASTS.flatMap((f) => f.spots), ...SETS.flatMap((s) => s.at), ...Object.values(TRADERS)].forEach((id) => expect(PLACES[id], id).toBeTruthy());
    expect(Object.keys(TRADERS).sort()).toEqual(DISTRICTS.map((d) => d.id).sort());
    SETS.forEach((s) => s.kits.forEach((k) => expect(KITS[k], k).toBeTruthy()));
    [...MARKETS, ...FEASTS].forEach((m) => pair(m.name, m.name[0]));
    FEASTS.forEach((f) => { expect(f.to).toBeLessThanOrEqual(YEAR); expect(feastOn(f.from + YEAR * 3)).toBe(f); });
    expect(marketsOn(7, 12).some((m) => m.flea)).toBe(true);
    expect(marketsOn(7, 3)).toHaveLength(0);
  });

  it('jeder Raum lässt sich bauen, und jede Stelle ist von der Tür aus erreichbar', () => {
    KIEZ_ROOMS.forEach((r) => {
      expect(PLACES[r.place], r.id).toBeTruthy();
      const b = r.build(), free = (x, z) => x > -W / 2 + 0.45 && x < W / 2 - 0.45 && z > -D / 2 + 0.45 && z < D / 2 - 0.45 && !b.solids.some((s) => x > s[0] - 0.45 && x < s[2] + 0.45 && z > s[1] - 0.45 && z < s[3] + 0.45);
      const seen = new Set(), todo = [[-W / 2 + 1.4, DOOR_Z]];
      expect(free(...todo[0]), `${r.id}: Tür`).toBe(true);
      while (todo.length) {
        const [x, z] = todo.pop(), key = `${Math.round(x * 4)}|${Math.round(z * 4)}`;
        if (seen.has(key) || !free(x, z)) continue;
        seen.add(key);
        todo.push([x + 0.25, z], [x - 0.25, z], [x, z + 0.25], [x, z - 0.25]);
      }
      const reach = [...seen].map((k) => k.split('|').map((v) => v / 4));
      b.spots.forEach((s) => expect(reach.filter(([x, z]) => Math.hypot(x - s.x, z - s.z) < s.r).length, `${r.id}: ${s.act}`).toBeGreaterThan(4));
      expect(b.k.geometry().attributes.position.count, r.id).toBeGreaterThan(2000);
    });
  });
});
