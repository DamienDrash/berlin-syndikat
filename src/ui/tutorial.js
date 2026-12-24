// Einführung während Hassans erstem Kapitel und kurz danach: Jeder Tipp erscheint erst in dem
// Moment, in dem man ihn braucht, passend zu Tastatur, Gamepad oder Touch. Abschaltbar in den Einstellungen.
import { settings } from '../engine/settings.js';
import { glyph as k, input } from '../engine/inputGlyphs.js';
import { sfx } from '../engine/sound.js';
import { CAST } from '../data/story/cast.js';
import { portraitFor, faceOf } from './portrait.js';
import { t } from '../i18n/index.js';

const touch = () => input.mode === 'touch';
const pad = () => input.mode === 'pad';

// when: Situation passt · done: verstanden · keep: bleibt auch im Gespräch stehen
export const TIPS = [
  {
    id: 'move',
    when: (c) => !c.inVehicle,
    text: () => (touch() ? t('Der Kreis links bewegt dich.')
      : pad() ? t('Der linke Stick bewegt dich.')
        : t('<strong>{up} {left} {down} {right}</strong> bewegt dich. Mit der Maus: <strong>Rechtsklick</strong> auf den Boden.', { up: k('up'), left: k('left'), down: k('down'), right: k('right') })),
    done: (c) => c.walked > 9
  },
  {
    id: 'ring',
    when: (c) => c.type === 'talk' && c.at && !c.inVehicle,
    text: () => t('Geh in den <strong>gelben Ring</strong>. Wer dort steht, redet dann mit dir.'),
    done: (c) => c.talking
  },
  {
    id: 'answer', keep: true,
    when: (c) => c.asking,
    text: () => (touch() ? t('Tipp die Antwort an, die zu dir passt.')
      : pad() ? t('Das Steuerkreuz wählt eine Antwort, <strong>{interact}</strong> bestätigt sie.', { interact: k('interact') })
        : t('Die <strong>Zahlentasten</strong> oder ein Klick wählen eine Antwort.')),
    done: (c) => c.shown > 0.5 && !c.asking
  },
  {
    id: 'sprint',
    when: (c) => c.type === 'talk' && !c.inVehicle && c.dist > 90,
    text: () => t('Weiter Weg: <strong>{sprint}</strong> gedrückt halten, dann rennst du. Die Minikarte zeigt das Ziel.', { sprint: k('sprint') }),
    done: (c) => c.ran > 25
  },
  {
    id: 'enter',
    when: (c) => c.waitingRide,
    text: () => t('Der Ring zeigt jetzt auf den Wagen. Geh hin, <strong>{vehicle}</strong> steigt ein.', { vehicle: k('vehicle') }),
    done: (c) => c.inVehicle
  },
  {
    id: 'drive',
    when: (c) => c.inVehicle,
    text: () => (touch() ? t('<strong>Gas</strong> und <strong>Bremse</strong> liegen rechts, gelenkt wird mit dem Kreis links.')
      : pad() ? t('Der linke Stick lenkt und gibt Gas, <strong>{handbrake}</strong> zieht die Handbremse.', { handbrake: k('handbrake') })
        : t('<strong>{up}</strong> gibt Gas, <strong>{down}</strong> bremst, <strong>{left} {right}</strong> lenkt.', { up: k('up'), down: k('down'), left: k('left'), right: k('right') })),
    done: (c) => c.driven > 90
  },
  {
    id: 'exit',
    when: (c) => c.inVehicle && c.type === 'talk' && c.dist < 16,
    text: () => t('Halt an und steig mit <strong>{vehicle}</strong> aus.', { vehicle: k('vehicle') }),
    done: (c) => !c.inVehicle
  },
  {
    id: 'wanted',
    when: (c) => c.type === 'evade' || c.s.wanted >= 1,
    text: () => t('Die <strong>Sterne</strong> oben zeigen: Du wirst gesucht. Verschwinde aus der Sicht der Streifen, dann verblassen sie.'),
    done: (c) => c.shown > 2 && c.s.wanted < 0.5
  },
  {
    id: 'fight',
    when: (c) => c.enemies > 0,
    text: () => t('<strong>{attack}</strong> greift an, <strong>{reload}</strong> lädt nach.', { attack: k('attack'), reload: k('reload') }),
    done: (c) => c.shown > 8
  },
  {
    id: 'stories',
    when: (c) => !c.type && c.s.story.arcs.hassan?.ch > 0,
    text: () => (touch() ? t('Was als Nächstes ansteht, sagt dir die <strong>Akte</strong> unter „Geschichten“.')
      : t('Was als Nächstes ansteht, sagt dir die <strong>Akte ({journal})</strong> unter „Geschichten“.', { journal: k('journal') })),
    done: (c) => c.journal || c.shown > 20
  },
  {
    id: 'jobs',
    when: (c) => !c.type && c.s.story.arcs.hassan?.ch > 0,
    text: () => t('Geld bringen <strong>Aufträge</strong>: über die Akte oder von Leuten mit gelbem <strong>!</strong>, die du mit <strong>{interact}</strong> ansprichst.', { interact: k('interact') }),
    done: (c) => c.job || c.shown > 20
  },
  {
    id: 'crew',
    when: (c) => !c.type && c.s.crew.length < 2 && c.s.stats.missions > 2 && c.s.dirtyCash > 1500,
    text: () => t('Allein bleibst du klein. In der Akte unter <strong>Crew</strong> wirbst du Leute an.'),
    done: (c) => c.s.crew.length > 1 || c.shown > 20
  },
  {
    id: 'task',
    when: (c) => !c.type && c.s.crew.length > 1 && !c.s.crew.some((m) => m.status === 'aufgabe' || m.status === 'wache'),
    text: () => t('Gib deinen Leuten eine <strong>Aufgabe</strong>. Löhne werden alle 48 Spielminuten fällig, auch fürs Rumsitzen.'),
    done: (c) => c.s.crew.some((m) => m.status === 'aufgabe' || m.status === 'wache') || c.shown > 25
  },
  {
    id: 'city',
    when: (c) => !c.type && c.s.stats.missions > 4,
    text: () => (touch() ? t('Unter <strong>Stadt</strong> siehst du alle 36 Kieze. Wer genug davon hält, regiert Berlin.')
      : t('<strong>{mode}</strong> zeigt alle 36 Kieze. Wer genug davon hält, regiert Berlin.', { mode: k('mode') })),
    done: (c) => c.city || c.shown > 15
  }
];

export class Tutorial {
  constructor({ engine, world, story = () => null }) {
    this.engine = engine;
    this.world = world;
    this.story = story;
    this.el = document.getElementById('tutorial-card');
    this.elStep = document.getElementById('tutorial-step');
    this.elText = document.getElementById('tutorial-text');
    document.getElementById('tutorial-skip').addEventListener('click', () => this.skip());
    const face = document.getElementById('tutorial-portrait');
    if (face) face.src = portraitFor('Hassan', faceOf(CAST.hassan));
    input.listeners.add(() => { this.rendered = null; });
    this.reset();
  }

  reset() {
    this.walked = this.ran = this.driven = 0;
    this.last = null;
    this.tip = null;
    this.rendered = null;
    this.shown = 0;
  }

  get state() {
    const s = this.engine.state;
    if (!s.tutorial) s.tutorial = { seen: {}, done: false };
    if (!s.tutorial.seen) s.tutorial.seen = {};
    return s.tutorial;
  }

  skip() {
    sfx.click();
    this.state.done = true;
    this.el.classList.add('hidden');
  }

  _context() {
    const w = this.world, s = this.engine.state, a = w.missions.active, d = this.story()?.dialog;
    return {
      s, walked: this.walked, ran: this.ran, driven: this.driven, shown: this.shown,
      type: a ? a.step.type : null, at: a ? a.step.at : null, dist: a && a.target ? a.dist : 0, job: Boolean(a && !a.job.story),
      waitingRide: Boolean(a && w.missions._waitingRide(a.step)), enemies: w.missions.enemies.filter((e) => e.hp > 0 && !e.dummy).length,
      inVehicle: Boolean(w.player.inVehicle), talking: Boolean(d && d.open), asking: Boolean(d && d.open && d.talk.cur?.ask),
      journal: Boolean(this.journalOpen && this.journalOpen()), city: w.mode === 'city'
    };
  }

  _track() {
    const p = this.world.player, last = this.last;
    this.last = { x: p.pos.x, z: p.pos.z };
    if (!last) return;
    const d = Math.hypot(p.pos.x - last.x, p.pos.z - last.z);
    if (d > 6) return;   // Ortssprung
    if (p.inVehicle) this.driven += d;
    else { this.walked += d; if (p.sprinting) this.ran += d; }
  }

  update(dt, active) {
    const st = this.state;
    // Wer schon aufgestiegen ist, braucht keine Einführung mehr
    if (!st.done && (this.engine.state.tier >= 3 || this.engine.state.day > 10)) st.done = true;
    if (!active || !settings.values.hints || st.done) { this.el.classList.add('hidden'); return; }
    this._track();
    const c = this._context();
    if (this.tip && this.tip.done(c)) {
      st.seen[this.tip.id] = true;
      this.tip = null;
      if (TIPS.every((x) => st.seen[x.id])) st.done = true;
    }
    if (this.tip && !this.tip.when(c) && this.shown > 1) this.tip = null;
    if (!this.tip) {
      this.tip = TIPS.find((x) => !st.seen[x.id] && x.when(c)) || null;
      this.shown = 0;
    }
    const tip = this.tip && (!c.talking || this.tip.keep) && !c.journal ? this.tip : null;
    this.el.classList.toggle('hidden', !tip);
    this.el.classList.toggle('top', Boolean(tip && c.talking));
    if (!tip) return;
    this.shown += dt;
    if (this.rendered !== tip.id) {
      this.rendered = tip.id;
      this.elStep.textContent = t('TIPP');
      this.elText.innerHTML = tip.text();
      sfx.unlock();
    }
  }
}
