// Begrenzte Farbpalette des Iso-Pixel-Stils: erdige Rampen mit 3 bis 5 Tonstufen je Material.
// Die Nachbearbeitung ordnet jedem Bildpunkt den nächsten Ton zu (über eine vorberechnete Tabelle).

export const RAMPS = {
  kontur: ['#120c0a', '#1f1410', '#2f1e16', '#44291b'],
  holz: ['#5c3822', '#7a4b2a', '#9a6436', '#ba8147', '#d3a160'],
  ziegel: ['#53241c', '#763125', '#984231', '#b95a40', '#d07c58'],
  putz: ['#8a6a45', '#ab8757', '#c9a871', '#dfc594', '#f0deb6', '#fbf1d6'],
  oliv: ['#48412b', '#6a603c', '#8b7f4d', '#aa9d62', '#c8ba80'],
  stein: ['#3a332f', '#524942', '#6c6157', '#887b6d', '#a59684', '#c0b29d'],
  asphalt: ['#2b292b', '#393637', '#494545', '#595453', '#6a6462', '#7d7671'],
  laub: ['#1d2a18', '#2c4020', '#3f5829', '#567033', '#6f883d', '#8d9f4b', '#adb562'],
  wasser: ['#1b3440', '#28505a', '#3b7074', '#5e958c', '#94bda8'],
  nacht: ['#14141f', '#1f2033', '#2e3049', '#424663', '#5e6380', '#8088a0'],
  rot: ['#8c1f1d', '#bd2f26', '#e0523a'],
  licht: ['#a8661f', '#d9922c', '#f2bd48', '#ffdf7e', '#fff3bf'],
  blau: ['#243f6b', '#3a659a', '#6a9ac0', '#a9c8d6'],
  haut: ['#6b3f2a', '#a96d47', '#d79a6c', '#f0c39a'],
  akzent: ['#54335f', '#875180', '#c98a9c']
};

export const PALETTE = [...new Set(Object.values(RAMPS).flat())];
// Zusätzliche kühle Rampe, die nur bei Schnee und Nebel dazukommt. Bei klarem Wetter bleibt Weiß damit warm.
export const WINTER_PALETTE = [...PALETTE, '#6f7a86', '#8b97a3', '#a7b3bd', '#c3cdd4', '#dce4e8', '#f1f5f6'];
export const LUT_SIZE = 32;

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

// sRGB (0..1) nach Oklab: Abstände entsprechen dort etwa dem Farbeindruck
export function oklab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}

export const hexRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// Tabelle LUT_SIZE³: Farbe -> nächster Palettenton (RGBA8, R läuft am schnellsten)
export function buildLut(palette = PALETTE, size = LUT_SIZE) {
  const cols = palette.map(hexRgb);
  const labs = cols.map(([r, g, b]) => oklab(r / 255, g / 255, b / 255));
  const out = new Uint8Array(size ** 3 * 4);
  let o = 0;
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) {
    const [L, A, B] = oklab(r / (size - 1), g / (size - 1), b / (size - 1));
    let best = 0, bd = Infinity;
    for (let i = 0; i < labs.length; i++) {
      const p = labs[i];
      const d = (L - p[0]) ** 2 + 1.6 * ((A - p[1]) ** 2 + (B - p[2]) ** 2);
      if (d < bd) { bd = d; best = i; }
    }
    out[o++] = cols[best][0]; out[o++] = cols[best][1]; out[o++] = cols[best][2]; out[o++] = 255;
  }
  return out;
}
