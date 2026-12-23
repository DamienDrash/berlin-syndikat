import { settings } from '../engine/settings.js';

// Frontscheibe im Cockpit: Tropfen oder Flocken und zwei Scheibenwischer, grob gerastert wie die Spielwelt
const PX = 4;                      // Kantenlänge eines Bildpunkts
const MAX = 260;
const REST = 0.06, REACH = 1.42;   // Ruhelage und Ausschlag des Wischers (Bogenmaß)

export class Windshield {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.drops = [];
    this.phase = 0;
    this.blank = true;
  }

  update(dt, weather, speed) {
    const c = this.canvas, g = this.ctx;
    const power = Math.max(weather.rain, weather.snow * 0.8);
    const wiping = power > 0.04 || this.phase > 0.02;
    if (!wiping && !this.drops.length) {
      if (!this.blank) { g.clearRect(0, 0, c.width, c.height); this.blank = true; this.canvas.classList.add('hidden'); }
      return;
    }
    if (this.blank) { this.canvas.classList.remove('hidden'); this.blank = false; }
    const w = Math.max(1, Math.round(c.clientWidth / PX)), h = Math.max(1, Math.round(c.clientHeight / PX));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.drops.length = 0; }
    const calm = settings.values.reduceMotion;

    // Neue Tropfen; bei Fahrt treffen mehr auf
    const flake = weather.snow > weather.rain;
    this.due = Math.min(20, (this.due || 0) + dt * power * (calm ? 25 : 70 + Math.min(60, Math.abs(speed) * 3)));
    while (this.due >= 1) {
      this.due -= 1;
      if (this.drops.length < MAX) this.drops.push({ x: Math.random() * w, y: Math.random() * h, s: Math.random() < 0.3 ? 2 : 1, v: 0, t: 0, flake });
    }

    // Ein Wischgang hin und zurück, danach je nach Stärke eine Pause
    const before = this.phase;
    if (this.wait > 0) this.wait -= dt;
    else this.phase += dt / (calm ? 2.6 : 1.7 - 0.7 * power);
    if (this.phase >= 1) { this.phase = 0; this.wait = power > 0.8 ? 0 : power > 0.04 ? 1.4 * (1 - power) : 0.4; }
    const swing = (p) => REST + REACH * (0.5 - 0.5 * Math.cos(p * Math.PI * 2));
    const from = swing(before), to = swing(this.phase);
    const lo = Math.min(from, to) - 0.05, hi = Math.max(from, to) + 0.05;
    const len = Math.min(h * 0.92, w * 0.42);
    const pivots = [w * 0.17, w * 0.53];

    g.clearRect(0, 0, w, h);
    this.drops = this.drops.filter((d) => {
      d.t += dt;
      if (!d.flake && d.s > 1 && d.t > 0.6 && !calm) { d.v = Math.min(26, d.v + dt * 16); d.y += d.v * dt; }
      if (d.y > h || d.t > 9) return false;
      if (from !== to) for (const px of pivots) {
        const dx = d.x - px, dy = h - d.y, r = Math.hypot(dx, dy);
        if (r > len * 0.12 && r < len) { const a = Math.PI - Math.atan2(dy, dx); if (a > lo && a < hi) return false; }
      }
      const x = Math.round(d.x), y = Math.round(d.y);
      g.fillStyle = d.flake ? 'rgba(236,242,248,0.85)' : 'rgba(196,218,232,0.6)';
      g.fillRect(x, y, d.s, d.s);
      if (!d.flake) { g.fillStyle = 'rgba(40,54,66,0.45)'; g.fillRect(x, y + d.s, d.s, 1); }
      return true;
    });

    // Wischer punktweise, damit keine geglätteten Kanten entstehen
    g.fillStyle = '#14110f';
    for (const px of pivots) {
      const dx = -Math.cos(to), dy = -Math.sin(to);
      for (let r = 0; r < len; r++) g.fillRect(Math.round(px + dx * r), Math.round(h + dy * r), r > len * 0.3 ? 2 : 1, r > len * 0.3 ? 2 : 1);
    }
  }
}
