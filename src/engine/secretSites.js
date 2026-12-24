import * as THREE from 'three';
import { Kit } from './iso/propKit.js';
import { S } from './iso/surfaceCodes.js';
import { CAMERA_SITES, FIND_SITES } from './secrets.js';
import { TILE, stickerPixels } from '../data/secrets/spatz.js';
import { besideRoad } from './storySteps.js';
import { sfx } from './sound.js';
import { t } from '../i18n/index.js';

// Verstecktes auf der Straße: steht nur in der Nähe in der Szene und verschwindet, wenn es erledigt ist.
const SEE = 170, THROW = 13, GRAB = 3.4, FLIGHT = 0.45, HEAD = 4.6;

// Mast mit gelbem Hinweisschild und zwei Kameraköpfen, damit man ihn nicht mit einer Laterne verwechselt
function cameraKit(broken) {
  const k = new Kit(), steel = '#54564f';
  k.box(0.7, 0.4, 0.7, 0, 0, 0, '#6d6a60', S.STONE).cyl(0.13, 0.18, 4.9, 0, 0.4, 0, steel, S.METAL, 6);
  k.box(0.95, 0.75, 0.1, 0, 2.3, 0.2, '#f0c030').box(0.5, 0.28, 0.05, -0.04, 2.55, 0.27, '#1d1d1a').box(0.14, 0.18, 0.05, 0.28, 2.6, 0.27, '#1d1d1a');
  k.box(2.1, 0.16, 0.16, 0, HEAD + 0.55, 0, steel, S.METAL);
  [-1, 1].forEach((side) => {
    const x = side * 0.85;
    if (broken) { k.box(0.5, 0.45, 0.95, x, HEAD - 0.55, 0.15, '#3b3a34', S.METAL, side * 0.4, 1.0).box(0.06, 0.5, 0.06, x, HEAD + 0.1, 0.05, '#1d1d1a'); return; }
    const head = new Kit().box(0.66, 0.6, 1.4, 0, 0, 0.3, '#ece5d2', S.METAL).box(0.78, 0.1, 1.6, 0, 0.6, 0.36, '#8e887a', S.METAL)
      .box(0.46, 0.42, 0.12, 0, 0.09, 1.03, '#16232b').box(0.2, 0.2, 0.12, 0.2, 0.36, 1.06, '#ff3a2a', S.GLOW);
    k.put(head, x, HEAD - 0.1, 0, side * 0.75);
  });
  return k;
}

const TAPE_COLORS = ['#c2352a', '#3a659a', '#f2bd48', '#5e958c', '#875180', '#d9922c', '#7f9244', '#e6d6b2'];

// Kassette auf einer umgedrehten Kiste, übergroß wie alle wichtigen Dinge im Spiel
export function tapeKit(i, scale = 1) {
  const s = scale, k = new Kit();
  k.box(1.1 * s, 0.7 * s, 0.16 * s, 0, 0, 0, '#26221f').box(0.94 * s, 0.4 * s, 0.05 * s, 0, 0.24 * s, 0.09 * s, TAPE_COLORS[i % TAPE_COLORS.length]).box(0.78 * s, 0.09 * s, 0.05 * s, 0, 0.5 * s, 0.11 * s, '#fbf1d6');
  [-0.22, 0.22].forEach((x) => k.cyl(0.1 * s, 0.1 * s, 0.05 * s, x * s, 0.24 * s, 0.13 * s, '#fbf1d6', S.PLAIN, 8, 'z'));
  return k;
}

// Verteilerkasten am Gehweg mit einem Aufkleber von Spatz
function boxKit(i, taken) {
  const k = new Kit().box(1.7, 0.2, 0.8, 0, 0, 0, '#5f5a50', S.STONE).box(1.5, 1.7, 0.6, 0, 0.2, 0, '#7f8a78', S.METAL).box(1.62, 0.12, 0.72, 0, 1.9, 0, '#5c6658', S.METAL).box(0.05, 1.5, 0.04, 0.68, 0.3, 0.3, '#3b4238');
  if (taken) return k.box(1.0, 1.0, 0.03, -0.08, 0.6, 0.3, '#8d9886');
  k.box(1.24, 1.24, 0.03, -0.08, 0.5, 0.3, '#fbf1d6');
  const q = 1.08 / TILE;
  stickerPixels(i).forEach((row, y) => row.forEach((c, x) => k.box(q, q, 0.03, -0.08 + (x - TILE / 2 + 0.5) * q, 0.58 + (TILE - 1 - y) * q, 0.33, c)));
  return k;
}

export class SecretSites {
  constructor(world, book, cb) {
    Object.assign(this, { world, book, cb });
    this.live = new Map();
    this.scanT = 0;
    this.geo = {};
    this.stone = new THREE.Mesh(new Kit().box(0.28, 0.24, 0.26, 0, -0.12, 0, '#8e887a', S.STONE).geometry(), world.tileMats.flat);
    this.stone.visible = false;
    world.scene.add(this.stone);
    this.flight = null;
  }

  _geometry(broken) { const k = broken ? 'aus' : 'an'; return this.geo[k] || (this.geo[k] = cameraKit(broken).geometry()); }

  _scan() {
    const w = this.world, p = w.player.pos;
    this.live.forEach((l, id) => {
      if (Math.hypot(l.x - p.x, l.z - p.z) < SEE + 40) return;
      w.scene.remove(l.mesh);
      if (l.site.kind !== 'cam') l.mesh.geometry.dispose();
      this.live.delete(id);
    });
    FIND_SITES.forEach((f) => {
      if (this.live.has(f.id) || Math.hypot(f.x - p.x, f.z - p.z) > SEE || (f.kind === 'tape' && this.book.has(f)) || !w.tiles.isLoadedAt(f.x, f.z)) return;
      this._place(f, this._findGeometry(f), 6);
    });
    CAMERA_SITES.forEach((c) => {
      if (this.live.has(c.id) || Math.hypot(c.x - p.x, c.z - p.z) > SEE || !w.tiles.isLoadedAt(c.x, c.z)) return;
      this._place(c, this._geometry(Boolean(this.book.s.cams[c.id])), 8);
    });
  }

  _findGeometry(f) {
    if (f.kind === 'sticker') return boxKit(f.i, this.book.has(f)).geometry();
    return new Kit().box(1.2, 0.8, 0.9, 0, 0, 0, '#3a659a').box(1.24, 0.1, 0.94, 0, 0.35, 0, '#2b4c74').put(tapeKit(f.i, 1.1), 0, 0.8, 0).geometry();
  }

  _place(site, geometry, width) {
    const w = this.world, at = besideRoad(w, site.x, site.z, width);
    if (!at) return;
    const mesh = new THREE.Mesh(geometry, w.tileMats.flat);
    mesh.castShadow = true;
    mesh.position.set(at.x, 0.16, at.z);
    // Kameras schauen auf die Kreuzung, Fundstücke zur Bildschirmkamera, damit man sie erkennt
    mesh.rotation.y = site.kind === 'cam' ? Math.atan2(site.x - at.x, site.z - at.z) : (w.footYawAt(at.x, at.z) || 0);
    w.scene.add(mesh);
    this.live.set(site.id, { site, mesh, x: at.x, z: at.z, yaw: mesh.rotation.y });
  }

  // Neuer Spielstand: alles neu aufstellen
  reset() {
    this.live.forEach((l) => this.world.scene.remove(l.mesh));
    this.live.clear();
    this.flight = null;
    this.stone.visible = false;
    this.scanT = 0;
    this.cb.onReset();
  }

  _find() {
    const p = this.world.player;
    if (this.world.mode !== 'street' || p.inVehicle) return null;
    for (const l of this.live.values()) if (l.site.kind !== 'cam' && !this.book.has(l.site) && Math.hypot(l.x - p.pos.x, l.z - p.pos.z) < GRAB) return l;
    return null;
  }

  _target() {
    const p = this.world.player;
    if (this.world.mode !== 'street' || p.inVehicle || this.flight) return null;
    let best = null, bd = THROW;
    this.live.forEach((l) => {
      const d = Math.hypot(l.x - p.pos.x, l.z - p.pos.z);
      if (l.site.kind === 'cam' && !this.book.s.cams[l.site.id] && d < bd) { bd = d; best = l; }
    });
    return best;
  }

  hint() {
    const f = this._find();
    if (f) return { action: 'interact', text: f.site.kind === 'tape' ? t('Mixtape einstecken') : t('Aufkleber abziehen'), anchor: { x: f.x, y: 3.4, z: f.z } };
    const l = this._target();
    return l ? { action: 'interact', text: t('Stein auf die Kamera werfen'), anchor: { x: l.x, y: 6.4, z: l.z } } : null;
  }

  interact() {
    const f = this._find();
    if (f) { this._take(f); return true; }
    const l = this._target();
    if (!l) return false;
    const p = this.world.player;
    p.faceTowards(l.x, l.z);
    this.flight = { l, t: 0, x: p.pos.x, z: p.pos.z };
    return true;
  }

  _take(l) {
    const res = this.book.take(l.site.id);
    if (!res) return;
    this.world.player.faceTowards(l.x, l.z);
    l.mesh.geometry.dispose();
    if (l.site.kind === 'tape') { this.world.scene.remove(l.mesh); this.live.delete(l.site.id); } else l.mesh.geometry = boxKit(l.site.i, true).geometry();
    if (this.world.effects) this.world.effects.emit('spark', l.x, 1.6, l.z, 6, 0.4);
    this.cb.onFind(res);
  }

  // Schüsse: heile Kameras als Ziele melden
  rayTargets(test) {
    this.live.forEach((l) => { if (l.site.kind === 'cam' && !this.book.s.cams[l.site.id]) test(l.x, l.z, 0.8, { camera: l }); });
  }

  smash(l) {
    const res = this.book.breakCamera(l.site.id);
    if (!res) return;
    l.mesh.geometry = this._geometry(true);
    const fx = this.world.effects, x = l.x + Math.sin(l.yaw) * 0.7, z = l.z + Math.cos(l.yaw) * 0.7;
    if (fx) { fx.emit('glass', x, HEAD, z, 8, 0.6); fx.emit('spark', x, HEAD, z, 8, 0.6); }
    sfx.crash();
    this.cb.onCamera(res);
  }

  update(dt) {
    if (this.world.mode !== 'street') return;
    this.scanT -= dt;
    if (this.scanT <= 0) { this.scanT = 0.8; this._scan(); }
    const f = this.flight;
    if (!f) return;
    f.t += dt / FLIGHT;
    const u = Math.min(1, f.t);
    this.stone.visible = u < 1;
    this.stone.position.set(f.x + (f.l.x - f.x) * u, 1.6 + (HEAD - 1.6) * u + Math.sin(u * Math.PI) * 1.4, f.z + (f.l.z - f.z) * u);
    this.stone.rotation.set(u * 9, u * 5, 0);
    if (u >= 1) { this.flight = null; this.smash(f.l); }
  }
}
