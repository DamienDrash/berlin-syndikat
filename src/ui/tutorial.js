// Einführung für die ersten Minuten: kurze Schritte, die sich selbst abhaken,
// sobald die Spielerin/der Spieler das Gezeigte getan hat. Jederzeit abschaltbar.
import { settings, keyLabel } from '../engine/settings.js';
import { sfx } from '../engine/sound.js';
import { portraitFor } from './portrait.js';

const k = (action) => keyLabel((settings.values.keys[action] || [])[0]);

export const STEPS = [
  {
    id: 'move',
    text: () => `Lauf los: <strong>${k('up')} ${k('left')} ${k('down')} ${k('right')}</strong> bewegt dich, <strong>${k('sprint')}</strong> sprintet. Mausrad zoomt.`,
    done: (c) => c.moved > 25
  },
  {
    id: 'offers',
    text: () => `Rechts auf dem Zettel stehen Aufträge. Klick drauf oder öffne die <strong>Akte (${k('journal')})</strong> und starte einen mit <strong>LOS</strong>.`,
    done: (c) => Boolean(c.engine.activeJob) || c.s.stats.missions > 0
  },
  {
    id: 'mission',
    text: () => 'Folge dem <strong>gelben Marker</strong>; der Zettel rechts sagt dir, was zu tun ist. Linksklick oder <strong>' + k('attack') + '</strong> greift an, <strong>' + k('reload') + '</strong> lädt nach.',
    done: (c) => c.s.stats.missions > 0
  },
  {
    id: 'car',
    text: () => `Geh zu einem Auto und halte dich daneben: <strong>${k('vehicle')}</strong> knackt es. Je besser dein Knacken, desto schneller und leiser.`,
    done: (c) => c.s.stats.cars > 0 || c.world.player.inVehicle
  },
  {
    id: 'npc',
    text: () => `Leute mit gelbem <strong>!</strong> haben Arbeit. Geh hin und drück <strong>${k('interact')}</strong>. Geklaute Wagen verkaufst du beim Hehler (gelbes Quadrat).`,
    done: (c) => Object.keys(c.s.contacts).length > c.startContacts || c.s.stats.missions > 1
  },
  {
    id: 'crew',
    text: () => `Mit Geld und Respekt holst du dir Leute: <strong>Akte (${k('journal')}) → Crew</strong> → anwerben oder Söldner bezahlen.`,
    done: (c) => c.s.crew.length > 1
  },
  {
    id: 'task',
    text: () => 'Gib deinen Leuten eine <strong>Aufgabe</strong> (Dealen, Schutzgeld …). Das Geld fließt stündlich in die Kasse – Löhne werden um Mitternacht fällig.',
    done: (c) => c.s.crew.some((m) => m.status === 'aufgabe' || m.status === 'wache')
  },
  {
    id: 'end',
    text: () => `Das Wichtigste sitzt. Ziel: <strong>Großfamilie</strong> werden. <strong>${k('mode')}</strong> zeigt den Stadtplan, <strong>${k('journal')}</strong> die Akte, <strong>${k('pause')}</strong> das Menü. Zahl pünktlich – und pass auf die Polizei auf.`,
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
      this.elStep.textContent = `TIPP ${st.step + 1}/${STEPS.length}`;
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
