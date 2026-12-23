import { describe, it, expect, afterEach } from 'vitest';
import { input, glyph, withKeys } from '../src/engine/inputGlyphs.js';
import { settings } from '../src/engine/settings.js';

describe('Beschriftung der Aktionen', () => {
  const vehicle = settings.values.keys.vehicle;
  afterEach(() => { settings.values.keys.vehicle = vehicle; input.use('keys'); });

  it('zeigt die tatsächlich belegte Taste', () => {
    expect(glyph('vehicle')).toBe('F');
    settings.values.keys.vehicle = ['z'];
    expect(glyph('vehicle')).toBe('Z');
    expect(withKeys('Drück {vehicle} bei {name}')).toBe('Drück Z bei {name}');
  });

  it('wechselt auf Gamepad und Touch', () => {
    input.use('pad', 'Xbox Wireless Controller');
    expect(glyph('interact')).toBe('A');
    input.use('pad', 'DualSense Wireless Controller');
    expect(glyph('vehicle')).toBe('△');
    input.use('touch');
    expect(glyph('vehicle')).toBe('Ein/Aus');
  });
});
