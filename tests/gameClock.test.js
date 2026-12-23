import { describe, it, expect } from 'vitest';
import { DAY_SECONDS, STEP_SECONDS, STEPS_PER_ROUND, timeText, spanText, clockMinutes } from '../src/engine/gameClock.js';
import { migrate, SAVE_VERSION, SaveStore } from '../src/engine/saveStore.js';
import { daylight } from '../src/engine/iso/daylight.js';
import { makeEngine, advance, autoEvents, MemStorage } from './helpers.js';

const plain = (s) => s.replace(/\u00a0/g, ' ');

describe('Spieluhr', () => {
  it('ein Tag dauert rund 20 Minuten, eine Runde so lange wie der frühere Tag', () => {
    expect(DAY_SECONDS / 60).toBeGreaterThan(18);
    expect(DAY_SECONDS / 60).toBeLessThan(22);
    expect(STEPS_PER_ROUND * STEP_SECONDS).toBeCloseTo(38.4);
  });

  it('beginnt um 14:00 und läuft in Echtzeit minutenweise, bei 4× viermal so schnell', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    expect(engine.clockText()).toBe('14:00');
    expect(engine.clockDay).toBe(1);
    for (let i = 0; i < 480; i++) engine.tick(0.1);          // 48 Sekunden
    expect(engine.clock - 14 * 60).toBeCloseTo(60, 0);
    engine.speed = 4;
    for (let i = 0; i < 120; i++) engine.tick(0.1);          // 12 Sekunden bei 4×
    expect(engine.clock - 14 * 60).toBeCloseTo(120, 0);
  });

  it('läuft nie rückwärts und zählt den Tag um Mitternacht hoch', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    let last = engine.clock;
    for (let i = 0; i < 24 * 40; i++) {
      advance(engine, 1);
      expect(engine.clock - last).toBe(2);
      expect(engine.clockDay).toBe(Math.floor(engine.clock / 1440) + 1);
      last = engine.clock;
    }
    expect(engine.clockDay).toBe(2);                         // 40 Runden = 32 Stunden nach 14:00
  });

  it('nennt die nächste Abrechnung so, wie die Uhr sie dann anzeigt', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    const at = engine.nextPayday();
    const day = engine.state.day;
    while (engine.state.day === day) advance(engine, 1);
    expect(engine.clockText()).toBe(at);
  });

  it('U-Haft endet zur angekündigten Uhrzeit und dauert höchstens 40 Sekunden Echtzeit', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    engine.bossArrested();
    const steps = engine.state.jailUntil - engine.now;
    expect(steps * STEP_SECONDS).toBeLessThanOrEqual(40);
    const at = engine.clockAt(engine.state.jailUntil);
    while (engine.isJailed()) advance(engine, 1);
    expect(engine.clockText()).toBe(at);
  });

  it('schreibt Dauern als Spielzeit', () => {
    expect(plain(spanText(24))).toBe('48 min');
    expect(plain(spanText(30))).toBe('1 h');
    expect(plain(spanText(72))).toBe('2 h 24 min');
    expect(timeText(1440 + 65)).toBe('01:05');
  });
});

describe('Spielstand v5 → v6', () => {
  const v5 = () => {
    const { engine } = makeEngine();
    const s = JSON.parse(JSON.stringify(engine.state));
    delete s.clockOffset;
    return Object.assign(s, { version: 5, day: 37, hour: 9, jailUntil: 36 * 24 + 20, dirtyCash: 4321 });
  };

  it('behält Tag, Uhrzeit, Geld und laufende Fristen', () => {
    const { engine } = makeEngine();
    const s = migrate(v5(), () => engine._fresh({}));
    expect(s.version).toBe(SAVE_VERSION);
    expect(clockMinutes(s)).toBe(36 * 1440 + 9 * 60);
    expect([s.day, s.hour, s.dirtyCash, s.jailUntil]).toEqual([37, 9, 4321, 36 * 24 + 20]);
    engine.state = s;
    expect([engine.clockDay, engine.clockText()]).toEqual([37, '09:00']);
    expect(engine.isJailed()).toBe(true);
    advance(engine, 1);
    expect(engine.clockText()).toBe('09:02');
  });

  it('lädt einen alten Stand aus dem Speicher und übersteht Sichern und Laden', () => {
    const { engine } = makeEngine();
    const storage = new MemStorage();
    const old = v5();
    const src = new SaveStore(storage);
    src.save(old, '1');
    const s = src.load('1', () => engine._fresh({}));
    expect(clockMinutes(s)).toBe(36 * 1440 + 9 * 60);
    src.save(s, '1');
    expect(src.meta()['1']).toMatchObject({ day: 37, hour: 9 });
    expect(clockMinutes(src.load('1', () => engine._fresh({})))).toBe(36 * 1440 + 9 * 60);
  });
});

describe('Tageslicht', () => {
  it('geht ohne Sprünge durch den ganzen Tag', () => {
    const snap = (h) => { const d = daylight(h); return [d.sun.r, d.sun.g, d.sun.b, d.bg.r, d.bg.g, d.bg.b, d.sunI, d.hemi, d.fillI, d.night]; };
    let prev = snap(0);
    for (let m = 1; m <= 1440; m++) {
      const cur = snap(m / 60);
      cur.forEach((v, i) => expect(Math.abs(v - prev[i])).toBeLessThan(0.02));
      prev = cur;
    }
  });

  it('kennt Nacht, Morgen, Tag und Abend', () => {
    expect(daylight(2).night).toBe(1);
    expect(daylight(13).night).toBe(0);
    [6.5, 19].forEach((h) => { const n = daylight(h).night; expect(n).toBeGreaterThan(0.1); expect(n).toBeLessThan(0.9); });
  });
});
