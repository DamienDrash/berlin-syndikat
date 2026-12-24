// Web-Worker: lädt eine OSM-Kachel (500 m x 500 m) und baut daraus Geometrie-Puffer.
// Läuft abseits des Hauptthreads, damit das Streaming beim Laufen/Fahren nicht ruckelt.
import { ShapeUtils, Vector2 } from 'three';
import { S } from './iso/surfaceCodes.js';
import { placeProps } from './iso/propPlacement.js';
import { pierNotches } from './iso/piers.js';
import { inClearing, siteAt, SITES, LANDMARK_ID, STONE_CAP } from './iso/landmarkSites.js';

const TILE = 500;

// Höhen der flachen Ebenen (Meter über Grund) – verhindert Z-Fighting
export const Y = {
  green: 0.08,
  water: 0.11,
  rail: 0.13,
  sidewalk: 0.15,
  curb: 0.165,
  foot: 0.17,
  road: 0.19,
  marking: 0.26,
  tram: 0.27
};

const ROAD_COLORS = ['#55555b', '#57575d', '#59595f', '#5b5b61', '#5e5e63', '#636266', '#7d7468', '#b7a68a', '#ad9c80'];
const GREEN_COLORS = ['#6f8440', '#4a6230', '#7c8f48', '#84964c', '#b59d63', '#7d8c50'];

const hexCache = new Map();
function hexToRgb(hex) {
  let c = hexCache.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    // sRGB -> linear (Three.js erwartet lineare Vertex-Farben)
    const lin = (v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    c = [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)];
    hexCache.set(hex, c);
  }
  return c;
}

function hash(x, z) {
  let h = Math.imul(Math.floor(x * 7.3) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.floor(z * 3.1) + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967295;
}

// Kennung eines Hauses, als Float32 exakt darstellbar
const buildingId = (x, z) => 1 + Math.floor(hash(x * 1.31, z * 1.77) * 16000000);

class Buf {
  constructor(withUv, withNormal = true, withCell = false) {
    this.cell = withCell ? [] : null;
    this.bld = null;       // Hauskennung je Eckpunkt (nur Wände und Dächer), 0 = kein Haus
    this.curCell = 0;
    this.curAxis = 0;      // Hausachse als Nachkommateil der Materialkennung (0 bis 0,4), für den Grundriss im Aufschnitt
    this.curBld = 0;
    this.pos = [];
    this.nrm = withNormal ? [] : null;
    this.uv = withUv ? [] : null;
    this.col = [];
    this.idx = [];
  }
  get count() { return this.pos.length / 3; }
  v(x, y, z, nx, ny, nz, c, u, w) {
    this.pos.push(x, y, z);
    if (this.nrm) this.nrm.push(nx, ny, nz);
    this.col.push(c[0], c[1], c[2]);
    if (this.uv) this.uv.push(u || 0, w || 0);
    if (this.cell) this.cell.push(this.curCell + this.curAxis);
    if (this.bld) this.bld.push(this.curBld);
  }
  out() {
    return {
      pos: new Float32Array(this.pos),
      nrm: this.nrm ? new Float32Array(this.nrm) : null,
      uv: this.uv ? new Float32Array(this.uv) : null,
      col: new Float32Array(this.col),
      cell: this.cell ? new Float32Array(this.cell) : null,
      bld: this.bld ? new Float32Array(this.bld) : null,
      idx: this.count > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx)
    };
  }
}

function ringPts(flat, ox, oz) {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push(new Vector2(ox + flat[i] / 10, oz + flat[i + 1] / 10));
  return pts;
}

function signedArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j].x * pts[i].y - pts[i].x * pts[j].y;
  return a / 2;
}

// Flaches Polygon (mit Löchern) als nach oben zeigende Dreiecke
// uv: Weltkoordinaten, bei Dächern (align) entlang der längsten Kante gedreht
function addFlatPolygon(buf, rings, y, color, align = false) {
  if (rings[0].length < 3) return;
  const outer = rings[0];
  const holes = rings.slice(1).filter((h) => h.length >= 3);
  let faces;
  try {
    faces = ShapeUtils.triangulateShape(outer, holes);
  } catch (e) {
    return;
  }
  const all = outer.concat(...holes);
  const base = buf.count;
  let ux = 1, uz = 0;
  if (align) {
    let best = 0;
    outer.forEach((a, i) => {
      const b = outer[(i + 1) % outer.length];
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l > best) { best = l; ux = (b.x - a.x) / l; uz = (b.y - a.y) / l; }
    });
  }
  all.forEach((p) => buf.v(p.x, y, p.y, 0, 1, 0, color, p.x * ux + p.y * uz, -p.x * uz + p.y * ux));
  faces.forEach(([a, b, c]) => {
    // Normale muss nach oben zeigen
    const A = all[a], B = all[b], C = all[c];
    const cross = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
    if (cross < 0) buf.idx.push(base + a, base + b, base + c);
    else buf.idx.push(base + a, base + c, base + b);
  });
}

// Richtung der längsten Kante modulo 90°, auf 0 bis 0,4 gestaucht
function houseAxis(ring) {
  let best = 0, axis = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], l = Math.hypot(b.x - a.x, b.y - a.y), q = Math.PI / 2;
    if (l > best) { best = l; const w = Math.atan2(b.y - a.y, b.x - a.x); axis = ((w % q) + q) % q / q; }
  });
  return axis * 0.4;
}

// ---------------------------------------------------------------------------
// Gebäude
// ---------------------------------------------------------------------------
const F = {
  ALTBAU_A: 0, ALTBAU_B: 1, SHOP: 2, ALTBAU_GF: 3, PLATTE: 4, PLATTE_GF: 5, OFFICE: 6, OFFICE_GF: 7,
  BRICK_HALL: 8, HOUSE: 9, CHURCH: 10, BLANK: 11, NEUBAU: 12, PUBLIC: 13, METAL_HALL: 14, CLINKER: 15
};

const PALETTES = {
  // Berliner Altbau: Ocker, Lachs, Mint, Hellblau, Sand – kräftig genug, dass Straßenzüge Charakter haben
  altbau: ['#d9c49c', '#cfa562', '#c98d6c', '#9fae8a', '#9db0ae', '#d8b468', '#bd8060', '#cdb68c', '#a99a9c', '#aab07c',
           '#c58662', '#8fa8a4', '#d3ae78', '#b99a76', '#cfc08c', '#a68d72', '#b6905f', '#dcc596'],
  platte: ['#c4b9a4', '#b5a994', '#cdbf9f', '#aaa79c', '#bfae90', '#c9b999'],
  neubau: ['#d6cbb4', '#cabda4', '#b8ac98', '#a39a8c', '#cfc0a2', '#6c6157'],
  house: ['#f4efe6', '#efe6d4', '#e9dcc4', '#f6f3ee', '#e2d4bc', '#d9c9b0'],
  public: ['#e6d8b8', '#d9c9a5', '#ece2cb', '#d4c4a0'],
  plain: ['#d6d3cd', '#c9c6bf', '#dedad2']
};
const ROOF_FLAT = ['#6f6257', '#665a50', '#7a6955', '#625c58', '#6b6560', '#77695a', '#5e544d'];
const ROOF_TILE = ['#9b4436', '#8a3d31', '#a8503c', '#7a3a2e', '#5f5f63', '#4f5560', '#8c5a3c'];

const NAMED_COLOURS = {
  white: '#f2f2ee', grey: '#a8a8a4', gray: '#a8a8a4', lightgrey: '#cfcfcb', lightgray: '#cfcfcb', darkgrey: '#6a6a68',
  darkgray: '#6a6a68', black: '#3a3a3a', red: '#a8463a', darkred: '#7a3028', brown: '#8a5a3c', beige: '#e3d3b0',
  yellow: '#e6cf7a', orange: '#d9894a', pink: '#e3b2b0', green: '#7a9a6a', blue: '#7f9fbf', silver: '#c0c4c8',
  maroon: '#7a3030', tan: '#d2b48c', cream: '#f0e6c8', sandybrown: '#d4a46a', ivory: '#f4f0e0', olive: '#8a8a5a'
};
function parseColour(c) {
  if (!c) return null;
  if (c[0] === '#' && (c.length === 7 || c.length === 4)) {
    return c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c;
  }
  return NAMED_COLOURS[c.replace(/[\s_-]/g, '')] || null;
}

function pick(arr, r) { return arr[Math.floor(r * arr.length) % arr.length]; }

// Fassadenstil je Gebäude: Typ, Baujahr, Material, Geschosse
function chooseStyle(btype, ex, levels, h, area, r) {
  const y = ex.y || 0;
  const m = ex.m || 0;
  const S = (up, gf, fh, gfh, pal, flatRoof = true) => ({ up, gf, fh, gfh, pal, flatRoof });
  if (btype === 6) return S(F.BLANK, F.BLANK, 3.0, 3.0, PALETTES.plain);
  if (btype === 4) return S(F.CHURCH, F.CHURCH, 7, 7, PALETTES.public, false);
  if (btype === 3) return (m === 7 || (m !== 1 && r < 0.45)) ? S(F.METAL_HALL, F.METAL_HALL, 5, 5, PALETTES.plain) : S(F.BRICK_HALL, F.BRICK_HALL, 5, 5, PALETTES.plain);
  if (btype === 5) return S(F.PUBLIC, F.PUBLIC, 4.2, 4.6, PALETTES.public);
  if (btype === 2) {
    if (m === 1 || m === 5 || (y && y < 1930)) return S(F.PUBLIC, F.SHOP, 4.0, 4.5, PALETTES.public);
    if (levels <= 3 && r < 0.5) return S(F.NEUBAU, F.OFFICE_GF, 3.4, 4.0, PALETTES.neubau);
    return S(F.OFFICE, F.OFFICE_GF, 3.6, 4.5, PALETTES.neubau);
  }
  if (btype === 1) return S(F.HOUSE, F.HOUSE, 2.9, 2.9, PALETTES.house, false);
  // Wohnen / unbekannt
  if (levels <= 2 && area < 320) return S(F.HOUSE, F.HOUSE, 2.9, 2.9, PALETTES.house, false);
  const altbau = () => S(r < 0.5 ? F.ALTBAU_A : F.ALTBAU_B, F.ALTBAU_GF, 3.5, 4.2, PALETTES.altbau);
  const platte = () => S(F.PLATTE, F.PLATTE_GF, 2.8, 2.9, PALETTES.platte);
  const neubau = () => S(F.NEUBAU, F.NEUBAU, 3.0, 3.2, PALETTES.neubau);
  const klinker = () => S(F.CLINKER, F.ALTBAU_GF, 3.2, 3.6, PALETTES.altbau);
  if (m === 1) return klinker();
  if (m === 2) return S(F.OFFICE, F.OFFICE_GF, 3.4, 4.2, PALETTES.neubau);
  if (y) {
    if (y < 1919) return altbau();
    if (y < 1950) return r < 0.4 ? klinker() : S(F.HOUSE, F.ALTBAU_GF, 3.0, 3.2, PALETTES.altbau);
    if (y < 1991) return levels >= 5 ? platte() : neubau();
    return neubau();
  }
  if (levels >= 9) return r < 0.7 ? platte() : neubau();
  if (levels >= 7) return r < 0.4 ? platte() : (r < 0.7 ? neubau() : altbau());
  if (r < 0.74) return altbau();
  if (r < 0.86) return klinker();
  return neubau();
}

// Räumliches Raster der Straßen einer Kachel (für Läden im Erdgeschoss zur Straße hin)
class RoadGrid {
  constructor(roads) {
    this.cs = 25;
    this.cells = new Map();
    roads.forEach((rd) => {
      if (rd.code > 5) return;
      for (let i = 0; i < rd.pts.length - 1; i++) {
        const a = rd.pts[i], b = rd.pts[i + 1];
        const seg = { ax: a.x, az: a.y, bx: b.x, bz: b.y, w: rd.width, c: rd.code };
        const x0 = Math.floor(Math.min(a.x, b.x) / this.cs), x1 = Math.floor(Math.max(a.x, b.x) / this.cs);
        const z0 = Math.floor(Math.min(a.y, b.y) / this.cs), z1 = Math.floor(Math.max(a.y, b.y) / this.cs);
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
          const k = x * 100003 + z;
          let arr = this.cells.get(k);
          if (!arr) { arr = []; this.cells.set(k, arr); }
          arr.push(seg);
        }
      }
    });
  }
  // kleinste Straßenklasse in der Nähe (oder 99)
  classNear(x, z, extra = 9) {
    const cx = Math.floor(x / this.cs), cz = Math.floor(z / this.cs);
    let best = 99;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = this.cells.get((cx + dx) * 100003 + (cz + dz));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const s = arr[i];
        if (s.c >= best) continue;
        const ddx = s.bx - s.ax, ddz = s.bz - s.az;
        const l2 = ddx * ddx + ddz * ddz + 1e-9;
        const t = Math.max(0, Math.min(1, ((x - s.ax) * ddx + (z - s.az) * ddz) / l2));
        const d = Math.hypot(x - (s.ax + t * ddx), z - (s.az + t * ddz));
        if (d < s.w / 2 + extra) best = s.c;
      }
    }
    return best;
  }
}

function jitter(rgb, r, amt = 0.06) {
  const k = 1 + (r - 0.5) * 2 * amt;
  return [rgb[0] * k, rgb[1] * k, rgb[2] * k];
}

// Fläche mit beliebiger Orientierung, Normale zeigt von `ref` weg
function addFace(buf, pts, color, ref) {
  // pts: [[x,y,z],...] konvex, als Fächer trianguliert
  const [a, b, c] = pts;
  let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
  let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  let cx = 0, cy = 0, cz = 0;
  pts.forEach((p) => { cx += p[0]; cy += p[1]; cz += p[2]; });
  cx /= pts.length; cy /= pts.length; cz /= pts.length;
  const flip = (cx - ref[0]) * nx + (cy - ref[1]) * ny + (cz - ref[2]) * nz < 0;
  if (flip) { nx = -nx; ny = -ny; nz = -nz; }
  const base = buf.count;
  pts.forEach((p) => buf.v(p[0], p[1], p[2], nx, ny, nz, color, 0, 0));
  for (let i = 1; i < pts.length - 1; i++) {
    if (flip) buf.idx.push(base, base + i + 1, base + i);
    else buf.idx.push(base, base + i, base + i + 1);
  }
}

function pointInRing2(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].x, zi = ring[i].y, xj = ring[j].x, zj = ring[j].y;
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi)) inside = !inside;
  }
  return inside;
}

// Satteldach / Walmdach / Zeltdach für (annähernd) rechteckige Grundrisse
function addPitchedRoof(roofs, q, eave, top, shape, rcol, wcol) {
  roofs.curCell = S.TILE_ROOF;
  const P = (p, y) => [p.x, y, p.y];
  const len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  // q0q1 = lange Seite
  let Q = q;
  if (len(q[0], q[1]) + len(q[2], q[3]) < len(q[1], q[2]) + len(q[3], q[0])) Q = [q[1], q[2], q[3], q[0]];
  const [q0, q1, q2, q3] = Q;
  const cx = (q0.x + q1.x + q2.x + q3.x) / 4, cz = (q0.y + q1.y + q2.y + q3.y) / 4;
  const ref = [cx, eave - 2, cz];
  if (shape === 3) {
    const apex = [cx, top, cz];
    [[q0, q1], [q1, q2], [q2, q3], [q3, q0]].forEach(([a, b]) => addFace(roofs, [P(a, eave), P(b, eave), apex], rcol, ref));
    return;
  }
  let rA = { x: (q3.x + q0.x) / 2, y: (q3.y + q0.y) / 2 };
  let rB = { x: (q1.x + q2.x) / 2, y: (q1.y + q2.y) / 2 };
  if (shape === 2) {
    const L = len(rA, rB) || 1;
    const k = Math.min(0.42, (len(q1, q2) / 2) / L);
    const ax = rA.x + (rB.x - rA.x) * k, az = rA.y + (rB.y - rA.y) * k;
    const bx = rB.x - (rB.x - rA.x) * k, bz = rB.y - (rB.y - rA.y) * k;
    rA = { x: ax, y: az }; rB = { x: bx, y: bz };
    addFace(roofs, [P(q1, eave), P(q2, eave), P(rB, top)], rcol, ref);
    addFace(roofs, [P(q3, eave), P(q0, eave), P(rA, top)], rcol, ref);
  } else {
    // Giebeldreiecke in Wandfarbe
    roofs.curCell = S.PLASTER;
    addFace(roofs, [P(q1, eave), P(q2, eave), P(rB, top)], wcol, ref);
    addFace(roofs, [P(q3, eave), P(q0, eave), P(rA, top)], wcol, ref);
    roofs.curCell = S.TILE_ROOF;
  }
  addFace(roofs, [P(q0, eave), P(q1, eave), P(rB, top), P(rA, top)], rcol, ref);
  addFace(roofs, [P(q2, eave), P(q3, eave), P(rA, top), P(rB, top)], rcol, ref);
}

function addRoofBoxes(roofs, outer, h, area, kind, r0) {
  // Schornsteine, Treppenhäuser, Lüftungsaggregate auf Flachdächern
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  outer.forEach((p) => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.y); maxZ = Math.max(maxZ, p.y); });
  let seed = r0 * 1e6;
  const rnd = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
  const place = (n, fn) => {
    let tries = 0;
    while (n > 0 && tries++ < n * 8) {
      const x = minX + rnd() * (maxX - minX), z = minZ + rnd() * (maxZ - minZ);
      if (!pointInRing2(x, z, outer)) continue;
      // Abstand zur Kante prüfen (ca. 1,2 m)
      if (!pointInRing2(x + 1.2, z, outer) || !pointInRing2(x - 1.2, z, outer) || !pointInRing2(x, z + 1.2, outer) || !pointInRing2(x, z - 1.2, outer)) continue;
      fn(x, z);
      n--;
    }
  };
  roofs.curCell = kind === 'res' ? S.BRICK : S.METAL;
  if (kind === 'res') {
    const n = Math.min(6, Math.max(1, Math.round(area / 220)));
    const brick = hexToRgb(rnd() < 0.7 ? '#8a4b3a' : '#7a6a5c');
    const cap = hexToRgb('#a59684');
    place(n, (x, z) => {
      const w = 0.9 + rnd() * 0.4, d = 1.2 + rnd() * 0.6;
      addBox(roofs, x, h + 0.7, z, w, 1.4, d, 0, brick);
      addBox(roofs, x, h + 1.48, z, w + 0.24, 0.18, d + 0.24, 0, cap);
    });
    if (area > 260) {
      const grey = hexToRgb('#7d8086');
      if (rnd() < 0.5) place(1, (x, z) => addBox(roofs, x, h + 1.1, z, 2.2, 2.2, 3.2, 0, grey));
    }
  } else if (kind === 'com') {
    const n = Math.min(10, Math.max(1, Math.round(area / 300)));
    const light = hexToRgb('#c3c7cc');
    place(n, (x, z) => addBox(roofs, x, h + 0.7, z, 2.2 + rnd() * 2, 1.4, 1.6 + rnd() * 2, 0, light));
    if (area > 500) {
      const dark = hexToRgb('#6b7078');
      place(1, (x, z) => addBox(roofs, x, h + 1.8, z, 4, 3.6, 5, rnd(), dark));
    }
  }
}

// Ringe um d Meter nach innen versetzen (Gehrung). null, wenn das Ergebnis unbrauchbar ist.
const _insetCache = new WeakMap();
function insetRings(rings, d) {
  if (_insetCache.has(rings)) return _insetCache.get(rings);
  const out = [];
  for (let ri = 0; ri < rings.length; ri++) {
    const ring = rings[ri];
    const n = ring.length;
    const res = [];
    for (let i = 0; i < n; i++) {
      const p = ring[(i - 1 + n) % n], c = ring[i], q = ring[(i + 1) % n];
      let e1x = c.x - p.x, e1z = c.y - p.y, e2x = q.x - c.x, e2z = q.y - c.y;
      const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
      e1x /= l1; e1z /= l1; e2x /= l2; e2z /= l2;
      const n1x = -e1z, n1z = e1x, n2x = -e2z, n2z = e2x; // links = innen
      const dot = n1x * n2x + n1z * n2z;
      const k = d / Math.max(0.35, 1 + dot);
      res.push(new Vector2(c.x + (n1x + n2x) * k, c.y + (n1z + n2z) * k)); // Vector2: die Triangulierung braucht .equals()
    }
    const a0 = signedArea(ring), a1 = signedArea(res);
    if (ri === 0 && (Math.sign(a0) !== Math.sign(a1) || Math.abs(a1) < Math.abs(a0) * 0.3)) { _insetCache.set(rings, null); return null; }
    // Selbstüberschneidung grob prüfen: jeder versetzte Punkt muss im Original liegen
    for (let i = 0; i < res.length; i++) {
      const inOuter = pointInRing2(res[i].x, res[i].y, rings[0]);
      if (!inOuter) { _insetCache.set(rings, null); return null; }
    }
    out.push(res);
  }
  _insetCache.set(rings, out);
  return out;
}

function addBuilding(walls, roofs, rings, h, minH, btype, ex, roadGrid, shops) {
  const outer0 = rings[0];
  if (outer0.length < 3) return;
  const cx = outer0[0].x, cz = outer0[0].y;
  const r = hash(cx, cz);
  const r2 = hash(cz * 1.7, cx * 0.3);
  const r3 = hash(cx * 0.37, cz * 2.1);

  // Ringe orientieren: außen gegen den Uhrzeigersinn, Löcher im Uhrzeigersinn (x/z-Ebene)
  const norm = rings.map((ring, i) => {
    const a = signedArea(ring);
    return (a > 0) === (i === 0) ? ring : ring.slice().reverse();
  });
  const outer = norm[0];
  const area = Math.abs(signedArea(outer));

  const levelsTag = ex.lv || 0;
  const levelsEst = levelsTag || Math.max(1, Math.round(h / 3.3));
  const st = chooseStyle(btype, ex, levelsEst, h, area, r);

  // Dachform
  let shape = ex.rs !== undefined ? ex.rs : 0;
  const isQuad = norm.length === 1 && outer.length === 4;
  if (ex.rs === undefined && isQuad && !st.flatRoof && area < 900) shape = r2 < 0.55 ? 1 : 2;
  if (btype === 1 && ex.rs === undefined && isQuad) shape = r2 < 0.5 ? 1 : 2;
  if (!isQuad && (shape === 1 || shape === 2 || shape === 3)) shape = 0;
  if (shape === 4 || shape === 5 || shape === 6) shape = 0;
  let roofH = 0;
  if (shape >= 1 && shape <= 3) {
    let minSide = Infinity;
    for (let i = 0; i < 4; i++) minSide = Math.min(minSide, Math.hypot(outer[(i + 1) % 4].x - outer[i].x, outer[(i + 1) % 4].y - outer[i].y));
    roofH = ex.rh || Math.min(minSide * 0.42, 7);
    if (h - roofH - minH < 2.4) roofH = Math.max(0, h - minH - 2.4);
    if (roofH < 0.8) shape = 0;
  }
  const eave = shape ? h - roofH : h;

  // Farben
  const tagWall = parseColour(ex.c);
  const wallHex = tagWall || pick(st.pal, r3);
  const fcol = jitter(hexToRgb(wallHex), r2, 0.05);
  const tagRoof = parseColour(ex.rc);
  const rcol = jitter(hexToRgb(tagRoof || (shape ? pick(ROOF_TILE, r2) : pick(ROOF_FLAT, r3))), r, 0.08);

  // Geschosshöhen: echte Geschosszahl auf die Höhe verteilen, ganze Geschosse
  const groundFloor = minH < 0.5 && eave > st.gfh + 1.2;
  const gfH = groundFloor ? (levelsTag ? Math.min(st.gfh, eave / levelsTag * 1.15) : st.gfh) : 0;
  const upperH = eave - Math.max(minH, gfH);
  const nFloors = Math.max(1, levelsTag ? Math.max(1, Math.round(levelsTag - (groundFloor ? 1 : 0))) : Math.round(upperH / st.fh));
  const fh = upperH / nFloors;
  const bayW = st.up === F.OFFICE ? 3.0 : (st.up === F.PLATTE ? 3.6 : (st.up === F.HOUSE ? 3.2 : 3.4));

  // Wände
  norm.forEach((ring, ri) => {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const dx = b.x - a.x, dz = b.y - a.y;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const nx = dz / len, nz = -dx / len;
      // ganze Fensterachsen je Wandabschnitt (keine angeschnittenen Fenster)
      const bays = len < 1.8 ? 0 : Math.max(1, Math.round(len / bayW));
      const u0 = bays ? 0 : 0.02, u1 = bays ? bays : 0.1;
      const quad = (y0, y1, v0, v1, cell) => {
        walls.curCell = cell;
        const base = walls.count;
        walls.v(a.x, y0, a.y, nx, 0, nz, fcol, u0, v0);
        walls.v(a.x, y1, a.y, nx, 0, nz, fcol, u0, v1);
        walls.v(b.x, y0, b.y, nx, 0, nz, fcol, u1, v0);
        walls.v(b.x, y1, b.y, nx, 0, nz, fcol, u1, v1);
        walls.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      };
      let gfCell = st.gf;
      if (groundFloor && ri === 0 && (st.gf === F.ALTBAU_GF || st.gf === F.NEUBAU || st.gf === F.PLATTE_GF || st.gf === F.SHOP || st.gf === F.OFFICE_GF)) {
        // Erdgeschoss zur Straße: Läden an Haupt-/Nebenstraßen
        const mx = (a.x + b.x) / 2 + nx * 2, mz = (a.y + b.y) / 2 + nz * 2;
        const cls = roadGrid.classNear(mx, mz, 9);
        const er = hash(mx, mz);
        if (st.gf === F.OFFICE_GF) gfCell = cls <= 5 ? F.OFFICE_GF : F.OFFICE;
        else if (cls <= 4 && er < 0.85) gfCell = F.SHOP;
        else if (cls === 5 && er < 0.3 && st.gf !== F.PLATTE_GF) gfCell = F.SHOP;
        else if (st.gf === F.SHOP) gfCell = F.ALTBAU_GF;
        if (gfCell === F.SHOP && bays) shops.push({ id: walls.curBld, x: (a.x + b.x) / 2, z: (a.y + b.y) / 2, nx, nz, len, bays });
      } else if (groundFloor && ri > 0) {
        gfCell = st.gf === F.SHOP || st.gf === F.OFFICE_GF ? st.up : st.gf;
      }
      // Hofseite: schlichtere Fassade (Seitenflügel/Quergebäude)
      const upCell = ri > 0 && (st.up === F.ALTBAU_A || st.up === F.ALTBAU_B) ? F.ALTBAU_A : st.up;
      if (groundFloor) quad(0, gfH, 0, 1, gfCell);
      const yb = Math.max(minH, gfH);
      quad(yb, eave, 0, nFloors, upCell);
    }
  });
  walls.curCell = 0;

  // Dach
  const berlinerDach = !shape && st.flatRoof && (st.up === F.ALTBAU_A || st.up === F.ALTBAU_B || st.up === F.CLINKER) && h > 12 && area > 120;
  if (shape >= 1 && shape <= 3) {
    addPitchedRoof(roofs, outer, eave, h, shape, rcol, fcol);
  } else if (berlinerDach && insetRings(norm, 3.4)) {
    // Berliner Dach: steile Ziegel-/Schieferschräge an allen Fassaden, flaches Pappdach dahinter
    const slopeW = 3.4, rise = 3.1; // steiler als der Blickwinkel, sonst zerfällt die abgewandte Schräge in Einzelpixel
    const inset = insetRings(norm, slopeW);
    const tileCol = jitter(hexToRgb(tagRoof || pick(['#8a4a36', '#7c4231', '#96573f', '#5f564e', '#544b46', '#6e3f30'], r2)), r, 0.08);
    roofs.curCell = S.TILE_ROOF;
    norm.forEach((ring, ri) => {
      const inn = inset[ri];
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        const a = ring[i], b = ring[j], ai = inn[i], bi = inn[j];
        const dx = b.x - a.x, dz = b.y - a.y;
        const len = Math.hypot(dx, dz);
        if (len < 0.05) continue;
        const mx = (a.x + b.x) / 2, mz = (a.y + b.y) / 2;
        const ref = [mx + (-dz / len) * 6, h - 20, mz + (dx / len) * 6];
        addFace(roofs, [[a.x, h, a.y], [b.x, h, b.y], [bi.x, h + rise, bi.y], [ai.x, h + rise, ai.y]], tileCol, ref);
      }
    });
    roofs.curCell = S.FELT_ROOF;
    addFlatPolygon(roofs, inset, h + rise, rcol, true);
    addRoofBoxes(roofs, inset[0], h + rise, Math.abs(signedArea(inset[0])), 'res', r);
  } else {
    roofs.curCell = S.FELT_ROOF;
    addFlatPolygon(roofs, norm, h, rcol, true);
    roofs.curCell = S.PLAIN;
    // Attika: helle Dachkante
    norm.forEach((ring) => addRibbon(roofs, ring.concat([ring[0]]), 0.6, h + 0.04, jitter(fcol, r3, 0.1), false));
    if (h > 6 && area > 60) {
      const kind = (btype === 0 || btype === 1) ? 'res' : ((btype === 2 || btype === 3 || btype === 5) ? 'com' : null);
      if (kind) addRoofBoxes(roofs, outer, h, area, kind, r);
    }
  }
}

// Säulenhallen (Torhäuser) und Sandsteinpalais (Haus Liebermann, Haus Sommer) am Brandenburger Tor
function addClassical(buf, rings, h, style) {
  const sand = hexToRgb('#cdb98c'), sandD = hexToRgb('#a59067'), light = hexToRgb('#dfc594'), dark = hexToRgb('#2f3a40'), roof = hexToRgb('#7d8a78');
  const ring = signedArea(rings[0]) > 0 ? rings[0] : rings[0].slice().reverse();
  const temple = style === 'torhaus';
  const eave = temple ? h - 1.6 : h;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 0.05) return;
    const ux = (b.x - a.x) / len, uz = (b.y - a.y) / len, nx = uz, nz = -ux, yaw = Math.atan2(-uz, ux);
    const mid = [(a.x + b.x) / 2 - nx, h / 2, (a.y + b.y) / 2 - nz];
    const face = (s0, s1, y0, y1, off, col, code = S.PLAIN) => {
      buf.curCell = code;
      const p = (s, y) => [a.x + ux * s + nx * off, y, a.y + uz * s + nz * off];
      addFace(buf, [p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1)], col, mid);
    };
    // Kasten auf der Fassade: Stelle s, Unterkante y, Breite, Höhe, Tiefe
    const block = (s, y, w, bh, d, col, code = S.PLAIN) => {
      buf.curCell = code;
      addBox(buf, a.x + ux * s + nx * d / 2, y + bh / 2, a.y + uz * s + nz * d / 2, w, bh, d, yaw, col);
    };
    face(0, len, 0, eave, 0, sand, S.BRICK);
    if (len < 3.4) return;
    if (temple) {
      // Stufensockel, dorische Säulen vor dunklen Türen, Gebälk mit Triglyphen
      const n = Math.max(2, Math.round(len / 3)), g = len / n;
      block(len / 2, 0, len + 1.6, 0.5, 1.6, sandD, S.BRICK);
      for (let k = 0; k <= n; k++) {
        const c = Math.min(len - 0.3, Math.max(0.3, k * g));
        block(c, 0.5, 0.95, eave - 4.3, 1.2, light);
        block(c, 0.5, 1.25, 0.5, 1.35, sandD);
        block(c, eave - 4.2, 1.4, 0.5, 1.4, sandD);
        if (k === n) break;
        const m = (k + 0.5) * g;
        face(m - 0.9, m + 0.9, 0.5, 5.2, 0.05, dark);
        face(m - 1.1, m + 1.1, 5.2, 5.6, 0.08, light);
        face(m - 0.6, m + 0.6, 6.5, 8.1, 0.05, dark);
      }
      block(len / 2, eave - 3.7, len + 1.4, 2.5, 1.4, sand, S.PLASTER);
      for (let s = 0.5; s < len; s += 1.5) block(s, eave - 2.7, 0.6, 1.4, 1.52, sandD);
      block(len / 2, eave - 1.2, len + 2, 0.6, 1.8, light);
    } else {
      // Quadersockel mit Bögen, darüber hohe Fenster mit Gewänden, Gurt- und Kranzgesims
      const n = Math.max(1, Math.round(len / 3.1)), g = len / n;
      for (let k = 0; k < n; k++) {
        const m = (k + 0.5) * g;
        face(m - 0.95, m + 0.95, 0.4, 3.0, 0.05, dark);
        face(m - 0.6, m + 0.6, 3.0, 3.4, 0.05, dark);
        [[4.5, 2.4], [8.0, 2.0], [11.0, 1.4]].forEach(([y, wh], row) => {
          face(m - 0.95, m + 0.95, y - 0.25, y + wh + 0.3, 0.06, light);
          face(m - 0.6, m + 0.6, y, y + wh, 0.12, (k * 7 + row * 5 + i) % 5 === 0 ? hexToRgb('#8a7040') : dark, (k * 7 + row * 5 + i) % 5 === 0 ? S.GLOW : S.PLAIN);
          face(m - 0.06, m + 0.06, y, y + wh, 0.16, light);
          if (!row) block(m, y + wh + 0.35, 2.2, 0.25, 0.4, sandD);
        });
      }
      block(len / 2, 3.7, len + 0.4, 0.35, 0.35, light);
      block(len / 2, h - 0.7, len + 0.9, 0.7, 0.8, light);
    }
  });
  if (!temple) {
    buf.curCell = S.FELT_ROOF;
    addFlatPolygon(buf, [ring], h, hexToRgb('#8f8a72'), true);
    return;
  }
  // sehr flaches Dach über dem Gebälk (steiler läge die abgewandte Schräge fast im Blickwinkel und würde zur Konturfläche); Mauervorsprünge fallen dafür weg, bis vier Ecken bleiben
  const quad = ring.slice();
  while (quad.length > 4) {
    let k = 0, small = Infinity;
    quad.forEach((p, i) => {
      const o = quad[(i + quad.length - 1) % quad.length], q = quad[(i + 1) % quad.length];
      const area = Math.abs((p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x));
      if (area < small) { small = area; k = i; }
    });
    quad.splice(k, 1);
  }
  const mx = quad.reduce((s, p) => s + p.x, 0) / 4, mz = quad.reduce((s, p) => s + p.y, 0) / 4;
  const out = (p) => [mx + (p.x - mx) * 1.14, eave, mz + (p.y - mz) * 1.14];
  buf.curCell = S.TILE_ROOF;
  quad.forEach((p, i) => addFace(buf, [out(p), out(quad[(i + 1) % 4]), [mx, eave + 1.3, mz]], roof, [mx, eave - 4, mz]));
}

// Sonderbauten auf ihrem echten Grundriss: Backsteinarkaden, Brückentürme, Betonwaben
function addStyled(buf, rings, h, minH, style) {
  if (style === 'torhaus' || style === 'palais') { addClassical(buf, rings, h, style); return; }
  const brick = hexToRgb('#a5503a'), dark = hexToRgb('#2b1b14'), stone = hexToRgb('#c9a871'), beton = hexToRgb('#6c6880');
  const ring = signedArea(rings[0]) > 0 ? rings[0] : rings[0].slice().reverse();
  const cx = ring.reduce((s, p) => s + p.x, 0) / ring.length, cz = ring.reduce((s, p) => s + p.y, 0) / ring.length;
  const top = style === 'turm' ? h + 4 : h;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 0.05) return;
    const ux = (b.x - a.x) / len, uz = (b.y - a.y) / len, nx = uz, nz = -ux;
    const mx = (a.x + b.x) / 2, mz = (a.y + b.y) / 2, ref = [mx - nx, (top + minH) / 2, mz - nz];
    const face = (s0, s1, y0, y1, off, col, code) => {
      buf.curCell = code;
      const p = (s, y) => [a.x + ux * s + nx * off, y, a.y + uz * s + nz * off];
      addFace(buf, [p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1)], col, ref);
    };
    face(0, len, minH, top, 0, style === 'waben' || style === 'station' ? beton : brick, style === 'waben' ? S.WABEN : style === 'station' ? S.PLASTER : S.BRICK);
    if (style === 'festung') {
      // Bastionsmauer: Werksteinkante, Gesims und schmale Scharten
      face(0, len, h * 0.86, h * 0.9, 0.14, stone, S.PLAIN);
      face(0, len, minH, minH + 0.9, 0.12, stone, S.PLAIN);
      for (let s = 4; s < len - 3; s += 9) face(s - 0.3, s + 0.3, h * 0.45, h * 0.62, 0.08, dark, S.PLAIN);
      return;
    }
    if (style === 'station') {
      // Leere Fensterhöhlen und großflächige, abstrakte Wandfarben
      const spray = ['#d9922c', '#5e958c', '#c2352a', '#f2bd48', '#875180', '#3a659a'].map(hexToRgb);
      for (let s = 3, q = i * 5; s < len - 2; s += 5.5, q++) {
        face(s - 1.5, s + 1.5, h * 0.55, h * 0.8, 0.08, dark, S.PLAIN);
        if (q % 3) face(s - 2.4, s + 1.2 + (q % 4) * 0.5, 0.4, 2.2 + (q % 5) * 0.55, 0.1, spray[q % 6], S.PLAIN);
        if (q % 3 === 1) face(s - 1.2, s + 0.6, 1.0, 2.0 + (q % 2), 0.14, spray[(q + 3) % 6], S.PLAIN);
      }
      return;
    }
    if (style !== 'arkaden') return;
    const n = Math.floor(len / 5.2);
    for (let k = 0; k < n; k++) {
      const m = (k + 0.5) * (len / n);
      face(m - 1.9, m + 1.9, 0.3, h * 0.6, 0.06, stone, S.PLAIN);
      face(m - 1.5, m + 1.5, 0.3, h * 0.52, 0.1, dark, S.PLAIN);
      face(m - 1.0, m + 1.0, h * 0.52, h * 0.57, 0.1, dark, S.PLAIN);
      [-1.4, 0, 1.4].forEach((d) => face(m + d - 0.35, m + d + 0.35, h * 0.7, h * 0.86, 0.08, dark, S.PLAIN));
    }
    face(0, len, h * 0.63, h * 0.66, 0.1, stone, S.PLAIN);
    face(0, len, h * 0.93, h, 0.12, stone, S.PLAIN);
  });
  buf.curCell = S.FELT_ROOF;
  if (style === 'turm') {
    // Zinnenkranz und spitzer Helm
    const tile = hexToRgb('#6e3f30');
    buf.curCell = S.BRICK;
    ring.forEach((p) => addBox(buf, cx + (p.x - cx) * 1.15, top + 0.2, cz + (p.y - cz) * 1.15, 0.9, 1.8, 0.9, 0, brick));
    buf.curCell = S.TILE_ROOF;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      addFace(buf, [[cx + (a.x - cx) * 1.1, top, cz + (a.y - cz) * 1.1], [cx + (b.x - cx) * 1.1, top, cz + (b.y - cz) * 1.1], [cx, top + 7.5, cz]], tile, [cx, top, cz]);
    });
    return;
  }
  addFlatPolygon(buf, rings, h, hexToRgb(style === 'waben' ? '#524942' : '#6c6157'), true);
}

// Uferkanten eines Gewässers: nur echte Ufer, nicht die Schnittkanten von Kacheln und Teilflächen
function shoreEdges(waters, greens, ox, oz) {
  const inAny = (list, x, z) => list.some((r) => x > r.bb[0] && x < r.bb[2] && z > r.bb[1] && z < r.bb[3]
    && pointInRing2(x, z, r.rings[0]) && !r.rings.slice(1).some((h) => pointInRing2(x, z, h)));
  const box = (rings) => {
    const xs = rings[0].map((p) => p.x), zs = rings[0].map((p) => p.y);
    return { rings, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  };
  const W = waters.map(box), G = greens.map(box);
  const out = [];
  W.forEach(({ rings }) => rings.forEach((ring) => ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 0.4) return;
    let nx = (b.y - a.y) / len, nz = -(b.x - a.x) / len;
    const mx = (a.x + b.x) / 2, mz = (a.y + b.y) / 2;
    const edge = (p, q, o) => Math.abs(p - o) < 0.3 && Math.abs(q - o) < 0.3;
    if (edge(a.x, b.x, ox) || edge(a.x, b.x, ox + TILE) || edge(a.y, b.y, oz) || edge(a.y, b.y, oz + TILE)) return;
    const wa = inAny(W, mx + nx * 0.5, mz + nz * 0.5), wb = inAny(W, mx - nx * 0.5, mz - nz * 0.5);
    if (wa === wb) return;
    if (wa) { nx = -nx; nz = -nz; }              // Normale zeigt an Land
    out.push({ a, b, nx, nz, len, green: inAny(G, mx + nx * 3, mz + nz * 3) });
  })));
  return out;
}

// ---------------------------------------------------------------------------
// Bäume (echte Straßenbäume aus OSM + Parkbäume)
// ---------------------------------------------------------------------------
const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
    .map(([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; });
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  return { v, f };
})();
const CROWN_COLORS = ['#4f6e30', '#587a35', '#456428', '#628238', '#4d6a30', '#6f7f34', '#567536', '#40602c', '#78853a'].map(hexToRgb);
const TRUNK = hexToRgb('#5b4636');

// Laubballen: Kugel mit weichen Normalen; Büschel und ausgefranster Rand entstehen im Shader
function addLeafBall(buf, x, y, z, rx, ry, rot, col, taper = 0) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const base = buf.count;
  buf.curCell = S.LEAF;
  ICO.v.forEach(([vx, vy, vz]) => {
    const k = 1 - (vy + 1) * taper;
    const nx = vx * cs - vz * sn, nz = vx * sn + vz * cs;
    buf.v(x + nx * rx * k, y + vy * ry, z + nz * rx * k, nx, vy, nz, col);
  });
  ICO.f.forEach(([a, b, c]) => buf.idx.push(base + a, base + b, base + c));
}

function addTree(buf, x, z, height, r) {
  const hgt = Math.min(20, height || (8 + r * 9));
  const form = Math.floor(hash(z, x) * 10); // 0-6 Laubbaum, 7-8 Säulenpappel, 9 Nadelbaum
  const col = CROWN_COLORS[Math.floor(r * 997) % CROWN_COLORS.length];
  const rot = r * 6.28;
  const trunk = (h, w) => { buf.curCell = S.WOOD; addBox(buf, x, h / 2, z, w, h, w, r * 3, TRUNK); };
  if (form >= 9) {
    const R = hgt * 0.19;
    trunk(hgt * 0.2, 0.45);
    for (let i = 0; i < 3; i++) addLeafBall(buf, x, hgt * (0.3 + i * 0.24), z, R * (1.1 - i * 0.28), hgt * 0.2, rot + i, col.map((v) => v * 0.72), 0.4);
    return;
  }
  if (form >= 7) {
    trunk(hgt * 0.25, 0.4);
    for (let i = 0; i < 3; i++) addLeafBall(buf, x + Math.sin(rot + i * 2) * 0.3, hgt * (0.32 + i * 0.23), z + Math.cos(rot + i * 2) * 0.3, hgt * (0.14 - i * 0.02), hgt * 0.19, rot + i, col);
    return;
  }
  const R = Math.max(1.9, hgt * (0.19 + r * 0.05));
  const top = hgt - R * 0.9;
  trunk(top, 0.5);
  addLeafBall(buf, x, top, z, R * 0.95, R * 0.9, rot, col);
  for (let i = 0; i < 4; i++) {
    const a = rot + i * 1.57 + hash(x + i, z) * 0.7;
    const s = 0.58 + hash(z, x + i) * 0.22;
    addLeafBall(buf, x + Math.cos(a) * R * 0.75, top - R * (0.15 + 0.4 * hash(x, z + i)), z + Math.sin(a) * R * 0.75, R * s, R * s * 0.85, a, col);
  }
}

// Band entlang einer Polylinie (Straße, Gehweg, Gleis) inkl. runder Gelenke
function addRibbon(buf, pts, width, y, color, roundJoins = true) {
  const hw = width / 2;
  let run = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dz = b.y - a.y;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const px = (-dz / len) * hw, pz = (dx / len) * hw;
    const base = buf.count;
    // uv: Strecke entlang und Abstand quer, damit Platten und Flicken der Straße folgen
    buf.v(a.x + px, y, a.y + pz, 0, 1, 0, color, run, hw);
    buf.v(a.x - px, y, a.y - pz, 0, 1, 0, color, run, -hw);
    buf.v(b.x + px, y, b.y + pz, 0, 1, 0, color, run + len, hw);
    buf.v(b.x - px, y, b.y - pz, 0, 1, 0, color, run + len, -hw);
    run += len;
    // nach oben zeigende Dreiecke
    const cross = (dx) * (pz) - (dz) * (px);
    if (cross < 0) buf.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    else buf.idx.push(base, base + 2, base + 1, base + 2, base + 3, base + 1);
  }
  if (!roundJoins || width < 1.5) return;
  const seg = width > 10 ? 12 : 8;
  let at = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const base = buf.count;
    const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.min(i, pts.length - 2)];
    const dl = Math.hypot(q.x - o.x, q.y - o.y) || 1;
    const ux = (q.x - o.x) / dl, uz = (q.y - o.y) / dl;
    buf.v(p.x, y, p.y, 0, 1, 0, color, at, 0);
    for (let k = 0; k < seg; k++) {
      const ang = (k / seg) * Math.PI * 2;
      const cx = Math.cos(ang) * hw, cz = Math.sin(ang) * hw;
      buf.v(p.x + cx, y, p.y + cz, 0, 1, 0, color, at + cx * ux + cz * uz, -cx * uz + cz * ux);
    }
    at += dl;
    for (let k = 0; k < seg; k++) {
      const k1 = ((k + 1) % seg) + 1;
      buf.idx.push(base, base + k1, base + k + 1);
    }
  }
}

// Gestrichelte Mittellinie
function addDashes(buf, pts, y, color, dash = 3, gap = 6, w = 0.15) {
  let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b.x - a.x, dz = b.y - a.y;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const ux = dx / len, uz = dz / len;
    let s = carry;
    while (s < len) {
      const e = Math.min(len, s + dash);
      const p0 = { x: a.x + ux * s, y: a.y + uz * s };
      const p1 = { x: a.x + ux * e, y: a.y + uz * e };
      addRibbon(buf, [p0, p1], w, y, color, false);
      s += dash + gap;
    }
    carry = s - len;
  }
}

// Kastenförmiger Körper (Viadukt-Pfeiler, Hochbahn-Trasse)
function addBox(buf, cx, cy, cz, sx, sy, sz, yaw, color) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const hx = sx / 2, hy = sy / 2, hz = sz / 2;
  const faces = [
    [[1, 0, 0], [[hx, -hy, -hz], [hx, hy, -hz], [hx, -hy, hz], [hx, hy, hz]]],
    [[-1, 0, 0], [[-hx, -hy, hz], [-hx, hy, hz], [-hx, -hy, -hz], [-hx, hy, -hz]]],
    [[0, 1, 0], [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, -hz], [hx, hy, hz]]],
    [[0, -1, 0], [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, hz], [hx, -hy, -hz]]],
    [[0, 0, 1], [[hx, -hy, hz], [hx, hy, hz], [-hx, -hy, hz], [-hx, hy, hz]]],
    [[0, 0, -1], [[-hx, -hy, -hz], [-hx, hy, -hz], [hx, -hy, -hz], [hx, hy, -hz]]]
  ];
  faces.forEach(([n, vs]) => {
    const base = buf.count;
    const nx = n[0] * c + n[2] * s, nz = -n[0] * s + n[2] * c;
    vs.forEach(([x, y, z]) => {
      buf.v(cx + x * c + z * s, cy + y, cz - x * s + z * c, nx, n[1], nz, color, 0, 0);
    });
    buf.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  });
}

function buildTile(key, data) {
  const [ix, iz] = key.split('_').map(Number);
  const ox = ix * TILE, oz = iz * TILE;

  const walls = new Buf(true, true, true);
  const roofs = new Buf(true, true, true);
  const flat = new Buf(true, true, true);
  walls.bld = [];
  roofs.bld = [];
  const shops = [];

  const collision = []; // [minX, minZ, maxX, maxZ, ringsFlatWorld[]]
  const roads = [];     // { c, n, w, pts: Float32Array }
  const rails = [];

  // Grünflächen & Wasser
  (data.g || []).forEach(([kind, rings]) => {
    flat.curCell = kind === 4 ? S.BALLAST : S.GRASS;
    addFlatPolygon(flat, rings.map((r) => ringPts(r, ox, oz)), Y.green + (kind === 1 ? 0.004 : 0), hexToRgb(GREEN_COLORS[kind] || GREEN_COLORS[0]));
  });
  flat.curCell = S.WATER;
  const waterCol = hexToRgb('#3f7478');
  (data.w || []).forEach((rings) => {
    addFlatPolygon(flat, rings.map((r) => ringPts(r, ox, oz)), Y.water, waterCol);
  });

  // Ufer: Mauerkrone aus Stein oder Böschung, davor Schattenkante und heller Wassersaum
  const waters = (data.w || []).map((rings) => rings.map((r) => ringPts(r, ox, oz))).filter((r) => r[0].length >= 3);
  const greens = (data.g || []).filter(([kind]) => kind <= 3).map(([, rings]) => rings.map((r) => ringPts(r, ox, oz))).filter((r) => r[0].length >= 3);
  // kleine Aussparungen im Wasser sind Brückenpfeiler: Steinsockel statt Ufer
  flat.curCell = S.BRICK;
  waters.forEach((rings) => {
    for (let i = rings.length - 1; i > 0; i--) {
      if (Math.abs(signedArea(rings[i])) > 400) continue;
      addFlatPolygon(flat, [rings[i]], Y.water + 0.03, hexToRgb('#887b6d'));
      rings.splice(i, 1);
    }
  });
  // Pfeiler auf einer Kachelgrenze schneiden nur eine Kerbe in den Außenring
  const notches = waters.flatMap((rings) => pierNotches(rings[0], ox, oz, TILE));
  notches.forEach((n) => addFlatPolygon(flat, [n], Y.water + 0.03, hexToRgb('#887b6d')));
  const inNotch = (e) => notches.some((n) => n.includes(e.a) && n.includes(e.b));
  const shores = shoreEdges(waters, greens, ox, oz).filter((e) => !inNotch(e));
  const strip = (e, off, width, y, hex, code) => {
    const sh = (p) => ({ x: p.x + e.nx * off, y: p.y + e.nz * off });
    flat.curCell = code;
    addRibbon(flat, [sh(e.a), sh(e.b)], width, y, hexToRgb(hex), false);
  };
  shores.forEach((e) => {
    strip(e, -1.35, 0.35, Y.water + 0.008, '#94bda8', S.PLAIN);
    strip(e, -0.55, 1.2, Y.water + 0.012, e.green ? '#4a4a2c' : '#4b3a30', e.green ? S.PLAIN : S.BRICK);
    strip(e, 0.35, 0.8, Y.water + 0.02, e.green ? '#8b7f4d' : '#b9aa94', e.green ? S.GRASS : S.SIDEWALK);
  });

  // Gleise
  const ballast = hexToRgb('#7d746a');
  const railCol = hexToRgb('#3b3b3b');
  const viaductCol = hexToRgb('#8a5a44');
  (data.l || []).forEach(([type, elevated, f]) => {
    const pts = ringPts(f, ox, oz);
    if (pts.length < 2) return;
    const elev = type === 2 && elevated ? 7.0 : 0;
    const y = elev > 0 ? elev : (type === 3 ? Y.tram : Y.rail);
    flat.curCell = S.BALLAST;
    if (type !== 3 && elev === 0) addRibbon(flat, pts, 3.6, Y.rail, ballast, true);
    if (elev > 0) {
      roofs.curCell = S.BRICK;
      // Hochbahn-Viadukt (z. B. U1 Kreuzberg)
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const dx = b.x - a.x, dz = b.y - a.y;
        const len = Math.hypot(dx, dz);
        if (len < 0.1) continue;
        const yaw = Math.atan2(dx, dz);
        addBox(roofs, (a.x + b.x) / 2, elev - 0.6, (a.y + b.y) / 2, 4.2, 1.2, len + 0.3, yaw, viaductCol);
        for (let s = 0; s < len; s += 18) {
          const px = a.x + (dx / len) * s, pz = a.y + (dz / len) * s;
          addBox(roofs, px, (elev - 1.2) / 2, pz, 0.7, elev - 1.2, 0.7, yaw, viaductCol);
        }
      }
    }
    flat.curCell = S.PLAIN;
    const gauge = 1.435 / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dz = b.y - a.y;
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const nx = (-dz / len) * gauge, nz = (dx / len) * gauge;
      [-1, 1].forEach((sgn) => {
        addRibbon(flat, [{ x: a.x + nx * sgn, y: a.y + nz * sgn }, { x: b.x + nx * sgn, y: b.y + nz * sgn }], 0.12, y + 0.01, railCol, false);
      });
    }
    const wp = new Float32Array(pts.length * 2);
    pts.forEach((p, i) => { wp[i * 2] = p.x; wp[i * 2 + 1] = p.y; });
    rails.push({ t: type, e: elev, pts: wp });
  });

  // Straßen: erst Gehwege, dann Fahrbahnen, dann Markierungen
  const sidewalkCol = hexToRgb('#a08f79');
  const curbCol = hexToRgb('#b9aa94');
  const markCol = hexToRgb('#d8cba8');
  const parsedRoads = (data.r || []).map(([code, nameIdx, width, bridge, f]) => ({
    code, name: nameIdx >= 0 ? data.n[nameIdx] : null, width, bridge, pts: ringPts(f, ox, oz)
  }));
  parsedRoads.forEach((r) => {
    if (r.code >= 2 && r.code <= 6 && !r.bridge) {
      flat.curCell = S.SIDEWALK;
      addRibbon(flat, r.pts, r.width + (r.code === 6 ? 2.0 : (r.code <= 4 ? 9.0 : 6.5)), Y.sidewalk, sidewalkCol, true);
    }
  });
  // Bordstein: heller Saum zwischen Gehweg und Fahrbahn
  parsedRoads.forEach((r) => {
    if (r.code >= 2 && r.code <= 5 && !r.bridge) {
      flat.curCell = S.PLAIN;
      addRibbon(flat, r.pts, r.width + 0.6, Y.curb, curbCol, true);
    }
  });
  parsedRoads.forEach((r) => {
    const y = r.code >= 7 ? Y.foot : Y.road + (8 - r.code) * 0.006;
    flat.curCell = r.code >= 7 ? S.COBBLE : S.ASPHALT;
    addRibbon(flat, r.pts, r.width, y, hexToRgb(ROAD_COLORS[r.code]), true);
    flat.curCell = S.MARKING;
    if (r.code >= 1 && r.code <= 4 && r.width >= 9) addDashes(flat, r.pts, Y.marking, markCol);
    const wp = new Float32Array(r.pts.length * 2);
    r.pts.forEach((p, i) => { wp[i * 2] = p.x; wp[i * 2 + 1] = p.y; });
    roads.push({ c: r.code, n: r.name, w: r.width, pts: wp });
  });

  // Gebäude
  const roadGrid = new RoadGrid(parsedRoads);
  const houses = (data.b || []).map(([h, minH, btype, ringsFlat, ex]) => {
    const rings = ringsFlat.map((r) => ringPts(r, ox, oz)).filter((r) => r.length >= 3);
    if (!rings.length) return null;
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    rings[0].forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minZ) minZ = p.y;
      if (p.y > maxZ) maxZ = p.y;
    });
    const n = rings[0].length;
    const site = siteAt(rings[0].reduce((s, p) => s + p.x, 0) / n, rings[0].reduce((s, p) => s + p.y, 0) / n, h);
    return {
      h, minH, btype, ex: ex || {}, rings, bb: [minX, minZ, maxX, maxZ], site: SITES[site],
      id: site >= 0 ? LANDMARK_ID + site : buildingId(rings[0][0].x, rings[0][0].y)
    };
  }).filter(Boolean);
  // Schwebende Gebäudeteile (Erker, Aufbauten) gehören zum Haus darunter und werden mit ihm aufgeschnitten
  houses.forEach((p) => {
    if (p.minH < 2.2) return;
    const x = (p.bb[0] + p.bb[2]) / 2, z = (p.bb[1] + p.bb[3]) / 2;
    const below = houses.find((o) => o.minH < 2.2 && x > o.bb[0] && x < o.bb[2] && z > o.bb[1] && z < o.bb[3] && pointInRing2(x, z, o.rings[0]));
    if (below) p.id = below.id;
  });
  houses.forEach(({ h, minH, btype, ex, rings, bb, id, site }) => {
    walls.curBld = roofs.curBld = id;
    roofs.curAxis = site ? STONE_CAP : houseAxis(rings[0]);
    if (!site) addBuilding(walls, roofs, rings, h, minH, btype, ex, roadGrid, shops);
    else if (site.style) addStyled(roofs, rings, h, minH, site.style);
    if (minH < 2.2) {
      const rf = rings.map((r) => {
        const a = new Float32Array(r.length * 2);
        r.forEach((p, i) => { a[i * 2] = p.x; a[i * 2 + 1] = p.y; });
        return a;
      });
      collision.push({ bb, rings: rf, h, id });
    }
  });
  walls.curBld = roofs.curBld = roofs.curAxis = 0;

  // Bäume: echte Einzelbäume + zufällige Bäume in Parks/Wäldern
  const trees = new Buf(false, true, true);
  const treeAt = [];                       // Standorte [x, z, …], damit Figuren nicht unter Kronen verschwinden
  const tr = data.t || [];
  for (let i = 0; i < tr.length; i += 3) {
    const x = ox + tr[i] / 10, z = oz + tr[i + 1] / 10;
    if (inClearing(x, z)) continue;
    addTree(trees, x, z, tr[i + 2], hash(x, z));
    treeAt.push(x, z);
  }
  let budget = 1800;
  (data.g || []).forEach(([kind, ringsF]) => {
    if (kind !== 0 && kind !== 1 && kind !== 2) return;
    const rings = ringsF.map((r) => ringPts(r, ox, oz));
    const outer = rings[0];
    const area = Math.abs(signedArea(outer));
    if (area < 150) return;
    const density = kind === 1 ? 1 / 90 : (kind === 2 ? 1 / 260 : 1 / 320);
    let n = Math.min(budget, Math.round(area * density));
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    outer.forEach((p) => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.y); maxZ = Math.max(maxZ, p.y); });
    let tries = 0;
    let seed = Math.floor(hash(minX, minZ) * 1e9);
    const rnd = () => { seed = (seed * 16807 + 7) % 2147483647; return seed / 2147483647; };
    while (n > 0 && tries++ < n * 4 + 20) {
      const x = minX + rnd() * (maxX - minX), z = minZ + rnd() * (maxZ - minZ);
      if (!pointInRing2(x, z, outer)) continue;
      let inHole = false;
      for (let hI = 1; hI < rings.length; hI++) if (pointInRing2(x, z, rings[hI])) { inHole = true; break; }
      if (inHole) continue;
      const height = kind === 1 ? 16 + rnd() * 10 : 0, form = rnd();
      if (!inClearing(x, z)) { addTree(trees, x, z, height, form); treeAt.push(x, z); }
      n--; budget--;
    }
  });

  // Straßenrequisiten: nur freie Stellen neben Fahrbahnen und außerhalb von Gebäuden
  const free = (x, z, rand) => roadGrid.classNear(x, z, rand) === 99
    && !collision.some((c) => x > c.bb[0] && x < c.bb[2] && z > c.bb[1] && z < c.bb[3] && pointInFlat(x, z, c.rings[0]));
  const props = placeProps({ roads: parsedRoads, shops, shores, parks: greens, free, bounds: [ox, oz, ox + TILE, oz + TILE] });

  return {
    key,
    props,
    trees: trees.out(),
    treeAt: new Float32Array(treeAt),
    walls: walls.out(),
    roofs: roofs.out(),
    flat: flat.out(),
    // Wasserflächen für Abfragen: Außenring und Inseln in Weltmetern
    water: waters.map((rings) => {
      const x = rings[0].map((p) => (Array.isArray(p) ? p[0] : p.x)), z = rings[0].map((p) => (Array.isArray(p) ? p[1] : p.y ?? p.z));
      return { bb: [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)], rings: rings.map((r) => Float32Array.from(r.flatMap((p) => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y ?? p.z])))) };
    }),
    collision,
    roads,
    rails
  };
}

function pointInFlat(x, z, r) {
  let inside = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (((r[i + 1] > z) !== (r[j + 1] > z)) && (x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i])) inside = !inside;
  }
  return inside;
}

function transferables(res) {
  const list = [res.props.buffer, res.treeAt.buffer];
  ['walls', 'roofs', 'flat', 'trees'].forEach((k) => {
    const b = res[k];
    [b.pos, b.nrm, b.uv, b.col, b.cell, b.bld, b.idx].forEach((a) => { if (a) list.push(a.buffer); });
  });
  res.collision.forEach((c) => c.rings.forEach((r) => list.push(r.buffer)));
  res.roads.forEach((r) => list.push(r.pts.buffer));
  res.rails.forEach((r) => list.push(r.pts.buffer));
  return list;
}

self.onmessage = async (e) => {
  const { key, url } = e.data;
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const res = buildTile(key, data);
    self.postMessage({ ok: true, res }, transferables(res));
  } catch (err) {
    self.postMessage({ ok: false, key, error: String(err) });
  }
};
