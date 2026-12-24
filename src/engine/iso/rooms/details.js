import { Kit, PARTS } from '../propKit.js';
import { S } from '../surfaceCodes.js';

// Kleinteile und Gebrauchsspuren für Innenräume. Wandteile liegen flach auf der Wand (Rücken bei z = 0),
// Bodenteile sind so flach, dass man darüberlaufen kann. Kleinste Kante etwa 0,08 m = zwei Bildpunkte.
export const dice = (seed) => { let s = seed * 7919 + 17; return () => { s = (s * 16807 + 7) % 2147483647; return s / 2147483647; }; };
const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];
const DARK = '#1f1410', IRON = '#393637', STEEL = '#a59684', PAPER = ['#f0deb6', '#e6d6b2', '#dfc594', '#fbf1d6'];

export const wall = {
  // abgeplatzter Putz: Ziegelreihen mit ausgefranstem Rand und Schattenkante
  brick(w, h, seed, color = '#984231') {
    const k = new Kit(), r = dice(seed), rows = Math.max(2, Math.round(h / 0.2));
    for (let i = 0; i < rows; i++) {
      const f = Math.sin(((i + 0.7) / (rows + 0.4)) * Math.PI), len = w * (0.35 + 0.65 * f) * (0.8 + r() * 0.3), x = (r() - 0.5) * w * 0.18;
      k.box(len + 0.14, 0.2, 0.03, x, i * 0.2, 0.005, '#6a4a34');
      for (let a = -len / 2 + (i % 2) * 0.2; a < len / 2 - 0.12; a += 0.42) k.box(0.36, 0.14, 0.05, x + a + 0.18, i * 0.2 + 0.03, 0.01, r() > 0.75 ? '#763125' : color);
    }
    return k;
  },
  // Risse laufen in kleinen Stufen die Wand hinab
  crack(len, seed, color = '#4a3524') {
    const k = new Kit(), r = dice(seed);
    let x = 0, y = 0;
    while (y > -len) {
      const h = 0.12 + r() * 0.24, dx = (r() - 0.45) * 0.34;
      k.box(0.07, h, 0.03, x, y - h, 0, color).box(Math.abs(dx) + 0.07, 0.07, 0.03, x + dx / 2, y - h, 0, color);
      if (r() > 0.7) k.box(0.3, 0.06, 0.03, x + 0.15, y - h * 0.5, 0, color);
      x += dx; y -= h;
    }
    return k;
  },
  // Wasserfleck mit Läufern
  stain(w, seed, color) {
    const k = new Kit(), r = dice(seed);
    for (let x = -w / 2; x < w / 2; x += 0.14) { const h = 0.2 + r() * 1.1 * Math.cos((x / w) * 2.6); k.box(0.14, h, 0.02, x, -h, 0, color); }
    return k;
  },
  // Leitung mit Schellen, Abzweigdose und Steckdosen
  conduit(len, drop, seed) {
    const k = new Kit(), r = dice(seed);
    k.box(len, 0.08, 0.08, 0, 0, 0.04, '#6c6157').box(0.3, 0.3, 0.14, len / 2, -0.1, 0.06, '#887b6d');
    for (let x = -len / 2 + 0.4; x < len / 2; x += 1.1) k.box(0.1, 0.16, 0.12, x, -0.04, 0.05, IRON);
    k.box(0.08, drop, 0.08, len / 2, -drop, 0.04, '#6c6157').box(0.34, 0.42, 0.12, len / 2, -drop - 0.4, 0.06, '#e6d6b2').box(0.16, 0.16, 0.04, len / 2, -drop - 0.26, 0.13, DARK);
    if (r() > 0.4) k.box(0.08, drop * 0.6, 0.08, -len / 2, -drop * 0.6, 0.04, '#6c6157').box(0.24, 0.3, 0.1, -len / 2, -drop * 0.6 - 0.28, 0.05, '#e6d6b2').box(0.1, 0.14, 0.06, -len / 2, -drop * 0.6 - 0.2, 0.1, '#c2352a');
    return k;
  },
  vent(w = 1.1, h = 0.8) {
    const k = new Kit().box(w, h, 0.08, 0, 0, 0.04, '#6c6157', S.METAL).box(w - 0.18, h - 0.18, 0.06, 0, 0.09, 0.07, DARK);
    for (let y = 0.14; y < h - 0.16; y += 0.17) k.box(w - 0.2, 0.08, 0.1, 0, y, 0.09, '#a59684');
    return k;
  },
  fuse() {
    const k = new Kit().box(1.0, 1.25, 0.24, 0, 0, 0.12, '#5e6a5e', S.METAL).box(0.82, 0.62, 0.06, 0, 0.5, 0.25, IRON);
    for (let i = 0; i < 8; i++) k.box(0.13, 0.2, 0.08, -0.29 + (i % 4) * 0.19, 0.55 + (i > 3 ? 0.27 : 0), 0.27, i === 5 ? '#c2352a' : '#e6d6b2');
    k.box(0.4, 0.24, 0.05, -0.1, 0.12, 0.25, '#f2bd48').box(0.1, 0.16, 0.07, -0.1, 0.16, 0.26, DARK);
    [-0.3, 0, 0.3].forEach((x) => k.box(0.08, 0.9, 0.08, x, 1.25, 0.08, '#6c6157'));
    return k;
  },
  clock() {
    const k = new Kit().cyl(0.36, 0.36, 0.12, 0, 0, 0.06, DARK, S.PLAIN, 12, 'z').cyl(0.29, 0.29, 0.14, 0, 0.07, 0.07, '#fbf1d6', S.PLAIN, 12, 'z');
    return k.box(0.07, 0.24, 0.05, 0, 0.34, 0.14, DARK).box(0.2, 0.07, 0.05, 0.08, 0.33, 0.14, '#c2352a');
  },
  // Plakate mit einfachen, selbst entworfenen Motiven; eine Ecke löst sich
  poster(seed, w = 0.95, h = 1.25) {
    const k = new Kit(), r = dice(seed), bg = pick(r, ['#c2352a', '#3a659a', '#d9922c', '#5e958c', '#875180', '#567033']), fg = pick(r, ['#fbf1d6', '#f2bd48', '#f0deb6']);
    k.box(w, h, 0.04, 0, 0, 0.02, bg).box(w * 0.8, 0.14, 0.06, 0, h * 0.82, 0.02, fg).box(w * 0.55, 0.09, 0.06, -w * 0.1, h * 0.1, 0.02, fg);
    const m = Math.floor(r() * 4), c = h * 0.5;
    if (m === 0) k.cyl(w * 0.28, w * 0.28, 0.07, 0, c - w * 0.28, 0.03, fg, S.PLAIN, 10, 'z').box(w * 0.18, w * 0.18, 0.09, 0, c - w * 0.09, 0.03, bg);
    else if (m === 1) for (let i = 0; i < 4; i++) k.box(0.12, 0.18 + ((i * 3) % 4) * 0.12, 0.06, -0.24 + i * 0.16, h * 0.28, 0.02, fg);
    else if (m === 2) [0, 1, 2].forEach((i) => k.box(w * (0.66 - i * 0.2), 0.16, 0.06, 0, h * 0.3 + i * 0.17, 0.02, i % 2 ? '#1f1410' : fg));
    else k.box(w * 0.5, w * 0.36, 0.06, 0, h * 0.34, 0.02, DARK).box(w * 0.3, w * 0.14, 0.08, 0, h * 0.46, 0.02, fg);
    return k.box(0.16, 0.16, 0.12, w / 2 - 0.08, 0, 0.05, '#e6d6b2', S.PLAIN, 0.5);
  },
  notes(n, seed) {
    const k = new Kit(), r = dice(seed);
    for (let i = 0; i < n; i++) {
      const x = (i % 4) * 0.42 - 0.6 + r() * 0.1, y = Math.floor(i / 4) * 0.5 + r() * 0.12;
      k.box(0.3, 0.36, 0.03, x, y, 0.02, pick(r, [...PAPER, '#c98a9c', '#a5ae5c', '#f2bd48'])).box(0.18, 0.07, 0.05, x, y + 0.2, 0.02, '#6c6157').box(0.08, 0.08, 0.07, x, y + 0.3, 0.03, '#c2352a');
    }
    return k;
  },
  // Wandbrett mit Krimskrams
  board(w, seed) {
    const k = new Kit(), r = dice(seed);
    k.box(w, 0.1, 0.5, 0, 0, 0.25, '#7a4b2a', S.WOOD);
    [-w / 2 + 0.2, w / 2 - 0.2].forEach((x) => k.box(0.1, 0.3, 0.3, x, -0.28, 0.15, '#44291b'));
    for (let x = -w / 2 + 0.2; x < w / 2 - 0.12; x += 0.27) {
      const m = Math.floor(r() * 5), c = pick(r, ['#c2352a', '#3a659a', '#d9922c', '#567033', '#e6d6b2', '#5e958c', '#984231']);
      if (m === 0) k.cyl(0.11, 0.11, 0.26, x, 0.1, 0.26, c, S.PLAIN, 7).box(0.2, 0.06, 0.2, x, 0.36, 0.26, STEEL);
      else if (m === 1) k.box(0.14, 0.42, 0.32, x, 0.1, 0.24, c).box(0.15, 0.08, 0.33, x, 0.36, 0.24, '#f0deb6');
      else if (m === 2) k.put(PARTS.bottles([c], 0.16, 1), x, 0.1, 0.25);
      else if (m === 3) k.box(0.24, 0.2, 0.3, x, 0.1, 0.25, '#9a6436').box(0.2, 0.05, 0.26, x, 0.3, 0.25, c);
    }
    return k;
  },
  valve() {
    const k = new Kit().cyl(0.12, 0.12, 2.6, 0, 0, 0.18, '#984231', S.METAL, 7);
    [0.3, 1.3, 2.3].forEach((y) => k.cyl(0.18, 0.18, 0.14, 0, y, 0.18, '#53241c', S.PLAIN, 7));
    k.cyl(0.32, 0.32, 0.09, 0, 1.52, 0.42, '#c2352a', S.PLAIN, 10, 'z').cyl(0.17, 0.17, 0.12, 0, 1.67, 0.42, DARK, S.PLAIN, 8, 'z').box(0.56, 0.09, 0.1, 0, 1.8, 0.43, '#c2352a');
    return k.cyl(0.26, 0.26, 0.1, 0, 2.1, 0.32, '#c9a871', S.PLAIN, 10, 'z').cyl(0.18, 0.18, 0.12, 0, 2.18, 0.34, '#fbf1d6', S.PLAIN, 8, 'z');
  },
  mirror() {
    return new Kit().box(1.06, 1.9, 0.08, 0, 0, 0.05, '#6b4128', S.WOOD).box(0.86, 1.7, 0.05, 0, 0.1, 0.09, '#94bda8').box(0.2, 1.5, 0.02, -0.2, 0.2, 0.12, '#c4dccb')
      .box(0.9, 0.08, 0.26, 0, -0.12, 0.14, '#5c3822', S.WOOD).box(0.16, 0.14, 0.1, 0.25, -0.04, 0.16, '#c2352a');
  },
  extinguisher() {
    return new Kit().cyl(0.17, 0.17, 0.75, 0, 0, 0.24, '#c2352a', S.PLAIN, 8).cyl(0.09, 0.14, 0.12, 0, 0.75, 0.24, DARK, S.PLAIN, 6).box(0.26, 0.08, 0.1, 0.06, 0.87, 0.24, DARK).box(0.24, 0.24, 0.06, 0, 0.28, 0.4, '#f0deb6').box(0.08, 0.5, 0.08, 0.2, 0.36, 0.24, DARK).box(0.5, 0.5, 0.04, 0, 1.15, 0.02, '#c2352a').box(0.2, 0.3, 0.06, 0, 1.25, 0.02, '#fbf1d6');
  }
};

export const floor = {
  puddle(r0, seed, color, core = null) {
    const k = new Kit(), r = dice(seed);
    for (let i = 0; i < 5; i++) { const q = r0 * (0.35 + r() * 0.4); k.cyl(q, q, 0.014 + i * 0.002, (r() - 0.5) * r0 * 1.3, 0, (r() - 0.5) * r0 * 1.1, color, S.PLAIN, 9); }
    if (core) k.cyl(r0 * 0.4, r0 * 0.4, 0.03, 0, 0, 0, core, S.PLAIN, 8);
    return k;
  },
  papers(n, spread, seed) {
    const k = new Kit(), r = dice(seed);
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * spread, z = (r() - 0.5) * spread, a = r() * 3;
      k.box(0.36, 0.03, 0.26, x, 0, z, pick(r, PAPER), S.PLAIN, a).box(0.2, 0.04, 0.08, x, 0, z, '#887b6d', S.PLAIN, a);
    }
    return k;
  },
  // Schrauben, Kippen, Splitter, Kronkorken
  litter(n, spread, seed, colors = ['#c0b29d', '#887b6d', '#d9922c', '#e6d6b2', '#2f1e16']) {
    const k = new Kit(), r = dice(seed);
    for (let i = 0; i < n; i++) { const a = r() * 3; k.box(0.09 + r() * 0.13, 0.05, 0.09, (r() - 0.5) * spread, 0, (r() - 0.5) * spread, pick(r, colors), S.PLAIN, a); }
    return k;
  },
  // ausgetretene oder gebrochene Fliesen
  worn(nx, nz, w, d, seed, colors) {
    const k = new Kit(), r = dice(seed);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (r() > 0.45) k.box(w * 0.86, 0.012, d * 0.76, (i - nx / 2) * w + (j % 2) * w * 0.5, 0, (j - nz / 2) * d, pick(r, colors));
    return k;
  },
  cable(points, color = DARK) {
    const k = new Kit();
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, az] = points[i], [bx, bz] = points[i + 1], len = Math.hypot(bx - ax, bz - az);
      k.box(0.09, 0.06, len + 0.08, (ax + bx) / 2, 0, (az + bz) / 2, color, S.PLAIN, Math.atan2(bx - ax, bz - az));
    }
    return k;
  },
  drain() {
    const k = new Kit().box(0.9, 0.02, 0.9, 0, 0, 0, '#524942', S.METAL);
    for (let i = 0; i < 4; i++) k.box(0.7, 0.03, 0.1, 0, 0, -0.27 + i * 0.18, DARK);
    return k;
  }
};

export const thing = {
  bucket() {
    const k = new Kit().cyl(0.34, 0.26, 0.55, 0, 0, 0, '#5e958c', S.METAL, 9).cyl(0.27, 0.27, 0.03, 0, 0.55, 0, '#3b7074', S.PLAIN, 9);
    return k.box(0.09, 2.3, 0.09, 0.05, 0.2, -0.16, '#ba8147', S.PLAIN, 0, -0.12).box(0.5, 0.18, 0.2, 0.02, 0.5, 0.06, '#e6d6b2');
  },
  broom() { return new Kit().box(0.09, 2.5, 0.09, 0, 0.3, 0, '#ba8147', S.PLAIN, 0, -0.1).box(0.62, 0.34, 0.18, 0, 0, 0.14, '#d9922c', S.WOOD).box(0.66, 0.1, 0.2, 0, 0.32, 0.12, '#984231'); },
  carton(seed = 1, w = 0.95, h = 0.6) {
    const k = new Kit(), c = seed % 2 ? '#ba8147' : '#a9763f';
    k.box(w, h, 0.75, 0, 0, 0, c).box(w - 0.14, 0.03, 0.6, 0, h - 0.02, 0, '#5c3822').box(0.3, 0.2, 0.04, -0.12, h * 0.4, 0.37, '#f0deb6').box(0.16, h, 0.04, 0.24, 0, 0.365, '#d3a160');
    k.box(w, 0.05, 0.34, 0, h - 0.04, 0.5, '#d3a160', S.PLAIN, 0, 0.5).box(w, 0.05, 0.34, 0, h - 0.04, -0.5, '#d3a160', S.PLAIN, 0, -0.5);
    return k;
  },
  sack(color = '#393637') { return new Kit().box(0.75, 0.6, 0.65, 0, 0, 0, color, S.PLAIN, 0.3).box(0.52, 0.28, 0.45, 0, 0.58, 0, color, S.PLAIN, 0.6).box(0.18, 0.22, 0.18, 0, 0.84, 0, '#c0b29d'); },
  can(color = '#d9922c') { return new Kit().cyl(0.2, 0.22, 0.42, 0, 0, 0, color, S.PLAIN, 8).cyl(0.06, 0.12, 0.16, 0, 0.42, 0, STEEL, S.PLAIN, 6).box(0.42, 0.07, 0.07, 0.24, 0.32, 0, STEEL, S.PLAIN, 0, 0).box(0.08, 0.3, 0.1, -0.26, 0.1, 0, IRON); },
  spanner(len = 0.9, color = '#c0b29d') { return new Kit().box(len, 0.06, 0.13, 0, 0, 0, color).box(0.24, 0.07, 0.32, len / 2, 0, 0, color).box(0.16, 0.08, 0.13, len / 2 + 0.08, 0, 0, '#393637').box(0.2, 0.07, 0.24, -len / 2, 0, 0, color); },
  mug(color = '#e6d6b2') { return new Kit().cyl(0.11, 0.1, 0.22, 0, 0, 0, color, S.PLAIN, 7).cyl(0.08, 0.08, 0.02, 0, 0.22, 0, '#44291b', S.PLAIN, 7).box(0.08, 0.12, 0.08, 0.14, 0.05, 0, color); },
  ashtray() { return new Kit().cyl(0.17, 0.14, 0.09, 0, 0, 0, '#887b6d', S.PLAIN, 8).box(0.2, 0.06, 0.07, 0.05, 0.08, 0.02, '#fbf1d6', S.PLAIN, 0.5).box(0.07, 0.07, 0.07, 0.13, 0.08, -0.03, '#e0523a', S.GLOW); }
};

// Umgebung des Raums: dunkle Umrisse im aufgeschnittenen Nachbarhaus, Balkenlage an der Vorderkante
export function surroundings(k, W, D, seed) {
  const r = dice(seed), tones = ['#2f1e16', '#35231a', '#44291b'];
  for (let i = 0; i < 9; i++) k.box(0.34, 0.42, 0.24, -W / 2 + 0.7 + i * ((W - 1.4) / 8), -1.02, D / 2 + 0.16, '#6b4128').box(0.24, 0.42, 0.34, W / 2 + 0.16, -1.02, -D / 2 + 0.6 + i * ((D - 1.2) / 8), '#6b4128');
  k.box(W + 0.6, 0.14, 0.2, 0, -0.12, D / 2 + 0.14, '#7a4b2a', S.WOOD).box(0.2, 0.14, D + 0.6, W / 2 + 0.14, -0.12, 0, '#7a4b2a', S.WOOD);
  [[-4, 8.4], [1.5, 9.6], [5.5, 8.2], [9.6, 3.4], [10.4, -1.6], [9.3, -5], [-9.6, 5.6], [-8.8, 9.4]].forEach(([x, z]) => {
    const t = pick(r, tones), h = 0.7 + r() * 1.1;
    if (r() > 0.5) k.cyl(0.55, 0.55, h + 0.4, x, -0.9, z, t, S.METAL, 10).cyl(0.62, 0.62, 0.12, x, -0.6, z, '#1f1410', S.PLAIN, 10);
    else k.put(PARTS.crate(1.3, h, 1.1, t), x, -0.9, z, r() * 0.6).box(0.8, 0.5, 0.7, x + 1.2, -0.9, z + 0.3, pick(r, tones), S.WOOD, r());
  });
  [[-9, 0.22], [8.9, 0.16], [9.4, 0.12]].forEach(([x, q]) => k.cyl(q, q, 30, x, -0.8, 0, '#3f2a1d', S.METAL, 6, 'z'));
  k.cyl(0.2, 0.2, 40, 0, -0.8, 7.2, '#3f2a1d', S.METAL, 6, 'x');
}
