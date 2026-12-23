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
