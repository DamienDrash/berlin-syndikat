import * as THREE from 'three';
import { streetPropKits } from './propKit.js';
import { PROP, PROP_STRIDE, MARKISEN } from './propPlacement.js';
import { MAX_LAMPS } from './pixelPost.js';
import { inEntrance } from './entrance.js';

const RADIUS = 170;                       // Meter um die Figur, in denen Requisiten stehen
const CAPACITY = [420, 500, 260, 220, 160, 160, 120, 40, 220, 120, 220, 220, 160, 420, 420, 420, 120];
const LAMP_COLOR = [8.5, 4.3, 0.9];
const SHOP_COLOR = [5.0, 2.4, 0.6];
const DOOR_COLOR = [6.5, 3.8, 1.3];

// Zeichnet die im Worker verteilten Requisiten instanziert (ein Zeichenaufruf je Typ)
export class StreetProps {
  constructor(scene, tiles, material) {
    this.tiles = tiles;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.meshes = streetPropKits().map((kit, i) => {
      const geo = kit.geometry();
      geo.setAttribute('aBld', new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY[i]), 1));
      const m = new THREE.InstancedMesh(geo, material, CAPACITY[i]);
      m.count = 0;
      m.castShadow = ![PROP.POLLER, PROP.SCHILF, PROP.GELAENDER].includes(i);
      m.receiveShadow = true;
      m.frustumCulled = false;
      this.root.add(m);
      return m;
    });
    this.lamps = [];
    this.near = [];
    this.entrances = [];
    this._version = -1;
    this._x = this._z = Infinity;
    this._lampT = 0;
    this._o = new THREE.Object3D();
  }

  update(dt, x, z, visible) {
    this.root.visible = visible;
    if (!visible) { this.near = []; return; }
    if (this._version !== this.tiles.version || Math.hypot(x - this._x, z - this._z) > 20) this._rebuild(x, z);
    this._lampT -= dt;
    if (this._lampT <= 0) {
      this._lampT = 0.2;
      this.lamps.forEach((l) => { l.d = Math.hypot(l.x - x, l.z - z); });
      this.near = this.lamps.slice().sort((a, b) => a.d - b.d).slice(0, MAX_LAMPS);
    }
  }

  // Raumeingang: Zone davor freihalten und beleuchten
  addEntrance(e) {
    this.entrances.push(e);
    this._version = -1;
  }

  // Lichtung: keine Bäume und Straßenmöbel in diesem Kreis
  addClearing(x, z, r) {
    (this.clearings || (this.clearings = [])).push({ x, z, r });
    this._version = -1;
  }

  _rebuild(x, z) {
    this._version = this.tiles.version;
    this._x = x; this._z = z;
    this._lampT = 0;
    this.lamps = this.entrances.map((e) => ({ x: e.x + Math.sin(e.yaw) * 1.9, y: 2.2, z: e.z + Math.cos(e.yaw) * 1.9, r: 7, color: DOOR_COLOR, d: 0 }));
    const n = this.meshes.map(() => 0);
    const o = this._o;
    this.tiles.tiles.forEach((t) => {
      const p = t.props;
      if (!p) return;
      for (let i = 0; i < p.length; i += PROP_STRIDE) {
        const px = p[i + 1], pz = p[i + 2];
        if (Math.abs(px - x) > RADIUS || Math.abs(pz - z) > RADIUS) continue;
        if (this.entrances.some((e) => inEntrance(e, px, pz))) continue;
        if (this.clearings && this.clearings.some((c) => Math.hypot(c.x - px, c.z - pz) < c.r)) continue;
        const type = p[i], yaw = p[i + 3];
        const m = this.meshes[type];
        if (n[type] >= CAPACITY[type]) continue;
        o.position.set(px, 0.16, pz);
        o.rotation.set(0, yaw, 0);
        o.scale.set(p[i + 4], 1, 1);
        o.updateMatrix();
        m.geometry.attributes.aBld.setX(n[type], p[i + 5]);
        m.setMatrixAt(n[type]++, o.matrix);
        if (type === PROP.LATERNE) {
          this.lamps.push({ x: px + Math.sin(yaw) * 1.05, y: 1.6, z: pz + Math.cos(yaw) * 1.05, r: 11, color: LAMP_COLOR, d: 0 });
        } else if (MARKISEN.includes(type) && i % (3 * PROP_STRIDE) === 0) {
          // Licht aus den Schaufenstern fällt auf den Gehweg
          this.lamps.push({ x: px + Math.sin(yaw) * 1.8, y: 1.2, z: pz + Math.cos(yaw) * 1.8, r: 5, color: SHOP_COLOR, d: 0 });
        }
      }
    });
    this.meshes.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aBld.needsUpdate = true; });
  }
}
