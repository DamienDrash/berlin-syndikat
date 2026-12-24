import { describe, it, expect } from 'vitest';
import * as L from '../src/engine/multi/lobby.js';
import { LocalTransport } from '../src/engine/multi/transport.js';
import { Session } from '../src/engine/multi/session.js';
import { GameEngine } from '../src/engine/gameState.js';
import { KIEZE, RIVALS } from '../src/data/gameCatalog.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { sfx } from '../src/engine/sound.js';
import { makeEngine, MemStorage } from './helpers.js';

sfx.enabled = false;
const rng = (seed) => { let x = seed * 7919 + 13; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };

// Mehrere Personen an einem Speicher, Nachrichten sofort zugestellt
class Bus {
  static all = [];
  constructor(name) { this.name = name; Bus.all.push(this); }
  postMessage(d) { Bus.all.filter((b) => b !== this && b.name === this.name).forEach((b) => b.onmessage && b.onmessage({ data: structuredClone(d) })); }
  close() { Bus.all = Bus.all.filter((b) => b !== this); }
}
function player(storage, clock, name, seed) {
  const { engine } = makeEngine({ storage });
  engine.startNewGame({ orgName: `${name}s Leute`, bossName: name });
  const session = new Session({ engine, transport: new LocalTransport(storage, Bus), now: () => clock.t, rnd: rng(seed) });
  return { engine, session, kiez: (id) => engine.kiez(id) };
}
async function town(n = 2) {
  const storage = new MemStorage(), clock = { t: 1e12 };
  const ps = Array.from({ length: n }, (_, i) => player(storage, clock, ['Ada', 'Ben', 'Cem', 'Dilan', 'Emil'][i], i + 1));
  const { code } = await ps[0].session.create('Probe');
  for (const p of ps.slice(1)) await p.session.join(code);
  for (const p of ps) await p.session.sync();
  return { storage, clock, ps, code };
}
const free = (p) => p.engine.state.kieze.filter((k) => !k.owner)[0].id;

describe('Dokument', () => {
  const variants = () => {
    let a = L.setMember(L.newLobby('Probe', 'ABC234'), 'a', { name: 'Ada', seen: 1 }), b = L.setMember(a, 'b', { name: 'Ben', seen: 2 });
    const x = L.sendPost(L.setOwners(b, 'a', [{ kiez: 'kotti', owner: 'm:a' }]), 'a', { to: 'b', sum: 50 });
    const y = L.addNote(L.setOwners(b, 'b', [{ kiez: 'kotti', owner: 'm:b' }, { kiez: 'zoo', owner: 'm:b' }]), 'b', 'stufe', { tier: 2 });
    const z = L.setMember(L.takePost(x, Object.keys(x.post)), 'b', { name: 'Benno', seen: 9 });
    return [a, b, x, y, z];
  };
  it('Zusammenführen ist unabhängig von Reihenfolge und Wiederholung', () => {
    const v = variants();
    v.forEach((a) => v.forEach((b) => {
      expect(L.mergeLobby(a, b)).toEqual(L.mergeLobby(b, a));
      expect(L.mergeLobby(L.mergeLobby(a, b), b)).toEqual(L.mergeLobby(a, b));
      v.forEach((c) => expect(L.mergeLobby(L.mergeLobby(a, b), c)).toEqual(L.mergeLobby(a, L.mergeLobby(b, c))));
    }));
  });
  it('fremde Dateien: Unbekanntes fällt weg, Texte und Zahlen bleiben begrenzt', () => {
    const ids = KIEZE.map((k) => k.id), rivals = RIVALS.map((r) => r.id);
    expect(L.readLobby(null, ids, rivals)).toBe(null);
    expect(L.readLobby({ v: 1, code: '<b>' }, ids, rivals)).toBe(null);
    const bad = { v: 1, code: 'ABC234', name: 'x'.repeat(500), t: 'viel', members: { a: { id: 'a"><img', name: 1 }, b: { id: 'b', name: 'n'.repeat(99), color: 'url(x)', tier: 99, seen: 1 } }, owners: { mond: { o: null, t: 1, by: 'a' }, [ids[0]]: { o: 'niemand', t: 1, by: 'a' } }, post: { p: { id: 'p', by: 'a', to: 'b', sum: -5 } }, log: [{ id: '1.a', by: 'a', kind: 'quatsch' }] };
    const l = L.readLobby(bad, ids, rivals);
    expect(l.name).toHaveLength(32);
    expect(Object.keys(l.members)).toEqual(['b']);
    expect(l.members.b).toMatchObject({ color: L.COLORS[0], tier: 5 });
    expect(l.members.b.name).toHaveLength(24);
    expect(l.owners).toEqual({ [ids[0]]: { o: null, t: 1, by: 'a' } });
    expect(l.post.p.sum).toBe(0);
    expect(l.log).toEqual([]);
  });
  it('eine geprüfte Datei bleibt dieselbe', () => {
    const v = variants()[2], back = L.readLobby(JSON.parse(JSON.stringify({ lobby: v })), KIEZE.map((k) => k.id), RIVALS.map((r) => r.id));
    expect(Object.keys(back.post)).toEqual(Object.keys(v.post));
    expect(back.log.map((x) => x.id)).toEqual(v.log.map((x) => x.id));
  });
});

describe('Gleichzeitig spielen', () => {
  it('eine Übernahme kommt bei allen an und gilt als verbündet', async () => {
    const { ps: [a, b] } = await town();
    const id = free(a);
    a.engine._takeKiez(a.kiez(id), null);
    await a.session.sync(); await b.session.sync();
    expect(b.kiez(id).owner).toBe(L.ownerOf(a.session.me));
    expect(b.engine.rival(b.kiez(id).owner)).toMatchObject({ name: 'Adas Leute', allied: true, mate: true });
    b.engine.state.tier = 3;
    expect(b.engine.attackKiez(id).ok).toBe(false);
    expect(b.engine.state.rivals).toHaveLength(RIVALS.length);
    expect(b.engine.cityKieze()).toHaveLength(1);
    b.engine._takeKiez(b.kiez(id), null);
    expect(b.kiez(id).owner).toBe(L.ownerOf(a.session.me));
  });
  it('greifen zwei nach demselben Kiez, hat ihn am Ende genau eine Person', async () => {
    const { ps: [a, b] } = await town();
    const id = free(a);
    a.engine._takeKiez(a.kiez(id), null); b.engine._takeKiez(b.kiez(id), null);
    await Promise.all([a.session.sync(), b.session.sync()]);
    for (let i = 0; i < 2; i++) { await a.session.sync(); await b.session.sync(); }
    expect([a.kiez(id).owner, b.kiez(id).owner].filter((o) => o === 'player')).toHaveLength(1);
    expect(L.toShared(a.kiez(id).owner, a.session.me)).toBe(L.toShared(b.kiez(id).owner, b.session.me));
  });
  it('Rivalen bewegt nur der Taktgeber; den eigenen Kiez verliert man selbst', async () => {
    const { ps: [a, b], clock } = await town();
    const keep = L.keeper(a.session.lobby, clock.t) === a.session.me ? a : b, other = keep === a ? b : a;
    const [x, y, z] = a.engine.state.kieze.filter((k) => !k.owner).map((k) => k.id), r = RIVALS[0].id;
    other.kiez(x).owner = r;
    await other.session.sync(); await keep.session.sync();
    expect(other.kiez(x).owner).toBe(null);
    keep.kiez(y).owner = r;
    await keep.session.sync(); await other.session.sync();
    expect(other.kiez(y).owner).toBe(r);
    other.engine._takeKiez(other.kiez(z), null); await other.session.sync();
    other.kiez(z).owner = r; await other.session.sync(); await keep.session.sync();
    expect(keep.kiez(z).owner).toBe(r);
  });
  it('Geld kommt genau einmal an, auch nach mehrfachem Abgleich', async () => {
    const { ps: [a, b] } = await town();
    a.engine.state.dirtyCash = 1000; b.engine.state.dirtyCash = 0;
    expect(a.session.give(b.session.me, 5000)).toBe(false);
    expect(a.session.give(b.session.me, 400)).toBe(true);
    for (let i = 0; i < 4; i++) { await a.session.sync(); await b.session.sync(); }
    expect(a.engine.state.dirtyCash).toBe(600);
    expect(b.engine.state.dirtyCash).toBe(400);
  });
  it('wer beim Auftrag danebensteht, bekommt einen Anteil', async () => {
    const { ps: [a, b] } = await town();
    b.engine.state.dirtyCash = 0;
    a.session.pos = { x: 0, z: 0 };
    b.session.transport.send({ k: 'ort', id: b.session.me, x: 5, z: 5, h: 0, v: 0 });
    a.engine.jobShare(1000);
    await a.session.sync(); await b.session.sync();
    expect(b.engine.state.dirtyCash).toBe(250);
    b.session.transport.send({ k: 'ort', id: b.session.me, x: 500, z: 5, h: 0, v: 0 });
    a.engine.jobShare(1000);
    await a.session.sync(); await b.session.sync();
    expect(b.engine.state.dirtyCash).toBe(250);
  });
  it('Namen anderer enthalten für die Karten kein HTML', async () => {
    const { ps: [a, b] } = await town();
    a.engine.state.orgName = '<img src=x onerror=1>';
    await a.session.sync(); await b.session.sync();
    expect(b.engine.rival(L.ownerOf(a.session.me)).name).toBe('img src=x onerror=1');
  });
  it('höchstens vier Personen', async () => {
    const { ps, storage, clock, code } = await town(4);
    expect(new Set(Object.values(ps[0].session.transport.read(code).members).map((m) => m.color)).size).toBe(4);
    expect(await player(storage, clock, 'Emil', 9).session.join(code)).toEqual({ ok: false, why: 'voll' });
  });
});

describe('Später weiterspielen', () => {
  it('eine Person spielt allein weiter, die andere kommt zurück und findet alles vor', async () => {
    const { ps: [a, b], clock, storage, code } = await town();
    const [x, y] = a.engine.state.kieze.filter((k) => !k.owner).map((k) => k.id), id = b.session.me;
    b.engine._takeKiez(b.kiez(x), null); b.engine.state.dirtyCash = 777;
    await b.session.sync(); await b.session.leave();
    clock.t += 5 * 3600e3;
    a.engine._takeKiez(a.kiez(y), null); a.engine.state.dirtyCash = 900; a.session.give(id, 300);
    await a.session.sync(); await a.session.sync();
    expect(a.kiez(x).owner).toBe(L.ownerOf(id));
    expect(L.online(a.session.lobby, clock.t)).toHaveLength(1);
    // Neues Fenster, anderer Tag
    clock.t += 1e8;
    const b2 = player(storage, clock, 'Neu', 7);
    expect(b2.session.mine(b2.session.transport.read(code)).length).toBe(2);
    const res = await b2.session.resume(code, id);
    expect(res.ok).toBe(true);
    expect(res.news.map((n) => n.kind)).toEqual(expect.arrayContaining(['kiez', 'geld']));
    expect(b2.engine.state.bossName).toBe('Ben');
    expect(b2.kiez(x).owner).toBe('player');
    expect(b2.kiez(y).owner).toBe(L.ownerOf(a.session.me));
    expect(b2.engine.state.dirtyCash).toBe(1077);
  });
  it('dieselbe Figur läuft nicht in zwei Fenstern', async () => {
    const { ps: [a], storage, clock, code } = await town();
    expect(await player(storage, clock, 'Neu', 7).session.resume(code, a.session.me)).toEqual({ ok: false, why: 'läuft' });
  });
  it('per Datei auf einem anderen Gerät: beide Seiten laufen wieder zusammen', async () => {
    const { ps: [a], clock, code } = await town(1);
    const far = new MemStorage(), c = player(far, clock, 'Cem', 5), ids = KIEZE.map((k) => k.id), rivals = RIVALS.map((r) => r.id);
    const file = JSON.parse(JSON.stringify(a.session.transport.read(code)));
    await c.session.transport.commit(code, () => L.readLobby(file, ids, rivals));
    await c.session.join(code);
    const [x, y] = a.engine.state.kieze.filter((k) => !k.owner).map((k) => k.id);
    c.engine._takeKiez(c.kiez(x), null); await c.session.sync();
    a.engine._takeKiez(a.kiez(y), null); await a.session.sync();
    const back = L.readLobby(c.session.transport.read(code), ids, rivals);
    await a.session.transport.commit(code, () => back); await a.session.sync();
    expect(a.kiez(x).owner).toBe(L.ownerOf(c.session.me));
    expect(a.kiez(y).owner).toBe('player');
  });
});

describe('Spielstände', () => {
  it('die Stadt hat einen eigenen Platz, der Einzelstand bleibt unberührt', async () => {
    const { ps: [a], storage, code } = await town();
    const solo = JSON.parse(storage.getItem('berlin_syndikat_slot_auto'));
    a.engine.state.dirtyCash = 4242; a.engine.save('auto');
    expect(JSON.parse(storage.getItem('berlin_syndikat_slot_auto'))).toEqual(solo);
    expect(JSON.parse(storage.getItem(`berlin_syndikat_slot_stadt_${code}_${a.session.me}`)).dirtyCash).toBe(4242);
  });
  it('eine Kopie außerhalb der Stadt läuft allein weiter, fremde Kieze werden frei', async () => {
    const { ps: [a, b], storage } = await town();
    const id = free(a);
    b.engine._takeKiez(b.kiez(id), null); await b.session.sync(); await a.session.sync();
    a.engine.save('2');
    const { engine } = makeEngine({ storage });
    expect(engine.load('2')).toBe(true);
    expect(engine.state.multi).toBe(null);
    expect(engine.kiez(id).owner).toBe(null);
    for (let i = 0; i < 100; i++) engine._advanceHour();
  });
  it('Version 13 bekommt das neue Feld', () => {
    const { engine } = makeEngine(), old = JSON.parse(JSON.stringify(engine.state));
    old.version = 13; delete old.multi;
    const s = migrate(old, () => engine._fresh({}));
    expect([s.version, s.multi]).toEqual([SAVE_VERSION, null]);
  });
  it('zwei Personen spielen hundert Runden nebeneinander, die Städte bleiben gleich', async () => {
    const { ps: [a, b], clock } = await town();
    for (let i = 0; i < 100; i++) {
      for (const p of [a, b]) { for (let h = 0; h < 24; h++) p.engine._advanceHour(); const f = p.engine.state.kieze.find((k) => !k.owner); if (f && i % 20 === 5) p.engine._takeKiez(f, null); }
      clock.t += 2000;
      await a.session.sync(); await b.session.sync(); await a.session.sync();
      const view = (p) => p.engine.state.kieze.map((k) => L.toShared(k.owner, p.session.me));
      expect(view(a)).toEqual(view(b));
    }
    expect(GameEngine).toBeTruthy();
  });
});
