import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cellShade } from './iso/cellShade.js';

export { Crowd, FIGURE_SCALE } from './iso/figure.js';

// Fahrzeuge im Iso-Pixel-Stil (Maßstab: Meter, vorne = +z): Karosserie aus Seitenprofilen,
// matter Lack mit harten Tonstufen, Fugen, Zierteilen und Schmutz am Schweller.
// Autos sind etwas höher und breiter als echt, damit sie neben den großen Figuren bestehen.
const KX = 1.1, KY = 1.22, KZ = 1.04;

const MATS = {};

// Muster aus Modellkoordinaten: klebt am Fahrzeug und wandert nicht beim Fahren
const PATTERNS = {
  paint: `
    float dirt = 0.62 + 0.3 * vh(vec2(floor(vVehP.z * 4.0), 3.0));
    if (vVehP.y < dirt) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.085, 0.05), 0.42);
    float grain = vh(floor(vVehP.zy * 5.0) + floor(vVehP.x * 5.0) * 17.0);
    diffuseColor.rgb *= grain > 0.94 ? 0.84 : 1.0;`,
  glass: `
    float shine = fract((vVehP.y * 1.1 + vVehP.z * 0.75 + vVehP.x * 0.6) / 2.1);
    if (shine < 0.16 || (shine > 0.24 && shine < 0.29)) diffuseColor.rgb = vec3(0.17, 0.32, 0.43);`,
  trim: ''
};

function vehicleMaterial(kind, opts) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true, ...opts });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVehP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVehP = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVehP;\nfloat vh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${PATTERNS[kind]}`);
    cellShade(shader);
  };
  mat.customProgramCacheKey = () => `iso-vehicle-${kind}`;
  return mat;
}

// clone() übernimmt onBeforeCompile nicht zuverlässig: Lack mit eigener Farbe neu anlegen
const paintMaterial = (color) => vehicleMaterial('paint', { color });

export function initModels() {
  if (MATS.paint) return;
  MATS.paint = paintMaterial('#ffffff');
  MATS.glass = vehicleMaterial('glass', { color: '#1f2b3c' });
  MATS.trim = vehicleMaterial('trim', { vertexColors: true });
  MATS.lightF = new THREE.MeshStandardMaterial({ color: '#fff3bf', emissive: '#ffdf7e', emissiveIntensity: 0.3, roughness: 1 });
  MATS.lightR = new THREE.MeshStandardMaterial({ color: '#bd2f26', emissive: '#ff2a1a', emissiveIntensity: 0.35, roughness: 1 });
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
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 1, curveSegments: 4
  });
  g.rotateY(Math.PI / 2);
  g.translate(-depth / 2, 0, 0);
  g.computeVertexNormals();
  return withColor(g, color);
}

function wheel(r, w, x, y, z) {
  const disc = (rad, width, seg, color, out = 0) => {
    const g = new THREE.CylinderGeometry(rad, rad, width, seg);
    g.rotateZ(Math.PI / 2);
    g.translate(x + Math.sign(x) * out, y, z);
    return withColor(g, color);
  };
  return [disc(r, w, 10, '#1f1a1a'), disc(r * 0.62, w + 0.03, 8, '#a59684'), disc(r * 0.26, w + 0.07, 6, '#524942')];
}

// Fenstersäulen in Wagenfarbe über durchgehenden Fensterbändern
function pillars(W, h, y, from, to, step, wide = 0.16) {
  const out = [];
  for (let z = from; z <= to + 0.01; z += step) out.push(box(W, h, wide, 0, y, z));
  return out;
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
  const pts = (list) => list.map(([z, y]) => [z * KZ, y * KY]);
  const W = s.W * KX, wr = s.wr * 1.2, van = base === 'van';
  const body = pts(s.body), glassP = pts(s.glass), roofP = s.roof && pts(s.roof);
  const zf = s.L * KZ / 2, zr = -zf, by = body[0][1];
  const lightY = s.lightY * KY, tailY = s.tailY * KY;
  const belt = glassP[0][1], sideX = W / 2 + 0.012;
  const roofY = roofP ? roofP[1][1] : body[6][1];
  const wzf = s.wz * KZ, wzr = (s.wzr !== undefined ? s.wzr : -s.wz) * KZ;

  const paint = [profile(body, W, 0.05)];
  if (roofP) paint.push(profile(roofP, W - 0.2, 0.03));
  [1, -1].forEach((sx) => {
    paint.push(box(0.14, 0.15, 0.2, sx * (W / 2 + 0.07), belt + 0.08, glassP[0][0] - 0.22));  // Spiegel
    // B-Säule trennt die Seitenscheiben
    if (roofP) paint.push(box(0.05, roofY - belt - 0.04, 0.13, sx * (W / 2 - 0.05), (roofY + belt) / 2, (glassP[1][0] + glassP[2][0]) / 2));
  });

  const glass = [profile(glassP, s.glassWide ? W + 0.03 : W - 0.1, s.glassWide ? 0 : 0.03)];

  const SEAM = '#241712', CHROME = '#c0b29d';
  const trim = [
    box(W + 0.02, 0.2, 0.16, 0, by + 0.1, zf + 0.02, '#393637'),               // Stoßfänger
    box(W + 0.02, 0.2, 0.16, 0, by + 0.1, zr - 0.02, '#393637'),
    box(W - 0.2, 0.05, 0.18, 0, by + 0.21, zf + 0.03, CHROME),
    box(W - 0.2, 0.05, 0.18, 0, by + 0.21, zr - 0.03, CHROME),
    box(0.62, 0.15, 0.03, 0, by + 0.12, zf + 0.12, '#f0deb6'),                  // Kennzeichen
    box(0.62, 0.15, 0.03, 0, tailY - 0.22, zr - 0.09, '#f0deb6'),
    box(W * 0.46, 0.17, 0.05, 0, lightY - 0.02, zf + 0.05, '#1f1410'),          // Kühlergrill
    box(W * 0.4, 0.035, 0.07, 0, lightY - 0.02, zf + 0.055, CHROME)
  ];
  [1, -1].forEach((sx) => {
    trim.push(box(0.05, 0.13, wzf - wzr - wr * 2, sx * sideX, by + 0.05, (wzf + wzr) / 2, '#2b292b'));   // Schweller
    // Türfugen und Griffe
    const mid = van ? wzf - 1.75 : (glassP[1][0] + glassP[2][0]) / 2;
    const doors = van ? [mid, mid - 1.6] : (base === 'sports' ? [glassP[0][0] - 0.35, mid - 0.45] : [glassP[0][0] - 0.3, mid, mid - 1.02]);
    doors.forEach((z) => trim.push(box(0.03, belt - by - 0.2, 0.07, sx * sideX, (belt + by) / 2 + 0.06, z, SEAM)));
    doors.slice(0, van ? 1 : -1).forEach((z, i) => trim.push(box(0.05, 0.06, 0.2, sx * (sideX + 0.01), belt - 0.16, (i + 1 < doors.length ? doors[i + 1] : z) + 0.22, CHROME)));
    trim.push(box(0.03, 0.05, s.L * KZ * 0.8, sx * sideX, belt - 0.32, 0, SEAM));                         // Sicke
    // Radkästen, Räder, Blinker
    [wzf, wzr].forEach((z) => {
      const arch = new THREE.CylinderGeometry(wr + 0.09, wr + 0.09, 0.06, 10);
      arch.rotateZ(Math.PI / 2);
      arch.translate(sx * (W / 2 - 0.012), wr, z);
      trim.push(withColor(arch, SEAM), ...wheel(wr, 0.26, sx * (W / 2 - 0.1), wr, z));
    });
    trim.push(box(0.12, 0.13, 0.1, sx * (W / 2 - 0.06), lightY, zf - 0.01, '#d9922c'));
  });
  // Fugen von Motorhaube und Heckklappe, Scheibenwischer
  if (!van) {
    trim.push(box(W * 0.8, 0.02, 0.06, 0, belt + 0.015, glassP[0][0] + 0.12, SEAM));
    if (base !== 'hatch' && base !== 'suv') trim.push(box(W * 0.8, 0.02, 0.06, 0, glassP[3][1] + 0.03, glassP[3][0] - 0.1, SEAM));
  } else {
    // Transporter: Laderaumtüren hinten, Dachträger mit Leiter
    trim.push(box(0.07, 1.9, 0.03, 0, 1.75, zr - 0.06, SEAM), box(W * 0.8, 0.5, 0.03, 0, 2.45, zr - 0.06, '#28405a'));
    [-0.5, 0.3].forEach((x) => trim.push(box(0.09, 0.09, 3.6, x, roofY + 0.22, -0.9, '#9a6436')));
    for (let i = 0; i < 7; i++) trim.push(box(0.8, 0.06, 0.08, -0.1, roofY + 0.22, -2.5 + i * 0.54, '#ba8147'));
    [-2.2, 0.4].forEach((z) => trim.push(box(W * 0.8, 0.12, 0.1, 0, roofY + 0.1, z, '#393637')));
  }
  if (base === 'suv' && type !== 'police') [1, -1].forEach((sx) => trim.push(box(0.07, 0.07, 2.0, sx * W * 0.36, roofY + 0.12, -0.85, '#393637')));
  if (type === 'taxi') {
    trim.push(box(0.75, 0.24, 0.3, 0, roofY + 0.18, -0.35, '#f2bd48'), box(0.5, 0.1, 0.32, 0, roofY + 0.19, -0.35, '#1f1410'));
  }
  if (type === 'police') {
    [1, -1].forEach((sx) => {
      trim.push(box(0.05, 0.3, s.L * KZ * 0.86, sx * (sideX + 0.012), belt - 0.34, 0, '#3a659a'));
      trim.push(box(0.05, 0.08, s.L * KZ * 0.86, sx * (sideX + 0.014), belt - 0.55, 0, '#f2bd48'));
    });
    trim.push(box(W * 0.6, 0.02, 0.5, 0, belt + 0.03, zf - 0.75, '#3a659a'), box(1.2, 0.1, 0.36, 0, roofY + 0.1, -0.5, '#393637'));
  }

  const hx = W / 2 - 0.32;
  const pair = (w, h, y, z) => [box(w, h, 0.09, hx, y, z), box(w, h, 0.09, -hx, y, z)];
  return {
    paint: merge(paint), glass: merge(glass), trim: merge(trim),
    lightF: merge(pair(0.36, 0.2, lightY, zf + 0.02)), lightR: merge(pair(0.36, 0.18, tailY, zr - 0.02)),
    length: s.L, roofY
  };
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
  paint.push(...pillars(W + 0.06, 0.97, 1.55, -5.4, 4.4, 1.63), ...pillars(W + 0.06, 0.97, 3.25, -5.4, 5.6, 1.57));
  const trim = [
    box(W + 0.06, 0.09, 13.2, 0, 1.0, 0, '#a8661f'),
    box(1.5, 0.35, 1.8, 0, 4.35, -4.2, '#c0b29d'), box(1.2, 0.2, 1.2, 0, 4.3, 3.2, '#a59684'),
    box(W + 0.05, 1.95, 1.15, 0, 1.4, 5.5, '#2f3a40'), box(W + 0.05, 1.95, 1.25, 0, 1.4, -0.2, '#2f3a40'),   // Türen
    box(W + 0.07, 1.95, 0.07, 0, 1.4, 5.5, '#c0b29d'), box(W + 0.07, 1.95, 0.07, 0, 1.4, -0.2, '#c0b29d'),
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
    paint.push(...pillars(W + 0.06, 1.22, 1.75, oz - 3.3, oz + 3.4, 1.34));
    trim.push(box(W + 0.03, 0.12, 9.4, 0, 0.45, oz, '#c0b29d'), box(1.5, 0.3, 3.0, 0, 3.5, oz - 1, '#a59684'));
    [-2.6, 1.4].forEach((d) => trim.push(box(W + 0.05, 2.1, 1.2, 0, 1.55, oz + d, '#2f3a40'), box(W + 0.07, 2.1, 0.07, 0, 1.55, oz + d, '#c0b29d')));
  });
  [-5, 5].forEach((oz) => trim.push(box(W - 0.2, 2.6, 0.5, 0, 1.65, oz, '#202225')));  // Faltenbälge
  glass.push(box(W - 0.3, 1.4, 0.06, 0, 2.0, 15.25), box(W - 0.3, 1.4, 0.06, 0, 2.0, -15.25));
  trim.push(box(0.3, 0.6, 1.6, 0, 3.6, 0, '#2a2c30'));     // Stromabnehmer
  const lightF = [box(0.3, 0.14, 0.06, 0.8, 0.8, 15.25), box(0.3, 0.14, 0.06, -0.8, 0.8, 15.25)];
  const lightR = [box(0.25, 0.14, 0.06, 0.8, 0.8, -15.25), box(0.25, 0.14, 0.06, -0.8, 0.8, -15.25)];
  return { paint: merge(paint), glass: merge(glass), trim: merge(trim), lightF: merge(lightF), lightR: merge(lightR), length: 30 };
}

function torusWheel(r, x, y, z) {
  const t = new THREE.TorusGeometry(r, 0.05, 4, 12);
  t.rotateY(Math.PI / 2);
  t.translate(x, y, z);
  return withColor(t, '#151515');
}

function bikeParts() {
  const paint = [
    box(0.08, 0.08, 0.62, 0, 0.62, 0.05),                         // Oberrohr
    box(0.08, 0.62, 0.08, 0, 0.5, -0.18, '#ffffff', 0),           // Sitzrohr
    box(0.08, 0.08, 0.6, 0, 0.36, 0.08)                           // Unterrohr
  ];
  const trim = [
    torusWheel(0.34, 0, 0.35, 0.52), torusWheel(0.34, 0, 0.35, -0.52),
    box(0.04, 0.6, 0.04, 0, 0.62, 0.48, '#2a2a2a'),               // Gabel/Vorbau
    box(0.56, 0.06, 0.06, 0, 0.98, 0.42, '#2a2a2a'),            // Lenker
    box(0.12, 0.05, 0.24, 0, 0.92, -0.2, '#1a1a1a')               // Sattel
  ];
  return { paint: merge(paint), glass: null, trim: merge(trim), lightF: merge([box(0.08, 0.06, 0.04, 0, 0.88, 0.55)]), lightR: merge([box(0.06, 0.05, 0.03, 0, 0.75, -0.42)]), length: 1.8 };
}

function scooterParts() {
  const paint = [box(0.17, 0.06, 0.82, 0, 0.12, 0), box(0.08, 1.0, 0.08, 0, 0.6, 0.38)];
  const trim = [
    torusWheel(0.1, 0, 0.1, 0.42), torusWheel(0.1, 0, 0.1, -0.42),
    box(0.48, 0.06, 0.06, 0, 1.1, 0.38, '#1c1c1c')
  ];
  return { paint: merge(paint), glass: null, trim: merge(trim), lightF: merge([box(0.06, 0.05, 0.03, 0, 0.95, 0.42)]), lightR: merge([box(0.08, 0.04, 0.03, 0, 0.18, -0.42)]), length: 1.1 };
}

// Einzelnes Fahrzeug als Gruppe (Spielerauto, Polizei)
export function makeVehicleGroup(type, paintColor) {
  const p = getVehicleParts(type);
  const g = new THREE.Group();
  const paintMat = paintMaterial(paintColor);
  [[p.paint, paintMat], [p.glass, MATS.glass], [p.trim, MATS.trim], [p.lightF, MATS.lightF], [p.lightR, MATS.lightR]].forEach(([geo, mat]) => {
    if (!geo) return;
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    g.add(m);
  });
  g.userData.paint = paintMat;
  g.userData.roofY = p.roofY || 0;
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
// Züge (wenige, daher als Gruppen)
// ---------------------------------------------------------------------------
export function makeSBahnGroup() {
  const g = new THREE.Group();
  const red = paintMaterial('#a3161f');
  const ochre = paintMaterial('#e2a420');
  for (let c = 0; c < 4; c++) {
    const oz = -c * 18.6;
    const lower = new THREE.Mesh(profile([[oz - 8.9, 0.6], [oz + 8.9, 0.6], [oz + 8.9 + (c === 0 ? 0.3 : 0), 1.9], [oz - 8.9, 1.9]], 3.0, 0.1), red);
    const upper = new THREE.Mesh(profile([[oz - 8.9, 1.9], [oz + 8.9 + (c === 0 ? 0.3 : 0), 1.9], [oz + 8.9 - (c === 0 ? 0.5 : 0), 3.75], [oz - 8.9, 3.75]], 3.0, 0.12), ochre);
    const win = new THREE.Mesh(box(3.04, 0.85, 15.5, 0, 2.55, oz), MATS.glass);
    g.add(new THREE.Mesh(merge(pillars(3.08, 0.87, 2.55, oz - 7.2, oz + 7.3, 1.8, 0.2)), ochre));
    g.add(new THREE.Mesh(merge([box(3.06, 0.1, 17.7, 0, 1.92, oz, '#44291b'), ...[-6, -2, 2, 6].map((d) => box(1.6, 0.3, 2.2, 0, 4.0, oz + d, '#887b6d'))]), MATS.trim));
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
  const yellow = paintMaterial('#f2c200');
  for (let c = 0; c < 4; c++) {
    const oz = -c * 13;
    const body = new THREE.Mesh(profile([[oz - 6.2, 0.35], [oz + 6.2, 0.35], [oz + 6.2 + (c === 0 ? 0.2 : 0), 2.7], [oz + 6.0, 3.1], [oz - 6.0, 3.1], [oz - 6.2, 2.7]], 2.3, 0.12), yellow);
    const win = new THREE.Mesh(box(2.34, 0.85, 10.6, 0, 2.0, oz), MATS.glass);
    g.add(new THREE.Mesh(merge(pillars(2.38, 0.87, 2.0, oz - 4.7, oz + 4.8, 1.55, 0.18)), yellow));
    const stripe = new THREE.Mesh(merge([box(2.35, 0.12, 12.2, 0, 1.35, oz, '#393637'), box(1.5, 0.22, 9, 0, 3.15, oz, '#a59684'),
      ...[-3.1, 3.1].map((d) => box(2.36, 1.9, 1.1, 0, 1.5, oz + d, '#6a4a1c'))]), MATS.trim);
    [body, win, stripe].forEach((m) => { m.castShadow = true; g.add(m); });
  }
  g.add(new THREE.Mesh(merge([box(0.25, 0.14, 0.06, 0.7, 1.0, 6.4), box(0.25, 0.14, 0.06, -0.7, 1.0, 6.4)]), MATS.lightF));
  return g;
}

export function makeAirlinerGroup(tailColor) {
  const g = new THREE.Group();
  const white = paintMaterial('#f4f6f8');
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
