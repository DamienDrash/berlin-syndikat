// Spiel-Hülle: Titelbildschirm, Altersabfrage, Pause, Speicherplätze, Einstellungen,
// Rechtliches, U-Haft-Bildschirm, Fehlerdialog, FPS-Anzeige.
import { settings, ACTIONS, QUALITY, keyLabel, DEFAULT_KEYS } from '../engine/settings.js';
import { SLOTS } from '../engine/saveStore.js';
import { sfx } from '../engine/sound.js';
import { APP_VERSION, BUILD_ID, AGE_MIN, IMPRESSUM, GITHUB_REPO, REPORT_ENDPOINT, COUNTER_ENDPOINT } from '../config.js';
import { countPlay } from '../engine/playCounter.js';
import { TIERS } from '../data/gameCatalog.js';
import { withKeys } from '../engine/inputGlyphs.js';
import { spanText } from '../engine/gameClock.js';
import { t, LANG, LOCALE, eur, setLang } from '../i18n/index.js';

const AGE_KEY = 'berlin_syndikat_age_ok';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slotName = (s) => (s === 'auto' ? t('AUTOSAVE') : t('PLATZ {n}', { n: s }));
const fmtDate = (ts) => (ts ? new Date(ts).toLocaleString(LOCALE, { dateStyle: 'short', timeStyle: 'short' }) : '');

export class Shell {
  constructor({ engine, world, ui, reporter }) {
    this.engine = engine;
    this.world = world;
    this.ui = ui;
    this.reporter = reporter;
    this.view = null;          // 'title' | 'pause' | 'slots' | 'settings' | 'legal' | 'errors' | 'age' | null
    this.stack = [];
    this.inGame = false;
    this._build();
    this._applyDisplay();
    settings.onChange((k) => {
      this._applyDisplay();
      if (k === 'quality' || k === '*') this.world.applyQuality();
      if (k === 'pixelSize') this.world._resize();
      if (k === 'driveView' && this.world.driveView !== settings.values.driveView) this.world.driveView = settings.values.driveView;
    });
    window.addEventListener('keydown', (e) => this._onKey(e), true);
  }

  // ------------------------------------------------------------------ Aufbau
  _build() {
    const root = document.createElement('div');
    root.id = 'shell';
    root.innerHTML = `
      <div id="shell-backdrop" class="shell-backdrop hidden"><div id="shell-box" class="shell-box pixel-panel" role="dialog" aria-modal="true"></div></div>
      <div id="jail-screen" class="jail-screen hidden" role="dialog" aria-modal="true">
        <div class="jail-bars"></div>
        <div class="jail-card pixel-panel">
          <div class="jail-title">${t('U-HAFT')}</div>
          <div id="jail-text" class="jail-text"></div>
          <div class="jail-clock" id="jail-clock"></div>
          <p class="jail-note">${t('Draußen läuft das Geschäft weiter: Deine Leute arbeiten, Löhne werden fällig, Rivalen schlafen nicht.')}</p>
          <button class="px-btn primary lg" data-shell="serve">${t('ZEIT ABSITZEN')}</button>
        </div>
      </div>
      <div id="fps-meter" class="fps-meter hidden"></div>
      <div id="watch-badge" class="watch-badge hidden" title="${esc(t('Nach der U-Haft: Fahndung und Akte steigen schneller.'))}"></div>`;
    document.getElementById('game-root').appendChild(root);
    this.elBackdrop = root.querySelector('#shell-backdrop');
    this.elBox = root.querySelector('#shell-box');
    this.elJail = root.querySelector('#jail-screen');
    this.elFps = root.querySelector('#fps-meter');
    this.elWatch = root.querySelector('#watch-badge');
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-shell]');
      if (b && !b.disabled) { sfx.click(); this._act(b.dataset.shell, b.dataset); }
    });
    root.addEventListener('change', (e) => this._onChange(e));
    root.addEventListener('input', (e) => this._onInput(e));
  }

  isOpen() { return Boolean(this.view) || !this.elJail.classList.contains('hidden'); }
  get blocksGame() { return Boolean(this.view) || this.creatorOpen(); }
  creatorOpen() { return !document.getElementById('start-modal').classList.contains('hidden'); }

  // ------------------------------------------------------------------ Navigation
  open(view, push = true) {
    if (push && this.view && this.view !== view) this.stack.push(this.view);
    this.view = view;
    this.confirmQuick = false;
    this.elBackdrop.classList.remove('hidden');
    this.elBackdrop.classList.toggle('title-mode', view === 'title' || view === 'age');
    this._render();
    this._syncPause();
    const first = this.elBox.querySelector('button:not([disabled]), input, select');
    if (first) first.focus({ preventScroll: true });
  }

  back() {
    const prev = this.stack.pop();
    if (prev) this.open(prev, false);
    else this.close();
  }

  close() {
    if (!this.inGame && this.view !== 'age') { this.open('title', false); return; }
    this.view = null;
    this.stack = [];
    this.elBackdrop.classList.add('hidden');
    this._syncPause();
  }

  _syncPause() {
    const paused = Boolean(this.view) || this.creatorOpen() || Boolean(this.ui && (this.ui.journalOpen || this.ui.story?.open));
    this.engine.paused = paused;
    this.world.paused = paused;
    if (this.reporter) this.reporter.breadcrumb('menu', this.view || 'spiel');
  }

  boot() {
    if (localStorage.getItem(AGE_KEY) !== '1') this.open('age', false);
    else this.open('title', false);
  }

  _onKey(e) {
    if (this.capture) {
      e.preventDefault(); e.stopPropagation();
      const key = e.key.toLowerCase();
      if (key !== 'escape') settings.bind(this.capture.action, this.capture.slot, key);
      this.capture = null;
      this._render();
      return;
    }
    if (!this.view || e.defaultPrevented) return;
    // Menü offen: Spiel bekommt keine Tasten
    const k = e.key.toLowerCase();
    const tag = document.activeElement && document.activeElement.tagName;
    if (k === 'escape' || (k === 'p' && tag !== 'INPUT')) {
      e.preventDefault(); e.stopPropagation();
      if (this.view === 'title' || this.view === 'age') return;
      this.back();
      return;
    }
    if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA' && k !== 'tab' && k !== 'enter') e.stopPropagation();
  }

  // Wird von der Welt bei ESC/P aufgerufen
  togglePause() {
    if (this.creatorOpen()) { document.getElementById('btn-creator-back').click(); return; }
    if (this.view) this.back();
    else this.open('pause');
  }

  // ------------------------------------------------------------------ Darstellung
  _render() {
    const v = this.view;
    const html = {
      age: () => this._ageHtml(),
      title: () => this._titleHtml(),
      pause: () => this._pauseHtml(),
      slots: () => this._slotsHtml(),
      settings: () => this._settingsHtml(),
      legal: () => this._legalHtml(),
      errors: () => this._errorsHtml(),
      crash: () => this._crashHtml(),
      multi: () => (this.multi ? this.multi.html() : '')
    }[v];
    this.elBox.className = `shell-box pixel-panel view-${v}`;
    this.elBox.innerHTML = html ? html() : '';
  }

  _head(title, badge = '') {
    return `<div class="modal-title-bar"><span>${title}</span>${badge}</div>`;
  }

  _ageHtml() {
    return `${this._head('BERLIN SYNDIKAT', `<span class="age-badge">${AGE_MIN}+</span>`)}
      <div class="modal-body shell-body">
        <div class="age-gate">
          <div class="age-big">${AGE_MIN}</div>
          <div>
            <p><strong>${t('Nur für Erwachsene.')}</strong> ${t('Dieses Spiel enthält realistische Gewalt mit Schuss- und Stichwaffen, Drogenhandel, Erpressung, Prostitution als Spielthema, Bestechung und grobe Sprache.')}</p>
            <p class="dim">${t('Selbstkennzeichnung der Entwickler: empfohlen ab {age} Jahren. Eine Prüfung durch USK/IARC liegt noch nicht vor.', { age: AGE_MIN })}</p>
            <p class="dim">${t('Alle Personen, Gruppen und Handlungen sind frei erfunden. Ähnlichkeiten mit realen Personen sind nicht beabsichtigt. Das Spiel verherrlicht keine Kriminalität.')}</p>
          </div>
        </div>
        <div class="shell-actions">
          <button class="px-btn primary lg" data-shell="age-ok">${t('ICH BIN {age} ODER ÄLTER', { age: AGE_MIN })}</button>
          <button class="px-btn lg" data-shell="age-no">${t('VERLASSEN')}</button>
        </div>
        <div class="shell-actions"><button class="px-btn" data-shell="legal">${t('IMPRESSUM · DATENSCHUTZ')}</button></div>
      </div>`;
  }

  _titleHtml() {
    const store = this.engine.store;
    const latest = store.latestSlot();
    const meta = latest ? store.meta()[latest] : null;
    const err = store.lastError ? `<p class="shell-warn">${esc(store.lastError)}</p>` : '';
    return `${this._head('BERLIN SYNDIKAT', `<span class="age-badge">${AGE_MIN}+</span>`)}
      <div class="modal-body shell-body title-body">
        <img class="title-logo-img" src="./brand/logo.png" width="900" height="339" alt="BERLIN SYNDIKAT">
        <div class="title-sub">${t('Vom Einzelgänger zur Großfamilie')}</div>
        ${err}
        <div class="title-menu">
          ${latest ? `<button class="px-btn primary lg" data-shell="continue">${t('WEITERSPIELEN')}<small>${esc(meta?.bossName || '')} · ${t('Tag {day}', { day: meta?.day || '?' })} · ${esc(TIERS[(meta?.tier || 1) - 1]?.name || '')}</small></button>` : ''}
          <button class="px-btn ${latest ? '' : 'primary'} lg" data-shell="quick">${this.confirmQuick ? t('WIRKLICH NEU ANFANGEN?') : t('SOFORT SPIELEN')}<small>${this.confirmQuick ? t('Überschreibt den automatischen Spielstand') : t('Fertige Figur, los geht es an der Sonnenallee')}</small></button>
          <button class="px-btn lg" data-shell="new">${t('EIGENE FIGUR ERSTELLEN')}</button>
          <button class="px-btn lg" data-shell="multi">${t('GEMEINSAM SPIELEN')}<small>${t('Prototyp: bis zu vier Leute, eine Stadt')}</small></button>
          <button class="px-btn lg" data-shell="slots" ${store.hasAny() ? '' : 'disabled'}>${t('SPIELSTAND LADEN')}</button>
          <button class="px-btn lg" data-shell="settings">${t('EINSTELLUNGEN')}</button>
          <button class="px-btn lg" data-shell="legal">${t('IMPRESSUM · DATENSCHUTZ · LIZENZEN')}</button>
        </div>
        <p class="title-join">${t('Gefällt dir das Spiel? Gib dem Projekt einen Stern oder bau mit.')}<br>
          <a href="https://github.com/${GITHUB_REPO}" target="_blank" rel="noopener noreferrer">★ ${t('Stern auf GitHub')}</a> ·
          <a href="https://github.com/${GITHUB_REPO}/blob/main/CONTRIBUTING.md${LANG === 'en' ? '' : '#mitmachen-deutsch'}" target="_blank" rel="noopener noreferrer">${t('Mitmachen')}</a> ·
          <a href="${LANG === 'en' ? './en/' : './info/'}" target="_blank" rel="noopener">${t('Über das Spiel')}</a></p>
        <div class="title-foot">v${esc(APP_VERSION)} · ${t('Kartendaten © OpenStreetMap-Mitwirkende (ODbL) · Fiktion, empfohlen ab {age}', { age: AGE_MIN })}</div>
      </div>`;
  }

  _pauseHtml() {
    const s = this.engine.state;
    const mins = Math.round(s.playMinutes || 0);
    return `${this._head('PAUSE', '<span class="badge-gold">ESC</span>')}
      <div class="modal-body shell-body">
        <div class="pause-info">${esc(s.orgName)} · ${t('Tag {day}, {time} Uhr · Gespielt {h} h {m} min', { day: this.engine.clockDay, time: this.engine.clockText(), h: Math.floor(mins / 60), m: mins % 60 })}</div>
        <div class="title-menu">
          <button class="px-btn primary lg" data-shell="resume">${t('WEITER')}</button>
          <button class="px-btn lg" data-shell="slots">${t('SPEICHERN / LADEN')}</button>
          ${this.multi && this.multi.session.active ? `<button class="px-btn lg" data-shell="multi">${t('GEMEINSAME STADT')}</button>` : ''}
          <button class="px-btn lg" data-shell="settings">${t('EINSTELLUNGEN')}</button>
          <button class="px-btn lg" data-shell="help">${t('HILFE & STEUERUNG')}</button>
          <button class="px-btn lg" data-shell="legal">${t('RECHTLICHES & LIZENZEN')}</button>
          <button class="px-btn lg" data-shell="errors">${t('FEHLERBERICHTE')}</button>
          <button class="px-btn lg danger" data-shell="to-title">${t('ZUM HAUPTMENÜ')}</button>
        </div>
      </div>`;
  }

  _slotsHtml() {
    const store = this.engine.store;
    const meta = store.meta();
    const rows = SLOTS.map((slot) => {
      const m = meta[slot];
      const has = store.has(slot);
      const info = has && m
        ? `<div class="slot-info"><strong>${esc(m.orgName)}</strong> · ${esc(m.bossName)}<br>${t('Tag {day}', { day: m.day })} · ${esc(TIERS[(m.tier || 1) - 1]?.name || '')} · ${eur(m.cash || 0)}<br><span class="dim">${fmtDate(m.savedAt)}${m.legacy ? ` · ${t('aus alter Version übernommen')}` : ''}</span></div>`
        : `<div class="slot-info dim">${t('– leer –')}</div>`;
      const canSave = this.inGame && slot !== 'auto';
      return `<div class="slot-row ${store.currentSlot === slot && this.inGame ? 'current' : ''}">
        <div class="slot-name">${slotName(slot)}</div>
        ${info}
        <div class="slot-btns">
          ${canSave ? `<button class="px-btn sm primary" data-shell="save-slot" data-slot="${slot}">${t('SPEICHERN')}</button>` : ''}
          <button class="px-btn sm" data-shell="load-slot" data-slot="${slot}" ${has ? '' : 'disabled'}>${t('LADEN')}</button>
          <button class="px-btn sm" data-shell="export-slot" data-slot="${slot}" ${has ? '' : 'disabled'}>${t('EXPORT')}</button>
          <button class="px-btn sm danger" data-shell="delete-slot" data-slot="${slot}" ${has ? '' : 'disabled'}>${t('LÖSCHEN')}</button>
        </div>
      </div>`;
    }).join('');
    return `${this._head(t('SPIELSTÄNDE'), `<span class="badge-gold">${t('LOKAL')}</span>`)}
      <div class="modal-body shell-body">
        <p class="dim">${t('Automatisch gespeichert wird alle 90 Sekunden und zu jedem neuen Spieltag. Jeder Platz behält eine Rückfallkopie. Spielstände liegen nur in diesem Browser – sichere wichtige Stände per Export als Datei.')}</p>
        <div class="slot-list">${rows}</div>
        <div class="shell-actions">
          <label class="px-btn">${t('DATEI IMPORTIEREN')}<input type="file" accept=".json,application/json" data-shell-file="import" hidden></label>
          <button class="px-btn" data-shell="back">${t('ZURÜCK')}</button>
        </div>
      </div>`;
  }

  _settingsHtml() {
    const v = settings.values;
    const q = settings.resolvedQuality();
    const tab = this.settingsTab || 'grafik';
    const tabs = [['grafik', 'GRAFIK'], ['ton', 'TON'], ['steuerung', 'STEUERUNG'], ['anzeige', 'ANZEIGE'], ['daten', 'DATENSCHUTZ']]
      .map(([id, l]) => `<button class="px-btn sm ${tab === id ? 'active' : ''}" data-shell="stab" data-tab="${id}">${t(l)}</button>`).join('');
    const range = (key, label) => `<label class="set-row"><span>${t(label)}</span><input type="range" min="0" max="1" step="0.05" value="${v[key]}" data-set="${key}"><b>${Math.round(v[key] * 100)} %</b></label>`;
    const check = (key, label, hint = '') => `<label class="set-row"><span>${t(label)}${hint ? `<small>${t(hint)}</small>` : ''}</span><input type="checkbox" data-set="${key}" ${v[key] ? 'checked' : ''}></label>`;
    let body = '';
    if (tab === 'grafik') {
      body = `<label class="set-row"><span>${t('Grafikstufe')}<small>${t('Auto wählt nach Gerät und senkt bei Bedarf die Auflösung, um flüssig zu bleiben.')}</small></span>
        <select data-set="quality">
          <option value="auto" ${v.quality === 'auto' ? 'selected' : ''}>${t('Automatisch ({q})', { q: t(q.label || QUALITY[q.id].label) })}</option>
          ${Object.entries(QUALITY).map(([id, d]) => `<option value="${id}" ${v.quality === id ? 'selected' : ''}>${t(d.label)}</option>`).join('')}
        </select></label>
        <div class="set-note">${t('Schatten: {shadows} · Auflösung {res} % · Verkehr {traffic} %', { shadows: q.shadows ? t('an ({px}px)', { px: q.shadowSize }) : t('aus'), res: Math.round(q.pixelRatio * 100), traffic: Math.round(q.traffic * 100) })}<br>
        ${t('Verkehrs- und Passantendichte gelten ab dem nächsten Neuladen der Seite.')}</div>
        <label class="set-row"><span>${t('Pixelgröße')}<small>${t('Wie grob die Welt gezeichnet wird. Größere Pixel sind auch schneller.')}</small></span>
        <select data-set="pixelSize">
          ${[[1, 'Aus (glatt)'], [2, 'Fein'], [3, 'Klassisch'], [4, 'Grob']].map(([n, l]) => `<option value="${n}" ${Number(v.pixelSize) === n ? 'selected' : ''}>${t(l)}</option>`).join('')}
        </select></label>
        ${check('outlines', 'Konturen um Häuser und Figuren')}
        ${check('crt', 'Vignette am Bildrand')}
        ${check('camShake', 'Kamerawackeln bei Treffern')}
        ${check('showFps', 'Bildrate anzeigen')}`;
    } else if (tab === 'ton') {
      body = `${range('volMaster', 'Gesamt')}${range('volSfx', 'Effekte')}${range('volMusic', 'Musik')}${range('volAmbient', 'Stadtgeräusche')}
        ${check('muteInBackground', 'Stumm, wenn das Fenster im Hintergrund ist')}`;
    } else if (tab === 'steuerung') {
      body = `<label class="set-row"><span>${t('Fahransicht')}<small>${withKeys(t('Im Fahrzeug jederzeit mit {view} umschalten. Fahren: {up} Gas, {down} Bremse/Rückwärts, {left}/{right} lenken, {handbrake} Handbremse.'))}</small></span>
        <select data-set="driveView">
          ${[['verfolger', 'Verfolger (hinter dem Fahrzeug)'], ['cockpit', 'Cockpit mit Spiegeln und Navi'], ['oben', 'Draufsicht (genordet)']].map(([id, l]) => `<option value="${id}" ${v.driveView === id ? 'selected' : ''}>${t(l)}</option>`).join('')}
        </select></label>
        <p class="dim">${t('Klicke auf eine Taste und drücke die neue Belegung (ESC bricht ab). Zusätzlich: Linksklick = Angriff auf Mausziel, Rechtsklick = dorthin gehen oder fahren, 1–9 = Waffe, Mausrad = Zoom.')}</p>
        <div class="keymap">${ACTIONS.map((a) => {
          const ks = v.keys[a.id] || [];
          const btn = (slot) => {
            const active = this.capture && this.capture.action === a.id && this.capture.slot === slot;
            return `<button class="px-btn sm key ${active ? 'capturing' : ''}" data-shell="bind" data-action="${a.id}" data-slot="${slot}">${active ? '…' : esc(keyLabel(ks[slot]))}</button>`;
          };
          return `<div class="key-row"><span>${t(a.label)}</span>${btn(0)}${btn(1)}</div>`;
        }).join('')}</div>
        <div class="shell-actions"><button class="px-btn sm" data-shell="keys-reset">${t('STANDARD-BELEGUNG')}</button></div>`;
    } else if (tab === 'anzeige') {
      body = `<label class="set-row"><span>${t('Sprache / Language')}<small>${t('Die Seite wird neu geladen.')}</small></span>
          <select data-lang="1">${[['de', 'Deutsch'], ['en', 'English']].map(([x, l]) => `<option value="${x}" ${LANG === x ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="set-row"><span>${t('Textgröße')}</span>
          <select data-set="fontScale">${[[1, '100 %'], [1.15, '115 %'], [1.3, '130 %'], [1.5, '150 %']].map(([x, l]) => `<option value="${x}" ${Number(v.fontScale) === x ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="set-row"><span>${t('Farbsehschwäche')}<small>${t('Stellt Signalfarben (Schwarzgeld/sauber, Gefahr/Erfolg) auf gut unterscheidbare Farben um.')}</small></span>
          <select data-set="colorblind">${[['aus', 'Aus'], ['protan', 'Protanopie (Rot)'], ['deutan', 'Deuteranopie (Grün)'], ['tritan', 'Tritanopie (Blau)']].map(([x, l]) => `<option value="${x}" ${v.colorblind === x ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></label>
        ${check('reduceMotion', 'Weniger Bewegung', 'Keine Blink- und Wackeleffekte, ruhigere Übergänge.')}
        ${check('hints', 'Einführung und Tipps anzeigen')}`;
    } else {
      body = `<div class="legal-text">
        <p><strong>${t('Was gespeichert wird:')}</strong> ${t('Spielstände, Einstellungen und Fehlerberichte liegen ausschließlich im Speicher dieses Browsers (localStorage). Es gibt keine Konten, keine Werbung und keine Cookies.')}</p>
        <p><strong>${t('Fehlerberichte:')}</strong> ${t('Fehler werden lokal mit technischen Angaben (Version, Browser, Grafikkarte, Fehlerstelle) gesammelt. Namen aus deinem Spielstand werden vorher entfernt. Gesendet wird nur, wenn du es selbst tust')}
        ${GITHUB_REPO ? t('(als GitHub-Issue, das du vor dem Absenden siehst)') : ''}${REPORT_ENDPOINT ? ` ${t('oder der automatischen Übermittlung zustimmst')}` : ''}.</p>
        </div>
        ${COUNTER_ENDPOINT ? `<div class="legal-text"><p><strong>${t('Spielstarts zählen:')}</strong> ${t('Beim Start eines Spiels wird ein anonymer Zähler bei GoatCounter erhöht (ohne Cookies, ohne Spielstand, ohne Namen). Damit sehen wir, wie oft das Spiel gespielt wird. Bei „Do Not Track“ wird nie gezählt.')}</p></div>${check('countPlays', 'Spielstarts anonym mitzählen')}` : ''}
        ${REPORT_ENDPOINT ? check('sendReports', 'Fehlerberichte automatisch senden') : ''}
        <div class="shell-actions">
          <button class="px-btn sm" data-shell="errors">${t('FEHLERBERICHTE ANSEHEN')}</button>
          <button class="px-btn sm danger" data-shell="wipe">${t('ALLE LOKALEN DATEN LÖSCHEN')}</button>
        </div>`;
    }
    return `${this._head(t('EINSTELLUNGEN'))}
      <div class="modal-body shell-body">
        <div class="filter-row stabs">${tabs}</div>
        <div class="set-body">${body}</div>
        <div class="shell-actions">
          <button class="px-btn sm" data-shell="settings-reset">${t('ALLES ZURÜCKSETZEN')}</button>
          <button class="px-btn primary" data-shell="back">${t('FERTIG')}</button>
        </div>
      </div>`;
  }

  _legalHtml() {
    const tab = this.legalTab || 'impressum';
    const tabs = [['impressum', 'IMPRESSUM'], ['datenschutz', 'DATENSCHUTZ'], ['lizenzen', 'LIZENZEN & QUELLEN'], ['hinweise', 'HINWEISE']]
      .map(([id, l]) => `<button class="px-btn sm ${tab === id ? 'active' : ''}" data-shell="ltab" data-tab="${id}">${t(l)}</button>`).join('');
    const I = IMPRESSUM;
    const body = {
      impressum: `<h4>${t('Anbieter')}</h4>
        <p>${esc(I.name)}</p>
        <h4>${t('Kontakt')}</h4>
        <p>${t('Über die Issues-Seite des Projekts:')}<br><a href="${esc(I.contact)}" target="_blank" rel="noopener noreferrer">${esc(I.contact)}</a></p>
        <p>${t('GitHub-Profil:')} <a href="${esc(I.github)}" target="_blank" rel="noopener noreferrer">${esc(I.github)}</a></p>
        <p class="dim">${t('Privates, nicht-kommerzielles Hobbyprojekt ohne Einnahmen oder Werbung. Version {v} ({build}).', { v: esc(APP_VERSION), build: esc(BUILD_ID) })}</p>`,
      datenschutz: `<h4>${t('Datenschutzerklärung')}</h4>
        <p><strong>${t('Verantwortlich:')}</strong> ${t('{name}, erreichbar über {contact} (siehe Impressum).', { name: esc(I.name), contact: esc(I.contact) })}</p>
        <p><strong>${t('Hosting:')}</strong> ${t('Das Spiel wird als statische Website über GitHub Pages (GitHub Inc., USA) ausgeliefert. Beim Abruf verarbeitet GitHub technisch notwendige Daten (u. a. IP-Adresse, Zeitpunkt, Browser) in Server-Logs. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (Bereitstellung der Website). Details: GitHub Privacy Statement.')}</p>
        <p><strong>${t('Im Spiel:')}</strong> ${t('Spielstände, Einstellungen und Fehlerberichte werden nur lokal in deinem Browser gespeichert (localStorage) und nicht übertragen. Keine Cookies, keine Werbung, keine Konten, keine externen Schriften oder Skripte.')}</p>
        ${COUNTER_ENDPOINT ? `<p><strong>${t('Zählung von Spielstarts:')}</strong> ${t('Beim Start eines Spiels (Neues Spiel, Weiterspielen, Laden) sendet das Spiel einmal pro Seitenaufruf eine Zählanfrage an GoatCounter (Martin Tournoij, Niederlande; goatcounter.com). Übertragen werden: der Ereignisname „Spielstart“, die Bildschirmgröße, die Domain der Seite, von der du kamst (z. B. itch.io), sowie technisch bedingt deine IP-Adresse und Browserkennung. GoatCounter setzt keine Cookies, speichert die IP-Adresse nicht und bildet daraus nur kurzzeitig (höchstens 8 Stunden) einen anonymen Wert, um Doppelzählungen zu vermeiden; daraus entstehen nur Gesamtzahlen (Spielstarts, Länder, Browser). Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse, die Reichweite des Projekts zu kennen). Bei aktiviertem „Do Not Track“ oder „Global Privacy Control“ wird nie gezählt; abschalten kannst du die Zählung jederzeit unter Einstellungen → Datenschutz.')}</p>` : ''}
        <p><strong>${t('Fehlerberichte:')}</strong> ${t('Werden nur übermittelt, wenn du sie selbst als GitHub-Issue einreichst. Dabei gelten die Bedingungen von GitHub; du siehst den vollständigen Inhalt vor dem Absenden.')}</p>
        <p><strong>${t('Deine Rechte:')}</strong> ${t('Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und Beschwerde bei einer Aufsichtsbehörde. Lokale Daten löschst du jederzeit unter Einstellungen → Datenschutz.')}</p>`,
      lizenzen: `<h4>${t('Kartendaten')}</h4>
        <p>${t('Straßen, Gebäude, Gewässer und Grenzen:')} <strong>${t('© OpenStreetMap-Mitwirkende')}</strong>, ${t('verfügbar unter der')}
        <strong>Open Database License (ODbL) 1.0</strong> – <span class="mono">openstreetmap.org/copyright</span>.
        ${t('Die aufbereiteten Kartenkacheln dieses Spiels sind eine abgeleitete Datenbank und stehen ebenfalls unter der ODbL; sie liegen im Ordner {osm} der Website, das Erzeugungsskript im Quellcode ({script}).', { osm: '<span class="mono">osm/</span>', script: '<span class="mono">tools/build_osm.py</span>' })}</p>
        <h4>${t('Software')}</h4>
        <p><strong>three.js</strong> – ${t('MIT-Lizenz')}, © 2010–2024 three.js authors<br>
        <strong>Vite</strong> ${t('(Build-Werkzeug)')} – ${t('MIT-Lizenz')}, © 2019–present VoidZero Inc. and Vite contributors</p>
        <h4>${t('Schriften')}</h4>
        <p><strong>Atkinson Hyperlegible</strong> – © 2020 Braille Institute of America, Inc.<br>
        <strong>Jersey 10</strong> – © 2023 The Soft Type Project Authors<br>
        ${t('Beide unter der SIL Open Font License 1.1; die Lizenztexte liegen im Ordner {dir} der Website.', { dir: '<span class="mono">licenses/</span>' })}</p>
        <h4>${t('Grafik, Ton, Musik')}</h4>
        <p>${t('Alle Modelle, Texturen, Klänge und die Musik werden im Programm erzeugt. Es werden keine fremden Grafiken, Aufnahmen oder Marken verwendet. Logo und App-Icon wurden KI-gestützt für dieses Projekt erstellt.')}</p>
        <h4>${t('Dieses Spiel')}</h4>
        <p>${t('Quellcode: {mit}, © 2026 {name}. Ausgenommen sind Name, Logo und Markengrafiken (alle Rechte vorbehalten) sowie die Kartendaten (ODbL). Vollständiger Text: Datei {license} im Quellcode.', { mit: `<strong>${t('MIT-Lizenz')}</strong>`, name: esc(I.name), license: '<span class="mono">LICENSE</span>' })}</p>`,
      hinweise: `<h4>${t('Altersempfehlung: ab {age}', { age: AGE_MIN })}</h4>
        <p>${t('Inhalte: Gewalt mit Schuss- und Stichwaffen, Drogenhandel, Erpressung, Zuhälterei als Spielthema, Korruption, Schimpfwörter. Selbstkennzeichnung; eine Einstufung durch USK/IARC liegt noch nicht vor.')}</p>
        <h4>${t('Fiktion')}</h4>
        <p>${t('Alle Figuren, Gruppen, Firmen und Amtsträger sind frei erfunden. Orte und Behördenbezeichnungen dienen nur als Kulisse; Namen sind bewusst verfremdet. Das Spiel stellt keine realen Personen oder Familien dar und verherrlicht keine Kriminalität.')}</p>
        <h4>${t('Hilfe')}</h4>
        <p>${t('Wenn dich Themen des Spiels belasten: Telefonseelsorge 0800 111 0 111 · Sucht &amp; Drogen Hotline 01806 313031.')}</p>`
    }[tab];
    return `${this._head(t('RECHTLICHES'))}
      <div class="modal-body shell-body">
        <div class="filter-row stabs">${tabs}</div>
        <div class="legal-text">${body}</div>
        <div class="shell-actions"><button class="px-btn primary" data-shell="back">${t('ZURÜCK')}</button></div>
      </div>`;
  }

  _errorsHtml() {
    const list = this.reporter ? this.reporter.list() : [];
    const rows = list.map((r) => `<div class="err-row">
        <div><strong>${esc(r.name)}</strong>: ${esc(r.message)}<br><span class="dim">${fmtDate(Date.parse(r.at))} · v${esc(r.version)} · ${esc(r.source)}</span></div>
        <div class="slot-btns">
          <button class="px-btn sm" data-shell="err-copy" data-id="${r.id}">${t('KOPIEREN')}</button>
          ${GITHUB_REPO ? `<button class="px-btn sm primary" data-shell="err-issue" data-id="${r.id}">${t('MELDEN')}</button>` : ''}
        </div></div>`).join('') || `<p class="dim">${t('Keine Fehler aufgezeichnet. Sehr gut.')}</p>`;
    return `${this._head(t('FEHLERBERICHTE'), `<span class="badge-gold">${t('LOKAL')}</span>`)}
      <div class="modal-body shell-body">
        <p class="dim">${t('Berichte enthalten Version, Browser, Grafikkarte, Fehlerstelle und die letzten Menü-/Spielaktionen – keine Namen aus deinem Spielstand. „Melden“ öffnet ein vorausgefülltes GitHub-Issue, das du vor dem Absenden prüfen kannst.')}</p>
        <div class="slot-list">${rows}</div>
        <div class="shell-actions">
          <button class="px-btn sm danger" data-shell="err-clear" ${list.length ? '' : 'disabled'}>${t('LISTE LEEREN')}</button>
          <button class="px-btn primary" data-shell="back">${t('ZURÜCK')}</button>
        </div>
      </div>`;
  }

  _crashHtml() {
    const r = this.crashReport;
    return `${this._head(t('ETWAS IST SCHIEFGELAUFEN'), `<span class="badge-red">${t('FEHLER')}</span>`)}
      <div class="modal-body shell-body">
        <p>${t('Ein unerwarteter Fehler ist aufgetreten. Dein Spielstand wurde gerade gesichert.')}</p>
        <pre class="err-pre">${esc(r ? `${r.name}: ${r.message}` : '')}</pre>
        <div class="title-menu">
          <button class="px-btn primary lg" data-shell="crash-continue">${t('WEITERSPIELEN')}</button>
          <button class="px-btn lg" data-shell="crash-reload">${t('NEU LADEN')}</button>
          <button class="px-btn lg" data-shell="err-copy" data-id="${r ? r.id : ''}">${t('BERICHT KOPIEREN')}</button>
          ${GITHUB_REPO ? `<button class="px-btn lg" data-shell="err-issue" data-id="${r ? r.id : ''}">${t('ALS GITHUB-ISSUE MELDEN')}</button>` : ''}
        </div>
      </div>`;
  }

  // ------------------------------------------------------------------ Aktionen
  _act(a, d) {
    const store = this.engine.store;
    if (a.startsWith('mp-')) { this.multi.act(a, d); return; }
    switch (a) {
      case 'age-ok': localStorage.setItem(AGE_KEY, '1'); this.open('title', false); break;
      case 'age-no': window.location.href = 'about:blank'; break;
      case 'continue': this._loadSlot(store.latestSlot()); break;
      case 'quick':
        // Ein neues Spiel überschreibt den automatischen Spielstand
        if (store.meta().auto && !this.confirmQuick) { this.confirmQuick = true; this._render(); return; }
        this.confirmQuick = false;
        countPlay();
        this.view = null; this.stack = [];
        this.elBackdrop.classList.add('hidden');
        this.ui.quickStart();
        break;
      case 'new':
        countPlay();
        this.view = null; this.stack = [];
        this.elBackdrop.classList.add('hidden');
        this.ui.openCreator();
        this._syncPause();
        break;
      case 'resume': this.close(); break;
      case 'back': this.back(); break;
      case 'slots': this.open('slots'); break;
      case 'multi': if (this.multi) this.open('multi'); else this.ui.toast(t('Einen Moment, das lädt noch.'), 'info'); break;
      case 'settings': this.open('settings'); break;
      case 'legal': this.open('legal'); break;
      case 'errors': this.open('errors'); break;
      case 'help': this.close(); this.ui.setTab('help'); break;
      case 'to-title':
        this.engine.save('auto');
        if (this.multi) this.multi.session.leave();
        this.inGame = false;
        this.stack = [];
        this.open('title', false);
        break;
      case 'stab': this.settingsTab = d.tab; this._render(); break;
      case 'ltab': this.legalTab = d.tab; this._render(); break;
      case 'save-slot':
        if (this.engine.save(d.slot)) { store.currentSlot = d.slot; this.ui.toast(t('Gespeichert: {slot}', { slot: slotName(d.slot) }), 'success'); }
        else this.ui.toast(store.lastError || t('Speichern fehlgeschlagen'), 'error');
        this._render();
        break;
      case 'load-slot': this._loadSlot(d.slot); break;
      case 'delete-slot':
        if (this.confirmDelete !== d.slot) { this.confirmDelete = d.slot; this.ui.toast(t('Nochmal LÖSCHEN klicken, um {slot} endgültig zu löschen.', { slot: slotName(d.slot) }), 'error'); return; }
        this.confirmDelete = null;
        store.remove(d.slot);
        this.ui.toast(t('{slot} gelöscht.', { slot: slotName(d.slot) }), 'info');
        this._render();
        break;
      case 'export-slot': {
        const text = store.exportText(d.slot);
        if (!text) return;
        const blob = new Blob([text], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `berlin-syndikat-${d.slot}-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        break;
      }
      case 'bind': this.capture = { action: d.action, slot: Number(d.slot) }; this._render(); break;
      case 'keys-reset': settings.set('keys', JSON.parse(JSON.stringify(DEFAULT_KEYS))); this._render(); break;
      case 'settings-reset': settings.reset(); this._render(); break;
      case 'wipe':
        if (!this.confirmWipe) { this.confirmWipe = true; this.ui.toast(t('Nochmal klicken: löscht alle Spielstände, Einstellungen und Berichte.'), 'error'); return; }
        Object.keys(localStorage).filter((k) => k.startsWith('berlin_syndikat')).forEach((k) => localStorage.removeItem(k));
        window.location.reload();
        break;
      case 'err-copy': {
        const r = this.reporter.list().find((x) => x.id === d.id) || this.crashReport;
        if (r) navigator.clipboard?.writeText(this.reporter.format(r)).then(() => this.ui.toast(t('Bericht kopiert.'), 'success'), () => this.ui.toast(t('Kopieren nicht möglich.'), 'error'));
        break;
      }
      case 'err-issue': {
        const r = this.reporter.list().find((x) => x.id === d.id) || this.crashReport;
        const url = r && this.reporter.issueUrl(r);
        if (url) window.open(url, '_blank', 'noopener');
        break;
      }
      case 'err-clear': this.reporter.clear(); this._render(); break;
      case 'crash-continue': this.crashReport = null; this.close(); break;
      case 'crash-reload': window.location.reload(); break;
      case 'serve': this.ui.serveJailTime(); break;
      default: break;
    }
  }

  // Im Spiel ankommen, nachdem ein Stand geladen ist
  entered() {
    countPlay();
    this.inGame = true;
    this.view = null; this.stack = [];
    this.elBackdrop.classList.add('hidden');
    this.ui._afterLoad();
    this._syncPause();
  }

  enter(slot) { const ok = this.engine.load(slot); if (ok) this.entered(); else this.ui.toast(this.engine.store.lastError || t('Spielstand konnte nicht geladen werden.'), 'error'); return ok; }

  async _loadSlot(slot) {
    if (!slot) return;
    if (this.multi && this.multi.session.active) await this.multi.session.leave();
    if (this.engine.load(slot)) {
      this.entered();
      const warn = this.engine.store.lastError;
      this.ui.toast(warn || t('Geladen: {slot}', { slot: slotName(slot) }), warn ? 'error' : 'success');
    } else {
      this.ui.toast(this.engine.store.lastError || t('Spielstand konnte nicht geladen werden.'), 'error');
      this._render();
    }
  }

  _onChange(e) {
    const el = e.target;
    if (el.dataset.mp) { this.multi.input(el); return; }
    if (el.dataset.shellFile === 'mp-import' && el.files && el.files[0]) { this.multi.import(el.files[0]); return; }
    if (el.dataset.shellFile === 'import' && el.files && el.files[0]) {
      const slot = SLOTS.find((s) => s !== 'auto' && !this.engine.store.has(s)) || '3';
      el.files[0].text().then((text) => {
        try {
          this.engine.store.importText(text, slot, () => this.engine._fresh({}));
          this.ui.toast(t('Importiert in {slot}.', { slot: slotName(slot) }), 'success');
        } catch (err) {
          this.ui.toast(t('Import fehlgeschlagen: {err}', { err: err.message }), 'error');
        }
        this._render();
      });
      return;
    }
    // Sprache: speichern und Seite neu laden
    if (el.dataset.lang) {
      if (el.value !== LANG) {
        try { if (this.inGame) this.engine.save('auto'); } catch { /* weiter */ }
        setLang(el.value);
      }
      return;
    }
    const key = el.dataset.set;
    if (!key) return;
    let val = el.type === 'checkbox' ? el.checked : el.value;
    if (key === 'fontScale' || key === 'pixelSize') val = Number(val);
    settings.set(key, val);
    if (el.tagName === 'SELECT' || el.type === 'checkbox') this._render();
  }

  _onInput(e) {
    const el = e.target;
    if (el.dataset.mp) { this.multi.input(el); return; }
    if (el.type !== 'range' || !el.dataset.set) return;
    settings.set(el.dataset.set, Number(el.value));
    const b = el.parentElement.querySelector('b');
    if (b) b.textContent = `${Math.round(Number(el.value) * 100)} %`;
  }

  // ------------------------------------------------------------------ Anzeige-Optionen
  _applyDisplay() {
    const v = settings.values;
    const root = document.documentElement;
    root.style.setProperty('--ui-user', String(v.fontScale || 1));
    document.body.classList.toggle('reduce-motion', Boolean(v.reduceMotion));
    document.body.classList.toggle('no-crt', !v.crt || v.reduceMotion);
    // Farbsehschwäche: Signalfarben auf unterscheidbare Paare umstellen (Okabe-Ito-Palette)
    ['protan', 'deutan', 'tritan'].forEach((m) => document.body.classList.toggle(`cb-${m}`, v.colorblind === m));
    this.elFps.classList.toggle('hidden', !v.showFps);
  }

  // ------------------------------------------------------------------ Laufende Anzeige
  frame(dt) {
    if (settings.values.showFps && this.world.fps) {
      this._fpsT = (this._fpsT || 0) + dt;
      if (this._fpsT > 0.5) {
        this._fpsT = 0;
        const q = this.world.quality;
        this.elFps.textContent = `${Math.round(this.world.fps)} FPS · ${q ? t(q.label) : ''} · ${Math.round((this.world.renderScale || 1) * (this.world.dynScale || 1) * 100)} %`;
      }
    }
    const e = this.engine;
    const jailed = this.inGame && e.isJailed();
    this.elJail.classList.toggle('hidden', !jailed);
    if (jailed) {
      const h = e.jailHoursLeft();
      const txt = t('{boss} sitzt in der U-Haft-Anstalt Alt-Moabit.', { boss: e.state.bossName });
      if (this._jailTxt !== txt) { this._jailTxt = txt; document.getElementById('jail-text').textContent = txt; }
      document.getElementById('jail-clock').textContent = t('noch {span}', { span: spanText(h) });
    }
    const watched = this.inGame && !jailed && (e.isWatched() || e.isWeak());
    this.elWatch.classList.toggle('hidden', !watched);
    if (watched) {
      const parts = [];
      if (e.isWatched()) parts.push(t('BEOBACHTUNG {span}', { span: spanText(e.state.watchUntil - e.now) }));
      if (e.isWeak()) parts.push(t('GESCHWÄCHT {span}', { span: spanText(e.state.weakUntil - e.now) }));
      this.elWatch.textContent = parts.join(' · ');
    }
  }

  showCrash(report) {
    this.crashReport = report;
    try { if (this.inGame) this.engine.save('auto'); } catch { /* */ }
    this.open('crash');
  }
}
