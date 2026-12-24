// Wege über das geladene Straßennetz (PolylineNet) und Figuren oder Wagen, die ihnen folgen.
const key = (x, z) => `${Math.round(x * 10)},${Math.round(z * 10)}`;

// Kürzester Weg vom nächsten Knoten am Start zu dem erreichbaren Knoten, der dem Ziel am nächsten liegt.
// Liegt das Ziel außerhalb der geladenen Kacheln, führt der Weg so weit wie möglich dorthin.
export function findPath(net, sx, sz, gx, gz) {
  let start = null, bd = Infinity;
  net.nodes.forEach((refs, k) => {
    const { line, vi } = refs[0];
    const d = Math.hypot(line.pts[vi * 2] - sx, line.pts[vi * 2 + 1] - sz);
    if (d < bd) { bd = d; start = k; }
  });
  if (!start) return null;
  const at = (k) => { const { line, vi } = net.nodes.get(k)[0]; return { x: line.pts[vi * 2], z: line.pts[vi * 2 + 1], w: line.w }; };
  const cost = new Map([[start, 0]]), prev = new Map(), closed = new Set();
  const heap = [[0, start]];
  const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  let best = start, bestD = Infinity;
  while (heap.length) {
    const [, k] = pop();
    if (closed.has(k)) continue;
    closed.add(k);
    const a = at(k), dg = Math.hypot(a.x - gx, a.z - gz);
    if (dg < bestD) { bestD = dg; best = k; if (dg < 6) break; }
    net.nodes.get(k).forEach(({ line, vi }) => [-1, 1].forEach((s) => {
      const j = vi + s;
      if (j < 0 || j >= line.pts.length / 2) return;
      const x = line.pts[j * 2], z = line.pts[j * 2 + 1], n = key(x, z);
      if (closed.has(n) || !net.nodes.has(n)) return;
      const c = cost.get(k) + Math.hypot(x - a.x, z - a.z);
      if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); prev.set(n, k); push([c + Math.hypot(x - gx, z - gz), n]); }
    }));
  }
  const out = [];
  for (let k = best; k; k = prev.get(k)) out.push(at(k));
  return { pts: out.reverse(), left: bestD };
}

export class Walker {
  // side: Abstand zur Straßenmitte als Anteil der Breite (Gehweg 0,5 + 0,8 m, rechte Spur 0,25)
  constructor({ x, z, to, speed, foot = true }) {
    Object.assign(this, { x, z, to, speed, foot, heading: 0, px: x, pz: z, path: null, i: 0, arrived: false, off: 0 });
    this.version = -1;
  }

  _plan(net, version) {
    this.version = version;
    const r = net.lines.length ? findPath(net, this.x, this.z, this.to.x, this.to.z) : null;
    this.path = r && r.pts.length > 1 ? r.pts : null;
    this.left = r ? r.left : Infinity;
    this.i = 0;
    // nicht erst zum Startknoten zurücklaufen
    if (this.path && Math.hypot(this.path[0].x - this.x, this.path[0].z - this.z) < 14) this.i = 1;
  }

  update(dt, net, version) {
    if (this.arrived || dt <= 0) return;
    if (!this.path || this.i >= this.path.length) {
      if (this.version !== version || !this.path) this._plan(net, version);
    }
    const last = this.path && this.i >= this.path.length;
    if (Math.hypot(this.to.x - this.x, this.to.z - this.z) < (this.foot ? 7 : 14) || (last && this.left < 60)) { this.arrived = true; return; }
    // Ohne Weg (Kacheln fehlen, weit weg): Luftlinie, damit niemand stehen bleibt
    const goal = !this.path || last ? this.to : this.path[this.i];
    let step = this.speed * dt;
    const dx = goal.x - this.x, dz = goal.z - this.z, d = Math.hypot(dx, dz);
    if (d > 0.01) {
      const h = Math.atan2(dx, dz);
      let dh = h - this.heading;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      this.heading += dh * Math.min(1, dt * (this.foot ? 9 : 5));
      step = Math.min(step, d);
      this.x += (dx / d) * step;
      this.z += (dz / d) * step;
    }
    if (this.path && !last && d <= step + 0.4) this.i += 1;
    // Platz neben der Fahrbahnmitte, weich nachgeführt
    const w = (this.path && this.path[Math.min(this.i, this.path.length - 1)].w) || 5;
    const want = this.foot ? (w > 4 ? w / 2 + 0.7 : 0.4) : Math.min(2.4, w * 0.24);
    this.off += (want - this.off) * Math.min(1, dt * 2);
    this.px = this.x - Math.cos(this.heading) * this.off;
    this.pz = this.z + Math.sin(this.heading) * this.off;
  }
}
