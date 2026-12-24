import { ERZ, ask, opt, tx } from '../data/story/dsl.js';
import { CAST } from '../data/story/cast.js';
import { COUP_CAST } from '../data/coups/index.js';
import { TALENTS } from '../engine/coup/book.js';
import { Scout } from '../engine/coup/scout.js';
import { installRaid } from '../engine/coup/raid.js';
import { sfx } from '../engine/sound.js';
import { portraitImg, faceOf } from './portrait.js';
import { eur, t } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Große Coups: Pinnwand im Hinterzimmer, Anruf bei neuer Gelegenheit, Start und Nachspiel.
// Die Pinnwand ist ein Blatt über dem Gesprächsfenster, die Planung läuft über dessen Antworten.
// ---------------------------------------------------------------------------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TAXI = 25;
const same = (s) => [s, s];

export class CoupUi {
  constructor({ world, engine, ui, story, data, rooms }) {
    Object.assign(this, { world, engine, ui, story, data, book: engine.coups, wait: 6, tick: 0 });
    Object.assign(CAST, COUP_CAST);
    this.book.load(data);
    // Schlagzeilen der Coups für Radio und Zeitung
    data.COUPS.forEach((c) => Object.entries(c.press).forEach(([k, z]) => { engine.street.data.NEWS[`coup_${c.id}_${k}`] = { r: [z[1]], z: [z] }; }));
    world.streetLife.scout = new Scout({ world, engine, found: (c, m) => this.found(c, m), closed: (c, m, why) => this.closed(m, why) });
    this.raid = installRaid(world, engine, rooms, {
      coup: () => this.book.active,
      talking: () => story.open,
      talk: (lines) => story.talk(lines),
      say: ([de, en], who) => ui.toast(`${who === 'partner' ? tx(CAST[this.book.active?.c.partner || 'nele'].name) : tx(CAST.wachmann.name)}: „${tx([de, en])}“`, who === 'partner' ? 'info' : 'error')
    });
    story.onHeist = (k) => this.raid.effect(k);
    world.missions.cb.coupStars = () => this.book.starsAfter();
    const prev = world.hideout.onSpot;
    world.hideout.onSpot = (act) => (act === 'pinnwand' ? this.board() : prev(act));
    ui.coupLine = () => this.quest();
  }

  // --- jedes Bild ------------------------------------------------------------------
  update(dt) {
    if ((this.tick -= dt) > 0) return;
    this.tick = 0.5;
    const b = this.book, w = this.world;
    b.settle();
    if (this.story.open || w.mode !== 'street' || w.missions.active || w.hideout.active || this.engine.isJailed() || this.engine.activeEvent) { this.wait = 4; return; }
    if (b.report) { const r = b.report; b.report = null; if (!r.quit) this.aftermath(r); return; }
    // Anruf, sobald eine Stufe eine neue Gelegenheit öffnet
    const c = b.list.find((x) => b.open(x) && !b.s.told.includes(x.id));
    if (!c || this.engine.state.wanted > 0 || (this.wait -= 0.5) > 0) return;
    if (c.tier === 1 && this.engine.clockDay < 2 && this.engine.state.respect < 15) return;
    b.s.told.push(c.id);
    sfx.alert();
    this.ui.toast(tx(c.call), 'info');
    this.engine.log(tx(c.call));
    this.ui.renderAll();
  }

  quest() {
    const b = this.book, c = b.available().find((x) => b.s.told.includes(x.id) && !b.run(x.id).done);
    if (!c) return '';
    const n = b.run(c.id).marks.length;
    return `<div class="qt-item qt-story" data-quest="coup">${portraitImg(`cast:${c.host}`, faceOf(CAST[c.host]), 32)}<div><b>${esc(tx(c.name))}</b><small>${n < c.marks.length ? t('{n} von {m} ausgespäht', { n, m: c.marks.length }) : t('Planen: Karte im Hinterzimmer')}</small></div></div>`;
  }

  // --- Ausspähen -------------------------------------------------------------------
  found(c, m) {
    const b = this.book, n = b.run(c.id).marks.length, ways = Object.keys(this.data.WAYS).filter((w) => this.data.WAYS[w].needs.includes(m.id) && b.wayOpen(c.id, w));
    const lines = [ERZ(...m.note), ERZ(...this.data.MARK_HELP[m.id])];
    if (ways.length) { const s = t('Neuer Weg möglich: {way}. {n} von {m} Stellen gefunden.', { way: tx(this.data.WAYS[ways[0]].name), n, m: c.marks.length }); lines.push(ERZ(s, s)); }
    this.story.talk(lines, { tag: tx(m.name) });
    this.engine.skipMinutes(8);
    this.ui.renderAll();
  }
  closed(m, why) {
    const s = why === 'fahndung' ? t('Mit der Polizei im Nacken sieht man sich nicht um.') : t('Gerade ist hier nichts zu sehen. Komm zwischen {a} und {b} Uhr wieder.', { a: m.hours[0], b: m.hours[1] });
    this.ui.toast(s, 'info');
  }

  // --- Pinnwand ----------------------------------------------------------------------
  _go(fn) { return { fx: { call: () => { this.after = fn; } } }; }
  _talk(line, options, sheet) {
    this.after = null;
    this.story.talk([ERZ(...line), ask(...options)], { sheet, quick: true, tag: t('Pinnwand'), done: () => { const f = this.after; this.after = null; if (f) f(); } });
  }
  _o(text, fn, extra = {}) { return opt(text, text, [], { ...this._go(fn), ...extra }); }

  board() {
    const b = this.book, open = b.list.filter((c) => b.open(c));
    const html = `<div class="board-sheet"><h2>${t('Große Dinger')}</h2><div class="board-list">${b.list.map((c) => {
      const r = b.run(c.id), rest = b.restDays(c), on = b.open(c);
      return `<section class="${on ? '' : 'zu'}">${on ? portraitImg(`cast:${c.host}`, faceOf(CAST[c.host]), 32) : ''}<h3>${on ? esc(tx(c.name)) : t('Ab Stufe {n}', { n: c.tier })}</h3><p>${!on ? '???' : rest ? t('Noch {n} Tage zu heiß', { n: rest }) : r.done ? t('{n}× erledigt, bestes Ergebnis {sum}', { n: r.done, sum: eur(r.best) }) : t('{n} von {m} ausgespäht', { n: r.marks.length, m: c.marks.length })}</p></section>`;
    }).join('')}</div></div>`;
    this._talk(['Rote Fäden, Fotos, ein Bierdeckel mit einem Grundriss. Woran arbeiten wir?', 'Red string, photos, a beer mat with a floor plan on it. What are we working on?'],
      [...open.slice().reverse().map((c) => this._o(tx(c.name), () => this.plan(c.id))), opt(t('Nichts davon'), t('Nichts davon'))], html);
  }

  _sheet(c) {
    const b = this.book, p = b.plan(c.id), r = b.run(c.id), risk = b.risk(c, p), D = this.data;
    const word = risk < 0.3 ? t('Überschaubar') : risk < 0.45 ? t('Heikel') : risk < 0.6 ? t('Gefährlich') : t('Wahnsinn');
    const crew = p.crew.map((u) => this.engine.member(u)).filter(Boolean);
    return `<div class="board-sheet"><h2>${esc(tx(c.name))}</h2><p class="board-brief">${esc(tx(c.brief))}</p>
      <div class="board-notes">${c.marks.map((m, i) => { const k = b.known(c.id, m.id); return `<section class="note n${i} ${k ? '' : 'leer'}"><h3>${esc(tx(m.name))}</h3><p>${k ? esc(tx(D.MARK_HELP[m.id])) : t('Noch nicht ausgespäht')}</p></section>`; }).join('')}</div>
      <dl class="board-plan"><div><dt>${t('Weg')}</dt><dd>${p.way ? esc(tx(D.WAYS[p.way].name)) : '–'}</dd></div>
        <div><dt>${t('Leute')}</dt><dd>${esc([tx(CAST[c.partner].name), ...crew.map((m) => m.name)].join(', '))}</dd></div>
        <div><dt>${t('Fluchtwagen')}</dt><dd>${esc(tx(D.CARS.find((x) => x.id === p.car).name))}</dd></div>
        <div><dt>${t('Uhrzeit')}</dt><dd>${esc(tx(D.TIMES.find((x) => x.id === p.time).name))}</dd></div>
        <div><dt>${t('Wetter')}</dt><dd>${esc(this.ui.weatherName(this.engine.weather.kind))}</dd></div>
        <div><dt>${t('Beute')}</dt><dd>${t('etwa {sum}', { sum: eur(Math.round(b.loot(c, p) / 100) * 100) })}${r.done ? ` (${t('Wiederholung')})` : ''}</dd></div>
        <div class="risk"><dt>${t('Risiko')}</dt><dd>${word} <span class="risk-bar" aria-hidden="true"><i style="width:${Math.round(risk * 100)}%"></i></span></dd></div></dl></div>`;
  }

  plan(id, line = null) {
    const b = this.book, c = b.coup(id), p = b.plan(id), missing = c.marks.filter((m) => !b.known(id, m.id)), rest = b.restDays(c);
    const o = [];
    if (p.way && !rest) o.push(this._o(t('Los geht es'), () => this.go(id)));
    if (Object.keys(this.data.WAYS).some((w) => b.wayOpen(id, w))) o.push(this._o(t('Weg wählen'), () => this.pickWay(id)));
    o.push(this._o(t('Leute aussuchen'), () => this.pickCrew(id)), this._o(t('Fluchtwagen wählen'), () => this.pick(id, 'car', this.data.CARS)), this._o(t('Uhrzeit wählen'), () => this.pick(id, 'time', this.data.TIMES)));
    if (missing.length) o.push(this._o(t('Mit dem Taxi hin und umsehen ({sum})', { sum: eur(TAXI) }), () => this.visit(c)));
    o.push(this._o(t('Zurück zur Wand'), () => this.board()));
    const say = line || (rest ? same(t('Dort ist es noch zu heiß. Warte {n} Tage.', { n: rest })) : missing.length === c.marks.length ? ['Noch steht hier nur der Name. Fahr hin und sieh dich um.', 'So far there\'s only a name. Go there and look around.']
      : p.way ? this.data.WAYS[p.way].desc : ['Die Wand füllt sich. Such dir einen Weg aus.', 'The wall is filling up. Choose a way in.']);
    this._talk(say, o, this._sheet(c));
  }

  pickWay(id) {
    const b = this.book, c = b.coup(id), W = this.data.WAYS;
    const o = Object.keys(W).filter((w) => b.wayOpen(id, w)).map((w) => this._o(tx(W[w].name), () => { b.setPlan(id, { way: w }); this.plan(id); }));
    const shut = Object.keys(W).filter((w) => !b.wayOpen(id, w)).map((w) => t('{way}: Es fehlt {list}.', { way: tx(W[w].name), list: b.missing(id, w).map((k) => tx(c.marks.find((m) => m.id === k).name)).join(', ') })).join(' ');
    this._talk(shut ? same(shut) : ['Alle drei Wege stehen offen. Selten genug.', 'All three ways are open. Rare enough.'], [...o, this._o(t('Zurück'), () => this.plan(id))], this._sheet(c));
  }

  pickCrew(id) {
    const b = this.book, c = b.coup(id), p = b.plan(id), can = b.candidates().sort((x, y) => p.crew.includes(y.uid) - p.crew.includes(x.uid) || y.kampf + y.geschick - x.kampf - x.geschick).slice(0, 7);
    const o = can.map((m) => { const on = p.crew.includes(m.uid); return this._o(`${on ? '✔ ' : ''}${m.name} · ${tx(TALENTS[m.role]?.name || ['Hilfe', 'Help'])}`, () => { b.toggleCrew(id, m.uid); this.pickCrew(id); }); });
    this._talk(can.length ? ['Höchstens drei. Jeder bekommt einen Anteil, und jeder kann draufzahlen.', 'Three at most. Everyone gets a cut, and everyone can end up paying.'] : ['Außer Nele hat gerade niemand Zeit. Zu zweit geht es auch.', 'Nobody but Nele is free right now. Two will do.'], [...o, this._o(t('Fertig'), () => this.plan(id))], this._sheet(c));
  }

  pick(id, key, list) {
    const b = this.book, c = b.coup(id), cur = b.plan(id)[key];
    const o = list.map((x) => this._o(`${x.id === cur ? '✔ ' : ''}${tx(x.name)}${x.cost ? ` (${eur(x.cost)})` : ''}`, () => { b.setPlan(id, { [key]: x.id }); this.plan(id, x.desc); }));
    this._talk(list.find((x) => x.id === cur).desc, [...o, this._o(t('Zurück'), () => this.plan(id))], this._sheet(c));
  }

  // In die Nähe des Ortes, nicht direkt davor
  _drop(place, dx, dz) {
    const w = this.world;
    if (w.hideout.active) w.hideout.leave();
    w.player.teleport(place.x + dx, place.z + dz);
    w.pendingSnap = true;
  }

  visit(c) {
    const e = this.engine;
    if (e.state.dirtyCash < TAXI) { sfx.error(); this.ui.toast(t('Du brauchst {sum}.', { sum: eur(TAXI) }), 'error'); return; }
    e.state.dirtyCash -= TAXI;
    this._drop(e.story.place(c.at), 20, 14);
    e.skipMinutes(25);
    sfx.cash();
    this.ui.toast(t('Fünf helle Zeichen, fünf Dinge zu sehen. Nimm dir Zeit.'), 'info');
  }

  go(id) {
    const e = this.engine, w = this.world, res = this.book.start(id);
    if (!res.ok) { sfx.error(); this.plan(id, same(res.msg)); return; }
    this.ui.closeJournal();
    this._drop(e.story.place(this.book.active.c.at), 150, 90);
    sfx.alert();
    this.ui.toast(res.waited ? t('Ihr wartet, bis es so weit ist. {name} beginnt.', { name: res.job.name }) : t('{name} beginnt.', { name: res.job.name }), 'info');
    w.missions.start(res.job, { escorts: e.escortsFor(res.job).concat(this.book.active.p.crew.map((u) => e.member(u)).filter(Boolean).map((m) => ({ uid: m.uid, name: m.name, kampf: m.kampf, weapon: e.state.tier >= 3 ? 'pistole' : 'faust' }))).slice(0, 4) });
    this.ui.renderAll();
  }

  // --- Nachspiel ----------------------------------------------------------------------
  aftermath(r) {
    const c = this.book.coup(r.id), row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const html = r.net ? `<div class="board-sheet"><h2>${esc(tx(c.name))}</h2><dl class="board-plan">${row(t('Beute'), eur(r.gross))}${row(tx(CAST[c.partner].name), `– ${eur(r.partner)}`)}${r.crew ? row(t('Anteil der Leute'), `– ${eur(r.crew)}`) : ''}${row(t('Für dich'), `<b>${eur(r.net)}</b>`)}${row(t('Respekt'), `+${r.respect}`)}</dl>${r.hurt.length ? `<ul>${r.hurt.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>` : '';
    this.story.talk(c.after[r.kind], { sheet: html, tag: t('Telefon') });
  }
}
