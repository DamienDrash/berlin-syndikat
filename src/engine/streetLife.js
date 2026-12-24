import * as THREE from 'three';
import { Crowd } from './models.js';
import { geoToWorld } from '../data/berlinMapGeo.js';
import { STREET_NPCS, CHOP_SHOPS } from '../data/streetCatalog.js';
import { t } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Leute auf der Straße, die Aufträge anbieten (gelbes „!“), und
// Hehler-Werkstätten, in denen geklaute Fahrzeuge zu Geld werden.
// ---------------------------------------------------------------------------

const MAX_NPCS = 3;
const TALK_RADIUS = 3.2;
const CHOP_RADIUS = 9;
const CHOPS = CHOP_SHOPS.map((c) => ({ ...c, ...geoToWorld(c.lat, c.lon) }));

export class StreetLife {
  constructor(world, cb = {}) {
    this.world = world;
    this.cb = cb;
    this.root = new THREE.Group();
    world.scene.add(this.root);
    this.crowd = new Crowd(this.root, MAX_NPCS);
    this.npcs = [];
    this.spawnT = 6;
    this.proxy = new THREE.Object3D();

    // „!“-Marker über Auftraggebern
    const bangMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    this.bangs = [];
    for (let i = 0; i < MAX_NPCS; i++) {
      const g = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), bangMat);
      bar.position.y = 0.45;
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), bangMat);
      g.add(bar, dot);
      g.visible = false;
      this.root.add(g);
      this.bangs.push(g);
    }

    // Werkstatt-Marker (Garagentor + Leuchtring)
    this.chopMarkers = CHOPS.map((c) => {
      const g = new THREE.Group();
      const ringGeo = new THREE.RingGeometry(5.5, 6.3, 36);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#f4c430', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
      ring.position.y = 0.3;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: '#1a1a1a', emissive: '#f4c430', emissiveIntensity: 1.6 }));
      sign.position.y = 4.2;
      g.add(ring, sign);
      g.position.set(c.x, 0, c.z);
      g.visible = false;
      this.root.add(g);
      return { def: c, g, snapped: false };
    });
  }

  get player() { return this.world.player; }

  _spawn() {
    const p = this.player.pos;
    const net = this.world.traffic.nets.foot;
    if (!net || !net.lines.length) return;
    const spot = net.randomSpot(p.x, p.z, 35, 110, 30);
    if (!spot) return;
    const defs = this.cb.allowedNpcs ? this.cb.allowedNpcs() : STREET_NPCS;
    if (!defs.length) return;
    const used = new Set(this.npcs.map((n) => n.def.id));
    const pool = defs.filter((d) => !used.has(d.id));
    const def = pool[Math.floor(Math.random() * pool.length)];
    if (!def) return;
    const slot = [0, 1, 2].find((i) => !this.npcs.some((n) => n.slot === i));
    if (slot === undefined) return;
    const pts = spot.line.pts;
    const x = pts[spot.vi * 2] + (Math.random() - 0.5) * 3;
    const z = pts[spot.vi * 2 + 1] + (Math.random() - 0.5) * 3;
    this.crowd.setLook(slot, {
      skin: ['#c68e5f', '#e0b08a', '#8d5524', '#f1d1b5'][Math.floor(Math.random() * 4)],
      hair: '#1a1410', pants: '#1f2937', shoes: '#111111', ...def.look
    });
    this.npcs.push({ def, slot, x, z, life: 150, heading: Math.random() * Math.PI * 2 });
  }

  // Taste E: Person ansprechen oder Fahrzeug beim Hehler verkaufen
  interact() {
    if (this.world.mode !== 'street') return false;
    const p = this.player.pos;
    const chop = this.nearChop();
    if (chop && this.player.inVehicle && this.player.stolen) {
      const type = this.player.vehicleType;
      this.player.dropVehicle();
      this.player.stolen = false;
      if (this.cb.onSellVehicle) this.cb.onSellVehicle(type, chop);
      return true;
    }
    if (this.world.missions.interact() || (this.mates && this.mates.interact()) || (this.folk && this.folk.interact()) || (this.eggs && this.eggs.interact()) || (this.scenes && this.scenes.interact()) || (this.scout && this.scout.interact()) || (this.fairs && this.fairs.interact()) || (this.secrets && this.secrets.interact())) return true;
    const npc = this.nearNpc();
    if (npc && !this.player.inVehicle) {
      this.npcs = this.npcs.filter((n) => n !== npc);
      this.crowd.write(npc.slot, this.proxy, false);
      this.bangs[npc.slot].visible = false;
      if (this.cb.onTalk) this.cb.onTalk(npc.def, p.x, p.z);
      return true;
    }
    return false;
  }

  nearNpc() {
    const p = this.player.pos;
    return this.npcs.find((n) => Math.hypot(n.x - p.x, n.z - p.z) < TALK_RADIUS) || null;
  }

  nearChop() {
    const p = this.player.pos;
    return CHOPS.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < CHOP_RADIUS) || null;
  }

  nearestChop() {
    const p = this.player.pos;
    let best = null;
    let bd = Infinity;
    CHOPS.forEach((c) => {
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bd) { bd = d; best = c; }
    });
    return best ? { ...best, dist: bd } : null;
  }

  // Aktionshinweis für das HUD: { action, text, anchor }; ohne anchor über der eigenen Figur
  hint() {
    if (this.world.mode !== 'street') return null;
    const room = this.world.hideout && this.world.hideout.hint();
    if (room) return room;
    if (this.player.inVehicle && this.player.stolen && this.nearChop()) return { action: 'interact', text: t('Fahrzeug beim Hehler verkaufen') };
    const step = this.world.missions.stepHint() || (this.storyHint && this.storyHint());
    if (step) return step;
    const mate = this.mates && !(this.world.hideout && this.world.hideout.active) && this.mates.hint();
    if (mate) return mate;
    const egg = this.eggs && this.eggs.hint();
    if (egg) return egg;
    // Im Raum zählt nichts, was draußen vor der Tür steht
    if (this.world.hideout && this.world.hideout.active) return null;
    const scene = this.scenes && this.scenes.hint();
    if (scene) return scene;
    const spy = this.scout && this.scout.hint();
    if (spy) return spy;
    const fair = this.fairs && this.fairs.hint();
    if (fair) return fair;
    const n = this.nearNpc();
    if (n && !this.player.inVehicle) return { action: 'interact', text: t('{name} ansprechen', { name: n.def.name }), anchor: { x: n.x, y: 4.4, z: n.z } };
    return (this.secrets && this.secrets.hint()) || this.world.missions.vehicleHint();
  }

  markers() {
    const out = this.npcs.map((n) => ({ x: n.x, z: n.z, kind: 'npc', label: n.def.name }));
    if (this.world.hideout) this.world.hideout.doors.forEach((d) => out.push({ x: d.x, z: d.z, kind: 'door', label: '' }));
    if (this.mates) out.push(...this.mates.markers());
    if (this.eggs) out.push(...this.eggs.markers());
    if (this.scenes) out.push(...this.scenes.markers());
    if (this.fairs) out.push(...this.fairs.markers());
    if (this.scout) out.push(...this.scout.markers());
    CHOPS.forEach((c) => out.push({ x: c.x, z: c.z, kind: 'chop', label: c.name }));
    return out;
  }

  update(dt, t) {
    if (this.secrets) this.secrets.update(dt);
    if (this.places && this.world.mode === 'street') this.places.update(dt);
    if (this.eggs) this.eggs.update(dt, t);
    if (this.signs) this.signs.update(dt);
    if (this.scenes) this.scenes.update(dt, t);
    if (this.fairs) this.fairs.update(dt, t);
    if (this.scout) this.scout.update(dt, t);
    const street = this.world.mode === 'street';
    this.root.visible = street;
    if (!street) return;
    const p = this.player.pos;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 18 + Math.random() * 20;
      if (this.npcs.length < MAX_NPCS && !(this.cb.busy && this.cb.busy())) this._spawn();
    }
    this.npcs = this.npcs.filter((n) => {
      n.life -= dt;
      const far = Math.hypot(n.x - p.x, n.z - p.z) > 400;
      if (n.life <= 0 || far) {
        this.crowd.write(n.slot, this.proxy, false);
        this.bangs[n.slot].visible = false;
        return false;
      }
      return true;
    });
    this.npcs.forEach((n) => {
      const d = Math.hypot(p.x - n.x, p.z - n.z);
      if (d < 12) n.heading = Math.atan2(p.x - n.x, p.z - n.z);
      this.proxy.position.set(n.x, 0.28, n.z);
      this.proxy.rotation.set(0, n.heading, 0);
      this.crowd.setAnim(n.slot, n.slot, 0, 0);
      this.crowd.write(n.slot, this.proxy, true);
      const b = this.bangs[n.slot];
      b.visible = true;
      b.position.set(n.x, 2.4 + Math.sin(t * 3 + n.slot) * 0.15, n.z);
      b.rotation.y = t * 1.5;
    });
    this.crowd.commit(t);
    this.chopMarkers.forEach((m) => {
      const d = Math.hypot(m.def.x - p.x, m.def.z - p.z);
      m.g.visible = d < 500;
      if (m.g.visible && !m.snapped && this.world.tiles.isLoadedAt(m.def.x, m.def.z)) {
        const r = this.world.tiles.nearestRoadPoint(m.def.x, m.def.z, 8);
        if (r) { m.def.x = r.x; m.def.z = r.z; m.g.position.set(r.x, 0, r.z); }
        m.snapped = true;
      }
    });
  }
}
