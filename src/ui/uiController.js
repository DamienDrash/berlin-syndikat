import { OSM_OVERVIEW } from '../data/berlinMapGeo.js';
import {
  TIERS, KIEZE, STREET_JOBS, JOB_CATEGORIES, CREW_ROLES, CREW_OPS, RACKETS, RACKET_SLOTS, FRONTS, OFFICIALS, VICTORY
} from '../data/gameCatalog.js';
import { wealthFactor } from '../engine/gameState.js';
import { sfx } from '../engine/sound.js';

const fmtEur = (v) => `${Math.round(v).toLocaleString('de-DE')} €`;
const KDEF = new Map(KIEZE.map((k) => [k.id, k]));
const ROLE = new Map(CREW_ROLES.map((r) => [r.id, r]));
const STATUS_TXT = { frei: 'FREI', wache: 'WACHE', einsatz: 'IM EINSATZ', verletzt: 'VERLETZT', haft: 'U-HAFT' };
const PLAYER_COLOR = '#facc15';
const NEUTRAL_COLOR = '#64748b';

export class UIController {
  constructor(engine, world) {
    this.engine = engine;
    this.world = world;
    this.activeTab = 'street';
    this.labelEls = new Map();
    this.kiezEls = new Map();
    this.panelHover = false;
    this.pendingPanel = false;
    this._hudT = 0;

    this._cacheDom();
    this._bindStaticControls();
    this._initFloatingLabels();
    this._fillStartSelect();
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
    this.elTicker = $('ticker-text');
    this.elStreetBanner = $('street-banner');
    this.elMinimap = $('minimap-canvas');
    this.minimapCtx = this.elMinimap ? this.elMinimap.getContext('2d') : null;
    this.btnModeGta = $('btn-mode-gta');
    this.btnModeSim = $('btn-mode-simcity');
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
    this.elMissionHud = $('mission-hud');
    this.mh = {
      cat: $('mh-cat'), title: $('mh-title'), step: $('mh-step'), text: $('mh-text'),
      dist: $('mh-dist'), time: $('mh-time'), prog: $('mh-prog')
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
      btnSound.textContent = on ? 'SFX' : 'MUTE';
      btnSound.classList.toggle('active', on);
    });
    btnSound.classList.add('active');

    document.getElementById('btn-save').addEventListener('click', () => {
      sfx.click();
      if (this.engine.save()) this.toast('Spielstand gespeichert!', 'success');
    });

    const btnRotL = document.getElementById('btn-rot-left');
    const btnRotR = document.getElementById('btn-rot-right');
    if (btnRotL) btnRotL.addEventListener('click', () => { sfx.click(); this.world.rotateCamera(-1); });
    if (btnRotR) btnRotR.addEventListener('click', () => { sfx.click(); this.world.rotateCamera(1); });

    if (this.btnModeGta) this.btnModeGta.addEventListener('click', () => { sfx.click(); this.setViewMode('gta'); });
    if (this.btnModeSim) this.btnModeSim.addEventListener('click', () => { sfx.click(); this.setViewMode('simcity'); });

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

    const btnLoad = document.getElementById('btn-load-save');
    if (this.engine.hasSave()) btnLoad.classList.remove('hidden');

    document.getElementById('btn-start-new').addEventListener('click', () => {
      sfx.levelUp();
      const orgName = document.getElementById('input-org-name').value;
      const bossName = document.getElementById('input-boss-name').value;
      const startKiez = document.getElementById('input-start-district').value;
      this.engine.startNewGame(orgName, bossName, startKiez);
      this._afterLoad();
      this.toast(`${this.engine.state.bossName} ist allein auf der Straße. Hol dir deinen ersten Job!`, 'success');
    });

    btnLoad.addEventListener('click', () => {
      sfx.click();
      if (this.engine.load()) {
        this._afterLoad();
        this.toast('Spielstand geladen!', 'success');
      } else {
        this.toast('Alter Spielstand ist mit dem neuen Spielsystem nicht kompatibel.', 'error');
      }
    });
  }

  _afterLoad() {
    const s = this.engine.state;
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
    this.elStartModal.classList.add('hidden');
    this.setViewMode('gta', true);
    this.renderAll();
  }

  setTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    this.elTabContent.scrollTop = 0;
    this.renderRightPanel(true);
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
    if (this.btnModeGta) this.btnModeGta.classList.toggle('active', mode === 'gta');
    if (this.btnModeSim) this.btnModeSim.classList.toggle('active', mode === 'simcity');
    if (!silent) this.toast(mode === 'gta' ? 'Straße: WASD laufen, F Fahrzeug, LEERTASTE Angriff' : 'Stadtübersicht: Kieze anklicken, Reviere verwalten', 'info');
  }

  selectKiez(id, openTab = false) {
    sfx.click();
    this.engine.selectKiez(id);
    this.world.setSelectedDistrict(this.engine.state.selectedDistrictId, false);
    if (openTab) this.setTab('turf');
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
        this.renderAll();
      });
      this.elEventChoices.appendChild(btn);
    });
    this.elEventModal.classList.remove('hidden');
  }

  showVictory() {
    sfx.levelUp();
    const s = this.engine.state;
    this.elEventTitle.textContent = 'DIE UNTERWELT GEHÖRT DIR';
    this.elEventTag.textContent = 'SIEG';
    this.elEventDesc.textContent = `${s.orgName} kontrolliert ${this.engine.ownedKieze().length} Kieze, die Senatsverwaltung steht auf der Gehaltsliste. In Berlin passiert nichts mehr ohne die Zustimmung von ${s.bossName}. Du kannst weiterspielen und die letzten Rivalen zerschlagen.`;
    this.elEventChoices.innerHTML = '';
    const btn = document.createElement('button');
    btn.className = 'px-btn primary';
    btn.textContent = 'WEITERSPIELEN';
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

  _handleAction(act, d) {
    const e = this.engine;
    const s = e.state;
    switch (act) {
      case 'job': {
        const res = e.startJob(d.id);
        if (!res.ok) { this._result(res); return; }
        const job = res.job;
        const ctx = { escorts: e.escortsFor(job) };
        const p = this.world.player.pos;
        const k = e.nearestKiezOf(p.x, p.z, (x) => x.owner && x.owner !== 'player');
        if (k) {
          ctx.rivalColor = e.rival(k.owner)?.color;
          if (job.steps.some((st) => st.toKiez === 'rival')) ctx.rivalKiez = e.kiezPos(k.id);
        }
        if (this.world.mode !== 'gta') this.setViewMode('gta', true);
        this.world.missions.start(job, ctx);
        sfx.alert();
        this.toast(`JOB: ${job.name}${ctx.escorts.length ? ` – ${ctx.escorts.length} Leute begleiten dich` : ''}`, 'info');
        this.renderAll();
        return;
      }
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
        if (!m) { this._result({ ok: false, msg: 'Niemand frei.' }); return; }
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
        if (this.world.missions.active) { this._result({ ok: false, msg: 'Nicht während eines Jobs.' }); return; }
        if (s.wanted > 0) { this._result({ ok: false, msg: 'Kein Taxi hält, solange die Polizei dich sucht.' }); return; }
        if (s.dirtyCash < 40) { this._result({ ok: false, msg: 'Kein Geld fürs Taxi.' }); return; }
        s.dirtyCash -= 40;
        const p = e.kiezPos(s.selectedKiezId);
        this.world.player.teleport(p.x, p.z);
        this.world.pendingSnap = true;
        this.world.camTarget.set(p.x, 0, p.z);
        this.setViewMode('gta', true);
        this._result({ ok: true, msg: `Taxi nach ${KDEF.get(s.selectedKiezId).name}.` }, 'click');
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
    this.renderDistrictSidebar();
    this.renderRightPanel(true);
  }

  renderTopHud() {
    const e = this.engine;
    const s = e.state;
    const tier = e.tier();
    this.elOrgName.textContent = s.orgName;
    this.elOrgTier.textContent = `Stufe ${tier.id}: ${tier.name}`;
    this.elDirty.textContent = fmtEur(s.dirtyCash);
    this.elClean.textContent = fmtEur(s.cleanCash);
    this.elRespect.textContent = Math.round(s.respect).toLocaleString('de-DE');
    this.elCrew.textContent = `${s.crew.length} / ${e.maxCrew()}`;
    this.elTurf.textContent = `${e.ownedKieze().length} / ${s.kieze.length}`;
    const heat = Math.round(s.heat);
    this.elHeat.textContent = `LKA-AKTE ${heat}%`;
    this.elHeatBar.style.width = `${heat}%`;
    const stars = e.getWantedStars();
    this.elWantedStars.textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
    this.elClock.textContent = `TAG ${s.day} · ${String(s.hour).padStart(2, '0')}:00`;
  }

  // Pro Frame: Sterne, Gesundheit, Missions-HUD (günstig, nur Textänderungen)
  updateFrameHud(dt) {
    this._hudT -= dt;
    if (this._hudT > 0) return;
    this._hudT = 0.1;
    const e = this.engine;
    const stars = e.getWantedStars();
    const st = '★'.repeat(stars) + '☆'.repeat(5 - stars);
    if (this.elWantedStars.textContent !== st) this.elWantedStars.textContent = st;
    const hp = Math.round(this.world.missions.health);
    this.elHealth.style.width = `${hp}%`;
    this.elHealth.classList.toggle('low', hp < 35);

    const hud = this.world.missions.getHud();
    this.elMissionHud.classList.toggle('hidden', !hud);
    if (hud) {
      const cat = JOB_CATEGORIES[hud.cat];
      this.mh.cat.textContent = cat.name;
      this.mh.cat.style.color = cat.color;
      this.mh.title.textContent = hud.title;
      this.mh.step.textContent = `${hud.step}/${hud.steps}`;
      this.mh.text.textContent = hud.text;
      this.mh.dist.textContent = hud.dist !== null ? `Ziel: ${hud.dist} m` : '';
      this.mh.time.textContent = hud.timeLeft !== null ? `Zeit: ${hud.timeLeft} s` : (stars > 0 ? `Fahndung ${'★'.repeat(stars)}` : '');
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
        this.world.setSelectedDistrict(d.id, this.world.mode === 'simcity');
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
        <div class="d-metric">Straßengeld: <strong>${Math.round(sel.dirtyYield * 100)}%</strong></div>
        <div class="d-metric">Polizeidruck: <strong>${Math.round(sel.policeIntensity * 100)}%</strong></div>
      </div>
      <div class="section-title">KIEZE</div>
      <div class="kiez-chips">${kz.map((k) => `<span class="kiez-chip ${k.id === s.selectedKiezId ? 'sel' : ''}" data-kiez="${k.id}"><i style="background:${this._ownerColor(k)}"></i>${KDEF.get(k.id).name}</span>`).join('')}</div>`;
  }

  _ownerColor(k) {
    if (k.owner === 'player') return PLAYER_COLOR;
    if (!k.owner) return NEUTRAL_COLOR;
    return this.engine.rival(k.owner)?.color || '#ef4444';
  }

  _ownerName(k) {
    if (k.owner === 'player') return this.engine.state.orgName;
    if (!k.owner) return 'Unorganisiert';
    return this.engine.rival(k.owner)?.name || k.owner;
  }

  // force=false: periodischer Aufbau, wird verschoben, solange die Maus im Panel ist
  renderRightPanel(force = false) {
    if (!force && this.panelHover) { this.pendingPanel = true; return; }
    const scroll = this.elTabContent.scrollTop;
    const t = this.activeTab;
    let html = '';
    if (t === 'street') html = this._streetTab();
    else if (t === 'crew') html = this._crewTab();
    else if (t === 'turf') html = this._turfTab();
    else if (t === 'fronts') html = this._frontsTab();
    else if (t === 'officials') html = this._officialsTab();
    else if (t === 'rivals') html = this._rivalsTab();
    else if (t === 'log') html = this._logTab();
    else html = this._helpTab();
    this.elTabContent.innerHTML = html;
    this.elTabContent.scrollTop = scroll;
  }

  _card({ title, tag, tagClass = '', desc = '', body = '', actions = '', cls = '', titleColor }) {
    return `<div class="card ${cls}">
      <div class="card-head"><span class="card-title" ${titleColor ? `style="color:${titleColor}"` : ''}>${title}</span>${tag ? `<span class="card-tag ${tagClass}">${tag}</span>` : ''}</div>
      ${desc ? `<div class="card-desc">${desc}</div>` : ''}${body}
      ${actions ? `<div class="card-actions">${actions}</div>` : ''}
    </div>`;
  }

  _tierCard() {
    const e = this.engine;
    const next = e.nextTier();
    if (!next) {
      const s = e.state;
      const vk = e.ownedKieze().length;
      return this._card({
        title: 'ZIEL: DIE STADT REGIEREN', tag: s.victory ? 'ERREICHT' : 'ENDSPIEL', tagClass: s.victory ? 'green' : 'gold', cls: 'highlight',
        body: `<div class="checklist">
          <span class="${vk >= VICTORY.kieze ? 'ok' : 'no'}">${vk >= VICTORY.kieze ? '✔' : '○'} ${VICTORY.kieze} Kieze (${vk})</span>
          <span class="${s.officials.senat ? 'ok' : 'no'}">${s.officials.senat ? '✔' : '○'} Staatssekretär für Inneres auf der Gehaltsliste</span></div>`
      });
    }
    const list = e.tierChecklist(next);
    const ready = list.every((c) => c.ok);
    return this._card({
      title: `AUFSTIEG: ${next.name.toUpperCase()}`, tag: ready ? 'BEREIT' : `STUFE ${next.id}`, tagClass: ready ? 'green' : 'gold', cls: ready ? 'highlight' : '',
      desc: next.description,
      body: `<div class="checklist">${list.map((c) => `<span class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✔' : '○'} ${c.label} <span style="opacity:.7">(${c.have})</span></span>`).join('')}</div>`,
      actions: `<button class="px-btn ${ready ? 'primary' : ''}" data-act="upgrade" ${ready ? '' : 'disabled'}>AUFSTEIGEN</button>`
    });
  }

  _streetTab() {
    const e = this.engine;
    const s = e.state;
    let html = '';
    const hud = this.world.missions.getHud();
    if (e.isJailed()) {
      const d = Math.floor(s.jailUntil / 24) + 1;
      const h = s.jailUntil % 24;
      html += this._card({ title: 'IN U-HAFT', tag: 'JVA MOABIT', tagClass: 'red', cls: 'highlight', desc: `Du kommst an Tag ${d} um ${String(h).padStart(2, '0')}:00 frei. Deine Leute, Rackets und Firmen laufen weiter.` });
    }
    if (hud) {
      html += this._card({
        title: hud.title, tag: 'LÄUFT', tagClass: 'gold', cls: 'highlight', desc: hud.text,
        actions: '<button class="px-btn danger" data-act="cancel-job">ABBRECHEN (X)</button>'
      });
    }
    html += this._tierCard();

    const daily = e.getDailySummary();
    html += this._card({
      title: 'TAGESBILANZ',
      body: `<div class="card-stats">
        <span class="pill dirty">Rackets +${fmtEur(daily.racket)}</span>
        <span class="pill clean">Firmen +${fmtEur(daily.clean)}</span>
        <span class="pill gold">Wäsche bis ${fmtEur(daily.launderCap)}</span>
        <span class="pill">Löhne −${fmtEur(daily.crewWages)}</span>
        ${daily.officialWages ? `<span class="pill">Beamte −${fmtEur(daily.officialWages)}</span>` : ''}
        <span class="pill heat">Akte ${daily.heatDelta >= 0 ? '+' : ''}${daily.heatDelta.toFixed(1)}/Tag</span>
      </div>`
    });

    const p = this.world.player.pos;
    const here = e.kiezAt(p.x, p.z);
    const wf = here ? wealthFactor(KDEF.get(here).wealth) : 1;
    html += `<div class="card-desc" style="padding:0 2px">Jobs starten an deiner Position in der Stadt${here ? ` (nächster Kiez: <b>${KDEF.get(here).name}</b>)` : ''}. Reiche Kieze zahlen mehr; Einfluss gibt es dort, wo du den Job abschließt.</div>`;

    Object.entries(JOB_CATEGORIES).forEach(([cat, info]) => {
      html += `<div class="section-title" style="color:${info.color}">${info.name}</div>`;
      STREET_JOBS.filter((j) => j.cat === cat).forEach((j) => {
        const locked = s.tier < j.minTier;
        const cd = e.jobCooldownLeft(j.id);
        const busy = !!hud || e.isJailed();
        const dirty = Math.round(j.reward.dirty * wf * (1 + (s.tier - 1) * 0.08));
        const maxStars = Math.max(...j.steps.map((st) => st.wantedOnStart || 0));
        html += this._card({
          title: j.name, tag: `STUFE ${j.minTier}`, tagClass: locked ? 'red' : '', cls: locked ? 'locked' : '',
          desc: j.desc,
          body: `<div class="card-stats">
            <span class="pill dirty">~${fmtEur(dirty)}</span>
            <span class="pill gold">+${j.reward.respect} Respekt</span>
            ${j.reward.inf ? `<span class="pill clean">+${j.reward.inf}% Einfluss</span>` : ''}
            ${maxStars ? `<span class="pill heat">${'★'.repeat(maxStars)} Fahndung</span>` : ''}
            ${j.timeLimit ? `<span class="pill">${j.timeLimit} s Zeit</span>` : ''}
          </div>`,
          actions: `<button class="px-btn primary" data-act="job" data-id="${j.id}" ${locked || cd > 0 || busy ? 'disabled' : ''}>${locked ? `AB STUFE ${j.minTier}` : (e.isJailed() ? 'IN U-HAFT' : (cd > 0 ? `WARTEN (${cd} s)` : 'JOB ANNEHMEN'))}</button>`
        });
      });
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
      title: `CREW ${s.crew.length} / ${e.maxCrew()}`, tag: `LÖHNE ${fmtEur(daily.crewWages)}/TAG`, tagClass: 'gold',
      desc: s.tier === 1
        ? 'Allein bist du ein Niemand. Hol dir zwei Leute, um als Clique aufzusteigen. Löhne werden jeden Tag um Mitternacht fällig – wer nicht bezahlt wird, verliert die Loyalität.'
        : `Freie Leute begleiten dich auf Gewalt-Jobs, erledigen Aufträge oder bewachen Reviere. Gewählter Kiez: <b>${kd.name}</b>.`
    });

    if (s.ops.length) {
      html += '<div class="section-title">LAUFENDE AUFTRÄGE</div>';
      s.ops.forEach((run) => {
        const op = CREW_OPS.find((o) => o.id === run.opId);
        const names = run.members.map((u) => e.member(u)?.name.split(' ')[0]).filter(Boolean).join(', ');
        html += this._card({ cls: 'compact', title: op.name, tag: `NOCH ${Math.max(0, run.endsAt - e.now)} H`, tagClass: 'gold', desc: `${KDEF.get(run.kiezId)?.name || ''} · ${names} · ${Math.round(run.chance * 100)} %` });
      });
    }

    html += '<div class="section-title">DEINE LEUTE</div>';
    s.crew.forEach((m) => {
      const role = m.role === 'boss' ? 'Boss' : ROLE.get(m.role)?.name;
      let actions = '';
      if (m.uid !== 'boss') {
        if (m.status === 'haft') actions += `<button class="px-btn xs" data-act="bail" data-uid="${m.uid}">KAUTION ${fmtEur(e.bailCost())}</button>`;
        if (m.status === 'frei' && k.owner === 'player') actions += `<button class="px-btn xs" data-act="guard" data-uid="${m.uid}">WACHE IN ${kd.name.toUpperCase()}</button>`;
        if (m.status === 'wache') actions += `<button class="px-btn xs" data-act="unguard" data-uid="${m.uid}">ABZIEHEN</button>`;
        if (m.status !== 'einsatz') actions += `<button class="px-btn xs danger" data-act="fire" data-uid="${m.uid}">RAUS</button>`;
      }
      const status = m.uid === 'boss' && e.isJailed() ? 'haft' : m.status;
      const where = m.status === 'wache' && m.kiezId ? ` · ${KDEF.get(m.kiezId).name}` : '';
      html += `<div class="card compact">
        <div class="member-row"><span class="card-title">${m.name}</span><span class="status ${status}">${STATUS_TXT[status]}${where}</span></div>
        <div class="member-stats">${role} · Lvl ${m.lvl} · Kampf ${m.kampf} · Geschick ${m.geschick} · Loyalität ${Math.round(m.loyal)}%${m.wage ? ` · ${fmtEur(m.wage)}/Tag` : ''}</div>
        ${actions ? `<div class="card-actions">${actions}</div>` : ''}
      </div>`;
    });

    html += '<div class="section-title">AUFTRÄGE FÜR DIE CREW</div>';
    CREW_OPS.forEach((op) => {
      const locked = s.tier < op.minTier;
      const team = e.autoTeam(op.id);
      const enough = team.length >= op.members;
      const chance = enough ? e.opChance(op.id, team) : 0;
      const needRival = op.targetRival && (!k.owner || k.owner === 'player');
      html += this._card({
        title: op.name, tag: `STUFE ${op.minTier}`, tagClass: locked ? 'red' : '', cls: locked ? 'locked' : '',
        desc: op.desc,
        body: `<div class="card-stats">
          <span class="pill">${op.members} Leute · ${op.hours} h</span>
          ${op.reward.dirty ? `<span class="pill dirty">+${fmtEur(op.reward.dirty)}</span>` : ''}
          ${op.reward.inf ? `<span class="pill clean">+${op.reward.inf}% Einfluss</span>` : ''}
          ${op.reward.kompromat ? '<span class="pill gold">+1 Kompromat</span>' : ''}
          ${enough ? `<span class="pill ${chance > 0.6 ? 'clean' : 'heat'}">${Math.round(chance * 100)} % Chance</span>` : ''}
        </div>`,
        actions: `<button class="px-btn primary" data-act="op" data-id="${op.id}" ${locked || !enough || needRival ? 'disabled' : ''}>${locked ? `AB STUFE ${op.minTier}` : (!enough ? `${op.members} FREIE LEUTE NÖTIG` : (needRival ? 'RIVALEN-KIEZ WÄHLEN' : `STARTEN IN ${kd.name.toUpperCase()}`))}</button>`
      });
    });

    html += '<div class="section-title">NEUE LEUTE</div>';
    const full = s.crew.length >= e.maxCrew();
    s.recruits.forEach((r) => {
      const role = ROLE.get(r.role);
      html += this._card({
        cls: 'compact', title: r.name, tag: role.name.toUpperCase(),
        desc: `${role.desc}<br>Kampf ${r.kampf} · Geschick ${r.geschick} · Loyalität ${r.loyal}% · Lohn ${fmtEur(r.wage)}/Tag`,
        actions: `<button class="px-btn primary" data-act="hire" data-uid="${r.uid}" ${full || s.dirtyCash < r.cost ? 'disabled' : ''}>${full ? 'CREW VOLL' : `ANWERBEN ${fmtEur(r.cost)}`}</button>`
      });
    });
    html += '<div class="card-actions"><button class="px-btn" data-act="recruits">IM KIEZ UMHÖREN (300 €)</button></div>';
    return html;
  }

  _turfTab() {
    const e = this.engine;
    const s = e.state;
    const k = e.getSelectedKiez();
    const kd = KDEF.get(k.id);
    const dist = s.districts.find((d) => d.id === kd.districtId);
    const stars = '★'.repeat(kd.wealth) + '☆'.repeat(3 - kd.wealth);
    let body = `<div class="card-stats"><span class="pill">${dist.name}</span><span class="pill gold">Wohlstand ${stars}</span><span class="pill" style="color:${this._ownerColor(k)}">${this._ownerName(k)}</span></div>`;
    let actions = '<button class="px-btn" data-act="taxi">TAXI HIERHER (40 €)</button>';
    let desc = '';

    if (!k.owner) {
      const cost = e.claimCost(k);
      desc = 'Unorganisierter Kiez. Erledige hier Jobs oder schick deine Crew zum „Präsenz zeigen“, bis dein Einfluss 100 % erreicht. Dann kannst du ihn übernehmen.';
      body += `<div class="card-desc">Dein Einfluss: ${Math.round(k.inf)} %</div><div class="bar"><div style="width:${k.inf}%;background:${PLAYER_COLOR}"></div></div>`;
      actions = `<button class="px-btn primary" data-act="claim" ${k.inf >= 100 && s.tier >= 2 ? '' : 'disabled'}>${s.tier < 2 ? 'AB CLIQUE (STUFE 2)' : `ÜBERNEHMEN (${fmtEur(cost)})`}</button>` + actions;
    } else if (k.owner !== 'player') {
      const r = e.rival(k.owner);
      const pv = e.attackPreview(k.id);
      desc = `Revier von ${r?.name}. Schwäche die Verteidigung mit Gewalt-Jobs (Fremde Dealer vertreiben, Straßenschlacht) oder dem Auftrag „Rivalen-Lager überfallen“. Fällt sie auf 0, gehört der Kiez dir – oder du greifst direkt mit der Crew an.`;
      body += `<div class="card-stats"><span class="pill heat">Verteidigung ${pv.def}</span><span class="pill">Deine freie Kampfkraft ${pv.power} (${pv.team.length} Leute)</span>${pv.team.length >= 3 ? `<span class="pill ${pv.chance > 0.55 ? 'clean' : 'heat'}">${Math.round(pv.chance * 100)} % Chance</span>` : ''}</div>`;
      const truce = r && r.relation >= 25 && !r.war;
      actions = `<button class="px-btn danger" data-act="attack" ${s.tier >= 3 && pv.team.length >= 3 && !truce ? '' : 'disabled'}>${s.tier < 3 ? 'AB STRASSENBANDE' : (truce ? 'WAFFENSTILLSTAND' : 'ANGREIFEN')}</button>` + actions;
    } else {
      const inc = e.racketIncome(k);
      const slots = RACKET_SLOTS[kd.wealth];
      desc = 'Dein Revier. Rackets bringen jeden Tag Schwarzgeld, Wachen schützen vor Angriffen der Rivalen. Dealer und Läufer als Wache steigern die Einnahmen.';
      body += `<div class="card-stats"><span class="pill heat">Verteidigung ${e.kiezDefense(k)}</span><span class="pill dirty">+${fmtEur(inc)}/Tag</span><span class="pill">Rackets ${k.rackets.length}/${slots}</span><span class="pill">Wachen ${k.guards.length}</span></div>`;
      if (k.guards.length) body += `<div class="card-desc">Wachen: ${k.guards.map((u) => e.member(u)?.name).filter(Boolean).join(', ')}</div>`;
      actions = `<button class="px-btn primary" data-act="best-guard" ${e.freeMembers().length ? '' : 'disabled'}>BESTE FREIE WACHE</button>` + actions;
    }
    let html = this._card({ title: kd.name.toUpperCase(), tag: k.owner === 'player' ? 'DEIN REVIER' : (k.owner ? 'FEINDLICH' : 'NEUTRAL'), tagClass: k.owner === 'player' ? 'green' : (k.owner ? 'red' : ''), cls: 'highlight', desc, body, actions });

    if (k.owner === 'player') {
      html += '<div class="section-title">RACKETS</div>';
      const slots = RACKET_SLOTS[kd.wealth];
      RACKETS.forEach((r) => {
        const has = k.rackets.includes(r.id);
        const locked = s.tier < r.minTier;
        const needs = r.needsOfficial && !s.officials[r.needsOfficial];
        const perDay = Math.round(r.perDay * wealthFactor(kd.wealth) * dist.dirtyYield);
        html += this._card({
          cls: `compact ${locked ? 'locked' : ''}`, title: r.name, tag: has ? 'LÄUFT' : `STUFE ${r.minTier}`, tagClass: has ? 'green' : (locked ? 'red' : ''),
          desc: `${r.desc}${needs ? ` <b>Braucht: ${OFFICIALS.find((o) => o.id === r.needsOfficial).name}.</b>` : ''}`,
          body: `<div class="card-stats"><span class="pill dirty">~+${fmtEur(perDay)}/Tag</span><span class="pill heat">Akte +${r.heat}/Tag</span></div>`,
          actions: has ? '' : `<button class="px-btn primary" data-act="racket" data-id="${r.id}" ${locked || needs || k.rackets.length >= slots || s.dirtyCash < r.cost ? 'disabled' : ''}>AUFZIEHEN ${fmtEur(r.cost)}</button>`
        });
      });
    }

    const mine = e.ownedKieze();
    html += `<div class="section-title">DEINE REVIERE (${mine.length})</div>`;
    if (!mine.length) html += '<div class="card-desc">Noch keine. Als Clique kannst du unorganisierte Kieze übernehmen, sobald dein Einfluss dort 100 % erreicht.</div>';
    html += `<div class="kiez-chips">${mine.map((x) => `<span class="kiez-chip ${x.id === k.id ? 'sel' : ''}" data-act="select-kiez" data-kiez="${x.id}"><i style="background:${PLAYER_COLOR}"></i>${KDEF.get(x.id).name} · ${fmtEur(e.racketIncome(x))}</span>`).join('')}</div>`;
    html += '<div class="section-title">ALLE KIEZE</div>';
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
      title: 'TARNFIRMEN & GELDWÄSCHE', tag: kd.name.toUpperCase(), tagClass: 'gold',
      desc: `Tarnfirmen waschen jeden Tag Schwarzgeld zu sauberem Geld (85 %) und bringen eigene Einnahmen. Sauberes Geld brauchst du für große Firmen, Anwälte und Kautionen. ${canHere ? '' : '<b>Im gewählten Kiez brauchst du 40 % Einfluss oder das Revier.</b>'}`,
      body: `<div class="card-stats"><span class="pill gold">Waschkapazität ${fmtEur(daily.launderCap)}/Tag</span><span class="pill clean">Einnahmen ${fmtEur(daily.clean)}/Tag</span></div>`
    });
    FRONTS.forEach((f) => {
      const locked = s.tier < f.minTier;
      const cost = e.frontCost(f);
      const afford = s.dirtyCash >= cost.dirty && s.cleanCash >= cost.clean;
      html += this._card({
        cls: locked ? 'locked' : '', title: f.name, titleColor: f.neonColor, tag: `STUFE ${f.minTier}`, tagClass: locked ? 'red' : '',
        desc: f.desc,
        body: `<div class="card-stats"><span class="pill gold">wäscht ${fmtEur(f.launderPerDay)}/Tag</span><span class="pill clean">+${fmtEur(f.cleanPerDay)}/Tag</span></div>`,
        actions: `<button class="px-btn primary" data-act="front" data-id="${f.id}" ${locked || !afford || !canHere ? 'disabled' : ''}>${locked ? `AB STUFE ${f.minTier}` : `ERÖFFNEN ${cost.dirty ? fmtEur(cost.dirty) : ''}${cost.dirty && cost.clean ? ' + ' : ''}${cost.clean ? `${fmtEur(cost.clean)} sauber` : ''}`}</button>`
      });
    });
    if (s.fronts.length) {
      html += `<div class="section-title">DEINE FIRMEN (${s.fronts.length})</div>`;
      html += `<div class="kiez-chips">${s.fronts.map((f) => `<span class="kiez-chip" data-act="select-kiez" data-kiez="${f.kiezId}"><i style="background:${f.neonColor}"></i>${f.name} · ${KDEF.get(f.kiezId)?.name || ''}</span>`).join('')}</div>`;
    }
    return html;
  }

  _officialsTab() {
    const e = this.engine;
    const s = e.state;
    let html = this._card({
      title: 'GEHALTSLISTE', tag: `KOMPROMAT: ${s.kompromat}`, tagClass: 'gold',
      desc: 'Wer bezahlt wird, schaut weg. Ein Antrittsgeld öffnet die Tür, danach fließt jede Woche Geld. Kompromat (Crew-Auftrag) halbiert das Antrittsgeld und erhöht die Chance – erpresste Beamte sind aber weniger loyal. Bleiben Zahlungen aus, packen sie aus.'
    });
    OFFICIALS.forEach((o) => {
      const on = s.officials[o.id];
      const locked = s.tier < o.minTier;
      const lowRes = s.respect < o.minRespect;
      const cd = (s.officialCooldown[o.id] || 0) > e.now;
      const chance = e.officialChance(o.id, false);
      const chanceK = e.officialChance(o.id, true);
      let actions;
      if (on) {
        actions = `<button class="px-btn danger" data-act="drop" data-id="${o.id}">ZAHLUNG EINSTELLEN</button>`;
      } else {
        const dis = locked || lowRes || cd;
        actions = `<button class="px-btn primary" data-act="bribe" data-id="${o.id}" ${dis || s.dirtyCash < o.cost ? 'disabled' : ''}>BESTECHEN ${fmtEur(o.cost)} (${Math.round(chance * 100)} %)</button>
          <button class="px-btn" data-act="blackmail" data-id="${o.id}" ${dis || s.kompromat < 1 || s.dirtyCash < o.cost / 2 ? 'disabled' : ''}>ERPRESSEN (${Math.round(chanceK * 100)} %)</button>`;
      }
      html += this._card({
        cls: locked ? 'locked' : (on ? 'highlight' : ''), title: o.name, tag: on ? `LOYAL ${Math.round(on.loyal)}%` : `STUFE ${o.minTier}`, tagClass: on ? 'green' : (locked ? 'red' : ''),
        desc: `<b>${o.person}</b> · ${o.rank}<br>${o.desc}`,
        body: `<div class="card-stats"><span class="pill dirty">${fmtEur(o.wage * (on?.wageMult || 1))}/Woche</span><span class="pill gold">ab ${o.minRespect} Respekt</span>${cd ? '<span class="pill heat">misstrauisch</span>' : ''}</div>`,
        actions
      });
    });
    return html;
  }

  _rivalsTab() {
    const e = this.engine;
    const s = e.state;
    let html = this._card({
      title: 'BERLINER UNTERWELT', tag: `${s.rivals.filter((r) => r.alive).length} AKTIV`, tagClass: 'gold',
      desc: 'Rivalen greifen deine Reviere an, wenn sie dich hassen oder ihr im Krieg seid, und breiten sich in unorganisierte Kieze aus. Ein Friedensrichter vermittelt Waffenstillstände; wer stark genug ist, kassiert Tribut. Gruppen ohne Revier und mit wenig Stärke zerfallen.'
    });
    s.rivals.forEach((r) => {
      const kz = s.kieze.filter((k) => k.owner === r.id);
      if (!r.alive) {
        html += this._card({ cls: 'compact locked', title: r.name, tag: 'ZERSCHLAGEN', tagClass: 'green' });
        return;
      }
      const rel = r.war ? 'KRIEG' : (r.relation >= 25 ? 'WAFFENSTILLSTAND' : (r.relation <= -25 ? 'FEINDLICH' : 'ANGESPANNT'));
      const relCls = r.war || r.relation <= -25 ? 'red' : (r.relation >= 25 ? 'green' : 'gold');
      html += this._card({
        title: r.name, titleColor: r.color, tag: rel, tagClass: relCls,
        desc: `<b>${r.type}</b> · ${r.leader}<br>${r.bio}`,
        body: `<div class="card-stats"><span class="pill heat">Stärke ${Math.round(r.strength)}</span><span class="pill">Beziehung ${Math.round(r.relation)}</span></div>
          <div class="kiez-chips">${kz.map((k) => `<span class="kiez-chip" data-act="select-kiez" data-kiez="${k.id}"><i style="background:${r.color}"></i>${KDEF.get(k.id).name} (${Math.round(k.defense)})</span>`).join('') || '<span class="card-desc">kein Revier</span>'}</div>`,
        actions: `<button class="px-btn success" data-act="truce" data-id="${r.id}" ${s.tier < 2 ? 'disabled' : ''}>FRIEDEN ${fmtEur(e.truceCost(r))}</button>
          <button class="px-btn" data-act="tribute" data-id="${r.id}" ${s.tier < 3 ? 'disabled' : ''}>TRIBUT</button>
          <button class="px-btn danger" data-act="war" data-id="${r.id}" ${s.tier < 3 || r.war ? 'disabled' : ''}>KRIEG</button>`
      });
    });
    return html;
  }

  _logTab() {
    const s = this.engine.state;
    let html = this._card({
      title: 'BILANZ',
      body: `<div class="card-stats">
        <span class="pill">Deals ${s.stats.deal || 0}</span><span class="pill">Überfälle ${s.stats.raub || 0}</span><span class="pill">Gewalt ${s.stats.gewalt || 0}</span>
        <span class="pill">Aufträge ${s.stats.ops}</span><span class="pill">Reviere erobert ${s.stats.kiezeTaken}</span><span class="pill">Festnahmen ${s.stats.arrests}</span></div>`
    });
    html += '<div class="section-title">AUFSTIEG</div>';
    TIERS.forEach((t) => {
      html += this._card({ cls: `compact ${t.id === s.tier ? 'highlight' : ''}`, title: `${t.id}. ${t.name}`, tag: t.id === s.tier ? 'JETZT' : (t.id < s.tier ? '✔' : ''), tagClass: 'green', desc: t.description });
    });
    html += '<div class="section-title">CHRONIK</div>';
    s.logs.slice(0, 30).forEach((l) => { html += `<div class="card compact"><div class="card-desc" style="color:#d6e2ff">${l}</div></div>`; });
    return html;
  }

  _helpTab() {
    return this._card({
      title: 'SO SPIELST DU',
      body: `<ul class="help-list">
        <li><b>Straße:</b> Jobs im Tab STRASSE annehmen. WASD laufen, SHIFT rennen, F Auto/Roller, LEERTASTE zuschlagen, X Job abbrechen. Folge dem Lichtstrahl und dem Punkt auf der Minimap.</li>
        <li><b>Fahndung:</b> Sterne holen Streifenwagen. Ohne Sichtkontakt (über 55 m) sinkt die Fahndung – im Auto entkommst du leichter. Stehen sie neben dir, wirst du verhaftet.</li>
        <li><b>LKA-Akte:</b> wächst mit Rackets, Firmen und Verbrechen. Ab 35 % drohen Razzien, ab 85 % ein Haftbefehl. Anwälte und Beamte drücken sie.</li>
        <li><b>Crew:</b> mit 3 Leuten wirst du zur Clique. Freie Leute begleiten dich auf Gewalt-Jobs, erledigen Aufträge und bewachen Reviere.</li>
        <li><b>Reviere:</b> Einfluss in einem neutralen Kiez auf 100 % bringen, dann übernehmen. Rivalen-Kieze schwächst du mit Gewalt oder greifst sie direkt an (ab Straßenbande).</li>
        <li><b>Geld:</b> Rackets bringen Schwarzgeld, Tarnfirmen waschen es. Löhne und Bestechungen werden täglich fällig.</li>
        <li><b>Gehaltsliste:</b> vom Streifenpolizisten bis zur Senatsverwaltung. Ziel: ${VICTORY.kieze} Kieze und der Staatssekretär für Inneres – dann regiert deine Familie die Unterwelt.</li>
        <li><b>Übersicht (TAB):</b> ganze Stadt, Kieze anklicken.</li>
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
    ctx.fillStyle = '#0f1f33';
    ctx.fillRect(0, 0, c.width, c.height);
    const drawFlat = (flat) => {
      ctx.beginPath();
      for (let i = 0; i < flat.length; i += 2) {
        const [mx, my] = toMap(flat[i], flat[i + 1]);
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      }
    };
    ctx.fillStyle = '#1e4f7a';
    OSM_OVERVIEW.water.forEach((rings) => { drawFlat(rings[0]); ctx.closePath(); ctx.fill(); });
    if (mode === 'gta') {
      const radius = (c.width / 2) / scale + 50;
      const roads = this.world.tiles.roadsNear(refX, refZ, radius);
      roads.sort((a, b) => b.c - a.c);
      roads.forEach((r) => {
        if (r.c >= 8) return;
        ctx.strokeStyle = r.c <= 2 ? '#c9a14a' : (r.c <= 4 ? '#8ea2bd' : '#4b6180');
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
      ctx.strokeStyle = '#8ea2bd';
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
    const scale = mode === 'gta' ? w / 450 : w / 46000;
    const refX = mode === 'gta' ? this.world.player.pos.x : 0;
    const refZ = mode === 'gta' ? this.world.player.pos.z : 0;

    const base = this._mmBaseInfo;
    const stale = !base || base.mode !== mode || base.version !== this.world.tiles.version ||
      Math.hypot(base.refX - refX, base.refZ - refZ) * scale > w * 0.35 ||
      (mode !== 'gta' && base.selected !== this.engine.state.selectedDistrictId);
    if (stale) {
      this._renderMinimapBase(w, h, refX, refZ, scale, mode);
      this._mmBaseInfo = { mode, version: this.world.tiles.version, refX, refZ, selected: this.engine.state.selectedDistrictId };
    }
    const info = this._mmBaseInfo;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this._mmBase, -w / 2 - (refX - info.refX) * scale, -h / 2 - (refZ - info.refZ) * scale);
    const toMap = (wx, wz) => [cx + (wx - refX) * scale, cy + (wz - refZ) * scale];

    if (mode !== 'gta') {
      this.engine.state.kieze.forEach((k) => {
        const p = this.engine.kiezPos(k.id);
        const [mx, my] = toMap(p.x, p.z);
        ctx.fillStyle = this._ownerColor(k);
        ctx.fillRect(mx - 2.5, my - 2.5, 5, 5);
      });
    }

    this.world.businessMeshes.forEach((b) => {
      const [mx, my] = toMap(b.x, b.z);
      ctx.fillStyle = '#38d9a9';
      ctx.fillRect(mx - 2, my - 2, 4, 4);
    });

    const flash = Math.floor(performance.now() / 200) % 2 === 0;
    this.world.traffic.policeCars.forEach((p) => {
      const [mx, my] = toMap(p.mesh.position.x, p.mesh.position.z);
      ctx.fillStyle = flash ? '#38bdf8' : '#ef4444';
      ctx.fillRect(mx - 3, my - 3, 6, 6);
    });

    // Job-Ziel (am Rand, wenn außerhalb) und Gegner
    const ms = this.world.missions;
    if (ms.active && mode === 'gta') {
      ms.enemies.forEach((en) => {
        if (en.hp <= 0) return;
        const [mx, my] = toMap(en.x, en.z);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(mx, my, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      const tg = ms.active.target;
      const st = ms.active.step;
      if (tg && (st.type === 'goto' || st.type === 'drive' || st.type === 'hold')) {
        let [mx, my] = toMap(tg.x, tg.z);
        const dx = mx - cx, dy = my - cy;
        const r = Math.hypot(dx, dy);
        const maxR = w / 2 - 8;
        if (r > maxR) { mx = cx + (dx / r) * maxR; my = cy + (dy / r) * maxR; }
        ctx.fillStyle = JOB_CATEGORIES[ms.active.job.cat].color;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    const [px, py] = toMap(this.world.player.pos.x, this.world.player.pos.z);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  updateFloatingLabels() {
    const kiezView = this.world.mode === 'simcity' && this.world.viewExtent < 26000;
    const projected = kiezView ? [] : this.world.getProjectedDistrictLabels();
    const visibleIds = new Set(projected.map((p) => p.id));
    this.labelEls.forEach((el, id) => { el.style.display = visibleIds.has(id) ? 'block' : 'none'; });
    const state = this.engine.state;
    projected.forEach((p) => {
      const el = this.labelEls.get(p.id);
      const d = state.districts.find((x) => x.id === p.id);
      if (!el || !d) return;
      el.style.left = `${Math.round(p.x)}px`;
      el.style.top = `${Math.round(p.y)}px`;
      el.classList.toggle('selected', d.id === state.selectedDistrictId);
      const span = el.querySelector('.lbl-ctrl');
      const txt = `${d.control}% KONTROLLE`;
      if (span.textContent !== txt) span.textContent = txt;
    });

    // Kiez-Marker nur in der Stadtübersicht, wenn nah genug herangezoomt
    const showKieze = this.world.mode === 'simcity' && this.world.viewExtent < 26000;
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
      el.classList.toggle('sel', k.id === state.selectedKiezId);
      const own = el.querySelector('.own');
      const txt = k.owner === 'player' ? 'DEIN REVIER' : (k.owner ? this._ownerName(k) : `EINFLUSS ${Math.round(k.inf)}%`);
      if (own.textContent !== txt) own.textContent = txt;
    });
  }
}
