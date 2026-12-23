import * as THREE from 'three';
import { Crowd } from '../models.js';
import { geoToWorld } from '../../data/berlinMapGeo.js';
import { t } from '../../i18n/index.js';
import { settings } from '../settings.js';
import { Kit } from './propKit.js';
import { S } from './surfaceCodes.js';
import { makeSurfaceMaterial, surfaceUniforms } from './surface.js';
import { ISO_PITCH, snapToTexel } from './isoCamera.js';
import { MARKISEN, PROP_STRIDE } from './propPlacement.js';
import { W, D, DOOR_Z } from './rooms/shell.js';
import { hinterzimmer } from './rooms/hinterzimmer.js';
import { werkstatt } from './rooms/werkstatt.js';
import { spaeti } from './rooms/spaeti.js';
import { club } from './rooms/club.js';

// Begehbare Innenräume als aufgeschnittene Iso-Dioramen. Eigene Szene je Raum, dieselbe Nachbearbeitung
// wie die Straße. Reine Schauplätze: keine Belohnung, kein Schutz vor Fahndung oder laufenden Aufträgen.
const YAW = Math.PI / 4;
const EXTENT = 15.2;                      // Bildhöhe in Metern
const REACH = 3;
const SEARCH = 220;                       // so weit vom Wunschort darf der Laden liegen (Meter)

// Eingang: nächster echter Laden am Ort (lat, lon), dessen Fassade zur Kamera zeigt
const ROOMS = [
  { id: 'hinterzimmer', build: hinterzimmer, lat: 52.4815, lon: 13.4405, enter: 'E: Hinterzimmer betreten', color: '#42592a' },   // Sonnenallee
  { id: 'spaeti', build: spaeti, lat: 52.4826, lon: 13.4386, enter: 'E: Späti betreten', color: '#984231' },                     // Sonnenallee, stadteinwärts
  { id: 'club', build: club, lat: 52.4993, lon: 13.4183, enter: 'E: Club betreten', color: '#54335f' },                          // Kottbusser Tor
  { id: 'werkstatt', build: werkstatt, lat: 52.4690, lon: 13.4320, enter: 'E: Werkstatt betreten', color: '#3a4f58' }            // Hermannstraße
];

export class Hideout {
  constructor(world) {
    this.world = world;
    this.active = false;
    this.room = null;
    this.rooms = ROOMS.map((def) => ({ ...def, home: geoToWorld(def.lat, def.lon), door: null, scan: -1 }));
    this.pos = new THREE.Vector3();
    this.heading = Math.PI / 2;
  }

  get doors() { return this.rooms.filter((r) => r.door).map((r) => r.door); }

  // --- Eingänge auf der Straße ----------------------------------------------

  updateDoor(time) {
    const w = this.world;
    this.rooms.forEach((r) => {
      if (!r.door && r.scan !== w.tiles.version && !w.pendingSnap && w.tiles.isLoadedAt(r.home.x, r.home.z)
        && Math.hypot(w.player.pos.x - r.home.x, w.player.pos.z - r.home.z) < 300) {
        r.scan = w.tiles.version;
        this._findDoor(r);
      }
      if (!r.door) return;
      r.mesh.visible = w.mode === 'street' && !w.cutaway.isCut(r.bld);
      r.ring.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
    });
  }

  _findDoor(r) {
    const w = this.world, yaw = w._footYaw || 0;
    let best = null, bd = SEARCH;
    w.tiles.tiles.forEach(({ props: p }) => {
      for (let i = 0; p && i < p.length; i += PROP_STRIDE) {
        if (!MARKISEN.includes(p[i]) || Math.cos(p[i + 3] - yaw) < 0.45) continue;
        const d = Math.hypot(p[i + 1] - r.home.x, p[i + 2] - r.home.z);
        if (d >= bd || this.doors.some((o) => Math.hypot(o.x - p[i + 1], o.z - p[i + 2]) < 25)) continue;
        bd = d;
        best = p.subarray(i, i + PROP_STRIDE);
      }
    });
    if (best) this._buildDoor(r, best[1], best[2], best[3], best[5]);
  }

  _buildDoor(r, x, z, yaw, bld) {
    const k = new Kit();
    k.box(2.1, 3.3, 0.16, 0, 0, 0.1, '#2b1b14').box(1.7, 3.0, 0.14, 0, 0, 0.2, r.color, S.WOOD);
    k.box(0.6, 0.6, 0.08, 0, 1.95, 0.27, '#d9922c', S.GLOW).box(0.14, 0.14, 0.14, 0.62, 1.35, 0.3, '#f2bd48');
    k.box(2.2, 0.18, 0.9, 0, 0, 0.5, '#887b6d').box(0.5, 0.3, 0.4, 0, 3.4, 0.35, '#e3603f', S.GLOW);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(k.geometry(), this.world.tileMats.flat));
    const ringGeo = new THREE.RingGeometry(1.0, 1.25, 20);
    ringGeo.rotateX(-Math.PI / 2);
    r.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }));
    r.ring.position.set(0, 0.12, 2);
    g.add(r.ring);
    g.position.set(x, 0.16, z);
    g.rotation.y = yaw;
    this.world.scene.add(g);
    r.mesh = g;
    r.bld = bld;
    r.door = { x: x + Math.sin(yaw) * 2, z: z + Math.cos(yaw) * 2 };
  }

  _streetRoom() {
    const w = this.world, p = w.player;
    if (w.mode !== 'street' || p.inVehicle) return null;
    return this.rooms.find((r) => r.door && Math.hypot(p.pos.x - r.door.x, p.pos.z - r.door.z) < REACH) || null;
  }

  _atRoomDoor() { return Math.hypot(this.pos.x + W / 2, this.pos.z - DOOR_Z) < REACH; }

  hint() {
    if (this.active) return this._atRoomDoor() ? t('E: Zurück auf die Straße') : null;
    const r = this._streetRoom();
    return r ? t(r.enter) : null;
  }

  // Taste E: hinein oder hinaus. true = Eingabe verbraucht
  interact() {
    if (this.active) { if (this._atRoomDoor()) this.leave(); return true; }
    const r = this._streetRoom();
    if (!r) return false;
    const w = this.world;
    const wanted = w.missions.cb && w.missions.cb.getWanted ? w.missions.cb.getWanted() : 0;
    if (wanted > 0 || w.missions.active) {
      if (w.cb.onPlayerToast) w.cb.onPlayerToast(t('Nicht jetzt: Erst Auftrag beenden und Verfolger abhängen.'));
      return true;
    }
    this.enter(r.id);
    return true;
  }

  enter(id = 'hinterzimmer') {
    const r = this.room = this.rooms.find((o) => o.id === id) || this.rooms[0];
    if (!r.scene) this._build(r);
    this.pos.set(-W / 2 + 1.4, 0, DOOR_Z);
    this.heading = Math.PI / 2;
    const look = this.world.player.look;
    if (look) r.crowd.setLook(0, { ...look, hair: look.bald ? look.skin : look.hair });
    this.active = true;
    this.world.fireHeld = false;
    this.resize();
  }

  leave() { this.active = false; }

  // --- Raum ------------------------------------------------------------------

  // Szenen entstehen erst beim ersten Betreten
  _build(r) {
    const scene = r.scene = new THREE.Scene();
    const b = r.plan = r.build();
    scene.background = new THREE.Color('#0b0706');
    const dim = b.night > 0.4 ? 0.85 : 1;
    scene.add(new THREE.HemisphereLight('#e0cfa0', '#6e5640', 1.2 * dim));
    const key = new THREE.DirectionalLight('#ffe0b0', 1.05 * dim);
    key.position.set(5, 14, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.03;
    scene.add(key);

    const mesh = new THREE.Mesh(b.k.geometry(), makeSurfaceMaterial());
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    b.extras.forEach((fn) => fn(scene));

    // Eigene Figur (0) und die Leute im Raum
    r.crowd = new Crowd(scene, 1 + b.people.length);
    r.crowd.scaleVar.fill(1);
    b.people.forEach((o, i) => r.crowd.setLook(i + 1, o.look));

    this._proxy = this._proxy || new THREE.Object3D();
    this.cam = this.cam || new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90);
    this._target = new THREE.Vector3(0.2, 1.95, 0.2);
    this._r = new THREE.Vector3();
    this._u = new THREE.Vector3();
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
    return !this.room.plan.solids.some((s) => x > s[0] - r && x < s[2] + r && z > s[1] - r && z < s[3] + r);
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
    const { crowd, plan } = this.room;
    const lively = !settings.values.reduceMotion;
    const p = this._proxy;
    p.position.set(this.pos.x, 0, this.pos.z);
    p.rotation.set(0, this.heading, 0);
    crowd.setAnim(0, 0, moving ? 0.9 : 0, 0);
    crowd.write(0, p, true);
    plan.people.forEach((o, i) => {
      const near = !o.dance && Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 3;
      const dance = lively ? o.dance : 0;
      p.position.set(o.x, 0, o.z);
      p.rotation.set(0, near ? Math.atan2(this.pos.x - o.x, this.pos.z - o.z) : o.h + (dance ? Math.sin(time * 1.7 + i) * 0.5 : 0), 0);
      crowd.setAnim(i + 1, i, dance * 0.7, 0);
      crowd.write(i + 1, p, true);
    });
    crowd.commit(time);
    if (plan.animate) plan.animate(time, lively);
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
    post.setLamps(this.room.plan.lamps, 1);
    post.render(this.room.scene, cam, { ...opts, mpp, grid, night: this.room.plan.night });
    surfaceUniforms.uNight.value = night;
  }
}
