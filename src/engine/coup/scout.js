import * as THREE from 'three';
import { besideRoad } from '../storySteps.js';
import { sfx } from '../sound.js';
import { t } from '../../i18n/index.js';

// Auskundschaften in der Stadt: rund um den Ort eines Coups liegen fünf Stellen, an denen es etwas zu sehen gibt.
// Hinschauen dauert einen Moment; wer dabei gesucht wird, sieht nichts. Funde stehen im CoupBook und auf der Pinnwand.
const SEE = 260, REACH = 3.2, LOOK = 2.6;
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Scout {
  // found(coup, mark), closed(coup, mark): Rückmeldungen an die Oberfläche
  constructor({ world, engine, found, closed }) {
    Object.assign(this, { world, engine, found, closed, book: engine.coups, spots: [], id: null, tick: 0, look: null });
    this.root = new THREE.Group();
    world.scene.add(this.root);
    const ring = new THREE.RingGeometry(0.9, 1.15, 18); ring.rotateX(-Math.PI / 2);
    const mark = new THREE.BoxGeometry(0.34, 0.34, 0.34);
    this.meshes = Array.from({ length: 5 }, () => {
      const g = new THREE.Group(), r = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#94bda8', side: THREE.DoubleSide }));
      r.position.y = 0.32;
      const c = new THREE.Mesh(mark, new THREE.MeshBasicMaterial({ color: '#94bda8' }));
      g.add(r, c); g.visible = false; g.userData.cube = c;
      this.root.add(g);
      return g;
    });
  }

  _site() {
    if (this.world.missions.active) return null;
    const p = this.world.player.pos;
    return this.book.list.filter((c) => this.book.open(c) && c.marks.some((m) => !this.book.known(c.id, m.id)))
      .map((c) => ({ c, q: this.engine.story.place(c.at) })).filter((o) => o.q && hyp(o.q, p) < SEE).sort((a, b) => hyp(a.q, p) - hyp(b.q, p))[0] || null;
  }

  _build(site) {
    const w = this.world, { c, q } = site;
    if (!w.tiles.isLoadedAt(q.x, q.z)) return;
    this.id = c.id;
    const used = [];
    this.spots = c.marks.map((m, i) => {
      const a = i * 1.257 + 0.5, r = 26 + (i % 3) * 11;
      let s = null;
      // Stellen halten Abstand zueinander, damit jede für sich zählt
      for (let k = 0; k < 6 && (!s || used.some((u) => hyp(u, s) < 9)); k++) {
        const road = w.tiles.nearestRoadPoint(q.x + Math.sin(a + k * 0.4) * (r + k * 5), q.z + Math.cos(a + k * 0.4) * (r + k * 5), 4);
        if (road) s = besideRoad(w, road.x, road.z, road.w || 6);
      }
      if (s) used.push(s);
      return s && { ...s, m, c };
    }).filter(Boolean);
  }

  near() {
    if (this.world.player.inVehicle) return null;
    const p = this.world.player.pos;
    return this.spots.find((s) => !this.book.known(s.c.id, s.m.id) && hyp(s, p) < REACH) || null;
  }

  hint() {
    const s = this.near();
    return s && !this.look ? { action: 'interact', text: t('Unauffällig umsehen'), anchor: { x: s.x, y: 4.2, z: s.z } } : null;
  }
  interact() {
    const s = this.near();
    if (!s) return false;
    if (this.engine.state.wanted > 0) { sfx.error(); this.closed(s.c, s.m, 'fahndung'); return true; }
    if (!this.look) { this.look = { s, t: 0 }; sfx.click(); }
    return true;
  }
  markers() { return this.spots.filter((s) => !this.book.known(s.c.id, s.m.id)).map((s) => ({ x: s.x, z: s.z, kind: 'npc', label: t('Ausspähen') })); }

  update(dt, time) {
    const street = this.world.mode === 'street' && !this.world.hideout.active;
    this.root.visible = street;
    if (!street || !dt) return;
    if ((this.tick -= dt) <= 0) {
      this.tick = 0.7;
      const site = this._site();
      if (!site) { this.id = null; this.spots = []; this.look = null; } else if (site.c.id !== this.id) this._build(site);
    }
    if (this.look) {
      this.look.t += dt;
      if (this.near() !== this.look.s) this.look = null;
      else if (this.look.t > LOOK) {
        const { c, m } = this.look.s;
        this.look = null;
        if (this.book.markNow(m)) { this.book.mark(c.id, m.id); sfx.unlock(); this.found(c, m); } else this.closed(c, m, 'zeit');
      }
    }
    this.meshes.forEach((g, i) => {
      const s = this.spots[i];
      g.visible = Boolean(s) && !this.book.known(s.c.id, s.m.id);
      if (!g.visible) return;
      const on = this.look?.s === s;
      g.position.set(s.x, 0, s.z);
      g.userData.cube.position.y = 3.1 + Math.sin(time * 2.4 + i) * 0.14;
      g.userData.cube.rotation.set(0.6, time * (on ? 6 : 1.2), 0.6);
      g.scale.setScalar(on ? 1 - 0.25 * (this.look.t / LOOK) : 1);
    });
  }
}
