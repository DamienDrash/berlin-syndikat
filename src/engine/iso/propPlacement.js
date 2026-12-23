// Verteilt Straßenrequisiten entlang echter Straßen und Läden. Ohne Three.js: läuft im Worker und in Tests.
// Ergebnis: flaches Array [Typ, x, z, Drehung, Breitenfaktor, ...]; Requisiten blicken nach +z.

export const PROP = {
  LATERNE: 0, POLLER: 1, KUEBEL: 2, KISTEN: 3, OBST: 4, TONNEN: 5, STROMKASTEN: 6, LITFASS: 7, MARKISE: 8, BANK: 9,
  MARKISE_GRUEN: 10, MARKISE_OCKER: 11
};
export const MARKISEN = [PROP.MARKISE, PROP.MARKISE_GRUEN, PROP.MARKISE_OCKER];
export const PROP_STRIDE = 5;
const LAMP_GAP = 26;

export function hash2(x, z) {
  let h = Math.imul(Math.round(x * 10), 0x85ebca6b) ^ Math.imul(Math.round(z * 10) + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967295;
}

// roads: [{ code, width, bridge, pts: [{x, y}] }], shops: [{ x, z, nx, nz, len, bays }]
// free(x, z, rand): Stelle liegt weder auf einer Fahrbahn noch in einem Gebäude
export function placeProps({ roads, shops, free, bounds }) {
  const out = [];
  const taken = [];
  const inside = (x, z) => x >= bounds[0] && x < bounds[2] && z >= bounds[1] && z < bounds[3];
  const put = (type, x, z, yaw, w = 1, gap = 1.4) => {
    if (!inside(x, z)) return false;
    if (gap > 0) {
      if (!free(x, z, 0.35)) return false;
      for (let i = taken.length - 1; i >= 0; i--) if (Math.hypot(taken[i][0] - x, taken[i][1] - z) < Math.max(gap, taken[i][2])) return false;
      taken.push([x, z, gap]);
    }
    out.push(type, x, z, yaw, w);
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
      if (h < 0.8) put(awning, cx + s.nx * 0.02, cz + s.nz * 0.02, yaw, bw / 3.4, 0);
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
  return new Float32Array(out);
}
