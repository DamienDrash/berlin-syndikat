import { describe, it, expect } from 'vitest';
import { COUPS, COUP_CAST, WAYS, CARS, TIMES, MARK_HELP } from '../src/data/coups/index.js';
import * as DATA from '../src/data/coups/index.js';
import { CAST } from '../src/data/story/cast.js';
import { PLACES } from '../src/data/story/index.js';
import { COUP_ROOMS } from '../src/engine/iso/rooms/coups.js';
import { W, D } from '../src/engine/iso/rooms/shell.js';
import { Heist } from '../src/engine/coup/heist.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { TIERS } from '../src/data/gameCatalog.js';
import { EN } from '../src/i18n/en.js';
import { sfx } from '../src/engine/sound.js';
import { makeEngine } from './helpers.js';

sfx.enabled = false;   // kein Ton ohne Browser

const pair = (p, where) => { expect(Array.isArray(p) && p.length === 2 && p.every((x) => typeof x === 'string' && x.length), `${where}: ${JSON.stringify(p)}`).toBe(true); };
const lines = (list, where) => list.forEach((l) => {
  if (l.ask) l.ask.forEach((o) => { pair(o.t, where); lines(o.lines, where); });
  else { pair(l.t, where); if (l.who) expect(CAST[l.who] || COUP_CAST[l.who], `${where}: ${l.who}`).toBeTruthy(); }
});
const setup = (tier = 1) => { const { engine } = makeEngine(); engine.coups.load(DATA); engine.state.tier = tier; engine.state.dirtyCash = 5000; return engine; };
const spyAll = (e, id) => e.coups.coup(id).marks.forEach((m) => e.coups.mark(id, m.id));

// Wegsuche auf einem Raster von 25 cm
const G = 0.25, key = (x, z) => `${Math.round(x / G)}|${Math.round(z / G)}`;
function reach(h, from) {
  const prev = new Map([[key(...from), null]]), todo = [from.map((v) => Math.round(v / G) * G)];
  for (let i = 0; i < todo.length; i++) {
    const [x, z] = todo[i];
    [[G, 0], [-G, 0], [0, G], [0, -G]].forEach(([dx, dz]) => { const k = key(x + dx, z + dz); if (!prev.has(k) && h.free(x + dx, z + dz, 0.45)) { prev.set(k, [x, z]); todo.push([x + dx, z + dz]); } });
  }
  return { todo, prev };
}
function route(h, to, r) {
  const { todo, prev } = reach(h, [h.pos.x, h.pos.z]);
  const end = todo.find(([x, z]) => Math.hypot(x - to[0], z - to[1]) < r);
  if (!end) return null;
  const out = [];
  for (let p = end; p; p = prev.get(key(...p))) out.unshift(p);
  return out;
}
// Computerspieler: läuft die Aufgaben ab; laut schlägt er zu, wer ihm zu nahe kommt
function play(c, way, { rush = way === 'laut', fx = {}, known = [] } = {}) {
  let result = null, hp = 100, twists = 0;
  const step = c.ways[way]().find((s) => s.type === 'raid');
  const h = new Heist({
    plans: step.rooms.map((id) => COUP_ROOMS[id]()), way, tier: c.tier, partner: c.partner, known, text: 'x', strength: 1.2, twistAt: c.twist.after, twistRoom: c.twist.room,
    fx: { fight: 1, calm: 0, stars: 0, cams: false, loot: 1, heat: 1, guards: 0, work: 1, ...fx }, health: () => hp, hurt: (n) => { hp -= n; }, heal: (n) => { hp = Math.min(100, hp + n); }, twist: () => { twists += 1; }, onDone: (r) => { result = r; }
  });
  let path = null, goal = null, idx = 0;
  const dt = 1 / 30;
  for (let n = 0; n < 30 * 240 && !result; n++) {
    if (h.idx !== idx) { idx = h.idx; path = null; goal = null; }
    const foe = h.alarm && h.guards.some((g) => !g.down && Math.hypot(g.x - h.pos.x, g.z - h.pos.z) < 1.8);
    let moving = false;
    if (foe) h.interact();
    else if (!h.work) {
      goal = h.tasks.find((q) => !q.done && q.key) || { x: h.room.exit[0], z: h.room.exit[1], exit: true };
      const near = h.target();
      if (near && (near.q === goal || (goal.exit && near.kind === 'exit'))) { h.interact(); path = null; }
      else {
        if (!path || !path.length || path.goal !== goal.name) { path = route(h, [goal.x, goal.z], 1.5) || []; path.goal = goal.name; }
        let len = (rush ? 6.4 : 4.4) * dt;
        while (path.length && len > 0) { const [x, z] = path[0], d = Math.hypot(x - h.pos.x, z - h.pos.z); if (d <= len) { h.pos.x = x; h.pos.z = z; len -= d; path.shift(); } else { h.pos.x += ((x - h.pos.x) / d) * len; h.pos.z += ((z - h.pos.z) / d) * len; len = 0; } }
        moving = true;
      }
    }
    h.update(dt, { moving, sprint: moving && rush });
  }
  return { result, hp, twists, h };
}

describe('Große Coups: Inhalte', () => {
  it('je Stufe einer, alle Texte zweisprachig, alle Orte, Leute und Räume bekannt', () => {
    expect(COUPS.map((c) => c.tier)).toEqual([1, 2, 3, 4, 5]);
    COUPS.forEach((c) => {
      ['name', 'call', 'brief'].forEach((k) => pair(c[k], `${c.id}.${k}`));
      expect(PLACES[c.at], c.at).toBeTruthy();
      expect(CAST[c.host] && COUP_CAST[c.partner], c.id).toBeTruthy();
      expect(c.marks.map((m) => m.id).sort()).toEqual(Object.keys(MARK_HELP).sort());
      c.marks.forEach((m) => { pair(m.name, c.id); pair(m.note, c.id); });
      Object.values(c.after).forEach((l) => lines(l, c.id));
      Object.values(c.press).forEach((z) => z.forEach((x) => pair(x, c.id)));
      expect(Boolean(c.twist || c.surprise?.length), `${c.id}: Wendung`).toBe(true);
      if (c.twist) lines(c.twist.lines, c.id);
      expect(Object.keys(c.ways).sort()).toEqual(Object.keys(WAYS).sort());
      Object.values(c.ways).forEach((w) => [...w(), ...(c.surprise || []), ...(c.haul ? [c.haul] : [])].forEach((s) => {
        pair(s.text, c.id);
        [s.at, s.from, s.to].filter(Boolean).forEach((p) => expect(PLACES[p], p).toBeTruthy());
        if (s.who) expect(CAST[s.who] || COUP_CAST[s.who], s.who).toBeTruthy();
        if (s.enemies) expect(CAST[s.enemies.look] || COUP_CAST[s.enemies.look], s.enemies.look).toBeTruthy();
        if (s.lines) lines(s.lines, c.id);
        (s.rooms || []).forEach((r) => expect(COUP_ROOMS[r], r).toBeTruthy());
      }));
    });
    [...CARS, ...TIMES].forEach((x) => { pair(x.name, x.id); pair(x.desc, x.id); });
  });

  it('in jedem Raum sind alle Handgriffe, der Ausgang und die Runden der Wachen frei', () => {
    Object.entries(COUP_ROOMS).forEach(([id, build]) => {
      const b = build(), q = b.heist, h = new Heist({ plans: [b], way: 'leise', tier: 5, partner: 'nele', fx: { calm: 0, guards: 0, work: 1, fight: 0, cams: false }, text: '' });
      expect(q.id).toBe(id);
      expect(EN[q.name], q.name).toBeTruthy();
      expect(h.free(...q.start, 0.45), `${id}: Start`).toBe(true);
      const { todo } = reach(h, q.start), at = (x, z, r) => todo.filter(([a, c]) => Math.hypot(a - x, c - z) < r).length;
      q.tasks.forEach((k) => { expect(EN[k.name], k.name).toBeTruthy(); expect.soft(at(k.x, k.z, 1.6), `${id}: ${k.name}`).toBeGreaterThan(3); });
      expect.soft(at(...q.exit, 1.8), `${id}: Ausgang`).toBeGreaterThan(3);
      expect(q.tasks.some((k) => k.key), id).toBe(true);
      const blocked = [];
      q.guards.forEach((g, n) => g.path.forEach((p, i) => {
        const o = g.path[(i + 1) % g.path.length], steps = Math.ceil(Math.hypot(o[0] - p[0], o[1] - p[1]) / 0.2);
        for (let s = 0; s <= steps; s++) { const x = p[0] + (o[0] - p[0]) * s / steps, z = p[1] + (o[1] - p[1]) * s / steps; if (!h.free(x, z, 0.3)) blocked.push(`Wache ${n} bei ${x.toFixed(1)}|${z.toFixed(1)}`); }
      }));
      expect.soft(blocked, id).toEqual([]);
      // niemand steht beim Hereinkommen schon im Licht
      h.guards.forEach((g, n) => expect.soft(h.sees(g, 7.2, 0.62), `${id}: Wache ${n} sieht den Start`).toBe(0));
      expect(b.k.geometry().attributes.position.count).toBeGreaterThan(2000);
      expect(Math.abs(q.exit[0]) < W / 2 && Math.abs(q.exit[1]) < D / 2).toBe(true);
    });
  });
});

describe('Große Coups: Einbruch', () => {
  it('laut ist jeder Einbruch in der Zeit zu schaffen, ohne zu sterben', () => {
    COUPS.filter((c) => c.rooms.length).forEach((c) => {
      const r = play(c, 'laut');
      if (process.env.DIAG) console.log(c.id, 'laut', r.result, 'hp', r.hp.toFixed(0), 'polizei', r.h.police?.toFixed(0), 't', r.h.time.toFixed(0));
      expect(r.result && !r.result.caught && !r.result.down, `${c.id}: ${JSON.stringify(r.result)}`).toBe(true);
      expect(r.twists).toBe(1);
    });
  });
  it('wer leise einfach geradeaus läuft, wird entdeckt; das Spiel geht dann weiter', () => {
    let alarms = 0;
    COUPS.filter((c) => c.rooms.length).forEach((c) => ['leise', 'getarnt'].forEach((w) => {
      const r = play(c, w);
      if (process.env.DIAG) console.log(c.id, w, r.result, 'hp', r.hp.toFixed(0), 'verdacht', r.h.susp.toFixed(2), 't', r.h.time.toFixed(0));
      expect(r.result, `${c.id} ${w}`).toBeTruthy();
      if (r.result.alarm) alarms += 1;
    }));
    expect(alarms).toBeGreaterThan(2);
  });
  it('Sichtkegel enden an Möbeln, Verkleidung schützt nur im offenen Bereich', () => {
    const b = COUP_ROOMS.wettbuero(), h = new Heist({ plans: [b], way: 'getarnt', tier: 1, partner: 'nele', fx: { calm: 0, guards: 0, work: 1, fight: 0, cams: true }, text: '' });
    h.pos = { x: 0, z: 1.6 }; h.guards = [{ ...h.guards[0], path: [[3, 1.6]], x: 3, z: 1.6, h: -Math.PI / 2 }];
    expect(h.sees(h.guards[0], 7, 0.6)).toBeGreaterThan(0);
    for (let i = 0; i < 90; i++) h.update(1 / 30);
    expect(h.susp).toBe(0);
    h.way = 'leise';
    for (let i = 0; i < 90; i++) h.update(1 / 30);
    expect(h.susp).toBeGreaterThan(0.5);
    expect(h.ray(0, -3, 0, 7)).toBeCloseTo(7, 0);                   // über den niedrigen Tresen hinweg
  });
});

describe('Große Coups: Planung und Nachspiel', () => {
  it('ohne Ausspähen kein Weg, mit den passenden Funden schon', () => {
    const e = setup(1), b = e.coups;
    expect(b.canStart('wettbuero').ok).toBe(false);
    expect(b.canStart('pfandhaus').ok).toBe(false);
    b.mark('wettbuero', 'wachen');
    expect(['leise', 'laut', 'getarnt'].map((w) => b.wayOpen('wettbuero', w))).toEqual([false, true, false]);
    b.setPlan('wettbuero', { way: 'leise' }); expect(b.plan('wettbuero').way).toBe(null);
    spyAll(e, 'wettbuero');
    b.setPlan('wettbuero', { way: 'leise', time: 'nacht', car: 'flitzer' });
    const cash = e.state.dirtyCash, r = b.start('wettbuero');
    expect(r.ok).toBe(true); expect(e.state.dirtyCash).toBe(cash - 900); expect(Math.floor(e.clockHour)).toBe(2);
    expect(r.job.steps.some((s) => s.type === 'raid') && r.job.steps.filter((s) => s.coupStars).length === 1 && r.job.steps.at(-1).type === 'evade').toBe(true);
    expect(e.completeMission('coup')).toContain('Respekt'); expect(e.state.dirtyCash).toBeGreaterThan(cash);
    expect(b.canStart('wettbuero').ok).toBe(false); expect(b.restDays(b.coup('wettbuero'))).toBe(5);
  });
  it('Wiederholungen bringen weniger, Crew und Umstände wirken', () => {
    const e = setup(5), b = e.coups, c = b.coup('auktionshaus'), first = b.loot(c, b.plan(c.id));
    b.run(c.id).done = 1; expect(b.loot(c, b.plan(c.id))).toBeLessThan(first * 0.6);
    const m = { uid: 'x1', name: 'X', role: 'hacker', kampf: 20, geschick: 40, loyal: 60, lvl: 1, xp: 0, status: 'aufgabe', task: 'dealen', kiezId: null, until: 0 };
    e.state.crew.push(m); b.toggleCrew(c.id, 'x1'); expect(b.effects(c).cams).toBe(true);
    const risk = b.risk(c); spyAll(e, c.id); expect(b.risk(c)).toBeLessThan(risk);
    b.run(c.id).last = -99; b.setPlan(c.id, { way: 'laut' }); e.state.dirtyCash = 9999;
    expect(b.start(c.id).ok).toBe(true); expect(m.status).toBe('einsatz');
    b.active.alarm = true; b.finish(() => 0); expect(['haft', 'verletzt']).toContain(m.status); expect(b.report.hurt).toHaveLength(1);
  });
  it('Festnahme, Abbruch und Laden lassen niemanden im Einsatz hängen', () => {
    const e = setup(1), b = e.coups; spyAll(e, 'wettbuero');
    const m = { uid: 'x2', name: 'Y', role: 'laeufer', kampf: 20, geschick: 40, loyal: 60, lvl: 1, xp: 0, status: 'aufgabe', task: 'dealen', kiezId: null, until: 0 };
    e.state.crew.push(m); b.toggleCrew('wettbuero', 'x2'); b.setPlan('wettbuero', { way: 'laut' });
    b.start('wettbuero'); e.failMission('coup', 'abgebrochen'); expect(m.status).toBe('aufgabe'); expect(b.canStart('wettbuero').ok).toBe(true);
    b.start('wettbuero'); e.activeJob = null; b.settle(); expect(m.status).toBe('aufgabe'); expect(b.active).toBe(null);
    b.toggleCrew('wettbuero', 'x2'); b.setPlan('wettbuero', { way: 'laut' }); b.start('wettbuero'); e.bossArrested(); expect(m.status).not.toBe('einsatz'); expect(e.activeJob).toBe(null);
  });
  it('alte Spielstände bekommen leere Coups', () => {
    const { engine } = makeEngine(), old = structuredClone(engine.state);
    old.version = 11; delete old.coups;
    const s = migrate(old, () => engine._fresh ? structuredClone(engine.state) : structuredClone(engine.state));
    expect(s.version).toBe(SAVE_VERSION); expect(s.coups).toEqual({ run: {}, plan: null, told: [] });
    expect(TIERS).toHaveLength(5);
  });
});
