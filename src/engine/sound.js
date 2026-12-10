class PixelSound {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, duration = 0.08, type = 'square', vol = 0.05, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  click() {
    this._tone(520, 0.04, 'square', 0.03);
  }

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
    const notes = [440, 554, 659, 880];
    notes.forEach((n, i) => this._tone(n, 0.14, 'square', 0.055, i * 0.09));
  }

  alert() {
    this._tone(580, 0.12, 'sawtooth', 0.05, 0);
    this._tone(420, 0.14, 'sawtooth', 0.05, 0.12);
  }

  hit() {
    this._tone(140, 0.06, 'square', 0.07);
    this._tone(90, 0.08, 'sawtooth', 0.05, 0.02);
  }

  _noise(duration = 0.08, vol = 0.08, freq = 1800) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start();
  }

  shot(heavy = false) {
    this._noise(heavy ? 0.22 : 0.12, heavy ? 0.16 : 0.1, heavy ? 1200 : 2600);
    this._tone(heavy ? 70 : 110, 0.06, 'square', 0.05);
  }

  farShot() {
    this._noise(0.1, 0.035, 1400);
  }

  empty() {
    this._tone(900, 0.02, 'square', 0.03);
  }

  unlock() {
    this._tone(1200, 0.03, 'square', 0.03, 0);
    this._tone(1500, 0.05, 'square', 0.03, 0.05);
  }

  carAlarm() {
    for (let i = 0; i < 4; i++) {
      this._tone(880, 0.12, 'square', 0.04, i * 0.25);
      this._tone(660, 0.12, 'square', 0.04, i * 0.25 + 0.12);
    }
  }

  error() {
    this._tone(180, 0.12, 'sawtooth', 0.05);
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
}

export const sfx = new PixelSound();
