// Beschriftung der Eingaben: Taste laut Einstellungen, Gamepad-Knopf oder Touch-Knopf,
// je nachdem, womit zuletzt gespielt wurde.
import { settings, keyLabel } from './settings.js';
import { t } from '../i18n/index.js';

const XBOX = { interact: 'A', handbrake: 'B', attack: 'X', vehicle: 'Y', view: 'LB', radio: 'RB', sprint: 'LT', reload: '▼', mode: '▲', rotLeft: '◀', rotRight: '▶', journal: 'Back', pause: 'Start' };
const PLAYSTATION = { ...XBOX, interact: '✕', handbrake: '○', attack: '□', vehicle: '△', view: 'L1', radio: 'R1', sprint: 'L2', journal: 'Share', pause: 'Options' };
// Beschriftungen der Knöpfe aus touchControls.js
const TOUCH = { interact: 'Aktion', vehicle: 'Ein/Aus', attack: 'Angriff', sprint: 'Rennen', handbrake: 'Handbremse', reload: 'Nachladen', view: 'Ansicht', radio: 'Radio', cancel: 'Abbrechen' };

export const input = {
  mode: 'keys',            // keys | pad | touch
  pad: XBOX,
  listeners: new Set(),
  use(mode, padId = '') {
    const pad = /playstation|dualsense|dualshock|054c/i.test(padId) ? PLAYSTATION : padId ? XBOX : this.pad;
    if (mode === this.mode && pad === this.pad) return;
    this.mode = mode;
    this.pad = pad;
    this.listeners.forEach((fn) => fn());
  }
};

// Kurze Beschriftung für eine Aktion; ohne Entsprechung am Gerät gilt die Taste
export function glyph(action) {
  if (input.mode === 'pad' && input.pad[action]) return input.pad[action];
  if (input.mode === 'touch' && TOUCH[action]) return t(TOUCH[action]);
  return keyLabel((settings.values.keys[action] || [])[0]);
}

// Platzhalter wie {vehicle} oder {interact} in Texten durch die Beschriftung ersetzen
export const withKeys = (text) => String(text).replace(/\{(\w+)\}/g, (m, a) => (a in settings.values.keys ? glyph(a) : m));
