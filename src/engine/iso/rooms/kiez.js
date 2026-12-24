import { Kit, PARTS } from '../propKit.js';
import { S } from '../surfaceCodes.js';
import { HEAD, WEAR, CARRY } from '../figureStyle.js';
import { CAST } from '../../../data/story/cast.js';
import { wall, floor, thing } from './details.js';
import { RoomBuild, DOOR_Z } from './shell.js';

// Sechs Räume der Bekannten: Hassans Kiosk, Taxizentrale, Boxkeller, Restaurant von Onkel Aziz, Kanzlei, Imbiss.
// Werden nach dem Start nachgeladen (hideout.addRooms). spots: Stellen, an denen die Aktionstaste etwas tut.
const WARE = ['#c2352a', '#f2bd48', '#567033', '#3a659a', '#d9922c', '#875180', '#f0deb6', '#5e958c'];
const IRON = '#393637', WOOD = '#7a4b2a', PAPER = '#f0deb6';
const WARM = [2.0, 1.4, 0.6], NEON = [1.35, 1.3, 0.95], KALT = [0.5, 1.2, 1.3], ROT = [1.9, 0.6, 0.4];
const extra = (skin, hair, top, style, pants = '#3f3f46') => ({ skin, hair, top, pants, shoes: '#1f1410', accent: '#e6d6b2', style });

const lamp = (b, x, z, y = 3.4, color = '#ffe9a0') => b.drop(new Kit().cyl(0.03, 0.03, 1.4, 0, 0, 0, IRON, S.PLAIN, 5).cyl(0.42, 0.2, 0.3, 0, -0.25, 0, '#42592a', S.METAL, 10).cyl(0.3, 0.3, 0.05, 0, -0.29, 0, color, S.GLOW, 10), x, z, y);
const stool = (b, x, z, color = '#bd2f26') => { b.k.cyl(0.42, 0.42, 0.14, x, 1.0, z, color, S.PLAIN, 10).cyl(0.07, 0.07, 1.0, x, 0, z, '#887b6d', S.PLAIN, 6).cyl(0.34, 0.38, 0.06, x, 0, z, '#524942', S.PLAIN, 8); b.solid(x, z, 0.8, 0.8); };
const table = (cloth, w = 1.9, d = 1.5) => new Kit().box(w, 0.1, d, 0, 1.3, 0, WOOD, S.WOOD).box(w + 0.1, 0.05, d + 0.1, 0, 1.4, 0, cloth).box(w + 0.12, 0.35, 0.04, 0, 1.08, d / 2 + 0.05, cloth).box(0.3, 1.3, 0.3, 0, 0, 0, '#54301e', S.WOOD);
const counter = (len, front, top = '#9a6436') => new Kit().box(len, 1.35, 1.1, 0, 0, 0, front, S.WOOD).box(len + 0.2, 0.12, 1.3, 0, 1.35, 0, top, S.WOOD).box(len, 0.14, 0.06, 0, 0.1, 0.57, '#2f1e16');
const till = () => new Kit().box(0.8, 0.4, 0.6, 0, 0, 0, '#524942', S.METAL).box(0.7, 0.36, 0.1, 0, 0.4, -0.15, '#3a4f58', S.METAL).box(0.5, 0.18, 0.04, 0, 0.5, -0.08, '#94bda8', S.GLOW);
const rack = (w, boards, seed) => {
  const s = new Kit().box(w, boards * 0.72 + 0.2, 0.1, 0, 0, -0.3, '#5c3822', S.WOOD);
  for (let r = 0; r < boards; r++) { s.box(w, 0.08, 0.65, 0, 0.1 + r * 0.72, 0, '#a9763f', S.WOOD); for (let i = 0; i < Math.floor(w / 0.34); i++) s.box(0.26, 0.28 + ((i * 5 + r + seed) % 4) * 0.07, 0.34, -w / 2 + 0.22 + i * 0.34, 0.18 + r * 0.72, 0.08, WARE[(Math.floor(i / 2) + r * 3 + seed) % WARE.length]); }
  return s;
};
const frame = (w, h, inner, rim = '#c9a45c') => new Kit().box(w, h, 0.08, 0, 0, 0.05, rim, S.WOOD).box(w - 0.18, h - 0.18, 0.04, 0, 0.09, 0.09, inner);

// Hassans Kiosk: eng, Zeitungen, Zigarettenwand, Kinderzeichnungen, das Anschreibeheft liegt offen
export function kiosk() {
  const b = new RoomBuild({ wall: '#c98a4c', wainscot: '#42592a', floor: '#a98c5c', floorCode: S.FLIESE, door: '#42592a', seed: 21 });
  const { x0, z0 } = b;
  b.tube(-2.5, z0 + 0.28).tube(3.2, z0 + 0.28);
  b.place(rack(5.6, 5, 2), -3.6, z0 + 0.5, 5.8, 0.9).place(rack(4.2, 5, 5), 2.4, z0 + 0.5, 4.4, 0.9);
  b.place(counter(5.2, '#567033'), 2.2, -1.9, 5.4, 1.3).drop(till(), 3.7, -2.0, 1.47).drop(floor.papers(5, 0.5, 4), 1.6, -1.8, 1.48).drop(thing.mug('#f2bd48'), 0.4, -2.1, 1.47);
  b.drop(new Kit().box(0.7, 0.06, 0.5, 0, 0, 0, '#c2352a').box(0.62, 0.03, 0.44, 0, 0.06, 0, '#fbf1d6').box(0.04, 0.04, 0.46, 0, 0.08, 0, '#8e2a22'), 2.6, -1.7, 1.47, 0.2);
  const news = new Kit().box(3.4, 0.7, 1.0, 0, 0, 0, WOOD, S.WOOD);
  for (let i = 0; i < 5; i++) news.box(0.55, 0.16 + (i % 3) * 0.08, 0.8, -1.36 + i * 0.68, 0.7, 0, i % 2 ? '#e6d6b2' : PAPER).box(0.45, 0.02, 0.2, -1.36 + i * 0.68, 0.87 + (i % 3) * 0.08, -0.2, WARE[i]);
  b.place(news, x0 + 0.7, -1.2, 1.2, 3.6, Math.PI / 2);
  b.place(new Kit().put(PARTS.crate(1.1, 0.8, 0.9), 0, 0, 0).put(PARTS.bottles(['#567033', '#c2352a'], 0.9, 6), 0, 0.6, 0), 6.1, 1.6, 1.2, 1.1).place(thing.carton(3, 1.1, 0.8), 6.0, 3.4, 1.2, 1.0);
  stool(b, 0.8, 0.9, '#567033'); stool(b, -3.6, 3.4, '#567033');
  b.onWall('left', 1.2, 1.9, wall.notes(7, 3)).onWall('left', -1.2, 2.5, wall.board(2.4, 3)).onWall('back', -0.2, 3.9, wall.clock()).onWall('back', 5.8, 2.2, wall.poster(5));
  b.lamps.push({ x: -3.6, y: 3.4, z: z0 + 1, r: 4.4, color: NEON }, { x: 3, y: 3.2, z: z0 + 1.6, r: 4.8, color: WARM }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: [0.5, 1, 0.4] }, { x: 2, y: 3, z: 2.6, r: 4.4, color: WARM });
  b.person(2.2, -3.2, 0, CAST.hassan.look);
  b.person(5.2, 0.6, -0.8, extra('#e0b08a', '#8a8a8a', '#6f5aa8', [HEAD.DUTT, WEAR.MANTEL, CARRY.TUETE]));
  b.spots = [{ x: 2.2, z: -0.6, r: 1.9, act: 'handel', text: 'Bei Hassan unter dem Tresen schauen' }, { x: x0 + 1.9, z: -1.2, r: 1.8, act: 'zeitung', text: 'Zeitung lesen' }];
  return b;
}

// Taxizentrale: Funktisch, Stadtplan mit Lämpchen, Schlüsselbrett, Fahrer in der Pause
export function taxi() {
  const b = new RoomBuild({ wall: '#b7a26a', wainscot: '#3a4f58', floor: '#8a7a5c', floorCode: S.FLOOR, door: '#d9922c', seed: 31 });
  const { x0, z0 } = b;
  b.tube(0, z0 + 0.28).tube(x0 + 0.28, -1.8, Math.PI / 2);
  const map = frame(4.6, 2.5, '#dfc594');
  for (let i = 0; i < 9; i++) map.box(3.9 - (i % 3), 0.05, 0.02, ((i * 7) % 5) * 0.2 - 0.4, 0.3 + i * 0.22, 0.12, i % 3 ? '#a98c5c' : '#5e958c').box(0.12, 0.12, 0.05, -1.9 + ((i * 11) % 9) * 0.45, 0.35 + ((i * 5) % 8) * 0.25, 0.14, i % 2 ? '#c2352a' : '#7f9244', S.GLOW);
  b.onWall('back', -1.6, 1.75, map);
  const desk = counter(4.6, '#54606a');
  [-1.4, 0].forEach((x) => desk.box(1.0, 0.75, 0.6, x, 1.47, -0.1, IRON, S.METAL).box(0.84, 0.55, 0.04, x, 1.57, 0.21, '#94bda8', S.GLOW));
  desk.box(0.7, 0.4, 0.5, 1.3, 1.47, 0, '#2f302c', S.METAL).cyl(0.03, 0.03, 0.6, 1.3, 1.87, 0, IRON, S.PLAIN, 5).cyl(0.09, 0.09, 0.14, 1.3, 2.45, 0, '#524942', S.PLAIN, 8).box(0.1, 0.1, 0.04, 1.1, 1.6, 0.26, '#e0523a', S.GLOW);
  b.place(desk, -1.6, -2.4, 4.8, 1.3).drop(thing.mug('#d9922c'), 0.3, -2.0, 1.47).drop(floor.papers(4, 0.6, 9), -3.1, -2.0, 1.48);
  const keys = new Kit().box(1.9, 1.5, 0.08, 0, 0, 0.05, WOOD, S.WOOD);
  for (let i = 0; i < 15; i++) if (i % 4) keys.box(0.07, 0.24, 0.05, -0.75 + (i % 5) * 0.37, 1.1 - Math.floor(i / 5) * 0.45, 0.12, i % 3 ? '#f2bd48' : '#c0b29d', S.METAL);
  b.onWall('back', 3.0, 2.0, keys).onWall('back', 5.4, 2.1, wall.poster(9)).onWall('left', -3.6, 2.4, wall.clock()).onWall('left', 0.6, 2.0, wall.notes(8, 11));
  const sofa = new Kit().box(3.6, 0.6, 1.2, 0, 0.1, 0, '#6b4128').box(3.6, 1.0, 0.35, 0, 0.6, -0.5, '#54301e').box(0.35, 0.95, 1.2, -1.8, 0.1, 0, '#54301e').box(0.35, 0.95, 1.2, 1.8, 0.1, 0, '#54301e');
  b.place(sofa, 6.1, 1.6, 1.5, 3.8, -Math.PI / 2).place(table('#c9a45c', 1.5, 1.1), 3.7, 1.7, 1.6, 1.2).drop(thing.mug(), 3.4, 1.6, 1.45).drop(thing.ashtray(), 4.1, 1.9, 1.45);
  b.place(new Kit().box(1.2, 2.9, 1.0, 0, 0, 0, '#8e2a22', S.METAL).box(0.9, 1.1, 0.05, 0, 1.4, 0.5, '#f2bd48', S.GLOW).box(0.5, 0.4, 0.06, 0, 0.5, 0.5, '#1f1410'), x0 + 0.7, -4.4, 1.2, 1.3, Math.PI / 2);
  b.lamps.push({ x: -1.6, y: 3.2, z: -3, r: 4.8, color: NEON }, { x: -1.6, y: 1.8, z: -1.6, r: 3, color: KALT }, { x: 4.6, y: 3, z: 2, r: 4.4, color: WARM }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: WARM });
  b.person(-1.6, -3.7, 0, CAST.mehmet.look);
  b.person(4.6, 3.6, -2.4, extra('#c68e5f', '#1c1410', '#3a4f72', [HEAD.KAPPE, WEAR.JACKE, CARRY.NICHTS]));
  b.spots = [{ x: -1.6, z: -1.0, r: 2.1, act: 'taxi', text: 'Sich fahren lassen' }, { x: 3.8, z: 2.9, r: 1.4, act: 'plausch', text: 'Fahrern zuhören' }];
  return b;
}

// Boxkeller: Ring, Sandsäcke, Spinde, eine Glocke, die nie jemand repariert
export function boxkeller() {
  const b = new RoomBuild({ wall: '#8a6a55', wallCode: S.BRICK, wainscot: '#6b2f24', floor: '#6e5a44', floorCode: S.WOOD, door: IRON, seed: 41, night: 0.5 });
  const { k, x0, z0 } = b;
  const ring = new Kit().box(5.6, 0.7, 5.2, 0, 0, 0, '#44291b', S.WOOD).box(5.3, 0.08, 4.9, 0, 0.7, 0, '#d9cdb0');
  [[-2.55, -2.35], [2.55, -2.35], [-2.55, 2.35], [2.55, 2.35]].forEach(([x, z], i) => ring.cyl(0.12, 0.12, 2.3, x, 0.7, z, i % 3 ? '#e6d6b2' : '#c2352a', S.METAL, 8).box(0.3, 1.2, 0.3, x * 0.95, 1.4, z * 0.95, i % 3 ? '#f0deb6' : '#c2352a'));
  [1.5, 2.05, 2.6].forEach((y, i) => { const c = ['#f0deb6', '#c2352a', '#3a659a'][i]; ring.box(5.1, 0.07, 0.07, 0, y, -2.35, c).box(0.07, 0.07, 4.7, -2.55, y, 0, c).box(0.07, 0.07, 4.7, 2.55, y, 0, c).box(5.1, 0.07, 0.07, 0, y, 2.35, c); });
  b.place(ring, 3.6, -1.9, 5.8, 5.4);
  [[-3.7, -2.4], [-1.6, -3.6]].forEach(([x, z], i) => { b.drop(new Kit().cyl(0.03, 0.03, 1.4, 0, 1.9, 0, '#c0b29d', S.METAL, 5).cyl(0.42, 0.46, 1.7, 0, 0, 0, i ? '#26221f' : '#8e2a22', S.PLAIN, 10).cyl(0.47, 0.47, 0.12, 0, 0.8, 0, '#e6d6b2', S.PLAIN, 10), x, z, 0.95); b.solid(x, z, 0.9, 0.9); });
  const lockers = new Kit();
  for (let i = 0; i < 4; i++) lockers.box(0.86, 2.6, 0.8, -1.35 + i * 0.9, 0, 0, i % 2 ? '#5e7a72' : '#54706a', S.METAL).box(0.5, 0.05, 0.03, -1.35 + i * 0.9, 2.2, 0.41, IRON).box(0.08, 0.25, 0.05, -1.1 + i * 0.9, 1.2, 0.42, '#c0b29d');
  b.place(lockers, x0 + 0.6, -1.6, 1.0, 3.7, Math.PI / 2);
  b.place(new Kit().box(3.2, 0.12, 0.7, 0, 0.7, 0, WOOD, S.WOOD).box(0.12, 0.7, 0.6, -1.3, 0, 0, IRON).box(0.12, 0.7, 0.6, 1.3, 0, 0, IRON).box(0.5, 0.25, 0.4, -0.7, 0.82, 0, '#c2352a').box(0.5, 0.25, 0.4, -0.1, 0.82, 0.05, '#c2352a').box(0.9, 0.1, 0.5, 0.9, 0.82, 0, '#f0deb6'), 0.4, 4.3, 3.4, 0.9).place(thing.bucket(), 6.3, 2.6, 0.8, 0.8);
  b.onWall('back', -5.4, 2.2, wall.poster(3)).onWall('back', -3.2, 2.2, wall.poster(14)).onWall('back', 0.2, 3.7, wall.clock()).onWall('left', 1.6, 2.2, wall.notes(5, 2)).onWall('left', -4.7, 2.8, wall.conduit(1.4, 0.7, 3));
  lamp(b, 3.6, -1.9, 3.5); lamp(b, 1.9, -1.0, 3.6);
  k.put(floor.worn(-3, 0, 3, 3, 5, ['#5c4a38', '#7d674e']), 0, 0, 0);
  b.lamps.push({ x: 3.6, y: 3.2, z: -1.9, r: 5.2, color: WARM }, { x: -3.2, y: 3, z: -3, r: 4, color: ROT }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: WARM }, { x: 0.4, y: 2.8, z: 3.6, r: 3.4, color: WARM });
  b.person(-0.4, 1.4, -2.2, CAST.kalle.look);
  b.person(-4.6, -3.2, 0.8, extra('#8d5524', '#1c1410', '#3a659a', [HEAD.KURZ, WEAR.SHIRT, CARRY.NICHTS]), 0.7);
  b.spots = [{ x: -2.8, z: -1.6, r: 2.0, act: 'training', text: 'Eine Stunde am Sandsack (80 €)' }];
  return b;
}

// Restaurant von Onkel Aziz: weiße Decken, ein Tisch, der nie frei ist, Bilder aus fünfzig Jahren
export function restaurant() {
  const b = new RoomBuild({ wall: '#a5583f', wainscot: '#54301e', wainscotCode: S.WOOD, floor: '#7a4b2a', floorCode: S.WOOD, door: '#8e2a22', seed: 51, night: 0.4 });
  const { x0, z0 } = b;
  const gedeck = (cloth) => { const q = table(cloth, 2.0, 1.6); [-0.55, 0.55].forEach((x) => q.cyl(0.26, 0.22, 0.05, x, 1.45, 0.2, '#fbf1d6', S.PLAIN, 10).cyl(0.07, 0.09, 0.26, x + 0.2, 1.45, -0.35, '#94bda8', S.PLAIN, 6)); return q.cyl(0.08, 0.1, 0.3, 0, 1.45, -0.1, '#c2352a', S.PLAIN, 7).leaf(0.17, 0, 1.85, -0.1, '#e8c14a', 1); };
  [[-2.9, 0.5], [0.9, 1.5], [-0.6, 4.2], [4.6, 3.8]].forEach(([x, z], i) => { b.place(gedeck(i === 1 ? '#f7f1e3' : PAPER), x, z, 2.1, 1.7); b.place(PARTS.chair('#54301e'), x - 1.5, z, 0.8, 0.8, Math.PI / 2); b.place(PARTS.chair('#54301e'), x + 1.5, z, 0.8, 0.8, -Math.PI / 2); });
  b.place(counter(5.0, '#6b2f24', '#c9a45c'), 3.8, -3.2, 5.2, 1.3).drop(till(), 5.4, -3.2, 1.47).drop(PARTS.bottles(['#567033', '#8e2a22', '#a8661f'], 1.6, 8), 3.4, -3.3, 1.47);
  b.place(rack(4.6, 4, 7), 3.8, z0 + 0.4, 4.8, 0.7);
  const ofen = new Kit().box(2.4, 2.0, 1.6, 0, 0, 0, '#a5583f', S.BRICK).cyl(1.0, 1.2, 0.9, 0, 2.0, 0, '#8a4a36', S.BRICK, 10).box(1.1, 0.7, 0.08, 0, 1.0, 0.8, '#1f1410').box(0.8, 0.3, 0.1, 0, 1.05, 0.82, '#e0523a', S.GLOW);
  b.place(ofen, -5.2, z0 + 1.0, 2.6, 1.9);
  [[-2.6, '#5e958c'], [-1.1, '#c9a871'], [0.4, '#875180']].forEach(([x, c], i) => b.onWall('back', x, 2.2 + (i % 2) * 0.4, frame(1.1, 0.9, c)));
  b.onWall('left', -3.0, 2.2, frame(1.3, 1.6, '#567033')).onWall('left', -0.6, 2.4, frame(0.9, 0.8, '#d9922c')).onWall('left', 1.2, 2.3, frame(0.9, 1.1, '#3a659a'));
  [[-2.9, 0.5], [0.9, 1.5], [4.6, 3.8]].forEach(([x, z]) => lamp(b, x, z));
  b.lamps.push({ x: -2.9, y: 3, z: 0.5, r: 3.6, color: WARM }, { x: 0.9, y: 3, z: 1.5, r: 3.8, color: WARM }, { x: 4.6, y: 3, z: 3.8, r: 3.4, color: WARM }, { x: 3.8, y: 3, z: -4, r: 4, color: WARM }, { x: -5.2, y: 1.5, z: -3, r: 3.4, color: ROT });
  b.person(1.5, 0.1, 0.9, CAST.aziz.look);
  b.person(3.8, -4.4, 0, extra('#c68e5f', '#2b1d14', '#fbf1d6', [HEAD.KURZ, WEAR.SHIRT, CARRY.NICHTS]));
  b.person(-4.6, 2.2, 1.9, extra('#f1d1b5', '#d6b370', '#3f8f86', [HEAD.LANG, WEAR.ROCK, CARRY.TASCHE]));
  b.spots = [{ x: 3.6, z: -1.8, r: 2.1, act: 'essen', text: 'Essen bestellen (25 €)' }, { x: 2.9, z: 0.4, r: 1.6, act: 'rat', text: 'Onkel Aziz um Rat fragen' }];
  return b;
}

// Kanzlei: Aktenwand, Schreibtisch, Ledersessel, ein Diplom, das schief hängt
export function kanzlei() {
  const b = new RoomBuild({ wall: '#7d8a6a', wainscot: '#54301e', wainscotCode: S.WOOD, floor: '#8a5a34', floorCode: S.WOOD, door: '#54301e', seed: 61 });
  const { x0, z0 } = b;
  const akten = new Kit().box(6.4, 4.0, 0.12, 0, 0, -0.35, '#44291b', S.WOOD);
  for (let r = 0; r < 5; r++) { akten.box(6.4, 0.09, 0.75, 0, 0.1 + r * 0.78, 0, '#6b4128', S.WOOD); for (let i = 0; i < 24; i++) if ((i * 5 + r * 3) % 11) akten.box(0.2, 0.5 + ((i + r) % 3) * 0.05, 0.5, -3.05 + i * 0.265, 0.19 + r * 0.78, 0, ['#3a4f72', '#8e2a22', '#567033', '#e6d6b2', '#2f302c'][(i * 3 + r) % 5]).box(0.12, 0.14, 0.02, -3.05 + i * 0.265, 0.4 + r * 0.78, 0.26, '#fbf1d6'); }
  b.place(akten, 2.8, z0 + 0.5, 6.6, 0.9);
  const desk = new Kit().box(4.0, 0.16, 1.9, 0, 1.3, 0, '#54301e', S.WOOD).box(1.0, 1.3, 1.6, -1.4, 0, 0, '#44291b', S.WOOD).box(1.0, 1.3, 1.6, 1.4, 0, 0, '#44291b', S.WOOD).box(1.5, 0.03, 0.9, 0, 1.46, 0.2, '#42592a').cyl(0.16, 0.2, 0.06, -1.5, 1.46, -0.3, '#c9a45c', S.METAL, 8).cyl(0.03, 0.03, 0.6, -1.5, 1.5, -0.3, '#c9a45c', S.METAL, 5).box(0.8, 0.24, 0.3, -1.4, 2.05, -0.25, '#7f9244', S.GLOW);
  b.place(desk, 1.6, -1.6, 4.2, 2.0).drop(floor.papers(6, 0.6, 7), 1.7, -1.4, 1.5).drop(thing.mug('#26221f'), 2.9, -1.2, 1.46);
  const sessel = (c) => new Kit().box(1.5, 0.6, 1.4, 0, 0.12, 0, c).box(1.5, 1.2, 0.35, 0, 0.6, -0.6, c).box(0.3, 0.9, 1.4, -0.75, 0.12, 0, c).box(0.3, 0.9, 1.4, 0.75, 0.12, 0, c);
  b.place(sessel('#6b2f24'), 0.4, 1.5, 1.7, 1.6, Math.PI).place(sessel('#6b2f24'), 3.0, 1.5, 1.7, 1.6, Math.PI);
  b.place(new Kit().box(2.2, 0.02, 1.0, 0, 0, 0, '#8e2a22').cyl(0.45, 0.35, 0.7, 0, 0, 0, '#c98a4c', S.PLAIN, 9).leaf(0.75, 0, 1.4, 0, '#567033').leaf(0.5, 0.4, 2.0, 0.1, '#6d8a3f').leaf(0.45, -0.35, 1.9, -0.1, '#42592a'), 6.1, 4.2, 1.2, 1.2);
  b.place(new Kit().box(1.5, 1.9, 1.2, 0, 0, 0, '#3a4f58', S.METAL).cyl(0.22, 0.22, 0.1, 0.2, 0.9, 0.6, '#c0b29d', S.METAL, 10, 'z').box(0.1, 0.3, 0.1, -0.35, 0.85, 0.62, '#c9a45c'), x0 + 0.8, -4.3, 1.4, 1.6, Math.PI / 2);
  b.onWall('back', -3.6, 2.2, frame(1.5, 1.1, '#fbf1d6')).onWall('back', -5.4, 2.5, frame(1.0, 1.3, '#5e958c')).onWall('left', -1.8, 2.0, frame(2.2, 1.5, '#c9a871')).onWall('left', 1.0, 3.1, wall.clock());
  lamp(b, 1.6, 0.6, 3.6);
  b.lamps.push({ x: 0.2, y: 2.2, z: -1.8, r: 3.2, color: [0.8, 1.5, 0.6] }, { x: 1.6, y: 3.2, z: 0.8, r: 4.8, color: WARM }, { x: 3, y: 3.2, z: -4, r: 4.2, color: WARM }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: WARM });
  b.person(1.6, -3.3, 0, CAST.sommerfeld.look);
  b.spots = [{ x: 1.7, z: 0.2, r: 1.9, act: 'anwalt', text: 'Akte besprechen (600 € sauber)' }];
  return b;
}

// Imbiss: Grill, Tresen, Stehtische, die Karte kennt nur drei Gerichte
export function imbiss() {
  const b = new RoomBuild({ wall: '#e0cfa0', wainscot: '#bd2f26', floor: '#c9b48a', floorCode: S.FLIESE, door: '#bd2f26', seed: 71 });
  const { x0, z0 } = b;
  b.tube(-2.4, z0 + 0.28).tube(3.2, z0 + 0.28);
  const tresen = counter(8.4, '#bd2f26', '#dfe0cc');
  tresen.box(2.4, 0.7, 0.9, -2.6, 1.47, -0.05, '#94bda8').box(2.5, 0.08, 1.0, -2.6, 2.17, -0.05, '#c0b29d', S.METAL);
  ['#c2352a', '#7f9244', '#f0deb6', '#d9922c', '#875180'].forEach((c, i) => tresen.box(0.4, 0.2, 0.6, -3.55 + i * 0.47, 1.5, 0, c));
  b.place(tresen, 1.2, -2.2, 8.6, 1.3).drop(till(), 4.6, -2.3, 1.47);
  const grill = new Kit().box(3.4, 1.3, 1.1, 0, 0, 0, '#887b6d', S.METAL).box(3.2, 0.08, 0.9, 0, 1.3, 0, IRON, S.METAL);
  for (let i = 0; i < 7; i++) grill.cyl(0.1, 0.1, 0.7, -1.3 + i * 0.43, 1.45, 0, i % 3 ? '#a8562f' : '#8a3f24', S.PLAIN, 6, 'z');
  b.place(grill.box(3.6, 0.7, 1.1, 0, 3.0, 0, '#c0b29d', S.METAL), -1.6, z0 + 0.7, 3.6, 1.2);
  const spit = new Kit().box(1.4, 1.3, 1.1, 0, 0, 0, '#887b6d', S.METAL).cyl(0.05, 0.05, 2.0, 0, 1.3, 0, '#c0b29d', S.METAL, 6).cyl(0.55, 0.3, 1.4, 0, 1.55, 0, '#a8562f', S.PLAIN, 10).cyl(0.57, 0.5, 0.3, 0, 2.6, 0, '#8a3f24', S.PLAIN, 10).box(0.9, 1.6, 0.08, 0, 1.4, -0.45, '#e0523a', S.GLOW);
  b.place(spit, 2.0, z0 + 0.7, 1.6, 1.2);
  const karte = frame(4.4, 1.0, '#26221f'); [0.62, 0.42, 0.22].forEach((y, i) => karte.box(2.2 - i * 0.3, 0.07, 0.03, -0.7, y, 0.13, '#fbf1d6').box(0.4, 0.07, 0.03, 1.5, y, 0.13, '#f2bd48', S.GLOW));
  b.onWall('back', 0.6, 3.75, karte).onWall('left', -2.8, 2.2, wall.poster(6)).onWall('left', -0.6, 2.2, wall.poster(17)).onWall('left', 1.3, 2.9, wall.clock());
  [[-2.8, 1.6], [2.2, 2.6]].forEach(([x, z]) => b.place(new Kit().cyl(0.8, 0.8, 0.12, 0, 1.6, 0, '#dfe0cc', S.PLAIN, 12).cyl(0.09, 0.09, 1.6, 0, 0, 0, IRON, S.PLAIN, 6).cyl(0.5, 0.55, 0.08, 0, 0, 0, IRON, S.PLAIN, 10).box(0.6, 0.06, 0.35, 0.1, 1.72, 0, '#fbf1d6').box(0.4, 0.1, 0.12, 0.1, 1.76, 0, '#a8562f').cyl(0.08, 0.08, 0.3, -0.35, 1.72, -0.2, '#c2352a', S.PLAIN, 7), x, z, 1.6, 1.6));
  b.place(new Kit().box(1.5, 3.0, 1.1, 0, 0, 0, '#3a659a', S.METAL).box(1.2, 2.2, 0.06, 0, 0.5, 0.55, '#94bda8', S.GLOW).put(PARTS.bottles(['#d9922c', '#567033', '#c2352a'], 1.1, 6), 0, 0.6, 0.6).put(PARTS.bottles(['#f0deb6', '#3a659a'], 1.1, 6), 0, 1.5, 0.6), 6.2, 1.2, 1.3, 1.6, -Math.PI / 2);
  b.lamps.push({ x: -2, y: 3.3, z: -4, r: 4.8, color: NEON }, { x: 3, y: 3.3, z: -4, r: 4.8, color: NEON }, { x: 2, y: 2, z: -4, r: 2.4, color: ROT }, { x: 0, y: 3, z: 2.4, r: 5, color: WARM });
  b.person(0.4, -3.4, 0, extra('#e0b08a', '#7a4a24', '#fbf1d6', [HEAD.DUTT, WEAR.SHIRT, CARRY.NICHTS]));
  b.person(3.4, 3.4, -2.2, extra('#c68e5f', '#1c1410', '#d9722c', [HEAD.KAPPE, WEAR.JACKE, CARRY.NICHTS]));
  b.spots = [{ x: 0.8, z: -0.8, r: 2.4, act: 'imbiss', text: 'Einmal mit allem (7 €)' }, { x: 2.2, z: 4.1, r: 1.5, act: 'plausch', text: 'Beim Essen zuhören' }];
  return b;
}

export const KIEZ_ROOMS = [
  { id: 'kiosk', build: kiosk, place: 'hassan_kiosk', enter: 'Hassans Kiosk betreten', color: '#567033' },
  { id: 'taxi', build: taxi, place: 'taxizentrale', enter: 'Taxizentrale betreten', color: '#d9922c' },
  { id: 'boxkeller', build: boxkeller, place: 'boxkeller', enter: 'Boxkeller betreten', color: '#8e2a22' },
  { id: 'restaurant', build: restaurant, place: 'aziz_lokal', enter: 'Restaurant betreten', color: '#a5583f' },
  { id: 'kanzlei', build: kanzlei, place: 'kanzlei', enter: 'Kanzlei betreten', color: '#54606a' },
  { id: 'imbiss', build: imbiss, place: 'kotti', enter: 'Imbiss betreten', color: '#bd2f26' }
];
