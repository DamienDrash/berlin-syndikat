import * as THREE from 'three';
import { OSM_OVERVIEW, TILE_SIZE, pointInPolygon, distToSegment } from '../data/berlinMapGeo.js';

// Streamt echte OSM-Kacheln (500 m) rund um die Kamera und hält Spieldaten
// (Kollision, Straßennamen, befahrbares Straßennetz) für die geladenen Kacheln vor.
export class OsmTileManager {
  constructor(scene, materials) {
    this.scene = scene;
    this.mats = materials;
    this.available = new Set(OSM_OVERVIEW.tiles);
    this.tiles = new Map();      // key -> { group, collision, roads, rails, cells }
    this.pending = new Set();
    this.failed = new Map();     // key -> { n, at }: Fehlversuche und Zeitpunkt des nächsten
    this.queue = [];
    this.maxTiles = 110;
    this.baseUrl = new URL('osm/tiles/', document.baseURI).href;
    this.workers = [];
    this.version = 0; // erhöht sich bei jeder Änderung (für Verkehr/Minimap)
    const n = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
    for (let i = 0; i < n; i++) {
      const w = new Worker(new URL('./osmTileWorker.js', import.meta.url), { type: 'module' });
      w.onmessage = (e) => this._onResult(e.data);
      this.workers.push({ w, busy: 0 });
    }
    this.shadowsEnabled = true;
  }

  static key(ix, iz) { return `${ix}_${iz}`; }

  // Kacheln im Radius um (x, z) anfordern, ferne entladen
  update(x, z, radius) {
    const want = [], now = performance.now();
    if (radius > 0) {
      const r = Math.ceil(radius / TILE_SIZE);
      const cix = Math.floor(x / TILE_SIZE), ciz = Math.floor(z / TILE_SIZE);
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          const ix = cix + dx, iz = ciz + dz;
          const tx = (ix + 0.5) * TILE_SIZE, tz = (iz + 0.5) * TILE_SIZE;
          const d = Math.hypot(tx - x, tz - z);
          if (d > radius + TILE_SIZE * 0.71) continue;
          const k = OsmTileManager.key(ix, iz);
          if (!this.available.has(k)) continue;
          want.push({ k, d });
        }
      }
    }
    want.sort((a, b) => a.d - b.d);
    const wantSet = new Set(want.map((w) => w.k));
    this.queue = want.filter((w) => !this.tiles.has(w.k) && !this.pending.has(w.k) && !(this.failed.get(w.k)?.at > now)).map((w) => w.k);
    this._pump();

    // Entladen: nur wenn zu viele geladen sind, die entferntesten zuerst
    if (this.tiles.size > this.maxTiles) {
      const loaded = [...this.tiles.keys()].filter((k) => !wantSet.has(k)).map((k) => {
        const [ix, iz] = k.split('_').map(Number);
        return { k, d: Math.hypot((ix + 0.5) * TILE_SIZE - x, (iz + 0.5) * TILE_SIZE - z) };
      }).sort((a, b) => b.d - a.d);
      while (this.tiles.size > this.maxTiles && loaded.length) this._unload(loaded.shift().k);
    }
  }

  setVisible(v) {
    this.tiles.forEach((t) => { t.group.visible = v; });
    this.visible = v;
  }

  _pump() {
    while (this.queue.length) {
      const wk = this.workers.reduce((a, b) => (a.busy <= b.busy ? a : b));
      if (wk.busy >= 2) break;
      const k = this.queue.shift();
      this.pending.add(k);
      wk.busy++;
      wk.w.postMessage({ key: k, url: `${this.baseUrl}${k}.json` });
      wk.lastKey = k;
      this._pendingWorker = this._pendingWorker || new Map();
      this._pendingWorker.set(k, wk);
    }
  }

  _onResult(msg) {
    const key = msg.ok ? msg.res.key : msg.key;
    const wk = this._pendingWorker && this._pendingWorker.get(key);
    if (wk) { wk.busy--; this._pendingWorker.delete(key); }
    this.pending.delete(key);
    if (!msg.ok) {
      console.warn('[OSM] Kachel fehlgeschlagen', key, msg.error);
      // Fehlt die Kachel wirklich, nicht noch einmal fragen. Bei einem Aussetzer der Verbindung später wieder.
      if (/HTTP 4(04|10)/.test(msg.error)) this.available.delete(key);
      else {
        const n = (this.failed.get(key)?.n || 0) + 1;
        this.failed.set(key, { n, at: performance.now() + Math.min(15000, 500 * 2 ** n) });
      }
      this._pump();
      return;
    }
    this.failed.delete(key);
    this._addTile(msg.res);
    this._pump();
  }

  _geom(b, withUv) {
    if (!b.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3));
    if (b.nrm) g.setAttribute('normal', new THREE.BufferAttribute(b.nrm, 3));
    if (withUv && b.uv) g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(b.col, 3));
    if (b.cell) g.setAttribute('aCell', new THREE.BufferAttribute(b.cell, 1));
    if (b.bld) g.setAttribute('aBld', new THREE.BufferAttribute(b.bld, 1));
    g.setIndex(new THREE.BufferAttribute(b.idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  _addTile(res) {
    if (this.tiles.has(res.key)) return;
    const group = new THREE.Group();
    group.name = `osm_${res.key}`;

    const flatGeo = this._geom(res.flat, true);
    if (flatGeo) {
      const m = new THREE.Mesh(flatGeo, this.mats.flat);
      m.receiveShadow = true;
      group.add(m);
    }
    const wallGeo = this._geom(res.walls, true);
    if (wallGeo) {
      const m = new THREE.Mesh(wallGeo, this.mats.walls);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
    const roofGeo = this._geom(res.roofs, true);
    if (roofGeo) {
      const m = new THREE.Mesh(roofGeo, this.mats.roofs);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
    const treeGeo = res.trees ? this._geom(res.trees, false) : null;
    if (treeGeo) {
      const m = new THREE.Mesh(treeGeo, this.mats.trees);
      m.castShadow = true;
      group.add(m);
    }
    if (this.visible === false) group.visible = false;
    this.scene.add(group);

    // Raster für schnelle Kollisions-/Straßenabfragen (50 m Zellen)
    const [ix, iz] = res.key.split('_').map(Number);
    const tile = {
      group,
      ix, iz,
      collision: res.collision,
      water: res.water || [],
      roads: res.roads,
      rails: res.rails,
      props: res.props,
      trees: res.treeAt
    };
    this.tiles.set(res.key, tile);
    this.version++;
  }

  _unload(k) {
    const t = this.tiles.get(k);
    if (!t) return;
    this.scene.remove(t.group);
    t.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.tiles.delete(k);
    this.version++;
  }

  _nearTiles(x, z) {
    const cix = Math.floor(x / TILE_SIZE), ciz = Math.floor(z / TILE_SIZE);
    const out = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const t = this.tiles.get(OsmTileManager.key(cix + dx, ciz + dz));
        if (t) out.push(t);
      }
    }
    return out;
  }

  isLoadedAt(x, z) {
    return this.tiles.has(OsmTileManager.key(Math.floor(x / TILE_SIZE), Math.floor(z / TILE_SIZE)));
  }

  // Kommt rund um (x, z) noch etwas nach? Erst danach steht fest, welche Straße die nächste ist
  isSettledAt(x, z) {
    if (!this.isLoadedAt(x, z)) return false;
    const cix = Math.floor(x / TILE_SIZE), ciz = Math.floor(z / TILE_SIZE);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const k = OsmTileManager.key(cix + dx, ciz + dz);
        if (this.pending.has(k) || this.queue.includes(k)) return false;
      }
    }
    return true;
  }

  // Steht an (x, z) ein Gebäude?
  // Liegt der Punkt auf Wasser? Brücken zählen mit, dort fragt man besser nach Straßen
  onWater(x, z) {
    return this._nearTiles(x, z).some((t) => t.water.some(({ bb, rings }) => x > bb[0] && x < bb[2] && z > bb[1] && z < bb[3] && pointInFlatRing(x, z, rings[0]) && !rings.slice(1).some((r) => pointInFlatRing(x, z, r))));
  }

  insideBuilding(x, z) {
    const near = this._nearTiles(x, z);
    for (let t = 0; t < near.length; t++) {
      const col = near[t].collision;
      for (let i = 0; i < col.length; i++) {
        const c = col[i];
        const bb = c.bb;
        if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) continue;
        if (pointInFlatRing(x, z, c.rings[0])) {
          let inHole = false;
          for (let h = 1; h < c.rings.length; h++) {
            if (pointInFlatRing(x, z, c.rings[h])) { inHole = true; break; }
          }
          if (!inHole) return true;
        }
      }
    }
    return false;
  }

  // Gebäude, deren Rechteck eine Strecke berührt (Vorauswahl für Sichtlinien)
  buildingsAlong(x0, z0, x1, z1, pad = 2) {
    const minX = Math.min(x0, x1) - pad, maxX = Math.max(x0, x1) + pad;
    const minZ = Math.min(z0, z1) - pad, maxZ = Math.max(z0, z1) + pad;
    const out = [];
    this._nearTiles((x0 + x1) / 2, (z0 + z1) / 2).forEach((t) => {
      const col = t.collision;
      for (let i = 0; i < col.length; i++) {
        const bb = col[i].bb;
        if (bb[2] < minX || bb[0] > maxX || bb[3] < minZ || bb[1] > maxZ) continue;
        out.push(col[i]);
      }
    });
    return out;
  }

  // Häuser aus list sammeln, die an (x, z) höher als y sind: Kennung -> Höhe
  collectHigher(x, z, y, list, out) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i], bb = c.bb;
      if (c.h <= y || x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) continue;
      if (!pointInFlatRing(x, z, c.rings[0])) continue;
      let inHole = false;
      for (let h = 1; h < c.rings.length && !inHole; h++) inHole = pointInFlatRing(x, z, c.rings[h]);
      if (!inHole) out.set(c.id, Math.max(c.h, out.get(c.id) || 0));
    }
  }

  // Nächste benannte Straße (Name, Abstand)
  nearestStreet(x, z, maxDist = 45) {
    let best = null;
    let bestD = maxDist;
    this._nearTiles(x, z).forEach((t) => {
      t.roads.forEach((r) => {
        if (!r.n) return;
        const p = r.pts;
        for (let i = 0; i < p.length - 2; i += 2) {
          const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3];
          if (Math.min(ax, bx) - bestD > x || Math.max(ax, bx) + bestD < x) continue;
          if (Math.min(az, bz) - bestD > z || Math.max(az, bz) + bestD < z) continue;
          const d = distToSegment(x, z, ax, az, bx, bz) - r.w / 2;
          if (d < bestD) { bestD = d; best = r; }
        }
      });
    });
    return best ? { name: best.n, dist: Math.max(0, bestD), road: best } : null;
  }

  // Nächster Punkt auf einer befahrbaren Straße (für Spawns/Teleports)
  nearestRoadPoint(x, z, maxClass = 6) {
    let best = null;
    let bestD = Infinity;
    this._nearTiles(x, z).forEach((t) => {
      t.roads.forEach((r) => {
        if (r.c > maxClass) return;
        const p = r.pts;
        for (let i = 0; i < p.length; i += 2) {
          const d = Math.hypot(p[i] - x, p[i + 1] - z);
          if (d < bestD) { const j = i + 3 < p.length ? i + 2 : i - 2; bestD = d; best = { x: p[i], z: p[i + 1], w: r.w, dx: (p[j] ?? p[i]) - p[i], dz: (p[j + 1] ?? p[i + 1]) - p[i + 1] }; }
        }
      });
    });
    return best;
  }

  // Treffpunkt nahe einer Stelle: eine echte Straße (Klasse bis 5). Hofzufahrten und Parkwege nur, wenn
  // die Straße deutlich weiter weg ist, sonst liegt das Ziel unerreichbar wirkend hinter Häusern.
  meetingPoint(x, z) {
    const any = this.nearestRoadPoint(x, z, 6), street = this.nearestRoadPoint(x, z, 5);
    if (!any || !street) return any;
    return Math.hypot(street.x - x, street.z - z) < Math.hypot(any.x - x, any.z - z) + 65 ? street : any;
  }

  // Stehen aus Blickrichtung yaw (Figur → Kamera) Bäume oder Häuser vor dem Punkt? 0 = frei sichtbar
  coverAt(x, z, yaw) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    let n = 0;
    this._nearTiles(x, z).forEach((t) => {
      const p = t.trees || [];
      for (let i = 0; i < p.length; i += 2) {
        const ax = p[i] - x, az = p[i + 1] - z, along = ax * dx + az * dz;
        if (along > -2 && along < 13 && Math.abs(ax * dz - az * dx) < 3) n += 1;
      }
    });
    for (let d = 2; d <= 26; d += 4) if (this.insideBuilding(x + dx * d, z + dz * d)) n += 0.6;
    return n;
  }

  // Alle geladenen Straßen/Gleise innerhalb eines Radius
  roadsNear(x, z, radius, filter) {
    const out = [];
    this.tiles.forEach((t) => {
      const tx = (t.ix + 0.5) * TILE_SIZE, tz = (t.iz + 0.5) * TILE_SIZE;
      if (Math.hypot(tx - x, tz - z) > radius + TILE_SIZE) return;
      t.roads.forEach((r) => { if (!filter || filter(r)) out.push(r); });
    });
    return out;
  }

  railsNear(x, z, radius, filter) {
    const out = [];
    this.tiles.forEach((t) => {
      const tx = (t.ix + 0.5) * TILE_SIZE, tz = (t.iz + 0.5) * TILE_SIZE;
      if (Math.hypot(tx - x, tz - z) > radius + TILE_SIZE) return;
      t.rails.forEach((r) => { if (!filter || filter(r)) out.push(r); });
    });
    return out;
  }

  get loadedCount() { return this.tiles.size; }
  get busy() { return this.pending.size + this.queue.length; }
}

function pointInFlatRing(x, z, r) {
  let inside = false;
  const n = r.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1];
    const xj = r[j * 2], zj = r[j * 2 + 1];
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi)) inside = !inside;
  }
  return inside;
}

export { pointInPolygon };
