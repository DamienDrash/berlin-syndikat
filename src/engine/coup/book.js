import { tx } from '../../data/story/dsl.js';
import { t } from '../../i18n/index.js';

// ---------------------------------------------------------------------------
// Große Coups: Stand, Planung, Auswertung. Ohne DOM und ohne three.js.
// Inhalte: data/coups/index.js (nachgeladen über load()).
// Spielstand: s.coups = { run: { <id>: { marks, done, tries, last, best } }, plan: { id, way, crew, car, time }, told: [] }
// ---------------------------------------------------------------------------
export const freshCoups = () => ({ run: {}, plan: null, told: [] });
const REST = 5;                       // Tage Pause bis zur Wiederholung
const REPEAT = [1, 0.55, 0.42, 0.35]; // Anteil der Beute beim ersten, zweiten … Mal
const CREW_MAX = 3;
const SHARE = 0.08, PARTNER = 0.2;
const eur = (n) => `${Math.round(n).toLocaleString('de-DE')} €`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Was die Leute mitbringen
export const TALENTS = {
  schlaeger: { fight: 1, name: ['Muskeln', 'Muscle'] }, vollstrecker: { fight: 2, name: ['Wucht', 'Force'] }, leutnant: { fight: 2, calm: 0.1, name: ['Übersicht', 'Oversight'] },
  laeufer: { calm: 0.15, name: ['Leise Sohlen', 'Light feet'] }, fahrer: { stars: 1, name: ['Fluchtfahrt', 'Getaway driving'] }, dealer: { calm: 0.08, name: ['Ablenkung', 'Distraction'] },
  hacker: { cams: true, name: ['Kameras aus', 'Cameras off'] }, buchhalter: { loot: 0.12, name: ['Blick für Wertvolles', 'Eye for value'] }, anwalt: { heat: 0.35, name: ['Alibi', 'Alibi'] }
};

export class CoupBook {
  constructor(engine) { this.engine = engine; this.data = null; this.active = null; }
  load(data) { this.data = data; }

  get s() { return this.engine.state.coups; }
  get list() { return this.data ? this.data.COUPS : []; }
  coup(id) { return this.list.find((c) => c.id === id) || null; }
  run(id) { return this.s.run[id] || (this.s.run[id] = { marks: [], done: 0, tries: 0, last: 0, best: 0 }); }

  open(c) { return this.engine.state.tier >= c.tier; }
  restDays(c) { const r = this.run(c.id); return r.done || r.tries ? Math.max(0, r.last + (r.done ? REST : 1) - this.engine.clockDay) : 0; }
  // Coups, die gerade etwas zu tun geben, der jüngste zuerst
  available() { return this.list.filter((c) => this.open(c) && !this.restDays(c)).reverse(); }

  // --- Auskundschaften ------------------------------------------------------------
  known(id, k) { return this.run(id).marks.includes(k); }
  markOpen(c, m) { return this.open(c) && !this.known(c.id, m.id); }
  markNow(m) {
    if (!m.hours) return true;
    const h = this.engine.clockHour, [a, b] = m.hours;
    return a < b ? h >= a && h < b : h >= a || h < b;
  }
  mark(id, k) {
    const c = this.coup(id), m = c && c.marks.find((x) => x.id === k);
    if (!m || this.known(id, k)) return null;
    this.run(id).marks.push(k);
    this.engine.gainAttrXp('knacken', 4);
    this.engine._emit();
    return m;
  }

  // --- Plan --------------------------------------------------------------------------
  wayOpen(id, way) { return this.data.WAYS[way].needs.every((k) => this.known(id, k)); }
  missing(id, way) { return this.data.WAYS[way].needs.filter((k) => !this.known(id, k)); }
  candidates() { return this.engine.state.crew.filter((m) => m.uid !== 'boss' && ['frei', 'wache', 'aufgabe'].includes(m.status)); }

  plan(id) {
    if (!this.s.plan || this.s.plan.id !== id) this.s.plan = { id, way: null, crew: [], car: 'kombi', time: 'nacht' };
    const p = this.s.plan, ok = new Set(this.candidates().map((m) => m.uid));
    p.crew = p.crew.filter((u) => ok.has(u));
    if (p.way && !this.wayOpen(id, p.way)) p.way = null;
    return p;
  }
  setPlan(id, patch) { Object.assign(this.plan(id), patch); this.engine._emit(); }
  toggleCrew(id, uid) {
    const p = this.plan(id), i = p.crew.indexOf(uid);
    if (i >= 0) p.crew.splice(i, 1); else if (p.crew.length < CREW_MAX) p.crew.push(uid);
    this.engine._emit();
  }

  // Alles, was Plan, Leute, Wissen und Wetter bewirken
  effects(c, p = this.plan(c.id)) {
    const e = { fight: 0, calm: 0, stars: 0, cams: false, loot: 1, heat: 1, guards: 0, work: 1 };
    p.crew.map((u) => this.engine.member(u)).filter(Boolean).forEach((m) => {
      const k = TALENTS[m.role] || {}, lvl = 1 + (m.lvl - 1) * 0.1;
      e.fight += (k.fight || 0) * lvl; e.calm += (k.calm || 0) * lvl; e.stars += k.stars || 0; e.loot += (k.loot || 0) * lvl; e.heat -= k.heat || 0;
      if (k.cams) e.cams = true;
    });
    const car = this.data.CARS.find((x) => x.id === p.car) || this.data.CARS[0], w = this.engine.weather.kind;
    e.loot *= car.load;
    if (car.quick) e.stars += 1;
    if (this.known(c.id, 'ausgang')) e.stars += 1;
    if (this.known(c.id, 'ziel')) e.work *= 0.65;
    if (this.known(c.id, 'schicht')) e.guards += 1;
    if (p.time === 'nacht') e.calm += 0.1;
    if (p.time === 'tag') e.guards -= 1;
    if (['regen', 'gewitter'].includes(w)) e.calm += 0.12;       // Regen deckt Geräusche
    if (w === 'nebel') e.stars += 1;
    if (w === 'schnee') e.heat += 0.15;                          // Spuren
    e.calm = clamp(e.calm, 0, 0.5); e.heat = clamp(e.heat, 0.4, 1.4); e.stars = Math.min(2, e.stars);
    return e;
  }

  loot(c, p) { return c.loot * REPEAT[Math.min(this.run(c.id).done, REPEAT.length - 1)] * this.effects(c, p).loot; }
  // Einschätzung für die Pinnwand: 0 (Spaziergang) bis 1 (Wahnsinn)
  risk(c, p = this.plan(c.id)) {
    const e = this.effects(c, p), way = { leise: 0.42, getarnt: 0.46, laut: 0.68 }[p.way] ?? 0.6;
    return clamp(way + c.tier * 0.045 - e.calm * 0.5 - e.stars * 0.06 - e.guards * 0.07 - (e.cams ? 0.08 : 0) - (p.way === 'laut' ? e.fight * 0.06 : 0) - this.run(c.id).marks.length * 0.02, 0.05, 0.95);
  }

  canStart(id) {
    const c = this.coup(id), e = this.engine;
    if (!c || !this.open(c)) return { ok: false, msg: t('Dafür bist du noch zu klein.') };
    const p = this.plan(id), rest = this.restDays(c), car = this.data.CARS.find((x) => x.id === p.car);
    if (rest) return { ok: false, msg: t('Dort ist es noch zu heiß. Warte {n} Tage.', { n: rest }) };
    if (!p.way) return { ok: false, msg: t('Such dir erst einen Weg aus.') };
    if (e.activeJob) return { ok: false, msg: t('Du bist schon auf einem Auftrag.') };
    if (e.isJailed()) return { ok: false, msg: t('Du sitzt in U-Haft.') };
    if (car.cost > e.state.dirtyCash) return { ok: false, msg: t('Du brauchst {sum}.', { sum: eur(car.cost) }) };
    return { ok: true, c, p, car };
  }

  // Auftrag aus Plan bauen; Zufall kommt von außen, damit Tests jeden Zweig abdecken
  build(c, p, rnd = Math.random) {
    const car = this.data.CARS.find((x) => x.id === p.car), steps = c.ways[p.way](p).map((s) => ({ ...s }));
    const ride = { type: car.type, color: car.color, tough: 2 };
    steps[0].ride = ride;
    if (c.surprise) steps.push({ ...c.surprise[Math.floor(rnd() * c.surprise.length)] });
    if (c.haul) steps.push({ ...c.haul });
    else steps.push({ type: 'drive', dist: [650, 1100], ride, text: ['Weg hier, mit der Beute', 'Get away with the loot'] });
    steps[steps.length - 1].coupStars = true;
    steps.push({ type: 'evade', text: ['Häng die Verfolger ab', 'Shake off your pursuers'] });
    return { id: `coup_${c.id}`, uid: 'coup', cat: 'raub', coup: c.id, name: tx(c.name), desc: tx(c.brief), steps: steps.map((s) => ({ ...s, text: tx(s.text) })), reward: {} };
  }

  start(id, rnd = Math.random) {
    const r = this.canStart(id);
    if (!r.ok) return r;
    const e = this.engine, { c, p, car } = r, hour = this.data.TIMES.find((x) => x.id === p.time).hour;
    e.state.dirtyCash -= car.cost;
    const wait = ((hour - e.clockHour + 24) % 24) * 60;
    if (wait > 20) e.skipMinutes(Math.round(wait));
    p.crew.forEach((u) => { const m = e.member(u); if (m) m.status = 'einsatz'; });
    const job = this.build(c, p, rnd);
    this.active = { c, p: { ...p, crew: p.crew.slice() }, fx: this.effects(c, p), part: 1, alarm: false, stars: 0, calm: false, sum: this.loot(c, p) };
    e.activeJob = { uid: 'coup', job, started: performance.now() };
    e._emit();
    return { ok: true, job, waited: wait > 20 };
  }

  // Entscheidungen unterwegs: fx: { coup: { loot, stars, calm } }
  apply(f) {
    const a = this.active;
    if (!a) return;
    if (f.loot) a.part *= f.loot;
    if (f.stars) a.stars += f.stars;
    if (f.calm) a.calm = true;
  }
  // Fahndungssterne beim Verlassen des Ortes
  starsAfter() {
    const a = this.active;
    if (!a) return 0;
    const base = (a.p.way === 'laut' ? 2 : 0) + (a.alarm ? 1 : 0) + (a.c.tier >= 4 ? 1 : 0) + a.stars - (a.calm ? 1 : 0) - a.fx.stars;
    return clamp(base, a.alarm || a.p.way === 'laut' ? 1 : 0, 4);
  }

  // Zurück an die alte Arbeit
  _back(m) { if (m.status === 'einsatz') m.status = m.task ? 'aufgabe' : m.kiezId ? 'wache' : 'frei'; }
  // Nach dem Laden eines Spielstands: kein Lauf mehr aktiv, also darf auch niemand mehr unterwegs sein
  settle() {
    if (this.engine.activeJob?.uid === 'coup') return;
    this.active = null;
    this.engine.state.crew.forEach((m) => this._back(m));
  }

  _crewHome(bad, rnd) {
    const a = this.active, e = this.engine, out = [];
    a.p.crew.forEach((u) => {
      const m = e.member(u);
      if (!m) return;
      this._back(m);
      const skill = (a.p.way === 'laut' ? m.kampf : m.geschick) * (1 + (m.lvl - 1) * 0.1);
      const p = clamp({ leise: 0.05, getarnt: 0.05, laut: 0.16 }[a.p.way] + (a.alarm ? 0.13 : 0) + (bad ? 0.22 : 0) + a.c.tier * 0.015 - skill / 260, 0.02, 0.6);
      if (rnd() < p) {
        const jail = rnd() < (a.p.way === 'laut' ? 0.4 : 0.65);
        e._takeOut(m, jail ? 'haft' : 'verletzt', jail ? 36 + a.c.tier * 8 : 24 + a.c.tier * 4);
        out.push(jail ? t('{name} wurde verhaftet.', { name: m.name }) : t('{name} ist verletzt.', { name: m.name }));
        m.loyal = Math.max(0, m.loyal - (jail ? 6 : 2));
      } else { m.loyal = Math.min(100, m.loyal + (bad ? -3 : 5)); e._gainXp(m, bad ? 10 : 25 + a.c.tier * 8); }
    });
    return out;
  }

  // Nachspiel: Beute, Anteile, Folgen. Liefert die Meldung; Einzelheiten in this.report
  finish(rnd = Math.random) {
    const a = this.active, e = this.engine, s = e.state;
    e.activeJob = null;
    if (!a) return null;
    const gross = Math.round(a.sum * a.part / 50) * 50;
    const crew = Math.round(gross * SHARE) * a.p.crew.length, partner = Math.round(gross * PARTNER), net = gross - crew - partner;
    const hurt = this._crewHome(false, rnd), r = this.run(a.c.id), first = !r.done;
    s.dirtyCash += net;
    const respect = Math.round(a.c.respect * (first ? 1 : 0.15));
    s.respect += respect;
    e.addHeat(a.c.heat * a.fx.heat * (a.alarm || a.p.way === 'laut' ? 1.4 : 0.8));
    r.done += 1; r.tries += 1; r.last = e.clockDay; r.best = Math.max(r.best, net); r.way = a.p.way; r.alarm = a.alarm;
    s.stats.raub = (s.stats.raub || 0) + 1; s.stats.missions += 1;
    const host = this._contactOf(a.c.host);
    if (host) host.trust = Math.min(100, (host.trust || 0) + 3);
    e.street.note(`coup_${a.c.id}_${a.alarm || a.p.way === 'laut' ? 'alarm' : 'gut'}`, a.c.district);
    this.report = { id: a.c.id, gross, crew, partner, net, respect, hurt, alarm: a.alarm, first, kind: a.alarm ? 'alarm' : 'gut' };
    this.s.plan = null;
    this.active = null;
    const msg = t('{coup}: {sum} für dich, {crew} für die Leute. +{n} Respekt', { coup: tx(a.c.name), sum: eur(net), crew: eur(crew + partner), n: respect });
    e.log([msg, ...hurt].join(' '));
    e.save('auto');
    e._emit();
    return msg;
  }

  fail(reason, rnd = Math.random) {
    const a = this.active, e = this.engine;
    e.activeJob = null;
    if (!a) return null;
    const quit = reason === 'abgebrochen', hurt = quit ? [] : this._crewHome(true, rnd);
    a.p.crew.forEach((u) => { const m = e.member(u); if (m) this._back(m); });
    const r = this.run(a.c.id);
    if (!quit) { r.tries += 1; r.last = e.clockDay; e.addHeat(a.c.heat * 0.4); }
    e.state.respect = Math.max(0, e.state.respect - (quit ? 1 : 5));
    this.report = { id: a.c.id, net: 0, hurt, kind: 'schlecht', quit };
    this.active = null;
    const msg = quit ? t('{job} abgebrochen', { job: tx(a.c.name) }) : t('{job} gescheitert: {reason}', { job: tx(a.c.name), reason });
    e.log([msg, ...hurt].join(' '));
    e._emit();
    return msg;
  }

  _contactOf(who) {
    const id = { kalle: 'kalle_tuer', dragan: 'dragan_hehler', mehmet: 'mehmet_taxi', lena: 'lena_grosshandel', sommerfeld: 'anwalt_sommer' }[who];
    return this.engine.state.contacts[id] || null;
  }

  // Für den Computerspieler der Balance-Prüfung: ausspähen und nach Risiko würfeln
  auto(id, way = 'leise', rnd = Math.random) {
    const c = this.coup(id);
    c.marks.forEach((m) => this.mark(id, m.id));
    this.setPlan(id, { way, crew: this.candidates().filter((m) => m.status === 'frei').slice(0, 2).map((m) => m.uid) });
    const risk = this.risk(c), r = this.start(id, rnd);
    if (!r.ok) return r;
    if (rnd() < risk * 0.35) return { ok: false, msg: this.fail(t('Entdeckt'), rnd) };
    if (rnd() < risk * 0.6) this.active.alarm = true;
    return { ok: true, msg: this.finish(rnd), net: this.report.net };
  }
}
