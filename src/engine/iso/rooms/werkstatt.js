import { makeVehicleGroup } from '../../models.js';
import { Kit, PARTS } from '../propKit.js';
import { S } from '../surfaceCodes.js';
import { HEAD, WEAR, CARRY } from '../figureStyle.js';
import { wall, floor, thing } from './details.js';
import { RoomBuild, W, DOOR_Z } from './shell.js';

// Hinterhofwerkstatt: Wagen auf der Hebebühne, Rolltor, Reifenregal, Motorkran
export function werkstatt() {
  const b = new RoomBuild({ wall: '#8d8a6a', wainscot: '#6c3a2c', floor: '#887b6d', floorCode: S.BETON, door: '#3f4a35', seed: 12, stain: '#6a603c' });
  const { k, x0, z0 } = b;
  b.tube(-4.6, z0 + 0.28).tube(4.8, z0 + 0.28).tube(x0 + 0.28, -2.4, Math.PI / 2);

  // Bodenmarkierung, Ölflecken, Abflussrinne
  [[-0.9, 0.6], [5.3, 0.6]].forEach(([x, z]) => k.box(0.16, 0.02, 7, x, 0, z, '#d9922c'));
  [[1.4, 1.6, 1.3], [2.9, -0.4, 0.9], [-3.2, 1.1, 0.8]].forEach(([x, z, r]) => k.cyl(r, r, 0.015, x, 0, z, '#393230', S.PLAIN, 9).cyl(r * 0.55, r * 0.55, 0.02, x + 0.3, 0, z + 0.1, '#241b1a', S.PLAIN, 7));
  k.box(0.4, 0.02, 9.6, 2.2, 0, 0.3, '#4a433e', S.METAL);

  // Rolltor in der hinteren Wand
  k.box(5.6, 4.1, 0.14, 0.6, 0, z0 + 0.12, '#2f1e16');
  for (let i = 0; i < 11; i++) k.box(5.1, 0.33, 0.12, 0.6, 0.05 + i * 0.35, z0 + 0.22, i % 2 ? '#7c8078' : '#8f9288', S.METAL);
  k.box(5.2, 0.25, 0.2, 0.6, 0.02, z0 + 0.26, '#d9922c').box(0.5, 0.12, 0.1, 0.6, 1.1, z0 + 0.32, '#1f1410');

  // Hebebühne mit zwei Säulen; der Wagen hängt darüber
  const lift = new Kit();
  [-1.75, 1.75].forEach((x) => {
    lift.box(0.8, 0.12, 1.3, x, 0, 0, '#393637').box(0.42, 4.2, 0.5, x, 0.1, 0, '#c2572a', S.METAL).box(0.5, 0.5, 0.6, x, 1.55, 0, '#393637');
    [-1.15, 1.15].forEach((z) => lift.box(0.95, 0.16, 0.18, x * 0.78, 1.62, z * 0.72, '#d9922c', S.PLAIN, x * z > 0 ? 0.9 : -0.9));
    lift.box(0.44, 0.5, 0.06, x, 2.9, 0.28, '#1f1410').box(0.44, 0.12, 0.08, x, 3.05, 0.28, '#f2bd48');
  });
  lift.box(0.3, 0.6, 0.12, 1.75, 1.0, 0.32, '#6c6157').box(0.1, 0.1, 0.08, 1.75, 1.35, 0.4, '#e0523a', S.GLOW);
  k.put(lift, 2.2, 0, 0.4);
  b.solid(0.45, 0.4, 0.9, 1.4).solid(3.95, 0.4, 0.9, 1.4);
  b.extras.push((scene) => {
    const onLift = (type, color) => {
      const car = makeVehicleGroup(type, color);
      car.position.set(2.2, 1.55, 0.4);
      scene.add(car);
      return car;
    };
    const guest = onLift('sedan', '#3a659a'), coupe = onLift('sports', '#7a4b2a');
    const lack = coupe.userData.paint.color, [, glass, trim, front, rear] = coupe.children;
    // Dragans Coupé wächst mit der Geschichte: rostige Hülle, Räder und Motor, Grundierung und Scheiben, Lack und Licht
    b.refresh = (flags) => {
      const parts = flags.dragan_teile || 0, here = parts > 0 && flags.dragan_coupe !== 'verkauft';
      guest.visible = !here;
      coupe.visible = here;
      lack.set(['#7a4b2a', '#7a4b2a', '#7a4b2a', '#8d8a86', '#4f8f86'][Math.min(4, parts)]);
      trim.visible = parts >= 2;
      glass.visible = parts >= 3;
      front.visible = rear.visible = parts >= 4;
    };
    b.refresh({});
  });

  // Werkbank links an der Rückwand mit Lochwand, Schraubstock, Schubladen
  const bench = new Kit();
  bench.box(3.6, 0.16, 1.3, 0, 1.3, 0, '#a9763f', S.WOOD).box(3.4, 1.3, 1.05, 0, 0, -0.05, '#3a4f58', S.METAL);
  for (let i = 0; i < 6; i++) bench.box(1.0, 0.5, 0.06, -1.1 + (i % 3) * 1.1, 0.14 + (i > 2 ? 0.58 : 0), 0.5, '#4d6570').box(0.34, 0.07, 0.08, -1.1 + (i % 3) * 1.1, 0.4 + (i > 2 ? 0.58 : 0), 0.55, '#c9a871');
  bench.box(0.5, 0.35, 0.4, 1.3, 1.46, 0.2, '#984231', S.METAL).cyl(0.08, 0.08, 0.7, 1.3, 1.6, 0.45, '#c0b29d', S.PLAIN, 6, 'x');
  bench.box(0.9, 0.42, 0.6, -0.1, 1.46, 0, '#6c6157', S.METAL).box(0.5, 0.25, 0.4, -0.1, 1.88, 0, '#887b6d').cyl(0.2, 0.2, 0.1, 0.4, 1.6, 0.1, '#c0b29d', S.PLAIN, 8, 'x');
  bench.put(PARTS.bottles(['#d9922c', '#3a659a', '#c2352a'], 0.8, 4), -1.25, 1.46, 0.1);
  bench.box(3.4, 1.4, 0.08, 0, 1.95, -0.6, '#6b4f34', S.WOOD);
  [-1.4, -1.05, -0.7, -0.3, 0.1, 0.5, 0.9, 1.3].forEach((x, i) => {
    const h = 0.5 + ((i * 3) % 4) * 0.14;
    bench.box(0.09, h, 0.06, x, 3.15 - h, -0.52, i % 2 ? '#c0b29d' : '#5c3822').box(0.24, 0.16, 0.08, x, 3.1, -0.52, ['#c0b29d', '#c2352a', '#887b6d', '#d9922c'][i % 4]);
  });
  b.place(bench, -4.6, z0 + 0.85, 3.8, 1.5);

  // Reifenregal rechts hinten, Kennzeichen und Plakate an der Wand
  const rack = new Kit();
  [-1.3, 1.3].forEach((x) => [-0.4, 0.4].forEach((z) => rack.box(0.12, 3.3, 0.12, x, 0, z, '#c2572a')));
  [0.25, 1.75].forEach((y) => {
    rack.box(2.7, 0.1, 0.9, 0, y, 0, '#8f4a2a', S.METAL);
    for (let i = 0; i < 6; i++) rack.cyl(0.58, 0.58, 0.34, -1.05 + i * 0.42, y + 0.1, 0, i % 2 ? '#2b292b' : '#393637', S.PLAIN, 12, 'x').cyl(0.27, 0.27, 0.37, -1.05 + i * 0.42, y + 0.41, 0, '#a59684', S.PLAIN, 8, 'x');
  });
  b.place(rack, 5.3, z0 + 0.75, 2.9, 1.2);
  [['#f0deb6', -3.9, 2.9], ['#dfc594', -3.2, 2.2], ['#f0deb6', -2.5, 2.85], ['#dfc594', -1.8, 2.3]].forEach(([c, z, y]) => k.box(0.05, 0.26, 1.0, x0 + 0.05, y, z, c).box(0.06, 0.12, 0.7, x0 + 0.06, y + 0.07, z, '#241b1a').box(0.07, 0.26, 0.1, x0 + 0.06, y, z - 0.45, '#3a659a'));

  // Motorkran mit hängendem Motorblock
  const crane = new Kit();
  crane.box(0.2, 0.18, 2.4, -0.55, 0.1, 0.4, '#c2352a').box(0.2, 0.18, 2.4, 0.55, 0.1, 0.4, '#c2352a').box(1.3, 0.2, 0.3, 0, 0.1, -0.7, '#c2352a');
  crane.box(0.26, 2.7, 0.26, 0, 0.2, -0.7, '#c2352a', S.METAL).box(0.2, 0.22, 2.3, 0, 2.7, 0.2, '#a3281f', S.METAL, 0, -0.12).box(0.12, 1.5, 0.12, 0, 1.3, -0.2, '#c0b29d', S.PLAIN, 0, 0.5);
  crane.box(0.05, 0.75, 0.05, 0, 2.05, 1.15, '#1f1410').box(0.9, 0.62, 0.75, 0, 1.4, 1.15, '#887b6d', S.METAL).box(0.7, 0.2, 0.5, 0, 2.0, 1.15, '#6c6157');
  for (let i = 0; i < 4; i++) crane.box(0.12, 0.16, 0.12, -0.33 + i * 0.22, 1.7, 1.56, '#d9922c');
  b.place(crane, -3.2, 0.2, 1.4, 2.8, 0.35);

  // Fässer, Kompressor, Werkzeugwagen, Reifenstapel
  b.place(PARTS.barrel('#3a5a78'), 6.2, -1.9, 1.3, 1.3).place(PARTS.barrel('#b8752a'), 6.3, -0.6, 1.3, 1.3);
  const wagon = new Kit();
  wagon.box(1.3, 1.25, 0.8, 0, 0.2, 0, '#b8352a', S.METAL).box(1.36, 0.08, 0.86, 0, 1.45, 0, '#393637');
  for (let i = 0; i < 4; i++) wagon.box(1.14, 0.24, 0.05, 0, 0.28 + i * 0.29, 0.41, '#d0503a').box(0.5, 0.05, 0.07, 0, 0.42 + i * 0.29, 0.44, '#f0deb6');
  wagon.box(0.6, 0.06, 0.12, -0.2, 1.53, 0.1, '#c0b29d', S.PLAIN, 0.4).box(0.3, 0.16, 0.3, 0.35, 1.53, -0.1, '#f2bd48');
  b.place(wagon, -0.4, 3.5, 1.5, 1.1, 0.25);
  const comp = new Kit();
  comp.cyl(0.55, 0.55, 1.9, 0, 0.25, 0, '#3f6a4a', S.METAL, 10, 'x').box(0.7, 0.5, 0.6, -0.2, 1.35, 0, '#393637', S.METAL).cyl(0.34, 0.34, 0.14, 0.4, 1.35, 0, '#c0b29d', S.PLAIN, 8, 'x');
  [-0.6, 0.6].forEach((x) => comp.box(0.14, 0.3, 0.9, x, 0, 0, '#1f1410'));
  b.place(comp, 5.7, 4.5, 2.2, 1.3);
  [0, 0.34, 0.68, 1.02].forEach((y, i) => k.cyl(0.6, 0.6, 0.3, -5.9 + (i % 2) * 0.08, y, 0.4, i % 2 ? '#2b292d' : '#3a373b', S.PLAIN, 12));
  k.cyl(0.3, 0.3, 0.03, -5.9, 1.33, 0.4, '#120c0a', S.PLAIN, 8);
  b.solid(-5.9, 0.4, 1.4, 1.4);
  // ausgebaute Stoßstange, Kiste, Kleinteile
  k.box(2.0, 0.24, 0.2, 2.8, 0, 4.3, '#c0b29d', S.METAL, 0.25).box(0.8, 0.07, 0.12, 0.6, 0, 2.6, '#887b6d', S.PLAIN, 0.8).box(0.5, 0.03, 0.4, -1.8, 0, -1.9, '#dfc594', S.PLAIN, 0.3);
  k.put(PARTS.crate(1.1, 0.7, 0.9), -3.5, 0, 4.6, 0.2).put(PARTS.bottles(['#d9922c', '#393637'], 0.8, 5), -3.5, 0.5, 4.6, 0.2);
  b.solid(-3.5, 4.6, 1.3, 1.1);

  const neon = [1.4, 1.35, 0.95];
  b.lamps.push(
    { x: -4.6, y: 3.2, z: z0 + 1, r: 4.4, color: neon }, { x: 4.8, y: 3.2, z: z0 + 1, r: 4.4, color: neon },
    { x: x0 + 0.9, y: 3.2, z: -2.4, r: 4.2, color: neon }, { x: 2.2, y: 1.0, z: 0.6, r: 3.0, color: [2.4, 1.5, 0.5] },
    { x: 1.0, y: 3.8, z: 3.4, r: 4.6, color: [1.7, 1.15, 0.55] }, { x: x0 + 0.8, y: 3, z: DOOR_Z, r: 3.2, color: [0.5, 1, 0.4] }
  );
  b.person(2.4, 2.9, 3.0, { skin: '#d79a6c', hair: '#44291b', top: '#3b5a6a', pants: '#2c4650', shoes: '#1f1410', accent: '#bd2f26', style: [HEAD.KAPPE, WEAR.SHIRT, CARRY.NICHTS] });
  b.person(-5.0, -2.8, 3.1, { skin: '#8a5636', hair: '#1c1410', top: '#c27a34', pants: '#393637', shoes: '#6b4128', accent: '#e6d6b2', style: [HEAD.GLATZE, WEAR.STREIFEN, CARRY.NICHTS] });

  // Wände: Brett mit Dosen, Sicherungskasten, Uhr, Pläne, Rohr mit Rad, Keilriemen
  b.onWall('left', 0.35, 2.35, wall.board(2.0, 9)).onWall('left', 0.4, 3.35, wall.clock()).onWall('left', 1.85, 1.75, wall.extinguisher()).onWall('left', -4.8, 1.8, wall.fuse()).onWall('left', -0.95, 0, wall.valve());
  b.onWall('back', -6.5, 2.1, wall.notes(8, 6)).onWall('back', -2.55, 2.1, wall.poster(9, 0.7, 1.3)).onWall('back', 3.7, 2.2, wall.poster(14, 0.85, 1.2)).onWall('back', -4.4, 3.7, wall.conduit(3.4, 0.4, 7)).onWall('back', 5.3, 3.45, wall.vent(1.3, 0.5));
  [3.45, 3.85].forEach((x, i) => k.cyl(0.26, 0.26, 0.09, x, 1.55, z0 + 0.16, '#1f1410', S.PLAIN, 10, 'z').cyl(0.17, 0.17, 0.11, x, 1.64, z0 + 0.16, i ? '#8d8a6a' : '#6c3a2c', S.PLAIN, 9, 'z'));
  // Rost und Beulen am Rolltor
  for (let i = 0; i < 9; i++) k.box(0.2 + (i % 3) * 0.16, 0.12, 0.04, -1.6 + ((i * 37) % 44) / 10, 0.4 + ((i * 29) % 30) / 10, z0 + 0.29, i % 2 ? '#984231' : '#7a4b2a');
  // Werkbank und Wagen: Schlüssel, Lappen, Schrauben, Becher
  b.drop(thing.spanner(0.6), -5.6, z0 + 1.2, 1.46, 0.5).drop(thing.spanner(0.5, '#c2352a'), -4.3, z0 + 1.3, 1.46, -0.3).drop(floor.litter(16, 1.1, 3), -5.0, z0 + 0.95, 1.46).drop(thing.mug('#f2bd48'), -3.7, z0 + 1.2, 1.46).drop(thing.can('#567033'), -6.1, z0 + 0.7, 1.46);
  b.drop(thing.spanner(0.5, '#c0b29d'), -0.6, 3.3, 1.53, 1).drop(floor.litter(8, 0.7, 6), -0.4, 3.5, 1.53);
  // Boden: Reifenspuren, Öl, Lappen, Kabel, Werkzeug, Teile
  [0.95, 3.4].forEach((x) => { for (let i = 0; i < 14; i++) if (i % 5 !== 3) k.box(0.34, 0.012, 0.3, x + (i % 2) * 0.05, 0, -3.6 + i * 0.6, i % 3 ? '#6c6157' : '#524942'); });
  b.drop(floor.puddle(1.0, 5, '#3a332f', '#1f1410'), 4.6, 2.4).drop(floor.puddle(0.7, 8, '#524942', '#3a332f'), -1.8, -2.4).drop(floor.puddle(0.55, 11, '#3a332f'), -5.2, 2.2).drop(floor.drain(), 2.2, 3.6);
  b.drop(floor.litter(22, 3.4, 7), 1.2, 2.6).drop(floor.litter(18, 3, 15), -4.6, -1.6).drop(floor.papers(3, 1.6, 8), -2.2, 2.4).drop(thing.spanner(1.0), 0.7, 1.7, 0, 0.5).drop(thing.spanner(0.8, '#887b6d'), 4.8, 3.2, 0, -0.7).drop(thing.spanner(0.7, '#c2352a'), -1.7, 1.6, 0, 1.2);
  k.put(floor.cable([[x0 + 0.5, -4.6], [-5.6, -2.4], [-4.2, -1.9], [-1.4, -3.2], [0.2, -2.4], [0.5, -0.9]], '#d9922c'), 0, 0, 0).box(0.5, 0.05, 0.4, 1.5, 0, 3.0, '#bd2f26', S.PLAIN, 0.4).box(0.36, 0.1, 0.24, 1.6, 0, 3.05, '#8c1f1d', S.PLAIN, 0.9);
  b.drop(thing.can('#c2352a'), -2.5, 4.4).drop(thing.can('#d9922c'), -2.0, 4.75, 0, 1).drop(thing.can('#3a659a'), 4.9, -1.4);
  b.place(thing.bucket(), -5.2, 1.75 - 0.2, 0.7, 0.7).place(thing.carton(6), 3.6, 5.0, 1.0, 0.8, 0.1).place(thing.sack('#48412b'), 6.4, 0.9, 0.8, 0.8).drop(thing.broom(), -6.6, -1.5, 0, 1.4);
  // Motorhaube lehnt an der Wand, Auspuff, Batterien
  k.box(1.7, 1.5, 0.1, -1.95, 0, z0 + 0.75, '#c2352a', S.METAL, 0, -0.25).box(1.1, 0.8, 0.06, -1.95, 0.35, z0 + 0.86, '#8c1f1d', S.METAL, 0, -0.25);
  b.solid(-1.95, z0 + 0.6, 1.8, 0.9);
  [[5.6, 2.9], [6.3, 2.95]].forEach(([x, z]) => { k.box(0.55, 0.42, 0.4, x, 0, z, '#393637').box(0.56, 0.1, 0.41, x, 0.24, z, '#f2bd48').box(0.1, 0.1, 0.1, x - 0.15, 0.42, z, '#c2352a').box(0.1, 0.1, 0.1, x + 0.15, 0.42, z, '#c0b29d'); });
  b.solid(5.95, 2.9, 1.3, 0.6);
  // Handlampe unter dem Wagen
  k.box(0.14, 0.4, 0.14, 1.5, 0, -0.4, '#d9922c').box(0.2, 0.24, 0.2, 1.5, 0.4, -0.4, '#ffdf7e', S.GLOW);
  return b;
}
