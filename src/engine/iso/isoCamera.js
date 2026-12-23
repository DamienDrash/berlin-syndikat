// Rechenregeln der Iso-Kamera (ohne Three.js, damit sie testbar bleiben)

export const ISO_PITCH = Math.asin(1 / Math.sqrt(3)); // 35,26°: echte Isometrie, Achsen laufen mit 30° durchs Bild
export const ISO_ZOOM = 2.4;                          // ~46 m Bildhöhe zu Fuß

// Drehwinkel, bei dem eine Straße mit Richtung (dx, dz) genau 45° zur Blickrichtung steht.
// Von den möglichen Lösungen gewinnt die mit der kleinsten Abweichung von Norden (Bereich -45° bis +45°).
export function yawForStreet(dx, dz) {
  const q = Math.PI / 2;
  // Kamera-Drehwinkel y blickt nach (-sin y, -cos y); Straßenachse als Winkel im selben Maß
  let y = Math.atan2(dx, dz) + Math.PI / 4;
  y -= Math.round(y / q) * q;
  return y;
}

// Kameraposition auf das Pixelraster legen: Verschiebt sich das Bild nur um ganze Pixel,
// tasten Texturen und Kanten immer dieselben Weltpunkte ab und flimmern nicht.
export function snapToTexel(pos, right, up, sx, sy) {
  const r = pos.x * right.x + pos.y * right.y + pos.z * right.z;
  const u = pos.x * up.x + pos.y * up.y + pos.z * up.z;
  const ix = Math.round(r / sx), iy = Math.round(u / sy);
  const dr = ix * sx - r, du = iy * sy - u;
  pos.x += right.x * dr + up.x * du;
  pos.y += right.y * dr + up.y * du;
  pos.z += right.z * dr + up.z * du;
  return { ix, iy };
}

// Prägende Straßenrichtung um (x, z). segs: [[ax, az, bx, bz]]. Nahe und lange Stücke zählen mehr, Quer-
// straßen stützen sich gegenseitig (Winkel modulo 90°). Ergebnis ist die Richtung eines echten Stücks.
export function dominantStreet(segs, x, z, radius = 60) {
  let c = 0, s = 0;
  const near = [];
  segs.forEach(([ax, az, bx, bz]) => {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 6) return; // kurze Stücke in Kreuzungen sagen nichts über den Verlauf
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (len * len)));
    const d = Math.hypot(ax + k * dx - x, az + k * dz - z);
    if (d > radius) return;
    const a = 4 * Math.atan2(dx, dz), w = Math.min(len, 80) / (d + 6) ** 1.5;
    c += Math.cos(a) * w; s += Math.sin(a) * w;
    near.push([dx, dz, a, w]);
  });
  if (!near.length) return null;
  const mean = Math.atan2(s, c);
  let best = null, bs = -Infinity;
  near.forEach(([dx, dz, a, w]) => { const v = Math.cos(a - mean) + w * 0.02; if (v > bs) { bs = v; best = [dx, dz]; } });
  return best;
}
