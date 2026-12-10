// Einführung für die ersten Minuten: kurze Schritte, die sich selbst abhaken,
// sobald die Spielerin/der Spieler das Gezeigte getan hat. Jederzeit abschaltbar.
import { settings, keyLabel } from '../engine/settings.js';
import { sfx } from '../engine/sound.js';
import { portraitFor } from './portrait.js';
import { t } from '../i18n/index.js';

const k = (action) => keyLabel((settings.values.keys[action] || [])[0]);

export const STEPS = [
  {
    id: 'move',
    text: () => t('Lauf los: <strong>{up} {left} {down} {right}</strong> bewegt dich, <strong>{sprint}</strong> sprintet. Mausrad zoomt.', { up: k('up'), left: k('left'), down: k('down'), right: k('right'), sprint: k('sprint') }),
    done: (c) => c.moved > 25
  },
  {
    id: 'offers',
    text: () => t('Rechts auf dem Zettel stehen Aufträge. Klick drauf oder öffne die <strong>Akte ({journal})</strong> und starte einen mit <strong>LOS</strong>.', { journal: k('journal') }),
    done: (c) => Boolean(c.engine.activeJob) || c.s.stats.missions > 0
  },
  {
    id: 'mission',
    text: () => t('Folge dem <strong>gelben Marker</strong>; der Zettel rechts sagt dir, was zu tun ist. Linksklick oder <strong>{attack}</strong> greift an, <strong>{reload}</strong> lädt nach.', { attack: k('attack'), reload: k('reload') }),
    done: (c) => c.s.stats.missions > 0
  },
  {
    id: 'car',
    text: () => t('Geh zu einem Auto und halte dich daneben: <strong>{vehicle}</strong> knackt es. Je besser dein Knacken, desto schneller und leiser.', { vehicle: k('vehicle') }),
    done: (c) => c.s.stats.cars > 0 || c.world.player.inVehicle
  },
  {
    id: 'npc',
    text: () => t('Leute mit gelbem <strong>!</strong> haben Arbeit. Geh hin und drück <strong>{interact}</strong>. Geklaute Wagen verkaufst du beim Hehler (gelbes Quadrat).', { interact: k('interact') }),
    done: (c) => Object.keys(c.s.contacts).length > c.startContacts || c.s.stats.missions > 1
  },
  {
    id: 'crew',
    text: () => t('Mit Geld und Respekt holst du dir Leute: <strong>Akte ({journal}) → Crew</strong> → anwerben oder Söldner bezahlen.', { journal: k('journal') }),
    done: (c) => c.s.crew.length > 1
  },
  {
    id: 'task',
    text: () => t('Gib deinen Leuten eine <strong>Aufgabe</strong> (Dealen, Schutzgeld …). Das Geld fließt stündlich in die Kasse – Löhne werden um Mitternacht fällig.'),
    done: (c) => c.s.crew.some((m) => m.status === 'aufgabe' || m.status === 'wache')
  },
  {
    id: 'end',
    text: () => t('Das Wichtigste sitzt. Ziel: <strong>Großfamilie</strong> werden. <strong>{mode}</strong> zeigt den Stadtplan, <strong>{journal}</strong> die Akte, <strong>{pause}</strong> das Menü. Zahl pünktlich – und pass auf die Polizei auf.', { mode: k('mode'), journal: k('journal'), pause: k('pause') }),
    done: (c) => c.t > 14
  }
];

export class Tutorial {
  constructor({ engine, world }) {
    this.engine = engine;
    this.world = world;
    this.el = document.getElementById('tutorial-card');
    this.elStep = document.getElementById('tutorial-step');
    this.elText = document.getElementById('tutorial-text');
    document.getElementById('tutorial-skip').addEventListener('click', () => this.skip());
    const face = document.getElementById('tutorial-portrait');
    if (face) face.src = portraitFor('Kalle', { hairStyle: 'glatze', beard: true, shirt: '#2f3a4f' });
    this.reset();
  }

  reset() {
    this.moved = 0;
    this.last = null;
    this.t = 0;
    this.check = 0;
    this.renderedStep = -1;
    this.startContacts = Object.keys(this.engine.state.contacts || {}).length;
  }

  get state() { return this.engine.state.tutorial || (this.engine.state.tutorial = { step: 0, done: false, skipped: false }); }

  skip() {
    sfx.click();
    this.state.skipped = true;
    this.state.done = true;
    this.el.classList.add('hidden');
  }

  update(dt, active) {
    const st = this.state;
    // Wer schon aufgestiegen ist, braucht keine Einführung mehr
    if (!st.done && (this.engine.state.tier >= 3 || this.engine.state.day > 10)) st.done = true;
    const show = active && settings.values.hints && !st.done;
    this.el.classList.toggle('hidden', !show);
    if (!show) return;
    const p = this.world.player.pos;
    if (this.last) this.moved += Math.hypot(p.x - this.last.x, p.z - this.last.z);
    this.last = { x: p.x, z: p.z };
    this.t += dt;
    this.check -= dt;
    if (this.check > 0) return;
    this.check = 0.4;
    const step = STEPS[st.step];
    if (!step) { st.done = true; return; }
    if (this.renderedStep !== st.step) {
      this.renderedStep = st.step;
      this.elStep.textContent = t('TIPP {n}/{total}', { n: st.step + 1, total: STEPS.length });
      this.elText.innerHTML = step.text();
      this.el.classList.remove('tutorial-done');
    }
    const ctx = { engine: this.engine, world: this.world, s: this.engine.state, moved: this.moved, t: this.t, startContacts: this.startContacts };
    if (step.done(ctx)) {
      st.step += 1;
      this.t = 0;
      sfx.unlock();
      void this.el.offsetWidth;
      this.el.classList.add('tutorial-done');
      if (st.step >= STEPS.length) st.done = true;
    }
  }
}
