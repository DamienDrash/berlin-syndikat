import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cellShade } from './cellShade.js';
import { HEAD, WEAR, CARRY, styleFor, randomStyle } from './figureStyle.js';

// Figuren im Iso-Pixel-Stil: kantige Körper aus wenigen Farbflächen, eine instanzierte Crowd.
// Alle Frisuren, Kleider und Taschen stecken in einer Geometrie; der Vertex-Shader klappt
// weg, was zur Figur nicht gehört. Bewegung ebenfalls im Vertex-Shader.

// Farbflächen (aTag.x)
const P = { SKIN: 0, HAIR: 1, TOP: 2, PANTS: 3, SHOES: 4, ACCENT: 5, DARK: 6, TOP_D: 7, PANTS_D: 8, SHIRT: 9, SKIN_D: 10, HAIR_L: 11, SLEEVE: 12 };
// Glieder (aTag.y): 0 Körper, 1 Bein L, 2 Bein R, 3 Arm L, 4 Arm R, 5 Kopf
const HIP_Y = 0.55;
const SHOULDER_Y = 0.99;

// Figuren wirken größer als im echten Maßstab: man soll Gesichter, Gang und Kleidung erkennen
export const FIGURE_SCALE = 2.0;

let personGeo = null;

// Kasten mit schmalerer Oberseite (tx, tz) – Mitte bei (x, y, z)
function slab(w, h, d, x, y, z, tx = 1, tz = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * tx, p.getY(i), p.getZ(i) * tz);
  g.translate(x, y, z);
  return g;
}

function buildPersonGeometry() {
  const parts = [];
  // variant: 0 = immer, sonst Kennung aus HEAD (1..), WEAR (10..), CARRY (20..)
  const add = (geo, part, limb = 0, variant = 0) => {
    const g = geo.toNonIndexed();
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    const t = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { t[i * 3] = part; t[i * 3 + 1] = limb; t[i * 3 + 2] = variant; }
    g.setAttribute('aTag', new THREE.BufferAttribute(t, 3));
    parts.push(g);
  };

  // Beine: Hose, Umschlag, Schuh mit Sohle
  [[-0.085, 1], [0.085, 2]].forEach(([x, l]) => {
    add(slab(0.145, 0.44, 0.17, x, 0.35, 0, 1.08, 1.1), P.PANTS, l);
    add(slab(0.155, 0.05, 0.18, x, 0.14, 0), P.PANTS_D, l);
    add(slab(0.15, 0.085, 0.25, x, 0.072, 0.035, 0.95, 0.8), P.SHOES, l);
    add(slab(0.155, 0.03, 0.26, x, 0.015, 0.035), P.DARK, l);
  });
  // Becken, Gürtel, Rumpf mit breiteren Schultern
  add(slab(0.33, 0.1, 0.2, 0, 0.56, 0), P.PANTS);
  add(slab(0.345, 0.045, 0.215, 0, 0.625, 0), P.DARK);
  add(slab(0.34, 0.4, 0.21, 0, 0.84, 0, 1.14, 0.95), P.TOP);
  add(slab(0.36, 0.05, 0.225, 0, 0.668, 0), P.TOP_D);
  add(slab(0.15, 0.08, 0.14, 0, 1.06, 0), P.SKIN_D);

  // Arme: Oberarm, Unterarm (Haut bei kurzen Ärmeln), Hand
  [[-0.245, 3], [0.245, 4]].forEach(([x, l]) => {
    add(slab(0.115, 0.2, 0.15, x, 0.915, 0, 1.05, 1.05), P.TOP, l);
    add(slab(0.1, 0.19, 0.125, x, 0.735, 0), P.SLEEVE, l);
    add(slab(0.115, 0.035, 0.14, x, 0.66, 0), P.TOP_D, l, WEAR.JACKE);
    add(slab(0.09, 0.09, 0.11, x, 0.61, 0.01), P.SKIN, l);
  });

  // Oberteile
  add(slab(0.11, 0.37, 0.02, 0, 0.85, 0.108), P.SHIRT, 0, WEAR.JACKE);
  [-0.075, 0.075].forEach((x) => add(slab(0.045, 0.13, 0.03, x, 0.985, 0.108), P.TOP_D, 0, WEAR.JACKE));
  add(slab(0.32, 0.1, 0.13, 0, 1.03, -0.09), P.TOP_D, 0, WEAR.KAPUZE);
  add(slab(0.2, 0.09, 0.02, 0, 0.76, 0.112), P.TOP_D, 0, WEAR.KAPUZE);
  [-0.035, 0.035].forEach((x) => add(slab(0.015, 0.11, 0.02, x, 0.94, 0.112), P.SHIRT, 0, WEAR.KAPUZE));
  add(slab(0.42, 0.32, 0.29, 0, 0.5, 0, 0.88, 0.8), P.TOP, 0, WEAR.MANTEL);
  add(slab(0.03, 0.66, 0.02, 0, 0.7, 0.125), P.TOP_D, 0, WEAR.MANTEL);
  add(slab(0.24, 0.06, 0.24, 0, 1.04, 0), P.ACCENT, 0, WEAR.MANTEL);
  add(slab(0.44, 0.26, 0.31, 0, 0.5, 0, 0.78, 0.7), P.PANTS, 0, WEAR.ROCK);
  add(slab(0.35, 0.075, 0.215, 0, 0.86, 0, 1.06, 1), P.ACCENT, 0, WEAR.STREIFEN);

  // Kopf: Schädel, Ohren, Nase, Augen, Brauen, Mund
  add(slab(0.33, 0.32, 0.31, 0, 1.24, 0, 0.98, 0.98), P.SKIN, 5);
  add(slab(0.27, 0.05, 0.26, 0, 1.075, 0.01, 1.15, 1.15), P.SKIN_D, 5);
  [-0.178, 0.178].forEach((x) => add(slab(0.035, 0.075, 0.07, x, 1.21, -0.01), P.SKIN_D, 5));
  add(slab(0.05, 0.06, 0.04, 0, 1.2, 0.165), P.SKIN_D, 5);
  [-0.078, 0.078].forEach((x) => {
    add(slab(0.05, 0.065, 0.02, x, 1.25, 0.152), P.DARK, 5);
    add(slab(0.075, 0.02, 0.02, x, 1.305, 0.154), P.HAIR, 5);
  });
  add(slab(0.09, 0.018, 0.02, 0, 1.135, 0.152), P.DARK, 5);

  // Frisuren und Kopfbedeckungen
  const cap = (v) => {
    add(slab(0.375, 0.13, 0.355, 0, 1.405, -0.012, 0.86, 0.86), P.HAIR, 5, v);
    add(slab(0.375, 0.2, 0.12, 0, 1.27, -0.13), P.HAIR, 5, v);
    [-0.172, 0.172].forEach((x) => add(slab(0.032, 0.1, 0.2, x, 1.31, -0.02), P.HAIR, 5, v));
    add(slab(0.16, 0.03, 0.2, 0.05, 1.475, -0.01), P.HAIR_L, 5, v);
  };
  cap(HEAD.KURZ);
  add(slab(0.2, 0.05, 0.04, -0.06, 1.365, 0.16), P.HAIR, 5, HEAD.KURZ);
  cap(HEAD.LANG);
  add(slab(0.39, 0.38, 0.11, 0, 1.15, -0.15, 0.95, 1), P.HAIR, 5, HEAD.LANG);
  [-0.185, 0.185].forEach((x) => add(slab(0.045, 0.32, 0.17, x, 1.19, -0.04), P.HAIR, 5, HEAD.LANG));
  add(slab(0.05, 0.28, 0.03, 0.09, 1.17, -0.21), P.HAIR_L, 5, HEAD.LANG);
  cap(HEAD.DUTT);
  add(slab(0.17, 0.14, 0.17, 0, 1.53, -0.09, 0.75, 0.75), P.HAIR, 5, HEAD.DUTT);
  add(slab(0.38, 0.13, 0.36, 0, 1.41, -0.01, 0.84, 0.84), P.ACCENT, 5, HEAD.KAPPE);
  add(slab(0.3, 0.03, 0.17, 0, 1.36, 0.22), P.ACCENT, 5, HEAD.KAPPE);
  add(slab(0.36, 0.13, 0.1, 0, 1.28, -0.125), P.HAIR, 5, HEAD.KAPPE);
  add(slab(0.38, 0.15, 0.36, 0, 1.44, -0.01, 0.76, 0.76), P.ACCENT, 5, HEAD.MUETZE);
  add(slab(0.4, 0.06, 0.38, 0, 1.36, -0.01), P.SHIRT, 5, HEAD.MUETZE);
  add(slab(0.36, 0.11, 0.09, 0, 1.28, -0.125), P.HAIR, 5, HEAD.MUETZE);

  // Gepäck
  add(slab(0.29, 0.34, 0.14, 0, 0.86, -0.18, 0.9, 0.85), P.ACCENT, 0, CARRY.RUCKSACK);
  add(slab(0.2, 0.13, 0.05, 0, 0.78, -0.27), P.DARK, 0, CARRY.RUCKSACK);
  [-0.12, 0.12].forEach((x) => add(slab(0.04, 0.32, 0.02, x, 0.88, 0.112), P.DARK, 0, CARRY.RUCKSACK));
  add(slab(0.05, 0.47, 0.235, 0.09, 0.84, 0), P.DARK, 0, CARRY.TASCHE);
  add(slab(0.11, 0.2, 0.26, 0.215, 0.56, 0.02), P.ACCENT, 0, CARRY.TASCHE);
  add(slab(0.13, 0.19, 0.2, 0.25, 0.46, 0.02, 0.9, 0.9), P.SHIRT, 4, CARRY.TUETE);

  // Regenschirm: Stock in der erhobenen Hand, flaches Dach mit hellem Rand
  add(slab(0.03, 0.75, 0.03, 0.2, 1.4, 0.2), P.DARK, 0, CARRY.SCHIRM);
  // achteckig: zwei gekreuzte Platten, darüber die Kuppe
  add(slab(1.2, 0.08, 0.66, 0.1, 1.78, 0.1, 0.8, 0.8), P.ACCENT, 0, CARRY.SCHIRM);
  add(slab(0.66, 0.08, 1.2, 0.1, 1.78, 0.1, 0.8, 0.8), P.ACCENT, 0, CARRY.SCHIRM);
  add(slab(0.95, 0.081, 0.95, 0.1, 1.78, 0.1, 0.8, 0.8), P.ACCENT, 0, CARRY.SCHIRM);
  add(slab(0.8, 0.15, 0.8, 0.1, 1.88, 0.1, 0.2, 0.2), P.ACCENT, 0, CARRY.SCHIRM);
  add(slab(0.05, 0.12, 0.05, 0.1, 2.0, 0.1), P.DARK, 0, CARRY.SCHIRM);

  const g = mergeGeometries(parts, false);
  g.computeBoundingSphere();
  return g;
}

const SKIN = ['#f0c39a', '#d79a6c', '#c0824f', '#8a5636', '#f4d2ae', '#cf935f', '#64412a'];
const HAIR = ['#1c1410', '#2a1d15', '#44291b', '#6b3f22', '#9a6436', '#cfa04e', '#6c6157', '#c0b29d', '#1c1410'];
const TOPS = ['#b8402c', '#3a659a', '#567033', '#d39a32', '#6f4a7c', '#c06a78', '#3b7074', '#dfc594', '#a3532a', '#424663',
  '#8c2a22', '#6a9ac0', '#6f883d', '#dcb04c', '#393637', '#9a6b52', '#c27a34', '#5e958c', '#524942', '#44503a'];
const PANTS = ['#3a4f72', '#2c3c58', '#494545', '#5c4632', '#74644c', '#b7a27a', '#393637', '#653a32', '#36503f', '#6a6078'];
const SHOES = ['#e6d6b2', '#1f1410', '#6b4128', '#c0b29d', '#bd3a2a', '#2e3049', '#f0deb6'];
const BAGS = ['#393637', '#6b4128', '#3a659a', '#567033', '#a3532a', '#8c2a22', '#d39a32'];

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const pickC = (arr) => arr[Math.floor(Math.random() * arr.length)];
const _c = new THREE.Color();
const _m = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();

const VERTEX_HEAD = `#include <common>
  attribute vec3 aTag;
  attribute vec3 iSkin; attribute vec3 iHair; attribute vec3 iTop; attribute vec3 iPants; attribute vec3 iShoes; attribute vec3 iAccent;
  attribute vec4 iAnim; attribute vec3 iStyle;
  uniform float uTime;
  varying vec3 vPartColor;
  varying float vFlash;
  vec3 rotX(vec3 p, float a, vec3 piv) {
    vec3 q = p - piv; float c = cos(a), s = sin(a);
    return vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z) + piv;
  }
  vec3 partColor(int p) {
    if (p == ${P.SKIN}) return iSkin;
    if (p == ${P.HAIR}) return iHair;
    if (p == ${P.TOP}) return iTop;
    if (p == ${P.PANTS}) return iPants;
    if (p == ${P.SHOES}) return iShoes;
    if (p == ${P.ACCENT}) return iAccent;
    if (p == ${P.TOP_D}) return iTop * 0.55;
    if (p == ${P.PANTS_D}) return iPants * 0.6;
    if (p == ${P.SHIRT}) return vec3(0.72, 0.60, 0.40);
    if (p == ${P.SKIN_D}) return iSkin * vec3(0.72, 0.62, 0.58);
    if (p == ${P.HAIR_L}) return iHair * 1.5 + 0.015;
    // T-Shirt und Rock-Outfit haben kurze Ärmel
    if (p == ${P.SLEEVE}) return (iStyle.y < 0.5 || abs(iStyle.y - ${WEAR.ROCK}.0) < 0.5) ? iSkin : iTop;
    return vec3(0.022, 0.012, 0.009);
  }`;

const VERTEX_NORMAL = `#include <beginnormal_vertex>
  float ph = uTime * 7.5 + iAnim.x;
  float sw = sin(ph) * iAnim.y;
  float limbAng = 0.0;
  float limb = aTag.y;
  vec3 piv = vec3(0.0, ${HIP_Y.toFixed(3)}, 0.0);
  if (iAnim.z < 0.5) {
    if (limb > 0.5 && limb < 1.5) limbAng = sw * 0.62;
    else if (limb > 1.5 && limb < 2.5) limbAng = -sw * 0.62;
    else if (limb > 2.5 && limb < 3.5) limbAng = -sw * 0.55;
    else if (limb > 3.5 && limb < 4.5) limbAng = sw * 0.55;
  } else if (iAnim.z < 1.5) {
    float pd = sin(uTime * 5.0 + iAnim.x) * 0.35;
    if (limb > 0.5 && limb < 1.5) limbAng = -1.15 + pd;
    else if (limb > 1.5 && limb < 2.5) limbAng = -1.15 - pd;
    else if (limb > 2.5 && limb < 4.5) limbAng = -0.95;
  } else if (iAnim.z < 2.5) {
    if (limb > 2.5 && limb < 4.5) limbAng = -0.75;
  } else {
    // 3: Arme hochgerissen (Panik / Treffer)
    if (limb > 0.5 && limb < 1.5) limbAng = sw * 0.8;
    else if (limb > 1.5 && limb < 2.5) limbAng = -sw * 0.8;
    else if (limb > 2.5 && limb < 4.5) limbAng = 2.6 + sw * 0.3;
  }
  if (limb > 3.5 && limb < 4.5 && abs(iStyle.z - ${CARRY.SCHIRM}.0) < 0.5 && iAnim.z < 0.5) limbAng = -1.5;   // hält den Schirm
  if (limb > 2.5 && limb < 4.5) piv = vec3(0.0, ${SHOULDER_Y.toFixed(3)}, 0.0);
  objectNormal = rotX(objectNormal, limbAng, vec3(0.0));
  vPartColor = partColor(int(aTag.x + 0.5));
  vFlash = iAnim.w;`;

const VERTEX_POS = `#include <begin_vertex>
  // Teile anderer Outfits auf einen Punkt im Körper zusammenziehen (Fläche null, wird nicht gezeichnet)
  float worn = aTag.z < 0.5 || abs(aTag.z - iStyle.x) < 0.5 || abs(aTag.z - iStyle.y) < 0.5 || abs(aTag.z - iStyle.z) < 0.5 ? 1.0 : 0.0;
  transformed = mix(vec3(0.0, 0.8, 0.0), transformed, worn);
  if (limb < 4.5 && worn > 0.5) transformed = rotX(transformed, limbAng, piv);
  // Wippen beim Gehen, Kopf nickt leicht nach
  float bob = abs(sin(ph)) * 0.04 * min(iAnim.y, 1.3) * step(iAnim.z, 0.5);
  transformed.y += bob;
  if (limb > 4.5) transformed.y += bob * 0.4;
  // Treffer: kurz gestaucht
  transformed.y *= 1.0 - iAnim.w * 0.12;
  transformed.xz *= 1.0 + iAnim.w * 0.1;`;

export class Crowd {
  constructor(parent, count, castShadow = true, figureScale = FIGURE_SCALE) {
    if (!personGeo) personGeo = buildPersonGeometry();
    this.count = count;
    this.figureScale = figureScale;
    this.scaleVar = new Float32Array(count).fill(1);
    const geo = personGeo.clone();
    this.attrs = {};
    // iAnim: Phase, Schrittweite, Haltung, Aufblitzen. Mit iStyle sind 15 der 16 Attribute belegt.
    Object.entries({ iSkin: 3, iHair: 3, iTop: 3, iPants: 3, iShoes: 3, iAccent: 3, iAnim: 4, iStyle: 3 }).forEach(([k, n]) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(count * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(k, a);
      this.attrs[k] = a;
    });
    this.timeUniform = { value: 0 };
    this.fx = new Float32Array(count);     // Aufblitzen bei Treffern (1 → 0)
    this._fxT = performance.now();
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true });
    const tu = this.timeUniform;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = tu;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', VERTEX_HEAD)
        .replace('#include <beginnormal_vertex>', VERTEX_NORMAL)
        .replace('#include <begin_vertex>', VERTEX_POS);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPartColor;\nvarying float vFlash;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vPartColor;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vPartColor * 0.12 + vec3(1.0, 0.95, 0.85) * vFlash * 1.6;');
      cellShade(shader);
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
    _c.set(hex);
    this.attrs[attr].setXYZ(i, _c.r, _c.g, _c.b);
    this.attrs[attr].needsUpdate = true;
  }

  // look: Farben, wahlweise style [Kopf, Oberteil, Gepäck]; ohne style aus den Farben abgeleitet
  setLook(i, look) {
    this._set('iSkin', i, look.skin);
    this._set('iHair', i, look.hair);
    this._set('iTop', i, look.top);
    this._set('iPants', i, look.pants);
    this._set('iShoes', i, look.shoes);
    this._set('iAccent', i, look.accent || look.top);
    this.attrs.iStyle.setXYZ(i, ...styleFor(look));
    this.attrs.iStyle.needsUpdate = true;
  }

  // Schirm auf oder zu; das übrige Gepäck kommt danach zurück
  setUmbrella(i, on) {
    const a = this.attrs.iStyle, had = a.getZ(i) === CARRY.SCHIRM;
    if (on === had) return;
    if (on) { (this._bag || (this._bag = {}))[i] = a.getZ(i); a.setZ(i, CARRY.SCHIRM); } else a.setZ(i, this._bag[i]);
    a.needsUpdate = true;
  }

  randomLook(i) {
    this.setLook(i, {
      skin: pickC(SKIN), hair: pickC(HAIR), top: pickC(TOPS), pants: pickC(PANTS), shoes: pickC(SHOES),
      accent: pickC(BAGS), style: randomStyle(Math.random)
    });
    this.scaleVar[i] = 0.9 + Math.random() * 0.16;
  }

  // pose: 0 gehen, 1 Rad fahren, 2 Scooter stehen
  setAnim(i, phase, amp, pose) {
    this.attrs.iAnim.setXYZ(i, phase, amp, pose);
    this.attrs.iAnim.needsUpdate = true;
  }

  write(i, obj, visible, yOffset = 0) {
    if (!visible) { this.mesh.setMatrixAt(i, ZERO); return; }
    const s = this.scaleVar[i] * this.figureScale;
    obj.updateMatrix();
    _m2.makeScale(s, s, s);
    _m2.setPosition(0, yOffset, 0);
    this.mesh.setMatrixAt(i, _m.copy(obj.matrix).multiply(_m2));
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
