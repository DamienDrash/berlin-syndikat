// Echte Berlin-Geografie: 1 Welteinheit = 1 Meter.
// Lokale equirektangulare Projektion um LAT0/LON0, identisch zu tools/build_osm.py.
// x = Osten, z = Süden (Norden ist -z). Geodaten: (c) OpenStreetMap-Mitwirkende, ODbL.

import { t } from '../i18n/index.js';

export const LAT0 = 52.515;
export const LON0 = 13.40;
const PHI = (LAT0 * Math.PI) / 180;
export const M_PER_DEG_LAT = 111132.92 - 559.82 * Math.cos(2 * PHI) + 1.175 * Math.cos(4 * PHI);
export const M_PER_DEG_LON = 111412.84 * Math.cos(PHI) - 93.5 * Math.cos(3 * PHI);

// Übersichtsdaten werden beim Start geladen (loadOverview), nicht ins Bundle gepackt
export const OSM_OVERVIEW = { districts: {}, roads: [], water: [], green: [], rail: [], tiles: [], tile: 500 };
export let TILE_SIZE = 500;

export function geoToWorld(lat, lon) {
  return {
    x: (lon - LON0) * M_PER_DEG_LON,
    z: -(lat - LAT0) * M_PER_DEG_LAT
  };
}

export function worldToGeo(x, z) {
  return { lat: LAT0 - z / M_PER_DEG_LAT, lon: LON0 + x / M_PER_DEG_LON };
}

// Flache [x0,z0,x1,z1,...] -> [{x,z}]
export function flatToPts(flat) {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push({ x: flat[i], z: flat[i + 1] });
  return pts;
}

// Echte Bezirksgrenzen (OSM admin_level=9) in Weltkoordinaten: id -> [ [outerRing, ...holes], ... ]
export const BERLIN_DISTRICT_POLYGONS = {};

// Ausdehnung der Stadt (für Kamera- und Spielergrenzen)
export const BERLIN_BOUNDS = { minX: -20000, maxX: 20000, minZ: -20000, maxZ: 20000 };

// Übersicht laden (mit Fortschritt) und abgeleitete Daten berechnen
export async function loadOverview(onProgress = () => {}) {
  const url = new URL('osm/overview.json', document.baseURI).href;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(t('Kartendaten nicht ladbar (HTTP {status})', { status: resp.status }));
  const total = Number(resp.headers.get('content-length')) || 0;
  let text;
  if (resp.body && total) {
    const reader = resp.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress(Math.min(1, got / total));
    }
    const all = new Uint8Array(got);
    let o = 0;
    chunks.forEach((c) => { all.set(c, o); o += c.length; });
    text = new TextDecoder().decode(all);
  } else {
    text = await resp.text();
  }
  onProgress(1);
  applyOverview(JSON.parse(text));
}

export function applyOverview(overview) {
  Object.assign(OSM_OVERVIEW, overview);
  TILE_SIZE = overview.tile;
  Object.entries(overview.districts).forEach(([id, polys]) => {
    BERLIN_DISTRICT_POLYGONS[id] = polys.map((rings) => rings.map(flatToPts));
  });
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  Object.values(BERLIN_DISTRICT_POLYGONS).forEach((polys) => polys.forEach((rings) => rings[0].forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  })));
  Object.assign(BERLIN_BOUNDS, { minX, maxX, minZ, maxZ });
}

export const BERLIN_LANDMARKS = {
  fernsehturm:     { lat: 52.52085, lon: 13.40944, name: 'Fernsehturm' },
  brandenburger:   { lat: 52.51628, lon: 13.37770, name: 'Brandenburger Tor' },
  siegessaeule:    { lat: 52.51452, lon: 13.35010, name: 'Siegessäule' },
  oberbaum:        { lat: 52.50184, lon: 13.44563, name: 'Oberbaumbrücke' },
  tempelhoferFeld: { lat: 52.47300, lon: 13.40300, name: 'Tempelhofer Feld' },
  gedaechtnis:     { lat: 52.50482, lon: 13.33500, name: 'Gedächtniskirche / Ku\'damm' },
  zitadelle:       { lat: 52.54140, lon: 13.21220, name: 'Zitadelle Spandau' },
  olympiastadion:  { lat: 52.51472, lon: 13.23950, name: 'Olympiastadion' }
};

// Flächenschwerpunkt des größten Teilpolygons
export function getPolygonCentroid(rings) {
  const pts = rings[0];
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const f = pts[j].x * pts[i].z - pts[i].x * pts[j].z;
    a += f;
    cx += (pts[j].x + pts[i].x) * f;
    cz += (pts[j].z + pts[i].z) * f;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-6) return { x: pts[0].x, z: pts[0].z };
  return { x: cx / (6 * a), z: cz / (6 * a) };
}

export function polygonArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j].x * pts[i].z - pts[i].x * pts[j].z;
  return a / 2;
}

export function pointInPolygon(x, z, worldPts) {
  let inside = false;
  for (let i = 0, j = worldPts.length - 1; i < worldPts.length; j = i++) {
    const xi = worldPts[i].x, zi = worldPts[i].z;
    const xj = worldPts[j].x, zj = worldPts[j].z;
    const intersect = ((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// Punkt in Polygon mit Löchern ([outer, ...holes])
export function pointInRings(x, z, rings) {
  if (!pointInPolygon(x, z, rings[0])) return false;
  for (let h = 1; h < rings.length; h++) if (pointInPolygon(x, z, rings[h])) return false;
  return true;
}

export function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz + 1e-9;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  return Math.hypot(px - cx, pz - cz);
}
