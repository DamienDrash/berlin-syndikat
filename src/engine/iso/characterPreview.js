import * as THREE from 'three';
import { Crowd } from './figure.js';
import { Kit, PARTS } from './propKit.js';
import { S } from './surfaceCodes.js';
import { makeSurfaceMaterial, surfaceUniforms, withoutWeather } from './surface.js';
import { ISO_PITCH } from './isoCamera.js';
import { PixelPost } from './pixelPost.js';

// Vorschau im Charakter-Editor: die echte Spielfigur auf einem kleinen Stück Gehweg, gezeichnet
// mit derselben Bildkette wie das Spiel. Gerendert wird mit dem Renderer der Spielwelt in eine Ecke
// seiner Leinwand; das Ergebnis wird sofort auf die 2D-Leinwand des Editors kopiert.
const YAW = Math.PI / 4;
const EXTENT = 5.1;                       // sichtbare Höhe in Metern
const LAMP = { x: -1.05, y: 3.5, z: -1.05, r: 4.5, color: [1.1, 0.75, 0.35] };

function pedestal() {
  const k = new Kit();
  k.box(3.5, 0.5, 3.5, 0, -0.62, 0, '#5c3822', S.WOOD);
  k.box(3.3, 0.12, 3.3, 0, -0.12, 0, '#a59684', S.SIDEWALK);
  k.box(3.3, 0.14, 0.24, 0, -0.12, 1.53, '#c0b29d');
  // Mauerstück mit Abdeckung, Laterne, Kiste und Grün
  k.box(2.0, 1.15, 0.3, 0.5, 0, -1.42, '#984231', S.BRICK).box(2.1, 0.12, 0.42, 0.5, 1.15, -1.42, '#a59684');
  k.box(0.34, 0.3, 0.34, LAMP.x, 0, LAMP.z, '#3b3a34').cyl(0.07, 0.1, 2.9, LAMP.x, 0.3, LAMP.z, '#2f302c', S.METAL, 6);
  k.box(0.42, 0.42, 0.42, LAMP.x, 3.2, LAMP.z, '#ffdf7e', S.GLOW).box(0.56, 0.1, 0.56, LAMP.x, 3.62, LAMP.z, '#2f302c', S.METAL);
  k.put(PARTS.crate(0.7, 0.55, 0.6), 1.15, 0, -0.9);
  k.leaf(0.24, -1.4, 0.1, 0.5).leaf(0.17, -1.35, 0.06, 0.85, '#6f883d');
  return k.geometry();
}

export class CharacterPreview {
  constructor(renderer) {
    this.renderer = renderer;
    this.post = new PixelPost(renderer);
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#d9b98c');
    scene.add(new THREE.HemisphereLight('#f4e8d4', '#8f7a64', 1.5));
    const sun = new THREE.DirectionalLight('#ffe2b0', 2.2);
    sun.position.set(5, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4, near: 1, far: 24 });
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const base = new THREE.Mesh(pedestal(), makeSurfaceMaterial());
    base.castShadow = base.receiveShadow = true;
    scene.add(base);
    this.crowd = new Crowd(scene, 1);
    this.crowd.setAnim(0, 0, 0, 0);
    this.obj = new THREE.Object3D();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 60);
    this.yaw = this.wantYaw = YAW - 0.35;   // leicht aus der Blickachse gedreht
    this._vp = new THREE.Vector4();
    this.dirty = true;
  }

  setLook(look) {
    this.crowd.setLook(0, { ...look, hair: look.bald ? look.skin : look.hair });
    this.crowd.scaleVar[0] = 1.03 * (look.build || 1);
    this.dirty = true;
  }

  turn(rad, instant = false) {
    this.wantYaw += rad;
    if (instant) this.yaw = this.wantYaw;
    this.dirty = true;
  }

  // Jedes Bild, solange der Editor offen ist; gezeichnet wird nur bei Änderung. Vor der Spielwelt aufrufen.
  draw(canvas, dt, opts) {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const buf = this.renderer.domElement;
    // Kantenlänge eines Bildpunkts: grob wie im Spiel, aber nie größer als die Leinwand der Spielwelt
    const px = Math.max(ch > 300 ? 2 : 1.5, cw / buf.width, ch / buf.height);
    const w = Math.floor(cw / px), h = Math.floor(ch / px);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      this.post.setSize(w, h);
      this.dirty = true;
    }
    const rest = this.wantYaw - this.yaw;
    if (Math.abs(rest) > 0.002) { this.yaw += rest * Math.min(1, dt * 12); this.dirty = true; }
    if (!this.dirty) return;
    this.dirty = false;

    this.obj.rotation.y = this.yaw;
    this.crowd.write(0, this.obj, true);
    this.crowd.commit(0);
    const cam = this.cam, a = w / h, e = Math.max(EXTENT, 4.4 / a);
    cam.left = -e * a / 2; cam.right = e * a / 2; cam.top = e / 2; cam.bottom = -e / 2;
    cam.updateProjectionMatrix();
    cam.position.set(30 * Math.cos(ISO_PITCH) * Math.sin(YAW), 1.45 + 30 * Math.sin(ISO_PITCH), 30 * Math.cos(ISO_PITCH) * Math.cos(YAW));
    cam.lookAt(0, 1.45, 0);
    cam.updateMatrixWorld();

    const r = this.renderer, pr = r.getPixelRatio();
    r.getViewport(this._vp);
    r.setViewport(0, 0, w / pr, h / pr);
    const night = surfaceUniforms.uNight.value;
    surfaceUniforms.uNight.value = 0.5;     // Laterne glimmt
    this.post.setLamps([LAMP], 0.5);
    withoutWeather(() => this.post.render(this.scene, cam, { ...opts, weather: null, outline: opts.outline ? 1 : 0, dither: 0.03, mpp: e / h, night: 0, grid: null }));
    surfaceUniforms.uNight.value = night;
    r.setViewport(this._vp);
    canvas.getContext('2d').drawImage(buf, 0, buf.height - h, w, h, 0, 0, w, h);
  }

  dispose() {
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.shadow) o.shadow.dispose(); });
    this.post.dispose();
  }
}
