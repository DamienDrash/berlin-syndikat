import { describe, it, expect } from 'vitest';
import { makeEngine, autoEvents, advance } from './helpers.js';

describe('Geldwäsche', () => {
  it('lässt genug Schwarzgeld für Löhne und Beamte in der Kasse', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    const s = engine.state;
    s.tier = 4;
    engine.getDailySummary = () => ({ racket: 0, clean: 0, launderCap: 50000, tasks: 0, crewWages: 1000, officialWages: 800, upkeep: 200, overhead: 0, heatDelta: 0, respectDaily: 0 });
    s.dirtyCash = 10000; s.cleanCash = 0; s.hour = 1;
    advance(engine, 12);
    expect(s.dirtyCash).toBeCloseTo(6000);
    expect(s.cleanCash).toBeCloseTo(3400);
  });
});

describe('U-Haft und Beobachtung', () => {
  it('zieht die Schusswaffe ein und entlässt geschwächt unter Beobachtung', () => {
    const { engine } = makeEngine({ background: 'ex_soldat' });
    autoEvents(engine);
    expect(engine.state.player.equipped).toBe('pistole');
    let released = 0;
    engine.cb.onBossReleased = () => { released += 1; };
    engine.bossArrested();
    expect(engine.isJailed()).toBe(true);
    expect(engine.state.player.weapons.pistole).toBeUndefined();
    expect(engine.state.player.equipped).toBe('faust');
    advance(engine, engine.jailHoursLeft());
    expect(engine.isJailed()).toBe(false);
    expect(released).toBe(1);
    expect(engine.isWeak()).toBe(true);
    expect(engine.isWatched()).toBe(true);
    const normal = 1 + (engine.attr('ausdauer') - 3) * 0.015;
    expect(engine.footMult()).toBeCloseTo(normal * 0.8);
    const w0 = engine.state.wanted;
    engine.addWanted(1);
    expect(engine.state.wanted - w0).toBeCloseTo(1.5);
    advance(engine, 73);
    expect(engine.isWatched()).toBe(false);
    expect(engine.isWeak()).toBe(false);
  });
});

describe('Crew-Aufgaben', () => {
  it('nimmt die Aufgabe nach Haft durch Razzia/Staatsanwaltschaft wieder auf', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    const s = engine.state;
    s.tier = 2; s.respect = 300; s.dirtyCash = 50000;
    engine.kiez('sonnenallee').owner = 'player';
    const m = engine._addMember('dealer', {});
    const res = engine.assignTask(m.uid, 'dealen', 'sonnenallee');
    expect(res.ok).toBe(true);
    engine._takeOut(m, 'haft', 5);
    expect(m.status).toBe('haft');
    expect(m.lastTask).toBe('dealen');
    advance(engine, 6);
    expect(m.status).toBe('aufgabe');
    expect(m.task).toBe('dealen');
  });

  it('merkt sich auch Wachdienst', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    const s = engine.state;
    s.tier = 2; s.respect = 300;
    engine.kiez('sonnenallee').owner = 'player';
    const m = engine._addMember('schlaeger', {});
    const r = engine.assignTask(m.uid, 'wache', 'sonnenallee');
    expect(r.ok).toBe(true);
    engine.injureMember(m.uid, 3);
    advance(engine, 4);
    expect(['wache', 'aufgabe']).toContain(m.status);
    expect(engine.kiez('sonnenallee').guards).toContain(m.uid);
  });
});

describe('Aufstieg', () => {
  it('nennt fehlende Bedingungen und steigt auf, sobald alle erfüllt sind', () => {
    const { engine } = makeEngine();
    const r = engine.nextTier().req;
    expect(engine.tierChecklist().length).toBeGreaterThan(0);
    expect(engine.upgradeTier().ok).toBe(false);
    Object.assign(engine.state, { respect: r.respect || 0, dirtyCash: r.dirty || 0 });
    while (engine.state.crew.length < (r.crew || 0)) engine._addMember('schlaeger', {});
    expect(engine.tierChecklist().filter((c) => !c.ok)).toEqual([]);
    expect(engine.upgradeTier().ok).toBe(true);
    expect(engine.state.tier).toBe(2);
  });
});

describe('Wirtschaft über 30 Tage', () => {
  it('bleibt endlich und konsistent', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    const s = engine.state;
    s.tier = 3; s.respect = 600; s.dirtyCash = 40000;
    ['sonnenallee', 'hermannplatz'].forEach((id) => { const k = engine.kiez(id); k.owner = 'player'; k.inf = 100; });
    ['dealer', 'schlaeger', 'dealer', 'fahrer', 'laeufer'].forEach((r) => engine._addMember(r, {}));
    const tasks = ['dealen', 'schutzgeld', 'dealen', 'autoklau', 'dealen'];
    s.crew.filter((m) => m.uid !== 'boss').forEach((m, i) => engine.assignTask(m.uid, tasks[i], 'sonnenallee'));
    advance(engine, 24 * 30);
    expect(Number.isFinite(s.dirtyCash)).toBe(true);
    expect(Number.isFinite(s.cleanCash)).toBe(true);
    expect(s.heat).toBeGreaterThanOrEqual(0);
    expect(s.heat).toBeLessThanOrEqual(100);
    expect(s.day).toBe(31);
    s.crew.forEach((m) => {
      expect(['frei', 'wache', 'aufgabe', 'einsatz', 'verletzt', 'haft']).toContain(m.status);
      if (m.status === 'aufgabe') expect(m.task).toBeTruthy();
    });
    s.kieze.forEach((k) => k.guards.forEach((g) => expect(engine.member(g)).toBeTruthy()));
  });
});

describe('Rivalen untereinander', () => {
  it('Kriege halten über Tage, statt sofort zu enden', () => {
    // Viele Läufe, damit nicht der Zufall einzelner Kriege entscheidet
    let ended = 0, started = 0, durations = [];
    for (let run = 0; run < 40; run++) {
      const { engine } = makeEngine();
      autoEvents(engine);
      const alive = engine.state.rivals.filter((r) => r.alive);
      engine._setRivalRel(alive[0].id, alive[1].id, -60);
      let warDays = 0;
      for (let d = 0; d < 20; d++) {
        advance(engine, 24);
        if (engine.rivalRel(alive[0].id, alive[1].id) <= -50) warDays += 1; else break;
      }
      durations.push(warDays);
      started += 1;
      if (warDays < 20) ended += 1;
    }
    const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
    expect(started).toBe(40);
    expect(avg).toBeGreaterThan(8);   // vorher: Kriege endeten oft nach 1-2 Tagen
  });

  it('Bündnisse halten im Schnitt über eine Woche', () => {
    // Viele Läufe, damit nicht der Zufall einzelner Bündnisse entscheidet
    const durations = [];
    for (let run = 0; run < 40; run++) {
      const { engine } = makeEngine();
      autoEvents(engine);
      const [a, b] = engine.state.rivals.filter((r) => r.alive);
      engine._setRivalRel(a.id, b.id, 60);
      let days = 0;
      for (let d = 0; d < 20; d++) {
        advance(engine, 24);
        if (engine.rivalRel(a.id, b.id) >= 45) days += 1; else break;
      }
      durations.push(days);
    }
    expect(durations.reduce((x, y) => x + y, 0) / durations.length).toBeGreaterThan(7);
  });
});

describe('Kein Festfahren im Aufstieg', () => {
  it('Clique kann Reviere angreifen, auch wenn kein Kiez mehr frei ist', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    const s = engine.state;
    const rid = s.rivals[0].id;
    s.kieze.forEach((k) => { if (!k.owner) { k.owner = rid; k.defense = 5; } });
    s.tier = 2;
    s.rivals[0].relation = -30;
    engine._addMember('schlaeger', {}); engine._addMember('schlaeger', {});
    const target = s.kieze.find((k) => k.owner === rid);
    let won = false;
    for (let i = 0; i < 20 && !won; i++) {
      s.crew.forEach((m) => { if (m.uid !== 'boss') { m.status = 'frei'; m.task = null; } });
      const r = engine.attackKiez(target.id);
      expect(r.msg).not.toMatch(/Stufe 3|erst als/);
      won = r.ok;
    }
    expect(won).toBe(true);
  });

  it('Rivalen besetzen nie den Heimatkiez', () => {
    const { engine } = makeEngine();
    autoEvents(engine);
    advance(engine, 24 * 60);
    const home = engine.kiez(engine.state.homeKiezId);
    expect(home.owner === null || home.owner === 'player').toBe(true);
  });
});
