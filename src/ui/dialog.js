import { Talk } from '../engine/talk.js';
import { tx } from '../data/story/dsl.js';
import { CAST } from '../data/story/cast.js';
import { portraitFor, faceOf } from './portrait.js';
import { glyph } from '../engine/inputGlyphs.js';
import { sfx } from '../engine/sound.js';
import { t, eur } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Gesprächsfenster: Porträt, Name, Text, Antworten. Das Spiel ruht, solange es offen ist.
// Tastatur: Leertaste, Enter oder E weiter, 1 bis 9 und Pfeile wählen, S überspringt Gelesenes.
// Gamepad: A weiter oder wählen, Steuerkreuz wechselt, Y überspringt. Maus und Touch: antippen.
// ---------------------------------------------------------------------------
const KEY = 'bs_gelesen';
const MAX_READ = 5000;

// kurzer Fingerabdruck eines Textes
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

class ReadLines {
  constructor() {
    try { this.set = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch { this.set = new Set(); }
  }
  has(line) { return this.set.has(hash(line.t[0])); }
  add(line) { this.set.add(hash(line.t[0])); }
  save() {
    try { localStorage.setItem(KEY, JSON.stringify([...this.set].slice(-MAX_READ))); } catch { /* privat */ }
  }
}

export class Dialog {
  // boss(): { name, face } der eigenen Figur; onToggle(offen)
  constructor({ boss, onToggle }) {
    this.boss = boss;
    this.onToggle = onToggle;
    this.talk = null;
    this.read = new ReadLines();
    const el = this.el = document.createElement('div');
    el.id = 'dialog';
    el.className = 'hidden';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="dlg-sheet paper-box hidden"></div><div class="dlg-box paper-box">
      <img class="portrait dlg-face" width="96" height="96" alt="" />
      <div class="dlg-main"><div class="dlg-head"><b class="dlg-name"></b><span class="dlg-tag"></span></div>
        <p class="dlg-text" aria-live="polite"></p><div class="dlg-opts"></div></div>
      <div class="dlg-foot"><button class="px-btn xs dlg-skip"></button><button class="px-btn sm primary dlg-next"></button></div></div>`;
    (document.getElementById('game-root') || document.body).appendChild(el);
    this.q = Object.fromEntries(['sheet', 'face', 'name', 'tag', 'text', 'opts', 'skip', 'next'].map((k) => [k, el.querySelector(`.dlg-${k}`)]));
    this.q.next.addEventListener('click', (e) => { e.stopPropagation(); this.next(); });
    this.q.skip.addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });
    el.addEventListener('click', (e) => { if (!e.target.closest('button')) this.next(); });
    window.addEventListener('keydown', (e) => this._key(e), true);
  }

  get open() { return Boolean(this.talk); }

  // quick: Antworten gleich mit dem ersten Satz zeigen
  // sheet: HTML eines Blatts über dem Gespräch (Zeitung, Preistafel)
  start(lines, book, { tag = '', done = null, sheet = '', quick = false } = {}) {
    this.q.sheet.innerHTML = sheet;
    this.q.sheet.classList.toggle('hidden', !sheet);
    this.talk = new Talk(lines, book);
    this.done = done;
    this.last = null;
    this.q.tag.textContent = tag;
    if (this.talk.done) { this._close(); return; }
    this.el.classList.remove('hidden');
    this.onToggle(true);
    this._opened = performance.now();
    this._render();
    // Menüs zeigen die Antworten sofort unter dem Satz
    if (quick && !this.talk.cur.ask) { this.talk.next(); this._advance(); }
  }

  _close() {
    const done = this.done;
    const was = !this.el.classList.contains('hidden');
    this.talk = this.done = null;
    this.el.classList.add('hidden');
    this.read.save();
    if (was) this.onToggle(false);
    if (done) done();
  }

  _advance() {
    if (this.talk.done) this._close();
    else this._render();
  }

  next() {
    if (!this.talk || this.talk.cur.ask) return;
    // Der Tastendruck, der das Gespräch ausgelöst hat, blättert nicht gleich weiter
    if (performance.now() - this._opened < 220) return;
    this.read.add(this.talk.cur);
    sfx.click();
    this.talk.next();
    this._advance();
  }

  // Bereits gelesene Zeilen am Stück überspringen, höchstens bis zur nächsten Frage
  skip() {
    if (!this.talk || this.talk.cur.ask || !this.read.has(this.talk.cur)) return;
    sfx.click();
    while (!this.talk.done && this.talk.cur && !this.talk.cur.ask && this.read.has(this.talk.cur)) this.talk.next();
    this._advance();
  }

  choose(i) {
    if (!this.talk || !this.talk.cur.ask) return;
    if (!this.talk.usable(i)) { if (this.talk.cur.ask[i]) sfx.error(); return; }
    sfx.click();
    this.talk.choose(i);
    this._advance();
  }

  _speaker(line) {
    const who = line.who;
    if (!who) return { name: '', face: null };
    if (who === 'ich') { const b = this.boss(); return { name: b.name, face: portraitFor(b.name, b.face, 48) }; }
    const c = CAST[who];
    return { name: tx(line.name || c.name), face: portraitFor(`cast:${who}`, faceOf(c), 48) };
  }

  _render() {
    const { q, talk } = this, cur = talk.cur;
    // Bei einer Frage bleibt der letzte Satz stehen
    const line = cur.ask ? this.last : cur;
    if (!cur.ask) this.last = cur;
    const sp = line ? this._speaker(line) : { name: '', face: null };
    this.el.classList.toggle('narr', !sp.face);
    this.el.classList.toggle('mine', Boolean(line && line.who === 'ich'));
    if (sp.face) q.face.src = sp.face;
    q.name.textContent = sp.name;
    q.text.textContent = line ? tx(line.t) : '';
    q.opts.innerHTML = '';
    this.sel = 0;
    if (cur.ask) {
      cur.ask.forEach((o, i) => {
        const b = document.createElement('button');
        b.className = 'px-btn dlg-opt';
        b.disabled = !talk.usable(i);
        b.textContent = `${i + 1}. ${tx(o.t)}${o.cost ? ` (${eur(o.cost)})` : ''}`;
        b.addEventListener('click', (e) => { e.stopPropagation(); this.choose(i); });
        q.opts.appendChild(b);
      });
      this.sel = Math.max(0, cur.ask.findIndex((_, i) => talk.usable(i)));
    }
    q.next.classList.toggle('hidden', Boolean(cur.ask));
    // Am Handy tippt man das Fenster an, dort braucht es keine Taste
    q.next.textContent = document.body.classList.contains('touch') ? t('WEITER') : `${t('WEITER')} (${glyph('interact')})`;
    q.skip.classList.toggle('hidden', Boolean(cur.ask) || !this.read.has(cur));
    q.skip.textContent = t('Gelesenes überspringen');
    this._mark(false);
    if (!cur.ask) q.next.focus({ preventScroll: true });
  }

  _mark(focus = true) {
    [...this.q.opts.children].forEach((b, i) => {
      b.classList.toggle('sel', i === this.sel);
      if (i === this.sel && !b.disabled) b.focus({ preventScroll: !focus });
    });
  }

  _move(d) {
    const n = this.q.opts.children.length;
    if (!n) return;
    for (let k = 0; k < n; k++) {
      this.sel = (this.sel + d + n) % n;
      if (this.talk.usable(this.sel)) break;
    }
    this._mark();
  }

  // Langes Blatt über dem Gespräch: Pfeile, Bild auf/ab und Steuerkreuz blättern, bis das Ende erreicht ist
  _scroll(d) {
    const el = [this.q.sheet, ...this.q.sheet.querySelectorAll('.board-sheet')].find((x) => x.scrollHeight > x.clientHeight + 4);
    if (!el) return false;
    const y = el.scrollTop;
    el.scrollTop += d * Math.max(90, el.clientHeight * 0.45);
    return Math.abs(el.scrollTop - y) > 1;
  }

  _key(e) {
    if (!this.talk || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Tab') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'pagedown' || k === 'pageup') { this._scroll(k === 'pageup' ? -1 : 1); return; }
    if (!this.talk.cur.ask && (k === 'arrowdown' || k === 'arrowup') && this._scroll(k === 'arrowup' ? -1 : 1)) return;
    if (this.talk.cur.ask) {
      if (/^[1-9]$/.test(k)) this.choose(Number(k) - 1);
      else if (k === 'arrowdown' || k === 's') this._move(1);
      else if (k === 'arrowup' || k === 'w') this._move(-1);
      // auch hier: der auslösende Tastendruck wählt nicht gleich mit
      else if ((k === 'enter' || k === ' ' || k === 'e') && performance.now() - this._opened >= 220) this.choose(this.sel);
    } else if (k === 's' || k === 'escape') this.skip();
    else if (k === 'enter' || k === ' ' || k === 'e' || k === 'arrowright' || k === 'arrowdown') this.next();
  }

  // Knopfnummern des Gamepads (Standardbelegung), solange das Spiel ruht
  pad(pressed) {
    if (!this.talk) return false;
    pressed.forEach((b) => {
      if (!this.talk) return;
      if (b === 0) { if (this.talk.cur.ask) this.choose(this.sel); else this.next(); }
      else if (b === 3) this.skip();
      else if (b === 13) { if (this.talk.cur.ask) this._move(1); else this._scroll(1); }
      else if (b === 12) { if (this.talk.cur.ask) this._move(-1); else this._scroll(-1); }
    });
    return true;
  }
}
