// Ton: vollständig synthetisch (Web Audio), keine fremden Aufnahmen.
// Kanäle: Effekte, Musik, Umgebung – jeweils mit eigener Lautstärke über einen Master.
import { settings } from './settings.js';

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

class PixelSound {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.bus = null;
    this.music = null;
    this.ambient = null;
    this.engine = null;
    this.siren = null;
    this._hidden = false;
    settings.onChange(() => this._applyVolumes());
    document.addEventListener('visibilitychange', () => {
      this._hidden = document.hidden;
      this._applyVolumes();
    });
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      const mk = () => this.ctx.createGain();
      this.bus = { master: mk(), sfx: mk(), music: mk(), ambient: mk() };
      // Sanfter Limiter vor dem Ausgang
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
      this.bus.sfx.connect(this.bus.master);
      this.bus.music.connect(this.bus.master);
      this.bus.ambient.connect(this.bus.master);
      this.bus.master.connect(comp);
      comp.connect(this.ctx.destination);
      this._applyVolumes();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _applyVolumes() {
    if (!this.bus) return;
    const v = settings.values;
    const mute = !this.enabled || (this._hidden && v.muteInBackground);
    const t = this.ctx.currentTime;
    this.bus.master.gain.setTargetAtTime(mute ? 0 : v.volMaster, t, 0.05);
    this.bus.sfx.gain.setTargetAtTime(v.volSfx, t, 0.05);
    this.bus.music.gain.setTargetAtTime(v.volMusic * 0.55, t, 0.05);
    this.bus.ambient.gain.setTargetAtTime(v.volAmbient * 0.6, t, 0.05);
  }

  _tone(freq, duration = 0.08, type = 'square', vol = 0.05, delay = 0, out = 'sfx') {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.bus[out]);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noiseBuf(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _noise(duration = 0.08, vol = 0.08, freq = 1800, delay = 0, out = 'sfx', type = 'lowpass') {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    if (!this._nbuf) this._nbuf = this._noiseBuf(1);
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._nbuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(f); f.connect(g); g.connect(this.bus[out]);
    src.start(now, Math.random() * 0.4);
    src.stop(now + duration + 0.02);
  }

  // ---------------------------------------------------------------- Effekte
  click() { this._tone(520, 0.04, 'square', 0.03); }

  cash() {
    this._tone(660, 0.06, 'square', 0.045, 0);
    this._tone(990, 0.1, 'square', 0.045, 0.06);
  }

  build() {
    this._tone(220, 0.07, 'triangle', 0.07, 0);
    this._tone(330, 0.07, 'triangle', 0.07, 0.06);
    this._tone(440, 0.12, 'square', 0.05, 0.12);
  }

  levelUp() {
    [440, 554, 659, 880].forEach((n, i) => this._tone(n, 0.14, 'square', 0.055, i * 0.09));
  }

  alert() {
    this._tone(580, 0.12, 'sawtooth', 0.05, 0);
    this._tone(420, 0.14, 'sawtooth', 0.05, 0.12);
  }

  hit() {
    this._noise(0.07, 0.12, 900);
    this._tone(120, 0.07, 'square', 0.06);
  }

  hurt() {
    this._tone(200, 0.12, 'sawtooth', 0.05);
    this._tone(140, 0.16, 'sawtooth', 0.04, 0.05);
  }

  shot(heavy = false) {
    this._noise(heavy ? 0.26 : 0.14, heavy ? 0.2 : 0.13, heavy ? 1100 : 2600);
    this._noise(0.5, 0.025, 500, 0.05);        // Nachhall zwischen den Häusern
    this._tone(heavy ? 60 : 105, 0.07, 'square', 0.06);
  }

  explosion() {
    this._noise(1.1, 0.4, 600);
    this._noise(0.4, 0.3, 2400, 0.02);
    this._tone(48, 0.5, 'sine', 0.2);
    this._noise(1.4, 0.06, 300, 0.25);          // Nachhall
  }

  crash() {
    this._noise(0.25, 0.22, 1400);
    this._tone(70, 0.12, 'square', 0.08);
    this._noise(0.4, 0.05, 5000, 0.05, 'sfx', 'highpass'); // Glas
  }

    farShot() { this._noise(0.12, 0.04, 1200); this._noise(0.4, 0.012, 400, 0.04); }

  empty() { this._tone(900, 0.02, 'square', 0.03); }

  reload() {
    this._noise(0.03, 0.06, 4000, 0, 'sfx', 'highpass');
    this._noise(0.04, 0.07, 3000, 0.18, 'sfx', 'highpass');
  }

  unlock() {
    this._tone(1200, 0.03, 'square', 0.03, 0);
    this._tone(1500, 0.05, 'square', 0.03, 0.05);
  }

  door() { this._noise(0.09, 0.1, 500); this._tone(90, 0.06, 'triangle', 0.05, 0.02); }

  carAlarm() {
    for (let i = 0; i < 4; i++) {
      this._tone(880, 0.12, 'square', 0.04, i * 0.25);
      this._tone(660, 0.12, 'square', 0.04, i * 0.25 + 0.12);
    }
  }

  error() { this._tone(180, 0.12, 'sawtooth', 0.05); }

  phone() {
    for (let i = 0; i < 2; i++) {
      this._tone(1320, 0.06, 'sine', 0.04, i * 0.16);
      this._tone(1760, 0.06, 'sine', 0.04, i * 0.16 + 0.07);
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) this.stopLoops();
    this._applyVolumes();
    return this.enabled;
  }

  // ---------------------------------------------------------------- Dauerklänge
  // Motor: Sägezahn + Rechteck über Tiefpass, Tonhöhe nach Tempo
  setEngine(on, speed01 = 0, kind = 'car') {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    if (on && kind !== 'bike' && !this.engine) {
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
      const o2 = ctx.createOscillator(); o2.type = 'square';
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      const g = ctx.createGain(); g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.bus.sfx);
      o1.start(); o2.start();
      this.engine = { o1, o2, f, g };
    }
    if (!this.engine) return;
    const t = ctx.currentTime;
    const e = this.engine;
    if (!on || kind === 'bike') { e.g.gain.setTargetAtTime(0, t, 0.15); return; }
    const heavy = kind === 'heavy';
    const f0 = (heavy ? 32 : 46) + speed01 * (heavy ? 50 : 95);
    e.o1.frequency.setTargetAtTime(f0, t, 0.08);
    e.o2.frequency.setTargetAtTime(f0 * 0.5, t, 0.08);
    e.f.frequency.setTargetAtTime(300 + speed01 * 900, t, 0.1);
    e.g.gain.setTargetAtTime(0.035 + speed01 * 0.03, t, 0.1);
  }

  // Sirene: Lautstärke nach Nähe 0..1
  setSiren(level) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    if (level > 0 && !this.siren) {
      const o = ctx.createOscillator(); o.type = 'triangle';
      const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 0.75;
      const lg = ctx.createGain(); lg.gain.value = 190;
      lfo.connect(lg); lg.connect(o.frequency);
      o.frequency.value = 740;
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(g); g.connect(this.bus.sfx);
      o.start(); lfo.start();
      this.siren = { o, lfo, g };
    }
    if (this.siren) this.siren.g.gain.setTargetAtTime(Math.min(1, level) * 0.03, ctx.currentTime, 0.3);
  }

  // Stadt: tiefes Rauschen, gelegentliche Hupen, Vögel tagsüber
  startAmbient() {
    const ctx = this._ensureCtx();
    if (!ctx || this.ambient) return;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuf(4);
    src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    const g = ctx.createGain(); g.gain.value = 0.05;
    src.connect(lp); lp.connect(g); g.connect(this.bus.ambient);
    src.start();
    this.ambient = { src, lp, g, timer: 0 };
  }

  updateAmbient(dt, { hour = 12, busy = 0.5, street = true } = {}) {
    if (!this.ambient || !this.ctx) return;
    const night = hour < 6 || hour >= 22;
    const t = this.ctx.currentTime;
    this.ambient.g.gain.setTargetAtTime((street ? 1 : 0.4) * (night ? 0.03 : 0.055) * (0.6 + busy * 0.6), t, 0.5);
    this.ambient.timer -= dt;
    if (this.ambient.timer <= 0) {
      this.ambient.timer = 2 + Math.random() * 6;
      if (!street) return;
      const r = Math.random();
      if (r < 0.25 && !night) this._tone(420 + Math.random() * 80, 0.18, 'square', 0.012, 0, 'ambient');
      else if (r < 0.45 && hour >= 5 && hour < 20) {
        for (let i = 0; i < 3; i++) this._tone(3200 + Math.random() * 900, 0.05, 'sine', 0.008, i * 0.09, 'ambient');
      } else if (r < 0.55) this._noise(1.2, 0.02, 700, 0, 'ambient');
    }
  }

  // Musik: ruhiger, düsterer Beat mit Bass und Flächen; Intensität steigt mit der Fahndung
  startMusic() {
    const ctx = this._ensureCtx();
    if (!ctx || this.music) return;
    this.music = { step: 0, next: ctx.currentTime + 0.1, intensity: 0 };
    const tick = () => {
      if (!this.music) return;
      const m = this.music;
      const s16 = 60 / (84 + m.intensity * 18) / 4;
      while (m.next < ctx.currentTime + 0.25) {
        this._musicStep(m.step, m.next, s16, m.intensity);
        m.next += s16;
        m.step = (m.step + 1) % 64;
      }
      m.timer = setTimeout(tick, 90);
    };
    tick();
  }

  setMusicIntensity(v) { if (this.music) this.music.intensity = Math.max(0, Math.min(1, v)); }

  _musicStep(step, at, s16, intensity) {
    const delay = Math.max(0, at - this.ctx.currentTime);
    const prog = [[45, 48, 52], [41, 45, 48], [43, 47, 50], [40, 43, 47]][Math.floor(step / 16)];  // a · F · G · e
    const s = step % 16;
    if (s === 0 || s === 10) { this._tone(55, 0.22, 'sine', 0.09, delay, 'music'); this._tone(110, 0.04, 'sine', 0.04, delay, 'music'); }
    if (s === 4 || s === 12) this._noise(0.12, 0.05, 2400, delay, 'music', 'bandpass');
    if (s % 2 === 0 || Math.random() < intensity * 0.6) this._noise(0.03, 0.018, 8000, delay, 'music', 'highpass');
    if (s === 0 || s === 7 || s === 10) this._tone(NOTE(prog[0] - 12), s16 * 2.5, 'triangle', 0.07, delay, 'music');
    if (s === 0) prog.forEach((n) => this._tone(NOTE(n + 12), s16 * 14, 'sine', 0.012, delay, 'music'));
    if (intensity > 0.2 && s % 4 === 2) this._tone(NOTE(prog[(s >> 2) % 3] + 24), s16 * 1.5, 'square', 0.01 + intensity * 0.012, delay, 'music');
  }

  stopLoops() {
    if (this.music) { clearTimeout(this.music.timer); this.music = null; }
    if (this.ambient) { try { this.ambient.src.stop(); } catch { /* schon gestoppt */ } this.ambient = null; }
    if (this.engine) { try { this.engine.o1.stop(); this.engine.o2.stop(); } catch { /* */ } this.engine = null; }
    if (this.siren) { try { this.siren.o.stop(); this.siren.lfo.stop(); } catch { /* */ } this.siren = null; }
  }
}

export const sfx = new PixelSound();
