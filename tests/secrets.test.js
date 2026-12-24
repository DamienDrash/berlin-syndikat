import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/engine/gameState.js';
import { CAMERA_SITES, CAMERA_MULT, CLEAR_MULT } from '../src/engine/secrets.js';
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
    expect(m).toMatchObject({ version: SAVE_VERSION, dirtyCash: 4321, respect: 77, secrets: { cams: {} } });
  });
});
