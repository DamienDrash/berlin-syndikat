import { t } from '../../i18n/index.js';
import { tx } from '../../data/story/dsl.js';

// ---------------------------------------------------------------------------
// KK Reimann, LKA: Ab Stufe 2 liest sie mit. Sie merkt sich die letzten Taten und sucht nach einem Muster
// (immer dieselbe Art, derselbe Bezirk oder dieselbe Tageszeit). Wer ein Muster zeigt, dessen Fall wächst schneller;
// Abwechslung lässt ihn einschlafen. Käuflich ist sie nicht.
// Spielstand: s.hunter = { deeds: [{ k, d, h }], fall, muster, told, acts, broken }
// ---------------------------------------------------------------------------
export const freshHunter = () => ({ deeds: [], fall: 0, muster: null, told: 0, acts: 0, broken: 0 });
const KEEP = 8, MIN = 6;
const NEED = { k: 5, d: 5, h: 6 };       // so viele der letzten acht Taten müssen sich gleichen
const KINDS = { raub: ['Überfälle', 'robberies'], gewalt: ['Prügeleien', 'beatings'], deal: ['Übergaben', 'drops'], klau: ['Autodiebstähle', 'car thefts'], fahren: ['Fahrten', 'driving jobs'] };
const HOURS = { nacht: ['nachts', 'at night'], morgen: ['morgens', 'in the morning'], tag: ['tagsüber', 'during the day'], abend: ['abends', 'in the evening'] };
export const bucket = (h) => (h >= 22 || h < 5 ? 'nacht' : h < 11 ? 'morgen' : h < 17 ? 'tag' : 'abend');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Hunter {
  constructor(engine) { this.engine = engine; }
  get s() { return this.engine.state.hunter; }
  get active() { return this.engine.state.tier >= 2; }

  // Welches Merkmal wiederholt sich gerade am stärksten?
  find() {
    const L = this.s.deeds;
    if (L.length < MIN) return null;
    let best = null;
    ['k', 'd', 'h'].forEach((key) => {
      const n = {};
      L.forEach((x) => { if (x[key]) n[x[key]] = (n[x[key]] || 0) + 1; });
      Object.entries(n).forEach(([v, c]) => { if (c >= NEED[key] && (!best || c - NEED[key] > best.over)) best = { key, v, over: c - NEED[key] }; });
    });
    return best && { key: best.key, v: best.v };
  }

  note(kind, districtId) {
    const e = this.engine, s = this.s;
    if (!this.active || !KINDS[kind]) return;
    const deed = { k: kind, d: districtId || null, h: bucket(e.clockHour) }, m = s.muster;
    const fits = Boolean(m && deed[m.key] === m.v);
    s.deeds.push(deed);
    while (s.deeds.length > KEEP) s.deeds.shift();
    s.fall = clamp(s.fall + (fits ? 7 : m ? -2 : 1), 0, 100);
    if (fits) e.addHeat(1.2);
    const now = this.find(), same = now && m && now.key === m.key && now.v === m.v;
    if (now && !same) { s.muster = now; this._say(t('KK Reimann hat ein Muster entdeckt: {x}. Mach etwas anderes.', { x: this.label() }), 'error'); s.told += 1; }
    if (!now && m) { s.muster = null; s.broken += 1; this._say(t('Reimanns Muster passt nicht mehr. Sie fängt von vorn an.'), 'success'); }
    if (s.fall >= 100) this._strike();
  }

  // Sie schlägt nicht zu, sie sieht zu: drei Tage Observation
  _strike() {
    const e = this.engine;
    this.s.fall = 45; this.s.acts += 1;
    e.state.watchUntil = Math.max(e.state.watchUntil, e.now + 72);
    e.addHeat(6);
    this._say(t('Observation! Reimanns Leute stehen in einem Lieferwagen vor deiner Tür. Drei Runden lang fällt alles auf.'), 'error');
  }

  _say(msg, kind) { this.engine.log(msg); if (this.engine.cb.onToast) this.engine.cb.onToast(msg, kind); }

  round() { if (this.active) this.s.fall = clamp(this.s.fall - (this.s.muster ? 0.2 : 0.8), 0, 100); }
  ease(v) { this.s.fall = clamp(this.s.fall + v, 0, 100); }

  label() {
    const m = this.s.muster;
    if (!m) return '';
    if (m.key === 'k') return t('immer wieder {x}', { x: tx(KINDS[m.v]) });
    if (m.key === 'h') return t('fast alles {x}', { x: tx(HOURS[m.v]) });
    return t('fast alles in {x}', { x: this.engine.state.districts.find((d) => d.id === m.v)?.name || m.v });
  }
}
