import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/engine/gameState.js';
import { CAMERA_SITES, CAMERA_MULT, CLEAR_MULT, FIND_SITES, STICKER_SITES, TAPE_SITES } from '../src/engine/secrets.js';
import { TAPES } from '../src/data/secrets/tapes.js';
import { PICTURE, PIC_H, PIC_W, SPATZ, stickerPixels } from '../src/data/secrets/spatz.js';
import { migrate, SAVE_VERSION } from '../src/engine/saveStore.js';
import { CAT_SPOTS, CODE, DOENER, EGGS, WHEN, bearIndex, catSpot } from '../src/data/secrets/eggs.js';
import { EGG_CAST, LETTERS, LINES, STANDS, standLines } from '../src/data/secrets/eggTexts.js';
import { WEATHER } from '../src/engine/weather.js';
import { Talk } from '../src/engine/talk.js';
import { PLACES } from '../src/data/story/places.js';
import { PERKS } from '../src/data/story/perks.js';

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

describe('Geheimes Berlin: fünfzehn Geheimnisse', () => {
  const HOURS = Array.from({ length: 48 }, (_, i) => i / 2), KINDS = Object.keys(WEATHER);
  const noRepeat = (list) => new Set(list).size === list.length;

  it('jedes hat Namen, Gerücht und Nachsatz in beiden Sprachen und kann eintreten', () => {
    expect(EGGS).toHaveLength(15);
    expect(noRepeat(EGGS.map((x) => x.id))).toBe(true);
    EGGS.forEach((x) => {
      [x.name, x.rumor, x.after].forEach((p) => { expect(p, x.id).toHaveLength(2); expect(p[0] && p[1], x.id).toBeTruthy(); });
      const some = Array.from({ length: 24 }, (_, d) => d + 1).some((day) => HOURS.some((hour) => KINDS.some((weather) => WHEN[x.id]({ hour, day, weather }))));
      expect(some, x.id).toBe(true);
    });
  });

  it('eine Bude je Bezirk, die Katze ist an jedem Platz einmal zu finden', () => {
    const e = fresh();
    expect(DOENER.map((d) => d.district).sort()).toEqual(e.state.districts.map((d) => d.id).sort());
    expect(STANDS).toHaveLength(12);
    const spots = new Set(HOURS.flatMap((hour) => KINDS.map((weather) => catSpot({ hour, weather }))));
    expect(spots.size).toBe(CAT_SPOTS.length);
  });

  it('der Bär wiederholt keinen Ort, bis alle dran waren', () => {
    [79, 58, 30].forEach((n) => expect(noRepeat(Array.from({ length: n }, (_, d) => bearIndex(d + 1, 4294967295, n))), String(n)).toBe(true));
    const e = fresh();
    expect(e.secrets.bearPlace()).toBeNull();
    e.story.attach({ PLACES, ARCS: [], FOLK: [] });
    expect(e.secrets.bearPlace().name).toHaveLength(2);
    expect(e.secrets.rumorVars(0)).toMatchObject({ moon: 4, veggie: 6 });
  });

  it('die Zahlen ergeben den Straßennamen', () => {
    expect(CODE.map((n) => String.fromCharCode(64 + n)).join('')).toBe('KRANZALLEE');
  });

  // Alle Gespräche in allen Zweigen: enden immer, kurze Sprechblasen, nur bekannte Figuren und Wirkungen
  it('jedes Gespräch endet in jedem Zweig', () => {
    const talks = { ...LINES, ...Object.fromEntries(LETTERS.map((l, i) => [`brief${i}`, l])), ...Object.fromEntries(STANDS.flatMap((_, i) => [[`bude${i}`, standLines(i, false, false)], [`satt${i}`, standLines(i, true, true)]])) };
    const finished = new Set();
    Object.entries(talks).forEach(([id, lines]) => {
      const run = (path) => {
        const seen = [];
        const talk = new Talk(lines, { test: () => path.length % 2 === 0, canPay: () => true, apply: (f) => { if (f.finish) { finished.add(f.finish[0]); expect(f.finish[1].perk ? PERKS[f.finish[1].perk] : true, id).toBeTruthy(); } } });
        let i = 0, guard = 0;
        while (!talk.done) {
          expect(guard++, id).toBeLessThan(80);
          if (talk.cur.ask) { talk.cur.ask.forEach((o) => expect(o.t[0] && o.t[1], id).toBeTruthy()); seen.push(talk.cur.ask.length); talk.choose(Math.min(path[i++] ?? talk.cur.ask.length - 1, talk.cur.ask.length - 1)); continue; }
          const c = talk.cur;
          expect(c.t[0] && c.t[1], id).toBeTruthy();
          if (c.who && c.who !== 'ich') expect(EGG_CAST[c.who], `${id}: ${c.who}`).toBeTruthy();
          expect(c.t[0].split(/[.!?…]+[“"]?(?=\s|$)/).filter((x) => x.trim()).length, `${id}: ${c.t[0]}`).toBeLessThanOrEqual(4);
          talk.next();
        }
        return seen;
      };
      run([]);
      [0, 1, 2, 3].forEach((a) => { run([a]); run([a, 0, 0, 0, 0]); });
    });
    // Katze und Bär lüften sich ohne Gespräch
    expect([...finished].sort()).toEqual(EGGS.map((x) => x.id).filter((x) => !['katze', 'baer'].includes(x)).sort());
  });

  it('ein Geheimnis zählt genau einmal, die Vorteile wirken', () => {
    const e = fresh(), hp = e.maxHp(), foot = e.footMult(), r = e.state.respect;
    expect(e.secrets.finishEgg('doener', { perk: 'zwoelf_meinungen', respect: 30 })).toBe(true);
    expect(e.secrets.finishEgg('doener', { perk: 'zwoelf_meinungen', respect: 30 })).toBe(false);
    expect([e.maxHp() - hp, e.state.respect - r, e.secrets.eggsDone]).toEqual([25, 30, 1]);
    expect(e.footMult()).toBeGreaterThan(foot);
    expect(e.mods().freeTaxi).toBe(false);
    e.secrets.finishEgg('zug', { perk: 'alte_fahrkarte' });
    expect(e.mods().freeTaxi).toBe(true);
  });

  it('ein Stand der Version 9 behält Kameras und Bänder und bekommt die Geheimnisse dazu', () => {
    const s = JSON.parse(JSON.stringify(fresh().state));
    s.version = 9; delete s.secrets.eggs; s.secrets.tapes.tape3 = true; s.secrets.cams.x = true;
    const m = migrate(s, () => fresh().createInitialState?.() ?? fresh().state);
    expect(m).toMatchObject({ version: SAVE_VERSION, secrets: { tapes: { tape3: true }, cams: { x: true }, eggs: {} } });
  });
});
