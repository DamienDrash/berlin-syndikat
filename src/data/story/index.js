// Alle Geschichten. Neue Datei schreiben, hier eintragen, fertig; tests/story.test.js prüft den Rest.
import hassan from './hassan.js';
import mehmet from './mehmet.js';
import dragan from './dragan.js';
import kalle from './kalle.js';
import lena from './lena.js';
import ivo from './ivo.js';
import sommerfeld from './sommerfeld.js';
import aziz from './aziz.js';
import overbeck from './overbeck.js';
import VORLEBEN from './vorleben.js';
import { RIVALEN } from './rivalen.js';
import { FINALE, EPILOG } from './finale.js';

export { EPILOG };
export { PLACES } from './places.js';
import { FOLK as LEUTE } from './folk.js';
import { RIVALEN_FOLK } from './rivalenFolk.js';
export const FOLK = [...LEUTE, ...RIVALEN_FOLK];
export const ARCS = [hassan, mehmet, dragan, kalle, lena, ivo, sommerfeld, aziz, overbeck, ...RIVALEN, ...FINALE, ...VORLEBEN];
