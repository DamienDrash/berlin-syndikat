import { Vector3, Vector4 } from 'three';

// Entscheidet, welche Häuser vor der Spielfigur stehen, und senkt ihre Schnitthöhe weich ab.
export const MAX_CUTS = 10;
const CUT_Y = 1.3;                     // Sockel, der stehen bleibt (Meter)
const HOLD = 0.7;                      // so lange bleibt ein Haus nach dem letzten Treffer offen (s)
const ROOF_EXTRA = 6;                  // Dachaufbauten über der Gebäudehöhe

export class Cutaway {
  constructor() {
    this.slots = Array.from({ length: MAX_CUTS }, () => ({ id: 0, h: 0, y: 0, hold: 0 }));
    this.uniforms = {
      uCutPos: { value: new Vector3() },
      uCutDoor: { value: new Vector4(0, 0, 0, 0) },   // naher Raumeingang; w = Radius des Gucklochs in Bäumen
      uCutDir: { value: new Vector3(0, 1, 0) },
      uCutOn: { value: 0 },
      uCutId: { value: new Float32Array(MAX_CUTS) },
      uCutY: { value: new Float32Array(MAX_CUTS).fill(1e3) }
    };
    this._timer = 0;
    this._hits = new Map();
  }

  isCut(id) { return id > 0 && this.slots.some((s) => s.id === id); }

  // pos: Spielfigur, dir: Richtung zur Kamera, on: Straßenansicht ohne Cockpit
  // door: Raumeingang in der Nähe, auch er bleibt sichtbar
  update(dt, tiles, pos, dir, { on, wide = false, instant = false, door = null }) {
    const u = this.uniforms;
    u.uCutOn.value = on ? 1 : 0;
    u.uCutPos.value.set(pos.x, 1, pos.z);
    u.uCutDir.value.copy(dir);
    if (door) u.uCutDoor.value.set(door.x, 3.1, door.z, 3.3);
    else u.uCutDoor.value.w = 0;
    this._timer -= dt;
    if (this._timer <= 0) {
      this._timer = 0.12;
      this._hits.clear();
      if (on) this._collect(tiles, pos, dir, wide);
      if (on && door) this._collect(tiles, door, dir, false);
      this._hits.forEach((h, id) => {
        const s = this.slots.find((o) => o.id === id) || this.slots.find((o) => !o.id);
        if (!s) return;
        if (!s.id) { s.id = id; s.h = h; s.y = h + ROOF_EXTRA; }
        s.hold = HOLD;
      });
    }
    this.slots.forEach((s, i) => {
      if (s.id) {
        s.hold = on ? s.hold - dt : 0;
        const open = s.hold > 0;
        const top = s.h + ROOF_EXTRA;
        const goal = open ? CUT_Y : top;
        s.y = instant || !on ? goal : s.y + (goal - s.y) * Math.min(1, dt * 9);
        if (Math.abs(s.y - goal) < 0.05) s.y = goal;
        if (!open && s.y >= top - 0.3) s.id = 0;
      }
      u.uCutId.value[i] = s.id;
      u.uCutY.value[i] = s.y;
    });
  }

  // Verdeckt das Haus id von der Kamera aus die Stelle pos?
  hides(tiles, id, pos, dir) { return this._collect(tiles, pos, dir, false, new Map()).has(id); }

  // Sichtstrahlen von der Figur zur Kamera; auch etwas Straße daneben soll frei sein
  _collect(tiles, pos, dir, wide, hits = this._hits) {
    const flat = Math.hypot(dir.x, dir.z) || 1;
    const sx = -dir.z / flat, sz = dir.x / flat;
    const reach = dir.y > 0.05 ? Math.min(140, 70 / dir.y) : 140;
    const list = tiles.buildingsAlong(pos.x, pos.z, pos.x + dir.x * reach, pos.z + dir.z * reach, 7);
    if (!list.length) return hits;
    const side = wide ? [0, 2.5, -2.5, 6, -6] : [0, 1.4, -1.4, 4.5, -4.5];
    side.forEach((off) => {
      const bx = pos.x + sx * off, bz = pos.z + sz * off;
      // Beginnt ein Seitenstrahl schon in einem Haus, steht die Figur an dessen Fassade: Es verdeckt sie nicht
      const beside = new Map();
      if (off) tiles.collectHigher(bx, bz, 0, list, beside);
      const seen = beside.size ? new Map() : hits;
      for (let s = 0.8; s < reach; s += 1.4) {
        tiles.collectHigher(bx + dir.x * s, bz + dir.z * s, 0.4 + dir.y * s, list, seen);
      }
      if (beside.size) seen.forEach((h, id) => { if (!beside.has(id)) hits.set(id, Math.max(h, hits.get(id) || 0)); });
    });
    return hits;
  }
}
