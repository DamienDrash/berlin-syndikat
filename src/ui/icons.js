// Pixel-Symbole: jedes Symbol ist ein kleines Raster aus Farbbuchstaben.
// Gezeichnet als SVG mit scharfen Kanten, damit es in jeder Größe pixelgenau bleibt.

const PAL = {
  k: '#3a2614', // Kontur (dunkles Braun statt Schwarz – wärmer)
  w: '#fff6df', l: '#d9ccb4', d: '#8c8172',
  y: '#f6c945', Y: '#c98a17',
  g: '#79b24a', G: '#3f7a2c',
  r: '#d9533b', R: '#8e2a1c',
  b: '#6bb3dd', B: '#2f6c99',
  s: '#f2c48d', S: '#c98f5a',
  n: '#a86b36', N: '#6b4223',
  p: '#b779c9', o: '#f08a3c'
};

const ICONS = {
  cash: [
    '..........',
    'kkkkkkkkkk',
    'kggggggggk',
    'kgGgwwgGgk',
    'kggwGGwggk',
    'kgGgwwgGgk',
    'kggggggggk',
    'kkkkkkkkkk',
    '..........',
    '..........'
  ],
  bank: [
    '..kkkkkk..',
    '.kyyyyyyk.',
    '.kYyyyyYk.',
    '.kkkkkkkk.',
    '.kyyyyyyk.',
    '.kYyyyyYk.',
    '.kkkkkkkk.',
    '.kyyyyyyk.',
    '.kYYYYYYk.',
    '..kkkkkk..'
  ],
  star: [
    '....kk....',
    '...kyyk...',
    '...kyyk...',
    'kkkkyykkkk',
    'kyyyyyyyyk',
    '.kyyyyyyk.',
    '..kyyyyk..',
    '.kyyYYyyk.',
    '.kyk..kyk.',
    '.kk....kk.'
  ],
  starEmpty: [
    '....kk....',
    '...kddk...',
    '...kddk...',
    'kkkkddkkkk',
    'kddddddddk',
    '.kddddddk.',
    '..kddddk..',
    '.kddkkddk.',
    '.kdk..kdk.',
    '.kk....kk.'
  ],
  crew: [
    '.kkk......',
    '.ksk..kkk.',
    '.kkk..ksk.',
    'kbbbk.kkk.',
    'kbbbkkrrrk',
    'kbbbkkrrrk',
    '.kkk.krrrk',
    '.k.k..kkk.',
    '.k.k..k.k.',
    '..........'
  ],
  flag: [
    '.kk.......',
    '.knkkkkk..',
    '.knrrrrrk.',
    '.knrRrrrk.',
    '.knrrrrk..',
    '.knkkkk...',
    '.knk......',
    '.knk......',
    'kkkkk.....',
    '..........'
  ],
  badge: [
    'kkkkkkkkkk',
    'kbbbbbbbbk',
    'kbbbyybbbk',
    'kbbyyyybbk',
    'kbbbyybbbk',
    '.kbbbbbbk.',
    '.kBbbbbBk.',
    '..kBbbBk..',
    '...kBBk...',
    '....kk....'
  ],
  sun: [
    '....y.....',
    '.y..y..y..',
    '..kkkkk...',
    '.kyyyyyk..',
    'ykyyyyyky.',
    '.kyyyyyk..',
    '..kkkkk...',
    '.y..y..y..',
    '....y.....',
    '..........'
  ],
  moon: [
    '...kkkk...',
    '..kwwwk...',
    '.kwwwk....',
    '.kwwk.....',
    '.kwwk.....',
    '.kwwwk....',
    '..kwwwkkk.',
    '...kkkkk..',
    '..........',
    '..........'
  ],
  w_bewoelkt: [
    '..........',
    '..........',
    '...kkkk...',
    '..kwwwwk..',
    '.kwwwwwkk.',
    'kwwwwwwwlk',
    'kllllllllk',
    '.kkkkkkkk.',
    '..........',
    '..........'
  ],
  w_regen: [
    '...kkkk...',
    '..kwwwwk..',
    '.kwwwwwkk.',
    'kwwwwwwwlk',
    'kllllllllk',
    '.kkkkkkkk.',
    '..........',
    '.b..b..b..',
    'b..b..b...',
    '..........'
  ],
  w_gewitter: [
    '...kkkk...',
    '..kllllk..',
    '.klllllkk.',
    'kddddddddk',
    'kddddddddk',
    '.kkkkkkkk.',
    '....yy....',
    '...yyy....',
    '....y.....',
    '...y......'
  ],
  w_nebel: [
    '..........',
    '..lllll...',
    '.kkkkkkk..',
    '..........',
    'llllllll..',
    '.kkkkkkkk.',
    '..........',
    '.llllllll.',
    '..kkkkkk..',
    '..........'
  ],
  w_schnee: [
    '...kkkk...',
    '..kwwwwk..',
    '.kwwwwwkk.',
    'kwwwwwwwlk',
    'kllllllllk',
    '.kkkkkkkk.',
    '..........',
    '.w..w..w..',
    '...w..w...',
    '.w..w..w..'
  ],
  book: [
    'kkkkkkkkk.',
    'krrrrrrrkk',
    'krRRRRRrkw',
    'krrrrrrrkw',
    'krryyyrrkw',
    'krrrrrrrkw',
    'krrrrrrrkw',
    'krrrrrrrkw',
    'kkkkkkkkkw',
    '.wwwwwwwww'
  ],
  map: [
    'kkk.kkk.kk',
    'kwkkwwkkwk',
    'kwwkwwkwwk',
    'kwrkwwkwwk',
    'kwwkwgkwwk',
    'kwwkwwkgwk',
    'kwwkwwkwwk',
    'kwkkwwkkwk',
    'kkk.kkk.kk',
    '..........'
  ],
  street: [
    '....kkk...',
    '....ksk...',
    '....kkk...',
    '...kbbbk..',
    '..kbbbbbk.',
    '..kkbbbkk.',
    '...kNkNk..',
    '..kNk.kNk.',
    '..kk...kk.',
    '..........'
  ],
  menu: [
    '..........',
    'kkkkkkkkkk',
    'kwwwwwwwwk',
    'kkkkkkkkkk',
    'kwwwwwwwwk',
    'kkkkkkkkkk',
    'kwwwwwwwwk',
    'kkkkkkkkkk',
    '..........',
    '..........'
  ],
  save: [
    'kkkkkkkkk.',
    'kBkwwwkBkk',
    'kBkwwwkBBk',
    'kBkkkkkBBk',
    'kBBBBBBBBk',
    'kBwwwwwwBk',
    'kBwkkkkwBk',
    'kBwwwwwwBk',
    'kkkkkkkkkk',
    '..........'
  ],
  sound: [
    '.....k....',
    '....kk..k.',
    'kkkkwk.k..',
    'kwwwwk..k.',
    'kwwwwk.k.k',
    'kwwwwk..k.',
    'kkkkwk.k..',
    '....kk..k.',
    '.....k....',
    '..........'
  ],
  mute: [
    '.....k....',
    '....kk....',
    'kkkkwk.r.r',
    'kwwwwk..r.',
    'kwwwwk.r.r',
    'kwwwwk....',
    'kkkkwk....',
    '....kk....',
    '.....k....',
    '..........'
  ],
  heart: [
    '..........',
    '.kk...kk..',
    'krrk.krrk.',
    'krwrkrrrk.',
    'krrrrrrrk.',
    '.krrrrrk..',
    '..krrrk...',
    '...krk....',
    '....k.....',
    '..........'
  ],
  car: [
    '..........',
    '...kkkk...',
    '..krbbrk..',
    '.krrbbrrk.',
    'krrrrrrrrk',
    'kyrrrrrryk',
    'kkkkkkkkkk',
    '.kdk..kdk.',
    '..k....k..',
    '..........'
  ],
  armor: [
    '.kkkkkkk..',
    'kbbbbbbbk.',
    'kbwbbbbbk.',
    'kbbbbbbbk.',
    'kbbbbbbbk.',
    '.kbbbbbk..',
    '..kbbbk...',
    '...kbk....',
    '....k.....',
    '..........'
  ],
  clock: [
    '..kkkkk...',
    '.kwwwwwk..',
    'kwwwkwwwk.',
    'kwwwkwwwk.',
    'kwwwkkkwk.',
    'kwwwwwwwk.',
    '.kwwwwwk..',
    '..kkkkk...',
    '..........',
    '..........'
  ],
  bang: [
    '...kkk....',
    '...kyk....',
    '...kyk....',
    '...kyk....',
    '...kyk....',
    '...kkk....',
    '...kyk....',
    '...kkk....',
    '..........',
    '..........'
  ],
  // Waffen
  faust: [
    '..........',
    '..kkkkkk..',
    '.ksksksk..',
    '.ksksksk..',
    'kssssssk..',
    'kSsssssk..',
    '.kSssssk..',
    '..kkkkk...',
    '..........',
    '..........'
  ],
  schlagring: [
    '..........',
    '.kkkkkkkk.',
    'kykykykyk.',
    'kkkkkkkkk.',
    '.kyyyyyyk.',
    '..kkkkkk..',
    '..........',
    '..........',
    '..........',
    '..........'
  ],
  messer: [
    '........k.',
    '.......klk',
    '......klk.',
    '.....klk..',
    '....klk...',
    '..kNkk....',
    '.kNNk.....',
    'kNNk......',
    'kkk.......',
    '..........'
  ],
  baseball: [
    '.......kk.',
    '......knnk',
    '.....knnnk',
    '....knnnk.',
    '...knnnk..',
    '..knnk....',
    '.kNnk.....',
    'kNNk......',
    'kkk.......',
    '..........'
  ],
  machete: [
    '......kkk.',
    '.....klllk',
    '....kllllk',
    '...klllk..',
    '..klllk...',
    '.kNkk.....',
    'kNNk......',
    'kkk.......',
    '..........',
    '..........'
  ],
  pistole: [
    '..........',
    'kkkkkkkkk.',
    'kdddddddkk',
    'kkkkkddddk',
    '....kdNkkk',
    '....kNNk..',
    '....kNNk..',
    '....kkkk..',
    '..........',
    '..........'
  ],
  revolver: [
    '..........',
    'kkkkkkk...',
    'kllllllkk.',
    'kkkkkdddk.',
    '....kdkdk.',
    '....kNNkk.',
    '...kNNk...',
    '...kkkk...',
    '..........',
    '..........'
  ],
  schrot: [
    '..........',
    '..........',
    'kkkkkkkkkk',
    'kdddddddNk',
    'kkkkkkkNNk',
    '......kNNk',
    '.......kkk',
    '..........',
    '..........',
    '..........'
  ],
  mp: [
    '..........',
    '.kkkkkkkk.',
    'kddddddddk',
    '.kkkdkkkkk',
    '...kdk.kNk',
    '...kdk.kNk',
    '...kkk.kkk',
    '..........',
    '..........',
    '..........'
  ],
  sturmgewehr: [
    '..........',
    'kkkkkkkkkk',
    'kdddddddNk',
    'kkkdkkkNNk',
    '..kdk.kNNk',
    '..kdk..kkk',
    '..kkk.....',
    '..........',
    '..........',
    '..........'
  ]
};

const cache = new Map();

// Liefert ein <svg> als Text; size in CSS-Pixeln (Vielfaches von 10 bleibt pixelgenau)
export function iconSvg(name, size = 20) {
  const key = `${name}:${size}`;
  if (cache.has(key)) return cache.get(key);
  const rows = ICONS[name] || ICONS.bang;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  let rects = '';
  rows.forEach((row, y) => {
    // gleiche Farben in einer Zeile zusammenfassen (weniger Elemente)
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let run = 1;
      while (x + run < row.length && row[x + run] === c) run++;
      if (c !== '.' && c !== ' ' && PAL[c]) rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${PAL[c]}"/>`;
      x += run;
    }
  });
  const svg = `<svg class="pxi" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  cache.set(key, svg);
  return svg;
}

// Alle <i data-icon="…"> im Dokument (oder Teilbaum) mit Symbolen füllen
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.dataset.iconDone === el.dataset.icon) return;
    el.innerHTML = iconSvg(el.dataset.icon, Number(el.dataset.size) || 20);
    el.dataset.iconDone = el.dataset.icon;
  });
}

export const ICON_NAMES = Object.keys(ICONS);
