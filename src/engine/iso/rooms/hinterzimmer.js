import { COLS, PICTURE, PIC_H, PIC_W, TILE } from '../../../data/secrets/spatz.js';
import { bearKit, catKit, gnomeKit } from '../../eggs/kits.js';
import { tapeKit } from '../../secretSites.js';
import * as THREE from 'three';
import { BERLIN_DISTRICT_POLYGONS, BERLIN_BOUNDS } from '../../../data/berlinMapGeo.js';
import { Kit, PARTS } from '../propKit.js';
import { S } from '../surfaceCodes.js';
import { makeSurfaceMaterial } from '../surface.js';
import { HEAD, WEAR, CARRY } from '../figureStyle.js';
import { wall, floor, thing } from './details.js';
import { RoomBuild, W, DOOR_Z } from './shell.js';

// Hinterzimmer: Werkbank, Tresor, Spieltisch, Sofa und eine Wandkarte aus echten Bezirksgrenzen
// Wandkarte aus den echten Bezirksgrenzen, mit Stecknadeln
// Fundstücke: das Bild von Spatz an der Wand und ein Regal für die Mixtapes
function collection(scene, b, x0, z0) {
  const px = new Uint8Array(PIC_W * PIC_H * 4), tex = new THREE.DataTexture(px, PIC_W, PIC_H);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const frame = new Kit().box(2.02, 1.4, 0.06, 0, -0.7, 0, '#44291b', S.WOOD).box(1.88, 1.26, 0.04, 0, -0.63, 0.03, '#c9a871');
  const g = new THREE.Group(), pic = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshBasicMaterial({ map: tex, color: '#d9cdb8' }));
  pic.position.z = 0.07;
  g.add(new THREE.Mesh(frame.geometry(), makeSurfaceMaterial()), pic);
  g.scale.setScalar(0.84);
  g.position.set(x0 + 0.06, 2.85, 0.5);
  g.rotation.y = Math.PI / 2;
  // Ständer mit Kassettenrekorder, schräg zur Kamera
  const shelf = new THREE.Group(), rack = new Kit();
  rack.box(2.5, 1.25, 0.12, 0, 0, -0.24, '#54301e', S.WOOD).box(0.1, 1.25, 0.5, -1.25, 0, 0, '#7a4b2a', S.WOOD).box(0.1, 1.25, 0.5, 1.25, 0, 0, '#7a4b2a', S.WOOD);
  [0, 0.56, 1.2].forEach((y) => rack.box(2.5, 0.09, 0.5, 0, y, 0, '#9a6436', S.WOOD));
  rack.box(1.3, 0.55, 0.34, 0, 1.29, 0, '#3b3a34').box(0.5, 0.2, 0.05, 0, 1.4, 0.18, '#c9a871').box(0.9, 0.06, 0.08, 0, 1.92, 0, '#26221f');
  [-0.43, 0.43].forEach((x) => rack.cyl(0.19, 0.19, 0.06, x, 1.36, 0.18, '#8e887a', S.PLAIN, 10, 'z'));
  shelf.add(new THREE.Mesh(rack.geometry(), makeSurfaceMaterial()));
  const tapes = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(tapeKit(i, 0.36).geometry(), makeSurfaceMaterial());
    m.position.set(-0.98 + (i % 6) * 0.392, i < 6 ? 0.66 : 0.1, 0.12);
    shelf.add(m);
    return m;
  });
  shelf.position.set(-3.0, 0, 0.1);
  shelf.rotation.y = Math.PI / 4;
  scene.add(g, shelf);
  const c = new THREE.Color();
  // Mitgebrachtes aus den Geheimnissen: Katze auf dem Sofa, Zwerg an der Tür, kleiner Bär auf dem Ständer
  const extra = [['katze', catKit(false), x0 + 1.15, 1.0, -2.3, 0.7, 1.15], ['laube', gnomeKit(), x0 + 0.75, 0, 3.1, 0.9, 1.25], ['baer', bearKit(false), -2.55, 1.29, -0.42, Math.PI / 4, 0.27]].map(([id, kit, x, y, z, rot, size]) => {
    const m = new THREE.Mesh(kit.geometry(), makeSurfaceMaterial());
    m.position.set(x, y, z); m.rotation.y = rot; m.scale.setScalar(size); m.visible = false;
    scene.add(m);
    return [id, m];
  });
  b.refresh = (flags, secrets) => {
    extra.forEach(([id, m]) => { m.visible = Boolean(secrets && secrets.eggDone(id)); });
    const has = (kind, i) => Boolean(secrets && (kind === 'tape' ? secrets.s.tapes[`tape${i + 1}`] : secrets.s.stickers[`spatz${i + 1}`]));
    tapes.forEach((m, i) => { m.visible = has('tape', i); });
    for (let y = 0; y < PIC_H; y++) for (let x = 0; x < PIC_W; x++) {
      const i = Math.floor(y / TILE) * COLS + Math.floor(x / TILE), edge = x % TILE === 0 || y % TILE === 0, o = ((PIC_H - 1 - y) * PIC_W + x) * 4;
      c.set(has('sticker', i) ? PICTURE[y][x] : edge ? '#a98c5c' : '#d8c08e').getRGB(c, THREE.SRGBColorSpace);
      px[o] = c.r * 255; px[o + 1] = c.g * 255; px[o + 2] = c.b * 255; px[o + 3] = 255;
    }
    tex.needsUpdate = true;
  };
  b.refresh({}, null);
}

function cityMap(scene, x0) {
  const g = new THREE.Group();
  const w = 3.0, k = w / (BERLIN_BOUNDS.maxX - BERLIN_BOUNDS.minX);
  const cx = (BERLIN_BOUNDS.maxX + BERLIN_BOUNDS.minX) / 2, cz = (BERLIN_BOUNDS.maxZ + BERLIN_BOUNDS.minZ) / 2;
  const board = new Kit();
  board.box(3.5, 2.75, 0.08, 0, -1.37, 0, '#44291b').box(3.3, 2.55, 0.06, 0, -1.27, 0.03, '#dfc594', S.PLASTER);
  [[-0.5, 0.2], [0.35, -0.35], [0.1, 0.35], [0.9, 0.1], [-0.95, -0.3]].forEach(([x, y]) => board.box(0.1, 0.1, 0.1, x, y, 0.1, '#c2352a'));
  g.add(new THREE.Mesh(board.geometry(), makeSurfaceMaterial()));
  const colors = ['#b95a40', '#c9a871', '#7f9244', '#5e958c', '#d9922c', '#a59684', '#ab8757', '#6a9ac0', '#8f6a80', '#a5ae5c', '#d07c58', '#887b6d'];
  Object.values(BERLIN_DISTRICT_POLYGONS).forEach((polys, i) => polys.forEach((rings) => {
    const ring = rings[0];
    const step = Math.max(1, Math.floor(ring.length / 60));
    const pts = ring.filter((_, j) => j % step === 0).map((p) => new THREE.Vector2((p.x - cx) * k, -(p.z - cz) * k));
    if (pts.length < 3) return;
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 1 }));
    m.position.z = 0.072;
    g.add(m);
  }));
  g.position.set(x0 + 0.05, 2.75, -1.7);
  g.scale.setScalar(0.72);
  g.rotation.y = Math.PI / 2;
  scene.add(g);
}

export function hinterzimmer() {
  const b = new RoomBuild({ wall: '#ae9a5e', wainscot: '#74807a', floor: '#8c5a3c', floorCode: S.FLOOR, seed: 3, stain: '#8b7f4d' });
  const { k, x0, z0 } = b;
  for (let i = 0; i < 4; i++) k.box(0.22, b.H, 0.16, x0 + 0.15 + i * (W / 3 - 0.08), 0, z0 + 0.06, '#5c3822', S.WOOD);
  b.tube(-2.2, z0 + 0.28).tube(3.6, z0 + 0.28).tube(x0 + 0.28, -1.6, Math.PI / 2);

  // Werkbank mit Lochwand (hintere Wand links)
  const bench = new Kit();
  bench.box(4.6, 0.16, 1.4, 0, 1.3, 0, '#b58a4a', S.WOOD).box(4.4, 1.3, 1.15, 0, 0, -0.05, '#6e2c20', S.METAL);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    bench.box(1.25, 0.34, 0.06, -1.45 + i * 1.45, 0.12 + j * 0.39, 0.55, j === 2 ? '#8a3a2a' : '#7a3325').box(0.36, 0.07, 0.07, -1.45 + i * 1.45, 0.28 + j * 0.39, 0.6, '#c9a871');
  }
  bench.box(0.75, 0.32, 0.5, -1.8, 1.46, 0.1, '#984231', S.METAL).box(0.55, 0.06, 0.08, -1.8, 1.8, 0.1, '#c0b29d');       // Werkzeugkasten
  bench.box(1.0, 0.05, 0.36, -0.5, 1.46, 0.35, '#e6d6b2', S.PLAIN, 0.2).box(0.7, 0.03, 0.22, -0.5, 1.51, 0.35, '#3a659a', S.PLAIN, 0.2); // Kennzeichen
  bench.box(0.8, 0.5, 0.36, 0.7, 1.46, -0.2, '#5c3822', S.WOOD).cyl(0.16, 0.16, 0.05, 0.52, 1.5, 0, '#c0b29d', S.PLAIN, 8, 'z').box(0.2, 0.12, 0.04, 0.88, 1.72, 0, '#f2bd48', S.GLOW); // Radio
  bench.cyl(0.13, 0.11, 0.3, 1.45, 1.46, 0.3, '#c2352a').put(PARTS.bottles(['#42592a', '#a8661f'], 0.5, 3), 1.9, 1.46, -0.1);
  bench.box(3.9, 1.35, 0.08, 0, 1.95, -0.62, '#7a6a4a', S.WOOD);
  [[-1.6, 0.5, '#c0b29d'], [-1.25, 0.75, '#887b6d'], [-0.85, 0.6, '#c2352a'], [-0.35, 0.85, '#c0b29d'], [0.15, 0.55, '#d9922c'], [0.6, 0.7, '#887b6d'], [1.05, 0.5, '#c0b29d']].forEach(([x, h, c]) => {
    bench.box(0.09, h, 0.06, x, 3.1 - h, -0.54, '#5c3822').box(0.24, 0.18, 0.08, x, 3.06, -0.54, c);
  });
  bench.box(0.5, 0.65, 0.05, 1.55, 2.35, -0.55, '#e6d6b2').box(0.34, 0.12, 0.06, 1.55, 2.75, -0.55, '#c2352a');
  k.put(bench, -3.2, 0, z0 + 0.9);
  b.solid(-3.2, z0 + 0.9, 4.7, 1.6);

  // Tresor, offen, mit Bündeln
  const safe = new Kit();
  safe.box(1.6, 2.0, 1.4, 0, 0, 0, '#3f4541', S.METAL).box(1.2, 1.5, 0.08, 0, 0.25, 0.68, '#120c0a');
  safe.box(1.1, 0.06, 0.1, 0, 0.95, 0.72, '#887b6d').box(0.12, 1.6, 1.25, 0.86, 0.2, 1.2, '#4d554f', S.METAL).cyl(0.22, 0.22, 0.1, 0.98, 0.8, 1.35, '#c9a871', S.PLAIN, 8, 'x');
  for (let i = 0; i < 6; i++) safe.box(0.3, 0.18, 0.12, -0.36 + (i % 3) * 0.36, i < 3 ? 0.28 : 1.02, 0.72, i % 2 ? '#7f9244' : '#a5ae5c');
  safe.box(0.7, 0.35, 0.6, -0.2, 2.0, 0, '#8a5a34', S.WOOD);
  k.put(safe, 0.6, 0, z0 + 0.85);
  b.solid(0.8, z0 + 1.1, 2.0, 2.0);

  // Getränkeregal und beleuchteter Kühlschrank (hintere Wand rechts)
  const shelf = new Kit();
  shelf.box(2.6, 3.3, 0.1, 0, 0, -0.35, '#44291b', S.WOOD);
  [-1.3, 1.3].forEach((x) => shelf.box(0.12, 3.3, 0.8, x, 0, 0, '#6b4128', S.WOOD));
  [0.1, 0.9, 1.7, 2.5, 3.25].forEach((y, i) => {
    shelf.box(2.6, 0.1, 0.8, 0, y, 0, '#8a5a34', S.WOOD);
    if (i < 4) shelf.put(PARTS.bottles([['#42592a', '#5d7535', '#a8661f'], ['#c2352a', '#dfc594', '#42592a'], ['#a8661f', '#3b7074', '#d9922c'], ['#7f9244', '#875180', '#6a9ac0']][i], 2.3, 9), 0, y + 0.1, 0.12);
  });
  k.put(shelf, 3.3, 0, z0 + 0.55);
  b.solid(3.3, z0 + 0.6, 2.8, 1.1);
  const fridge = new Kit();
  fridge.box(1.4, 2.9, 1.2, 0, 0, 0, '#8f2d22', S.METAL).box(1.1, 2.1, 0.06, 0, 0.5, 0.6, '#28505a').box(1.2, 0.3, 0.06, 0, 2.62, 0.6, '#f0deb6', S.GLOW);
  [0.55, 1.2, 1.85].forEach((y) => fridge.box(1.1, 0.05, 0.1, 0, y, 0.62, '#94bda8').put(PARTS.bottles(['#5e958c', '#c2352a', '#f2bd48'], 1.0, 6), 0, y + 0.05, 0.66));
  k.put(fridge, 5.5, 0, z0 + 0.8);
  b.solid(5.5, z0 + 0.8, 1.6, 1.5);

  // Sofa an der linken Wand, darüber die Karte
  const sofa = new Kit();
  sofa.box(3.4, 0.55, 1.4, 0, 0.12, 0, '#4a5c34').box(3.4, 1.0, 0.42, 0, 0.6, -0.55, '#54683a');
  [-1.6, 1.6].forEach((x) => sofa.box(0.42, 0.95, 1.4, x, 0.12, 0, '#54683a'));
  [-0.7, 0.7].forEach((x) => sofa.box(1.32, 0.22, 1.05, x, 0.66, 0.12, '#66803a'));
  sofa.box(0.6, 0.5, 0.2, -0.9, 0.9, -0.2, '#b95a40', S.PLAIN, 0.3, -0.3).box(0.5, 0.06, 0.4, 0.6, 0.89, 0.2, '#dfc594', S.PLAIN, 0.5);
  k.put(sofa, x0 + 0.95, 0, -1.7, Math.PI / 2);
  b.solid(x0 + 0.95, -1.7, 1.6, 3.7);

  // Spieltisch mit Karten, Chips und Geld
  const table = new Kit();
  table.cyl(1.55, 1.55, 0.16, 0, 1.2, 0, '#5c3822', S.PLAIN, 12).cyl(1.36, 1.36, 0.04, 0, 1.36, 0, '#42592a', S.PLAIN, 12);
  table.cyl(0.2, 0.3, 1.2, 0, 0, 0, '#44291b', S.PLAIN, 8).cyl(0.85, 0.95, 0.14, 0, 0, 0, '#44291b', S.PLAIN, 8);
  [[-0.75, 0.3, 0.3], [-0.52, 0.42, 0.6], [0.7, -0.35, 0.2], [0.85, -0.12, -0.3], [0.1, 0.95, 0.1], [0.32, 0.92, -0.2]].forEach(([x, z, r]) => table.box(0.2, 0.02, 0.29, x, 1.4, z, '#fbf1d6', S.PLAIN, r));
  [['#c2352a', 0.05, -0.1, 4], ['#3a659a', 0.28, 0.05, 3], ['#f2bd48', -0.12, 0.18, 5], ['#fbf1d6', 0.12, 0.28, 2]].forEach(([c, x, z, n]) => table.cyl(0.1, 0.1, n * 0.05, x, 1.4, z, c, S.PLAIN, 6));
  for (let i = 0; i < 4; i++) table.box(0.34, 0.12, 0.18, -0.35 - (i % 2) * 0.05, 1.4 + (i > 1 ? 0.12 : 0), -0.55 + (i % 2) * 0.22, i % 2 ? '#7f9244' : '#a5ae5c');
  table.put(PARTS.bottles(['#42592a'], 0.2, 1), 0.75, 1.4, 0.55).cyl(0.13, 0.13, 0.06, -0.95, 1.4, -0.3, '#887b6d', S.PLAIN, 6);
  k.box(6.2, 0.03, 4.8, 1.6, 0, 0.9, '#5a2019').box(5.6, 0.04, 4.2, 1.6, 0, 0.9, '#87352a').box(5.2, 0.05, 3.8, 1.6, 0, 0.9, '#6b2720');
  for (let i = 0; i < 5; i++) [-1.6, 1.6].forEach((dz) => k.box(0.34, 0.06, 0.34, -0.5 + i * 1.05, 0, 0.9 + dz, '#c9a871', S.PLAIN, Math.PI / 4));
  k.put(table, 1.6, 0, 0.9);
  b.solid(1.6, 0.9, 2.7, 2.7);
  [[0.1, -1.5, Math.PI * 0.3], [3.3, -0.6, -Math.PI * 0.35], [-0.45, 2.1, Math.PI * 0.7]].forEach(([x, z, r]) => {
    k.put(PARTS.chair(), x, 0, z, r);
    b.solid(x, z, 0.9, 0.9);
  });
  // Hängelampe: Kabel endet offen, die Decke ist weggeschnitten
  k.put(PARTS.bulb(), 1.6, 3.55, 0.9).box(0.05, 1.2, 0.05, 1.6, 3.9, 0.9, '#120c0a');

  // Zähltisch vorne links
  const desk = new Kit();
  desk.box(2.2, 0.14, 1.1, 0, 1.05, 0, '#b58a4a', S.WOOD);
  [-0.95, 0.95].forEach((x) => desk.box(0.16, 1.05, 0.95, x, 0, 0, '#5c3822', S.WOOD));
  desk.box(0.62, 0.4, 0.5, -0.45, 1.19, 0, '#6c6157', S.METAL).box(0.4, 0.06, 0.06, -0.45, 1.44, 0.26, '#7f9244', S.GLOW).box(0.36, 0.1, 0.2, -0.45, 1.59, 0, '#a5ae5c');
  for (let i = 0; i < 6; i++) desk.box(0.32, 0.11, 0.17, 0.25 + (i % 3) * 0.3, 1.19 + (i > 2 ? 0.11 : 0), 0.15 - (i % 2) * 0.22, i % 2 ? '#7f9244' : '#a5ae5c');
  desk.box(0.5, 0.45, 0.35, 0.2, 0, 0.2, '#44291b');
  k.put(desk, -2.7, 0, 3.9, -0.12).put(PARTS.chair('#8a5a34'), -2.7, 0, 2.8, 0.2);
  b.solid(-2.7, 3.9, 2.4, 1.3);
  b.solid(-2.7, 2.8, 0.9, 0.9);

  // Lager: Kisten, Fass, Reifen, Pflanze
  k.put(PARTS.crate(1.4, 0.95, 1.1), 6.1, 0, -1.9, 0.06).put(PARTS.crate(1.2, 0.8, 1.0, '#ab7440'), 6.1, 0.96, -1.9, -0.12).put(PARTS.crate(1.2, 0.85, 1.0, '#8a5a34'), 5.9, 0, -0.55, 0.2);
  k.put(PARTS.bottles(['#42592a', '#5d7535'], 0.9, 6), 5.9, 0.7, -0.55, 0.2);
  b.solid(6.1, -1.3, 1.7, 2.6);
  k.put(PARTS.barrel('#3a5a78'), 6.2, 0, 4.6).put(PARTS.barrel('#984231'), 5.0, 0, 4.9);
  b.solid(5.6, 4.75, 2.4, 1.4);
  [0, 0.34, 0.68].forEach((y, i) => k.cyl(0.62, 0.62, 0.3, -4.7 + i * 0.05, y, 4.7, i % 2 ? '#2b292d' : '#3a373b', S.PLAIN, 10));
  k.cyl(0.3, 0.3, 0.03, -4.6, 0.98, 4.7, '#120c0a', S.PLAIN, 8);
  b.solid(-4.7, 4.7, 1.4, 1.4);
  k.cyl(0.5, 0.36, 0.7, -6.3, 0, 0.95, '#b95a40', S.PLAIN, 8).leaf(0.5, -6.3, 1.2, 0.95, '#5d7535').leaf(0.42, -6.0, 1.65, 1.1, '#66803a').leaf(0.36, -6.5, 1.8, 0.8, '#4c6531');
  b.solid(-6.3, 0.95, 1.1, 1.1);
  // Kleinkram auf dem Boden
  k.box(0.5, 0.03, 0.36, -2.3, 0, 1.3, '#dfc594', S.PLAIN, 0.4).box(0.42, 0.03, 0.3, -2.0, 0, 1.75, '#c0b29d', S.PLAIN, -0.3).box(0.7, 0.07, 0.12, -1.6, 0, -2.4, '#887b6d', S.PLAIN, 0.6);
  k.put(PARTS.bottles(['#42592a'], 0.2, 1), -4.4, 0, -0.4).put(PARTS.bottles(['#a8661f'], 0.2, 1), -4.2, 0, -0.8);

  const neon = [1.5, 1.35, 0.7];
  b.lamps.push(
    { x: 1.6, y: 2.4, z: 0.9, r: 4.6, color: [2.6, 1.7, 0.7] },
    { x: -3.2, y: 3.2, z: z0 + 1, r: 4.2, color: neon },
    { x: -1.2, y: 3.2, z: z0 + 0.8, r: 3.4, color: neon },
    { x: 3.6, y: 3.2, z: z0 + 1, r: 4.2, color: neon },
    { x: x0 + 0.9, y: 3.2, z: -1.6, r: 4.4, color: neon },
    { x: 5.5, y: 1.6, z: z0 + 1.9, r: 2.2, color: [0.6, 1.3, 1.3] },
    { x: x0 + 0.8, y: 3.0, z: DOOR_Z, r: 3.2, color: [0.5, 1.0, 0.4] }
  );
  b.person(3.7, 2.3, -2.2, { skin: '#c68e5f', hair: '#141210', top: '#8c1f1d', pants: '#3a373b', shoes: '#1f1410', accent: '#393637', style: [HEAD.KURZ, WEAR.JACKE, CARRY.NICHTS] });
  b.person(-3.9, -2.9, 2.9, { skin: '#e0b08a', hair: '#6b3f2a', top: '#3a659a', pants: '#524942', shoes: '#f0deb6', accent: '#a3532a', style: [HEAD.MUETZE, WEAR.KAPUZE, CARRY.NICHTS] });
  b.extras.push((scene) => { cityMap(scene, x0); collection(scene, b, x0, z0); });

  // Morgenzeitung auf dem Zähltisch
  b.drop(new Kit().box(0.85, 0.06, 0.6, 0, 0, 0, '#f0deb6').box(0.7, 0.02, 0.12, 0, 0.06, -0.18, '#2f1e16').box(0.32, 0.02, 0.22, -0.18, 0.06, 0.08, '#a59684').box(0.3, 0.02, 0.05, 0.2, 0.06, 0.02, '#6b5a48').box(0.3, 0.02, 0.05, 0.2, 0.06, 0.12, '#6b5a48'), -1.75, 4.05, 1.2, 0.25);
  b.spots = [{ x: -0.8, z: 3.9, r: 1.5, act: 'zeitung', text: 'Zeitung lesen' }, { x: x0 + 1.5, z: -1.7, r: 1.7, act: 'pinnwand', text: 'Große Dinger planen' }, { x: 1.6, z: 0.9, r: 2.6, act: 'leute', text: 'Mit deinen Leuten reden' }];
  // Wände: Sicherungskasten, Uhr, Bretter, Notizen, Leitungen
  b.onWall('back', -0.45, 2.15, wall.fuse()).onWall('back', 0.75, 2.75, wall.board(1.5, 4)).onWall('back', 0.75, 3.5, wall.notes(4, 2)).onWall('back', 5.5, 3.25, wall.poster(3, 0.9, 0.9));
  b.onWall('back', -5.9, 2.0, wall.poster(5)).onWall('back', -4.0, 3.75, wall.conduit(4.6, 0.5, 2)).onWall('left', -4.3, 2.0, wall.poster(8)).onWall('left', 3.5, 2.2, wall.notes(8, 5));
  b.onWall('left', 1.9, 1.55, wall.mirror()).onWall('left', 5.05, 1.75, wall.extinguisher()).onWall('left', 2.75, 3.5, wall.clock()).onWall('left', -3.3, 0, wall.valve()).onWall('back', 1.75, 0, wall.valve());
  // Werkbank und Tische tragen Gebrauchtes
  b.drop(thing.spanner(0.6), -4.3, z0 + 1.35, 1.46, 0.6).drop(thing.spanner(0.45, '#c2352a'), -2.95, z0 + 1.2, 1.46, -0.4).drop(floor.litter(12, 1.0, 5), -2.6, z0 + 1.0, 1.46).drop(thing.mug('#5e958c'), -4.0, z0 + 0.75, 1.46);
  b.drop(thing.ashtray(), 1.9, 1.5, 1.4).drop(thing.mug(), 2.55, 0.7, 1.4).drop(floor.papers(3, 0.7, 4), -2.2, 4.1, 1.2).drop(thing.mug('#c2352a'), -3.5, 4.2, 1.19).drop(floor.litter(9, 1.6, 8, ['#c2352a', '#fbf1d6', '#3a659a', '#f2bd48']), 1.6, 0.9, 1.4);
  b.drop(PARTS.bottles(['#a8661f', '#42592a'], 0.7, 4), 0.35, z0 + 0.7, 2.35).drop(thing.carton(1, 0.8, 0.45), 3.0, z0 + 0.6, 3.35, 0.2).drop(thing.carton(2, 0.7, 0.4), 4.0, z0 + 0.6, 3.35, -0.2);
  // Boden: Scherben, Zettel, Verlängerung, ausgetretene Dielen, Kartons
  b.drop(floor.worn(5, 7, 1.15, 0.52, 4, ['#6b4128', '#763125', '#7a4b2a', '#5c3822']), -3.6, 1.6).drop(floor.worn(4, 5, 1.15, 0.52, 9, ['#6b4128', '#763125', '#53241c']), 4.8, 3.2);
  b.drop(floor.papers(5, 1.8, 7), -0.9, 3.9).drop(floor.papers(4, 1.3, 9), -1.4, -2.0).drop(floor.litter(16, 2.2, 6), -3.0, -2.6).drop(floor.litter(12, 2, 13), 4.6, 1.5).drop(floor.puddle(0.5, 5, '#44291b'), 4.3, 4.2);
  k.put(floor.cable([[-5.6, z0 + 2.0], [-4.4, -2.7], [-2.6, -2.4], [-0.9, -3.3]]), 0, 0, 0).box(0.7, 0.14, 0.24, -0.8, 0, -3.3, '#e6d6b2', S.PLAIN, 0.4);
  b.place(thing.carton(3), -0.9, 5.0, 1.0, 0.9, 0.15).place(thing.carton(4, 0.8, 0.5), 0.2, 5.05, 0.9, 0.8, -0.2).place(thing.sack(), 6.4, 1.2, 0.8, 0.8).place(thing.sack('#48412b'), 6.4, 2.1, 0.8, 0.8, 0.4);
  b.drop(thing.broom(), -6.6, -4.4, 0, 1.4).place(PARTS.crate(1.0, 0.5, 0.75, '#3a659a'), 3.2, 5.0, 1.1, 0.8, 0.05);
  b.drop(PARTS.bottles(['#6b4128', '#42592a'], 0.85, 5), 3.2, 4.95, 0.32).drop(thing.can('#c2352a'), -5.5, 1.9).drop(PARTS.bottles(['#42592a', '#a8661f', '#42592a'], 0.8, 3), -0.7, 2.6, 0, 0.7).drop(thing.spanner(0.8), 3.9, -2.4, 0, 0.9);
  b.solid(-3.0, 0.1, 1.7, 1.7);
  b.mirror = { x: x0 + 1, z: 1.9 };
  return b;
}
