import { sfx } from '../sound.js';

// Töne der Geheimnisse, alle im Programm erzeugt. Jeder hat im Spiel eine sichtbare Entsprechung.
const n = (m) => 440 * Math.pow(2, (m - 69) / 12);
const tone = (...a) => sfx._tone(...a), noise = (...a) => sfx._noise(...a);

const WALTZ = [72, 76, 79, 76, 79, 84, 74, 77, 81, 77, 74, 71, 72, 76, 79, 84, 83, 79, 77, 74, 71, 72, 67, 60];
export const tones = {
  // Drehorgel: ein Schritt je Aufruf, vol nach Entfernung
  organ(step, vol) {
    const m = WALTZ[step % WALTZ.length];
    tone(n(m), 0.24, 'square', 0.02 * vol); tone(n(m + 12), 0.2, 'triangle', 0.02 * vol, 0.01);
    if (step % 3 === 0) tone(n([48, 53, 55, 48][Math.floor(step / 6) % 4]), 0.3, 'triangle', 0.05 * vol); else tone(n(64), 0.08, 'square', 0.008 * vol);
  },
  number(v) { noise(1.0, 0.03, 1500, 0, 'sfx', 'bandpass'); for (let i = 0; i < Math.floor(v / 10); i++) tone(620, 0.14, 'sine', 0.05, i * 0.2); for (let i = 0; i < v % 10; i++) tone(880, 0.07, 'sine', 0.045, 0.45 + i * 0.1); },
  gong() { [67, 64, 60].forEach((m, i) => { tone(n(m), 1.1, 'sine', 0.07, i * 0.45); tone(n(m + 12), 0.6, 'sine', 0.02, i * 0.45); }); },
  rails(vol) { noise(0.5, 0.12 * vol, 160); tone(58, 0.12, 'triangle', 0.09 * vol); tone(52, 0.12, 'triangle', 0.09 * vol, 0.16); },
  brake() { noise(1.0, 0.04, 5200, 0, 'sfx', 'bandpass'); tone(2100, 1.2, 'sine', 0.012); },
  grunt() { tone(95, 0.12, 'sawtooth', 0.07); tone(72, 0.16, 'sawtooth', 0.07, 0.12); noise(0.12, 0.05, 500, 0.05); },
  purr() { for (let i = 0; i < 14; i++) { noise(0.05, 0.05, 190, i * 0.075); tone(48, 0.05, 'triangle', 0.05, i * 0.075); } },
  meow() { tone(620, 0.12, 'triangle', 0.04); tone(760, 0.16, 'triangle', 0.04, 0.1); tone(540, 0.2, 'triangle', 0.035, 0.24); },
  propeller(vol) { tone(74, 0.3, 'sawtooth', 0.05 * vol); tone(78, 0.3, 'sawtooth', 0.04 * vol); },
  thump() { tone(60, 0.25, 'sine', 0.14); noise(0.2, 0.12, 300); },
  splat() { noise(0.12, 0.14, 700); tone(180, 0.06, 'sine', 0.06); },
  throw_() { noise(0.12, 0.03, 2600, 0, 'sfx', 'bandpass'); },
  knock() { [0, 0.42, 0.84].forEach((d) => { tone(130, 0.07, 'triangle', 0.16, d); noise(0.05, 0.12, 420, d); }); },
  deep() { tone(41, 2.6, 'sine', 0.12); tone(43, 2.6, 'sine', 0.1, 0.3); noise(1.0, 0.06, 420, 0.4); noise(1.0, 0.05, 420, 1.2); },
  click() { tone(1800, 0.03, 'square', 0.05); },
  tap(step) { const m = [72, 74, 76, 79, 76, 74, 72, 67][step % 8]; tone(n(m), 0.16, 'triangle', 0.05); noise(0.03, 0.05, 3200, step % 2 ? 0.1 : 0); },
  tube() { noise(0.7, 0.1, 900, 0, 'sfx', 'bandpass'); tone(110, 0.1, 'sine', 0.12, 0.6); },
  shine() { [84, 88, 91, 96].forEach((m, i) => tone(n(m), 0.5, 'sine', 0.03, i * 0.09)); },
  eat() { [0, 0.18, 0.36].forEach((d) => noise(0.08, 0.1, 2400, d)); }
};

// Verfolgung: eigene Musik statt Spielmusik
export const CHASE = { name: 'Schweinsgalopp', bpm: 172, style: 'schlager', prog: [[48, 52, 55], [48, 52, 55], [43, 47, 50], [48, 52, 55]] };
export const SILENCE = { name: '', bpm: 90, style: 'off', prog: [[45, 48, 52]] };
