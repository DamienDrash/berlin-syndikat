import { Kit, PARTS } from '../propKit.js';
import { S } from '../surfaceCodes.js';
import { HEAD, WEAR, CARRY } from '../figureStyle.js';
import { CAST } from '../../../data/story/cast.js';
import { wall, floor, thing } from './details.js';
import { RoomBuild, DOOR_Z } from './shell.js';

// Schauplätze der großen Coups. Jeder Raum trägt neben Möbeln auch die Regie des Einbruchs:
//   b.heist = { id, name, start, exit, guards: [{ path, h, stay }], cams: [{ x, z, a, sweep, speed }], tasks: [{ x, z, name, secs, key, loot, dark, cams }], open: [[x0, z0, x1, z1]] }
// open: Bereiche, in denen man getarnt nicht auffällt. low(): über dieses Möbel sieht man hinweg.
const IRON = '#393637', WOOD = '#7a4b2a', DARK = '#1f1410', PAPER = '#f0deb6', GOLD = '#c9a45c', STEEL = '#887b6d';
const WARM = [2.0, 1.4, 0.6], NEON = [1.35, 1.3, 0.95], KALT = [0.5, 1.2, 1.3], ROT = [1.9, 0.6, 0.4], GRUEN = [0.5, 1.1, 0.5];
const guest = (skin, hair, top, style, pants = '#26292e') => ({ skin, hair, top, pants, shoes: DARK, accent: GOLD, style });

const low = (b) => { b.solids[b.solids.length - 1][4] = true; return b; };
const table = (cloth, w = 1.7, d = 1.4) => new Kit().box(w, 0.1, d, 0, 1.3, 0, WOOD, S.WOOD).box(w + 0.1, 0.05, d + 0.1, 0, 1.4, 0, cloth).box(0.3, 1.3, 0.3, 0, 0, 0, '#54301e', S.WOOD);
const counter = (len, front, top = '#9a6436') => new Kit().box(len, 1.35, 1.1, 0, 0, 0, front, S.WOOD).box(len + 0.2, 0.12, 1.3, 0, 1.35, 0, top, S.WOOD).box(len, 0.14, 0.06, 0, 0.1, 0.57, '#2f1e16');
const frame = (w, h, inner, rim = GOLD) => new Kit().box(w, h, 0.08, 0, 0, 0.05, rim, S.WOOD).box(w - 0.18, h - 0.18, 0.04, 0, 0.09, 0.09, inner);
const safe = (w = 1.5, h = 1.9, color = '#3a4f58') => new Kit().box(w, h, 1.2, 0, 0, 0, color, S.METAL).box(w - 0.24, h - 0.3, 0.06, 0, 0.15, 0.6, '#54606a', S.METAL).cyl(0.24, 0.24, 0.1, 0.15, h * 0.5, 0.64, '#c0b29d', S.METAL, 10, 'z').box(0.1, 0.34, 0.1, -w * 0.28, h * 0.45, 0.66, GOLD);
const fuse = (color = '#7f9244') => new Kit().box(0.9, 1.2, 0.2, 0, 0, 0.1, '#54606a', S.METAL).box(0.7, 0.4, 0.04, 0, 0.65, 0.21, DARK).box(0.12, 0.12, 0.04, -0.2, 0.8, 0.24, color, S.GLOW).box(0.12, 0.12, 0.04, 0.2, 0.8, 0.24, '#e0523a', S.GLOW).box(0.1, 0.5, 0.05, 0, 0.1, 0.22, '#d9922c');
// Tür in der Rückwand, mit grünem Licht darüber
const backDoor = (b, x, color = '#54606a') => b.onWall('back', x, 0, new Kit().box(2.1, 3.3, 0.18, 0, 0, 0.05, '#2f1e16').box(1.75, 3.05, 0.12, 0, 0, 0.13, color, S.METAL).box(0.5, 0.08, 0.1, 0.5, 1.4, 0.24, '#c0b29d', S.METAL).box(0.9, 0.3, 0.12, 0, 3.4, 0.1, '#7f9244', S.GLOW)).drop(new Kit().box(1.7, 0.04, 1.0, 0, 0, 0, '#42592a'), x, b.z0 + 0.75);
const shelf = (w, boards, colors, seed = 1) => {
  const s = new Kit().box(w, boards * 0.78 + 0.1, 0.08, 0, 0, -0.32, '#44291b', S.WOOD);
  for (let r = 0; r < boards; r++) { s.box(w, 0.08, 0.7, 0, 0.1 + r * 0.78, 0, '#6b4128', S.WOOD); for (let i = 0; i < Math.floor(w / 0.42); i++) if ((i * 7 + r * 3 + seed) % 9) s.box(0.3, 0.3 + ((i * 5 + r + seed) % 4) * 0.09, 0.42, -w / 2 + 0.26 + i * 0.42, 0.18 + r * 0.78, 0.03, colors[(i * 3 + r + seed) % colors.length]); }
  return s;
};
const lamp = (b, x, z, y = 3.5, color = '#ffe9a0') => b.drop(new Kit().cyl(0.03, 0.03, 1.3, 0, 0, 0, IRON, S.PLAIN, 5).cyl(0.42, 0.2, 0.3, 0, -0.25, 0, '#42592a', S.METAL, 10).cyl(0.3, 0.3, 0.05, 0, -0.29, 0, color, S.GLOW, 10), x, z, y);
const guard = (path, h = 0, stay = 1.6) => ({ path, h, stay });
const task = (x, z, name, secs, o = {}) => ({ x, z, name, secs, ...o });

// 1. Wettbüro: Bildschirme, Automaten, Tresen, dahinter das Büro mit dem alten Tresor
export function wettbuero() {
  const b = new RoomBuild({ wall: '#6a7a4a', wainscot: '#54301e', wainscotCode: S.WOOD, floor: '#7a6a50', floorCode: S.FLIESE, door: '#c2352a', seed: 71, night: 0.45 });
  const { x0, z0 } = b;
  [-4.6, -2.6].forEach((x, i) => b.onWall('back', x, 2.4, new Kit().box(1.7, 1.1, 0.16, 0, 0, 0.1, IRON, S.METAL).box(1.5, 0.9, 0.04, 0, 0.1, 0.2, i ? '#94bda8' : '#7f9244', S.GLOW).box(0.4, 0.16, 0.03, -0.3, 0.3, 0.23, '#f0deb6').box(0.4, 0.16, 0.03, 0.25, 0.55, 0.23, '#c2352a')));
  b.place(counter(5.8, '#567033'), 1.2, -0.7, 6.0, 1.3); low(b);
  b.drop(new Kit().box(0.8, 0.4, 0.6, 0, 0, 0, '#524942', S.METAL).box(0.5, 0.18, 0.04, 0, 0.45, 0.1, '#94bda8', S.GLOW), 2.8, -0.8, 1.47).drop(floor.papers(7, 0.9, 3), 0.4, -0.6, 1.48).drop(thing.mug('#c2352a'), -0.9, -0.8, 1.47);
  [-3.6, -2.2, -0.8].forEach((z, i) => { b.place(new Kit().box(1.1, 2.3, 0.9, 0, 0, 0, ['#8e2a22', '#3a4f72', '#875180'][i], S.METAL).box(0.85, 0.7, 0.05, 0, 1.3, 0.45, '#f2bd48', S.GLOW).box(0.2, 0.3, 0.06, -0.2, 1.45, 0.48, '#c2352a').box(0.2, 0.3, 0.06, 0.15, 1.45, 0.48, '#567033').box(0.7, 0.1, 0.25, 0, 0.9, 0.5, '#c0b29d'), x0 + 0.65, z, 1.1, 1.2, Math.PI / 2); });
  [[-2.4, 3.6], [2.4, 3.4]].forEach(([x, z], i) => { b.place(table(i ? '#42592a' : '#8e2a22'), x, z, 1.8, 1.5); low(b); b.drop(floor.papers(5, 0.5, 5 + i), x, z, 1.47).drop(thing.mug(), x + 0.5, z - 0.3, 1.46); b.place(PARTS.chair(), x + 1.5, z, 0.8, 0.8, -Math.PI / 2); low(b); });
  b.place(safe(1.6, 2.1), 6.0, z0 + 0.75, 1.7, 1.4);
  b.place(shelf(2.6, 3, ['#8e2a22', '#3a4f72', '#e6d6b2'], 2), 3.2, z0 + 0.45, 2.7, 0.8);
  b.onWall('back', -0.9, 1.4, fuse()).onWall('left', 1.4, 2.0, wall.poster(6)).onWall('left', -5.0, 2.4, wall.clock());
  b.drop(new Kit().box(0.1, 3.3, 1.1, 0, 0, 0, '#8e2a22').box(0.12, 3.3, 0.12, 0.02, 0, 0.3, '#6b2f24').box(0.12, 3.3, 0.12, 0.02, 0, -0.2, '#6b2f24'), 4.4, -4.6);
  backDoor(b, 1.0);
  b.drop(floor.litter(22, 4, 9), 0, 2.2).drop(floor.papers(8, 3, 6), -1, 1.6);
  lamp(b, -2.4, 3.6); lamp(b, 2.4, 3.4);
  b.lamps.push({ x: -3.6, y: 3, z: z0 + 1, r: 4.2, color: KALT }, { x: x0 + 1, y: 2, z: -2.2, r: 3.6, color: ROT }, { x: 1.2, y: 3, z: -1, r: 4, color: NEON }, { x: 0, y: 3, z: 3.5, r: 5, color: WARM }, { x: 5.6, y: 2.6, z: -4, r: 3.4, color: WARM }, { x: 1.0, y: 3, z: z0 + 0.8, r: 2.4, color: GRUEN });
  b.heist = {
    id: 'wettbuero', name: 'Wettbüro', start: [-5.6, DOOR_Z], exit: [1.0, -4.4],
    guards: [guard([[5.6, 1.2], [-4.4, 1.2]], -1.5, 2.2), guard([[4.0, -3.0], [-3.4, -3.0]], 3.1, 2.4)],
    cams: [{ x: -3.8, z: -5.1, a: 0.5, sweep: 0.6, speed: 0.6 }],
    tasks: [task(5.6, -3.6, 'Tresor knacken', 9, { key: true }), task(2.8, -1.8, 'Kasse leeren', 3.5, { loot: 0.12 }), task(-0.9, -4.4, 'Kameras abklemmen', 3.5, { cams: true }), task(-5.3, -2.2, 'Automaten leeren', 6, { loot: 0.1 })],
    open: [[-7, 0, 7, 5.5]]
  };
  return b;
}

// 2a. Nachbarkeller: Kessel, Kohlen, Lattenverschläge und eine Wand aus alten Ziegeln
export function keller() {
  const b = new RoomBuild({ wall: '#6e5a48', wallCode: S.BRICK, wainscot: '#54402f', floor: '#5a4c3c', floorCode: S.FLOOR, door: '#54301e', seed: 81, night: 0.6 });
  const { x0, z0 } = b;
  b.place(new Kit().cyl(1.15, 1.15, 2.8, 0, 0, 0, '#54606a', S.METAL, 12).cyl(1.2, 1.2, 0.16, 0, 0.7, 0, '#984231', S.METAL, 12).cyl(0.3, 0.3, 2.0, 0, 2.8, 0, '#6c6157', S.METAL, 8).box(0.7, 0.5, 0.1, 0, 0.9, 1.12, DARK).box(0.5, 0.22, 0.1, 0, 0.98, 1.14, '#e0523a', S.GLOW), -4.9, -3.8, 2.4, 2.4);
  const kohle = new Kit();
  for (let i = 0; i < 34; i++) kohle.box(0.34, 0.26, 0.32, ((i * 7) % 11) * 0.24 - 1.2, Math.max(0, 0.7 - Math.abs(((i * 7) % 11) - 5) * 0.14) * ((i % 4) / 3), ((i * 5) % 7) * 0.24 - 0.7, i % 3 ? '#26221f' : '#393637', S.PLAIN, i);
  b.place(kohle, -5.4, 0.2, 2.8, 1.9);  low(b);
  const latten = (len) => { const k = new Kit(); for (let i = 0; i < len / 0.36; i++) k.box(0.16, 2.6, 0.08, -len / 2 + 0.1 + i * 0.36, 0, 0, i % 3 ? '#8a5a34' : '#7a4b2a', S.WOOD); return k.box(len, 0.14, 0.12, 0, 0.6, 0, '#54301e', S.WOOD).box(len, 0.14, 0.12, 0, 2.0, 0, '#54301e', S.WOOD); };
  b.place(latten(3.4), 0.2, -1.8, 3.5, 0.3).place(latten(2.4), 0.2 + 1.7, -3.1, 0.3, 2.5, Math.PI / 2);
  b.place(shelf(2.8, 4, ['#8e2a22', '#567033', '#d9922c', '#94bda8'], 4), 0.1, z0 + 0.45, 3.0, 0.8);
  b.place(PARTS.crate(1.2, 0.9, 1.0), -1.4, 2.6, 1.3, 1.1, 0.2); low(b);
  b.place(PARTS.crate(1.3, 1.0, 1.1, '#ab7440'), 2.8, 1.0, 1.4, 1.2, -0.1); low(b);
  b.place(PARTS.barrel('#3a5a78'), 5.9, 3.8, 1.2, 1.2); low(b);
  b.place(new Kit().cyl(0.5, 0.5, 0.12, -0.6, 0.45, 0, DARK, S.PLAIN, 12, 'z').cyl(0.5, 0.5, 0.12, 0.7, 0.45, 0, DARK, S.PLAIN, 12, 'z').box(1.2, 0.08, 0.08, 0, 0.8, 0, '#c2352a', S.METAL, 0, 0).box(0.08, 0.6, 0.08, 0.5, 0.6, 0, '#c2352a', S.METAL).box(0.08, 0.6, 0.5, -0.5, 1.0, 0, IRON), 4.9, -0.2, 1.9, 0.6); low(b);
  // die dünne Wand
  const wand = new Kit().box(2.5, 2.7, 0.1, 0, 0, 0.03, '#44291b', S.BRICK);
  for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) if ((i * 3 + r * 5) % 11) wand.box(0.38, 0.24, 0.16, -1.05 + i * 0.42 + (r % 2) * 0.12, 0.04 + r * 0.29, 0.1, ['#a5583f', '#984231', '#b95a40'][(i + r) % 3]);
  b.onWall('back', 4.6, 0, wand).drop(floor.litter(18, 1.4, 5, ['#a5583f', '#984231', '#c0b29d']), 4.6, z0 + 1.1);
  b.onWall('back', -2.5, 1.3, fuse('#e8c14a')).onWall('left', -1.6, 3.3, wall.conduit(3, 0.6, 3)).onWall('left', 1.6, 0, wall.valve());
  b.drop(floor.puddle(0.9, 4, '#3a3026'), 1.6, 3.6).drop(floor.drain(), -0.2, 0.6).drop(thing.bucket(), 3.4, 4.6).drop(thing.broom(), -6.5, 1.9, 0, 1.3);
  lamp(b, -1.6, 0.6, 3.4); lamp(b, 4.4, -2.4, 3.4);
  b.lamps.push({ x: -4.9, y: 1.4, z: -2.4, r: 3.4, color: ROT }, { x: -1.6, y: 3, z: 0.6, r: 4.6, color: WARM }, { x: 4.4, y: 3, z: -2.4, r: 4.4, color: WARM }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: WARM }, { x: 4, y: 2.4, z: 3.8, r: 3, color: KALT });
  b.heist = {
    id: 'keller', name: 'Nachbarkeller', start: [-5.6, DOOR_Z], exit: [4.6, -4.3],
    guards: [guard([[4.2, 2.4], [-3.2, 0.9]], -1.5, 2.6), guard([[-2.4, -3.2], [-2.4, 0.4]], 0, 2.2)],
    cams: [],
    tasks: [task(4.6, -4.2, 'Ziegel herausnehmen', 10, { key: true }), task(-2.5, -4.4, 'Sicherung herausdrehen', 4, { dark: true }), task(0.2, -4.0, 'Hinter den Einmachgläsern nachsehen', 4, { loot: 0.05 })],
    open: [[-7, 0.2, 1.5, 5.5]]
  };
  return b;
}

// 2b. Pfandhaus: Vitrinen, Instrumente, Uhrenwand, ein Aquarium, das niemand einlösen will
export function pfandladen() {
  const b = new RoomBuild({ wall: '#8a5a4a', wainscot: '#44291b', wainscotCode: S.WOOD, floor: '#7a4b2a', floorCode: S.WOOD, door: '#54606a', seed: 91, night: 0.45 });
  const { x0, z0 } = b;
  const vitrine = (c) => new Kit().box(2.2, 0.8, 1.0, 0, 0, 0, '#54301e', S.WOOD).box(2.1, 0.5, 0.9, 0, 0.8, 0, '#94bda8', S.METAL).box(1.8, 0.06, 0.6, 0, 1.31, 0, c).box(0.2, 0.1, 0.2, -0.5, 1.36, 0, GOLD, S.GLOW).box(0.2, 0.1, 0.2, 0.2, 1.36, 0.1, '#f0deb6').box(0.16, 0.1, 0.16, 0.6, 1.36, -0.1, GOLD);
  b.place(vitrine('#8e2a22'), -2.2, 0.0, 2.3, 1.1); low(b);
  b.place(vitrine('#3a4f72'), 1.6, 0.0, 2.3, 1.1); low(b);
  b.place(vitrine('#567033'), 1.6, 3.2, 2.3, 1.1); low(b);
  b.place(shelf(4.2, 4, ['#8a6a45', '#c9a45c', '#3a4f72', '#8e2a22', '#c0b29d'], 5), -1.6, z0 + 0.45, 4.3, 0.8);
  b.place(shelf(2.6, 4, ['#c0b29d', '#d9922c', '#567033'], 8), x0 + 0.5, -0.6, 0.9, 2.7, Math.PI / 2);
  b.place(safe(1.5, 1.7), x0 + 0.8, -4.3, 1.4, 1.7, Math.PI / 2);
  const aqua = new Kit().box(2.0, 0.9, 0.9, 0, 0, 0, '#44291b', S.WOOD).box(1.9, 1.0, 0.8, 0, 0.9, 0, '#5e958c', S.GLOW).box(0.2, 0.12, 0.05, -0.4, 1.4, 0.42, '#d9922c').box(0.2, 0.12, 0.05, 0.4, 1.2, 0.42, '#f2bd48').leaf(0.2, 0.7, 1.2, 0.2, '#42592a');
  b.place(aqua, 5.6, 0.6, 1.1, 2.2, Math.PI / 2);
  b.place(new Kit().box(0.8, 1.2, 0.3, 0, 0, 0, '#8a5a34').box(0.9, 0.7, 0.34, 0, 0, 0, '#a5583f').box(0.16, 1.4, 0.1, 0, 1.2, 0, '#54301e'), 6.0, -2.4, 0.7, 1.0, -Math.PI / 2); low(b);
  const loch = new Kit().box(2.3, 2.4, 0.06, 0, 0, 0.06, DARK);
  for (let i = 0; i < 16; i++) loch.box(0.4, 0.26, 0.2, -1.2 + (i < 8 ? (i % 2) * 0.12 : 2.3 - (i % 2) * 0.12), (i % 8) * 0.3, 0.1, i % 3 ? '#a5583f' : '#984231');
  b.onWall('back', 3.8, 0, loch).drop(floor.litter(16, 1.3, 7, ['#a5583f', '#984231']), 3.8, z0 + 1);
  for (let i = 0; i < 6; i++) b.onWall('left', 1.4 - (i % 3) * 0.55, 2.4 + Math.floor(i / 3) * 0.7, new Kit().cyl(0.2, 0.2, 0.08, 0, 0.2, 0.08, i % 2 ? GOLD : '#c0b29d', S.METAL, 10, 'z').box(0.02, 0.14, 0.03, 0, 0.2, 0.14, DARK));
  b.onWall('back', 1.4, 2.4, frame(0.9, 1.1, '#5e958c')).onWall('back', 6.1, 1.4, fuse());
  lamp(b, -2.2, 0); lamp(b, 1.6, 3.2);
  b.lamps.push({ x: -2.2, y: 3, z: 0, r: 4.4, color: WARM }, { x: 1.6, y: 3, z: 3.0, r: 4.2, color: WARM }, { x: 5.4, y: 1.6, z: 0.6, r: 3.4, color: KALT }, { x: x0 + 1, y: 2.6, z: -4, r: 3.2, color: WARM }, { x: 3.8, y: 2, z: z0 + 1, r: 2.6, color: NEON });
  b.heist = {
    id: 'pfandladen', name: 'Pfandhaus', start: [3.8, -4.4], exit: [3.8, -4.4],
    guards: [guard([[-4.4, 1.6], [4.0, 1.6]], 1.5, 2), guard([[-5.0, 4.4], [4.8, 4.8]], 1.5, 3), guard([[-3.6, -2.6], [2.8, -2.0]], 1.2, 2.4)],
    cams: [{ x: -6.6, z: 1.8, a: 1.9, sweep: 0.6, speed: 0.55 }],
    tasks: [task(-4.7, -4.0, 'Schmucktresor öffnen', 9, { key: true }), task(-1.6, -3.9, 'Uhrenschublade ausräumen', 6, { key: true }), task(1.6, 1.7, 'Vitrine ausräumen', 5, { loot: 0.15 }), task(6.0, -4.3, 'Kameras abklemmen', 3.5, { cams: true })],
    open: []
  };
  return b;
}

// 4. Hafenbüro: Frachtbriefe, Seekarte, Funkgerät, Stempelkarussell
export function hafenbuero() {
  const b = new RoomBuild({ wall: '#6a8288', wainscot: '#3a4f58', wainscotCode: S.WOOD, floor: '#8a7a5c', floorCode: S.FLIESE, door: '#3a659a', seed: 101, night: 0.45 });
  const { x0, z0 } = b;
  const karte = frame(4.0, 2.2, '#8fb0b0', '#54301e');
  for (let i = 0; i < 7; i++) karte.box(1.1 + (i % 3) * 0.5, 0.14, 0.02, -1.0 + ((i * 5) % 7) * 0.3, 0.3 + i * 0.25, 0.12, i % 2 ? '#c9a871' : '#dfc594').box(0.1, 0.1, 0.05, -1.6 + ((i * 3) % 8) * 0.44, 0.4 + ((i * 7) % 6) * 0.26, 0.14, '#c2352a', S.GLOW);
  b.onWall('back', -3.4, 1.9, karte).onWall('left', -1.6, 2.2, wall.board(2.4, 5)).onWall('left', 1.2, 2.8, wall.clock());
  const akten = (len) => { const k = new Kit(); for (let i = 0; i < len; i++) { k.box(0.96, 2.4, 0.8, -len / 2 + 0.5 + i, 0, 0, i % 2 ? '#54606a' : '#5e6a72', S.METAL); for (let r = 0; r < 4; r++) k.box(0.8, 0.5, 0.05, -len / 2 + 0.5 + i, 0.08 + r * 0.58, 0.4, '#6c7a80', S.METAL).box(0.26, 0.07, 0.06, -len / 2 + 0.5 + i, 0.36 + r * 0.58, 0.44, '#c0b29d'); } return k; };
  b.place(akten(4), 4.2, z0 + 0.5, 4.1, 0.9);
  const desk = (o) => { const k = new Kit().box(2.6, 0.14, 1.3, 0, 1.2, 0, '#8a5a34', S.WOOD).box(0.8, 1.2, 1.1, -0.8, 0, 0, '#54606a', S.METAL).box(0.12, 1.2, 1.1, 1.15, 0, 0, '#54606a', S.METAL).box(0.9, 0.7, 0.5, 0.4, 1.34, -0.2, IRON, S.METAL).box(0.76, 0.52, 0.04, 0.4, 1.43, 0.06, o, S.GLOW); return k; };
  b.place(desk('#94bda8'), -2.6, -1.0, 2.8, 1.5); low(b); b.place(desk('#7f9244'), 2.2, -0.6, 2.8, 1.5); low(b);
  b.drop(floor.papers(6, 0.5, 2), -3.4, -0.9, 1.35).drop(thing.mug('#3a659a'), 1.4, -0.4, 1.34).drop(new Kit().cyl(0.22, 0.26, 0.1, 0, 0, 0, IRON, S.METAL, 8).cyl(0.03, 0.03, 0.4, 0, 0.1, 0, IRON, S.METAL, 5).cyl(0.2, 0.2, 0.05, 0, 0.42, 0, '#8e2a22', S.METAL, 8), 3.1, -0.5, 1.34);
  b.place(PARTS.chair(), -2.4, -2.4, 0.8, 0.8); low(b); b.place(PARTS.chair(), 2.2, -2.0, 0.8, 0.8); low(b);
  b.place(new Kit().box(2.0, 1.1, 0.8, 0, 0, 0, '#54301e', S.WOOD).box(1.6, 0.7, 0.6, 0, 1.1, 0, '#2f302c', S.METAL).box(0.5, 0.3, 0.04, -0.4, 1.3, 0.31, '#d9922c', S.GLOW).cyl(0.1, 0.1, 0.06, 0.2, 1.45, 0.32, '#c0b29d', S.METAL, 8, 'z').cyl(0.1, 0.1, 0.06, 0.55, 1.45, 0.32, '#c0b29d', S.METAL, 8, 'z'), x0 + 0.6, -3.2, 1.0, 2.1, Math.PI / 2);
  // Aktenwand auf dem Tresen: Deckung vor den Runden der Hafenwache
  b.place(counter(4.4, '#3a4f58', '#c9a45c').box(4.2, 0.9, 0.3, 0, 1.47, -0.35, '#54606a', S.METAL), -0.4, 2.9, 4.6, 1.3);
  b.drop(floor.papers(4, 0.5, 8), -1.2, 2.9, 1.48);
  b.place(new Kit().cyl(0.55, 0.55, 0.16, 0, 0, 0, '#e6d6b2', S.PLAIN, 12).cyl(0.36, 0.36, 0.18, 0, 0, 0, '#c2352a', S.PLAIN, 12).box(0.12, 2.2, 0.12, 0, 0, 0, '#8a5a34', S.WOOD).box(0.7, 1.0, 0.12, 0, 1.2, 0.05, '#d9922c'), 6.1, 2.4, 1.0, 1.0);
  backDoor(b, 0.6); b.onWall('back', -6.2, 1.4, fuse());
  b.drop(thing.bucket(), 6.2, 4.6).drop(floor.puddle(0.7, 3, '#5a4f3e'), 4.6, 3.9).drop(floor.litter(14, 4, 4), 1, 1.4);
  b.tube(3.6, z0 + 0.28); lamp(b, -0.4, 2.9);
  b.lamps.push({ x: 3.6, y: 3.2, z: z0 + 1, r: 4.6, color: NEON }, { x: -3.4, y: 3, z: -2, r: 4.4, color: KALT }, { x: -0.4, y: 3, z: 2.9, r: 4.6, color: WARM }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: WARM }, { x: 0.6, y: 3, z: z0 + 0.8, r: 2.4, color: GRUEN });
  b.heist = {
    id: 'hafenbuero', name: 'Hafenbüro', start: [-5.6, DOOR_Z], exit: [0.6, -4.4],
    guards: [guard([[4.8, 1.2], [-5.0, 1.2]], -1.5, 2), guard([[5.4, -3.2], [-0.4, -3.2]], -1.5, 2.6), guard([[4.6, 4.4], [4.6, 0.4]], 3.1, 2.2)],
    cams: [{ x: 6.6, z: -5.1, a: -0.5, sweep: 0.6, speed: 0.5 }],
    tasks: [task(4.4, -4.0, 'Frachtpapiere heraussuchen', 8, { key: true }), task(3.0, 0.7, 'Zollstempel ausleihen', 4, { key: true }), task(-5.2, -3.2, 'Funkgerät leise drehen', 3.5, { dark: false, cams: true }), task(-2.8, 0.4, 'Portokasse mitnehmen', 3.5, { loot: 0.06 })],
    open: [[-7, 1.9, 7, 5.5]]
  };
  return b;
}

// 5a. Auktionssaal: Pult, Stuhlreihen, Gemälde, Streichquartett, Büfett
export function saal() {
  const b = new RoomBuild({ wall: '#7a3a34', wainscot: '#44291b', wainscotCode: S.WOOD, floor: '#8a5a34', floorCode: S.WOOD, trim: GOLD, door: '#54301e', seed: 111, night: 0.3 });
  const { x0, z0 } = b;
  b.place(new Kit().box(5.0, 0.35, 2.0, 0, 0, 0, '#54301e', S.WOOD).box(4.9, 0.04, 1.9, 0, 0.35, 0, '#8e2a22').box(1.1, 1.3, 0.7, 0, 0.39, 0.2, '#44291b', S.WOOD).box(1.3, 0.1, 0.9, 0, 1.69, 0.2, GOLD, S.WOOD).box(0.34, 0.12, 0.14, 0.2, 1.79, 0.25, '#8a5a34'), -1.6, z0 + 1.2, 5.1, 2.1); low(b);
  [[-5.4, '#5e958c', 1.4, 1.5], [-3.2, '#c9a871', 1.6, 1.2], [-0.8, '#567033', 1.5, 1.6], [1.2, '#875180', 1.1, 1.4]].forEach(([x, c, w, h], i) => b.onWall('back', x, 2.1 + (i % 2) * 0.2, frame(w, h, c).box(w * 0.4, h * 0.3, 0.03, (i % 2 ? 1 : -1) * 0.15, h * 0.35, 0.13, i % 2 ? '#8e2a22' : '#f0deb6')));
  b.onWall('left', -3.4, 2.0, frame(2.0, 1.6, '#3a4f72').box(0.9, 0.5, 0.03, 0.2, 0.5, 0.13, '#c0b29d')).onWall('left', 0.4, 2.1, frame(1.3, 1.6, '#a5583f'));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { b.place(PARTS.chair('#8e2a22'), -3.6 + i * 1.3, 0.1 + r * 1.7, 0.8, 0.8, Math.PI); low(b); }
  const buf = new Kit().box(3.6, 1.25, 1.1, 0, 0, 0, '#fbf1d6').box(3.7, 0.06, 1.2, 0, 1.25, 0, '#f7f1e3');
  for (let i = 0; i < 9; i++) buf.cyl(0.07, 0.05, 0.26, -1.5 + (i % 5) * 0.24, 1.31, -0.25 + Math.floor(i / 5) * 0.25, '#94bda8', S.PLAIN, 6);
  buf.cyl(0.34, 0.3, 0.08, 0.4, 1.31, 0, GOLD, S.METAL, 10).box(0.3, 0.12, 0.2, 0.4, 1.39, 0, '#d9922c').cyl(0.4, 0.34, 0.08, 1.3, 1.31, 0.05, '#c0b29d', S.METAL, 10).leaf(0.3, 1.3, 1.55, 0.05, '#c2352a').leaf(0.22, 1.1, 1.5, 0.1, '#567033');
  b.place(buf, 4.4, 4.3, 3.8, 1.3); low(b);
  const luester = new Kit().cyl(0.04, 0.04, 1.2, 0, 0.4, 0, GOLD, S.METAL, 5).cyl(0.9, 0.5, 0.14, 0, 0.25, 0, GOLD, S.METAL, 10);
  for (let i = 0; i < 8; i++) luester.box(0.12, 0.26, 0.12, Math.sin(i * 0.785) * 0.8, 0.38, Math.cos(i * 0.785) * 0.8, '#ffe9a0', S.GLOW);
  b.drop(luester, -1.4, 1.2, 3.6);
  b.k.box(1.5, 0.03, 7, -5.4, 0, 1, '#8e2a22').box(12, 0.03, 1.3, 0.2, 0, 3.4, '#8e2a22');
  backDoor(b, 5.4, '#44291b');
  const q = [HEAD.DUTT, WEAR.MANTEL, CARRY.TASCHE], h = [HEAD.KURZ, WEAR.MANTEL, CARRY.NICHTS], d = [HEAD.LANG, WEAR.ROCK, CARRY.NICHTS];
  b.person(-1.6, -2.7, 0, CAST.auktionator?.look || guest('#f0c39a', '#c0b29d', '#1f2033', h));
  b.person(3.0, -1.7, 0.6, guest('#8d5524', DARK, '#26292e', q)).person(4.4, -1.5, 0.2, guest('#f1d1b5', '#d6b370', '#26292e', q));
  [[-3.6, 0.5, Math.PI, '#5e958c', d], [-1.0, 0.5, Math.PI, '#3a4f72', h], [-2.3, 2.2, Math.PI, '#875180', d]].forEach(([x, z, r, c, s], i) => b.people.push({ x, z, h: r, look: guest(['#c68e5f', '#f1d1b5', '#e0b08a'][i], ['#1c1410', '#8a8a8a', '#984231'][i], c, s), dance: 0 }));
  b.person(3.2, 3.0, 0.6, guest('#b77a4c', '#1c1410', '#8e2a22', d)).person(5.6, 2.9, -0.4, guest('#e8b996', '#c0b29d', '#1f2033', h));
  b.lamps.push({ x: -1.4, y: 3.6, z: 1.2, r: 6, color: WARM }, { x: -1.6, y: 3, z: z0 + 1.4, r: 4.4, color: WARM }, { x: 4.4, y: 3, z: 3.8, r: 4, color: WARM }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: WARM }, { x: 5.4, y: 3, z: z0 + 0.8, r: 2.6, color: GRUEN });
  b.heist = {
    id: 'saal', name: 'Auktionssaal', start: [-5.6, DOOR_Z], exit: [5.4, -4.4],
    guards: [guard([[5.8, -2.9], [2.0, -3.3]], -1.5, 2.6), guard([[-5.4, 0.6], [-5.4, -3.4]], 3.1, 2.4), guard([[1.9, 0.2], [6.0, 0.2]], 1.5, 2)],
    cams: [],
    tasks: [task(1.7, -4.3, 'Schlüsselkarte mitgehen lassen', 4.5, { key: true }), task(4.4, 3.0, 'Broschen vom Büfett pflücken', 3.5, { loot: 0.06 })],
    open: [[-7, -0.8, 7, 5.5]]
  };
  return b;
}

// 5b. Archiv: Regalgänge bis unter die Decke, Karteikästen, eine Schalttafel
export function archiv() {
  const b = new RoomBuild({ wall: '#6c6a5c', wainscot: '#4a4a40', floor: '#6a6252', floorCode: S.FLOOR, door: '#54606a', seed: 121, night: 0.6 });
  const { x0, z0 } = b, C = ['#8a6a45', '#c9a871', '#a98c5c', '#6b4128', '#e6d6b2', '#3a4f58'];
  b.place(shelf(4.6, 4, C, 1), -2.4, -2.4, 4.8, 0.9).place(shelf(4.6, 4, C, 4), -2.4, 0.4, 4.8, 0.9).place(shelf(3.6, 3, C, 7), 3.6, -1.0, 3.8, 0.9);
  b.place(shelf(5.0, 4, C, 2), -3.4, z0 + 0.45, 5.2, 0.8);
  const kasten = new Kit().box(2.6, 1.3, 0.9, 0, 0, 0, '#6b4128', S.WOOD);
  for (let i = 0; i < 12; i++) kasten.box(0.5, 0.26, 0.05, -0.95 + (i % 4) * 0.63, 0.12 + Math.floor(i / 4) * 0.4, 0.46, '#8a5a34', S.WOOD).box(0.14, 0.05, 0.04, -0.95 + (i % 4) * 0.63, 0.24 + Math.floor(i / 4) * 0.4, 0.5, GOLD);
  b.place(kasten, 3.4, 2.6, 2.8, 1.1); low(b);
  b.drop(floor.papers(8, 0.8, 5), 3.4, 2.6, 1.32).drop(thing.mug('#8e2a22'), 4.3, 2.5, 1.31);
  b.place(new Kit().box(1.4, 1.8, 0.2, 0, 0, 0, '#8a5a34', S.WOOD).box(1.2, 1.5, 0.05, 0, 0.15, 0.12, '#5e958c').box(0.5, 0.6, 0.03, 0.1, 0.5, 0.16, '#f0deb6'), 6.0, 4.6, 1.5, 0.6, -0.4); low(b);
  b.onWall('back', 1.2, 1.3, fuse('#e8c14a')).onWall('back', 5.8, 1.3, fuse()).onWall('left', -3.8, 0, wall.valve()).onWall('left', 1.2, 2.2, wall.notes(6, 4));
  backDoor(b, 3.6, '#c0b29d');
  b.drop(floor.papers(14, 4, 3), 0, 2.4).drop(floor.litter(10, 4, 9), 2, -2.8);
  lamp(b, -2.4, 1.8, 3.6); lamp(b, 4.2, -3.0, 3.6);
  b.lamps.push({ x: -2.4, y: 3.2, z: 1.8, r: 4.8, color: WARM }, { x: 4.2, y: 3.2, z: -3.0, r: 4.6, color: WARM }, { x: -2.4, y: 3, z: -3.8, r: 3.8, color: NEON }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: WARM }, { x: 3.6, y: 3, z: z0 + 0.8, r: 2.4, color: GRUEN });
  b.heist = {
    id: 'archiv', name: 'Archiv', start: [-5.6, DOOR_Z], exit: [3.6, -4.4],
    guards: [guard([[6.2, 1.4], [-5.6, 1.6]], -1.5, 2.2), guard([[-5.6, -1.0], [0.8, -1.0]], 1.5, 2), guard([[1.0, -3.4], [6.2, -3.0]], 1.5, 2.4)],
    cams: [{ x: 6.6, z: -5.1, a: -0.6, sweep: 0.6, speed: 0.5 }, { x: -6.6, z: -5.1, a: 0.7, sweep: 0.5, speed: 0.65 }],
    tasks: [task(5.8, -4.3, 'Lastenaufzug freischalten', 7, { key: true }), task(1.2, -4.3, 'Licht ausschalten', 3.5, { dark: true }), task(3.4, 3.8, 'Skizzenmappe einstecken', 5, { loot: 0.12 })],
    open: []
  };
  return b;
}

// 5c. Drittes Untergeschoss: „Weinlager“ mit einer Tür von zwei Tonnen
export function tresor() {
  const b = new RoomBuild({ wall: '#7a7a72', wallCode: S.PLASTER, wainscot: '#54606a', wainscotCode: S.METAL, floor: '#7c786c', floorCode: S.FLIESE, door: '#54606a', trim: '#393637', seed: 131, night: 0.4, stain: '#6a6a5c' });
  const { x0, z0 } = b;
  const tuer = new Kit().box(4.0, 3.9, 0.3, 0, 0, 0.1, '#54606a', S.METAL).cyl(1.7, 1.7, 0.4, 0, 1.9, 0.35, '#887b6d', S.METAL, 18, 'z').cyl(1.35, 1.35, 0.14, 0, 1.9, 0.62, '#a59684', S.METAL, 18, 'z').cyl(0.32, 0.32, 0.2, 0, 1.9, 0.76, GOLD, S.METAL, 12, 'z');
  for (let i = 0; i < 4; i++) tuer.box(0.12, 1.5, 0.12, 0, 1.15, 0.84, '#c9a45c', S.METAL, 0, 0);
  for (let i = 0; i < 10; i++) tuer.box(0.2, 0.2, 0.14, Math.sin(i * 0.628) * 1.52, 1.8 + Math.cos(i * 0.628) * 1.52, 0.6, '#c0b29d', S.METAL);
  b.onWall('back', -1.0, 0, tuer);
  const faecher = new Kit().box(4.0, 3.4, 0.7, 0, 0, 0, '#54606a', S.METAL);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 8; i++) faecher.box(0.42, 0.44, 0.05, -1.72 + i * 0.49, 0.12 + r * 0.54, 0.36, (i * 5 + r * 3) % 7 ? '#a59684' : '#887b6d', S.METAL).box(0.08, 0.08, 0.05, -1.62 + i * 0.49, 0.28 + r * 0.54, 0.39, GOLD);
  b.place(faecher, 4.6, z0 + 0.45, 4.1, 0.9);
  const wein = new Kit().box(3.0, 2.8, 0.8, 0, 0, 0, '#44291b', S.WOOD);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) wein.cyl(0.13, 0.13, 0.14, -1.2 + i * 0.48, 0.3 + r * 0.52, 0.42, (i + r) % 4 ? '#42592a' : '#8e2a22', S.PLAIN, 8, 'z');
  b.place(wein, x0 + 0.55, -2.4, 1.0, 3.2, Math.PI / 2);
  const gold = new Kit().box(1.8, 0.5, 1.3, 0, 0, 0, '#54301e', S.WOOD);
  for (let i = 0; i < 12; i++) gold.box(0.5, 0.18, 0.24, -0.55 + (i % 3) * 0.55, 0.5 + Math.floor(i / 6) * 0.19, -0.3 + (Math.floor(i / 3) % 2) * 0.4, i % 4 ? '#f2bd48' : '#d9922c', S.METAL);
  b.place(gold, 1.6, 0.4, 1.9, 1.4); low(b);
  // gestapelte Kisten geben Deckung
  const stapel = (x, z, r, c) => b.place(new Kit().put(PARTS.crate(1.4, 1.1, 1.2), 0, 0, 0).put(PARTS.crate(1.1, 0.9, 1.0, c), 0.08, 1.12, 0.04, 0.12), x, z, 1.5, 1.3, r);
  stapel(5.6, 0.4, 0.1, '#ab7440'); stapel(-2.4, 1.2, -0.12, '#8a5a34'); stapel(-0.6, -1.0 + 1.9, 0.05, '#ab7440');
  b.place(new Kit().box(1.5, 0.1, 0.8, 0, 1.1, 0, STEEL, S.METAL).box(0.08, 1.1, 0.08, -0.65, 0, 0.3, STEEL).box(0.08, 1.1, 0.08, 0.65, 0, 0.3, STEEL).box(1.5, 0.08, 0.8, 0, 0.35, 0, STEEL, S.METAL).box(0.6, 0.4, 0.4, -0.2, 1.2, 0, '#8e2a22'), 2.6, 3.8, 1.7, 1.0); low(b);
  b.onWall('left', 0.6, 1.3, fuse()).onWall('left', -4.8, 2.6, wall.clock());
  b.tube(4.6, z0 + 0.3, 0, '#c8ece4', 4.3); lamp(b, 1.6, 0.6, 3.6, '#c8ece4');
  b.lamps.push({ x: -1.0, y: 2.6, z: z0 + 1.6, r: 4.6, color: KALT }, { x: 4.6, y: 3.4, z: z0 + 1.2, r: 4.4, color: NEON }, { x: 1.6, y: 3, z: 0.6, r: 4.6, color: WARM }, { x: x0 + 1, y: 3, z: DOOR_Z, r: 3, color: GRUEN }, { x: 3.6, y: 2.8, z: 3.8, r: 3.6, color: KALT });
  b.heist = {
    id: 'tresor', name: 'Drittes Untergeschoss', start: [-5.6, DOOR_Z], exit: [-5.6, DOOR_Z],
    guards: [guard([[5.8, 2.4], [-1.2, 3.2]], -1.5, 2.2), guard([[4.4, -3.2], [-4.4, -1.2]], -1.5, 2.4), guard([[-4.0, -4.0], [-4.0, 1.6]], 0, 2.6)],
    cams: [{ x: 2.0, z: -5.1, a: 0, sweep: 0.8, speed: 0.45 }],
    tasks: [task(-1.0, -4.1, 'Innengitter aufschließen', 11, { key: true }), task(4.6, -4.0, 'Schließfächer leeren', 9, { key: true }), task(1.6, 1.8, 'Goldbarren einpacken', 7, { loot: 0.2 }), task(-5.9, 0.6, 'Kameras abklemmen', 3.5, { cams: true })],
    open: []
  };
  return b;
}

export const COUP_ROOMS = { wettbuero, keller, pfandladen, hafenbuero, saal, archiv, tresor };
