import * as THREE from 'three';

const textureCache = new Map();

function makePixelTexture(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

// 64-Bit High-Detail SimCity Berliner Altbau / Plattenbau facade (64x96)
export function getAltbauTexture(baseColor, trimColor, windowGlow = '#ffe999', seed = 1) {
  const key = `sc64_altbau_${baseColor}_${trimColor}_${windowGlow}_${seed}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const tex = makePixelTexture(64, 96, (ctx, w, h) => {
    // Rich sunlit stucco / brick base
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical gradient & corner bevels (64-bit depth)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Crisp side edge highlights
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, 2, h);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(w - 2, 0, 2, h);

    // Decorative Berlin Stuck / floor ledges
    for (let y = 10; y < h - 20; y += 16) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(0, y, w, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, y + 1, w, 1);
    }

    // Ornate roof cornice
    ctx.fillStyle = trimColor;
    ctx.fillRect(0, 0, w, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, 0, w, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 6, w, 2);

    // Ground floor stone Sockel & Berlin storefront
    ctx.fillStyle = '#333b4a';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = trimColor;
    ctx.fillRect(2, h - 22, w - 4, 3);

    // Striped shop awnings
    for (let x = 4; x < w - 4; x += 4) {
      ctx.fillStyle = x % 8 === 4 ? trimColor : '#f1f5f9';
      ctx.fillRect(x, h - 19, 2, 3);
    }

    // Shop display windows with diagonal glass reflection
    ctx.fillStyle = '#182230';
    ctx.fillRect(5, h - 15, 20, 12);
    ctx.fillRect(39, h - 15, 20, 12);
    ctx.fillStyle = windowGlow;
    ctx.fillRect(7, h - 13, 16, 8);
    ctx.fillRect(41, h - 13, 16, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(8, h - 12, 4, 3);
    ctx.fillRect(42, h - 12, 4, 3);

    // Arched Berlin Hausflur entrance door
    ctx.fillStyle = '#4a3225';
    ctx.fillRect(28, h - 16, 8, 16);
    ctx.fillStyle = '#7c5640';
    ctx.fillRect(29, h - 14, 6, 6);

    // High-detail upper floor windows with mullions, sills & occasional balconies
    let rng = seed * 9301 + 49297;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    for (let row = 0; row < 4; row++) {
      const wy = 13 + row * 16;
      for (let col = 0; col < 4; col++) {
        const wx = 5 + col * 14;
        // Stone pediment & sill
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(wx - 1, wy + 10, 12, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(wx - 1, wy - 1, 12, 1);

        // Window frame
        ctx.fillStyle = '#1b2433';
        ctx.fillRect(wx, wy, 10, 10);

        // Glass with sky/interior shading
        const r = rand();
        if (r > 0.6) ctx.fillStyle = windowGlow;
        else if (r > 0.25) ctx.fillStyle = '#5c94c4';
        else ctx.fillStyle = '#263c54';
        ctx.fillRect(wx + 1, wy + 1, 8, 8);

        // White Berlin Kreuzfenster mullions
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(wx + 4, wy + 1, 1, 8);
        ctx.fillRect(wx + 1, wy + 4, 8, 1);

        // Glass specular glint
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(wx + 2, wy + 2, 2, 2);

        // Occasional iron balcony
        if (row > 0 && col === 1 && rand() > 0.55) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(wx - 2, wy + 7, 14, 4);
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          for (let bx = wx - 1; bx < wx + 11; bx += 2) {
            ctx.fillRect(bx, wy + 7, 1, 4);
          }
        }
      }
    }
  });

  textureCache.set(key, tex);
  return tex;
}

export function getRoofTexture(roofColor = '#9b4436') {
  const key = `sc64_roof_${roofColor}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const tex = makePixelTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = roofColor;
    ctx.fillRect(0, 0, w, h);

    // Detailed roof tile rows / gravel texture
    for (let y = 4; y < h - 4; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(4, y, w - 8, 2);
    }

    // Crisp SimCity rooftop parapet walls with bevel
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    // Rooftop HVAC unit, skylight & chimney
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(14, 14, 14, 10);
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 16, 10, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(36, 36, 14, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(38, 38, 5, 4);
  });

  textureCache.set(key, tex);
  return tex;
}

export function getBusinessTexture(type, accentColor) {
  const key = `sc64_biz_${type}_${accentColor}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const tex = makePixelTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, w, h);

    // Upper floor trim & sign fascia
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, w, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, 0, w, 2);

    // Illuminated 64-bit shop sign
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 10, w - 8, 14);
    ctx.fillStyle = accentColor;
    ctx.fillRect(6, 12, w - 12, 10);
    ctx.fillStyle = '#ffffff';
    for (let x = 10; x < w - 10; x += 6) {
      ctx.fillRect(x, 15, 4, 4);
    }

    // Striped awning with shadow
    for (let x = 2; x < w - 2; x += 6) {
      ctx.fillStyle = x % 12 === 2 ? accentColor : '#ffffff';
      ctx.fillRect(x, 26, 3, 6);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(2, 32, w - 4, 2);

    // Bright glass shop windows
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 34, w - 8, 28);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(8, 38, 18, 18);
    ctx.fillRect(38, 38, 18, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(10, 40, 6, 6);
    ctx.fillRect(40, 40, 6, 6);

    // Glowing entrance door
    ctx.fillStyle = '#facc15';
    ctx.fillRect(28, 40, 8, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(30, 44, 4, 8);
  });

  textureCache.set(key, tex);
  return tex;
}

export function getSimCityGroundTexture(districtTint = '#64748b', isGreenDistrict = false) {
  const key = `sc64_ground_${districtTint}_${isGreenDistrict}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const tex = makePixelTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = isGreenDistrict ? '#4d7c4b' : '#7b8794';
    ctx.fillRect(0, 0, w, h);

    // 4 crisp SimCity city-block sidewalk quadrants
    ctx.fillStyle = isGreenDistrict ? '#5a8f57' : '#94a0ad';
    ctx.fillRect(3, 3, 25, 25);
    ctx.fillRect(36, 3, 25, 25);
    ctx.fillRect(3, 36, 25, 25);
    ctx.fillRect(36, 36, 25, 25);

    // Inner courtyards & greenery
    ctx.fillStyle = isGreenDistrict ? '#3b6939' : '#527850';
    ctx.fillRect(9, 9, 13, 13);
    ctx.fillRect(42, 42, 13, 13);

    // Crisp asphalt side streets with dashed markings
    ctx.fillStyle = '#3f4b5b';
    ctx.fillRect(0, 30, w, 4);
    ctx.fillRect(30, 0, 4, h);
    ctx.fillStyle = '#cbd5e1';
    for (let i = 2; i < w; i += 8) {
      ctx.fillRect(i, 31, 4, 1);
      ctx.fillRect(31, i, 1, 4);
    }

    // Subtle district zone tint
    ctx.fillStyle = districtTint;
    ctx.globalAlpha = 0.13;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }, 0.25, 0.25);

  textureCache.set(key, tex);
  return tex;
}

export function getGrassTexture() {
  if (textureCache.has('sc64_grass')) return textureCache.get('sc64_grass');
  const tex = makePixelTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#3b6e3f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(20, 45, 22, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    for (let i = 0; i < 140; i++) {
      const x = (i * 29) % w;
      const y = (i * 37) % h;
      ctx.fillStyle = i % 3 === 0 ? '#4d8a52' : (i % 3 === 1 ? '#2f5c33' : '#437a47');
      ctx.fillRect(x, y, 2, 2);
    }
  }, 24, 24);
  textureCache.set('sc64_grass', tex);
  return tex;
}

export function getWaterTexture() {
  if (textureCache.has('sc64_water')) return textureCache.get('sc64_water');
  const tex = makePixelTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1b6ca8';
    ctx.fillRect(0, 0, w, h);
    for (let y = 2; y < h; y += 6) {
      ctx.fillStyle = '#2584c7';
      ctx.fillRect((y * 5) % (w - 14), y, 14, 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.fillRect((y * 9) % (w - 8), y + 2, 8, 1);
    }
  }, 10, 3);
  textureCache.set('sc64_water', tex);
  return tex;
}

export function getRoadTexture() {
  if (textureCache.has('sc64_road')) return textureCache.get('sc64_road');
  const tex = makePixelTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 3, h);
    ctx.fillRect(w - 3, 0, 3, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(15, 3, 2, 10);
    ctx.fillRect(15, 19, 2, 9);
  }, 1, 6);
  textureCache.set('sc64_road', tex);
  return tex;
}

export function getBrickTexture() {
  if (textureCache.has('sc64_brick')) return textureCache.get('sc64_brick');
  const tex = makePixelTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#9e382e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#73241d';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
      const offset = (y % 12 === 0) ? 0 : 6;
      for (let x = offset; x < w; x += 12) {
        ctx.fillRect(x, y, 1, 6);
      }
    }
  }, 2, 2);
  textureCache.set('sc64_brick', tex);
  return tex;
}

// Fassaden-Modul für echte OSM-Gebäude: 1 Fensterachse (ca. 3,4 m) x 1 Geschoss (3,2 m).
// Weißer Grund, damit die Vertex-Farbe des Gebäudes die Putzfarbe bestimmt.
export function getFacadeBayTexture() {
  if (textureCache.has('osm_facade_bay')) return textureCache.get('osm_facade_bay');
  const tex = makePixelTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    // Geschossgesims
    ctx.fillStyle = '#d9d9d9';
    ctx.fillRect(0, 0, w, 2);
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(0, 2, w, 1);
    // Fenster mit Laibung, Sprossenkreuz und Sims
    ctx.fillStyle = '#8c8c8c';
    ctx.fillRect(9, 7, 14, 19);
    ctx.fillStyle = '#2c3b4d';
    ctx.fillRect(10, 8, 12, 17);
    ctx.fillStyle = '#4d6a88';
    ctx.fillRect(10, 8, 12, 7);
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(15, 8, 2, 17);
    ctx.fillRect(10, 14, 12, 1);
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(8, 26, 16, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(11, 9, 3, 3);
  });
  tex.magFilter = THREE.LinearFilter;
  textureCache.set('osm_facade_bay', tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Fassaden-Atlas (4 x 4 Zellen à 64 px). Jede Zelle = 1 Fensterachse x 1 Geschoss.
// Alpha kodiert die Bedeutung des Pixels (vom Gebäude-Shader ausgewertet):
//   1.0  = Putz/Wand  -> wird mit der Gebäudefarbe eingefärbt
//   0.75 = Eigenfarbe (Rahmen, Ziegel, Markise, Stein)
//   0.5  = Glas       -> kann nachts leuchten
// Zellen: 0 Altbau Stuck | 1 Altbau Balkon | 2 Laden-EG | 3 Altbau-EG Wohnen
//         4 Plattenbau   | 5 Platte-EG     | 6 Glasbüro | 7 Büro-EG Lobby
//         8 Ziegelhalle  | 9 Einfamilienh. |10 Kirche   |11 Garage/Wand
//        12 Neubau       |13 Sandstein öff.|14 Blechhalle|15 Klinker-Altbau
// ---------------------------------------------------------------------------
export const FACADE = {
  ALTBAU_A: 0, ALTBAU_B: 1, SHOP: 2, ALTBAU_GF: 3, PLATTE: 4, PLATTE_GF: 5, OFFICE: 6, OFFICE_GF: 7,
  BRICK_HALL: 8, HOUSE: 9, CHURCH: 10, BLANK: 11, NEUBAU: 12, PUBLIC: 13, METAL_HALL: 14, CLINKER: 15
};

export function getFacadeAtlasTexture() {
  if (textureCache.has('osm_facade_atlas')) return textureCache.get('osm_facade_atlas');
  const C = 64;
  const canvas = document.createElement('canvas');
  canvas.width = C * 4;
  canvas.height = C * 4;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const WALL = (l) => `rgba(${l},${l},${l},1)`;           // Putz (eingefärbt), l = Helligkeit
  const OWN = (c) => { const n = parseInt(c.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},0.75)`; };
  const GLASS = (c) => { const n = parseInt(c.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},0.5)`; };

  const cell = (i, draw) => {
    const ox = (i % 4) * C, oy = Math.floor(i / 4) * C;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.beginPath();
    ctx.rect(0, 0, C, C);
    ctx.clip();
    ctx.clearRect(0, 0, C, C);
    // clearRect vorher: Alpha-Kennung exakt setzen statt überblenden
    draw((style, x, y, w, h) => { ctx.clearRect(x, y, w, h); ctx.fillStyle = style; ctx.fillRect(x, y, w, h); });
    ctx.restore();
  };

  // Glas mit Himmelsreflexion
  const pane = (r, x, y, w, h, dark = '#25384d', sky = '#6f93b5') => {
    r(GLASS(dark), x, y, w, h);
    r(GLASS(sky), x, y, w, Math.max(1, Math.floor(h * 0.35)));
  };

  // 0 Altbau mit Stuck: hohes Kreuzstockfenster, Verdachung, Gesims
  cell(0, (r) => {
    r(WALL(236), 0, 0, C, C);
    r(WALL(250), 0, 0, C, 3); r(WALL(200), 0, 3, C, 1);              // Gesims
    r(WALL(255), 18, 8, 28, 4); r(WALL(205), 18, 12, 28, 1);         // Verdachung
    r(WALL(212), 20, 13, 24, 40);                                    // Laibung
    r(OWN('#f1efe8'), 21, 14, 22, 38);                               // Rahmen
    pane(r, 23, 16, 8, 16); pane(r, 33, 16, 8, 16);
    pane(r, 23, 35, 8, 15); pane(r, 33, 35, 8, 15);
    r(WALL(255), 17, 53, 30, 3); r(WALL(195), 17, 56, 30, 1);        // Sohlbank
    r(WALL(228), 4, 24, 6, 6); r(WALL(228), 54, 24, 6, 6);           // Stuckrosetten
  });

  // 1 Altbau mit Balkon und Fenstertür
  cell(1, (r) => {
    r(WALL(234), 0, 0, C, C);
    r(WALL(250), 0, 0, C, 3); r(WALL(200), 0, 3, C, 1);
    r(WALL(210), 20, 10, 24, 44);
    r(OWN('#f1efe8'), 21, 11, 22, 43);
    pane(r, 23, 13, 8, 39); pane(r, 33, 13, 8, 39);
    r(OWN('#4b4f55'), 12, 46, 40, 3);                                // Balkonplatte
    for (let x = 13; x < 52; x += 3) r(OWN('#2f3338'), x, 38, 1, 8);   // Geländer
    r(OWN('#2f3338'), 12, 37, 40, 2);
    r(OWN('#5f8f4f'), 14, 34, 6, 4); r(OWN('#c0504d'), 44, 35, 4, 3); // Blumenkästen
  });

  // 2 Laden-Erdgeschoss: Schaufenster, Markise, Tür
  cell(2, (r) => {
    r(WALL(215), 0, 0, C, C);
    r(OWN('#3a3f47'), 0, 0, C, 4);                                   // Schildband
    r(OWN('#e5e7eb'), 6, 1, 30, 2);
    r(OWN('#b91c1c'), 2, 6, 60, 7);                                  // Markise (wird variiert)
    for (let x = 2; x < 62; x += 8) r(OWN('#f8fafc'), x, 6, 4, 7);
    r(OWN('#2b2f36'), 3, 14, 40, 44);
    r(GLASS('#e9c46a'), 5, 16, 36, 36);                              // beleuchtetes Schaufenster
    r(GLASS('#7aa5c8'), 5, 16, 36, 8);
    r(OWN('#cbd5e1'), 9, 40, 8, 10); r(OWN('#f59e0b'), 20, 42, 6, 8); r(OWN('#10b981'), 29, 38, 7, 12);
    r(OWN('#2b2f36'), 47, 14, 14, 50);
    r(OWN('#6b4a35'), 49, 17, 10, 47);                               // Tür
    r(OWN('#5b5f66'), 0, 58, C, 6);                                  // Sockel
  });

  // 3 Altbau-Erdgeschoss Wohnen: Bossenwerk, Fenster, Haustür
  cell(3, (r) => {
    r(WALL(214), 0, 0, C, C);
    for (let y = 6; y < C; y += 8) r(WALL(185), 0, y, C, 1);          // Bossen-Fugen
    r(WALL(240), 0, 0, C, 4);
    r(OWN('#efece4'), 20, 12, 24, 30);
    pane(r, 22, 14, 9, 26); pane(r, 33, 14, 9, 26);
    r(OWN('#5d6168'), 0, 54, C, 10);                                 // Sockel
  });

  // 4 Plattenbau (WBS 70): Plattenfugen, breites Fenster, Loggia-Brüstung
  cell(4, (r) => {
    r(WALL(226), 0, 0, C, C);
    r(WALL(190), 0, 0, C, 1); r(WALL(190), 0, 0, 1, C); r(WALL(190), 32, 0, 1, C);
    r(OWN('#e5e7eb'), 6, 14, 22, 22);
    pane(r, 8, 16, 18, 18, '#2a3b4c', '#7d9cb8');
    r(OWN('#e5e7eb'), 16, 16, 1, 18);
    r(WALL(196), 36, 10, 24, 30);                                    // Loggia-Nische
    pane(r, 38, 12, 20, 18, '#1f2d3b', '#4f6f8c');
    r(WALL(245), 36, 34, 24, 12);                                    // Brüstungsplatte
    r(OWN('#8aa1b1'), 36, 34, 24, 2);
  });

  // 5 Plattenbau-EG: Hauseingang mit Vordach
  cell(5, (r) => {
    r(WALL(214), 0, 0, C, C);
    r(WALL(190), 0, 0, C, 1); r(WALL(190), 32, 0, 1, C);
    r(OWN('#9ca3af'), 4, 10, 30, 3);
    r(OWN('#d1d5db'), 8, 14, 22, 46);
    pane(r, 10, 16, 18, 42, '#24323f', '#5f7f9c');
    r(OWN('#e5e7eb'), 38, 20, 20, 18);
    pane(r, 40, 22, 16, 14);
    r(OWN('#6b7280'), 0, 58, C, 6);
  });

  // 6 Glasbüro: Vorhangfassade
  cell(6, (r) => {
    r(OWN('#5b6470'), 0, 0, C, C);
    for (let x = 0; x < C; x += 16) {
      pane(r, x + 1, 5, 14, 58, '#2c4258', '#8fb2d1');
    }
    r(OWN('#3f4650'), 0, 0, C, 5);                                   // Deckenstirn
  });

  // 7 Büro-EG: Lobby, raumhohe Verglasung
  cell(7, (r) => {
    r(OWN('#4b5260'), 0, 0, C, C);
    for (let x = 0; x < C; x += 21) pane(r, x + 1, 3, 19, 61, '#2d3f50', '#a5c3dc');
    r(OWN('#9aa3ad'), 0, 0, C, 3);
  });

  // 8 Ziegelhalle mit Segmentbogenfenster (Eigenfarbe Ziegel)
  cell(8, (r) => {
    r(OWN('#9a4b3a'), 0, 0, C, C);
    for (let y = 0; y < C; y += 4) {
      r(OWN('#7f3d30'), 0, y + 3, C, 1);
      for (let x = (y / 4) % 2 ? 0 : 6; x < C; x += 12) r(OWN('#7f3d30'), x, y, 1, 3);
    }
    r(OWN('#d7c4a3'), 14, 12, 36, 3);                                // Bogen
    r(OWN('#3b3f45'), 16, 15, 32, 34);
    for (let x = 17; x < 48; x += 8) for (let y = 16; y < 48; y += 8) pane(r, x, y, 7, 7, '#2a3542', '#6d8aa5');
    r(OWN('#d7c4a3'), 14, 49, 36, 2);
  });

  // 9 Einfamilienhaus: Sprossenfenster mit Fensterläden
  cell(9, (r) => {
    r(WALL(242), 0, 0, C, C);
    r(OWN('#3f5f45'), 14, 18, 7, 26); r(OWN('#3f5f45'), 43, 18, 7, 26); // Läden
    r(OWN('#f5f5f4'), 21, 18, 22, 26);
    pane(r, 23, 20, 8, 10); pane(r, 33, 20, 8, 10); pane(r, 23, 32, 8, 10); pane(r, 33, 32, 8, 10);
    r(WALL(220), 19, 44, 26, 3);
  });

  // 10 Kirche: Lanzettfenster im Backstein
  cell(10, (r) => {
    r(OWN('#a35a44'), 0, 0, C, C);
    for (let y = 0; y < C; y += 4) r(OWN('#874a38'), 0, y + 3, C, 1);
    r(OWN('#d9cbb1'), 22, 4, 20, 58);
    r(OWN('#3d3a3a'), 24, 10, 16, 50);
    r(OWN('#d9cbb1'), 26, 6, 12, 4); r(OWN('#d9cbb1'), 29, 3, 6, 3);
    pane(r, 26, 12, 5, 46, '#3b2f4f', '#a35a7a'); pane(r, 33, 12, 5, 46, '#2f3f5f', '#5a7aa3');
  });

  // 11 Garage / Brandwand: Putzfläche mit Tor
  cell(11, (r) => {
    r(WALL(222), 0, 0, C, C);
    r(WALL(205), 0, 0, C, 2);
    r(OWN('#8b9096'), 8, 18, 48, 46);
    for (let y = 20; y < 64; y += 5) r(OWN('#6b7075'), 8, y, 48, 1);
  });

  // 12 Neubau: große Fenster, Glasbrüstung
  cell(12, (r) => {
    r(WALL(240), 0, 0, C, C);
    r(OWN('#4a4f57'), 8, 8, 48, 50);
    pane(r, 10, 10, 21, 46, '#2b3d50', '#9ab8d3'); pane(r, 33, 10, 21, 46, '#2b3d50', '#9ab8d3');
    r(GLASS('#9fc2d8'), 6, 40, 52, 14);                              // Glasbrüstung
    r(OWN('#d1d5db'), 6, 39, 52, 1);
  });

  // 13 Sandstein (öffentliche Bauten): Rundbogenfenster, Quaderung
  cell(13, (r) => {
    r(WALL(232), 0, 0, C, C);
    for (let y = 8; y < C; y += 10) r(WALL(205), 0, y, C, 1);
    r(WALL(250), 0, 0, C, 4);
    r(WALL(208), 19, 9, 26, 46);
    r(OWN('#efe7d6'), 21, 10, 22, 44);
    pane(r, 23, 14, 18, 38);
    r(OWN('#efe7d6'), 31, 14, 2, 38);
    r(WALL(255), 21, 10, 22, 3);
  });

  // 14 Blechhalle (Trapezblech) mit Lichtband
  cell(14, (r) => {
    r(OWN('#9aa1a8'), 0, 0, C, C);
    for (let x = 0; x < C; x += 6) { r(OWN('#b7bec5'), x, 0, 2, C); r(OWN('#7f868d'), x + 4, 0, 1, C); }
    pane(r, 0, 8, C, 8, '#33475a', '#8fb0cc');
  });

  // 15 Klinker-Altbau / 20er-Jahre-Backstein (Eigenfarbe)
  cell(15, (r) => {
    r(OWN('#8e4a36'), 0, 0, C, C);
    for (let y = 0; y < C; y += 4) {
      r(OWN('#733a2a'), 0, y + 3, C, 1);
      for (let x = (y / 4) % 2 ? 2 : 8; x < C; x += 12) r(OWN('#733a2a'), x, y, 1, 3);
    }
    r(OWN('#efe9dc'), 18, 12, 28, 38);
    pane(r, 20, 14, 11, 34); pane(r, 33, 14, 11, 34);
    r(OWN('#efe9dc'), 31, 14, 2, 34);
    r(OWN('#d9cbb1'), 15, 50, 34, 3);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.premultiplyAlpha = false;
  tex.needsUpdate = true;
  textureCache.set('osm_facade_atlas', tex);
  return tex;
}
