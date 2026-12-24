// Ton: vollständig synthetisch (Web Audio), keine fremden Aufnahmen.
// Kanäle: Effekte, Musik, Umgebung – jeweils mit eigener Lautstärke über einen Master.
import { TAPES } from '../data/secrets/tapes.js';
import { settings } from './settings.js';
import { t } from '../i18n/index.js';

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

class PixelSound {
  constructor() {
    this.tapes = [];     // Nummern der gefundenen Mixtapes
    this.tapeAt = 0;
    this.enabled = true;
    this.ctx = null;
    this.bus = null;
    this.music = null;
    this.ambient = null;
    this.engine = null;
    this.siren = null;
    this._hidden = false;
    settings.onChange(() => this._applyVolumes());
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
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
    if (this.duck < 1) vol *= this.duck;          // leiser, solange im Radio jemand spricht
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
    if (this.duck < 1) vol *= this.duck;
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

  // Klangbild eines Kiezes: einzelne, leise Geräusche; near 0–1
  kiezTone(kind, near, hour = 12) {
    const A = 'ambient', v = near * near, r = Math.random(), night = hour < 6 || hour >= 22;
    if (kind === 'werkstatt') {
      if (night) return;
      if (r < 0.6) for (let i = 0; i < 3 + r * 5; i++) { this._tone(1250, 0.07, 'triangle', 0.02 * v, i * 0.28, A); this._noise(0.03, 0.03 * v, 4200, i * 0.28, A, 'highpass'); }
      else for (let i = 0; i < 12; i++) this._tone(190 + i * 9, 0.09, 'sawtooth', 0.009 * v, i * 0.07, A);       // Schlagschrauber
    } else if (kind === 'ufer') {
      if (r < 0.5) for (let i = 0; i < 3; i++) this._noise(0.7, 0.025 * v, 500 + i * 120, i * 0.55, A, 'bandpass');  // Plätschern
      else if (!night) for (let i = 0; i < 3; i++) { this._tone(1500 - i * 130, 0.16, 'triangle', 0.012 * v, i * 0.2, A); this._tone(1150 - i * 90, 0.1, 'triangle', 0.01 * v, i * 0.2 + 0.1, A); }  // Möwe
      else for (let i = 0; i < 4; i++) this._tone(240, 0.05, 'square', 0.006 * v, i * 0.12, A);                 // Frosch
    } else if (kind === 'platte') {
      if (night) { this._tone(2900, 0.05, 'sine', 0.004 * v, 0, A); return; }
      if (r < 0.5) for (let i = 0; i < 7; i++) this._tone(i % 2 ? 900 : 1150, 0.03, 'triangle', 0.02 * v, i * (0.34 - i * 0.02), A);   // Tischtennis
      else for (let i = 0; i < 3; i++) this._tone(620 + Math.random() * 500, 0.12, 'triangle', 0.009 * v, i * 0.16, A);               // Kinder rufen
    } else if (kind === 'spaeti') {
      if (r < 0.5) { this._tone(2300, 0.12, 'sine', 0.014 * v, 0, A); this._tone(3100, 0.1, 'sine', 0.01 * v, 0.02, A); }              // Flaschen
      else { this._tone(1320, 0.18, 'sine', 0.014 * v, 0, A); this._tone(1050, 0.25, 'sine', 0.012 * v, 0.16, A); }                    // Ladenglocke
    } else if (kind === 'markt') {
      for (let i = 0; i < 4; i++) this._tone(210 + Math.random() * 190, 0.13, 'sawtooth', 0.008 * v, i * 0.15 + Math.random() * 0.05, A);  // Rufen
      if (r < 0.4) this._noise(0.12, 0.02 * v, 3000, 0.7, A, 'bandpass');
    } else if (!night) for (let i = 0; i < 4; i++) this._tone(2600 + Math.random() * 1200, 0.06, 'sine', 0.009 * v, i * 0.1, A);          // Spatzen
  }

  // Ein Takt Festmusik von weitem; gibt seine Länge in Sekunden zurück
  feastBar(style, near) {
    const st = RADIO.find((x) => x && x.style === style) || RADIO[3], s16 = 60 / st.bpm / 4;
    if (!this.ctx) return 2;
    this._bar = ((this._bar || 0) + 1) % st.prog.length;
    const c = st.prog[this._bar], v = near * near;
    for (let i = 0; i < 4; i++) {
      this._tone(NOTE(c[0] - 12), s16 * 2.5, 'triangle', 0.05 * v, i * s16 * 4, 'ambient');
      c.forEach((n) => this._tone(NOTE(n + 12), s16 * 2, 'triangle', 0.012 * v, (i * 4 + 2) * s16, 'ambient'));
      this._tone(NOTE(c[(i * 2 + this._bar) % 3] + 24), s16 * 3, 'triangle', 0.018 * v, i * s16 * 4, 'ambient');
    }
    return s16 * 16;
  }

  // Durchsage: Erkennungston, dann eine Stimme ohne Worte (Silben aus Formanten). Die Musik tritt so lange zurück.
  // Gibt die Dauer in Sekunden zurück; den Text zeigt die Oberfläche.
  announce(text, kind) {
    const ctx = this.ctx, secs = Math.min(9, 1.6 + text.length * 0.052);
    if (!ctx) return secs;
    this.talkUntil = ctx.currentTime + secs;
    const jingle = { news: [523, 659, 784], traffic: [784, 784, 1047], ad: [659, 880, 659], market: [440, 554, 659], weather: [587, 494, 587], filler: [494, 587, 740] }[kind] || [523, 659, 784];
    jingle.forEach((f, i) => this._tone(f, 0.16, 'triangle', 0.035, i * 0.13, 'music'));
    const base = kind === 'ad' ? 185 : kind === 'traffic' ? 150 : 120;
    let at = 0.62;
    const words = text.split(' ');
    for (const w of words) {
      const syl = Math.max(1, Math.round(w.length / 3.4));
      for (let i = 0; i < syl && at < secs - 0.3; i++) {
        const h = (w.charCodeAt(i % w.length) * 7 + i * 13) % 10, now = ctx.currentTime + at, len = 0.09 + (h % 4) * 0.015;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(base * (1 + h * 0.022), now);
        o.frequency.linearRampToValueAtTime(base * (/[.!?]$/.test(w) ? 0.82 : 1), now + len);
        g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.07, now + 0.02); g.gain.linearRampToValueAtTime(0.0001, now + len);
        [420 + h * 38, 1100 + ((h * 3) % 10) * 110].forEach((f) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 6; o.connect(b); b.connect(g); });
        g.connect(this.bus.music);
        o.start(now); o.stop(now + len + 0.02);
        at += len + 0.018;
      }
      at += /[.!?,:]$/.test(w) ? 0.2 : 0.035;
    }
    return secs;
  }

  // Wetter: Regen als helles Rauschen, Wind als schwankendes Heulen; drinnen und im Auto dumpf und leiser
  setWeather(w, inside) {
    const rain = w ? w.rain : 0, wind = w ? Math.max(0, w.wind - 0.3) / 0.7 : 0;
    if (!this.weather) {
      if (rain < 0.02 && wind < 0.02) return;
      const ctx = this.ambient && this.ctx;
      if (!ctx) return;
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuf(4);
      src.loop = true;
      const mute = ctx.createBiquadFilter(); mute.type = 'lowpass'; mute.frequency.value = 9000;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = 2.4;
      const gr = ctx.createGain(), gw = ctx.createGain();
      gr.gain.value = 0; gw.gain.value = 0;
      src.connect(hp); hp.connect(gr); gr.connect(mute);
      src.connect(bp); bp.connect(gw); gw.connect(mute);
      mute.connect(this.bus.ambient);
      src.start();
      this.weather = { src, mute, bp, gr, gw };
    }
    const n = this.weather, t = this.ctx.currentTime;
    const gust = 0.6 + 0.3 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 1.9);
    n.mute.frequency.setTargetAtTime(inside ? 1000 : 9000, t, 0.15);
    n.gr.gain.setTargetAtTime(rain * rain * (inside ? 0.2 : 0.13), t, 0.3);
    n.gw.gain.setTargetAtTime(wind * gust * (inside ? 0.1 : 0.22), t, 0.4);
    n.bp.frequency.setTargetAtTime(260 + 260 * gust, t, 0.5);
  }

  // Donner kommt je nach Entfernung später, leiser und dumpfer
  thunder(dist, inside) {
    const near = Math.max(0.15, 1 - dist / 1000) * (inside ? 0.5 : 1), delay = dist / 340;
    if (dist < 350 && !inside) this._noise(0.25, 0.3 * near, 2600, delay, 'ambient');
    for (let i = 0; i < 4; i++) this._noise(0.95, (0.5 - i * 0.08) * near, inside ? 110 : 190 - i * 25, delay + i * (0.22 + Math.random() * 0.25), 'ambient');
  }

  // Musik: ruhiger, düsterer Beat mit Bass und Flächen; Intensität steigt mit der Fahndung
  startMusic() {
    const ctx = this._ensureCtx();
    if (!ctx || this.music) return;
    this.music = { step: 0, next: ctx.currentTime + 0.1, intensity: 0 };
    const tick = () => {
      if (!this.music) return;
      const m = this.music;
      let st = this.special || (this.station ? RADIO[this.station] : null);   // special: eigene Musik eines Geheimnisses
      if (st && st.style === 'tape') st = { ...TAPES[this.tapes[this.tapeAt % this.tapes.length] ?? 0], style: 'tape' };
      const s16 = 60 / (st ? st.bpm : 84 + m.intensity * 18) / 4;
      while (m.next < ctx.currentTime + 0.25) {
        if (!st) this._musicStep(m.step, m.next, s16, m.intensity);
        else if (st.style !== 'off') { this.duck = m.next < (this.talkUntil || 0) ? 0.22 : 1; this._radioStep(st, m.step, m.next, s16); this.duck = 1; }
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

  // Radio im Fahrzeug: 0 = Spielmusik (zu Fuß), sonst Sender aus RADIO
  setStation(i) {
    if (i === TAPE_STATION && !this.tapes.length) i = 1;
    this.station = i;
    if (i && this.ctx) this._noise(0.25, 0.03, 3000, 0, 'music', 'bandpass'); // Rauschen beim Umschalten
  }

  _radioStep(st, step, at, s16) {
    const delay = Math.max(0, at - this.ctx.currentTime);
    const s = step % 16;
    const bar = Math.floor(step / 16) % st.prog.length;
    const chord = st.prog[bar];
    const M = 'music';
    if (st.style === 'tape') {
      const sw = st.swing && s % 4 === 2 ? s16 * st.swing : 0, on = (row) => (row[s] === 'x' ? 1 : row[s] === 'o' ? 0.45 : 0);
      const kick = on(st.kick), snare = on(st.snare), hat = on(st.hat), b = st.bass[s], l = st.lead[s];
      const note = (d) => (d === '3' ? chord[0] + 12 : chord[Number(d)]);
      if (kick) { this._tone(54, 0.2, 'sine', 0.1 * kick, delay, M); this._tone(108, 0.035, 'sine', 0.045 * kick, delay, M); }
      if (snare) this._noise(0.1, 0.045 * snare, 2100, delay + sw, M, 'bandpass');
      if (hat) this._noise(0.03, 0.02 * hat, 8200, delay + sw, M, 'highpass');
      if (b !== '.') this._tone(NOTE(note(b) - 12), s16 * 2.2, 'triangle', 0.075, delay, M);
      if (s === 0) chord.forEach((n) => this._tone(NOTE(n + 12), s16 * 13, 'sine', 0.011, delay, M));
      // die Melodie setzt jeden vierten Takt aus, damit sie nicht leiert
      if (l !== '.' && bar !== 3) this._tone(NOTE(note(l) + 24), s16 * 1.9, st.wave, st.wave === 'sine' ? 0.03 : st.wave === 'triangle' ? 0.026 : 0.012, delay + sw, M);
      if (s === 0) this._noise(0.4, 0.004, 5200, delay, M, 'highpass');   // Bandrauschen
    } else if (st.style === 'techno') {
      if (s % 4 === 0) { this._tone(50, 0.16, 'sine', 0.11, delay, M); this._tone(100, 0.03, 'sine', 0.05, delay, M); }
      if (s % 4 === 2) this._noise(0.05, 0.03, 9000, delay, M, 'highpass');
      if (s === 4 || s === 12) this._noise(0.1, 0.035, 1800, delay, M, 'bandpass');
      const acid = [0, 0, 12, 0, 3, 0, 7, 10][s % 8];
      this._tone(NOTE(chord[0] - 12 + acid), s16 * 0.8, 'sawtooth', 0.025, delay, M);
      if (s === 0 && bar % 2 === 0) chord.forEach((n) => this._tone(NOTE(n + 12), s16 * 6, 'square', 0.006, delay, M));
    } else if (st.style === 'swing') {
      // swingender Walking Bass, Besen, Akkorde auf 2 und 4
      const sw = s % 2 === 1 ? s16 * 0.35 : 0;
      if (s % 4 === 0) this._tone(NOTE(chord[(s >> 2) % 3] - 12), s16 * 3, 'triangle', 0.08, delay, M);
      if (s % 2 === 0 || Math.random() < 0.3) this._noise(0.06, 0.012, 6000, delay + sw, M, 'highpass');
      if (s === 4 || s === 12) chord.forEach((n) => this._tone(NOTE(n + 12), s16 * 1.5, 'triangle', 0.016, delay, M));
      if (Math.random() < 0.18) this._tone(NOTE(chord[Math.floor(Math.random() * 3)] + 24), s16 * 1.2, 'sine', 0.02, delay + sw, M);
    } else if (st.style === 'schlager') {
      // Umpa-Rhythmus und eine einfache Melodie
      if (s % 8 === 0) this._tone(NOTE(chord[0] - 12), s16 * 2, 'triangle', 0.09, delay, M);
      if (s % 8 === 4) chord.forEach((n) => this._tone(NOTE(n), s16 * 2, 'square', 0.01, delay, M));
      if (s % 4 === 0) this._noise(0.05, 0.02, 3000, delay, M, 'bandpass');
      const mel = [0, 2, 1, 2, 0, 1, 2, 1][(step >> 1) % 8];
      if (s % 2 === 0) this._tone(NOTE(chord[mel] + 12), s16 * 1.6, 'square', 0.014, delay, M);
    } else if (st.style === 'scanner') {
      // Funkverkehr: Rauschfetzen und Piepser
      if (s === 0 && Math.random() < 0.5) this._noise(0.4 + Math.random(), 0.02, 1600, delay, M, 'bandpass');
      if (s === 8 && Math.random() < 0.3) { this._tone(1400, 0.05, 'sine', 0.02, delay, M); this._tone(1400, 0.05, 'sine', 0.02, delay + 0.08, M); }
    } else {
      // Kiez-Beat (wie die Spielmusik, etwas lebhafter)
      this._musicStep(step, at, s16, 0.5);
    }
  }

  stopLoops() {
    if (this.weather) { try { this.weather.src.stop(); } catch { /* schon gestoppt */ } this.weather = null; }
    if (this.music) { clearTimeout(this.music.timer); this.music = null; }
    if (this.ambient) { try { this.ambient.src.stop(); } catch { /* schon gestoppt */ } this.ambient = null; }
    if (this.engine) { try { this.engine.o1.stop(); this.engine.o2.stop(); } catch { /* */ } this.engine = null; }
    if (this.siren) { try { this.siren.o.stop(); this.siren.lfo.stop(); } catch { /* */ } this.siren = null; }
  }
}

// Ausgedachte Sender (keine echten Namen)
export const RADIO = [
  null,
  { name: 'Kiez Beats 88,4', bpm: 92, style: 'beats', prog: [[45, 48, 52], [41, 45, 48], [43, 47, 50], [40, 43, 47]] },
  { name: 'Tunnel 101 – Techno', bpm: 128, style: 'techno', prog: [[45, 48, 52], [45, 48, 52], [41, 45, 48], [43, 47, 50]] },
  { name: 'Spree Swing', bpm: 116, style: 'swing', prog: [[50, 53, 57], [43, 47, 50], [48, 52, 55], [45, 48, 52]] },
  { name: 'Schlagerwelle Ost', bpm: 124, style: 'schlager', prog: [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]] },
  { name: t('Funkscanner'), bpm: 90, style: 'scanner', prog: [[45, 48, 52]] },
  { name: t('Radio aus'), bpm: 90, style: 'off', prog: [[45, 48, 52]] },
  { name: t('Mixtape'), bpm: 90, style: 'tape', prog: [[45, 48, 52]] }   // nur mit gefundenen Bändern
];

export const TAPE_STATION = RADIO.length - 1;

export const sfx = new PixelSound();
