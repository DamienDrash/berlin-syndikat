import { Kit } from './propKit.js';
import { S } from './surfaceCodes.js';
import { ISO_PITCH } from './isoCamera.js';

// Eingänge der begehbaren Räume: Auswahl des Ladens, freie Zone davor und das Portal selbst
export const RING = 2;                    // Standplatz vor der Tür (Meter)
const FACING = 0.6;                       // Fassade höchstens gut 50° von der Kamera weggedreht
const CLEAR = 1.9, CLEAR_LEN = 5.5;       // halbe Breite und Tiefe der freien Zone

// Richtung zur Iso-Kamera bei Drehwinkel yaw
export const toCamera = (yaw) => ({ x: Math.sin(yaw) * Math.cos(ISO_PITCH), y: Math.sin(ISO_PITCH), z: Math.cos(yaw) * Math.cos(ISO_PITCH) });

// Nächster Laden, dessen Tür im üblichen Blickwinkel zur Kamera zeigt und nicht vom eigenen Haus verdeckt wird
export function pickEntrance(shops, taken, yawAt, hidden) {
  return shops.filter((s) => !taken.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 25)).sort((a, b) => a.d - b.d).find((s) => {
    const yaw = yawAt(s.x, s.z);
    return Math.cos(s.yaw - yaw) >= FACING && !hidden(s, toCamera(yaw));
  }) || null;
}

// Liegt (x, z) in der freien Zone vor einer Tür? Dort stehen weder Markise noch Auslagen
export function inEntrance(e, x, z) {
  const dx = x - e.x, dz = z - e.z, s = Math.sin(e.yaw), c = Math.cos(e.yaw);
  const out = dx * s + dz * c, along = dx * c - dz * s;
  return Math.abs(along) < CLEAR && out > -0.6 && out < CLEAR_LEN;
}

// Vorgesetztes Portal mit Leuchtschild; je Raum eigene Farbe und eigenes Zeichen
const SIGNS = {
  kiosk: (k) => k.box(0.7, 0.5, 0.06, 0, 3.72, 0.76, '#fbf1d6').box(0.6, 0.1, 0.08, 0, 4.06, 0.77, '#c2352a').box(0.5, 0.05, 0.08, 0, 3.92, 0.77, '#2f1e16').box(0.5, 0.05, 0.08, 0, 3.82, 0.77, '#2f1e16'),
  taxi: (k) => k.box(1.0, 0.26, 0.08, 0, 3.76, 0.76, '#2f1e16').box(0.56, 0.22, 0.08, 0, 4.0, 0.76, '#2f1e16').box(0.3, 0.12, 0.1, 0, 4.2, 0.76, '#c2352a').cyl(0.11, 0.11, 0.1, -0.3, 3.7, 0.78, '#8e887a', S.PLAIN, 8, 'z').cyl(0.11, 0.11, 0.1, 0.3, 3.7, 0.78, '#8e887a', S.PLAIN, 8, 'z'),
  boxkeller: (k) => [-0.35, 0.35].forEach((x) => k.box(0.46, 0.4, 0.08, x, 3.84, 0.76, '#c2352a').box(0.3, 0.14, 0.08, x, 3.7, 0.76, '#fbf1d6').box(0.14, 0.2, 0.1, x * 0.5, 3.9, 0.77, '#8e2a22')),
  restaurant: (k) => k.box(0.08, 0.6, 0.08, -0.3, 3.7, 0.76, '#54301e').box(0.26, 0.2, 0.08, -0.3, 4.12, 0.76, '#54301e').box(0.1, 0.6, 0.08, 0.3, 3.7, 0.76, '#54301e').box(0.16, 0.3, 0.08, 0.33, 4.02, 0.76, '#54301e'),
  kanzlei: (k) => k.box(0.08, 0.62, 0.08, 0, 3.7, 0.76, '#54301e').box(1.0, 0.07, 0.08, 0, 4.24, 0.76, '#54301e').box(0.34, 0.08, 0.08, -0.46, 3.92, 0.76, '#a8661f').box(0.34, 0.08, 0.08, 0.46, 3.92, 0.76, '#a8661f').box(0.4, 0.07, 0.08, 0, 3.68, 0.76, '#54301e'),
  imbiss: (k) => k.box(0.9, 0.2, 0.08, 0, 3.86, 0.76, '#a8562f').box(1.1, 0.12, 0.08, 0, 3.76, 0.75, '#d9922c').box(0.7, 0.06, 0.1, 0, 4.02, 0.77, '#f2bd48'),
  hinterzimmer: (k) => [-0.34, 0.34].forEach((x) => k.box(0.42, 0.6, 0.06, x, 3.72, 0.76, '#2f1e16', S.PLAIN).box(0.18, 0.18, 0.08, x, 3.93, 0.77, x < 0 ? '#c2352a' : '#fbf1d6')),
  spaeti: (k) => k.box(0.22, 0.42, 0.08, -0.3, 3.68, 0.76, '#42592a').box(0.1, 0.24, 0.08, -0.3, 4.1, 0.76, '#42592a').cyl(0.2, 0.15, 0.4, 0.3, 3.72, 0.78, '#c2352a', S.PLAIN, 8),
  club: (k) => k.box(0.12, 0.6, 0.08, 0.1, 3.78, 0.76, '#54335f').box(0.36, 0.14, 0.08, 0.24, 4.26, 0.76, '#54335f').box(0.32, 0.22, 0.08, -0.04, 3.7, 0.76, '#54335f'),
  werkstatt: (k) => k.box(0.18, 0.66, 0.08, 0, 3.66, 0.76, '#3a4f58').box(0.5, 0.18, 0.08, 0, 4.12, 0.76, '#3a4f58').box(0.16, 0.2, 0.08, -0.17, 4.22, 0.76, '#3a4f58').box(0.16, 0.2, 0.08, 0.17, 4.22, 0.76, '#3a4f58')
};

export function entranceKit({ id, color, light = '#ffdf7e' }) {
  const k = new Kit();
  k.box(2.9, 4.5, 0.5, 0, 0, 0.25, '#44291b', S.WOOD).box(2.3, 3.3, 0.12, 0, 0, 0.5, '#120c0a');
  [-1.28, 1.28].forEach((x) => k.box(0.3, 3.4, 0.2, x, 0, 0.56, '#dfc594').box(0.24, 0.5, 0.26, x, 2.35, 0.76, '#ffdf7e', S.GLOW).box(0.32, 0.1, 0.34, x, 2.87, 0.76, '#2f302c'));
  k.box(2.9, 0.24, 0.24, 0, 3.32, 0.58, '#dfc594');
  // Türblatt mit Füllungen, Fenster, Knauf und Trittblech
  k.box(1.9, 3.0, 0.12, 0, 0.12, 0.58, color, S.WOOD);
  [-0.45, 0.45].forEach((x) => k.box(0.62, 0.85, 0.05, x, 0.55, 0.65, '#1f1410').box(0.5, 0.73, 0.06, x, 0.61, 0.66, color).box(0.62, 1.0, 0.06, x, 1.75, 0.65, '#1f1410').box(0.5, 0.88, 0.07, x, 1.81, 0.66, light, S.GLOW));
  k.box(0.14, 0.36, 0.16, 0.78, 1.35, 0.7, '#f2bd48').box(1.7, 0.24, 0.05, 0, 0.16, 0.65, '#a59684', S.METAL);
  // Leuchtschild und schmales Vordach darüber
  k.box(2.7, 1.0, 0.24, 0, 3.52, 0.58, '#1f1410').box(2.5, 0.8, 0.06, 0, 3.62, 0.7, light, S.GLOW);
  SIGNS[id](k);
  k.box(3.1, 0.14, 0.75, 0, 4.5, 0.4, color);
  k.box(2.6, 0.12, 1.1, 0, 0, 1.0, '#c0b29d').box(1.7, 0.04, 0.8, 0, 0.12, 1.1, '#6b2f24', S.WOOD);
  return { geometry: k.geometry(), ring: RING };
}
