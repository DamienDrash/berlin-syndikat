import { tx } from '../data/story/dsl.js';
import { PERKS } from '../data/story/perks.js';
import { weatherAt } from './weather.js';
import { minuteOfDay } from './gameClock.js';
import { KIEZE } from '../data/gameCatalog.js';
import { geoToWorld } from '../data/berlinMapGeo.js';

// ---------------------------------------------------------------------------
// Geschichten: Freischaltung, Abschnitte, Bedingungen, Wirkungen und Entscheidungen.
// Die Texte (src/data/story) werden nach dem Start nachgeladen und mit attach() übergeben;
// bis dahin verhält sich das Spiel, als gäbe es keine Geschichten.
// ---------------------------------------------------------------------------

export const freshStory = () => ({ arcs: {}, flags: {}, choices: [], perks: [], news: [], tracked: null });

const inHours = ([a, b], h) => (a <= b ? h >= a && h < b : h >= a || h < b);
const NEEDS = ['hours', 'weather', 'since'];
const WAIT_DAYS = 40;              // so weit wird nach passendem Wetter gesucht

export class StoryBook {
  constructor(engine) {
    this.engine = engine;
    this.arcs = [];
    this.places = {};
    this.running = null;           // { arc, ch }
  }

  attach({ ARCS, PLACES }) {
    this.arcs = ARCS;
    this.places = Object.fromEntries(Object.entries(PLACES).map(([id, p]) => [id, { id, ...p, ...geoToWorld(p.lat, p.lon) }]));
  }

  get s() {
    const st = this.engine.state;
    return st.story || (st.story = freshStory());
  }

  arc(id) { return this.arcs.find((a) => a.id === id); }
  place(id) {
    const p = this.places[id];
    if (!p) return null;
    if (!p.home || !this.away()) return p;
    const id0 = this.engine.state.homeKiezId, h = this.engine.kiezPos(id0), kiez = KIEZE.find((k) => k.id === id0).name;
    const [dx, dz] = p.near[id0] || p.home;
    return { ...p, x: h.x + dx, z: h.z + dz, name: p.name.map((n) => `${n}, ${kiez}`) };
  }
  // Angefangen weit weg von Hassans Kiosk?
  away() {
    const h = this.engine.kiezPos(this.engine.state.homeKiezId), k = this.places.hassan_kiosk;
    return Boolean(h && k && Math.hypot(h.x - k.x, h.z - k.z) > 700);
  }
  progress(id) { return this.s.arcs[id] || { ch: 0, step: 0, done: false, jobs: 0 }; }
  _entry(id) { return this.s.arcs[id] || (this.s.arcs[id] = { ch: 0, step: 0, done: false, jobs: 0 }); }

  // --- Bedingungen ------------------------------------------------------------
  test(c) {
    if (!c) return true;
    if (Array.isArray(c)) return c.every((x) => this.test(x));
    const e = this.engine, st = e.state;
    if (c.not) return !this.test(c.not);
    if (c.any) return c.any.some((x) => this.test(x));
    if (c.flag !== undefined) {
      const v = this.s.flags[c.flag];
      if (c.is !== undefined) return v === c.is;
      if (c.min !== undefined) return (v || 0) >= c.min;
      if (c.max !== undefined) return (v || 0) <= c.max;
      return Boolean(v);
    }
    if (c.away !== undefined && this.away() !== c.away) return false;
    if (c.tier && st.tier < c.tier) return false;
    if (c.jobs && st.stats.missions < c.jobs) return false;
    if (c.respect && st.respect < c.respect) return false;
    if (c.heat && st.heat < c.heat) return false;
    if (c.crew && st.crew.length - 1 < c.crew) return false;
    if (c.kieze && e.ownedKieze().length < c.kieze) return false;
    if (c.bg && st.player.background !== c.bg) return false;
    if (c.official && !st.officials[c.official]) return false;
    if (c.alive && !st.rivals.some((r) => r.id === c.alive && (r.alive || r.pact === 'eingebunden'))) return false;
    if (c.allies && st.rivals.filter((r) => r.pact === 'bund' || r.pact === 'eingebunden' || r.allied).length < c.allies) return false;
    if (c.clean && st.cleanCash < c.clean) return false;
    if (c.perk && !st.story.perks.includes(c.perk)) return false;
    if (c.arc && !this.progress(c.arc).done) return false;
    if (c.wanted && st.wanted <= 0) return false;
    if (c.nachfolge && !st.crew.some((m) => m.uid !== 'boss' && m.type !== 'soeldner' && m.loyal >= c.nachfolge)) return false;
    if (c.fall && st.hunter.fall < c.fall) return false;
    if (c.since && e.clockDay < this._sinceDay(c.since)) return false;
    if (c.hours && !inHours(c.hours, e.clockHour)) return false;
    if (c.weather && !c.weather.includes(e.weather.kind)) return false;
    return true;
  }

  // since: [merker, tage]: so viele Kalendertage nach dem Tag, den fx.mark gesetzt hat
  _sinceDay([key, days]) { const v = this.s.flags[key]; return v === undefined ? Infinity : v + days; }

  // --- Wirkungen --------------------------------------------------------------
  canPay(cost) { return this.engine.state.dirtyCash + this.engine.state.cleanCash >= cost; }

  apply(f) {
    if (!f) return;
    const e = this.engine, st = e.state, story = this.s;
    if (f.dirty > 0) st.dirtyCash += f.dirty;
    if (f.dirty < 0) e._pay(Math.min(-f.dirty, st.dirtyCash + st.cleanCash), false);
    if (f.clean) st.cleanCash = Math.max(0, st.cleanCash + f.clean);
    if (f.respect) st.respect = Math.max(0, st.respect + f.respect);
    if (f.heat) e.addHeat(f.heat);
    if (f.wanted) e.addWanted(f.wanted);
    if (f.kompromat) st.kompromat += f.kompromat;
    if (f.xp) Object.entries(f.xp).forEach(([a, v]) => e.gainAttrXp(a, v));
    if (f.discount !== undefined) st.player.weaponDiscount = Math.max(0, Math.min(0.4, st.player.weaponDiscount + f.discount));
    if (f.trust) Object.entries(f.trust).forEach(([id, v]) => { if (st.contacts[id]) st.contacts[id].trust = Math.max(0, st.contacts[id].trust + v); });
    if (f.rel) st.rivals.forEach((r) => { const v = f.rel[r.id] ?? f.rel.all; if (v && r.alive) r.relation = Math.max(-100, Math.min(100, r.relation + v)); });
    if (f.rival) e.rivalPact(...f.rival);
    if (f.strength) st.rivals.forEach((r) => { const v = f.strength[r.id] ?? f.strength.all; if (v && r.alive) r.strength = Math.max(10, r.strength + v); });
    if (f.inf) {
      const [district, n] = f.inf;
      st.kieze.forEach((k) => { if (e.kiezDef(k.id).districtId === district && (!k.owner || k.owner === 'player')) k.inf = Math.max(0, Math.min(100, k.inf + n)); });
    }
    if (f.crewLoyal) st.crew.forEach((m) => { if (m.uid !== 'boss') m.loyal = Math.max(0, Math.min(100, m.loyal + f.crewLoyal)); });
    if (f.set) Object.assign(story.flags, f.set);
    if (f.mark) story.flags[f.mark] = e.clockDay;
    if (f.fall) e.hunter.ease(f.fall);
    if (f.crewMember) e.crewLife.apply(f.crewMember);
    if (f.heir) { const m = e.crewLife.people.filter((x) => x.type !== 'soeldner').sort((a, b) => b.loyal - a.loyal)[0]; story.flags.nachfolge_name = m ? m.name : null; }
    if (f.ending) e.endGame(f.ending);
    if (f.add) Object.entries(f.add).forEach(([k, v]) => { story.flags[k] = (story.flags[k] || 0) + v; });
    if (f.perk && !story.perks.includes(f.perk)) story.perks.push(f.perk);
    if (f.garage && !st.garage.some((g) => g.id === f.garage.id)) st.garage.push({ ...f.garage });
    if (f.unperk) story.perks = story.perks.filter((p) => p !== f.unperk);
    if (f.decide) this.decide(...f.decide);
    if (f.ride) this.ride = f.ride;        // Taxi bestellt (ui/storyUi.js)
    if (f.wait) this.wait = f.wait;
    if (f.news) { story.news.unshift({ t: f.news, day: e.clockDay }); story.news.length = Math.min(story.news.length, 30); }
  }

  // Summe eines einzelnen Werts aus den Vorteilen (läuft jedes Bild, daher ohne neue Objekte)
  perkSum(key) {
    let sum = 0;
    const perks = this.engine.state.story?.perks || [];
    for (let i = 0; i < perks.length; i++) sum += PERKS[perks[i]]?.mods?.[key] || 0;
    return sum;
  }

  perkMods(m) {
    const story = this.engine.state.story;
    if (!story) return m;
    story.perks.forEach((id) => Object.entries(PERKS[id]?.mods || {}).forEach(([k, v]) => {
      if (typeof v === 'boolean') m[k] = m[k] || v;
      else if (k === 'raidWarn') m[k] = Math.max(m[k], v);
      else m[k] = (m[k] || 0) + v;
    }));
    return m;
  }

  perkDaily() {
    const out = { dirty: 0, clean: 0, cost: 0 };
    const story = this.engine.state.story;
    if (story) story.perks.forEach((id) => Object.entries(PERKS[id]?.daily || {}).forEach(([k, v]) => { out[k] += v; }));
    return out;
  }

  // --- Freischaltung ----------------------------------------------------------
  // Zustand des nächsten Kapitels: 'zu' (noch nicht dran), 'offen', 'wartet' (falsche Zeit oder falsches Wetter), 'fertig'
  status(arc) {
    const p = this.progress(arc.id);
    if (p.done) return 'fertig';
    if (!this._unlocked(arc, p)) return 'zu';
    return this.needMet(this.currentNeed(arc)) ? 'offen' : 'wartet';
  }

  _unlocked(arc, p) {
    if (arc.if && !this.test(arc.if)) return false;
    if (p.step > 0) return true;                        // mitten im Kapitel gilt keine Schwelle mehr
    const c = arc.chapters[p.ch];
    return this.test(c.when) && this.engine.state.stats.missions >= p.jobs + (p.ch ? c.gap ?? 1 : 0);
  }

  open() { return this.arcs.filter((a) => ['offen', 'wartet'].includes(this.status(a))); }

  // Erster noch geltender Schritt ab dem gespeicherten Abschnitt
  currentStep(arc) {
    const p = this.progress(arc.id);
    return arc.chapters[p.ch].steps.slice(p.step).find((st) => !st.if || this.test(st.if)) || null;
  }

  currentNeed(arc) {
    const c = arc.chapters[this.progress(arc.id).ch];
    return { ...(c.need || {}), ...(this.currentStep(arc)?.need || {}) };
  }

  needMet(need) { return !need || NEEDS.every((k) => !need[k] || this.test({ [k]: need[k] })); }

  // Minuten bis Uhrzeit und Wetter zusammen passen (für das Warten im Hinterzimmer)
  minutesUntil(need) {
    const e = this.engine, seed = e.state.weatherSeed || 1, now = Math.ceil(e.clock), w = {};
    const day0 = need.since ? Math.max(0, this._sinceDay(need.since) - e.clockDay) * 1440 - (need.since && this._sinceDay(need.since) > e.clockDay ? minuteOfDay(now) : 0) : 0;
    if (!Number.isFinite(day0)) return null;
    for (let d = Math.max(0, day0); d < WAIT_DAYS * 1440; d += 10) {
      const m = now + d;
      if (need.hours && !inHours(need.hours, minuteOfDay(m) / 60)) continue;
      // auch in einer Viertelstunde soll es noch passen
      if (need.weather && ![0, 15].every((x) => need.weather.includes(weatherAt(m + x, seed, w, this.s.weather).kind))) continue;
      return d;
    }
    return null;
  }

  // Wartezeit bis zum nächsten Kapitel; sorgt dafür, dass das passende Wetter bald kommt
  waitFor(arc) { this.arrangeWeather(); return this.minutesUntil(this.currentNeed(arc)); }

  // Braucht das nächste Kapitel ein Wetter, das so bald nicht kommt, zieht es morgen von selbst auf
  arrangeWeather() {
    const e = this.engine, plan = this.s.weather || (this.s.weather = {}), today = e.clockDay;
    Object.keys(plan).forEach((d) => { if (Number(d) < today - 1) delete plan[d]; });
    this.open().forEach((arc) => {
      const need = this.currentNeed(arc);
      if (!need.weather || this.needMet(need)) return;
      const wait = this.minutesUntil(need);
      if (wait !== null && wait < 2 * 1440) return;
      let day = today + (e.clockHour >= 22 ? 2 : 1);
      while (plan[day]) day += 1;
      plan[day] = `${need.weather[0]}tag`;
    });
  }

  // --- Ablauf -----------------------------------------------------------------
  // Kapitel (oder den letzten Abschnitt davon) als Auftrag für MissionRunner
  begin(id) {
    const arc = this.arc(id);
    if (!arc || this.engine.activeJob || this.engine.isJailed()) return null;
    if (this.status(arc) !== 'offen') return null;
    const p = this._entry(id);
    const c = arc.chapters[p.ch];
    if (arc.contact) this.engine.meetContact(arc.contact, true);
    this.running = { arc: id, ch: p.ch };
    const job = { uid: 'story', story: id, cat: 'geschichte', intro: Boolean(c.intro), name: tx(c.title), steps: c.steps.map((s) => ({ ...s, text: tx(s.text) })), reward: {} };
    this.engine.activeJob = { uid: 'story', job, started: Date.now() };
    return { job, from: p.step };
  }

  checkpoint(step) {
    const r = this.running;
    if (r) this._entry(r.arc).step = step;
  }

  decide(id, option) {
    const r = this.running;
    this.s.flags[id] = option;
    this.s.choices.push({ id, option, arc: r ? r.arc : null, ch: r ? r.ch : 0, day: this.engine.clockDay });
    // Endgültig: Auch nach einem Neuladen geht es hinter der Entscheidung weiter
    if (r) {
      const i = this.arc(r.arc).chapters[r.ch].steps.findIndex((s) => s.id === id);
      if (i >= 0) this.checkpoint(i + 1);
    }
  }

  // Zeilen eines choice-Schritts: Vorrede, dann die Antworten; jede hält ihre Wahl fest
  choiceLines(st) {
    return [...(st.lines || []), { ask: st.options.map((o) => ({ ...o, fx: { ...(o.fx || {}), decide: [st.id, o.id] } })) }];
  }

  // Kapitel geschafft. Gibt { arc, chapter, last } zurück.
  finish() {
    const r = this.running;
    this.running = null;
    this.engine.activeJob = null;
    if (!r) return null;
    const arc = this.arc(r.arc), p = this._entry(r.arc), chapter = arc.chapters[r.ch];
    this.engine.state.stats.missions += 1;
    this.apply(chapter.reward);
    p.ch += 1;
    p.step = 0;
    p.jobs = this.engine.state.stats.missions;
    if (p.ch >= arc.chapters.length) p.done = true;
    this.arrangeWeather();
    return { arc, chapter, last: p.done };
  }

  // Abbruch, Festnahme, Niederlage: Der Fortschritt bleibt beim letzten Abschnitt
  interrupt() { this.running = null; this.engine.activeJob = null; }

  // --- Akte ---------------------------------------------------------------------
  // Notizen und Entscheidungen einer Geschichte, älteste zuerst
  diary(arc) {
    const p = this.progress(arc.id);
    return arc.chapters.slice(0, p.ch + 1).map((c, i) => {
      const past = i < p.ch;
      if (!past && !this._unlocked(arc, p)) return null;
      const notes = past ? c.after : c.note;
      const lines = (Array.isArray(notes) && typeof notes[0] === 'string' ? [{ t: notes }] : notes || []).filter((n) => !n.if || this.test(n.if)).map((n) => tx(n.t));
      const picks = this.s.choices.filter((x) => x.arc === arc.id && x.ch === i).map((x) => {
        const st = c.steps.find((q) => q.id === x.id);
        return st ? tx(st.options.find((o) => o.id === x.option)?.t) : '';
      }).filter(Boolean);
      return { title: tx(c.title), past, lines, picks };
    }).filter(Boolean);
  }
}
