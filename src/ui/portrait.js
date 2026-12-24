// Porträts für Kontakte, Crew und die eigene Figur: Büsten aus denselben Kästen, Tönen und Konturen
// wie die Figuren auf der Straße (engine/iso/figure.js), Bildpunkt für Bildpunkt im Speicher gezeichnet.
// Aus einem Namen wird reproduzierbar ein Gesicht erzeugt.
import { HEAD, WEAR } from '../engine/iso/figureStyle.js';
import { PALETTE, oklab, hexRgb } from '../engine/iso/palette.js';

const SKIN = ['#f0c39a', '#e0b08a', '#d79a6c', '#c68e5f', '#a96d47', '#6b3f2a'];
const HAIR = ['#2f1e16', '#44291b', '#6b3f2a', '#a8661f', '#d3a160', '#887b6d', '#1f2033', '#984231'];
const SHIRT = ['#3a659a', '#567033', '#984231', '#d9922c', '#54335f', '#3b7074', '#6c6157', '#2e3049', '#b95a40'];
const BG = ['#d3a160', '#8d9f4b', '#5e958c', '#d07c58', '#875180', '#a59684', '#6a9ac0'];
const ACCENT = ['#c2352a', '#d9922c', '#28505a', '#3f5829', '#494545', '#f0deb6'];
const DARK = '#1f1410';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let s = seed || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const mul = (hex, f) => `#${hexRgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join('')}`;

// --- Palette: die zwei nächsten Töne, dazwischen das 4×4-Muster ---------------------
let tones = null;
const near = new Map();
function nearest(r, g, b) {
  tones ||= PALETTE.map((h) => { const c = hexRgb(h); return { c, l: oklab(c[0] / 255, c[1] / 255, c[2] / 255) }; });
  const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  let hit = near.get(key);
  if (!hit) {
    const [L, A, B] = oklab(r / 255, g / 255, b / 255);
    let bd = Infinity;
    tones.forEach((t) => { const d = (L - t.l[0]) ** 2 + 1.6 * ((A - t.l[1]) ** 2 + (B - t.l[2]) ** 2); if (d < bd) { bd = d; hit = t.c; } });
    near.set(key, hit);
  }
  return hit;
}

// --- Büste ------------------------------------------------------------------------
// Kasten: Breite, Höhe, Tiefe, Mitte (x, y, z), Farbe, Teil (Kontur zwischen Teilen), Verjüngung oben
function bust(o) {
  const out = [], add = (w, h, d, x, y, z, c, part, tx = 1, tz = 1) => out.push({ w: w / 2, h: h / 2, d: d / 2, x, y, z, c: hexRgb(c), part, tx, tz });
  const skinD = mul(o.skin, 0.8), topD = mul(o.top, 0.72), hairL = mul(o.hair, 1.35);
  // Rumpf und Arme
  add(0.36, 0.5, 0.22, 0, 0.8, 0, o.top, 1, 1.14, 0.95);
  [-0.25, 0.25].forEach((x) => add(0.125, 0.4, 0.17, x, 0.82, 0, o.top, 2, 1.02, 1));
  add(0.15, 0.1, 0.15, 0, 1.06, 0, skinD, 3);
  if (o.wear === WEAR.JACKE) { add(0.12, 0.4, 0.02, 0, 0.86, 0.112, '#f0deb6', 1); [-0.085, 0.085].forEach((x) => add(0.06, 0.16, 0.04, x, 0.98, 0.112, topD, 4)); }
  if (o.wear === WEAR.KAPUZE) { add(0.36, 0.12, 0.28, 0, 1.05, -0.03, topD, 4); [-0.045, 0.045].forEach((x) => add(0.022, 0.13, 0.02, x, 0.94, 0.116, '#f0deb6', 1)); }
  if (o.wear === WEAR.MANTEL) { add(0.035, 0.4, 0.02, 0, 0.82, 0.118, topD, 1); add(0.28, 0.08, 0.27, 0, 1.055, 0, o.accent, 4); [-0.1, 0.1].forEach((x) => add(0.09, 0.2, 0.03, x, 0.95, 0.112, topD, 4)); }
  if (o.wear === WEAR.STREIFEN) add(0.38, 0.09, 0.235, 0, 0.9, 0, o.accent, 1, 1.05, 1);
  if (o.wear === WEAR.SHIRT || o.wear === WEAR.ROCK) add(0.17, 0.05, 0.03, 0, 1.0, 0.108, skinD, 1);
  // Kopf
  add(0.33, 0.33, 0.31, 0, 1.235, 0, o.skin, 5, 0.98, 0.98);
  [-0.18, 0.18].forEach((x) => add(0.04, 0.085, 0.07, x, 1.21, -0.01, skinD, 5));
  add(0.055, 0.075, 0.05, 0, 1.195, 0.17, mul(o.skin, 0.9), 5);
  [-0.08, 0.08].forEach((x) => {
    if (o.shades) return;
    add(0.075, 0.06, 0.012, x, 1.248, 0.153, '#fbf1d6', 5);
    add(0.04, 0.06, 0.02, x + 0.012, 1.248, 0.153, DARK, 5);
    add(0.095, 0.026, 0.024, x, 1.302, 0.153, mul(o.hair, 0.85), 5);
  });
  if (o.shades) { [-0.08, 0.08].forEach((x) => { add(0.125, 0.085, 0.03, x, 1.248, 0.158, '#14141f', 5); add(0.04, 0.024, 0.034, x - 0.03, 1.27, 0.158, '#5e6380', 5); }); add(0.34, 0.024, 0.03, 0, 1.275, 0.155, '#14141f', 5); }
  if (o.brille) { [-0.085, 0.085].forEach((x) => { add(0.13, 0.02, 0.02, x, 1.195, 0.16, '#5c3822', 5); add(0.13, 0.02, 0.02, x, 1.292, 0.16, '#5c3822', 5); add(0.02, 0.1, 0.02, x + Math.sign(x) * 0.06, 1.245, 0.16, '#5c3822', 5); }); add(0.05, 0.022, 0.02, 0, 1.265, 0.16, '#5c3822', 5); }
  add(0.12, 0.026, 0.02, 0, 1.128, 0.153, mul(o.skin, 0.42), 5);
  if (o.beard) { add(0.345, 0.09, 0.325, 0, 1.09, 0.002, o.hair, 5); [-0.13, 0.13].forEach((x) => add(0.08, 0.1, 0.03, x, 1.15, 0.148, o.hair, 5)); add(0.17, 0.028, 0.035, 0, 1.16, 0.155, o.hair, 5); }
  if (o.scar) { add(0.022, 0.13, 0.02, 0.125, 1.24, 0.156, '#984231', 5); add(0.05, 0.02, 0.022, 0.125, 1.25, 0.156, '#984231', 5); }
  if (o.alt) { add(0.18, 0.016, 0.012, 0, 1.352, 0.153, mul(o.skin, 0.84), 5); [-0.09, 0.09].forEach((x) => add(0.07, 0.016, 0.012, x, 1.196, 0.153, mul(o.skin, 0.8), 5)); }
  // Frisur, Kopfbedeckung
  const cap = () => {
    add(0.375, 0.13, 0.355, 0, 1.415, -0.008, o.hair, 6, 0.86, 0.86);
    add(0.375, 0.24, 0.12, 0, 1.27, -0.13, o.hair, 6);
    [-0.174, 0.174].forEach((x) => add(0.034, 0.12, 0.2, x, 1.32, -0.02, o.hair, 6));
    add(0.16, 0.03, 0.2, -0.05, 1.482, -0.01, hairL, 6);
  };
  if (o.head === HEAD.KURZ || o.head === HEAD.LANG || o.head === HEAD.DUTT) { cap(); add(0.2, 0.05, 0.05, -0.06, 1.365, 0.158, o.hair, 6); }
  if (o.head === HEAD.LANG) { add(0.4, 0.5, 0.11, 0, 1.12, -0.14, o.hair, 6, 0.95, 1); [-0.19, 0.19].forEach((x) => add(0.055, 0.42, 0.18, x, 1.15, -0.02, o.hair, 6)); add(0.03, 0.3, 0.1, -0.2, 1.18, 0.03, hairL, 6); }
  if (o.head === HEAD.DUTT) add(0.18, 0.13, 0.17, 0, 1.53, -0.08, o.hair, 7, 0.75, 0.75);
  if (o.locken) [[-0.15, 1.47, 0.09], [0, 1.5, 0.1], [0.15, 1.47, 0.09], [-0.19, 1.38, 0.06], [0.19, 1.38, 0.06], [-0.08, 1.51, -0.06], [0.09, 1.51, -0.06]].forEach(([x, y, z], i) => add(0.12, 0.1, 0.13, x, y, z, i % 2 ? o.hair : hairL, 6, 0.8, 0.8));
  if (o.head === HEAD.KAPPE) { add(0.38, 0.13, 0.36, 0, 1.42, -0.01, o.accent, 7, 0.84, 0.84); add(0.32, 0.035, 0.18, 0, 1.36, 0.22, mul(o.accent, 0.8), 7); add(0.36, 0.14, 0.1, 0, 1.28, -0.125, o.hair, 6); [-0.172, 0.172].forEach((x) => add(0.03, 0.09, 0.14, x, 1.31, -0.03, o.hair, 6)); }
  if (o.head === HEAD.MUETZE) { add(0.38, 0.15, 0.36, 0, 1.45, -0.01, o.accent, 7, 0.76, 0.76); add(0.4, 0.065, 0.38, 0, 1.365, -0.01, mul(o.accent, 0.78), 7); add(0.36, 0.12, 0.09, 0, 1.28, -0.125, o.hair, 6); }
  return out;
}

// Blick von schräg vorn und leicht oben
const YAW = 0.42, PITCH = 0.24;
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
const RIGHT = [cy, 0, -sy], DIR = [-sy * cp, -sp, -cy * cp], UP = [-sy * sp, cp, -cy * sp];

// Strahl gegen verjüngten Kasten: sechs Ebenen, die schrägen Seiten hängen von y ab
function hitBox(b, ox, oy, oz) {
  let t0 = -Infinity, t1 = Infinity, face = 0;
  const px = ox - b.x, py = oy - b.y, pz = oz - b.z;
  const kx = b.w * (b.tx - 1) / (2 * b.h), kz = b.d * (b.tz - 1) / (2 * b.h), mx = b.w * (b.tx + 1) / 2, mz = b.d * (b.tz + 1) / 2;
  const cut = (n, d, f) => {               // n + t·d <= 0
    if (Math.abs(d) < 1e-9) { if (n > 0) t0 = Infinity; return; }
    const t = -n / d;
    if (d < 0) { if (t > t0) { t0 = t; face = f; } } else if (t < t1) t1 = t;
  };
  cut(py - b.h, DIR[1], 1); cut(-py - b.h, -DIR[1], 0);
  cut(px - kx * py - mx, DIR[0] - kx * DIR[1], 2); cut(-px - kx * py - mx, -DIR[0] - kx * DIR[1], 3);
  cut(pz - kz * py - mz, DIR[2] - kz * DIR[1], 4); cut(-pz - kz * py - mz, -DIR[2] - kz * DIR[1], 0);
  return t0 < t1 ? { t: t0, face } : null;
}
const LIGHT = [0.5, 1.22, 0.66, 0.8, 1];    // unten/hinten, oben, rechts, links, vorn

function paint(o, n) {
  const boxes = bust(o), bg = hexRgb(o.bg), id = new Int16Array(n * n).fill(-1), dep = new Float32Array(n * n).fill(9), col = new Float32Array(n * n * 3);
  const span = 0.88, mid = 1.2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = ((x + 0.5) / n - 0.5) * span, v = (0.5 - (y + 0.5) / n) * span, i = y * n + x;
    const ox = RIGHT[0] * u + UP[0] * v - DIR[0] * 3, oy = mid + UP[1] * v - DIR[1] * 3, oz = RIGHT[2] * u + UP[2] * v - DIR[2] * 3;
    let best = null, box = null;
    for (const b of boxes) { const h = hitBox(b, ox, oy, oz); if (h && (!best || h.t < best.t)) { best = h; box = b; } }
    let c = bg, f;
    if (best) {
      id[i] = box.part; dep[i] = best.t; c = box.c; f = LIGHT[best.face];
      const wy = oy + DIR[1] * best.t;
      if (wy < 1.05) f *= 0.82 + (wy - 0.7) * 0.5;                    // nach unten dunkler
      if (box.part === 5 && best.face === 4 && wy > 1.33 && o.head !== HEAD.GLATZE) f *= 0.84;  // Schatten unter dem Haar
      if (box.part < 5 && wy > 1.0 && best.face === 4) f *= 0.8;      // Schatten unter dem Kinn
    } else f = 1.12 - 0.55 * (y / n) - (Math.hypot(x / n - 0.36, y / n - 0.3) > 0.52 ? 0.12 : 0);  // Wand mit Lampenschein
    for (let k = 0; k < 3; k++) col[i * 3 + k] = c[k] * f;
  }
  const out = new Uint8ClampedArray(n * n * 4), line = hexRgb(DARK), soft = hexRgb('#44291b');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, me = id[i];
    let edge = null;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
      const j = Y * n + X;
      if (me === -1 && id[j] !== -1) edge = line;                      // Umriss liegt außen
      else if (!edge && me !== -1 && id[j] !== -1 && id[j] !== me && dep[i] > dep[j] + 0.02) edge = soft;
    }
    const m = (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.47) * 15, q = edge || nearest(...[0, 1, 2].map((k) => Math.max(0, Math.min(255, col[i * 3 + k] + m))));
    out.set([q[0], q[1], q[2], 255], i * 4);
  }
  return out;
}

const cache = new Map();
let canvas = null;

// opts: { skin, hair, shirt, hairStyle: 'kurz'|'glatze'|'lang'|'kappe'|'locken', beard, scar, shades, brille, alt (Falten), bg,
//         head, wear, accent (wie look.style und look.accent der Figur; gewinnen gegen hairStyle) }
// Bekannte Personen sehen überall gleich aus: Name → Merkmale (gefüllt von ui/storyUi.js)
export const FACES = new Map();

// Gesicht und Kleidung einer Person aus data/story/cast.js
export const faceOf = (c) => (c ? { ...c.face, ...(c.look?.style ? { head: c.look.style[0], wear: c.look.style[1], accent: c.look.accent, shirt: c.look.top, locken: c.face.hairStyle === 'locken' } : {}) } : {});

const STYLE = { kurz: HEAD.KURZ, glatze: HEAD.GLATZE, lang: HEAD.LANG, kappe: HEAD.KAPPE, locken: HEAD.KURZ };

export function traits(key, opts = {}) {
  opts = FACES.get(String(key).split(' (')[0]) || opts;
  const r = rng(hash(String(key)));
  // Reihenfolge der Züge bleibt fest, damit ein Name immer dasselbe Gesicht behält
  const rnd = { skin: pick(r, SKIN), hair: pick(r, HAIR), shirt: pick(r, SHIRT), bg: pick(r, BG), style: pick(r, ['kurz', 'kurz', 'glatze', 'lang', 'kappe', 'locken', 'dutt', 'muetze']), beard: r() < 0.32, scar: r() < 0.14, shades: r() < 0.1, wear: pick(r, [WEAR.SHIRT, WEAR.JACKE, WEAR.KAPUZE, WEAR.MANTEL, WEAR.STREIFEN]), accent: pick(r, ACCENT) };
  const style = opts.hairStyle || rnd.style;
  const head = opts.head ?? (style === 'dutt' ? HEAD.DUTT : style === 'muetze' ? HEAD.MUETZE : STYLE[style] ?? HEAD.KURZ);
  const top = opts.shirt || rnd.shirt;
  let bg = opts.bg || rnd.bg;
  if (bg === top) bg = BG[(BG.indexOf(bg) + 1) % BG.length];
  return {
    skin: opts.skin || rnd.skin, hair: opts.hair || rnd.hair, top, bg, head, wear: opts.wear ?? rnd.wear, accent: opts.accent && opts.accent !== top ? opts.accent : rnd.accent,
    locken: opts.locken ?? style === 'locken', beard: opts.beard ?? (rnd.beard && ![HEAD.LANG, HEAD.DUTT].includes(head)), scar: opts.scar ?? rnd.scar, shades: opts.shades ?? rnd.shades, brille: Boolean(opts.brille), alt: Boolean(opts.alt)
  };
}

export const paintPortrait = (key, opts, n) => paint(traits(key, opts), n);

// n = Bildpunkte je Seite; die Anzeige vergrößert ganzzahlig
export function portraitFor(key, opts = {}, n = 32) {
  const o = traits(key, opts), ck = `${n}${JSON.stringify(o)}`;
  if (cache.has(ck)) return cache.get(ck);
  canvas ||= document.createElement('canvas');
  canvas.width = canvas.height = n;
  canvas.getContext('2d').putImageData(new ImageData(paint(o, n), n, n), 0, 0);
  const url = canvas.toDataURL('image/png');
  cache.set(ck, url);
  return url;
}

export function portraitImg(key, opts = {}, size = 32, cls = '') {
  return `<img class="portrait ${cls}" src="${portraitFor(key, opts, 32)}" width="${size}" height="${size}" alt="">`;
}
