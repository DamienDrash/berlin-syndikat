import { Kit } from '../propKit.js';
import { S } from '../surfaceCodes.js';

// Hülle aller Innenräume: Boden, zwei Wände, Tür links, Rohre, dunkles Nachbarhaus als Rahmen.
// Jeder Raum füllt sie mit Möbeln (k), Hindernissen (solids), Lichtinseln (lamps) und Leuten (people).
export const W = 14, D = 11, H = 4.9;   // Raummaße in Metern (zu den großen Figuren passend)
export const DOOR_Z = 3.5;              // Tür in der linken Wand

export class RoomBuild {
  constructor({ wall, wainscot, wainscotCode = S.BRICK, floor, floorCode, wallCode = S.PLASTER, trim = '#6b4128', door = '#5d4a2c', night = 0.2 }) {
    this.k = new Kit();
    this.solids = [];
    this.lamps = [];
    this.people = [];
    this.extras = [];                   // eigene Meshes: (scene) => void
    this.animate = null;                // (Zeit, bewegt) => void
    this.night = night;
    this.x0 = -W / 2;
    this.z0 = -D / 2;
    this.H = H;
    const { k, x0, z0 } = this;

    // aufgeschnittenes Haus ringsum: dieselbe Schnittfläche wie auf der Straße, mit Mauerzügen
    k.box(70, 0.3, 70, 0, -1.2, 0, '#1f130d', S.FLOOR);
    [[-13, 0.4, 46], [12.6, 0.4, 46]].forEach(([x, w, d]) => k.box(w, 0.5, d, x, -0.9, 0, '#44291b', S.BRICK));
    [-12.5, 11.8].forEach((z) => k.box(46, 0.5, 0.4, 0, -0.9, z, '#44291b', S.BRICK));

    k.box(W + 0.5, 0.5, D + 0.5, 0, -0.62, 0, '#3a2419', S.WOOD).box(W, 0.12, D, 0, -0.12, 0, floor, floorCode);
    const side = (len, x, z, rot) => {
      const n = new Kit();
      n.box(len, H, 0.35, 0, 0, -0.175, wall, wallCode);
      n.box(len, 1.45, 0.08, 0, 0, 0.04, wainscot, wainscotCode).box(len, 0.13, 0.18, 0, 1.45, 0.09, trim);
      n.box(len, 0.2, 0.12, 0, 0, 0.1, '#2f1e16').box(len + 0.36, 0.2, 0.5, 0, H, -0.12, '#44291b', S.WOOD);
      k.put(n, x, 0, z, rot);
    };
    side(W, 0, z0, 0);
    side(D, x0, 0, Math.PI / 2);
    k.cyl(0.1, 0.1, W, 0, H - 0.4, z0 + 0.22, '#7a5640', S.METAL, 6, 'x').cyl(0.1, 0.1, D, x0 + 0.22, H - 0.4, 0, '#7a5640', S.METAL, 6, 'z');
    k.cyl(0.13, 0.13, H - 0.6, 6.4, 0, z0 + 0.25, '#6c6157', S.METAL, 6);

    const d = new Kit();
    d.box(2.3, 3.5, 0.2, 0, 0, 0.05, '#2f1e16').box(1.9, 3.25, 0.14, 0, 0, 0.14, door, S.WOOD).box(0.14, 0.14, 0.14, 0.7, 1.5, 0.26, '#f2bd48');
    d.box(0.9, 0.3, 0.12, 0, 3.6, 0.1, '#7f9244', S.GLOW).box(1.7, 0.05, 1.1, 0, 0, 0.95, '#6b2f24', S.WOOD);
    k.put(d, x0, 0, DOOR_Z, Math.PI / 2);
  }

  // Leuchtröhre an der Wand
  tube(x, z, rot = 0, color = '#ffe9a0', y = 4.0) {
    const t = new Kit();
    t.box(3.3, 0.18, 0.2, 0, 0.1, 0, '#524942').box(3.1, 0.12, 0.16, 0, 0, 0.04, color, S.GLOW);
    this.k.put(t, x, y, z, rot);
    return this;
  }

  solid(x, z, w, d) { this.solids.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); return this; }

  // Möbel setzen und den Platz sperren
  place(kit, x, z, w, d, rot = 0) {
    this.k.put(kit, x, 0, z, rot);
    return this.solid(x, z, w, d);
  }

  person(x, z, h, look, dance = 0) {
    this.people.push({ x, z, h, look, dance });
    return this.solid(x, z, 0.9, 0.9);
  }
}
