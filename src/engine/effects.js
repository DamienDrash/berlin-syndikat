import * as THREE from 'three';

// Partikel als kleine Würfel: passt zur Pixelgrafik und bekommt Konturen wie alles andere.
// Ein einziges InstancedMesh für Rauch, Feuer, Funken, Trümmer und Blut-/Staubwolken.
const MAX = 420;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

const KINDS = {
  smoke: { life: [1.4, 2.2], size: [0.5, 0.9], grow: 1.6, rise: 1.6, drag: 0.6, grav: 0, colors: ['#5a5550', '#6e6862', '#4a4642'], glow: 0 },
  darkSmoke: { life: [1.8, 2.8], size: [0.7, 1.2], grow: 1.8, rise: 2.2, drag: 0.5, grav: 0, colors: ['#2e2b2a', '#3a3634', '#242120'], glow: 0 },
  fire: { life: [0.35, 0.6], size: [0.35, 0.6], grow: -0.8, rise: 2.6, drag: 1.2, grav: 0, colors: ['#ffd25a', '#ff9a2e', '#ff5a1f'], glow: 2.2 },
  spark: { life: [0.25, 0.5], size: [0.1, 0.16], grow: -0.5, rise: 0, drag: 0.3, grav: 14, colors: ['#fff3b0', '#ffd25a'], glow: 3 },
  debris: { life: [1.6, 2.4], size: [0.2, 0.38], grow: 0, rise: 0, drag: 0.2, grav: 16, colors: ['#3a3634', '#5a5550', '#8a2f24'], glow: 0, bounce: true },
  dust: { life: [0.5, 0.8], size: [0.25, 0.4], grow: 1.2, rise: 0.6, drag: 2, grav: 0, colors: ['#d8c8a8', '#c9b79c'], glow: 0 },
  hit: { life: [0.25, 0.4], size: [0.12, 0.2], grow: -0.4, rise: 0, drag: 1, grav: 9, colors: ['#b8323a', '#8a1f24'], glow: 0 },
  glass: { life: [0.6, 0.9], size: [0.08, 0.14], grow: 0, rise: 0, drag: 0.4, grav: 14, colors: ['#cfe8f2', '#a9d2e8'], glow: 0.6, bounce: true }
};

const rnd = (a, b) => a + Math.random() * (b - a);

export class Effects {
  constructor(scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float iGlow;\nvarying float vGlow;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = iGlow;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vGlow;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
    };
    mat.customProgramCacheKey = () => 'fx-cubes';
    this.glow = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
    this.glow.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iGlow', this.glow);
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    for (let i = 0; i < MAX; i++) {
      this.mesh.setMatrixAt(i, HIDE);
      this.mesh.setColorAt(i, _c.set('#ffffff'));
    }
    scene.add(this.mesh);
    this.parts = [];
    this.free = [];
    for (let i = MAX - 1; i >= 0; i--) this.free.push(i);

    // Lichtblitz für Explosionen
    this.light = new THREE.PointLight('#ffb35a', 0, 30, 1.6);
    scene.add(this.light);
    this.lightT = 0;

    // Druckwellen-Ring
    const ringGeo = new THREE.RingGeometry(0.8, 1.0, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0, depthWrite: false }));
    this.ring.visible = false;
    scene.add(this.ring);
    this.ringT = 0;
  }

  emit(kind, x, y, z, n = 1, spread = 0.4, vel = null) {
    const k = KINDS[kind];
    if (!k) return;
    for (let j = 0; j < n; j++) {
      const i = this.free.pop();
      if (i === undefined) return;
      const life = rnd(k.life[0], k.life[1]);
      const speed = vel ? vel : 0;
      const a = Math.random() * Math.PI * 2;
      const up = kind === 'debris' || kind === 'spark' || kind === 'glass' || kind === 'hit' ? rnd(3, 8) : 0;
      this.parts.push({
        i, k, life, max: life,
        x: x + rnd(-spread, spread), y: y + rnd(-spread * 0.4, spread * 0.4), z: z + rnd(-spread, spread),
        vx: Math.cos(a) * (speed || (up ? rnd(1.5, 5) : rnd(0.1, 0.5))),
        vz: Math.sin(a) * (speed || (up ? rnd(1.5, 5) : rnd(0.1, 0.5))),
        vy: k.rise + up,
        size: rnd(k.size[0], k.size[1]),
        rx: Math.random() * 3, ry: Math.random() * 3, spin: rnd(-4, 4)
      });
      this.mesh.setColorAt(i, _c.set(k.colors[Math.floor(Math.random() * k.colors.length)]));
      this.glow.setX(i, k.glow);
    }
    this.mesh.instanceColor.needsUpdate = true;
    this.glow.needsUpdate = true;
  }

  explosion(x, z, big = true) {
    this.emit('fire', x, 1.2, z, big ? 40 : 18, 1.4);
    this.emit('spark', x, 1.0, z, big ? 30 : 12, 0.6);
    this.emit('debris', x, 1.0, z, big ? 22 : 8, 0.8);
    this.emit('darkSmoke', x, 1.6, z, big ? 26 : 10, 1.6);
    this.light.position.set(x, 3, z);
    this.light.intensity = big ? 60 : 25;
    this.lightT = 0.45;
    this.ring.position.set(x, 0.2, z);
    this.ring.visible = true;
    this.ringT = 0.4;
  }

  update(dt) {
    for (let n = this.parts.length - 1; n >= 0; n--) {
      const p = this.parts[n];
      p.life -= dt;
      if (p.life <= 0) {
        this.mesh.setMatrixAt(p.i, HIDE);
        this.free.push(p.i);
        this.parts.splice(n, 1);
        continue;
      }
      const k = p.k;
      p.vy -= k.grav * dt;
      const drag = Math.max(0, 1 - k.drag * dt);
      p.vx *= drag; p.vz *= drag;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.1) {
        p.y = 0.1;
        if (k.bounce) { p.vy = Math.abs(p.vy) * 0.3; p.vx *= 0.6; p.vz *= 0.6; p.spin *= 0.5; } else p.vy = 0;
      }
      p.rx += p.spin * dt; p.ry += p.spin * dt * 0.7;
      const f = 1 - p.life / p.max;
      const sz = Math.max(0.02, p.size * (1 + k.grow * f));
      // Rauch und Feuer schrumpfen am Ende weg statt durchsichtig zu werden (harte Pixelkanten)
      const fade = k.grav === 0 && k.rise > 0 ? Math.min(1, (p.life / p.max) * 3) : 1;
      _p.set(p.x, p.y, p.z);
      _q.setFromEuler(_e.set(p.rx, p.ry, 0));
      _s.setScalar(sz * fade);
      _m.compose(_p, _q, _s);
      this.mesh.setMatrixAt(p.i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;

    if (this.lightT > 0) {
      this.lightT -= dt;
      this.light.intensity *= Math.max(0, 1 - dt * 6);
      if (this.lightT <= 0) this.light.intensity = 0;
    }
    if (this.ringT > 0) {
      this.ringT -= dt;
      const f = 1 - this.ringT / 0.4;
      this.ring.scale.setScalar(1 + f * 9);
      this.ring.material.opacity = (1 - f) * 0.8;
      if (this.ringT <= 0) this.ring.visible = false;
    }
  }
}
