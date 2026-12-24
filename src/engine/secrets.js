import { CAMERAS } from '../data/secrets/cameras.js';
import { STICKER_SPOTS } from '../data/secrets/finds.js';
import { TAPES, tapeSpot } from '../data/secrets/tapes.js';
import { geoToWorld } from '../data/berlinMapGeo.js';

// Geheimes Berlin: was gefunden und zerstört ist und was es bringt. Ohne Grafik, damit es testbar bleibt.
export const freshSecrets = () => ({ cams: {}, tapes: {}, stickers: {} });

export const CAMERA_RANGE = 60;     // Meter, in denen eine heile Kamera mitschreibt
export const CAMERA_MULT = 1.5;     // so viel schneller steigt dort die Fahndung
export const CLEAR_MULT = 0.6;      // Bezirk ohne Kameras: Fahndung steigt dauerhaft langsamer
const REWARD = 3, CLEAR_REWARD = 25;
const FIND_REWARD = { tape: 8, sticker: 5 }, SET_REWARD = { tape: 60, sticker: 80 };
export const STORE = { tape: 'tapes', sticker: 'stickers' };

export const CAMERA_SITES = CAMERAS.map((c) => ({ ...c, kind: 'cam', ...geoToWorld(c.lat, c.lon) }));

export const TAPE_SITES = TAPES.map((x, i) => { const s = tapeSpot(i); return { id: x.id, kind: 'tape', i, ...s, ...geoToWorld(s.lat, s.lon) }; });
export const STICKER_SITES = STICKER_SPOTS.map(([district, lat, lon, near], i) => ({ id: `spatz${i + 1}`, kind: 'sticker', i, district, lat, lon, near, ...geoToWorld(lat, lon) }));
export const FIND_SITES = [...TAPE_SITES, ...STICKER_SITES];

export class SecretBook {
  // where(): { x, z, district } der eigenen Figur, null = nicht auf der Straße
  constructor(engine) { this.engine = engine; this.where = null; }

  get s() { return this.engine.state.secrets; }

  camerasOf(district) { return CAMERA_SITES.filter((c) => c.district === district); }
  brokenIn(district) { return this.camerasOf(district).filter((c) => this.s.cams[c.id]).length; }
  isClear(district) { const all = this.camerasOf(district); return all.length > 0 && this.brokenIn(district) === all.length; }
  get broken() { return CAMERA_SITES.filter((c) => this.s.cams[c.id]).length; }

  // Heile Kamera, die diese Stelle sieht
  watching(x, z) { return CAMERA_SITES.find((c) => !this.s.cams[c.id] && Math.hypot(c.x - x, c.z - z) < CAMERA_RANGE) || null; }

  // Wie schnell die Fahndung am Standort der Figur steigt
  wantedMult() {
    const p = this.where && this.where();
    if (!p) return 1;
    return (this.watching(p.x, p.z) ? CAMERA_MULT : 1) * (this.isClear(p.district) ? CLEAR_MULT : 1);
  }

  has(site) { return Boolean(this.s[STORE[site.kind]][site.id]); }
  found(kind) { return FIND_SITES.filter((x) => x.kind === kind && this.has(x)); }

  // Mixtape oder Aufkleber einstecken
  take(id) {
    const site = FIND_SITES.find((x) => x.id === id);
    if (!site || this.has(site)) return null;
    this.s[STORE[site.kind]][id] = true;
    const n = this.found(site.kind).length, of = FIND_SITES.filter((x) => x.kind === site.kind).length;
    const respect = FIND_REWARD[site.kind] + (n === of ? SET_REWARD[site.kind] : 0);
    this.engine.state.respect += respect;
    return { site, n, of, complete: n === of, respect };
  }

  breakCamera(id) {
    const c = CAMERA_SITES.find((x) => x.id === id);
    if (!c || this.s.cams[id]) return null;
    this.s.cams[id] = true;
    const clear = this.isClear(c.district);
    this.engine.state.respect += REWARD + (clear ? CLEAR_REWARD : 0);
    return { cam: c, clear, broken: this.brokenIn(c.district), of: this.camerasOf(c.district).length, respect: REWARD + (clear ? CLEAR_REWARD : 0) };
  }
}
