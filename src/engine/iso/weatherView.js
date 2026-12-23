import * as THREE from 'three';
import { surfaceUniforms } from './surface.js';

// Wetter im Bild: Niederschlag, Blitz und die Stellgrößen für Boden, Laub und Nachbearbeitung.
// Regen und Schnee sind einzelne Pixel in Weltkoordinaten. Sie liegen in einem Kasten, der mit der
// Kamera mitwandert und an seinen Rändern umläuft: Tropfen bleiben beim Gehen an ihrem Ort.

const MAX_DROPS = 2200, MAX_FLAKES = 2600, MAX_SPLASH = 700;
const HEIGHT = 34;
// Anteil der Teilchen je Grafikstufe
const SHARE = { niedrig: 0.35, mittel: 0.65, hoch: 1, ultra: 1 };

const WRAP = `
  uniform vec3 uCenter; uniform vec3 uBox; uniform float uFall; uniform vec2 uDrift; uniform float uCount; uniform float uNear;
  attribute vec4 aSeed;            // Ort im Kasten, laufende Nummer (0-1)
  vec3 place(float speed) {
    vec3 p = aSeed.xyz * uBox;
    p.y -= uFall * speed; p.xz += uDrift * speed;
    vec3 lo = vec3(uCenter.x - uBox.x * 0.5, uCenter.y, uCenter.z - uBox.z * 0.5);
    return lo + mod(p - lo, uBox);
  }
  // Überzählige und die direkt vor dem Auge (Cockpit) verschwinden
  bool gone(vec3 p) { return aSeed.w > uCount || distance(p.xz, uCenter.xz) < uNear; }
  const vec4 AWAY = vec4(2.0, 2.0, 2.0, 1.0);
`;

const FS = 'uniform vec3 uColor; uniform float uAlpha; void main() { gl_FragColor = vec4(uColor, uAlpha); }';

function particleMaterial(vertexShader, shared, extra) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uCount: { value: 0 }, uColor: { value: new THREE.Color() }, uAlpha: { value: 0.6 }, ...extra },
    vertexShader, fragmentShader: FS, transparent: true, depthWrite: false
  });
}

function seeds(n, perItem) {
  const a = new Float32Array(n * perItem * 4);
  for (let i = 0; i < n; i++) {
    const s = [Math.random(), Math.random(), Math.random(), (i + 0.5) / n];
    for (let k = 0; k < perItem; k++) a.set(s, (i * perItem + k) * 4);
  }
  return new THREE.BufferAttribute(a, 4);
}

function geometry(n, perItem) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('aSeed', seeds(n, perItem));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * perItem * 3), 3));
  return g;
}

export class WeatherView {
  constructor(scene) {
    this.shared = {
      uCenter: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(100, HEIGHT, 100) },
      uDrift: { value: new THREE.Vector2() }, uNear: { value: 0 }
    };
    this.root = new THREE.Group();
    scene.add(this.root);

    // Regen: Striche in Fallrichtung, ein Pixel breit
    const rainGeo = geometry(MAX_DROPS, 2);
    const end = new Float32Array(MAX_DROPS * 2);
    for (let i = 0; i < MAX_DROPS; i++) end[i * 2 + 1] = 1;
    rainGeo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.rainMat = particleMaterial(`${WRAP}
      attribute float aEnd; uniform float uLen; uniform vec2 uSlant;
      void main() {
        vec3 p = place(0.85 + 0.3 * fract(aSeed.w * 37.0));
        if (gone(p)) { gl_Position = AWAY; return; }
        p += vec3(-uSlant.x, 1.0, -uSlant.y) * aEnd * uLen;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`, this.shared, { uFall: { value: 0 }, uLen: { value: 1 }, uSlant: { value: new THREE.Vector2() } });
    this.rain = new THREE.LineSegments(rainGeo, this.rainMat);

    // Aufschlag: kurz aufblitzende Punkte am Boden, jedes Mal woanders
    this.splashMat = particleMaterial(`${WRAP}
      uniform float uTime;
      float h(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        float cyc = uTime * 3.2 + aSeed.x * 17.0, i = floor(cyc), f = fract(cyc);
        vec2 q = vec2(h(i * 1.7 + aSeed.x * 91.0), h(i * 2.3 + aSeed.z * 73.0)) * uBox.xz;
        vec2 lo = uCenter.xz - uBox.xz * 0.5;
        vec3 p = vec3(0.0, 0.2 + 0.3 * sin(min(1.0, f * 2.2) * 3.14), 0.0);
        p.xz = lo + mod(q - lo, uBox.xz);
        if (gone(p) || f > 0.46) { gl_Position = AWAY; gl_PointSize = 1.0; return; }
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = 1.0;
      }`, this.shared, { uFall: { value: 0 }, uTime: { value: 0 } });
    this.splash = new THREE.Points(geometry(MAX_SPLASH, 1), this.splashMat);

    // Schnee: taumelnde Punkte, nahe Flocken zwei Pixel groß
    this.snowMat = particleMaterial(`${WRAP}
      uniform float uTime; uniform float uSway;
      void main() {
        float v = 0.7 + 0.6 * fract(aSeed.w * 53.0);
        vec3 p = place(v);
        if (gone(p)) { gl_Position = AWAY; gl_PointSize = 1.0; return; }
        p.x += sin(uTime * 1.1 + aSeed.x * 40.0) * uSway; p.z += cos(uTime * 0.9 + aSeed.z * 40.0) * uSway;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = v > 1.0 ? 2.0 : 1.0;
      }`, this.shared, { uFall: { value: 0 }, uTime: { value: 0 }, uSway: { value: 0.5 } });
    this.snow = new THREE.Points(geometry(MAX_FLAKES, 1), this.snowMat);

    // Blitz: gezackte Linie, bei jedem Einschlag neu geformt
    const boltGeo = new THREE.BufferGeometry();
    boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 2 * 3 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.bolt = new THREE.LineSegments(boltGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(3, 3, 3.6), fog: false }));

    [this.rain, this.splash, this.snow, this.bolt].forEach((m) => { m.frustumCulled = false; m.visible = false; this.root.add(m); });

    this.fall = 0;              // zurückgelegter Fallweg, damit Tempowechsel nicht springen
    this.snowFall = 0;
    this.drift = new THREE.Vector2();
    this.gust = 0;
    this.time = 0;
    this.flash = 0;             // Helligkeit des Blitzes 0–1
    this.next = 6;
    this.strikeT = 9;
    this.onThunder = null;      // (Entfernung in Metern)
  }

  // s: { w, x, z, extent, street, cockpit, eye, heading, quality, calm, day, pixels }
  update(dt, s) {
    const { w, calm } = s;
    const share = (SHARE[s.quality] || 0.65) * (calm ? 0.5 : 1) * Math.min(1, Math.max(0.4, s.pixels / 230400));   // 640×360 = voll
    this.time += dt * (calm ? 0.4 : 1);
    this.gust = 0.75 + 0.25 * Math.sin(this.time * 0.7) + 0.2 * Math.sin(this.time * 1.9);
    const wind = w.wind * this.gust;

    // Boden, Laub, Markisen
    const on = s.street ? 1 : 0;
    surfaceUniforms.uWet.value = w.wet * on;
    surfaceUniforms.uSnow.value = w.cover * on;
    surfaceUniforms.uWind.value.set(this.time, calm ? w.wind * 0.15 : wind);

    const pace = calm ? 0.4 : 1;
    this.fall += dt * 30 * pace;
    this.snowFall += dt * 3.4 * pace;
    const u = this.shared;
    u.uDrift.value.copy(this.drift);
    if (s.cockpit) { u.uBox.value.set(46, 18, 46); u.uCenter.value.set(s.eye.x, 0, s.eye.z); u.uNear.value = 1.6; }
    else {
      const e = Math.min(190, Math.max(70, s.extent * 2.1));
      u.uBox.value.set(e, HEIGHT, e); u.uCenter.value.set(s.x, 0, s.z); u.uNear.value = 0;
    }
    const show = s.street && s.extent < 260;

    const r = show ? w.rain : 0;
    this.rain.visible = r > 0.02;
    this.splash.visible = r > 0.05 && !calm;
    if (this.rain.visible) {
      const m = this.rainMat.uniforms, slant = calm ? 0.04 : 0.1 + 0.18 * w.wind;
      m.uFall.value = this.fall % 1e5;
      m.uSlant.value.set(slant, slant * 0.5);
      u.uDrift.value.copy(m.uSlant.value).multiplyScalar(m.uFall.value);
      m.uCount.value = r * share;
      m.uLen.value = (s.cockpit ? 0.55 : 1.5) * (calm ? 0.6 : 0.7 + r * 0.6);
      m.uColor.value.setRGB(0.42, 0.55, 0.68).multiplyScalar(0.55 + 0.75 * s.day);
      m.uAlpha.value = s.cockpit ? 0.42 : 0.5;
      const p = this.splashMat.uniforms;
      p.uTime.value = this.time % 1000;
      p.uCount.value = r * share;
      p.uColor.value.copy(m.uColor.value).multiplyScalar(1.3);
    }

    const f = show ? w.snow : 0;
    this.snow.visible = f > 0.02;
    if (this.snow.visible) {
      const m = this.snowMat.uniforms;
      m.uFall.value = this.snowFall % 1e5;
      u.uDrift.value.set(0.35, 0.2).multiplyScalar(m.uFall.value * (calm ? 0.3 : 1));
      m.uTime.value = this.time % 1000;
      m.uSway.value = calm ? 0.15 : 0.5;
      m.uCount.value = f * share;
      m.uColor.value.setRGB(0.95, 0.98, 1.05).multiplyScalar(0.4 + 0.75 * s.day);
      m.uAlpha.value = 0.95;
    }

    this.storm(dt, s);
  }

  // Gewitter für sich: im Innenraum hört man nur den Donner (street = false)
  storm(dt, s) {
    this.strikeT += dt;
    if (s.w.storm > 0.4 && dt > 0) {
      this.next -= dt;
      if (this.next <= 0) {
        this.next = 7 + Math.random() * 13;
        const dist = 60 + Math.random() * 900;
        if (s.street && !s.calm) { this.strikeT = 0; if (dist < 420) this._shape(s); else this.bolt.userData.on = false; }
        if (this.onThunder) this.onThunder(dist);
      }
    }
    // zwei Schläge kurz nacheinander, dann Abklingen
    const t = this.strikeT;
    this.flash = s.calm || dt === 0 || t > 0.6 ? 0 : (t < 0.07 ? 1 : t < 0.14 ? 0.15 : t < 0.2 ? 0.8 : 0.5 * (1 - (t - 0.2) / 0.4));
    this.bolt.visible = Boolean(this.bolt.userData.on) && !s.calm && t < 0.2;
  }

  // Einschlag am Bildrand (Schrägsicht) oder am Horizont voraus (Cockpit)
  _shape(s) {
    const a = s.cockpit ? s.heading + (Math.random() - 0.5) * 1.1 : Math.random() * 6.28;
    const d = s.cockpit ? 180 + Math.random() * 160 : 14 + Math.random() * 16;
    const top = s.cockpit ? 150 : 48, wide = s.cockpit ? 9 : 2.6;
    const pos = this.bolt.geometry.attributes.position;
    let x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d, o = 0;
    const pts = [[x, 0, z]];
    for (let i = 1; i <= 17; i++) {
      x += (Math.random() - 0.5) * wide; z += (Math.random() - 0.5) * wide;
      pts.push([x, (top * i) / 17, z]);
    }
    const t = s.cockpit ? 0.35 : 0.09;    // dreifach versetzt: sonst nur ein Pixel breit
    for (const off of [-t, 0, t]) for (let i = 0; i < 17; i++) {
      pos.setXYZ(o++, pts[i][0] + off, pts[i][1], pts[i][2]);
      pos.setXYZ(o++, pts[i + 1][0] + off, pts[i + 1][1], pts[i + 1][2]);
    }
    pos.needsUpdate = true;
    this.bolt.userData.on = true;
  }
}
