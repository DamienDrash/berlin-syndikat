import * as THREE from 'three';

// Fassaden-Atlas im Iso-Pixel-Stil: 4 x 4 Zellen zu 32 Pixeln (1 Pixel = rund 10 cm).
// Alpha kennzeichnet die Schicht: 1 = Putz (wird eingefärbt), 0,75 = Eigenfarbe, 0,5 = Glas (leuchtet nachts).
const C = 32;
let cached = null;

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const W = (l) => `rgba(${l},${l},${Math.round(l * 0.97)},1)`;
const O = (c) => rgba(c, 0.75);
const G = (c) => rgba(c, 0.5);
const DARK = '#2b1b14';
const FRAME = '#e6d6b2';

export function getFacadeAtlasTexture() {
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = C * 4;
  const ctx = canvas.getContext('2d');
  const cell = (i, draw) => {
    const ox = (i % 4) * C, oy = Math.floor(i / 4) * C;
    draw((style, x, y, w, h) => {
      // vorher löschen: Alpha-Kennung exakt setzen statt überblenden
      ctx.clearRect(ox + x, oy + y, w, h);
      ctx.fillStyle = style;
      ctx.fillRect(ox + x, oy + y, w, h);
    });
  };
  // Fenster: dunkle Kontur, Rahmen, zwei Flügel mit Himmelsreflex und Schatten unter dem Sturz
  const win = (r, x, y, w, h, frame = FRAME, glass = ['#2f4a66', '#6a93b4', '#1c2a40']) => {
    r(O(DARK), x - 1, y - 1, w + 2, h + 2);
    r(O(frame), x, y, w, h);
    const half = Math.floor((w - 3) / 2);
    [x + 1, x + w - 1 - half].forEach((px) => {
      r(G(glass[0]), px, y + 1, half, h - 2);
      r(G(glass[2]), px, y + 1, half, 2);
      r(G(glass[1]), px, y + 4, Math.max(1, half - 2), 3);
    });
    if (h > 12) r(O(frame), x, y + Math.floor(h * 0.4), w, 1);
  };
  const sill = (r, x, y, w) => { r(W(255), x, y, w, 2); r(W(128), x, y + 2, w, 1); };
  const cornice = (r) => { r(W(255), 0, 0, C, 2); r(W(150), 0, 2, C, 1); };
  const bricks = (r, base, joint, light) => {
    r(O(base), 0, 0, C, C);
    for (let y = 0; y < C; y += 4) {
      r(O(joint), 0, y + 3, C, 1);
      for (let x = (y / 4) % 2 ? 1 : 5; x < C; x += 8) r(O(joint), x, y, 1, 3);
      for (let x = (y / 4) % 2 ? 2 : 6; x < C; x += 16) r(O(light), x, y, 6, 1);
    }
  };

  // 0 Altbau mit Stuck
  cell(0, (r) => {
    r(W(222), 0, 0, C, C); cornice(r);
    r(W(255), 7, 5, 18, 2); r(W(140), 8, 7, 16, 1);
    win(r, 10, 9, 12, 17);
    sill(r, 8, 27, 16);
    r(W(180), 2, 12, 3, 3); r(W(180), 27, 12, 3, 3);
  });
  // 1 Altbau mit Balkon
  cell(1, (r) => {
    r(W(218), 0, 0, C, C); cornice(r);
    win(r, 9, 6, 14, 22);
    r(O('#5d7535'), 6, 17, 20, 3); r(O('#c2352a'), 8, 17, 2, 2); r(O('#f2bd48'), 15, 17, 2, 2); r(O('#7f9244'), 20, 17, 3, 2);
    r(O(DARK), 5, 20, 22, 1);
    for (let x = 5; x < 27; x += 3) r(O(DARK), x, 20, 1, 8);
    r(O('#887b6d'), 4, 28, 24, 2); r(O(DARK), 4, 30, 24, 1);
  });
  // 2 Laden: Schild, Schaufenster, Tür
  cell(2, (r) => {
    r(W(190), 0, 0, C, C);
    r(O(DARK), 0, 0, C, 7); r(O('#763125'), 1, 1, 30, 5);
    r(O('#f0deb6'), 5, 2, 3, 3); r(O('#f0deb6'), 9, 2, 5, 3); r(O('#f2bd48'), 16, 2, 4, 3); r(O('#f0deb6'), 21, 2, 6, 3);
    r(O(DARK), 1, 8, 20, 19);
    r(G('#d9922c'), 2, 9, 18, 17); r(G('#f2bd48'), 2, 9, 18, 4); r(G('#8a5a26'), 2, 21, 18, 5);
    r(O('#7a4b2a'), 2, 20, 18, 1);
    [['#c2352a', 3], ['#5d7535', 6], ['#dfc594', 9], ['#3a659a', 12], ['#c2352a', 15]].forEach(([c, x]) => r(O(c), x, 17, 2, 3));
    [['#7f9244', 4], ['#e3603f', 8], ['#f2bd48', 12], ['#7f9244', 16]].forEach(([c, x]) => r(O(c), x, 23, 3, 3));
    r(O(DARK), 23, 8, 8, 24); r(O('#7a4b2a'), 24, 9, 6, 23); r(G('#d9922c'), 25, 11, 4, 9); r(O('#f2bd48'), 28, 22, 1, 2);
    r(O('#524942'), 0, 28, 22, 4); r(O('#3a332f'), 0, 28, 22, 1);
  });
  // 3 Altbau-Erdgeschoss mit Quaderputz
  cell(3, (r) => {
    r(W(200), 0, 0, C, C);
    for (let y = 5; y < C; y += 5) { r(W(140), 0, y, C, 1); r(W(225), 0, y + 1, C, 1); }
    cornice(r);
    win(r, 9, 7, 14, 14);
    sill(r, 7, 22, 18);
    r(O('#524942'), 0, 27, C, 5); r(O('#3a332f'), 0, 26, C, 1);
    r(O(DARK), 11, 28, 8, 3); r(O('#6c6157'), 13, 28, 1, 3); r(O('#6c6157'), 16, 28, 1, 3);
  });
  // 4 Plattenbau
  cell(4, (r) => {
    r(W(208), 0, 0, C, C);
    r(W(120), 0, 0, C, 1); r(W(120), 0, 0, 1, C); r(W(120), 16, 0, 1, C);
    win(r, 3, 7, 11, 12);
    r(O(DARK), 18, 5, 13, 12); r(G('#2f4a66'), 20, 6, 9, 11); r(G('#6a93b4'), 20, 8, 4, 3);
    r(O('#b95a40'), 18, 17, 13, 7); r(O('#d07c58'), 18, 17, 13, 1); r(O(DARK), 18, 24, 13, 1);
    r(W(165), 5, 20, 2, 7);
  });
  // 5 Platten-Erdgeschoss mit Eingang
  cell(5, (r) => {
    r(W(196), 0, 0, C, C);
    r(W(120), 0, 0, C, 1); r(W(120), 16, 0, 1, C);
    r(O('#887b6d'), 1, 5, 15, 2); r(O(DARK), 1, 7, 15, 1);
    r(O(DARK), 3, 8, 11, 24); r(O('#6c6157'), 4, 9, 9, 23); r(G('#d9922c'), 5, 10, 3, 17); r(G('#d9922c'), 9, 10, 3, 17);
    win(r, 19, 9, 11, 10);
    r(O('#875180'), 18, 23, 8, 3); r(O('#6a9ac0'), 21, 22, 5, 3);
    r(O('#524942'), 14, 28, 18, 4);
  });
  // 6 Büro
  cell(6, (r) => {
    r(O('#524942'), 0, 0, C, C);
    for (let x = 0; x < C; x += 8) { r(G('#2a4a6c'), x + 1, 5, 7, 22); r(G('#6a93b4'), x + 1, 7, 4, 5); r(G('#1c2a40'), x + 1, 5, 7, 1); }
    r(O('#887b6d'), 0, 0, C, 3); r(O(DARK), 0, 3, C, 1); r(O('#6c6157'), 0, 27, C, 5);
  });
  // 7 Büro-Erdgeschoss
  cell(7, (r) => {
    r(O('#3a332f'), 0, 0, C, C);
    for (let x = 0; x < C; x += 11) { r(G('#365a80'), x + 1, 4, 9, 25); r(G('#a9c8d6'), x + 2, 6, 3, 8); r(G('#a8661f'), x + 1, 20, 9, 9); }
    r(O('#a59684'), 0, 0, C, 2); r(O(DARK), 0, 2, C, 1);
  });
  // 8 Ziegelhalle
  cell(8, (r) => {
    bricks(r, '#984231', '#53241c', '#b95a40');
    r(O('#dfc594'), 6, 5, 20, 2); r(O(DARK), 7, 7, 18, 18);
    for (let x = 8; x < 24; x += 4) for (let y = 8; y < 24; y += 4) r(G((x + y) % 3 ? '#2f4a66' : '#6a93b4'), x, y, 3, 3);
    r(O('#c9a871'), 6, 25, 20, 2);
  });
  // 9 Einfamilienhaus mit Läden
  cell(9, (r) => {
    r(W(226), 0, 0, C, C);
    r(O(DARK), 4, 8, 24, 15); r(O('#42592a'), 5, 9, 4, 13); r(O('#42592a'), 23, 9, 4, 13);
    for (let y = 10; y < 22; y += 2) { r(O('#2c4020'), 5, y, 4, 1); r(O('#2c4020'), 23, y, 4, 1); }
    win(r, 10, 9, 12, 13); sill(r, 8, 23, 16);
  });
  // 10 Kirche
  cell(10, (r) => {
    bricks(r, '#984231', '#53241c', '#b95a40');
    r(O('#dfc594'), 10, 3, 12, 29); r(O(DARK), 11, 5, 10, 26);
    r(G('#54335f'), 12, 7, 3, 23); r(G('#3a659a'), 17, 7, 3, 23); r(G('#c2352a'), 12, 13, 3, 4); r(G('#f2bd48'), 17, 18, 3, 4);
  });
  // 11 Garage / Brandwand
  cell(11, (r) => {
    r(W(196), 0, 0, C, C); r(W(150), 0, 0, C, 1);
    r(O(DARK), 3, 9, 26, 23); r(O('#6c6157'), 4, 10, 24, 22);
    for (let y = 13; y < C; y += 4) { r(O('#3a332f'), 4, y, 24, 1); r(O('#887b6d'), 4, y + 1, 24, 1); }
    r(O('#3a659a'), 7, 20, 9, 5); r(O('#c98a9c'), 13, 22, 8, 4);
  });
  // 12 Neubau
  cell(12, (r) => {
    r(W(224), 0, 0, C, C); r(W(150), 0, 0, C, 1);
    win(r, 4, 4, 24, 24, '#3a332f');
    r(O(DARK), 2, 20, 28, 1); r(G('#6a93b4'), 3, 21, 26, 7); r(G('#a9c8d6'), 5, 22, 5, 5); r(O(DARK), 2, 28, 28, 1);
  });
  // 13 Sandstein
  cell(13, (r) => {
    r(W(214), 0, 0, C, C);
    for (let y = 5; y < C; y += 5) { r(W(150), 0, y, C, 1); for (let x = (y % 2) * 5; x < C; x += 10) r(W(150), x, y, 1, 5); }
    cornice(r);
    r(W(255), 8, 5, 16, 3);
    win(r, 10, 8, 12, 18, '#c9a871'); sill(r, 8, 27, 16);
  });
  // 14 Blechhalle
  cell(14, (r) => {
    r(O('#887b6d'), 0, 0, C, C);
    for (let x = 0; x < C; x += 4) { r(O('#a59684'), x, 0, 1, C); r(O('#524942'), x + 3, 0, 1, C); }
    r(O(DARK), 0, 4, C, 6); r(G('#6a93b4'), 0, 5, C, 4);
    r(O('#984231'), 0, 28, C, 4);
  });
  // 15 Klinker-Altbau
  cell(15, (r) => {
    bricks(r, '#8a3b2b', '#47201a', '#a94f38');
    r(O('#dfc594'), 8, 5, 16, 2);
    win(r, 10, 8, 12, 17); r(O('#dfc594'), 8, 26, 16, 2); r(O(DARK), 8, 28, 16, 1);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.premultiplyAlpha = false;
  tex.needsUpdate = true;
  cached = tex;
  return tex;
}
