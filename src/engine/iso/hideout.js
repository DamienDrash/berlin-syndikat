import * as THREE from 'three';
import { Crowd } from '../models.js';
import { geoToWorld, BERLIN_DISTRICT_POLYGONS, BERLIN_BOUNDS } from '../../data/berlinMapGeo.js';
import { t } from '../../i18n/index.js';
import { Kit, PARTS } from './propKit.js';
import { S } from './surfaceCodes.js';
import { makeSurfaceMaterial, surfaceUniforms } from './surface.js';
import { ISO_PITCH, snapToTexel } from './isoCamera.js';
import { MARKISEN, PROP_STRIDE } from './propPlacement.js';

// Begehbares Hinterzimmer als aufgeschnittenes Iso-Diorama. Eigene Szene, dieselbe Nachbearbeitung
// wie die Straße. Reiner Schauplatz: keine Belohnung, kein Schutz vor Fahndung oder laufenden Aufträgen.
const W = 14, D = 11, H = 4.9;            // Raummaße in Metern (zu den großen Figuren passend)
const YAW = Math.PI / 4;
const EXTENT = 15.2;                      // Bildhöhe in Metern
const DOOR_Z = 3.5;                       // Tür in der linken Wand
const HOME = geoToWorld(52.4815, 13.4405); // Sonnenallee
const REACH = 3;

export class Hideout {
  constructor(world) {
    this.world = world;
    this.active = false;
    this.door = null;
    this.pos = new THREE.Vector3(-W / 2 + 1.3, 0, DOOR_Z);
    this.heading = Math.PI / 2;
    this.solids = [];
    this._scanV = -1;
  }

  // --- Eingang auf der Straße ------------------------------------------------

  // Tür an einem echten Laden nahe dem Startpunkt, dessen Fassade zur Kamera zeigt
  updateDoor(time) {
    const w = this.world;
    if (!this.door && this._scanV !== w.tiles.version && !w.pendingSnap && w.tiles.isLoadedAt(HOME.x, HOME.z)) {
      this._scanV = w.tiles.version;
      const yaw = w._footYaw || 0;
      let best = null, bd = 160;
      w.tiles.tiles.forEach(({ props: p }) => {
        for (let i = 0; p && i < p.length; i += PROP_STRIDE) {
          if (!MARKISEN.includes(p[i]) || Math.cos(p[i + 3] - yaw) < 0.45) continue;
          const d = Math.hypot(p[i + 1] - HOME.x, p[i + 2] - HOME.z);
          if (d < bd) { bd = d; best = i; this._best = p; }
        }
      });
      if (best !== null) this._buildDoor(this._best[best + 1], this._best[best + 2], this._best[best + 3]);
    }
    if (this.ring) {
      this.doorMesh.visible = w.mode === 'street';
      this.ring.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
    }
  }

  _buildDoor(x, z, yaw) {
    const k = new Kit();
    k.box(2.1, 3.3, 0.16, 0, 0, 0.1, '#2b1b14').box(1.7, 3.0, 0.14, 0, 0, 0.2, '#42592a', S.WOOD);
    k.box(0.6, 0.6, 0.08, 0, 1.95, 0.27, '#d9922c', S.GLOW).box(0.14, 0.14, 0.14, 0.62, 1.35, 0.3, '#f2bd48');
    k.box(2.2, 0.18, 0.9, 0, 0, 0.5, '#887b6d').box(0.5, 0.3, 0.4, 0, 3.4, 0.35, '#e3603f', S.GLOW);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(k.geometry(), this.world.tileMats.flat));
    const ringGeo = new THREE.RingGeometry(1.0, 1.25, 20);
    ringGeo.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }));
    this.ring.position.set(0, 0.12, 2);
    g.add(this.ring);
    g.position.set(x, 0.16, z);
    g.rotation.y = yaw;
    this.world.scene.add(g);
    this.doorMesh = g;
    this.door = { x: x + Math.sin(yaw) * 2, z: z + Math.cos(yaw) * 2 };
  }

  _atStreetDoor() {
    const w = this.world, p = w.player;
    return !!this.door && w.mode === 'street' && !p.inVehicle && Math.hypot(p.pos.x - this.door.x, p.pos.z - this.door.z) < REACH;
  }

  _atRoomDoor() { return Math.hypot(this.pos.x + W / 2, this.pos.z - DOOR_Z) < REACH; }

  hint() {
    if (this.active) return this._atRoomDoor() ? t('E: Zurück auf die Straße') : null;
    return this._atStreetDoor() ? t('E: Hinterzimmer betreten') : null;
  }

  // Taste E: hinein oder hinaus. true = Eingabe verbraucht
  interact() {
    if (this.active) { if (this._atRoomDoor()) this.leave(); return true; }
    if (!this._atStreetDoor()) return false;
    const w = this.world;
    const wanted = w.missions.cb && w.missions.cb.getWanted ? w.missions.cb.getWanted() : 0;
    if (wanted > 0 || w.missions.active) {
      if (w.cb.onPlayerToast) w.cb.onPlayerToast(t('Nicht jetzt: Erst Auftrag beenden und Verfolger abhängen.'));
      return true;
    }
    this.enter();
    return true;
  }

  enter() {
    if (!this.scene) this._build();
    this.pos.set(-W / 2 + 1.4, 0, DOOR_Z);
    this.heading = Math.PI / 2;
    const look = this.world.player.look;
    if (look) this.crowd.setLook(0, { ...look, hair: look.bald ? look.skin : look.hair });
    this.active = true;
    this.world.fireHeld = false;
    this.resize();
  }

  leave() { this.active = false; }

  // --- Raum ------------------------------------------------------------------

  _solid(x, z, w, d) { this.solids.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); }

  _build() {
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b0706');
    scene.add(new THREE.HemisphereLight('#e0cfa0', '#6e5640', 1.2));
    const key = new THREE.DirectionalLight('#ffe0b0', 1.05);
    key.position.set(5, 14, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.03;
    scene.add(key);

    const x0 = -W / 2, z0 = -D / 2;
    const k = new Kit();
    // Boden, Sockelplatte und Schnittkanten
    k.box(W + 0.5, 0.5, D + 0.5, 0, -0.62, 0, '#3a2419', S.WOOD).box(W, 0.12, D, 0, -0.12, 0, '#8c5a3c', S.FLOOR);
    const wall = (len, x, z, rot) => {
      const n = new Kit();
      n.box(len, H, 0.35, 0, 0, -0.175, '#ae9a5e', S.PLASTER);
      n.box(len, 1.45, 0.08, 0, 0, 0.04, '#74807a', S.BRICK).box(len, 0.13, 0.18, 0, 1.45, 0.09, '#6b4128');
      n.box(len, 0.2, 0.12, 0, 0, 0.1, '#2f1e16').box(len + 0.36, 0.2, 0.5, 0, H, -0.12, '#44291b', S.WOOD);
      k.put(n, x, 0, z, rot);
    };
    wall(W, 0, z0, 0);
    wall(D, x0, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) k.box(0.22, H, 0.16, x0 + 0.15 + i * (W / 3 - 0.08), 0, z0 + 0.06, '#5c3822', S.WOOD);
    // Rohre und Neonröhren
    k.cyl(0.1, 0.1, W, 0, H - 0.4, z0 + 0.22, '#7a5640', S.METAL, 6, 'x').cyl(0.1, 0.1, D, x0 + 0.22, H - 0.4, 0, '#7a5640', S.METAL, 6, 'z');
    k.cyl(0.13, 0.13, H - 0.6, 6.4, 0, z0 + 0.25, '#6c6157', S.METAL, 6);
    const tube = new Kit();
    tube.box(3.3, 0.18, 0.2, 0, 0.1, 0, '#524942').box(3.1, 0.12, 0.16, 0, 0, 0.04, '#ffe9a0', S.GLOW);
    k.put(tube, -2.2, 4.0, z0 + 0.28).put(tube, 3.6, 4.0, z0 + 0.28).put(tube, x0 + 0.28, 4.0, -1.6, Math.PI / 2);

    // Tür (linke Wand)
    const door = new Kit();
    door.box(2.3, 3.5, 0.2, 0, 0, 0.05, '#2f1e16').box(1.9, 3.25, 0.14, 0, 0, 0.14, '#5d4a2c', S.WOOD).box(0.14, 0.14, 0.14, 0.7, 1.5, 0.26, '#f2bd48');
    door.box(0.9, 0.3, 0.12, 0, 3.6, 0.1, '#7f9244', S.GLOW).box(1.7, 0.05, 1.1, 0, 0, 0.95, '#6b2f24', S.WOOD);
    k.put(door, x0, 0, DOOR_Z, Math.PI / 2);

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
    this._solid(-3.2, z0 + 0.9, 4.7, 1.6);

    // Tresor, offen, mit Bündeln
    const safe = new Kit();
    safe.box(1.6, 2.0, 1.4, 0, 0, 0, '#3f4541', S.METAL).box(1.2, 1.5, 0.08, 0, 0.25, 0.68, '#120c0a');
    safe.box(1.1, 0.06, 0.1, 0, 0.95, 0.72, '#887b6d').box(0.12, 1.6, 1.25, 0.86, 0.2, 1.2, '#4d554f', S.METAL).cyl(0.22, 0.22, 0.1, 0.98, 0.8, 1.35, '#c9a871', S.PLAIN, 8, 'x');
    for (let i = 0; i < 6; i++) safe.box(0.3, 0.18, 0.12, -0.36 + (i % 3) * 0.36, i < 3 ? 0.28 : 1.02, 0.72, i % 2 ? '#7f9244' : '#a5ae5c');
    safe.box(0.7, 0.35, 0.6, -0.2, 2.0, 0, '#8a5a34', S.WOOD);
    k.put(safe, 0.6, 0, z0 + 0.85);
    this._solid(0.8, z0 + 1.1, 2.0, 2.0);

    // Getränkeregal und beleuchteter Kühlschrank (hintere Wand rechts)
    const shelf = new Kit();
    shelf.box(2.6, 3.3, 0.1, 0, 0, -0.35, '#44291b', S.WOOD);
    [-1.3, 1.3].forEach((x) => shelf.box(0.12, 3.3, 0.8, x, 0, 0, '#6b4128', S.WOOD));
    [0.1, 0.9, 1.7, 2.5, 3.25].forEach((y, i) => {
      shelf.box(2.6, 0.1, 0.8, 0, y, 0, '#8a5a34', S.WOOD);
      if (i < 4) shelf.put(PARTS.bottles([['#42592a', '#5d7535', '#a8661f'], ['#c2352a', '#dfc594', '#42592a'], ['#a8661f', '#3b7074', '#d9922c'], ['#7f9244', '#875180', '#6a9ac0']][i], 2.3, 9), 0, y + 0.1, 0.12);
    });
    k.put(shelf, 3.3, 0, z0 + 0.55);
    this._solid(3.3, z0 + 0.6, 2.8, 1.1);
    const fridge = new Kit();
    fridge.box(1.4, 2.9, 1.2, 0, 0, 0, '#8f2d22', S.METAL).box(1.1, 2.1, 0.06, 0, 0.5, 0.6, '#28505a').box(1.2, 0.3, 0.06, 0, 2.62, 0.6, '#f0deb6', S.GLOW);
    [0.55, 1.2, 1.85].forEach((y) => fridge.box(1.1, 0.05, 0.1, 0, y, 0.62, '#94bda8').put(PARTS.bottles(['#5e958c', '#c2352a', '#f2bd48'], 1.0, 6), 0, y + 0.05, 0.66));
    k.put(fridge, 5.5, 0, z0 + 0.8);
    this._solid(5.5, z0 + 0.8, 1.6, 1.5);

    // Sofa an der linken Wand, darüber die Karte
    const sofa = new Kit();
    sofa.box(3.4, 0.55, 1.4, 0, 0.12, 0, '#4a5c34').box(3.4, 1.0, 0.42, 0, 0.6, -0.55, '#54683a');
    [-1.6, 1.6].forEach((x) => sofa.box(0.42, 0.95, 1.4, x, 0.12, 0, '#54683a'));
    [-0.7, 0.7].forEach((x) => sofa.box(1.32, 0.22, 1.05, x, 0.66, 0.12, '#66803a'));
    sofa.box(0.6, 0.5, 0.2, -0.9, 0.9, -0.2, '#b95a40', S.PLAIN, 0.3, -0.3).box(0.5, 0.06, 0.4, 0.6, 0.89, 0.2, '#dfc594', S.PLAIN, 0.5);
    k.put(sofa, x0 + 0.95, 0, -1.7, Math.PI / 2);
    this._solid(x0 + 0.95, -1.7, 1.6, 3.7);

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
    this._solid(1.6, 0.9, 2.7, 2.7);
    [[0.1, -1.5, Math.PI * 0.3], [3.3, -0.6, -Math.PI * 0.35], [-0.45, 2.1, Math.PI * 0.7]].forEach(([x, z, r]) => {
      k.put(PARTS.chair(), x, 0, z, r);
      this._solid(x, z, 0.9, 0.9);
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
    this._solid(-2.7, 3.9, 2.4, 1.3);
    this._solid(-2.7, 2.8, 0.9, 0.9);

    // Lager: Kisten, Fass, Reifen, Pflanze
    k.put(PARTS.crate(1.4, 0.95, 1.1), 6.1, 0, -1.9, 0.06).put(PARTS.crate(1.2, 0.8, 1.0, '#ab7440'), 6.1, 0.96, -1.9, -0.12).put(PARTS.crate(1.2, 0.85, 1.0, '#8a5a34'), 5.9, 0, -0.55, 0.2);
    k.put(PARTS.bottles(['#42592a', '#5d7535'], 0.9, 6), 5.9, 0.7, -0.55, 0.2);
    this._solid(6.1, -1.3, 1.7, 2.6);
    k.put(PARTS.barrel('#3a5a78'), 6.2, 0, 4.6).put(PARTS.barrel('#984231'), 5.0, 0, 4.9);
    this._solid(5.6, 4.75, 2.4, 1.4);
    [0, 0.34, 0.68].forEach((y, i) => k.cyl(0.62, 0.62, 0.3, -4.7 + i * 0.05, y, 4.7, i % 2 ? '#2b292d' : '#3a373b', S.PLAIN, 10));
    k.cyl(0.3, 0.3, 0.03, -4.6, 0.98, 4.7, '#120c0a', S.PLAIN, 8);
    this._solid(-4.7, 4.7, 1.4, 1.4);
    k.cyl(0.5, 0.36, 0.7, -6.3, 0, 0.95, '#b95a40', S.PLAIN, 8).leaf(0.5, -6.3, 1.2, 0.95, '#5d7535').leaf(0.42, -6.0, 1.65, 1.1, '#66803a').leaf(0.36, -6.5, 1.8, 0.8, '#4c6531');
    this._solid(-6.3, 0.95, 1.1, 1.1);
    // Kleinkram auf dem Boden
    k.box(0.5, 0.03, 0.36, -2.3, 0, 1.3, '#dfc594', S.PLAIN, 0.4).box(0.42, 0.03, 0.3, -2.0, 0, 1.75, '#c0b29d', S.PLAIN, -0.3).box(0.7, 0.07, 0.12, -1.6, 0, -2.4, '#887b6d', S.PLAIN, 0.6);
    k.put(PARTS.bottles(['#42592a'], 0.2, 1), -4.4, 0, -0.4).put(PARTS.bottles(['#a8661f'], 0.2, 1), -4.2, 0, -0.8);

    const mat = makeSurfaceMaterial();
    const mesh = new THREE.Mesh(k.geometry(), mat);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    this._buildMap(scene, x0);

    // Lichtinseln für die Nachbearbeitung
    const neon = [1.5, 1.35, 0.7];
    this.lamps = [
      { x: 1.6, y: 2.4, z: 0.9, r: 4.6, color: [2.6, 1.7, 0.7] },
      { x: -3.2, y: 3.2, z: z0 + 1, r: 4.2, color: neon },
      { x: -1.2, y: 3.2, z: z0 + 0.8, r: 3.4, color: neon },
      { x: 3.6, y: 3.2, z: z0 + 1, r: 4.2, color: neon },
      { x: x0 + 0.9, y: 3.2, z: -1.6, r: 4.4, color: neon },
      { x: 5.5, y: 1.6, z: z0 + 1.9, r: 2.2, color: [0.6, 1.3, 1.3] },
      { x: x0 + 0.8, y: 3.0, z: DOOR_Z, r: 3.2, color: [0.5, 1.0, 0.4] }
    ];

    // Eigene Figur (0) und zwei Leute, die hier herumstehen
    this.crowd = new Crowd(scene, 3);
    this.crowd.scaleVar.fill(1);
    this.crowd.setLook(1, { skin: '#c68e5f', hair: '#141210', top: '#8c1f1d', pants: '#3a373b', shoes: '#1f1410', accent: '#8c1f1d' });
    this.crowd.setLook(2, { skin: '#e0b08a', hair: '#6b3f2a', top: '#3a659a', pants: '#524942', shoes: '#f0deb6', accent: '#44291b' });
    this.others = [{ x: 3.7, z: 2.3, h: -2.2 }, { x: -3.9, z: -2.9, h: 2.9 }];
    this.others.forEach((o) => this._solid(o.x, o.z, 0.9, 0.9));
    this._proxy = new THREE.Object3D();

    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90);
    this._target = new THREE.Vector3(0.2, 1.95, 0.2);
    this._r = new THREE.Vector3();
    this._u = new THREE.Vector3();
  }

  // Wandkarte aus den echten Bezirksgrenzen, mit Stecknadeln
  _buildMap(scene, x0) {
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

  resize(aspect) {
    if (aspect) this.aspect = aspect;
    if (!this.cam) return;
    const a = this.aspect || window.innerWidth / window.innerHeight;
    // schmale Bildschirme: Raum bleibt in voller Breite sichtbar
    this.extent = Math.max(EXTENT, 19 / a);
    this.cam.left = -this.extent * a / 2; this.cam.right = this.extent * a / 2;
    this.cam.top = this.extent / 2; this.cam.bottom = -this.extent / 2;
    this.cam.updateProjectionMatrix();
  }

  _free(x, z) {
    const r = 0.45;
    if (x < -W / 2 + r || x > W / 2 - r || z < -D / 2 + r || z > D / 2 - r) return false;
    return !this.solids.some((s) => x > s[0] - r && x < s[2] + r && z > s[1] - r && z < s[3] + r);
  }

  update(dt, time, keys) {
    if (this.world.missions.active || this.world.mode !== 'street') { this.leave(); return; }
    let f = (keys.has('up') ? 1 : 0) - (keys.has('down') ? 1 : 0);
    let r = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    if (!f && !r) { r = keys.analog.x; f = -keys.analog.y; }
    const len = Math.hypot(f, r);
    const moving = len > 0.05 && dt > 0;
    if (moving) {
      const s = Math.sin(YAW), c = Math.cos(YAW);
      const dx = (-s * f + c * r) / Math.max(1, len), dz = (-c * f - s * r) / Math.max(1, len);
      const v = (keys.has('sprint') ? 6.4 : 4.4) * dt;
      if (this._free(this.pos.x + dx * v, this.pos.z)) this.pos.x += dx * v;
      if (this._free(this.pos.x, this.pos.z + dz * v)) this.pos.z += dz * v;
      this.heading = Math.atan2(dx, dz);
    }
    const p = this._proxy;
    p.position.set(this.pos.x, 0, this.pos.z);
    p.rotation.set(0, this.heading, 0);
    this.crowd.setAnim(0, 0, moving ? 0.9 : 0, 0);
    this.crowd.write(0, p, true);
    this.others.forEach((o, i) => {
      const near = Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 3;
      p.position.set(o.x, 0, o.z);
      p.rotation.set(0, near ? Math.atan2(this.pos.x - o.x, this.pos.z - o.z) : o.h, 0);
      this.crowd.setAnim(i + 1, i, 0, 0);
      this.crowd.write(i + 1, p, true);
    });
    this.crowd.commit(time);
  }

  render(post, opts) {
    const cam = this.cam, dist = 40, tg = this._target;
    cam.position.set(tg.x + dist * Math.cos(ISO_PITCH) * Math.sin(YAW), tg.y + dist * Math.sin(ISO_PITCH), tg.z + dist * Math.cos(ISO_PITCH) * Math.cos(YAW));
    cam.lookAt(tg);
    cam.updateMatrixWorld();
    const e = cam.matrixWorld.elements;
    const mpp = this.extent / this.world.renderH;
    const grid = snapToTexel(cam.position, this._r.set(e[0], e[1], e[2]), this._u.set(e[4], e[5], e[6]), (cam.right - cam.left) / this.world.renderW, mpp);
    // Leuchtmittel brennen hier auch am Tag
    const night = surfaceUniforms.uNight.value;
    surfaceUniforms.uNight.value = 1;
    post.setLamps(this.lamps, 1);
    post.render(this.scene, cam, { ...opts, mpp, grid, night: 0.2 });
    surfaceUniforms.uNight.value = night;
  }
}
