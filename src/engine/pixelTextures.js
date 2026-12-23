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

// 64-Bit High-Detail Berliner Altbau / Plattenbau facade (64x96)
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

    // Crisp rooftop parapet walls with bevel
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

export function getCityGroundTexture(districtTint = '#64748b', isGreenDistrict = false) {
  const key = `sc64_ground_${districtTint}_${isGreenDistrict}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const tex = makePixelTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = isGreenDistrict ? '#4d7c4b' : '#7b8794';
    ctx.fillRect(0, 0, w, h);

    // 4 crisp city-block sidewalk quadrants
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
