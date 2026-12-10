import { describe, it, expect } from 'vitest';
import { Settings, DEFAULT_KEYS } from '../src/engine/settings.js';
import { MemStorage } from './helpers.js';

describe('Einstellungen', () => {
  it('belegt Tasten um und speichert dauerhaft', () => {
    const st = new MemStorage();
    const s = new Settings(st);
    expect(s.actionsFor('w')).toContain('up');
    s.bind('up', 0, 'i');
    expect(s.actionsFor('i')).toContain('up');
    expect(s.actionsFor('w')).not.toContain('up');
    const again = new Settings(st);
    expect(again.actionsFor('i')).toContain('up');
    again.reset();
    expect(again.values.keys).toEqual(DEFAULT_KEYS);
  });

  it('verträgt kaputte gespeicherte Werte', () => {
    const st = new MemStorage();
    st.setItem('berlin_syndikat_settings', '{nicht json');
    const s = new Settings(st);
    expect(s.values.volMaster).toBeGreaterThan(0);
  });
});
