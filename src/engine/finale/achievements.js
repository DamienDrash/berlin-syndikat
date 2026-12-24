import { ACHIEVEMENTS } from '../../data/achievements.js';

// Erfolge: geräteweit im lokalen Speicher, ohne Konto. Ohne DOM.
export const ACH_KEY = 'berlin_syndikat_erfolge';

export class Achievements {
  constructor(engine, storage = globalThis.localStorage) {
    this.engine = engine; this.storage = storage; this.wait = 0;
    try { this.got = JSON.parse(storage.getItem(ACH_KEY)) || {}; } catch { this.got = {}; }
    if (typeof this.got !== 'object' || Array.isArray(this.got)) this.got = {};
  }
  has(id) { return Boolean(this.got[id]); }
  get count() { return ACHIEVEMENTS.filter((x) => this.got[x.id]).length; }

  // Liefert neu erreichte Erfolge; ein paar Prüfungen je Aufruf genügen
  check() {
    const e = this.engine, s = e.state, out = [];
    if (!s || !s.crewLife) return out;
    ACHIEVEMENTS.forEach((x) => { if (!this.got[x.id] && x.test(s, e)) { this.got[x.id] = Date.now(); out.push(x); } });
    if (out.length) { try { this.storage.setItem(ACH_KEY, JSON.stringify(this.got)); } catch { /* voller Speicher: Erfolg gilt nur für diese Sitzung */ } }
    return out;
  }
}
