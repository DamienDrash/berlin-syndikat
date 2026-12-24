// Treffpunkte für Hassans erste Runde in jedem Startkiez, nach Weglänge im Straßennetz der echten Karte.
// Aufruf: npx vite-node tools/intro_spots.mjs  →  schreibt src/data/story/introSpots.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const key = (x, z) => `${Math.round(x * 10)}_${Math.round(z * 10)}`;

// Straßennetz der Kacheln rund um (cx, cz): Knoten mit Nachbarn, ohne Fußwege, Autobahnen und Gleise
export function streetNet(cx, cz, reach = 1500) {
  const nodes = new Map(), at = (x, z, c) => {
    const k = key(x, z);
    if (!nodes.has(k)) nodes.set(k, { x, z, c, to: new Set() });
    const n = nodes.get(k); n.c = Math.min(n.c, c);
    return [k, n];
  };
  for (let i = Math.floor((cx - reach) / 500); i <= Math.floor((cx + reach) / 500); i++) for (let j = Math.floor((cz - reach) / 500); j <= Math.floor((cz + reach) / 500); j++) {
    const f = `${ROOT}public/osm/tiles/${i}_${j}.json`;
    if (!existsSync(f)) continue;
    JSON.parse(readFileSync(f, 'utf8')).r.filter((r) => r[0] >= 2 && r[0] <= 6).forEach((r) => {
      let last = null;
      for (let q = 0; q + 1 < r[4].length; q += 2) {
        const [k, n] = at(i * 500 + r[4][q] / 10, j * 500 + r[4][q + 1] / 10, r[0]);
        if (last && last[0] !== k) { last[1].to.add(k); n.to.add(last[0]); }
        last = [k, n];
      }
    });
  }
  return nodes;
}

export function nearest(net, x, z, maxC = 5) {
  let best = null, d = Infinity;
  net.forEach((n, k) => { const e = Math.hypot(n.x - x, n.z - z); if (n.c <= maxC && e < d) { d = e; best = k; } });
  return best;
}

// Weglängen von einem Knoten zu allen anderen; Warteschlange in Fächern zu je 5 m
export function ways(net, from, max = 2500) {
  const cost = new Map([[from, 0]]), bins = [[from]];
  for (let b = 0; b < bins.length; b++) {
    const bin = bins[b] || [];
    for (let i = 0; i < bin.length; i++) {
      const k = bin[i], n = net.get(k), c = cost.get(k);
      if (Math.floor(c / 5) !== b) continue;
      n.to.forEach((m) => {
        const q = net.get(m), d = c + Math.hypot(q.x - n.x, q.z - n.z);
        if (d <= max && d < (cost.get(m) ?? Infinity)) { cost.set(m, d); (bins[Math.floor(d / 5)] ||= []).push(m); }
      });
    }
  }
  return cost;
}

const pick = (net, cost, want, also = () => 0) => {
  let best = null, b = Infinity;
  cost.forEach((c, k) => { const n = net.get(k); if (n.c > 5 || c < 40) return; const e = Math.abs(c - want) + also(k); if (e < b) { b = e; best = k; } });
  return best;
};

export function spots(x, z) {
  const net = streetNet(x, z), start = nearest(net, x, z);
  const a = ways(net, start), hassan = pick(net, a, 100), h = ways(net, hassan);
  const kowalke = pick(net, h, 220, (k) => Math.max(0, 120 - (a.get(k) ?? 0))), w = ways(net, kowalke);
  const yusuf = pick(net, w, 700), y = ways(net, yusuf);
  const brandt = pick(net, y, 330, (k) => Math.max(0, (h.get(k) ?? 9999) - 450, 120 - (h.get(k) ?? 9999)) * 2);
  return Object.fromEntries(Object.entries({ hassan, kowalke, yusuf, brandt }).map(([id, k]) => [id, [Math.round(net.get(k).x - x), Math.round(net.get(k).z - z)]]));
}

if (!process.env.VITEST) {
  const { KIEZE } = await import('../src/data/gameCatalog.js'), { geoToWorld } = await import('../src/data/berlinMapGeo.js');
  const rows = KIEZE.map((k) => { const p = geoToWorld(k.lat, k.lon), s = spots(p.x, p.z); return `  ${k.id}: { ${Object.entries(s).map(([id, q]) => `${id}: [${q.join(', ')}]`).join(', ')} }`; });
  writeFileSync(`${ROOT}src/data/story/introSpots.js`, `// Erzeugt von tools/intro_spots.mjs: Treffpunkte der ersten Runde je Startkiez, Abstand in Metern (Ost, Süd) von der Kiezmitte\nexport const INTRO_SPOTS = {\n${rows.join(',\n')}\n};\n`);
  console.log(`${rows.length} Kieze geschrieben`);
}
