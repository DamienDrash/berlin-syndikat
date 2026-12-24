import { tx } from '../../data/story/dsl.js';
import { t } from '../../i18n/index.js';

// ---------------------------------------------------------------------------
// Persönlichkeit der Crew: Eigenschaften, Ziele, Bindungen, Treue, angekündigter Verrat, persönliche Aufträge.
// Ohne DOM und ohne three.js; Texte: data/crew/index.js (nachgeladen über load()).
// Je Person m.per = { traits: [a, b], goal, bond: { k, uid }, met, day, worry: { kind, real, since, signs, hint } }
// Spielstand außerdem: s.crewLife = { quests: { <ziel>: { name, uid, day } }, warned, left, harmless }
// ---------------------------------------------------------------------------
export const freshCrewLife = () => ({ quests: {}, warned: 0, left: 0, harmless: 0 });

// Der Lohn allein trägt nur bis hierher; alles darüber entsteht durch Gespräche, Aufträge und gemeinsame Erfolge
export const PAY_CAP = 65;
const SIGN_EVERY = 4;      // Runden zwischen zwei Anzeichen
const GRACE = 14;          // Runden vom ersten Anzeichen bis zur Tat
const FEEL = { sieg: 1, niederlage: -2, pleite: -3, lohn: 0.3, coup: 3, laut: 2, leise: 2, verrat: -3, aufstieg: 5, haft: -3, langeweile: -1.5, gespraech: 2, gefragt: -1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (a, r) => a[Math.floor(r() * a.length)];

export class CrewBook {
  constructor(engine) { this.engine = engine; this.data = null; this.active = null; this.idle = 0; this.rnd = Math.random; }
  load(data) { this.data = data; this.ensure(); }

  get s() { return this.engine.state.crewLife; }
  get people() { return this.engine.state.crew.filter((m) => m.uid !== 'boss'); }
  member(uid) { return this.engine.member(uid); }

  // --- Persönlichkeit ------------------------------------------------------------
  ensure() {
    if (!this.data) return;
    const { TRAITS, BONDS, GOALS } = this.data, r = this.rnd, all = this.people;
    all.forEach((m) => {
      if (!m.per) {
        const a = pick(Object.keys(TRAITS), r), b = pick(Object.keys(TRAITS).filter((k) => k !== a && !TRAITS[a].not.includes(k) && !TRAITS[k].not.includes(a)), r);
        const taken = new Set([...Object.keys(this.s.quests), ...all.map((x) => x.per && x.per.goal)]);
        const free = Object.keys(GOALS).filter((g) => !taken.has(g));
        m.per = { traits: [a, b], goal: free.length && m.type !== 'soeldner' ? pick(free, r) : null, bond: null, met: 0, day: 0, worry: null };
      }
    });
    // Wer geht, hinterlässt eine Lücke: neue Bindung erst, wenn wieder jemand da ist
    all.forEach((m) => {
      if (m.per.bond && !this.member(m.per.bond.uid)) m.per.bond = null;
      if (m.per.bond || all.length < 2) return;
      const rest = all.filter((x) => x !== m), open = rest.filter((x) => !(x.per.bond && x.per.bond.uid === m.uid));
      m.per.bond = { k: pick(Object.keys(BONDS), r), uid: pick(open.length ? open : rest, r).uid };
    });
  }

  text(pair, m, extra = {}) {
    const b = m.per && m.per.bond && this.member(m.per.bond.uid), short = (x) => x.name.split(' ')[0];
    return tx(pair).replaceAll('{n}', extra.full ? m.name : short(m)).replaceAll('{b}', b ? short(b) : t('jemandem'));
  }

  // Was man über jemanden schon weiß (nach jedem Gespräch etwas mehr)
  known(m) {
    if (!this.data || !m.per) return [];
    const { TRAITS, BONDS, GOALS } = this.data, p = m.per, out = [];
    if (p.met > 0) out.push(tx(TRAITS[p.traits[0]].name));
    if (p.met > 1) out.push(tx(TRAITS[p.traits[1]].name));
    if (p.met > 1 && p.bond) out.push(this.text(BONDS[p.bond.k].name, m));
    if (p.met > 2 && p.goal && !this.s.quests[p.goal]) out.push(tx(GOALS[p.goal].name));
    return out;
  }

  // --- Treue -------------------------------------------------------------------------
  add(m, v) { m.loyal = clamp(m.loyal + v, 0, 100); }

  // Ereignis, das je nach Eigenschaft gut oder schlecht ankommt
  feel(ev, only = null) {
    if (!this.data) return;
    if (ev === 'sieg' || ev === 'coup') this.idle = 0;
    (only ? [only] : this.people).forEach((m) => {
      if (!m.per) return;
      let v = 0;
      m.per.traits.forEach((k) => { const T = this.data.TRAITS[k]; if (T.likes.includes(ev)) v += Math.abs(FEEL[ev] || 1); if (T.hates.includes(ev)) v -= Math.abs(FEEL[ev] || 1); });
      if (v) this.add(m, v);
    });
  }

  // Jemand ist weg: Freunde nehmen es übel, Neider atmen auf
  lost(uid) {
    if (!this.data) return;
    this.people.forEach((m) => {
      if (m.per && m.per.bond && m.per.bond.uid === uid) { this.add(m, this.data.BONDS[m.per.bond.k].good ? -12 : 4); m.per.bond = null; }
    });
  }

  // Lohn hebt die Treue nur bis PAY_CAP
  paid() {
    this.people.forEach((m) => { if (m.type !== 'soeldner' && m.type !== 'erpresst' && m.loyal < PAY_CAP) this.add(m, Math.min(1, PAY_CAP - m.loyal)); });
    this.feel('lohn');
  }

  shaky(m) { return m.loyal < 25 || (m.type === 'erpresst' && m.loyal < 40); }

  // Einmal je Wirtschaftsrunde: Unruhe entsteht, zeigt sich, und erst danach passiert etwas
  round() {
    const e = this.engine, r = this.rnd;
    this.ensure();
    if (!this.data) return;
    if (++this.idle >= 12) { this.idle = 0; this.feel('langeweile'); }
    const quiet = !this.people.some((m) => m.per.worry);
    this.people.slice().forEach((m) => {
      if (m.status === 'haft' || m.status === 'einsatz') return;
      const w = m.per.worry;
      if (!w) {
        const real = this.shaky(m);
        if (real ? r() < 0.09 : quiet && m.type !== 'soeldner' && m.per.met > 0 && r() < 0.0015) {
          m.per.worry = { kind: real ? pick(m.type === 'erpresst' ? ['angst', 'geld'] : ['geld', 'angst', 'uebersehen'], r) : 'harmlos', real, since: e.state.day, signs: 0, hint: null };
          this._sign(m);
        }
        return;
      }
      const age = e.state.day - w.since;
      if (age >= GRACE) { m.per.worry = null; if (w.real && m.loyal < 45) this._betray(m); return; }
      if (age >= w.signs * SIGN_EVERY) this._sign(m);
    });
  }

  _sign(m) {
    const w = m.per.worry, S = this.data.SIGNS, e = this.engine;
    const i = (w.hint === null ? Math.floor(this.rnd() * S.length) : w.hint + 1) % S.length;
    w.hint = i; w.signs += 1;
    const msg = this.text(S[i], m);
    e.log(msg);
    if (e.cb.onToast) e.cb.onToast(msg, 'info');
  }

  _betray(m) {
    const e = this.engine, s = e.state, x = this.rnd();
    this.s.left += 1;
    if (x < 0.4) {
      const stolen = Math.round(s.dirtyCash * 0.08);
      s.dirtyCash -= stolen;
      e.log(t('{name} hat {sum} aus der Kasse genommen und ist weg.', { name: m.name, sum: e.fmt(stolen) }));
      if (e.cb.onToast) e.cb.onToast(t('{name} ist mit Geld verschwunden!', { name: m.name }), 'error');
    } else if (x < 0.7) {
      e.addHeat(10);
      e.log(t('{name} hat bei der Polizei ausgesagt. Akte +10.', { name: m.name }));
      if (e.cb.onToast) e.cb.onToast(t('{name} hat ausgesagt!', { name: m.name }), 'error');
    } else {
      const g = s.rivals.filter((y) => y.alive && !y.allied).sort(() => this.rnd() - 0.5)[0];
      if (g) g.strength += 2;
      e.log(t('{name} ist zu {gang} übergelaufen.', { name: m.name, gang: g ? g.name : t('der Konkurrenz') }));
      if (e.cb.onToast) e.cb.onToast(t('{name} ist übergelaufen!', { name: m.name }), 'error');
    }
    e.removeMember(m.uid);
    this.feel('verrat');
  }

  // --- Gespräch ------------------------------------------------------------------------
  // Höchstens einmal am Tag hebt ein Gespräch die Treue
  talked(m) {
    const p = m.per, day = this.engine.clockDay;
    p.met = Math.min(9, p.met + (p.day === day && p.met > 0 ? 0 : 1));
    if (p.day === day) return 0;
    p.day = day;
    const before = m.loyal;
    this.add(m, 3);
    this.feel('gespraech', m);
    return m.loyal - before;
  }

  // Unruhe ansprechen. how: geld | zuhoeren | drohen. Liefert true, wenn die Person bleibt
  settle(m, how) {
    const w = m.per.worry, e = this.engine;
    if (!w) return true;
    if (!w.real) { this.s.harmless += 1; m.per.worry = null; this.add(m, how === 'drohen' ? -15 : 6); return true; }
    this.s.warned += 1;
    let ok = true;
    if (how === 'geld') { ok = true; this.add(m, w.kind === 'geld' ? 30 : 15); }
    if (how === 'zuhoeren') { ok = this.rnd() < 0.45 + e.state.player.attrs.charisma * 0.06 + Math.min(3, m.per.met) * 0.07 + (w.kind === 'uebersehen' ? 0.25 : 0); if (ok) this.add(m, 28); }
    if (how === 'drohen') { ok = this.rnd() < (w.kind === 'angst' ? 0.25 : 0.6); this.add(m, ok ? 4 : -6); }
    if (ok) m.per.worry = null;
    e._emit();
    return ok;
  }
  bribe() { return 400 * this.engine.state.tier; }

  // --- Persönliche Aufträge ---------------------------------------------------------------
  questOf(m) { return m.per && m.per.goal && !this.s.quests[m.per.goal] ? this.data.GOALS[m.per.goal] : null; }
  questOpen(m) { return Boolean(this.questOf(m)) && m.per.met >= 2 && ['frei', 'wache', 'aufgabe'].includes(m.status); }

  begin(uid) {
    const e = this.engine, m = this.member(uid);
    if (!m || !this.questOpen(m) || e.activeJob || e.isJailed()) return null;
    const g = this.questOf(m);
    const job = { uid: 'crew', cat: 'crew', name: tx(g.title), desc: tx(g.brief), steps: g.steps.map((s) => ({ ...s, text: tx(s.text) })), reward: {} };
    this.active = { uid, goal: m.per.goal };
    e.activeJob = { uid: 'crew', job, started: Date.now() };
    return { job, member: m };
  }

  // Wirkung einer Antwort im Auftrag: fx: { crewMember: { loyal, wage, kampf, geschick } }
  apply(f) {
    const m = this.active && this.member(this.active.uid);
    if (!m) return;
    if (f.loyal) this.add(m, f.loyal);
    if (f.wage) m.wage = Math.round(m.wage * f.wage);
    if (f.kampf) m.kampf += f.kampf;
    if (f.geschick) m.geschick += f.geschick;
    this.active.loyal = f.loyal || 0;
  }

  finish() {
    const e = this.engine, a = this.active, m = a && this.member(a.uid);
    this.active = null; e.activeJob = null;
    if (!m) return null;
    this.s.quests[a.goal] = { name: m.name, uid: m.uid, day: e.clockDay, good: (a.loyal || 0) >= 18 };
    m.per.worry = null;
    e.state.stats.missions += 1;
    e.state.respect += 8;
    e._gainXp(m, 40);
    const b = m.per.bond && this.member(m.per.bond.uid);
    if (b && this.data.BONDS[m.per.bond.k].good) this.add(b, 6);
    this.feel('freund', m);
    const msg = t('{name} vergisst dir das nicht. Treue: {n} %.', { name: m.name, n: Math.round(m.loyal) });
    e.log(msg);
    e.save('auto');
    e._emit();
    return msg;
  }

  fail(reason) {
    const e = this.engine, m = this.active && this.member(this.active.uid);
    this.active = null; e.activeJob = null;
    if (m && reason !== 'abgebrochen') this.add(m, -3);
    const msg = t('Das hat nicht geklappt. {name} wartet auf einen zweiten Versuch.', { name: m ? m.name : t('Jemand') });
    e.log(msg);
    e._emit();
    return msg;
  }
}
