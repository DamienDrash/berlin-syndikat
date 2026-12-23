// Kleine Sprache, in der Geschichten geschrieben werden (Anleitung: CONTRIBUTING.md).
// Jeder Text ist ein Paar [Deutsch, Englisch]. Gespräche sind Listen von Zeilen; Antworten tragen ihre
// eigenen Zeilen in sich und laufen danach immer in die gemeinsame Liste zurück. Sackgassen gibt es so nicht.
import { LANG } from '../../i18n/index.js';

export const tx = (pair) => (Array.isArray(pair) ? pair[LANG === 'en' ? 1 : 0] : pair || '');

// const H = says('hassan');  H('Na?', 'Well?')
export const says = (who) => (de, en, extra = {}) => ({ who, t: [de, en], ...extra });
export const ICH = says('ich');
export const ERZ = says(null);                              // Erzählstimme, ohne Porträt

export const opt = (de, en, lines = [], extra = {}) => ({ t: [de, en], lines, ...extra });
export const ask = (...options) => ({ ask: options });
// Mehrere Fragen nacheinander: Gestelltes verschwindet, eine Antwort mit exit: true beendet die Runde
export const hub = (...options) => ({ ask: options, loop: true });
export const when = (cond, lines, other = null) => ({ if: cond, lines, else: other });
export const fx = (effect) => ({ fx: effect });

// Bedingungen
export const flag = (name, is) => (is === undefined ? { flag: name } : { flag: name, is });
export const atLeast = (name, min) => ({ flag: name, min });
export const not = (c) => ({ not: c });
export const any = (...c) => ({ any: c });
export const NACHT = { hours: [21, 5] };
export const TAG = { hours: [7, 20] };
