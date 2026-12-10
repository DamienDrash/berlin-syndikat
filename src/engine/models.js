import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Detaillierte, realistisch proportionierte Modelle (Maßstab: Meter, vorne = +z).
// Fahrzeuge: Karosserie aus extrudierten Seitenprofilen mit Fasen, Lack mit Umgebungsreflexion.
// Figuren: eine instanzierte Crowd mit Lauf-/Rad-/Scooter-Animation im Vertex-Shader.

let envTex = null;
const MATS = {};

export function initModels(renderer) {
  if (envTex) return;
  const pmrem = new THREE.PMREMGenerator(renderer);
  envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  MATS.paint = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.55, roughness: 0.3, envMap: envTex, envMapIntensity: 0.9 });
  MATS.glass = new THREE.MeshStandardMaterial({ color: '#141c26', metalness: 0.35, roughness: 0.12, envMap: envTex, envMapIntensity: 0.55 });
  MATS.trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.15, envMap: envTex, envMapIntensity: 0.4 });
  MATS.lightF = new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#fff1c4', emissiveIntensity: 0.3, roughness: 0.2 });
  MATS.lightR = new THREE.MeshStandardMaterial({ color: '#9b1c1c', emissive: '#ff2a1a', emissiveIntensity: 0.35, roughness: 0.3 });
}

// Scheinwerfer/Rückleuchten nachts aufdrehen (HDR-Bloom greift ab ~1.0)
export function setVehicleLightLevel(night) {
  if (!MATS.lightF) return;
  MATS.lightF.emissiveIntensity = 0.3 + night * 2.6;
  MATS.lightR.emissiveIntensity = 0.35 + night * 1.6;
}

// ---------------------------------------------------------------------------
// Geometrie-Helfer
// ---------------------------------------------------------------------------
function withColor(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

function box(w, h, d, x, y, z, color = '#ffffff', rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return withColor(g, color);
}

// Seitenprofil (z, y) über die Breite extrudieren, mit gerundeten Kanten
function profile(points, width, bevel = 0.07, color = '#ffffff') {
  const shape = new THREE.Shape();
  // Shape-x = -z (damit nach rotateY(+90°) vorne = +z)
  points.forEach(([z, y], i) => (i ? shape.lineTo(-z, y) : shape.moveTo(-z, y)));
  shape.closePath();
  const depth = Math.max(0.02, width - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 2, curveSegments: 4
  });
  g.rotateY(Math.PI / 2);
  g.translate(-depth / 2, 0, 0);
  g.computeVertexNormals();
  return withColor(g, color);
}

function wheel(r, w, x, y, z) {
  const tire = new THREE.CylinderGeometry(r, r, w, 14);
  tire.rotateZ(Math.PI / 2);
  tire.translate(x, y, z);
  const hub = new THREE.CylinderGeometry(r * 0.58, r * 0.58, w + 0.02, 10);
  hub.rotateZ(Math.PI / 2);
  hub.translate(x + Math.sign(x) * 0.005, y, z);
  return [withColor(tire, '#1b1b1d'), withColor(hub, '#b8bcc2')];
}

function merge(list) {
  return mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)), false);
}

// ---------------------------------------------------------------------------
// Fahrzeugtypen
// ---------------------------------------------------------------------------
const CAR_SPECS = {
  sedan: {
    L: 4.7, W: 1.82, wr: 0.33, wz: 1.42,
    body: [[-2.35, 0.32], [2.35, 0.32], [2.37, 0.6], [2.25, 0.77], [1.05, 0.93], [-1.45, 0.97], [-2.25, 0.93], [-2.37, 0.7]],
    glass: [[1.08, 0.9], [0.15, 1.4], [-0.85, 1.42], [-1.58, 0.95]],
    roof: [[0.13, 1.4], [-0.84, 1.42], [-0.84, 1.47], [0.1, 1.46]],
    lightY: 0.7, tailY: 0.82
  },
  hatch: {
    L: 4.1, W: 1.76, wr: 0.31, wz: 1.27,
    body: [[-2.05, 0.32], [2.05, 0.32], [2.07, 0.6], [1.95, 0.77], [0.95, 0.93], [-1.85, 0.99], [-2.06, 0.95], [-2.08, 0.6]],
    glass: [[0.98, 0.9], [0.1, 1.42], [-1.6, 1.43], [-1.99, 0.97]],
    roof: [[0.08, 1.41], [-1.62, 1.42], [-1.6, 1.47], [0.06, 1.46]],
    lightY: 0.72, tailY: 0.86
  },
  suv: {
    L: 4.75, W: 1.92, wr: 0.38, wz: 1.45,
    body: [[-2.37, 0.42], [2.37, 0.42], [2.39, 0.8], [2.27, 0.99], [1.1, 1.12], [-2.2, 1.15], [-2.38, 1.06], [-2.4, 0.75]],
    glass: [[1.12, 1.09], [0.3, 1.66], [-1.9, 1.69], [-2.24, 1.13]],
    roof: [[0.28, 1.65], [-1.92, 1.68], [-1.9, 1.74], [0.26, 1.72]],
    lightY: 0.9, tailY: 1.0
  },
  sports: {
    L: 4.5, W: 1.9, wr: 0.34, wz: 1.38,
    body: [[-2.25, 0.26], [2.25, 0.26], [2.29, 0.45], [2.1, 0.62], [0.6, 0.8], [-1.5, 0.86], [-2.2, 0.83], [-2.29, 0.55]],
    glass: [[0.62, 0.78], [-0.2, 1.19], [-0.9, 1.21], [-1.66, 0.85]],
    roof: [[-0.22, 1.18], [-0.88, 1.2], [-0.88, 1.25], [-0.22, 1.23]],
    lightY: 0.55, tailY: 0.72
  },
  van: {
    L: 5.9, W: 2.0, wr: 0.38, wz: 1.95, wzr: -1.9,
    body: [[-2.95, 0.42], [2.95, 0.42], [2.98, 0.86], [2.86, 1.15], [2.38, 1.3], [2.0, 2.5], [1.6, 2.58], [-2.95, 2.58]],
    glass: [[2.36, 1.32], [2.0, 2.24], [0.95, 2.24], [0.95, 1.32]],
    roof: null,
    lightY: 0.95, tailY: 1.3, glassWide: true
  }
};

const partCache = new Map();

// Liefert { paint, glass, trim, lightF, lightR } als BufferGeometries
export function getVehicleParts(type) {
  if (partCache.has(type)) return partCache.get(type);
  let parts;
  if (type === 'bus') parts = busParts();
  else if (type === 'tram') parts = tramParts();
  else if (type === 'bike') parts = bikeParts();
  else if (type === 'scooter') parts = scooterParts();
  else parts = carParts(type);
  partCache.set(type, parts);
  return parts;
}

function carParts(type) {
  const base = type === 'taxi' ? 'sedan' : (type === 'police' ? 'suv' : type);
  const s = CAR_SPECS[base] || CAR_SPECS.sedan;
  const W = s.W;
  const paint = [profile(s.body, W, 0.08)];
  if (s.roof) paint.push(profile(s.roof, W - 0.22, 0.03));
  paint.push(box(0.08, 0.1, 0.2, W / 2 + 0.03, (s.glass[0][1] + 0.05), s.glass[0][0] - 0.15)); // Spiegel
  paint.push(box(0.08, 0.1, 0.2, -W / 2 - 0.03, (s.glass[0][1] + 0.05), s.glass[0][0] - 0.15));

  const glass = [profile(s.glass, s.glassWide ? W + 0.03 : W - 0.12, s.glassWide ? 0.0 : 0.05)];

  const zf = s.L / 2, zr = -s.L / 2;
  const by = s.body[0][1];
  const trim = [
    box(W - 0.05, 0.2, 0.12, 0, by + 0.08, zf + 0.01, '#26282c'),                // Stoßfänger vorn
    box(W - 0.05, 0.2, 0.12, 0, by + 0.08, zr - 0.01, '#26282c'),                // Stoßfänger hinten
    box(0.06, 0.14, s.L * 0.62, W / 2 - 0.01, by + 0.06, 0, '#2a2c30'),         // Schweller
    box(0.06, 0.14, s.L * 0.62, -W / 2 + 0.01, by + 0.06, 0, '#2a2c30'),
    box(0.52, 0.12, 0.02, 0, by + 0.22, zf + 0.08, '#f4f4f0'),                  // Kennzeichen
    box(0.52, 0.12, 0.02, 0, s.tailY - 0.2, zr - 0.08, '#f4f4f0'),
    box(0.7, 0.14, 0.04, 0, by + 0.25, zf + 0.06, '#121315')                    // Kühlergrill
  ];
  const wzr = s.wzr !== undefined ? s.wzr : -s.wz;
  [[W / 2 - 0.14, s.wz], [-W / 2 + 0.14, s.wz], [W / 2 - 0.14, wzr], [-W / 2 + 0.14, wzr]].forEach(([x, z]) => {
    trim.push(...wheel(s.wr, 0.24, x, s.wr, z));
  });
  if (type === 'taxi') {
    trim.push(box(0.55, 0.16, 0.28, 0, s.roof[1][1] + 0.12, -0.35, '#f6d43a'));
    trim.push(box(0.4, 0.08, 0.29, 0, s.roof[1][1] + 0.14, -0.35, '#1a1a1a'));
  }
  if (type === 'police') {
    trim.push(box(0.05, 0.22, s.L * 0.8, W / 2 + 0.035, 0.86, 0, '#1d4ed8'));
    trim.push(box(0.05, 0.22, s.L * 0.8, -W / 2 - 0.035, 0.86, 0, '#1d4ed8'));
    trim.push(box(0.05, 0.06, s.L * 0.8, W / 2 + 0.036, 0.72, 0, '#facc15'));
    trim.push(box(0.05, 0.06, s.L * 0.8, -W / 2 - 0.036, 0.72, 0, '#facc15'));
    trim.push(box(1.1, 0.1, 0.32, 0, s.roof[1][1] + 0.1, -0.5, '#2b2f36'));
  }

  const hx = W / 2 - 0.3;
  const lightF = [box(0.4, 0.12, 0.06, hx, s.lightY, zf - 0.02), box(0.4, 0.12, 0.06, -hx, s.lightY, zf - 0.02)];
  const lightR = [box(0.36, 0.12, 0.06, hx, s.tailY, zr + 0.03), box(0.36, 0.12, 0.06, -hx, s.tailY, zr + 0.03)];
  return { paint: merge(paint), glass: merge(glass), trim: merge(trim), lightF: merge(lightF), lightR: merge(lightR), length: s.L };
}

function busParts() {
  // Doppeldecker (13,7 m x 2,55 m x 4,2 m)
  const L = 13.7, W = 2.55;
  const paint = [profile([[-6.85, 0.35], [6.85, 0.35], [6.88, 3.95], [6.65, 4.22], [-6.65, 4.22], [-6.88, 3.95]], W, 0.12)];
  const glass = [
    box(W + 0.04, 0.95, 11.4, 0, 1.55, -0.35),
    box(W + 0.04, 0.95, 12.6, 0, 3.25, 0.05),
    box(W - 0.3, 1.25, 0.06, 0, 1.6, 6.88),
    box(W - 0.3, 0.95, 0.06, 0, 3.25, 6.86),
    box(W - 0.4, 0.9, 0.06, 0, 3.2, -6.88)
  ];
  const trim = [
    box(W + 0.02, 0.3, 0.14, 0, 0.5, 6.86, '#2a2c30'),
    box(W + 0.02, 0.3, 0.14, 0, 0.5, -6.86, '#2a2c30'),
    box(W + 0.05, 0.08, 13.2, 0, 2.25, 0, '#f3f4f6'),         // Zierleiste
    box(1.6, 0.28, 0.05, 0, 3.95, 6.9, '#111111'),           // Zielanzeige
    box(1.4, 0.14, 0.06, 0, 3.95, 6.93, '#f59e0b')
  ];
  [[W / 2 - 0.2, 4.9], [-W / 2 + 0.2, 4.9], [W / 2 - 0.2, -2.6], [-W / 2 + 0.2, -2.6], [W / 2 - 0.2, -3.9], [-W / 2 + 0.2, -3.9]]
    .forEach(([x, z]) => trim.push(...wheel(0.5, 0.3, x, 0.5, z)));
  const lightF = [box(0.35, 0.18, 0.06, 0.95, 0.75, 6.86), box(0.35, 0.18, 0.06, -0.95, 0.75, 6.86)];
  const lightR = [box(0.25, 0.4, 0.06, 1.05, 1.0, -6.86), box(0.25, 0.4, 0.06, -1.05, 1.0, -6.86)];
  return { paint: merge(paint), glass: merge(glass), trim: merge(trim), lightF: merge(lightF), lightR: merge(lightR), length: L };
}

function tramParts() {
  // 3-teilige Niederflurbahn (~30 m)
  const W = 2.3;
  const paint = [];
  const glass = [];
  const trim = [];
  [-10, 0, 10].forEach((oz, i) => {
    const half = 4.75;
    const front = i === 2 ? 0.5 : 0, back = i === 0 ? 0.5 : 0;
    paint.push(profile([[oz - half, 0.3], [oz + half, 0.3], [oz + half + front * 0.3, 2.9], [oz + half - front, 3.35], [oz - half + back, 3.35], [oz - half - back * 0.3, 2.9]], W, 0.1));
    glass.push(box(W + 0.04, 1.2, 8.2, 0, 1.75, oz));
    trim.push(box(W + 0.03, 0.12, 9.4, 0, 0.45, oz, '#d1d5db'));
  });
  [-5, 5].forEach((oz) => trim.push(box(W - 0.2, 2.6, 0.5, 0, 1.65, oz, '#202225')));  // Faltenbälge
  glass.push(box(W - 0.3, 1.4, 0.06, 0, 2.0, 15.25), box(W - 0.3, 1.4, 0.06, 0, 2.0, -15.25));
  trim.push(box(0.3, 0.6, 1.6, 0, 3.6, 0, '#2a2c30'));     // Stromabnehmer
  const lightF = [box(0.3, 0.14, 0.06, 0.8, 0.8, 15.25), box(0.3, 0.14, 0.06, -0.8, 0.8, 15.25)];
  const lightR = [box(0.25, 0.14, 0.06, 0.8, 0.8, -15.25), box(0.25, 0.14, 0.06, -0.8, 0.8, -15.25)];
  return { paint: merge(paint), glass: merge(glass), trim: merge(trim), lightF: merge(lightF), lightR: merge(lightR), length: 30 };
}

function torusWheel(r, x, y, z) {
  const t = new THREE.TorusGeometry(r, 0.035, 6, 16);
  t.rotateY(Math.PI / 2);
  t.translate(x, y, z);
  return withColor(t, '#151515');
}

function bikeParts() {
  const paint = [
    box(0.05, 0.05, 0.62, 0, 0.62, 0.05),                         // Oberrohr
    box(0.05, 0.62, 0.05, 0, 0.5, -0.18, '#ffffff', 0),           // Sitzrohr
    box(0.05, 0.05, 0.6, 0, 0.36, 0.08)                           // Unterrohr
  ];
  const trim = [
    torusWheel(0.34, 0, 0.35, 0.52), torusWheel(0.34, 0, 0.35, -0.52),
    box(0.04, 0.6, 0.04, 0, 0.62, 0.48, '#2a2a2a'),               // Gabel/Vorbau
    box(0.56, 0.035, 0.035, 0, 0.98, 0.42, '#2a2a2a'),            // Lenker
    box(0.12, 0.05, 0.24, 0, 0.92, -0.2, '#1a1a1a')               // Sattel
  ];
  return { paint: merge(paint), glass: null, trim: merge(trim), lightF: merge([box(0.08, 0.06, 0.04, 0, 0.88, 0.55)]), lightR: merge([box(0.06, 0.05, 0.03, 0, 0.75, -0.42)]), length: 1.8 };
}

function scooterParts() {
  const paint = [box(0.17, 0.06, 0.82, 0, 0.12, 0), box(0.05, 1.0, 0.05, 0, 0.6, 0.38)];
  const trim = [
    torusWheel(0.1, 0, 0.1, 0.42), torusWheel(0.1, 0, 0.1, -0.42),
    box(0.48, 0.035, 0.035, 0, 1.1, 0.38, '#1c1c1c')
  ];
  return { paint: merge(paint), glass: null, trim: merge(trim), lightF: merge([box(0.06, 0.05, 0.03, 0, 0.95, 0.42)]), lightR: merge([box(0.08, 0.04, 0.03, 0, 0.18, -0.42)]), length: 1.1 };
}

// Einzelnes Fahrzeug als Gruppe (Spielerauto, Polizei)
export function makeVehicleGroup(type, paintColor) {
  const p = getVehicleParts(type);
  const g = new THREE.Group();
  const paintMat = MATS.paint.clone();
  paintMat.color.set(paintColor);
  [[p.paint, paintMat], [p.glass, MATS.glass], [p.trim, MATS.trim], [p.lightF, MATS.lightF], [p.lightR, MATS.lightR]].forEach(([geo, mat]) => {
    if (!geo) return;
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    g.add(m);
  });
  g.userData.paint = paintMat;
  g.userData.baseColor = new THREE.Color(paintColor);
  return g;
}

// ---------------------------------------------------------------------------
// Instanzierte Flotte eines Fahrzeugtyps
// ---------------------------------------------------------------------------
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class VehicleFleet {
  constructor(parent, type, count) {
    this.type = type;
    this.count = count;
    const p = getVehicleParts(type);
    this.length = p.length;
    this.meshes = [];
    const add = (geo, mat, isPaint) => {
      if (!geo) return;
      const m = new THREE.InstancedMesh(geo, mat, count);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.castShadow = true;
      for (let i = 0; i < count; i++) m.setMatrixAt(i, ZERO);
      if (isPaint) {
        for (let i = 0; i < count; i++) m.setColorAt(i, new THREE.Color('#ffffff'));
        this.paintMesh = m;
      }
      parent.add(m);
      this.meshes.push(m);
    };
    add(p.paint, MATS.paint, true);
    add(p.glass, MATS.glass);
    add(p.trim, MATS.trim);
    add(p.lightF, MATS.lightF);
    add(p.lightR, MATS.lightR);
  }

  setColor(i, color) {
    this.paintMesh.setColorAt(i, new THREE.Color(color));
    this.paintMesh.instanceColor.needsUpdate = true;
  }

  write(i, obj, visible) {
    let mtx = ZERO;
    if (visible) { obj.updateMatrix(); mtx = obj.matrix; }
    for (let k = 0; k < this.meshes.length; k++) this.meshes[k].setMatrixAt(i, mtx);
  }

  commit() {
    for (let k = 0; k < this.meshes.length; k++) this.meshes[k].instanceMatrix.needsUpdate = true;
  }

  setVisible(v) { this.meshes.forEach((m) => { m.visible = v; }); }
}

// ---------------------------------------------------------------------------
// Figuren (instanziert, animiert im Vertex-Shader)
// ---------------------------------------------------------------------------
// Teile: 0 Haut, 1 Haar, 2 Oberteil, 3 Hose, 4 Schuhe, 5 Accessoire (Rucksack/Tasche), 6 Augen
// Glieder: 0 Körper, 1 Bein L, 2 Bein R, 3 Arm L, 4 Arm R, 5 Kopf
// Proportionen im Retro-Stil: großer Kopf, kurzer Körper, stämmige Glieder – lesbar aus der Vogelperspektive
let personGeo = null;
export const HIP_Y = 0.46;
export const SHOULDER_Y = 0.86;

function tag(geo, part, limb) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
  g.setAttribute('aLimb', new THREE.BufferAttribute(new Float32Array(n).fill(limb), 1));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

function capsule(r, len, x, yCenter, z, sx = 1, sz = 1) {
  const g = new THREE.CapsuleGeometry(r, len, 2, 6);
  g.scale(sx, 1, sz);
  g.translate(x, yCenter, z);
  return g;
}

function bx(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

function buildPersonGeometry() {
  const parts = [];
  // Beine und Schuhe
  [[-0.085, 1], [0.085, 2]].forEach(([x, limb]) => {
    parts.push(tag(capsule(0.078, 0.22, x, 0.26, 0), 3, limb));
    parts.push(tag(bx(0.14, 0.09, 0.22, x, 0.045, 0.035), 4, limb));
  });
  // Becken und Rumpf (etwas kastig)
  parts.push(tag(bx(0.31, 0.12, 0.2, 0, HIP_Y + 0.02, 0), 3, 0));
  const torso = new THREE.CylinderGeometry(0.185, 0.17, 0.36, 8);
  torso.scale(1, 1, 0.72);
  torso.translate(0, 0.7, 0);
  parts.push(tag(torso, 2, 0));
  // Arme mit Händen
  [[-0.245, 3], [0.245, 4]].forEach(([x, limb]) => {
    parts.push(tag(capsule(0.062, 0.2, x, 0.68, 0), 2, limb));
    const hand = new THREE.SphereGeometry(0.065, 6, 4);
    hand.translate(x, 0.5, 0.01);
    parts.push(tag(hand, 0, limb));
  });
  // Kopf: groß und rund, mit Augen, Haarkappe und Pony
  const head = new THREE.SphereGeometry(0.225, 12, 9);
  head.scale(1.0, 0.94, 0.95);
  head.translate(0, 1.1, 0);
  parts.push(tag(head, 0, 5));
  [-0.082, 0.082].forEach((x) => parts.push(tag(bx(0.05, 0.075, 0.03, x, 1.08, 0.205), 6, 5)));
  const hair = new THREE.SphereGeometry(0.242, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.5);
  hair.scale(1.0, 0.85, 1.0);
  hair.translate(0, 1.14, -0.012);
  parts.push(tag(hair, 1, 5));
  parts.push(tag(bx(0.4, 0.07, 0.1, 0, 1.25, 0.15), 1, 5));
  const back = new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.32);
  back.scale(1.0, 1.0, 0.95);
  back.rotateX(Math.PI);
  back.translate(0, 1.12, -0.03);
  parts.push(tag(back, 1, 5));
  // Rucksack / Tasche
  parts.push(tag(bx(0.26, 0.28, 0.12, 0, 0.7, -0.17), 5, 0));
  const g = mergeGeometries(parts, false);
  g.computeBoundingSphere();
  return g;
}

const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#d9a074', '#5c3a21'];
const HAIR = ['#1c1917', '#2a1d15', '#3f2a1d', '#5b3a24', '#a16207', '#d6b370', '#6b6b6b', '#e7e5e4', '#1c1917'];
const TOPS = ['#d9533b', '#3f7fbf', '#5aa04a', '#e8b23a', '#8a5bb8', '#e07a9a', '#2f9e8f', '#f2efe4', '#c2552a', '#4a5a8a',
  '#b8323a', '#79b5d8', '#7a8f3a', '#f0c75a', '#3b3f4a', '#a9765a', '#d98c3a', '#6fae7a'];
const PANTS = ['#3b5a8a', '#2f4a6e', '#4a4f5a', '#5a4632', '#7a6a52', '#c9b48a', '#3a3a44', '#6a3f3a', '#2c5a4a', '#8a7a9a'];
const SHOES = ['#f5f5f5', '#111111', '#78350f', '#e5e5e5', '#ef4444', '#1f2937', '#f5f5f5'];

const pickC = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Figuren wirken größer als im echten Maßstab: man soll Gesichter, Gang und Kleidung erkennen
export const FIGURE_SCALE = 2.2;

export class Crowd {
  constructor(parent, count, castShadow = true, figureScale = FIGURE_SCALE) {
    if (!personGeo) personGeo = buildPersonGeometry();
    this.count = count;
    this.figureScale = figureScale;
    const geo = personGeo.clone();
    this.attrs = {};
    // iAnim: Phase, Schrittweite, Haltung, Aufblitzen (vec4 – WebGL erlaubt nur 16 Attribute)
    ['iSkin', 'iHair', 'iTop', 'iPants', 'iShoes', 'iAccent', 'iAnim'].forEach((k) => {
      const n = k === 'iAnim' ? 4 : 3;
      const a = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(k, a);
      this.attrs[k] = a;
    });
    this.timeUniform = { value: 0 };
    this.fx = new Float32Array(count);     // Aufblitzen bei Treffern (1 → 0)
    this._fxT = performance.now();
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true });
    const tu = this.timeUniform;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = tu;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aPart; attribute float aLimb;
          attribute vec3 iSkin; attribute vec3 iHair; attribute vec3 iTop; attribute vec3 iPants; attribute vec3 iShoes; attribute vec3 iAccent;
          attribute vec4 iAnim;
          uniform float uTime;
          varying vec3 vPartColor;
          varying float vFlash;
          vec3 rotX(vec3 p, float a, vec3 piv) {
            vec3 q = p - piv; float c = cos(a), s = sin(a);
            return vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z) + piv;
          }`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float ph = uTime * 7.5 + iAnim.x;
          float sw = sin(ph) * iAnim.y;
          float limbAng = 0.0;
          vec3 piv = vec3(0.0, ${HIP_Y.toFixed(3)}, 0.0);
          if (iAnim.z < 0.5) {
            if (aLimb > 0.5 && aLimb < 1.5) limbAng = sw * 0.7;
            else if (aLimb > 1.5 && aLimb < 2.5) limbAng = -sw * 0.7;
            else if (aLimb > 2.5 && aLimb < 3.5) limbAng = -sw * 0.6;
            else if (aLimb > 3.5 && aLimb < 4.5) limbAng = sw * 0.6;
          } else if (iAnim.z < 1.5) {
            float pd = sin(uTime * 5.0 + iAnim.x) * 0.35;
            if (aLimb > 0.5 && aLimb < 1.5) limbAng = -1.15 + pd;
            else if (aLimb > 1.5 && aLimb < 2.5) limbAng = -1.15 - pd;
            else if (aLimb > 2.5 && aLimb < 4.5) limbAng = -0.95;
          } else if (iAnim.z < 2.5) {
            if (aLimb > 2.5 && aLimb < 4.5) limbAng = -0.75;
          } else {
            // 3: Arme hochgerissen (Panik / Treffer)
            if (aLimb > 0.5 && aLimb < 1.5) limbAng = sw * 0.8;
            else if (aLimb > 1.5 && aLimb < 2.5) limbAng = -sw * 0.8;
            else if (aLimb > 2.5 && aLimb < 4.5) limbAng = 2.6 + sw * 0.3;
          }
          if (aLimb > 2.5 && aLimb < 4.5) piv = vec3(0.0, ${SHOULDER_Y.toFixed(3)}, 0.0);
          objectNormal = rotX(objectNormal, limbAng, vec3(0.0));
          vPartColor = aPart < 0.5 ? iSkin : (aPart < 1.5 ? iHair : (aPart < 2.5 ? iTop : (aPart < 3.5 ? iPants : (aPart < 4.5 ? iShoes : (aPart < 5.5 ? iAccent : vec3(0.12, 0.07, 0.05))))));
          vFlash = iAnim.w;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          if (aLimb < 4.5) transformed = rotX(transformed, limbAng, piv);
          // Wippen beim Gehen, Kopf nickt leicht nach
          float bob = abs(sin(ph)) * 0.045 * min(iAnim.y, 1.3) * step(iAnim.z, 0.5);
          transformed.y += bob;
          if (aLimb > 4.5) transformed.y += bob * 0.4;
          // Treffer: kurz gestaucht
          transformed.y *= 1.0 - iAnim.w * 0.12;
          transformed.xz *= 1.0 + iAnim.w * 0.1;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPartColor;\nvarying float vFlash;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vPartColor;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vPartColor * 0.14 + vec3(1.0, 0.95, 0.85) * vFlash * 1.6;');
    };
    mat.customProgramCacheKey = () => 'crowd-person';
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = castShadow;
    for (let i = 0; i < count; i++) {
      this.mesh.setMatrixAt(i, ZERO);
      this.randomLook(i);
      this.setAnim(i, Math.random() * 6.28, 1, 0);
    }
    parent.add(this.mesh);
  }

  _set(attr, i, hex) {
    const c = new THREE.Color(hex);
    this.attrs[attr].setXYZ(i, c.r, c.g, c.b);
    this.attrs[attr].needsUpdate = true;
  }

  setLook(i, look) {
    this._set('iSkin', i, look.skin);
    this._set('iHair', i, look.hair);
    this._set('iTop', i, look.top);
    this._set('iPants', i, look.pants);
    this._set('iShoes', i, look.shoes);
    this._set('iAccent', i, look.accent || look.top);
  }

  randomLook(i) {
    const skin = pickC(SKIN);
    const top = pickC(TOPS);
    const bald = Math.random() < 0.08;
    const r = Math.random();
    this.setLook(i, {
      skin,
      hair: bald ? skin : pickC(HAIR),
      top,
      pants: pickC(PANTS),
      shoes: pickC(SHOES),
      accent: r < 0.3 ? pickC(['#111111', '#374151', '#7c2d12', '#1e3a8a', '#4d7c0f']) : top
    });
    this.scaleVar = this.scaleVar || new Float32Array(this.count);
    this.scaleVar[i] = 0.9 + Math.random() * 0.16;
  }

  // pose: 0 gehen, 1 Rad fahren, 2 Scooter stehen
  setAnim(i, phase, amp, pose) {
    this.attrs.iAnim.setXYZ(i, phase, amp, pose);
    this.attrs.iAnim.needsUpdate = true;
  }

  write(i, obj, visible, yOffset = 0) {
    if (!visible) { this.mesh.setMatrixAt(i, ZERO); return; }
    const s = (this.scaleVar ? this.scaleVar[i] : 1) * this.figureScale;
    obj.updateMatrix();
    _m.copy(obj.matrix);
    if (s !== 1 || yOffset) {
      _m2.makeScale(s, s, s);
      _m2.setPosition(0, yOffset, 0);
      _m.multiply(_m2);
    }
    this.mesh.setMatrixAt(i, _m);
  }

  // Treffer: Figur blitzt hell auf und wird kurz gestaucht
  flash(i, v = 1) {
    this.fx[i] = Math.max(this.fx[i], v);
  }

  commit(time) {
    this.timeUniform.value = time;
    this.mesh.instanceMatrix.needsUpdate = true;
    const now = performance.now();
    const dt = Math.min(0.1, (now - this._fxT) / 1000);
    this._fxT = now;
    const a = this.attrs.iAnim;
    let dirty = false;
    for (let i = 0; i < this.count; i++) {
      if (this.fx[i] > 0 || a.getW(i) > 0) {
        this.fx[i] = Math.max(0, this.fx[i] - dt * 6);
        a.setW(i, this.fx[i]);
        dirty = true;
      }
    }
    if (dirty) a.needsUpdate = true;
  }
}
const _m = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();

// ---------------------------------------------------------------------------
// Züge (wenige, daher als Gruppen)
// ---------------------------------------------------------------------------
export function makeSBahnGroup() {
  const g = new THREE.Group();
  const red = MATS.paint.clone(); red.color.set('#a3161f');
  const ochre = MATS.paint.clone(); ochre.color.set('#e2a420');
  for (let c = 0; c < 4; c++) {
    const oz = -c * 18.6;
    const lower = new THREE.Mesh(profile([[oz - 8.9, 0.6], [oz + 8.9, 0.6], [oz + 8.9 + (c === 0 ? 0.3 : 0), 1.9], [oz - 8.9, 1.9]], 3.0, 0.1), red);
    const upper = new THREE.Mesh(profile([[oz - 8.9, 1.9], [oz + 8.9 + (c === 0 ? 0.3 : 0), 1.9], [oz + 8.9 - (c === 0 ? 0.5 : 0), 3.75], [oz - 8.9, 3.75]], 3.0, 0.12), ochre);
    const win = new THREE.Mesh(box(3.04, 0.85, 15.5, 0, 2.55, oz), MATS.glass);
    const roof = new THREE.Mesh(box(2.7, 0.12, 17.6, 0, 3.85, oz, '#6b7280'), MATS.trim);
    const bogies = new THREE.Mesh(merge([box(2.6, 0.5, 2.6, 0, 0.35, oz + 6.5, '#1f2023'), box(2.6, 0.5, 2.6, 0, 0.35, oz - 6.5, '#1f2023')]), MATS.trim);
    [lower, upper, win, roof, bogies].forEach((m) => { m.castShadow = true; g.add(m); });
    for (let d = -1; d <= 1; d += 2) {
      const door = new THREE.Mesh(merge([box(3.06, 1.9, 1.3, 0, 1.55, oz + d * 4.5, '#3b3f46')]), MATS.trim);
      g.add(door);
    }
  }
  g.add(new THREE.Mesh(merge([box(0.3, 0.15, 0.06, 0.9, 1.3, 9.25), box(0.3, 0.15, 0.06, -0.9, 1.3, 9.25)]), MATS.lightF));
  return g;
}

export function makeUBahnGroup() {
  const g = new THREE.Group();
  const yellow = MATS.paint.clone(); yellow.color.set('#f2c200');
  for (let c = 0; c < 4; c++) {
    const oz = -c * 13;
    const body = new THREE.Mesh(profile([[oz - 6.2, 0.35], [oz + 6.2, 0.35], [oz + 6.2 + (c === 0 ? 0.2 : 0), 2.7], [oz + 6.0, 3.1], [oz - 6.0, 3.1], [oz - 6.2, 2.7]], 2.3, 0.12), yellow);
    const win = new THREE.Mesh(box(2.34, 0.85, 10.6, 0, 2.0, oz), MATS.glass);
    const stripe = new THREE.Mesh(box(2.33, 0.12, 12.2, 0, 1.35, oz, '#3a3a3a'), MATS.trim);
    [body, win, stripe].forEach((m) => { m.castShadow = true; g.add(m); });
  }
  g.add(new THREE.Mesh(merge([box(0.25, 0.14, 0.06, 0.7, 1.0, 6.4), box(0.25, 0.14, 0.06, -0.7, 1.0, 6.4)]), MATS.lightF));
  return g;
}

export function makeAirlinerGroup(tailColor) {
  const g = new THREE.Group();
  const white = MATS.paint.clone(); white.color.set('#f4f6f8');
  const fus = new THREE.CapsuleGeometry(2.0, 30, 4, 12);
  fus.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(fus, white));
  const wing = new THREE.Shape();
  wing.moveTo(0, 3); wing.lineTo(17, -4); wing.lineTo(17, -6.5); wing.lineTo(0, -3.5); wing.closePath();
  [1, -1].forEach((sgn) => {
    const w = new THREE.ExtrudeGeometry(wing, { depth: 0.4, bevelEnabled: false });
    w.rotateX(-Math.PI / 2);
    if (sgn < 0) w.scale(-1, 1, 1);
    w.translate(0, -0.9, 0);
    const m = new THREE.Mesh(w, white);
    m.material.side = THREE.DoubleSide;
    g.add(m);
    const eng = new THREE.CylinderGeometry(1.0, 1.0, 3.6, 12);
    eng.rotateX(Math.PI / 2);
    eng.translate(sgn * 6.5, -1.8, 1.5);
    g.add(new THREE.Mesh(eng, MATS.glass));
  });
  const tail = new THREE.Mesh(box(0.4, 6.5, 5, 0, 4, -14.5, tailColor), MATS.trim);
  g.add(tail);
  const stab = new THREE.Mesh(box(12, 0.3, 3, 0, 1, -15), white);
  g.add(stab);
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

export { MATS };
