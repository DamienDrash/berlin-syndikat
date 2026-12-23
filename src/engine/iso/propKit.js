import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { S } from './surfaceCodes.js';

// Requisiten-Baukasten: kleine Geometrien aus Kästen, Zylindern und Laubballen mit Eckpunktfarben
// und Materialkennung. Straße und Innenräume verwenden dieselben Teile. Vorne = +z, Boden = y 0.
export class Kit {
  constructor() { this.parts = []; }

  _add(g, color, code) {
    if (g.index) g = g.toNonIndexed();
    const n = g.attributes.position.count;
    const c = new THREE.Color(color);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(n).fill(code), 1));
    this.parts.push(g);
    return this;
  }

  // Mitte unten bei (x, y, z)
  box(w, h, d, x, y, z, color, code = S.PLAIN, rotY = 0, rotX = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotX) g.rotateX(rotX);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y + h / 2, z);
    return this._add(g, color, code);
  }

  cyl(rTop, rBottom, h, x, y, z, color, code = S.PLAIN, seg = 8, axis = 'y') {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(x, y + (axis === 'y' ? h / 2 : rBottom), z);
    return this._add(g, color, code);
  }

  leaf(r, x, y, z, color = '#5d7535', sy = 0.85) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.setAttribute('normal', g.attributes.position.clone());
    g.normalizeNormals();
    g.scale(1, sy, 1);
    g.setAttribute('normal', g.attributes.normal);
    g.translate(x, y, z);
    return this._add(g, color, S.LEAF);
  }

  // Anderes Teil an eine Stelle setzen
  put(kit, x, y, z, rotY = 0) {
    kit.parts.forEach((p) => {
      const g = p.clone();
      if (rotY) g.rotateY(rotY);
      g.translate(x, y, z);
      this.parts.push(g);
    });
    return this;
  }

  geometry() {
    const g = mergeGeometries(this.parts, false);
    g.computeBoundingSphere();
    return g;
  }
}

const WOOD = '#9a6436', WOOD_D = '#6b4128', IRON = '#2f302c', RED = '#b03a2a';

export const PARTS = {
  crate(w = 1.1, h = 0.75, d = 0.9, color = WOOD) {
    const k = new Kit();
    k.box(w, h, d, 0, 0, 0, color, S.WOOD);
    const p = 0.1;
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => k.box(p, h + 0.06, p, sx * w / 2, 0, sz * d / 2, WOOD_D)));
    k.box(w * 0.86, 0.02, d * 0.82, 0, h, 0, '#44291b');
    return k;
  },
  fruit(colors = ['#c2352a', '#d9922c', '#7f9244']) {
    const k = new Kit();
    // schräg gestellte Obstkisten auf einem Bock
    k.box(2.3, 0.55, 0.9, 0, 0, 0, WOOD_D, S.WOOD);
    colors.forEach((c, i) => {
      const x = (i - 1) * 0.76;
      k.box(0.72, 0.3, 0.95, x, 0.55, 0.02, WOOD, S.WOOD);
      k.box(0.6, 0.1, 0.82, x, 0.81, 0.02, '#44291b');
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        k.box(0.17, 0.15, 0.2, x - 0.2 + a * 0.2, 0.86 + ((a + b) % 2) * 0.05, -0.26 + b * 0.27, c, S.PLAIN, 0.3 * (a - b));
      }
    });
    return k;
  },
  planter() {
    const k = new Kit();
    k.box(1.5, 0.75, 0.85, 0, 0, 0, '#a5583a', S.BRICK);
    k.box(1.66, 0.14, 1.0, 0, 0.72, 0, '#c9a871');
    k.leaf(0.52, -0.4, 1.2, 0, '#5d7535').leaf(0.62, 0.3, 1.32, 0, '#4c6531').leaf(0.3, 0.62, 1.05, 0.28, '#8a8c40');
    [[-0.5, 1.5, 0.35], [0.05, 1.55, 0.48], [0.5, 1.7, 0.42]].forEach(([x, y, z]) => k.box(0.16, 0.16, 0.16, x, y, z, '#e3603f'));
    return k;
  },
  bin(color = '#3f4a35') {
    const k = new Kit();
    k.box(0.8, 1.25, 0.8, 0, 0.12, 0, color, S.METAL);
    k.box(0.9, 0.16, 0.92, 0, 1.37, 0.02, color);
    k.box(0.6, 0.08, 0.1, 0, 1.3, -0.5, '#1f1410');
    [-0.34, 0.34].forEach((x) => k.cyl(0.14, 0.14, 0.12, x, 0, -0.3, '#1f1410', S.PLAIN, 8, 'x'));
    return k;
  },
  barrel(color = '#6c6157') {
    const k = new Kit();
    k.cyl(0.55, 0.55, 1.4, 0, 0, 0, color, S.METAL, 10);
    [0.08, 0.68, 1.28].forEach((y) => k.cyl(0.6, 0.6, 0.1, 0, y, 0, '#3a332f', S.PLAIN, 10));
    k.cyl(0.46, 0.46, 0.03, 0, 1.4, 0, '#1f1410', S.PLAIN, 10);
    return k;
  },
  bottles(colors, w = 1, n = 6) {
    const k = new Kit();
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n), c = colors[i % colors.length];
      k.box(0.13, 0.3, 0.13, x, 0, 0, c).box(0.06, 0.13, 0.06, x, 0.3, 0, c);
    }
    return k;
  },
  chair(color = '#7a4b2a') {
    const k = new Kit();
    k.box(0.85, 0.12, 0.85, 0, 0.75, 0, color, S.WOOD);
    k.box(0.85, 0.95, 0.12, 0, 0.87, -0.38, color, S.WOOD);
    [-0.34, 0.34].forEach((x) => [-0.34, 0.34].forEach((z) => k.box(0.11, 0.75, 0.11, x, 0, z, WOOD_D)));
    return k;
  },
  bulb() {
    const k = new Kit();
    k.cyl(0.18, 0.6, 0.38, 0, 0, 0, '#42592a', S.METAL, 10).box(0.2, 0.14, 0.2, 0, -0.12, 0, '#ffdf7e', S.GLOW);
    return k;
  }
};

// Straßenrequisiten, Reihenfolge wie PROP in propPlacement.js
export function streetPropKits() {
  const lamp = new Kit();
  lamp.box(0.62, 0.5, 0.62, 0, 0, 0, '#3b3a34').cyl(0.12, 0.17, 5.4, 0, 0.5, 0, IRON, S.METAL, 6);
  lamp.box(0.3, 0.12, 0.3, 0, 2.4, 0, '#4a4b43').box(0.12, 0.12, 1.25, 0, 5.75, 0.5, IRON);
  lamp.box(0.07, 0.07, 0.8, 0, 5.3, 0.4, IRON, S.PLAIN, 0, -0.6);
  lamp.cyl(0.14, 0.52, 0.3, 0, 5.5, 1.05, '#3f4a35', S.METAL, 8).box(0.44, 0.3, 0.44, 0, 5.22, 1.05, '#ffe08a', S.GLOW);

  const poller = new Kit();
  poller.cyl(0.15, 0.17, 1.0, 0, 0, 0, '#4a2c26', S.PLAIN, 6).cyl(0.2, 0.2, 0.14, 0, 0.98, 0, '#b03a2a', S.PLAIN, 6);
  poller.cyl(0.18, 0.18, 0.13, 0, 0.7, 0, '#e6d6b2', S.PLAIN, 6);

  const kisten = new Kit();
  kisten.put(PARTS.crate(), -0.5, 0, 0).put(PARTS.crate(1.0, 0.7, 0.85, '#ab7440'), 0.72, 0, 0.05, 0.2);
  kisten.put(PARTS.crate(0.95, 0.65, 0.8, '#8a5a34'), -0.35, 0.76, -0.02, -0.15);
  kisten.put(PARTS.bottles(['#42592a', '#5d7535', '#a8661f'], 0.8, 5), 0.72, 0.6, 0.05, 0.2);

  const tonnen = new Kit();
  tonnen.put(PARTS.bin('#4a4038'), -0.95, 0, 0).put(PARTS.bin('#3a5a78'), 0, 0, 0, 0.06).put(PARTS.bin('#b58a2c'), 0.95, 0, 0.04, -0.05);
  tonnen.box(0.5, 0.45, 0.4, 1.6, 0, 0.25, '#2f2a2c', S.PLAIN, 0.5);

  const kasten = new Kit();
  kasten.box(1.7, 1.5, 0.7, 0, 0.12, 0, '#8d8a72', S.METAL).box(1.8, 0.14, 0.8, 0, 1.6, 0, '#6c6157').box(1.6, 0.14, 0.6, 0, 0, 0, '#3a332f');
  kasten.box(0.05, 1.3, 0.03, 0, 0.2, 0.36, '#3a332f').box(0.7, 0.3, 0.03, -0.35, 0.6, 0.36, '#c2352a', S.PLAIN).box(0.3, 0.5, 0.04, 0.1, 0.5, 0.36, '#6a9ac0');
  kasten.box(0.4, 0.55, 0.03, 0.52, 0.85, 0.36, '#e6d6b2').box(0.28, 0.12, 0.04, 0.52, 1.15, 0.36, '#c2352a');

  const saeule = new Kit();
  saeule.cyl(0.95, 0.95, 0.35, 0, 0, 0, '#524942', S.PLAIN, 12).cyl(0.82, 0.82, 3.0, 0, 0.35, 0, '#d8c49a', S.PLASTER, 12);
  saeule.cyl(0.98, 0.98, 0.24, 0, 3.35, 0, '#42592a', S.PLAIN, 12).cyl(0.16, 0.85, 0.5, 0, 3.59, 0, '#5d7535', S.METAL, 12);
  [['#c2352a', 0.2, 1.1], ['#3a659a', 1.35, 1.6], ['#f2bd48', 2.5, 0.9], ['#875180', 3.6, 1.5], ['#e3603f', 4.7, 1.0], ['#5e958c', 5.6, 1.9]].forEach(([c, a, y]) => {
    saeule.box(0.72, 1.1, 0.06, Math.sin(a) * 0.8, y, Math.cos(a) * 0.8, c, S.PLAIN, a);
    saeule.box(0.5, 0.2, 0.08, Math.sin(a) * 0.8, y + 0.75, Math.cos(a) * 0.8, '#f0deb6', S.PLAIN, a);
  });

  // Markise: Breite 3,4 m (eine Fensterachse), wird je Laden gestreckt
  const markise = (color) => {
    const m = new Kit();
    for (let i = 0; i < 6; i++) {
      const c = i % 2 ? '#e6d6b2' : color;
      const x = -1.7 + (i + 0.5) * (3.4 / 6);
      m.box(3.4 / 6, 0.08, 1.7, x, 3.12, 0.76, c, S.STOFF, 0, 0.42).box(3.4 / 6, 0.34, 0.07, x, 2.48, 1.53, c, S.STOFF);
    }
    return m;
  };

  const bank = new Kit();
  [-0.95, 0.95].forEach((x) => bank.box(0.14, 0.62, 0.7, x, 0, 0, IRON).box(0.12, 0.75, 0.12, x, 0.62, -0.32, IRON));
  [-0.22, 0.02, 0.26].forEach((z) => bank.box(2.3, 0.1, 0.2, 0, 0.62, z, WOOD, S.PLAIN));
  [0.9, 1.18].forEach((y) => bank.box(2.3, 0.2, 0.09, 0, y, -0.3, WOOD, S.PLAIN));

  const beet = new Kit();
  beet.box(3.4, 0.28, 1.7, 0, 0, 0, '#a59684', S.PLAIN).box(3.1, 0.1, 1.4, 0, 0.24, 0, '#44291b');
  for (let i = 0; i < 18; i++) {
    const x = -1.35 + (i % 6) * 0.54, z = -0.45 + Math.floor(i / 6) * 0.45, h = 0.3 + ((i * 7) % 5) * 0.07;
    beet.box(0.12, h, 0.12, x, 0.3, z, '#567033').box(0.3, 0.2, 0.3, x, 0.3 + h, z, ['#e0523a', '#f2bd48', '#c98a9c', '#fbf1d6'][(i * 5) % 4], S.PLAIN, i);
  }

  const busch = new Kit();
  busch.leaf(0.95, 0, 0.6, 0, '#4c6531').leaf(0.7, 0.85, 0.45, 0.3, '#5d7535').leaf(0.62, -0.75, 0.42, 0.35, '#6f883d').leaf(0.5, 0.2, 1.15, -0.2, '#6f883d');

  const schilf = new Kit();
  for (let i = 0; i < 13; i++) {
    const x = -1.2 + (i % 7) * 0.4 + (i > 6 ? 0.2 : 0), z = i > 6 ? -0.35 : 0.1, h = 1.1 + ((i * 5) % 4) * 0.28;
    schilf.box(0.13, h, 0.13, x, 0, z, i % 3 ? '#6f883d' : '#8d9f4b', S.PLAIN, i, ((i % 3) - 1) * 0.1);
    if (i % 2) schilf.box(0.19, 0.42, 0.19, x, h, z, '#7a4b2a');
  }

  const gelaender = new Kit();
  [-1.5, 0].forEach((x) => gelaender.box(0.16, 1.15, 0.16, x, 0, 0, '#42592a'));
  [0.55, 1.05].forEach((y) => gelaender.box(3, 0.1, 0.1, 0, y, 0, '#3f4a35'));
  for (let i = 0; i < 6; i++) gelaender.box(0.06, 0.5, 0.06, -1.25 + i * 0.5, 0.58, 0, '#3f4a35');

  const korb = new Kit();
  korb.cyl(0.32, 0.26, 0.85, 0, 0.15, 0, '#b8661f', S.METAL, 8).cyl(0.25, 0.25, 0.04, 0, 1.0, 0, '#1f1410', S.PLAIN, 8).box(0.12, 1.2, 0.12, 0, 0, -0.34, IRON);

  return [lamp, poller, PARTS.planter(), kisten, PARTS.fruit(), tonnen, kasten, saeule, markise(RED), bank, markise('#4c6531'), markise('#b8752a'),
    beet, busch, schilf, gelaender, korb];
}
