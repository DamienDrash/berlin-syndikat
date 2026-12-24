import * as THREE from 'three';
import { Kit, PARTS } from './iso/propKit.js';
import { S } from './iso/surfaceCodes.js';
import { besideRoad } from './storySteps.js';

// ---------------------------------------------------------------------------
// Reviermerkmale: Im Kiez einer Rivalengruppe steht ihr Zeichen am Straßenrand. Wechselt der Kiez die Seite, verschwindet es.
// ---------------------------------------------------------------------------
const NEAR = 170, OFFSETS = [-9, -4.5, 0, 4.5, 9, 13.5, -13.5];
export const SIGNS = {
  // Laternen in Orange
  al_mansoor: () => { const k = new Kit().cyl(0.07, 0.09, 2.5, 0, 0, 0, '#3f3a34').box(0.9, 0.08, 0.08, 0.32, 2.45, 0, '#3f3a34'); return k.box(0.55, 0.62, 0.55, 0.62, 1.76, 0, '#c9480f', S.GLOW).box(0.4, 0.08, 0.4, 0.62, 2.38, 0, '#7a3d1a').box(0.4, 0.06, 0.4, 0.62, 1.7, 0, '#7a3d1a'); },
  // rote Bank mit aufgemaltem Stern
  so36_erben: () => { const k = new Kit(); [-0.75, 0.75].forEach((x) => k.box(0.1, 0.5, 0.5, x, 0, 0, '#3f3a34')); k.box(1.9, 0.1, 0.55, 0, 0.5, 0, '#b3262e').box(1.9, 0.6, 0.1, 0, 0.68, -0.26, '#b3262e'); return k.box(0.34, 0.12, 0.03, 0, 0.94, -0.19, '#fbf1d6').box(0.12, 0.36, 0.03, 0, 0.82, -0.19, '#fbf1d6'); },
  // blaue Pfosten mit Kette
  spree_wolves: () => { const k = new Kit(); [-1, 0, 1].forEach((x) => k.cyl(0.11, 0.13, 0.95, x, 0, 0, '#2f6fb3').cyl(0.14, 0.14, 0.09, x, 0.95, 0, '#cfd8dc')); [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75].forEach((x) => k.box(0.17, 0.07, 0.07, x, Math.abs(Math.abs(x) - 0.5) < 0.1 ? 0.58 : 0.68, 0, '#9aa3a8')); return k; },
  // rosa Neonpfeil, von beiden Seiten zu lesen
  kudamm_altmilieu: () => {
    const k = new Kit().cyl(0.07, 0.09, 1.9, 0, 0, 0, '#3f3a34').box(1.5, 0.95, 0.16, 0, 1.6, 0, '#3a1f33');
    [-0.1, 0.1].forEach((z) => { k.box(0.95, 0.16, 0.06, -0.12, 2.0, z, '#cf1f6d', S.GLOW); [[0.22, 0.62], [0.38, 0.4], [0.54, 0.18]].forEach(([x, h]) => k.box(0.17, h, 0.06, x, 2.08 - h / 2, z, '#cf1f6d', S.GLOW)); });
    return k.box(1.56, 0.07, 0.2, 0, 2.53, 0, '#cf1f6d', S.GLOW).box(1.56, 0.07, 0.2, 0, 1.56, 0, '#cf1f6d', S.GLOW);
  },
  // türkise Paletten, sauber gestapelt
  ost_logistik: () => { const k = new Kit(); for (let i = 0; i < 4; i++) { k.box(1.25, 0.07, 0.95, 0, i * 0.24 + 0.15, 0, '#1fa3b5', S.WOOD); [-0.5, 0, 0.5].forEach((x) => k.box(0.14, 0.15, 0.9, x, i * 0.24, 0, '#177a88', S.WOOD)); } return k.put(PARTS.crate(0.7, 0.5, 0.6), 0, 0.98, 0); },
  // Boje mit Seil
  havel_bruderschaft: () => new Kit().cyl(0.42, 0.42, 0.4, 0, 0, 0, '#c2352a', S.PLAIN, 10).cyl(0.14, 0.4, 0.55, 0, 0.4, 0, '#fbf1d6', S.PLAIN, 10).cyl(0.05, 0.05, 0.4, 0, 0.95, 0, '#3f3a34').box(0.2, 0.18, 0.2, 0, 1.3, 0, '#4cc9f0', S.GLOW).cyl(0.35, 0.35, 0.12, 0.72, 0, 0.1, '#c9a871', S.PLAIN, 10),
  // grüne Designkübel
  nordost_holding: () => new Kit().box(0.95, 0.85, 0.95, 0, 0, 0, '#0d9f7c').box(0.8, 0.05, 0.8, 0, 0.83, 0, '#3a2a1c').leaf(0.5, 0, 1.3, 0, '#5d7535').leaf(0.34, 0.2, 1.75, 0.1, '#7f9244'),
  // goldene Poller mit Kugel
  city_west: () => { const k = new Kit(); [-0.7, 0.7].forEach((x) => k.cyl(0.16, 0.2, 0.9, x, 0, 0, '#26292e').cyl(0.21, 0.21, 0.14, x, 0.5, 0, '#e3b23c').cyl(0.24, 0.24, 0.12, x, 0.82, 0, '#e3b23c').box(0.4, 0.4, 0.4, x, 0.94, 0, '#ffd166')); return k.box(1.2, 0.08, 0.08, 0, 0.62, 0, '#7f1d1d'); }
};

export class RivalSigns {
  constructor(world, engine) { this.world = world; this.engine = engine; this.t = 0; this.site = null; this.geo = {}; }

  _drop() { if (this.site) this.site.meshes.forEach((m) => this.world.scene.remove(m)); this.site = null; }

  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = 1.2;
    const w = this.world, p = w.player.pos;
    let best = null, low = NEAR;
    if (w.mode === 'street') {
      this.engine.state.kieze.forEach((k) => {
        if (!SIGNS[k.owner]) return;
        const q = this.engine.kiezPos(k.id), d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < low) { low = d; best = { id: k.id, owner: k.owner, q }; }
      });
    }
    if (this.site && best && this.site.id === best.id && this.site.owner === best.owner) return;
    this._drop();
    if (best && w.tiles.isLoadedAt(best.q.x, best.q.z)) this._build(best);
  }

  _build(o) {
    const w = this.world, road = w.tiles.meetingPoint(o.q.x, o.q.z) || o.q, side = besideRoad(w, road.x, road.z, road.w);
    const into = Math.atan2(road.x - side.x, road.z - side.z), ax = Math.cos(into), az = -Math.sin(into), meshes = [];
    const free = (x, z) => [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([a, b]) => w._canStandAt(x + a, z + b));
    const geo = this.geo[o.owner] || (this.geo[o.owner] = SIGNS[o.owner]().geometry());
    OFFSETS.forEach((off) => {
      const x = side.x + ax * off, z = side.z + az * off;
      if (meshes.length >= 3 || !free(x, z)) return;
      const m = new THREE.Mesh(geo, w.tileMats.flat);
      m.castShadow = true; m.position.set(x, 0.16, z); m.rotation.y = into; m.scale.setScalar(1.35);
      w.scene.add(m); meshes.push(m);
    });
    this.site = { ...o, meshes };
  }
}
