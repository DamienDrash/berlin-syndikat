import * as THREE from 'three';
import { buildLut, LUT_SIZE } from './palette.js';

export const MAX_LAMPS = 40;

let lutData = null;   // die Tabelle ist für alle Bildketten gleich

// Nachbearbeitung: Lichtinseln, Tonwerte, Konturen, dann feste Palette mit geordnetem Dithering
export class PixelPost {
  constructor(renderer) {
    this.renderer = renderer;
    this.target = new THREE.WebGLRenderTarget(800, 500, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true
    });
    this.target.depthTexture = new THREE.DepthTexture(800, 500);
    this.target.depthTexture.type = THREE.UnsignedIntType;

    const lut = new THREE.Data3DTexture(lutData || (lutData = buildLut()), LUT_SIZE, LUT_SIZE, LUT_SIZE);
    lut.format = THREE.RGBAFormat;
    lut.type = THREE.UnsignedByteType;
    lut.minFilter = lut.magFilter = THREE.NearestFilter;
    lut.unpackAlignment = 1;
    lut.needsUpdate = true;

    this.lampPos = Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4());
    this.lampCol = Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3());
    this._vp = new THREE.Matrix4();
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: this.target.texture },
        tDepth: { value: this.target.depthTexture },
        tLut: { value: lut },
        uTexel: { value: new THREE.Vector2(1 / 800, 1 / 500) },
        uDepthRange: { value: 4999 },
        uMpp: { value: 0.1 },
        uOutline: { value: 1 },
        uNight: { value: 0 },
        uPersp: { value: 0 },
        uNear: { value: 0.25 },
        uFar: { value: 900 },
        uPalette: { value: 1 },
        uDither: { value: 0.07 },
        uGrid: { value: new THREE.Vector2() },
        uInvVP: { value: new THREE.Matrix4() },
        uLampN: { value: 0 },
        uLampPos: { value: this.lampPos },
        uLampCol: { value: this.lampCol }
      },
      vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        precision highp sampler3D;
        uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform sampler3D tLut;
        uniform vec2 uTexel; uniform float uDepthRange; uniform float uMpp; uniform float uOutline;
        uniform float uNight; uniform float uPersp; uniform float uNear; uniform float uFar;
        uniform float uPalette; uniform float uDither; uniform vec2 uGrid; uniform mat4 uInvVP;
        uniform int uLampN; uniform vec4 uLampPos[${MAX_LAMPS}]; uniform vec3 uLampCol[${MAX_LAMPS}];
        in vec2 vUv;
        out vec4 outColor;

        vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        // Orthografisch: Tiefe ist linear. Perspektive (Cockpit): umrechnen.
        float depthM(vec2 uv) {
          float z = texture(tDepth, uv).x;
          if (uPersp < 0.5) return z * uDepthRange;
          float ndc = z * 2.0 - 1.0;
          return 2.0 * uNear * uFar / (uFar + uNear - ndc * (uFar - uNear));
        }
        float bayer(vec2 p) {
          ivec2 q = ivec2(mod(p, 4.0));
          int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
          return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0 - 0.5;
        }

        void main() {
          vec3 hdr = texture(tDiffuse, vUv).rgb;
          vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);

          // Lichtinseln: Lampen beleuchten alles in ihrem Umkreis, auch Figuren und Autos
          if (uLampN > 0) {
            float z = texture(tDepth, vUv).x;
            vec4 w = uInvVP * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0);
            vec3 P = w.xyz / w.w;
            vec3 light = vec3(0.0);
            for (int i = 0; i < uLampN; i++) {
              vec3 d = uLampPos[i].xyz - P;
              float q = max(0.0, 1.0 - dot(d, d) / (uLampPos[i].w * uLampPos[i].w));
              light += uLampCol[i] * q * q;
            }
            hdr = hdr * (1.0 + light) + light * 0.008;
          }

          vec3 blur = (texture(tDiffuse, vUv + dx * 2.0).rgb + texture(tDiffuse, vUv - dx * 2.0).rgb
            + texture(tDiffuse, vUv + dy * 2.0).rgb + texture(tDiffuse, vUv - dy * 2.0).rgb) * 0.25;
          hdr += max(blur - vec3(0.9), vec3(0.0)) * (0.2 + uNight * 0.45);
          vec3 c = pow(aces(hdr), vec3(1.0 / 2.2));

          // Farbstimmung: Schatten warm-violett, Lichter golden
          float luma = dot(c, vec3(0.299, 0.587, 0.114));
          vec3 lo = mix(vec3(0.98, 0.92, 0.96), vec3(0.86, 0.86, 1.06), uNight);
          vec3 hi = mix(vec3(1.04, 1.0, 0.92), vec3(1.05, 1.0, 0.92), uNight);
          c *= mix(lo, hi, smoothstep(0.05, 0.8, luma));

          // Konturen. Umriss: Punkt liegt deutlich hinter einem Nachbarn.
          float d = depthM(vUv);
          float l = depthM(vUv - dx), r = depthM(vUv + dx), u = depthM(vUv + dy), b = depthM(vUv - dy);
          float dn = min(min(l, r), min(u, b));
          float thr = uPersp > 0.5 ? max(0.35, d * 0.06) : uMpp * 3.2;
          float sil = step(thr, d - dn) * (uPersp > 0.5 ? 1.0 - smoothstep(250.0, 600.0, d) : 1.0);
          if (uPersp > 0.5) {
            // flach gesehener Boden: gerade Ebenen sind keine Kante (Rohtiefe ist auf ihnen linear)
            float z0 = texture(tDepth, vUv).x;
            float cz = abs(texture(tDepth, vUv + dx).x + texture(tDepth, vUv - dx).x - 2.0 * z0)
              + abs(texture(tDepth, vUv + dy).x + texture(tDepth, vUv - dy).x - 2.0 * z0);
            sil *= step(0.05, cz / max(1e-5, 1.0 - z0));
          }
          // Innenkanten: Ebenen haben keine zweite Ableitung der Tiefe, Knicke schon
          if (uPersp < 0.5 && uMpp < 0.4) {
            float cx = l + r - 2.0 * d, cy = u + b - 2.0 * d;
            float cv = abs(cx) > abs(cy) ? cx : cy;
            float t = uMpp * 0.75;
            float near = 1.0 - smoothstep(0.2, 0.4, uMpp);
            if (cv > t) c *= 1.0 + 0.16 * uOutline * near;          // vorspringende Kante: Lichtsaum
            else if (cv < -t) c *= 1.0 - 0.34 * uOutline * near;    // Kehle: dunkler
          }
          c = mix(c, vec3(0.115, 0.072, 0.055), sil * 0.86 * uOutline);

          // Palette: Dithering am Weltraster ausgerichtet, damit es bei Kamerafahrt nicht wandert
          vec3 q = clamp(c + bayer(floor(gl_FragCoord.xy) + uGrid) * uDither, 0.0, 1.0);
          vec3 p = texture(tLut, (q * ${(LUT_SIZE - 1).toFixed(1)} + 0.5) / ${LUT_SIZE.toFixed(1)}).rgb;
          outColor = vec4(mix(clamp(c, 0.0, 1.0), p, uPalette), 1.0);
        }
      `
    });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  dispose() {
    this.target.depthTexture.dispose();
    this.target.dispose();
    this.uniforms.tLut.value.dispose();
    this.material.dispose();
  }

  get uniforms() { return this.material.uniforms; }

  setSize(w, h) {
    this.target.setSize(w, h);
    this.uniforms.uTexel.value.set(1 / w, 1 / h);
  }

  // lamps: [{ x, y, z, r, color: [r,g,b] }], Stärke 0..1
  setLamps(lamps, strength = 1) {
    const n = strength > 0.01 ? Math.min(MAX_LAMPS, lamps.length) : 0;
    this.uniforms.uLampN.value = n;
    for (let i = 0; i < n; i++) {
      const a = lamps[i];
      this.lampPos[i].set(a.x, a.y, a.z, a.r);
      this.lampCol[i].set(a.color[0] * strength, a.color[1] * strength, a.color[2] * strength);
    }
  }

  // opts: mpp (Meter je Pixel), outline, night, palette, dither, grid {ix, iy}
  render(scene, cam, opts) {
    const u = this.uniforms;
    const persp = !!cam.isPerspectiveCamera;
    u.uPersp.value = persp ? 1 : 0;
    u.uNear.value = cam.near;
    u.uFar.value = cam.far;
    u.uDepthRange.value = cam.far - cam.near;
    u.uMpp.value = opts.mpp;
    u.uOutline.value = opts.outline;
    u.uNight.value = opts.night;
    u.uPalette.value = opts.palette;
    u.uDither.value = opts.dither;
    if (opts.grid) u.uGrid.value.set(((opts.grid.ix % 4) + 4) % 4, ((opts.grid.iy % 4) + 4) % 4);
    else u.uGrid.value.set(0, 0);
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, cam);
    this._vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    u.uInvVP.value.copy(this._vp).invert();
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.cam);
  }
}
