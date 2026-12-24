import * as THREE from 'three';
import { Crowd } from '../models.js';
import { CAST } from '../../data/story/cast.js';
import { W, D, DOOR_Z } from '../iso/rooms/shell.js';
import { sfx } from '../sound.js';
import { t } from '../../i18n/index.js';

// ---------------------------------------------------------------------------
// Einbruch in einem Innenraum: Wachen mit Sichtkegel, Kameras, Handgriffe, Ausgang.
// Räume liefern b.heist = { start, exit, guards, cams, tasks, open } (siehe iso/rooms/coups.js).
// Drei Spielweisen: leise (nicht sehen lassen), getarnt (in offenen Bereichen unauffällig), laut (Zeit und Fäuste).
// Wird der Verdacht voll, kippt jede Spielweise in den Alarm. Die Rechnung läuft ohne Zeichnung (view = null), damit Tests sie prüfen.
// ---------------------------------------------------------------------------
const SEE = 7.2, HALF = 0.62, CAM_SEE = 6.4, CAM_HALF = 0.4, RAYS = 14, MAX = 7;
const POLICE = 55;                   // Sekunden vom Alarm bis zur Streife
const hyp = Math.hypot;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Heist {
  // opts: { plans: [RoomBuild…], way, fx, tier, partner, known: [..], onDone(result), say(who, text), health(), hurt(n), twist(part, done), paused() }
  constructor(opts) {
    Object.assign(this, { idx: -1, susp: 0, alarm: opts.way === 'laut', police: opts.way === 'laut' ? POLICE + 25 : null, dark: 0, extra: 1, tasksDone: 0, keysDone: 0, twisted: false, over: false, time: 0, cd: 0, guardCd: 0, seen: false, wasAlarm: false, work: null, ...opts });
    this.next();
  }

  get plan() { return this.plans[this.idx]; }
  get room() { return this.plan.heist; }
  get last() { return this.idx === this.plans.length - 1; }

  next() {
    this.idx += 1;
    if (this.idx) this.heal?.(30);                 // im Treppenhaus kurz durchatmen
    const h = this.room, less = this.fx.guards || 0;
    const n = Math.max(1, Math.min(h.guards.length, h.guards.length - less));
    this.guards = h.guards.slice(0, n).map((g) => this._guard(g));
    this.cams = this.fx.cams ? [] : h.cams.map((c) => ({ ...c, h: c.a }));
    this.tasks = h.tasks.map((q) => ({ ...q, done: false, t: 0 }));
    this.pos = { x: h.start[0], z: h.start[1] };
    this.buddy = { x: h.start[0] - 0.7, z: h.start[1] + 0.9, h: 0, cd: 0 };
    this.work = null;
    if (!this.alarm) this.susp *= 0.4;
    else if (this.idx && this.police !== null) this.police = Math.min(POLICE + 25, this.police + 20);   // die Streife muss erst nach unten finden
    if (this.twist && !this.twisted && this.twistRoom === h.id) { this.twisted = true; this.twist(); }
  }

  _guard(g) { return { path: g.path, i: 0, x: g.path[0][0], z: g.path[0][1], h: g.h ?? 0, wait: 0.5, stay: g.stay ?? 1.6, look: g.look || 'wachmann', hp: 55 + this.tier * 12, down: false, found: false, mind: null, cd: 1, moving: false }; }

  free(x, z, r = 0.4) {
    if (x < -W / 2 + r || x > W / 2 - r || z < -D / 2 + r || z > D / 2 - r) return false;
    return !this.plan.solids.some((s) => x > s[0] - r && x < s[2] + r && z > s[1] - r && z < s[3] + r);
  }
  // Entfernung bis zum nächsten Hindernis in Richtung a. Möbel mit s[4] = true sind so niedrig, dass man darüber hinwegsieht
  ray(x, z, a, max) {
    const dx = Math.sin(a), dz = Math.cos(a);
    let best = max;
    const wall = (p, d, lo, hi) => { if (d > 1e-6) best = Math.min(best, (hi - p) / d); else if (d < -1e-6) best = Math.min(best, (lo - p) / d); };
    wall(x, dx, -W / 2, W / 2); wall(z, dz, -D / 2, D / 2);
    for (const s of this.plan.solids) {
      if (s[4]) continue;
      let t0 = 0, t1 = best;
      for (const [p, d, lo, hi] of [[x, dx, s[0], s[2]], [z, dz, s[1], s[3]]]) {
        if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) t1 = -1; continue; }
        const a0 = (lo - p) / d, a1 = (hi - p) / d;
        t0 = Math.max(t0, Math.min(a0, a1)); t1 = Math.min(t1, Math.max(a0, a1));
      }
      if (t1 > t0 && t0 > 0.05) best = Math.min(best, t0);
    }
    return Math.max(0, best);
  }
  sees(o, range, half, p = this.pos) {
    const dx = p.x - o.x, dz = p.z - o.z, d = hyp(dx, dz), a = Math.atan2(dx, dz);
    if (d > range || Math.abs(wrap(a - o.h)) > half) return 0;
    return this.ray(o.x, o.z, a, range) >= d - 0.35 ? 1 - (d / range) * 0.55 : 0;
  }

  // Bereiche, in denen man getarnt nicht auffällt
  inOpen() { return this.way === 'getarnt' && (this.room.open || []).some((r) => this.pos.x > r[0] && this.pos.x < r[2] && this.pos.z > r[1] && this.pos.z < r[3]); }

  // ----- Bild für Bild -----------------------------------------------------------------
  // move: { moving, sprint }; die Position setzt der Aufrufer (hideout)
  update(dt, move = {}) {
    if (this.over || !dt) return;
    this.time += dt;
    this.cd = Math.max(0, this.cd - dt);
    this.guardCd = Math.max(0, this.guardCd - dt);   // nie schlagen zwei im selben Moment zu
    this.dark = Math.max(0, this.dark - dt);
    const range = SEE * (this.dark ? 0.55 : 1), camHalf = CAM_HALF * (this.known?.includes('kameras') ? 0.65 : 1);
    let heat = 0;
    this.guards.forEach((g) => { heat = Math.max(heat, this._think(g, dt, range, move)); });
    if (!this.dark) this.cams.forEach((c) => { c.h = c.a + Math.sin(this.time * c.speed + c.x) * c.sweep; heat = Math.max(heat, this.sees(c, CAM_SEE, camHalf) * 0.8); });
    this.seen = heat > 0;
    if (!this.alarm) {
      if (heat > 0) this.susp += dt * heat * (this.inOpen() && !this.work ? 0.0 : this.way === 'getarnt' ? 0.5 : 0.95) * (this.work ? 1.35 : 1) * (1 - this.fx.calm);
      else this.susp = Math.max(0, this.susp - dt * 0.09);
      if (this.susp >= 1) this.raise();
    } else if (this.police !== null) {
      this.police -= dt;
      if (this.police <= 0) { this._end({ caught: true }); return; }
    }
    this._work(dt, move);
    this._buddy(dt);
  }

  raise() {
    if (this.alarm) return;
    this.alarm = this.wasAlarm = true;
    this.susp = 1;
    this.police = POLICE;
    sfx.alert();
    this.say?.('partner', pick(ALARM));
  }

  _think(g, dt, range, move) {
    if (g.down) return 0;
    g.cd -= dt;
    g.moving = false;
    const p = this.pos, d = hyp(p.x - g.x, p.z - g.z);
    if (this.alarm) {
      // Alarm: hinterher und zupacken
      if (d > 1.25) this._step(g, p.x, p.z, 3.3 * dt);
      g.h = Math.atan2(p.x - g.x, p.z - g.z);
      if (d < 1.5 && g.cd <= 0 && this.guardCd <= 0) { g.cd = 1.15; this.guardCd = 0.5; sfx.hit(); this.hurt?.(5 + this.tier); if (this.health && this.health() <= 0) this._end({ down: true }); }
      return 0;
    }
    const vis = this.sees(g, range, HALF);
    // Rennen hört man durch den Raum
    if (move.moving && move.sprint && d < 5.5 * (1 - this.fx.calm) && !this.inOpen()) g.mind = { x: p.x, z: p.z, t: 4.5 };
    if (vis > 0 && !this.inOpen()) g.mind = { x: p.x, z: p.z, t: 3 };
    // liegende Kollegen fallen auf
    this.guards.forEach((o) => { if (o.down && !o.found && this.sees(g, range, HALF, o) > 0) { o.found = true; this.susp = Math.min(1, this.susp + 0.55); this.say?.(g, t('He! Aufwachen!')); } });
    if (g.mind) {
      g.mind.t -= dt;
      const far = hyp(g.mind.x - g.x, g.mind.z - g.z);
      if (far > 1.6 && vis === 0) this._step(g, g.mind.x, g.mind.z, 1.9 * dt);
      else { const a = Math.atan2(g.mind.x - g.x, g.mind.z - g.z); g.h += wrap(a - g.h) * Math.min(1, dt * 5); }
      if (g.mind.t <= 0) g.mind = null;
      return Math.max(vis, d < 1.2 && !this.inOpen() ? 0.7 : 0);
    }
    if (g.path.length > 1) {
      if (g.wait > 0) { g.wait -= dt; g.h += Math.sin(this.time * 1.6 + g.x) * dt * 0.7; }
      else {
        const q = g.path[g.i];
        if (hyp(q[0] - g.x, q[1] - g.z) < 0.15) { g.i = (g.i + 1) % g.path.length; g.wait = g.stay; }
        else this._step(g, q[0], q[1], 1.55 * dt, true);
      }
    } else g.h += Math.cos(this.time * 0.7 + g.x) * dt * 0.75;
    return Math.max(vis, d < 1.1 && !this.inOpen() ? 0.7 : 0);
  }

  _step(g, x, z, len, straight = false) {
    const d = hyp(x - g.x, z - g.z);
    if (d < 1e-3) return;
    const base = Math.atan2(x - g.x, z - g.z), l = Math.min(len, d);
    // um Möbel herum: Richtung in Stufen ausweichen
    for (const off of straight ? [0] : [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) {
      const a = base + off, nx = g.x + Math.sin(a) * l, nz = g.z + Math.cos(a) * l;
      if (!straight && !this.free(nx, nz, 0.34)) continue;
      g.x = nx; g.z = nz; g.moving = true;
      g.h += wrap(a - g.h) * Math.min(1, len * 5);
      return;
    }
  }

  // ----- Handgriffe -----------------------------------------------------------------------
  _near(list, r) { let best = null, bd = r; list.forEach((q) => { const d = hyp(q.x - this.pos.x, q.z - this.pos.z); if (d < bd) { bd = d; best = q; } }); return best; }
  target() {
    const g = this._near(this.guards.filter((x) => !x.down), 1.9);
    if (g) {
      if (this.alarm) return { kind: 'hit', g };
      const behind = Math.abs(wrap(Math.atan2(this.pos.x - g.x, this.pos.z - g.z) - g.h)) > 1.75;
      if (behind && this.way !== 'getarnt') return { kind: 'quiet', g };
    }
    const q = this._near(this.tasks.filter((x) => !x.done), 1.7);
    if (q) return { kind: 'task', q };
    const e = this.room.exit;
    if (hyp(e[0] - this.pos.x, e[1] - this.pos.z) < 2) return { kind: 'exit', ok: this.ready() };
    const s = this.room.start;
    if (this.alarm && this.tasksDone && hyp(s[0] - this.pos.x, s[1] - this.pos.z) < 1.6) return { kind: 'bail' };
    return null;
  }
  ready() { return this.tasks.every((q) => q.done || !q.key); }

  hintText() {
    if (this.work) return null;
    const o = this.target();
    if (!o) return null;
    if (o.kind === 'hit') return t('Zuschlagen');
    if (o.kind === 'quiet') return t('Leise schlafen legen');
    if (o.kind === 'task') return t(o.q.name);
    if (o.kind === 'bail') return t('Mit dem abhauen, was ihr habt');
    return o.ok ? (this.last ? t('Raus hier') : t('Weiter')) : t('Hier geht es weiter, aber erst die Arbeit');
  }

  interact() {
    if (this.over) return;
    if (this.work) { this.work = null; return; }
    const o = this.target();
    if (!o) return;
    if (o.kind === 'hit') {
      if (this.cd > 0) return;
      this.cd = 0.42;
      this._hit(o.g, 30 * (this.strength || 1));
    } else if (o.kind === 'quiet') { this._down(o.g); this.cd = 0.4; sfx.click(); }
    else if (o.kind === 'task') { this.work = o.q; sfx.click(); }
    else if (o.kind === 'bail') this._end({});
    else if (o.ok) { if (this.last) this._end({}); else this.onRoom ? this.onRoom(() => this.next()) : this.next(); }
    else sfx.error();
  }

  _hit(g, dmg) {
    // Treffer stoßen ein Stück zurück
    const a = Math.atan2(g.x - this.pos.x, g.z - this.pos.z), nx = g.x + Math.sin(a) * 0.35, nz = g.z + Math.cos(a) * 0.35;
    if (this.free(nx, nz, 0.34)) { g.x = nx; g.z = nz; }
    g.hp -= dmg; sfx.hit(); g.cd = Math.max(g.cd, 0.35); if (g.hp <= 0) this._down(g);
  }
  _down(g) { g.down = true; g.moving = false; g.mind = null; }

  _work(dt) {
    const q = this.work;
    if (!q) return;
    if (hyp(q.x - this.pos.x, q.z - this.pos.z) > 1.9) { this.work = null; return; }
    q.t += dt / (q.secs * this.fx.work * (this.alarm && this.way !== 'laut' ? 0.8 : 1));
    if (q.t < 1) return;
    q.done = true;
    this.work = null;
    this.tasksDone += 1;
    if (q.key) this.keysDone += 1;
    this.extra += q.loot || 0;
    if (q.dark) this.dark = 45;
    if (q.cams) this.cams = [];
    sfx.unlock();
    if (this.twist && !this.twisted && q.key && !this.twistRoom && this.keysDone >= (this.twistAt || 1)) { this.twisted = true; this.twist(); }
  }

  // Folgen einer Entscheidung unterwegs
  effect(kind) {
    if (kind === 'wache') { const s = this.room.exit; this.guards.push(this._guard({ path: [[s[0], s[1]], [this.pos.x > 0 ? -2 : 2, 1.2]], stay: 2.5 })); }
    if (kind === 'vorsicht') this.fx = { ...this.fx, calm: Math.max(-0.2, this.fx.calm - 0.15) };
    if (kind === 'ruhe') { this.fx = { ...this.fx, calm: Math.min(0.6, this.fx.calm + 0.25) }; if (this.police !== null) this.police += 15; }
    if (kind === 'gier') { this.extra += 0.25; this.fx = { ...this.fx, work: this.fx.work * 1.2 }; }
    if (kind === 'weniger') this.extra -= 0.15;
    if (kind === 'langsam') this.fx = { ...this.fx, work: this.fx.work * 1.35 };
  }

  // Die Begleitung bleibt in der Nähe und hilft im Handgemenge
  _buddy(dt) {
    const b = this.buddy, p = this.pos, d = hyp(p.x - b.x, p.z - b.z);
    b.moving = false;
    b.cd -= dt;
    const foe = this.alarm && this.guards.filter((g) => !g.down).sort((u, v) => hyp(u.x - b.x, u.z - b.z) - hyp(v.x - b.x, v.z - b.z))[0];
    if (foe && hyp(foe.x - p.x, foe.z - p.z) < 3) {
      if (hyp(foe.x - b.x, foe.z - b.z) > 1.3) this._step(b, foe.x, foe.z, 3.6 * dt);
      else if (b.cd <= 0) { b.cd = 1.1; this._hit(foe, 10 + this.fx.fight * 9); }
    } else if (d > 1.5) this._step(b, p.x, p.z, Math.min(5.5, 2 + d) * dt);
    else b.h = this.work ? Math.atan2(b.x - p.x, b.z - p.z) : b.h;
  }

  _end(r) {
    if (this.over) return;
    this.over = true;
    this.onDone?.({ part: Math.max(0.2, this.extra), alarm: this.wasAlarm, caught: false, down: false, ...r, any: this.tasksDone > 0 });
  }

  hud() {
    const keys = this.tasks.filter((q) => q.key), left = keys.filter((q) => !q.done).length;
    const floor = this.plans.length > 1 ? `${t(this.plan.heist.name)} · ` : '';
    if (this.work) return { text: `${floor}${t(this.work.name)}`, progress: Math.min(1, this.work.t), label: t('Fortschritt') };
    if (this.alarm) return { text: `${floor}${t('Alarm! Die Polizei ist in {n} Sekunden da.', { n: Math.max(0, Math.ceil(this.police)) })}`, progress: Math.max(0, this.police / (POLICE + 25)), label: t('Zeit') };
    const text = this.seen && !this.inOpen() ? t('Man sieht dich! Aus dem Blickfeld.') : left ? t('{text} – noch {n} Handgriffe', { text: this.text, n: left }) : this.last ? t('Zum Ausgang') : t('Weiter zum nächsten Raum');
    return { text: floor + text, progress: Math.min(1, this.susp), label: t('Verdacht') };
  }
}

const pick = (l) => l[Math.floor(Math.random() * l.length)];
const ALARM = [['Mist. Jetzt aber schnell.', 'Damn. Quickly now.'], ['Plan B. Haben wir einen Plan B?', 'Plan B. Do we have a plan B?'], ['Das war’s mit leise.', 'So much for quiet.']];

// --- Darstellung: Wachen, Sichtkegel, Kameras, Markierungen ---------------------------------
export class HeistView {
  constructor() { this.root = new THREE.Group(); this.proxy = new THREE.Object3D(); }

  attach(scene, heist) {
    this.detach();
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.crowd = new Crowd(this.root, MAX + 1);
    this.crowd.scaleVar.fill(1);
    this.crowd.setLook(0, CAST[heist.partner].look);
    this.cones = Array.from({ length: MAX + 4 }, () => {
      const g = new THREE.BufferGeometry(), idx = [];
      for (let i = 0; i < RAYS; i++) idx.push(0, i + 1, i + 2);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f2bd48', transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = 3;
      this.root.add(m);
      return m;
    });
    const ring = new THREE.RingGeometry(0.62, 0.82, 16); ring.rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#f2bd48' })); m.visible = false; this.root.add(m); return m; });
    // Laufwege der Wachen, wenn man sie ausgespäht hat
    this.dots = [];
    if (heist.known?.includes('wachen')) {
      const geo = new THREE.BoxGeometry(0.16, 0.03, 0.16), mat = new THREE.MeshBasicMaterial({ color: '#984231' });
      heist.guards.forEach((g) => g.path.forEach((p, i) => {
        const q = g.path[(i + 1) % g.path.length], n = Math.floor(hyp(q[0] - p[0], q[1] - p[1]) / 0.6);
        for (let k = 0; k < n; k++) { const m = new THREE.Mesh(geo, mat); m.position.set(p[0] + (q[0] - p[0]) * k / n, 0.08, p[1] + (q[1] - p[1]) * k / n); this.root.add(m); }
      }));
    }
    this.camMesh = heist.cams.map((c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.55), new THREE.MeshBasicMaterial({ color: '#c0b29d' })); m.position.set(c.x, 3.7, c.z); this.root.add(m); return m; });
    this.looks = [];
  }
  detach() { if (this.scene) { this.scene.remove(this.root); this.root.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); this.scene = null; } }

  _cone(m, h, o, range, half, color) {
    const a = m.geometry.attributes.position;
    a.setXYZ(0, o.x, 0.1, o.z);
    for (let i = 0; i <= RAYS; i++) { const w = o.h - half + (i / RAYS) * half * 2, d = h.ray(o.x, o.z, w, range); a.setXYZ(i + 1, o.x + Math.sin(w) * d, 0.1, o.z + Math.cos(w) * d); }
    a.needsUpdate = true;
    m.material.color.set(color);
    m.visible = true;
  }

  update(h, time) {
    if (!this.scene) return;
    const p = this.proxy, c = this.crowd;
    const put = (i, o, down) => {
      p.position.set(o.x, down ? 0.35 : 0, o.z);
      p.rotation.set(down ? -Math.PI / 2 : 0, o.h, 0, 'YXZ');
      c.setAnim(i, i * 1.3, o.moving ? 0.85 : 0, 0);
      c.write(i, p, true);
    };
    put(0, h.buddy, false);
    this.cones.forEach((m) => { m.visible = false; });
    let k = 0;
    h.guards.slice(0, MAX).forEach((g, i) => {
      if (this.looks[i] !== g.look) { this.looks[i] = g.look; c.setLook(i + 1, CAST[g.look].look); }
      put(i + 1, g, g.down);
      if (!g.down && !h.alarm) this._cone(this.cones[k++], h, g, SEE * (h.dark ? 0.55 : 1), HALF, g.mind ? '#e0523a' : h.way === 'getarnt' && h.inOpen() ? '#8d9f4b' : '#f2bd48');
    });
    for (let i = h.guards.length; i < MAX; i++) { p.position.set(0, -50, 0); c.write(i + 1, p, false); }
    const half = CAM_HALF * (h.known?.includes('kameras') ? 0.65 : 1);
    this.camMesh.forEach((m, i) => { const q = h.cams[i]; m.visible = Boolean(q); if (q) { m.rotation.y = q.h; if (!h.dark && !h.alarm) this._cone(this.cones[MAX + (i % 4)], h, q, CAM_SEE, half, '#6a9ac0'); } });
    c.commit(time);
    const spots = h.tasks.filter((q) => !q.done).map((q) => ({ x: q.x, z: q.z, c: q.key ? '#f2bd48' : '#94bda8' }));
    if (h.ready()) spots.push({ x: h.room.exit[0], z: h.room.exit[1], c: '#8d9f4b' });
    this.rings.forEach((m, i) => { const s = spots[i]; m.visible = Boolean(s); if (s) { m.position.set(s.x, 0.12, s.z); m.material.color.set(s.c); m.scale.setScalar(1 + Math.sin(time * 4 + i) * 0.07); } });
  }
}

export { DOOR_Z };
