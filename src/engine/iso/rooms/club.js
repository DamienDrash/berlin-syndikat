import * as THREE from 'three';
import { Kit, PARTS } from '../propKit.js';
import { S } from '../surfaceCodes.js';
import { makeSurfaceMaterial } from '../surface.js';
import { HEAD, WEAR, CARRY } from '../figureStyle.js';
import { wall, floor, thing } from './details.js';
import { RoomBuild, DOOR_Z } from './shell.js';

const PINK = [1.7, 0.55, 1.75], BLUE = [0.4, 1.35, 2.1], AMBER = [2.2, 1.5, 0.55];

function box() {
  const s = new Kit();
  s.box(1.5, 1.6, 1.2, 0, 0, 0, '#241b1a', S.WOOD).box(1.5, 1.6, 1.15, 0, 1.62, 0, '#2b2122', S.WOOD).box(1.3, 0.8, 1.0, 0, 3.24, 0, '#241b1a', S.WOOD);
  [0.12, 1.74].forEach((y) => s.cyl(0.62, 0.62, 0.08, 0, y, 0.58, '#524942', S.PLAIN, 12, 'z').cyl(0.42, 0.42, 0.1, 0, y + 0.2, 0.6, '#1f1410', S.PLAIN, 10, 'z').cyl(0.15, 0.15, 0.14, 0, y + 0.47, 0.6, '#887b6d', S.PLAIN, 8, 'z'));
  s.box(1.0, 0.4, 0.06, 0, 3.44, 0.5, '#887b6d', S.METAL);
  return s;
}

// Kellerclub: Lichtboden, Pult mit zwei Boxentürmen, Bar mit beleuchtetem Regal, Sofaecke
export function club() {
  const b = new RoomBuild({ wall: '#7f83ad', wainscot: '#875180', wainscotCode: S.WOOD, floor: '#858097', floorCode: S.BETON, wallCode: S.BRICK, trim: '#2e3049', door: '#875180', night: 0.12, seed: 21, stain: '#5e6380',
    light: { sky: '#d2d6ff', ground: '#6e6488', hemi: 1.75, sun: '#f0e6ff', key: 1.1 } });
  const { k, x0, z0 } = b;
  b.tube(-2.4, z0 + 0.28, 0, '#f0a0d0', 4.1).tube(4.4, z0 + 0.28, 0, '#a9e8f6', 4.1).tube(x0 + 0.28, 0.6, Math.PI / 2, '#f0a0d0', 4.1);

  // Lichtboden: drei Farbgruppen, die im Takt wechseln
  const groups = [new Kit(), new Kit(), new Kit()];
  k.box(6.5, 0.05, 5.4, -0.4, 0, 0.5, '#120c0a');
  const cols = ['#c2407c', '#3a78c0', '#d9922c'];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    const g = (i * 2 + j) % 3;
    groups[g].box(0.96, 0.06, 0.96, -0.4 - 2.65 + i * 1.06, 0.02, 0.5 - 2.12 + j * 1.06, cols[g], S.GLOW);
  }
  const mats = [];
  b.extras.push((scene) => groups.forEach((g) => {
    const m = makeSurfaceMaterial();
    mats.push(m);
    const mesh = new THREE.Mesh(g.geometry(), m);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }));

  // Pult auf Podest
  const dj = new Kit();
  dj.box(4.4, 0.4, 2.2, 0, 0, 0, '#241b1a', S.WOOD).box(4.4, 0.08, 0.08, 0, 0.3, 1.12, '#e06a9a', S.GLOW);
  dj.box(3.2, 1.05, 0.9, 0, 0.4, 0.5, '#393637', S.METAL).box(2.8, 0.7, 0.05, 0, 0.55, 0.97, '#54335f');
  for (let i = 0; i < 9; i++) { const h = 0.12 + ((i * 5) % 4) * 0.13; dj.box(0.2, h, 0.06, -1.16 + i * 0.29, 0.62, 0.99, i % 2 ? '#e06a9a' : '#6a9ac0', S.GLOW); }
  [-1.0, 1.0].forEach((x) => dj.cyl(0.38, 0.38, 0.08, x, 1.45, 0.5, '#120c0a', S.PLAIN, 12).cyl(0.13, 0.13, 0.1, x, 1.45, 0.5, '#d9922c', S.PLAIN, 8).box(0.06, 0.06, 0.4, x + 0.38, 1.52, 0.42, '#c0b29d', S.PLAIN, 0.5));
  dj.box(0.6, 0.14, 0.6, 0, 1.45, 0.5, '#524942').box(0.4, 0.05, 0.1, 0, 1.6, 0.4, '#94bda8', S.GLOW).box(0.4, 0.05, 0.1, 0, 1.6, 0.62, '#e0523a', S.GLOW);
  k.put(dj, -2.4, 0, z0 + 1.3);
  b.solid(-2.4, z0 + 1.3, 4.6, 2.5);
  b.place(box(), -5.7, z0 + 0.8, 1.7, 1.5).place(box(), 0.9, z0 + 0.8, 1.7, 1.5);

  // Bar rechts: Theke, Hocker, beleuchtetes Flaschenregal an der Rückwand
  const back = new Kit();
  back.box(4.2, 3.4, 0.2, 0, 0, 0, '#2f1e16', S.WOOD);
  [1.3, 2.0, 2.7].forEach((y, i) => back.box(4.0, 0.1, 0.5, 0, y, 0.25, '#ffdf7e', S.GLOW).put(PARTS.bottles([['#42592a', '#a8661f', '#875180'], ['#c2352a', '#5e958c', '#f0deb6'], ['#a8661f', '#3a659a', '#42592a']][i], 3.8, 14), 0, y + 0.1, 0.28));
  back.box(4.0, 1.1, 0.7, 0, 0, 0.35, '#44291b', S.WOOD);
  k.put(back, 4.7, 0, z0 + 0.2);
  const bar = new Kit();
  bar.box(4.4, 1.3, 0.8, 0, 0, 0, '#5c3822', S.WOOD).box(4.6, 0.14, 1.1, 0, 1.3, 0.05, '#ba8147', S.WOOD).box(4.4, 0.07, 0.06, 0, 0.15, 0.43, '#f2bd48', S.GLOW);
  for (let i = 0; i < 5; i++) bar.box(0.7, 0.85, 0.05, -1.72 + i * 0.86, 0.3, 0.42, '#7a4b2a', S.WOOD);
  bar.cyl(0.1, 0.1, 0.6, 1.4, 1.44, -0.1, '#c9a871', S.PLAIN, 6).box(0.5, 0.12, 0.12, 1.4, 1.95, 0.05, '#c9a871');
  [-1.7, -0.6, 0.5].forEach((x, i) => bar.cyl(0.12, 0.08, 0.26, x, 1.44, 0.2, ['#f2bd48', '#c98a9c', '#94bda8'][i], S.PLAIN, 6));
  b.place(bar, 4.6, -2.4, 4.7, 1.2);
  [2.9, 4.1, 5.3].forEach((x) => { k.cyl(0.4, 0.4, 0.16, x, 1.0, -1.25, '#8c1f1d', S.PLAIN, 10).cyl(0.07, 0.07, 1.0, x, 0, -1.25, '#a59684', S.PLAIN, 6).cyl(0.34, 0.38, 0.06, x, 0, -1.25, '#524942', S.PLAIN, 8); b.solid(x, -1.25, 0.75, 0.75); });

  // Sofaecke vorne rechts
  const sofa = new Kit();
  sofa.box(3.2, 0.55, 1.3, 0, 0.12, 0, '#28505a').box(3.2, 0.95, 0.4, 0, 0.6, -0.5, '#3b7074');
  [-1.5, 1.5].forEach((x) => sofa.box(0.4, 0.9, 1.3, x, 0.12, 0, '#3b7074'));
  [-0.65, 0.65].forEach((x) => sofa.box(1.24, 0.2, 0.98, x, 0.66, 0.1, '#5e958c'));
  b.place(sofa, 6.05, 2.7, 1.5, 3.4, -Math.PI / 2);
  const tisch = new Kit();
  tisch.box(1.2, 0.1, 1.7, 0, 0.75, 0, '#241b1a').box(0.3, 0.75, 0.3, 0, 0, 0, '#524942').put(PARTS.bottles(['#42592a', '#a8661f'], 0.5, 2), 0, 0.85, -0.3).cyl(0.22, 0.18, 0.35, 0.1, 0.85, 0.35, '#c0b29d', S.METAL, 8).box(0.1, 0.4, 0.1, 0.1, 1.05, 0.35, '#42592a');
  b.place(tisch, 4.4, 2.7, 1.3, 1.8);

  // Kasse an der Tür, Garderobe, Plakate, Kabel, Fässer
  const kasse = new Kit();
  kasse.box(1.6, 1.2, 0.8, 0, 0, 0, '#54335f', S.WOOD).box(1.7, 0.1, 0.9, 0, 1.2, 0, '#241b1a').box(0.5, 0.2, 0.36, -0.3, 1.3, 0, '#6c6157', S.METAL).box(0.3, 0.12, 0.2, 0.4, 1.3, 0.1, '#a5ae5c');
  b.place(kasse, -4.6, 5.0, 1.8, 0.9);
  k.box(0.1, 0.1, 2.6, x0 + 0.3, 2.9, -1.9, '#887b6d');
  ['#393637', '#6b4128', '#3a659a', '#8c2a22', '#44503a'].forEach((c, i) => k.box(0.34, 1.45, 0.4, x0 + 0.35, 1.4, -2.9 + i * 0.5, c, S.PLAIN, 0.1 * (i % 2)));
  b.solid(x0 + 0.4, -1.9, 0.9, 2.8);
  [['#e06a9a', 0.9], ['#f2bd48', 1.9]].forEach(([c, z]) => k.box(0.05, 1.2, 0.8, x0 + 0.04, 2.1, z, '#f0deb6').box(0.06, 0.6, 0.62, x0 + 0.05, 2.5, z, c).box(0.06, 0.1, 0.5, x0 + 0.05, 2.25, z, '#241b1a'));
  b.place(PARTS.barrel('#a59684'), 6.2, 4.9, 1.2, 1.1).place(PARTS.barrel('#887b6d'), 5.0, 4.95, 1.2, 1.1);

  // Spiegelkugel; Kabel endet offen, die Decke ist weggeschnitten
  const ball = new Kit();
  // Spiegelplättchen einzeln gesetzt, damit die Kugel beim Drehen glitzert
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 8) * Math.PI, n = Math.max(3, Math.round(Math.cos(a) * 14));
    for (let j = 0; j < n; j++) {
      const c = (j / n) * Math.PI * 2, g = ['#fbf1d6', '#a9c8d6', '#6a9ac0', '#fff3bf', '#8088a0', '#c98a9c'][(i * 5 + j * 2) % 6];
      ball.box(0.27, 0.22, 0.12, Math.sin(c) * Math.cos(a) * 0.66, Math.sin(a) * 0.68 - 0.11, Math.cos(c) * Math.cos(a) * 0.66, g, (i + j) % 3 ? S.PLAIN : S.GLOW, c);
    }
  }
  ball.cyl(0.5, 0.5, 0.8, 0, -0.4, 0, '#5e6380', S.PLAIN, 10);
  let ballMesh = null;
  b.extras.push((scene) => {
    ballMesh = new THREE.Mesh(ball.geometry(), makeSurfaceMaterial());
    ballMesh.position.set(-0.4, 4.7, 0.5);
    scene.add(ballMesh);
  });
  k.box(0.05, 0.9, 0.05, -0.4, 5.3, 0.5, '#120c0a');

  const spots = [
    { x: -2.2, y: 1.6, z: -0.6, r: 3.6, color: PINK }, { x: 1.2, y: 1.6, z: 0.4, r: 3.6, color: BLUE }, { x: -1.0, y: 1.6, z: 2.3, r: 3.6, color: AMBER }
  ];
  b.lamps.push(...spots,
    { x: -2.4, y: 2.6, z: z0 + 1.4, r: 4.2, color: PINK }, { x: 4.7, y: 2.4, z: z0 + 1.0, r: 4.2, color: AMBER }, { x: 4.4, y: 3, z: -1.0, r: 3.2, color: [1.7, 1.4, 1.0] },
    { x: 5.2, y: 2.6, z: 2.8, r: 3.6, color: [0.7, 1.5, 1.7] }, { x: x0 + 0.9, y: 3, z: -1.2, r: 4.6, color: BLUE }, { x: x0 + 0.8, y: 3, z: DOOR_Z, r: 3.4, color: [0.7, 1.1, 0.5] });
  // bewegt = false bei „weniger Bewegung“: ruhiges Licht, stehende Kugel
  const set = [PINK, BLUE, AMBER];
  b.animate = (t, moving) => {
    const beat = moving ? Math.floor(t * 1.1) : 0;
    spots.forEach((s, i) => { s.color = set[(i + beat) % 3]; });
    mats.forEach((m, i) => m.color.setScalar((i + beat) % 3 === 0 ? 0.7 : 0.34));
    if (ballMesh && moving) ballMesh.rotation.y = t * 0.5;
  };

  const L = (skin, hair, top, pants, accent, style) => ({ skin, hair, top, pants, shoes: '#1f1410', accent, style });
  b.person(-2.4, z0 + 1.0, 0, L('#8a5636', '#1c1410', '#393637', '#2c3c58', '#d39a32', [HEAD.KAPPE, WEAR.SHIRT, CARRY.NICHTS]), 0.5);
  b.person(-1.9, 0.6, 0.6, L('#f0c39a', '#9a6436', '#c06a78', '#393637', '#f2bd48', [HEAD.LANG, WEAR.ROCK, CARRY.NICHTS]), 1);
  b.person(0.3, 1.5, -2.2, L('#cf935f', '#1c1410', '#dfc594', '#3a4f72', '#3a659a', [HEAD.KURZ, WEAR.SHIRT, CARRY.NICHTS]), 0.9);
  b.person(1.3, -0.6, 2.4, L('#d79a6c', '#6b3f22', '#6f4a7c', '#494545', '#e06a9a', [HEAD.DUTT, WEAR.STREIFEN, CARRY.NICHTS]), 1);
  b.person(4.5, z0 + 1.7, 0, L('#f4d2ae', '#cfa04e', '#1f1410', '#393637', '#8c2a22', [HEAD.DUTT, WEAR.JACKE, CARRY.NICHTS]));
  b.person(-4.6, 4.2, 0.4, L('#c0824f', '#1c1410', '#241b1a', '#241b1a', '#393637', [HEAD.GLATZE, WEAR.JACKE, CARRY.NICHTS]));

  // Wände: Plakatreihe, Lüftung, Leitungen, Aushang an der Kasse, Lichtpunkte der Spiegelkugel
  b.onWall('left', -4.6, 2.2, wall.poster(21)).onWall('left', -0.1, 1.9, wall.poster(16, 0.85, 1.2)).onWall('left', 5.05, 2.0, wall.notes(4, 14)).onWall('left', -1.9, 3.2, wall.vent(1.3, 0.55)).onWall('left', 0.9, 3.6, wall.conduit(2.6, 0.5, 5));
  b.onWall('back', -4.3, 2.4, wall.poster(18, 0.8, 1.1)).onWall('back', -2.4, 2.75, wall.board(1.8, 13)).onWall('back', 2.15, 2.3, wall.poster(24, 0.8, 1.2)).onWall('back', 2.15, 3.55, wall.vent(0.9, 0.4));
  for (let i = 0; i < 26; i++) {
    const c = ['#fff3bf', '#a9c8d6', '#c98a9c'][i % 3], p = (i * 61) % 100 / 100, q = (i * 37) % 100 / 100;
    if (i % 2) b.onWall('left', -5 + p * 7, 1.7 + q * 2.4, new Kit().box(0.16, 0.12, 0.03, 0, 0, 0.03, c, S.GLOW));
    else b.onWall('back', -5 + p * 8, 1.7 + q * 2.2, new Kit().box(0.16, 0.12, 0.03, 0, 0, 0.03, c, S.GLOW));
    if (i % 3) k.box(0.22, 0.02, 0.16, -5 + q * 9.5, 0, -2.2 + p * 7, c, S.GLOW, 0.6);
  }
  // Traverse mit Scheinwerfern über der hinteren Wand
  k.box(7.6, 0.1, 0.1, -2.2, 4.7, z0 + 1.0, '#8088a0', S.METAL).box(7.6, 0.1, 0.1, -2.2, 4.35, z0 + 1.0, '#8088a0', S.METAL);
  for (let i = 0; i < 15; i++) k.box(0.08, 0.32, 0.08, -5.9 + i * 0.53, 4.42, z0 + 1.0, '#5e6380');
  [['#c98a9c', -5.2], ['#6a9ac0', -3.5], ['#f2bd48', -1.4], ['#94bda8', 0.4]].forEach(([c, x]) => k.box(0.42, 0.5, 0.46, x, 3.8, z0 + 1.1, '#424663', S.METAL).box(0.32, 0.34, 0.08, x, 3.86, z0 + 1.36, c, S.GLOW));
  // Pult, Theke und Tisch in Gebrauch
  b.drop(floor.papers(2, 0.4, 3), -1.1, z0 + 1.7, 1.45).drop(thing.mug('#f2bd48'), -3.9, z0 + 1.75, 1.45).drop(PARTS.crate(0.9, 0.5, 0.6, '#6a9ac0'), -4.2, z0 + 0.75, 0.4, 0.1);
  b.drop(thing.ashtray(), 3.7, -2.1, 1.44).drop(floor.litter(10, 0.9, 5, ['#f2bd48', '#c98a9c', '#fbf1d6']), 5.0, -2.2, 1.44).drop(PARTS.bottles(['#5e958c', '#a8661f'], 0.4, 2), 6.3, -2.3, 1.44).drop(thing.mug('#a9c8d6'), 5.6, -2.0, 1.44).drop(thing.ashtray(), 4.7, 2.5, 0.85).drop(thing.mug('#c98a9c'), 4.2, 3.2, 0.85);
  // Boden: verschütteter Drink, Konfetti, Becher, Kabel, Klebeband
  const bunt = ['#c98a9c', '#f2bd48', '#a9c8d6', '#94bda8', '#fbf1d6'];
  b.drop(floor.litter(26, 4.6, 4, bunt), -0.4, 0.8, 0.08).drop(floor.litter(22, 4, 9, bunt), -3.6, 2.6).drop(floor.litter(18, 3, 14, bunt), 3.6, 0.6).drop(floor.puddle(0.55, 3, '#5e6380', '#8088a0'), 3.6, 0.4).drop(floor.puddle(0.5, 6, '#5e6380'), -5.0, 1.4);
  b.drop(floor.papers(4, 1.6, 6), -4.8, 2.0).drop(floor.papers(3, 1.6, 11), 2.4, 4.4);
  [[-3.6, 4.4], [2.5, 3.6], [3.5, 4.6], [-4.6, -1.2]].forEach(([x, z], i) => k.cyl(0.13, 0.1, 0.26, x, 0, z, bunt[i], S.PLAIN, 7, i % 2 ? 'x' : 'y'));
  k.put(floor.cable([[-5.7, -3.6], [-4.9, -2.8], [-3.2, -2.75], [0.2, -2.85], [0.9, -3.7]]), 0, 0, 0).box(0.34, 0.07, 0.2, -3.2, 0, -2.75, '#f2bd48').box(0.34, 0.07, 0.2, -1.4, 0, -2.8, '#f2bd48');
  b.place(PARTS.crate(1.0, 0.5, 0.75, '#3a659a'), 3.6, 5.05, 1.1, 0.8, 0.05).drop(PARTS.bottles(['#6b4128', '#42592a'], 0.85, 5), 3.6, 5.0, 0.32).place(thing.sack(), 2.4, 5.0, 0.8, 0.7).place(thing.bucket(), -6.4, -4.0 + 0.15, 0.7, 0.7);
  // Absperrpfosten mit Kordel an der Kasse
  [[-3.2, 3.0], [-3.2, 4.6]].forEach(([x, z]) => { k.cyl(0.24, 0.28, 0.08, x, 0, z, '#c9a871', S.PLAIN, 8).cyl(0.07, 0.07, 1.1, x, 0.05, z, '#f2bd48', S.PLAIN, 6).cyl(0.12, 0.12, 0.12, x, 1.12, z, '#ffdf7e', S.PLAIN, 7); b.solid(x, z, 0.3, 0.3); });
  k.box(0.1, 0.12, 0.85, -3.2, 0.85, 3.4, '#bd2f26', S.PLAIN, 0, 0.3).box(0.1, 0.12, 0.85, -3.2, 0.85, 4.2, '#bd2f26', S.PLAIN, 0, -0.3);
  return b;
}
