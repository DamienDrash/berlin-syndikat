import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Spielen nur mit der Maus: Rechtsklick geht oder fährt zum Punkt, doppelt schnell. Im Wagen steigt ein Rechtsklick
// auf den eigenen Wagen aus. Jede Taste, jeder Stick und jeder neue Klick übernimmt sofort.
// ---------------------------------------------------------------------------
const CELL = 1, MAX_CELLS = 6000;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// Weg um Hindernisse auf einem Raster. Ist das Ziel verbaut, endet er am nächsten freien Fleck.
export function route(free, from, to, cell = CELL) {
  const K = (i, j) => `${i},${j}`, gi = Math.round((to.x - from.x) / cell), gj = Math.round((to.z - from.z) / cell);
  const h = (i, j) => Math.hypot(gi - i, gj - j);
  const heap = [[h(0, 0), 0, 0]], cost = new Map([[K(0, 0), 0]]), prev = new Map(), done = new Set();
  const less = (a, b) => heap[a][0] < heap[b][0], swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]]; };
  const push = (e) => { let i = heap.push(e) - 1; while (i && less(i, (i - 1) >> 1)) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { const l = 2 * i + 1; let m = i; if (l < heap.length && less(l, m)) m = l; if (l + 1 < heap.length && less(l + 1, m)) m = l + 1; if (m === i) break; swap(i, m); i = m; } }
    return top;
  };
  let best = [0, 0], bd = h(0, 0);
  while (heap.length && done.size < MAX_CELLS) {
    const [, i, j] = pop(), k = K(i, j);
    if (done.has(k)) continue;
    done.add(k);
    const d = h(i, j);
    if (d < bd) { bd = d; best = [i, j]; if (!d) break; }
    for (const [a, b] of DIRS) {
      const ni = i + a, nj = j + b, nk = K(ni, nj), X = (u) => from.x + u * cell, Z = (v) => from.z + v * cell;
      if (done.has(nk) || !free(X(ni), Z(nj)) || (a && b && (!free(X(ni), Z(j)) || !free(X(i), Z(nj))))) continue;
      const c = cost.get(k) + Math.hypot(a, b);
      if (c < (cost.get(nk) ?? Infinity)) { cost.set(nk, c); prev.set(nk, [i, j]); push([c + h(ni, nj), ni, nj]); }
    }
  }
  const cells = [];
  for (let c = best; c; c = prev.get(K(...c))) cells.unshift(c);
  // Nur die Ecken behalten
  return cells.filter((c, i) => i && (i === cells.length - 1 || c[0] - cells[i - 1][0] !== cells[i + 1][0] - c[0] || c[1] - cells[i - 1][1] !== cells[i + 1][1] - c[1])).map(([i, j]) => ({ x: from.x + i * cell, z: from.z + j * cell }));
}

// Freie Strecke vor dem Wagen: Abstand zum nächsten Hindernis im Fahrschlauch
export function gapAhead(list, pos, heading, width = 1.9, reach = 26) {
  const s = Math.sin(heading), c = Math.cos(heading);
  return list.reduce((m, q) => {
    const dx = q.x - pos.x, dz = q.z - pos.z, f = dx * s + dz * c;
    return f > 1 && f < m && Math.abs(dx * c - dz * s) < width ? f : m;
  }, reach);
}

// Schleicht vorn jemand her, daran vorbei: kleinster Ausschlag, bei dem deutlich mehr Platz ist, links zuerst
export function dodge(list, pos, heading, gap, free) {
  for (const turn of [0.22, -0.22, 0.4, -0.4, 0.6, -0.6]) {
    const h = heading + turn, s = Math.sin(h), c = Math.cos(h);
    if (gapAhead(list, pos, h) < Math.min(26, gap + 8)) continue;
    if ([4, 8, 12].every((d) => free(pos.x + s * d, pos.z + c * d))) return turn;
  }
  return 0;
}

export class MouseGo {
  constructor(world) {
    Object.assign(this, { world, path: null, last: 0 });
    const ring = (r) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.62, r, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f6c945', depthTest: false, transparent: true })); m.renderOrder = 5; m.visible = false; return m; };
    this.mark = ring(0.75); this.mark.position.y = 0.32;
    this.roomMark = ring(0.4); this.roomMark.position.y = 0.05;
  }

  stop() { this.path = null; this.mark.visible = false; this.roomMark.visible = false; }

  // p: Punkt auf dem Boden der Straße oder des Raums
  click(p) {
    const w = this.world, h = w.hideout, room = h.active, pl = w.player, at = room ? h.pos : pl.pos, now = performance.now();
    const car = Boolean(!room && pl.inVehicle);
    if (car && Math.hypot(p.x - at.x, p.z - at.z) < 2.6) { this.stop(); w.doActions('vehicle'); return; }
    this.fast = now - this.last < 380; this.last = now;
    const going = Boolean(this.path);
    const free = room ? (x, z) => h._free(x, z) : (x, z) => w._canStandAt(x, z);
    this.path = route(free, at, p, room ? 0.25 : CELL);
    this.room = room ? h.room : null; this.held ||= 0;
    // Steckt der Wagen fest, läuft das Rangieren weiter, auch wenn man ungeduldig nachklickt
    if (!(car && this.car && going && Math.hypot(at.x - this.was.x, at.z - this.was.z) < 0.6)) { this.stuck = 0; this.back = 0; this.was = { x: at.x, z: at.z }; }
    this.car = car;
    if (!this.path.length) { this.stop(); return; }
    const end = this.path[this.path.length - 1], m = room ? this.roomMark : this.mark;
    const scene = room ? h.room.scene : w.scene;
    if (m.parent !== scene) scene.add(m);
    m.position.x = end.x; m.position.z = end.z; m.visible = true;
  }

  get running() { return Boolean(this.path && this.fast && !this.car); }

  // Schreibt in dieselben Werte wie ein Stick; eigene Eingaben gehen vor
  _around() {
    const { traffic: t, player: pl } = this.world, near = (m) => m && m.visible && Math.abs(m.position.x - pl.pos.x) < 30 && Math.abs(m.position.z - pl.pos.z) < 30, at = (o) => o.mesh.position;
    return [...t.vehicles.filter((v) => v.line && near(v.mesh)), ...t.pedestrians.filter((v) => v.line && !v.dead && near(v.mesh))].map(at);
  }

  _gap() { const pl = this.world.player; return gapAhead(this._around(), pl.pos, pl.heading); }

  steer(dt, a, keys) {
    if (!this.path) return;
    const w = this.world, h = w.hideout, pl = w.player, room = h.active;
    if (['up', 'down', 'left', 'right'].some((k) => keys.has(k)) || a.x || a.y || a.gas || a.brake || w.mode !== 'street' || (room ? h.room : null) !== this.room || Boolean(!room && pl.inVehicle) !== this.car) { this.stop(); return; }
    if (!dt) return;
    const pos = room ? h.pos : pl.pos, goal = this.path[0], dx = goal.x - pos.x, dz = goal.z - pos.z, d = Math.hypot(dx, dz), lastOne = this.path.length === 1;
    if (d < (this.car ? (lastOne ? 4 : 6) : room ? 0.18 : lastOne ? 0.35 : 0.7)) { this.path.shift(); if (!this.path.length) { this.stop(); if (this.car) { a.brake = pl.fwdSpeed > 0.5 ? 1 : 0; } } return; }
    // Kommt man nicht voran, aufgeben statt gegen die Wand laufen
    this.stuck += dt;
    if (Math.hypot(pos.x - this.was.x, pos.z - this.was.z) > 0.6) { this.was = { x: pos.x, z: pos.z }; this.stuck = 0; } else if (this.stuck > (this.car ? 4 : 1.2)) { this.stop(); return; }
    if (this.car) {
      const want = Math.atan2(dx, dz), diff = Math.atan2(Math.sin(want - pl.heading), Math.cos(want - pl.heading));
      if (this.back > 0) this.back -= dt; else if (this.stuck > 1.5) { this.back = 1.2; this.stuck = 1.5 - 1e-3; }
      const rev = this.back > 0, left = d + (lastOne ? 0 : 12), top = Math.min(this.fast ? 22 : 11, Math.sqrt(left * 7)) * (Math.abs(diff) > 0.8 ? 0.4 : 1);
      // Einfacher Klick fährt vorausschauend und hält vor Wagen und Leuten; Doppelklick nimmt keine Rücksicht
      const list = this.fast || rev ? [] : this._around(), gap = this.fast || rev ? Infinity : gapAhead(list, pos, pl.heading);
      const turn = gap < 14 && Math.abs(diff) < 0.6 ? dodge(list, pos, pl.heading, gap, (x, z) => w._canStandAt(x, z)) : 0;
      const max = Math.min(top, Math.max(turn && gap > 3.2 ? 3 : 0, Math.sqrt(Math.max(0, gap - 4.5) * 7)));
      if (gap < 7 && (this.held += dt) < 4) this.stuck = 0; else if (gap >= 7) this.held = 0;
      a.x = Math.max(-1, Math.min(1, -(turn || diff) * 2.2)) * (rev ? -1 : 1);
      if (rev) a.brake = 0.7; else if (pl.fwdSpeed < max) a.gas = Math.abs(diff) > 0.8 ? 0.5 : 1; else if (pl.fwdSpeed > max + (gap < 26 ? 0.3 : 1.5)) a.brake = gap < 26 ? 1 : 0.6;
      return;
    }
    const yaw = room ? h.yaw : w.camYaw, s = Math.sin(yaw), c = Math.cos(yaw), wx = dx / d, wz = dz / d;
    a.x = c * wx - s * wz;
    a.y = s * wx + c * wz;
  }
}
