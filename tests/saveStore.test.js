import { describe, it, expect } from 'vitest';
import { SaveStore, migrate, SAVE_VERSION, fillDefaults } from '../src/engine/saveStore.js';
import { MemStorage, makeEngine } from './helpers.js';

describe('SaveStore', () => {
  it('speichert und lädt einen Platz verlustfrei', () => {
    const { engine, store } = makeEngine();
    engine.state.dirtyCash = 12345;
    expect(engine.save('2')).toBe(true);
    const loaded = store.load('2', () => engine._fresh({}));
    expect(loaded.dirtyCash).toBe(12345);
    expect(store.meta()['2'].orgName).toBe('Testbande');
  });

  it('fällt bei beschädigtem Stand auf die Rückfallkopie zurück', () => {
    const { engine, store, storage } = makeEngine();
    engine.state.day = 7; engine.save('1');
    engine.state.day = 8; engine.save('1');
    storage.setItem('berlin_syndikat_slot_1', '{kaputt');
    const s = store.load('1', () => engine._fresh({}));
    expect(s.day).toBe(7);
    expect(store.lastError).toMatch(/Sicherung/);
  });

  it('übernimmt alte v4-Stände aus dem bisherigen Speicherort', () => {
    const { engine } = makeEngine();
    const old = JSON.parse(JSON.stringify(engine.state));
    old.version = 4;
    delete old.weakUntil; delete old.watchUntil; delete old.tutorial; delete old.playMinutes;
    old.day = 9;
    const storage = new MemStorage();
    storage.setItem('berlin_syndikat_save_v4', JSON.stringify(old));
    const store = new SaveStore(storage);
    expect(store.has('auto')).toBe(true);
    const s = store.load('auto', () => engine._fresh({}));
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.watchUntil).toBe(0);
    expect(s.tutorial.done).toBe(true);
  });

  it('hebt v3-Stände über die ganze Kette an', () => {
    const { engine } = makeEngine();
    const v3 = { version: 3, crew: [{ uid: 'boss' }], kieze: [], rivals: [{ id: 'x' }], offers: [], fronts: [], logs: [], day: 1 };
    const s = migrate(v3, () => engine._fresh({}));
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.player.weapons).toBeTruthy();
    expect(s.rivals[0].allied).toBe(false);
  });

  it('lehnt Stände aus der Zukunft und Müll ab', () => {
    expect(() => migrate({ version: 99 }, () => ({}))).toThrow(/neueren/);
    expect(() => migrate('quatsch', () => ({}))).toThrow();
  });

  it('opfert Rückfallkopien, wenn der Speicher voll ist', () => {
    const { engine, store, storage } = makeEngine();
    engine.save('1'); engine.save('1');
    const size = storage.getItem('berlin_syndikat_slot_1').length;
    storage.quota = size * 3.5;
    engine.state.logs.push('x'.repeat(50));
    expect(engine.save('2')).toBe(true);
    expect(storage.getItem('berlin_syndikat_slot_1_prev')).toBe(null);
  });

  it('exportiert und importiert als Datei-Text', () => {
    const { engine, store } = makeEngine();
    engine.state.respect = 777; engine.save('1');
    const text = store.exportText('1');
    const s = store.importText(text, '3', () => engine._fresh({}));
    expect(s.respect).toBe(777);
    expect(store.has('3')).toBe(true);
  });

  it('fillDefaults ergänzt nur Fehlendes', () => {
    const t = { a: 1, o: { x: 1 } };
    fillDefaults(t, { a: 2, b: 3, o: { x: 9, y: 4 } });
    expect(t).toEqual({ a: 1, b: 3, o: { x: 1, y: 4 } });
  });
});
