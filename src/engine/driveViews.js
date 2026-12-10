import * as THREE from 'three';

// Fahransichten: Verfolgerkamera (Standard), Cockpit mit Spiegeln, Draufsicht.
// Das Cockpit nutzt eine perspektivische Kamera; die Spiegel werden klein in eigene
// Bildpuffer gezeichnet (abwechselnd, damit es flüssig bleibt) und über das Bild gelegt.

export const DRIVE_VIEWS = ['verfolger', 'cockpit', 'oben'];
export const VIEW_NAMES = { verfolger: 'Verfolger', cockpit: 'Cockpit', oben: 'Draufsicht' };

// Augenhöhe, Sitz seitlich (+ = links) und nach vorn, je Fahrzeugtyp
const SEATS = {
  default: { eye: 1.2, side: 0.38, fwd: 0.1, mirrors: true },
  sports: { eye: 1.0, side: 0.36, fwd: -0.1, mirrors: true },
  hatch: { eye: 1.2, side: 0.36, fwd: 0.2, mirrors: true },
  suv: { eye: 1.55, side: 0.4, fwd: 0.2, mirrors: true },
  van: { eye: 1.75, side: 0.45, fwd: 1.2, mirrors: true },
  police: { eye: 1.25, side: 0.38, fwd: 0.1, mirrors: true },
  taxi: { eye: 1.2, side: 0.38, fwd: 0.1, mirrors: true },
  bus: { eye: 2.6, side: 0.7, fwd: 5.6, mirrors: true },
  tram: { eye: 2.5, side: 0, fwd: 7, mirrors: false },
  bike: { eye: 2.0, side: 0, fwd: 0.1, mirrors: false },
  scooter: { eye: 2.1, side: 0, fwd: 0.1, mirrors: false }
};
export const seatFor = (type) => SEATS[type] || SEATS.default;

// Lage der Spiegel in CSS-Pixeln (dieselbe Funktion setzt die Rahmen in der Oberfläche)
export function mirrorLayout(W, H) {
  const rw = Math.round(Math.min(380, W * 0.3));
  const rh = Math.round(rw * 0.26);
  const sw = Math.round(Math.min(190, W * 0.14));
  const sh = Math.round(sw * 0.62);
  const sy = Math.round(H * 0.48);
  const px = Math.round(W * 0.07) + 12; // neben den A-Säulen
  return {
    rear: { x: Math.round((W - rw) / 2), y: Math.round(H * 0.035) + 10, w: rw, h: rh },
    left: { x: px, y: sy, w: sw, h: sh },
    right: { x: W - sw - px, y: sy, w: sw, h: sh }
  };
}

const MIRROR_FS = `
  uniform sampler2D tMap;
  varying vec2 vUv;
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  void main() {
    vec3 c = texture2D(tMap, vec2(1.0 - vUv.x, vUv.y)).rgb;   // gespiegelt
    c = pow(aces(c * 1.05), vec3(1.0 / 2.2));
    c = mix(c, vec3(0.75, 0.85, 0.95), 0.06);                 // leichter Glasschimmer
    gl_FragColor = vec4(c, 1.0);
  }`;

export class DriveCams {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(72, 1, 0.3, 900);
    this.cam.rotation.order = 'YXZ';
    this.mirrors = ['rear', 'left', 'right'].map((id) => {
      const rt = new THREE.WebGLRenderTarget(id === 'rear' ? 384 : 192, id === 'rear' ? 100 : 120, {
        type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
      });
      const cam = new THREE.PerspectiveCamera(id === 'rear' ? 40 : 36, rt.width / rt.height, 0.5, 400);
      const mat = new THREE.ShaderMaterial({
        uniforms: { tMap: { value: rt.texture } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: MIRROR_FS,
        depthTest: false,
        depthWrite: false
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      return { id, rt, cam, quad };
    });
    this.overlay = new THREE.Scene();
    this.mirrors.forEach((m) => this.overlay.add(m.quad));
    this.overlayCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    this.frame = 0;
    this.pitchLag = 0;
    this.lastSpeed = 0;
  }

  // Kamera auf den Fahrersitz setzen; leichtes Nicken beim Bremsen/Beschleunigen, Neigen in Kurven
  update(player, W, H, dt) {
    const seat = seatFor(player.vehicleType);
    const h = player.heading;
    const fx = Math.sin(h), fz = Math.cos(h);
    const lx = Math.cos(h), lz = -Math.sin(h);   // links vom Fahrzeug
    const p = player.pos;
    const ex = p.x + fx * seat.fwd + lx * seat.side;
    const ez = p.z + fz * seat.fwd + lz * seat.side;
    const acc = (player.fwdSpeed - this.lastSpeed) / Math.max(0.001, dt);
    this.lastSpeed = player.fwdSpeed;
    this.pitchLag += (Math.max(-1, Math.min(1, acc / 25)) - this.pitchLag) * Math.min(1, dt * 4);
    const cam = this.cam;
    cam.position.set(ex, seat.eye + 0.02 * Math.sin(performance.now() / 90) * Math.min(1, player.speed / 20), ez);
    cam.rotation.set(-0.06 + this.pitchLag * 0.03, h + Math.PI, -player.steer * Math.min(1, player.speed / 25) * 0.03);
    const sf = Math.min(1, player.speed / 35);
    cam.fov = 68 + sf * 14;
    cam.aspect = W / H;
    cam.near = 0.25;
    cam.far = 900;
    cam.updateProjectionMatrix();

    // Spiegel: Rückspiegel aus Kopfhöhe nach hinten, Außenspiegel seitlich am Fahrzeug
    const L = mirrorLayout(W, H);
    this.layout = L;
    this.showMirrors = seat.mirrors;
    this.mirrors.forEach((m) => {
      const r = L[m.id];
      m.quad.visible = seat.mirrors;
      m.quad.position.set(r.x + r.w / 2, H - (r.y + r.h / 2), 0);
      m.quad.scale.set(r.w, r.h, 1);
      let ox = ex, oz = ez, oy = seat.eye + 0.1, tx, tz;
      if (m.id === 'rear') {
        tx = ox - fx * 40; tz = oz - fz * 40;
      } else {
        const s = m.id === 'left' ? 1 : -1;
        ox = p.x + fx * (seat.fwd + 0.6) + lx * s * 1.15;
        oz = p.z + fz * (seat.fwd + 0.6) + lz * s * 1.15;
        oy = seat.eye - 0.15;
        tx = ox - fx * 40 + lx * s * 7; tz = oz - fz * 40 + lz * s * 7;
      }
      m.cam.position.set(ox, oy, oz);
      m.cam.lookAt(tx, oy - 0.4, tz);
    });
    this.overlayCam.left = 0; this.overlayCam.right = W;
    this.overlayCam.top = H; this.overlayCam.bottom = 0;
    this.overlayCam.updateProjectionMatrix();
  }

  // Ein Spiegel pro Bild (reihum) neu zeichnen, dann alle über das fertige Bild legen
  renderMirrors(renderer, scene) {
    if (!this.showMirrors) return;
    const m = this.mirrors[this.frame++ % this.mirrors.length];
    const auto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(m.rt);
    renderer.render(scene, m.cam);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = auto;
    const ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(this.overlay, this.overlayCam);
    renderer.autoClear = ac;
  }
}
