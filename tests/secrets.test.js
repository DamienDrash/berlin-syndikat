import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/engine/gameState.js';
import { CAMERA_SITES, CAMERA_MULT, CLEAR_MULT, FIND_SITES, STICKER_SITES, TAPE_SITES } from '../src/engine/secrets.js';
import { TAPES } from '../src/data/secrets/tapes.js';
import { PICTURE, PIC_H, PIC_W, SPATZ, stickerPixels } from '../src/data/secrets/spatz.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';

const fresh = () => new GameEngine({});

describe('Geheimes Berlin: Überwachungskameras', () => {
  it('sechzig Stück, fünf je Bezirk, keine zwei am selben Ort', () => {
    const e = fresh();
    expect(CAMERA_SITES).toHaveLength(60);
    e.state.districts.forEach((d) => expect(e.secrets.camerasOf(d.id), d.id).toHaveLength(5));
    CAMERA_SITES.forEach((a, i) => CAMERA_SITES.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.name} / ${b.name}`).toBeGreaterThan(150)));
  });

  it('in der Nähe steigt die Fahndung schneller, zerstört nicht mehr', () => {
    const e = fresh(), c = CAMERA_SITES[0];
    e.secrets.where = () => ({ x: c.x + 10, z: c.z, district: c.district });
    expect(e.secrets.wantedMult()).toBe(CAMERA_MULT);
    e.addWanted(1);
    expect(e.state.wanted).toBeCloseTo(CAMERA_MULT);
    expect(e.secrets.breakCamera(c.id).clear).toBe(false);
    expect(e.secrets.breakCamera(c.id)).toBeNull();
    expect(e.secrets.wantedMult()).toBe(1);
  });

  it('ein blinder Bezirk bleibt ein Vorteil, auch nach dem Speichern', () => {
    const e = fresh(), d = CAMERA_SITES[0].district, all = e.secrets.camerasOf(d);
    const last = all.map((c) => e.secrets.breakCamera(c.id)).at(-1);
    expect(last.clear).toBe(true);
    e.state = JSON.parse(JSON.stringify(e.state));
    e.secrets.where = () => ({ x: 99999, z: 99999, district: d });
    expect(e.secrets.wantedMult()).toBe(CLEAR_MULT);
    e.secrets.where = () => ({ x: 99999, z: 99999, district: CAMERA_SITES.at(-1).district });
    expect(e.secrets.wantedMult()).toBe(1);
  });

  it('ein Stand der Version 7 startet ohne Verlust', () => {
    const e = fresh(), s = JSON.parse(JSON.stringify(e.state));
    ['story', 'garage', 'secrets', 'tutorial'].forEach((k) => delete s[k]);
    Object.assign(s, { version: 7, dirtyCash: 4321, respect: 77 });
    const m = migrate(s, () => fresh().state);
    expect(m).toMatchObject({ version: SAVE_VERSION, dirtyCash: 4321, respect: 77, secrets: { cams: {}, tapes: {}, stickers: {} } });
  });
});

describe('Geheimes Berlin: Sammelreihen', () => {
  it('zwölf Mixtapes, eins je Bezirk, und 24 Aufkleber mit je zwei Bezirksfunden', () => {
    const e = fresh();
    expect(TAPE_SITES).toHaveLength(12);
    expect(STICKER_SITES).toHaveLength(24);
    expect(SPATZ).toHaveLength(24);
    e.state.districts.forEach((d) => {
      expect(TAPE_SITES.filter((x) => x.district === d.id), d.id).toHaveLength(1);
      expect(STICKER_SITES.filter((x) => x.district === d.id), d.id).toHaveLength(2);
    });
    const all = [...FIND_SITES, ...CAMERA_SITES];
    FIND_SITES.forEach((a) => all.forEach((b) => a !== b && expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} ${b.id}`).toBeGreaterThan(200)));
  });

  it('jedes Band ist ein eigenes, spielbares Stück', () => {
    TAPES.forEach((x) => {
      ['kick', 'snare', 'hat'].forEach((r) => expect(x[r], `${x.name} ${r}`).toMatch(/^[xo.]{16}$/));
      ['bass', 'lead'].forEach((r) => expect(x[r], `${x.name} ${r}`).toMatch(/^[0-3.]{16}$/));
      expect(x.prog).toHaveLength(4);
      expect(x.note.every((n) => n.length > 10)).toBe(true);
    });
    expect(new Set(TAPES.map((x) => x.kick + x.bass + x.lead + x.bpm)).size).toBe(12);
  });

  it('die Aufkleber ergeben zusammen genau das Bild', () => {
    expect(PICTURE).toHaveLength(PIC_H);
    PICTURE.forEach((row) => expect(row).toHaveLength(PIC_W));
    PICTURE.flat().forEach((c) => expect(c).toMatch(/^#[0-9a-f]{6}$/));
    STICKER_SITES.forEach((x) => expect(new Set(stickerPixels(x.i).flat()).size, x.id).toBeGreaterThan(1));
  });

  it('jeder Fund zählt einmal, die volle Reihe bringt mehr', () => {
    const e = fresh(), before = e.state.respect;
    const res = TAPE_SITES.map((x) => e.secrets.take(x.id));
    expect(res.slice(0, 11).every((r) => !r.complete)).toBe(true);
    expect(res[11]).toMatchObject({ complete: true, n: 12, of: 12 });
    expect(res[11].respect).toBeGreaterThan(res[0].respect);
    expect(e.secrets.take(TAPE_SITES[0].id)).toBeNull();
    expect(e.state.respect - before).toBe(res.reduce((s, r) => s + r.respect, 0));
  });
});
