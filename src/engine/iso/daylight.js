import * as THREE from 'three';

// Licht über den Tag: Stützpunkte in Stunden, dazwischen wird fließend gemischt.
// Nacht tiefblau (nicht schwarz), Morgen und Abend rosa-orange, Tag golden.
const NACHT = { bg: '#1f2033', fog: '#1f2033', sun: '#93a4e0', sunI: 0.95, sky: '#7c86c4', ground: '#4a3f66', hemi: 1.15, fill: '#5f6cb0', fillI: 0.4, night: 1 };
const DAEMMERUNG = { bg: '#c98a9c', fog: '#875180', sun: '#ffb27a', sunI: 1.7, sky: '#d8b7b4', ground: '#54405a', hemi: 0.85, fill: '#8a86c0', fillI: 0.55, night: 0.55 };
const GOLDEN = { bg: '#d3a98c', fog: '#b08a78', sun: '#ffc48a', sunI: 2.05, sky: '#ecd2bd', ground: '#7c6156', hemi: 1.2, fill: '#a9a8c4', fillI: 0.68, night: 0.18 };
const TAG = { bg: '#a9c8d6', fog: '#c0b29d', sun: '#ffe2b0', sunI: 2.2, sky: '#f4e8d4', ground: '#8f7a64', hemi: 1.55, fill: '#c4cbd0', fillI: 0.8, night: 0 };

const STATIONS = [[0, NACHT], [4.5, NACHT], [6, DAEMMERUNG], [7.25, GOLDEN], [8.75, TAG], [16.5, TAG], [18.25, GOLDEN], [19.75, DAEMMERUNG], [21.5, NACHT], [24, NACHT]]
  .map(([h, k]) => ({ h, k: Object.fromEntries(Object.entries(k).map(([n, v]) => [n, typeof v === 'string' ? new THREE.Color(v) : v])) }));

const out = Object.fromEntries(Object.entries(STATIONS[0].k).map(([n, v]) => [n, v.isColor ? v.clone() : v]));

// Bewölkung: weniger Sonne, mehr gleichmäßiges graues Licht. Verändert das Ergebnis von daylight().
const GRAU = new THREE.Color('#8d959c'), WEISS = new THREE.Color('#dfe3e4'), _tmp = new THREE.Color();
export function overcast(d, w) {
  const c = Math.max(0, (w.cloud - 0.12) / 0.88), day = 1 - d.night;
  if (c <= 0 && w.cover <= 0) return d;
  const dim = (1 - 0.18 * w.rain - 0.14 * w.storm);
  const grey = (col, k, tone) => col.lerp(_tmp.copy(tone).multiplyScalar(0.12 + 0.88 * day), k * c);
  grey(d.bg, 0.78, GRAU).multiplyScalar(dim);
  grey(d.fog, 0.78, GRAU).multiplyScalar(dim);
  d.sun.lerp(WEISS, 0.6 * c * day);
  d.sunI *= 1 - (0.38 + 0.36 * day) * c;
  grey(d.sky, 0.55 * day, WEISS);
  d.hemi *= (1 - 0.1 * c * day) * dim * (1 + 0.12 * w.cover);
  d.fillI *= 1 - 0.3 * c;
  return d;
}

// Lichtwerte zur Uhrzeit (Stunden mit Nachkommateil). Das Ergebnis wird wiederverwendet, nicht festhalten.
export function daylight(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (h >= STATIONS[i + 1].h) i += 1;
  const a = STATIONS[i], b = STATIONS[i + 1];
  const x = (h - a.h) / (b.h - a.h);
  const f = x * x * (3 - 2 * x);
  Object.keys(out).forEach((n) => {
    if (out[n].isColor) out[n].lerpColors(a.k[n], b.k[n], f);
    else out[n] = a.k[n] + (b.k[n] - a.k[n]) * f;
  });
  return out;
}
