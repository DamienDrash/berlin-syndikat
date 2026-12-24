import * as THREE from 'three';
import { Crowd, makeVehicleGroup } from '../models.js';
import { MAX_MEMBERS } from './lobby.js';
import { t } from '../../i18n/index.js';

// ---------------------------------------------------------------------------
// Die Figuren der anderen auf der eigenen Straße: Person oder Fahrzeug, Namensschild, Aktionstaste.
// ---------------------------------------------------------------------------
const SEND = 0.12, REACH = 3.4, SEEN = 400;
const TYPES = /^[a-z_]{2,20}$/;

export class Presence {
  constructor(world, session) {
    Object.assign(this, { world, session, sendT: 0, cars: new Map(), tags: new Map(), slots: new Map(), proxy: new THREE.Object3D() });
    this.root = new THREE.Group();
    world.scene.add(this.root);
    this.crowd = new Crowd(this.root, MAX_MEMBERS);
    this.crowd.commit(0);
    this.el = document.createElement('div');
    this.el.id = 'mate-tags';
    (document.getElementById('game-root') || document.body).appendChild(this.el);
  }

  near() {
    if (!this.session.active || this.world.player.inVehicle) return null;
    const p = this.world.player.pos;
    return [...this.session.peers.values()].find((q) => !q.room && !q.car && Math.hypot(q.x - p.x, q.z - p.z) < REACH) || null;
  }
  mate(q) { return this.session.lobby.members[q.id]; }
  hint() { const q = this.near(); if (!q || (this.quiet && this.quiet(q))) return null; const m = this.mate(q); return m ? { action: 'interact', text: t('{name} ansprechen', { name: m.name }), anchor: { x: q.x, y: 4.9, z: q.z } } : null; }
  interact() { const q = this.near(); if (!q || !this.mate(q)) return false; if (this.onTalk) this.onTalk(this.mate(q), q); return true; }
  markers() { return this.session.active ? [...this.session.peers.values()].map((q) => ({ x: q.x, z: q.z, kind: 'mate', color: this.mate(q)?.color || '#ffffff', label: this.mate(q)?.name || '' })) : []; }

  clear() {
    this.cars.forEach((c) => this.root.remove(c.g)); this.cars.clear();
    this.tags.forEach((e) => e.remove()); this.tags.clear();
    this.slots.forEach((s) => this.crowd.write(s.i, this.proxy, false)); this.slots.clear();
    this.crowd.commit(0);
  }

  update(dt, now) {
    const S = this.session, w = this.world, pl = w.player;
    if (!S.active) { if (this.tags.size || this.slots.size) this.clear(); return; }
    S.pos = pl.pos;
    if ((this.sendT -= dt) <= 0) {
      this.sendT = SEND;
      const v = Math.hypot(pl.vel?.x || 0, pl.vel?.z || 0), run = w.missions.active;
      S.transport.send({ k: 'ort', id: S.me, x: pl.pos.x, z: pl.pos.z, h: pl.heading, v: Number.isFinite(v) ? v : 0, car: pl.inVehicle ? { type: pl.vehicleType, color: pl.vehicleColor || '#777777' } : null, room: Boolean(w.hideout.active), job: run?.job ? String(run.job.name || run.job.title || '') : null });
    }
    const street = w.mode === 'street', seen = new Set();
    this.root.visible = street && !w.hideout.active;
    S.peers.forEach((q) => {
      const m = this.mate(q);
      if (!m || S.now() - q.at > 5000) { S.peers.delete(q.id); return; }
      seen.add(q.id);
      // Zwischen zwei Meldungen gleiten
      const k = Math.min(1, dt * 9), px = q.x, pz = q.z;
      q.x += (q.tx - q.x) * k; q.z += (q.tz - q.z) * k;
      q.h += Math.atan2(Math.sin(q.th - q.h), Math.cos(q.th - q.h)) * k;
      q.sp = dt > 0 ? Math.hypot(q.x - px, q.z - pz) / dt : 0;
      // Stehen beide auf demselben Fleck (Startpunkt), erscheint die andere Person einen Schritt daneben
      const dx = q.x - pl.pos.x, dz = q.z - pl.pos.z;
      q.off = q.car || pl.inVehicle ? 0 : Math.max(0, 1.3 - Math.hypot(dx, dz));
      const show = !q.room && Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z) < SEEN;
      this._body(q, m, show, now);
      this._tag(q, m, show && street && !w.hideout.active);
    });
    [...this.slots.keys()].filter((id) => !seen.has(id)).forEach((id) => { this.crowd.write(this.slots.get(id).i, this.proxy, false); this.slots.delete(id); });
    [...this.cars.keys()].filter((id) => !seen.has(id)).forEach((id) => { this.root.remove(this.cars.get(id).g); this.cars.delete(id); });
    [...this.tags.keys()].filter((id) => !seen.has(id)).forEach((id) => { this.tags.get(id).remove(); this.tags.delete(id); });
    this.crowd.commit(now);
  }

  _body(q, m, show, now) {
    let s = this.slots.get(q.id);
    if (!s) { const used = [...this.slots.values()].map((x) => x.i); s = { i: [0, 1, 2, 3].find((i) => !used.includes(i)) ?? 0, look: '' }; this.slots.set(q.id, s); }
    const look = JSON.stringify(m.look);
    if (s.look !== look) { s.look = look; this.crowd.setLook(s.i, { skin: '#d0a070', hair: '#1a1410', top: '#3a659a', pants: '#1f2937', shoes: '#111111', ...m.look }); }
    const key = q.car && TYPES.test(q.car.type) ? `${q.car.type}|${q.car.color}` : null, c = this.cars.get(q.id);
    if (c && c.key !== key) { this.root.remove(c.g); this.cars.delete(q.id); }
    if (key && !this.cars.has(q.id)) {
      const g = makeVehicleGroup(q.car.type, /^#[0-9a-f]{6}$/i.test(q.car.color) ? q.car.color : '#777777');
      this.root.add(g); this.cars.set(q.id, { g, key });
    }
    const g = this.cars.get(q.id)?.g;
    if (g) { g.visible = show; g.position.set(q.x, 0, q.z); g.rotation.y = q.h; }
    this.proxy.position.set(q.x + q.off, 0.28, q.z);
    this.proxy.rotation.set(0, q.h, 0);
    this.crowd.setAnim(s.i, now * 9 + s.i, q.sp > 0.3 ? Math.min(1.3, 0.6 + q.sp * 0.08) : 0, 0);
    this.crowd.write(s.i, this.proxy, show && !g);
  }

  _tag(q, m, show) {
    let el = this.tags.get(q.id);
    if (!el) { el = document.createElement('div'); el.className = 'mate-tag'; this.el.appendChild(el); this.tags.set(q.id, el); }
    if (el.textContent !== m.name) el.textContent = m.name;
    el.style.borderColor = m.color;
    const p = show ? this.world.projectPoint(q.x + q.off, 3.2, q.z) : null;
    el.classList.toggle('hidden', !p);
    if (p) el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
  }
}
