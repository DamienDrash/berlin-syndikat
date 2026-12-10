import * as THREE from 'three';
import {
  getRoofTexture,
  getBusinessTexture,
  getWaterTexture,
  getFacadeAtlasTexture
} from './pixelTextures.js';
import {
  geoToWorld,
  OSM_OVERVIEW,
  BERLIN_DISTRICT_POLYGONS,
  BERLIN_BOUNDS,
  BERLIN_LANDMARKS,
  getPolygonCentroid,
  polygonArea,
  pointInRings,
  flatToPts
} from '../data/berlinMapGeo.js';
import { OsmTileManager } from './osmTiles.js';
import { initModels, setVehicleLightLevel } from './models.js';
import { Effects } from './effects.js';
import { BerlinTrafficSystem } from './berlinTraffic.js';
import { MissionRunner } from './missions.js';
import { StreetLife } from './streetLife.js';
import { StreetPlayer } from './streetPlayer.js';
import { settings } from './settings.js';
import { DriveCams, DRIVE_VIEWS, VIEW_NAMES } from './driveViews.js';
import { GamepadInput } from './gamepad.js';
import { TouchControls, isTouchDevice } from '../ui/touchControls.js';
import { t } from '../i18n/index.js';

// Maßstab: 1 Einheit = 1 Meter. Karte: echte OpenStreetMap-Daten (Straßen, Gebäude, Gewässer, Bezirke).
const FRUSTUM = 110;            // sichtbare Höhe in Metern bei zoom = 1
const STREET_ZOOM = 2.0;           // ~55 m Bildhöhe im Straßenmodus (nah dran, Figuren gut sichtbar)
const STREET_PITCH = 0.72;          // Schrägsicht auf der Straße (~41°)
const CHASE_PITCH = 0.6;            // Verfolgerkamera: flacher, Blick nach vorn
const CITY_PITCH = 1.38;            // Stadtplan: fast senkrecht (~79°), Nord-Süd kaum gestaucht
const MIN_ZOOM = FRUSTUM / 60000;
const MAX_ZOOM = FRUSTUM / 30;
const TILE_STREAM_EXTENT = 2600; // ab dieser Bildhöhe (m) werden Detailkacheln gestreamt
const LABEL_EXTENT = 5000;       // ab dieser Bildhöhe erscheinen die Bezirkslabels

// Bekannte Straßenpunkte je Bezirk (Spawn/Teleport); wird nach dem Laden auf die nächste Fahrbahn gesetzt
const _projV = new THREE.Vector3();

const DISTRICT_SPAWNS = {
  mitte: [52.5170, 13.3889],                    // Friedrichstraße / Unter den Linden
  friedrichshain_kreuzberg: [52.4993, 13.4183],  // Kottbusser Tor
  neukoelln: [52.4815, 13.4405],                 // Sonnenallee
  charlottenburg_wilmersdorf: [52.5033, 13.3285],// Kurfürstendamm
  tempelhof_schoeneberg: [52.4846, 13.3858],     // Tempelhofer Damm
  pankow: [52.5413, 13.4123],                    // Schönhauser Allee
  lichtenberg: [52.5141, 13.4985],               // Frankfurter Allee
  reinickendorf: [52.5633, 13.3283],             // Kurt-Schumacher-Platz
  spandau: [52.5367, 13.2035],                   // Altstadt Spandau
  steglitz_zehlendorf: [52.4580, 13.3215],       // Schloßstraße
  treptow_koepenick: [52.4565, 13.5790],         // Bahnhofstraße Köpenick
  marzahn_hellersdorf: [52.5445, 13.5455]        // Marzahner Promenade
};

const GROUND_TINTS = {
  mitte: '#b9b2a6',
  friedrichshain_kreuzberg: '#b8ada3',
  neukoelln: '#bcb0a2',
  charlottenburg_wilmersdorf: '#bdb7aa',
  tempelhof_schoeneberg: '#b9b0a4',
  pankow: '#b4b29f',
  lichtenberg: '#b1b2aa',
  reinickendorf: '#aeb39f',
  spandau: '#afb39f',
  steglitz_zehlendorf: '#a9b39a',
  treptow_koepenick: '#a8b298',
  marzahn_hellersdorf: '#b0b3ab'
};

function triangulateFlat(polys, y, positions, indices) {
  // polys: [[outerPts, ...holePts]] mit {x,z}
  polys.forEach((rings) => {
    const toV2 = (r) => r.map((p) => new THREE.Vector2(p.x, p.z));
    const outer = toV2(rings[0]);
    if (outer.length < 3) return;
    const holes = rings.slice(1).filter((h) => h.length >= 3).map(toV2);
    let faces;
    try { faces = THREE.ShapeUtils.triangulateShape(outer, holes); } catch (e) { return; }
    const all = outer.concat(...holes);
    const base = positions.length / 3;
    all.forEach((p) => positions.push(p.x, y, p.y));
    faces.forEach(([a, b, c]) => {
      const A = all[a], B = all[b], C = all[c];
      const cross = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
      if (cross < 0) indices.push(base + a, base + b, base + c);
      else indices.push(base + a, base + c, base + b);
    });
  });
}

function flatGeometry(polys, y) {
  const positions = [];
  const indices = [];
  triangulateFlat(polys, y, positions, indices);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export class BerlinWorld {
  constructor(container, districts, callbacks = {}) {
    this.container = container;
    this.districts = districts;
    this.cb = callbacks;

    this.mode = 'street'; // 'street' (Straßenebene) | 'city' (Übersicht aller 12 Bezirke)
    this.pixelScale = 1.0;
    this.selectedDistrictId = 'neukoelln';
    this.hoveredDistrictId = null;
    this.placementBizDef = null;

    this.districtMeshes = new Map();
    this.districtBorders = new Map();
    this.districtPlatforms = [];
    this.districtAnchors = new Map();
    this.districtCentroids = new Map();
    this.districtPolysWorld = new Map();
    this.businessMeshes = new Map();

    this.waterTex = null;
    this.tvBeacon = null;
    this.overviewLines = [];

    this.camTarget = new THREE.Vector3(0, 0, 0);
    this.camDesiredTarget = new THREE.Vector3(0, 0, 0);
    // Genordet: Kamera steht im Süden und blickt nach Norden (Norden = oben)
    this.camYaw = 0;
    this.camDesiredYaw = 0;
    this.camPitch = STREET_PITCH;
    this.camDesiredPitch = STREET_PITCH;
    this.zoom = STREET_ZOOM;
    this.desiredZoom = STREET_ZOOM;
    this.frustumSize = FRUSTUM;

    this.isDragging = false;
    this.dragMoved = false;
    this.lastMouse = { x: 0, y: 0 };
    this.keys = new Set();
    this.analog = { x: 0, y: 0, gas: 0, brake: 0 };
    this.keys.analog = this.analog;
    this._padKeys = new Set();
    this.pad = new GamepadInput();
    this.pad.onConnect = (id, on) => { if (this.cb.onPlayerToast) this.cb.onPlayerToast(t(on ? 'Gamepad verbunden' : 'Gamepad getrennt')); };
    this.touch = null; // TouchControls setzt sich hier ein

    this.raycaster = new THREE.Raycaster();
    this.mouseNdc = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this._initRenderer();
    this._initScene();
    this._initLights();
    this._buildBrandenburgTerrain();
    this._buildRealBerlinDistricts();
    this._buildOverviewLayers();
    this._buildRealLandmarks();

    // Detailkarte: echte Gebäude/Straßen als gestreamte 500-m-Kacheln
    this.nightUniform = { value: 0 };
    // Durchblick: Gebäude/Bäume zwischen Kamera und Spielfigur werden ausgeblendet
    this.cutUniforms = {
      uCutPos: { value: new THREE.Vector3() },
      uCutDir: { value: new THREE.Vector3(0, 1, 0) },
      uCutOn: { value: 0 },
      uCutR: { value: 0 }
    };
    this._cutTimer = 0;
    this._cutWant = 0;
    this.tileMats = {
      walls: this._makeFacadeMaterial(),
      roofs: this._withCutaway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'roofs'),
      flat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
      trees: this._withCutaway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), 'trees')
    };
    this.tiles = new OsmTileManager(this.scene, this.tileMats);

    // Detaillierte Fahrzeug-/Figurenmodelle (Lack- und Glasreflexionen)
    initModels(this.renderer);

    // Verkehr & Passanten auf dem echten Straßennetz rund um den Spieler
    this.effects = new Effects(this.scene);
    this.traffic = new BerlinTrafficSystem(this.scene, this.tiles, this.effects);

    // Spielfigur startet auf der Sonnenallee (Neukölln)
    const startPt = geoToWorld(...DISTRICT_SPAWNS.neukoelln);
    this.player = new StreetPlayer(this.scene, startPt.x, startPt.z);
    this.pendingSnap = true;
    this.camTarget.set(startPt.x, 0, startPt.z);
    this.camDesiredTarget.set(startPt.x, 0, startPt.z);
    this._streamTimer = 0;

    // Straßenjobs (Marker, Kämpfe, Fahndung)
    this.missions = new MissionRunner(this, {});
    this.streetLife = new StreetLife(this, {});
    this.aimPoint = null;
    this.fireHeld = false;
    this._aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
    this._aimV = new THREE.Vector3();

    this._bindControls();
    if (isTouchDevice()) new TouchControls(this); // setzt sich selbst als this.touch
  }

  // Fragmente im Zylinder zwischen Spieler und Kamera verwerfen (Blick auf die Figur frei halten)
  _cutawayShader(shader) {
    Object.assign(shader.uniforms, this.cutUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCutW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutW;\nuniform vec3 uCutPos; uniform vec3 uCutDir; uniform float uCutOn; uniform float uCutR;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float cutRim = 0.0;
        if (uCutOn > 0.5 && uCutR > 0.05) {
          vec3 d = vCutW - uCutPos;
          float t = dot(d, uCutDir);
          float perp = length(d - t * uCutDir);
          if (t > 1.5 && vCutW.y > 2.2) {
            // scharfer Schnitt (passt zur Pixelgrafik) mit dunklem Rand, damit er als Fenster lesbar ist
            if (perp < uCutR) discard;
            cutRim = step(perp, uCutR + 0.45);
          }
        }`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb *= 1.0 - 0.6 * cutRim;');
  }

  _withCutaway(mat, key) {
    mat.onBeforeCompile = (shader) => this._cutawayShader(shader);
    mat.customProgramCacheKey = () => `cutaway-${key}`;
    return mat;
  }

  // Fassaden-Material: Atlas mit 16 Stilen, Putzfarbe pro Gebäude, nachts beleuchtete Fenster
  _makeFacadeMaterial() {
    const mat = new THREE.MeshStandardMaterial({ map: getFacadeAtlasTexture(), vertexColors: true, roughness: 0.82 });
    const night = this.nightUniform;
    mat.onBeforeCompile = (shader) => {
      this._cutawayShader(shader);
      shader.uniforms.uNight = night;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aCell;\nvarying float vCell;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvCell = aCell;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vCell;\nuniform float uNight;\nfloat facHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }')
        .replace('#include <map_fragment>', `
          float winGlow = 0.0;
          {
            vec2 f = fract(vMapUv);
            float row = floor(vCell / 4.0 + 0.01);
            float col = vCell - row * 4.0;
            vec2 cuv = vec2((col + 0.015 + f.x * 0.97) / 4.0, (3.0 - row + 0.015 + f.y * 0.97) / 4.0);
            vec4 tx = textureGrad(map, cuv, dFdx(vMapUv) * 0.2425, dFdy(vMapUv) * 0.2425);
            float tint = clamp((tx.a - 0.75) * 4.0, 0.0, 1.0);
            float glass = clamp((0.75 - tx.a) * 4.0, 0.0, 1.0);
            diffuseColor.rgb *= tx.rgb * mix(vec3(1.0), vColor, tint);
            vec2 cellId = floor(vMapUv) + vec2(vColor.r * 97.0, vColor.g * 131.0 + vCell * 7.0);
            float lit = step(facHash(cellId), 0.38);
            winGlow = glass * lit * uNight;
          }
        `)
        .replace('#include <color_fragment>', '')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.74, 0.38) * winGlow * 1.6;');
    };
    mat.customProgramCacheKey = () => 'osm-facade-atlas';
    return mat;
  }

  get viewExtent() {
    return this.frustumSize / this.zoom;
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.NoToneMapping; // Handled accurately in our 64-bit HDR shader!
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);
    this._init64BitHDRPipeline();
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  _init64BitHDRPipeline() {
    // HDR-Zwischenbild (RGBA16F) mit Tiefe: Grundlage für Tonwerte, warme Farbgebung und Konturen
    this.hdrTarget = new THREE.WebGLRenderTarget(800, 500, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true
    });
    this.hdrTarget.depthTexture = new THREE.DepthTexture(800, 500);
    this.hdrTarget.depthTexture.type = THREE.UnsignedIntType;

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.hdrTarget.texture },
        tDepth: { value: this.hdrTarget.depthTexture },
        uTexelSize: { value: new THREE.Vector2(1 / 800, 1 / 500) },
        uDepthRange: { value: 4999 },
        uEdge: { value: 1.0 },
        uOutline: { value: 1.0 },
        uNight: { value: 0 },
        uPersp: { value: 0 },
        uNear: { value: 0.25 },
        uFar: { value: 900 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform vec2 uTexelSize;
        uniform float uDepthRange;
        uniform float uEdge;
        uniform float uOutline;
        uniform float uNight;
        uniform float uPersp;
        uniform float uNear;
        uniform float uFar;
        varying vec2 vUv;

        vec3 acesToneMap(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }
        // Orthografische Kamera: Tiefe ist linear, in Meter umrechnen
        // Perspektive (Cockpit): Tiefe ist nicht linear und wird umgerechnet
        float depthM(vec2 uv) {
          float z = texture2D(tDepth, uv).x;
          if (uPersp < 0.5) return z * uDepthRange;
          float ndc = z * 2.0 - 1.0;
          return 2.0 * uNear * uFar / (uFar + uNear - ndc * (uFar - uNear));
        }

        void main() {
          vec3 base = texture2D(tDiffuse, vUv).rgb;
          vec3 blur = (
            texture2D(tDiffuse, vUv + vec2(uTexelSize.x * 2.0, 0.0)).rgb +
            texture2D(tDiffuse, vUv - vec2(uTexelSize.x * 2.0, 0.0)).rgb +
            texture2D(tDiffuse, vUv + vec2(0.0, uTexelSize.y * 2.0)).rgb +
            texture2D(tDiffuse, vUv - vec2(0.0, uTexelSize.y * 2.0)).rgb
          ) * 0.25;
          vec3 bloom = max(blur - vec3(0.9), vec3(0.0)) * (0.3 + uNight * 0.5);
          vec3 hdr = (base + bloom) * 1.1;
          vec3 srgb = pow(acesToneMap(hdr), vec3(1.0 / 2.2));

          // Warme Farbgebung: Schatten leicht violett, Lichter golden, Farben satter
          float luma = dot(srgb, vec3(0.299, 0.587, 0.114));
          vec3 shadowTint = mix(vec3(0.94, 0.92, 1.04), vec3(0.80, 0.84, 1.10), uNight);
          vec3 lightTint = mix(vec3(1.03, 1.01, 0.96), vec3(1.05, 1.0, 0.92), uNight);
          srgb *= mix(shadowTint, lightTint, smoothstep(0.05, 0.85, luma));
          luma = dot(srgb, vec3(0.299, 0.587, 0.114));
          srgb = mix(vec3(luma), srgb, 1.28);

          // Konturen: Pixel hinter einer Kante (deutlich größere Tiefe als ein Nachbar) abdunkeln
          float d = depthM(vUv);
          float dn = min(min(depthM(vUv + vec2(uTexelSize.x, 0.0)), depthM(vUv - vec2(uTexelSize.x, 0.0))),
                         min(depthM(vUv + vec2(0.0, uTexelSize.y)), depthM(vUv - vec2(0.0, uTexelSize.y))));
          float thr = uPersp > 0.5 ? max(0.35, d * 0.06) : uEdge;
          float edge = step(thr, d - dn) * uOutline * (uPersp > 0.5 ? 1.0 - smoothstep(250.0, 600.0, d) : 1.0);
          srgb = mix(srgb, vec3(0.20, 0.13, 0.09), edge * 0.62);

          gl_FragColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);
        }
      `
    });

    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial));
  }

  // Grafikstufe anwenden (Einstellungen)
  applyQuality() {
    const q = settings.resolvedQuality();
    this.quality = q;
    this.renderScale = q.pixelRatio;
    this.dynScale = 1;
    this.tileRadiusFactor = q.tileRadius >= 2 ? 1 : 0.75;
    this.renderer.shadowMap.enabled = q.shadows;
    if (this.sunLight) {
      this.sunLight.castShadow = q.shadows;
      if (this.sunLight.shadow.mapSize.x !== q.shadowSize) {
        this.sunLight.shadow.mapSize.set(q.shadowSize, q.shadowSize);
        if (this.sunLight.shadow.map) { this.sunLight.shadow.map.dispose(); this.sunLight.shadow.map = null; }
      }
    }
    this.scene && this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
    this._resize();
  }

  // Dynamische Auflösung: hält die Bildrate, ohne die Grafikstufe zu ändern
  _adaptResolution(dt) {
    if (!this.quality || !this.quality.auto || dt <= 0) return;
    this._fpsAcc = (this._fpsAcc || 0) + dt;
    this._fpsN = (this._fpsN || 0) + 1;
    if (this._fpsAcc < 2) return;
    const fps = this._fpsN / this._fpsAcc;
    this._fpsAcc = 0; this._fpsN = 0;
    this.fps = fps;
    const before = this.dynScale || 1;
    if (fps < 42) this.dynScale = Math.max(0.6, before - 0.1);
    else if (fps > 57) this.dynScale = Math.min(1, before + 0.05);
    if (Math.abs(this.dynScale - before) > 0.001) this._resize();
  }

  _resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const P = Math.max(1, Number(settings.values.pixelSize) || 1);
    let rw, rh;
    if (P > 1) {
      // Pixelgrafik: die Welt wird klein gezeichnet und mit harten Kanten hochskaliert.
      // Wird das Spiel langsam, werden die Pixel etwas größer statt unscharf.
      this.renderer.setPixelRatio(1);
      const px = P / (this.dynScale || 1);
      rw = Math.max(200, Math.floor(w / px));
      rh = Math.max(130, Math.floor(h / px));
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      const scale = (this.renderScale || 1) * (this.dynScale || 1);
      rw = Math.max(480, Math.floor(w * scale / this.pixelScale));
      rh = Math.max(300, Math.floor(h * scale / this.pixelScale));
    }
    this.renderer.setSize(rw, rh, false);
    this.renderH = rh;

    if (this.hdrTarget) {
      const buf = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.hdrTarget.setSize(buf.x, buf.y);
      this.postMaterial.uniforms.uTexelSize.value.set(1 / buf.x, 1 / buf.y);
      this.renderH = buf.y;
    }

    if (this.camera) {
      const aspect = w / h;
      this.camera.left = (-this.frustumSize * aspect) / 2;
      this.camera.right = (this.frustumSize * aspect) / 2;
      this.camera.top = this.frustumSize / 2;
      this.camera.bottom = -this.frustumSize / 2;
      this.camera.updateProjectionMatrix();
    }
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#8fb4d8');
    this.scene.fog = new THREE.Fog('#9fbcd9', 2000, 6000);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      1,
      5000
    );
    this.drive = new DriveCams();
    this.driveView = DRIVE_VIEWS.includes(settings.values.driveView) ? settings.values.driveView : 'verfolger';
    this._view = 'fuss';
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this._updateCameraPosition();
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight('#fff4dc', '#8a7550', 1.2);
    this.scene.add(this.hemiLight);

    this.sunDir = new THREE.Vector3(0.45, 0.78, 0.32).normalize();
    this.sunLight = new THREE.DirectionalLight('#fff2d4', 2.1);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.4;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight('#9cc8ff', 0.45);
    this.fillLight.position.set(-0.6, 0.5, -0.7);
    this.scene.add(this.fillLight);
  }

  _updateSun() {
    const E = this.viewExtent;
    const t = this.camTarget;
    const shadows = E < 900;
    this.sunLight.castShadow = shadows;
    const half = Math.min(700, Math.max(120, E * 0.9));
    const sc = this.sunLight.shadow.camera;
    if (sc.right !== half) {
      sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half;
      sc.near = 1; sc.far = 3000;
      sc.updateProjectionMatrix();
    }
    this.sunLight.position.set(t.x + this.sunDir.x * 1200, this.sunDir.y * 1200, t.z + this.sunDir.z * 1200);
    this.sunLight.target.position.set(t.x, 0, t.z);
  }

  _buildBrandenburgTerrain() {
    const geo = new THREE.PlaneGeometry(140000, 140000);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#9cbc6c', roughness: 1 }));
    mesh.position.y = -0.3;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  _buildRealBerlinDistricts() {
    this.districts.forEach((d) => {
      const polys = BERLIN_DISTRICT_POLYGONS[d.id];
      if (!polys || !polys.length) return;

      // größtes Teilpolygon für Schwerpunkt/Label
      const main = polys.reduce((a, b) => (Math.abs(polygonArea(a[0])) >= Math.abs(polygonArea(b[0])) ? a : b));
      this.districtPolysWorld.set(d.id, polys);
      const centroid = getPolygonCentroid(main);
      this.districtCentroids.set(d.id, centroid);
      this.districtAnchors.set(d.id, new THREE.Vector3(centroid.x, 30, centroid.z));

      const geo = flatGeometry(polys, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: GROUND_TINTS[d.id] || '#b5b0a5',
        roughness: 0.97,
        emissive: new THREE.Color(d.color),
        emissiveIntensity: 0
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      mesh.userData = { districtId: d.id };
      this.scene.add(mesh);
      this.districtMeshes.set(d.id, mesh);
      this.districtPlatforms.push(mesh);

      const lineMat = new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: 0.72, depthTest: false });
      polys.forEach((rings) => {
        const pts = rings[0].map((p) => new THREE.Vector3(p.x, 0.5, p.z));
        pts.push(pts[0].clone());
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
        line.renderOrder = 5;
        this.scene.add(line);
        (this.districtLineObjs || (this.districtLineObjs = [])).push(line);
      });
      this.districtBorders.set(d.id, lineMat);
    });
  }

  _buildOverviewLayers() {
    // Großflächige Gewässer und Grünflächen (vereinfacht) – sichtbar auf allen Zoomstufen
    this.waterTex = getWaterTexture();
    this.waterTex.repeat.set(1 / 40, 1 / 40);
    const waterMat = new THREE.MeshStandardMaterial({ color: '#3d7fb5', roughness: 0.3, metalness: 0.1 });
    const waterPolys = OSM_OVERVIEW.water.map((rings) => rings.map(flatToPts));
    const water = new THREE.Mesh(flatGeometry(waterPolys, 0.05), waterMat);
    water.receiveShadow = true;
    this.scene.add(water);

    const greenColors = ['#78ab62', '#4a8150', '#869f70', '#8cab70', '#b8b07a', '#8fa892'];
    const byKind = new Map();
    OSM_OVERVIEW.green.forEach(([kind, rings]) => {
      if (!byKind.has(kind)) byKind.set(kind, []);
      byKind.get(kind).push(rings.map(flatToPts));
    });
    byKind.forEach((polys, kind) => {
      const m = new THREE.Mesh(
        flatGeometry(polys, 0.02 + kind * 0.002),
        new THREE.MeshStandardMaterial({ color: greenColors[kind] || greenColors[0], roughness: 1 })
      );
      m.receiveShadow = true;
      this.scene.add(m);
    });

    // Hauptstraßen und Bahnstrecken als Linien für die Stadtübersicht
    const roadColors = ['#f59e0b', '#f97316', '#fbbf24', '#fde68a', '#f1f5f9'];
    const roadVerts = new Map();
    OSM_OVERVIEW.roads.forEach(([code, flat]) => {
      if (!roadVerts.has(code)) roadVerts.set(code, []);
      const arr = roadVerts.get(code);
      for (let i = 0; i < flat.length - 2; i += 2) arr.push(flat[i], 1.0, flat[i + 1], flat[i + 2], 1.0, flat[i + 3]);
    });
    [...roadVerts.keys()].sort((a, b) => b - a).forEach((code) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts.get(code), 3));
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: roadColors[code] || '#ffffff', transparent: true, opacity: code <= 2 ? 0.95 : 0.6 }));
      l.renderOrder = 4 - code;
      this.scene.add(l);
      this.overviewLines.push(l);
    });
    const railVerts = [];
    OSM_OVERVIEW.rail.forEach(([, flat]) => {
      for (let i = 0; i < flat.length - 2; i += 2) railVerts.push(flat[i], 1.0, flat[i + 1], flat[i + 2], 1.0, flat[i + 3]);
    });
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(railVerts, 3));
    const rl = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#7c3aed', transparent: true, opacity: 0.55 }));
    this.scene.add(rl);
    this.overviewLines.push(rl);
  }

  _buildRealLandmarks() {
    // Fernsehturm (368 m, Kugel auf ~207 m) – maßstabsgetreu
    const tvPos = geoToWorld(BERLIN_LANDMARKS.fernsehturm.lat, BERLIN_LANDMARKS.fernsehturm.lon);
    const tvGroup = new THREE.Group();
    tvGroup.position.set(tvPos.x, 0, tvPos.z);
    this.scene.add(tvGroup);

    const shaftMat = new THREE.MeshStandardMaterial({ color: '#d4d8dd', roughness: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 16, 250, 24), shaftMat);
    shaft.position.y = 125;
    shaft.castShadow = true;
    tvGroup.add(shaft);

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(16, 24, 16),
      new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: 0.25, metalness: 0.7 })
    );
    sphere.position.y = 207;
    sphere.castShadow = true;
    tvGroup.add(sphere);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 118, 10), new THREE.MeshStandardMaterial({ color: '#e5e7eb' }));
    antenna.position.y = 250 + 59;
    tvGroup.add(antenna);
    const redBand = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 20, 10), new THREE.MeshStandardMaterial({ color: '#dc2626' }));
    redBand.position.y = 340;
    tvGroup.add(redBand);

    this.tvBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 8, 6),
      new THREE.MeshBasicMaterial({ color: '#ff2a54' })
    );
    this.tvBeacon.position.y = 369;
    tvGroup.add(this.tvBeacon);

    // Siegessäule (67 m) mit goldener Viktoria
    const sgPos = geoToWorld(BERLIN_LANDMARKS.siegessaeule.lat, BERLIN_LANDMARKS.siegessaeule.lon);
    const sg = new THREE.Group();
    sg.position.set(sgPos.x, 0, sgPos.z);
    const stone = new THREE.MeshStandardMaterial({ color: '#b9a98f', roughness: 0.8 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(22, 8, 22), stone);
    base.position.y = 4;
    sg.add(base);
    const hall = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 16), stone);
    hall.position.y = 12;
    sg.add(hall);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 42, 16), new THREE.MeshStandardMaterial({ color: '#d6cbb5' }));
    column.position.y = 16 + 21;
    column.castShadow = true;
    sg.add(column);
    const victoria = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 8), new THREE.MeshStandardMaterial({ color: '#e8b923', metalness: 0.8, roughness: 0.3, emissive: '#7a5a00', emissiveIntensity: 0.3 }));
    victoria.position.y = 58 + 4.5;
    victoria.castShadow = true;
    sg.add(victoria);
    this.scene.add(sg);
  }

  setMode(newMode) {
    this.mode = newMode === 'city' ? 'city' : 'street';
    if (this.mode === 'street') {
      this.camDesiredPitch = STREET_PITCH;
      this.desiredZoom = STREET_ZOOM;
      this.camDesiredTarget.set(this.player.pos.x, 0, this.player.pos.z);
    } else {
      // Stadtplan: fast senkrecht und immer genordet, damit man Berlin an seiner Form erkennt
      this.camDesiredPitch = CITY_PITCH;
      this.camDesiredYaw = Math.round(this.camDesiredYaw / (Math.PI * 2)) * Math.PI * 2;
      this.desiredZoom = this._fitBerlinZoom();
      const c = this._cityCenter(this.desiredZoom);
      this.camDesiredTarget.set(c.x, 0, c.z);
    }
  }

  // Sichtbarer Bereich ohne die seitlichen Panels (in Pixeln), damit der Stadtplan dort mittig sitzt
  _viewInsets() {
    const cw = this.container.clientWidth || window.innerWidth;
    let left = 0, right = 0;
    const l = document.getElementById('district-sidebar');
    const r = document.getElementById('right-panel');
    if (l && l.offsetParent) left = Math.max(0, l.getBoundingClientRect().right);
    if (r && r.offsetParent) right = Math.max(0, cw - r.getBoundingClientRect().left);
    return { left, right, cw, ch: this.container.clientHeight || window.innerHeight };
  }

  _fitBerlinZoom() {
    const h = BERLIN_BOUNDS.maxZ - BERLIN_BOUNDS.minZ;
    const w = BERLIN_BOUNDS.maxX - BERLIN_BOUNDS.minX;
    const v = this._viewInsets();
    const aspect = Math.max(0.3, (v.cw - v.left - v.right) / v.ch);
    const needed = Math.max(h * Math.sin(CITY_PITCH) / 0.9, (w / aspect) / 0.9);
    return Math.max(MIN_ZOOM, FRUSTUM / needed);
  }

  // Stadtplan-Mitte so verschieben, dass Berlin im freien Bereich zwischen den Panels liegt
  _cityCenter(zoom) {
    const v = this._viewInsets();
    const metersPerPx = (FRUSTUM / zoom) / v.ch;
    return {
      x: (BERLIN_BOUNDS.minX + BERLIN_BOUNDS.maxX) / 2 - ((v.left - v.right) / 2) * metersPerPx,
      z: (BERLIN_BOUNDS.minZ + BERLIN_BOUNDS.maxZ) / 2
    };
  }


  rotateCamera(deltaQuarterTurns) {
    this.camDesiredYaw += deltaQuarterTurns * (Math.PI / 2);
  }

  getDistrictSpawn(districtId) {
    const s = DISTRICT_SPAWNS[districtId];
    if (s) return geoToWorld(s[0], s[1]);
    return this.districtCentroids.get(districtId);
  }

  teleportPlayerToDistrict(districtId) {
    const c = this.getDistrictSpawn(districtId);
    if (c) {
      this.player.teleport(c.x, c.z);
      this.pendingSnap = true;
      this.camDesiredTarget.set(c.x, 0, c.z);
      this.camTarget.set(c.x, 0, c.z);
    }
  }

  districtAt(x, z) {
    for (const [id, polys] of this.districtPolysWorld.entries()) {
      for (let i = 0; i < polys.length; i++) {
        if (pointInRings(x, z, polys[i])) return id;
      }
    }
    return null;
  }

  getPlayerLocationInfo() {
    const px = this.player.pos.x;
    const pz = this.player.pos.z;
    const currentDistrict = this.districtAt(px, pz) || this.selectedDistrictId;
    const st = this.tiles.nearestStreet(px, pz, 45);
    return { districtId: currentDistrict, streetName: st ? st.name : 'Berliner Kiez', x: px, z: pz };
  }

  spawnPolicePatrol(districtId) {
    if (this.mode === 'street') {
      this.traffic.spawnPoliceNear(this.player.pos.x, this.player.pos.z);
    } else {
      const c = this.getDistrictSpawn(districtId);
      if (c) this.traffic.spawnPoliceNear(c.x, c.z);
    }
  }

  syncBusinesses(ownedBusinesses) {
    ownedBusinesses.forEach((biz) => {
      if (this.businessMeshes.has(biz.uid)) return;
      let bx = biz.worldX;
      let bz = biz.worldZ;
      if (bx === undefined || bz === undefined) {
        // Ohne Klickposition: in der Nähe des Bezirks-Spawns an einer Straße
        const c = this.getDistrictSpawn(biz.districtId) || { x: 0, z: 0 };
        const ang = Math.random() * Math.PI * 2;
        const r = 40 + Math.random() * 160;
        bx = c.x + Math.cos(ang) * r;
        bz = c.z + Math.sin(ang) * r;
      }

      const h = 9 + biz.tier * 3.5;
      const w = 11 + (biz.tier >= 4 ? 4 : 0);
      const tex = getBusinessTexture(biz.typeId, biz.neonColor || '#00e5ff');
      tex.repeat.set(1, 1);
      const sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
      const roofMat = new THREE.MeshStandardMaterial({ map: getRoofTexture('#334155'), roughness: 0.8 });

      const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [
        sideMat, sideMat, roofMat, roofMat, sideMat, sideMat
      ]);
      building.position.set(bx, h / 2, bz);
      building.castShadow = true;
      building.receiveShadow = true;

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(3, 0),
        new THREE.MeshBasicMaterial({ color: biz.neonColor || '#facc15' })
      );
      beacon.position.y = h / 2 + 6;
      building.add(beacon);

      building.scale.set(0.1, 0.1, 0.1);
      this.scene.add(building);
      this.businessMeshes.set(biz.uid, { mesh: building, beacon, x: bx, z: bz });
    });
  }

  setSelectedDistrict(districtId, focusCamera = false) {
    this.selectedDistrictId = districtId;
    this._refreshDistrictHighlights();
    if (focusCamera) {
      if (this.mode === 'city') {
        const c = this.districtCentroids.get(districtId);
        if (c) this.camDesiredTarget.set(c.x, 0, c.z);
      } else {
        this.teleportPlayerToDistrict(districtId);
      }
    }
  }

  _refreshDistrictHighlights() {
    this.districtBorders.forEach((mat, id) => {
      mat.opacity = id === this.selectedDistrictId ? 1.0 : (id === this.hoveredDistrictId ? 0.88 : 0.42);
    });
    // Farbige Hervorhebung nur in der Stadtübersicht, nicht auf Straßenebene
    const k = Math.max(0, Math.min(1, (this.viewExtent - 2500) / 3000));
    this._highlightK = k;
    this.districtMeshes.forEach((mesh, id) => {
      mesh.material.emissiveIntensity = k * (id === this.selectedDistrictId ? 0.14 : (id === this.hoveredDistrictId ? 0.07 : 0));
    });
  }

  // Fahransicht wechseln (Taste V); gilt für alle Fahrzeuge und wird gespeichert
  cycleDriveView() {
    const i = DRIVE_VIEWS.indexOf(this.driveView);
    this.driveView = DRIVE_VIEWS[(i + 1) % DRIVE_VIEWS.length];
    settings.set('driveView', this.driveView);
    return t(VIEW_NAMES[this.driveView]);
  }

  get cockpitActive() {
    return this.mode === 'street' && !!this.player.inVehicle && this.driveView === 'cockpit' && !(this.player.anim && this.player.anim.kind === 'enter');
  }

  // Kamera beim Wechsel zwischen zu Fuß und den Fahransichten umstellen
  _applyView(view) {
    const prev = this._view;
    this._view = view;
    const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    if (prev === 'fuss' || prev === 'oben') this._footYaw = this.camDesiredYaw;
    if (view === 'fuss' || view === 'oben') {
      // zurück zur genordeten Schrägsicht
      this.camYaw = norm(this.camYaw);
      this.camDesiredYaw = this._footYaw !== undefined ? this._footYaw : 0;
      this.camDesiredPitch = STREET_PITCH;
      this.desiredZoom = view === 'oben' ? STREET_ZOOM * 0.7 : STREET_ZOOM;
    } else if (view === 'verfolger') {
      this.camDesiredPitch = CHASE_PITCH;
    }
    if (this.cb.onDriveView) this.cb.onDriveView(view);
  }

  shake(strength = 0.5) {
    if (settings.values.camShake === false || settings.values.reduceMotion) return;
    this.shakeAmp = Math.max(this.shakeT > 0 ? this.shakeAmp : 0, strength);
    this.shakeT = 0.4;
  }

  updateTimeOfDay(hour) {
    const isDay = hour >= 7 && hour <= 17;
    const isDusk = (hour >= 18 && hour <= 20) || (hour >= 5 && hour < 7);

    // Warmes Licht über den Tag: goldene Sonne, rosa-oranger Abend, tiefblaue (nicht schwarze) Nacht
    if (isDay) {
      this.scene.background.set('#bfe3ea');
      this.scene.fog.color.set('#d9e9dc');
      this.sunLight.color.set('#fff0d4');
      this.sunLight.intensity = 2.2;
      this.hemiLight.color.set('#fff4dc');
      this.hemiLight.groundColor.set('#8a7550');
      this.hemiLight.intensity = 1.2;
      this.fillLight.color.set('#b9d6ff');
      this.nightUniform.value = 0;
    } else if (isDusk) {
      this.scene.background.set('#d9bcc6');
      this.scene.fog.color.set('#cdb8c6');
      this.sunLight.color.set('#ffdcc0');
      this.sunLight.intensity = 1.85;
      this.hemiLight.color.set('#eee4f0');
      this.hemiLight.groundColor.set('#5f5670');
      this.hemiLight.intensity = 1.05;
      this.fillLight.color.set('#9aa6e6');
      this.nightUniform.value = 0.55;
    } else {
      this.scene.background.set('#2a2c5a');
      this.scene.fog.color.set('#30336a');
      this.sunLight.color.set('#a9b8ff');
      this.sunLight.intensity = 0.85;
      this.hemiLight.color.set('#8d9be6');
      this.hemiLight.groundColor.set('#3b2f4f');
      this.hemiLight.intensity = 0.75;
      this.fillLight.color.set('#6f7fd0');
      this.nightUniform.value = 1;
    }
    this._applyNight();
  }

  _applyNight() {
    setVehicleLightLevel(this.nightUniform.value);
  }

  _updateCameraPosition() {
    const E = this.viewExtent;
    const dist = Math.max(700, E * 2.2);
    const x = this.camTarget.x + dist * Math.cos(this.camPitch) * Math.sin(this.camYaw);
    const y = this.camTarget.y + dist * Math.sin(this.camPitch);
    const z = this.camTarget.z + dist * Math.cos(this.camPitch) * Math.cos(this.camYaw);
    this.camera.position.set(x, y, z);
    this.camera.near = 1;
    this.camera.far = dist + E * 3 + 1000;
    this.camera.lookAt(this.camTarget);
    // Kamerawackeln (Explosionen, Unfälle): kleiner Versatz in Bildebene
    if (this.shakeT > 0) {
      const a = this.shakeAmp * (this.shakeT / 0.4) * (E / 85) * 0.9;
      this.camera.position.x += (Math.random() - 0.5) * a;
      this.camera.position.z += (Math.random() - 0.5) * a;
    }
    if (this.scene.fog) {
      this.scene.fog.near = dist + E * 0.9;
      this.scene.fog.far = dist + E * 3.2;
    }
  }

  _bindControls() {
    const dom = this.renderer.domElement;

    dom.addEventListener('mousedown', (e) => {
      // Spielmodus: Linksklick = angreifen / schießen auf den Mauspunkt
      if (this.mode === 'street' && e.button === 0 && !e.shiftKey) {
        this._updateAim(e);
        this.fireHeld = true;
        this.missions.attack(this.aimPoint);
      }
      this.isDragging = true;
      this.dragMoved = false;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', (e) => {
      if (e.target === dom) this._updateAim(e);
      if (this.isDragging) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.dragMoved = true;

        if (e.buttons === 2 || e.shiftKey) {
          this.camDesiredYaw -= dx * 0.008;
        } else if (this.mode === 'city') {
          // Meter pro Bildschirmpixel
          const panScale = this.viewExtent / (this.container.clientHeight || window.innerHeight);
          const cos = Math.cos(this.camYaw);
          const sin = Math.sin(this.camYaw);
          this.camDesiredTarget.x -= (dx * cos + dy * sin * 1.6) * panScale;
          this.camDesiredTarget.z -= (-dx * sin + dy * cos * 1.6) * panScale;
        }
        this.lastMouse = { x: e.clientX, y: e.clientY };
      } else if (e.target === dom) {
        const hit = this._raycastHit(e);
        const id = hit ? hit.object.userData.districtId : null;
        if (id !== this.hoveredDistrictId) {
          this.hoveredDistrictId = id;
          this._refreshDistrictHighlights();
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      this.fireHeld = false;
      if (this.isDragging && !this.dragMoved && e.target === dom && (this.mode !== 'street' || this.placementBizDef)) {
        const hit = this._raycastHit(e);
        if (hit && hit.object.userData.districtId) {
          const id = hit.object.userData.districtId;
          if (this.placementBizDef && this.cb.onPlaceBusinessAt) {
            this.cb.onPlaceBusinessAt(this.placementBizDef, id, hit.point.x, hit.point.z);
            this.placementBizDef = null;
          } else {
            this.setSelectedDistrict(id, false);
            if (this.cb.onSelectDistrict) this.cb.onSelectDistrict(id);
          }
        }
      }
      this.isDragging = false;
    });

    dom.addEventListener('contextmenu', (e) => e.preventDefault());

    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomBy(e.deltaY > 0 ? 0.85 : 1.18);
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (settings.actionsFor(k).includes('pause')) {
        e.preventDefault();
        if (this.cb.onPause) this.cb.onPause();
        return;
      }
      if (settings.actionsFor(k).includes('journal')) {
        e.preventDefault();
        if (this.cb.onJournal) this.cb.onJournal();
        return;
      }
      if (this.inputBlocked && this.inputBlocked(e)) return;
      if (/^[1-9]$/.test(k) && this.mode === 'street') {
        if (this.cb.onWeaponSlot) this.cb.onWeaponSlot(Number(k));
        return;
      }
      const acts = settings.actionsFor(k);
      if (!acts.length) return;
      if (k === ' ' || k === 'tab' || k.startsWith('arrow')) e.preventDefault();
      if (e.repeat && !['up', 'down', 'left', 'right', 'sprint', 'handbrake'].some((a) => acts.includes(a))) return;
      this.doActions(acts);
      ['up', 'down', 'left', 'right', 'sprint', 'handbrake'].forEach((a) => { if (acts.includes(a)) this.keys.add(a); });
    });
    window.addEventListener('keyup', (e) => {
      settings.actionsFor(e.key.toLowerCase()).forEach((a) => this.keys.delete(a));
      if (e.key === 'Shift') this.keys.delete('sprint');
    });
    // Fenster verliert Fokus: keine hängenden Tasten
    window.addEventListener('blur', () => this.keys.clear());
  }

  // Spielaktionen (Tastatur, Gamepad, Touch). Gibt true zurück, wenn etwas passiert ist.
  doActions(acts) {
    if (typeof acts === 'string') acts = [acts];
    if (acts.includes('pause')) { if (this.cb.onPause) this.cb.onPause(); return true; }
    if (acts.includes('journal')) { if (this.cb.onJournal) this.cb.onJournal(); return true; }
    {
      let handled = false;
      if (acts.includes('interact') && this.mode === 'street' && this.streetLife.interact()) handled = true;
      if (!handled && acts.includes('vehicle') && this.mode === 'street') {
        const msg = this.missions.vehicleAction();
        if (msg && this.cb.onPlayerToast) this.cb.onPlayerToast(msg);
        handled = true;
      }
      if (!handled && acts.includes('view') && this.mode === 'street' && this.player.inVehicle) {
        const name = this.cycleDriveView();
        if (this.cb.onPlayerToast) this.cb.onPlayerToast(t('Ansicht: {name}', { name }));
        handled = true;
      }
      if (!handled && acts.includes('radio') && this.mode === 'street' && this.player.inVehicle) {
        if (this.cb.onRadio) this.cb.onRadio();
        handled = true;
      }
      if (!handled && acts.includes('reload') && this.mode === 'street') { this.missions.reload(); handled = true; }
      if (!handled && acts.includes('attack')) {
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
        this.missions.attack();
        handled = true;
      }
      if (!handled && acts.includes('cancel') && this.mode === 'street') { this.missions.cancel(); handled = true; }
      if (!handled && acts.includes('mode')) { if (this.cb.onToggleMode) this.cb.onToggleMode(); handled = true; }
      if (!handled && acts.includes('rotLeft')) { this.rotateCamera(-1); handled = true; }
      if (!handled && acts.includes('rotRight')) { this.rotateCamera(1); handled = true; }
      if (!handled && acts.includes('weaponNext') && this.mode === 'street') { this.cycleWeapon(1); handled = true; }
      if (!handled && acts.includes('weaponPrev') && this.mode === 'street') { this.cycleWeapon(-1); handled = true; }
      return handled;
    }
  }

  // Liegt zwischen Figur und Kamera ein Gebäude (Kopf- oder Fußhöhe, etwas seitlich versetzt)?
  _playerOccluded(dir) {
    const p = this.player.pos;
    const sideX = -dir.z, sideZ = dir.x;
    const sl = Math.hypot(sideX, sideZ) || 1;
    const reach = dir.y > 0.05 ? Math.min(140, 45 / dir.y) : 140;
    const list = this.tiles.buildingsAlong(p.x, p.z, p.x + dir.x * reach, p.z + dir.z * reach, 3);
    if (!list.length) return false;
    for (const off of [0, 1.2, -1.2]) {
      for (const y0 of [0.4, 2.2]) {
        const bx = p.x + (sideX / sl) * off, bz = p.z + (sideZ / sl) * off;
        for (let s = 1.5; s < 140; s += 1.5) {
          const y = y0 + dir.y * s;
          if (y > 45) break;
          const h = this.tiles.buildingHeightAt(bx + dir.x * s, bz + dir.z * s, list);
          if (h > y) return true;
        }
      }
    }
    return false;
  }

  zoomBy(factor) {
    const minZ = this.mode === 'street' ? FRUSTUM / 900 : MIN_ZOOM;
    this.desiredZoom = Math.max(minZ, Math.min(MAX_ZOOM, this.desiredZoom * factor));
  }

  cycleWeapon(dir) {
    const n = this.cb.getWeaponCount ? this.cb.getWeaponCount() : 0;
    if (!n || !this.cb.onWeaponSlot) return;
    this._wSlot = ((((this._wSlot || 1) - 1 + dir) % n) + n) % n + 1;
    this.cb.onWeaponSlot(this._wSlot);
  }

  // Gamepad und Touch: analoge Werte zusammenführen, Knöpfe in Aktionen übersetzen
  _pollPad(dt) {
    const pad = this.pad;
    const pressed = pad.poll();
    if (this.touch) this.touch.update();
    if (this.paused) {
      // Pausiert: nur Start (Pause beenden) zählt
      if (pressed.includes(9)) this.doActions('pause');
      return;
    }
    const a = this.analog;
    const tc = this.touch;
    const street = this.mode === 'street';
    const inCar = street && this.player.inVehicle;
    const tx = tc ? tc.stick.x : 0;
    const ty = tc ? tc.stick.y : 0;
    a.x = pad.axes.lx || tx;
    a.y = pad.axes.ly || ty;
    if (inCar) {
      // Gamepad: Trigger; Touch: Joystick hoch = Gas, runter = Bremse
      a.gas = Math.max(pad.axes.rt, ty < -0.2 ? -ty : 0, tc && tc.held.gas ? 1 : 0);
      a.brake = Math.max(pad.axes.lt, ty > 0.2 ? ty : 0, tc && tc.held.brake ? 1 : 0);
    } else { a.gas = 0; a.brake = 0; }

    // Gehaltene Funktionen: nur die selbst gesetzten Tasten wieder lösen
    const H = (i) => pad.connected && pad.isHeld(i);
    const want = new Set();
    if (!inCar && (H(1) || H(10) || pad.axes.lt > 0.4 || (tc && tc.held.sprint))) want.add('sprint');
    if (inCar && (H(1) || (tc && tc.held.sprint))) want.add('handbrake');
    this._padKeys.forEach((k) => { if (!want.has(k)) { this.keys.delete(k); this._padKeys.delete(k); } });
    want.forEach((k) => { if (!this.keys.has(k)) { this.keys.add(k); this._padKeys.add(k); } });

    // Angreifen: Gamepad RT/X, Touch-Knopf
    if (street && !inCar) {
      const fire = (pad.connected && (pad.axes.rt > 0.5 || H(2))) || (tc && tc.held.fire);
      if (fire && !this._padFire) this.missions.attack(null);
      else if (fire) this.missions.holdFire(null);
      this._padFire = fire;
      if (pad.axes.rx) this.camDesiredYaw -= pad.axes.rx * 2.4 * dt;
    } else this._padFire = false;

    if (!street) {
      // Stadtkarte: Stick verschiebt, rechter Stick zoomt
      const panStep = this.viewExtent * 0.9 * dt;
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      this.camDesiredTarget.x += (cos * a.x - sin * a.y) * panStep;
      this.camDesiredTarget.z += (-sin * a.x - cos * a.y) * panStep;
      if (pad.axes.ry) this.desiredZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.desiredZoom * (1 - pad.axes.ry * dt * 1.5)));
    }

    const MAP = inCar
      ? { 0: 'interact', 3: 'vehicle', 4: 'view', 5: 'radio', 12: 'mode', 14: 'rotLeft', 15: 'rotRight', 8: 'journal', 9: 'pause' }
      : { 0: 'interact', 3: 'vehicle', 4: 'weaponPrev', 5: 'weaponNext', 12: 'mode', 13: 'reload', 14: 'rotLeft', 15: 'rotRight', 8: 'journal', 9: 'pause' };
    pressed.forEach((i) => {
      const act = MAP[i];
      if (!act) return;
      if (act !== 'pause' && act !== 'journal' && this.inputBlocked && this.inputBlocked({ key: '' })) return;
      this.doActions(act);
    });
  }

  _updateAim(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this._aimPlane, this._aimV);
    if (hit) this.aimPoint = { x: hit.x, z: hit.z };
  }

  _raycastHit(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.districtPlatforms, false);
    return hits.length > 0 ? hits[0] : null;
  }

  getProjectedDistrictLabels() {
    // Bezirkslabels nur in der weiten Stadtübersicht
    if (this.viewExtent < LABEL_EXTENT) return [];
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const result = [];
    this.districtAnchors.forEach((vec, id) => {
      const p = vec.clone().project(this.camera);
      if (p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1) {
        result.push({ id, x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h });
      }
    });
    return result;
  }

  // Weltpunkt -> Bildschirmpixel (null, wenn außerhalb)
  projectPoint(x, y, z) {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    _projV.set(x, y, z).project(this.camera);
    if (_projV.z > 1 || Math.abs(_projV.x) > 1.05 || Math.abs(_projV.y) > 1.05) return null;
    return { x: (_projV.x * 0.5 + 0.5) * w, y: (-_projV.y * 0.5 + 0.5) * h };
  }

  _canStandAt(x, z) {
    return !this.tiles.insideBuilding(x, z);
  }

  render(wantedStars = 0) {
    const rawDt = Math.min(0.05, this.clock.getDelta());
    const dt = this.paused ? 0 : rawDt;
    const t = this.clock.elapsedTime;

    // Spieler nach Teleport/Start auf die nächste echte Fahrbahn setzen, sobald die Kachel da ist
    if (this.pendingSnap && this.tiles.isLoadedAt(this.player.pos.x, this.player.pos.z)) {
      const p = this.tiles.nearestRoadPoint(this.player.pos.x, this.player.pos.z, 5);
      if (p) this.player.teleport(p.x, p.z);
      this.pendingSnap = false;
      if (this.cb.onPlayerMove) this.cb.onPlayerMove(this.getPlayerLocationInfo());
    }

    this._pollPad(rawDt);
    if (this.mode !== 'street' && this._view !== 'fuss') this._view = 'fuss';
    if (this.mode === 'street') {
      const moved = this.player.update(dt, t, this.keys, this.camYaw, (x, z) => this._canStandAt(x, z), BERLIN_BOUNDS);
      const pl = this.player;
      const view = pl.inVehicle ? this.driveView : 'fuss';
      if (view !== this._view) this._applyView(view);
      this.camDesiredTarget.set(pl.pos.x, 0, pl.pos.z);
      if (view === 'verfolger' || view === 'cockpit') {
        // hinter dem Fahrzeug, Blick voraus; bei Tempo weiter herausgezoomt
        const fx = Math.sin(pl.heading), fz = Math.cos(pl.heading);
        const ahead = Math.min(26, Math.max(0, pl.fwdSpeed) * 0.75);
        this.camDesiredTarget.set(pl.pos.x + fx * ahead, 0, pl.pos.z + fz * ahead);
        let want = pl.heading + Math.PI;
        while (want - this.camYaw > Math.PI) want -= Math.PI * 2;
        while (want - this.camYaw < -Math.PI) want += Math.PI * 2;
        this.camDesiredYaw = want;
        this.desiredZoom = STREET_ZOOM * (1 - 0.48 * Math.min(1, pl.speed / 32));
      } else if (view === 'oben') {
        const fx = Math.sin(pl.heading), fz = Math.cos(pl.heading);
        const ahead = Math.min(20, Math.max(0, pl.fwdSpeed) * 0.6);
        this.camDesiredTarget.set(pl.pos.x + fx * ahead, 0, pl.pos.z + fz * ahead);
      }
      if (moved && this.cb.onPlayerMove) {
        this._locTimer = (this._locTimer || 0) + dt;
        if (this._locTimer > 0.25) {
          this._locTimer = 0;
          this.cb.onPlayerMove(this.getPlayerLocationInfo());
        }
      }
    } else {
      const panStep = this.viewExtent * 0.7 * dt;
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      if (this.keys.has('up')) {
        this.camDesiredTarget.x -= sin * panStep;
        this.camDesiredTarget.z -= cos * panStep;
      }
      if (this.keys.has('down')) {
        this.camDesiredTarget.x += sin * panStep;
        this.camDesiredTarget.z += cos * panStep;
      }
      if (this.keys.has('left')) {
        this.camDesiredTarget.x -= cos * panStep;
        this.camDesiredTarget.z += sin * panStep;
      }
      if (this.keys.has('right')) {
        this.camDesiredTarget.x += cos * panStep;
        this.camDesiredTarget.z -= sin * panStep;
      }
    }

    if (this.fireHeld && this.mode === 'street') this.missions.holdFire(this.aimPoint);
    this.missions.update(dt, t);
    this.streetLife.update(dt, t);
    this.renderer.domElement.style.cursor = this.mode === 'street' ? 'crosshair' : '';

    const B = BERLIN_BOUNDS;
    this.camDesiredTarget.x = Math.max(B.minX - 2000, Math.min(B.maxX + 2000, this.camDesiredTarget.x));
    this.camDesiredTarget.z = Math.max(B.minZ - 2000, Math.min(B.maxZ + 2000, this.camDesiredTarget.z));

    this.camTarget.lerp(this.camDesiredTarget, this.mode === 'street' ? 0.2 : 0.14);
    this.camYaw += (this.camDesiredYaw - this.camYaw) * (this._view === 'verfolger' ? 0.08 : 0.14);
    this.camPitch += (this.camDesiredPitch - this.camPitch) * 0.12;
    // Zoom logarithmisch interpolieren (große Spanne von Straße bis Stadt)
    this.zoom = Math.exp(Math.log(this.zoom) + (Math.log(this.desiredZoom) - Math.log(this.zoom)) * 0.14);
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this._updateCameraPosition();
    this._updateSun();

    // Detailkacheln streamen
    const E = this.viewExtent;
    this._streamTimer -= dt;
    if (this._streamTimer <= 0) {
      this._streamTimer = 0.25;
      const rf = this.tileRadiusFactor || 1;
      let radius = E < TILE_STREAM_EXTENT ? Math.min(2400 * rf, (E * 0.95 + 200) * rf) : 0;
      if (this.cockpitActive) radius = Math.max(radius, 650);
      this.tiles.update(this.camTarget.x, this.camTarget.z, radius);
      this.tiles.setVisible(E < TILE_STREAM_EXTENT * 1.2);
    }
    const hk = Math.max(0, Math.min(1, (E - 2500) / 3000));
    if (hk !== this._highlightK) this._refreshDistrictHighlights();
    const showLines = E > 1800;
    this.overviewLines.forEach((l) => { l.visible = showLines; });

    if (this.tvBeacon) this.tvBeacon.visible = Math.floor(t * 2) % 2 === 0;

    this.traffic.update(dt, t, this.player.pos, wantedStars, this.mode === 'street' || E < 1500);
    this.effects.update(dt);
    if (this.shakeT > 0) this.shakeT -= dt;

    this.businessMeshes.forEach((item) => {
      if (item.mesh.scale.x < 1) {
        const s = Math.min(1, item.mesh.scale.x + dt * 4.5);
        item.mesh.scale.set(s, s, s);
      }
      item.beacon.rotation.y = t * 2.4;
    });

    const cu = this.cutUniforms;
    const cockpit = this.cockpitActive;
    cu.uCutOn.value = this.mode === 'street' && E < 600 && !cockpit ? 1 : 0;
    cu.uCutPos.value.set(this.player.pos.x, 1.0, this.player.pos.z);
    this.camera.getWorldDirection(cu.uCutDir.value).negate();
    // Durchblick nur öffnen, wenn ein Gebäude die Figur wirklich verdeckt; weich auf- und zugehen
    this._cutTimer -= rawDt;
    if (cu.uCutOn.value && this._cutTimer <= 0) {
      this._cutTimer = 0.12;
      this._cutWant = this._playerOccluded(cu.uCutDir.value) ? 6.5 : 0;
    }
    const want = cu.uCutOn.value ? this._cutWant : 0;
    cu.uCutR.value += (want - cu.uCutR.value) * Math.min(1, rawDt * (want > cu.uCutR.value ? 10 : 6));
    if (cu.uCutR.value < 0.05 && !want) cu.uCutR.value = 0;

    this._adaptResolution(rawDt);
    const pu = this.postMaterial.uniforms;
    pu.uDepthRange.value = this.camera.far - this.camera.near;
    // Kantenschwelle wächst mit den Metern pro Pixel, sonst würde der schräge Boden selbst zur Kante
    pu.uEdge.value = Math.max(0.9, (E / (this.renderH || 300)) * 3.2);
    pu.uOutline.value = settings.values.outlines === false ? 0 : (this.mode === 'city' ? 0.5 : 1);
    pu.uNight.value = this.nightUniform ? this.nightUniform.value : 0;
    let cam = this.camera;
    const pl = this.player;
    if (cockpit) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.drive.update(pl, w, h, Math.max(0.001, dt));
      cam = this.drive.cam;
      pu.uPersp.value = 1;
      pu.uNear.value = cam.near;
      pu.uFar.value = cam.far;
      // Sichtweite in der Ich-Perspektive: Nebel verdeckt das Ende der geladenen Kacheln
      if (this.scene.fog) { this.scene.fog.near = 140; this.scene.fog.far = 620; }
      if (pl.vehicleMesh) pl.vehicleMesh.visible = false;
      pl.charModel.visible = false;
      pl.ring.visible = false;
      // Bezirksgrenzen liegen über allem (ohne Tiefentest) und wären auf Augenhöhe ein Strich am Horizont
      (this.districtLineObjs || []).forEach((l) => { l.visible = false; });
    } else pu.uPersp.value = 0;
    this.renderer.setRenderTarget(this.hdrTarget);
    this.renderer.render(this.scene, cam);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
    if (cockpit) {
      this.drive.renderMirrors(this.renderer, this.scene);
      if (pl.vehicleMesh) pl.vehicleMesh.visible = true;
      pl.charModel.visible = pl.inVehicle === 'bike';
      pl.ring.visible = true;
      (this.districtLineObjs || []).forEach((l) => { l.visible = true; });
    }
  }
}
