import { Kit, PARTS } from '../iso/propKit.js';
import { S } from '../iso/surfaceCodes.js';

// Modelle der Geheimnisse. Vorne = +z, Boden = y 0, Maße in Metern (wichtige Dinge leicht übergroß).
const IRON = '#3b3a34', PAPER = '#fbf1d6';

// Dönerbude: Anhänger mit Klappe, Markise und Spieß
export function standKit(i) {
  const k = new Kit(), body = ['#c2352a', '#f2bd48', '#5e958c', '#e6d6b2', '#875180', '#d9922c', '#3a659a', '#8e887a', '#c98a9c', '#fbf1d6', '#567033', '#b95a40'][i % 12], alt = i % 2 ? PAPER : '#f2bd48';
  k.box(4.6, 0.5, 2.3, 0, 0.35, 0, '#5c5a50', S.METAL).box(4.6, 1.0, 0.12, 0, 0.85, 1.1, body, S.METAL).box(4.6, 2.3, 0.12, 0, 0.85, -1.1, body, S.METAL);
  [-2.24, 2.24].forEach((x) => k.box(0.12, 2.3, 2.3, x, 0.85, 0, body, S.METAL));
  k.box(4.8, 0.16, 2.5, 0, 3.15, 0, '#e6e0d0', S.METAL).box(4.4, 0.12, 0.5, 0, 1.85, 1.3, '#b0a58e', S.METAL).box(4.2, 0.1, 2.0, 0, 0.85, 0, '#7d6c52');
  for (let s = 0; s < 8; s++) k.box(0.58, 0.08, 1.3, -2.03 + s * 0.58, 2.95, 1.75, s % 2 ? alt : body, S.PLAIN, 0, 0.3);
  k.box(3.0, 0.7, 0.14, 0, 3.32, 1.0, '#26221f').box(2.7, 0.44, 0.06, 0, 3.45, 1.08, '#ffdf7e', S.GLOW);
  // Spieß mit glühendem Grill dahinter
  k.box(0.9, 1.1, 0.12, 1.35, 1.9, -0.55, '#ff8a3a', S.GLOW).cyl(0.34, 0.2, 0.95, 1.35, 1.95, -0.15, '#9a5a34', S.PLAIN, 9).cyl(0.36, 0.36, 0.1, 1.35, 2.35, -0.15, '#b9713f', S.PLAIN, 9).cyl(0.04, 0.04, 1.4, 1.35, 1.8, -0.15, '#d8d4ca', S.METAL, 5);
  [['#7f9244', -1.7], ['#c2352a', -1.2], ['#875180', -0.7], ['#fbf1d6', -0.2]].forEach(([c, x]) => k.box(0.42, 0.14, 0.34, x, 1.97, 1.3, '#d8d4ca', S.METAL).box(0.34, 0.1, 0.26, x, 2.05, 1.3, c, S.LEAF));
  [-1.4, 1.4].forEach((x) => k.cyl(0.42, 0.42, 0.24, x, -0.02, 1.0, '#26221f', S.PLAIN, 10, 'z'));
  // Stehtisch
  return k.cyl(0.55, 0.55, 0.08, 3.4, 1.25, 1.9, '#e6e0d0', S.PLAIN, 10).cyl(0.06, 0.06, 1.25, 3.4, 0, 1.9, IRON, S.METAL, 6).cyl(0.32, 0.36, 0.08, 3.4, 0, 1.9, IRON, S.METAL, 8);
}

export function catKit(sit = true) {
  const k = new Kit(), fur = '#d9822c', dark = '#a85a1f', cream = '#fbf1d6';
  if (sit) k.box(0.62, 0.7, 0.66, 0, 0, -0.05, fur).box(0.36, 0.5, 0.08, 0, 0.08, 0.3, cream).box(0.16, 0.16, 0.3, -0.18, 0, 0.36, cream).box(0.16, 0.16, 0.3, 0.18, 0, 0.36, cream).box(0.64, 0.1, 0.68, 0, 0.32, -0.06, dark).box(0.2, 0.2, 0.7, 0.42, 0, -0.1, dark, S.PLAIN, 0.4);
  else k.box(0.62, 0.42, 1.05, 0, 0, -0.1, fur).box(0.64, 0.1, 0.16, 0, 0.34, -0.3, dark).box(0.64, 0.1, 0.16, 0, 0.34, 0, dark).box(0.18, 0.18, 0.8, 0.4, 0, -0.2, dark, S.PLAIN, -0.3);
  const y = sit ? 0.68 : 0.22, z = sit ? 0.12 : 0.56;
  k.box(0.62, 0.52, 0.52, 0, y, z, fur).box(0.3, 0.2, 0.08, 0, y + 0.05, z + 0.28, cream).box(0.1, 0.08, 0.05, 0, y + 0.2, z + 0.31, '#c98a9c');
  [-0.2, 0.2].forEach((x) => k.box(0.17, 0.22, 0.14, x, y + 0.5, z - 0.05, fur).box(0.11, sit ? 0.14 : 0.04, 0.04, x * 0.85, y + 0.27, z + 0.27, '#26421f'));
  return k;
}

// Kantiger goldener Bär mit schlechter Laune, wie auf dem Titelbild. gold = kleiner Bruder ohne Sockel
export function bearKit(base = true) {
  const k = new Kit(), a = '#d99a2c', b = '#b9761f', c = '#f2bd48', d = '#6b4128', y = base ? 1.0 : 0;
  if (base) k.box(2.2, 0.7, 1.9, 0, 0, 0, '#8b8578', S.STONE).box(1.9, 0.3, 1.6, 0, 0.7, 0, '#a59d8c', S.STONE).box(1.0, 0.34, 0.06, 0, 0.18, 0.96, '#c9a871', S.METAL);
  k.box(1.25, 1.5, 0.95, 0, y, -0.1, a, S.METAL).box(0.8, 1.0, 0.12, 0, y + 0.2, 0.4, c, S.METAL).box(1.35, 0.5, 1.0, 0, y + 1.1, -0.1, b, S.METAL);
  [-1, 1].forEach((s) => k.box(0.44, 0.4, 0.8, s * 0.42, y, 0.32, b, S.METAL).box(0.36, 0.95, 0.42, s * 0.76, y + 0.45, 0.12, a, S.METAL, 0, -0.35).box(0.34, 0.36, 0.2, s * 0.44, y + 2.35, -0.06, b, S.METAL).box(0.2, 0.2, 0.06, s * 0.44, y + 2.42, 0.06, d));
  k.box(1.15, 0.95, 0.9, 0, y + 1.55, 0.05, a, S.METAL).box(0.62, 0.46, 0.5, 0, y + 1.6, 0.68, c, S.METAL).box(0.3, 0.2, 0.14, 0, y + 1.92, 0.94, '#ffe9a0', S.GLOW).box(0.4, 0.06, 0.06, 0, y + 1.7, 0.95, d);
  return [-1, 1].reduce((q, s) => q.box(0.2, 0.12, 0.06, s * 0.29, y + 2.08, 0.51, '#1d1410').box(0.36, 0.1, 0.1, s * 0.29, y + 2.22, 0.52, b, S.METAL), k);
}

export function gnomeKit() {
  return new Kit().box(0.44, 0.5, 0.36, 0, 0, 0, '#3a659a').box(0.38, 0.32, 0.32, 0, 0.5, 0, '#e0b08a').box(0.34, 0.26, 0.1, 0, 0.36, 0.18, PAPER).cyl(0.02, 0.27, 0.55, 0, 0.82, 0, '#c2352a', S.PLAIN, 6).box(0.12, 0.1, 0.1, 0, 0.62, 0.2, '#c98a6a');
}

// Wildschwein, klein = gestreifter Frischling
export function boarKit(small = false) {
  const k = new Kit(), s = small ? 0.45 : 1, fur = small ? '#a8743c' : '#4a3a2c', dark = small ? '#6b4524' : '#2f251c';
  k.box(0.9 * s, 0.9 * s, 1.7 * s, 0, 0.5 * s, -0.1 * s, fur).box(0.5 * s, 0.22 * s, 1.5 * s, 0, 1.36 * s, 0, dark).box(0.7 * s, 0.7 * s, 0.7 * s, 0, 0.6 * s, 0.95 * s, dark).box(0.36 * s, 0.34 * s, 0.5 * s, 0, 0.62 * s, 1.45 * s, fur).box(0.3 * s, 0.26 * s, 0.06 * s, 0, 0.66 * s, 1.72 * s, '#c98a9c');
  [-1, 1].forEach((q) => { k.box(0.16 * s, 0.28 * s, 0.12 * s, q * 0.28 * s, 1.26 * s, 0.85 * s, dark).box(0.07 * s, 0.07 * s, 0.05 * s, q * 0.22 * s, 1.05 * s, 1.31 * s, '#ffe9a0'); if (!small) k.box(0.07, 0.24, 0.08, q * 0.22, 0.76, 1.6, PAPER); [-0.65, 0.5].forEach((z) => k.box(0.2 * s, 0.55 * s, 0.22 * s, q * 0.28 * s, 0, z * s, dark)); });
  if (small) [-0.12, 0.12].forEach((x) => k.box(0.06, 0.03, 0.7, x, 0.62, -0.05, '#e6c890'));
  return k;
}
export const bagKit = (c = '#7a4b2a') => new Kit().box(0.7, 0.45, 0.28, 0, 0, 0, c).box(0.5, 0.3, 0.06, 0, 0.42, 0, '#54301e').box(0.16, 0.12, 0.06, 0, 0.2, 0.16, '#f2bd48');

// Alter Zug ohne Vorbild: zwei Wagen längs der x-Achse
export function trainKit() {
  const k = new Kit(), red = '#7d2f28', cream = '#d9c08a', dark = '#2b2622';
  [-8.7, 8.7].forEach((cx) => {
    k.box(16.8, 0.7, 2.5, cx, 0.4, 0, dark, S.METAL).box(16.8, 1.2, 2.8, cx, 1.1, 0, red, S.METAL).box(16.8, 1.3, 2.8, cx, 2.3, 0, cream, S.METAL).box(16.9, 0.35, 2.9, cx, 3.6, 0, '#5c5a50', S.METAL).box(16.2, 0.25, 2.2, cx, 3.95, 0, '#4a463e', S.METAL);
    for (let x = -6.9; x <= 7; x += 2.3) k.box(1.3, 0.85, 2.9, cx + x, 2.5, 0, '#ffdf9a', S.GLOW);
    [-4.6, 0, 4.6].forEach((x) => k.box(1.1, 2.1, 2.92, cx + x + 1.15, 1.15, 0, '#5a231e', S.METAL).box(0.7, 0.8, 2.96, cx + x + 1.15, 2.3, 0, '#ffdf9a', S.GLOW));
    [-5.8, -3.8, 3.8, 5.8].forEach((x) => k.cyl(0.45, 0.45, 2.3, cx + x, 0, 0, '#1d1a17', S.METAL, 10, 'z'));
  });
  [-1, 1].forEach((s) => [-0.8, 0.8].forEach((z) => k.box(0.12, 0.35, 0.35, s * 17.15, 1.3, z, s > 0 ? '#fff3c0' : '#ff5a3a', S.GLOW)));
  return k;
}

export function planeKit() {
  const k = new Kit(), c = '#2f3338';
  return k.cyl(0.9, 0.9, 9, 0, 0, 0, c, S.METAL, 8, 'z').box(15, 0.25, 2.2, 0, 1.7, 1, '#3b4046', S.METAL).box(5, 0.2, 1.2, 0, 1.4, -4.2, '#3b4046', S.METAL).box(0.2, 1.8, 1.4, 0, 1.4, -4.2, '#3b4046', S.METAL).box(0.2, 2.6, 0.12, 0, -0.4, 4.7, '#8e887a');
}
export function chuteKit() {
  const k = PARTS.crate(1.4, 1.0, 1.1, '#6f7a4a');
  k.cyl(0.4, 2.4, 1.0, 0, 4.2, 0, PAPER, S.PLAIN, 10).cyl(2.4, 2.5, 0.25, 0, 3.95, 0, '#d9922c', S.PLAIN, 10);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => k.box(0.05, 3.4, 0.05, a * 1.0, 0.9, b * 0.8, '#e6d6b2', S.PLAIN)));
  return k;
}
export const crateKit = (c = '#6f7a4a') => PARTS.crate(1.4, 1.0, 1.1, c);
export const lampKit = (c) => new Kit().box(0.5, 0.25, 0.5, 0, 0, 0, IRON, S.METAL).box(0.34, 0.3, 0.34, 0, 0.25, 0, c, S.GLOW);

// Rohrpostbüchse an einem Rest Mauer
export function tubeKit() {
  const k = new Kit().box(2.2, 2.4, 0.5, 0, 0, -0.3, '#8b5a40', S.BRICK).box(2.4, 0.2, 0.7, 0, 2.4, -0.3, '#a59684', S.STONE);
  k.cyl(0.34, 0.34, 1.2, 0, 0.75, 0.2, '#b08a3a', S.METAL, 10).cyl(0.4, 0.4, 0.12, 0, 0.7, 0.2, '#7d5f24', S.METAL, 10).cyl(0.4, 0.4, 0.12, 0, 1.9, 0.2, '#7d5f24', S.METAL, 10).box(0.4, 0.34, 0.12, 0, 1.2, 0.52, '#26221f');
  return k.cyl(0.12, 0.12, 2.6, 0.62, 0, 0.1, '#b08a3a', S.METAL, 7).cyl(0.12, 0.12, 2.6, -0.62, 0, 0.1, '#7d5f24', S.METAL, 7).box(1.0, 0.34, 0.05, 0, 2.05, -0.02, PAPER);
}

// Eigene Ampel mit eigener Figur: Leuchtmensch mit Regenschirm und Hut
export function signalKit(empty) {
  const k = new Kit().box(0.7, 0.3, 0.7, 0, 0, 0, '#6d6a60', S.STONE).cyl(0.13, 0.16, 3.0, 0, 0.3, 0, '#54564f', S.METAL, 6).box(1.3, 2.6, 0.6, 0, 3.0, 0, '#26221f', S.METAL);
  k.box(1.0, 1.05, 0.06, 0, 4.35, 0.31, '#3a1512').box(1.0, 1.05, 0.06, 0, 3.15, 0.31, '#10241a');
  if (!empty) k.put(walkerKit(0.42), 0, 3.2, 0.36);
  return k;
}
export function walkerKit(s = 1) {
  const g = '#5dff9a', k = new Kit(), b = (w, h, d, x, y, z, r = 0) => k.box(w * s, h * s, Math.max(0.04, d * s), x * s, y * s, z * s, g, S.GLOW, 0, r);
  b(0.2, 0.75, 0.24, -0.16, 0, 0.12); b(0.2, 0.75, 0.24, 0.16, 0, -0.12); b(0.62, 0.72, 0.3, 0, 0.72, 0); b(0.4, 0.38, 0.32, 0, 1.46, 0); b(0.62, 0.08, 0.5, 0, 1.82, 0); b(0.36, 0.2, 0.34, 0, 1.88, 0);
  b(0.16, 0.6, 0.18, -0.4, 0.85, 0); b(0.16, 0.6, 0.18, 0.42, 1.2, 0); b(0.05, 0.9, 0.05, 0.42, 1.5, 0); b(1.1, 0.12, 0.6, 0.42, 2.3, 0); b(0.6, 0.12, 0.4, 0.42, 2.42, 0);
  return k;
}

// Was aus dem See kommt: drei Rücken und etwas, das ein Hals sein könnte
export function lakeKit() {
  const k = new Kit(), c = '#26383a', d = '#1c2a2e';
  [[-5, 1.6], [-1, 2.1], [3.4, 1.7]].forEach(([x, r], i) => k.leaf(r, x, 0, 0, i % 2 ? d : c, 0.8));
  return k.cyl(0.55, 0.9, 3.6, 7, 0, 0, c, S.PLAIN, 8).leaf(0.95, 7.3, 3.8, 0, d, 0.7);
}
export const veggieKit = (i) => new Kit().leaf(0.24, 0, 0, 0, ['#c2352a', '#7f9244', '#f2bd48', '#875180', '#d9922c'][i % 5], 0.9);
export function barrelKit() {
  const k = PARTS.crate(1.8, 0.9, 1.2, '#9a6436');
  for (let i = 0; i < 14; i++) k.leaf(0.24, -0.65 + (i % 5) * 0.32, 0.95 + (i % 3) * 0.07, -0.35 + Math.floor(i / 5) * 0.34, ['#c2352a', '#7f9244', '#f2bd48', '#875180', '#d9922c'][i % 5], 0.9);
  return k;
}
export const stoneKit = () => new Kit().box(1.0, 0.16, 0.8, 0, 0, 0, '#c9bda0', S.STONE, 0.3).box(0.5, 0.12, 0.5, 0.9, 0, 0.3, '#a59d8c', S.STONE, -0.4);
