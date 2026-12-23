// Wetter: folgt nur aus Startwert und Spieluhr (Minuten seit Tag 1, 00:00), nie aus Zufall zur Laufzeit.
// Jeder Tag hat eine Wetterlage, die in acht Abschnitte zu 3 Stunden zerfällt (rund 2,4 Minuten Echtzeit bei 1×).
// Niederschlag kündigt sich immer durch Wolken an. Nässe und Schneedecke bauen sich nach und nach auf und ab.
import { DAY_MIN } from './gameClock.js';

export const SLOT_MIN = 180;
const BLEND_MIN = 50;              // Dauer eines Wechsels in Spielminuten
const SPIN_UP = 10 * 60;           // so weit zurück wird nach einem Zeitsprung nachgerechnet
const SLOTS = DAY_MIN / SLOT_MIN;

export const WEATHER = {
  klar: { cloud: 0.12, rain: 0, snow: 0, fog: 0, wind: 0.25, storm: 0 },
  bewoelkt: { cloud: 0.72, rain: 0, snow: 0, fog: 0, wind: 0.45, storm: 0 },
  regen: { cloud: 0.92, rain: 0.62, snow: 0, fog: 0.08, wind: 0.5, storm: 0 },
  gewitter: { cloud: 1, rain: 1, snow: 0, fog: 0.12, wind: 1, storm: 1 },
  nebel: { cloud: 0.6, rain: 0, snow: 0, fog: 1, wind: 0.05, storm: 0 },
  schnee: { cloud: 0.85, rain: 0, snow: 1, fog: 0.1, wind: 0.3, storm: 0 }
};
const FIELDS = Object.keys(WEATHER.klar);

const k = 'klar', b = 'bewoelkt', r = 'regen', g = 'gewitter', n = 'nebel', s = 'schnee';
// Abschnitte ab 0, 3, 6 … Uhr. Jede Lage beginnt und endet trocken, damit Tage aneinanderpassen.
export const DAYS = {
  heiter: [k, k, k, k, b, k, k, k],
  wechselhaft: [b, k, k, b, k, b, r, b],
  regentag: [b, r, r, b, r, r, b, b],
  gewittertag: [k, k, k, b, b, g, r, b],
  nebeltag: [b, n, n, b, k, k, b, b],
  schneetag: [b, s, s, b, b, s, s, b]
};
const ODDS = [['heiter', 0.25], ['wechselhaft', 0.25], ['regentag', 0.15], ['gewittertag', 0.13], ['nebeltag', 0.1], ['schneetag', 0.12]];

function rnd(seed, i, salt) {
  let h = Math.imul(seed ^ 0x9e3779b9, 1597334673) ^ Math.imul(i + 1, 3812015801) ^ Math.imul(salt + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// plan: { Tag: Tagesart }, von einer Geschichte bestelltes Wetter (story.arrangeWeather)
// Der erste Tag ist wechselhaft: Man startet bei klarem Himmel und erlebt bald den ersten Regen
export function dayPlan(day, seed, plan) {
  if (plan && plan[day]) return plan[day];
  if (day <= 1) return 'wechselhaft';
  let x = rnd(seed, day, 1);
  for (const [id, p] of ODDS) { if (x < p) return id; x -= p; }
  return 'heiter';
}

const slotKind = (i, seed, plan) => {
  const j = Math.max(0, i);
  return DAYS[dayPlan(Math.floor(j / SLOTS) + 1, seed, plan)][j % SLOTS];
};
// Beginn eines Abschnitts, um bis zu 35 Minuten verschoben
const slotStart = (i, seed) => i * SLOT_MIN + (rnd(seed, i, 2) - 0.5) * 70;

const smooth = (x) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };

// Wetter ohne Vorgeschichte: Art und Stärken zu einer Uhrzeit
export function weatherAt(min, seed, out = {}, plan = null) {
  let i = Math.floor(min / SLOT_MIN);
  if (min < slotStart(i, seed)) i -= 1;
  else if (min >= slotStart(i + 1, seed)) i += 1;
  const from = slotKind(i - 1, seed, plan), to = slotKind(i, seed, plan);
  const x = (min - slotStart(i, seed)) / BLEND_MIN;
  const a = WEATHER[from], z = WEATHER[to];
  FIELDS.forEach((f) => {
    // Wolken ziehen zuerst auf und zuletzt ab, Niederschlag setzt danach ein und hört vorher auf
    let q = x;
    if (f === 'rain' || f === 'snow' || f === 'storm') q = z[f] > a[f] ? x * 2 - 1 : x * 2;
    else if (f === 'cloud') q = z.cloud > a.cloud ? x * 1.6 : x * 1.6 - 0.6;
    out[f] = a[f] + (z[f] - a[f]) * smooth(q);
  });
  // Der Name wechselt, wenn der Niederschlag sichtbar einsetzt oder aufgehört hat
  const wetter = a.rain + a.snow < z.rain + z.snow;
  out.kind = x < (wetter ? 0.7 : 0.4) ? from : to;
  return out;
}

export class Weather {
  constructor(seed = 1) {
    this.reset(seed);
  }

  reset(seed) {
    this.seed = seed >>> 0;
    this.min = null;
    this.forced = null;
    this.plan = null;
    this.wet = 0;          // Nässe am Boden 0–1
    this.cover = 0;        // Schneedecke 0–1
    weatherAt(0, this.seed, this);
  }

  // Zur Uhrzeit vorrücken. Rechnet in ganzen Minuten, damit das Ergebnis nicht von der Bildrate abhängt.
  update(min) {
    if (this.forced) { Object.assign(this, WEATHER[this.forced], { kind: this.forced }); return this; }
    const goal = Math.floor(min);
    if (this.min === null || goal < this.min || goal - this.min > SPIN_UP) {
      this.wet = 0; this.cover = 0;
      this.min = goal - SPIN_UP;
    }
    while (this.min < goal) {
      this.min += 1;
      this._ground(weatherAt(this.min, this.seed, this, this.plan));
    }
    return weatherAt(min, this.seed, this, this.plan);
  }

  _ground(w) {
    const melt = w.snow > 0.05 ? 0 : 1 / 260 + w.rain / 40;
    this.cover = Math.max(0, Math.min(1, this.cover + (w.snow > 0.05 ? w.snow / 70 : -melt)));
    const thaw = this.cover > 0 ? melt * 3 : 0;
    this.wet = Math.max(0, Math.min(1, this.wet + (w.rain > 0.05 ? w.rain / 25 : thaw - 1 / 110)));
  }

  // Vorschau und Messung: festes Wetter mit voll ausgeprägtem Boden (null = wieder nach Uhr)
  force(kind) {
    this.forced = kind;
    this.min = null;
    if (kind) { this.wet = { regen: 0.8, gewitter: 1 }[kind] || 0; this.cover = kind === 'schnee' ? 1 : 0; }
  }
}

// ------------------------------------------------------------------ Auswirkungen, 1 = wie bei trockener Straße
// Seitenhaftung: Regen höchstens −30 %, geschlossene Schneedecke −45 %
export const gripOf = (w) => 1 - Math.max(0.3 * w.wet, 0.45 * w.cover);
// Bremskraft und Antritt: Bremsweg bei Nässe rund ein Drittel länger, bei Schnee rund zwei Drittel
export const brakeOf = (w) => 1 - Math.max(0.25 * w.wet, 0.4 * w.cover);
export const accelOf = (w) => 1 - Math.max(0.08 * w.wet, 0.22 * w.cover);
// Tempo des Verkehrs
export const trafficOf = (w) => 1 - Math.max(0.15 * w.wet, 0.3 * w.cover, 0.2 * w.fog);
// Anteil der Passanten, die draußen bleiben
export const crowdOf = (w) => 1 - Math.min(0.7, 0.62 * w.rain + 0.3 * w.snow + 0.15 * w.fog);
// Sichtweite der Polizei; einfacher Regen ändert nichts, Starkregen und Nebel schon
export const sightOf = (w) => 1 - Math.min(0.5, 0.45 * w.fog + 0.6 * Math.max(0, w.rain - 0.62) + 0.15 * w.snow);
