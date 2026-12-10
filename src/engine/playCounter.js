// Anonyme Zählung von Spielstarts über GoatCounter (ohne Cookies, ohne Fingerprinting).
// Gezählt wird höchstens einmal pro Seitenaufruf, nur im fertigen Build, nicht bei
// „Do Not Track“ und nicht, wenn der Schalter in Einstellungen → Datenschutz aus ist.
import { COUNTER_ENDPOINT } from '../config.js';
import { settings } from './settings.js';

let counted = false;

export function countPlay() {
  if (counted || !COUNTER_ENDPOINT || !import.meta.env.PROD) return false;
  if (!settings.get('countPlays')) return false;
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) return false;
  counted = true;
  let ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch { /* ohne Herkunft */ }
  const q = new URLSearchParams({
    p: 'spielstart',
    t: 'Spielstart',
    e: 'true',
    r: ref,
    s: `${screen.width},${screen.height},${Math.round(devicePixelRatio || 1)}`,
    b: '0',
    rnd: Math.random().toString(36).slice(2, 8)
  });
  fetch(`${COUNTER_ENDPOINT}?${q}`, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true })
    .catch(() => { /* Zählung ist unwichtig */ });
  return true;
}
