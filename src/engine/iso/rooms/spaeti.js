import { Kit, PARTS } from '../propKit.js';
import { S } from '../surfaceCodes.js';
import { HEAD, WEAR, CARRY } from '../figureStyle.js';
import { wall, floor, thing } from './details.js';
import { RoomBuild, DOOR_Z } from './shell.js';

const WARE = ['#c2352a', '#f2bd48', '#567033', '#3a659a', '#d9922c', '#875180', '#f0deb6', '#5e958c'];

// Regal mit Waren: Böden voller Schachteln in wechselnden Farben
function shelf(w, boards = 4, seed = 0) {
  const s = new Kit();
  s.box(w, boards * 0.8 + 0.2, 0.1, 0, 0, -0.38, '#5c3822', S.WOOD);
  [-w / 2, w / 2].forEach((x) => s.box(0.1, boards * 0.8 + 0.2, 0.85, x, 0, 0, '#7a4b2a', S.WOOD));
  for (let b = 0; b < boards; b++) {
    s.box(w, 0.09, 0.85, 0, 0.1 + b * 0.8, 0, '#a9763f', S.WOOD).box(w, 0.12, 0.04, 0, 0.07 + b * 0.8, 0.43, '#e6d6b2');
    for (let i = 0, n = Math.floor(w / 0.32); i < n; i++) {
      const h = 0.3 + ((i * 7 + b * 3 + seed) % 4) * 0.08;
      s.box(0.25, h, 0.4, -w / 2 + 0.22 + i * 0.32, 0.19 + b * 0.8, 0.12, WARE[(Math.floor(i / 2) + b * 3 + seed) % WARE.length]);
    }
  }
  return s;
}

function fridge(colors) {
  const f = new Kit();
  f.box(1.5, 3.1, 1.2, 0, 0, 0, '#393637', S.METAL).box(1.26, 2.3, 0.06, 0, 0.45, 0.58, '#3b7074').box(1.4, 0.34, 0.08, 0, 2.7, 0.6, colors[0], S.GLOW);
  [0.5, 1.05, 1.6, 2.15].forEach((y) => f.box(1.24, 0.05, 0.12, 0, y, 0.62, '#c0dcc8').put(PARTS.bottles(colors, 1.15, 7), 0, y + 0.05, 0.66));
  f.box(0.06, 1.0, 0.1, 0.62, 1.2, 0.7, '#e6d6b2');
  return f;
}

// Späti: Kühlschränke, volle Regale, Tresen mit Kasse, Getränkekisten, Stehtisch
export function spaeti() {
  const b = new RoomBuild({ wall: '#c9a45c', wainscot: '#3b7074', floor: '#b7a684', floorCode: S.FLIESE, door: '#984231', seed: 7, stain: '#ab8757' });
  const { k, x0, z0 } = b;
  b.tube(-3.6, z0 + 0.28).tube(2.6, z0 + 0.28).tube(x0 + 0.28, -1.8, Math.PI / 2);

  b.place(fridge(['#c2352a', '#f0deb6', '#c2352a', '#42592a']), -5.9, z0 + 0.8, 1.6, 1.5);
  b.place(fridge(['#5e958c', '#6a9ac0', '#f0deb6', '#5d7535']), -4.35, z0 + 0.8, 1.6, 1.5);
  b.place(fridge(['#f2bd48', '#a8661f', '#d9922c', '#42592a']), -2.8, z0 + 0.8, 1.6, 1.5);
  b.place(shelf(3.4, 4, 1), -0.1, z0 + 0.65, 3.6, 1.2);

  // Tresenbereich rechts hinten mit Tabakwand
  const tabak = new Kit();
  tabak.box(3.8, 2.0, 0.3, 0, 1.7, 0, '#44291b', S.WOOD);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) tabak.box(0.24, 0.32, 0.14, -1.68 + i * 0.306, 1.82 + r * 0.46, 0.18, WARE[(i * 5 + r * 3) % WARE.length]).box(0.24, 0.1, 0.15, -1.68 + i * 0.306, 1.82 + r * 0.46, 0.185, '#f0deb6');
  tabak.box(3.8, 0.4, 0.2, 0, 3.75, 0.1, '#ffdf7e', S.GLOW).box(0.4, 0.2, 0.24, -0.9, 3.85, 0.12, '#bd2f26').box(1.0, 0.2, 0.24, 0.2, 3.85, 0.12, '#bd2f26');
  k.put(tabak, 4.4, 0, z0 + 0.25);
  const counter = new Kit();
  counter.box(4.2, 1.25, 1.0, 0, 0, 0, '#984231', S.WOOD).box(4.4, 0.14, 1.2, 0, 1.25, 0, '#d3a160', S.WOOD);
  for (let i = 0; i < 7; i++) counter.box(0.5, 0.9, 0.06, -1.8 + i * 0.6, 0.15, 0.51, i % 2 ? '#b95a40' : '#e6d6b2');
  counter.box(0.8, 0.45, 0.6, 0.9, 1.39, -0.05, '#524942', S.METAL).box(0.5, 0.35, 0.08, 0.9, 1.84, -0.2, '#393637').box(0.4, 0.2, 0.04, 0.9, 1.92, -0.14, '#94bda8', S.GLOW);
  [0, 1, 2].forEach((i) => counter.cyl(0.2, 0.17, 0.42, -1.6 + i * 0.5, 1.39, 0.2, ['#c98a9c', '#f2bd48', '#6f883d'][i], S.PLAIN, 8).cyl(0.21, 0.21, 0.08, -1.6 + i * 0.5, 1.81, 0.2, '#bd2f26', S.PLAIN, 8));
  counter.box(0.6, 0.3, 0.5, 1.75, 1.39, 0.1, '#e6d6b2').box(0.2, 0.7, 0.4, 0.1, 1.39, 0.15, '#3a659a');
  b.place(counter, 4.3, -1.9, 4.5, 1.3);

  // Mittelgang: zwei Rücken an Rücken stehende Regale
  const isle = new Kit();
  isle.put(shelf(3.2, 2, 4), 0, 0, 0.45).put(shelf(3.2, 2, 2), 0, 0, -0.45, Math.PI);
  isle.box(3.3, 0.1, 1.8, 0, 1.8, 0, '#7a4b2a', S.WOOD).put(PARTS.crate(0.9, 0.45, 0.7), -0.9, 1.9, 0, 0.1).put(PARTS.bottles(['#f2bd48', '#c2352a'], 0.9, 6), 0.7, 1.9, 0.1);
  b.place(isle, -1.7, 0.1, 3.4, 2.0);

  // Zeitungsständer an der linken Wand, Poster
  const news = new Kit();
  news.box(2.6, 2.1, 0.2, 0, 0.1, -0.2, '#5c3822', S.WOOD);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) news.box(0.42, 0.54, 0.08, -1.03 + i * 0.51, 0.25 + r * 0.64, 0.12 - r * 0.07, ['#f0deb6', '#e6d6b2', '#dfc594'][(i + r) % 3], S.PLAIN, 0, -0.15).box(0.36, 0.14, 0.1, -1.03 + i * 0.51, 0.58 + r * 0.64, 0.1 - r * 0.07, WARE[(i * 3 + r) % 5]);
  b.place(news, x0 + 0.5, -1.7, 1.1, 2.8, Math.PI / 2);
  [['#c2352a', -3.8], ['#3a659a', 0.9]].forEach(([c, z]) => k.box(0.05, 1.3, 0.95, x0 + 0.04, 2.2, z, c).box(0.06, 0.4, 0.7, x0 + 0.05, 2.9, z, '#f2bd48').box(0.06, 0.4, 0.5, x0 + 0.05, 2.35, z, '#f0deb6'));

  // Getränkekisten
  const kisten = (c, x, z, n, rot = 0) => {
    for (let i = 0; i < n; i++) {
      k.box(1.05, 0.5, 0.78, x, i * 0.55, z, c, S.PLAIN, rot + (i % 2) * 0.05).box(0.5, 0.14, 0.8, x, i * 0.55 + 0.26, z, '#f0deb6', S.PLAIN, rot + (i % 2) * 0.05);
    }
    k.put(PARTS.bottles(['#6b4128', '#42592a'], 0.95, 5), x, n * 0.55 - 0.18, z - 0.15, rot).put(PARTS.bottles(['#6b4128', '#42592a'], 0.95, 5), x, n * 0.55 - 0.18, z + 0.18, rot);
    b.solid(x, z, 1.15, 0.95);
  };
  kisten('#bd2f26', 6.2, 1.0, 3); kisten('#3a659a', 6.2, 1.95, 2); kisten('#d9922c', 6.2, 2.9, 4); kisten('#567033', 5.0, 4.8, 1, 0.2);

  // Stehtisch mit Kaffee und zwei Hockern, Eistruhe
  const tisch = new Kit();
  tisch.cyl(0.85, 0.85, 0.12, 0, 1.55, 0, '#d3a160', S.PLAIN, 12).cyl(0.09, 0.09, 1.5, 0, 0.05, 0, '#393637', S.PLAIN, 6).cyl(0.5, 0.55, 0.08, 0, 0, 0, '#393637', S.PLAIN, 10);
  tisch.cyl(0.13, 0.1, 0.26, -0.3, 1.67, 0.2, '#f0deb6', S.PLAIN, 8).put(PARTS.bottles(['#42592a'], 0.2, 1), 0.3, 1.67, -0.1).box(0.5, 0.03, 0.36, 0.1, 1.67, 0.4, '#e6d6b2', S.PLAIN, 0.4);
  b.place(tisch, 2.4, 3.2, 1.7, 1.7);
  [[1.1, 4.1], [3.7, 3.9]].forEach(([x, z]) => { k.cyl(0.42, 0.42, 0.14, x, 1.0, z, '#bd2f26', S.PLAIN, 10).cyl(0.07, 0.07, 1.0, x, 0, z, '#887b6d', S.PLAIN, 6).cyl(0.34, 0.38, 0.06, x, 0, z, '#524942', S.PLAIN, 8); b.solid(x, z, 0.8, 0.8); });
  const eis = new Kit();
  eis.box(2.6, 1.1, 1.15, 0, 0, 0, '#dfe0cc', S.PLAIN).box(2.62, 0.3, 1.17, 0, 0.35, 0, '#6a9ac0').box(2.4, 0.06, 0.95, 0, 1.1, 0, '#94bda8').box(0.08, 0.1, 1.0, 0, 1.12, 0, '#887b6d');
  for (let i = 0; i < 10; i++) eis.box(0.36, 0.05, 0.3, -1.0 + (i % 5) * 0.48, 1.15, i > 4 ? 0.22 : -0.2, WARE[(i * 3) % WARE.length], S.PLAIN, i);
  b.place(eis, -2.7, 4.5, 2.8, 1.3);

  const neon = [1.35, 1.3, 0.95], kalt = [0.5, 1.25, 1.3];
  b.lamps.push(
    { x: -4.4, y: 1.8, z: z0 + 2.1, r: 3.6, color: kalt }, { x: -3.6, y: 3.4, z: z0 + 1, r: 4.2, color: neon }, { x: 1.4, y: 3.4, z: z0 + 1, r: 4.4, color: neon },
    { x: 4.4, y: 3.2, z: z0 + 1.2, r: 4.2, color: [2.0, 1.4, 0.5] }, { x: x0 + 0.9, y: 3.2, z: -1.8, r: 4.2, color: neon },
    { x: 2.4, y: 3.2, z: 3.0, r: 4.6, color: [1.9, 1.35, 0.6] }, { x: x0 + 0.8, y: 3, z: DOOR_Z, r: 3.2, color: [0.5, 1, 0.4] }, { x: -2.7, y: 1.8, z: 4.2, r: 2.4, color: kalt }
  );
  b.person(4.5, -3.3, 0, { skin: '#cf935f', hair: '#1c1410', top: '#3b7074', pants: '#393637', shoes: '#1f1410', accent: '#dfc594', style: [HEAD.LANG, WEAR.JACKE, CARRY.NICHTS] });
  b.person(1.5, 2.3, 0.9, { skin: '#f0c39a', hair: '#9a6436', top: '#d39a32', pants: '#3a4f72', shoes: '#e6d6b2', accent: '#8c2a22', style: [HEAD.MUETZE, WEAR.JACKE, CARRY.TASCHE] });

  // Wände: Aushänge, Uhr, Lüftung, Brett über dem Zeitungsständer
  b.onWall('left', -1.8, 2.55, wall.board(2.6, 6)).onWall('left', -1.8, 3.35, wall.notes(8, 8)).onWall('left', 1.75, 1.75, wall.extinguisher()).onWall('left', 1.85, 3.3, wall.clock());
  b.onWall('back', 2.05, 2.3, wall.poster(12, 0.8, 1.3)).onWall('back', 6.55, 2.6, wall.notes(4, 3)).onWall('back', -4.3, 3.35, wall.vent(1.4, 0.55)).onWall('left', -4.6, 3.2, wall.conduit(1.4, 0.6, 3)).onWall('left', 5.1, 1.9, wall.notes(4, 12));
  // Preisschilder und Aufsteller an Kühlschränken, Regal und Truhe
  for (let i = 0; i < 9; i++) k.box(0.22, 0.16, 0.05, -6.3 + i * 0.5, 2.36 + (i % 3) * 0.05, z0 + 1.45, i % 3 ? '#fbf1d6' : '#f2bd48');
  b.drop(thing.carton(5, 0.9, 0.5), -5.7, z0 + 0.8, 3.1, 0.1).drop(thing.carton(2, 0.8, 0.6), -4.4, z0 + 0.8, 3.1, -0.15).drop(PARTS.crate(0.9, 0.4, 0.7, '#bd2f26'), -3.0, z0 + 0.8, 3.1).drop(thing.carton(7, 1.0, 0.45), -0.7, z0 + 0.6, 3.42).drop(thing.carton(4, 0.9, 0.55), 0.6, z0 + 0.6, 3.42, 0.2);
  // Tresen: Zahlteller, Feuerzeuge, Kaugummi, Kaffeebecher, Zeitung
  b.drop(floor.litter(14, 0.8, 4, ['#c2352a', '#f2bd48', '#3a659a', '#567033']), 4.3, -1.6, 1.39).drop(thing.mug('#c2352a'), 5.5, -2.1, 1.39).drop(floor.papers(3, 0.5, 5), 3.5, -1.75, 1.39);
  k.box(0.75, 0.9, 0.06, 4.0, 0, -0.95, '#5c3822', S.WOOD, 0, -0.15).box(0.6, 0.62, 0.07, 4.0, 0.14, -0.93, '#1f1410', S.PLAIN, 0, -0.15);
  [0.24, 0.4, 0.56].forEach((y, i) => k.box(0.42 - i * 0.08, 0.07, 0.08, 4.0, y, -0.89 - i * 0.02, i === 1 ? '#f2bd48' : '#fbf1d6'));
  b.solid(4.0, -0.95, 0.8, 0.4);
  b.drop(thing.ashtray(), 2.75, 3.4, 1.67).drop(floor.papers(2, 0.4, 3), 2.0, 3.0, 1.67);
  // Boden: abgelaufene Gasse, Kassenzettel, Fußmatte, Wischeimer, Lieferung
  b.drop(floor.worn(8, 3, 0.92, 0.92, 5, ['#8a7650', '#a0885c', '#887b6d']), -2.2, 2.9).drop(floor.worn(3, 7, 0.92, 0.92, 8, ['#8a7650', '#a0885c', '#887b6d']), 1.4, -0.9);
  b.drop(floor.papers(4, 1.6, 6), 2.6, -0.5).drop(floor.papers(3, 1.8, 2), -4.4, 1.9).drop(floor.litter(18, 3, 9), 2.6, 3.4).drop(floor.litter(14, 2.6, 12), -4.6, -2.2).drop(floor.puddle(0.45, 4, '#8b7f4d'), -4.3, -2.9);
  k.box(1.7, 0.04, 1.2, 1.2, 0, 5.0, '#53241c').box(1.4, 0.05, 0.9, 1.2, 0, 5.0, '#763125');
  b.place(thing.bucket(), -6.4, 0.65, 0.8, 0.8).place(thing.carton(8), 6.3, 4.0, 1.0, 0.9, 1.4).place(thing.carton(9, 0.85, 0.5), 6.3, 4.95, 0.9, 0.8, 0.2).place(thing.sack('#3a659a'), -0.6, 5.0, 0.8, 0.7);
  b.drop(thing.carton(11, 0.7, 0.4), 6.3, 4.0, 0.62, 0.3);
  // Drehständer mit Karten
  const dreh = new Kit().cyl(0.4, 0.46, 0.1, 0, 0, 0, '#393637', S.PLAIN, 8).cyl(0.07, 0.07, 2.2, 0, 0.1, 0, '#a59684', S.PLAIN, 6);
  for (let i = 0; i < 24; i++) { const a = (i % 6) * Math.PI / 3; dreh.box(0.28, 0.36, 0.06, Math.sin(a) * 0.34, 0.55 + Math.floor(i / 6) * 0.44, Math.cos(a) * 0.34, WARE[(i * 5) % WARE.length], S.PLAIN, a); }
  b.place(dreh, 0.9, 1.0, 0.9, 0.9);
  return b;
}
