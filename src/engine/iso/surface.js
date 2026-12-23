import * as THREE from 'three';
import { getFacadeAtlasTexture } from './facadeAtlas.js';
import { MAX_CUTS } from './cutaway.js';

// Materialien des Iso-Pixel-Stils. Strukturen entstehen im Shader aus Weltkoordinaten
// (keine Bilddateien); ein Eckpunkt-Attribut sagt, welches Material gemeint ist.

export const surfaceUniforms = {
  uNight: { value: 0 },
  uWave: { value: 0 },
  // Wetter, gesetzt von weatherView.js
  uWet: { value: 0 },                          // Nässe 0–1
  uSnow: { value: 0 },                         // Schneedecke 0–1
  uWind: { value: new THREE.Vector2() }        // Zeit, Stärke
};

// Innenräume und Vorschau benutzen dieselben Materialien, dort ist es trocken und windstill
export function withoutWeather(draw) {
  const { uWet, uSnow, uWind } = surfaceUniforms;
  const wet = uWet.value, snow = uSnow.value, wind = uWind.value.y;
  uWet.value = 0; uSnow.value = 0; uWind.value.y = 0;
  draw();
  uWet.value = wet; uSnow.value = snow; uWind.value.y = wind;
}

const HASH = `
  float h21(vec2 p) {
    uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334673u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334673u;
    n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
    return float(n >> 8) / 16777215.0;
  }
  float h31(vec3 p) { return h21(floor(p.xy) + floor(p.z) * vec2(57.0, 131.0)); }
`;

const PATTERN = `
  // Stufe aus einer Zufallszahl: Pixelgrafik kennt nur wenige Töne
  float tone(float h, float n, float amt) { return 1.0 + (floor(h * n) / (n - 1.0) - 0.5) * 2.0 * amt; }
  vec2 faceUv(vec3 p, vec3 n) {
    vec3 a = abs(n);
    return a.y > 0.6 ? p.xz : (a.x > a.z ? p.zy : p.xy);
  }
  vec3 surfPattern(vec3 col, float code, vec3 p, vec3 n, vec2 uv) {
    float mpp = max(length(dFdx(p)), length(dFdy(p)));
    float k = 1.0 - smoothstep(0.28, 0.7, mpp);   // aus der Ferne ruhige Flächen
    float m = 1.0;
    vec3 add = vec3(0.0);
    int c = int(code + 0.5);
    if (c == 0) {
      m = tone(h21(p.xz * 2.0 + p.y * 3.0), 3.0, 0.04);
    } else if (c == 1) {
      // Gehweg: Granitplatten in der Mitte, Kleinpflaster am Rand
      float e = abs(uv.y);
      vec2 g = vec2(uv.x / 1.1, uv.y / 1.1);
      float row = floor(g.y); g.x += mod(row, 2.0) * 0.5;
      vec2 f = fract(g);
      m = tone(h21(floor(g)), 4.0, 0.09);
      m *= (f.x < 0.12 || f.y < 0.12) ? 0.7 : 1.0;
      m *= h21(uv * 5.0) > 0.96 ? 0.82 : 1.0;
    } else if (c == 2) {
      // Asphalt: Körnung, Flicken, Risse
      m = tone(h21(p.xz * 4.0), 4.0, 0.05);
      vec2 b = floor(uv / vec2(5.0, 2.4));
      float hb = h21(b + 11.0);
      vec2 bf = fract(uv / vec2(5.0, 2.4));
      if (hb > 0.82 && bf.x > 0.12 && bf.x < 0.8 && bf.y > 0.1 && bf.y < 0.86) {
        m *= 0.84;
        if (bf.x < 0.15 || bf.x > 0.775 || bf.y < 0.16 || bf.y > 0.8) m *= 0.78;
      }
      float crack = abs(fract(uv.x / 9.0 + 0.12 * sin(floor(uv.y * 4.0) * 1.7)) - 0.5);
      if (crack < 0.012 && h21(floor(uv / 9.0)) > 0.45) m *= 0.7;
      // ausgefahrene, hellere Spuren
      m *= 1.0 + 0.05 * step(0.5, fract(abs(uv.y) / 1.9));
    } else if (c == 3) {
      float h = h21(p.xz * 4.0), l = h21(p.xz * 0.45);
      m = tone(h, 4.0, 0.17) * tone(l, 3.0, 0.1);
      if (h > 0.985) add = vec3(0.35, 0.28, 0.06);
      if (h21(p.xz * vec2(4.0, 1.6)) > 0.88) m *= 0.68;   // Halme
    } else if (c == 4) {
      float w = h21(vec2(p.x * 0.8 + floor(p.z * 2.2) * 3.7 + uWave, p.z * 2.2));
      m = w > 0.86 ? 1.55 : (w < 0.25 ? 0.8 : 1.0);
    } else if (c == 5) {
      m = tone(h21(p.xz * 5.0), 4.0, 0.3);
    } else if (c == 6) {
      // Hof- und Wegepflaster
      vec2 g = uv / vec2(0.62, 0.5); g.x += mod(floor(g.y), 2.0) * 0.5;
      vec2 f = fract(g);
      m = tone(h21(floor(g)), 4.0, 0.12) * tone(h21(uv * 0.22), 3.0, 0.07);
      m *= (f.x < 0.2 || f.y < 0.24) ? 0.8 : 1.0;
      if (h21(floor(g) + 5.0) > 0.975) { m *= 0.8; add = vec3(0.0, 0.03, 0.0); }
    } else if (c == 7) {
      m = h21(p.xz * 5.0) > 0.8 ? 0.55 : 1.0;
    } else if (c == 8) {
      vec3 tn = normalize(vec3(n.z, 0.0, -n.x) + 1e-5);
      float s = p.y / max(0.3, sqrt(max(0.0, 1.0 - n.y * n.y)));
      vec2 g = vec2(dot(p, tn) / 0.5, s / 0.5); g.x += mod(floor(g.y), 2.0) * 0.5;
      vec2 f = fract(g);
      m = tone(h21(floor(g)), 4.0, 0.15);
      m *= f.y < 0.28 ? 0.62 : (f.y > 0.76 ? 1.14 : 1.0);
      m *= f.x < 0.2 ? 0.84 : 1.0;
    } else if (c == 9) {
      // Dachpappe: Bahnen mit Nähten, Kies, geflickte Stellen
      vec2 g = uv / vec2(6.0, 1.5); g.x += h21(vec2(floor(g.y), 3.0));
      vec2 f = fract(g);
      m = tone(h21(floor(g)), 4.0, 0.08) * tone(h21(uv * 4.0), 3.0, 0.05);
      m *= f.y < 0.1 ? 0.7 : (f.y < 0.19 ? 1.1 : 1.0);
      m *= f.x < 0.03 ? 0.76 : 1.0;
      if (h21(uv * 0.5) > 0.9) m *= 0.86;
    } else if (c == 10) {
      vec2 q = faceUv(p, n);
      vec2 g = vec2(q.x / 1.7, q.y / 0.27); g.x += h21(vec2(floor(g.y), 9.0));
      vec2 f = fract(g);
      m = tone(h21(floor(g)), 4.0, 0.13);
      m *= f.y < 0.26 ? 0.62 : (f.y > 0.78 ? 1.12 : 1.0);
      m *= f.x < 0.05 ? 0.66 : 1.0;
      m *= h21(vec2(q.x * 2.4, q.y * 9.0)) > 0.86 ? 0.84 : 1.0;
    } else if (c == 11) {
      vec2 q = faceUv(p, n);
      vec2 g = q / vec2(0.62, 0.3); g.x += mod(floor(g.y), 2.0) * 0.5;
      vec2 f = fract(g);
      m = tone(h21(floor(g)), 4.0, 0.14);
      if (f.y < 0.26 || f.x < 0.13) m *= 0.68;
    } else if (c == 12) {
      vec2 q = faceUv(p, n);
      m = tone(h21(q * vec2(1.4, 5.0)), 3.0, 0.07);
      if (h21(q * 5.0) > 0.965) { m *= 0.75; add = vec3(0.05, 0.015, 0.0); }  // Rost
    } else if (c == 13) {
      // Laub: Büschel in vier Tönen, oben heller
      float h = h31(p * 3.4), h2 = h31(p * 1.5 + 7.0);
      float l = dot(normalize(n), vec3(0.42, 0.80, 0.42)) * 0.5 + 0.5;
      float s = floor(clamp(l + (h - 0.5) * 0.42 + (h2 - 0.5) * 0.3, 0.0, 0.99) * 4.0) / 3.0;
      m = mix(0.42, 1.42, s);
      add = vec3(0.05, 0.035, 0.0) * step(0.9, s);
      return col * m + add;
    } else if (c == 15) {
      vec2 g = p.xz / vec2(1.15, 0.52); g.x += mod(floor(g.y), 2.0) * 0.5;
      vec2 f = fract(g);
      m = tone(h21(floor(g)), 4.0, 0.15);
      if (f.x < 0.085 || f.y < 0.17) m *= 0.55;
      else if (f.y > 0.84) m *= 1.12;
      if (h21(p.xz * 6.0) > 0.95) m *= 0.8;
    } else if (c == 16) {
      vec2 q = faceUv(p, n);
      m = tone(h21(q * 1.1), 3.0, 0.045) * tone(h21(q * 4.0), 3.0, 0.03);
      float drip = h21(vec2(q.x * 2.2, 4.0));
      if (drip > 0.86 && fract(q.y * 0.17 + drip * 7.0) > 0.45) m *= 0.86;
    }
    else if (c == 17) {
      // Betonwaben mit blauem Glas (Gedächtniskirche)
      vec2 g = faceUv(p, n) / 1.25;
      vec2 f = fract(g);
      vec3 pane = h21(floor(g)) > 0.82 ? vec3(0.42, 0.10, 0.08) : vec3(0.05, 0.13, 0.42) * (0.7 + 0.8 * h21(floor(g) + 3.0));
      return n.y > 0.6 || f.x < 0.28 || f.y < 0.28 ? col : pane;
    }
    else if (c == 18) {
      // Fliesen: dunkle Fugen, Trittspuren, gesprungene Ecken
      vec2 g = p.xz / 0.92, f = fract(g);
      float h = h21(floor(g) + 3.0);
      m = tone(h, 4.0, 0.1) * tone(h21(p.xz * 0.6), 3.0, 0.09) * (mod(floor(g.x) + floor(g.y), 2.0) > 0.5 ? 0.86 : 1.0);
      if (f.x < 0.1 || f.y < 0.1) m *= 0.62;
      else if (h > 0.86 && f.x + f.y < 0.62) m *= 0.74;
      if (h21(p.xz * 6.0) > 0.96) m *= 0.8;
    } else if (c == 19) {
      // Betonplatten: weite Fugen, Flecken, Abrieb, Risse
      vec2 g = p.xz / vec2(2.7, 2.3), f = fract(g);
      m = tone(h21(floor(g)), 3.0, 0.06) * tone(h21(p.xz * 0.9), 4.0, 0.1) * tone(h21(p.xz * 5.0), 3.0, 0.07);
      if (f.x < 0.035 || f.y < 0.04) m *= 0.6;
      if (abs(f.x - 0.5 - 0.14 * sin(floor(p.z * 5.0) * 1.3)) < 0.014 && h21(floor(g) + 9.0) > 0.4) m *= 0.62;
    }
    return mix(col, col * m + add, k);
  }
`;

// Wetter am Boden und auf Dächern. shine sagt der Nachbearbeitung, wie stark die Stelle spiegelt.
const GROUND_WEATHER = `
  uniform float uWet; uniform float uSnow;
  float blob(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
  }
  vec3 groundWeather(vec3 col, float code, vec3 p, vec3 n, vec2 uv, inout float shine) {
    int c = int(code + 0.5);
    float up = n.y;
    bool road = c == 2 || c == 7;
    bool paved = road || c == 1 || c == 6;
    if (uWet > 0.01 && c != 4 && c != 13) {
      float pud = 0.0;
      if (paved && up > 0.9) {
        // Pfützen in Senken: große weiche Flecken mit ausgefranstem Rand
        float d = blob(p.xz * 0.26) * 0.68 + blob(p.xz * 0.8 + 9.0) * 0.32 + (h21(p.xz * 3.0) - 0.5) * 0.05;
        pud = step(1.0 - 0.37 * uWet * (road ? 1.0 : 0.86), d);
        shine = max(0.22 * uWet, pud);
      }
      col *= mix(1.0, pud > 0.5 ? 0.42 : 0.68, min(1.0, uWet * 1.4));
    }
    if (uSnow > 0.01 && c != 4 && c != 14) {
      float h = h21(p.xz * 3.0 + floor(p.y * 2.0)), l = blob(p.xz * 0.35);
      float amt = 0.0;
      if (c == 13) amt = smoothstep(0.1, 0.75, up) * 1.1;
      else if (road) {
        // Fahrspuren bleiben frei, Matsch dazwischen
        float rut = abs(fract(abs(uv.y) / 1.9) - 0.5);
        amt = 0.5 + 0.62 * smoothstep(0.1, 0.4, rut) * (0.55 + l * 0.7) + 0.5 * step(0.62, l);
      } else amt = up > 0.35 ? 1.15 + 0.3 * l : 0.0;
      if (amt * uSnow > 0.18 + h * 0.62 + l * 0.2) {
        float s = road ? 0.36 + 0.2 * l : 0.86;
        col = mix(col, vec3(0.80, 0.86, 0.93) * (s + 0.1 * step(0.5, h) + 0.08 * step(0.5, l)), 0.94);
        shine = 0.0;
      }
    }
    return col;
  }
`;

// Schnittfläche aufgeschnittener Häuser: Grundriss mit Flur, Zimmern, Türen und Möbeln, entlang der Hausachse.
// Gedämpfte Töne, damit Figur und Straße im Vordergrund bleiben.
const FLOOR_PLAN = `
  float rectIn(vec2 p, vec2 a, vec2 b) { return step(a.x, p.x) * step(a.y, p.y) * step(p.x, b.x) * step(p.y, b.y); }
  vec3 floorPlan(vec2 w, float axis) {
    if (axis > 0.42) {
      // Wahrzeichen: massives Quadermauerwerk
      vec2 g = w / vec2(1.8, 0.9); g.x += mod(floor(g.y), 2.0) * 0.5;
      vec2 f = fract(g);
      return vec3(0.20, 0.155, 0.10) * (f.x < 0.1 || f.y < 0.2 ? 0.55 : 0.85 + 0.3 * h21(floor(g)));
    }
    float a = clamp(axis, 0.0, 0.4) * 3.92699;                       // 0 bis 0,4 = 0 bis 90 Grad
    vec2 q = vec2(w.x * cos(a) + w.y * sin(a), -w.x * sin(a) + w.y * cos(a));
    float band = floor(q.y / 13.0), y = q.y - band * 13.0;
    float row = y < 5.6 ? 0.0 : (y < 7.4 ? 1.0 : 2.0);
    vec3 wallTop = vec3(0.36, 0.23, 0.13), shade = vec3(0.030, 0.017, 0.012);
    if (row == 1.0) {
      // Flur mit Dielen und Läufer
      if (y < 5.86 || y > 7.14) {
        float dx = abs(fract((q.x + (y > 7.0 ? h21(vec2(band, 2.0)) : h21(vec2(band, 0.0))) * 4.6) / 4.6) - 0.72);
        if (dx > 0.12) return wallTop;
      }
      return y > 6.2 && y < 6.8 ? vec3(0.13, 0.034, 0.024) : vec3(0.105, 0.062, 0.036) * (0.86 + 0.14 * step(0.2, fract(y / 0.32)));
    }
    float ox = h21(vec2(band, row)) * 4.6;
    float id = floor((q.x + ox) / 4.6);
    vec2 r = vec2(q.x + ox - id * 4.6, row < 1.0 ? 5.6 - y : y - 7.4);   // y = 0 am Flur, 5,6 an der Trennwand
    if (r.x < 0.28 || r.y > 5.46) return wallTop;
    if (r.x < 0.6 || r.y > 5.2) return shade;
    float h = h21(vec2(id, band * 3.0 + row)), k = h21(vec2(id + 40.0, band * 5.0 + row));
    vec3 c; float g;
    if (h < 0.45) { g = step(0.16, fract(r.y / 0.42)); c = vec3(0.135, 0.076, 0.040) * (0.78 + 0.22 * g); }                       // Dielen
    else if (h < 0.7) { g = mod(floor(r.x / 0.6) + floor(r.y / 0.6), 2.0); c = mix(vec3(0.075, 0.082, 0.070), vec3(0.115, 0.115, 0.092), g); }  // Kacheln
    else { c = h < 0.85 ? vec3(0.052, 0.066, 0.040) : vec3(0.105, 0.040, 0.030); if (rectIn(r, vec2(1.2, 1.1), vec2(3.9, 4.4)) > 0.5) c *= 1.35; }
    // Möbel: Umriss dunkel, Fläche hell
    vec2 f0, f1; vec3 fc;
    if (k < 0.34) { f0 = vec2(0.8, 2.9); f1 = vec2(2.4, 5.1); fc = r.y > 4.5 ? vec3(0.34, 0.29, 0.20) : (k < 0.17 ? vec3(0.06, 0.10, 0.17) : vec3(0.20, 0.055, 0.04)); }   // Bett
    else if (k < 0.7) { f0 = vec2(1.9, 2.0); f1 = vec2(3.4, 3.4); fc = vec3(0.24, 0.135, 0.062); }                                    // Tisch
    else { f0 = vec2(0.8, 4.3); f1 = vec2(3.8, 5.1); fc = fract(r.x / 0.75) < 0.14 ? shade : vec3(0.17, 0.093, 0.048); }                // Schrankwand
    if (rectIn(r, f0 - 0.14, f1 + 0.14) > 0.5) c = rectIn(r, f0, f1) > 0.5 ? fc : shade;
    if (k >= 0.34 && k < 0.7 && (rectIn(r, vec2(1.2, 2.4), vec2(1.65, 3.0)) > 0.5 || rectIn(r, vec2(3.65, 2.4), vec2(4.1, 3.0)) > 0.5)) c = vec3(0.17, 0.05, 0.035);  // Stühle
    if (k >= 0.7 && rectIn(r, vec2(1.7, 1.0), vec2(3.6, 2.0)) > 0.5) c = r.y < 1.35 ? vec3(0.05, 0.085, 0.045) : vec3(0.085, 0.125, 0.06);   // Sofa
    return c;
  }
`;

// Aufschnitt: Häuser vor der Spielfigur werden bis auf einen Sockel abgetragen (siehe cutaway.js).
// Wände enden an der Schnitthöhe, Dächer sinken auf sie herab und bilden die Schnittfläche.
// Bäume und Laternen bekommen nur ein kleines Guckloch.
export function cutawayShader(shader, cut, roof) {
  Object.assign(shader.uniforms, cut, { uNight: surfaceUniforms.uNight });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float aBld;
      uniform float uCutId[${MAX_CUTS}]; uniform float uCutY[${MAX_CUTS}];
      varying vec3 vCutW; varying float vCutY; varying float vCap;`)
    .replace('#include <project_vertex>', `
      vCutY = aBld > 0.5 ? 1.2e4 : 1e4; vCap = 0.0;   // 1e4 = gehört zu keinem Haus
      if (aBld > 0.5) for (int i = 0; i < ${MAX_CUTS}; i++) if (abs(aBld - uCutId[i]) < 0.5) vCutY = uCutY[i];
      #ifdef USE_INSTANCING
        if (vCutY < 9e3) transformed *= 0.0;            // Markise am aufgeschnittenen Haus
      #else
        ${roof ? 'if (transformed.y > vCutY) { transformed.y = vCutY; vCap = 1.0; }' : ''}
      #endif
      #include <project_vertex>
      vec4 cutP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cutP = instanceMatrix * cutP;
      #endif
      vCutW = (modelMatrix * cutP).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vCutW; varying float vCutY; varying float vCap;
      uniform vec3 uCutPos; uniform vec4 uCutDoor; uniform vec3 uCutDir; uniform float uCutOn;`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vCutY < 9e3) {
        if (vCutW.y > vCutY ${roof ? '+ 0.01' : '- 0.05'}) discard;
      } else if (uCutOn > 0.5) {
        vec3 d = vCutW - uCutPos;
        float t = dot(d, uCutDir);
        if (t > 1.5 && vCutW.y > 2.2 && length(d - t * uCutDir) < 1.9) discard;
        d = vCutW - uCutDoor.xyz;
        t = dot(d, uCutDir);
        if (vCutY < 1.1e4 && t > 1.5 && vCutW.y > 2.2 && length(d - t * uCutDir) < uCutDoor.w) discard;
      }`)
    .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (vCutY < 9e3) {
        float cutLit = mix(1.0, 0.3, uNight);
        ${roof
    ? 'if (vCap > 0.99) gl_FragColor.rgb = floorPlan(vCutW.xz, vSurf - floor(vSurf + 0.001)) * cutLit;'
    : 'if (vCutW.y > vCutY - 0.3) gl_FragColor.rgb = vec3(0.56, 0.40, 0.23) * cutLit;'}
      }`);
}

function surfaceShader(shader) {
  Object.assign(shader.uniforms, surfaceUniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aCell;\nuniform vec2 uWind;\nvarying float vSurf;\nvarying vec3 vSurfP;\nvarying vec3 vSurfN;\nvarying vec2 vSurfUv;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSurf = aCell; vSurfP = position; vSurfN = normal; vSurfUv = uv;
      if (uWind.y > 0.01) {
        if (aCell > 12.5 && aCell < 13.5) {
          // Laub: der ganze Ballen wiegt sich, je höher desto weiter
          float a = uWind.y * min(0.55, position.y * 0.05);
          transformed.x += a * (0.35 + sin(uWind.x * 2.1 + position.x * 0.13 + position.z * 0.09));
          transformed.z += a * 0.6 * sin(uWind.x * 1.7 + position.z * 0.12);
        } else if (aCell > 19.5 && aCell < 20.5) {
          // Markise: die freie Kante flattert
          #ifdef USE_INSTANCING
            float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.4;
          #else
            float ph = 0.0;
          #endif
          transformed.y += uWind.y * 0.2 * max(0.0, position.z) * sin(uWind.x * 5.0 + position.x * 1.6 + ph);
        }
      }`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying float vSurf;\nvarying vec3 vSurfP;\nvarying vec3 vSurfN;\nvarying vec2 vSurfUv;\nuniform float uNight; uniform float uWave;\n${HASH}\n${PATTERN}\n${GROUND_WEATHER}\n${FLOOR_PLAN}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      // Laub: ausgefranster Umriss statt glatter Kugelkante
      if (vSurf > 12.5 && vSurf < 13.5 && normalize(vNormal).z < 0.16 + 0.34 * h31(vSurfP * 3.4)) discard;
      diffuseColor.rgb = surfPattern(diffuseColor.rgb, vSurf, vSurfP, vSurfN, vSurfUv);
      float shine = 0.0;
      if (uWet + uSnow > 0.01) diffuseColor.rgb = groundWeather(diffuseColor.rgb, vSurf, vSurfP, vSurfN, vSurfUv, shine);`)
    // Deckkraft ist bei deckenden Flächen ungenutzt: 1 = matt, 0 = spiegelt
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 1.0 - shine;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vSurf > 13.5 && vSurf < 14.5) totalEmissiveRadiance += diffuseColor.rgb * (0.15 + 1.9 * uNight);
      if (vSurf > 16.5 && vSurf < 17.5 && diffuseColor.b > diffuseColor.r * 1.6) totalEmissiveRadiance += diffuseColor.rgb * 1.6 * uNight;`);
}

// cut: Uniforms des Durchblicks oder null (Boden, Innenraum)
export function makeSurfaceMaterial(cut = null, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, ...opts });
  mat.onBeforeCompile = (shader) => { if (cut) cutawayShader(shader, cut, true); surfaceShader(shader); };
  mat.customProgramCacheKey = () => `iso-surface-${cut ? 'cut' : 'plain'}`;
  return mat;
}

// Fassaden: Atlas mit 16 Stilen, Putzfarbe je Gebäude, nachts beleuchtete Fenster
export function makeFacadeMaterial(cut) {
  const mat = new THREE.MeshStandardMaterial({ map: getFacadeAtlasTexture(), vertexColors: true, roughness: 0.9 });
  mat.onBeforeCompile = (shader) => {
    cutawayShader(shader, cut, false);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCell;\nvarying float vCell;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvCell = aCell;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vCell;\nuniform float uNight;\n${HASH}`)
      .replace('#include <map_fragment>', `
        float winGlow = 0.0;
        vec3 winCol = vec3(1.0, 0.70, 0.30);
        {
          vec2 f = fract(vMapUv);
          float row = floor(vCell / 4.0 + 0.01);
          float col = vCell - row * 4.0;
          vec2 cuv = vec2((col + 0.016 + f.x * 0.968) / 4.0, (3.0 - row + 0.016 + f.y * 0.968) / 4.0);
          // halbierte Ableitung: eine Mipstufe schärfer, damit Fensterkreuze hart bleiben
          vec4 tx = textureGrad(map, cuv, dFdx(vMapUv) * 0.121, dFdy(vMapUv) * 0.121);
          float tint = clamp((tx.a - 0.75) * 4.0, 0.0, 1.0);
          float glass = clamp((0.75 - tx.a) * 4.0, 0.0, 1.0);
          float mpp = max(length(dFdx(vCutW)), length(dFdy(vCutW)));
          float k = 1.0 - smoothstep(0.28, 0.7, mpp);
          vec3 wall = tx.rgb * mix(vec3(1.0), vColor, tint);
          // Putz: Flecken, abgeplatzte Stellen mit Ziegel, dunkler Sockel
          vec2 hp = vec2(vMapUv.x * 3.4 + floor(vColor.r * 97.0) * 7.0, vCutW.y);
          float blot = h21(hp * 0.55), grain = h21(hp * 3.2);
          float wm = 1.0 + (floor(blot * 3.0) - 1.0) * 0.05 + (floor(grain * 3.0) - 1.0) * 0.035;
          wm *= 1.0 - 0.26 * step(vCutW.y + grain * 0.8, 1.3);
          wall = mix(wall, wall * wm, tint * k);
          vec2 pc = floor(hp / vec2(2.3, 1.7));
          vec2 pf = fract(hp / vec2(2.3, 1.7)) - 0.5;
          if (tint * k > 0.5 && h21(pc + 31.0) > 0.93 && dot(pf, pf) < 0.09 + 0.07 * grain) {
            vec2 bg = hp / vec2(0.6, 0.3); bg.x += mod(floor(bg.y), 2.0) * 0.5;
            vec2 bf = fract(bg);
            wall = vec3(0.30, 0.10, 0.06) * ((bf.y < 0.3 || bf.x < 0.15) ? 0.6 : 1.0);
          }
          diffuseColor.rgb *= wall;
          vec2 cellId = floor(vMapUv) + vec2(vColor.r * 97.0, vColor.g * 131.0 + vCell * 7.0);
          float hw = h21(cellId * 13.0);
          winGlow = glass * step(hw, 0.36) * smoothstep(hw * 1.7, hw * 1.7 + 0.3, uNight);   // jedes Fenster geht für sich an
          if (hw < 0.05) winCol = vec3(0.42, 0.62, 0.85);      // Fernseher
          else if (hw < 0.16) winCol = vec3(1.0, 0.52, 0.18);
        }
      `)
      .replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += winCol * winGlow * 0.7;');
  };
  mat.customProgramCacheKey = () => 'iso-facade';
  return mat;
}
