// Pixel-Porträts (20 × 20) für Kontakte, Crew und die eigene Figur.
// Aus einem Namen wird reproduzierbar ein Gesicht erzeugt; für die eigene Figur
// werden die Farben aus dem Charakter-Editor übernommen.

const SKIN = ['#f6d2b0', '#eab98b', '#d79c6a', '#b77a4c', '#8d5a36', '#6a4128'];
const HAIR = ['#2b1d14', '#4a2f1c', '#7a4a24', '#b8823c', '#d9b25c', '#8a8a8a', '#1c1c24', '#9b3b23'];
const SHIRT = ['#4c7fb8', '#6b9e46', '#b8473a', '#d79a2c', '#6f5aa8', '#3f8f86', '#7a7a7a', '#2f3a4f', '#a8553a'];
const BG = ['#f3d9a4', '#d7e7b5', '#bfdbe6', '#f0c4a8', '#e2cbe6', '#d9d2bd'];
const OUT = '#3a2614';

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
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `#${[c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

const cache = new Map();
let canvas = null;

// opts: { skin, hair, shirt, hairStyle: 'kurz'|'glatze'|'lang'|'kappe'|'locken', beard, female, scar, shades, brille, alt (Falten): bool, bg }
// Bekannte Personen sehen überall gleich aus: Name → Merkmale (gefüllt von ui/storyUi.js)
export const FACES = new Map();

export function portraitFor(key, opts = {}) {
  opts = FACES.get(String(key).split(' (')[0]) || opts;
  const ck = key + JSON.stringify(opts);
  if (cache.has(ck)) return cache.get(ck);
  const r = rng(hash(key));
  const skin = opts.skin || pick(r, SKIN);
  const hair = opts.hair || pick(r, HAIR);
  const shirt = opts.shirt || pick(r, SHIRT);
  const bg = opts.bg || pick(r, BG);
  const styles = ['kurz', 'kurz', 'glatze', 'lang', 'kappe', 'locken'];
  const style = opts.hairStyle || pick(r, styles);
  const beard = opts.beard ?? r() < 0.35;
  const scar = opts.scar ?? r() < 0.18;
  const shades = opts.shades ?? r() < 0.12;

  if (!canvas) { canvas = document.createElement('canvas'); canvas.width = 20; canvas.height = 20; }
  const g = canvas.getContext('2d');
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // Hintergrund mit Rahmen
  px(0, 0, 20, 20, bg);
  px(0, 15, 20, 5, shade(bg, 0.9));

  // Schultern / Oberteil
  px(3, 15, 14, 5, shirt);
  px(3, 15, 14, 1, shade(shirt, 1.15));
  px(8, 15, 4, 2, skin); // Hals
  px(9, 16, 2, 1, shade(skin, 0.85));
  px(2, 16, 1, 4, OUT); px(17, 16, 1, 4, OUT); px(3, 14, 14, 1, OUT);
  px(3, 14, 1, 1, bg); px(16, 14, 1, 1, bg);

  // Kopf
  px(5, 4, 10, 11, skin);
  px(4, 5, 1, 9, OUT); px(15, 5, 1, 9, OUT); px(5, 3, 10, 1, OUT); px(5, 15, 10, 1, OUT);
  px(5, 14, 1, 1, OUT); px(14, 14, 1, 1, OUT);
  px(14, 5, 1, 9, shade(skin, 0.88)); // Schatten rechts
  px(3, 8, 1, 3, skin); px(16, 8, 1, 3, skin); // Ohren
  px(2, 8, 1, 3, OUT); px(17, 8, 1, 3, OUT);

  // Haare
  const hl = shade(hair, 1.25);
  if (style === 'glatze') {
    px(6, 4, 8, 1, shade(skin, 1.06));
  } else if (style === 'kappe') {
    px(4, 2, 12, 3, shirt === '#2f3a4f' ? '#b8473a' : '#2f3a4f');
    px(4, 2, 12, 1, OUT);
    px(3, 5, 14, 1, OUT);
    px(9, 3, 2, 1, '#f6c945');
  } else {
    px(5, 3, 10, 2, hair); px(4, 4, 1, 3, hair); px(15, 4, 1, 3, hair);
    px(6, 3, 4, 1, hl);
    if (style === 'lang' || opts.female) { px(4, 5, 1, 9, hair); px(15, 5, 1, 9, hair); px(3, 7, 1, 7, hair); px(16, 7, 1, 7, hair); }
    if (style === 'locken') { px(4, 3, 12, 1, hair); px(5, 2, 2, 1, hair); px(9, 2, 2, 1, hair); px(13, 2, 2, 1, hair); }
    px(5, 2, 10, 1, OUT);
  }

  // Augen und Brauen
  if (shades) {
    px(6, 8, 3, 2, '#1c1c24'); px(11, 8, 3, 2, '#1c1c24'); px(9, 8, 2, 1, '#1c1c24');
    px(6, 8, 1, 1, '#6b7280');
  } else {
    px(6, 7, 3, 1, shade(hair, 0.8)); px(11, 7, 3, 1, shade(hair, 0.8));
    px(7, 9, 1, 1, OUT); px(12, 9, 1, 1, OUT);
    px(6, 9, 1, 1, '#ffffff'); px(11, 9, 1, 1, '#ffffff');
  }
  // Nase, Mund
  px(10, 10, 1, 2, shade(skin, 0.8));
  px(8, 13, 4, 1, shade(skin, 0.62));
  if (beard) {
    px(5, 11, 10, 3, shade(hair, 0.95)); px(6, 14, 8, 1, shade(hair, 0.95));
    px(8, 12, 4, 1, shade(hair, 0.7));
  }
  if (scar) { px(12, 6, 1, 1, '#b05a4a'); px(13, 7, 1, 1, '#b05a4a'); px(12, 8, 1, 1, '#b05a4a'); }
  if (opts.brille) { px(5, 8, 5, 3, OUT); px(10, 8, 5, 3, OUT); px(6, 9, 3, 1, '#e8f1f2'); px(11, 9, 3, 1, '#e8f1f2'); px(7, 9, 1, 1, OUT); px(12, 9, 1, 1, OUT); px(10, 8, 1, 3, skin); }
  if (opts.alt) { px(7, 6, 6, 1, shade(skin, 0.9)); px(6, 12, 1, 1, shade(skin, 0.8)); px(13, 12, 1, 1, shade(skin, 0.8)); }
  // Wangenröte
  if (!beard) { px(6, 11, 1, 1, shade(skin, 0.92)); px(13, 11, 1, 1, shade(skin, 0.92)); }

  const url = canvas.toDataURL('image/png');
  cache.set(ck, url);
  return url;
}

export function portraitImg(key, opts = {}, size = 40, cls = '') {
  return `<img class="portrait ${cls}" src="${portraitFor(key, opts)}" width="${size}" height="${size}" alt="">`;
}
