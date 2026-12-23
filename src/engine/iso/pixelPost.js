import * as THREE from 'three';
import { buildLut, LUT_SIZE, PALETTE, WINTER_PALETTE } from './palette.js';

export const MAX_LAMPS = 40;

const lutData = new Map();   // die Tabellen sind für alle Bildketten gleich

function makeLut(palette) {
  if (!lutData.has(palette)) lutData.set(palette, buildLut(palette));
  const lut = new THREE.Data3DTexture(lutData.get(palette), LUT_SIZE, LUT_SIZE, LUT_SIZE);
  lut.format = THREE.RGBAFormat;
  lut.type = THREE.UnsignedByteType;
  lut.minFilter = lut.magFilter = THREE.NearestFilter;
  lut.unpackAlignment = 1;
  lut.needsUpdate = true;
  return lut;
}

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
        tLut: { value: makeLut(PALETTE) },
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
        uVP: { value: this._vp },
        uCamDir: { value: new THREE.Vector3() },
        uCamPos: { value: new THREE.Vector3() },
        // Wetter: x Wolkenschatten, y Nebel, z Blitz, w Spiegelung (0 = aus)
        uWx: { value: new THREE.Vector4() },
        tLutWinter: { value: makeLut(WINTER_PALETTE) },
        uWinter: { value: 0 },      // Anteil der kühlen Töne (Schnee, Nebel)
        uWxTime: { value: 0 },
        uWxPos: { value: new THREE.Vector3() },
        uFogCol: { value: new THREE.Color() },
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
        uniform mat4 uVP; uniform vec3 uCamDir; uniform vec3 uCamPos;
        uniform sampler3D tLutWinter; uniform float uWinter;
        uniform vec4 uWx; uniform float uWxTime; uniform vec3 uWxPos; uniform vec3 uFogCol;
        in vec2 vUv;
        out vec4 outColor;

        vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        // Orthografisch: Tiefe ist linear. Perspektive (Cockpit): umrechnen.
        float toMeters(float z) {
          if (uPersp < 0.5) return z * uDepthRange;
          float ndc = z * 2.0 - 1.0;
          return 2.0 * uNear * uFar / (uFar + uNear - ndc * (uFar - uNear));
        }
        float depthM(vec2 uv) { return toMeters(texture(tDepth, uv).x); }
        float hash2(vec2 p) {
          uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u);
          uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u;
          return float(n >> 8) / 16777215.0;
        }
        float drifts(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + 1.0), f.x), f.y);
        }
        // Spiegelbild einer Pfütze: gespiegelten Sehstrahl im fertigen Bild verfolgen, sonst Himmel
        vec3 mirrored(vec3 P, vec3 R, float jitter) {
          float s = 0.35 + 0.4 * jitter;
          for (int i = 0; i < 10; i++) {
            vec4 q = uVP * vec4(P + R * s, 1.0);
            vec3 n = q.xyz / q.w * 0.5 + 0.5;
            if (n.x < 0.0 || n.x > 1.0 || n.y < 0.0 || n.y > 1.0) break;
            float behind = toMeters(n.z) - depthM(n.xy);
            if (behind > 0.0 && behind < 1.2 + s * 0.5) return min(texture(tDiffuse, n.xy).rgb, vec3(1.6)) * 0.8;
            s *= 1.42;
          }
          return uFogCol * 0.36;
        }
        float bayer(vec2 p) {
          ivec2 q = ivec2(mod(p, 4.0));
          int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
          return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0 - 0.5;
        }

        void main() {
          vec4 src = texture(tDiffuse, vUv);
          vec3 hdr = src.rgb;
          vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);

          // Lichtinseln: Lampen beleuchten alles in ihrem Umkreis, auch Figuren und Autos
          bool weather = uWx.x + uWx.y + uWx.w > 0.004;
          vec3 P = vec3(0.0), R = vec3(0.0);
          float z = 0.0, shine = 0.0, haze = 0.0;
          if (uLampN > 0 || weather) {
            z = texture(tDepth, vUv).x;
            vec4 w = uInvVP * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0);
            P = w.xyz / w.w;
            shine = uWx.w > 0.0 ? clamp(1.0 - src.a, 0.0, 1.0) : 0.0;
            if (shine > 0.02) {
              R = uPersp > 0.5 ? normalize(P - uCamPos) : uCamDir;
              R.y = abs(R.y);
              if (shine > 0.5) hdr = mix(hdr, mirrored(P, R, bayer(floor(gl_FragCoord.xy)) + 0.5), 0.62);
            }
          }
          if (uLampN > 0) {
            vec3 light = vec3(0.0), glint = vec3(0.0);
            for (int i = 0; i < uLampN; i++) {
              vec3 d = uLampPos[i].xyz - P;
              float q = max(0.0, 1.0 - dot(d, d) / (uLampPos[i].w * uLampPos[i].w));
              light += uLampCol[i] * q * q;
              if (shine > 0.02) {
                // Lampen ziehen auf nassem Boden einen Lichtstreif
                vec3 off = d - R * max(0.0, dot(d, R));
                glint += uLampCol[i] * exp(-dot(off, off) * 1.6) * step(dot(d, d), 400.0);
              }
            }
            hdr = hdr * (1.0 + light) + light * 0.008 + glint * shine * 0.05;
          }
          if (weather && z < 0.9999) {
            vec2 wind = vec2(uWxTime * 1.6, uWxTime * 0.9);
            if (uWx.x > 0.004) hdr *= 1.0 - uWx.x * smoothstep(0.42, 0.62, drifts((P.xz - wind) * 0.022) * 0.75 + drifts((P.xz - wind) * 0.07) * 0.25);
            if (uWx.y > 0.004) {
              // Nebel: in der Schrägsicht Schwaden, die rund um die Figur dünner sind; in der Ich-Sicht nach Entfernung
              float swirl = 0.7 + 0.6 * drifts((P.xz - wind * 0.35) * 0.06);
              float f = uPersp > 0.5
                ? 1.0 - exp(-toMeters(z) * 0.02 * uWx.y)
                : uWx.y * swirl * (0.3 + 0.7 * smoothstep(9.0, 42.0, distance(P.xz, uWxPos.xz))) * (1.0 - 0.45 * smoothstep(8.0, 28.0, P.y));
              haze = min(0.86, f);
              hdr = mix(hdr, uFogCol, haze);
            }
          }
          hdr = hdr * (1.0 + uWx.z * (0.9 + 2.2 * uNight)) + uWx.z * vec3(0.02, 0.025, 0.04);

          vec3 blur = (texture(tDiffuse, vUv + dx * 2.0).rgb + texture(tDiffuse, vUv - dx * 2.0).rgb
            + texture(tDiffuse, vUv + dy * 2.0).rgb + texture(tDiffuse, vUv - dy * 2.0).rgb) * 0.25;
          hdr += max(blur - vec3(0.9), vec3(0.0)) * (0.2 + uNight * 0.45);
          vec3 c = pow(aces(hdr), vec3(1.0 / 2.2));

          // Farbstimmung: Schatten warm-violett, Lichter golden
          float luma = dot(c, vec3(0.299, 0.587, 0.114));
          vec3 lo = mix(vec3(0.98, 0.92, 0.96), vec3(0.86, 0.86, 1.06), uNight);
          vec3 hi = mix(vec3(1.04, 1.0, 0.92), vec3(1.05, 1.0, 0.92), uNight);
          c *= mix(mix(lo, hi, smoothstep(0.05, 0.8, luma)), vec3(0.97, 0.985, 1.02), uWinter * 0.8 * smoothstep(0.3, 0.7, luma));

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
          c = mix(c, vec3(0.115, 0.072, 0.055), sil * 0.86 * uOutline * (1.0 - haze * 0.75));

          // Palette: Dithering am Weltraster ausgerichtet, damit es bei Kamerafahrt nicht wandert
          float by = bayer(floor(gl_FragCoord.xy) + uGrid);
          vec3 q = clamp(c + by * uDither, 0.0, 1.0);
          vec3 at = (q * ${(LUT_SIZE - 1).toFixed(1)} + 0.5) / ${LUT_SIZE.toFixed(1)};
          vec3 p = by + 0.5 < uWinter ? texture(tLutWinter, at).rgb : texture(tLut, at).rgb;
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
    this.uniforms.tLutWinter.value.dispose();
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
    const wx = opts.weather;
    if (wx) {
      u.uWx.value.set(wx.shadow, wx.fog, wx.flash, wx.wet);
      u.uWinter.value = wx.winter;
      u.uWxTime.value = wx.time % 20000;
      u.uWxPos.value.copy(wx.pos);
      u.uFogCol.value.copy(wx.color);
      cam.getWorldDirection(u.uCamDir.value);
      cam.getWorldPosition(u.uCamPos.value);
    } else { u.uWx.value.set(0, 0, 0, 0); u.uWinter.value = 0; }
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, cam);
    this._vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    u.uInvVP.value.copy(this._vp).invert();
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.cam);
  }
}
