import * as THREE from 'three';
import {
  getAltbauTexture,
  getRoofTexture,
  getBusinessTexture,
  getSimCityGroundTexture,
  getGrassTexture,
  getWaterTexture,
  getRoadTexture,
  getBrickTexture
} from './pixelTextures.js';
import {
  geoToWorld,
  BERLIN_DISTRICT_POLYGONS,
  BERLIN_STREETS,
  SPREE_PATH,
  HAVEL_PATH,
  LANDWEHRKANAL_PATH,
  BERLIN_LAKES,
  RINGBAHN_PATH,
  U1_HOCHBAHN_PATH,
  BERLIN_LANDMARKS,
  getPolygonCentroid,
  pointInPolygon,
  distToSegment
} from '../data/berlinMapGeo.js';
import { BerlinTrafficSystem } from './berlinTraffic.js';
import { GTAPlayer } from './gtaPlayer.js';

export class BerlinWorld {
  constructor(container, districts, callbacks = {}) {
    this.container = container;
    this.districts = districts;
    this.cb = callbacks;

    this.mode = 'gta'; // 'gta' (street-level playable character) | 'simcity' (12-district overview)
    this.pixelScale = 1.0; // Crisp integer 64-bit HDR rendering (zero shimmer)
    this.selectedDistrictId = 'neukoelln';
    this.hoveredDistrictId = null;
    this.placementBizDef = null; // When set, next map click places this business right there!

    this.districtMeshes = new Map();
    this.districtBorders = new Map();
    this.districtPlatforms = [];
    this.districtAnchors = new Map();
    this.districtCentroids = new Map();
    this.districtPolysWorld = new Map();
    this.businessMeshes = new Map();

    this.streetCurves = [];
    this.streetSegments = []; // For fast building clearance & live street name detection
    this.ringbahnCurve = null;
    this.u1Curve = null;
    this.waterTex = null;
    this.tvBeacon = null;

    // Orthographic Isometric Camera
    this.camTarget = new THREE.Vector3(10, 0, 14);
    this.camDesiredTarget = new THREE.Vector3(10, 0, 14);
    this.camYaw = Math.PI * 0.25;
    this.camDesiredYaw = Math.PI * 0.25;
    this.camPitch = 0.615;
    this.zoom = 3.2;
    this.desiredZoom = 3.2;
    this.frustumSize = 110;

    this.isDragging = false;
    this.dragMoved = false;
    this.lastMouse = { x: 0, y: 0 };
    this.keys = new Set();

    this.raycaster = new THREE.Raycaster();
    this.mouseNdc = new THREE.Vector2();
    this.clock = new THREE.Clock();

    this._initRenderer();
    this._initScene();
    this._initLights();
    this._buildBrandenburgTerrain();
    this._buildRealBerlinDistricts();
    this._buildRiversAndLakes();
    this._buildRealBerlinStreets();
    this._buildRailNetworks();
    this._buildRealLandmarks();
    this._populateInstancedCity();

    // Traffic (cars, taxis, BVG buses, trams, S-Bahn, U-Bahn, bikes, e-scooters, planes) + 96 pedestrians
    this.traffic = new BerlinTrafficSystem(
      this.scene,
      this.streetCurves,
      this.ringbahnCurve,
      this.u1Curve
    );

    // Playable GTA Protagonist starting on Sonnenallee (Neukölln)
    const startPt = geoToWorld(52.481, 13.441);
    this.player = new GTAPlayer(this.scene, startPt.x, startPt.z);
    this.camTarget.set(startPt.x, 0, startPt.z);
    this.camDesiredTarget.set(startPt.x, 0, startPt.z);

    this._bindControls();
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
    // True 64-Bit per pixel (RGBA16F = 4x16-bit HalfFloat) HDR Render Target + ACES Filmic + sRGB
    this.hdrTarget = new THREE.WebGLRenderTarget(800, 500, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true
    });

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.hdrTarget.texture },
        uTexelSize: { value: new THREE.Vector2(1 / 800, 1 / 500) }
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
        uniform vec2 uTexelSize;
        varying vec2 vUv;

        // Accurate ACES Filmic Tone Mapping for 64-bit HDR values
        vec3 acesToneMap(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        void main() {
          vec3 base = texture2D(tDiffuse, vUv).rgb;
          vec3 blur = (
            texture2D(tDiffuse, vUv + vec2(uTexelSize.x * 2.0, 0.0)).rgb +
            texture2D(tDiffuse, vUv - vec2(uTexelSize.x * 2.0, 0.0)).rgb +
            texture2D(tDiffuse, vUv + vec2(0.0, uTexelSize.y * 2.0)).rgb +
            texture2D(tDiffuse, vUv - vec2(0.0, uTexelSize.y * 2.0)).rgb
          ) * 0.25;

          // Subtle HDR bloom only on true >1.0 HDR highlights
          vec3 bloom = max(blur - vec3(0.95), vec3(0.0)) * 0.28;
          vec3 hdr = (base + bloom) * 1.08;

          // ACES Filmic Tone Mapping + Linear -> sRGB gamma encoding
          vec3 mapped = acesToneMap(hdr);
          vec3 srgb = pow(mapped, vec3(1.0 / 2.2));

          // Crisp SimCity/GTA saturation & gentle edge framing
          float luma = dot(srgb, vec3(0.299, 0.587, 0.114));
          srgb = mix(vec3(luma), srgb, 1.12);
          float dist = distance(vUv, vec2(0.5));
          srgb *= smoothstep(1.0, 0.35, dist) * 0.12 + 0.88;

          gl_FragColor = vec4(srgb, 1.0);
        }
      `
    });

    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial));
  }

  _resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const rw = Math.max(480, Math.floor(w / this.pixelScale));
    const rh = Math.max(300, Math.floor(h / this.pixelScale));
    this.renderer.setSize(rw, rh, false);

    if (this.hdrTarget) {
      this.hdrTarget.setSize(rw, rh);
      this.postMaterial.uniforms.uTexelSize.value.set(1 / rw, 1 / rh);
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
    this.scene.background = new THREE.Color('#4a86c2');
    this.scene.fog = new THREE.Fog('#5d94cc', 240, 480);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      -200,
      500
    );
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this._updateCameraPosition();
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight('#d8ecff', '#3a543c', 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d4', 2.0);
    this.sunLight.position.set(85, 130, 60);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 340;
    const d = 120;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight('#7cc4ff', 0.45);
    this.fillLight.position.set(-80, 50, -70);
    this.scene.add(this.fillLight);
  }

  _buildBrandenburgTerrain() {
    const grassTex = getGrassTexture();
    const baseGeo = new THREE.BoxGeometry(380, 2.4, 320);
    const topMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 });
    const dirtMat = new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.95 });
    const base = new THREE.Mesh(baseGeo, [dirtMat, dirtMat, topMat, dirtMat, dirtMat, dirtMat]);
    base.position.set(4, -1.35, 4);
    base.receiveShadow = true;
    this.scene.add(base);
  }

  _buildRealBerlinDistricts() {
    const greenDistricts = new Set(['treptow_koepenick', 'steglitz_zehlendorf', 'spandau', 'reinickendorf', 'pankow']);

    this.districts.forEach((d) => {
      const latLonPoly = BERLIN_DISTRICT_POLYGONS[d.id];
      if (!latLonPoly) return;

      const worldPts = latLonPoly.map(([lat, lon]) => geoToWorld(lat, lon));
      this.districtPolysWorld.set(d.id, worldPts);
      const centroid = getPolygonCentroid(latLonPoly);
      this.districtCentroids.set(d.id, centroid);
      this.districtAnchors.set(d.id, new THREE.Vector3(centroid.x, 7.5, centroid.z));

      const shape = new THREE.Shape();
      worldPts.forEach((pt, i) => {
        if (i === 0) shape.moveTo(pt.x, -pt.z);
        else shape.lineTo(pt.x, -pt.z);
      });
      shape.closePath();

      const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false });
      extrudeGeo.rotateX(-Math.PI / 2);

      const groundTex = getSimCityGroundTexture(d.color, greenDistricts.has(d.id));
      groundTex.repeat.set(0.14, 0.14);

      const topMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92 });
      const sideMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });

      const districtMesh = new THREE.Mesh(extrudeGeo, [topMat, sideMat]);
      districtMesh.position.y = -0.18;
      districtMesh.receiveShadow = true;
      districtMesh.userData = { districtId: d.id };
      this.scene.add(districtMesh);
      this.districtMeshes.set(d.id, districtMesh);
      this.districtPlatforms.push(districtMesh);

      const linePts = worldPts.map((p) => new THREE.Vector3(p.x, 0.42, p.z));
      linePts.push(linePts[0].clone());
      const lineMat = new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: 0.72 });
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), lineMat));
      this.districtBorders.set(d.id, lineMat);
    });
  }

  _buildRiversAndLakes() {
    this.waterTex = getWaterTexture();
    const waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      roughness: 0.25,
      metalness: 0.2,
      emissive: '#0c3554',
      emissiveIntensity: 0.25
    });
    const bankMat = new THREE.MeshStandardMaterial({ color: '#c2b280', roughness: 0.95 });

    const addRiver = (pathLatLon, width) => {
      const pts = pathLatLon.map(([lat, lon]) => {
        const p = geoToWorld(lat, lon);
        return new THREE.Vector3(p.x, 0.41, p.z);
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      const sampled = curve.getPoints(64);
      for (let i = 0; i < sampled.length - 1; i++) {
        const a = sampled[i];
        const b = sampled[i + 1];
        const len = a.distanceTo(b) + 0.35;
        this.streetSegments.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, pad: width * 0.8, name: null });

        const bank = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, 0.1, len), bankMat);
        bank.position.set((a.x + b.x) / 2, 0.39, (a.z + b.z) / 2);
        bank.lookAt(b.x, 0.39, b.z);
        this.scene.add(bank);

        const seg = new THREE.Mesh(new THREE.BoxGeometry(width, 0.13, len), waterMat);
        seg.position.set((a.x + b.x) / 2, 0.41, (a.z + b.z) / 2);
        seg.lookAt(b.x, 0.41, b.z);
        this.scene.add(seg);
      }
    };

    addRiver(SPREE_PATH, 3.1);
    addRiver(HAVEL_PATH, 3.6);
    addRiver(LANDWEHRKANAL_PATH, 1.45);

    BERLIN_LAKES.forEach((lake) => {
      const p = geoToWorld(lake.lat, lake.lon);
      const bankGeo = new THREE.CylinderGeometry(1, 1, 0.12, 16);
      bankGeo.scale(lake.rx + 0.6, 1, lake.rz + 0.6);
      const bankMesh = new THREE.Mesh(bankGeo, bankMat);
      bankMesh.position.set(p.x, 0.39, p.z);
      this.scene.add(bankMesh);

      const geo = new THREE.CylinderGeometry(1, 1, 0.16, 16);
      geo.scale(lake.rx, 1, lake.rz);
      const mesh = new THREE.Mesh(geo, waterMat);
      mesh.position.set(p.x, 0.42, p.z);
      this.scene.add(mesh);
    });
  }

  _buildRealBerlinStreets() {
    const roadTex = getRoadTexture();
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.92 });
    const crosswalkMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });

    BERLIN_STREETS.forEach((st) => {
      const pts = st.pts.map(([lat, lon]) => {
        const p = geoToWorld(lat, lon);
        return new THREE.Vector3(p.x, 0.46, p.z);
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      this.streetCurves.push({
        name: st.name,
        curve,
        width: st.width,
        bus: st.bus,
        tram: st.tram
      });

      const sampled = curve.getPoints(28);
      for (let i = 0; i < sampled.length - 1; i++) {
        const a = sampled[i];
        const b = sampled[i + 1];
        const len = a.distanceTo(b) + 0.2;
        this.streetSegments.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, pad: st.width * 0.9 + 1.1, name: st.name });

        // Raised SimCity/GTA sidewalk bed underneath the asphalt
        const sw = new THREE.Mesh(new THREE.BoxGeometry(st.width + 1.6, 0.08, len), sidewalkMat);
        sw.position.set((a.x + b.x) / 2, 0.43, (a.z + b.z) / 2);
        sw.lookAt(b.x, 0.43, b.z);
        sw.receiveShadow = true;
        this.scene.add(sw);

        // Asphalt street with lane markings
        const road = new THREE.Mesh(new THREE.BoxGeometry(st.width, 0.09, len), roadMat);
        road.position.set((a.x + b.x) / 2, 0.45, (a.z + b.z) / 2);
        road.lookAt(b.x, 0.45, b.z);
        road.receiveShadow = true;
        this.scene.add(road);

        // Periodic zebra crosswalks for pedestrians
        if (i % 7 === 3) {
          const cw = new THREE.Mesh(new THREE.BoxGeometry(st.width * 0.88, 0.1, 0.55), crosswalkMat);
          cw.position.set((a.x + b.x) / 2, 0.46, (a.z + b.z) / 2);
          cw.lookAt(b.x, 0.46, b.z);
          this.scene.add(cw);
        }
      }
    });
  }

  _buildRailNetworks() {
    // S-Bahn Ringbahn ("Hundekopf")
    const rPts = RINGBAHN_PATH.map(([lat, lon]) => {
      const p = geoToWorld(lat, lon);
      return new THREE.Vector3(p.x, 1.35, p.z);
    });
    this.ringbahnCurve = new THREE.CatmullRomCurve3(rPts, true);
    const ringTrack = new THREE.Mesh(
      new THREE.TubeGeometry(this.ringbahnCurve, 120, 0.24, 6, true),
      new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.65 })
    );
    ringTrack.castShadow = true;
    this.scene.add(ringTrack);

    // U1 Hochbahn Viaduct (Kreuzberg / Warschauer Str.)
    const uPts = U1_HOCHBAHN_PATH.map(([lat, lon]) => {
      const p = geoToWorld(lat, lon);
      return new THREE.Vector3(p.x, 2.15, p.z);
    });
    this.u1Curve = new THREE.CatmullRomCurve3(uPts, false);
    const u1Track = new THREE.Mesh(
      new THREE.TubeGeometry(this.u1Curve, 48, 0.22, 6, false),
      new THREE.MeshStandardMaterial({ color: '#3b6e5c', roughness: 0.7 })
    );
    u1Track.castShadow = true;
    this.scene.add(u1Track);
  }

  _populateInstancedCity() {
    // High-performance InstancedMesh for 1,400+ dense Berlin Blockrandbebauung buildings + 700+ trees!
    const altbauTex = getAltbauTexture('#e2d2bc', '#8f3f32', '#ffe999', 7);
    const roofTex = getRoofTexture('#8f3f32');
    const sideMat = new THREE.MeshStandardMaterial({ map: altbauTex, roughness: 0.82 });
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.88 });

    const bldgMatrices = [];
    const bldgColors = [];
    const treeTrunkMatrices = [];
    const treeCrownMatrices = [];
    const treeCrownColors = [];

    const tfPos = geoToWorld(BERLIN_LANDMARKS.tempelhoferFeld.lat, BERLIN_LANDMARKS.tempelhoferFeld.lon);
    const tgPos = geoToWorld(BERLIN_LANDMARKS.siegessaeule.lat, BERLIN_LANDMARKS.siegessaeule.lon);

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const districtTints = {
      mitte: '#e2d7c5',
      friedrichshain_kreuzberg: '#e0a996',
      neukoelln: '#e6b892',
      charlottenburg_wilmersdorf: '#f5efe2',
      tempelhof_schoeneberg: '#dec0ab',
      pankow: '#e8d7be',
      lichtenberg: '#cdd6e0',
      reinickendorf: '#d9d2c5',
      spandau: '#decab4',
      steglitz_zehlendorf: '#f2ece0',
      treptow_koepenick: '#dfd2be',
      marzahn_hellersdorf: '#cbd5e1'
    };

    const outerGreen = new Set(['treptow_koepenick', 'steglitz_zehlendorf', 'spandau']);
    const plattenbau = new Set(['marzahn_hellersdorf', 'lichtenberg']);

    let rng = 133742;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    this.districts.forEach((d) => {
      const poly = this.districtPolysWorld.get(d.id);
      if (!poly) return;

      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      poly.forEach((p) => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      });

      const isGreen = outerGreen.has(d.id);
      const isPlatte = plattenbau.has(d.id);
      const step = isGreen ? 5.2 : 3.8;
      let count = 0;

      for (let x = Math.floor(minX) + 1.5; x < maxX - 1.5; x += step) {
        for (let z = Math.floor(minZ) + 1.5; z < maxZ - 1.5; z += step) {
          if (count > 140) continue;
          if (!pointInPolygon(x, z, poly)) continue;
          if (Math.hypot(x - tfPos.x, z - tfPos.z) < 7.2) continue;
          if (Math.hypot(x - tgPos.x, z - tgPos.z) < 5.5) continue;

          // Keep real Berlin streets & rivers completely clear!
          let blocked = false;
          for (let s = 0; s < this.streetSegments.length; s++) {
            const seg = this.streetSegments[s];
            if (distToSegment(x, z, seg.ax, seg.az, seg.bx, seg.bz) < seg.pad) {
              blocked = true;
              break;
            }
          }
          if (blocked) continue;

          if ((isGreen && rand() < 0.56) || rand() < 0.16) {
            dummy.position.set(x, 0.72, z);
            dummy.scale.set(0.32, 0.75, 0.32);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            treeTrunkMatrices.push(dummy.matrix.clone());

            dummy.position.set(x, 1.55, z);
            const cs = 1.1 + rand() * 0.6;
            dummy.scale.set(cs, 1.25 + rand() * 0.6, cs);
            dummy.updateMatrix();
            treeCrownMatrices.push(dummy.matrix.clone());
            treeCrownColors.push(new THREE.Color(rand() > 0.5 ? '#2d6a4f' : '#40916c'));
            continue;
          }

          count++;
          const bw = isPlatte ? 3.2 : (2.1 + rand() * 1.1);
          const bd = isPlatte ? 1.6 : (2.1 + rand() * 1.1);
          const bh = isPlatte ? (4.6 + rand() * 4.0) : (2.4 + rand() * 2.6);

          dummy.position.set(x, 0.4 + bh / 2, z);
          dummy.scale.set(bw, bh, bd);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          bldgMatrices.push(dummy.matrix.clone());

          color.set(districtTints[d.id] || '#e2d2bc');
          color.offsetHSL(0, 0, (rand() - 0.5) * 0.1);
          bldgColors.push(color.clone());
        }
      }
    });

    // Create InstancedMesh for all Berlin buildings (1 draw call!)
    const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
    const bldgInst = new THREE.InstancedMesh(bldgGeo, [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat], bldgMatrices.length);
    bldgInst.castShadow = true;
    bldgInst.receiveShadow = true;
    bldgMatrices.forEach((m, i) => {
      bldgInst.setMatrixAt(i, m);
      bldgInst.setColorAt(i, bldgColors[i]);
    });
    bldgInst.instanceMatrix.needsUpdate = true;
    if (bldgInst.instanceColor) bldgInst.instanceColor.needsUpdate = true;
    this.scene.add(bldgInst);

    // Create InstancedMesh for all Berlin trees (2 draw calls!)
    if (treeTrunkMatrices.length > 0) {
      const trunkInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 }),
        treeTrunkMatrices.length
      );
      const crownInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
        treeCrownMatrices.length
      );
      crownInst.castShadow = true;
      treeTrunkMatrices.forEach((m, i) => trunkInst.setMatrixAt(i, m));
      treeCrownMatrices.forEach((m, i) => {
        crownInst.setMatrixAt(i, m);
        crownInst.setColorAt(i, treeCrownColors[i]);
      });
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
      this.scene.add(trunkInst);
      this.scene.add(crownInst);
    }
  }

  _buildRealLandmarks() {
    // 1. Fernsehturm (Alexanderplatz)
    const tvPos = geoToWorld(BERLIN_LANDMARKS.fernsehturm.lat, BERLIN_LANDMARKS.fernsehturm.lon);
    const tvGroup = new THREE.Group();
    tvGroup.position.set(tvPos.x, 0.42, tvPos.z);
    this.scene.add(tvGroup);

    const shaftMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.15, 22, 8), shaftMat);
    shaft.position.y = 11;
    shaft.castShadow = true;
    tvGroup.add(shaft);

    const sphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.3, 1),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.75 })
    );
    sphere.position.y = 18.5;
    sphere.castShadow = true;
    tvGroup.add(sphere);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 10, 6), shaftMat);
    antenna.position.y = 25.5;
    tvGroup.add(antenna);

    this.tvBeacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.65, 0.65),
      new THREE.MeshBasicMaterial({ color: '#ff2a54' })
    );
    this.tvBeacon.position.y = 30.8;
    tvGroup.add(this.tvBeacon);

    // 2. Brandenburger Tor
    const btPos = geoToWorld(BERLIN_LANDMARKS.brandenburger.lat, BERLIN_LANDMARKS.brandenburger.lon);
    const btGroup = new THREE.Group();
    btGroup.position.set(btPos.x, 0.45, btPos.z);
    const sandMat = new THREE.MeshStandardMaterial({ color: '#e5d5b5', roughness: 0.75 });
    for (let x = -1.6; x <= 1.6; x += 0.8) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.0, 0.55), sandMat);
      col.position.set(x, 1.5, 0);
      col.castShadow = true;
      btGroup.add(col);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 0.9), sandMat);
    lintel.position.y = 3.3;
    btGroup.add(lintel);
    const quadriga = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.75, 0.55),
      new THREE.MeshStandardMaterial({ color: '#2a9d8f', metalness: 0.4 })
    );
    quadriga.position.y = 4.0;
    btGroup.add(quadriga);
    this.scene.add(btGroup);

    // 3. Tiergarten + Goldene Siegessäule
    const sgPos = geoToWorld(BERLIN_LANDMARKS.siegessaeule.lat, BERLIN_LANDMARKS.siegessaeule.lon);
    const tgPark = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.14, 5.2),
      new THREE.MeshStandardMaterial({ color: '#387645', roughness: 0.95 })
    );
    tgPark.position.set(sgPos.x + 1.5, 0.44, sgPos.z);
    this.scene.add(tgPark);

    const colMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.52, 5.5, 8),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0' })
    );
    colMesh.position.set(sgPos.x, 3.1, sgPos.z);
    this.scene.add(colMesh);

    const goldElse = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.95, 0.65),
      new THREE.MeshBasicMaterial({ color: '#facc15' })
    );
    goldElse.position.set(sgPos.x, 6.2, sgPos.z);
    this.scene.add(goldElse);

    // 4. Oberbaumbrücke
    const obPos = geoToWorld(BERLIN_LANDMARKS.oberbaum.lat, BERLIN_LANDMARKS.oberbaum.lon);
    const brickMat = new THREE.MeshStandardMaterial({ map: getBrickTexture(), roughness: 0.85 });
    const obGroup = new THREE.Group();
    obGroup.position.set(obPos.x, 0.5, obPos.z);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 5.2), brickMat);
    deck.position.y = 0.5;
    obGroup.add(deck);
    [-1.6, 1.6].forEach((tz) => {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.95), brickMat);
      tw.position.set(0, 2.0, tz);
      obGroup.add(tw);
    });
    this.scene.add(obGroup);

    // 5. Tempelhofer Feld (Runways!)
    const tfPos = geoToWorld(BERLIN_LANDMARKS.tempelhoferFeld.lat, BERLIN_LANDMARKS.tempelhoferFeld.lon);
    const field = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 6.8, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: '#4d8b55', roughness: 0.95 })
    );
    field.position.set(tfPos.x, 0.43, tfPos.z);
    this.scene.add(field);

    const runwayMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });
    [-1.4, 1.4].forEach((rz) => {
      const rw = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.15, 0.7), runwayMat);
      rw.position.set(tfPos.x, 0.46, tfPos.z + rz);
      this.scene.add(rw);
    });

    // 6. Gedächtniskirche, Olympiastadion, Zitadelle Spandau
    const gdPos = geoToWorld(BERLIN_LANDMARKS.gedaechtnis.lat, BERLIN_LANDMARKS.gedaechtnis.lon);
    const church = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 5.5, 1.5),
      new THREE.MeshStandardMaterial({ color: '#9c8c78', roughness: 0.85 })
    );
    church.position.set(gdPos.x, 3.1, gdPos.z);
    this.scene.add(church);
    const blueCube = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 3.4, 1.2),
      new THREE.MeshStandardMaterial({ color: '#2563eb', emissive: '#1d4ed8', emissiveIntensity: 0.35 })
    );
    blueCube.position.set(gdPos.x + 1.8, 2.1, gdPos.z);
    this.scene.add(blueCube);

    const olPos = geoToWorld(BERLIN_LANDMARKS.olympiastadion.lat, BERLIN_LANDMARKS.olympiastadion.lon);
    const stadium = new THREE.Mesh(
      new THREE.TorusGeometry(2.5, 0.65, 6, 16),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 })
    );
    stadium.rotation.x = Math.PI / 2;
    stadium.position.set(olPos.x, 1.1, olPos.z);
    this.scene.add(stadium);

    const ztPos = geoToWorld(BERLIN_LANDMARKS.zitadelle.lat, BERLIN_LANDMARKS.zitadelle.lon);
    const fort = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 2.2, 4), brickMat);
    fort.position.set(ztPos.x, 1.5, ztPos.z);
    this.scene.add(fort);
  }

  setMode(newMode) {
    this.mode = newMode === 'simcity' ? 'simcity' : 'gta';
    if (this.mode === 'gta') {
      this.desiredZoom = 3.4;
      this.camDesiredTarget.set(this.player.pos.x, 0, this.player.pos.z);
    } else {
      this.desiredZoom = 0.82;
    }
  }

  rotateCamera(deltaQuarterTurns) {
    this.camDesiredYaw += deltaQuarterTurns * (Math.PI / 2);
  }

  teleportPlayerToDistrict(districtId) {
    const c = this.districtCentroids.get(districtId);
    if (c) {
      this.player.teleport(c.x, c.z);
      this.camDesiredTarget.set(c.x, 0, c.z);
    }
  }

  getPlayerLocationInfo() {
    const px = this.player.pos.x;
    const pz = this.player.pos.z;

    let currentDistrict = this.selectedDistrictId;
    for (const [id, poly] of this.districtPolysWorld.entries()) {
      if (pointInPolygon(px, pz, poly)) {
        currentDistrict = id;
        break;
      }
    }

    let nearestStreet = 'Berliner Kiezstraße';
    let bestD = 9.0;
    for (let i = 0; i < this.streetSegments.length; i++) {
      const s = this.streetSegments[i];
      if (!s.name) continue;
      const d = distToSegment(px, pz, s.ax, s.az, s.bx, s.bz);
      if (d < bestD) {
        bestD = d;
        nearestStreet = s.name;
      }
    }

    return { districtId: currentDistrict, streetName: nearestStreet, x: px, z: pz };
  }

  spawnPolicePatrol(districtId) {
    if (this.mode === 'gta') {
      this.traffic.spawnPoliceNear(this.player.pos.x, this.player.pos.z);
    } else {
      const c = this.districtCentroids.get(districtId);
      if (c) this.traffic.spawnPoliceNear(c.x, c.z);
    }
  }

  syncBusinesses(ownedBusinesses) {
    ownedBusinesses.forEach((biz) => {
      if (this.businessMeshes.has(biz.uid)) return;
      const c = this.districtCentroids.get(biz.districtId);
      const bx = biz.worldX !== undefined ? biz.worldX : (c ? c.x + (Math.random() - 0.5) * 10 : 0);
      const bz = biz.worldZ !== undefined ? biz.worldZ : (c ? c.z + (Math.random() - 0.5) * 10 : 0);

      const h = 2.6 + biz.tier * 0.7;
      const w = 2.6 + (biz.tier >= 4 ? 0.7 : 0);
      const tex = getBusinessTexture(biz.typeId, biz.neonColor || '#00e5ff');
      const sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
      const roofMat = new THREE.MeshStandardMaterial({ map: getRoofTexture('#334155'), roughness: 0.8 });

      const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [
        sideMat, sideMat, roofMat, roofMat, sideMat, sideMat
      ]);
      building.position.set(bx, 0.44 + h / 2, bz);
      building.castShadow = true;
      building.receiveShadow = true;

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshBasicMaterial({ color: biz.neonColor || '#facc15' })
      );
      beacon.position.y = h / 2 + 1.1;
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
      const c = this.districtCentroids.get(districtId);
      if (c) {
        if (this.mode === 'simcity') {
          this.camDesiredTarget.set(c.x * 0.88, 0, c.z * 0.88);
        } else {
          this.teleportPlayerToDistrict(districtId);
        }
      }
    }
  }

  _refreshDistrictHighlights() {
    this.districtBorders.forEach((mat, id) => {
      mat.opacity = id === this.selectedDistrictId ? 1.0 : (id === this.hoveredDistrictId ? 0.88 : 0.42);
    });
    this.districtMeshes.forEach((mesh, id) => {
      mesh.position.y = id === this.selectedDistrictId ? -0.06 : -0.18;
    });
  }

  updateTimeOfDay(hour) {
    const isDay = hour >= 7 && hour <= 17;
    const isDusk = (hour >= 18 && hour <= 20) || (hour >= 5 && hour < 7);

    if (isDay) {
      this.scene.background.set('#4a86c2');
      this.scene.fog.color.set('#5d94cc');
      this.sunLight.color.set('#fff2d4');
      this.sunLight.intensity = 2.0;
      this.hemiLight.intensity = 1.15;
    } else if (isDusk) {
      this.scene.background.set('#3d2c54');
      this.scene.fog.color.set('#4c3563');
      this.sunLight.color.set('#ff9e64');
      this.sunLight.intensity = 1.65;
      this.hemiLight.intensity = 0.85;
    } else {
      this.scene.background.set('#141e36');
      this.scene.fog.color.set('#182442');
      this.sunLight.color.set('#7fa6e8');
      this.sunLight.intensity = 1.1;
      this.hemiLight.intensity = 0.65;
    }
  }

  _updateCameraPosition() {
    const dist = 160;
    const x = this.camTarget.x + dist * Math.cos(this.camPitch) * Math.sin(this.camYaw);
    const y = this.camTarget.y + dist * Math.sin(this.camPitch);
    const z = this.camTarget.z + dist * Math.cos(this.camPitch) * Math.cos(this.camYaw);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.camTarget);
  }

  _bindControls() {
    const dom = this.renderer.domElement;

    dom.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.dragMoved = true;

        if (e.buttons === 2 || e.shiftKey) {
          this.camDesiredYaw -= dx * 0.008;
        } else if (this.mode === 'simcity') {
          const panScale = 0.14 / this.zoom;
          const cos = Math.cos(this.camYaw);
          const sin = Math.sin(this.camYaw);
          this.camDesiredTarget.x -= (dx * cos + dy * sin) * panScale;
          this.camDesiredTarget.z -= (-dx * sin + dy * cos) * panScale;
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
      if (this.isDragging && !this.dragMoved && e.target === dom) {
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
      const factor = e.deltaY > 0 ? 0.88 : 1.13;
      this.desiredZoom = Math.max(0.55, Math.min(5.5, this.desiredZoom * factor));
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'q') this.rotateCamera(-1);
      else if (k === 'e') this.rotateCamera(1);
      else if (k === 'f' && this.mode === 'gta') {
        const near = this.traffic.findNearestVehicle(this.player.pos.x, this.player.pos.z, 4.5);
        const msg = this.player.toggleVehicle(near && near.type === 'scooter' ? 'scooter' : 'car');
        if (this.cb.onPlayerToast) this.cb.onPlayerToast(msg);
      } else if (k === 'tab') {
        e.preventDefault();
        if (this.cb.onToggleMode) this.cb.onToggleMode();
      } else {
        this.keys.add(k);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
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
    // Only show all 12 district floating labels when zoomed out in SimCity mode (prevents clutter!)
    if (this.zoom > 1.8) return [];
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const result = [];
    this.districtAnchors.forEach((vec, id) => {
      const p = vec.clone().project(this.camera);
      if (p.z < 1) {
        result.push({ id, x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h });
      }
    });
    return result;
  }

  render(wantedStars = 0) {
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (this.mode === 'gta') {
      const moved = this.player.update(dt, t, this.keys, this.camYaw);
      this.camDesiredTarget.set(this.player.pos.x, 0, this.player.pos.z);
      if (moved && this.cb.onPlayerMove) {
        this.cb.onPlayerMove(this.getPlayerLocationInfo());
      }
    } else {
      // SimCity WASD panning
      const panStep = (44 / this.zoom) * dt;
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      if (this.keys.has('w') || this.keys.has('arrowup')) {
        this.camDesiredTarget.x -= sin * panStep;
        this.camDesiredTarget.z -= cos * panStep;
      }
      if (this.keys.has('s') || this.keys.has('arrowdown')) {
        this.camDesiredTarget.x += sin * panStep;
        this.camDesiredTarget.z += cos * panStep;
      }
      if (this.keys.has('a') || this.keys.has('arrowleft')) {
        this.camDesiredTarget.x -= cos * panStep;
        this.camDesiredTarget.z += sin * panStep;
      }
      if (this.keys.has('d') || this.keys.has('arrowright')) {
        this.camDesiredTarget.x += cos * panStep;
        this.camDesiredTarget.z -= sin * panStep;
      }
    }

    this.camDesiredTarget.x = Math.max(-92, Math.min(100, this.camDesiredTarget.x));
    this.camDesiredTarget.z = Math.max(-72, Math.min(76, this.camDesiredTarget.z));

    this.camTarget.lerp(this.camDesiredTarget, 0.14);
    this.camYaw += (this.camDesiredYaw - this.camYaw) * 0.14;
    this.zoom += (this.desiredZoom - this.zoom) * 0.14;
    this.camera.zoom = this.zoom;
    this.camera.updateProjectionMatrix();
    this._updateCameraPosition();

    if (this.waterTex) this.waterTex.offset.x += dt * 0.06;
    if (this.tvBeacon) this.tvBeacon.visible = Math.floor(t * 2) % 2 === 0;

    this.traffic.update(dt, t, this.player.pos, wantedStars);

    this.businessMeshes.forEach((item) => {
      if (item.mesh.scale.x < 1) {
        const s = Math.min(1, item.mesh.scale.x + dt * 4.5);
        item.mesh.scale.set(s, s, s);
      }
      item.beacon.rotation.y = t * 2.4;
    });

    this.renderer.setRenderTarget(this.hdrTarget);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }
}
