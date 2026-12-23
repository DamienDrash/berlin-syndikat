import { describe, it, expect } from 'vitest';
import { yawForStreet, dominantStreet, snapToTexel, ISO_PITCH } from '../src/engine/iso/isoCamera.js';
import { PALETTE, LUT_SIZE, buildLut, hexRgb } from '../src/engine/iso/palette.js';
import { placeProps, PROP, PROP_STRIDE } from '../src/engine/iso/propPlacement.js';
import { styleFor, randomStyle, HEAD, WEAR, CARRY } from '../src/engine/iso/figureStyle.js';
import { Cutaway, MAX_CUTS } from '../src/engine/iso/cutaway.js';
import { SITES, siteAt } from '../src/engine/iso/landmarkSites.js';
import { W, D, DOOR_Z } from '../src/engine/iso/rooms/shell.js';
import { hinterzimmer } from '../src/engine/iso/rooms/hinterzimmer.js';
import { werkstatt } from '../src/engine/iso/rooms/werkstatt.js';
import { spaeti } from '../src/engine/iso/rooms/spaeti.js';
import { club } from '../src/engine/iso/rooms/club.js';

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

  it('richtet sich nach der prägenden Straße, nicht nach kurzen Stücken oder fernen Straßen', () => {
    const main = [-50, 4, 50, 4];
    expect(dominantStreet([main, [0, 0, 3, 3], [80, -50, 180, 50]], 0, 0)).toEqual([100, 0]);
    expect(dominantStreet([[0, 0, 2, 2]], 0, 0)).toBe(null);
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

  it('setzt an Kais Geländer an Land und an Grünufern Schilf ins Wasser', () => {
    const shore = (green) => ({ a: { x: 10, y: 100 }, b: { x: 100, y: 100 }, nx: 0, nz: 1, len: 90, green });
    const kinds = (out) => Array.from({ length: out.length / PROP_STRIDE }, (_, i) => [out[i * PROP_STRIDE], out[i * PROP_STRIDE + 2]]);
    const kai = kinds(placeProps({ ...args, roads: [], shores: [shore(false)] }));
    expect(kai.length).toBe(30);
    kai.forEach(([kind, z]) => { expect(kind).toBe(PROP.GELAENDER); expect(z).toBeGreaterThan(100); });
    const wiese = kinds(placeProps({ ...args, roads: [], shores: [shore(true)] }));
    expect(wiese.length).toBeGreaterThan(0);
    wiese.forEach(([kind, z]) => { expect(kind).toBe(PROP.SCHILF); expect(z).toBeLessThan(100); });
  });

  it('hält Büsche in der Parkfläche und von Wegen fern', () => {
    const park = [[{ x: 100, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 300 }, { x: 100, y: 300 }]];
    const path = { code: 8, width: 3, bridge: 0, pts: [{ x: 100, y: 200 }, { x: 300, y: 200 }] };
    const out = placeProps({ ...args, roads: [path], parks: [park] });
    let n = 0;
    for (let i = 0; i < out.length; i += PROP_STRIDE) {
      if (out[i] !== PROP.BUSCH) continue;
      n += 1;
      expect(out[i + 1]).toBeGreaterThan(100); expect(out[i + 1]).toBeLessThan(300);
      expect(Math.abs(out[i + 2] - 200)).toBeGreaterThan(1.5);
    }
    expect(n).toBeGreaterThan(10);
  });
});

describe('Figuren', () => {
  it('leitet Outfits aus dem Look ab, eigene Angaben gewinnen', () => {
    expect(styleFor({ skin: '#a', hair: '#a', top: '#b' })).toEqual([HEAD.GLATZE, WEAR.JACKE, CARRY.NICHTS]);
    expect(styleFor({ skin: '#a', hair: '#c', top: '#b', accent: '#d' })).toEqual([HEAD.KURZ, WEAR.STREIFEN, CARRY.NICHTS]);
    expect(styleFor({ style: [HEAD.LANG, WEAR.ROCK, CARRY.TASCHE] })).toEqual([HEAD.LANG, WEAR.ROCK, CARRY.TASCHE]);
  });

  it('würfelt nur bekannte Kennungen', () => {
    for (let i = 0; i <= 100; i++) {
      const [h, w, c] = randomStyle(() => i / 100.001);
      expect(Object.values(HEAD)).toContain(h);
      expect(Object.values(WEAR)).toContain(w);
      expect(Object.values(CARRY)).toContain(c);
    }
  });
});

describe('Hausaufschnitt', () => {
  const dir = { x: 0.58, y: 0.58, z: 0.58 };
  const tiles = (ids) => ({ buildingsAlong: () => ids, collectHigher: (x, z, y, list, hits) => list.forEach((id) => hits.set(id, 20)) });

  it('öffnet ein verdeckendes Haus und schließt es danach wieder', () => {
    const c = new Cutaway(), pos = { x: 0, z: 0 };
    c.update(0.2, tiles([7]), pos, dir, { on: true });
    expect(c.isCut(7)).toBe(true);
    for (let i = 0; i < 60; i++) c.update(0.05, tiles([7]), pos, dir, { on: true });
    expect(c.uniforms.uCutY.value[0]).toBeCloseTo(1.3, 5);
    for (let i = 0; i < 60; i++) c.update(0.05, tiles([]), pos, dir, { on: true });
    expect(c.isCut(7)).toBe(false);
  });

  it('schneidet bei weniger Bewegung sofort und nie mehr Häuser als Plätze', () => {
    const c = new Cutaway();
    c.update(0.2, tiles(Array.from({ length: 30 }, (_, i) => i + 1)), { x: 0, z: 0 }, dir, { on: true, instant: true });
    expect(c.slots.filter((s) => s.id).length).toBe(MAX_CUTS);
    expect(c.uniforms.uCutY.value[0]).toBeCloseTo(1.3, 5);
  });
});

describe('Wahrzeichen', () => {
  it('erkennt sie nur am Ort und mit passender Höhe', () => {
    SITES.forEach((s, i) => expect(siteAt(s.x + 1, s.z - 1, s.h)).toBe(i));
    expect(siteAt(SITES[0].x, SITES[0].z, 20)).toBe(-1);
    expect(siteAt(0, 0, 26)).toBe(-1);
  });
});

describe('Innenräume', () => {
  it.each([['Hinterzimmer', hinterzimmer], ['Werkstatt', werkstatt], ['Späti', spaeti], ['Club', club]])('%s: Eingang frei, Raum begehbar, Lichter im Rahmen', (_, build) => {
    const { solids, lamps } = build();
    expect(lamps.length).toBeLessThanOrEqual(40);
    const R = 0.45, STEP = 0.25;
    const free = (x, z) => Math.abs(x) <= W / 2 - R && Math.abs(z) <= D / 2 - R
      && !solids.some((s) => x > s[0] - R && x < s[2] + R && z > s[1] - R && z < s[3] + R);
    const start = [-W / 2 + 1.4, DOOR_Z];
    expect(free(...start)).toBe(true);
    const seen = new Set(['0,0']), queue = [[0, 0]];
    let far = 0;
    while (queue.length) {
      const [i, j] = queue.pop();
      far = Math.max(far, i * STEP);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
        const n = [i + a, j + b], key = n.join();
        if (seen.has(key) || !free(start[0] + n[0] * STEP, start[1] + n[1] * STEP)) return;
        seen.add(key); queue.push(n);
      });
    }
    expect(far).toBeGreaterThan(8);
  });
});
