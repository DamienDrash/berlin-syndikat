import { ERZ, ICH, ask, opt, tx } from '../data/story/dsl.js';
import { CAST } from '../data/story/cast.js';
import { CREW_ROLES } from '../data/gameCatalog.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { traits, portraitImg } from './portrait.js';
import { CARRY } from '../engine/iso/figureStyle.js';
import { endingSheet } from './endingUi.js';
import { sfx } from '../engine/sound.js';
import { eur, t } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Die Crew im Hinterzimmer: Gespräche am Spieltisch, Unruhe ansprechen, persönliche Aufträge.
// Dazu der Rückblick nach einem Ende und die Meldung neuer Erfolge.
// ---------------------------------------------------------------------------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SHOWN = 7;

// Aussehen einer Person aus der Crew: Porträt, Begleitung und Raumfigur zeigen dieselben Merkmale
export function lookOf(m) {
  const f = traits(m.name);
  return { face: f, look: { skin: f.skin, hair: f.hair, top: f.top, pants: '#26292e', shoes: '#1f1410', accent: f.accent, style: [f.head, f.wear, CARRY.NICHTS] } };
}

export class CrewUi {
  constructor({ world, engine, ui, story, data, achievements }) {
    Object.assign(this, { world, engine, ui, story, data, ach: achievements, book: engine.crewLife, tick: 0, first: true });
    this.book.load(data);
    const h = world.hideout, prev = h.onSpot;
    h.onSpot = (act) => (act === 'leute' ? this.table() : prev(act));
    ui.crewInfo = (m) => this.book.known(m);
    ui.onEnding = () => this.review();
    story.onWeek = () => { const m = this.book.people.filter((x) => x.type !== 'soeldner').sort((a, b) => b.loyal - a.loyal)[0]; if (m) this.wear(m); };
    world.missions.cb.crewLook = (uid) => { const m = engine.member(uid); return m ? lookOf(m).look : null; };
  }

  // Die Person spricht in Gesprächen als „crew“
  wear(m) { const l = lookOf(m); CAST.crew = { name: [m.name, m.name], look: l.look, face: { ...l.face, hairStyle: l.face.locken ? 'locken' : undefined, shirt: l.face.top } }; }

  update(dt) {
    const h = this.world.hideout;
    if (h.active !== this.was) { this.was = h.active; if (h.active) this._furnish(); }
    if ((this.tick -= dt) > 0) return;
    this.tick = 1;
    const e = this.engine;
    if (e.ending && !this.story.open && !this.world.missions.active) { e.ending = null; this.review(true); return; }
    const news = this.ach.check();
    // Beim ersten Mal (alter Spielstand) nicht mit Meldungen überschütten
    if (this.first && news.length > 3) this.ui.toast(t('{n} Erfolge aus deinem bisherigen Spiel übernommen.', { n: news.length }), 'success');
    else news.forEach((x) => { this.ui.toast(t('Erfolg: {name}', { name: tx(x.name) }), 'success'); });
    if (news.length) { sfx.levelUp(); this.ui.renderRightPanel(); }
    this.first = false;
  }

  // Im Hinterzimmer sitzen Leute aus der eigenen Crew
  _furnish() {
    const r = this.world.hideout.room;
    if (!r || !r.crowd || !r.plan.spots?.some((s) => s.act === 'leute')) return;
    this.book.people.filter((m) => m.status !== 'haft').slice(0, r.plan.people.length).forEach((m, i) => r.crowd.setLook(i + 1, lookOf(m).look));
  }

  _go(fn) { return { fx: { call: () => { this.after = fn; } } }; }
  _o(text, fn, extra = {}) { return opt(text, text, [], { ...this._go(fn), ...extra }); }
  _talk(lines, options, { sheet = '', tag = t('Am Spieltisch') } = {}) {
    this.after = null;
    this.story.talk([...lines, ask(...options)], { sheet, tag, quick: lines.length === 1, done: () => { const f = this.after; this.after = null; if (f) f(); } });
  }

  // --- Wer sitzt am Tisch? -----------------------------------------------------------
  _sort() {
    const b = this.book, day = this.engine.clockDay;
    const rank = (m) => (m.per.worry ? 8 : 0) + (b.questOpen(m) ? 4 : 0) + (m.per.day !== day ? 2 : 0) + (m.type === 'soeldner' ? -1 : 0);
    return b.people.filter((m) => m.per && m.status !== 'haft' && m.status !== 'einsatz').sort((x, y) => rank(y) - rank(x) || x.loyal - y.loyal);
  }

  table(page = 0) {
    const b = this.book;
    b.ensure();
    const all = this._sort(), pages = Math.ceil(all.length / SHOWN), list = all.slice(page * SHOWN, page * SHOWN + SHOWN);
    if (!all.length) { this._talk([ERZ('Karten, Chips, vier leere Stühle. Gegen sich selbst gewinnt man selten.', 'Cards, chips, four empty chairs. You rarely win against yourself.')], [opt(t('Aufstehen'), t('Aufstehen'))]); return; }
    const html = `<div class="board-sheet"><h2>${t('Wer gerade da ist')}</h2><div class="board-list">${list.map((m) => {
      const k = b.known(m), role = CREW_ROLES.find((r) => r.id === m.role);
      return `<section>${portraitImg(m.name, {}, 32)}<h3>${esc(m.name)}</h3><p>${t('Treue {n} %', { n: Math.round(m.loyal) })} · ${role ? role.name : ''}${m.per.worry && m.per.worry.signs > 1 ? `<br><b>${t('wirkt unruhig')}</b>` : ''}${b.questOpen(m) ? `<br><b>${t('möchte dich um etwas bitten')}</b>` : ''}<br>${k.length ? esc(k.slice(0, 3).join(', ')) : t('Ihr habt noch nie richtig geredet.')}</p></section>`;
    }).join('')}</div></div>`;
    const opts = list.map((m) => this._o(m.name, () => this.chat(m.uid)));
    if (pages > 1) opts.push(this._o(t('Andere Leute'), () => this.table((page + 1) % pages)));
    this._talk([ERZ('Jemand mischt die Karten. Ein Stuhl ist frei.', 'Someone\'s shuffling the cards. There\'s a free chair.')], [...opts, opt(t('Aufstehen'), t('Aufstehen'))], { sheet: html });
  }

  // --- Ein Gespräch ----------------------------------------------------------------------
  _line(pair, m) { const s = this.book.text(pair, m); return { who: 'crew', t: [s, s] }; }

  chat(uid) {
    const b = this.book, m = b.member(uid), D = this.data;
    if (!m) { this.table(); return; }
    this.wear(m);
    const p = m.per, up = b.talked(m), T = p.traits.map((k) => D.TRAITS[k]), day = this.engine.clockDay;
    const pickOf = (list) => list[(day + p.met) % list.length];
    const lines = [this._line(pickOf(T[p.met % 2 ? 0 : 1].say), m)];
    if (up > 0) this.ui.toast(t('{name}: Treue {n} %', { name: m.name, n: Math.round(m.loyal) }), 'success');
    this.menu(m, lines);
  }

  menu(m, lines) {
    const b = this.book, p = m.per, D = this.data, quest = b.questOf(m), o = [];
    if (p.worry) o.push(this._o(t('Du bist in letzter Zeit anders. Was ist los?'), () => this.worry(m)));
    if (p.bond) o.push(this._o(this.book.text(['Wie läuft es mit {b}?', 'How are things with {b}?'], m), () => this.menu(m, [this._line(D.BONDS[p.bond.k].say, m)])));
    if (quest && p.met >= 2) o.push(this._o(t('Was willst du eigentlich, wenn das hier vorbei ist?'), () => this.quest(m)));
    if (b.s.quests[p.goal]?.uid === m.uid) lines = lines.concat([]);
    o.push(this._o(t('Jemand anderes'), () => this.table()), opt(t('Bis später'), t('Bis später')));
    this._talk(lines, o);
  }

  worry(m) {
    const b = this.book, w = m.per.worry, D = this.data;
    if (!w.real) {
      const line = D.HARMLESS[Math.floor(b.rnd() * D.HARMLESS.length)];
      b.settle(m, 'zuhoeren');
      this.menu(m, line);
      return;
    }
    const cost = b.bribe();
    const end = (how, good, bad) => () => {
      const ok = b.settle(m, how);
      sfx[ok ? 'cash' : 'error']();
      this.ui.toast(t('{name}: Treue {n} %', { name: m.name, n: Math.round(m.loyal) }), ok ? 'success' : 'error');
      this.menu(m, [ok ? good : bad]);
    };
    const C = (de, en) => ({ who: 'crew', t: [de, en] });
    this._talk([D.WORRY[w.kind], ICH('Und jetzt?', 'So what now?')], [
      this._o(t('Nimm das hier. ({sum})', { sum: eur(cost) }), end('geld', C('… Du hättest auch wegsehen können. Danke.', '… You could have looked away. Thanks.'), C('…', '…')), { cost }),
      this._o(t('Setz dich. Erzähl von vorn.'), end('zuhoeren', C('So lange hat mir hier noch keiner zugehört. Ich sag das Treffen ab.', 'Nobody here has ever listened to me that long. I\'ll call off the meeting.'), C('Schön, dass wir geredet haben. Es ändert nur nichts.', 'Good that we talked. It just doesn\'t change anything.'))),
      this._o(t('Denk gut nach, bevor du etwas Dummes tust.'), end('drohen', C('… Verstanden. Ich hab\'s verstanden.', '… Understood. I get it.'), C('Das war das Falsche. Das weißt du auch.', 'That was the wrong thing to say. You know it too.'))),
      this._o(t('Pack deine Sachen.'), () => { const res = this.engine.fireMember(m.uid); this.ui.toast(res.msg, res.ok ? 'info' : 'error'); this.ui.renderAll(); })
    ]);
  }

  quest(m) {
    const b = this.book, g = b.questOf(m), brief = { who: null, t: g.brief };
    this._talk([g.wish, brief], [this._o(t('Dann los. Jetzt gleich.'), () => this.start(m.uid)), this._o(t('Bald. Versprochen.'), () => this.menu(m, [{ who: 'crew', t: ['Kein Stress. Ich warte schon länger.', 'No rush. I\'ve been waiting a while already.'] }]))]);
  }

  start(uid) {
    const e = this.engine, w = this.world;
    if (e.state.wanted > 0) { sfx.error(); this.ui.toast(t('Erst die Verfolger abhängen'), 'error'); return; }
    const res = this.book.begin(uid);
    if (!res) return;
    this.wear(res.member);
    this.ui.closeJournal();
    if (w.hideout.active) w.hideout.leave();
    if (w.mode !== 'street') this.ui.setViewMode('street', true);
    sfx.alert();
    this.ui.toast(`${res.member.name}: ${res.job.name}`, 'info');
    const m = res.member, vip = res.job.steps.some((s) => s.who === 'crew' && s.type === 'escort');
    w.missions.start(res.job, { escorts: vip ? [] : [{ uid: m.uid, name: m.name, kampf: m.kampf, weapon: 'faust' }] });
    this.ui.renderAll();
  }

  // --- Rückblick nach einem Ende -------------------------------------------------------------
  review(fresh = false) {
    const res = endingSheet(this.engine, this.data.EPILOG);
    if (!res) return;
    if (fresh) sfx.levelUp();
    this.ui.closeJournal();
    this.story.talk([...res.lines, ERZ('Und Berlin macht einfach weiter. Du kannst es auch.', 'And Berlin simply carries on. So can you.')], { sheet: res.html, tag: t('Rückblick') });
  }

  static tab(ach, card) {
    const n = ach.count;
    return `<div class="section-title">${t('ERFOLGE')} · ${n} / ${ACHIEVEMENTS.length}</div><div class="card-desc">${t('Erfolge gelten auf diesem Gerät und für alle Spielstände.')}</div>` + ACHIEVEMENTS.slice().sort((x, y) => ach.has(y.id) - ach.has(x.id)).map((x) => {
      const on = ach.has(x.id), secret = x.hidden && !on;
      return card({ cls: `compact ${on ? '' : 'locked'}`, title: `${on ? '✔ ' : ''}${secret ? '???' : tx(x.name)}`, tag: on ? t('ERREICHT') : secret ? t('VERDECKT') : t('OFFEN'), tagClass: on ? 'green' : '', desc: secret ? t('Das findest du selbst heraus.') : tx(x.desc) });
    }).join('');
  }
}
