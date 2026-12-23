import { describe, it, expect } from 'vitest';
import { yawForStreet, snapToTexel, ISO_PITCH } from '../src/engine/iso/isoCamera.js';
import { PALETTE, LUT_SIZE, buildLut, hexRgb } from '../src/engine/iso/palette.js';
import { placeProps, PROP, PROP_STRIDE } from '../src/engine/iso/propPlacement.js';

describe('Iso-Kamera', () => {
  it('stellt jede Straße 45° zur Blickrichtung und bleibt nahe Norden', () => {
    for (let a = 0; a < 360; a += 7) {
      const dx = Math.sin(a * Math.PI / 180), dz = Math.cos(a * Math.PI / 180);
      const yaw = yawForStreet(dx, dz);
      expect(Math.abs(yaw)).toBeLessThanOrEqual(Math.PI / 4 + 1e-9);
      const along = Math.abs(dx * -Math.sin(yaw) + dz * -Math.cos(yaw));
      expect(along).toBeCloseTo(Math.SQRT1_2, 6);
    }
  });

  it('rastet nur in ganzen Pixeln ein und lässt die Blicktiefe unverändert', () => {
    const c = Math.cos(ISO_PITCH), s = Math.sin(ISO_PITCH);
    const right = { x: 1, y: 0, z: 0 }, up = { x: 0, y: c, z: -s }, fwd = { x: 0, y: -s, z: -c };
    const pos = { x: 12.345, y: 700.1, z: -88.77 };
    const depth = pos.y * fwd.y + pos.z * fwd.z;
    const { ix, iy } = snapToTexel(pos, right, up, 0.13, 0.13);
    expect(pos.x).toBeCloseTo(ix * 0.13, 8);
    expect(pos.y * up.y + pos.z * up.z).toBeCloseTo(iy * 0.13, 8);
    expect(pos.y * fwd.y + pos.z * fwd.z).toBeCloseTo(depth, 8);
  });
});

describe('Palette', () => {
  it('enthält nur Palettentöne und bildet Schwarz und Weiß auf die Enden ab', () => {
    const lut = buildLut();
    expect(lut.length).toBe(LUT_SIZE ** 3 * 4);
    const known = new Set(PALETTE.map((h) => hexRgb(h).join()));
    for (let i = 0; i < lut.length; i += 4) expect(known.has(`${lut[i]},${lut[i + 1]},${lut[i + 2]}`)).toBe(true);
    expect([...lut.slice(0, 3)]).toEqual(hexRgb('#120c0a'));
    expect([...lut.slice(-4, -1)]).toEqual(hexRgb('#fbf1d6'));
  });
});

describe('Straßenrequisiten', () => {
  const roads = [{ code: 3, width: 9, bridge: 0, pts: [{ x: 0, y: 50 }, { x: 200, y: 50 }] }];
  const args = { roads, shops: [], free: () => true, bounds: [0, 0, 500, 500] };

  it('stellt Laternen neben die Fahrbahn und verteilt sie bei jedem Laden gleich', () => {
    const a = placeProps(args);
    expect([...placeProps(args)]).toEqual([...a]);
    let lamps = 0;
    for (let i = 0; i < a.length; i += PROP_STRIDE) {
      expect(Math.abs(a[i + 2] - 50)).toBeGreaterThan(4.5);
      if (a[i] === PROP.LATERNE) lamps += 1;
    }
    expect(lamps).toBeGreaterThanOrEqual(6);
  });

  it('lässt belegte Stellen und fremde Kacheln frei', () => {
    expect(placeProps({ ...args, free: () => false }).length).toBe(0);
    expect(placeProps({ ...args, bounds: [500, 0, 1000, 500] }).length).toBe(0);
  });
});
