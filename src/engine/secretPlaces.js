import * as THREE from 'three';
import { Kit, PARTS } from './iso/propKit.js';
import { S } from './iso/surfaceCodes.js';

// Frei aufgestellte Bauwerke des geheimen Berlins, für die es keinen Grundriss in der Karte gibt.
// Werden nachgeladen und stehen nur in der Szene, wenn man in der Nähe ist.
const SEE = 420;
export const RAD = { x: 6040, z: 3457, r: 17, y: 20.5 };
export const BAHNSTEIG = { x: -8584, z: -2540 };
export const LAUBEN = { x: 4325, z: 3870 };
const RUST = '#8a4a32', IRON = '#5a5650', WOOD = '#9a6436', GREEN = '#5d7535';

function wheelKit() {
  const k = new Kit(), n = 12, seg = 2 * RAD.r * Math.sin(Math.PI / n / 2) * 1.02;
  [-1.3, 1.3].forEach((x) => {
    for (let i = 0; i < n; i++) k.box(0.28, RAD.r * 2, 0.28, x, -RAD.r, 0, i % 2 ? IRON : RUST, S.METAL, 0, (i / n) * Math.PI);
    for (let i = 0; i < n * 2; i++) {
      const a = ((i + 0.5) / (n * 2)) * Math.PI * 2, r = RAD.r * 0.99;
      k.box(0.4, 0.4, seg, x, Math.cos(a) * r - 0.2, Math.sin(a) * r, RUST, S.METAL, 0, a).box(0.25, 0.25, seg * 0.62, x, Math.cos(a) * r * 0.62 - 0.12, Math.sin(a) * r * 0.62, IRON, S.METAL, 0, a);
    }
  });
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; k.box(2.9, 0.22, 0.22, 0, Math.cos(a) * RAD.r - 0.1, Math.sin(a) * RAD.r, IRON); }
  return k.cyl(1.5, 1.5, 3.4, 0, -1.5, 0, '#c9a871', S.METAL, 10, 'x');
}

function gondolaKit(color) {
  const k = new Kit().box(2.0, 1.1, 2.1, 0, -2.9, 0, color, S.METAL).box(1.7, 0.1, 1.8, 0, -1.9, 0, '#2b1b14').box(2.3, 0.22, 2.4, 0, -0.5, 0, '#e6d6b2');
  [-0.9, 0.9].forEach((x) => [-0.95, 0.95].forEach((z) => k.box(0.12, 1.5, 0.12, x, -1.9, z, IRON)));
  return k;
}

function wheelBase() {
  const k = new Kit(), h = RAD.y;
  k.box(9, 0.7, 13, 0, 0, 0, '#a59684', S.PLASTER).box(9.4, 0.25, 13.4, 0, 0.7, 0, '#7d6c52');
  const tilt = Math.atan2(5.4, h), len = Math.hypot(5.4, h);
  [-2.6, 2.6].forEach((x) => [-1, 1].forEach((s) => k.box(0.7, len, 0.7, x, 0.7 + (h - len) / 2, s * 2.7, IRON, S.METAL, 0, -tilt * s)));
  [-2.6, 2.6].forEach((x) => k.box(0.5, 0.5, 6.2, x, 8, 0, RUST, S.METAL));
  // Kassenhäuschen und umgestürzter Bauzaun
  k.box(2.6, 2.6, 2.4, 8.5, 0, 6, '#c2352a', S.WOOD).box(1.5, 1.1, 0.1, 8.5, 1.1, 7.22, '#2b1b14').box(3.3, 0.3, 3.1, 8.5, 2.6, 6, '#f2bd48').box(2.2, 0.6, 0.12, 8.5, 2.95, 7.4, '#fbf1d6');
  for (let i = 0; i < 4; i++) k.box(3, 0.1, 1.8, 13 - i * 0.7, 0.1 + i * 0.05, -3 + i * 3.2, '#8e887a', S.METAL, 0.3 * i);
  // Karussell ohne Pferde, Mast mit loser Klappe
  k.cyl(5.5, 5.8, 0.6, -16, 0, 16, '#875180', S.WOOD, 14).cyl(0.7, 0.8, 5.6, -16, 0.6, 16, '#c9a871', S.METAL, 8).cyl(0.5, 6.2, 2.6, -16, 6.2, 16, '#c2352a', S.PLAIN, 14).cyl(5.9, 5.9, 0.5, -16, 5.8, 16, '#f2bd48', S.PLAIN, 14);
  k.box(0.6, 0.9, 0.12, -16, 1.4, 16.8, '#54301e');
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; k.cyl(0.07, 0.07, 5.2, -16 + Math.sin(a) * 4.4, 0.6, 16 + Math.cos(a) * 4.4, '#e6d6b2', S.METAL, 5); }
  [[-9, 8], [10, 12], [-7, -11], [6, -9], [20, -3]].forEach(([x, z], i) => k.leaf(1.1 + (i % 3) * 0.4, x, 0.7, z, i % 2 ? GREEN : '#7f9244'));
  return k;
}

function platformKit() {
  // Längs der x-Achse: Gleis im Gestrüpp, Bahnsteig mit Dach, Bänke, leeres Schild
  const k = new Kit(), L = 56;
  k.box(L, 1.2, 8, 0, 0, 0, '#8b7a5c', S.BRICK).box(L, 0.18, 8.3, 0, 1.2, 0, '#b0a58e', S.COBBLE).box(L, 0.05, 0.4, 0, 1.38, 3.6, '#e6d6b2');
  [6.6, 8.2].forEach((z) => k.box(L + 24, 0.22, 0.18, 0, 0.3, z, '#8a5a40', S.METAL));
  for (let x = -L / 2 - 11; x <= L / 2 + 11; x += 1.9) k.box(0.55, 0.2, 3, x, 0.1, 7.4, '#4a3324', S.WOOD);
  for (let x = -21; x <= 21; x += 7) k.cyl(0.18, 0.24, 4.2, x, 1.3, 0, '#4f6458', S.METAL, 8).box(0.3, 0.3, 6.4, x, 5.4, 0, '#4f6458', S.METAL).box(0.2, 1.6, 0.2, x, 4.4, 1, '#4f6458', S.PLAIN, 0, 0.8).box(0.2, 1.6, 0.2, x, 4.4, -1, '#4f6458', S.PLAIN, 0, -0.8);
  [-17.5, -10.5, -3.5, 10.5, 17.5].forEach((x, i) => k.box(6.8, 0.22, 7.2, x, 5.75, 0, i % 2 ? '#6e3f30' : '#7a4a38', S.TILE_ROOF));   // ein Feld fehlt
  k.box(6.2, 0.2, 2.4, 3.5, 1.6, -1.8, '#6e3f30', S.TILE_ROOF, 0.3, 0.35);
  [[-14, 1], [14, -1]].forEach(([x, z]) => k.box(3.2, 0.16, 0.9, x, 2, z, WOOD, S.WOOD).box(3.2, 0.8, 0.12, x, 2.2, z - 0.45, WOOD, S.WOOD).box(0.2, 0.7, 0.8, x - 1.3, 1.38, z, IRON).box(0.2, 0.7, 0.8, x + 1.3, 1.38, z, IRON));
  k.box(5, 1.1, 0.16, 0, 3.5, 2.6, '#26415a').box(4.6, 0.7, 0.05, 0, 3.7, 2.7, '#e6e0d0').box(0.8, 0.12, 0.05, -1, 3.95, 2.74, '#26415a').box(1.6, 0.12, 0.05, 0.6, 3.95, 2.74, '#26415a');
  k.box(0.14, 2.2, 0.14, -2.3, 1.38, 2.6, IRON).box(0.14, 2.2, 0.14, 2.3, 1.38, 2.6, IRON);
  k.box(4.5, 3.4, 3.4, -25, 1.38, -1.5, '#a5503a', S.BRICK).box(1.2, 2.2, 0.1, -25, 1.4, 0.25, '#2b1b14').box(5, 0.3, 4, -25, 4.8, -1.5, '#6e3f30', S.TILE_ROOF);
  for (let i = 0; i < 4; i++) k.box(3, 0.3 * (4 - i), 0.55, 24, 0, 4.4 + i * 0.5, '#a59684', S.COBBLE);
  for (let i = 0; i < 22; i++) k.leaf(0.7 + (i % 4) * 0.28, -34 + i * 3.2, 0.5, i % 3 === 1 ? -5.4 : 9.6 + (i % 2), i % 3 ? GREEN : '#7f9244');
  [[-28, 7.2], [9, 7.6], [31, 7.3]].forEach(([x, z]) => k.cyl(0.14, 0.2, 5, x, 0, z, '#6b4128', S.WOOD, 6).leaf(1.9, x, 6, z, '#7f9244').leaf(1.3, x + 0.9, 7.2, z, GREEN));
  return k;
}

function hut(k, x, z, rot, wall, roof, seed) {
  const h = new Kit().box(5, 2.7, 4, 0, 0, 0, wall, S.WOOD).box(1.1, 2, 0.1, -1.2, 0, 2.02, '#54301e').box(1.4, 1.0, 0.1, 1.1, 1.1, 2.02, '#ffdf7e', S.GLOW).box(1.7, 0.14, 0.3, 1.1, 1.0, 2.1, '#fbf1d6');
  h.box(5.8, 0.25, 2.7, 0, 3.1, 1.15, roof, S.TILE_ROOF, 0, 0.42).box(5.8, 0.25, 2.7, 0, 3.1, -1.15, roof, S.TILE_ROOF, 0, -0.42).box(5.0, 0.9, 1.4, 0, 2.6, 0, wall, S.WOOD);
  h.cyl(0.4, 0.45, 1.0, 2.9, 0, 1.4, '#3a659a', S.PLAIN, 8).box(0.1, 5, 0.1, -3.2, 0, 2.4, '#e6d6b2').box(1.2, 0.7, 0.06, -2.55, 4.2, 2.4, ['#c2352a', '#f2bd48', '#5e958c', '#3a659a'][seed % 4]);
  k.put(h, x, 0, z, rot);
}

function gardenKit() {
  // Sechs Parzellen um einen Mittelweg, Hecken mit Lücken als Pforten
  const k = new Kit(), W = 13, D = 13;
  k.box(W * 3 + 2, 0.08, 2.6, 0, 0.05, 0, '#c9a871', S.COBBLE);
  const roofs = ['#a5503a', '#6e3f30', '#4f6458'], walls = ['#7f9244', '#e6d6b2', '#5e958c', '#d9922c', '#c98a9c', '#9a6436'];
  for (let i = 0; i < 6; i++) {
    const cx = (i % 3 - 1) * W, s = i < 3 ? -1 : 1, cz = s * (D / 2 + 1.6), hedge = i % 2 ? '#4f6a32' : GREEN;
    k.box(W - 0.4, 1.2, 0.8, cx, 0, cz + s * D / 2, hedge, S.LEAF);
    k.box(0.8, 1.2, D, cx - W / 2, 0, cz, hedge, S.LEAF);
    if (i % 3 === 2) k.box(0.8, 1.2, D, cx + W / 2, 0, cz, hedge, S.LEAF);
    [-4, 4].forEach((dx) => k.box(4.2, 1.0, 0.7, cx + dx, 0, cz - s * D / 2, hedge, S.LEAF));
    hut(k, cx - 1.8, cz + s * 2.6, 0, walls[i], roofs[i % 3], i);
    for (let r = 0; r < 3; r++) {
      const bz = cz - s * (1.2 + r * 1.3);
      k.box(4, 0.25, 0.9, cx + 3.2, 0, bz, '#5a3a26');
      for (let q = 0; q < 5; q++) k.box(0.36, 0.3 + ((q + r + i) % 3) * 0.16, 0.36, cx + 1.6 + q * 0.8, 0.25, bz, ['#c2352a', '#7f9244', '#f2bd48', '#875180', '#5d7535'][(i + r) % 5], S.LEAF);
    }
    k.cyl(0.14, 0.2, 2.4, cx + 4.6, 0, cz + s * 4.4, '#6b4128', S.WOOD, 6).leaf(1.5, cx + 4.6, 3.3, cz + s * 4.4, '#7f9244');
    for (let a = 0; a < 3; a++) k.box(0.22, 0.22, 0.22, cx + 4 + a * 0.6, 2.8 + a * 0.4, cz + s * 4.4 + 1.3, '#c2352a');
  }
  // Gartenzwerg vor der mittleren Laube
  k.box(0.4, 0.5, 0.34, 1.6, 0, 5.4, '#3a659a').box(0.34, 0.3, 0.3, 1.6, 0.5, 5.4, '#e0b08a').cyl(0.02, 0.24, 0.5, 1.6, 0.8, 5.4, '#c2352a', S.PLAIN, 6);
  return k.put(PARTS.crate(1.0, 0.5, 0.75, '#3a659a'), -4.2, 0, 4.6, 0.2);
}

export class SecretPlaces {
  constructor(world) {
    this.world = world;
    this.t = 0;
    this.turning = false;      // dreht sich das Riesenrad?
    this.spin = 0;
    this.sites = [
      { id: 'riesenrad', ...RAD, rot: Math.PI / 4, build: () => this._wheel() },
      { id: 'bahnsteig', ...BAHNSTEIG, rot: 0.42, build: () => this._mesh(platformKit()) },
      { id: 'lauben', ...LAUBEN, rot: 0, build: () => this._mesh(gardenKit()) }
    ];
    // Hindernisse gelten immer, die Modelle entstehen erst in der Nähe
    const solid = (id, list) => list.forEach(([x, z, r]) => { const p = this.at(id, x, z); (world.solids || (world.solids = [])).push({ x: p.x, z: p.z, r }); });
    solid('riesenrad', [[-2.6, -5, 0.9], [2.6, -5, 0.9], [-2.6, 5, 0.9], [2.6, 5, 0.9], [8.5, 6, 1.9], [-16, 16, 1.3]]);
    solid('bahnsteig', Array.from({ length: 27 }, (_, i) => [i * 2 - 26, 0, 4.1]));   // die ganze Kante, 1,2 m hoch
    solid('lauben', [-1, 0, 1].flatMap((i) => [-1, 1].map((s) => [i * 13 - 1.8, s * 10.7, 2.9])));
  }

  site(id) { return this.sites.find((s) => s.id === id); }

  // Lokaler Punkt eines Bauwerks in Weltmetern
  at(id, x, z) {
    const s = this.site(id), c = Math.cos(s.rot), n = Math.sin(s.rot);
    return { x: s.x + x * c + z * n, z: s.z - x * n + z * c };
  }

  _mesh(kit) {
    const m = new THREE.Mesh(kit.geometry(), this.world.tileMats.flat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  _wheel() {
    const g = new THREE.Group();
    g.add(this._mesh(wheelBase()));
    this.wheel = this._mesh(wheelKit());
    this.wheel.position.y = RAD.y;
    // Glühbirnen, nur solange es sich dreht
    const bulbs = new Kit();
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = RAD.r * (i % 2 ? 1.02 : 0.63); [-1.55, 1.55].forEach((x) => bulbs.box(0.42, 0.42, 0.42, x, Math.cos(a) * r - 0.2, Math.sin(a) * r, i % 4 < 2 ? '#ffe9a0' : '#ff9a5a', S.GLOW)); }
    this.bulbs = this._mesh(bulbs);
    this.bulbs.visible = false;
    this.wheel.add(this.bulbs);
    g.add(this.wheel);
    const colors = ['#c2352a', '#f2bd48', '#3a659a', '#5e958c'].map((c) => gondolaKit(c).geometry());
    this.gondolas = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(colors[i % 4], this.world.tileMats.flat); m.castShadow = true; g.add(m); return m; });
    this._turn(0);
    return g;
  }

  _turn(dt) {
    this.spin += dt * 0.16;
    if (!this.wheel) return;
    this.wheel.rotation.x = this.spin;
    this.gondolas.forEach((m, i) => { const p = this.gondola(i); m.position.set(0, p.y, p.z); });
  }

  // Lage einer Gondel im Rad (lokal)
  gondola(i) { const a = this.spin + (i / 12) * Math.PI * 2; return { y: RAD.y + Math.cos(a) * RAD.r, z: Math.sin(a) * RAD.r }; }

  update(dt) {
    const p = this.world.player.pos;
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 0.7;
      this.sites.forEach((s) => {
        const near = Math.hypot(s.x - p.x, s.z - p.z) < SEE;
        if (near && !s.obj) { s.obj = s.build(); s.obj.position.set(s.x, 0.16, s.z); s.obj.rotation.y = s.rot; this.world.scene.add(s.obj); }
        if (s.obj) s.obj.visible = near;
      });
    }
    if (this.bulbs) this.bulbs.visible = this.turning;
    if (this.turning && this.wheel) this._turn(dt);
  }
}
