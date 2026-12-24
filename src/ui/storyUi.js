import { Dialog } from './dialog.js';
import { Speech } from './speech.js';
import { portraitImg, FACES, faceOf } from './portrait.js';
import { CONTACTS } from '../data/streetCatalog.js';
import { StoryFolk } from '../engine/storyFolk.js';
import { tx, ask, opt, ERZ } from '../data/story/dsl.js';
import { CAST, CONTACT_CAST } from '../data/story/cast.js';
import { PERKS } from '../data/story/perks.js';

import { minuteOfDay } from '../engine/gameClock.js';
import { sfx } from '../engine/sound.js';
import { t, eur } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Verbindet Geschichten mit Oberfläche und Welt: Gespräche, Start und Unterbrechung,
// Akte-Kapitel, Taxi zu fernen Orten, Warten im Hinterzimmer, Kontakte auf der Straße.
// ---------------------------------------------------------------------------
// Lena zeigt sich erst im Lauf ihrer Geschichte
CONTACTS.forEach((c) => { const who = CONTACT_CAST[c.id]; if (who) FACES.set(c.name.split(' (')[0], faceOf(CAST[who === 'lena' ? 'lena_stimme' : who])); });

const TAXI = 40;
const SKIP_FROM = 3000, SKIP_AFTER = 300, SKIP_TO = 900;   // Meter: lange Fahrt, Angebot nach, Rest nach dem Vorspulen
const TAXI_FROM = 1300;       // ab dieser Entfernung (Meter) bietet sich ein Taxi an
const OWN_WAY = ['deliver', 'race', 'drive'];   // hier fährt man selbst, solange ein Wagen bereitsteht
const WEATHER_TXT = { klar: t('klarem Himmel'), bewoelkt: t('bedecktem Himmel'), regen: t('Regen'), gewitter: t('Gewitter'), nebel: t('Nebel'), schnee: t('Schnee') };
const hh = (h) => `${String(h).padStart(2, '0')}:00`;

export function needText(need) {
  const parts = [];
  if (need?.since) parts.push(t('an einem späteren Tag'));
  if (need?.hours) parts.push(t('zwischen {a} und {b} Uhr', { a: hh(need.hours[0]), b: hh(need.hours[1]) }));
  if (need?.weather) parts.push(t('bei {w}', { w: need.weather.map((w) => WEATHER_TXT[w]).join(` ${t('oder')} `) }));
  return parts.join(', ');
}

export class StoryUi {
  // bossFace(): Porträtmerkmale der eigenen Figur
  constructor({ engine, world, ui, bossFace }) {
    Object.assign(this, { engine, world, ui });
    this.book = engine.story;
    this.dialog = new Dialog({
      boss: () => ({ name: engine.state.bossName, face: bossFace() }),
      onToggle: (open) => { if (open) this.speech.clear(); world.keys.clear(); world.fireHeld = false; if (ui.shell) ui.shell._syncPause(); }
    });
    this.speech = new Speech(world);
    this.folk = new StoryFolk(world);
    world.streetLife.folk = this.folk;
    world.cb.onPadPaused = (pressed) => this.dialog.pad(pressed);
    world.hideout.onWait = () => this.waitMenu();
    world.hideout.onMirror = () => ui.openMirror();
    world.hideout.flags = () => this.book.s.flags;
    world.hideout.secrets = () => engine.secrets;
    this._runnerCallbacks();
  }

  get open() { return this.dialog.open; }

  // Texte und Orte nachladen; das Spiel läuft auch ohne sie
  load() { return (this.ready = this._load()); }

  async _load() {
    const [data, { RESIDENTS, RESIDENT_CAST }] = await Promise.all([import('../data/story/index.js'), import('../data/street/residents.js')]);
    this.book.attach(data);
    const mine = (a, f) => (f.arc ? a.id === f.arc : Boolean(f.contact) && a.contact === f.contact);
    Object.assign(CAST, RESIDENT_CAST);
    this.folk.attach([...data.FOLK, ...RESIDENTS], {
      book: this.book,
      say: (at, pair) => this.speech.say(at, tx(pair)),
      storyFor: (f) => (this.engine.isJailed() ? null : this.book.arcs.find((a) => mine(a, f) && this.book.status(a) === 'offen')?.id || null),
      waitsAt: (f) => {
        const a = this.book.arcs.find((x) => mine(x, f) && this.book.status(x) === 'offen');
        const st = a && this.book.currentStep(a);
        return st && st.who === f.who ? st.at : null;
      },
      start: (id) => this.start(id),
      met: (f, s) => this._met(f, s),
      greet: (n) => this._greet(n),
      resident: (n) => this._resident(n)
    });
    this.ui.renderAll();
  }

  _talkBook() { return { test: (c) => this.book.test(c), apply: (f) => { if (f && f.call) return f.call(); if (f && f.coup) this.engine.coups.apply(f.coup); if (f && f.heist) this.onHeist?.(f.heist); return this.book.apply(f); }, canPay: (n) => this.book.canPay(n) }; }

  // Freies Gespräch außerhalb eines Auftrags
  talk(lines, opts = {}) { this.dialog.start(lines, this._talkBook(), opts); }

  _runnerCallbacks() {
    const cb = this.world.missions.cb, { book } = this;
    Object.assign(cb, {
      tx,
      place: (id) => book.place(id),
      test: (c) => book.test(c),
      needMet: (n) => book.needMet(n),
      setFlag: (k, v) => book.apply({ set: { [k]: v } }),
      flagValue: (k) => book.s.flags[k],
      castName: (who) => tx(CAST[who]?.name),
      say: (at, text) => this.speech.say(at, text, 1.8),
      choiceLines: (st) => book.choiceLines(st),
      talk: ({ lines, step, room }, done) => {
        const h = this.world.hideout;
        if (room) { h.staged = true; h.enter(room); }
        this.dialog.start(lines, this._talkBook(), {
          tag: !step.at && step.phone ? t('Telefon') : '',
          done: () => { if (room) { h.staged = false; h.leave(); } done(); }
        });
      },
      onCheckpoint: (i) => book.checkpoint(i),
      onPauseStory: (step) => {
        book.interrupt();
        this.ui.toast(t('Weiter geht es {need}. Im Hinterzimmer an der Sonnenallee kannst du die Zeit absitzen.', { need: needText(step.need) }), 'info');
        this.engine.save('auto');
        this.ui.renderAll();
      }
    });
  }

  // Neues Spiel: Hassans erstes Kapitel beginnt von selbst und führt in die Steuerung ein
  async beginIntro({ near = false } = {}) {
    try { await this.ready; } catch { return; }
    const p = this.book.place('intro_hassan'), w = this.world;
    if (!p) return;
    if (near) {
      w.player.teleport(p.x + 15, p.z + 11);
      w.pendingSnap = true;
    }
    this.start('hassan');
  }

  start(id) {
    const { engine: e, world: w } = this;
    if (e.isJailed() || w.missions.active || e.activeJob) return;
    if (e.state.wanted > 0) { sfx.error(); this.ui.toast(t('Erst die Verfolger abhängen'), 'error'); return; }
    const res = this.book.begin(id);
    if (!res) return;
    this._asked = null;
    this.ui.closeJournal();
    if (w.mode !== 'street') this.ui.setViewMode('street', true);
    if (w.hideout.active) w.hideout.leave();
    this.book.s.tracked = id;
    if (this.book.arc(id).week && this.onWeek) this.onWeek();
    sfx.alert();
    this.ui.toast(`${tx(this.book.arc(id).title)}: ${res.job.name}`, 'info');
    w.missions.start(res.job, { from: res.from, escorts: e.escortsFor(res.job) });
    this.ui.renderAll();
  }

  // --- jedes Bild ---------------------------------------------------------------
  update(dt, elapsed) {
    const w = this.world, street = w.mode === 'street' && !w.hideout.active;
    this.speech.update(this.open ? 0 : dt, street && !this.ui.journalOpen, this.ui._hint ? 62 : 0);
    this.folk.update(w.paused ? 0 : dt, elapsed, street);
    if (street && !this.open && !w.paused) { this._offerTaxi(); this._offerSkip(); }
  }

  // Ferne Ziele: einmal je Ziel ein Taxi anbieten. Nicht, wenn man den Wagen daneben fahren soll
  _offerTaxi() {
    const w = this.world, a = w.missions.active;
    if (!a || !a.job.story || !a.target || !a.target.id || a.talking || this._asked === a.target.id) return;
    if (w.player.inVehicle || a.dist < TAXI_FROM || this.engine.state.wanted > 0) return;
    if (a.step.type === 'escort' && a.phase !== 'hin') return;
    const p = w.player.pos, car = w.player.parked;
    // Eine Fahrt mit gestelltem Wagen beginnt nach Krankenhaus oder Haft wieder da, wo sie losging
    const back = OWN_WAY.includes(a.step.type) && a.step.ride ? this._startOf(a) : null;
    if (OWN_WAY.includes(a.step.type) && a.step.ride && !back) return;
    if (!back && OWN_WAY.includes(a.step.type) && car && Math.hypot(car.x - p.x, car.z - p.z) < 200) return;
    this._asked = a.target.id;
    const to = back || a.target.id, place = this.book.place(to), km = Math.hypot(place.x - p.x, place.z - p.z) / 1000;
    this.talk([
      ERZ(`${place.name[0]}. Das sind ${km.toFixed(1).replace('.', ',')} Kilometer.`, `${place.name[1]}. That's ${km.toFixed(1)} kilometres.`),
      ask(opt('Taxi rufen', 'Call a taxi', [], { cost: back || this.engine.mods().freeTaxi ? 0 : TAXI, fx: { ride: to } }), opt('Ich komm schon hin', 'I\'ll get there myself'))
    ]);
    const go = this.dialog.done;
    this.dialog.done = () => {
      if (go) go();
      if (this.book.ride) { this.book.ride = null; this._ride(place, km); }
    };
  }

  // Lange Fahrten: Nach den ersten Metern kann man bis kurz vors Ziel vorspulen. Wer nach Haft oder
  // Krankenhaus noch einmal losfährt, bekommt das Angebot sofort.
  _offerSkip() {
    const w = this.world, a = w.missions.active, p = w.player;
    if (!a || !a.job.story || !a.target || !p.inVehicle || w.pendingSnap) return;
    // Auch der Weg zum nächsten Gespräch zählt; nur wo die Strecke selbst die Aufgabe ist, bleibt sie ganz
    if (['race', 'tail', 'chase', 'evade'].includes(a.step.type) || (a.step.type === 'escort' && a.phase !== 'hin')) return;
    if (!a.target.id && !['drive', 'deliver'].includes(a.step.type)) return;
    if (a.step.type === 'deliver' && !a.inRide) return;
    const key = `${a.job.story}:${a.job.name}:${a.stepIdx}`, q = p.pos;
    if (this._trip?.a !== a || this._trip.key !== key) this._trip = { a, key, far: 0, way: 0, x: q.x, z: q.z, asked: false };
    const trip = this._trip, step = Math.hypot(q.x - trip.x, q.z - trip.z);
    if (step < 60) trip.way += step;
    Object.assign(trip, { x: q.x, z: q.z, far: Math.max(trip.far, a.dist || 0) });
    this._known ||= new Set();
    if (trip.asked || trip.far < SKIP_FROM || a.dist < SKIP_TO * 1.6 || trip.way < (this._known.has(key) ? 30 : SKIP_AFTER)) return;
    if (this.engine.state.wanted >= 1) return;       // ab einem vollen Stern erst abhängen; Blechschaden zählt nicht
    trip.asked = true;
    this._known.add(key);
    const km = (a.dist / 1000).toFixed(1);
    this.talk([
      ERZ(`Noch ${km.replace('.', ',')} Kilometer.`, `${km} kilometres to go.`),
      ask(opt('Vorspulen bis kurz vors Ziel', 'Skip ahead to just before the destination', [], { fx: { ride: 'skip' } }), opt('Selbst fahren', 'Drive it myself'))
    ]);
    const go = this.dialog.done;
    this.dialog.done = () => {
      if (go) go();
      if (this.book.ride) { this.book.ride = null; this._skip(a); }
    };
  }

  // Wagen, Fracht und Schäden bleiben, wie sie sind; nur Weg und Uhr rücken vor
  _skip(a) {
    const w = this.world, p = w.player, to = a.target;
    if (w.missions.active !== a || !to || !p.inVehicle) return;
    const dx = p.pos.x - to.x, dz = p.pos.z - to.z, d = Math.hypot(dx, dz);
    if (d <= SKIP_TO) return;
    if (w.go) w.go.stop();
    p.face(p.heading);
    p.teleport(to.x + dx / d * SKIP_TO, to.z + dz / d * SKIP_TO);
    w.snapToward = { x: to.x, z: to.z };
    w.pendingSnap = true;
    this.engine.skipMinutes(4 + (d - SKIP_TO) / 1000 * 2);
  }

  // Ort des Abschnitts davor, falls man weit davon entfernt ist und von dort aus kürzer fährt
  _startOf(a) {
    const prev = a.job.steps.slice(0, a.stepIdx).reverse().map((s) => s.at || s.from).find((id) => typeof id === 'string' && this.book.place(id));
    if (!prev) return null;
    const q = this.book.place(prev), p = this.world.player.pos;
    const far = Math.hypot(q.x - p.x, q.z - p.z), way = Math.hypot(q.x - a.target.x, q.z - a.target.z);
    return far > TAXI_FROM && way < a.dist ? prev : null;
  }

  _ride(place, km) {
    const w = this.world;
    // ein paar Schritte vor dem Ziel aussteigen
    w.player.teleport(place.x + 22, place.z + 14);
    w.pendingSnap = true;
    this.engine.skipMinutes(6 + km * 2);
    sfx.cash();
  }

  // --- Warten im Hinterzimmer -----------------------------------------------------
  waitMenu() {
    const e = this.engine, { book } = this;
    const waits = book.open().filter((a) => book.status(a) === 'wartet').sort((a, b) => Boolean(b.week) - Boolean(a.week)).map((a) => {
      const need = book.currentNeed(a), min = book.waitFor(a);
      return min === null ? null : { min, de: tx(a.title), need: needText(need) };
    }).filter(Boolean);
    const until = (h) => { const now = minuteOfDay(e.clock); const d = h * 60 - now; return d > 20 ? d : d + 1440; };
    const wait = (label, min) => opt(label, label, [], { fx: { wait: min } });
    const opts = [
      ...waits.slice(0, 4).map((x) => wait(t('{story}: warten, {need}', { story: x.de, need: x.need }), x.min)),
      wait(t('Bis zum Morgen (07:00)'), until(7)), wait(t('Bis zum Mittag (12:00)'), until(12)), wait(t('Bis zum Abend (20:00)'), until(20)), wait(t('Bis in die Nacht (23:00)'), until(23)),
      opt(t('Doch nicht'), t('Doch nicht'))
    ];
    const line = t('Das Sofa hat schon bessere Tage gesehen. Wie lange willst du warten?');
    this.talk([ERZ(line, line), ask(...opts)], {
      done: () => {
        const min = book.wait;
        book.wait = null;
        if (!min) return;
        e.skipMinutes(min);
        const hours = min / 60;
        this.ui.toast(hours >= 48 ? t('{n} Tage später.', { n: Math.round(hours / 24) }) : t('{n} Stunden später.', { n: Math.max(1, Math.round(hours)) }), 'info');
        this.ui.renderAll();
      }
    });
  }

  // Eigenen Wagen aus einer Geschichte neben die Figur stellen
  fetchCar(id) {
    const e = this.engine, w = this.world, car = e.state.garage.find((g) => g.id === id);
    if (!car || w.missions.active || e.isJailed() || e.state.wanted > 0) return;
    this.ui.closeJournal();
    if (w.mode !== 'street') this.ui.setViewMode('street', true);
    if (w.hideout.active) w.hideout.leave();
    w.missions.giveRide(car);
    e.skipMinutes(10);
    sfx.door();
    this.ui.toast(t('{car} steht neben dir.', { car: tx(car.name) }), 'info');
  }

  // Zufällige Begegnungen zählen höchstens einmal je Spieltag
  _met(f, s) {
    if (!f.count) return;
    const flags = this.book.s.flags, key = `${f.count}_${s.at}`;
    if (flags[key]) return;
    this.book.apply({ set: { [key]: true }, add: { [f.count]: 1 } });
  }

  // Bewohner: grüßen, meiden oder verraten einen, je nach Ruf in ihrem Bezirk
  _greet(n) {
    const f = n.f, e = this.engine, mood = e.street.mood(f.d), s = e.street.s, name = tx(CAST[f.who].name);
    n.avoid = mood === 'schlecht';
    if (mood === 'gut') { this.speech.say(n, tx(f.gut)); return; }
    if (mood !== 'schlecht') return;
    this.speech.say(n, tx(f.schlecht));
    // höchstens einmal am Tag, und nur, wenn die Polizei einen ohnehin kennt
    if (!f.petzt || e.state.heat < 25 || e.state.wanted > 0 || s.folk.petze === e.clockDay) return;
    s.folk.petze = e.clockDay;
    e.addWanted(1);
    sfx.alert();
    this.ui.toast(t('{name} hat dich erkannt und die Polizei gerufen.', { name }), 'error');
  }

  // Aktionstaste: bei gutem Ruf einmal am Tag ein Hinweis, bei schlechtem kein Wort
  _resident(n) {
    const f = n.f, b = this.engine.street, mood = b.mood(f.d);
    if (mood === 'schlecht') { this.speech.say(n, tx(f.schlecht)); return true; }
    const x = f.tip && mood === 'gut' && b.s.folk[f.who] !== this.engine.clockDay && b.data && b.s.shocks[0];
    if (!x) return false;
    b.s.folk[f.who] = this.engine.clockDay;
    this.speech.say(n, b.shockText(x), 7);
    return true;
  }

  // Nachrichten aus den Geschichten laufen einmal im Autoradio
  radio() {
    const n = this.book.s.news.find((x) => !x.heard);
    if (!n) return;
    n.heard = true;
    this.ui.toast(`${t('Radio')}: ${tx(n.t)}`, 'info');
  }

  // --- Anzeige ------------------------------------------------------------------
  hint() {
    const n = this.folk.hint();
    if (!n) return null;
    return { action: 'interact', text: n.who === 'haendler' ? t('Preise ansehen') : t('Mit {name} reden', { name: tx(CAST[n.who].name) }), anchor: { x: n.x, y: 4.4, z: n.z } };
  }

  nextPlace(arc) {
    const st = this.book.currentStep(arc);
    const id = st && (st.at || st.from || (st.points && st.points[0]));
    const start = arc.contact && !id ? this.folk.folk.find((f) => f.contact === arc.contact) : null;
    const spot = start && this.folk.spotOf(start);
    return this.book.place(id || (spot && spot.at));
  }

  // Punkt für die Minikarte: verfolgte oder erste offene Geschichte
  marker() {
    if (this.world.missions.active || !this.book.arcs.length) return null;
    const arc = this.book.arc(this.book.s.tracked);
    const a = arc && this.book.status(arc) === 'offen' ? arc : this.book.arcs.find((x) => this.book.status(x) === 'offen');
    return a ? this.nextPlace(a) : null;
  }

  quest() {
    if (!this.book.arcs.length) return '';
    return this.book.open().slice(0, 2).map((a) => {
      const c = a.chapters[this.book.progress(a.id).ch];
      return `<div class="qt-item qt-story" data-quest="story">${this._face(a, 32)}<div><b>${tx(c.title)}</b><small>${tx(a.title)}</small></div></div>`;
    }).join('');
  }

  _face(arc, size) {
    const known = CONTACT_CAST[arc.contact] || arc.who;
    const who = arc.hidden && !this.book.test(arc.hidden.until) ? arc.hidden.who : known;
    return portraitImg(`cast:${who}`, faceOf(CAST[who]), size);
  }

  tab(card) {
    const { book, engine: e } = this;
    if (!book.arcs.length) return `<div class="card-desc">${t('Die Geschichten werden geladen …')}</div>`;
    const busy = Boolean(this.world.missions.active) || e.isJailed();
    const by = { offen: [], wartet: [], fertig: [], spaeter: [] };
    book.arcs.forEach((a) => {
      const s = book.status(a), p = book.progress(a.id);
      if (s === 'zu') { if (p.ch > 0) by.spaeter.push(a); } else by[s].push(a);
    });
    const diary = (a) => book.diary(a).map((c) => `<div class="story-ch ${c.past ? 'past' : ''}"><b>${c.past ? '✔' : '○'} ${c.title}</b>
      ${c.lines.map((l) => `<p>${l}</p>`).join('')}${c.picks.map((x) => `<p class="story-pick">${t('Entschieden: {x}', { x })}</p>`).join('')}</div>`).join('');
    const one = (a, s) => {
      const p = book.progress(a.id), place = this.nextPlace(a), need = book.currentNeed(a), tracked = book.s.tracked === a.id;
      const tag = { offen: p.step ? t('LÄUFT') : t('OFFEN'), wartet: t('WARTET'), spaeter: t('SPÄTER') }[s];
      const info = [];
      if (place && s !== 'spaeter') info.push(t('Nächster Ort: {place}', { place: tx(place.name) }));
      if (needText(need)) info.push(t('Geht nur {need}', { need: needText(need) }));
      if (s === 'spaeter') info.push(t('Meldet sich, wenn du weitergekommen bist.'));
      return card({
        title: tx(a.title), tag: `${tag} · ${t('Kapitel {n} von {m}', { n: p.ch + 1, m: a.chapters.length })}`, tagClass: s === 'offen' ? 'gold' : '', cls: `${s === 'offen' ? 'highlight' : ''} story-card`,
        desc: info.join('<br>'), body: `<div class="story-top">${this._face(a, 48)}<div class="story-diary">${diary(a)}</div></div>`,
        actions: s === 'spaeter' ? '' : `<button class="px-btn primary" data-act="story" data-id="${a.id}" ${busy || s !== 'offen' ? 'disabled' : ''}>${p.step ? t('WEITERMACHEN') : t('STARTEN')}</button>
          <button class="px-btn ${tracked ? 'active' : ''}" data-act="track" data-id="${a.id}">${tracked ? t('WIRD VERFOLGT') : t('VERFOLGEN')}</button>`
      });
    };
    let html = `<div class="section-title">${t('GESCHICHTEN')}</div>`;
    const live = [...by.offen.map((a) => one(a, 'offen')), ...by.wartet.map((a) => one(a, 'wartet')), ...by.spaeter.map((a) => one(a, 'spaeter'))];
    html += live.join('') || `<div class="card-desc">${t('Gerade will niemand etwas Persönliches von dir. Erledige Aufträge und halte die Augen offen.')}</div>`;
    const perks = e.state.story.perks.filter((id) => PERKS[id]);
    if (perks.length) {
      html += `<div class="section-title">${t('WAS BLEIBT')}</div>`;
      html += perks.map((id) => {
        const d = PERKS[id].daily || {}, sum = (d.dirty || 0) + (d.clean || 0) - (d.cost || 0);
        return card({ title: tx(PERKS[id].name), tag: sum ? t('{v} je Runde', { v: `${sum > 0 ? '+' : ''}${eur(sum)}` }) : '', tagClass: sum > 0 ? 'green' : 'red', cls: 'compact', desc: tx(PERKS[id].desc) });
      }).join('');
    }
    const cars = e.state.garage;
    if (cars.length) {
      html += `<div class="section-title">${t('DEINE WAGEN')}</div>`;
      html += cars.map((g) => card({
        title: tx(g.name), cls: 'compact', desc: t('Deine Leute stellen ihn dir vor die Tür. Verkaufen kannst du ihn nicht.'),
        actions: `<button class="px-btn" data-act="garage" data-id="${g.id}" ${busy || e.state.wanted > 0 ? 'disabled' : ''}>${t('VORFAHREN LASSEN')}</button>`
      })).join('');
    }
    if (by.fertig.length) {
      html += `<div class="section-title">${t('ABGESCHLOSSEN')}</div>`;
      html += by.fertig.map((a) => card({ title: tx(a.title), tag: t('ABGESCHLOSSEN'), tagClass: 'green', cls: 'story-card', actions: a.week ? `<button class="px-btn" data-act="ending">${t('RÜCKBLICK')}</button>` : '', body: `<div class="story-top">${this._face(a, 48)}<div class="story-diary">${diary(a)}</div></div>` })).join('');
    }
    return html;
  }

  action(act, id) {
    if (act === 'story') this.start(id);
    if (act === 'ending' && this.ui.onEnding) this.ui.onEnding();
    if (act === 'garage') this.fetchCar(id);
    if (act === 'track') { sfx.click(); this.book.s.tracked = this.book.s.tracked === id ? null : id; this.ui.renderRightPanel(true); }
  }
}
