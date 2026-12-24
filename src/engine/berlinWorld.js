import * as THREE from 'three';
import {
  getRoofTexture,
  getBusinessTexture,
  getWaterTexture
} from './pixelTextures.js';
import {
  geoToWorld,
  OSM_OVERVIEW,
  BERLIN_DISTRICT_POLYGONS,
  BERLIN_BOUNDS,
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
import { MouseGo } from './mouseGo.js';
import { TouchControls, isTouchDevice } from '../ui/touchControls.js';
import { t } from '../i18n/index.js';
import { ISO_PITCH, ISO_ZOOM, yawForStreet, dominantStreet, snapToTexel } from './iso/isoCamera.js';
import { daylight, overcast } from './iso/daylight.js';
import { WeatherView } from './iso/weatherView.js';
import { Weather, gripOf, brakeOf, accelOf, trafficOf, crowdOf, sightOf } from './weather.js';
import { input } from './inputGlyphs.js';
import { PixelPost } from './iso/pixelPost.js';
import { makeSurfaceMaterial, makeFacadeMaterial, surfaceUniforms } from './iso/surface.js';
import { S } from './iso/surfaceCodes.js';
import { StreetProps } from './iso/streetProps.js';
import { Hideout } from './iso/hideout.js';
import { Cutaway } from './iso/cutaway.js';
import { buildLandmarks } from './iso/landmarks.js';

// Maßstab: 1 Einheit = 1 Meter. Karte: echte OpenStreetMap-Daten (Straßen, Gebäude, Gewässer, Bezirke).
const FRUSTUM = 110;            // sichtbare Höhe in Metern bei zoom = 1
const STREET_ZOOM = ISO_ZOOM;
const STREET_PITCH = ISO_PITCH;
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

// Höfe und Restflächen: warmes Pflaster, je Bezirk leicht anders
const GROUND_TINTS = {
  mitte: '#8f8272', friedrichshain_kreuzberg: '#8e7c6b', neukoelln: '#917f6b', charlottenburg_wilmersdorf: '#938775',
  tempelhof_schoeneberg: '#8f806e', pankow: '#8a8068', lichtenberg: '#888072', reinickendorf: '#848068',
  spandau: '#858068', steglitz_zehlendorf: '#808064', treptow_koepenick: '#7f8062', marzahn_hellersdorf: '#878172'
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

// surf: Materialkennung für den Oberflächen-Shader (siehe iso/surfaceCodes.js)
function flatGeometry(polys, y, surf = S.PLAIN) {
  const positions = [];
  const indices = [];
  triangulateFlat(polys, y, positions, indices);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const n = positions.length / 3;
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = positions[i * 3]; uv[i * 2 + 1] = positions[i * 3 + 2]; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(n).fill(surf), 1));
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
    this.go = new MouseGo(this);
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

    // Detailkarte: echte Gebäude/Straßen als gestreamte 500-m-Kacheln
    this.nightUniform = surfaceUniforms.uNight;
    // Häuser zwischen Kamera und Spielfigur werden aufgeschnitten
    this.cutaway = new Cutaway();
    const cut = this.cutaway.uniforms;
    this._toCam = new THREE.Vector3();
    this.tileMats = {
      walls: makeFacadeMaterial(cut),
      roofs: makeSurfaceMaterial(cut),
      flat: makeSurfaceMaterial()
    };
    this.tileMats.trees = this.tileMats.roofs;
    this._buildRealLandmarks();
    this.tiles = new OsmTileManager(this.scene, this.tileMats);
    this.props = new StreetProps(this.scene, this.tiles, this.tileMats.roofs);

    initModels();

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

    this.weather = new Weather();          // wird je Bild vom Spielstand gesetzt (updateTimeOfDay)
    this.weatherView = new WeatherView(this.scene);

    // Straßenjobs (Marker, Kämpfe, Fahndung)
    this.missions = new MissionRunner(this, {});
    this.streetLife = new StreetLife(this, {});
    this.hideout = new Hideout(this);
    this.aimPoint = null;
    this.fireHeld = false;
    this._aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
    this._aimV = new THREE.Vector3();

    this._bindControls();
    if (isTouchDevice()) new TouchControls(this); // setzt sich selbst als this.touch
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
    this.renderer.toneMapping = THREE.NoToneMapping; // Tonwerte setzt die Nachbearbeitung (iso/pixelPost.js)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);
    this.post = new PixelPost(this.renderer);
    this._resize();
    window.addEventListener('resize', () => this._resize());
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

    const buf = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.post.setSize(buf.x, buf.y);
    this.renderW = buf.x;
    this.renderH = buf.y;

    if (this.hideout) this.hideout.resize(w / h);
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
    this._camR = new THREE.Vector3();
    this._camU = new THREE.Vector3();
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this._updateCameraPosition();
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight('#fff4dc', '#8a7550', 1.2);
    this.scene.add(this.hemiLight);

    this.sunDir = new THREE.Vector3(0.62, 0.70, 0.36).normalize();
    this._sunP = new THREE.Vector3();
    this._sunR = new THREE.Vector3(0, 1, 0).cross(this.sunDir).normalize();
    this._sunU = this.sunDir.clone().cross(this._sunR).normalize();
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
    // Schattenkarte nur in ganzen Texeln verschieben, sonst flimmern die Schattenkanten
    const step = (half * 2) / this.sunLight.shadow.mapSize.x;
    const p = this._sunP.set(t.x, 0, t.z);
    snapToTexel(p, this._sunR, this._sunU, step, step);
    this.sunLight.position.copy(p).addScaledVector(this.sunDir, 1200);
    this.sunLight.target.position.copy(p);
  }

  _buildBrandenburgTerrain() {
    const geo = new THREE.PlaneGeometry(140000, 140000);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#7c8a48', roughness: 1 }));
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

      const geo = flatGeometry(polys, 0, S.COBBLE);
      const mat = makeSurfaceMaterial(null, {
        color: GROUND_TINTS[d.id] || '#8f8272',
        roughness: 0.97,
        emissive: new THREE.Color(d.color),
        emissiveIntensity: 0,
        vertexColors: false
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
    const waterMat = new THREE.MeshStandardMaterial({ color: '#3f7478', roughness: 0.8 });
    const waterPolys = OSM_OVERVIEW.water.map((rings) => rings.map(flatToPts));
    const water = new THREE.Mesh(flatGeometry(waterPolys, 0.05), waterMat);
    water.receiveShadow = true;
    this.scene.add(water);

    const greenColors = ['#6f8440', '#4a6230', '#7c8f48', '#84964c', '#b59d63', '#7d8c50'];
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

  // Wahrzeichen auf ihren echten Grundrissen; der Worker lässt dort die Standardhäuser weg
  _buildRealLandmarks() {
    const { fernsehturm } = buildLandmarks(this.scene, this.tileMats.roofs);
    this.tvBeacon = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a54' }));
    this.tvBeacon.position.y = 369;
    fernsehturm.add(this.tvBeacon);
  }

  setMode(newMode) {
    const was = this.mode;
    this.mode = newMode === 'city' ? 'city' : 'street';
    if (this.mode === 'city' && this.hideout) this.hideout.leave();
    if (this.mode === 'street') {
      this.camDesiredPitch = STREET_PITCH;
      this.desiredZoom = STREET_ZOOM;
      if (was === 'city' && this._footYaw !== undefined) this.camDesiredYaw = this._footYaw;
      this.camDesiredTarget.set(this.player.pos.x, 0, this.player.pos.z);
    } else {
      if (was === 'street' && (this._view === 'fuss' || this._view === 'oben')) this._footYaw = this.camDesiredYaw;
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

  // Blickwinkel zu Fuß: die prägende Straßenrichtung der Umgebung steht 45° zur Blickrichtung (Iso-Diagonale)
  _updateFootYaw() {
    const yaw = this.footYawAt(this.player.pos.x, this.player.pos.z);
    if (yaw !== null) this._footYaw = yaw;
  }

  footYawAt(x, z) {
    const segs = [];
    this.tiles.roadsNear(x, z, 60, (r) => r.c <= 7).forEach((r) => {
      const p = r.pts;
      for (let i = 0; i < p.length - 2; i += 2) segs.push([p[i], p[i + 1], p[i + 2], p[i + 3]]);
    });
    const dir = dominantStreet(segs, x, z);
    return dir ? yawForStreet(dir[0], dir[1]) : null;
  }

  _orientToStreet() {
    this._updateFootYaw();
    if (this._footYaw === undefined) return;
    if (this.mode === 'street' && !this.player.inVehicle) this.camYaw = this.camDesiredYaw = this._footYaw;
  }

  getDistrictSpawn(districtId) {
    const s = DISTRICT_SPAWNS[districtId];
    if (s) return geoToWorld(s[0], s[1]);
    return this.districtCentroids.get(districtId);
  }

  teleportPlayerToDistrict(districtId) {
    const c = this.getDistrictSpawn(districtId);
    if (c) {
      this.hideout.leave();
      this.player.teleport(c.x, c.z);
      this.pendingSnap = true;
      this.camDesiredTarget.set(c.x, 0, c.z);
      this.camTarget.set(c.x, 0, c.z);
    }
  }

  // Fehlt die Stadt um die Figur länger als drei Sekunden, sagt das Spiel es, statt eine leere Fläche zu zeigen
  _cityNotice(dt) {
    const p = this.player.pos, away = this.mode !== 'street' || this.hideout.active || this.tiles.isLoadedAt(p.x, p.z);
    if (away) { this._cityWait = 0; return; }
    const was = this._cityWait || 0;
    this._cityWait = was + dt;
    if (Math.floor((was + 9) / 12) !== Math.floor((this._cityWait + 9) / 12) && this.cb.onPlayerToast) {
      this.cb.onPlayerToast(t(this.tiles.failed.size ? 'Die Stadt lädt nicht. Verbindung prüfen, es wird weiter versucht.' : 'Die Stadt wird noch geladen …'));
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
      // zurück zur Schrägsicht; nach einer Fahrt gilt die Straße, in der man jetzt steht
      if (prev === 'verfolger' || prev === 'cockpit') this._updateFootYaw();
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

  // Uhrzeit in Stunden mit Nachkommateil; jedes Bild aufgerufen, gerechnet wird nur bei Änderung
  updateTimeOfDay(hour, weather = this.weather) {
    this.weather = weather;
    const d = overcast(daylight(hour), weather);
    this.scene.background.copy(d.bg);
    this.scene.fog.color.copy(d.fog);
    this.sunLight.color.copy(d.sun);
    this.sunLight.intensity = d.sunI;
    this.hemiLight.color.copy(d.sky);
    this.hemiLight.groundColor.copy(d.ground);
    this.hemiLight.intensity = d.hemi;
    this.fillLight.color.copy(d.fill);
    this.fillLight.intensity = d.fillI;
    this.nightUniform.value = d.night * (this.blackout ?? 1);   // Stromausfall
    this._applyNight();
  }

  // Wetter wirkt auf Bild, Fahrzeuge, Passanten und Polizei
  _updateWeather(dt) {
    const w = this.weather, pl = this.player, calm = settings.values.reduceMotion;
    const street = this.mode === 'street';
    const day = 1 - this.nightUniform.value;
    this.weatherView.update(dt, {
      w, calm, street, day, x: this.camTarget.x, z: this.camTarget.z, extent: this.viewExtent, quality: this.quality ? this.quality.id : 'mittel',
      pixels: this.renderW * this.renderH, cockpit: this.cockpitActive, eye: pl.pos, heading: pl.heading
    });
    pl.road = { grip: gripOf(w), brake: brakeOf(w), accel: accelOf(w) };
    this.traffic.road = { speed: trafficOf(w), brake: brakeOf(w), crowd: crowdOf(w), umbrellas: w.rain > 0.15 };
    this.missions.sight = sightOf(w);
    const cloud = w.cloud;
    this._wx = street ? {
      shadow: 0.34 * day * Math.min(1, cloud * (1 - cloud) * 4),
      fog: this.cockpitActive ? w.fog : w.fog * 0.68, flash: this.weatherView.flash, wet: w.wet > 0.02 ? 1 : 0,
      winter: Math.min(1, Math.max(w.fog, w.cover) * 1.05),
      time: this.weatherView.time * (0.5 + w.wind), pos: pl.pos, color: this.scene.background
    } : null;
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
    // Auf das Pixelraster legen: ruhiges Bild beim Laufen
    this.grid = null;
    if (this.renderH && E < 600) {
      this.camera.updateMatrixWorld();
      const e = this.camera.matrixWorld.elements;
      this._camR.set(e[0], e[1], e[2]);
      this._camU.set(e[4], e[5], e[6]);
      this.grid = snapToTexel(this.camera.position, this._camR, this._camU, (this.camera.right - this.camera.left) / this.zoom / this.renderW, E / this.renderH);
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
      if (this.mode === 'street' && e.button === 0 && !e.shiftKey && !this.hideout.active) {
        this._updateAim(e);
        this.fireHeld = true;
        this.missions.attack(this.aimPoint);
      }
      if (this.mode === 'street' && e.button === 0 && this.hideout.active && this.hideout.guest) this.hideout.guest.strike();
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
      // Rechtsklick ohne Ziehen: dorthin gehen oder fahren
      if (e.button === 2 && this.isDragging && !this.dragMoved && e.target === dom && this.mode === 'street' && !this.paused) {
        const p = this._floorAt(e);
        if (p) this.go.click(p);
      }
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
      input.use('keys');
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
      if (acts.includes('interact') && this.mode === 'street' && this.hideout.interact()) return true;
      // Im Innenraum gelten nur Laufen, E und der Stadtplan
      if (this.hideout.active) {
        if (acts.includes('mode') && this.cb.onToggleMode) this.cb.onToggleMode();
        return true;
      }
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
        if (this.hideout.active) this.hideout.guest?.strike(); else this.missions.attack();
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
    if (pressed.length || Math.abs(pad.axes.lx) + Math.abs(pad.axes.ly) + pad.axes.rt + pad.axes.lt > 0.5) input.use('pad', pad.id);
    if (this.touch) this.touch.update();
    if (this.nav && this.nav.pad(pressed, pad, dt)) { Object.assign(this.analog, { x: 0, y: 0, gas: 0, brake: 0 }); return; }
    if (this.paused) {
      // Offenes Gespräch: Knöpfe gehen an das Gesprächsfenster
      if (pressed.length && this.cb.onPadPaused && this.cb.onPadPaused(pressed)) return;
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
    this.go.steer(dt, a, this.keys);

    // Gehaltene Funktionen: nur die selbst gesetzten Tasten wieder lösen
    const H = (i) => pad.connected && pad.isHeld(i);
    const want = new Set();
    if (!inCar && (H(1) || H(10) || pad.axes.lt > 0.4 || (tc && tc.held.sprint) || this.go.running)) want.add('sprint');
    if (inCar && (H(1) || (tc && tc.held.sprint))) want.add('handbrake');
    this._padKeys.forEach((k) => { if (!want.has(k)) { this.keys.delete(k); this._padKeys.delete(k); } });
    want.forEach((k) => { if (!this.keys.has(k)) { this.keys.add(k); this._padKeys.add(k); } });

    // Angreifen: Gamepad RT/X, Touch-Knopf
    if (street && !inCar && !this.hideout.active) {
      const fire = (pad.connected && (pad.axes.rt > 0.5 || H(2))) || (tc && tc.held.fire);
      if (fire && !this._padFire) this.missions.attack(null);
      else if (fire) this.missions.holdFire(null);
      this._padFire = fire;
      if (pad.axes.rx) this.camDesiredYaw -= pad.axes.rx * 2.4 * dt;
    } else if (this.hideout.active && this.hideout.guest) {
      const fire = (pad.connected && (pad.axes.rt > 0.5 || H(2))) || (tc && tc.held.fire);
      if (fire && !this._padFire) this.hideout.guest.strike();
      this._padFire = fire;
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

  // Punkt auf dem Boden unter der Maus, draußen wie im Raum
  _floorAt(e) {
    const room = this.hideout.active;
    if (!room) { this._updateAim(e); return this.aimPoint; }
    const r = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.mouseNdc, this.hideout.cam);
    const hit = this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    return hit ? { x: hit.x, z: hit.z } : null;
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

  // Wie projectPoint, aber mit der Kamera, die gerade zeichnet (Innenraum); im Cockpit null
  projectHint(a) {
    if (this.cockpitActive) return null;
    const cam = this.camera;
    if (this.hideout.active) this.camera = this.hideout.cam;
    const p = this.projectPoint(a.x, a.y, a.z);
    this.camera = cam;
    return p;
  }

  _canStandAt(x, z) {
    // solids: Hindernisse frei aufgestellter Bauwerke, als Kreise
    return !this.tiles.insideBuilding(x, z) && !(this.solids && this.solids.some((s) => Math.hypot(s.x - x, s.z - z) < s.r));
  }

  render(wantedStars = 0) {
    const rawDt = Math.min(0.05, this.clock.getDelta());
    const dt = this.paused ? 0 : rawDt;
    const t = this.clock.elapsedTime;

    // Spieler nach Teleport/Start auf die nächste echte Fahrbahn setzen, sobald die Kachel da ist
    if (this.pendingSnap && this.tiles.isSettledAt(this.player.pos.x, this.player.pos.z)) {
      const p = this.tiles.nearestRoadPoint(this.player.pos.x, this.player.pos.z, 5);
      if (p) this.player.teleport(p.x, p.z);
      // Im Wagen angekommen: in Fahrtrichtung zum Ziel auf der Straße stehen
      if (p && this.snapToward && this.player.inVehicle) {
        const ahead = p.dx * (this.snapToward.x - p.x) + p.dz * (this.snapToward.z - p.z) >= 0 ? 1 : -1;
        this.player.face(Math.atan2(p.dx * ahead, p.dz * ahead));
      }
      this.snapToward = null;
      this.pendingSnap = false;
      this._orientToStreet();
      if (this.cb.onPlayerMove) this.cb.onPlayerMove(this.getPlayerLocationInfo());
    }

    this._cityNotice(rawDt);

    this._pollPad(rawDt);
    if (this.hideout.active) {
      // Innenraum: die Straße ruht, gezeichnet wird nur das Diorama
      this.hideout.update(dt, t, this.keys);
      this.weatherView.storm(dt, { w: this.weather, street: false, calm: true });
      this._adaptResolution(rawDt);
      this.hideout.render(this.post, this._postOptions());
      return;
    }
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
    this.hideout.updateDoor(t);
    this.renderer.domElement.style.cursor = this.mode === 'street' ? 'crosshair' : '';

    const B = BERLIN_BOUNDS;
    this.camDesiredTarget.x = Math.max(B.minX - 2000, Math.min(B.maxX + 2000, this.camDesiredTarget.x));
    this.camDesiredTarget.z = Math.max(B.minZ - 2000, Math.min(B.maxZ + 2000, this.camDesiredTarget.z));

    this.camTarget.lerp(this.camDesiredTarget, this.mode === 'street' ? 0.2 : 0.14);
    this.camYaw += (this.camDesiredYaw - this.camYaw) * (this._view === 'verfolger' ? 0.08 : 0.14);
    this.camPitch += (this.camDesiredPitch - this.camPitch) * 0.12;
    // Zoom logarithmisch interpolieren (große Spanne von Straße bis Stadt)
    this.zoom = Math.exp(Math.log(this.zoom) + (Math.log(this.desiredZoom) - Math.log(this.zoom)) * 0.14);
    // Am Ziel einrasten: das Pixelraster braucht eine ruhende Vergrößerung und Drehung
    if (Math.abs(this.zoom / this.desiredZoom - 1) < 0.002) this.zoom = this.desiredZoom;
    if (Math.abs(this.camYaw - this.camDesiredYaw) < 0.0008) this.camYaw = this.camDesiredYaw;
    if (Math.abs(this.camPitch - this.camDesiredPitch) < 0.0008) this.camPitch = this.camDesiredPitch;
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

    this.props.update(rawDt, this.player.pos.x, this.player.pos.z, this.mode === 'street' && E < 600);
    if (!settings.values.reduceMotion) surfaceUniforms.uWave.value = Math.floor(t * 2.5) % 4096;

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

    this._updateWeather(dt);
    const cockpit = this.cockpitActive;
    this.camera.getWorldDirection(this._toCam).negate();
    this.cutaway.update(rawDt, this.tiles, this.player.pos, this._toCam, {
      on: this.mode === 'street' && E < 600 && !cockpit,
      wide: Boolean(this.player.inVehicle),
      door: this.hideout.nearDoor(this.player.pos),
      instant: settings.values.reduceMotion
    });

    this._adaptResolution(rawDt);
    let cam = this.camera;
    const pl = this.player;
    if (cockpit) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.drive.update(pl, w, h, Math.max(0.001, dt));
      cam = this.drive.cam;
      // Sichtweite in der Ich-Perspektive: Nebel verdeckt das Ende der geladenen Kacheln
      if (this.scene.fog) { const f = 1 - 0.7 * this.weather.fog - 0.3 * this.weather.rain; this.scene.fog.near = 140 * f; this.scene.fog.far = 620 * f; }
      if (pl.vehicleMesh) pl.vehicleMesh.visible = false;
      pl.charModel.visible = false;
      pl.ring.visible = false;
      // Bezirksgrenzen liegen über allem (ohne Tiefentest) und wären auf Augenhöhe ein Strich am Horizont
      (this.districtLineObjs || []).forEach((l) => { l.visible = false; });
    }
    this.post.setLamps(this.props.near, this.nightUniform.value);
    this.post.render(this.scene, cam, this._postOptions());
    if (cockpit) {
      this.drive.renderMirrors(this.renderer, this.scene);
      if (pl.vehicleMesh) pl.vehicleMesh.visible = true;
      pl.charModel.visible = pl.inVehicle === 'bike';
      pl.ring.visible = true;
      (this.districtLineObjs || []).forEach((l) => { l.visible = true; });
    }
  }

  // Nachbearbeitung nach Einstellungen: glatte Darstellung (Pixelgröße aus) ohne feste Palette
  _postOptions() {
    const pixel = Number(settings.values.pixelSize) > 1;
    return {
      mpp: this.viewExtent / (this.renderH || 300),
      outline: settings.values.outlines === false ? 0 : (this.mode === 'city' ? 0.5 : 1),
      night: this.nightUniform.value,
      palette: pixel ? 1 : 0,
      dither: this.mode === 'city' ? 0.025 : 0.04,
      weather: this._wx || null,
      grid: this.cockpitActive ? null : this.grid
    };
  }
}
