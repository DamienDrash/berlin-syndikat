import { COLS, PICTURE, PIC_H, PIC_W, SPATZ, TILE } from '../data/secrets/spatz.js';
import { CODE, EGGS } from '../data/secrets/eggs.js';
import { TAPES } from '../data/secrets/tapes.js';
import { STICKER_SITES, TAPE_SITES } from '../engine/secrets.js';
import { tx } from '../data/story/dsl.js';
import { OSM_OVERVIEW } from '../data/berlinMapGeo.js';
import {
  TIERS, KIEZE, CREW_ROLES, CREW_OPS, RACKETS, RACKET_SLOTS, FRONTS, OFFICIALS, VICTORY
} from '../data/gameCatalog.js';
import {
  ATTRS, ATTR_START, ATTR_FREE_POINTS, ATTR_CREATE_MAX, ATTR_MAX, LOOK_OPTIONS, DEFAULT_LOOK, BACKGROUNDS, WEAPONS, ARMOR,
  CONTACTS, MISSION_CATS, TASKS, MERC_ROLES, BLACKMAIL_ROLES, VEHICLE_STATS
} from '../data/streetCatalog.js';
import { wealthFactor } from '../engine/gameState.js';
import { spanText, STEPS_PER_ROUND } from '../engine/gameClock.js';
import { glyph, withKeys, input } from '../engine/inputGlyphs.js';

import { HEAD, WEAR, CARRY, styleFor, randomStyle } from '../engine/iso/figureStyle.js';
import { CharacterPreview } from '../engine/iso/characterPreview.js';
import { settings } from '../engine/settings.js';
import { sfx } from '../engine/sound.js';
import { iconSvg, hydrateIcons } from './icons.js';
import { Windshield } from './windshield.js';
import { whenText } from '../data/weatherJobs.js';
import { portraitFor, portraitImg, faceOf } from './portrait.js';
import { CAST, RIVAL_CAST } from '../data/story/cast.js';
import { t, num, eur, LANG, LOCALE } from '../i18n/index.js';

const fmtEur = eur;
const dec = (v, d) => v.toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });
const KDEF = new Map(KIEZE.map((k) => [k.id, k]));
const ROLE = new Map(CREW_ROLES.map((r) => [r.id, r]));
const STATUS_TXT = { frei: t('FREI'), wache: t('WACHE'), aufgabe: t('AUFGABE'), einsatz: t('IM EINSATZ'), verletzt: t('VERLETZT'), haft: t('U-HAFT') };
const TYPE_TXT = { soeldner: t('Söldner'), erpresst: t('erpresst'), uebernommen: t('übergelaufen') };
const OFFER_TXT = { neu: t('NEU'), angenommen: t('ANGENOMMEN'), aktiv: t('LÄUFT'), erledigt: t('ERLEDIGT'), gescheitert: t('GESCHEITERT'), abgelehnt: t('ABGELEHNT'), abgelaufen: t('ABGELAUFEN') };
const PLAYER_COLOR = '#f6c945';
const NEUTRAL_COLOR = '#b8a888';
const WEATHER_NAMES = { klar: t('Klar'), bewoelkt: t('Bewölkt'), regen: t('Regen'), gewitter: t('Gewitter'), nebel: t('Nebel'), schnee: t('Schnee') };
const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'].map((d) => t(d));

// Helle Signalfarben für Text auf Papier abdunkeln (Lesbarkeit)
export function inkColor(hex) {
  if (!hex || hex[0] !== '#' || hex.length < 7) return hex;
  const n = parseInt(hex.slice(1, 7), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum > 0.5) { const f = 0.5 / lum; r *= f; g *= f; b *= f; }
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

// Porträt-Merkmale für die eigene Figur aus dem Charakter-Editor
export function bossPortraitOpts(look) {
  if (!look) return {};
  const [head, wear] = styleFor(look);
  return { skin: look.skin, hair: look.hair, shirt: look.top, accent: look.accent, head, wear, locken: false, beard: false, scar: false, shades: false };
}

// Auswahl im Charakter-Editor; slot = Stelle in look.style (Kopf, Oberteil, Gepäck)
const STYLE_OPTIONS = {
  head: { slot: 0, label: 'Frisur', items: [[HEAD.KURZ, 'Kurz'], [HEAD.LANG, 'Lang'], [HEAD.DUTT, 'Dutt'], [HEAD.KAPPE, 'Kappe'], [HEAD.MUETZE, 'Mütze'], [HEAD.GLATZE, 'Glatze']] },
  wear: { slot: 1, label: 'Kleidung', items: [[WEAR.SHIRT, 'T-Shirt'], [WEAR.JACKE, 'Jacke'], [WEAR.KAPUZE, 'Hoodie'], [WEAR.MANTEL, 'Mantel'], [WEAR.ROCK, 'Rock'], [WEAR.STREIFEN, 'Streifen']] },
  carry: { slot: 2, label: 'Gepäck', items: [[CARRY.NICHTS, 'Nichts'], [CARRY.RUCKSACK, 'Rucksack'], [CARRY.TASCHE, 'Tasche'], [CARRY.TUETE, 'Tüte']] }
};
const BUILDS = [[0.94, 'schmal'], [1, 'normal'], [1.07, 'kräftig']];

export class UIController {
  constructor(engine, world) {
    this.engine = engine;
    this.world = world;
    this.activeTab = 'missions';
    this.offerFilter = 'offen';
    this.labelEls = new Map();
    this.kiezEls = new Map();
    this.panelHover = false;
    this.pendingPanel = false;
    this._hudT = 0;

    this.journalOpen = false;
    this._hotbarSig = '';
    this._questSig = '';
    this._lastCash = null;

    this._cacheDom();
    const lead = document.querySelector('.intro-lead');
    if (lead && LANG !== 'de') lead.innerHTML = t('Du fängst <strong>allein</strong> an. Aufträge bekommst du von Kontakten und von Leuten auf der Straße. Mit Respekt und Geld holst du dir Leute, wirst zur <strong>Straßenbande</strong>, sicherst Kiez um Kiez und baust ein <strong>Syndikat</strong> auf – bis deine <strong>Großfamilie</strong> die Unterwelt regiert.');
    hydrateIcons();
    this._bindStaticControls();
    this._initFloatingLabels();
    this._fillStartSelect();
    this._initCreator();
    this.refreshGlyphs();
    input.listeners.add(() => { this.refreshGlyphs(); this._questSig = ''; });
    settings.onChange(() => this.refreshGlyphs());
    this.elActionHud.addEventListener('click', () => { if (this._hint) this.world.doActions(this._hint.action); });
  }

  // -------------------------------------------------------------------------
  // Figur erstellen
  // -------------------------------------------------------------------------
  _initCreator() {
    this.creator = {
      tab: 'look',
      look: { ...DEFAULT_LOOK, style: styleFor(DEFAULT_LOOK) },
      bg: 'dealer',
      attrs: Object.fromEntries(ATTRS.map((a) => [a.id, ATTR_START]))
    };
    const c = this.creator;
    const $ = (id) => document.getElementById(id);
    if (!$('creator-look')) return;

    // Reiter: Klick oder Pfeiltasten
    const tabs = [...document.querySelectorAll('[data-ctab]')];
    tabs.forEach((el, i) => {
      el.addEventListener('click', () => { sfx.click(); this._creatorTab(el.dataset.ctab); });
      el.addEventListener('keydown', (ev) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
        if (!d) return;
        const next = tabs[(i + d + tabs.length) % tabs.length];
        this._creatorTab(next.dataset.ctab);
        next.focus();
      });
    });

    // Farben, Frisur, Kleidung, Statur sind Auswahlfelder (radio): Pfeiltasten gehen ohne weiteren Code
    $('creator-look').addEventListener('change', (ev) => {
      const { name, value } = ev.target;
      const look = c.look, k = name.slice(3);
      if (k === 'build') look.build = Number(value);
      else if (k in STYLE_OPTIONS) {
        look.style = look.style.slice();
        look.style[STYLE_OPTIONS[k].slot] = Number(value);
        look.bald = look.style[0] === HEAD.GLATZE;
      } else look[k] = value;
      sfx.click();
      this._renderCreator();
    });
    $('creator-bg').addEventListener('change', (ev) => { sfx.click(); c.bg = ev.target.value; this._renderCreator(); });
    $('creator-attrs').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-attr]');
      if (!b) return;
      const d = Number(b.dataset.d);
      const v = c.attrs[b.dataset.attr] + d;
      if (v < ATTR_START || v > ATTR_CREATE_MAX || (d > 0 && this._creatorUsed() >= ATTR_FREE_POINTS)) { sfx.error(); return; }
      sfx.click();
      c.attrs[b.dataset.attr] = v;
      this._renderCreator();
    });
    $('creator-random').addEventListener('click', () => {
      sfx.click();
      Object.entries(LOOK_OPTIONS).forEach(([k, arr]) => { c.look[k] = arr[Math.floor(Math.random() * arr.length)]; });
      c.look.style = randomStyle(Math.random);
      c.look.bald = c.look.style[0] === HEAD.GLATZE;
      c.look.build = BUILDS[Math.floor(Math.random() * BUILDS.length)][0];
      this._renderCreator();
    });

    // Figur drehen: Knöpfe, Ziehen, Pfeiltasten
    const turn = (d, instant) => { if (this.preview) this.preview.turn(d, instant); };
    $('creator-left').addEventListener('click', () => turn(-Math.PI / 4));
    $('creator-right').addEventListener('click', () => turn(Math.PI / 4));
    const cv = $('creator-preview');
    cv.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      turn(ev.key === 'ArrowLeft' ? -Math.PI / 8 : Math.PI / 8);
    });
    let lastX = null;
    cv.addEventListener('pointerdown', (ev) => { lastX = ev.clientX; cv.setPointerCapture(ev.pointerId); });
    cv.addEventListener('pointermove', (ev) => {
      if (lastX === null) return;
      turn((ev.clientX - lastX) * 0.014, true);
      lastX = ev.clientX;
    });
    ['pointerup', 'pointercancel'].forEach((n) => cv.addEventListener(n, () => { lastX = null; }));
    this._renderCreator();
  }

  _creatorTab(id) {
    this.creator.tab = id;
    document.querySelectorAll('[data-ctab]').forEach((el) => {
      const on = el.dataset.ctab === id;
      el.setAttribute('aria-selected', String(on));
      el.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(`cp-${el.dataset.ctab}`);
      panel.classList.toggle('on', on);
      if (on) panel.parentElement.scrollTop = 0;
    });
  }

  _creatorUsed() {
    return Object.values(this.creator.attrs).reduce((s, v) => s + (v - ATTR_START), 0);
  }

  _renderCreator() {
    const c = this.creator;
    const { look } = c;
    const [head, wear, carry] = look.style;
    const focus = document.activeElement && document.activeElement.id;
    const radio = (group, value, sel, cls, inner, i) => `<label class="${cls} ${sel ? 'sel' : ''}"><input type="radio" id="cr-${group}-${i}" name="cr-${group}" value="${value}" ${sel ? 'checked' : ''}>${inner}</label>`;
    const row = (label, group, inner) => `<div class="look-row" role="radiogroup" aria-label="${label}"><span class="look-label">${label}</span><div class="${group}">${inner}</div></div>`;
    const choice = (k) => {
      const o = STYLE_OPTIONS[k];
      return row(t(o.label), 'choices', o.items.map(([v, l], i) => radio(k, v, look.style[o.slot] === v, 'choice', t(l), i)).join(''));
    };
    const colors = (k, label) => {
      const list = LOOK_OPTIONS[k].includes(look[k]) ? LOOK_OPTIONS[k] : [look[k], ...LOOK_OPTIONS[k]];
      return row(label, 'swatches', list.map((col, i) => radio(k, col, look[k] === col, 'swatch', `<i style="background:${col}"></i><span class="sr-only">${label} ${i + 1}</span>`, i)).join(''));
    };
    // Nur zeigen, was an der Figur gerade zu sehen ist
    const accent = [HEAD.KAPPE, HEAD.MUETZE].includes(head) || [WEAR.MANTEL, WEAR.STREIFEN].includes(wear) || [CARRY.RUCKSACK, CARRY.TASCHE].includes(carry);
    document.getElementById('creator-look').innerHTML = [
      colors('skin', t('Haut')),
      choice('head'),
      head === HEAD.GLATZE ? '' : colors('hair', t('Haarfarbe')),
      choice('wear'),
      colors('top', t('Oberteil')),
      choice('carry'),
      accent ? colors('accent', t('Akzentfarbe')) : '',
      colors('pants', t('Hose')),
      colors('shoes', t('Schuhe')),
      row(t('Statur'), 'choices', BUILDS.map(([v, l], i) => radio('build', v, look.build === v, 'choice', t(l), i)).join(''))
    ].join('');

    document.getElementById('creator-bg').innerHTML = BACKGROUNDS.map((b, i) => {
      const bonus = Object.entries(b.attrs).map(([a, v]) => `${ATTRS.find((x) => x.id === a).name} +${v}`).join(', ');
      return radio('bg', b.id, c.bg === b.id, 'bg-card', `<b>${b.name}</b><span>${b.desc}</span><i>${bonus} · ${t('Startgeld {cash}', { cash: fmtEur(b.cash) })}</i><span>${b.perk}</span>`, i);
    }).join('');

    const bg = BACKGROUNDS.find((b) => b.id === c.bg);
    const left = ATTR_FREE_POINTS - this._creatorUsed();
    const pts = document.getElementById('creator-points');
    pts.textContent = left ? `+${left}` : '';
    pts.classList.toggle('hidden', !left);
    document.getElementById('creator-attrs').innerHTML = `<p class="attr-left">${left ? t('Noch {n} Punkte zu verteilen', { n: left }) : t('Alle Punkte verteilt')}</p>` + ATTRS.map((a) => {
      const v = c.attrs[a.id];
      const bonus = bg.attrs[a.id] || 0;
      return `<div class="attr-row"><div class="attr-name"><b>${a.name}</b><small>${a.desc}</small></div>
        <button type="button" class="px-btn" id="at-${a.id}-m" data-attr="${a.id}" data-d="-1" aria-label="${a.name} −1" ${v <= ATTR_START ? 'disabled' : ''}>−</button>
        <span class="val">${v}${bonus ? `<span class="bonus">+${bonus}</span>` : ''}</span>
        <button type="button" class="px-btn" id="at-${a.id}-p" data-attr="${a.id}" data-d="1" aria-label="${a.name} +1" ${v >= ATTR_CREATE_MAX || !left ? 'disabled' : ''}>+</button></div>`;
    }).join('');
    this._creatorTab(c.tab);
    if (focus && document.activeElement.id !== focus) document.getElementById(focus)?.focus({ preventScroll: true });
    if (this.preview) this.preview.setLook(look);
  }

  // Jedes Bild vor der Spielwelt: Vorschau zeichnen, solange der Editor offen ist
  drawCreator(dt) {
    if (this.elStartModal.classList.contains('hidden')) {
      if (this.preview) { this.preview.dispose(); this.preview = null; }
      return;
    }
    if (!this.preview) {
      this.preview = new CharacterPreview(this.world.renderer);
      this.preview.setLook(this.creator.look);
    }
    this.preview.draw(document.getElementById('creator-preview'), dt, this.world._postOptions());
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.elOrgName = $('org-name-display');
    this.elOrgTier = $('org-tier-display');
    this.elDirty = $('stat-dirty');
    this.elClean = $('stat-clean');
    this.elRespect = $('stat-respect');
    this.elCrew = $('stat-crew');
    this.elTurf = $('stat-turf');
    this.elHeat = $('stat-heat');
    this.elHeatBar = $('heat-bar-fill');
    this.elWantedStars = $('wanted-stars');
    this.elClock = $('clock-display');
    this.elClockDay = $('clock-day');
    this.elClockIcon = $('clock-icon');
    this.elWeather = $('clock-weather');
    this.elPortrait = $('hud-portrait');
    this.elJournal = $('journal');
    this.elJournalBook = this.elJournal ? this.elJournal.querySelector('.journal-book') : null;
    this.elQuest = $('quest-tracker');
    this.elQuestOffers = $('quest-offers');
    this.elHotbar = $('hotbar');
    this.elEventPortrait = $('event-portrait');
    this.elTicker = $('ticker-text');
    this.elStreetBanner = $('street-banner');
    this.elMinimap = $('minimap-canvas');
    this.minimapCtx = this.elMinimap ? this.elMinimap.getContext('2d') : null;
    this.btnModeStreet = $('btn-mode-street');
    this.btnModeSim = $('btn-mode-city');
    this.elDistrictList = $('district-list');
    this.elDistrictCard = $('selected-district-card');
    this.elTabContent = $('tab-content');
    this.elRightPanel = $('right-panel');
    this.elLabelsLayer = $('district-labels');
    this.elToastContainer = $('toast-container');
    this.elStartModal = $('start-modal');
    this.elEventModal = $('event-modal');
    this.elEventTitle = $('event-title');
    this.elEventTag = $('event-tag');
    this.elEventDesc = $('event-desc');
    this.elEventChoices = $('event-choices');
    this.elHealth = $('health-fill');
    this.elArmor = $('armor-fill');
    this.elWeaponName = $('wh-name');
    this.elWeaponAmmo = $('wh-ammo');
    this.elActionHud = $('action-hud');
    this.elActionBox = this.elActionHud.querySelector('.ah-box');
    this.elActionKey = $('ah-key');
    this.elActionText = $('ah-text');
    this.elActionProg = $('ah-prog');
    this.elMissionHud = $('mission-hud');
    this.mh = {
      cat: $('mh-cat'), title: $('mh-title'), step: $('mh-step'), text: $('mh-text'),
      dist: $('mh-dist'), time: $('mh-time'), prog: $('mh-prog'), label: $('mh-label')
    };
  }

  _fillStartSelect() {
    const sel = document.getElementById('input-start-district');
    if (!sel) return;
    const free = KIEZE.filter((k) => !this.engine.state.kieze.find((x) => x.id === k.id)?.owner || k.id === 'sonnenallee');
    const dn = (id) => this.engine.state.districts.find((d) => d.id === id)?.name || id;
    sel.innerHTML = free.map((k) => `<option value="${k.id}" ${k.id === 'sonnenallee' ? 'selected' : ''}>${k.name} (${dn(k.districtId)})</option>`).join('');
  }

  _bindStaticControls() {
    document.querySelectorAll('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.engine.speed = Number(btn.dataset.speed);
        document.querySelectorAll('[data-speed]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    const btnSound = document.getElementById('btn-sound');
    btnSound.addEventListener('click', () => {
      const on = sfx.toggle();
      const ico = btnSound.querySelector('[data-icon]');
      ico.dataset.icon = on ? 'sound' : 'mute';
      hydrateIcons(btnSound);
      btnSound.classList.toggle('off', !on);
    });

    // Akte
    const btnJournal = document.getElementById('btn-journal');
    if (btnJournal) btnJournal.addEventListener('click', () => { sfx.click(); this.toggleJournal(); });
    const btnClose = document.getElementById('journal-close');
    if (btnClose) btnClose.addEventListener('click', () => { sfx.click(); this.closeJournal(); });
    if (this.elJournal) {
      this.elJournal.addEventListener('mousedown', (e) => { if (e.target === this.elJournal) { sfx.click(); this.closeJournal(); } });
    }

    // Waffenleiste: Klick wählt die Waffe
    if (this.elHotbar) {
      this.elHotbar.addEventListener('click', (e) => {
        const slot = e.target.closest('[data-weapon]');
        if (!slot) return;
        sfx.click();
        const res = this.engine.equip(slot.dataset.weapon);
        if (!res.ok) this.toast(res.msg, 'error');
        this._hotbarSig = '';
      });
    }

    // Auftragszettel: Klick öffnet die Aufträge in der Akte
    if (this.elQuest) {
      this.elQuest.addEventListener('click', (e) => {
        if (e.target.closest('[data-quest]') || e.target.closest('.qt-more')) {
          sfx.click();
          this.openJournal('missions');
        }
      });
    }

    document.getElementById('btn-save').addEventListener('click', () => {
      sfx.click();
      const slot = this.engine.store.currentSlot;
      if (this.engine.save(slot)) this.toast(t('Gespeichert ({slot}). Weitere Plätze im Menü.', { slot: slot === 'auto' ? t('Autosave') : t('Platz {n}', { n: slot }) }), 'success');
    });
    document.getElementById('btn-menu').addEventListener('click', () => {
      sfx.click();
      if (this.shell) this.shell.togglePause();
    });

    const btnRotL = document.getElementById('btn-rot-left');
    const btnRotR = document.getElementById('btn-rot-right');
    if (btnRotL) btnRotL.addEventListener('click', () => { sfx.click(); this.world.rotateCamera(-1); });
    if (btnRotR) btnRotR.addEventListener('click', () => { sfx.click(); this.world.rotateCamera(1); });

    if (this.btnModeStreet) this.btnModeStreet.addEventListener('click', () => { sfx.click(); this.setViewMode('street'); });
    if (this.btnModeSim) this.btnModeSim.addEventListener('click', () => { sfx.click(); this.setViewMode('city'); });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.setTab(btn.dataset.tab);
      });
    });

    // Panel nicht neu aufbauen, solange die Maus darüber ist (keine verlorenen Klicks)
    this.elRightPanel.addEventListener('mouseenter', () => { this.panelHover = true; });
    this.elRightPanel.addEventListener('mouseleave', () => {
      this.panelHover = false;
      if (this.pendingPanel) { this.pendingPanel = false; this.renderRightPanel(); }
    });

    // Delegierte Klicks im rechten Panel
    this.elTabContent.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn || btn.disabled) return;
      this._handleAction(btn.dataset.act, btn.dataset);
    });
    // Kiez-Chips in der linken Leiste
    this.elDistrictCard.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-kiez]');
      if (chip) this.selectKiez(chip.dataset.kiez, true);
    });

    document.getElementById('btn-start-new').addEventListener('click', () => {
      sfx.levelUp();
      if (this.creator.edit) { this._applyMirror(); return; }
      const orgName = document.getElementById('input-org-name').value;
      const bossName = document.getElementById('input-boss-name').value;
      const startKiez = document.getElementById('input-start-district').value;
      this.engine.startNewGame({ orgName, bossName, homeKiezId: startKiez, look: this.creator.look, attrs: this.creator.attrs, background: this.creator.bg, hold: Boolean(this.multi && this.multi.pending) });
      this._afterLoad();
      if (this.tutorial) this.tutorial.reset();
      if (this.story) this.story.beginIntro();
      if (this.multi) this.multi.started();
    });

    // Auch wenn ein Eingabefeld oder eine Farbe den Fokus hat, schließt Esc das Fenster
    this.elStartModal.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      document.getElementById('btn-creator-back').click();
    });

    document.getElementById('btn-creator-back').addEventListener('click', () => {
      sfx.click();
      this.elStartModal.classList.add('hidden');
      if (this.creator.edit) this._closeMirror();
      else if (this.shell) this.shell.open('title', false);
    });
  }

  // „Sofort spielen“: fertige Figur, Start ein paar Schritte vor Hassans Kiosk
  quickStart() {
    this.engine.startNewGame({ homeKiezId: 'sonnenallee', background: 'tuersteher' });
    this._afterLoad();
    if (this.tutorial) this.tutorial.reset();
    if (this.story) this.story.beginIntro({ near: true });
  }

  // Spiegel im Hinterzimmer: Aussehen und Namen des laufenden Spiels ändern
  openMirror() {
    const c = this.creator, s = this.engine.state;
    c.saved = { look: c.look, tab: c.tab };
    c.edit = true;
    c.look = { ...s.player.look, style: styleFor(s.player.look).slice() };
    c.tab = 'look';
    document.getElementById('input-boss-name').value = s.bossName;
    document.getElementById('input-org-name').value = s.orgName;
    this._creatorMode();
    this._renderCreator();
    this.elStartModal.classList.remove('hidden');
    if (this.shell) this.shell._syncPause();
  }

  _creatorMode() {
    const edit = Boolean(this.creator.edit);
    this.elStartModal.classList.toggle('mirror', edit);
    document.getElementById('creator-title').textContent = edit ? t('VOR DEM SPIEGEL') : t('WER BIST DU?');
    document.getElementById('ct-name').textContent = edit ? t('Name') : t('Name & Kiez');
    document.getElementById('btn-start-new').textContent = edit ? t('ÜBERNEHMEN') : t('SPIEL STARTEN');
  }

  _applyMirror() {
    const s = this.engine.state, c = this.creator;
    const name = (id) => document.getElementById(id).value.trim();
    s.player.look = { ...c.look, style: c.look.style.slice() };
    s.bossName = name('input-boss-name') || s.bossName;
    s.orgName = name('input-org-name') || s.orgName;
    const boss = s.crew.find((m) => m.uid === 'boss');
    if (boss) boss.name = s.bossName;
    this.world.player.setLook(s.player.look);
    this.world.hideout.dress();
    this.elStartModal.classList.add('hidden');
    this._closeMirror();
    this.engine.save('auto');
  }

  _closeMirror() {
    const c = this.creator;
    Object.assign(c, c.saved);
    c.edit = false;
    this._creatorMode();
    this._renderCreator();
    if (this.shell) this.shell._syncPause();
    this.renderAll();
  }

  openCreator() {
    if (this.creator.edit) { Object.assign(this.creator, this.creator.saved, { edit: false }); this._creatorMode(); this._renderCreator(); }
    this.engine.state = this.engine._fresh({});
    this._fillStartSelect();
    this.elStartModal.classList.remove('hidden');
  }

  // U-Haft absitzen: Zeit vorspulen, bis die Figur frei ist (Ereignisse laufen mit)
  serveJailTime() {
    const e = this.engine;
    let guard = 400;
    while (e.isJailed() && guard-- > 0) e._advanceHour();
    this.renderAll();
  }

  _afterLoad() {
    const s = this.engine.state;
    if (this.world.streetLife.secrets) this.world.streetLife.secrets.reset();
    this.world.hideout.leave();
    this.world.missions.cancel(true);
    this.world.businessMeshes.forEach((b) => this.world.scene.remove(b.mesh));
    this.world.businessMeshes.clear();
    this.world.syncBusinesses(s.fronts);
    this.world.setSelectedDistrict(s.selectedDistrictId, false);
    const p = this.engine.kiezPos(s.homeKiezId);
    if (p) {
      this.world.player.teleport(p.x, p.z);
      this.world.pendingSnap = true;
      this.world.camTarget.set(p.x, 0, p.z);
      this.world.camDesiredTarget.set(p.x, 0, p.z);
    }
    this.world.player.setLook(s.player.look);
    this.world.player.dropVehicle();
    this.world.player.clearParked();
    this.world.missions.health = this.engine.isWeak() ? Math.round(this.engine.maxHp() * 0.35) : this.engine.maxHp();
    this.world.missions.mag = {};
    // Taxifahrer: eigenes Taxi steht bereit
    if (s.player.startVehicle && p) {
      this.world.player.enterVehicle(s.player.startVehicle, '#ece3c6');
      this.world.player.stolen = false;
    }
    this.elStartModal.classList.add('hidden');
    if (this.shell) { this.shell.inGame = true; this.shell._syncPause(); }
    this.setViewMode('street', true);
    this.renderAll();
  }

  bossFace() { return bossPortraitOpts(this.engine.state.player.look); }

  setTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    if (this.elJournalBook) this.elJournalBook.dataset.tab = tab;
    this.elTabContent.parentElement.scrollTop = 0;
    document.querySelector(`.tab-btn[data-tab="${tab}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (tab === 'turf') this.renderDistrictSidebar();
    this.renderRightPanel(true);
  }

  // -------------------------------------------------------------------------
  // Akte (aufklappbares Notizbuch mit allen Verwaltungsseiten)
  // -------------------------------------------------------------------------
  openJournal(tab = this.activeTab) {
    if (!this.elJournal) return;
    if (this.shell && (!this.shell.inGame || this.shell.view)) return;
    this.journalOpen = true;
    this.elJournal.classList.remove('hidden');
    this.setTab(tab);
    sfx.door && sfx.door();
    if (this.shell) this.shell._syncPause();
    const first = this.elJournal.querySelector('.tab-btn.active');
    if (first) first.focus({ preventScroll: true });
  }

  closeJournal() {
    if (!this.elJournal || !this.journalOpen) return;
    this.journalOpen = false;
    this.elJournal.classList.add('hidden');
    if (this.shell) this.shell._syncPause();
  }

  toggleJournal(tab) {
    if (this.journalOpen) this.closeJournal(); else this.openJournal(tab);
  }

  _initFloatingLabels() {
    this.engine.state.districts.forEach((d) => {
      const el = document.createElement('div');
      el.className = 'map-label';
      el.innerHTML = `<span class="lbl-name">${d.name}</span><span class="lbl-ctrl">0%</span>`;
      this.elLabelsLayer.appendChild(el);
      this.labelEls.set(d.id, el);
    });
    KIEZE.forEach((k) => {
      const el = document.createElement('div');
      el.className = 'map-kiez';
      el.innerHTML = `${k.name}<span class="own"></span>`;
      el.style.display = 'none';
      el.addEventListener('click', () => this.selectKiez(k.id, true));
      this.elLabelsLayer.appendChild(el);
      this.kiezEls.set(k.id, el);
    });
  }

  setViewMode(mode, silent = false) {
    this.world.setMode(mode);
    if (this.btnModeStreet) this.btnModeStreet.classList.toggle('hidden', mode === 'street');
    if (this.btnModeSim) this.btnModeSim.classList.toggle('hidden', mode === 'city');
    document.body.classList.toggle('mode-city', mode === 'city');
    document.body.classList.toggle('mode-street', mode !== 'city');
    if (!silent) this.toast(mode === 'street' ? withKeys(t('Straße: {up} {left} {down} {right} laufen, {vehicle} Fahrzeug knacken, {interact} ansprechen, Klick angreifen')) : t('Stadtübersicht: Kieze anklicken, Reviere verwalten'), 'info');
  }

  // ---------------------------------------------------------------- Fahren
  setDriveView(view) {
    this.driveView = view;
    this._driveSig = null; // beim nächsten Bild neu aufbauen
  }

  weatherName(kind) { return WEATHER_NAMES[kind] || kind; }

  showRadio(name) {
    this.radioName = name;
    const a = document.getElementById('drive-radio');
    const b = document.getElementById('dash-radio');
    if (a) a.textContent = name;
    if (b) b.textContent = name;
  }

  _gear(pl) {
    if (pl.fwdSpeed < -0.3) return 'R';
    if (pl.speed < 0.3) return 'N';
    const f = pl.speed / Math.max(1, pl.vehicleSpeed());
    return String(Math.min(5, 1 + Math.floor(f * 5)));
  }

  // Jedes Bild: Fahranzeige, Cockpit-Instrumente, Spiegelrahmen, Navi
  updateCockpit(dt = 0) {
    const pl = this.world.player;
    const street = this.world.mode === 'street';
    const driving = street && !!pl.inVehicle;
    const cockpit = driving && this.world.cockpitActive;
    const sig = `${driving}|${cockpit}|${pl.vehicleType}`;
    const el = this._ck || (this._ck = {
      root: document.getElementById('cockpit'),
      kmh: document.getElementById('drive-kmh'), gear: document.getElementById('drive-gear'),
      dkmh: document.getElementById('dash-kmh'), dgear: document.getElementById('dash-gear'),
      tacho: document.getElementById('dash-tacho'), wheel: document.getElementById('dash-wheel'),
      navi: document.getElementById('dash-navi'), dist: document.getElementById('navi-dist'), street: document.getElementById('navi-street'),
      extra: document.getElementById('dash-extra'), hp: document.getElementById('dash-hp'), veh: document.getElementById('dash-veh'),
      mirrors: [...document.querySelectorAll('#cockpit .mirror-frame')]
    });
    if (sig !== this._driveSig) {
      this._driveSig = sig;
      document.body.classList.toggle('driving', driving && !cockpit);
      document.body.classList.toggle('drive-cockpit', cockpit);
      el.root.classList.toggle('hidden', !cockpit);
      el.root.className = el.root.className.replace(/\bv-\w+/g, '').trim();
      if (cockpit) {
        const type = pl.vehicleType || 'sedan';
        el.root.classList.add(`v-${type}`);
        const two = pl.inVehicle === 'bike';
        el.root.classList.toggle('no-mirrors', two || type === 'tram');
        el.root.classList.toggle('no-cabin', two);
        this._tachoMax = Math.ceil((pl.vehicleSpeed() * 1.2 * 3.6 * 1.25) / 20) * 20;
        this._fare = 3.9;
        hydrateIcons(el.root);
      }
      if (driving && this.radioName) this.showRadio(this.radioName);
    }
    if (!driving) return;
    const kmh = Math.round(pl.speed * 3.6);
    const gear = this._gear(pl);
    if (!cockpit) {
      if (el.kmh.textContent !== String(kmh)) el.kmh.textContent = kmh;
      if (el.gear.textContent !== gear) { el.gear.textContent = gear; el.gear.classList.toggle('rev', gear === 'R'); }
      return;
    }
    if (el.dkmh.textContent !== String(kmh)) el.dkmh.textContent = kmh;
    if (el.dgear.textContent !== gear) { el.dgear.textContent = gear; el.dgear.classList.toggle('rev', gear === 'R'); }
    el.wheel.style.transform = `rotate(${(pl.steer * (pl.inVehicle === 'bike' ? 18 : 110)).toFixed(1)}deg)`;
    const ms = this.world.missions;
    el.hp.style.width = `${Math.max(0, Math.round((ms.health / (ms.maxHp || 100)) * 100))}%`;
    const vp = pl.vehicleMaxHp ? Math.max(0, Math.round((pl.vehicleHp / pl.vehicleMaxHp) * 100)) : 0;
    el.veh.style.width = `${vp}%`;
    el.veh.classList.toggle('low', vp < 25);

    // Spiegelrahmen an die gezeichneten Spiegel legen
    const L = this.world.drive.layout;
    if (L) el.mirrors.forEach((m) => {
      const r = L[m.dataset.mirror];
      const pad = 5;
      m.style.cssText = `left:${r.x - pad}px;top:${r.y - pad}px;width:${r.w}px;height:${r.h}px`;
    });

    if (!this.windshield) this.windshield = new Windshield(document.getElementById('windshield'));
    this.windshield.update(this.world.paused ? 0 : dt, this.world.weather, pl.speed);
    this._drawTacho(el.tacho, pl.speed * 3.6, this._tachoMax || 160);
    this._dashT = (this._dashT || 0) - 1;
    if (this._dashT <= 0) {
      this._dashT = 6; // Navi und Extras etwa 10× pro Sekunde
      this._drawNavi(el, pl);
      this._dashExtra(el.extra, pl);
    }
  }

  _drawTacho(cv, kmh, max) {
    const ctx = cv.getContext('2d');
    const W = cv.width, c = W / 2;
    ctx.clearRect(0, 0, W, W);
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#14110f';
    ctx.beginPath(); ctx.arc(c, c, c - 10, a0, a1); ctx.stroke();
    const trim = getComputedStyle(cv.closest('#cockpit')).getPropertyValue('--trim').trim() || '#e0913a';
    const f = Math.min(1, kmh / max);
    ctx.strokeStyle = trim;
    ctx.beginPath(); ctx.arc(c, c, c - 10, a0, a0 + (a1 - a0) * f); ctx.stroke();
    ctx.fillStyle = '#f4ead4';
    ctx.font = '11px "Jersey 10", monospace';
    ctx.textAlign = 'center';
    for (let v = 0; v <= max; v += 20) {
      const a = a0 + (a1 - a0) * (v / max);
      const x1 = c + Math.cos(a) * (c - 22), y1 = c + Math.sin(a) * (c - 22);
      ctx.fillRect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 3);
      if (v % 40 === 0) ctx.fillText(String(v), c + Math.cos(a) * (c - 36), c + Math.sin(a) * (c - 36) + 4);
    }
    const a = a0 + (a1 - a0) * f;
    ctx.strokeStyle = '#ff5a3a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.cos(a) * (c - 24), c + Math.sin(a) * (c - 24)); ctx.stroke();
    ctx.fillStyle = '#14110f';
    ctx.beginPath(); ctx.arc(c, c, 9, 0, Math.PI * 2); ctx.fill();
  }

  // Navi: Minikarte in Fahrtrichtung gedreht, Pfeil und Entfernung zum Ziel
  _drawNavi(el, pl) {
    const cv = el.navi;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#10202a';
    ctx.fillRect(0, 0, W, H);
    const mm = this.elMinimap;
    if (mm) {
      ctx.save();
      ctx.translate(W / 2, H * 0.62);
      ctx.rotate(Math.PI + pl.heading); // Fahrtrichtung zeigt nach oben
      const sc = 1.7;
      ctx.drawImage(mm, -mm.width * sc / 2, -mm.height * sc / 2, mm.width * sc, mm.height * sc);
      ctx.restore();
    }
    // eigenes Fahrzeug als Pfeil
    ctx.fillStyle = '#f6c945';
    ctx.strokeStyle = '#3a2614';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2, H * 0.62 - 9); ctx.lineTo(W / 2 + 7, H * 0.62 + 7); ctx.lineTo(W / 2, H * 0.62 + 3); ctx.lineTo(W / 2 - 7, H * 0.62 + 7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    const ms = this.world.missions;
    const tg = ms.goal();
    let txt = t('Frei fahren');
    if (tg) {
      const dx = tg.x - pl.pos.x, dz = tg.z - pl.pos.z;
      const d = Math.hypot(dx, dz);
      txt = d > 1000 ? `${dec(d / 1000, 1)} km` : `${Math.round(d / 10) * 10} m`;
      // Richtung relativ zur Fahrtrichtung, Pfeil am oberen Rand
      const rel = Math.atan2(dx, dz) - pl.heading;
      ctx.save();
      ctx.translate(W / 2, 22);
      ctx.rotate(-rel);
      ctx.fillStyle = '#9ff0c8';
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, 6); ctx.lineTo(0, 1); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (el.dist.textContent !== txt) el.dist.textContent = txt;
    const street = this.elStreetBanner ? this.elStreetBanner.textContent.split(' · ')[0] : '';
    if (el.street.textContent !== street) el.street.textContent = street;
  }

  // Zusatzanzeige je Fahrzeug: Taxameter, Funk, Liniendisplay, Ladung
  _dashExtra(box, pl) {
    const vt = pl.vehicleType;
    let html = '';
    if (vt === 'taxi') {
      this._fare = (this._fare || 3.9) + pl.speed * 0.1 * 0.0023 * 6;
      const fare = dec(this._fare, 2);
      html = `<small>${t('TAXAMETER')}</small><b>${LANG === 'de' ? `${fare} €` : `€${fare}`}</b><span>${t('Tarif 1')}</span>`;
    } else if (vt === 'police') {
      const on = Math.floor(performance.now() / 300) % 2 === 0;
      const msgs = [t('Streife 12, bitte melden'), t('Lage ruhig'), t('Fahndung läuft'), t('Kontrolle Hermannplatz')];
      const m = msgs[Math.floor(performance.now() / 6000) % msgs.length];
      html = `<small><i class="police-light ${on ? 'on' : ''}"></i>${t('FUNK')}</small><b>${m}</b><span>${t('Kanal 4')}</span>`;
    } else if (vt === 'bus') {
      const street = this.elStreetBanner ? this.elStreetBanner.textContent.split(' · ')[0] : '';
      html = `<small>${t('LINIE 141')}</small><b>${t('Nächster Halt')}</b><span>${street}</span>`;
    } else if (vt === 'van') {
      html = `<small>${t('LADERAUM')}</small><b>${t('leer')}</b><span>${t('max. 1,2 t')}</span>`;
    } else if (vt === 'sports') {
      const rpm = Math.round(1000 + (pl.speed / Math.max(1, pl.vehicleSpeed())) * 6500);
      html = `<small>${t('DREHZAHL')}</small><b>${t('{rpm} U/min', { rpm })}</b><span>${pl.drift > 2 ? t('DRIFT!') : t('Sport')}</span>`;
    }
    if (box.innerHTML !== html) box.innerHTML = html;
  }

  selectKiez(id, openTab = false) {
    sfx.click();
    this.engine.selectKiez(id);
    this.world.setSelectedDistrict(this.engine.state.selectedDistrictId, false);
    if (openTab) { if (this.journalOpen) this.setTab('turf'); else this.openJournal('turf'); }
    this.renderAll();
  }

  toast(msg, type = 'info') {
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = msg;
    this.elToastContainer.appendChild(div);
    while (this.elToastContainer.children.length > 4) this.elToastContainer.firstChild.remove();
    setTimeout(() => div.remove(), 3800);
  }

  setTicker(text) {
    this.elTicker.textContent = text;
  }

  // -------------------------------------------------------------------------
  // Ereignisse
  // -------------------------------------------------------------------------
  showEventModal(ev) {
    sfx.alert();
    this.elEventTitle.textContent = ev.title;
    this.elEventTag.textContent = ev.tag || 'BERLIN';
    this.elEventDesc.textContent = ev.desc;
    this.elEventDesc.style.whiteSpace = 'pre-line';
    if (this.elEventPortrait) this.elEventPortrait.src = portraitFor(ev.who || ev.tag || ev.title || 'Berlin', {}, 48);
    this.elEventChoices.innerHTML = '';
    ev.choices.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.className = 'px-btn';
      btn.textContent = ch.label;
      btn.disabled = !this.engine.eventChoiceUsable(ch);
      btn.addEventListener('click', () => {
        sfx.click();
        const res = this.engine.resolveEventChoice(idx);
        this.elEventModal.classList.add('hidden');
        if (res) this.toast(res, 'info');
        if (this.engine.pendingStart) {
          const uid = this.engine.pendingStart;
          this.engine.pendingStart = null;
          this.startMission(uid);
          return;
        }
        this.renderAll();
      });
      this.elEventChoices.appendChild(btn);
    });
    this.elEventModal.classList.remove('hidden');
  }

  showVictory() {
    sfx.levelUp();
    const s = this.engine.state;
    this.elEventTitle.textContent = t('DIE UNTERWELT GEHÖRT DIR');
    this.elEventTag.textContent = t('SIEG');
    if (this.elEventPortrait) this.elEventPortrait.src = portraitFor(s.bossName, bossPortraitOpts(s.player.look), 48);
    this.elEventDesc.textContent = t('{org} kontrolliert {n} Kieze, die Senatsverwaltung steht auf der Gehaltsliste. In Berlin passiert nichts mehr ohne die Zustimmung von {boss}. Du kannst weiterspielen und die letzten Rivalen zerschlagen.', { org: s.orgName, n: this.engine.ownedKieze().length, boss: s.bossName });
    this.elEventChoices.innerHTML = '';
    const btn = document.createElement('button');
    btn.className = 'px-btn primary';
    btn.textContent = t('WEITERSPIELEN');
    btn.addEventListener('click', () => this.elEventModal.classList.add('hidden'));
    this.elEventChoices.appendChild(btn);
    this.elEventModal.classList.remove('hidden');
  }

  // -------------------------------------------------------------------------
  // Aktionen aus dem Panel
  // -------------------------------------------------------------------------
  _result(res, okSound = 'cash') {
    if (!res) return;
    if (res.ok) { sfx[okSound](); this.toast(res.msg, 'success'); } else { sfx.error(); this.toast(res.msg, 'error'); }
    this.renderAll();
  }

  startMission(uid) {
    const e = this.engine;
    const res = e.startMission(uid);
    if (!res.ok) { this._result(res); return; }
    const job = res.job;
    const ctx = { escorts: e.escortsFor(job) };
    const p = this.world.player.pos;
    const k = e.nearestKiezOf(p.x, p.z, (x) => x.owner && x.owner !== 'player');
    if (k) {
      ctx.rivalColor = e.rival(k.owner)?.color;
      if (job.steps.some((st) => st.toKiez === 'rival')) ctx.rivalKiez = e.kiezPos(k.id);
    }
    if (this.world.mode !== 'street') this.setViewMode('street', true);
    this.world.missions.start(job, ctx);
    sfx.alert();
    this.toast(`${t('AUFTRAG: {name}', { name: job.name })}${ctx.escorts.length ? ` – ${t('{n} Leute begleiten dich', { n: ctx.escorts.length })}` : ''}`, 'info');
    this.renderAll();
  }

  // Überfall durch Rivalen auf offener Straße
  startAmbush(rivalId) {
    const e = this.engine;
    const job = e.ambushJob(rivalId);
    if (!job) return;
    const r = e.rival(rivalId);
    this.world.missions.start(job, { escorts: e.escortsFor(job), rivalColor: r?.color });
    sfx.alert();
    this.toast(withKeys(job.steps[0].text), 'error');
    this.renderAll();
  }

  _handleAction(act, d) {
    const e = this.engine;
    const s = e.state;
    switch (act) {
      case 'mission': this.startMission(d.uid); return;
      case 'story': case 'track': case 'garage': this.story.action(act, d.id); return;
      case 'accept': this._result(e.acceptOffer(d.uid), 'click'); return;
      case 'decline': this._result(e.declineOffer(d.uid), 'click'); return;
      case 'filter': this.offerFilter = d.f; this.renderRightPanel(true); return;
      case 'buy-weapon': this._result(e.buyWeapon(d.id), 'build'); return;
      case 'buy-ammo': this._result(e.buyAmmo(d.id), 'click'); return;
      case 'equip': this._result(e.equip(d.id), 'click'); return;
      case 'buy-gear': {
        const res = e.buyGear(d.id);
        if (res.ok && res.heal) this.world.missions.heal(res.heal);
        this._result(res, 'click');
        return;
      }
      case 'task': {
        const sel = this.elTabContent.querySelector(`select[data-task-for="${d.uid}"]`);
        const val = sel ? sel.value : '';
        if (!val) { this._result(e.clearTask(d.uid), 'click'); return; }
        this._result(e.assignTask(d.uid, val, s.selectedKiezId), 'build');
        return;
      }
      case 'untask': this._result(e.clearTask(d.uid), 'click'); return;
      case 'merc': this._result(e.hireMerc(d.id), 'build'); return;
      case 'blackmail-recruit': this._result(e.blackmailRecruit(d.id), 'build'); return;
      case 'absorb': this._result(e.absorbRival(d.id), 'levelUp'); return;
      case 'alliance': this._result(e.rivalAction(d.id, 'alliance'), 'levelUp'); return;
      case 'break-alliance': this._result(e.rivalAction(d.id, 'breakAlliance'), 'click'); return;
      case 'cancel-job': this.world.missions.cancel(); return;
      case 'upgrade': this._result(e.upgradeTier(), 'levelUp'); return;
      case 'hire': this._result(e.hireRecruit(d.uid), 'build'); return;
      case 'recruits': this._result(e.refreshRecruits(false), 'click'); return;
      case 'fire': this._result(e.fireMember(d.uid), 'click'); return;
      case 'bail': this._result(e.payBail(d.uid)); return;
      case 'guard': this._result(e.assignGuard(d.uid, s.selectedKiezId), 'build'); return;
      case 'unguard': this._result(e.unassignGuard(d.uid), 'click'); return;
      case 'best-guard': {
        const m = e.freeMembers().sort((a, b) => (b.role === 'leutnant') - (a.role === 'leutnant') || b.kampf - a.kampf)[0];
        if (!m) { this._result({ ok: false, msg: t('Niemand frei.') }); return; }
        this._result(e.assignGuard(m.uid, s.selectedKiezId), 'build');
        return;
      }
      case 'op': this._result(e.startOp(d.id, s.selectedKiezId), 'build'); return;
      case 'claim': this._result(e.claimKiez(s.selectedKiezId), 'levelUp'); return;
      case 'attack': {
        const res = e.attackKiez(s.selectedKiezId);
        if (res.ok) this.world.spawnPolicePatrol(s.selectedDistrictId);
        this._result(res, 'levelUp');
        return;
      }
      case 'racket': this._result(e.installRacket(s.selectedKiezId, d.id), 'build'); return;
      case 'front': {
        const res = e.buyFront(d.id, s.selectedKiezId);
        if (res.ok) this.world.syncBusinesses(s.fronts);
        this._result(res, 'build');
        return;
      }
      case 'bribe': this._result(e.approachOfficial(d.id, false)); return;
      case 'blackmail': this._result(e.approachOfficial(d.id, true)); return;
      case 'drop': this._result(e.dropOfficial(d.id), 'click'); return;
      case 'truce': this._result(e.rivalAction(d.id, 'truce')); return;
      case 'tribute': this._result(e.rivalAction(d.id, 'tribute')); return;
      case 'war': this._result(e.rivalAction(d.id, 'war'), 'alert'); return;
      case 'taxi': {
        const fare = s.player.background === 'taxifahrer' ? 0 : 40;
        if (this.world.missions.active) { this._result({ ok: false, msg: t('Nicht während eines Auftrags.') }); return; }
        if (s.wanted > 0) { this._result({ ok: false, msg: t('Kein Taxi hält, solange die Polizei dich sucht.') }); return; }
        if (s.dirtyCash < fare) { this._result({ ok: false, msg: t('Kein Geld fürs Taxi.') }); return; }
        s.dirtyCash -= fare;
        this.world.player.dropVehicle();
        const p = e.kiezPos(s.selectedKiezId);
        this.world.player.teleport(p.x, p.z);
        this.world.pendingSnap = true;
        this.world.camTarget.set(p.x, 0, p.z);
        this.setViewMode('street', true);
        this._result({ ok: true, msg: t('Taxi nach {kiez}.', { kiez: KDEF.get(s.selectedKiezId).name }) }, 'click');
        return;
      }
      case 'select-kiez': this.selectKiez(d.kiez, false); return;
      default:
    }
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------
  renderAll() {
    this.renderTopHud();
    // Die Akte wird nur gezeichnet, wenn sie offen ist (spart Arbeit im Spiel)
    if (this.journalOpen) {
      if (this.activeTab === 'turf') this.renderDistrictSidebar();
      this.renderRightPanel(true);
    }
  }

  renderTopHud() {
    const e = this.engine;
    const s = e.state;
    const tier = e.tier();
    this.elOrgName.textContent = s.orgName;
    this.elOrgTier.textContent = t('Stufe {n} · {name}', { n: tier.id, name: tier.name });
    const cash = Math.round(s.dirtyCash + s.cleanCash);
    if (this._lastCash !== null && cash > this._lastCash) {
      [this.elDirty, this.elClean].forEach((el) => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
    }
    this._lastCash = cash;
    this.elDirty.textContent = fmtEur(s.dirtyCash);
    this.elClean.textContent = fmtEur(s.cleanCash);
    if (this.elPortrait) {
      const key = s.bossName + JSON.stringify(s.player.look || {});
      if (this._portraitKey !== key) { this._portraitKey = key; this.elPortrait.src = portraitFor(s.bossName, bossPortraitOpts(s.player.look)); }
    }
    this.elRespect.textContent = num(s.respect);
    this.elCrew.textContent = `${s.crew.length}`;
    this.elTurf.textContent = `${e.ownedKieze().length} / ${s.kieze.length}`;
    const heat = Math.round(s.heat);
    this.elHeat.textContent = `${heat}%`;
    this.elHeatBar.style.width = `${heat}%`;
    this._renderStars(e.getWantedStars());
    this._renderClock();
    this.renderQuestTracker();
  }

  _renderClock() {
    const e = this.engine;
    const txt = e.clockText();
    const kind = e.weather.kind;
    if (this.elClock.textContent === txt && this._wxKind === kind) return;
    this._wxKind = kind;
    this.elClock.textContent = txt;
    const day = e.clockDay;
    if (this.elClockDay) this.elClockDay.textContent = `${WEEKDAYS[(day - 1) % 7]} · ${t('Tag {n}', { n: day })}`;
    if (this.elClockIcon) {
      const night = e.clockHour >= 20 || e.clockHour < 6;
      // Klar: Sonne oder Mond, sonst das Zeichen des Wetters
      const want = kind === 'klar' ? (night ? 'moon' : 'sun') : `w_${kind}`;
      const name = WEATHER_NAMES[kind];
      if (this.elWeather.textContent !== name) this.elWeather.textContent = name;
      if (this.elClockIcon.dataset.icon !== want) { this.elClockIcon.dataset.icon = want; hydrateIcons(this.elClockIcon.parentElement); }
    }
  }

  _renderStars(stars) {
    if (this._stars === stars) return;
    this._stars = stars;
    let h = '';
    for (let i = 0; i < 5; i++) h += iconSvg(i < stars ? 'star' : 'starEmpty', 20);
    this.elWantedStars.innerHTML = h;
    this.elWantedStars.title = stars ? t('Fahndung: {n} von 5 Sternen', { n: stars }) : t('Keine Fahndung');
  }

  // Auftragszettel rechts: neue Aufträge mit Gesicht des Auftraggebers
  renderQuestTracker() {
    if (!this.elQuestOffers) return;
    const e = this.engine;
    const offers = e.state.offers.filter((o) => o.status === 'neu' || o.status === 'angenommen');
    const active = !!this.world.missions.getHud();
    const story = (this.story ? this.story.quest() : '') + (this.coupLine ? this.coupLine() : '');
    const sig = `${story.length}${story.slice(-90)}|${active}|${offers.map((o) => o.uid + o.status).join(',')}|${e.isJailed()}`;
    if (sig === this._questSig) return;
    this._questSig = sig;
    if (active) { this.elQuestOffers.innerHTML = ''; }
    else if (!offers.length && !story) {
      this.elQuestOffers.innerHTML = `<div class="qt-head"><span>${t('Aufträge')}</span></div>
        <div class="qt-more" data-quest="1">${withKeys(t('Gerade nichts. Sprich Leute mit gelbem ! an ({interact}) oder warte auf Anrufe.'))}</div>`;
    } else {
      const items = offers.slice(0, 3).map((o) => {
        const tpl = e.missionTpl(o.tplId);
        const kd = KDEF.get(o.kiezId);
        return `<div class="qt-item" data-quest="${o.uid}">${portraitImg(o.sourceName || o.sourceId || 'x', {}, 32)}
          <div><b>${tpl ? tpl.name : t('Auftrag')}</b><small>${(o.sourceName || '').split(' (')[0]} · ${kd ? kd.name : ''}</small></div></div>`;
      }).join('');
      this.elQuestOffers.innerHTML = `<div class="qt-head"><span>${t('Aufträge')}</span><span>${offers.length || ''}</span></div>${items}${story}
        <div class="qt-more">${withKeys(t('Alle in der Akte ansehen ({journal})'))}</div>`;
    }
  }

  // Waffenleiste unten: eigene Waffen, Munition, Auswahl
  renderHotbar() {
    if (!this.elHotbar) return;
    const e = this.engine;
    const owned = e.ownedWeapons();
    const cur = this.world.missions.currentWeapon();
    const sel = cur.temp ? null : e.state.player.equipped;
    const sig = owned.map((w) => `${w.id}:${e.ammo(w.id)}`).join(',') + '|' + sel + '|' + (cur.temp ? cur.def.id : '');
    if (sig === this._hotbarSig) return;
    this._hotbarSig = sig;
    let html = '';
    for (let i = 0; i < Math.max(6, owned.length); i++) {
      const w = owned[i];
      if (!w) { html += '<div class="slot empty"></div>'; continue; }
      const ammo = w.type === 'gun' ? `<span class="a">${e.ammo(w.id)}</span>` : '';
      html += `<button class="slot ${w.id === sel ? 'sel' : ''}" data-weapon="${w.id}" title="${t('{name} (Taste {n})', { name: w.name, n: i + 1 })}"><span class="n">${i + 1}</span>${iconSvg(w.id, 30)}${ammo}</button>`;
    }
    if (cur.temp) html += `<div class="slot sel" title="${t('{name} (geliehen)', { name: cur.def.name })}">${iconSvg(cur.def.id, 30)}</div>`;
    this.elHotbar.innerHTML = html;
  }

  // Pro Frame: Sterne, Gesundheit, Missions-HUD (günstig, nur Textänderungen)
  // Aktionshinweis (Tür, Leute, Fahrzeug): Taste laut Einstellungen und was sie gerade bewirkt
  _updateHint(ms) {
    const crack = ms.getCrackHud();
    let h = crack ? { action: 'vehicle', text: t('{name} wird geknackt …', { name: crack.name }) } : this.world.streetLife.hint();
    if (this.world.mode !== 'street' || this.shell?.blocksGame || this.journalOpen || this.engine.isJailed()) h = null;
    // Hinweise, die im Vorbeigehen aufflackern würden, erscheinen erst nach kurzem Verweilen
    const key = h ? h.action + h.text : '';
    const now = performance.now();
    if (key !== this._hintKey) { this._hintKey = key; this._hintSince = now; }
    if (h && h.wait && now - this._hintSince < h.wait * 1000) h = null;
    this._hint = h;
    this.elActionHud.classList.toggle('hidden', !h);
    if (!h) return;
    const label = glyph(h.action);
    const text = crack ? `${h.text} (${t('abbrechen')})` : h.text;
    if (this.elActionKey.textContent !== label) this.elActionKey.textContent = label;
    if (this.elActionText.textContent !== text) this.elActionText.textContent = text;
    this.elActionHud.classList.toggle('noprog', !crack);
    if (crack) this.elActionProg.style.width = `${Math.round(crack.progress * 100)}%`;
    const r = this.elActionBox.getBoundingClientRect();
    this._hintSize = { w: r.width, h: r.height };
    this._placeHint();
  }

  // Jedes Bild: Hinweis über Tür oder Figur halten, nie außerhalb des Bildschirms
  _placeHint() {
    const h = this._hint;
    if (!h || !this._hintSize) return;
    const p = this.world.player.pos;
    const at = this.world.projectHint(h.anchor || { x: p.x, y: this.world.player.inVehicle ? 3.4 : 4.3, z: p.z });
    this.elActionHud.classList.toggle('fixed', !at);
    const W = window.innerWidth, H = window.innerHeight, { w, h: bh } = this._hintSize;
    const x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, at ? at.x : W / 2));
    const y = Math.max(bh + 8, Math.min(H * 0.8, at ? at.y - 8 : H * 0.6));
    this.elActionHud.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  // Tastenkappen in der Oberfläche nach Belegung und Eingabegerät beschriften
  refreshGlyphs() {
    document.querySelectorAll('kbd[data-key]').forEach((el) => { el.textContent = glyph(el.dataset.key); });
  }

  updateFrameHud(dt) {
    this._placeHint();
    this._hudT -= dt;
    if (this._hudT > 0) return;
    this._hudT = 0.1;
    const e = this.engine;
    const stars = e.getWantedStars();
    this._renderStars(stars);
    this._renderClock();
    this.renderHotbar();
    const ms = this.world.missions;
    const hpPct = Math.round((ms.health / (ms.maxHp || 100)) * 100);
    this.elHealth.style.width = `${hpPct}%`;
    this.elHealth.classList.toggle('low', hpPct < 35);
    if (this.elArmor) this.elArmor.style.width = `${Math.min(100, e.state.player.armor)}%`;
    const pl = this.world.player;
    const vrow = this._vehRow || (this._vehRow = document.getElementById('vehicle-row'));
    if (vrow) {
      const show = !!pl.inVehicle && pl.vehicleMaxHp > 0;
      vrow.classList.toggle('hidden', !show);
      if (show) {
        const vf = this._vehFill || (this._vehFill = document.getElementById('vehicle-fill'));
        const pct = Math.max(0, Math.round((pl.vehicleHp / pl.vehicleMaxHp) * 100));
        vf.style.width = `${pct}%`;
        vf.classList.toggle('mid', pct < 50 && pct >= 25);
        vf.classList.toggle('low', pct < 25);
      }
    }
    const wh = ms.getWeaponHud();
    if (this.elWeaponName.textContent !== wh.name) this.elWeaponName.textContent = wh.name;
    const ammoTxt = wh.gun ? (wh.reloading ? t('LÄDT…') : `${wh.mag} | ${wh.reserve}`) : '';
    if (this.elWeaponAmmo.textContent !== ammoTxt) this.elWeaponAmmo.textContent = ammoTxt;
    this.elWeaponAmmo.classList.toggle('empty', wh.gun && wh.mag === 0);

    this._updateHint(ms);

    const hud = ms.getHud();
    if (this.elMissionHud.classList.contains('hidden') === !!hud) { this.elMissionHud.classList.toggle('hidden', !hud); this._questSig = ''; this.renderQuestTracker(); }
    if (hud) {
      const cat = MISSION_CATS[hud.cat] || MISSION_CATS.deal;
      this.mh.cat.textContent = cat.name;
      this.mh.cat.style.color = inkColor(cat.color);
      this.mh.title.textContent = hud.title;
      this.mh.step.textContent = `${hud.step}/${hud.steps}`;
      this.mh.text.textContent = hud.text;
      this.mh.dist.textContent = hud.dist !== null ? t('Ziel: {n} m', { n: hud.dist }) : '';
      this.mh.time.textContent = hud.timeLeft !== null ? t('Zeit: {n} s', { n: hud.timeLeft }) : (stars > 0 ? (stars === 1 ? t('Fahndung: 1 Stern') : t('Fahndung: {n} Sterne', { n: stars })) : '');
      this.mh.label.textContent = hud.label || t('Fortschritt');
      this.mh.prog.parentElement.parentElement.classList.toggle('noprog', Boolean(hud.story) && hud.progress === null);
      this.mh.prog.style.width = `${Math.round((hud.progress || 0) * 100)}%`;
    }
  }

  renderDistrictSidebar() {
    const e = this.engine;
    const s = e.state;
    this.elDistrictList.innerHTML = '';
    s.districts.forEach((d) => {
      const kz = s.kieze.filter((k) => KDEF.get(k.id).districtId === d.id);
      const dots = kz.map((k) => `<i class="d-dot" style="background:${this._ownerColor(k)}" title="${KDEF.get(k.id).name}"></i>`).join('');
      const item = document.createElement('div');
      item.className = `district-item ${d.id === s.selectedDistrictId ? 'active' : ''}`;
      item.innerHTML = `
        <div class="d-top"><span><i class="d-dot" style="background:${d.color}"></i>${d.name}</span><span>${d.control}%</span></div>
        <div class="d-landmark">${dots}</div>
        <div class="d-bar-wrap"><div class="d-bar-fill" style="width:${d.control}%;background:${d.color}"></div></div>`;
      item.addEventListener('click', () => {
        sfx.click();
        e.selectDistrict(d.id);
        this.world.setSelectedDistrict(d.id, this.world.mode === 'city');
        this.renderAll();
      });
      this.elDistrictList.appendChild(item);
    });

    const sel = e.getSelectedDistrict();
    const kz = s.kieze.filter((k) => KDEF.get(k.id).districtId === sel.id);
    this.elDistrictCard.innerHTML = `
      <h4>${sel.name}</h4>
      <div>${sel.description}</div>
      <div class="d-metrics">
        <div class="d-metric">${t('Straßengeld:')} <strong>${Math.round(sel.dirtyYield * 100)}%</strong></div>
        <div class="d-metric">${t('Polizeidruck:')} <strong>${Math.round(sel.policeIntensity * 100)}%</strong></div>
      </div>
      <div class="section-title">${t('KIEZE')}</div>
      <div class="kiez-chips">${kz.map((k) => `<span class="kiez-chip ${k.id === s.selectedKiezId ? 'sel' : ''}" data-kiez="${k.id}"><i style="background:${this._ownerColor(k)}"></i>${KDEF.get(k.id).name}</span>`).join('')}</div>`;
  }

  _ownerColor(k) {
    if (k.owner === 'player') return PLAYER_COLOR;
    if (!k.owner) return NEUTRAL_COLOR;
    return this.engine.rival(k.owner)?.color || '#ef4444';
  }

  _ownerName(k) {
    if (k.owner === 'player') return this.engine.state.orgName;
    if (!k.owner) return t('Unorganisiert');
    return this.engine.rival(k.owner)?.name || k.owner;
  }

  // force=false: periodischer Aufbau, wird verschoben, solange die Maus im Panel ist
  renderRightPanel(force = false) {
    if (!this.journalOpen) return;
    if (!force && this.panelHover) { this.pendingPanel = true; return; }
    const scroll = this.elTabContent.parentElement.scrollTop;
    const tab = this.activeTab;
    let html = '';
    if (tab === 'missions') html = this._missionsTab();
    else if (tab === 'stories') html = this.story ? this.story.tab((o) => this._card(o)) : '';
    else if (tab === 'me') html = this._meTab();
    else if (tab === 'secrets') html = this._secretsTab();
    else if (tab === 'crew') html = this._crewTab();
    else if (tab === 'turf') html = this._turfTab();
    else if (tab === 'fronts') html = this._frontsTab();
    else if (tab === 'officials') html = this._officialsTab();
    else if (tab === 'rivals') html = this._rivalsTab();
    else if (tab === 'erfolge') html = this.achTab ? this.achTab() : '';
    else if (tab === 'log') html = this._logTab();
    else html = this._helpTab();
    this.elTabContent.innerHTML = html;
    hydrateIcons(this.elTabContent);
    this.elTabContent.parentElement.scrollTop = scroll;
  }

  _card({ title, tag, tagClass = '', desc = '', body = '', actions = '', cls = '', titleColor, portrait = null, portraitOpts = {} }) {
    const head = `<div class="card-head"><span class="card-title" ${titleColor ? `style="color:${inkColor(titleColor)}"` : ''}>${title}</span>${tag ? `<span class="card-tag ${tagClass}">${tag}</span>` : ''}</div>`;
    const inner = `${desc ? `<div class="card-desc">${desc}</div>` : ''}${body}`;
    const acts = actions ? `<div class="card-actions">${actions}</div>` : '';
    if (portrait) {
      return `<div class="card ${cls}">${head}<div class="card-offer">${portraitImg(portrait, portraitOpts, 64)}<div>${inner}</div></div>${acts}</div>`;
    }
    return `<div class="card ${cls}">${head}${inner}${acts}</div>`;
  }

  _tierCard() {
    const e = this.engine;
    const next = e.nextTier();
    if (!next) {
      const s = e.state;
      const vk = e.ownedKieze().length;
      const bund = s.kieze.filter((k) => k.owner && this.engine.rival(k.owner)?.allied).length;
      return this._card({
        title: t('ZIEL: DIE STADT REGIEREN'), tag: s.victory ? t('ERREICHT') : t('ENDSPIEL'), tagClass: s.victory ? 'green' : 'gold', cls: 'highlight',
        body: `<div class="checklist">
          <span class="${vk >= VICTORY.kieze ? 'ok' : 'no'}">${vk >= VICTORY.kieze ? '✔' : '○'} ${t('{n} Kieze ({have})', { n: VICTORY.kieze, have: vk })}${vk < VICTORY.kieze && bund ? ` · ${t('{n} halten Verbündete. Bündnisse lassen sich lösen.', { n: bund })}` : ''}</span>
          <span class="${s.officials.senat ? 'ok' : 'no'}">${s.officials.senat ? '✔' : '○'} ${t('Staatssekretär für Inneres auf der Gehaltsliste')}</span></div>`
      });
    }
    const list = e.tierChecklist(next);
    const ready = list.every((c) => c.ok);
    return this._card({
      title: t('AUFSTIEG: {name}', { name: next.name.toUpperCase() }), tag: ready ? t('BEREIT') : t('STUFE {n}', { n: next.id }), tagClass: ready ? 'green' : 'gold', cls: ready ? 'highlight' : '',
      desc: next.description,
      body: `<div class="checklist">${list.map((c) => `<span class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✔' : '○'} ${c.label} <span style="opacity:.7">(${c.have})</span></span>`).join('')}</div>`,
      actions: `<button class="px-btn ${ready ? 'primary' : ''}" data-act="upgrade" ${ready ? '' : 'disabled'}>${t('AUFSTEIGEN')}</button>`
    });
  }

  _missionsTab() {
    const e = this.engine;
    const s = e.state;
    let html = '';
    const hud = this.world.missions.getHud();
    if (e.isJailed()) {
      html += this._card({ title: t('IN U-HAFT'), tag: t('U-HAFT'), tagClass: 'red', cls: 'highlight', desc: t('Du kommst um {time} Uhr frei. Deine Leute, Aufgaben, Rackets und Firmen laufen weiter.', { time: e.clockAt(s.jailUntil) }) });
    }
    if (hud) {
      html += this._card({
        title: hud.title, tag: t('LÄUFT'), tagClass: 'gold', cls: 'highlight', desc: hud.text,
        actions: `<button class="px-btn danger" data-act="cancel-job">${withKeys(t('ABBRECHEN ({cancel})'))}</button>`
      });
    }
    html += this._tierCard();

    const daily = e.getDailySummary();
    const income = daily.racket + daily.clean + daily.tasks;
    const costs = daily.crewWages + daily.officialWages + daily.upkeep + daily.overhead;
    html += this._card({
      title: t('KASSE PRO RUNDE'), tag: `${income - costs >= 0 ? '+' : ''}${fmtEur(income - costs)}`, tagClass: income - costs >= 0 ? 'green' : 'red',
      desc: s.unpaidDays ? `<b style="color:var(--dirty)">${t('Seit {n} Runde(n) kein Lohn bezahlt – Leute laufen weg, reden mit der Polizei oder laufen über!', { n: s.unpaidDays })}</b>` : t('Nächste Abrechnung um {time} Uhr. Eine Runde dauert {span} Spielzeit, dann werden Löhne und laufende Kosten fällig. Wer nicht bezahlt wird, wird illoyal.', { time: e.nextPayday(), span: spanText(STEPS_PER_ROUND) }),
      body: `<div class="card-stats">
        <span class="pill dirty">${t('Crew-Aufgaben +{v}', { v: fmtEur(daily.tasks) })}</span>
        <span class="pill dirty">${t('Rackets +{v}', { v: fmtEur(daily.racket) })}</span>
        <span class="pill clean">${t('Firmen +{v}', { v: fmtEur(daily.clean) })}</span>
        <span class="pill">${t('Löhne −{v}', { v: fmtEur(daily.crewWages) })}</span>
        ${daily.officialWages ? `<span class="pill">${t('Beamte −{v}', { v: fmtEur(daily.officialWages) })}</span>` : ''}
        ${daily.upkeep ? `<span class="pill">${t('Unterhalt −{v}', { v: fmtEur(daily.upkeep) })}</span>` : ''}
        ${daily.overhead ? `<span class="pill heat">${t('Große Crew −{v}', { v: fmtEur(daily.overhead) })}</span>` : ''}
        <span class="pill heat">${t('Akte {v}/Runde', { v: `${daily.heatDelta >= 0 ? '+' : ''}${daily.heatDelta.toFixed(1)}` })}</span>
      </div>`
    });

    const filters = { offen: t('OFFEN'), erledigt: t('ERLEDIGT'), gescheitert: t('GESCHEITERT'), alle: t('ALLE') };
    const open = s.offers.filter((o) => ['neu', 'angenommen', 'aktiv'].includes(o.status));
    html += `<div class="section-title">${t('AUFTRAGSLISTE ({n} offen)', { n: open.length })}</div>
      <div class="filter-row">${Object.entries(filters).map(([f, l]) => `<button class="px-btn xs ${this.offerFilter === f ? 'active' : ''}" data-act="filter" data-f="${f}">${l}</button>`).join('')}</div>`;
    let list = s.offers;
    if (this.offerFilter === 'offen') list = open;
    else if (this.offerFilter === 'erledigt') list = s.offers.filter((o) => o.status === 'erledigt');
    else if (this.offerFilter === 'gescheitert') list = s.offers.filter((o) => ['gescheitert', 'abgelehnt', 'abgelaufen'].includes(o.status));
    if (!list.length) {
      html += `<div class="card-desc">${this.offerFilter === 'offen' ? withKeys(t('Gerade keine Aufträge. Kontakte melden sich regelmäßig per Handy – oder sprich Leute mit gelbem <b>!</b> auf der Straße an ({interact}).')) : t('Noch nichts.')}</div>`;
    }
    const busy = !!hud || e.isJailed();
    list.slice(0, 30).forEach((o) => {
      const tpl = e.missionTpl(o.tplId);
      if (!tpl) return;
      const cat = MISSION_CATS[tpl.cat];
      const kd = KDEF.get(o.kiezId);
      const left = o.expiresAt - e.now;
      const maxStars = Math.max(0, ...tpl.steps.map((st) => st.wantedOnStart || 0));
      const fights = tpl.steps.filter((st) => st.type === 'fight');
      const armed = fights.some((st) => st.enemies && ['pistole', 'revolver', 'schrot', 'mp'].includes(st.enemies.weapon));
      const pay = e.offerPay(o);
      const r = tpl.reward;
      const extras = [];
      if (r.recruits) extras.push(t('+{n} Leute', { n: r.recruits.count }));
      if (r.attr) extras.push(Object.keys(r.attr).map((a) => `${ATTRS.find((x) => x.id === a).name} +1`).join(', '));
      if (r.heat) extras.push(t('Akte {n}', { n: r.heat }));
      if (r.weaponDiscount) extras.push(t('Waffenrabatt'));
      let actions = '';
      if (o.status === 'neu') {
        actions = `<button class="px-btn primary" data-act="mission" data-uid="${o.uid}" ${busy ? 'disabled' : ''}>${t('LOS')}</button>
          <button class="px-btn" data-act="accept" data-uid="${o.uid}">${t('ANNEHMEN')}</button>
          <button class="px-btn danger" data-act="decline" data-uid="${o.uid}">${t('ABLEHNEN')}</button>`;
      } else if (o.status === 'angenommen') {
        actions = `<button class="px-btn primary" data-act="mission" data-uid="${o.uid}" ${busy ? 'disabled' : ''}>${e.isJailed() ? t('IN U-HAFT') : t('STARTEN')}</button>
          <button class="px-btn danger" data-act="decline" data-uid="${o.uid}">${t('ZURÜCKGEBEN')}</button>`;
      }
      const done = !['neu', 'angenommen', 'aktiv'].includes(o.status);
      html += this._card({
        cls: done ? 'compact' : (o.status === 'aktiv' ? 'highlight' : ''),
        title: tpl.name, titleColor: inkColor(cat.color),
        portrait: done ? null : (o.sourceName || o.sourceId),
        tag: OFFER_TXT[o.status], tagClass: { erledigt: 'green', gescheitert: 'red', abgelehnt: 'red', abgelaufen: 'red', aktiv: 'gold', neu: 'gold' }[o.status] || '',
        desc: `<span class="offer-src">${o.sourceKind === 'kontakt' ? t('Anruf von') : t('Auf der Straße:')} ${o.sourceName} · ${kd ? kd.name : ''}${!done ? ` · ${t('noch {span}', { span: spanText(left) })}` : ''}</span><br>${done ? (o.result || '') : tpl.desc}`,
        body: done ? '' : `<div class="card-stats">
          <span class="pill" style="color:${inkColor(cat.color)}">${cat.name}</span>
          ${pay ? `<span class="pill dirty">~${fmtEur(pay)}</span>` : ''}
          ${r.respect ? `<span class="pill gold">${t('+{n} Respekt', { n: r.respect })}</span>` : ''}
          ${r.inf ? `<span class="pill clean">${t('+{n}% Einfluss', { n: r.inf })}</span>` : ''}
          ${extras.map((x) => `<span class="pill clean">${x}</span>`).join('')}
          ${maxStars ? `<span class="pill heat">${t('Fahndung {n}★', { n: maxStars })}</span>` : ''}
          ${armed ? `<span class="pill heat">${t('bewaffnete Gegner')}</span>` : ''}
          ${tpl.when ? `<span class="pill gold">${t('nur {when}', { when: whenText(tpl.when) })}</span>` : ''}
          ${tpl.timeLimit ? `<span class="pill">${tpl.timeLimit} s</span>` : ''}
        </div>`,
        actions
      });
    });
    return html;
  }

  _meTab() {
    const e = this.engine;
    const s = e.state;
    const pl = s.player;
    const bg = e.background();
    let html = this._card({
      title: s.bossName.toUpperCase(), tag: bg.name.toUpperCase(), tagClass: 'gold', cls: 'highlight',
      desc: `${bg.perk}<br>${t('Gesundheit {hp}/{max} · Weste {armor} · Fahrzeuge geklaut: {cars}', { hp: Math.round(this.world.missions.health), max: e.maxHp(), armor: Math.round(pl.armor), cars: s.stats.cars })}`,
      actions: `<button class="px-btn" data-act="taxi">${pl.background === 'taxifahrer' ? t('TAXI-KOLLEGEN RUFEN (GRATIS)') : t('TAXI ({cost})', { cost: fmtEur(40) })} → ${KDEF.get(s.selectedKiezId).name.toUpperCase()}</button>`
    });
    html += `<div class="section-title">${t('EIGENSCHAFTEN (TRAINIERT DURCH TUN UND TRAINING-AUFTRÄGE)')}</div>`;
    html += '<div class="card compact">' + ATTRS.map((a) => {
      const v = e.attr(a.id);
      const xp = pl.attrXp[a.id] || 0;
      const need = e.attrXpNeed(a.id);
      return `<div class="attr-row" style="grid-template-columns:8em 1fr 3em" title="${a.desc}"><span>${a.name}</span>
        <div><div class="bar"><div style="width:${(v / ATTR_MAX) * 100}%;background:var(--gold)"></div></div><div class="bar" style="height:3px;margin-top:1px"><div style="width:${v >= ATTR_MAX ? 100 : (xp / need) * 100}%;background:var(--cyan)"></div></div></div>
        <span class="val">${v}</span></div>`;
    }).join('') + `<div class="card-desc">${t('Kämpfen trainiert Nahkampf, Treffer trainieren Schießen, Knacken trainiert Knacken, Aufträge mit Fahrzeugen trainieren Fahren.')}</div></div>`;

    html += `<div class="section-title">${withKeys(t('WAFFEN (1–9 WECHSELN · {reload} NACHLADEN)'))}</div>`;
    WEAPONS.forEach((w, i) => {
      const owned = w.id in pl.weapons;
      const eq = pl.equipped === w.id;
      const locked = s.tier < w.minTier;
      const gunLock = w.type === 'gun' && !e.canBuyGuns();
      let actions = '';
      if (owned) {
        actions = eq ? `<span class="pill gold">${t('GEZOGEN')}</span>` : `<button class="px-btn xs" data-act="equip" data-id="${w.id}">${t('ZIEHEN')}</button>`;
        if (w.type === 'gun') actions += ` <button class="px-btn xs" data-act="buy-ammo" data-id="${w.id}" ${s.dirtyCash < e.ammoPrice(w) ? 'disabled' : ''}>${t('+{n} SCHUSS {price}', { n: w.mag * 2, price: fmtEur(e.ammoPrice(w)) })}</button>`;
      } else if (w.price) {
        actions = `<button class="px-btn xs primary" data-act="buy-weapon" data-id="${w.id}" ${locked || gunLock || s.dirtyCash < e.weaponPrice(w) ? 'disabled' : ''}>${locked ? t('AB STUFE {n}', { n: w.minTier }) : (gunLock ? t('NUR ÜBER IVO') : t('KAUFEN {price}', { price: fmtEur(e.weaponPrice(w)) }))}</button>`;
      }
      html += `<div class="card compact ${owned ? '' : 'locked'}" style="${owned ? '' : 'opacity:.85'}">
        <div class="member-row"><span class="card-title">${i + 1}. ${w.name}</span><span class="status ${owned ? 'aufgabe' : ''}">${owned ? (w.type === 'gun' ? t('{n} Schuss', { n: e.ammo(w.id) }) : t('dabei')) : (w.type === 'gun' ? t('Schusswaffe') : t('Nahkampf'))}</span></div>
        <div class="member-stats">${t('Schaden {dmg} · Reichweite {range} m', { dmg: w.dmg, range: w.range })}${w.mag ? ` · ${t('Magazin {n}', { n: w.mag })}` : ''}</div>
        ${actions ? `<div class="card-actions">${actions}</div>` : ''}</div>`;
    });
    html += `<div class="section-title">${t('AUSRÜSTUNG')}</div>`;
    ARMOR.forEach((a) => {
      const locked = s.tier < a.minTier;
      html += this._card({
        cls: `compact ${locked ? 'locked' : ''}`, title: a.name, tag: locked ? t('STUFE {n}', { n: a.minTier }) : '', tagClass: 'red',
        actions: `<button class="px-btn xs primary" data-act="buy-gear" data-id="${a.id}" ${locked || s.dirtyCash < a.price ? 'disabled' : ''}>${t('KAUFEN {price}', { price: fmtEur(a.price) })}</button>`
      });
    });

    html += `<div class="section-title">${t('KONTAKTE')}</div><div class="card compact">`;
    CONTACTS.forEach((c) => {
      const met = s.contacts[c.id];
      html += `<div class="contact-row"><span>${met ? `<b>${c.name}</b> · ${c.role}` : `<span style="opacity:.5">??? · ${c.role}</span>`}</span><span>${met ? t('Vertrauen {n}', { n: met.trust }) : (c.minTier > s.tier ? t('ab Stufe {n}', { n: c.minTier }) : t('unbekannt'))}</span></div>`;
    });
    html += `<div class="card-desc">${t('Neue Kontakte lernst du kennen, wenn du Aufträge gut erledigst oder Leute auf der Straße ansprichst.')}</div></div>`;

    html += `<div class="section-title">${t('FAHRZEUGE')}</div>`;
    html += this._card({
      cls: 'compact',
      desc: withKeys(t('Stell dich neben ein Fahrzeug und drück <b>{vehicle}</b>, um es zu knacken (Dauer und Alarmrisiko hängen von „Knacken“ ab). Geklaute Wagen bringst du zu einem Hehler (gelbes Quadrat auf der Minimap) und verkaufst sie mit <b>{interact}</b>.')),
      body: `<div class="card-stats">${Object.entries(VEHICLE_STATS).filter(([id]) => id !== 'bike' && id !== 'scooter').map(([id, v]) => `<span class="pill">${v.name} ~${fmtEur(e.vehicleValue(id))}</span>`).join('')}</div>`
    });
    return html;
  }

  _crewTab() {
    const e = this.engine;
    const s = e.state;
    const daily = e.getDailySummary();
    const k = e.getSelectedKiez();
    const kd = KDEF.get(k.id);
    let html = this._card({
      title: t('CREW: {n} LEUTE', { n: s.crew.length }), tag: t('KERN {core} · LÖHNE {wages}/RUNDE', { core: e.coreCrew(), wages: fmtEur(daily.crewWages) }), tagClass: 'gold',
      desc: t('Keine Obergrenze – aber jede Person über der Kernmannschaft deiner Stufe kostet {cost} Organisation pro Runde. Gib deinen Leuten Aufgaben: Das Geld fließt laufend in die Kasse. Aufgaben mit Ort laufen im gewählten Kiez: <b>{kiez}</b>.', { cost: fmtEur(45 * s.tier), kiez: kd.name }),
      body: `<div class="card-stats"><span class="pill dirty">${t('Aufgaben ~{v}/Runde', { v: fmtEur(daily.tasks) })}</span><span class="pill">${t('letzte Runde {v}', { v: fmtEur(s.yesterday.tasks || 0) })}</span>${daily.overhead ? `<span class="pill heat">${t('Organisation −{v}', { v: fmtEur(daily.overhead) })}</span>` : ''}</div>`
    });

    if (s.ops.length) {
      html += `<div class="section-title">${t('LAUFENDE EINSÄTZE')}</div>`;
      s.ops.forEach((run) => {
        const op = CREW_OPS.find((o) => o.id === run.opId);
        const names = run.members.map((u) => e.member(u)?.name.split(' ')[0]).filter(Boolean).join(', ');
        html += this._card({ cls: 'compact', title: op.name, tag: t('NOCH {span}', { span: spanText(run.endsAt - e.now) }), tagClass: 'gold', desc: `${KDEF.get(run.kiezId)?.name || ''} · ${names} · ${Math.round(run.chance * 100)} %` });
      });
    }

    html += `<div class="section-title">${t('DEINE LEUTE')}</div>`;
    const taskOpts = (m) => `<option value="">${t('– frei –')}</option>` + TASKS.filter((tk) => tk.minTier <= s.tier).map((tk) => `<option value="${tk.id}" ${m.task === tk.id ? 'selected' : ''}>${tk.name}</option>`).join('');
    s.crew.forEach((m) => {
      const role = m.role === 'boss' ? 'Boss' : ROLE.get(m.role)?.name;
      let actions = '';
      if (m.uid !== 'boss') {
        if (m.status === 'haft') actions += `<button class="px-btn xs" data-act="bail" data-uid="${m.uid}">${t('KAUTION {v}', { v: fmtEur(e.bailCost()) })}</button>`;
        if (['frei', 'wache', 'aufgabe'].includes(m.status)) {
          actions += `<select class="task-select" data-task-for="${m.uid}">${taskOpts(m)}</select><button class="px-btn xs primary" data-act="task" data-uid="${m.uid}">${t('ZUWEISEN')}</button>`;
          if (m.status !== 'frei') actions += `<button class="px-btn xs" data-act="untask" data-uid="${m.uid}">${t('ABZIEHEN')}</button>`;
        }
        if (m.status !== 'einsatz') actions += `<button class="px-btn xs danger" data-act="fire" data-uid="${m.uid}">${t('RAUS')}</button>`;
      }
      const status = m.uid === 'boss' && e.isJailed() ? 'haft' : m.status;
      const tdef = m.task ? e.taskDef(m.task) : null;
      const where = m.kiezId && (m.status === 'wache' || m.status === 'aufgabe') ? ` · ${KDEF.get(m.kiezId).name}` : '';
      const label = status === 'aufgabe' && tdef ? tdef.name.toUpperCase() : STATUS_TXT[status];
      const inc = m.status === 'aufgabe' ? e.taskIncome(m) * 24 : 0;
      html += `<div class="card compact">
        <div class="member-row"><span class="card-title">${m.name}</span><span class="status ${status}">${label}${where}</span></div>
        <div class="member-stats">${role}${TYPE_TXT[m.type] ? ` (${TYPE_TXT[m.type]})` : ''} · ${t('Lvl {lvl} · Kampf {kampf} · Geschick {geschick} · Loyalität', { lvl: m.lvl, kampf: m.kampf, geschick: m.geschick })} <span style="color:${m.loyal < 30 ? 'var(--dirty)' : 'inherit'}">${Math.round(m.loyal)}%</span>${m.wage ? ` · ${t('{v}/Runde', { v: fmtEur(m.wage) })}` : ''}${inc ? ` · ${t('bringt ~{v}/Runde', { v: fmtEur(inc) })}` : ''}</div>
        ${this.crewInfo && m.per ? `<div class="card-desc">${m.per.worry && m.per.worry.signs > 1 ? `<span class="pill dirty">${t('UNRUHIG')}</span> ` : ''}${this.crewInfo(m).join(' · ') || t('Rede im Hinterzimmer mit deinen Leuten, um sie kennenzulernen.')}</div>` : ''}
        ${actions ? `<div class="card-actions">${actions}</div>` : ''}
      </div>`;
    });

    html += `<div class="section-title">${t('AUFGABEN – ÜBERSICHT')}</div><div class="card compact">`;
    TASKS.forEach((tk) => {
      html += `<div class="contact-row" style="${tk.minTier > s.tier ? 'opacity:.5' : ''}"><span><b>${tk.name}</b> – ${tk.desc}</span><span>${tk.minTier > s.tier ? t('Stufe {n}', { n: tk.minTier }) : (tk.income ? t('Einnahmen {v}', { v: '€'.repeat(Math.ceil(tk.income / 40)) }) : '')}</span></div>`;
    });
    html += '</div>';

    html += `<div class="section-title">${t('EINSÄTZE FÜR DIE CREW')}</div>`;
    CREW_OPS.forEach((op) => {
      const locked = s.tier < op.minTier;
      const team = e.autoTeam(op.id);
      const enough = team.length >= op.members;
      const chance = enough ? e.opChance(op.id, team) : 0;
      const needRival = op.targetRival && (!k.owner || k.owner === 'player');
      html += this._card({
        cls: `compact ${locked ? 'locked' : ''}`, title: op.name, tag: t('STUFE {n}', { n: op.minTier }), tagClass: locked ? 'red' : '',
        desc: op.desc,
        body: `<div class="card-stats">
          <span class="pill">${t('{n} Leute · {span}', { n: op.members, span: spanText(op.hours) })}</span>
          ${op.reward.dirty ? `<span class="pill dirty">+${fmtEur(op.reward.dirty)}</span>` : ''}
          ${op.reward.inf ? `<span class="pill clean">${t('+{n}% Einfluss', { n: op.reward.inf })}</span>` : ''}
          ${op.reward.kompromat ? `<span class="pill gold">${t('+1 Kompromat')}</span>` : ''}
          ${enough ? `<span class="pill ${chance > 0.6 ? 'clean' : 'heat'}">${t('{n} % Chance', { n: Math.round(chance * 100) })}</span>` : ''}
        </div>`,
        actions: `<button class="px-btn primary" data-act="op" data-id="${op.id}" ${locked || !enough || needRival ? 'disabled' : ''}>${locked ? t('AB STUFE {n}', { n: op.minTier }) : (!enough ? t('{n} FREIE LEUTE NÖTIG', { n: op.members }) : (needRival ? t('RIVALEN-KIEZ WÄHLEN') : t('STARTEN IN {kiez}', { kiez: kd.name.toUpperCase() })))}</button>`
      });
    });

    html += `<div class="section-title">${t('LEUTE ANWERBEN')}</div>`;
    s.recruits.forEach((r) => {
      const role = ROLE.get(r.role);
      const cost = e.recruitCost(r);
      html += this._card({
        cls: 'compact', title: r.name, tag: role.name.toUpperCase(),
        desc: `${role.desc}<br>${t('Kampf {kampf} · Geschick {geschick} · Loyalität {loyal}% · Lohn {wage}/Runde', { kampf: r.kampf, geschick: r.geschick, loyal: r.loyal, wage: fmtEur(r.wage) })}`,
        actions: `<button class="px-btn primary" data-act="hire" data-uid="${r.uid}" ${s.dirtyCash < cost ? 'disabled' : ''}>${t('ANWERBEN {v}', { v: fmtEur(cost) })}</button>`
      });
    });
    html += `<div class="card-actions"><button class="px-btn" data-act="recruits">${t('IM KIEZ UMHÖREN ({v})', { v: fmtEur(300) })}</button></div>`;

    html += `<div class="section-title">${t('SÖLDNER (SOFORT, STARK, TEUER – GEHEN OHNE LOHN SOFORT)')}</div><div class="card compact"><div class="card-actions">`;
    MERC_ROLES.forEach((rid) => {
      const role = ROLE.get(rid);
      const c = e.mercCost(rid);
      html += `<button class="px-btn xs" data-act="merc" data-id="${rid}" ${s.tier < role.minTier || s.dirtyCash < c.upfront ? 'disabled' : ''}>${role.name}: ${fmtEur(c.upfront)} + ${t('{v}/Runde', { v: fmtEur(c.wage) })}</button>`;
    });
    html += '</div></div>';
    html += `<div class="section-title">${t('ERPRESSEN (1 KOMPROMAT · DU HAST {n})', { n: s.kompromat })}</div><div class="card compact"><div class="card-desc">${t('Spezialisten arbeiten fast umsonst für dich, bleiben aber unzuverlässig – bei niedriger Loyalität gehen sie zur Polizei.')}</div><div class="card-actions">`;
    BLACKMAIL_ROLES.forEach((rid) => {
      const role = ROLE.get(rid);
      html += `<button class="px-btn xs" data-act="blackmail-recruit" data-id="${rid}" ${s.kompromat < 1 ? 'disabled' : ''}>${role.name}</button>`;
    });
    html += `</div></div><div class="card-desc">${t('Weitere Wege: fremde Crews auf der Straße besiegen (Aufträge „Crew übernehmen“), geschwächte Rivalen übernehmen (Tab FRAKTIONEN), Aufgabe „Leute anwerben“.')}</div>`;
    return html;
  }

  _turfTab() {
    const e = this.engine;
    const s = e.state;
    const k = e.getSelectedKiez();
    const kd = KDEF.get(k.id);
    const dist = s.districts.find((d) => d.id === kd.districtId);
    const stars = '★'.repeat(kd.wealth) + '☆'.repeat(3 - kd.wealth);
    let body = `<div class="card-stats"><span class="pill">${dist.name}</span><span class="pill gold">${t('Wohlstand {stars}', { stars })}</span><span class="pill" style="color:${this._ownerColor(k)}">${this._ownerName(k)}</span></div>`;
    let actions = `<button class="px-btn" data-act="taxi">${t('TAXI HIERHER ({v})', { v: fmtEur(40) })}</button>`;
    let desc = '';

    if (!k.owner) {
      const cost = e.claimCost(k);
      desc = t('Unorganisierter Kiez. Erledige hier Jobs oder schick deine Crew zum „Präsenz zeigen“, bis dein Einfluss 100 % erreicht. Dann kannst du ihn übernehmen.');
      body += `<div class="card-desc">${t('Dein Einfluss: {n} %', { n: Math.round(k.inf) })}</div><div class="bar"><div style="width:${k.inf}%;background:${PLAYER_COLOR}"></div></div>`;
      actions = `<button class="px-btn primary" data-act="claim" ${k.inf >= 100 && s.tier >= 2 ? '' : 'disabled'}>${s.tier < 2 ? t('AB CLIQUE (STUFE 2)') : t('ÜBERNEHMEN ({v})', { v: fmtEur(cost) })}</button>` + actions;
    } else if (e.mates.has(k.owner)) {
      const r = e.rival(k.owner);
      desc = t('Revier von {org} in eurer gemeinsamen Stadt. Hier entscheidet {name}. Der Kiez zählt für euer gemeinsames Ziel.', { org: r.name, name: r.leader });
    } else if (k.owner !== 'player') {
      const r = e.rival(k.owner);
      const pv = e.attackPreview(k.id);
      desc = t('Revier von {name}. Schwäche die Verteidigung mit Gewalt-Jobs (Fremde Dealer vertreiben, Straßenschlacht) oder dem Auftrag „Rivalen-Lager überfallen“. Fällt sie auf 0, gehört der Kiez dir – oder du greifst direkt mit der Crew an.', { name: r?.name });
      body += `<div class="card-stats"><span class="pill heat">${t('Verteidigung {n}', { n: pv.def })}</span><span class="pill">${t('Deine freie Kampfkraft {power} ({n} Leute)', { power: pv.power, n: pv.team.length })}</span>${pv.team.length >= e.minAttackTeam() ? `<span class="pill ${pv.chance > 0.55 ? 'clean' : 'heat'}">${t('{n} % Chance', { n: Math.round(pv.chance * 100) })}</span>` : ''}</div>`;
      const truce = r && r.relation >= 25 && !r.war;
      actions = `<button class="px-btn danger" data-act="attack" ${s.tier >= 2 && pv.team.length >= e.minAttackTeam() && !truce ? '' : 'disabled'}>${s.tier < 2 ? t('AB CLIQUE (STUFE 2)') : (truce ? t('WAFFENSTILLSTAND') : (pv.team.length < e.minAttackTeam() ? t('{n} FREIE LEUTE NÖTIG', { n: e.minAttackTeam() }) : t('ANGREIFEN')))}</button>` + actions;
    } else {
      const inc = e.racketIncome(k);
      const slots = RACKET_SLOTS[kd.wealth];
      desc = t('Dein Revier. Rackets bringen jede Runde Schwarzgeld, Wachen schützen vor Angriffen der Rivalen. Dealer und Läufer als Wache steigern die Einnahmen.');
      body += `<div class="card-stats"><span class="pill heat">${t('Verteidigung {n}', { n: e.kiezDefense(k) })}</span><span class="pill dirty">+${t('{v}/Runde', { v: fmtEur(inc) })}</span><span class="pill">${t('Rackets {n}/{max}', { n: k.rackets.length, max: slots })}</span><span class="pill">${t('Wachen {n}', { n: k.guards.length })}</span></div>`;
      if (k.guards.length) body += `<div class="card-desc">${t('Wachen: {names}', { names: k.guards.map((u) => e.member(u)?.name).filter(Boolean).join(', ') })}</div>`;
      actions = `<button class="px-btn primary" data-act="best-guard" ${e.freeMembers().length ? '' : 'disabled'}>${t('BESTE FREIE WACHE')}</button>` + actions;
    }
    let html = this._card({ title: kd.name.toUpperCase(), tag: k.owner === 'player' ? t('DEIN REVIER') : (e.mates.has(k.owner) ? t('GEMEINSAM') : k.owner ? t('FEINDLICH') : t('NEUTRAL')), tagClass: k.owner === 'player' || e.mates.has(k.owner) ? 'green' : (k.owner ? 'red' : ''), cls: 'highlight', desc, body, actions });

    if (k.owner === 'player') {
      html += `<div class="section-title">${t('RACKETS')}</div>`;
      const slots = RACKET_SLOTS[kd.wealth];
      RACKETS.forEach((r) => {
        const has = k.rackets.includes(r.id);
        const locked = s.tier < r.minTier;
        const needs = r.needsOfficial && !s.officials[r.needsOfficial];
        const perDay = Math.round(r.perDay * wealthFactor(kd.wealth) * dist.dirtyYield);
        html += this._card({
          cls: `compact ${locked ? 'locked' : ''}`, title: r.name, tag: has ? t('LÄUFT') : t('STUFE {n}', { n: r.minTier }), tagClass: has ? 'green' : (locked ? 'red' : ''),
          desc: `${r.desc}${needs ? ` <b>${t('Braucht: {name}.', { name: OFFICIALS.find((o) => o.id === r.needsOfficial).name })}</b>` : ''}`,
          body: `<div class="card-stats"><span class="pill dirty">~+${t('{v}/Runde', { v: fmtEur(perDay) })}</span><span class="pill heat">${t('Akte +{n}/Runde', { n: r.heat })}</span></div>`,
          actions: has ? '' : `<button class="px-btn primary" data-act="racket" data-id="${r.id}" ${locked || needs || k.rackets.length >= slots || s.dirtyCash < r.cost ? 'disabled' : ''}>${t('AUFZIEHEN {v}', { v: fmtEur(r.cost) })}</button>`
        });
      });
    }

    const mine = e.ownedKieze();
    html += `<div class="section-title">${t('DEINE REVIERE ({n})', { n: mine.length })}</div>`;
    if (!mine.length) html += `<div class="card-desc">${t('Noch keine. Als Clique kannst du unorganisierte Kieze übernehmen, sobald dein Einfluss dort 100 % erreicht.')}</div>`;
    html += `<div class="kiez-chips">${mine.map((x) => `<span class="kiez-chip ${x.id === k.id ? 'sel' : ''}" data-act="select-kiez" data-kiez="${x.id}"><i style="background:${PLAYER_COLOR}"></i>${KDEF.get(x.id).name} · ${fmtEur(e.racketIncome(x))}</span>`).join('')}</div>`;
    html += `<div class="section-title">${t('ALLE KIEZE')}</div>`;
    html += `<div class="kiez-chips">${s.kieze.map((x) => `<span class="kiez-chip ${x.id === k.id ? 'sel' : ''}" data-act="select-kiez" data-kiez="${x.id}"><i style="background:${this._ownerColor(x)}"></i>${KDEF.get(x.id).name}</span>`).join('')}</div>`;
    return html;
  }

  _frontsTab() {
    const e = this.engine;
    const s = e.state;
    const k = e.getSelectedKiez();
    const kd = KDEF.get(k.id);
    const daily = e.getDailySummary();
    const canHere = k.owner === 'player' || (!k.owner && k.inf >= 40);
    let html = this._card({
      title: t('TARNFIRMEN & GELDWÄSCHE'), tag: kd.name.toUpperCase(), tagClass: 'gold',
      desc: `${t('Tarnfirmen waschen jede Runde Schwarzgeld zu sauberem Geld (85 %) und bringen eigene Einnahmen. Sauberes Geld brauchst du für große Firmen, Anwälte und Kautionen.')} ${canHere ? '' : `<b>${t('Im gewählten Kiez brauchst du 40 % Einfluss oder das Revier.')}</b>`}`,
      body: `<div class="card-stats"><span class="pill gold">${t('Waschkapazität {v}/Runde', { v: fmtEur(daily.launderCap) })}</span><span class="pill clean">${t('Einnahmen {v}/Runde', { v: fmtEur(daily.clean) })}</span></div>`
    });
    FRONTS.forEach((f) => {
      const locked = s.tier < f.minTier;
      const cost = e.frontCost(f);
      const afford = s.dirtyCash >= cost.dirty && s.cleanCash >= cost.clean;
      html += this._card({
        cls: locked ? 'locked' : '', title: f.name, titleColor: f.neonColor, tag: t('STUFE {n}', { n: f.minTier }), tagClass: locked ? 'red' : '',
        desc: f.desc,
        body: `<div class="card-stats"><span class="pill gold">${t('wäscht {v}/Runde', { v: fmtEur(f.launderPerDay) })}</span><span class="pill clean">+${t('{v}/Runde', { v: fmtEur(f.cleanPerDay) })}</span></div>`,
        actions: `<button class="px-btn primary" data-act="front" data-id="${f.id}" ${locked || !afford || !canHere ? 'disabled' : ''}>${locked ? t('AB STUFE {n}', { n: f.minTier }) : t('ERÖFFNEN {cost}', { cost: `${cost.dirty ? fmtEur(cost.dirty) : ''}${cost.dirty && cost.clean ? ' + ' : ''}${cost.clean ? t('{v} sauber', { v: fmtEur(cost.clean) }) : ''}` })}</button>`
      });
    });
    if (s.fronts.length) {
      html += `<div class="section-title">${t('DEINE FIRMEN ({n})', { n: s.fronts.length })}</div>`;
      html += `<div class="kiez-chips">${s.fronts.map((f) => `<span class="kiez-chip" data-act="select-kiez" data-kiez="${f.kiezId}"><i style="background:${f.neonColor}"></i>${f.name} · ${KDEF.get(f.kiezId)?.name || ''}</span>`).join('')}</div>`;
    }
    return html;
  }

  _officialsTab() {
    const e = this.engine;
    const s = e.state;
    let html = this._card({
      title: t('GEHALTSLISTE'), tag: t('KOMPROMAT: {n}', { n: s.kompromat }), tagClass: 'gold',
      desc: t('Wer bezahlt wird, schaut weg. Ein Antrittsgeld öffnet die Tür, danach fließt jede Runde Geld. Kompromat (Crew-Auftrag) halbiert das Antrittsgeld und erhöht die Chance – erpresste Beamte sind aber weniger loyal. Bleiben Zahlungen aus, packen sie aus.')
    });
    if (s.tier >= 2) {
      const hu = e.hunter, h = hu.s;
      html += this._card({
        title: 'KK Reimann, LKA', tag: t('FALL {n} %', { n: Math.round(h.fall) }), tagClass: h.fall > 60 ? 'red' : '', portrait: 'cast:kollegin', portraitOpts: faceOf(CAST.kollegin),
        desc: h.muster ? t('Nicht käuflich. Sie hat ein Muster erkannt: {x}. Solange du dabei bleibst, wächst ihr Fall schnell.', { x: hu.label() }) : t('Nicht käuflich. Sie sucht nach Mustern: dieselbe Art von Auftrag, derselbe Bezirk, dieselbe Tageszeit. Wechsle ab.')
      });
    }
    OFFICIALS.forEach((o) => {
      const on = s.officials[o.id];
      const locked = s.tier < o.minTier;
      const lowRes = s.respect < o.minRespect;
      const cd = (s.officialCooldown[o.id] || 0) > e.now;
      const chance = e.officialChance(o.id, false);
      const chanceK = e.officialChance(o.id, true);
      let actions;
      if (on) {
        actions = `<button class="px-btn danger" data-act="drop" data-id="${o.id}">${t('ZAHLUNG EINSTELLEN')}</button>`;
      } else {
        const dis = locked || lowRes || cd;
        actions = `<button class="px-btn primary" data-act="bribe" data-id="${o.id}" ${dis || s.dirtyCash < o.cost ? 'disabled' : ''}>${t('BESTECHEN {v} ({n} %)', { v: fmtEur(o.cost), n: Math.round(chance * 100) })}</button>
          <button class="px-btn" data-act="blackmail" data-id="${o.id}" ${dis || s.kompromat < 1 || s.dirtyCash < o.cost / 2 ? 'disabled' : ''}>${t('ERPRESSEN ({n} %)', { n: Math.round(chanceK * 100) })}</button>`;
      }
      html += this._card({
        cls: locked ? 'locked' : (on ? 'highlight' : ''), title: o.name, tag: on ? t('LOYAL {n}%', { n: Math.round(on.loyal) }) : t('STUFE {n}', { n: o.minTier }), tagClass: on ? 'green' : (locked ? 'red' : ''),
        desc: `<b>${o.person}</b> · ${o.rank}<br>${o.desc}`,
        body: `<div class="card-stats"><span class="pill dirty">${t('{v}/Runde', { v: fmtEur(o.wage * (on?.wageMult || 1) / 7) })}</span><span class="pill gold">${t('ab {n} Respekt', { n: o.minRespect })}</span>${cd ? `<span class="pill heat">${t('misstrauisch')}</span>` : ''}</div>`,
        actions
      });
    });
    return html;
  }

  _rivalsTab() {
    const e = this.engine;
    const s = e.state;
    const wars = e.rivalWars();
    let html = this._card({
      title: t('BERLINER UNTERWELT'), tag: t('{n} AKTIV', { n: s.rivals.filter((r) => r.alive).length }), tagClass: 'gold',
      desc: t('Die Gruppen bekämpfen sich auch gegenseitig und schließen Bündnisse. Verbündete greifen deine Feinde an; Feinde deiner Verbündeten werden deine Feinde. Geschwächte Gruppen kannst du ab Stufe 3 komplett übernehmen – mit Revieren und Leuten.'),
      body: wars.length ? `<div>${wars.map((w) => `<span class="rel-chip ${w.kind === 'krieg' ? 'war' : 'ally'}">${w.kind === 'krieg' ? t('Krieg:') : t('Bündnis:')} ${e.rival(w.a).name} – ${e.rival(w.b).name}</span>`).join('')}</div>` : `<div class="card-desc">${t('Gerade herrscht ein brüchiger Frieden zwischen den anderen Gruppen.')}</div>`
    });
    s.rivals.forEach((r) => {
      const kz = s.kieze.filter((k) => k.owner === r.id);
      if (!r.alive) {
        html += this._card({ cls: 'compact locked', title: r.name, tag: t('ZERSCHLAGEN'), tagClass: 'green' });
        return;
      }
      const rel = r.allied ? t('VERBÜNDET') : (r.war ? t('KRIEG') : (r.relation >= 25 ? t('WAFFENSTILLSTAND') : (r.relation <= -25 ? t('FEINDLICH') : t('ANGESPANNT'))));
      const relCls = r.allied ? 'green' : (r.war || r.relation <= -25 ? 'red' : (r.relation >= 25 ? 'green' : 'gold'));
      const others = s.rivals.filter((x) => x.alive && x.id !== r.id).map((x) => ({ x, v: e.rivalRel(r.id, x.id) })).filter((o) => o.v <= -50 || o.v >= 45);
      const absorb = e.canAbsorb(r);
      html += this._card({
        title: r.name, titleColor: r.color, tag: rel, tagClass: relCls, portrait: `cast:${RIVAL_CAST[r.id]}`, portraitOpts: faceOf(CAST[RIVAL_CAST[r.id]]),
        desc: `<b>${r.type}</b> · ${r.leader}<br>${r.bio}`,
        body: `<div class="card-stats"><span class="pill heat">${t('Stärke {n}', { n: Math.round(r.strength) })}</span><span class="pill">${t('Beziehung zu dir {n}', { n: Math.round(r.relation) })}</span></div>
          ${others.length ? `<div>${others.map((o) => `<span class="rel-chip ${o.v <= -50 ? 'war' : 'ally'}">${o.v <= -50 ? t('Krieg mit') : t('verbündet mit')} ${o.x.name}</span>`).join('')}</div>` : ''}
          <div class="kiez-chips">${kz.map((k) => `<span class="kiez-chip" data-act="select-kiez" data-kiez="${k.id}"><i style="background:${r.color}"></i>${KDEF.get(k.id).name} (${Math.round(k.defense)})</span>`).join('') || `<span class="card-desc">${t('kein Revier')}</span>`}</div>`,
        actions: `<button class="px-btn success" data-act="truce" data-id="${r.id}" ${s.tier < 2 || r.allied ? 'disabled' : ''}>${t('FRIEDEN {v}', { v: fmtEur(e.truceCost(r)) })}</button>
          ${r.allied ? `<button class="px-btn" data-act="break-alliance" data-id="${r.id}">${t('BÜNDNIS LÖSEN')}</button>` : `<button class="px-btn" data-act="alliance" data-id="${r.id}" ${s.tier < 2 || r.war || r.relation < 40 ? 'disabled' : ''}>${t('BÜNDNIS {v}', { v: fmtEur(Math.round(e.truceCost(r) * 1.5)) })}</button>`}
          <button class="px-btn" data-act="tribute" data-id="${r.id}" ${s.tier < 3 || r.allied ? 'disabled' : ''}>${t('TRIBUT')}</button>
          <button class="px-btn danger" data-act="war" data-id="${r.id}" ${s.tier < 3 || r.war ? 'disabled' : ''}>${t('KRIEG')}</button>
          <button class="px-btn danger" data-act="absorb" data-id="${r.id}" ${absorb ? '' : 'disabled'} title="${t('Deine Stärke {n}, nötig {need}', { n: Math.round(e.myPower()), need: Math.round(r.strength * 1.6) })}">${t('ÜBERNEHMEN {v}', { v: fmtEur(e.absorbCost(r)) })}</button>`
      });
    });
    return html;
  }

  // Geheimes Berlin: Zählung je Bezirk, ohne zu verraten, wo etwas ist
  _secretsTab() {
    const e = this.engine, b = e.secrets, total = e.state.districts.length * 5;
    const rows = e.state.districts.map((d) => {
      const n = b.brokenIn(d.id), of = b.camerasOf(d.id).length;
      return this._card({ title: t(d.name), tag: `${n} / ${of}`, tagClass: n === of ? 'green' : '', cls: 'compact',
        desc: n === of ? t('Blind. Die Fahndung steigt hier dauerhaft langsamer.') : `${'✖ '.repeat(n)}${'◉ '.repeat(of - n)}` });
    }).join('');
    // Bild und Geschichte von Spatz: Lücken bleiben Lücken, die Straße des Fehlenden wird genannt
    const got = STICKER_SITES.map((x) => b.has(x));
    let rects = '';
    PICTURE.forEach((row, y) => { for (let x = 0; x < PIC_W;) {
      const on = got[Math.floor(y / TILE) * COLS + Math.floor(x / TILE)], c = on ? row[x] : '#d8c08e';
      let w = 1; while (x + w < PIC_W && (x + w) % TILE && (!on || row[x + w] === c)) w++;
      rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`; x += w;
    } });
    const near = (site) => t('Vermutlich bei: {street}', { street: site.near });
    const tale = STICKER_SITES.map((x, i) => `<li class="${got[i] ? '' : 'gap'}">${got[i] ? tx(SPATZ[i]) : near(x)}</li>`).join('');
    const spatz = `<div class="section-title">${t('AUFKLEBER VON SPATZ')} · ${got.filter(Boolean).length} / ${got.length}</div>
      <div class="spatz"><svg viewBox="0 0 ${PIC_W} ${PIC_H}" shape-rendering="crispEdges" role="img" aria-label="${t('Bild aus den gefundenen Aufklebern')}">${rects}</svg><ol>${tale}</ol></div>`;
    const tapes = `<div class="section-title">${t('MIXTAPES')} · ${b.found('tape').length} / ${TAPE_SITES.length}</div>${TAPE_SITES.map((x) => {
      const on = b.has(x), d = t(e.state.districts.find((o) => o.id === x.district).name);
      return this._card({ title: on ? TAPES[x.i].name : t('Unbekanntes Band'), tag: d, tagClass: on ? 'green' : '', cls: 'compact', desc: on ? tx(TAPES[x.i].note) : near(x) });
    }).join('')}`;
    // Gerüchte: nur Andeutungen, solange das Geheimnis nicht gelüftet ist
    const vars = b.rumorVars(LANG === 'en' ? 1 : 0), fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
    const rumors = `<div class="section-title">${t('GERÜCHTE')} · ${b.eggsDone} / ${EGGS.length}</div>${EGGS.map((x) => {
      const on = b.eggDone(x.id), s = b.s.eggs[x.id] || {};
      const extra = x.id === 'zahlen' && s.heard && !on ? `<br><b>${CODE.join(' – ')}</b>` : x.id === 'doener' && s.n && !on ? `<br>${t('Buden probiert: {n} von 12', { n: Object.keys(s.n).length })}` : '';
      return this._card({ title: on ? tx(x.name) : t('Gerücht'), tag: on ? t('GELÜFTET') : '', tagClass: on ? 'green' : '', cls: 'compact', desc: (on ? tx(x.after) : fill(tx(x.rumor))) + extra });
    }).join('')}`;
    return `${rumors}${spatz}${tapes}<div class="section-title">${t('ÜBERWACHUNGSKAMERAS')} · ${b.broken} / ${total}</div>
      <div class="card-desc">${t('In der Nähe einer Kamera steigt die Fahndung schneller. Ein Stein oder ein Schuss genügt. Ist ein ganzer Bezirk blind, bleibt das ein Vorteil für immer.')}</div>${rows}`;
  }

  _logTab() {
    const s = this.engine.state;
    let html = this._card({
      title: t('BILANZ'),
      body: `<div class="card-stats">
        <span class="pill">${t('Aufträge {n}', { n: s.stats.missions || 0 })}</span><span class="pill">${t('Deals {n}', { n: s.stats.deal || 0 })}</span><span class="pill">${t('Überfälle {n}', { n: s.stats.raub || 0 })}</span><span class="pill">${t('Gewalt {n}', { n: s.stats.gewalt || 0 })}</span>
        <span class="pill">${t('Autos geklaut {n}', { n: s.stats.cars || 0 })}</span><span class="pill">${t('Crew-Einsätze {n}', { n: s.stats.ops })}</span><span class="pill">${t('Reviere erobert {n}', { n: s.stats.kiezeTaken })}</span><span class="pill">${t('Festnahmen {n}', { n: s.stats.arrests })}</span></div>`
    });
    html += `<div class="section-title">${t('AUFSTIEG')}</div>`;
    TIERS.forEach((ti) => {
      html += this._card({ cls: `compact ${ti.id === s.tier ? 'highlight' : ''}`, title: `${ti.id}. ${ti.name}`, tag: ti.id === s.tier ? t('JETZT') : (ti.id < s.tier ? '✔' : ''), tagClass: 'green', desc: ti.description });
    });
    html += `<div class="section-title">${t('CHRONIK')}</div>`;
    s.logs.slice(0, 30).forEach((l) => { html += `<div class="card compact"><div class="card-desc">${l}</div></div>`; });
    return html;
  }

  _helpTab() {
    const pl = this.engine.policeLevel();
    return this._card({
      title: t('SO SPIELST DU'),
      body: `<ul class="help-list">
        <li>${withKeys(t('<b>Aufträge:</b> kommen von deinen Kontakten (📱) und von Leuten auf der Straße mit gelbem <b>!</b> – hingehen und <b>{interact}</b> drücken. Du kannst annehmen, später erledigen oder ablehnen. Alle neuen und erledigten Aufträge stehen im Tab AUFTRÄGE.'))}</li>
        <li>${withKeys(t('<b>Steuerung:</b> {up} {left} {down} {right} laufen/fahren, {sprint} rennen, <b>{vehicle}</b> Fahrzeug knacken bzw. aussteigen, <b>{interact}</b> ansprechen / Türen / beim Hehler verkaufen, <b>Linksklick</b> oder {attack} angreifen bzw. schießen (Maus zielt), <b>Rechtsklick</b> hingehen oder hinfahren (doppelt: schnell), <b>{reload}</b> nachladen, <b>1–9</b> Waffe wechseln, {cancel} Auftrag abbrechen, {rotLeft}/{rotRight} Kamera.'))}</li>
        <li>${t('<b>Fahrzeuge:</b> jedes Auto, Taxi, Transporter, SUV, Sportwagen, Bus, Fahrrad, E-Scooter – sogar Streifenwagen. Knacken dauert je nach Fähigkeit; Alarmanlagen rufen die Polizei. Hehler (gelbe Quadrate) kaufen geklaute Wagen.')}</li>
        <li>${t('<b>Eigenschaften:</b> steigen durch Tun (Kämpfen, Schießen, Knacken, Fahren) und durch Training-Aufträge.')}</li>
        <li>${t('<b>Fahndung:</b> Sterne holen Streifen. Außer Sicht (über 55 m) sinkt die Fahndung. Aktuelle Polizei: <b>{police}</b> – schießt ab {gun} Sternen, SEK ab {sek}. Mit jeder Stufe wird die Polizei härter, schneller und die Staatsanwaltschaft hartnäckiger.', { police: pl.name, gun: pl.gunStars, sek: pl.sekStars })}</li>
        <li>${t('<b>Crew:</b> unbegrenzt – durch Anwerben, Söldner, Erpressung, Übernahme fremder Crews und Rivalen. Weise Aufgaben zu (Dealen, Schutzgeld, Rotlicht, Überfälle, Autoklau …): Das Geld fließt in die Kasse.')}</li>
        <li>${t('<b>Kosten:</b> Löhne, Unterhalt, Organisation großer Crews und Beamte werden jede Runde fällig (alle 48 Spielminuten). Leere Kasse: Söldner gehen sofort, andere werden illoyal, reden mit der Polizei oder laufen über – Razzien folgen.')}</li>
        <li>${t('<b>Reviere & Fraktionen:</b> Einfluss auf 100 % bringen und übernehmen; Rivalen bekämpfen sich gegenseitig und verbünden sich – du auch.')}</li>
        <li>${t('<b>Ziel:</b> {n} Kieze und der Staatssekretär für Inneres auf der Gehaltsliste.', { n: VICTORY.kieze })}</li>
      </ul>`
    });
  }

  // -------------------------------------------------------------------------
  // Straßenbanner & Minimap
  // -------------------------------------------------------------------------
  updateStreetBanner(loc) {
    if (!this.elStreetBanner || !loc) return;
    const p = this.world.player.pos;
    const kid = this.engine.kiezAt(p.x, p.z, 1200);
    const dName = this.engine.state.districts.find((d) => d.id === loc.districtId)?.name || loc.districtId;
    const area = kid && KDEF.get(kid).name !== loc.streetName ? KDEF.get(kid).name : dName;
    this.elStreetBanner.textContent = `${loc.streetName} · ${area}`;
  }

  _renderMinimapBase(w, h, refX, refZ, scale, mode) {
    if (!this._mmBase) {
      this._mmBase = document.createElement('canvas');
      this._mmBase.width = w * 2;
      this._mmBase.height = h * 2;
    }
    const c = this._mmBase;
    const ctx = c.getContext('2d');
    const cx = c.width / 2;
    const cy = c.height / 2;
    const toMap = (wx, wz) => [cx + (wx - refX) * scale, cy + (wz - refZ) * scale];
    ctx.fillStyle = '#ecdfbc';
    ctx.fillRect(0, 0, c.width, c.height);
    const drawFlat = (flat) => {
      ctx.beginPath();
      for (let i = 0; i < flat.length; i += 2) {
        const [mx, my] = toMap(flat[i], flat[i + 1]);
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      }
    };
    ctx.fillStyle = '#8cc6e4';
    OSM_OVERVIEW.water.forEach((rings) => { drawFlat(rings[0]); ctx.closePath(); ctx.fill(); });
    if (mode === 'street') {
      const radius = (c.width / 2) / scale + 50;
      const roads = this.world.tiles.roadsNear(refX, refZ, radius);
      roads.sort((a, b) => b.c - a.c);
      // erst dunkle Ränder, dann helle Fahrbahn: wirkt wie ein gezeichneter Stadtplan
      roads.forEach((r) => {
        if (r.c >= 8) return;
        ctx.strokeStyle = '#a88c63';
        ctx.lineWidth = Math.max(2, r.w * scale + 2);
        drawFlat(r.pts);
        ctx.stroke();
      });
      roads.forEach((r) => {
        if (r.c >= 8) return;
        ctx.strokeStyle = r.c <= 2 ? '#f6c945' : '#fffaf0';
        ctx.lineWidth = Math.max(1, r.w * scale);
        drawFlat(r.pts);
        ctx.stroke();
      });
    } else {
      this.engine.state.districts.forEach((d) => {
        const polys = OSM_OVERVIEW.districts[d.id];
        if (!polys) return;
        ctx.strokeStyle = d.color;
        ctx.lineWidth = d.id === this.engine.state.selectedDistrictId ? 2.5 : 1;
        polys.forEach((rings) => { drawFlat(rings[0]); ctx.closePath(); ctx.stroke(); });
      });
      ctx.strokeStyle = '#b39a74';
      ctx.lineWidth = 0.8;
      OSM_OVERVIEW.roads.forEach(([code, flat]) => {
        if (code > 2) return;
        drawFlat(flat);
        ctx.stroke();
      });
    }
  }

  renderMinimap() {
    const ctx = this.minimapCtx;
    if (!ctx) return;
    const w = this.elMinimap.width;
    const h = this.elMinimap.height;
    const cx = w / 2;
    const cy = h / 2;
    const mode = this.world.mode;
    const scale = mode === 'street' ? w / 450 : w / 46000;
    const refX = mode === 'street' ? this.world.player.pos.x : 0;
    const refZ = mode === 'street' ? this.world.player.pos.z : 0;

    const base = this._mmBaseInfo;
    const stale = !base || base.mode !== mode || base.version !== this.world.tiles.version ||
      Math.hypot(base.refX - refX, base.refZ - refZ) * scale > w * 0.35 ||
      (mode !== 'street' && base.selected !== this.engine.state.selectedDistrictId);
    if (stale) {
      this._renderMinimapBase(w, h, refX, refZ, scale, mode);
      this._mmBaseInfo = { mode, version: this.world.tiles.version, refX, refZ, selected: this.engine.state.selectedDistrictId };
    }
    const info = this._mmBaseInfo;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this._mmBase, -w / 2 - (refX - info.refX) * scale, -h / 2 - (refZ - info.refZ) * scale);
    const toMap = (wx, wz) => [cx + (wx - refX) * scale, cy + (wz - refZ) * scale];

    if (mode !== 'street') {
      this.engine.state.kieze.forEach((k) => {
        const p = this.engine.kiezPos(k.id);
        const [mx, my] = toMap(p.x, p.z);
        ctx.fillStyle = this._ownerColor(k);
        ctx.fillRect(mx - 2.5, my - 2.5, 5, 5);
        if (this.engine.rival(k.owner)?.allied) { ctx.strokeStyle = PLAYER_COLOR; ctx.lineWidth = 1.5; ctx.strokeRect(mx - 4, my - 4, 8, 8); }
      });
    }

    this.world.businessMeshes.forEach((b) => {
      const [mx, my] = toMap(b.x, b.z);
      ctx.fillStyle = '#4f8f2e';
      ctx.fillRect(mx - 2, my - 2, 4, 4);
    });

    const flash = Math.floor(performance.now() / 200) % 2 === 0;
    this.world.traffic.policeCars.forEach((p) => {
      const [mx, my] = toMap(p.mesh.position.x, p.mesh.position.z);
      ctx.fillStyle = flash ? '#2f6c99' : '#d9533b';
      ctx.fillRect(mx - 3, my - 3, 6, 6);
    });

    // Leute mit Angeboten (!) und Hehler-Werkstätten
    if (mode === 'street') {
      this.world.streetLife.markers().forEach((m) => {
        const [mx, my] = toMap(m.x, m.z);
        if (mx < -10 || my < -10 || mx > w + 10 || my > h + 10) return;
        if (m.kind === 'npc') {
          ctx.fillStyle = '#3a2614';
          ctx.fillRect(mx - 3, my - 7, 6, 11);
          ctx.fillStyle = '#f6c945';
          ctx.fillRect(mx - 1, my - 5, 2, 5);
          ctx.fillRect(mx - 1, my + 1, 2, 2);
        } else if (m.kind === 'mate') {
          ctx.fillStyle = m.color;
          ctx.strokeStyle = '#fff7e0';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else {
          ctx.fillStyle = '#f4c430';
          ctx.strokeStyle = '#3a2614';
          ctx.lineWidth = 1;
          ctx.fillRect(mx - 4, my - 4, 8, 8);
          ctx.strokeRect(mx - 4, my - 4, 8, 8);
        }
      });
      if (this.world.player.inVehicle && this.world.player.stolen) {
        const c = this.world.streetLife.nearestChop();
        if (c) {
          let [mx, my] = toMap(c.x, c.z);
          const dx = mx - cx, dy = my - cy;
          const r = Math.hypot(dx, dy);
          const maxR = w / 2 - 8;
          if (r > maxR) { mx = cx + (dx / r) * maxR; my = cy + (dy / r) * maxR; ctx.fillStyle = '#f4c430'; ctx.fillRect(mx - 3, my - 3, 6, 6); }
        }
      }
    }

    // Nächster Ort der verfolgten Geschichte: Raute, am Rand, wenn er außerhalb liegt
    const sm = this.story && mode === 'street' ? this.story.marker() : null;
    if (sm) {
      let [mx, my] = toMap(sm.x, sm.z);
      const dx = mx - cx, dy = my - cy, r = Math.hypot(dx, dy), maxR = w / 2 - 8;
      if (r > maxR) { mx = cx + (dx / r) * maxR; my = cy + (dy / r) * maxR; }
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#3a2614';
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.strokeRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }

    // Auftragsziel (am Rand, wenn außerhalb) und Gegner
    const ms = this.world.missions;
    if (ms.active && mode === 'street') {
      ms.enemies.forEach((en) => {
        if (en.hp <= 0) return;
        const [mx, my] = toMap(en.x, en.z);
        ctx.fillStyle = '#b8432f';
        ctx.beginPath(); ctx.arc(mx, my, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      const tg = ms.goal();
      const st = ms.active.step;
      if (tg && (st.type === 'goto' || st.type === 'drive' || st.type === 'hold')) {
        let [mx, my] = toMap(tg.x, tg.z);
        const dx = mx - cx, dy = my - cy;
        const r = Math.hypot(dx, dy);
        const maxR = w / 2 - 8;
        if (r > maxR) { mx = cx + (dx / r) * maxR; my = cy + (dy / r) * maxR; }
        ctx.fillStyle = (MISSION_CATS[ms.active.job.cat] || MISSION_CATS.deal).color;
        ctx.strokeStyle = '#3a2614';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    const [px, py] = toMap(this.world.player.pos.x, this.world.player.pos.z);
    ctx.fillStyle = '#d9533b';
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff6df';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  updateFloatingLabels() {
    const kiezView = this.world.mode === 'city' && this.world.viewExtent < 26000;
    const projected = kiezView ? [] : this.world.getProjectedDistrictLabels();
    const visibleIds = new Set(projected.map((p) => p.id));
    this.labelEls.forEach((el, id) => { el.style.display = visibleIds.has(id) ? 'block' : 'none'; });
    const state = this.engine.state;
    // Schilder dürfen sich nicht überdecken: von oben nach unten setzen und bei Überlappung ausweichen
    const placed = [];
    projected.slice().sort((a, b) => a.y - b.y).forEach((p) => {
      const el = this.labelEls.get(p.id);
      const d = state.districts.find((x) => x.id === p.id);
      if (!el || !d) return;
      const w = el.offsetWidth || 120;
      const h = el.offsetHeight || 34;
      let y = p.y;
      for (let tries = 0; tries < 6; tries++) {
        const hit = placed.find((q) => Math.abs(q.x - p.x) < (q.w + w) / 2 + 4 && Math.abs(q.y - y) < (q.h + h) / 2 + 3);
        if (!hit) break;
        y = hit.y + (hit.h + h) / 2 + 4;
      }
      placed.push({ x: p.x, y, w, h });
      el.style.left = `${Math.round(p.x)}px`;
      el.style.top = `${Math.round(y)}px`;
      el.classList.toggle('selected', d.id === state.selectedDistrictId);
      const span = el.querySelector('.lbl-ctrl');
      const txt = t('{n}% KONTROLLE', { n: d.control });
      if (span.textContent !== txt) span.textContent = txt;
    });

    // Kiez-Marker nur in der Stadtübersicht, wenn nah genug herangezoomt
    const showKieze = this.world.mode === 'city' && this.world.viewExtent < 26000;
    state.kieze.forEach((k) => {
      const el = this.kiezEls.get(k.id);
      if (!showKieze) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
      const pos = this.engine.kiezPos(k.id);
      const sp = this.world.projectPoint(pos.x, 0, pos.z);
      if (!sp) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      el.style.left = `${Math.round(sp.x)}px`;
      el.style.top = `${Math.round(sp.y)}px`;
      el.style.borderColor = this._ownerColor(k);
      el.classList.toggle('bund', Boolean(this.engine.rival(k.owner)?.allied));
      el.classList.toggle('sel', k.id === state.selectedKiezId);
      const own = el.querySelector('.own');
      const txt = k.owner === 'player' ? t('DEIN REVIER') : (k.owner ? `${this.engine.rival(k.owner)?.allied ? '+ ' : this.engine.rival(k.owner)?.war ? '! ' : ''}${this._ownerName(k)}` : t('EINFLUSS {n}%', { n: Math.round(k.inf) }));
      if (own.textContent !== txt) own.textContent = txt;
    });
  }
}
