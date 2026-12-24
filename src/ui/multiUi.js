import { CAST } from '../data/story/cast.js';
import { ask, opt } from '../data/story/dsl.js';
import { KIEZE, RIVALS, TIERS, VICTORY } from '../data/gameCatalog.js';
import { portraitImg } from './portrait.js';
import { bossPortraitOpts } from './uiController.js';
import { MAX_MEMBERS, ONLINE_MS, ownerOf, readLobby } from '../engine/multi/lobby.js';
import { LocalTransport } from '../engine/multi/transport.js';
import { Session } from '../engine/multi/session.js';
import { Presence } from '../engine/multi/presence.js';
import { sfx } from '../engine/sound.js';
import { t } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Gemeinsame Stadt: Seite im Menü, Meldungen, Begegnungen auf der Straße.
// Prototyp: verbindet Fenster desselben Browsers und Städte als Datei (docs/mehrspieler.md).
// ---------------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => `${Math.round(n).toLocaleString('de-DE')} €`;
const KNAME = new Map(KIEZE.map((k) => [k.id, k.name]));
const GREET = ['Na, alles ruhig?', 'Komm mit, ich hab was.', 'Pass auf, hier ist Polizei.', 'Danke dir.'];
const EVERY = 2.5;

export class MultiUi {
  constructor({ world, engine, ui, story, shell }) {
    Object.assign(this, { world, engine, ui, story, shell, tick: 0, pending: null, sure: null, name: '', fig: 'neu' });
    this.session = new Session({ engine, transport: new LocalTransport() });
    this.presence = new Presence(world, this.session);
    this.presence.onTalk = (m, q) => this.talk(m, q);
    // Kein Tastenhinweis über einer Sprechblase oder im Gespräch
    this.presence.quiet = (q) => story.open || story.speech.list.some((b) => b.at === q);
    world.streetLife.mates = this.presence;
    shell.multi = this; ui.multi = this;
    this.session.on = {
      change: (x) => this._news(x),
      greet: (m, n, me) => { const q = this.session.peers.get(m.id); if (q) story.speech.say(q, t(GREET[n] || GREET[0])); if (me) ui.toast(t('{name} grüßt dich.', { name: m.name }), 'info'); },
      together: (list) => ui.toast(t('Zusammen erledigt: {names} bekommt einen Anteil.', { names: list.map((m) => m.name).join(', ') }), 'success')
    };
    window.addEventListener('pagehide', () => this.session.leaveNow());
  }

  update(dt, now) {
    this.presence.update(dt, now);
    if (!this.session.active) return;
    this.tick -= dt;
    // Kommt etwas Neues herein, früher nachsehen, aber höchstens zweimal je Sekunde
    if (this.session.dirty && this.tick > 0.5) this.tick = 0.5;
    if (this.tick > 0) return;
    this.tick = EVERY; this.session.dirty = false;
    this.session.sync().then(() => { if (this.shell.view === 'multi' && !this._typing()) this.shell._render(); });
  }
  _typing() { return this.shell.elBox.contains(document.activeElement) && document.activeElement.tagName === 'INPUT'; }

  // --- Meldungen --------------------------------------------------------------------------
  text(x) {
    const L = this.session.lobby, who = (id) => L.members[id]?.name || '?', name = L.members[x.by]?.name || '?', k = KNAME.get(x.kiez);
    if (x.kind === 'neu') return t('{name} ist jetzt in der Stadt.', { name });
    if (x.kind === 'geld' && x.to === this.session.me) return t('{name} schickt dir {sum}.', { name, sum: eur(x.sum) });
    if (x.kind === 'geld') return t('{name} schickt {sum} an {to}.', { name, sum: eur(x.sum), to: who(x.to) });
    if (x.kind === 'stufe') return t('{name} steigt auf: {tier}.', { name, tier: TIERS[x.tier - 1]?.name || '' });
    if (x.kind === 'kiez') {
      if (x.to === ownerOf(x.by)) return t('{name} hält jetzt {kiez}.', { name, kiez: k });
      const r = RIVALS.find((g) => g.id === x.to);
      if (x.from === ownerOf(x.by)) return r ? t('{name} verliert {kiez} an {gang}.', { name, kiez: k, gang: r.name }) : t('{name} gibt {kiez} auf.', { name, kiez: k });
      return r && x.from !== null ? t('{gang} übernimmt {kiez}.', { gang: r.name, kiez: k }) : '';
    }
    return '';
  }

  _news({ news, gifts, changed }) {
    gifts.forEach((g) => { const m = this.session.lobby.members[g.by]; this.ui.toast(t(g.kind === 'anteil' ? 'Dein Anteil am Auftrag von {name}: {sum}' : '{name} gibt dir {sum}.', { name: m?.name || '?', sum: eur(g.sum) }), 'success'); sfx.cash(); });
    // Eine Handvoll Meldungen, der Rest steht auf der Seite
    news.filter((x) => x.kind !== 'geld').map((x) => this.text(x)).filter(Boolean).slice(-3).forEach((s) => this.ui.toast(s, 'info'));
    if (changed && this.shell.inGame) this.ui.renderAll();
  }

  _away(news) {
    const lines = news.map((x) => this.text(x)).filter(Boolean).slice(-12);
    if (lines.length) this.away = lines;
  }

  // --- Auf der Straße ansprechen -------------------------------------------------------------
  talk(m, q) {
    const S = this.session, e = this.engine, look = m.look || {};
    CAST.mate = { name: [m.name, m.name], look, face: bossPortraitOpts(look) };
    const line = (x) => ({ who: 'mate', t: [x, x] });
    let after = null;
    const o = (x, fn) => opt(x, x, [], { fx: { call: () => { after = fn; } } });
    const greet = GREET.map((g, i) => o(t(g), () => S.transport.send({ k: 'gruss', id: S.me, to: m.id, n: i })));
    const give = [500, 5000].filter((n) => e.state.dirtyCash >= n).map((n) => o(t('Hier, nimm {sum}.', { sum: eur(n) }), () => this._give(m.id, n)));
    const n = e.state.kieze.filter((k) => k.owner === ownerOf(m.id)).length;
    const first = q.job ? t('Bin gerade beschäftigt: {job}. Bleib in der Nähe, dann fällt für dich was ab.', { job: q.job }) : t('{org}, {what}. Und bei dir?', { org: m.org || m.name, what: this._counts(n, m.crew) });
    this.story.talk([line(first), ask(...greet, ...give, opt(t('Bis später'), t('Bis später')))], { quick: true, tag: t('Gemeinsame Stadt'), done: () => { if (after) after(); } });
  }

  _counts(n, crew) { return `${n === 1 ? t('1 Kiez') : t('{n} Kieze', { n })}, ${crew === 1 ? t('allein unterwegs') : t('{n} Leute', { n: crew })}`; }

  _give(id, sum) {
    if (!this.session.give(id, sum)) return;
    sfx.cash();
    this.ui.toast(t('{sum} an {name} übergeben.', { sum: eur(sum), name: this.session.lobby.members[id].name }), 'success');
  }

  // --- Menüseite ------------------------------------------------------------------------------
  html() {
    const S = this.session, head = this.shell._head(t('GEMEINSAME STADT'), `<span class="badge-gold">${t('PROTOTYP')}</span>`);
    return `${head}<div class="modal-body shell-body">${S.active ? this._cityHtml() : this._listHtml()}</div>`;
  }

  _when(m) { const d = Date.now() - m.seen; return !m.gone && d < ONLINE_MS ? `<b class="mp-on">${t('ist da')}</b>` : m.gone ? t('ausgezogen') : d < 3600e3 * 24 ? t('heute zuletzt da') : t('zuletzt da am {date}', { date: m.seen ? new Date(m.seen).toLocaleDateString() : '–' }); }

  _listHtml() {
    const S = this.session, towns = S.transport.list(), solo = this.engine.store.hasAny();
    const rows = towns.map((l) => {
      const all = Object.values(l.members), here = S.mine(l), full = all.filter((m) => !m.gone).length >= MAX_MEMBERS;
      return `<div class="slot-row mp-town"><div class="slot-name">${esc(l.name)}<br><small class="dim">${l.code}</small></div>
        <div class="slot-info">${all.map((m) => `<div class="mp-m"><i style="background:${m.color}"></i><strong>${esc(m.name)}</strong> · ${esc(TIERS[m.tier - 1]?.name || '')} · ${this._when(m)}</div>`).join('')}</div>
        <div class="slot-btns">${here.map((m) => `<button class="px-btn sm primary" data-shell="mp-resume" data-code="${l.code}" data-id="${esc(m.id)}">${t('WEITER ALS {name}', { name: esc(m.name) })}</button>`).join('')}
          ${full ? '' : `<button class="px-btn sm" data-shell="mp-join" data-code="${l.code}">${t('BEITRETEN')}</button>`}
          <button class="px-btn sm" data-shell="mp-export" data-code="${l.code}">${t('EXPORT')}</button>
          <button class="px-btn sm danger" data-shell="mp-del" data-code="${l.code}">${this.sure === l.code ? t('WIRKLICH?') : t('LÖSCHEN')}</button></div></div>`;
    }).join('');
    return `<p>${t('Bis zu vier Leute teilen sich ein Berlin. Jede Person hat ihre eigene Crew, ihr eigenes Geld und ihre eigene Geschichte; die Kieze und das große Ziel gehören allen. Ihr könnt gleichzeitig spielen oder jede Person, wann sie mag.')}</p>
      <p class="dim">${t('Das ist ein Prototyp ohne Server: Er verbindet mehrere Fenster in diesem Browser. Auf ein anderes Gerät kommt eine Stadt als Datei.')}</p>
      ${towns.length ? `<div class="slot-list">${rows}</div>` : ''}
      <fieldset class="mp-new"><legend>${t('Mit welcher Figur?')}</legend>
        <label><input type="radio" name="mp-fig" data-mp="neu" ${this.fig === 'neu' ? 'checked' : ''}> ${t('Neue Figur erstellen')}</label>
        <label><input type="radio" name="mp-fig" data-mp="alt" ${this.fig === 'alt' ? 'checked' : ''} ${solo ? '' : 'disabled'}> ${t('Kopie meines letzten Spielstands')}</label></fieldset>
      <div class="mp-new"><label>${t('Name der Stadt')} <input type="text" maxlength="32" data-mp="name" value="${esc(this.name)}" placeholder="${t('Unser Berlin')}"></label>
        <button class="px-btn primary" data-shell="mp-new">${t('NEUE STADT GRÜNDEN')}</button></div>
      <div class="shell-actions"><label class="px-btn">${t('STADT AUS DATEI')}<input type="file" accept=".json,application/json" data-shell-file="mp-import" hidden></label>
        <button class="px-btn" data-shell="back">${t('ZURÜCK')}</button></div>`;
  }

  _cityHtml() {
    const S = this.session, l = S.lobby, e = this.engine, city = e.cityKieze().length, need = VICTORY.kieze, cash = e.state.dirtyCash;
    const row = (m) => {
      const me = m.id === S.me, n = e.state.kieze.filter((k) => k.owner === (me ? 'player' : ownerOf(m.id))).length;
      return `<div class="slot-row mp-row"><div class="mp-face" style="border-color:${m.color}">${portraitImg(m.name, m.look ? bossPortraitOpts(m.look) : {}, 48)}</div>
        <div class="slot-info"><strong>${esc(m.name)}</strong>${me ? ` (${t('du')})` : ''} · ${esc(m.org)}<br>${esc(TIERS[m.tier - 1]?.name || '')} · ${this._counts(n, m.crew)} · ${t('Tag {day}', { day: m.day })}<br>${this._when(m)}</div>
        <div class="slot-btns">${me || m.gone ? '' : [500, 5000].map((x) => `<button class="px-btn sm" data-shell="mp-give" data-id="${esc(m.id)}" data-sum="${x}" ${cash >= x ? '' : 'disabled'}>${t('{sum} SCHICKEN', { sum: eur(x) })}</button>`).join('')}</div></div>`;
    };
    const log = l.log.slice(-14).reverse().map((x) => this.text(x)).filter(Boolean);
    return `<h3 class="mp-h">${esc(l.name)} <small class="dim">${l.code}</small></h3>
      <div><b>${t('Gemeinsames Ziel: {n} von {max} Kiezen', { n: city, max: need })}</b><div class="mp-bar"><i style="width:${Math.min(100, city / need * 100)}%"></i></div></div>
      ${this.away ? `<section class="mp-away"><b>${t('Während du weg warst')}</b><ul>${this.away.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
      <div class="slot-list">${Object.values(l.members).sort((a, b) => (a.id === S.me ? -1 : b.id === S.me ? 1 : a.t - b.t)).map(row).join('')}</div>
      <p class="dim">${t('Wer beim Abschluss eines Auftrags in deiner Nähe steht, bekommt ein Viertel der Beute obendrauf. Kämpfe und Polizei erlebt jede Person für sich.')}</p>
      ${log.length ? `<details><summary>${t('Was in der Stadt passiert ist')}</summary><ul class="mp-log">${log.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
      <div class="shell-actions"><button class="px-btn" data-shell="mp-window">${t('WEITERES FENSTER ÖFFNEN')}</button>
        <button class="px-btn" data-shell="mp-export" data-code="${l.code}">${t('EXPORT')}</button>
        <label class="px-btn">${t('STADT AUS DATEI')}<input type="file" accept=".json,application/json" data-shell-file="mp-import" hidden></label>
        <button class="px-btn primary" data-shell="mp-close">${t('WEITER')}</button></div>`;
  }

  input(el) { if (el.dataset.mp === 'name') this.name = el.value; else if (el.type === 'radio') this.fig = el.dataset.mp; }

  async act(a, d) {
    const S = this.session, sh = this.shell;
    if (a !== 'mp-del') this.sure = null;
    if (a === 'mp-new') { this._start({ create: this.name.trim() || t('Unser Berlin') }); return; }
    if (a === 'mp-join') { this._start({ join: d.code }); return; }
    if (a === 'mp-resume') { this._enter(await S.resume(d.code, d.id), true); return; }
    if (a === 'mp-give') this._give(d.id, Number(d.sum));
    if (a === 'mp-close') { this.away = null; sh.close(); return; }
    if (a === 'mp-window') { window.open(window.location.href, '_blank', 'noopener'); return; }
    if (a === 'mp-del') { if (this.sure !== d.code) this.sure = d.code; else { this.sure = null; S.mine(S.transport.read(d.code)).forEach((m) => this.engine.store.remove(S.slot(d.code, m.id))); S.transport.remove(d.code); } }
    if (a === 'mp-export') {
      const l = S.transport.read(d.code), url = URL.createObjectURL(new Blob([JSON.stringify({ game: 'berlin-syndikat-stadt', lobby: l })], { type: 'application/json' })), link = document.createElement('a');
      link.href = url; link.download = `berlin-syndikat-stadt-${d.code}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return;
    }
    sh._render();
  }

  async import(file) {
    let l = null;
    try { if (file.size < 2e6) l = readLobby(JSON.parse(await file.text()), KIEZE.map((k) => k.id), RIVALS.map((r) => r.id)); } catch { /* unten gemeldet */ }
    if (!l) this.ui.toast(t('Das ist keine Stadt-Datei.'), 'error');
    else { await this.session.transport.commit(l.code, () => l); if (this.session.active) await this.session.sync(); this.ui.toast(t('Stadt „{name}“ übernommen.', { name: l.name }), 'success'); }
    this.shell._render();
  }

  // Erst die Figur, dann die Stadt
  _start(what) {
    this.pending = what;
    if (this.fig === 'alt' && this.engine.store.hasAny()) { if (this.shell.enter(this.engine.store.latestSlot())) this.started(); else this.pending = null; } else this.shell._act('new', {});
  }

  // Vom Hauptprogramm gerufen, sobald eine neue Figur im Spiel ist
  async started() {
    const p = this.pending;
    this.pending = null;
    if (!p) return;
    this._enter(p.create ? await this.session.create(p.create) : await this.session.join(p.join), false);
  }

  _enter(res, load) {
    const why = { voll: t('Diese Stadt ist voll.'), fehlt: t('Diese Stadt gibt es hier nicht mehr.'), läuft: t('Diese Figur ist gerade in einem anderen Fenster unterwegs. Warte ein paar Sekunden.'), stand: t('Der Spielstand dieser Figur fehlt.') };
    if (!res.ok) { this.ui.toast(why[res.why], 'error'); this.shell._render(); return; }
    this._away(res.news);
    if (load) this.shell.entered();
    this.ui.renderAll();
    this.ui.toast(t('Du bist in „{name}“. Mehr dazu im Pausenmenü.', { name: this.session.lobby.name }), 'success');
    if (load && this.away) this.shell.open('multi');
  }
}
