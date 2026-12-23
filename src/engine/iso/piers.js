import { inRing } from './propPlacement.js';

const ringArea = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p.x * q.y - q.x * p.y; }, 0)) / 2;

// Kleine Landkerben im Wasserring, deren beide Enden auf derselben Kachelkante liegen: angeschnittene Brückenpfeiler.
// Ergebnis: je Kerbe die Eckpunkte des Pfeilerstücks
export function pierNotches(ring, ox, oz, size) {
  const n = ring.length, out = [];
  const side = (p) => [Math.abs(p.x - ox) < 0.3, Math.abs(p.x - ox - size) < 0.3, Math.abs(p.y - oz) < 0.3, Math.abs(p.y - oz - size) < 0.3];
  const sides = ring.map(side);
  for (let i = 0; i < n; i++) {
    if (!sides[i].some(Boolean) || sides[(i + 1) % n].some(Boolean)) continue;
    const part = [ring[i]];
    let len = 0, j = i;
    do {
      const a = ring[j % n], b = ring[(j + 1) % n];
      len += Math.hypot(b.x - a.x, b.y - a.y);
      part.push(b); j++;
    } while (!sides[j % n].some(Boolean) && len < 90 && j - i < n);
    const k = sides[i].findIndex((v, q) => v && sides[j % n][q]);
    const a = part[0], b = part[part.length - 1], chord = Math.hypot(b.x - a.x, b.y - a.y);
    if (k < 0 || len >= 90 || chord > 40 || part.length < 3 || ringArea(part) > 400) continue;
    // Land oder Wasser? Knapp innerhalb der Kachel, mitten auf der Sehne nachsehen
    const x = (a.x + b.x) / 2 + (k === 0 ? 0.6 : k === 1 ? -0.6 : 0), z = (a.y + b.y) / 2 + (k === 2 ? 0.6 : k === 3 ? -0.6 : 0);
    if (!inRing(x, z, ring)) out.push(part);
  }
  return out;
}
