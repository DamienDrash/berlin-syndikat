import { CAMERAS } from '../data/secrets/cameras.js';
import { geoToWorld } from '../data/berlinMapGeo.js';

// Geheimes Berlin: was gefunden und zerstört ist und was es bringt. Ohne Grafik, damit es testbar bleibt.
export const freshSecrets = () => ({ cams: {} });

export const CAMERA_RANGE = 60;     // Meter, in denen eine heile Kamera mitschreibt
export const CAMERA_MULT = 1.5;     // so viel schneller steigt dort die Fahndung
export const CLEAR_MULT = 0.6;      // Bezirk ohne Kameras: Fahndung steigt dauerhaft langsamer
const REWARD = 3, CLEAR_REWARD = 25;

export const CAMERA_SITES = CAMERAS.map((c) => ({ ...c, kind: 'cam', ...geoToWorld(c.lat, c.lon) }));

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

  breakCamera(id) {
    const c = CAMERA_SITES.find((x) => x.id === id);
    if (!c || this.s.cams[id]) return null;
    this.s.cams[id] = true;
    const clear = this.isClear(c.district);
    this.engine.state.respect += REWARD + (clear ? CLEAR_REWARD : 0);
    return { cam: c, clear, broken: this.brokenIn(c.district), of: this.camerasOf(c.district).length, respect: REWARD + (clear ? CLEAR_REWARD : 0) };
  }
}
