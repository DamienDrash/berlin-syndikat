import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/engine/sound.js', () => ({ sfx: {} }));     // braucht einen Browser

import { Weather, WEATHER, DAYS, SLOT_MIN, weatherAt, dayPlan, gripOf, brakeOf, accelOf, trafficOf, crowdOf, sightOf } from '../src/engine/weather.js';
import { DAY_SECONDS, DAY_MIN } from '../src/engine/gameClock.js';
import * as THREE from 'three';
import { StreetPlayer } from '../src/engine/streetPlayer.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { makeEngine, advance, autoEvents } from './helpers.js';

const FIELDS = ['cloud', 'rain', 'snow', 'fog', 'wind', 'storm'];
const START = 14 * 60;

describe('Wetterablauf', () => {
  it('gleicher Startwert ergibt gleiches Wetter, anderer Startwert anderes', () => {
    const run = (seed) => Array.from({ length: 30 }, (_, d) => dayPlan(d + 1, seed)).join();
    expect(run(7)).toBe(run(7));
    expect(run(7)).not.toBe(run(8));
    const a = new Weather(7), b = new Weather(7);
    for (let m = START; m < START + 2000; m += 0.37) a.update(m);      // viele kleine Bilder
    for (let m = START; m < START + 2000; m += 13) b.update(m);        // wenige große
    a.update(START + 2000); b.update(START + 2000);
    [...FIELDS, 'wet', 'cover'].forEach((f) => expect(a[f]).toBeCloseTo(b[f], 6));
  });

  it('alle sechs Zustände kommen vor', () => {
    const seen = new Set();
    for (let m = 0; m < 60 * DAY_MIN; m += 30) seen.add(weatherAt(m, 3).kind);
    expect([...seen].sort()).toEqual(Object.keys(WEATHER).sort());
  });

  it('wechselt fließend: keine Sprünge von Minute zu Minute', () => {
    const w = new Weather(11);
    let prev = null, jump = 0;
    for (let m = START; m < 40 * DAY_MIN; m += 1) {
      w.update(m);
      const cur = [...FIELDS.map((f) => w[f]), w.wet, w.cover];
      if (prev) cur.forEach((v, i) => { jump = Math.max(jump, Math.abs(v - prev[i])); });
      prev = cur;
    }
    expect(jump).toBeGreaterThan(0);
    expect(jump).toBeLessThan(0.09);
  });

  it('Niederschlag fällt nur aus Wolken und nie wechselt Regen direkt mit Schnee', () => {
    let dry = 0, mixed = 0;
    for (let m = 0; m < 60 * DAY_MIN; m += 2) {
      const w = weatherAt(m, 5);
      if ((w.rain > 0.02 || w.snow > 0.02) && w.cloud <= 0.6) dry += 1;
      if (Math.min(w.rain, w.snow) > 0) mixed += 1;
    }
    expect([dry, mixed]).toEqual([0, 0]);
    Object.values(DAYS).forEach((d) => {
      expect(d).toHaveLength(DAY_MIN / SLOT_MIN);
      ['regen', 'gewitter', 'schnee'].forEach((x) => { expect(d[0]).not.toBe(x); expect(d[7]).not.toBe(x); });
    });
  });

  it('ein Abschnitt dauert in Echtzeit rund 2 bis 3 Minuten', () => {
    const real = (SLOT_MIN / DAY_MIN) * DAY_SECONDS / 60;
    expect(real).toBeGreaterThan(2);
    expect(real).toBeLessThan(3);
  });

  it('beginnt trocken und klar, der erste Regen kommt am ersten Abend', () => {
    const w = new Weather(1);
    w.update(START);
    expect(w.kind).toBe('klar');
    expect(w.wet).toBe(0);
    w.update(20 * 60);
    expect(w.kind).toBe('regen');
    expect(w.wet).toBeGreaterThan(0.5);
  });

  it('Nässe trocknet und Schnee taut nach und nach, auch nach einem Zeitsprung richtig', () => {
    let seed = 1;
    const day = () => { for (let d = 2; d < 60; d++) if (dayPlan(d, seed) === 'schneetag') return d; return 0; };
    while (!day()) seed += 1;
    const from = (day() - 1) * DAY_MIN;
    const w = new Weather(seed);
    w.update(from + 8.5 * 60);
    const high = w.cover;
    expect(high).toBeGreaterThan(0.9);
    w.update(from + 13 * 60);
    expect(w.cover).toBeLessThan(high);
    expect(w.cover).toBeGreaterThan(0);
    const jump = new Weather(seed).update(from + 8.5 * 60);
    expect(jump.cover).toBeCloseTo(high, 2);
  });
});

describe('Auswirkungen des Wetters', () => {
  const at = (kind) => { const w = new Weather(1); w.force(kind); return w.update(0); };

  it('trocken und klar ändert nichts am Fahren', () => {
    [gripOf, brakeOf, accelOf, trafficOf, crowdOf, sightOf].forEach((f) => expect(f(at('klar'))).toBe(1));
  });

  it('Nässe mindert die Haftung, Schnee stärker, beides maßvoll', () => {
    [gripOf, brakeOf, accelOf, trafficOf].forEach((f) => {
      expect(f(at('regen'))).toBeLessThan(1);
      expect(f(at('schnee'))).toBeLessThan(f(at('gewitter')));
      expect(f(at('schnee'))).toBeGreaterThanOrEqual(0.55);
    });
  });

  it('bei Regen sind weniger Leute unterwegs, Nebel und Starkregen verkürzen die Sicht der Polizei', () => {
    expect(crowdOf(at('regen'))).toBeLessThan(0.7);
    expect(crowdOf(at('gewitter'))).toBeGreaterThan(0.25);
    expect(sightOf(at('nebel'))).toBeLessThan(0.6);
    expect(sightOf(at('gewitter'))).toBeLessThan(0.8);
    expect(sightOf(at('regen'))).toBeGreaterThan(0.95);
  });
});

describe('Fahren bei Wetter', () => {
  // Echte Fahrphysik ohne Szene: Anlauf auf Höchsttempo, dann Bremsen oder Einlenken
  const run = (kind, script) => {
    const w = new Weather(1); w.force(kind); w.update(0);
    const p = Object.assign(Object.create(StreetPlayer.prototype), {
      pos: new THREE.Vector3(), vel: new THREE.Vector3(), group: new THREE.Group(), fwdSpeed: 0, speed: 0, steer: 0, heading: 0, bumped: 0,
      vehicleType: 'sedan', inVehicle: 'car', driveMult: 1, road: { grip: gripOf(w), brake: brakeOf(w), accel: accelOf(w) }
    });
    const step = (...k) => p._drive(1 / 60, new Set(k), null, null);
    return script(p, step);
  };
  const stopping = (kind) => run(kind, (p, step) => {
    for (let i = 0; i < 900; i++) step('up');
    const v = p.speed, z = p.pos.z;
    for (let i = 0; i < 900 && p.speed > 0.2; i++) step('down');
    return { way: p.pos.z - z, v };
  });
  const sprint = (kind) => run(kind, (p, step) => { let n = 0; while (p.pos.z < 400) { step('up'); n += 1; } return n / 60; });

  it('Bremsweg: Regen länger als trocken, Schnee länger als Regen, höchstens doppelt so lang', () => {
    const dry = stopping('klar'), rain = stopping('regen'), snow = stopping('schnee');
    expect(rain.v).toBeCloseTo(dry.v, 1);
    expect(rain.way / dry.way).toBeGreaterThan(1.15);
    expect(snow.way / dry.way).toBeGreaterThan(rain.way / dry.way);
    expect(snow.way / dry.way).toBeLessThan(2);
  });

  it('Fahraufträge bleiben schaffbar: 400 m kosten bei Schnee weniger als 10 % mehr Zeit', () => {
    expect(sprint('schnee') / sprint('klar')).toBeLessThan(1.1);
  });
});

describe('Wetter im Spielstand', () => {
  it('hängt an der Spieluhr und übersteht Sichern und Laden', () => {
    const { engine, store } = makeEngine();
    autoEvents(engine);
    expect(engine.weather.kind).toBe('klar');
    advance(engine, 180);                                    // 6 Stunden Spielzeit
    const before = { ...engine.weather };
    engine.save('1');
    const loaded = store.load('1', () => engine._fresh({}));
    const w = new Weather(loaded.weatherSeed).update(engine.clock);
    expect(w.kind).toBe(before.kind);
    expect(w.wet).toBeCloseTo(before.wet, 6);
  });

  it('v6-Stände bekommen einen festen Startwert, der sich beim erneuten Laden nicht ändert', () => {
    const { engine } = makeEngine();
    const v6 = () => { const s = JSON.parse(JSON.stringify(engine.state)); delete s.weatherSeed; s.version = 6; return s; };
    const a = migrate(v6(), () => engine._fresh({})), b = migrate(v6(), () => engine._fresh({}));
    expect(a.version).toBe(SAVE_VERSION);
    expect(Number.isInteger(a.weatherSeed)).toBe(true);
    expect(a.weatherSeed).toBe(b.weatherSeed);
  });
});
