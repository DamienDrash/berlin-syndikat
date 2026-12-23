// Spielzeit. Zwei Größen, eine Quelle:
//   Schritt  Takt der Wirtschaft, 1,6 s bei 1×. state.hour zählt Schritte (0–23), state.day die Runden.
//   Uhr      die sichtbare Tageszeit. Ein Schritt sind 2 Spielminuten, ein Tag dauert also 19,2 Minuten.
// Eine Runde (24 Schritte, 48 Spielminuten) endet mit der Abrechnung: Löhne, Unterhalt, Beamte.
// Die Uhr wird immer aus den Schritten berechnet und kann deshalb nicht von der Wirtschaft weglaufen.
import { t } from '../i18n/index.js';

export const STEP_SECONDS = 1.6;
export const STEPS_PER_ROUND = 24;
export const MIN_PER_STEP = 2;
export const DAY_MIN = 24 * 60;
export const DAY_SECONDS = (DAY_MIN / MIN_PER_STEP) * STEP_SECONDS;

export const stepsOf = (s) => (s.day - 1) * STEPS_PER_ROUND + s.hour;

// Versatz, mit dem ein Spielstand gerade Tag `day`, Minute `min` anzeigt
export const offsetFor = (s, day, min) => (day - 1) * DAY_MIN + min - stepsOf(s) * MIN_PER_STEP;

// Minuten seit Tag 1, 00:00 Uhr. frac: angefangener Schritt (0–1); step: anderer Zeitpunkt als jetzt
export const clockMinutes = (s, frac = 0, step = stepsOf(s)) => (step + frac) * MIN_PER_STEP + (s.clockOffset || 0);

export const dayOf = (min) => Math.floor(min / DAY_MIN) + 1;
export const minuteOfDay = (min) => ((min % DAY_MIN) + DAY_MIN) % DAY_MIN;

export function timeText(min) {
  const m = Math.floor(minuteOfDay(min));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// Dauer in Schritten als Spielzeit: „48 min“, „2 h“, „2 h 24 min“
export function spanText(steps) {
  const m = Math.max(0, Math.round(steps * MIN_PER_STEP));
  const h = Math.floor(m / 60);
  const txt = !h ? t('{m} min', { m }) : m % 60 ? t('{h} h {m} min', { h, m: m % 60 }) : t('{h} h', { h });
  return txt.replace(/ /g, '\u00a0');   // nicht mitten in der Dauer umbrechen
}
