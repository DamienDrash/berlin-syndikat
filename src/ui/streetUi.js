import { ERZ, ask, opt, tx } from '../data/story/dsl.js';
import { CAST } from '../data/story/cast.js';
import { TRADERS, feastOn, marketsOn, yearDay, YEAR, FEASTS } from '../data/street/calendar.js';
import { HEAD, WEAR, CARRY } from '../engine/iso/figureStyle.js';
import { sfx } from '../engine/sound.js';
import { eur, t } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Oberfläche der lebendigen Straße: Durchsagen im Autoradio, Morgenzeitung, Schwarzmarkt und was man in den
// Räumen der Bekannten tun kann. Alles läuft über das Gesprächsfenster, damit Tastatur, Maus, Gamepad und
// Touch ohne eigenen Code gehen; Zeitung und Preistafel sind ein Blatt (sheet) darüber.
// ---------------------------------------------------------------------------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TRADER = { name: ['Schwarzmarkt', 'Black market'], look: { skin: '#c68e5f', hair: '#2b1d14', top: '#2f3a4f', pants: '#3b2f26', shoes: '#1f1410', accent: '#f2bd48', style: [HEAD.MUETZE, WEAR.MANTEL, CARRY.TASCHE] }, face: { skin: '#c68e5f', hair: '#2b1d14', shirt: '#2f3a4f', hairStyle: 'kappe', beard: true, shades: false, scar: false } };
const LOT = 5;                                  // Stück je Kauf
const RIDES = ['hassan_kiosk', 'kotti', 'alex', 'kanzlei', 'boxkeller', 'taxizentrale', 'marzahn', 'spandau'];
const say = (who, de, en) => ({ who, t: [de, en] });
const pick = (l) => l[Math.floor(Math.random() * l.length)];

export class StreetUi {
  constructor({ world, engine, ui, story }) {
    Object.assign(this, { world, engine, ui, story, book: engine.street });
    this.next = 9;                              // Sekunden bis zur nächsten Durchsage
    this.line = 0;
    const el = this.el = document.createElement('div');
    el.id = 'radio-line';
    el.className = 'paper-box hidden';
    el.setAttribute('role', 'status');
    (document.getElementById('game-root') || document.body).appendChild(el);
    world.hideout.onSpot = (act) => this.spot(act);
    this.traders();
  }

  // --- Radio --------------------------------------------------------------------
  update(dt) {
    const pl = this.world.player;
    const off = !(sfx.station >= 1 && sfx.station <= 4);   // Funkscanner, Mixtape und „Radio aus“ senden nichts
    const on = Boolean(pl.inVehicle) && pl.inVehicle !== 'bike' && this.world.mode === 'street' && !off && !sfx.special;
    if (this.line > 0 && ((this.line -= dt) <= 0 || !on)) { this.line = 0; this.el.classList.add('hidden'); }
    if (!on) { this.next = Math.max(this.next, 6); return; }
    if (this.line > 0 || (this.next -= dt) > 0) return;
    const b = this.book.bulletin(this.world.streetLife.scenes?.jammed || null);
    this.next = 38 + Math.random() * 30;
    if (!b) return;
    const secs = sfx.announce(b.text, b.kind);
    this.line = Math.max(secs, 4) + 1.5;
    this.el.innerHTML = `<b>${esc(this.ui.radioName || t('Radio'))} · ${esc(KIND()[b.kind])}</b><span>${esc(b.text)}</span>`;
    this.el.classList.remove('hidden');
  }

  // --- Morgenzeitung --------------------------------------------------------------
  paper() {
    const p = this.book.paper(), day = this.engine.clockDay, items = p ? p.items.slice() : [];
    const feast = feastOn(day) || feastOn(day + 1), markets = marketsOn(day);
    if (!items.length) items.push({ head: tx(['Nichts passiert', 'Nothing happened']), sub: tx(['Die Redaktion hat zweimal nachgesehen.', 'The newsroom checked twice.']) });
    const w = this.engine.weather, soon = FEASTS.map((f) => ({ f, d: (f.from - yearDay(day) + YEAR) % YEAR })).sort((a, b) => a.d - b.d)[0];
    const [top, ...rest] = items;
    const html = `<article class="news-sheet"><header><h2>${tx(['Berliner Morgenblatt', 'Berlin Morning Sheet'])}</h2><p>${tx(['Tag', 'Day'])} ${day} · ${tx(['Unabhängig, soweit möglich', 'Independent, where possible'])} · 1,20 €</p></header>
      <section class="news-top"><h3>${esc(top.head)}</h3><p>${esc(top.sub)}</p></section>
      <div class="news-cols">${rest.map((x) => `<section${x.mine ? ' class="mine"' : ''}><h4>${esc(x.head)}</h4><p>${esc(x.sub)}</p></section>`).join('')}</div>
      <footer><span>${tx(['Wetter', 'Weather'])}: ${esc(this.ui.weatherName(w.kind))}</span>
      <span>${markets.length ? `${tx(['Märkte', 'Markets'])}: ${markets.map((m) => esc(tx(m.name))).join(' · ')}` : tx(['Heute kein Markt', 'No market today'])}</span>
      <span>${feast ? esc(tx(feast.news)) : `${esc(tx(soon.f.name))} ${tx(['in', 'in'])} ${soon.d} ${soon.d === 1 ? tx(['Tag', 'day']) : tx(['Tagen', 'days'])}`}</span></footer></article>`;
    if (this.book.s.paper) this.book.s.paper.read = true;
    const mine = items.filter((x) => x.mine).length;
    const line = mine > 1 ? ['Zwei Schlagzeilen, und bei beiden warst du dabei. Dein Name steht nirgends. Noch.', 'Two headlines, and you were there for both. Your name isn\'t in them. Yet.']
      : mine ? ['Du kennst die Geschichte. Die Zeitung kennt nur die Hälfte.', 'You know this story. The paper only knows half.'] : ['Kein Wort über dich. Das ist die beste Sorte Zeitung.', 'Not a word about you. The best kind of paper.'];
    this.story.talk([ERZ(...line)], { sheet: html });
  }

  // --- Schwarzmarkt ---------------------------------------------------------------
  traders() {
    const at = Object.entries(TRADERS).map(([d, place]) => ({ who: 'haendler', trader: d, spots: [{ at: place, hours: [0, 24] }], greet: [{ t: ['Ankauf, Verkauf, kein Bon.', 'Buying, selling, no receipts.'] }], lines: [] }));
    CAST.haendler = TRADER;
    this.story.ready?.then(() => { this.story.folk.folk.push(...at); this.story.folk.cb.trade = (d) => this.market(d, 'haendler'); });
  }

  market(d, who) {
    const b = this.book, e = this.engine, goods = b.goods, today = b.today;
    if (!goods.length) return;
    const rows = goods.map((g) => {
      const now = b.price(g.id, d), was = b.price(g.id, d, today - 1), best = b.overview(g.id)[0], low = b.overview(g.id).slice(-1)[0], diff = Math.round((now / was - 1) * 100);
      return `<tr><th scope="row">${esc(tx(g.name))}</th><td>${eur(b.buyPrice(g.id, d))}</td><td>${eur(b.sellPrice(g.id, d))}</td><td class="${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}">${diff > 0 ? '▲' : diff < 0 ? '▼' : '='} ${Math.abs(diff)} %</td><td>${b.s.stock[g.id] || 0}</td><td class="where">${eur(best.price)}<small>${esc(best.name)}</small></td><td class="where">${eur(low.price)}<small>${esc(low.name)}</small></td></tr>`;
    }).join('');
    const news = b.s.shocks.map((x) => `<li>${esc(b.shockText(x))}</li>`).join('');
    const html = `<div class="market-sheet"><h2>${t('Preise in {name}', { name: esc(b.districtName(d)) })}</h2>
      <div class="market-scroll"><table><thead><tr><th></th><th>${t('Kaufen')}</th><th>${t('Verkaufen')}</th><th>${t('Seit gestern')}</th><th>${t('Du hast')}</th><th>${t('Am teuersten')}</th><th>${t('Am billigsten')}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p>${t('Bargeld {cash} · Platz {n} von {m}', { cash: eur(e.state.dirtyCash), n: b.carried, m: b.capacity })}</p>${news ? `<ul>${news}</ul>` : ''}</div>`;
    const deal = (g, n) => () => { const r = b.trade(g.id, d, n); if (r.ok) sfx.cash(); else { sfx.error(); this.ui.toast(r.msg, 'error'); } e._emit(); this.again = true; };
    const opts = [];
    goods.forEach((g) => {
      const have = b.s.stock[g.id] || 0, name = tx(g.name);
      if (b.carried < b.capacity && e.state.dirtyCash >= b.buyPrice(g.id, d)) { const s = t('{n}× {name} kaufen', { n: Math.min(LOT, b.capacity - b.carried), name }); opts.push(opt(s, s, [], { fx: { call: deal(g, LOT) } })); }
      if (have) { const s = t('{n}× {name} verkaufen', { n: have, name }); opts.push(opt(s, s, [], { fx: { call: deal(g, -have) } })); }
    });
    opts.push(opt(t('Fertig'), t('Fertig')));
    const lines = this.again ? ['Noch was?', 'Anything else?'] : pick([['Schau in Ruhe. Aber nicht zu lange.', 'Take your time. Not too much of it.'], ['Preise wie an der Börse. Nur ehrlicher.', 'Prices like the stock exchange. Only more honest.'], ['Die anderen Bezirke zahlen anders. Wer fährt, verdient.', 'Other districts pay differently. Whoever drives, earns.']]);
    this.again = false;
    this.story.talk([say(who, ...lines), ask(...opts)], { sheet: html, quick: true, done: () => { if (this.again) this.market(d, who); } });
  }

  // --- Räume -----------------------------------------------------------------------
  _pay(n, clean = false) {
    const st = this.engine.state, key = clean ? 'cleanCash' : 'dirtyCash';
    if (st[key] < n) { sfx.error(); this.ui.toast(clean ? t('Du brauchst {sum} sauberes Geld.', { sum: eur(n) }) : t('Du brauchst {sum}.', { sum: eur(n) }), 'error'); return false; }
    st[key] -= n;
    sfx.cash();
    return true;
  }
  // höchstens einmal am Tag
  _once(key) { const f = this.book.s.folk, day = this.engine.clockDay; if (f[key] === day) return false; f[key] = day; return true; }
  _tip() { const x = this.book.s.shocks[0]; return x ? this.book.shockText(x) : null; }

  spot(act) {
    const e = this.engine, b = this.book, T = (lines, o) => this.story.talk(lines, o);
    const room = this.world.hideout.room, here = room && room.door ? this.world.districtAt(room.door.x, room.door.z) : 'neukoelln';
    if (act === 'zeitung') { this.paper(); return; }
    if (act === 'handel') { this.market(here, 'hassan'); return; }
    if (act === 'taxi') { this.taxi(); return; }
    if (act === 'plausch') {
      const tip = this._tip();
      T([ERZ(...pick([['Du hörst zu, ohne hinzusehen. Das kannst du inzwischen gut.', 'You listen without looking. You\'ve got good at that.'], ['Sie reden leiser, als du näher kommst. Dann reden sie weiter.', 'They lower their voices when you come closer. Then they carry on.']])),
        ERZ(...(tip ? [`„${tip}“`, `"${tip}"`] : pick([['„Und dann sagt der: Fahren Sie dem Taxi da hinterher. Ich BIN das Taxi da.“', '"And they go: follow that taxi. I AM that taxi."'], ['„Früher war mehr Umweg.“', '"There used to be more detours."']])))]);
      return;
    }
    if (act === 'training') {
      if (b.s.folk.training === e.clockDay) { T([say('kalle', 'Für heute reicht’s. Muskeln wachsen beim Schlafen. Bei dir jedenfalls.', 'That\'s enough for today. Muscles grow in your sleep. Yours do, anyway.')]); return; }
      if (!this._pay(80)) return;
      this._once('training');
      e.gainAttrXp('kampf', 14); e.gainAttrXp('ausdauer', 8); e.skipMinutes(60);
      for (let i = 0; i < 5; i++) sfx._noise(0.09, 0.12, 420, i * 0.24);
      T([ERZ('Eine Stunde später weißt du, welcher Muskel wo sitzt. Alle melden sich einzeln.', 'An hour later you know where every muscle is. They all report in individually.'), say('kalle', 'Linke höher. Und atmen. Der Sack atmet nicht, du schon.', 'Left hand up. And breathe. The bag doesn\'t, you do.')]);
      return;
    }
    if (act === 'essen' || act === 'imbiss') {
      if (!this._pay(act === 'essen' ? 25 : 7)) return;
      this.world.missions.health = this.world.missions.maxHp || 100;
      if (this._once(act)) b.addRep(here, act === 'essen' ? 4 : 2);
      const tip = this._tip();
      T([act === 'essen' ? ERZ(...pick([['Linsensuppe, Brot, Lamm. Danach kommt noch etwas, das du nicht bestellt hast und nicht ablehnen darfst.', 'Lentil soup, bread, lamb. Then something you didn\'t order and may not refuse.'], ['Der Kellner fragt nicht, was du willst. Er sagt dir, was du brauchst. Er hat recht.', 'The waiter doesn\'t ask what you want. He tells you what you need. He\'s right.']]))
        : ERZ(...pick([['Mit allem. Alles ist viel. Es läuft dir über die Hand, und kurz ist die Welt in Ordnung.', 'With everything. Everything is a lot. It runs down your hand and, briefly, all is well.'], ['„Scharf?“ Du sagst ja. Das war mutig.', '"Spicy?" You say yes. That was brave.']])),
      ...(tip && Math.random() < 0.5 ? [ERZ(`Am Nebentisch sagt jemand: „${tip}“`, `At the next table someone says: "${tip}"`)] : [])]);
      return;
    }
    if (act === 'rat') {
      const war = e.state.rivals.find((r) => r.war), heat = e.state.heat;
      T([war ? say('aziz', `${war.name} will Krieg. Krieg ist teuer, mein Kind. Gewinne ihn schnell oder beende ihn schneller.`, `${war.name} wants war. War is expensive, my child. Win it quickly or end it quicker.`)
        : heat > 60 ? say('aziz', 'Deine Akte ist dicker als meine Speisekarte. Sei eine Woche lang langweilig.', 'Your file is thicker than my menu. Be boring for a week.')
          : b.rep(here) < -12 ? say('aziz', 'Die Leute wechseln die Straßenseite, wenn sie dich sehen. Man kann einen Kiez besitzen, aber wohnen musst du in ihm.', 'People cross the road when they see you. You can own a neighbourhood, but you still have to live in it.')
            : say('aziz', 'Iss etwas. Wer satt entscheidet, bereut die Hälfte.', 'Eat something. Decide on a full stomach and you regret half as much.')]);
      return;
    }
    if (act === 'anwalt') {
      if (e.state.heat < 5) { T([say('sommerfeld', 'Ihre Akte ist so dünn, die benutzt die Staatsanwaltschaft als Lesezeichen. Behalten Sie Ihr Geld.', 'Your file is so thin the prosecutors use it as a bookmark. Keep your money.')]); return; }
      if (b.s.folk.anwalt === e.clockDay) { T([say('sommerfeld', 'Für heute habe ich genug Eilanträge gestellt. Auch Richter brauchen Schlaf.', 'I\'ve filed enough urgent motions for one day. Judges need sleep too.')]); return; }
      if (!this._pay(600, true)) return;
      this._once('anwalt');
      e.addHeat(-4); e._emit();
      T([say('sommerfeld', 'Ein Formfehler auf Seite drei. Ein sehr schöner. Damit fallen vier Seiten weg.', 'A procedural error on page three. A lovely one. That takes four pages with it.'), ERZ('Akte –4.', 'File –4.')]);
    }
  }

  // Mitfahren: kostet Geld und Spielzeit, geht nicht mit Fahndung (dann bleibt die Tür ohnehin zu)
  taxi() {
    const p = this.world.player.pos, book = this.story.book;
    const list = RIDES.map((id) => ({ id, q: book.place(id) })).filter((x) => x.q && Math.hypot(x.q.x - p.x, x.q.z - p.z) > 400).map((x) => { const km = Math.hypot(x.q.x - p.x, x.q.z - p.z) / 1000; return { ...x, km, cost: Math.round(6 + km * 3.2) }; });
    const go = (x) => () => {
      if (!this._pay(x.cost)) return;
      this.world.hideout.leave();
      this.engine.skipMinutes(6 + x.km * 3);
      this.world.player.teleport(x.q.x, x.q.z);
      this.world.pendingSnap = true;
      sfx.door();
      this.ui.toast(t('Mehmets Fahrer setzt dich ab: {place}', { place: tx(x.q.name) }), 'success');
    };
    const opts = list.map((x) => opt(`${x.q.name[0]} (${eur(x.cost)})`, `${x.q.name[1]} (${eur(x.cost)})`, [], { fx: { call: go(x) } }));
    this.story.talk([say('mehmet', 'Wohin? Ich frage nur nach der Adresse, nie nach dem Grund.', 'Where to? I only ask for the address, never the reason.'), ask(...opts.slice(0, 8), opt('Doch lieber laufen', 'I\'d rather walk'))]);
  }
}

const KIND = () => ({ news: t('Nachrichten'), traffic: t('Verkehrsfunk'), ad: t('Werbung'), market: t('Wirtschaft'), weather: t('Wetterbericht'), filler: t('Kurz notiert') });
