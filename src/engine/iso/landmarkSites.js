// Wahrzeichen an ihren echten Grundrissen (OSM). Ohne Three.js: Worker und Hauptthread nutzen die Liste.
// Der Worker lässt an diesen Stellen das Standardhaus weg (model), baut es in eigenem Stil (style) oder beides.
// Kollision und Karte bleiben unverändert. Höhe h dient nur dem Wiedererkennen.
export const STONE_CAP = 0.45;          // Nachkommateil der Materialkennung: Schnittfläche aus Stein statt Wohnungsgrundriss
export const LANDMARK_ID = 16500000;   // liegt über allen gewöhnlichen Hauskennungen

export const SITES = [
  { model: 'fernsehturm', x: 639.5, z: -648, h: 368 },
  { model: 'tor', x: -1514, z: -141.5, h: 26 },
  { model: 'siegessaeule', x: -3386, z: 54.5, h: 14 },
  { model: 'gedaechtnis', x: -4401, z: 1138, h: 71 },
  { style: 'waben', x: -4438, z: 1123, h: 22 },
  { style: 'waben', x: -4376, z: 1144, h: 53.5 },
  { style: 'arkaden', x: 3128, z: 1457, h: 10 },
  { style: 'arkaden', x: 3095, z: 1492, h: 14 },
  { style: 'turm', x: 3156, z: 1427, h: 18 },
  { style: 'turm', x: 3148, z: 1438, h: 18 },
  { style: 'turm', x: 3122, z: 1475, h: 18 },
  { style: 'turm', x: 3073, z: 1534, h: 18 },
  { style: 'torhaus', x: -1516.3, z: -166.6, h: 14 },
  { style: 'torhaus', x: -1504.8, z: -169.4, h: 14 },
  { style: 'torhaus', x: -1510.8, z: -117.1, h: 14 },
  { style: 'torhaus', x: -1498.8, z: -116.2, h: 14 },
  { style: 'palais', x: -1508.5, z: -189.1, h: 13.8 },
  { style: 'palais', x: -1494, z: -96.4, h: 13.8 },
  { model: 'funkturm', x: -8272.9, z: 1110.2, h: 147 },
  { model: 'gasometer', x: -2901.2, z: 3739.6, h: 78 },
  { model: 'juliusturm', x: -12776.9, z: -2810.3, h: 30 },
  { style: 'station', model: 'abhoerstation', x: -10813.6, z: 1935.4, h: 14 },
  { style: 'festung', x: -12792.1, z: -2815.4, h: 14 },
  { style: 'festung', x: -12740.3, z: -2803.7, h: 14 },
  { style: 'festung', x: -12789.9, z: -2921.9, h: 14 },
  { style: 'festung', x: -12803.4, z: -2758.1, h: 14 },
  { style: 'festung', x: -12734.1, z: -2988.8, h: 14 },
  { style: 'festung', x: -12831.1, z: -2968, h: 14 },
  { style: 'festung', x: -12896, z: -2852.4, h: 14 }
];

// Lichtungen um frei aufgestellte Bauwerke: dort wachsen keine Bäume und stehen keine Straßenmöbel.
// Beim Riesenrad nach Süden versetzt, damit man es zwischen den Kronen sieht.
export const CLEARINGS = [
  { x: 6050, z: 3472, r: 44 },    // Riesenrad
  { x: -8584, z: -2540, r: 38 },  // alter Bahnsteig
  { x: 4325, z: 3872, r: 32 }     // Schrebergärten
];
export const inClearing = (x, z) => CLEARINGS.some((c) => Math.hypot(c.x - x, c.z - z) < c.r);

// Index des Wahrzeichens zu einem Haus (Mittel der Eckpunkte, Höhe) oder -1
export function siteAt(x, z, h) {
  return SITES.findIndex((s) => Math.abs(s.h - h) < 0.6 && Math.hypot(s.x - x, s.z - z) < 7);
}
