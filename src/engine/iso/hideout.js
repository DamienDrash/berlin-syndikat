import * as THREE from 'three';
import { Crowd } from '../models.js';
import { geoToWorld } from '../../data/berlinMapGeo.js';
import { t } from '../../i18n/index.js';
import { settings } from '../settings.js';
import { entranceKit, pickEntrance } from './entrance.js';
import { makeSurfaceMaterial, surfaceUniforms, withoutWeather } from './surface.js';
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
  { id: 'hinterzimmer', build: hinterzimmer, lat: 52.4815, lon: 13.4405, enter: 'Hinterzimmer betreten', color: '#567033' },   // Sonnenallee
  { id: 'spaeti', build: spaeti, lat: 52.4826, lon: 13.4386, enter: 'Späti betreten', color: '#984231' },                     // Sonnenallee, stadteinwärts
  { id: 'club', build: club, lat: 52.4993, lon: 13.4183, enter: 'Club betreten', color: '#875180', light: '#e6a0c0' },                          // Kottbusser Tor
  { id: 'werkstatt', build: werkstatt, lat: 52.4690, lon: 13.4320, enter: 'Werkstatt betreten', color: '#3a659a' }            // Hermannstraße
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

  // Räume, deren Modelle erst nach dem Start geladen werden: { id, build, x, z, enter, color }
  addRooms(list) { list.forEach((r) => this.rooms.push({ ...r, home: { x: r.x, z: r.z }, door: null, scan: -1 })); }

  get doors() { return this.rooms.filter((r) => r.door).map((r) => r.door); }

  // Eingang in Sichtweite der Figur (die Türen liegen weiter auseinander als dieser Umkreis)
  nearDoor(pos) { return this.doors.find((d) => Math.hypot(d.x - pos.x, d.z - pos.z) < 18) || null; }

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
      // auch am aufgeschnittenen Haus bleibt der Eingang als Türrahmen stehen
      r.mesh.visible = w.mode === 'street';
      r.ring.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
    });
  }

  _findDoor(r) {
    const w = this.world, shops = [];
    w.tiles.tiles.forEach(({ props: p }) => {
      for (let i = 0; p && i < p.length; i += PROP_STRIDE) {
        if (!MARKISEN.includes(p[i])) continue;
        const d = Math.hypot(p[i + 1] - r.home.x, p[i + 2] - r.home.z);
        if (d < SEARCH) shops.push({ d, x: p[i + 1], z: p[i + 2], yaw: p[i + 3], bld: p[i + 5] });
      }
    });
    const s = pickEntrance(shops, this.doors, (x, z) => w.footYawAt(x, z) || 0, (o, dir) => w.cutaway.hides(w.tiles, o.bld, { x: o.x + Math.sin(o.yaw) * 1.2, z: o.z + Math.cos(o.yaw) * 1.2 }, dir));
    if (s) this._buildDoor(r, s);
  }

  _buildDoor(r, { x, z, yaw, bld }) {
    const { geometry, ring } = entranceKit(r);
    const g = new THREE.Group();
    const door = new THREE.Mesh(geometry, this.world.tileMats.flat);
    door.castShadow = door.receiveShadow = true;
    g.add(door);
    const ringGeo = new THREE.RingGeometry(1.0, 1.25, 20);
    ringGeo.rotateX(-Math.PI / 2);
    r.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }));
    r.ring.position.set(0, 0.12, ring);
    g.add(r.ring);
    g.position.set(x, 0.16, z);
    g.rotation.y = yaw;
    this.world.scene.add(g);
    r.mesh = g;
    r.bld = bld;
    r.door = { x: x + Math.sin(yaw) * ring, z: z + Math.cos(yaw) * ring };
    // Markise und Auslagen vor der Tür weichen, dafür leuchtet der Eingang
    this.world.props.addEntrance({ x, z, yaw });
  }

  _streetRoom() {
    const w = this.world, p = w.player;
    if (w.mode !== 'street' || p.inVehicle) return null;
    return this.rooms.find((r) => r.door && Math.hypot(p.pos.x - r.door.x, p.pos.z - r.door.z) < REACH) || null;
  }

  _atRoomDoor() { return Math.hypot(this.pos.x + W / 2, this.pos.z - DOOR_Z) < REACH; }

  // Im Hinterzimmer kann man Zeit absitzen
  // Spiegel neben der Tür: Aussehen und Namen ändern
  _atMirror() {
    const m = this.room.plan.mirror;
    if (!m || !this.onMirror) return false;
    const d = Math.hypot(this.pos.x - m.x, this.pos.z - m.z);
    return d < 2 && d < Math.hypot(this.pos.x + W / 2, this.pos.z - DOOR_Z);
  }

  // Stelle im Raum, an der die Aktionstaste etwas auslöst
  _spot() {
    const s = this.onSpot && this.room.plan.spots;
    return (s && s.find((q) => Math.hypot(this.pos.x - q.x, this.pos.z - q.z) < q.r)) || null;
  }

  _canWait() { return this.room.id === 'hinterzimmer' && Boolean(this.onWait); }

  hint() {
    if (this.active) {
      const anchor = { x: this.pos.x, y: 4.1, z: this.pos.z };
      if (this.guest) { const text = this.guest.hint(); return text ? { action: 'interact', text, anchor } : null; }
      if (this._atMirror()) return { action: 'interact', text: t('In den Spiegel schauen'), anchor };
      if (this._atRoomDoor()) return { action: 'interact', text: t('Zurück auf die Straße'), anchor };
      const spot = this._spot();
      if (spot) return { action: 'interact', text: t(spot.text), anchor };
      return this._canWait() ? { action: 'interact', text: t('Hinsetzen und warten'), anchor } : null;
    }
    const r = this._streetRoom();
    return r ? { action: 'interact', text: t(r.enter), anchor: { x: r.door.x, y: 5.4, z: r.door.z } } : null;
  }

  // Aktionstaste: hinein oder hinaus. true = Eingabe verbraucht
  interact() {
    if (this.active && this.guest) { this.guest.interact(); return true; }
    if (this.active) { if (this._atMirror()) this.onMirror(); else if (this._atRoomDoor()) this.leave(); else if (this._spot()) this.onSpot(this._spot().act); else if (this._canWait()) this.onWait(); return true; }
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
    if (r.plan.refresh) r.plan.refresh(this.flags ? this.flags() : {}, this.secrets ? this.secrets() : null);
    this.pos.set(-W / 2 + 1.4, 0, DOOR_Z);
    this.heading = Math.PI / 2;
    this.dress();
    this.active = true;
    this.world.fireHeld = false;
    this.resize();
  }

  // Eigene Figur im Raum so anziehen wie auf der Straße
  dress() {
    const look = this.world.player.look, r = this.room;
    if (look && r && r.crowd) r.crowd.setLook(0, { ...look, hair: look.bald ? look.skin : look.hair });
  }

  leave() { this.active = false; this.guest = null; }

  // Raum ohne Tür zur Straße, nur für einen Einbruch: guest führt Regie (engine/coup/raid.js)
  enterSet(def, guest, start) {
    const r = this.room = def;
    if (!r.scene) this._build(r);
    this.staged = true;
    this.guest = guest;
    this.pos.set(start[0], 0, start[1]);
    this.dress();
    this.active = true;
    this.world.fireHeld = false;
    this.resize();
  }

  // --- Raum ------------------------------------------------------------------

  // Szenen entstehen erst beim ersten Betreten
  _build(r) {
    const scene = r.scene = new THREE.Scene();
    const b = r.plan = r.build();
    scene.background = new THREE.Color('#0b0706');
    const dim = b.night > 0.4 ? 0.85 : 1;
    scene.add(new THREE.HemisphereLight(b.light.sky, b.light.ground, b.light.hemi * dim));
    const key = new THREE.DirectionalLight(b.light.sun, b.light.key * dim);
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

  get yaw() { return YAW; }

  _free(x, z) {
    const r = 0.45;
    if (x < -W / 2 + r || x > W / 2 - r || z < -D / 2 + r || z > D / 2 - r) return false;
    return !this.room.plan.solids.some((s) => x > s[0] - r && x < s[2] + r && z > s[1] - r && z < s[3] + r);
  }

  update(dt, time, keys) {
    if ((this.world.missions.active && !this.staged) || this.world.mode !== 'street') { this.leave(); return; }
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
    if (this.guest) this.guest.update(dt, time, { moving, sprint: keys.has('sprint') });
    if (!this.active) return;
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
    withoutWeather(() => post.render(this.room.scene, cam, { ...opts, weather: null, mpp, grid, night: this.room.plan.night }));
    surfaceUniforms.uNight.value = night;
  }
}
