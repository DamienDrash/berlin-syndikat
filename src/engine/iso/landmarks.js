import * as THREE from 'three';
import { Kit } from './propKit.js';
import { S } from './surfaceCodes.js';
import { SITES, LANDMARK_ID, STONE_CAP } from './landmarkSites.js';

// Modelle der Wahrzeichen aus dem Requisiten-Baukasten, maßstäblich auf die echten Grundrisse gesetzt.
const SAND = '#cdb98c', SAND_D = '#a59067', COPPER = '#5e958c', GOLD = '#e8b040', DARK = '#2b1b14';

function fernsehturm() {
  const k = new Kit();
  k.cyl(15, 16, 1.2, 0, 0, 0, '#887b6d', S.COBBLE, 20);
  // Betonschaft, nach oben schlanker, mit dunklen Lichtschlitzen
  [[14.5, 9.5, 0, 24], [9.5, 7.2, 24, 50], [7.2, 5.8, 74, 60], [5.8, 5, 134, 60]].forEach(([a, b, y, h]) => k.cyl(b, a, h, 0, y, 0, '#c0b29d', S.PLASTER, 16));
  for (let y = 30; y < 190; y += 7) [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a) => k.box(0.9, 2.2, 1.4, Math.sin(a) * (8.7 - y * 0.02), y, Math.cos(a) * (8.7 - y * 0.02), DARK, S.PLAIN, a));
  // Kugel aus Metallplatten mit zwei Fensterbändern
  for (let i = 0; i < 8; i++) {
    const a0 = -Math.PI / 2 + (i / 8) * Math.PI, a1 = a0 + Math.PI / 8;
    const band = i === 3 || i === 4;
    k.cyl(Math.max(0.5, Math.cos(a1) * 16), Math.max(0.5, Math.cos(a0) * 16), (Math.sin(a1) - Math.sin(a0)) * 16, 0, 207 + Math.sin(a0) * 16, 0, i % 2 ? '#c0b29d' : '#a59684', S.METAL, 20);
    if (band) k.cyl(16.2, 16.2, 1.6, 0, 207 + (i === 3 ? -3.4 : 1.8), 0, '#ffdf7e', S.GLOW, 20);
  }
  k.cyl(3.6, 4.4, 14, 0, 222, 0, '#a59684', S.METAL, 12);
  for (let i = 0; i < 12; i++) k.cyl(2.4 - i * 0.14, 2.5 - i * 0.14, 11, 0, 236 + i * 11, 0, i % 2 ? '#e6d6b2' : '#bd2f26', S.PLAIN, 8);
  return k;
}

function tor() {
  // Längsachse = x, 34 m breit, sechs Säulenpaare und fünf Durchfahrten
  const k = new Kit();
  k.box(35, 0.5, 13.5, 0, 0, 0, SAND_D, S.BRICK);
  const xs = [-15.2, -9.6, -3.7, 3.7, 9.6, 15.2];
  xs.forEach((x) => {
    k.box(1.3, 13.2, 7.5, x, 0.5, 0, SAND, S.BRICK);
    [-4.9, 4.9].forEach((z) => {
      k.box(2.5, 0.7, 2.5, x, 0.5, z, SAND_D);
      k.cyl(0.88, 1.05, 11.6, x, 1.2, z, SAND, S.PLASTER, 10);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        k.box(0.16, 11.2, 0.16, x + Math.sin(a) * 0.96, 1.3, z + Math.cos(a) * 0.96, SAND_D);
      }
      k.cyl(1.35, 0.95, 0.5, x, 12.7, z, SAND_D, S.PLAIN, 10).box(2.6, 0.45, 2.6, x, 13.2, z, SAND);
    });
  });
  k.box(33.6, 1.3, 12.8, 0, 13.6, 0, SAND, S.PLASTER).box(33.9, 1.5, 13, 0, 14.9, 0, '#bda87a', S.PLASTER).box(35, 0.6, 14, 0, 16.4, 0, SAND);
  for (let x = -16; x <= 16; x += 1.6) [-6.55, 6.55].forEach((z) => k.box(0.7, 1.4, 0.16, x, 14.95, z, SAND_D));
  k.box(23, 2.9, 9.6, 0, 17, 0, SAND, S.BRICK).box(24, 0.5, 10.4, 0, 19.9, 0, SAND_D).box(10, 1, 6.5, 0, 20.4, 0, SAND);
  [-5, 5].forEach((z) => k.box(13, 1.5, 0.2, 0, 17.7, z * 0.98, SAND_D));
  // Quadriga blickt nach Osten in die Stadt (lokal -z)
  [-2.4, -0.8, 0.8, 2.4].forEach((x) => {
    k.box(0.75, 1.15, 2.5, x, 22.5, -1.6, COPPER).box(0.55, 1.5, 0.65, x, 23.2, -2.9, COPPER, S.PLAIN, 0, 0.35).box(0.45, 0.5, 1.0, x, 24.4, -3.5, COPPER);
    [-0.25, 0.25].forEach((dx) => [-2.6, -0.7].forEach((z) => k.box(0.2, 1.2, 0.2, x + dx, 21.4, z, '#3b7074')));
    k.box(0.18, 1.0, 0.3, x, 22.1, -0.2, '#3b7074');
  });
  k.box(2.2, 1.3, 1.5, 0, 21.9, 1.4, COPPER).box(0.9, 2.4, 0.8, 0, 22.5, 1.5, '#94bda8').box(0.55, 0.55, 0.55, 0, 24.9, 1.5, '#94bda8');
  [-1.35, 1.35].forEach((x) => { k.cyl(0.75, 0.75, 0.2, x, 21.4, 1.4, '#3b7074', S.PLAIN, 10, 'x'); k.box(1.1, 1.7, 0.18, x * 0.75, 23.3, 2.0, COPPER, S.PLAIN, x * 0.3); });
  k.box(0.14, 4.2, 0.14, 0.75, 22.3, 1.0, '#3b7074').cyl(0.55, 0.55, 0.16, 0.75, 25.9, 1.0, GOLD, S.PLAIN, 8, 'z').box(1.1, 0.35, 0.2, 0.75, 27, 1.0, '#3b7074');
  return k;
}

function siegessaeule() {
  const k = new Kit();
  // Runde Terrasse auf dem echten Grundriss, darauf Sockel, Säulenhalle, Säule mit Goldringen
  k.cyl(29.6, 30, 0.7, 0, 0, 0, '#a59684', S.BRICK, 32).cyl(28.4, 28.6, 0.7, 0, 0.7, 0, '#887b6d', S.COBBLE, 32);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    if (i % 12 === 0) continue;
    k.box(0.5, 1.2, 0.5, Math.sin(a) * 27.9, 1.4, Math.cos(a) * 27.9, '#c0b29d').box(3.7, 0.25, 0.6, Math.sin(a) * 27.9, 2.6, Math.cos(a) * 27.9, '#dfc594', S.PLAIN, a);
  }
  [0, 1, 2, 3].forEach((i) => {
    const a = i * Math.PI / 2 + Math.PI / 4;
    k.cyl(3.6, 3.8, 0.9, Math.sin(a) * 20, 1.4, Math.cos(a) * 20, '#887b6d', S.PLAIN, 12);
    k.leaf(1.9, Math.sin(a) * 20, 3, Math.cos(a) * 20, '#5d7535').leaf(1.4, Math.sin(a) * 20 + 1.6, 2.7, Math.cos(a) * 20, '#7f9244');
  });
  k.box(21, 0.8, 21, 0, 1.4, 0, '#887b6d').box(19, 6.4, 19, 0, 2.2, 0, '#8f4636', S.BRICK).box(19.8, 0.7, 19.8, 0, 8.6, 0, '#a5583a');
  [0, 1, 2, 3].forEach((i) => {
    const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a);
    k.box(13, 3.2, 0.3, s * 9.6, 3.8, c * 9.6, '#6b4a34', S.PLAIN, a);
    for (let j = -4; j <= 4; j++) k.box(0.7, 2.2 + (j % 2) * 0.3, 0.4, s * 9.7 + c * j * 1.35, 4.1, c * 9.7 - s * j * 1.35, '#a8661f', S.PLAIN, a);
  });
  k.cyl(5.4, 5.4, 6.2, 0, 9.3, 0, '#b95a40', S.PLASTER, 16).cyl(5.5, 5.5, 2.2, 0, 11.6, 0, GOLD, S.BRICK, 16);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.cyl(0.48, 0.55, 6.2, Math.sin(a) * 7.6, 9.3, Math.cos(a) * 7.6, '#8f4636', S.PLAIN, 6); }
  k.cyl(8.6, 8.4, 1.1, 0, 15.5, 0, '#a5583a', S.PLAIN, 16).cyl(4.4, 7.4, 0.8, 0, 16.6, 0, '#887b6d', S.PLAIN, 16);
  [[3.7, 17.4], [3.45, 27], [3.2, 36.6], [2.95, 45.4]].forEach(([r, y], i) => {
    const h = i === 3 ? 6.4 : 8.4;
    k.cyl(r - 0.15, r, h, 0, y, 0, '#c9a871', S.PLASTER, 14);
    if (i < 3) for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; k.box(0.5, 6.2, 0.5, Math.sin(a) * r, y + 1, Math.cos(a) * r, GOLD, S.PLAIN, a); }
    k.cyl(r + 0.45, r + 0.45, 1.1, 0, y + h, 0, i === 3 ? '#a59684' : GOLD, S.PLAIN, 14);
  });
  k.cyl(4.2, 3.6, 1, 0, 52.9, 0, '#a59684', S.PLAIN, 12).cyl(1.9, 2.2, 2.2, 0, 53.9, 0, '#887b6d', S.PLAIN, 10);
  // Goldene Viktoria mit Flügeln, Kranz und Feldzeichen
  k.cyl(0.95, 1.9, 4.6, 0, 56.1, 0, GOLD, S.PLAIN, 8).box(1.9, 2.1, 1.2, 0, 60.3, 0, '#ffdf7e').box(1.0, 1.2, 1.0, 0, 62.4, 0, GOLD).box(1.2, 0.5, 1.2, 0, 63.5, 0, '#d9922c');
  [-1, 1].forEach((s) => k.box(2.7, 3.4, 0.35, s * 2, 60, 1.0, GOLD, S.PLAIN, s * 0.45).box(1.4, 2.0, 0.3, s * 3.5, 61.9, 1.5, '#ffdf7e', S.PLAIN, s * 0.45));
  k.box(0.5, 0.5, 2.2, 1.0, 62.1, -1.2, GOLD).cyl(0.9, 0.9, 0.3, 1.0, 61.9, -2.6, '#ffdf7e', S.PLAIN, 10, 'z').box(0.25, 7.5, 0.25, -1.3, 58.5, -1.0, '#d9922c').box(1.2, 0.8, 0.25, -1.3, 65.4, -1.0, GOLD);
  return k;
}

function gedaechtnis() {
  // Turmruine: Längsachse = x (Westfassade bei -x), Turm mit abgebrochener Spitze
  const k = new Kit(), stone = '#a89472', dark = '#7d6c52';
  k.box(36.5, 1.2, 21.5, 0, 0, 0, dark, S.BRICK).box(34, 13, 19, 1, 1.2, 0, stone, S.BRICK).box(35, 0.7, 20, 1, 14.2, 0, dark);
  k.box(15.5, 40, 15.5, -4, 1.2, 0, stone, S.BRICK);
  const arch = (x, y, z, w, h, side) => { // Fensternische mit hellem Gewände
    const on = side === 'z';
    k.box(on ? w + 0.9 : 0.3, h + 0.5, on ? 0.3 : w + 0.9, x, y - 0.2, z, '#c9b48a');
    k.box(on ? w : 0.5, h, on ? 0.5 : w, x, y, z, DARK);
  };
  [-7.8, 7.8].forEach((z) => {
    [-8.4, -4, 0.4].forEach((x) => { arch(x, 19, z, 2, 7, 'z'); arch(x, 29, z, 2, 8.5, 'z'); });
    [-11, 5, 10, 15].forEach((x) => arch(x, 4, z * 1.23, 2.2, 6.5, 'z'));
  });
  [-11.8, 3.8].forEach((x) => [-4.4, 0, 4.4].forEach((z) => { arch(x, 19, z, 2, 7, 'x'); arch(x, 29, z, 2, 8.5, 'x'); }));
  arch(-16.1, 2, 0, 4.5, 8, 'x');
  k.box(16.6, 0.8, 16.6, -4, 27, 0, dark).box(17, 1, 17, -4, 41.2, 0, dark);
  // Uhren und Ecktürmchen
  [[0, 7.9], [0, -7.9]].forEach(([, z]) => k.cyl(1.7, 1.7, 0.4, -4, 36.8, z, '#f0deb6', S.PLAIN, 12, 'z').box(0.25, 1.4, 0.5, -4, 38.4, z, DARK));
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => k.cyl(1.5, 1.7, 9, -4 + a * 7.2, 38, b * 7.2, stone, S.BRICK, 8).cyl(0.15, 1.9, 6.5, -4 + a * 7.2, 47, b * 7.2, '#49554a', S.TILE_ROOF, 8)));
  k.cyl(5.2, 7, 11, -4, 42.2, 0, stone, S.BRICK, 8).cyl(3.7, 5.2, 8, -4, 53.2, 0, '#8b7a5c', S.BRICK, 8);
  // zerborstener Rand
  [[0, 6.4], [0.8, 3.2], [1.6, 7.6], [2.5, 2.4], [3.3, 5], [4.1, 8.8], [4.9, 3.8], [5.6, 5.8]].forEach(([a, h]) => k.box(2.5, h, 1.3, -4 + Math.sin(a) * 3.1, 61, Math.cos(a) * 3.1, '#8b7a5c', S.BRICK, a));
  k.cyl(3, 3, 0.4, -4, 61, 0, '#120c0a', S.PLAIN, 8);
  return k;
}

const MODELS = { fernsehturm: [fernsehturm, 0], tor: [tor, -84], siegessaeule: [siegessaeule, 0], gedaechtnis: [gedaechtnis, 81] };

export function buildLandmarks(scene, material) {
  const out = {};
  SITES.forEach((s, i) => {
    if (!s.model) return;
    const [make, deg] = MODELS[s.model];
    const geo = make().geometry();
    geo.setAttribute('aBld', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(LANDMARK_ID + i), 1));
    const cell = geo.attributes.aCell.array;
    for (let j = 0; j < cell.length; j++) cell[j] += STONE_CAP;
    const m = new THREE.Mesh(geo, material);
    m.position.set(s.x, 0, s.z);
    m.rotation.y = deg * Math.PI / 180;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    out[s.model] = m;
  });
  return out;
}
