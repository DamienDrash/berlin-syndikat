// Verteilt Straßenrequisiten entlang echter Straßen und Läden. Ohne Three.js: läuft im Worker und in Tests.
// Ergebnis: flaches Array [Typ, x, z, Drehung, Breitenfaktor, Hauskennung, ...]; Requisiten blicken nach +z.

export const PROP = {
  LATERNE: 0, POLLER: 1, KUEBEL: 2, KISTEN: 3, OBST: 4, TONNEN: 5, STROMKASTEN: 6, LITFASS: 7, MARKISE: 8, BANK: 9,
  MARKISE_GRUEN: 10, MARKISE_OCKER: 11, BEET: 12, BUSCH: 13, SCHILF: 14, GELAENDER: 15, PAPIERKORB: 16
};
export const MARKISEN = [PROP.MARKISE, PROP.MARKISE_GRUEN, PROP.MARKISE_OCKER];
export const PROP_STRIDE = 6;
const LAMP_GAP = 26;

export function inRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a.y > z) !== (b.y > z) && x < (b.x - a.x) * (z - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
const inPark = (parks, x, z) => parks.some((r) => inRing(x, z, r[0]) && !r.slice(1).some((h) => inRing(x, z, h)));

// Liegt (x, z) auf einem Fußweg? (Fahrbahnen prüft free)
function nearPath(roads, x, z) {
  return roads.some((rd) => rd.code >= 6 && rd.pts.some((a, i) => {
    const b = rd.pts[i + 1];
    if (!b) return false;
    const dx = b.x - a.x, dz = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz + 1e-9)));
    return Math.hypot(x - a.x - t * dx, z - a.y - t * dz) < rd.width / 2 + 1.2;
  }));
}

export function hash2(x, z) {
  let h = Math.imul(Math.round(x * 10), 0x85ebca6b) ^ Math.imul(Math.round(z * 10) + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967295;
}

// roads: [{ code, width, bridge, pts: [{x, y}] }], shops: [{ id, x, z, nx, nz, len, bays }]
// free(x, z, rand): Stelle liegt weder auf einer Fahrbahn noch in einem Gebäude
// shores: [{ a, b, nx, nz, len, green }] Normale an Land, parks: [[Außenring, ...Löcher]] mit {x, y}
export function placeProps({ roads, shops, shores = [], parks = [], free, bounds }) {
  const out = [];
  const taken = [];
  const inside = (x, z) => x >= bounds[0] && x < bounds[2] && z >= bounds[1] && z < bounds[3];
  const put = (type, x, z, yaw, w = 1, gap = 1.4, bld = 0) => {
    if (!inside(x, z)) return false;
    if (gap > 0) {
      if (!free(x, z, 0.35)) return false;
      for (let i = taken.length - 1; i >= 0; i--) if (Math.hypot(taken[i][0] - x, taken[i][1] - z) < Math.max(gap, taken[i][2])) return false;
      taken.push([x, z, gap]);
    }
    out.push(type, x, z, yaw, w, bld);
    return true;
  };

  // Läden: Markise je Fensterachse, davor Auslagen direkt an der Hauswand
  shops.forEach((s) => {
    const ux = -s.nz, uz = s.nx;
    const yaw = Math.atan2(s.nx, s.nz);
    const bw = s.len / s.bays;
    const h = hash2(s.x, s.z);
    const awning = MARKISEN[Math.floor(h * 97) % 3];
    for (let i = 0; i < s.bays; i++) {
      const o = (i + 0.5) * bw - s.len / 2;
      const cx = s.x + ux * o, cz = s.z + uz * o;
      const r = hash2(cx, cz);
      if (h < 0.8) put(awning, cx + s.nx * 0.02, cz + s.nz * 0.02, yaw, bw / 3.4, 0, s.id || 0);
      const px = cx + s.nx * 1.0, pz = cz + s.nz * 1.0;
      if (r < 0.17) put(PROP.OBST, px, pz, yaw, 1, 1.6);
      else if (r < 0.32) put(PROP.KISTEN, px, pz, yaw, 1, 1.6);
      else if (r < 0.52) put(PROP.KUEBEL, px, pz, yaw, 1, 1.4);
      else if (r < 0.59) put(PROP.TONNEN, px, pz, yaw, 1, 1.6);
    }
  });

  roads.forEach((rd) => {
    if (rd.bridge || rd.code < 2 || rd.code > 5) return;
    const p = rd.pts;
    let walked = LAMP_GAP * hash2(p[0].x, p[0].y);
    let side = 1;
    for (let i = 0; i < p.length - 1; i++) {
      const dx = p[i + 1].x - p[i].x, dz = p[i + 1].y - p[i].y;
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const ux = dx / len, uz = dz / len;
      let s = LAMP_GAP - walked;
      while (s < len) {
        // abwechselnde Straßenseiten; ist eine belegt, die andere versuchen
        for (const sd of [side, -side]) {
          const nx = -uz * sd, nz = ux * sd, off = rd.width / 2 + 0.75;
          if (put(PROP.LATERNE, p[i].x + ux * s + nx * off, p[i].y + uz * s + nz * off, Math.atan2(-nx, -nz), 1, 7)) break;
        }
        side = -side;
        // zwischen zwei Laternen steht noch etwas am Gehwegrand
        const m = s + LAMP_GAP / 2;
        if (m < len) {
          const nx = -uz * side, nz = ux * side, off = rd.width / 2 + 0.8;
          const x = p[i].x + ux * m + nx * off, z = p[i].y + uz * m + nz * off;
          const r = hash2(x, z), yaw = Math.atan2(nx, nz);
          if (r < 0.36) {
            for (let k = -1; k <= 2; k++) put(PROP.POLLER, x + ux * k * 1.8, z + uz * k * 1.8, yaw, 1, 1.2);
          } else if (r < 0.52) put(PROP.BANK, x + nx * 0.4, z + nz * 0.4, yaw, 1, 2);
          else if (r < 0.66) put(PROP.STROMKASTEN, x + nx * 0.3, z + nz * 0.3, yaw, 1, 2);
          else if (r < 0.76) put(PROP.KUEBEL, x, z, yaw, 1, 2);
          else if (r < 0.84) put(PROP.TONNEN, x + nx * 0.3, z + nz * 0.3, yaw + Math.PI, 1, 2);
          else if (r < 0.89 && rd.code <= 4) put(PROP.LITFASS, x + nx * 0.9, z + nz * 0.9, yaw, 1, 3);
        }
        s += LAMP_GAP;
      }
      walked = len - (s - LAMP_GAP);
    }
  });

  // Wege in Parks und Fußgängerzonen: Laternen, Bänke, Beete, Papierkörbe
  roads.forEach((rd) => {
    if (rd.bridge || rd.code < 7) return;
    const p = rd.pts;
    const plaza = rd.code === 7 && rd.width >= 4.5;
    let next = 6, at = 0, k = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const dx = p[i + 1].x - p[i].x, dz = p[i + 1].y - p[i].y;
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      while (next < at + len) {
        const s = next - at, sd = k % 2 ? 1 : -1;
        const nx = -dz / len * sd, nz = dx / len * sd, off = rd.width / 2 + 0.7;
        const x = p[i].x + dx / len * s + nx * off, z = p[i].y + dz / len * s + nz * off;
        next += 9; k += 1;
        if (!plaza && !inPark(parks, x, z)) continue;
        const yaw = Math.atan2(-nx, -nz), r = hash2(x, z);
        if (k % 3 === 0) put(PROP.LATERNE, x, z, yaw, 1, 9);
        else if (r < 0.42) { put(PROP.BANK, x, z, yaw, 1, 2.4); if (r < 0.2) put(PROP.PAPIERKORB, x + dx / len * 1.9, z + dz / len * 1.9, yaw, 1, 1.2); }
        else if (r < 0.7) put(plaza ? PROP.KUEBEL : PROP.BEET, x + nx * 0.6, z + nz * 0.6, yaw, 1, 2.6);
        else if (plaza && r < 0.76) put(PROP.LITFASS, x + nx * 0.4, z + nz * 0.4, yaw, 1, 4);
      }
      at += len;
    }
  });

  // Büsche locker über die Wiesen verteilt, auf festem Raster je Weltkoordinate
  parks.forEach((rings) => {
    const xs = rings[0].map((q) => q.x), zs = rings[0].map((q) => q.y);
    const STEP = 13;
    for (let gx = Math.floor(Math.min(...xs) / STEP); gx * STEP < Math.max(...xs); gx++) {
      for (let gz = Math.floor(Math.min(...zs) / STEP); gz * STEP < Math.max(...zs); gz++) {
        const r = hash2(gx * 3.1, gz * 7.7);
        if (r > 0.4) continue;
        const x = (gx + hash2(gz, gx * 1.7)) * STEP, z = (gz + hash2(gx * 2.3, gz)) * STEP;
        if (inPark([rings], x, z) && !nearPath(roads, x, z)) put(PROP.BUSCH, x, z, r * 15, 0.8 + r, 2.4);
      }
    }
  });

  // Ufer: an Grünflächen Schilf im Wasser, sonst Geländer auf der Mauerkrone
  shores.forEach((e) => {
    const ux = (e.b.x - e.a.x) / e.len, uz = (e.b.y - e.a.y) / e.len, yaw = Math.atan2(e.nx, e.nz);
    const n = Math.max(1, Math.round(e.len / 3));
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * (e.len / n);
      const x = e.a.x + ux * s, z = e.a.y + uz * s, r = hash2(x, z);
      if (!inside(x, z) || !free(x, z, 1)) continue;
      if (!e.green) put(PROP.GELAENDER, x + e.nx * 0.5, z + e.nz * 0.5, yaw, e.len / n / 3, 0);
      else if (r < 0.4) put(PROP.SCHILF, x - e.nx * 0.7, z - e.nz * 0.7, yaw, 0.8 + r, 0);
    }
  });
  return new Float32Array(out);
}
