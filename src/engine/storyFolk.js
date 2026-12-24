import * as THREE from 'three';
import { Crowd } from './models.js';
import { CAST } from '../data/story/cast.js';
import { besideRoad } from './storySteps.js';
import { settings } from './settings.js';

// ---------------------------------------------------------------------------
// Bekannte Gesichter in der Welt: Kontakte stehen nach Uhrzeit an ihrem Ort und sagen kurze Sätze.
// Daten: src/data/story/folk.js (nachgeladen über attach()).
// ---------------------------------------------------------------------------
const MAX = 6;
const SEE = 150;           // ab dieser Entfernung steht die Figur da
const TALK = 3.2;

export class StoryFolk {
  // cb: { book, clockDay(), hour(), say(at, text), storyFor(folk) → Geschichte mit offenem Kapitel, waitsAt(folk) → Ort, an dem sie beginnt, start(arcId), met(folk) }
  constructor(world) {
    this.world = world;
    this.cb = null;
    this.folk = [];
    this.near = [];
    this.root = new THREE.Group();
    world.scene.add(this.root);
    this.crowd = new Crowd(this.root, MAX);
    this.crowd.scaleVar.fill(1);
    this.proxy = new THREE.Object3D();
    this.t = 0;
    const mat = new THREE.MeshBasicMaterial({ color: '#ffd166' });
    const geo = new THREE.OctahedronGeometry(0.3);
    this.marks = Array.from({ length: MAX }, () => { const m = new THREE.Mesh(geo, mat); m.visible = false; this.root.add(m); return m; });
  }

  attach(folk, cb) { this.folk = folk; this.cb = cb; }

  // Wo ist die Person gerade? null = nicht unterwegs
  spotOf(f) {
    const b = this.cb.book;
    // Wer etwas von dir will, wartet dort, wo die Geschichte beginnt
    const wait = this.cb.waitsAt(f);
    if (wait) { if (!f._wait || f._wait.at !== wait) f._wait = { at: wait }; return f._wait; }
    if (f.if && !b.test(f.if)) return null;
    return f.spots.find((s) => b.test({ hours: s.hours }) && (!s.if || b.test(s.if))) || null;
  }

  _scan() {
    const p = this.world.player.pos, busy = this.world.missions.active;
    const want = [];
    this.folk.forEach((f) => {
      // während eines Auftrags mit dieser Figur steht sie dort, nicht hier
      if (busy && busy.job.steps.some((s) => s.who === f.who)) return;
      const s = this.spotOf(f);
      if (!s) return;
      const q = this.cb.book.place(s.at);
      const d = q ? Math.hypot(q.x - p.x, q.z - p.z) : Infinity;
      if (d < SEE) want.push({ f, s, q, d });
    });
    want.sort((a, b) => a.d - b.d).splice(MAX);
    this.near = this.near.filter((n) => {
      const keep = want.some((w) => w.f === n.f && w.s === n.s);
      if (!keep) this._hide(n.slot);
      return keep;
    });
    want.forEach((w) => {
      if (this.near.some((n) => n.f === w.f)) return;
      if (!this.world.tiles.isLoadedAt(w.q.x, w.q.z)) return;
      const road = this.world.tiles.meetingPoint(w.q.x, w.q.z) || w.q;
      const at = besideRoad(this.world, road.x, road.z, road.w);
      const slot = Array.from({ length: MAX }, (_, i) => i).find((i) => !this.near.some((n) => n.slot === i));
      if (slot === undefined) return;
      this.crowd.setLook(slot, CAST[w.f.who].look);
      this.near.push({ f: w.f, s: w.s, slot, x: at.x, z: at.z, rest: Math.atan2(road.x - at.x, road.z - at.z), heading: 0, greeted: false });
    });
  }

  _hide(slot) {
    this.crowd.write(slot, this.proxy, false);
    this.marks[slot].visible = false;
  }

  _close() {
    const pl = this.world.player;
    if (pl.inVehicle) return null;
    return this.near.find((n) => Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z) < TALK) || null;
  }

  hint() {
    const n = this.cb && !this.world.missions.active ? this._close() : null;
    return n ? { who: n.f.who, x: n.x, z: n.z } : null;
  }

  line(f) {
    const b = this.cb.book;
    const fit = f.lines.filter((l) => !l.if || b.test(l.if));
    // Sätze mit Bedingung passen zur Lage und kommen öfter dran
    if (!fit.length) return null;
    const pool = fit.flatMap((l) => (l.if ? [l, l] : [l]));
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick === f._last && fit.length > 1) pick = fit[(fit.indexOf(pick) + 1) % fit.length];
    f._last = pick;
    return pick ? pick.t : null;
  }

  interact() {
    if (!this.cb || this.world.missions.active) return false;
    const n = this._close();
    if (!n) return false;
    const arc = this.cb.storyFor(n.f);
    if (arc) { this.cb.start(arc); return true; }
    this.cb.met(n.f, n.s);
    if (n.f.resident && this.cb.resident(n)) return true;
    if (n.f.trader) { this.cb.trade?.(n.f.trader); return true; }
    const l = this.line(n.f);
    if (l) this.cb.say(n, l);
    return true;
  }

  update(dt, time, visible) {
    this.root.visible = visible;
    if (!visible || !this.cb) return;
    this.t -= dt;
    if (this.t <= 0) { this.t = 0.7; this._scan(); }
    if (!this.near.length) { if (this._dirty) { this.crowd.commit(time); this._dirty = false; } return; }
    this._dirty = true;
    const p = this.world.player.pos, calm = settings.values.reduceMotion;
    this.near.forEach((n) => {
      const d = Math.hypot(p.x - n.x, p.z - n.z);
      const want = d < 11 ? Math.atan2(p.x - n.x, p.z - n.z) + (n.avoid ? Math.PI : 0) : n.rest;   // wer einen meidet, dreht sich weg
      const dh = Math.atan2(Math.sin(want - n.heading), Math.cos(want - n.heading));
      n.heading += dh * Math.min(1, dt * 6);
      if (d < 7 && !n.greeted && !this.world.player.inVehicle && !this.world.missions.active) {
        n.greeted = true;
        const l = n.f.greet && n.f.greet.find((g) => !g.if || this.cb.book.test(g.if));
        if (n.f.resident) this.cb.greet(n); else if (l) this.cb.say(n, l.t);
      }
      this.proxy.position.set(n.x, 0.28, n.z);
      this.proxy.rotation.set(0, n.heading, 0);
      this.crowd.setAnim(n.slot, n.slot * 2.1, 0, 0);
      this.crowd.write(n.slot, this.proxy, true);
      const m = this.marks[n.slot];
      m.visible = !this.world.missions.active && Boolean(this.cb.storyFor(n.f));
      m.position.set(n.x, 3.3 + (calm ? 0 : Math.sin(time * 3) * 0.12), n.z);
      m.rotation.y = calm ? 0 : time * 1.5;
    });
    this.crowd.commit(time);
  }
}
