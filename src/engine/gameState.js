import {
  TIERS, DISTRICTS, RIVALS, KIEZE, RIVAL_START_KIEZE, STREET_JOBS, CREW_ROLES, CREW_NAMES, CREW_NICKS,
  CREW_OPS, RACKETS, RACKET_SLOTS, FRONTS, OFFICIALS, EVENTS, VICTORY
} from '../data/gameCatalog.js';
import { geoToWorld } from '../data/berlinMapGeo.js';

const SAVE_KEY = 'berlin_syndikat_save_v3';
const fmt = (v) => `${Math.round(v).toLocaleString('de-DE')} €`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.round(rnd(a, b));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Kiez-Koordinaten in Weltmetern (einmalig)
const KIEZ_POS = new Map(KIEZE.map((k) => [k.id, geoToWorld(k.lat, k.lon)]));
const KIEZ_DEF = new Map(KIEZE.map((k) => [k.id, k]));
export const wealthFactor = (w) => (w === 3 ? 1.75 : (w === 2 ? 1.35 : 1));

export class GameEngine {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.speed = 1;
    this.hourAccumulator = 0;
    this.eventTimer = 45;
    this.activeEvent = null;
    this.jobCooldowns = {};
    this.activeJob = null;
    this.state = this._fresh('Kiez-Kommando', 'Tarek', 'sonnenallee');
  }

  // -------------------------------------------------------------------------
  // Spielstand
  // -------------------------------------------------------------------------
  _fresh(orgName, bossName, homeKiezId) {
    const home = KIEZ_DEF.get(homeKiezId) || KIEZ_DEF.get('sonnenallee');
    const owners = {};
    Object.entries(RIVAL_START_KIEZE).forEach(([rid, list]) => list.forEach((kid) => { owners[kid] = rid; }));
    if (owners[home.id]) delete owners[home.id];

    const rivals = RIVALS.map((r) => ({
      id: r.id, name: r.name, type: r.type, leader: r.leader, district: r.district, color: r.color, bio: r.bio,
      strength: r.strength, relation: Math.max(r.relation, -15), war: false, alive: true, tributeAt: 0
    }));
    const kieze = KIEZE.map((k) => {
      const owner = owners[k.id] || null;
      const rv = rivals.find((r) => r.id === owner);
      return {
        id: k.id,
        owner,
        defense: rv ? Math.round(rv.strength * 0.45 + 12 * k.wealth) : 0,
        inf: k.id === home.id ? 20 : 0,
        rackets: [],
        guards: []
      };
    });

    const state = {
      version: 3,
      orgName,
      bossName,
      tier: 1,
      day: 1,
      hour: 14,
      dirtyCash: 400,
      cleanCash: 0,
      respect: 0,
      heat: 4,
      wanted: 0,
      kompromat: 0,
      nextRaubBonus: 1,
      homeKiezId: home.id,
      selectedDistrictId: home.districtId,
      selectedKiezId: home.id,
      districts: DISTRICTS.map((d) => ({ ...d, control: 0 })),
      kieze,
      rivals,
      crew: [{
        uid: 'boss', name: bossName, role: 'boss', kampf: 12, geschick: 10, loyal: 100, lvl: 1, xp: 0, wage: 0, status: 'frei', until: 0, kiezId: null
      }],
      recruits: [],
      recruitRefreshAt: 0,
      fronts: [],
      officials: {},
      officialCooldown: {},
      ops: [],
      stats: { deals: 0, raub: 0, gewalt: 0, ops: 0, arrests: 0, kiezeTaken: 0 },
      jailUntil: 0,
      victory: false,
      logs: [`${bossName} steht allein an der ${home.name}. Kein Geld, keine Leute – nur ein Ziel: Berlin.`]
    };
    this._recalcControl(state);
    return state;
  }

  startNewGame(orgName, bossName, homeKiezId) {
    this.state = this._fresh(orgName.trim() || 'Kiez-Kommando', bossName.trim() || 'Tarek', homeKiezId || 'sonnenallee');
    this.jobCooldowns = {};
    this.activeEvent = null;
    this.activeJob = null;
    this.refreshRecruits(true);
    this.save();
    this._emit();
  }

  hasSave() { return Boolean(localStorage.getItem(SAVE_KEY)); }

  save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); return true; } catch { return false; }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 3) return false;
      // Bezirksdaten aus dem Katalog nachziehen (Texte können sich geändert haben)
      parsed.districts = DISTRICTS.map((d) => ({ ...d, control: 0 }));
      this.state = parsed;
      this._recalcControl(this.state);
      this.jobCooldowns = {};
      this.activeEvent = null;
      this.activeJob = null;
      this._emit();
      return true;
    } catch {
      return false;
    }
  }

  // -------------------------------------------------------------------------
  // Abfragen
  // -------------------------------------------------------------------------
  get now() { return (this.state.day - 1) * 24 + this.state.hour; }
  tier() { return TIERS[this.state.tier - 1]; }
  nextTier() { return TIERS[this.state.tier] || null; }
  kiezDef(id) { return KIEZ_DEF.get(id); }
  kiezPos(id) { return KIEZ_POS.get(id); }
  kiez(id) { return this.state.kieze.find((k) => k.id === id); }
  rival(id) { return this.state.rivals.find((r) => r.id === id); }
  member(uid) { return this.state.crew.find((m) => m.uid === uid); }
  ownedKieze() { return this.state.kieze.filter((k) => k.owner === 'player'); }
  officialsOnPayroll() { return Object.keys(this.state.officials); }
  isJailed() { return this.state.jailUntil > this.now; }
  getWantedStars() { return Math.min(5, Math.ceil(this.state.wanted - 0.02)); }
  getSelectedDistrict() { return this.state.districts.find((d) => d.id === this.state.selectedDistrictId) || this.state.districts[0]; }
  getSelectedKiez() { return this.kiez(this.state.selectedKiezId) || this.state.kieze[0]; }

  kiezAt(x, z, maxDist = 2500) {
    let best = null;
    let bestD = maxDist;
    KIEZ_POS.forEach((p, id) => {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) { bestD = d; best = id; }
    });
    return best;
  }

  nearestKiezOf(x, z, filter) {
    let best = null;
    let bestD = Infinity;
    this.state.kieze.forEach((k) => {
      if (!filter(k)) return;
      const p = KIEZ_POS.get(k.id);
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) { bestD = d; best = k; }
    });
    return best;
  }

  mods() {
    const m = { wantedDecay: 0, frontHeat: 0, raidWarn: 0, racketMult: 0, launderMult: 0, heatGrowth: 0, heatDaily: 0, jailMult: 0, bailMult: 0, blocksIndictment: false, frontCost: 0, cleanMult: 0, policeMult: 0, respectDaily: 0 };
    Object.entries(this.state.officials).forEach(([id, o]) => {
      const def = OFFICIALS.find((x) => x.id === id);
      if (!def || o.loyal <= 0) return;
      Object.entries(def.effects).forEach(([k, v]) => {
        if (typeof v === 'boolean') m[k] = m[k] || v;
        else if (k === 'raidWarn') m[k] = Math.max(m[k], v);
        else m[k] += v;
      });
    });
    this.state.crew.forEach((c) => {
      if (c.status === 'haft') return;
      if (c.role === 'buchhalter') m.launderMult += 0.15;
      if (c.role === 'anwalt') { m.heatDaily -= 1.2; m.jailMult -= 0.15; }
    });
    m.jailMult = Math.max(-0.8, m.jailMult);
    return m;
  }

  kiezDefense(k) {
    if (k.owner === 'player') {
      let d = 10 + k.rackets.length * 2;
      k.guards.forEach((uid) => {
        const g = this.member(uid);
        if (!g || g.status !== 'wache') return;
        d += g.kampf * (1 + g.lvl * 0.1) * (g.role === 'leutnant' ? 2 : 1.2);
      });
      return Math.round(d);
    }
    return Math.round(k.defense || 0);
  }

  crewPower(uids, skill = 'kampf') {
    return uids.reduce((s, uid) => {
      const m = this.member(uid);
      return m ? s + m[skill] * (1 + (m.lvl - 1) * 0.1) : s;
    }, 0);
  }

  racketIncome(k) {
    const def = KIEZ_DEF.get(k.id);
    const dist = this.state.districts.find((d) => d.id === def.districtId);
    const m = this.mods();
    const dealers = k.guards.filter((uid) => {
      const g = this.member(uid);
      return g && g.status === 'wache' && (g.role === 'dealer' || g.role === 'laeufer');
    }).length;
    let sum = 0;
    k.rackets.forEach((rid) => {
      const r = RACKETS.find((x) => x.id === rid);
      if (r) sum += r.perDay;
    });
    return Math.round(sum * wealthFactor(def.wealth) * (dist ? dist.dirtyYield : 1) * (1 + m.racketMult) * (1 + dealers * 0.12));
  }

  getDailySummary() {
    const m = this.mods();
    let racket = 0;
    let racketHeat = 0;
    this.ownedKieze().forEach((k) => {
      racket += this.racketIncome(k);
      const dist = this.state.districts.find((d) => d.id === KIEZ_DEF.get(k.id).districtId);
      k.rackets.forEach((rid) => {
        const r = RACKETS.find((x) => x.id === rid);
        if (r) racketHeat += r.heat * (dist ? dist.policeIntensity : 1);
      });
    });
    let clean = 0;
    let launderCap = 0;
    let frontHeat = 0;
    this.state.fronts.forEach((f) => {
      const def = FRONTS.find((x) => x.id === f.typeId);
      if (!def) return;
      clean += def.cleanPerDay;
      launderCap += def.launderPerDay;
      frontHeat += def.heat;
    });
    clean = Math.round(clean * (1 + m.cleanMult));
    launderCap = Math.round(launderCap * (1 + m.launderMult));
    const crewWages = this.state.crew.reduce((s, c) => s + (c.wage || 0), 0);
    const officialWages = Object.entries(this.state.officials).reduce((s, [id, o]) => {
      const def = OFFICIALS.find((x) => x.id === id);
      return s + (def ? def.wage * (o.wageMult || 1) / 7 : 0);
    }, 0);
    let heatGrowth = (racketHeat + frontHeat * (1 + m.frontHeat)) * (1 + m.policeMult) * (1 + m.heatGrowth);
    const heatDelta = heatGrowth - 2.5 + m.heatDaily;
    return {
      racket, clean, launderCap,
      crewWages: Math.round(crewWages), officialWages: Math.round(officialWages),
      heatDelta, respectDaily: m.respectDaily
    };
  }

  // -------------------------------------------------------------------------
  // Aufstieg
  // -------------------------------------------------------------------------
  tierChecklist(t = this.nextTier()) {
    if (!t) return [];
    const s = this.state;
    const r = t.req;
    const list = [];
    if (r.respect) list.push({ label: `${r.respect} Respekt`, ok: s.respect >= r.respect, have: Math.round(s.respect) });
    if (r.dirty) list.push({ label: `${fmt(r.dirty)} Schwarzgeld`, ok: s.dirtyCash >= r.dirty, have: fmt(s.dirtyCash) });
    if (r.crew) list.push({ label: `${r.crew} Leute (inkl. dir)`, ok: s.crew.length >= r.crew, have: s.crew.length });
    if (r.kieze) list.push({ label: `${r.kieze} eigene Kieze`, ok: this.ownedKieze().length >= r.kieze, have: this.ownedKieze().length });
    if (r.fronts) list.push({ label: `${r.fronts} Tarnfirmen`, ok: s.fronts.length >= r.fronts, have: s.fronts.length });
    if (r.officials) list.push({ label: `${r.officials} Beamte auf der Gehaltsliste`, ok: this.officialsOnPayroll().length >= r.officials, have: this.officialsOnPayroll().length });
    if (r.highOfficial) {
      const ok = this.officialsOnPayroll().some((id) => OFFICIALS.find((o) => o.id === id)?.high);
      list.push({ label: 'Ein hohes Amt (Justiz/Politik) gekauft', ok, have: ok ? 'ja' : 'nein' });
    }
    return list;
  }

  // Bis Stufe 2 darf eine Crew schon vor dem Aufstieg rekrutiert werden
  maxCrew() {
    const t = this.tier();
    if (t.id === 1) return 3;
    return t.maxCrew;
  }

  upgradeTier() {
    const next = this.nextTier();
    if (!next) return { ok: false, msg: 'Höchste Stufe erreicht.' };
    const missing = this.tierChecklist(next).filter((c) => !c.ok);
    if (missing.length) return { ok: false, msg: `Fehlt: ${missing.map((m) => m.label).join(', ')}` };
    this.state.tier = next.id;
    this.state.respect += next.id * 20;
    this.refreshRecruits(true);
    const msg = `AUFSTIEG! ${this.state.orgName} ist jetzt eine ${next.name}.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg, tier: next };
  }

  // -------------------------------------------------------------------------
  // Straßenjobs (in der 3D-Welt gespielt)
  // -------------------------------------------------------------------------
  jobCooldownLeft(jobId) {
    return Math.max(0, Math.ceil((this.jobCooldowns[jobId] || 0) - performance.now() / 1000));
  }

  canStartJob(jobId) {
    const job = STREET_JOBS.find((j) => j.id === jobId);
    if (!job) return { ok: false, msg: 'Unbekannter Job' };
    if (this.state.tier < job.minTier) return { ok: false, msg: `Erst ab Stufe ${job.minTier}` };
    if (this.activeJob) return { ok: false, msg: 'Du bist schon auf einem Job.' };
    if (this.isJailed()) return { ok: false, msg: 'Du sitzt in U-Haft.' };
    if (this.jobCooldownLeft(jobId) > 0) return { ok: false, msg: `Noch ${this.jobCooldownLeft(jobId)} s warten` };
    if (job.steps.some((s) => s.toKiez === 'rival') && !this.state.kieze.some((k) => k.owner && k.owner !== 'player')) {
      return { ok: false, msg: 'Kein feindliches Revier mehr übrig.' };
    }
    return { ok: true, job };
  }

  startJob(jobId) {
    const c = this.canStartJob(jobId);
    if (!c.ok) return c;
    this.activeJob = { id: jobId, started: performance.now() };
    return { ok: true, job: c.job };
  }

  // Crew, die den Boss auf Gewalt-Jobs begleitet
  escortsFor(job) {
    if (this.state.tier < 2 || !job.steps.some((s) => s.type === 'fight')) return [];
    const max = this.state.tier >= 4 ? 4 : (this.state.tier >= 3 ? 3 : 2);
    return this.state.crew
      .filter((m) => m.uid !== 'boss' && m.status === 'frei')
      .sort((a, b) => b.kampf - a.kampf)
      .slice(0, max)
      .map((m) => ({ uid: m.uid, name: m.name, kampf: m.kampf }));
  }

  completeJob(jobId, kiezId, escorts = []) {
    const job = STREET_JOBS.find((j) => j.id === jobId);
    this.activeJob = null;
    if (!job) return null;
    this.jobCooldowns[jobId] = performance.now() / 1000 + job.cooldown;
    const s = this.state;
    const k = kiezId ? this.kiez(kiezId) : null;
    const kd = kiezId ? KIEZ_DEF.get(kiezId) : null;
    const wf = kd ? wealthFactor(kd.wealth) : 1;
    let dirty = Math.round(job.reward.dirty * wf * (1 + (s.tier - 1) * 0.08));
    if (job.cat === 'raub' && s.nextRaubBonus > 1) {
      dirty = Math.round(dirty * s.nextRaubBonus);
      s.nextRaubBonus = 1;
    }
    s.dirtyCash += dirty;
    s.respect += job.reward.respect;
    s.stats[job.cat] = (s.stats[job.cat] || 0) + 1;
    const dist = kd ? s.districts.find((d) => d.id === kd.districtId) : null;
    this.addHeat((job.cat === 'raub' ? 3 : (job.cat === 'gewalt' ? 2.2 : 1.2)) * (dist ? dist.policeIntensity : 1));

    const parts = [`+${fmt(dirty)}`, `+${job.reward.respect} Respekt`];
    if (k) {
      if (k.owner === null || k.owner === 'player') {
        const before = k.inf;
        k.inf = clamp(k.inf + (job.reward.inf || 0), 0, 100);
        if (k.inf > before) parts.push(`Einfluss ${kd.name} ${Math.round(k.inf)}%`);
      } else {
        const r = this.rival(k.owner);
        const hit = (job.reward.inf || 0) * 0.6 + (job.reward.rivalHit || 0);
        k.defense = Math.max(0, k.defense - hit);
        if (job.reward.breakDefense) k.defense = Math.round(k.defense * 0.35);
        if (r) {
          r.strength = Math.max(10, r.strength - (job.reward.rivalHit || 0) * 0.5);
          r.relation = Math.max(-100, r.relation - 8);
        }
        parts.push(`Verteidigung ${kd.name} ↓ ${Math.round(k.defense)}`);
        if (k.defense <= 2 && s.tier >= 2) {
          this._takeKiez(k, r);
          parts.push(`${kd.name} erobert!`);
        }
      }
    }
    escorts.forEach((e) => {
      const m = this.member(e.uid);
      if (m) this._gainXp(m, 15);
    });
    const msg = `${job.name}: ${parts.join(' · ')}`;
    this.log(msg);
    this._recalcControl(s);
    this._emit();
    return msg;
  }

  failJob(jobId, reason) {
    const job = STREET_JOBS.find((j) => j.id === jobId);
    this.activeJob = null;
    if (job) this.jobCooldowns[jobId] = performance.now() / 1000 + job.cooldown * 0.5;
    this.state.respect = Math.max(0, this.state.respect - 3);
    const msg = `${job ? job.name : 'Job'} gescheitert: ${reason}`;
    this.log(msg);
    this._emit();
    return msg;
  }

  addWanted(stars) {
    this.state.wanted = clamp(this.state.wanted + stars, 0, 5);
    if (stars > 0) this.addHeat(stars * 1.2);
  }

  decayWanted(amount) {
    if (this.state.wanted <= 0) return;
    const m = this.mods();
    this.state.wanted = Math.max(0, this.state.wanted - amount * (1 + m.wantedDecay));
  }

  addHeat(v) {
    const m = this.mods();
    const val = v > 0 ? v * (1 + m.heatGrowth) : v;
    this.state.heat = clamp(this.state.heat + val, 0, 100);
  }

  bossArrested() {
    const s = this.state;
    const m = this.mods();
    const seized = Math.round(s.dirtyCash * 0.25);
    s.dirtyCash -= seized;
    s.wanted = 0;
    s.stats.arrests += 1;
    this.addHeat(8);
    const hours = Math.round(24 * (1 + m.jailMult));
    s.jailUntil = this.now + hours;
    if (this.activeJob) this.failJob(this.activeJob.id, 'Festnahme');
    const msg = `FESTNAHME! ${fmt(seized)} Schwarzgeld beschlagnahmt, ${hours} h U-Haft.`;
    this.log(msg);
    this._emit();
    return msg;
  }

  bossKnockedOut() {
    const s = this.state;
    const lost = Math.round(s.dirtyCash * 0.1);
    s.dirtyCash -= lost;
    s.respect = Math.max(0, s.respect - 8);
    s.wanted = 0;
    if (this.activeJob) this.failJob(this.activeJob.id, 'Du wurdest niedergeschlagen');
    const msg = `Im Krankenhaus aufgewacht. ${fmt(lost)} sind weg.`;
    this.log(msg);
    this._emit();
    return msg;
  }

  injureMember(uid, hours = 24) {
    const m = this.member(uid);
    if (!m || m.uid === 'boss') return;
    this._releaseGuard(m);
    m.status = 'verletzt';
    m.until = this.now + hours;
  }

  // -------------------------------------------------------------------------
  // Crew
  // -------------------------------------------------------------------------
  makeRecruit(roleId) {
    const role = CREW_ROLES.find((r) => r.id === roleId) || CREW_ROLES[0];
    const t = this.state.tier;
    const kampf = rint(role.kampf[0], role.kampf[1]) + rint(0, t);
    const geschick = rint(role.geschick[0], role.geschick[1]) + rint(0, t);
    const quality = (kampf + geschick) / (role.kampf[1] + role.geschick[1]);
    const name = `${pick(CREW_NAMES)} „${pick(CREW_NICKS)}“`;
    return {
      uid: `c_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5)}`,
      name, role: role.id, kampf, geschick,
      loyal: rint(55, 85), lvl: 1, xp: 0,
      wage: Math.round(role.wage * (0.8 + quality * 0.4)),
      cost: Math.round(role.cost * (0.7 + quality * 0.6)),
      status: 'frei', until: 0, kiezId: null
    };
  }

  refreshRecruits(free = false) {
    const s = this.state;
    if (!free) {
      if (s.dirtyCash < 300) return { ok: false, msg: 'Du brauchst 300 € für die Runde im Kiez.' };
      s.dirtyCash -= 300;
    }
    const roles = CREW_ROLES.filter((r) => r.minTier <= Math.max(2, s.tier));
    s.recruits = Array.from({ length: 4 }, () => this.makeRecruit(pick(roles).id));
    s.recruitRefreshAt = this.now + 24;
    this._emit();
    return { ok: true, msg: 'Neue Leute haben sich gemeldet.' };
  }

  hireRecruit(uid) {
    const s = this.state;
    const r = s.recruits.find((x) => x.uid === uid);
    if (!r) return { ok: false, msg: 'Nicht mehr verfügbar.' };
    if (s.crew.length >= this.maxCrew()) return { ok: false, msg: `Crew-Limit (${this.maxCrew()}) erreicht – steig erst auf.` };
    if (s.dirtyCash < r.cost) return { ok: false, msg: `Du brauchst ${fmt(r.cost)} Schwarzgeld.` };
    s.dirtyCash -= r.cost;
    s.recruits = s.recruits.filter((x) => x.uid !== uid);
    const m = { ...r };
    delete m.cost;
    s.crew.push(m);
    s.respect += 4;
    const role = CREW_ROLES.find((x) => x.id === m.role);
    const msg = `${m.name} (${role.name}) gehört jetzt zu ${s.orgName}.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  removeMember(uid) {
    const m = this.member(uid);
    if (!m || m.uid === 'boss') return;
    this._releaseGuard(m);
    this.state.ops.forEach((op) => { op.members = op.members.filter((x) => x !== uid); });
    this.state.crew = this.state.crew.filter((x) => x.uid !== uid);
  }

  fireMember(uid) {
    const m = this.member(uid);
    if (!m || m.uid === 'boss') return { ok: false, msg: 'Nicht möglich.' };
    if (m.status === 'einsatz') return { ok: false, msg: 'Ist gerade im Einsatz.' };
    this.removeMember(uid);
    if (m.loyal < 40) this.addHeat(6);
    const msg = `${m.name} wurde rausgeworfen.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  payBail(uid) {
    const m = this.member(uid);
    if (!m || m.status !== 'haft') return { ok: false, msg: 'Niemand in Haft.' };
    const cost = this.bailCost();
    if (this.state.cleanCash + this.state.dirtyCash < cost) return { ok: false, msg: `Kaution: ${fmt(cost)}` };
    this._pay(cost, true);
    m.status = 'frei';
    m.until = 0;
    m.loyal = Math.min(100, m.loyal + 10);
    const msg = `${m.name} ist gegen Kaution draußen.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  bailCost() {
    return Math.round(2500 * this.state.tier * (1 + this.mods().bailMult));
  }

  assignGuard(uid, kiezId) {
    const m = this.member(uid);
    const k = this.kiez(kiezId);
    if (!m || !k || m.uid === 'boss') return { ok: false, msg: 'Nicht möglich.' };
    if (k.owner !== 'player') return { ok: false, msg: 'Nur in eigenen Kiezen.' };
    if (m.status !== 'frei') return { ok: false, msg: `${m.name} ist nicht verfügbar.` };
    m.status = 'wache';
    m.kiezId = kiezId;
    k.guards.push(uid);
    this._emit();
    return { ok: true, msg: `${m.name} sichert jetzt ${KIEZ_DEF.get(kiezId).name}.` };
  }

  unassignGuard(uid) {
    const m = this.member(uid);
    if (!m || m.status !== 'wache') return { ok: false, msg: 'Nicht möglich.' };
    this._releaseGuard(m);
    m.status = 'frei';
    this._emit();
    return { ok: true, msg: `${m.name} ist abgezogen.` };
  }

  _releaseGuard(m) {
    if (m.kiezId) {
      const k = this.kiez(m.kiezId);
      if (k) k.guards = k.guards.filter((x) => x !== m.uid);
    }
    m.kiezId = null;
  }

  _gainXp(m, xp) {
    m.xp += xp;
    while (m.xp >= 100 * m.lvl) {
      m.xp -= 100 * m.lvl;
      m.lvl += 1;
      m.kampf += 2;
      m.geschick += 2;
      m.wage = Math.round(m.wage * 1.08);
      this.log(`${m.name} ist jetzt Level ${m.lvl}.`);
    }
  }

  // -------------------------------------------------------------------------
  // Crew-Aufträge
  // -------------------------------------------------------------------------
  freeMembers() {
    return this.state.crew.filter((m) => m.uid !== 'boss' && m.status === 'frei');
  }

  autoTeam(opId) {
    const op = CREW_OPS.find((o) => o.id === opId);
    if (!op) return [];
    const free = this.freeMembers();
    const team = [];
    if (op.bonusRole) {
      const b = free.filter((m) => m.role === op.bonusRole).sort((a, b2) => b2[op.skill] - a[op.skill])[0];
      if (b) team.push(b);
    }
    free.filter((m) => !team.includes(m)).sort((a, b) => b[op.skill] - a[op.skill]).forEach((m) => {
      if (team.length < op.members) team.push(m);
    });
    return team.map((m) => m.uid);
  }

  opChance(opId, uids) {
    const op = CREW_OPS.find((o) => o.id === opId);
    if (!op || uids.length === 0) return 0;
    let power = this.crewPower(uids, op.skill);
    if (op.bonusRole && uids.some((u) => this.member(u)?.role === op.bonusRole)) power += op.diff * 0.25;
    if (op.needsOfficial && this.state.officials[op.needsOfficial]) power += op.diff * 0.4;
    return clamp(0.25 + 0.5 * (power / op.diff), 0.08, 0.95);
  }

  startOp(opId, kiezId) {
    const s = this.state;
    const op = CREW_OPS.find((o) => o.id === opId);
    if (!op) return { ok: false, msg: 'Unbekannter Auftrag' };
    if (s.tier < op.minTier) return { ok: false, msg: `Erst ab Stufe ${op.minTier}` };
    const k = this.kiez(kiezId);
    if (op.targetRival && (!k || !k.owner || k.owner === 'player')) return { ok: false, msg: 'Wähle einen Kiez, der einem Rivalen gehört.' };
    const uids = this.autoTeam(opId);
    if (uids.length < op.members) return { ok: false, msg: `Du brauchst ${op.members} freie Leute.` };
    const chance = this.opChance(opId, uids);
    uids.forEach((u) => { const m = this.member(u); m.status = 'einsatz'; });
    s.ops.push({ uid: `op_${Date.now()}`, opId, kiezId, members: uids, endsAt: this.now + op.hours, chance });
    const msg = `${op.name} gestartet (${Math.round(chance * 100)} % Erfolgschance, ${op.hours} h).`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  _resolveOp(run) {
    const s = this.state;
    const op = CREW_OPS.find((o) => o.id === run.opId);
    const k = this.kiez(run.kiezId);
    const kd = KIEZ_DEF.get(run.kiezId);
    const dist = kd ? s.districts.find((d) => d.id === kd.districtId) : null;
    const pol = dist ? dist.policeIntensity : 1;
    const members = run.members.map((u) => this.member(u)).filter(Boolean);
    members.forEach((m) => { if (m.status === 'einsatz') m.status = 'frei'; });
    if (!op) return;
    s.stats.ops += 1;
    const success = Math.random() < run.chance;
    if (success) {
      const wf = kd ? wealthFactor(kd.wealth) : 1;
      const dirty = Math.round((op.reward.dirty || 0) * (op.targetRival ? 1 : wf));
      s.dirtyCash += dirty;
      s.respect += op.reward.respect || 0;
      if (op.reward.kompromat) s.kompromat += op.reward.kompromat;
      if (k && op.reward.inf) {
        if (k.owner === null || k.owner === 'player') k.inf = clamp(k.inf + op.reward.inf, 0, 100);
        else k.defense = Math.max(0, k.defense - op.reward.inf * 0.5);
      }
      if (k && op.reward.rivalHit && k.owner && k.owner !== 'player') {
        const r = this.rival(k.owner);
        k.defense = Math.max(0, k.defense - op.reward.rivalHit * 2);
        if (r) { r.strength = Math.max(10, r.strength - op.reward.rivalHit); r.relation -= 15; }
      }
      this.addHeat(op.heat * pol);
      members.forEach((m) => this._gainXp(m, 20 + op.hours));
      const parts = [];
      if (dirty) parts.push(`+${fmt(dirty)}`);
      if (op.reward.kompromat) parts.push('+1 Kompromat');
      if (op.reward.inf) parts.push(`Einfluss in ${kd.name}`);
      this.log(`✔ ${op.name} erfolgreich: ${parts.join(', ')} (+${op.reward.respect} Respekt)`);
      if (this.cb.onToast) this.cb.onToast(`${op.name} erfolgreich!`, 'success');
    } else {
      this.addHeat(op.heat * pol * 1.5);
      const hurt = [];
      members.forEach((m) => {
        const r = Math.random();
        if (r < op.risk * 1.6) {
          m.status = 'haft';
          m.until = this.now + Math.round(48 * (1 + this.mods().jailMult));
          hurt.push(`${m.name} verhaftet`);
        } else if (r < op.risk * 3) {
          m.status = 'verletzt';
          m.until = this.now + 24;
          hurt.push(`${m.name} verletzt`);
        } else {
          this._gainXp(m, 8);
        }
      });
      this.log(`✘ ${op.name} gescheitert${hurt.length ? `: ${hurt.join(', ')}` : '.'}`);
      if (this.cb.onToast) this.cb.onToast(`${op.name} gescheitert!`, 'error');
    }
    this._recalcControl(s);
  }

  // -------------------------------------------------------------------------
  // Reviere
  // -------------------------------------------------------------------------
  claimCost(k) {
    return 600 * KIEZ_DEF.get(k.id).wealth * this.state.tier;
  }

  claimKiez(kiezId) {
    const s = this.state;
    const k = this.kiez(kiezId);
    if (!k) return { ok: false, msg: 'Unbekannter Kiez' };
    if (s.tier < 2) return { ok: false, msg: 'Allein kannst du kein Revier halten – gründe erst eine Clique.' };
    if (k.owner) return { ok: false, msg: 'Dieser Kiez gehört schon jemandem.' };
    if (k.inf < 100) return { ok: false, msg: `Dein Einfluss reicht noch nicht (${Math.round(k.inf)} / 100 %).` };
    const cost = this.claimCost(k);
    if (s.dirtyCash < cost) return { ok: false, msg: `Du brauchst ${fmt(cost)} für Leute und Absprachen.` };
    s.dirtyCash -= cost;
    this._takeKiez(k, null);
    this._emit();
    return { ok: true, msg: `${KIEZ_DEF.get(kiezId).name} gehört jetzt dir!` };
  }

  _takeKiez(k, fromRival) {
    k.owner = 'player';
    k.inf = 100;
    k.rackets = [];
    k.guards = [];
    k.defense = 0;
    this.state.stats.kiezeTaken += 1;
    this.state.respect += 30 * KIEZ_DEF.get(k.id).wealth;
    if (fromRival) {
      fromRival.relation = Math.max(-100, fromRival.relation - 30);
      fromRival.war = true;
      fromRival.strength = Math.max(10, fromRival.strength - 6);
    }
    this.log(`REVIER ÜBERNOMMEN: ${KIEZ_DEF.get(k.id).name}${fromRival ? ` (vorher ${fromRival.name})` : ''}.`);
    this._recalcControl(this.state);
    this._checkRivalCollapse();
  }

  attackPreview(kiezId) {
    const k = this.kiez(kiezId);
    const team = this.freeMembers().sort((a, b) => b.kampf - a.kampf).slice(0, 8).map((m) => m.uid);
    const power = Math.round(this.crewPower(team, 'kampf'));
    const def = this.kiezDefense(k);
    const chance = team.length ? clamp(0.5 + (power - def) / (Math.max(power, def) * 1.6 + 1), 0.05, 0.95) : 0;
    return { team, power, def, chance };
  }

  attackKiez(kiezId) {
    const s = this.state;
    const k = this.kiez(kiezId);
    if (!k || !k.owner || k.owner === 'player') return { ok: false, msg: 'Kein feindlicher Kiez.' };
    if (s.tier < 3) return { ok: false, msg: 'Angriffe auf Reviere erst als Straßenbande (Stufe 3).' };
    const r = this.rival(k.owner);
    if (r && r.relation >= 25 && !r.war) return { ok: false, msg: `Du hast einen Waffenstillstand mit ${r.name}.` };
    const pv = this.attackPreview(kiezId);
    if (pv.team.length < 3) return { ok: false, msg: 'Du brauchst mindestens 3 freie Leute.' };
    const win = Math.random() < pv.chance;
    const kd = KIEZ_DEF.get(kiezId);
    const dist = s.districts.find((d) => d.id === kd.districtId);
    this.addHeat(6 * (dist ? dist.policeIntensity : 1));
    if (this.cb.onPolicePatrol) this.cb.onPolicePatrol(kd.districtId);
    const members = pv.team.map((u) => this.member(u));
    if (win) {
      members.forEach((m) => {
        this._gainXp(m, 30);
        if (Math.random() < 0.15) { m.status = 'verletzt'; m.until = this.now + 24; }
      });
      this._takeKiez(k, r);
      s.dirtyCash += 1500 * kd.wealth;
      this._emit();
      return { ok: true, msg: `Sieg! ${kd.name} gehört jetzt dir.`, victory: true };
    }
    const hurt = [];
    members.forEach((m) => {
      const x = Math.random();
      if (x < 0.15) { m.status = 'haft'; m.until = this.now + 48; hurt.push(`${m.name} verhaftet`); } else if (x < 0.5) { m.status = 'verletzt'; m.until = this.now + 24; hurt.push(`${m.name} verletzt`); }
    });
    k.defense = Math.max(0, k.defense - pv.power * 0.25);
    s.respect = Math.max(0, s.respect - 15);
    if (r) { r.relation -= 20; r.war = true; }
    const msg = `Niederlage in ${kd.name}. ${hurt.join(', ')}`;
    this.log(msg);
    this._emit();
    return { ok: false, msg };
  }

  installRacket(kiezId, racketId) {
    const s = this.state;
    const k = this.kiez(kiezId);
    const r = RACKETS.find((x) => x.id === racketId);
    if (!k || !r) return { ok: false, msg: 'Nicht möglich.' };
    if (k.owner !== 'player') return { ok: false, msg: 'Nur in eigenen Kiezen.' };
    if (s.tier < r.minTier) return { ok: false, msg: `Erst ab Stufe ${r.minTier}` };
    if (r.needsOfficial && !s.officials[r.needsOfficial]) {
      return { ok: false, msg: `Braucht ${OFFICIALS.find((o) => o.id === r.needsOfficial).name} auf der Gehaltsliste.` };
    }
    if (k.rackets.includes(racketId)) return { ok: false, msg: 'Läuft hier schon.' };
    const slots = RACKET_SLOTS[KIEZ_DEF.get(kiezId).wealth];
    if (k.rackets.length >= slots) return { ok: false, msg: `Kein Platz mehr (${slots} Rackets in diesem Kiez).` };
    if (s.dirtyCash < r.cost) return { ok: false, msg: `Du brauchst ${fmt(r.cost)}.` };
    s.dirtyCash -= r.cost;
    k.rackets.push(racketId);
    const msg = `${r.name} in ${KIEZ_DEF.get(kiezId).name} aufgezogen.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  _recalcControl(s) {
    s.districts.forEach((d) => {
      const list = s.kieze.filter((k) => KIEZ_DEF.get(k.id).districtId === d.id);
      const own = list.filter((k) => k.owner === 'player').length;
      d.control = list.length ? Math.round((own / list.length) * 100) : 0;
    });
  }

  // -------------------------------------------------------------------------
  // Tarnfirmen
  // -------------------------------------------------------------------------
  frontCost(def) {
    const m = this.mods();
    const k = this.getSelectedKiez();
    const kd = KIEZ_DEF.get(k.id);
    const f = (1 + m.frontCost) * (0.8 + kd.wealth * 0.2);
    return { dirty: Math.round(def.costDirty * f), clean: Math.round(def.costClean * f) };
  }

  buyFront(frontId, kiezId = this.state.selectedKiezId, wx, wz) {
    const s = this.state;
    const def = FRONTS.find((f) => f.id === frontId);
    const k = this.kiez(kiezId);
    if (!def || !k) return { ok: false, msg: 'Nicht möglich.' };
    if (s.tier < def.minTier) return { ok: false, msg: `Erst ab Stufe ${def.minTier}` };
    if (k.owner && k.owner !== 'player') return { ok: false, msg: 'Der Kiez gehört einem Rivalen – keine Chance.' };
    if (k.owner !== 'player' && k.inf < 40) return { ok: false, msg: 'Du brauchst mindestens 40 % Einfluss oder das Revier.' };
    const cost = this.frontCost(def);
    if (s.dirtyCash < cost.dirty) return { ok: false, msg: `Du brauchst ${fmt(cost.dirty)} Schwarzgeld.` };
    if (s.cleanCash < cost.clean) return { ok: false, msg: `Du brauchst ${fmt(cost.clean)} sauberes Geld.` };
    s.dirtyCash -= cost.dirty;
    s.cleanCash -= cost.clean;
    const kd = KIEZ_DEF.get(kiezId);
    const p = KIEZ_POS.get(kiezId);
    if (wx === undefined) {
      const a = Math.random() * Math.PI * 2;
      const r = 40 + Math.random() * 110;
      wx = p.x + Math.cos(a) * r;
      wz = p.z + Math.sin(a) * r;
    }
    const biz = {
      uid: `f_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      typeId: def.id, name: def.name, kiezId, districtId: kd.districtId,
      worldX: wx, worldZ: wz, tier: def.minTier, neonColor: def.neonColor
    };
    s.fronts.push(biz);
    s.respect += 5 * def.minTier;
    k.inf = clamp(k.inf + 10, 0, 100);
    const msg = `${def.name} in ${kd.name} eröffnet.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg, business: biz };
  }

  // -------------------------------------------------------------------------
  // Gehaltsliste
  // -------------------------------------------------------------------------
  officialChance(id, useKompromat) {
    const def = OFFICIALS.find((o) => o.id === id);
    const s = this.state;
    const extra = (s.respect - def.minRespect) / (def.minRespect * 3);
    return clamp(0.45 + extra + (useKompromat ? 0.35 : 0), 0.1, 0.97);
  }

  approachOfficial(id, useKompromat = false) {
    const s = this.state;
    const def = OFFICIALS.find((o) => o.id === id);
    if (!def) return { ok: false, msg: 'Unbekannt' };
    if (s.officials[id]) return { ok: false, msg: 'Steht schon auf deiner Liste.' };
    if (s.tier < def.minTier) return { ok: false, msg: `Erst ab Stufe ${def.minTier}` };
    if (s.respect < def.minRespect) return { ok: false, msg: `Du brauchst ${def.minRespect} Respekt, damit man dich ernst nimmt.` };
    if ((s.officialCooldown[id] || 0) > this.now) return { ok: false, msg: 'Nach dem letzten Versuch ist er/sie noch misstrauisch.' };
    if (useKompromat && s.kompromat < 1) return { ok: false, msg: 'Kein Kompromat vorhanden.' };
    const cost = Math.round(def.cost * (useKompromat ? 0.5 : 1));
    if (s.dirtyCash < cost) return { ok: false, msg: `Du brauchst ${fmt(cost)} in bar.` };
    const chance = this.officialChance(id, useKompromat);
    if (useKompromat) s.kompromat -= 1;
    if (Math.random() < chance) {
      s.dirtyCash -= cost;
      s.officials[id] = { loyal: useKompromat ? 55 : 75, wageMult: useKompromat ? 0.6 : 1, since: this.now };
      s.respect += 10 * def.minTier;
      const msg = `${def.person} (${def.name}) steht jetzt auf deiner Gehaltsliste.`;
      this.log(msg);
      this._emit();
      return { ok: true, msg };
    }
    s.dirtyCash -= Math.round(cost * 0.3);
    this.addHeat(10 + def.minTier * 3);
    s.officialCooldown[id] = this.now + 48;
    const msg = `${def.person} lehnt ab und meldet den Vorfall. Akte steigt.`;
    this.log(msg);
    this._emit();
    return { ok: false, msg };
  }

  dropOfficial(id) {
    const def = OFFICIALS.find((o) => o.id === id);
    if (!this.state.officials[id]) return { ok: false, msg: 'Nicht auf der Liste.' };
    delete this.state.officials[id];
    this.addHeat(4);
    const msg = `Zahlungen an ${def.person} eingestellt.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  loseRandomOfficial(chance = 1) {
    const ids = this.officialsOnPayroll();
    if (!ids.length || Math.random() > chance) return null;
    const id = pick(ids);
    delete this.state.officials[id];
    return OFFICIALS.find((o) => o.id === id)?.person || id;
  }

  // -------------------------------------------------------------------------
  // Fraktionen
  // -------------------------------------------------------------------------
  truceCost(r) {
    return Math.round(1500 * this.state.tier * (r.strength / 60) * (r.war ? 2 : 1));
  }

  rivalAction(rid, mode) {
    const s = this.state;
    const r = this.rival(rid);
    if (!r || !r.alive) return { ok: false, msg: 'Diese Gruppe gibt es nicht mehr.' };
    if (mode === 'truce') {
      const cost = this.truceCost(r);
      if (s.dirtyCash < cost) return { ok: false, msg: `Der Friedensrichter verlangt ${fmt(cost)}.` };
      s.dirtyCash -= cost;
      r.relation = Math.max(r.relation, 30);
      r.war = false;
      const msg = `Waffenstillstand mit ${r.name} über einen Friedensrichter.`;
      this.log(msg);
      this._emit();
      return { ok: true, msg };
    }
    if (mode === 'war') {
      r.war = true;
      r.relation = Math.min(r.relation, -60);
      s.respect += 20;
      const msg = `Krieg gegen ${r.name}!`;
      this.log(msg);
      this._emit();
      return { ok: true, msg };
    }
    if (mode === 'tribute') {
      if (r.tributeAt > this.now) return { ok: false, msg: 'Erst vor kurzem kassiert.' };
      const myPower = this.crewPower(this.state.crew.map((m) => m.uid)) + this.ownedKieze().length * 8;
      if (myPower < r.strength * 1.3) return { ok: false, msg: `Zu schwach: ${Math.round(myPower)} vs. ${Math.round(r.strength * 1.3)} nötig.` };
      const sum = Math.round(r.strength * 120 * s.tier);
      s.dirtyCash += sum;
      r.relation -= 15;
      r.tributeAt = this.now + 72;
      s.respect += 25;
      const msg = `${r.name} zahlt dir ${fmt(sum)} Tribut.`;
      this.log(msg);
      this._emit();
      return { ok: true, msg };
    }
    return { ok: false, msg: 'Unbekannt' };
  }

  _checkRivalCollapse() {
    this.state.rivals.forEach((r) => {
      if (!r.alive) return;
      const owns = this.state.kieze.filter((k) => k.owner === r.id).length;
      if (owns === 0 && r.strength < 40) {
        r.alive = false;
        r.war = false;
        this.state.respect += 100;
        this.log(`${r.name} ist zerschlagen. Ihre Leute laufen über oder verschwinden aus Berlin.`);
      }
    });
  }

  // daily: Wachstum & Ausbreitung (Mitternacht), sonst Angriffe (Mittag)
  _rivalAI(daily = false) {
    const s = this.state;
    s.rivals.forEach((r) => {
      if (!r.alive) return;
      const owned = s.kieze.filter((k) => k.owner === r.id);
      if (daily) r.strength = Math.min(130, r.strength + 0.3 + owned.length * 0.15);
      owned.forEach((k) => {
        const base = r.strength * 0.45 + 12 * KIEZ_DEF.get(k.id).wealth;
        if (daily) k.defense = Math.min(base, k.defense + 3);
      });
      if (daily && !r.war && r.relation > -10) r.relation -= 1;

      // Angriff auf ein Revier des Spielers
      const hostile = r.war || r.relation <= -25;
      const mine = this.ownedKieze();
      if (!daily && hostile && mine.length && Math.random() < (r.war ? 0.4 : 0.18)) {
        const homeDistricts = new Set(owned.map((k) => KIEZ_DEF.get(k.id).districtId).concat([r.district]));
        const near = mine.filter((k) => homeDistricts.has(KIEZ_DEF.get(k.id).districtId));
        const target = near.length ? pick(near) : (r.war && Math.random() < 0.3 ? pick(mine) : null);
        if (target) {
          const atk = r.strength * rnd(0.45, 1.05);
          const def = this.kiezDefense(target);
          const kd = KIEZ_DEF.get(target.id);
          if (atk > def) {
            target.guards.forEach((uid) => this.injureMember(uid, 24));
            target.guards = [];
            target.owner = r.id;
            target.rackets = [];
            target.inf = 30;
            target.defense = Math.round(r.strength * 0.3);
            r.relation -= 10;
            this.log(`ANGRIFF! ${r.name} hat ${kd.name} übernommen.`);
            if (this.cb.onToast) this.cb.onToast(`${r.name} hat ${kd.name} erobert!`, 'error');
          } else {
            target.guards.forEach((uid) => { const g = this.member(uid); if (g) this._gainXp(g, 15); });
            r.strength = Math.max(10, r.strength - 3);
            s.respect += 12;
            this.log(`${r.name} greift ${kd.name} an – deine Leute halten stand.`);
          }
        }
      }

      // Ausbreitung in unorganisierte Kieze
      if (daily && Math.random() < 0.07) {
        const dists = new Set(owned.map((k) => KIEZ_DEF.get(k.id).districtId).concat([r.district]));
        const free = s.kieze.filter((k) => !k.owner && k.inf < 50 && dists.has(KIEZ_DEF.get(k.id).districtId));
        if (free.length) {
          const k = pick(free);
          {
            k.owner = r.id;
            k.defense = Math.round(r.strength * 0.35 + 8 * KIEZ_DEF.get(k.id).wealth);
            k.inf = Math.min(k.inf, 40);
            this.log(`${r.name} breitet sich nach ${KIEZ_DEF.get(k.id).name} aus.`);
          }
        }
      }
    });
    this._recalcControl(s);
  }

  // -------------------------------------------------------------------------
  // Polizei & Justiz
  // -------------------------------------------------------------------------
  _policeDaily() {
    const s = this.state;
    const m = this.mods();
    // Razzia
    const racketKieze = this.ownedKieze().filter((k) => k.rackets.length);
    if (s.heat >= 35 && racketKieze.length) {
      const p = ((s.heat - 25) / 110) * (1 + m.policeMult);
      if (Math.random() < p) {
        const k = pick(racketKieze);
        if (Math.random() < m.raidWarn) this._raidWarning(k);
        else this._executeRaid(k);
      }
    }
    // Haftbefehl gegen den Boss
    if (s.heat >= 85 && !this.activeEvent) {
      if (m.blocksIndictment) {
        this.addHeat(-30);
        this.log('Dein Richter lässt den Haftbefehl gegen dich platzen. Akte –30.');
      } else {
        this._indictment();
      }
    }
    // Skandal: ein Beamter fliegt auf
    const ids = this.officialsOnPayroll();
    if (ids.length && Math.random() < s.heat / 900) {
      const lost = this.loseRandomOfficial();
      this.addHeat(8);
      this.log(`SKANDAL: Die Presse enthüllt Zahlungen an ${lost}. Verbindung gekappt, Akte +8.`);
      if (this.cb.onToast) this.cb.onToast(`Skandal: ${lost} ist aufgeflogen!`, 'error');
    }
  }

  _executeRaid(k) {
    const s = this.state;
    const kd = KIEZ_DEF.get(k.id);
    const rid = k.rackets.splice(Math.floor(Math.random() * k.rackets.length), 1)[0];
    const rname = RACKETS.find((r) => r.id === rid)?.name || 'Racket';
    const seized = Math.round(s.dirtyCash * 0.12);
    s.dirtyCash -= seized;
    const guard = k.guards.length ? this.member(pick(k.guards)) : null;
    if (guard) {
      this._releaseGuard(guard);
      guard.status = 'haft';
      guard.until = this.now + Math.round(72 * (1 + this.mods().jailMult));
    }
    this.addHeat(-10);
    this.log(`RAZZIA in ${kd.name}: ${rname} hochgenommen, ${fmt(seized)} beschlagnahmt${guard ? `, ${guard.name} verhaftet` : ''}.`);
    if (this.cb.onToast) this.cb.onToast(`Razzia in ${kd.name}!`, 'error');
    if (this.cb.onPolicePatrol) this.cb.onPolicePatrol(kd.districtId);
  }

  _raidWarning(k) {
    const kd = KIEZ_DEF.get(k.id);
    const cost = 1500 * this.state.tier;
    this._openEvent({
      id: 'razzia_warnung', title: 'Tipp vom Maulwurf: Razzia steht bevor', tag: 'WARNUNG',
      desc: `Dein Kontakt bei der Polizei warnt dich: Morgen früh geht eine Hundertschaft in ${kd.name} rein.`,
      choices: [
        { label: `Ware und Kasse wegschaffen (${fmt(cost)})`, canUse: (e) => e.state.dirtyCash >= cost, effect: (e) => { e.state.dirtyCash -= cost; e.addHeat(-6); return `Die Beamten finden in ${kd.name} nur leere Räume.`; } },
        { label: 'Riskieren', effect: (e) => { if (Math.random() < 0.5) { e._executeRaid(k); return `Die Razzia in ${kd.name} trifft dich.`; } return 'Die Razzia wurde kurzfristig abgesagt. Glück gehabt.'; } }
      ]
    });
  }

  _indictment() {
    const s = this.state;
    const lawyer = Math.round(20000 * s.tier);
    this._openEvent({
      id: 'anklage', title: 'Haftbefehl gegen dich', tag: 'JUSTIZ',
      desc: 'Die Staatsanwaltschaft hat genug gesammelt. Ein Haftbefehl gegen dich ist unterschrieben.',
      choices: [
        { label: `Top-Kanzlei beauftragen (${fmt(lawyer)} sauber, Akte –35)`, canUse: (e) => e.state.cleanCash >= lawyer, effect: (e) => { e.state.cleanCash -= lawyer; e.addHeat(-35); return 'Formfehler, Beweisverwertungsverbot – der Haftbefehl wird aufgehoben.'; } },
        { label: 'Untertauchen (–25 % Schwarzgeld, –40 Respekt, Akte –25)', effect: (e) => { e.state.dirtyCash = Math.round(e.state.dirtyCash * 0.75); e.state.respect = Math.max(0, e.state.respect - 40); e.addHeat(-25); return 'Du verschwindest für eine Weile ins Ausland. Deine Leute halten die Stellung.'; } },
        { label: 'Stellen (72 h Haft, –40 % Schwarzgeld, Akte auf 25)', effect: (e) => { e.state.dirtyCash = Math.round(e.state.dirtyCash * 0.6); e.state.heat = 25; e.state.jailUntil = e.now + 72; e.state.crew.forEach((c) => { c.loyal = Math.max(0, c.loyal - 15); }); return 'Du sitzt in Moabit ein. Draußen läuft das Geschäft ohne dich weiter.'; } }
      ]
    });
  }

  // -------------------------------------------------------------------------
  // Zeit
  // -------------------------------------------------------------------------
  tick(dt) {
    if (this.speed === 0 || this.activeEvent) return;
    this.hourAccumulator += dt * this.speed;
    while (this.hourAccumulator >= 1.6) {
      this.hourAccumulator -= 1.6;
      this._advanceHour();
    }
    this.eventTimer -= dt * this.speed;
    if (this.eventTimer <= 0) {
      this.eventTimer = 50 + Math.random() * 40;
      this._maybeEvent();
    }
  }

  _advanceHour() {
    const s = this.state;
    s.hour += 1;
    if (s.hour >= 24) { s.hour = 0; s.day += 1; }
    const now = this.now;
    const daily = this.getDailySummary();
    const f = 1 / 24;

    s.dirtyCash += daily.racket * f;
    s.cleanCash += daily.clean * f;
    const launder = Math.min(s.dirtyCash, daily.launderCap * f);
    if (launder > 0) {
      s.dirtyCash -= launder;
      s.cleanCash += launder * 0.85;
    }
    s.heat = clamp(s.heat + daily.heatDelta * f, 0, 100);

    // Crew: Verletzung/Haft endet
    s.crew.forEach((m) => {
      if ((m.status === 'verletzt' || m.status === 'haft') && m.until <= now) {
        const was = m.status;
        m.status = 'frei';
        this.log(`${m.name} ist wieder da (${was === 'haft' ? 'aus der U-Haft entlassen' : 'genesen'}).`);
      }
    });
    if (s.jailUntil && s.jailUntil === now) this.log(`${s.bossName} ist wieder auf freiem Fuß.`);

    // Aufträge
    const done = s.ops.filter((o) => o.endsAt <= now);
    s.ops = s.ops.filter((o) => o.endsAt > now);
    done.forEach((o) => this._resolveOp(o));

    if (s.hour === 0) this._newDay(daily);
    if (s.hour === 12 && s.tier >= 2) this._rivalAI();

    if (this.cb.onHourTick) this.cb.onHourTick(s.hour);
    this._emit();
  }

  _newDay(daily) {
    const s = this.state;
    // Löhne
    const wages = daily.crewWages;
    if (wages > 0) {
      if (s.dirtyCash + s.cleanCash >= wages) {
        this._pay(wages, false);
        s.crew.forEach((m) => { if (m.uid !== 'boss') m.loyal = Math.min(100, m.loyal + 1); });
      } else {
        s.crew.forEach((m) => { if (m.uid !== 'boss') m.loyal = Math.max(0, m.loyal - 15); });
        this.log('Kein Geld für Löhne! Die Loyalität deiner Leute sinkt.');
        // Wer gar nicht mehr loyal ist, geht
        s.crew.filter((m) => m.uid !== 'boss' && m.loyal <= 0 && m.status !== 'einsatz').forEach((m) => {
          this.removeMember(m.uid);
          this.log(`${m.name} hat die Organisation verlassen.`);
        });
      }
    }
    // Beamte
    Object.entries(s.officials).forEach(([id, o]) => {
      const def = OFFICIALS.find((x) => x.id === id);
      const w = Math.round(def.wage * (o.wageMult || 1) / 7);
      if (s.dirtyCash >= w) {
        s.dirtyCash -= w;
        o.loyal = Math.min(100, o.loyal + 1);
      } else {
        o.loyal -= 25;
        this.log(`${def.person} hat kein Geld bekommen und wird nervös.`);
        if (o.loyal <= 0) {
          delete s.officials[id];
          this.addHeat(20);
          this.log(`${def.person} packt bei den Ermittlern aus! Akte +20.`);
          if (this.cb.onToast) this.cb.onToast(`${def.person} packt aus!`, 'error');
        }
      }
    });
    s.respect += daily.respectDaily;
    if (s.recruitRefreshAt <= this.now) this.refreshRecruits(true);
    this._rivalAI(true);
    this._policeDaily();
    this._checkVictory();
    this.save();
  }

  _pay(amount, preferClean) {
    const s = this.state;
    const a = preferClean ? 'cleanCash' : 'dirtyCash';
    const b = preferClean ? 'dirtyCash' : 'cleanCash';
    const first = Math.min(s[a], amount);
    s[a] -= first;
    s[b] = Math.max(0, s[b] - (amount - first));
  }

  _checkVictory() {
    const s = this.state;
    if (s.victory) return;
    if (s.tier >= VICTORY.tier && this.ownedKieze().length >= VICTORY.kieze && VICTORY.officials.every((id) => s.officials[id])) {
      s.victory = true;
      this.log(`${s.orgName} regiert die Unterwelt Berlins.`);
      if (this.cb.onVictory) this.cb.onVictory();
    }
  }

  // -------------------------------------------------------------------------
  // Ereignisse
  // -------------------------------------------------------------------------
  _maybeEvent() {
    const pool = EVENTS.filter((ev) => !ev.when || ev.when(this));
    if (!pool.length) return;
    const ev = pick(pool);
    const data = ev.setup ? ev.setup(this) : {};
    this._openEvent({ ...ev, desc: ev.descFn ? ev.descFn(this, data) : ev.desc, data });
  }

  _openEvent(ev) {
    this.activeEvent = ev;
    if (this.cb.onEvent) this.cb.onEvent(ev);
  }

  eventChoiceUsable(choice) {
    return !choice.canUse || choice.canUse(this, this.activeEvent?.data || {});
  }

  resolveEventChoice(idx) {
    const ev = this.activeEvent;
    if (!ev) return null;
    const choice = ev.choices[idx];
    if (!choice || !this.eventChoiceUsable(choice)) return null;
    const text = choice.effect(this, ev.data || {});
    this.activeEvent = null;
    this.log(text);
    this._recalcControl(this.state);
    this._emit();
    return text;
  }

  // -------------------------------------------------------------------------
  log(msg) {
    this.state.logs.unshift(`[Tag ${this.state.day} · ${String(this.state.hour).padStart(2, '0')}:00] ${msg}`);
    if (this.state.logs.length > 60) this.state.logs.pop();
    if (this.cb.onTicker) this.cb.onTicker(msg);
  }

  selectDistrict(id) {
    if (!this.state.districts.some((d) => d.id === id)) return;
    this.state.selectedDistrictId = id;
    const cur = KIEZ_DEF.get(this.state.selectedKiezId);
    if (!cur || cur.districtId !== id) {
      const first = KIEZE.find((k) => k.districtId === id);
      if (first) this.state.selectedKiezId = first.id;
    }
    this._emit();
  }

  selectKiez(id) {
    const kd = KIEZ_DEF.get(id);
    if (!kd) return;
    this.state.selectedKiezId = id;
    this.state.selectedDistrictId = kd.districtId;
    this._emit();
  }

  _emit() {
    if (this.cb.onStateChange) this.cb.onStateChange(this.state);
  }
}
