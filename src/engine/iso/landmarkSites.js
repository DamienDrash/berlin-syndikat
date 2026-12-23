// Wahrzeichen an ihren echten Grundrissen (OSM). Ohne Three.js: Worker und Hauptthread nutzen die Liste.
// Der Worker lässt an diesen Stellen das Standardhaus weg (model) oder baut es in eigenem Stil (style).
// Kollision und Karte bleiben unverändert. Höhe h dient nur dem Wiedererkennen.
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
  { style: 'turm', x: 3073, z: 1534, h: 18 }
];

// Index des Wahrzeichens zu einem Haus (Mittel der Eckpunkte, Höhe) oder -1
export function siteAt(x, z, h) {
  return SITES.findIndex((s) => Math.abs(s.h - h) < 0.6 && Math.hypot(s.x - x, s.z - z) < 7);
}
