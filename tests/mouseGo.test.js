import { describe, it, expect } from 'vitest';
import { route, gapAhead, dodge } from '../src/engine/mouseGo.js';

const walk = (free, from, path) => { let p = from; path.forEach((q) => { const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) * 4); for (let i = 0; i <= n; i++) expect(free(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n)).toBe(true); p = q; }); return p; };

describe('Rechtsklick: Weg zum Punkt', () => {
  it('freies Feld: gerade hin', () => {
    expect(route(() => true, { x: 0, z: 0 }, { x: 10, z: 0 })).toEqual([{ x: 10, z: 0 }]);
  });
  it('führt um eine Mauer herum, nie hindurch', () => {
    const free = (x, z) => !(x > 4 && x < 6 && z > -12 && z < 8), p = route(free, { x: 0, z: 0 }, { x: 10, z: 0 });
    expect(walk(free, { x: 0, z: 0 }, p)).toEqual({ x: 10, z: 0 });
  });
  it('Klick auf ein Haus endet davor', () => {
    const free = (x) => x < 7, p = route(free, { x: 0, z: 0 }, { x: 12, z: 3 }), end = walk(free, { x: 0, z: 0 }, p);
    expect(end.x).toBe(6);
  });
  it('eingeschlossen oder schon da: kein Weg', () => {
    expect(route((x, z) => Math.hypot(x, z) < 0.5, { x: 0, z: 0 }, { x: 9, z: 9 })).toEqual([]);
    expect(route(() => true, { x: 0, z: 0 }, { x: 0.2, z: 0 })).toEqual([]);
  });
});

describe('Rechtsklick im Wagen: vorausschauend', () => {
  const me = { x: 0, z: 0 };
  it('sieht nur, was vor dem Wagen im Fahrschlauch ist', () => {
    expect(gapAhead([{ x: 0, z: 12 }, { x: 0.5, z: 8 }], me, 0)).toBe(8);
    expect(gapAhead([{ x: 4, z: 8 }, { x: 0, z: -8 }], me, 0)).toBe(26);
    expect(gapAhead([{ x: 9, z: 0 }], me, Math.PI / 2)).toBeCloseTo(9);
  });
});

describe('Ausweichen', () => {
  const at = { x: 0, z: 0 }, alles = () => true;
  it('fährt an einem langsamen Fußgänger vorbei, wenn Platz ist', () => {
    expect(dodge([{ x: 0, z: 8 }], at, 0, 8, alles)).not.toBe(0);
  });
  it('bleibt dahinter, wenn rechts und links Mauern stehen', () => {
    expect(dodge([{ x: 0, z: 8 }], at, 0, 8, (x) => Math.abs(x) < 0.5)).toBe(0);
  });
  it('nimmt die Seite ohne Gegenverkehr', () => {
    expect(dodge([{ x: 0, z: 8 }, { x: 3, z: 12 }, { x: 5, z: 10 }], at, 0, 8, alles)).toBeLessThan(0);
  });
});
