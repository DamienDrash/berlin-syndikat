// Spielstände: Speicherplätze, Autosave mit Rückfallkopie, Migration alter Versionen,
// Export/Import als Datei. Reines localStorage – nichts verlässt den Rechner.

import { t } from '../i18n/index.js';
import { clockMinutes, dayOf, minuteOfDay, offsetFor } from './gameClock.js';

export const SAVE_VERSION = 14;
export const SLOTS = ['auto', '1', '2', '3'];
const PREFIX = 'berlin_syndikat_slot_';
const META_KEY = 'berlin_syndikat_slots';
const LEGACY_KEYS = ['berlin_syndikat_save_v4', 'berlin_syndikat_save_v3'];

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Fehlende Felder aus einem frischen Stand ergänzen (rekursiv nur für Objekte,
// Arrays und vorhandene Werte bleiben unangetastet).
export function fillDefaults(target, defaults) {
  Object.keys(defaults).forEach((k) => {
    if (!(k in target) || target[k] === undefined) {
      target[k] = structuredClone(defaults[k]);
    } else if (isObj(target[k]) && isObj(defaults[k])) {
      fillDefaults(target[k], defaults[k]);
    }
  });
  return target;
}

// Migrationskette. Jede Stufe hebt genau eine Version an.
const MIGRATIONS = {
  // v3 → v4: Straßen-Update (Figur, Aufträge, Aufgaben). Fehlendes kommt aus dem frischen Stand.
  3: (s, fresh) => {
    fillDefaults(s, fresh);
    s.crew.forEach((m) => {
      if (m.task === undefined) m.task = null;
      if (!m.type) m.type = m.uid === 'boss' ? 'boss' : 'normal';
    });
    s.rivals.forEach((r) => { if (r.allied === undefined) r.allied = false; });
    s.version = 4;
    return s;
  },
  // v4 → v5: Haft-Folgen, Beobachtung, Einstellungen pro Spielstand, Tutorial
  4: (s, fresh) => {
    fillDefaults(s, fresh);
    s.crew.forEach((m) => {
      if (m.lastTask === undefined) m.lastTask = null;
      if (m.lastKiez === undefined) m.lastKiez = null;
    });
    // Erfahrene Spielstände brauchen keine Einführung
    if (s.day > 2 || (s.stats && s.stats.missions > 1)) s.tutorial.done = true;
    s.version = 5;
    return s;
  },
  // v5 → v6: eigene Uhr neben dem Wirtschaftstakt. Tag und Uhrzeit bleiben, wie sie zuletzt angezeigt wurden;
  // laufende Fristen (Haft, Verletzungen, Einsätze) zählen weiter in Schritten und dauern gleich lang.
  5: (s) => {
    if (!Number.isFinite(s.hour)) s.hour = 0;
    s.clockOffset = offsetFor(s, s.day, s.hour * 60);
    s.version = 6;
    return s;
  },
  // v6 → v7: Startwert des Wetters, aus dem Stand abgeleitet, damit jedes Laden dasselbe Wetter ergibt
  6: (s) => {
    s.weatherSeed = [...`${s.orgName}|${s.bossName}`].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) >>> 0, 7);
    s.version = 7;
    return s;
  },
  // v7 → v8: Geschichten. Wer schon weiter ist, bekommt alle passenden Anfänge angeboten.
  7: (s, fresh) => {
    s.story = structuredClone(fresh.story);
    s.garage = [];
    s.tutorial = { seen: {}, done: true };   // die Einführung steckt jetzt in Hassans erstem Kapitel
    s.version = 8;
    return s;
  },
  // v8 → v9: Geheimes Berlin, alles noch unentdeckt
  8: (s, fresh) => {
    s.secrets = structuredClone(fresh.secrets);
    s.version = 9;
    return s;
  },
  // v9 → v10: die fünfzehn Geheimnisse der Stadt
  9: (s, fresh) => {
    s.secrets.eggs = structuredClone(fresh.secrets.eggs);
    s.version = 10;
    return s;
  },
  // v10 → v11: das Gedächtnis der Straße (Ereignisse, Taten, Markt)
  10: (s, fresh) => {
    s.street = structuredClone(fresh.street);
    s.version = 11;
    return s;
  },
  // v11 → v12: die fünf großen Coups
  11: (s, fresh) => {
    s.coups = structuredClone(fresh.coups);
    s.version = 12;
    return s;
  },
  // v12 → v13: Crew mit Persönlichkeit, KK Reimann, Endspiel
  12: (s, fresh) => {
    s.crewLife = structuredClone(fresh.crewLife);
    s.hunter = structuredClone(fresh.hunter);
    s.version = 13;
    return s;
  },
  // v13 → v14: gemeinsame Stadt
  13: (s) => {
    s.multi = null;
    s.version = 14;
    return s;
  }
};

export function migrate(state, freshFactory) {
  if (!isObj(state) || typeof state.version !== 'number') throw new Error(t('Kein gültiger Spielstand'));
  if (state.version > SAVE_VERSION) throw new Error(t('Spielstand stammt aus einer neueren Version (v{v})', { v: state.version }));
  let s = state;
  while (s.version < SAVE_VERSION) {
    const step = MIGRATIONS[s.version];
    if (!step) throw new Error(t('Spielstand v{v} kann nicht übernommen werden', { v: s.version }));
    s = step(s, freshFactory());
  }
  // Grundgerüst immer prüfen
  ['crew', 'kieze', 'rivals', 'offers', 'fronts', 'logs'].forEach((k) => {
    if (!Array.isArray(s[k])) throw new Error(t('Spielstand beschädigt ({k})', { k }));
  });
  return s;
}

export class SaveStore {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.currentSlot = 'auto';
    this.lastError = null;
    this._importLegacy();
  }

  _key(slot) { return PREFIX + slot; }

  meta() {
    try { return JSON.parse(this.storage.getItem(META_KEY) || '{}') || {}; } catch { return {}; }
  }

  _writeMeta(meta) {
    try { this.storage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* Meta ist rekonstruierbar */ }
  }

  _describe(state, bytes) {
    const old = state.clockOffset === undefined;   // Altbestand ohne eigene Uhr
    const min = old ? 0 : clockMinutes(state);
    return {
      orgName: state.orgName, bossName: state.bossName, day: old ? state.day : dayOf(min), hour: old ? state.hour : Math.floor(minuteOfDay(min) / 60), tier: state.tier,
      cash: Math.round((state.dirtyCash || 0) + (state.cleanCash || 0)), version: state.version, savedAt: Date.now(), bytes
    };
  }

  // Alte Einzelspeicherstände (v3/v4) in den Autosave-Platz übernehmen
  _importLegacy() {
    try {
      const meta = this.meta();
      if (meta.auto) return;
      for (const key of LEGACY_KEYS) {
        const raw = this.storage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.version !== 'number') continue;
        this.storage.setItem(this._key('auto'), raw);
        meta.auto = { ...this._describe(parsed, raw.length), legacy: true };
        this._writeMeta(meta);
        return;
      }
    } catch { /* Altbestand unlesbar: ignorieren, nicht löschen */ }
  }

  has(slot) { return Boolean(this.storage.getItem(this._key(slot))); }
  hasAny() { return SLOTS.some((s) => this.has(s)); }

  latestSlot() {
    const meta = this.meta();
    return SLOTS.filter((s) => this.has(s)).sort((a, b) => (meta[b]?.savedAt || 0) - (meta[a]?.savedAt || 0))[0] || null;
  }

  // Schreiben mit Prüfung: erst serialisieren, dann alten Stand als Rückfallkopie behalten
  save(state, slot = this.currentSlot) {
    this.lastError = null;
    let raw;
    try {
      raw = JSON.stringify(state);
      JSON.parse(raw);
    } catch (e) {
      this.lastError = t('Spielstand ließ sich nicht serialisieren');
      return false;
    }
    const key = this._key(slot);
    try {
      const prev = this.storage.getItem(key);
      if (prev) this.storage.setItem(key + '_prev', prev);
      this.storage.setItem(key, raw);
    } catch (e) {
      // Speicher voll: Rückfallkopien opfern und erneut versuchen
      SLOTS.forEach((s) => this.storage.removeItem(this._key(s) + '_prev'));
      try { this.storage.setItem(key, raw); } catch {
        this.lastError = t('Browserspeicher voll – Spielstand nicht gesichert');
        return false;
      }
    }
    const meta = this.meta();
    meta[slot] = this._describe(state, raw.length);
    this._writeMeta(meta);
    return true;
  }

  // Lesen mit Migration; bei beschädigtem Stand automatisch die Rückfallkopie
  load(slot, freshFactory) {
    this.lastError = null;
    for (const key of [this._key(slot), this._key(slot) + '_prev']) {
      const raw = this.storage.getItem(key);
      if (!raw) continue;
      try {
        const state = migrate(JSON.parse(raw), freshFactory);
        if (key.endsWith('_prev')) this.lastError = t('Spielstand war beschädigt – letzte Sicherung geladen');
        this.currentSlot = slot;
        return state;
      } catch (e) {
        this.lastError = e.message;
      }
    }
    return null;
  }

  remove(slot) {
    this.storage.removeItem(this._key(slot));
    this.storage.removeItem(this._key(slot) + '_prev');
    const meta = this.meta();
    delete meta[slot];
    this._writeMeta(meta);
  }

  exportText(slot) {
    const raw = this.storage.getItem(this._key(slot));
    if (!raw) return null;
    return JSON.stringify({ game: 'berlin-syndikat', exportedAt: new Date().toISOString(), slot, state: JSON.parse(raw) }, null, 1);
  }

  importText(text, slot, freshFactory) {
    const data = JSON.parse(text);
    const state = migrate(data && data.state ? data.state : data, freshFactory);
    if (!this.save(state, slot)) throw new Error(this.lastError || t('Speichern fehlgeschlagen'));
    return state;
  }
}
