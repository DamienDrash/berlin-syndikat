// Einstellungen: Grafik, Ton, Steuerung, Barrierefreiheit. Gespeichert im Browser.
import { t } from '../i18n/index.js';

const KEY = 'berlin_syndikat_settings';

export const ACTIONS = [
  { id: 'up', label: t('Vorwärts / Gas') },
  { id: 'down', label: t('Rückwärts / Bremse') },
  { id: 'left', label: t('Links') },
  { id: 'right', label: t('Rechts') },
  { id: 'sprint', label: t('Sprinten / Boost') },
  { id: 'attack', label: t('Angriff (Autoziel)') },
  { id: 'interact', label: t('Ansprechen / Hehler') },
  { id: 'vehicle', label: t('Fahrzeug knacken / aussteigen') },
  { id: 'handbrake', label: t('Handbremse (im Fahrzeug)') },
  { id: 'view', label: t('Fahransicht wechseln (Verfolger / Cockpit / Draufsicht)') },
  { id: 'radio', label: t('Radiosender wechseln') },
  { id: 'reload', label: t('Nachladen') },
  { id: 'cancel', label: t('Auftrag abbrechen') },
  { id: 'rotLeft', label: t('Kamera links drehen') },
  { id: 'rotRight', label: t('Kamera rechts drehen') },
  { id: 'mode', label: t('Straße / Stadt umschalten') },
  { id: 'journal', label: t('Akte öffnen / schließen') },
  { id: 'pause', label: t('Pause-Menü') }
];

export const DEFAULT_KEYS = {
  up: ['w', 'arrowup'],
  down: ['s', 'arrowdown'],
  left: ['a', 'arrowleft'],
  right: ['d', 'arrowright'],
  sprint: ['shift'],
  attack: [' '],
  interact: ['e'],
  vehicle: ['f'],
  handbrake: [' '],
  view: ['v'],
  radio: ['g'],
  reload: ['r'],
  cancel: ['x'],
  rotLeft: ['q'],
  rotRight: ['e'],
  mode: ['tab'],
  journal: ['j'],
  pause: ['escape', 'p']
};

// Grafikstufen: Pixeldichte, Schatten, Sichtweite (Kachelradius), Verkehrsdichte, Nachbearbeitung
export const QUALITY = {
  niedrig: { label: t('Niedrig'), pixelRatio: 0.75, shadows: false, shadowSize: 1024, tileRadius: 1, traffic: 0.45, crowd: 0.5, post: false },
  mittel: { label: t('Mittel'), pixelRatio: 1, shadows: true, shadowSize: 1024, tileRadius: 1, traffic: 0.75, crowd: 0.75, post: true },
  hoch: { label: t('Hoch'), pixelRatio: 1.25, shadows: true, shadowSize: 2048, tileRadius: 2, traffic: 1, crowd: 1, post: true },
  ultra: { label: t('Ultra'), pixelRatio: 2, shadows: true, shadowSize: 4096, tileRadius: 2, traffic: 1.2, crowd: 1.2, post: true }
};

export const DEFAULTS = {
  quality: 'auto',
  volMaster: 0.8,
  volSfx: 0.9,
  volMusic: 0.5,
  volAmbient: 0.6,
  muteInBackground: true,
  keys: DEFAULT_KEYS,
  fontScale: 1,
  colorblind: 'aus',          // aus | protan | deutan | tritan
  reduceMotion: false,
  crt: true,              // Vignette am Bildrand
  driveView: 'verfolger', // verfolger | cockpit | oben
  radio: 1,               // zuletzt gehörter Sender
  pixelSize: 2,           // Größe eines Grafikpixels (1 = aus)
  outlines: true,         // Konturen um Häuser und Figuren
  showFps: false,
  camShake: true,
  hints: true,
  autosave: true,
  countPlays: true        // anonyme Zählung von Spielstarts (Datenschutz-Tab)
};

const clone = (o) => JSON.parse(JSON.stringify(o));

export class Settings {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.listeners = new Set();
    this.values = clone(DEFAULTS);
    try {
      const saved = JSON.parse(storage.getItem(KEY) || 'null');
      if (saved && typeof saved === 'object') {
        Object.keys(DEFAULTS).forEach((k) => { if (k in saved) this.values[k] = saved[k]; });
        this.values.keys = { ...clone(DEFAULT_KEYS), ...(saved.keys || {}) };
      }
    } catch { /* Standardwerte */ }
    this._rebuildKeyIndex();
  }

  get(k) { return this.values[k]; }

  set(k, v) {
    this.values[k] = v;
    if (k === 'keys') this._rebuildKeyIndex();
    this._persist();
    this.listeners.forEach((fn) => fn(k, v));
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  reset() {
    this.values = clone(DEFAULTS);
    this._rebuildKeyIndex();
    this._persist();
    this.listeners.forEach((fn) => fn('*'));
  }

  _persist() {
    try { this.storage.setItem(KEY, JSON.stringify(this.values)); } catch { /* egal */ }
  }

  _rebuildKeyIndex() {
    this.keyIndex = new Map();
    Object.entries(this.values.keys).forEach(([action, keys]) => {
      (keys || []).forEach((k) => {
        if (!this.keyIndex.has(k)) this.keyIndex.set(k, []);
        this.keyIndex.get(k).push(action);
      });
    });
  }

  // Alle Aktionen, die auf eine Taste gelegt sind
  actionsFor(key) { return this.keyIndex.get(key) || []; }

  bind(action, slot, key) {
    const keys = clone(this.values.keys);
    const list = keys[action] ? [...keys[action]] : [];
    list[slot] = key;
    keys[action] = list.filter(Boolean);
    this.set('keys', keys);
  }

  // Automatische Grafikstufe aus Gerät und Bildschirm
  resolvedQuality() {
    const q = this.values.quality;
    if (q !== 'auto' && QUALITY[q]) return { id: q, ...QUALITY[q] };
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 8;
    const dpr = window.devicePixelRatio || 1;
    let id = 'hoch';
    if (cores <= 4 || mem <= 4) id = 'mittel';
    if (cores <= 2 || mem <= 2) id = 'niedrig';
    const base = QUALITY[id];
    return { id, auto: true, ...base, pixelRatio: Math.min(base.pixelRatio, dpr) };
  }
}

export const keyLabel = (k) => ({
  ' ': 'LEERTASTE', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', escape: 'ESC', shift: 'SHIFT', tab: 'TAB', enter: 'ENTER'
}[k] || (k || '–').toUpperCase());

export const settings = new Settings();
