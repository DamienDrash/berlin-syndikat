import { OSM_OVERVIEW } from '../data/berlinMapGeo.js';
import { TIERS, ACTIONS, BUSINESSES, CREW_ROLES } from '../data/gameCatalog.js';
import { sfx } from '../engine/sound.js';

function fmtEur(val) {
  return `${Math.round(val).toLocaleString('de-DE')} €`;
}

export class UIController {
  constructor(engine, world) {
    this.engine = engine;
    this.world = world;
    this.activeTab = 'actions';
    this.labelEls = new Map();

    this._cacheDom();
    this._bindStaticControls();
    this._initFloatingLabels();
  }

  _cacheDom() {
    this.elOrgName = document.getElementById('org-name-display');
    this.elOrgTier = document.getElementById('org-tier-display');
    this.elDirty = document.getElementById('stat-dirty');
    this.elClean = document.getElementById('stat-clean');
    this.elRespect = document.getElementById('stat-respect');
    this.elCrew = document.getElementById('stat-crew');
    this.elHeat = document.getElementById('stat-heat');
    this.elHeatBar = document.getElementById('heat-bar-fill');
    this.elWantedStars = document.getElementById('wanted-stars');
    this.elClock = document.getElementById('clock-display');
    this.elTicker = document.getElementById('ticker-text');
    this.elStreetBanner = document.getElementById('street-banner');
    this.elMinimap = document.getElementById('minimap-canvas');
    this.minimapCtx = this.elMinimap ? this.elMinimap.getContext('2d') : null;
    this.btnModeGta = document.getElementById('btn-mode-gta');
    this.btnModeSim = document.getElementById('btn-mode-simcity');

    this.elDistrictList = document.getElementById('district-list');
    this.elDistrictCard = document.getElementById('selected-district-card');
    this.elTabContent = document.getElementById('tab-content');
    this.elLabelsLayer = document.getElementById('district-labels');
    this.elToastContainer = document.getElementById('toast-container');

    this.elStartModal = document.getElementById('start-modal');
    this.elEventModal = document.getElementById('event-modal');
    this.elEventTitle = document.getElementById('event-title');
    this.elEventTag = document.getElementById('event-tag');
    this.elEventDesc = document.getElementById('event-desc');
    this.elEventChoices = document.getElementById('event-choices');
  }

  _bindStaticControls() {
    // Speed buttons
    document.querySelectorAll('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        const spd = Number(btn.dataset.speed);
        this.engine.speed = spd;
        document.querySelectorAll('[data-speed]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    // Sound toggle
    const btnSound = document.getElementById('btn-sound');
    btnSound.addEventListener('click', () => {
      const on = sfx.toggle();
      btnSound.textContent = on ? 'SFX' : 'MUTE';
      btnSound.classList.toggle('active', on);
    });
    btnSound.classList.add('active');

    // Save button
    document.getElementById('btn-save').addEventListener('click', () => {
      sfx.click();
      if (this.engine.save()) {
        this.toast('Spielstand gespeichert!', 'success');
      }
    });

    // SimCity 90° isometric rotation buttons
    const btnRotL = document.getElementById('btn-rot-left');
    const btnRotR = document.getElementById('btn-rot-right');
    if (btnRotL) btnRotL.addEventListener('click', () => { sfx.click(); this.world.rotateCamera(-1); });
    if (btnRotR) btnRotR.addEventListener('click', () => { sfx.click(); this.world.rotateCamera(1); });

    // GTA <-> SimCity Mode Toggle
    if (this.btnModeGta) {
      this.btnModeGta.addEventListener('click', () => {
        sfx.click();
        this.setViewMode('gta');
      });
    }
    if (this.btnModeSim) {
      this.btnModeSim.addEventListener('click', () => {
        sfx.click();
        this.setViewMode('simcity');
      });
    }

    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.activeTab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderRightPanel();
      });
    });

    // Start Modal
    const btnLoad = document.getElementById('btn-load-save');
    if (this.engine.hasSave()) {
      btnLoad.classList.remove('hidden');
    }

    document.getElementById('btn-start-new').addEventListener('click', () => {
      sfx.levelUp();
      const orgName = document.getElementById('input-org-name').value;
      const bossName = document.getElementById('input-boss-name').value;
      const startDistrict = document.getElementById('input-start-district').value;
      this.engine.startNewGame(orgName, bossName, startDistrict);
      this.world.setSelectedDistrict(startDistrict, true);
      this.world.syncBusinesses(this.engine.state.businesses);
      this.elStartModal.classList.add('hidden');
      this.renderAll();
      this.toast(`Organisation "${this.engine.state.orgName}" gegründet!`, 'success');
    });

    btnLoad.addEventListener('click', () => {
      sfx.click();
      if (this.engine.load()) {
        this.world.setSelectedDistrict(this.engine.state.selectedDistrictId, true);
        this.world.syncBusinesses(this.engine.state.businesses);
        this.elStartModal.classList.add('hidden');
        this.renderAll();
        this.toast('Spielstand geladen!', 'success');
      }
    });
  }

  _initFloatingLabels() {
    this.engine.state.districts.forEach((d) => {
      const el = document.createElement('div');
      el.className = 'map-label';
      el.innerHTML = `<span class="lbl-name">${d.name}</span><span class="lbl-ctrl">0%</span>`;
      this.elLabelsLayer.appendChild(el);
      this.labelEls.set(d.id, el);
    });
  }

  setViewMode(mode) {
    this.world.setMode(mode);
    if (this.btnModeGta) this.btnModeGta.classList.toggle('active', mode === 'gta');
    if (this.btnModeSim) this.btnModeSim.classList.toggle('active', mode === 'simcity');
    this.toast(mode === 'gta' ? 'GTA-Straßenmodus: WASD laufen, F Fahrzeug!' : 'SimCity-Modus: Alle 12 Bezirke verwalten!', 'info');
  }

  updateStreetBanner(loc) {
    if (!this.elStreetBanner || !loc) return;
    const dName = this.engine.state.districts.find((d) => d.id === loc.districtId)?.name || loc.districtId;
    this.elStreetBanner.textContent = `${loc.streetName} · ${dName}`;
  }

  // Straßen-/Bezirksebene der Minimap in ein Offscreen-Canvas zeichnen (nur bei Bedarf neu)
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
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
    };

    // Gewässer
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
      // Bezirksgrenzen und Hauptstraßen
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

    // GTA: ca. 450 m Umkreis um den Spieler; SimCity: ganz Berlin (~45 km)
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

    // Eigene Geschäfte
    this.world.businessMeshes.forEach((b) => {
      const [mx, my] = toMap(b.x, b.z);
      ctx.fillStyle = '#38d9a9';
      ctx.fillRect(mx - 3, my - 3, 6, 6);
    });

    // Polizei (blinkend)
    const flash = Math.floor(performance.now() / 200) % 2 === 0;
    this.world.traffic.policeCars.forEach((p) => {
      const [mx, my] = toMap(p.mesh.position.x, p.mesh.position.z);
      ctx.fillStyle = flash ? '#38bdf8' : '#ef4444';
      ctx.fillRect(mx - 3, my - 3, 6, 6);
    });

    // Spieler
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
    const projected = this.world.getProjectedDistrictLabels();
    const visibleIds = new Set(projected.map((p) => p.id));
    this.labelEls.forEach((el, id) => {
      el.style.display = visibleIds.has(id) ? 'block' : 'none';
    });
    const state = this.engine.state;
    projected.forEach((p) => {
      const el = this.labelEls.get(p.id);
      const d = state.districts.find((x) => x.id === p.id);
      if (!el || !d) return;
      el.style.left = `${Math.round(p.x)}px`;
      el.style.top = `${Math.round(p.y)}px`;
      el.classList.toggle('selected', d.id === state.selectedDistrictId);
      const ctrlSpan = el.querySelector('.lbl-ctrl');
      if (ctrlSpan) ctrlSpan.textContent = `${Math.round(d.control)}% KONTROLLE`;
    });
  }

  setTicker(text) {
    this.elTicker.textContent = text;
  }

  toast(msg, type = 'info') {
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = msg;
    this.elToastContainer.appendChild(div);
    setTimeout(() => div.remove(), 3400);
  }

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
      if (ch.canUse && !ch.canUse(this.engine.state)) {
        btn.disabled = true;
      }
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

  renderAll() {
    this.renderTopHud();
    this.renderDistrictSidebar();
    this.renderRightPanel();
  }

  renderTopHud() {
    const s = this.engine.state;
    const tier = this.engine.getCurrentTier();

    this.elOrgName.textContent = s.orgName;
    this.elOrgTier.textContent = `Stufe ${tier.id}: ${tier.name}`;
    this.elDirty.textContent = fmtEur(s.dirtyCash);
    this.elClean.textContent = fmtEur(s.cleanCash);
    this.elRespect.textContent = Math.round(s.respect).toLocaleString('de-DE');
    this.elCrew.textContent = `${s.crew.length} / ${tier.maxMembers}`;

    const heatPct = Math.round(s.heat);
    this.elHeat.textContent = `${heatPct}%`;
    this.elHeatBar.style.width = `${heatPct}%`;

    if (this.elWantedStars) {
      const stars = this.engine.getWantedStars();
      this.elWantedStars.textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
    }

    this.elClock.textContent = `TAG ${s.day} · ${String(s.hour).padStart(2, '0')}:00`;
  }

  renderDistrictSidebar() {
    const s = this.engine.state;
    this.elDistrictList.innerHTML = '';

    s.districts.forEach((d) => {
      const bizCount = s.businesses.filter((b) => b.districtId === d.id).length;
      const item = document.createElement('div');
      item.className = `district-item ${d.id === s.selectedDistrictId ? 'active' : ''}`;
      item.innerHTML = `
        <div class="d-top">
          <span><i class="d-dot" style="background:${d.color}"></i>${d.name}</span>
          <span>${Math.round(d.control)}%</span>
        </div>
        <div class="d-landmark">${d.landmark} · ${bizCount} Läden</div>
        <div class="d-bar-wrap"><div class="d-bar-fill" style="width:${Math.round(d.control)}%;background:${d.color}"></div></div>
      `;
      item.addEventListener('click', () => {
        sfx.click();
        this.engine.selectDistrict(d.id);
        this.world.setSelectedDistrict(d.id, true);
        this.renderAll();
      });
      this.elDistrictList.appendChild(item);
    });

    const sel = this.engine.getSelectedDistrict();
    const rival = s.rivals.find((r) => r.id === sel.rivalId);
    this.elDistrictCard.innerHTML = `
      <h4>${sel.name}</h4>
      <div>${sel.description}</div>
      <div class="d-metrics">
        <div class="d-metric">Cash-Faktor: <strong>${Math.round(sel.dirtyYield * 100)}%</strong></div>
        <div class="d-metric">Wäsche: <strong>${Math.round(sel.launderEfficiency * 100)}%</strong></div>
        <div class="d-metric">Miete/Kauf: <strong>${Math.round(sel.rentMultiplier * 100)}%</strong></div>
        <div class="d-metric">LKA-Druck: <strong>${Math.round(sel.policeIntensity * 100)}%</strong></div>
      </div>
      <div style="margin-top:6px;color:#ff9f1c;">Rivale: <strong>${rival ? rival.name : '–'}</strong></div>
    `;
  }

  renderRightPanel() {
    const tab = this.activeTab;
    if (tab === 'actions') this._renderActionsTab();
    else if (tab === 'businesses') this._renderBusinessesTab();
    else if (tab === 'crew') this._renderCrewTab();
    else if (tab === 'rivals') this._renderRivalsTab();
    else if (tab === 'dossier') this._renderDossierTab();
  }

  _renderActionsTab() {
    const s = this.engine.state;
    const sel = this.engine.getSelectedDistrict();
    const daily = this.engine.getDailySummary();
    const upg = this.engine.canUpgradeTier();

    let html = `
      <div class="card highlight">
        <div class="card-head">
          <span class="card-title">TAGES-BILANZ (BERLIN)</span>
          <span class="card-tag gold">KAMPFKRAFT ${this.engine.getTotalPower()}</span>
        </div>
        <div class="card-stats">
          <span class="pill dirty">Cash/Tag: +${fmtEur(daily.dirtyIn)}</span>
          <span class="pill clean">Sauber/Tag: +${fmtEur(daily.cleanIn - daily.upkeep)}</span>
          <span class="pill">Wäsche/Tag: ${fmtEur(daily.launderCap)}</span>
          <span class="pill heat">Hitze/Tag: ${daily.heatDelta >= 0 ? '+' : ''}${daily.heatDelta.toFixed(1)}%</span>
        </div>
      </div>
    `;

    // Tier upgrade banner
    if (upg.next) {
      html += `
        <div class="card ${upg.ok ? 'highlight' : ''}">
          <div class="card-head">
            <span class="card-title">AUFSTIEG: STUFE ${upg.next.id} – ${upg.next.name}</span>
            <span class="card-tag ${upg.ok ? 'green' : 'gold'}">${upg.ok ? 'BEREIT' : 'ZIEL'}</span>
          </div>
          <div class="card-desc">${upg.next.description}</div>
          <div class="card-desc" style="color:${upg.ok ? '#38d9a9' : '#f4c430'}">${upg.ok ? 'Alle Voraussetzungen erfüllt!' : upg.reason}</div>
          <div class="card-actions">
            <button id="btn-upgrade-tier" class="px-btn ${upg.ok ? 'primary' : ''}" ${upg.ok ? '' : 'disabled'}>
              ZU ${upg.next.name.toUpperCase()} AUFSTEIGEN
            </button>
          </div>
        </div>
      `;
    }

    html += `<div class="section-title">STRASSEN- & SYNDIKATS-AKTIONEN IN ${sel.name.toUpperCase()}</div>`;

    const now = performance.now() / 1000;
    ACTIONS.forEach((a) => {
      const locked = s.tier < a.minTier;
      const cdLeft = Math.max(0, Math.ceil((this.engine.actionCooldowns[a.id] || 0) - now));
      html += `
        <div class="card">
          <div class="card-head">
            <span class="card-title">${a.name}</span>
            <span class="card-tag ${locked ? 'red' : ''}">STUFE ${a.minTier}</span>
          </div>
          <div class="card-desc">${a.desc}</div>
          <div class="card-stats">
            ${a.dirtyGain ? `<span class="pill dirty">+${fmtEur(a.dirtyGain * sel.dirtyYield)} Cash</span>` : ''}
            ${a.cleanGain ? `<span class="pill clean">+${fmtEur(a.cleanGain)} Sauber</span>` : ''}
            ${a.respectGain ? `<span class="pill gold">+${a.respectGain} Respekt</span>` : ''}
            ${a.heatGain ? `<span class="pill heat">${a.heatGain > 0 ? '+' : ''}${a.heatGain}% Hitze</span>` : ''}
          </div>
          <div class="card-actions">
            <button class="px-btn ${a.heatGain < 0 ? 'success' : 'primary'}" data-action="${a.id}" ${locked || cdLeft > 0 ? 'disabled' : ''}>
              ${locked ? `AB STUFE ${a.minTier}` : (cdLeft > 0 ? `WARTE (${cdLeft}s)` : 'AUSFÜHREN')}
            </button>
          </div>
        </div>
      `;
    });

    this.elTabContent.innerHTML = html;

    const btnUpg = document.getElementById('btn-upgrade-tier');
    if (btnUpg) {
      btnUpg.addEventListener('click', () => {
        const res = this.engine.upgradeTier();
        if (res.ok) {
          sfx.levelUp();
          this.toast(res.msg, 'success');
        } else {
          sfx.error();
          this.toast(res.msg, 'error');
        }
        this.renderAll();
      });
    }

    this.elTabContent.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.engine.performAction(btn.dataset.action);
        if (res.ok) {
          sfx.cash();
          this.toast(res.msg, 'success');
        } else {
          sfx.error();
          this.toast(res.msg, 'error');
        }
        this.renderAll();
      });
    });
  }

  _renderBusinessesTab() {
    const s = this.engine.state;
    const sel = this.engine.getSelectedDistrict();
    const tier = this.engine.getCurrentTier();

    let html = `
      <div class="card">
        <div class="card-head">
          <span class="card-title">BETRIEBE & GELDWÄSCHE (${s.businesses.length}/${tier.maxBusinesses})</span>
          <span class="card-tag gold">${sel.name.toUpperCase()}</span>
        </div>
        <div class="card-desc">
          Neue Betriebe erscheinen live als 48-Bit 3D-Gebäude in <strong>${sel.name}</strong> und waschen täglich dein Schwarzgeld in sauberes Bankguthaben.
        </div>
      </div>
    `;

    BUSINESSES.forEach((b) => {
      const locked = s.tier < b.minTier;
      const costClean = Math.round(b.costClean * sel.rentMultiplier);
      const costDirty = Math.round(b.costDirty * sel.rentMultiplier);
      const canAfford = s.cleanCash >= costClean && s.dirtyCash >= costDirty && s.businesses.length < tier.maxBusinesses;

      html += `
        <div class="card">
          <div class="card-head">
            <span class="card-title" style="color:${b.neonColor}">${b.name}</span>
            <span class="card-tag ${locked ? 'red' : ''}">STUFE ${b.minTier}</span>
          </div>
          <div class="card-desc">${b.desc}</div>
          <div class="card-stats">
            <span class="pill clean">Sauber: +${fmtEur(b.cleanPerDay)}/T</span>
            <span class="pill dirty">Cash: +${fmtEur(b.dirtyPerDay)}/T</span>
            <span class="pill gold">Wäsche: ${fmtEur(b.launderPerDay)}/T</span>
            <span class="pill heat">Hitze: +${b.heatPerDay}/T</span>
          </div>
          <div class="card-actions">
            <button class="px-btn primary" data-buy-biz="${b.id}" ${locked || !canAfford ? 'disabled' : ''}>
              ${locked ? `AB STUFE ${b.minTier}` : `ERÖFFNEN (${fmtEur(costClean)}${costDirty ? ` + ${fmtEur(costDirty)}` : ''})`}
            </button>
            <button class="px-btn" data-place-biz="${b.id}" ${locked || !canAfford ? 'disabled' : ''} title="Klicke danach direkt auf die Karte!">
              AUF KARTE
            </button>
          </div>
        </div>
      `;
    });

    if (s.businesses.length > 0) {
      html += `<div class="section-title">DEINE BERLINER BETRIEBE (${s.businesses.length})</div>`;
      s.businesses.forEach((owned) => {
        const dName = s.districts.find((d) => d.id === owned.districtId)?.name || owned.districtId;
        html += `
          <div class="card">
            <div class="card-head">
              <span class="card-title">${owned.name}</span>
              <span class="card-tag green">${dName}</span>
            </div>
            <div class="card-stats">
              <span class="pill clean">+${fmtEur(owned.cleanPerDay)}/T</span>
              <span class="pill gold">Wäscht ${fmtEur(owned.launderPerDay)}/T</span>
            </div>
          </div>
        `;
      });
    }

    this.elTabContent.innerHTML = html;
    this.elTabContent.querySelectorAll('[data-buy-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.engine.buyBusiness(btn.dataset.buyBiz);
        if (res.ok) {
          sfx.build();
          this.world.syncBusinesses(this.engine.state.businesses);
          this.toast(res.msg, 'success');
        } else {
          sfx.error();
          this.toast(res.msg, 'error');
        }
        this.renderAll();
      });
    });

    this.elTabContent.querySelectorAll('[data-place-biz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.world.placementBizDef = btn.dataset.placeBiz;
        this.toast('Klicke jetzt direkt auf einen Platz auf der Berlin-Karte!', 'info');
      });
    });
  }

  _renderCrewTab() {
    const s = this.engine.state;
    const tier = this.engine.getCurrentTier();

    let html = `
      <div class="card">
        <div class="card-head">
          <span class="card-title">CREW & FAMILIE (${s.crew.length}/${tier.maxMembers})</span>
          <span class="card-tag gold">STUFE ${tier.id}: ${tier.name}</span>
        </div>
        <div class="card-desc">
          Vom Einzelgänger zur Clique aus Jugendfreunden bis hin zu Vollstreckern, Steuer-Füchsen, Strafverteidigern und Familienältesten.
        </div>
      </div>
    `;

    CREW_ROLES.forEach((r) => {
      const locked = s.tier < r.minTier;
      const full = s.crew.length >= tier.maxMembers;
      const canAfford = (s.dirtyCash + s.cleanCash) >= r.hireCost;
      html += `
        <div class="card">
          <div class="card-head">
            <span class="card-title">${r.name}</span>
            <span class="card-tag ${locked ? 'red' : ''}">STUFE ${r.minTier}</span>
          </div>
          <div class="card-desc">${r.desc}</div>
          <div class="card-stats">
            <span class="pill">Kraft: +${r.power}</span>
            ${r.dirtyBonus ? `<span class="pill dirty">+${fmtEur(r.dirtyBonus)}/T</span>` : ''}
            ${r.launderBonus ? `<span class="pill gold">+${Math.round(r.launderBonus * 100)}% Wäsche</span>` : ''}
            ${r.heatReduce ? `<span class="pill clean">-${r.heatReduce}% Hitze/T</span>` : ''}
            <span class="pill">Sold: ${fmtEur(r.upkeepPerDay)}/T</span>
          </div>
          <div class="card-actions">
            <button class="px-btn primary" data-hire="${r.id}" ${locked || full || !canAfford ? 'disabled' : ''}>
              ${locked ? `AB STUFE ${r.minTier}` : (full ? 'CREW-LIMIT ERREICHT' : `REKRUTIEREN (${fmtEur(r.hireCost)})`)}
            </button>
          </div>
        </div>
      `;
    });

    html += `<div class="section-title">DEINE MITGLIEDER (${s.crew.length})</div>`;
    s.crew.slice(0, 12).forEach((m) => {
      html += `
        <div class="card">
          <div class="card-head">
            <span class="card-title">${m.name}</span>
            <span class="card-tag">KRAFT ${m.power}</span>
          </div>
        </div>
      `;
    });

    this.elTabContent.innerHTML = html;
    this.elTabContent.querySelectorAll('[data-hire]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.engine.hireCrew(btn.dataset.hire);
        if (res.ok) {
          sfx.build();
          this.toast(res.msg, 'success');
        } else {
          sfx.error();
          this.toast(res.msg, 'error');
        }
        this.renderAll();
      });
    });
  }

  _renderRivalsTab() {
    const s = this.engine.state;
    const myPower = this.engine.getTotalPower();

    let html = `
      <div class="card">
        <div class="card-head">
          <span class="card-title">BERLINER FRAKTIONEN & MILIEU</span>
          <span class="card-tag gold">DEINE KRAFT: ${myPower}</span>
        </div>
        <div class="card-desc">
          Verhandle über Friedensrichter oder übernimm ab Stufe 3 (Straßenbande) gegnerische Reviere in ganz Berlin.
        </div>
      </div>
    `;

    s.rivals.forEach((r) => {
      const d = s.districts.find((x) => x.id === r.district);
      const peaceCost = 2000 * s.tier;
      const relLabel = r.relation >= 25 ? 'ALLIIERT' : (r.relation <= -25 ? 'FEINDLICH' : 'NEUTRAL');
      const relClass = r.relation >= 25 ? 'green' : (r.relation <= -25 ? 'red' : 'gold');
      html += `
        <div class="card">
          <div class="card-head">
            <span class="card-title" style="color:${r.color}">${r.name}</span>
            <span class="card-tag ${relClass}">${relLabel} (${r.relation})</span>
          </div>
          <div class="card-desc"><strong>${r.type}</strong> · Anführer: ${r.leader} · Bezirk: ${d?.name || r.district}</div>
          <div class="card-desc">${r.bio}</div>
          <div class="card-stats">
            <span class="pill">Stärke: ${r.strength}</span>
            <span class="pill">Deine Kontrolle in ${d?.name}: ${Math.round(d?.control || 0)}%</span>
          </div>
          <div class="card-actions">
            <button class="px-btn success" data-rival-peace="${r.id}">FRIEDENSRICHTER (${fmtEur(peaceCost)})</button>
            <button class="px-btn danger" data-rival-takeover="${r.id}" ${s.tier < 3 ? 'disabled' : ''}>REVIER-ÜBERNAHME</button>
          </div>
        </div>
      `;
    });

    this.elTabContent.innerHTML = html;

    this.elTabContent.querySelectorAll('[data-rival-peace]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.engine.diplomacyWithRival(btn.dataset.rivalPeace, 'peace');
        res.ok ? sfx.cash() : sfx.error();
        this.toast(res.msg, res.ok ? 'success' : 'error');
        this.renderAll();
      });
    });

    this.elTabContent.querySelectorAll('[data-rival-takeover]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.engine.diplomacyWithRival(btn.dataset.rivalTakeover, 'takeover');
        if (res.ok) {
          sfx.levelUp();
          this.world.spawnPolicePatrol(this.engine.state.selectedDistrictId);
        } else {
          sfx.alert();
        }
        this.toast(res.msg, res.ok ? 'success' : 'error');
        this.renderAll();
      });
    });
  }

  _renderDossierTab() {
    const s = this.engine.state;
    let html = `
      <div class="card highlight">
        <div class="card-head">
          <span class="card-title">BERLIN WISSENSDATENBANK</span>
          <span class="card-tag gold">DOSSIER</span>
        </div>
        <div class="card-desc">
          Recherchierte Grundlagen zu Berlins Bezirken, historischen Jugendbanden (wie SO36 / Kotti), Geldwäsche-Branchen und LKA-Strategien (Verbundeinsätze, Vermögensabschöpfung).
        </div>
      </div>
      <div class="section-title">DIE 5 AUFSTIEGSSTUFEN</div>
    `;

    TIERS.forEach((t) => {
      const active = t.id === s.tier;
      html += `
        <div class="card ${active ? 'highlight' : ''}">
          <div class="card-head">
            <span class="card-title">Stufe ${t.id}: ${t.name}</span>
            <span class="card-tag ${active ? 'green' : ''}">${active ? 'AKTUELL' : `AB ${t.minRespect} RESPEKT`}</span>
          </div>
          <div class="card-desc">${t.description}</div>
        </div>
      `;
    });

    html += `<div class="section-title">CHRONIK / KIEZ-PROTOKOLL</div>`;
    s.logs.slice(0, 12).forEach((entry) => {
      html += `<div class="card"><div class="card-desc" style="color:#d6e2ff">${entry}</div></div>`;
    });

    this.elTabContent.innerHTML = html;
  }
}
