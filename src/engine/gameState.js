import {
  TIERS, DISTRICTS, RIVALS, KIEZE, RIVAL_START_KIEZE, CREW_ROLES, CREW_NAMES, CREW_NICKS,
  CREW_OPS, RACKETS, RACKET_SLOTS, FRONTS, OFFICIALS, EVENTS, VICTORY
} from '../data/gameCatalog.js';
import {
  ATTRS, ATTR_START, ATTR_MAX, BACKGROUNDS, WEAPONS, ARMOR, VEHICLE_STATS, CONTACTS, STREET_NPCS, MISSIONS,
  TASKS, POLICE_LEVELS, RIVAL_TENSIONS, MERC_ROLES, BLACKMAIL_ROLES, DEFAULT_LOOK
} from '../data/streetCatalog.js';
import { geoToWorld } from '../data/berlinMapGeo.js';
import { SaveStore, SAVE_VERSION } from './saveStore.js';

const TIER_UPKEEP = [0, 80, 350, 1400, 4500];   // Unterschlupf, Fahrzeuge, Handys, Anwälte pro Tag
const CONTACT_BY_NPC = { dealer: 'lena_grosshandel', kiosk: 'kiosk_hassan', fahrer: 'mehmet_taxi', schrauber: 'dragan_hehler', informant: 'ivo_waffen' };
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
    this.pendingStart = null;
    this.store = callbacks.store || new SaveStore();
    this.state = this._fresh({});
  }

  // -------------------------------------------------------------------------
  // Spielstand
  // -------------------------------------------------------------------------
  _fresh(opts = {}) {
    const orgName = (opts.orgName || '').trim() || 'Kiez-Kommando';
    const bossName = (opts.bossName || '').trim() || 'Tarek';
    const homeKiezId = opts.homeKiezId || 'sonnenallee';
    const bg = BACKGROUNDS.find((b) => b.id === opts.background) || BACKGROUNDS[1];
    const attrs = {};
    ATTRS.forEach((a) => { attrs[a.id] = clamp((opts.attrs && opts.attrs[a.id] !== undefined ? opts.attrs[a.id] : ATTR_START) + (bg.attrs[a.id] || 0), 1, ATTR_MAX); });
    const weapons = { faust: 0 };
    if (bg.weapon) {
      const w = WEAPONS.find((x) => x.id === bg.weapon);
      weapons[bg.weapon] = w && w.type === 'gun' ? w.mag * 3 : 0;
    }
    const contacts = { kiosk_hassan: { trust: 0, met: 1 } };
    if (bg.contact) contacts[bg.contact] = { trust: 5, met: 1 };
    const rivalRel = {};
    RIVALS.forEach((a, i) => RIVALS.forEach((b, j) => { if (j > i) rivalRel[[a.id, b.id].sort().join('|')] = rint(-20, 20); }));
    RIVAL_TENSIONS.forEach(([a, b, v]) => { const key = [a, b].sort().join('|'); if (key in rivalRel) rivalRel[key] = v; });
    const home = KIEZ_DEF.get(homeKiezId) || KIEZ_DEF.get('sonnenallee');
    const owners = {};
    Object.entries(RIVAL_START_KIEZE).forEach(([rid, list]) => list.forEach((kid) => { owners[kid] = rid; }));
    if (owners[home.id]) delete owners[home.id];

    const rivals = RIVALS.map((r) => ({
      id: r.id, name: r.name, type: r.type, leader: r.leader, district: r.district, color: r.color, bio: r.bio,
      strength: r.strength, relation: Math.max(r.relation, -15), war: false, allied: false, alive: true, tributeAt: 0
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
      version: SAVE_VERSION,
      orgName,
      bossName,
      tier: 1,
      day: 1,
      hour: 14,
      dirtyCash: bg.cash,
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
        uid: 'boss', name: bossName, role: 'boss', kampf: 6 + attrs.kampf * 2, geschick: 6 + attrs.knacken + attrs.charisma, loyal: 100, lvl: 1, xp: 0, wage: 0, status: 'frei', until: 0, kiezId: null, task: null, type: 'boss'
      }],
      player: {
        look: { ...DEFAULT_LOOK, ...(opts.look || {}) },
        attrs,
        attrXp: {},
        background: bg.id,
        armor: 0,
        weapons,
        equipped: bg.weapon || 'faust',
        startVehicle: bg.vehicle || null,
        weaponDiscount: bg.id === 'ex_soldat' ? 0.2 : 0
      },
      contacts,
      offers: [],
      rivalRel,
      unpaidDays: 0,
      today: { tasks: 0 },
      yesterday: { tasks: 0 },
      recruits: [],
      recruitRefreshAt: 0,
      fronts: [],
      officials: {},
      officialCooldown: {},
      ops: [],
      stats: { deal: 0, raub: 0, gewalt: 0, fahren: 0, klau: 0, training: 0, crew: 0, ops: 0, arrests: 0, kiezeTaken: 0, cars: 0, missions: 0 },
      jailUntil: 0,
      weakUntil: 0,
      watchUntil: 0,
      tutorial: { step: 0, done: false, skipped: false },
      playMinutes: 0,
      victory: false,
      logs: [`${bossName}, ${bg.name}, steht allein an der ${home.name}. Wenig Geld, keine Leute – nur ein Ziel: Berlin.`]
    };
    this._recalcControl(state);
    return state;
  }

  startNewGame(opts = {}) {
    this.state = this._fresh(opts);
    this.jobCooldowns = {};
    this.activeEvent = null;
    this.activeJob = null;
    this.refreshRecruits(true);
    this._ensureOffers(true);
    this.store.currentSlot = 'auto';
    this.save('auto');
    this._emit();
  }

  hasSave() { return this.store.hasAny(); }

  save(slot) {
    const ok = this.store.save(this.state, slot);
    if (!ok && this.cb.onSaveError) this.cb.onSaveError(this.store.lastError);
    return ok;
  }

  // slot: 'auto' | '1' | '2' | '3'; ohne Angabe der zuletzt gespeicherte
  load(slot) {
    const target = slot || this.store.latestSlot();
    if (!target) return false;
    const parsed = this.store.load(target, () => this._fresh({}));
    if (!parsed) return false;
    // Bezirksdaten aus dem Katalog nachziehen (Texte können sich geändert haben)
    parsed.districts = DISTRICTS.map((d) => ({ ...d, control: 0 }));
    this.state = parsed;
    this._recalcControl(this.state);
    this.jobCooldowns = {};
    this.activeEvent = null;
    this.activeJob = null;
    this.hourAccumulator = 0;
    this._emit();
    return true;
  }

  // Haft-Folgen für die eigene Figur
  isWeak() { return this.state.weakUntil > this.now; }
  isWatched() { return this.state.watchUntil > this.now; }
  jailHoursLeft() { return Math.max(0, this.state.jailUntil - this.now); }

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
    const tasks = Math.round(this.state.crew.reduce((sum, c) => sum + (c.status === 'aufgabe' ? this.taskIncome(c) * 24 : 0), 0));
    return {
      racket, clean, launderCap, tasks,
      crewWages: Math.round(crewWages), officialWages: Math.round(officialWages),
      upkeep: this.upkeepCost(), overhead: this.overheadCost(),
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

  // Keine harte Grenze: jede Stufe hat eine Kernmannschaft, darüber kostet Organisation extra
  maxCrew() { return Infinity; }
  coreCrew() { return this.tier().maxCrew + (this.state.tier === 1 ? 3 : 0); }
  overheadCost() {
    const over = Math.max(0, this.state.crew.length - this.coreCrew());
    return Math.round(over * 45 * this.state.tier);
  }
  upkeepCost() { return TIER_UPKEEP[this.state.tier - 1] || 0; }
  policeLevel() { return POLICE_LEVELS[this.state.tier] || POLICE_LEVELS[1]; }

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
  // Spielfigur: Eigenschaften, Waffen, Fahrzeuge
  // -------------------------------------------------------------------------
  attr(id) { return this.state.player.attrs[id] || ATTR_START; }
  background() { return BACKGROUNDS.find((b) => b.id === this.state.player.background) || BACKGROUNDS[1]; }
  maxHp() { return 100 + (this.attr('ausdauer') - 3) * 8; }
  meleeMult() { return (1 + (this.attr('kampf') - 3) * 0.07) * (this.isWeak() ? 0.7 : 1); }
  driveMult() { return 1 + (this.attr('fahren') - 3) * 0.03; }
  footMult() { return (1 + (this.attr('ausdauer') - 3) * 0.015) * (this.isWeak() ? 0.8 : 1); }
  crackMult() { return Math.max(0.3, 1 - (this.attr('knacken') - 3) * 0.06); }
  alarmChance() { return clamp(0.55 - this.attr('knacken') * 0.035, 0.05, 0.6); }
  charismaDiscount() {
    return clamp((this.attr('charisma') - 3) * 0.02 + (this.state.player.background === 'betrueger' ? 0.15 : 0), 0, 0.4);
  }
  attrXpNeed(id) { return 60 + this.attr(id) * 25; }

  gainAttrXp(id, xp) {
    const p = this.state.player;
    if (!(id in p.attrs)) return;
    p.attrXp[id] = (p.attrXp[id] || 0) + xp;
    while (p.attrs[id] < ATTR_MAX && p.attrXp[id] >= this.attrXpNeed(id)) {
      p.attrXp[id] -= this.attrXpNeed(id);
      p.attrs[id] += 1;
      const name = ATTRS.find((a) => a.id === id)?.name || id;
      this.log(`Du wirst besser: ${name} jetzt ${p.attrs[id]}.`);
      if (this.cb.onToast) this.cb.onToast(`${name} steigt auf ${p.attrs[id]}!`, 'success');
      if (id === 'kampf') { const b = this.member('boss'); if (b) b.kampf += 2; }
    }
  }

  weaponDef(id) { return WEAPONS.find((w) => w.id === id); }
  equippedWeapon() { return this.weaponDef(this.state.player.equipped) || WEAPONS[0]; }
  ownedWeapons() { return WEAPONS.filter((w) => w.id in this.state.player.weapons); }
  ammo(id) { return this.state.player.weapons[id] || 0; }
  canBuyGuns() { return Boolean(this.state.contacts.ivo_waffen); }
  weaponPrice(def) { return Math.round(def.price * (1 - this.state.player.weaponDiscount)); }
  ammoPrice(def) { return Math.round(def.ammoPrice * (1 - this.state.player.weaponDiscount)); }

  equip(id) {
    if (!(id in this.state.player.weapons)) return { ok: false, msg: 'Diese Waffe hast du nicht.' };
    this.state.player.equipped = id;
    this._emit();
    return { ok: true, msg: `${this.weaponDef(id).name} gezogen.` };
  }

  cycleWeapon(dir = 1) {
    const list = this.ownedWeapons();
    const i = list.findIndex((w) => w.id === this.state.player.equipped);
    const next = list[(i + dir + list.length) % list.length];
    return this.equip(next.id);
  }

  buyWeapon(id) {
    const s = this.state;
    const def = this.weaponDef(id);
    if (!def) return { ok: false, msg: 'Unbekannt' };
    if (id in s.player.weapons) return { ok: false, msg: 'Hast du schon.' };
    if (s.tier < def.minTier) return { ok: false, msg: `Erst ab Stufe ${def.minTier}` };
    if (def.type === 'gun' && !this.canBuyGuns()) return { ok: false, msg: 'Für Schusswaffen brauchst du Kontakt zu Ivo (Waffenhändler).' };
    const price = this.weaponPrice(def);
    if (s.dirtyCash < price) return { ok: false, msg: `Du brauchst ${fmt(price)}.` };
    s.dirtyCash -= price;
    s.player.weapons[id] = def.type === 'gun' ? def.mag * 2 : 0;
    s.player.equipped = id;
    this.log(`${def.name} gekauft.`);
    this._emit();
    return { ok: true, msg: `${def.name} gekauft und gezogen.` };
  }

  buyAmmo(id) {
    const s = this.state;
    const def = this.weaponDef(id);
    if (!def || def.type !== 'gun' || !(id in s.player.weapons)) return { ok: false, msg: 'Nicht möglich.' };
    const price = this.ammoPrice(def);
    if (s.dirtyCash < price) return { ok: false, msg: `Du brauchst ${fmt(price)}.` };
    s.dirtyCash -= price;
    s.player.weapons[id] += def.mag * 2;
    this._emit();
    return { ok: true, msg: `+${def.mag * 2} Schuss für ${def.name}.` };
  }

  spendAmmo(id, n = 1) {
    const w = this.state.player.weapons;
    if (id in w) w[id] = Math.max(0, w[id] - n);
  }

  buyGear(id) {
    const s = this.state;
    const def = ARMOR.find((a) => a.id === id);
    if (!def) return { ok: false, msg: 'Unbekannt' };
    if (s.tier < def.minTier) return { ok: false, msg: `Erst ab Stufe ${def.minTier}` };
    if (s.dirtyCash < def.price) return { ok: false, msg: `Du brauchst ${fmt(def.price)}.` };
    if (def.armor && s.player.armor >= def.armor) return { ok: false, msg: 'Deine Weste ist noch intakt.' };
    s.dirtyCash -= def.price;
    if (def.armor) s.player.armor = def.armor;
    this._emit();
    return { ok: true, msg: `${def.name} gekauft.`, heal: def.heal || 0 };
  }

  vehicleStolen(type, police = false) {
    const s = this.state;
    s.stats.cars += 1;
    this.gainAttrXp('knacken', type === 'sports' || type === 'police' ? 22 : (type === 'bike' || type === 'scooter' ? 4 : 10));
    this.addHeat(0.3);
    if (police) this.addWanted(2);
  }

  vehicleValue(type) {
    const v = VEHICLE_STATS[type];
    if (!v) return 0;
    const bg = this.state.player.background === 'autoknacker' ? 1.25 : 1;
    return Math.round(v.value * bg * (1 + (this.attr('knacken') - 3) * 0.03) * (1 + (this.state.tier - 1) * 0.1));
  }

  sellVehicle(type) {
    const val = this.vehicleValue(type);
    if (!val) return { ok: false, msg: 'Das nimmt dir keiner ab.' };
    this.state.dirtyCash += val;
    this.state.respect += 2;
    this.gainAttrXp('knacken', 6);
    const msg = `${VEHICLE_STATS[type].name} beim Hehler verkauft: +${fmt(val)}`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  // -------------------------------------------------------------------------
  // Aufträge: Kontakte, Leute auf der Straße, Auftragsliste
  // -------------------------------------------------------------------------
  missionTpl(id) { return MISSIONS.find((m) => m.id === id); }
  contactDef(id) { return CONTACTS.find((c) => c.id === id); }
  offer(uid) { return this.state.offers.find((o) => o.uid === uid); }
  openOffers() { return this.state.offers.filter((o) => o.status === 'neu' || o.status === 'angenommen'); }

  meetContact(id, quiet = false) {
    const s = this.state;
    if (!id || s.contacts[id]) return false;
    const def = this.contactDef(id);
    if (!def) return false;
    s.contacts[id] = { trust: 0, met: s.day };
    if (!quiet) {
      this.log(`Neuer Kontakt: ${def.name} (${def.role}).`);
      if (this.cb.onToast) this.cb.onToast(`Neuer Kontakt: ${def.name}, ${def.role}`, 'success');
    }
    return true;
  }

  _makeOffer(tpl, source, kiezId) {
    const s = this.state;
    const o = {
      uid: `o_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5)}`,
      tplId: tpl.id,
      sourceKind: source.kind,
      sourceId: source.id,
      sourceName: source.name,
      kiezId: kiezId || s.homeKiezId,
      status: 'neu',
      createdAt: this.now,
      expiresAt: this.now + rint(30, 60),
      payMult: Math.round(rnd(0.85, 1.3) * 100) / 100,
      result: ''
    };
    s.offers.unshift(o);
    // Liste begrenzen: alte, abgeschlossene Einträge zuerst entfernen
    const finished = s.offers.filter((x) => !['neu', 'angenommen', 'aktiv'].includes(x.status));
    if (finished.length > 40) {
      const drop = new Set(finished.slice(40).map((x) => x.uid));
      s.offers = s.offers.filter((x) => !drop.has(x.uid));
    }
    return o;
  }

  _pickTpl(pool) {
    const open = new Set(this.openOffers().map((o) => o.tplId));
    const ok = pool.map((id) => this.missionTpl(id)).filter((t) => t && t.minTier <= this.state.tier && !open.has(t.id));
    if (ok.some((t) => t.steps.some((st) => st.toKiez === 'rival')) && !this.state.kieze.some((k) => k.owner && k.owner !== 'player')) {
      return pick(ok.filter((t) => !t.steps.some((st) => st.toKiez === 'rival'))) || null;
    }
    return ok.length ? pick(ok) : null;
  }

  // Wo ein Kontakt-Auftrag spielt: meist im Heimatkiez, sonst in freien Kiezen desselben Bezirks
  // oder dort, wo man schon Fuß gefasst hat – so wächst Einfluss auch außerhalb des Heimatkiezes
  _offerKiez() {
    const s = this.state;
    if (Math.random() < 0.5) return s.homeKiezId;
    const homeDist = KIEZ_DEF.get(s.homeKiezId)?.districtId;
    const free = s.kieze.filter((k) => k.id !== s.homeKiezId && !k.owner);
    const near = free.filter((k) => k.inf > 0 || KIEZ_DEF.get(k.id).districtId === homeDist);
    // Gibt es nahe nichts Freies mehr, schicken die Kontakte einen in den nächsten freien Kiez der Stadt
    const cand = near.length ? near : (free.length ? [free.sort((a, b) => b.inf - a.inf)[0]] : []);
    const own = s.kieze.filter((k) => k.owner === 'player' && k.id !== s.homeKiezId);
    const all = cand.concat(own);
    return all.length ? pick(all).id : s.homeKiezId;
  }

  // Kontakte melden sich mit neuen Aufträgen
  _ensureOffers(force = false) {
    const s = this.state;
    Object.keys(s.contacts).forEach((cid) => {
      const def = this.contactDef(cid);
      if (!def || def.minTier > s.tier) return;
      if (def.needsOfficial && !s.officials[def.needsOfficial]) return;
      const mine = this.openOffers().filter((o) => o.sourceId === cid).length;
      if (mine >= 2) return;
      if (!force && Math.random() > (mine === 0 ? 0.1 : 0.03)) return;
      const tpl = this._pickTpl(def.pool);
      if (!tpl) return;
      this._makeOffer(tpl, { kind: 'kontakt', id: cid, name: `${def.name} (${def.role})` }, this._offerKiez());
      if (!force && this.cb.onToast) this.cb.onToast(`📱 ${def.name}: neuer Auftrag „${tpl.name}“`, 'info');
    });
  }

  // Jemand auf der Straße spricht dich an
  streetOffer(npcId, kiezId) {
    const npc = STREET_NPCS.find((n) => n.id === npcId);
    if (!npc) return null;
    const tpl = this._pickTpl(npc.pool);
    if (!tpl) return null;
    const o = this._makeOffer(tpl, { kind: 'strasse', id: npc.id, name: npc.name }, kiezId);
    const introduce = CONTACT_BY_NPC[npc.id];
    const kd = KIEZ_DEF.get(o.kiezId);
    this._openEvent({
      id: 'angebot', tag: 'ANGEBOT', title: `${npc.name}: „${tpl.name}“`,
      desc: `${tpl.desc}\n\nOrt: ${kd ? kd.name : 'hier'} · Belohnung etwa ${fmt(this.offerPay(o))}${tpl.reward.respect ? ` · +${tpl.reward.respect} Respekt` : ''}${tpl.timeLimit ? ` · Zeitlimit ${tpl.timeLimit} s` : ''}`,
      choices: [
        { label: 'Annehmen und sofort los', canUse: (e) => !e.activeJob && !e.isJailed(), effect: (e) => { o.status = 'angenommen'; e.meetContact(introduce); e.pendingStart = o.uid; return `Auftrag angenommen: ${tpl.name}.`; } },
        { label: 'Annehmen, später erledigen', effect: (e) => { o.status = 'angenommen'; e.meetContact(introduce); return `„${tpl.name}“ steht in deiner Auftragsliste.`; } },
        { label: 'Ablehnen', effect: () => { o.status = 'abgelehnt'; return `Du lässt ${npc.name} stehen.`; } }
      ]
    });
    return o;
  }

  offerPay(o) {
    const tpl = this.missionTpl(o.tplId);
    if (!tpl) return 0;
    const kd = KIEZ_DEF.get(o.kiezId);
    const wf = kd ? wealthFactor(kd.wealth) : 1;
    let mult = 1;
    const bgId = this.state.player.background;
    if (bgId === 'dealer' && tpl.cat === 'deal') mult += 0.25;
    return Math.round(((tpl.reward.dirty || 0) + (tpl.reward.clean || 0)) * wf * o.payMult * mult * (1 + (this.state.tier - 1) * 0.12));
  }

  acceptOffer(uid) {
    const o = this.offer(uid);
    if (!o || o.status !== 'neu') return { ok: false, msg: 'Nicht mehr verfügbar.' };
    o.status = 'angenommen';
    o.expiresAt = Math.max(o.expiresAt, this.now + 24);
    this._emit();
    return { ok: true, msg: `Angenommen: ${this.missionTpl(o.tplId).name}` };
  }

  declineOffer(uid) {
    const o = this.offer(uid);
    if (!o || (o.status !== 'neu' && o.status !== 'angenommen')) return { ok: false, msg: 'Nicht möglich.' };
    const was = o.status;
    o.status = 'abgelehnt';
    const c = this.state.contacts[o.sourceId];
    if (c && was === 'angenommen') c.trust = Math.max(0, c.trust - 2);
    this._emit();
    return { ok: true, msg: 'Auftrag abgelehnt.' };
  }

  canStartMission(uid) {
    const o = this.offer(uid);
    if (!o || (o.status !== 'neu' && o.status !== 'angenommen')) return { ok: false, msg: 'Auftrag nicht verfügbar.' };
    const tpl = this.missionTpl(o.tplId);
    if (!tpl) return { ok: false, msg: 'Unbekannter Auftrag' };
    if (this.activeJob) return { ok: false, msg: 'Du bist schon auf einem Auftrag.' };
    if (this.isJailed()) return { ok: false, msg: 'Du sitzt in U-Haft.' };
    if (tpl.steps.some((st) => st.toKiez === 'rival') && !this.state.kieze.some((k) => k.owner && k.owner !== 'player')) {
      return { ok: false, msg: 'Kein feindliches Revier mehr übrig.' };
    }
    return { ok: true, offer: o, tpl };
  }

  startMission(uid) {
    const c = this.canStartMission(uid);
    if (!c.ok) return c;
    c.offer.status = 'aktiv';
    const job = { ...c.tpl, uid, name: c.tpl.name };
    this.activeJob = { uid, job, started: performance.now() };
    this._emit();
    return { ok: true, job, offer: c.offer };
  }

  // Überfall durch Rivalen auf offener Straße (kein Listeneintrag)
  ambushJob(rivalId) {
    const r = this.rival(rivalId);
    if (!r || this.activeJob || this.isJailed()) return null;
    const t = this.state.tier;
    const job = {
      id: 'ambush', uid: 'ambush', cat: 'gewalt', name: `Überfall: ${r.name}`, desc: '',
      steps: [{ type: 'fight', enemies: { count: 1 + t, hp: 55 + t * 12, weapon: t >= 3 ? 'pistole' : (t >= 2 ? 'messer' : 'faust') }, rival: true, text: `Leute von ${r.name} greifen dich an!` }],
      reward: { dirty: 250 * t, respect: 12, rivalHit: 3 }
    };
    this.activeJob = { uid: 'ambush', job, rivalId, started: performance.now() };
    return job;
  }

  // Crew, die den Boss begleitet: Leibwache zuerst, dann freie Leute (ab Stufe 2)
  escortsFor(job) {
    if (!job.steps.some((st) => st.type === 'fight')) return [];
    const max = Math.min(4, 1 + this.state.tier);
    const guards = this.state.crew.filter((m) => m.status === 'aufgabe' && m.task === 'leibwache');
    const free = this.state.tier >= 2 ? this.state.crew.filter((m) => m.uid !== 'boss' && m.status === 'frei') : [];
    return guards.concat(free.sort((a, b) => b.kampf - a.kampf))
      .slice(0, max)
      .map((m) => ({ uid: m.uid, name: m.name, kampf: m.kampf, weapon: this.state.tier >= 3 || m.role === 'vollstrecker' ? 'pistole' : 'faust' }));
  }

  completeMission(uid, kiezId, escorts = []) {
    const run = this.activeJob;
    this.activeJob = null;
    if (!run) return null;
    const job = run.job;
    const s = this.state;
    const o = uid === 'ambush' ? null : this.offer(uid);
    const k = kiezId ? this.kiez(kiezId) : null;
    const kd = kiezId ? KIEZ_DEF.get(kiezId) : null;
    const r = job.reward;
    let dirty = o ? this.offerPay(o) - Math.round((r.clean || 0) * (kd ? wealthFactor(kd.wealth) : 1) * o.payMult) : (r.dirty || 0);
    if (job.cat === 'raub' && s.nextRaubBonus > 1) {
      dirty = Math.round(dirty * s.nextRaubBonus);
      s.nextRaubBonus = 1;
    }
    dirty = Math.max(0, dirty);
    const clean = r.clean ? Math.round(r.clean * (o ? o.payMult : 1)) : 0;
    let respect = r.respect || 0;
    if (s.player.background === 'schlaeger' && job.cat === 'gewalt') respect = Math.round(respect * 1.2);
    s.dirtyCash += dirty;
    s.cleanCash += clean;
    s.respect += respect;
    s.stats[job.cat] = (s.stats[job.cat] || 0) + 1;
    s.stats.missions += 1;
    const dist = kd ? s.districts.find((d) => d.id === kd.districtId) : null;
    const heatBase = { raub: 3, gewalt: 2.2, klau: 1.5, deal: 1.2, fahren: 0.6, training: 0, crew: 1.5 }[job.cat] ?? 1;
    this.addHeat(heatBase * (dist ? dist.policeIntensity : 1));
    if (r.heat) this.addHeat(r.heat);

    const parts = [];
    if (dirty) parts.push(`+${fmt(dirty)}`);
    if (clean) parts.push(`+${fmt(clean)} sauber`);
    if (respect) parts.push(`+${respect} Respekt`);
    if (r.heat) parts.push(`Akte ${r.heat}`);
    if (r.kompromat) { s.kompromat += r.kompromat; parts.push('+1 Kompromat'); }
    if (r.attr) Object.entries(r.attr).forEach(([a, v]) => { s.player.attrs[a] = Math.min(ATTR_MAX, s.player.attrs[a] + v); parts.push(`${ATTRS.find((x) => x.id === a).name} +${v}`); });
    if (r.xp) Object.entries(r.xp).forEach(([a, v]) => this.gainAttrXp(a, v));
    if (r.weaponDiscount) { s.player.weaponDiscount = Math.min(0.4, s.player.weaponDiscount + 0.1); parts.push('Ivo gibt dir Rabatt'); }
    if (r.recruits && (!r.recruits.chance || Math.random() < r.recruits.chance)) {
      for (let i = 0; i < r.recruits.count; i++) {
        const m = this._addMember(r.recruits.role, { type: job.cat === 'crew' ? 'uebernommen' : 'normal', loyal: rint(55, 75) });
        parts.push(`${m.name} schließt sich an`);
      }
    }
    if (k) {
      if (k.owner === null || k.owner === 'player') {
        const before = k.inf;
        k.inf = clamp(k.inf + (r.inf || 0), 0, 100);
        if (k.inf > before) parts.push(`Einfluss ${kd.name} ${Math.round(k.inf)}%`);
      } else {
        const rv = this.rival(k.owner);
        const hit = (r.inf || 0) * 0.6 + (r.rivalHit || 0);
        k.defense = Math.max(0, k.defense - hit);
        if (r.breakDefense) k.defense = Math.round(k.defense * 0.35);
        if (rv) {
          rv.strength = Math.max(10, rv.strength - (r.rivalHit || 0) * 0.5);
          rv.relation = Math.max(-100, rv.relation - 8);
        }
        parts.push(`Verteidigung ${kd.name} ↓ ${Math.round(k.defense)}`);
        if (k.defense <= 2 && s.tier >= 2) {
          this._takeKiez(k, rv);
          parts.push(`${kd.name} erobert!`);
        }
      }
    }
    if (run.rivalId) {
      const rv = this.rival(run.rivalId);
      if (rv) rv.strength = Math.max(10, rv.strength - 2);
    }
    escorts.forEach((e) => {
      const m = this.member(e.uid);
      if (m) this._gainXp(m, 15);
    });
    if (o) {
      o.status = 'erledigt';
      o.doneAt = this.now;
      o.result = parts.join(' · ');
      const c = s.contacts[o.sourceId];
      if (c) {
        c.trust += 3;
        // Zufriedene Kontakte stellen dich anderen vor
        if (Math.random() < 0.35) {
          const unmet = CONTACTS.filter((x) => !s.contacts[x.id] && x.minTier <= s.tier && !x.needsOfficial);
          if (unmet.length) this.meetContact(pick(unmet).id);
        }
      }
    }
    const msg = `${job.name}: ${parts.join(' · ')}`;
    this.log(msg);
    this._recalcControl(s);
    this._emit();
    return msg;
  }

  failMission(uid, reason) {
    const run = this.activeJob;
    this.activeJob = null;
    const job = run ? run.job : null;
    const o = uid && uid !== 'ambush' ? this.offer(uid) : null;
    if (o) {
      if (reason === 'abgebrochen') o.status = 'angenommen';
      else { o.status = 'gescheitert'; o.result = reason; o.doneAt = this.now; }
      const c = this.state.contacts[o.sourceId];
      if (c && reason !== 'abgebrochen') c.trust = Math.max(0, c.trust - 1);
    }
    this.state.respect = Math.max(0, this.state.respect - (reason === 'abgebrochen' ? 1 : 3));
    const msg = `${job ? job.name : 'Auftrag'} ${reason === 'abgebrochen' ? 'abgebrochen' : `gescheitert: ${reason}`}`;
    this.log(msg);
    this._emit();
    return msg;
  }

  _expireOffers() {
    this.state.offers.forEach((o) => {
      if ((o.status === 'neu' || o.status === 'angenommen') && o.expiresAt <= this.now) {
        o.status = 'abgelaufen';
        o.doneAt = this.now;
      }
    });
  }

  addWanted(stars) {
    if (stars > 0 && this.isWatched()) stars *= 1.5;
    this.state.wanted = clamp(this.state.wanted + stars, 0, 5);
    if (stars > 0) this.addHeat(stars * 1.2);
  }

  decayWanted(amount) {
    if (this.state.wanted <= 0) return;
    const m = this.mods();
    this.state.wanted = Math.max(0, this.state.wanted - amount * (1 + m.wantedDecay) * this.policeLevel().decay);
  }

  addHeat(v) {
    const m = this.mods();
    const val = v > 0 ? v * (1 + m.heatGrowth) * this.policeLevel().heatMult * (this.isWatched() ? 1.4 : 1) : v;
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
    // Schusswaffe und Weste werden eingezogen
    const eq = this.weaponDef(s.player.equipped);
    let lost = '';
    if (eq && eq.type === 'gun') {
      delete s.player.weapons[eq.id];
      s.player.equipped = 'faust';
      lost = `, ${eq.name} eingezogen`;
    }
    s.player.armor = 0;
    if (this.activeJob) this.failMission(this.activeJob.uid, 'Festnahme');
    const msg = `FESTNAHME! ${fmt(seized)} Schwarzgeld beschlagnahmt${lost}, ${hours} h U-Haft.`;
    this.log(msg);
    this._emit();
    return msg;
  }

  _bossReleased() {
    const s = this.state;
    s.weakUntil = this.now + 36;
    s.watchUntil = this.now + 72;
    s.wanted = 0;
    this.log(`${s.bossName} ist wieder draußen – ausgezehrt und unter Beobachtung (3 Tage).`);
    if (this.cb.onBossReleased) this.cb.onBossReleased();
  }

  bossKnockedOut() {
    const s = this.state;
    const lost = Math.round(s.dirtyCash * 0.1);
    s.dirtyCash -= lost;
    s.respect = Math.max(0, s.respect - 8);
    s.wanted = 0;
    if (this.activeJob) this.failMission(this.activeJob.uid, 'Du wurdest niedergeschlagen');
    const msg = `Im Krankenhaus aufgewacht. ${fmt(lost)} sind weg.`;
    this.log(msg);
    this._emit();
    return msg;
  }

  injureMember(uid, hours = 24) {
    const m = this.member(uid);
    if (!m || m.uid === 'boss') return;
    this._takeOut(m, 'verletzt', hours);
  }

  // Mitglied fällt aus (Haft/Verletzung): Aufgabe und Revier merken, damit es danach weitermacht
  _takeOut(m, status, hours) {
    if (!m || m.uid === 'boss') return;
    if (m.task || m.status === 'wache') {
      m.lastTask = m.task || 'wache';
      m.lastKiez = m.kiezId;
    }
    this._releaseGuard(m);
    m.status = status;
    m.task = null;
    m.until = this.now + Math.round(hours);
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
      status: 'frei', until: 0, kiezId: null, task: null, type: 'normal'
    };
  }

  _addMember(roleId, opts = {}) {
    const m = this.makeRecruit(roleId);
    delete m.cost;
    m.type = opts.type || 'normal';
    if (opts.loyal !== undefined) m.loyal = opts.loyal;
    if (opts.wageMult) m.wage = Math.round(m.wage * opts.wageMult);
    if (opts.boost) { m.kampf += opts.boost; m.geschick += Math.round(opts.boost / 2); }
    if (this.state.player.background === 'tuersteher') m.loyal = Math.min(100, m.loyal + 10);
    this.state.crew.push(m);
    return m;
  }

  recruitCost(r) { return Math.round(r.cost * (1 - this.charismaDiscount())); }

  // Söldner: sofort einsatzbereit und stark, aber teuer und nur dem Geld treu
  mercCost(roleId) {
    const role = CREW_ROLES.find((r) => r.id === roleId);
    return { upfront: Math.round(role.cost * 0.5 * (1 + (this.state.tier - 1) * 0.3)), wage: Math.round(role.wage * 2.6 * (1 + (this.state.tier - 1) * 0.2)) };
  }

  hireMerc(roleId) {
    const s = this.state;
    const role = CREW_ROLES.find((r) => r.id === roleId);
    if (!role || !MERC_ROLES.includes(roleId)) return { ok: false, msg: 'Nicht verfügbar.' };
    if (s.tier < role.minTier) return { ok: false, msg: `Erst ab Stufe ${role.minTier}` };
    const c = this.mercCost(roleId);
    if (s.dirtyCash < c.upfront) return { ok: false, msg: `Handgeld: ${fmt(c.upfront)}` };
    s.dirtyCash -= c.upfront;
    const m = this._addMember(roleId, { type: 'soeldner', loyal: 40, boost: 6 + s.tier * 2 });
    m.wage = c.wage;
    m.name = `${m.name.split(' ')[0]} „Söldner“`;
    const msg = `${m.name} (${role.name}) arbeitet für dich – solange das Geld stimmt (${fmt(c.wage)}/Tag).`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  // Erpressung: Spezialisten mit Kompromat zwingen
  blackmailRecruit(roleId) {
    const s = this.state;
    const role = CREW_ROLES.find((r) => r.id === roleId);
    if (!role || !BLACKMAIL_ROLES.includes(roleId)) return { ok: false, msg: 'Nicht verfügbar.' };
    if (s.kompromat < 1) return { ok: false, msg: 'Du brauchst Kompromat (Aufträge, Spionage-Aufgabe, Ereignisse).' };
    s.kompromat -= 1;
    const m = this._addMember(roleId, { type: 'erpresst', loyal: 30, wageMult: 0.3, boost: 2 });
    const msg = `${m.name} (${role.name}) arbeitet jetzt für dich – nicht freiwillig. Behalte ihn im Auge.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  // Übernahme einer geschwächten Gruppe: Reviere und Leute wechseln die Seite
  myPower() {
    return this.crewPower(this.state.crew.filter((m) => m.status !== 'haft').map((m) => m.uid)) + this.ownedKieze().length * 8;
  }

  absorbCost(r) { return Math.round(r.strength * 180 * this.state.tier); }
  canAbsorb(r) { return this.state.tier >= 3 && r.alive && this.myPower() >= r.strength * 1.6; }

  absorbRival(rid) {
    const s = this.state;
    const r = this.rival(rid);
    if (!r || !r.alive) return { ok: false, msg: 'Diese Gruppe gibt es nicht mehr.' };
    if (s.tier < 3) return { ok: false, msg: 'Übernahmen erst als Straßenbande (Stufe 3).' };
    if (!this.canAbsorb(r)) return { ok: false, msg: `Zu schwach: Stärke ${Math.round(this.myPower())}, nötig ${Math.round(r.strength * 1.6)}.` };
    const cost = this.absorbCost(r);
    if (s.dirtyCash < cost) return { ok: false, msg: `Abfindungen für die Anführer: ${fmt(cost)}` };
    s.dirtyCash -= cost;
    const n = clamp(Math.round(r.strength / 12), 2, 8);
    const roles = ['schlaeger', 'dealer', 'laeufer', 'fahrer', 'vollstrecker'].filter((id) => CREW_ROLES.find((x) => x.id === id).minTier <= s.tier);
    for (let i = 0; i < n; i++) this._addMember(pick(roles), { type: 'uebernommen', loyal: rint(40, 60) });
    let taken = 0;
    s.kieze.filter((k) => k.owner === r.id).forEach((k) => {
      k.owner = 'player'; k.inf = 70; k.guards = []; k.defense = 0; taken += 1;
    });
    r.alive = false;
    r.war = false;
    r.allied = false;
    s.respect += 80 + r.strength;
    s.stats.kiezeTaken += taken;
    // Verbündete der übernommenen Gruppe sind empört
    s.rivals.forEach((x) => { if (x.alive && this.rivalRel(x.id, r.id) >= 45) x.relation -= 25; });
    this._recalcControl(s);
    const msg = `ÜBERNAHME: ${r.name} gehört jetzt zu ${s.orgName}. ${n} Leute laufen über${taken ? `, ${taken} Kieze wechseln die Seite` : ''}.`;
    this.log(msg);
    this._emit();
    return { ok: true, msg };
  }

  // -------------------------------------------------------------------------
  // Dauer-Aufgaben der Crew
  // -------------------------------------------------------------------------
  taskDef(id) { return TASKS.find((t) => t.id === id); }

  assignTask(uid, taskId, kiezId) {
    const s = this.state;
    const m = this.member(uid);
    const def = this.taskDef(taskId);
    if (!m || !def || m.uid === 'boss') return { ok: false, msg: 'Nicht möglich.' };
    if (m.status === 'haft' || m.status === 'verletzt' || m.status === 'einsatz') return { ok: false, msg: `${m.name} ist nicht verfügbar.` };
    if (s.tier < def.minTier) return { ok: false, msg: `${def.name} erst ab Stufe ${def.minTier}` };
    const kid = def.noKiez ? null : (kiezId || m.kiezId || s.selectedKiezId);
    const k = kid ? this.kiez(kid) : null;
    if (def.ownOnly && (!k || k.owner !== 'player')) return { ok: false, msg: `${def.name} nur in eigenen Revieren.` };
    this.clearTask(uid, true);
    if (taskId === 'wache') return this.assignGuard(uid, kid);
    m.status = 'aufgabe';
    m.task = taskId;
    m.kiezId = kid;
    this._emit();
    return { ok: true, msg: `${m.name}: ${def.name}${k ? ` in ${KIEZ_DEF.get(kid).name}` : ''}.` };
  }

  clearTask(uid, quiet = false) {
    const m = this.member(uid);
    if (!m) return { ok: false, msg: 'Nicht möglich.' };
    if (m.status === 'wache') this._releaseGuard(m);
    if (m.status === 'wache' || m.status === 'aufgabe') m.status = 'frei';
    m.task = null;
    if (m.status === 'frei') m.kiezId = null;
    if (!quiet) this._emit();
    return { ok: true, msg: `${m.name} ist wieder frei.` };
  }

  // Erwartetes Einkommen einer Aufgabe pro Stunde
  taskIncome(m) {
    const def = this.taskDef(m.task);
    if (!def || !def.income) return 0;
    const sk = m[def.skill] * (1 + (m.lvl - 1) * 0.1);
    let mult = 0.6 + sk / 25;
    if (m.kiezId) {
      const k = this.kiez(m.kiezId);
      const kd = KIEZ_DEF.get(m.kiezId);
      mult *= wealthFactor(kd.wealth);
      if (k.owner === 'player') mult *= 1.25;
      else if (k.owner) mult *= 0.75;
      if (def.racket && k.rackets.includes(def.racket)) mult *= 1.4;
      const dist = this.state.districts.find((d) => d.id === kd.districtId);
      if (dist) mult *= dist.dirtyYield || 1;
    }
    return (def.income * mult) / 4;
  }

  _runTasks() {
    const s = this.state;
    const pl = this.policeLevel();
    let income = 0;
    s.crew.forEach((m) => {
      if (m.status !== 'aufgabe') return;
      const def = this.taskDef(m.task);
      if (!def) return;
      const k = m.kiezId ? this.kiez(m.kiezId) : null;
      const kd = m.kiezId ? KIEZ_DEF.get(m.kiezId) : null;
      const dist = kd ? s.districts.find((d) => d.id === kd.districtId) : null;
      const pol = dist ? dist.policeIntensity : 1;
      const inc = this.taskIncome(m);
      income += inc;
      if (def.heat) this.addHeat(def.heat * 0.5 * pol);
      this._gainXp(m, m.task === 'training' ? 4 : 1);
      // Einfluss im Kiez wächst durch Präsenz
      if (k && !k.owner && (m.task === 'dealen' || m.task === 'schutzgeld')) k.inf = clamp(k.inf + 0.15, 0, 100);
      // Ärger in fremden Revieren
      if (k && k.owner && k.owner !== 'player') {
        const r = this.rival(k.owner);
        if (r) r.relation = Math.max(-100, r.relation - 0.15);
        if (Math.random() < 0.012) {
          this.injureMember(m.uid, 24);
          this.log(`${m.name} wurde in ${kd.name} von Leuten von ${r ? r.name : 'Rivalen'} zusammengeschlagen.`);
          return;
        }
      }
      // Festnahme / Verletzung
      const risk = def.risk * 0.35 * pol * pl.raidMult * Math.max(0.3, 1 - m.geschick / 60);
      if (Math.random() < risk) {
        this._takeOut(m, 'haft', 48 * (1 + this.mods().jailMult));
        this.log(`${m.name} wurde bei „${def.name}“ festgenommen.`);
        if (this.cb.onToast) this.cb.onToast(`${m.name} festgenommen!`, 'error');
        return;
      }
      if (def.injury && Math.random() < def.injury) {
        this.injureMember(m.uid, 24);
        this.log(`${m.name} wurde bei „${def.name}“ verletzt.`);
        return;
      }
      if (m.task === 'anwerben' && Math.random() < 0.03 && s.recruits.length < 8) {
        const roles = CREW_ROLES.filter((r) => r.minTier <= Math.max(2, s.tier));
        s.recruits.push(this.makeRecruit(pick(roles).id));
        this.log(`${m.name} hat jemanden gefunden, der mitmachen will.`);
      }
      if (m.task === 'spionage' && Math.random() < 0.012) {
        s.kompromat += 1;
        this.log(`${m.name} hat Kompromat beschafft.`);
      }
    });
    s.dirtyCash += income;
    s.today.tasks = (s.today.tasks || 0) + income;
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
    const cost = this.recruitCost(r);
    if (s.dirtyCash < cost) return { ok: false, msg: `Du brauchst ${fmt(cost)} Schwarzgeld.` };
    s.dirtyCash -= cost;
    s.recruits = s.recruits.filter((x) => x.uid !== uid);
    const m = { ...r };
    delete m.cost;
    if (s.player.background === 'tuersteher') m.loyal = Math.min(100, m.loyal + 10);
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
    if (m.type === 'erpresst') { this.addHeat(10); this.log(`${m.name} geht direkt zur Polizei.`); }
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
    m.task = 'wache';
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
    m.task = null;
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
          this._takeOut(m, 'haft', 48 * (1 + this.mods().jailMult));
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

  // Clique: zu zweit gegen schwache Reviere; ab Straßenbande in größeren Gruppen
  minAttackTeam() { return this.state.tier >= 3 ? 3 : 2; }

  attackKiez(kiezId) {
    const s = this.state;
    const k = this.kiez(kiezId);
    if (!k || !k.owner || k.owner === 'player') return { ok: false, msg: 'Kein feindlicher Kiez.' };
    if (s.tier < 2) return { ok: false, msg: 'Allein greifst du kein Revier an – gründe erst eine Clique.' };
    const r = this.rival(k.owner);
    if (r && r.relation >= 25 && !r.war) return { ok: false, msg: `Du hast einen Waffenstillstand mit ${r.name}.` };
    const pv = this.attackPreview(kiezId);
    if (pv.team.length < this.minAttackTeam()) return { ok: false, msg: `Du brauchst mindestens ${this.minAttackTeam()} freie Leute.` };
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
      if (x < 0.15) { this._takeOut(m, 'haft', 48); hurt.push(`${m.name} verhaftet`); } else if (x < 0.5) { this._takeOut(m, 'verletzt', 24); hurt.push(`${m.name} verletzt`); }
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
    const scrutiny = (s.tier - 1) * 0.04;
    const charm = (this.attr('charisma') - 3) * 0.02;
    return clamp(0.45 + extra + charm - scrutiny + (useKompromat ? 0.35 : 0), 0.1, 0.97);
  }

  officialCost(def, useKompromat = false) {
    const s = this.state;
    return Math.round(def.cost * (useKompromat ? 0.5 : 1) * (1 + Math.max(0, s.tier - def.minTier) * 0.15) * (1 - this.charismaDiscount()));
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
    const cost = this.officialCost(def, useKompromat);
    if (s.dirtyCash < cost) return { ok: false, msg: `Du brauchst ${fmt(cost)} in bar.` };
    const chance = this.officialChance(id, useKompromat);
    if (useKompromat) s.kompromat -= 1;
    if (Math.random() < chance) {
      s.dirtyCash -= cost;
      s.officials[id] = { loyal: useKompromat ? 55 : 75, wageMult: useKompromat ? 0.6 : 1, since: this.now };
      s.respect += 10 * def.minTier;
      this.gainAttrXp('charisma', 15 + def.minTier * 5);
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
      r.allied = false;
      // Verbündete der Gruppe stehen zu ihr
      s.rivals.forEach((x) => { if (x.alive && x.id !== r.id && this.rivalRel(x.id, r.id) >= 45) { x.relation -= 30; if (x.relation <= -50) x.war = true; } });
      r.relation = Math.min(r.relation, -60);
      s.respect += 20;
      const msg = `Krieg gegen ${r.name}!`;
      this.log(msg);
      this._emit();
      return { ok: true, msg };
    }
    if (mode === 'alliance') {
      if (r.war) return { ok: false, msg: 'Erst Waffenstillstand schließen.' };
      if (r.relation < 40) return { ok: false, msg: `Beziehung zu schlecht (${Math.round(r.relation)}, nötig 40).` };
      const cost = Math.round(this.truceCost(r) * 1.5);
      if (s.dirtyCash < cost) return { ok: false, msg: `Gastgeschenke und Hochzeitsgeld: ${fmt(cost)}` };
      s.dirtyCash -= cost;
      r.allied = true;
      r.relation = Math.max(r.relation, 65);
      s.respect += 25;
      const msg = `Bündnis mit ${r.name} geschlossen. Ihre Feinde sind jetzt auch deine.`;
      s.rivals.forEach((x) => { if (x.alive && x.id !== r.id && this.rivalRel(x.id, r.id) <= -50) x.relation -= 20; });
      this.log(msg);
      this._emit();
      return { ok: true, msg };
    }
    if (mode === 'breakAlliance') {
      r.allied = false;
      r.relation -= 40;
      const msg = `Bündnis mit ${r.name} aufgekündigt.`;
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
        const n = 2;
        for (let i = 0; i < n; i++) this._addMember(pick(['schlaeger', 'dealer', 'laeufer']), { type: 'uebernommen', loyal: rint(35, 55) });
        this.log(`${r.name} ist zerschlagen. ${n} ihrer Leute laufen zu dir über, der Rest verschwindet aus Berlin.`);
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
      if (daily && !r.war && !r.allied && r.relation > -10) r.relation -= 1;
      if (daily && r.allied) {
        s.respect += 1;
        if (r.relation < 20) { r.allied = false; this.log(`Das Bündnis mit ${r.name} ist zerbrochen.`); }
      }

      // Angriff auf ein Revier des Spielers
      const hostile = !r.allied && (r.war || r.relation <= -25);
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
      // Ein Rest freier Kieze bleibt immer, damit der Aufstieg offen bleibt
      const neutral = s.kieze.filter((k) => !k.owner).length;
      if (daily && neutral > 8 && Math.random() < 0.05) {
        const dists = new Set(owned.map((k) => KIEZ_DEF.get(k.id).districtId).concat([r.district]));
        const free = s.kieze.filter((k) => !k.owner && k.inf < 50 && k.id !== s.homeKiezId && dists.has(KIEZ_DEF.get(k.id).districtId));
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
    this._rivalWorld(daily);
    this._recalcControl(s);
  }

  // Beziehungen der Rivalen untereinander: Kriege und Bündnisse
  rivalRel(a, b) {
    if (a === b) return 100;
    const v = this.state.rivalRel[[a, b].sort().join('|')];
    return v === undefined ? 0 : v;
  }

  _setRivalRel(a, b, v) {
    this.state.rivalRel[[a, b].sort().join('|')] = clamp(v, -100, 100);
  }

  rivalWars() {
    const out = [];
    const alive = this.state.rivals.filter((r) => r.alive);
    alive.forEach((a, i) => alive.slice(i + 1).forEach((b) => {
      const v = this.rivalRel(a.id, b.id);
      if (v <= -50) out.push({ a: a.id, b: b.id, kind: 'krieg', v });
      else if (v >= 45) out.push({ a: a.id, b: b.id, kind: 'bund', v });
    }));
    return out;
  }

  _rivalWorld(daily) {
    const s = this.state;
    const alive = s.rivals.filter((r) => r.alive);
    const distOf = (r) => new Set(s.kieze.filter((k) => k.owner === r.id).map((k) => KIEZ_DEF.get(k.id).districtId).concat([r.district]));
    if (daily) {
      alive.forEach((a, i) => alive.slice(i + 1).forEach((b) => {
        const before = this.rivalRel(a.id, b.id);
        let v = before + rnd(-4, 4);
        // Kriege und Bündnisse festigen sich – bis zu Friedensgesprächen oder Verrat
        if (before <= -50) v = Math.random() < 0.04 ? -30 : v - 1.5;
        else if (before >= 45) v = Math.random() < 0.03 ? 20 : v + 1.5;
        // Gemeinsame Bezirke = Reibung
        const da = distOf(a);
        if ([...distOf(b)].some((d) => da.has(d))) v -= 2.5;
        // Gemeinsamer Feind (der Spieler) schweißt zusammen
        if (a.war && b.war) v += 2;
        this._setRivalRel(a.id, b.id, v);
        const after = this.rivalRel(a.id, b.id);
        if (before > -50 && after <= -50) this.log(`KRIEG in der Unterwelt: ${a.name} gegen ${b.name}.`);
        if (before <= -50 && after > -50) this.log(`${a.name} und ${b.name} beenden ihren Krieg.`);
        if (before < 45 && after >= 45) this.log(`BÜNDNIS: ${a.name} und ${b.name} arbeiten jetzt zusammen.`);
        if (before >= 45 && after < 45) this.log(`Das Bündnis zwischen ${a.name} und ${b.name} ist zerbrochen.`);
      }));
      // Verbündete deiner Feinde mögen dich nicht – deine Verbündeten helfen dir
      alive.forEach((r) => {
        alive.forEach((x) => {
          if (x.id === r.id) return;
          if (x.war && this.rivalRel(r.id, x.id) >= 45 && !r.allied) r.relation = Math.max(-100, r.relation - 2);
        });
        if (r.allied) {
          alive.filter((x) => x.war && x.id !== r.id).forEach((enemy) => {
            if (Math.random() < 0.3) {
              enemy.strength = Math.max(10, enemy.strength - 3);
              const ek = s.kieze.filter((k) => k.owner === enemy.id);
              if (ek.length) { const k = pick(ek); k.defense = Math.max(0, k.defense - 10); }
              this.log(`Deine Verbündeten von ${r.name} schlagen gegen ${enemy.name} los.`);
            }
          });
        }
      });
      return;
    }
    // Mittag: Kämpfe zwischen verfeindeten Gruppen
    alive.forEach((a, i) => alive.slice(i + 1).forEach((b) => {
      if (this.rivalRel(a.id, b.id) > -50 || Math.random() > 0.35) return;
      const [atk, def] = Math.random() < a.strength / (a.strength + b.strength) ? [a, b] : [b, a];
      const targets = s.kieze.filter((k) => k.owner === def.id);
      // Verbündete helfen mit
      const helpers = alive.filter((x) => x.id !== atk.id && x.id !== def.id && this.rivalRel(x.id, atk.id) >= 45);
      const power = atk.strength * rnd(0.5, 1.1) + helpers.reduce((sum, h) => sum + h.strength * 0.2, 0);
      if (!targets.length) { def.strength = Math.max(10, def.strength - 4); return; }
      const ad = distOf(atk);
      const near = targets.filter((k) => ad.has(KIEZ_DEF.get(k.id).districtId));
      const k = pick(near.length ? near : targets);
      const kd = KIEZ_DEF.get(k.id);
      if (power > k.defense + def.strength * 0.25) {
        k.owner = atk.id;
        k.defense = Math.round(atk.strength * 0.3);
        k.rackets = [];
        atk.strength = Math.max(10, atk.strength - 2);
        def.strength = Math.max(10, def.strength - 5);
        this.log(`${atk.name} entreißt ${def.name} den Kiez ${kd.name}.`);
      } else {
        atk.strength = Math.max(10, atk.strength - 3);
        def.strength = Math.max(10, def.strength - 1);
        this._setRivalRel(atk.id, def.id, this.rivalRel(atk.id, def.id) - 3);
        this.log(`${atk.name} greift ${def.name} in ${kd.name} an – ohne Erfolg.`);
      }
    }));
    this._checkRivalCollapse();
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
      const p = ((s.heat - 25) / 110) * (1 + m.policeMult) * this.policeLevel().raidMult;
      if (Math.random() < p) {
        const k = pick(racketKieze);
        if (Math.random() < m.raidWarn) this._raidWarning(k);
        else this._executeRaid(k);
      }
    }
    // Staatsanwaltschaft: Verfahren gegen einzelne Leute
    const pl = this.policeLevel();
    const onStreet = s.crew.filter((c) => c.status === 'aufgabe' || c.status === 'wache');
    if (s.heat > 30 && onStreet.length && Math.random() < pl.caseChance * (s.heat / 60)) {
      if (m.blocksIndictment && Math.random() < 0.6) {
        this.log('Dein Mann in der Justiz lässt ein Verfahren gegen deine Leute versanden.');
      } else {
        const c = pick(onStreet);
        this._takeOut(c, 'haft', 96 * (1 + m.jailMult));
        this.log(`STAATSANWALTSCHAFT: Haftbefehl gegen ${c.name} (${pl.name}).`);
        if (this.cb.onToast) this.cb.onToast(`Haftbefehl gegen ${c.name}!`, 'error');
      }
    }
    // Haftbefehl gegen den Boss
    if (s.heat >= pl.indict && !this.activeEvent) {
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
      this._takeOut(guard, 'haft', 72 * (1 + this.mods().jailMult));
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
    if (this.paused || this.speed === 0) return;
    this.state.playMinutes = (this.state.playMinutes || 0) + dt / 60;
    // Autosave alle 90 s Spielzeit (zusätzlich zum täglichen Speichern)
    this.autosaveT = (this.autosaveT || 0) + dt;
    if (this.autosaveT >= 90) { this.autosaveT = 0; this.save('auto'); }
    if (this.activeEvent) return;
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
        let back = '';
        if (m.lastTask) {
          const r = this.assignTask(m.uid, m.lastTask, m.lastKiez);
          if (r.ok) back = ` und macht weiter: ${this.taskDef(m.lastTask).name}`;
          m.lastTask = null;
        }
        this.log(`${m.name} ist wieder da (${was === 'haft' ? 'aus der U-Haft entlassen' : 'genesen'})${back}.`);
      }
    });
    if (s.jailUntil && s.jailUntil === now) this._bossReleased();

    // Crew-Aufgaben, Kontakte, Auftragsliste
    this._runTasks();
    this._ensureOffers(false);
    this._expireOffers();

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
    s.yesterday = { tasks: Math.round(s.today.tasks || 0) };
    s.today = { tasks: 0 };
    // Löhne + laufende Kosten (Unterschlupf, Fahrzeuge, Organisation)
    const costs = daily.crewWages + daily.upkeep + daily.overhead;
    if (costs > 0) {
      if (s.dirtyCash + s.cleanCash >= costs) {
        this._pay(costs, false);
        s.unpaidDays = 0;
        s.crew.forEach((m) => { if (m.uid !== 'boss' && m.type !== 'soeldner' && m.type !== 'erpresst') m.loyal = Math.min(100, m.loyal + 1); });
      } else {
        this._unpaid();
      }
    }
    this._loyaltyChecks();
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
    this.save('auto');
  }

  // Folgen, wenn die Kasse leer ist
  _unpaid() {
    const s = this.state;
    s.unpaidDays += 1;
    const paid = Math.max(0, s.dirtyCash + s.cleanCash);
    s.dirtyCash = 0;
    s.cleanCash = 0;
    this.log(`KASSE LEER! Nur ${fmt(paid)} für Löhne und Kosten da (${s.unpaidDays}. Tag in Folge).`);
    if (this.cb.onToast) this.cb.onToast('Die Kasse ist leer – deine Leute bekommen keinen Lohn!', 'error');
    // Söldner gehen sofort
    s.crew.filter((m) => m.type === 'soeldner' && m.status !== 'einsatz').forEach((m) => {
      this.removeMember(m.uid);
      this.log(`${m.name} arbeitet nicht umsonst und ist weg.`);
    });
    s.crew.forEach((m) => { if (m.uid !== 'boss') m.loyal = Math.max(0, m.loyal - 15); });
    s.respect = Math.max(0, s.respect - 5 * s.unpaidDays);
    s.crew.filter((m) => m.uid !== 'boss' && m.loyal <= 0 && m.status !== 'einsatz').forEach((m) => {
      this.removeMember(m.uid);
      this.log(`${m.name} hat die Organisation verlassen.`);
    });
    if (s.unpaidDays >= 2) {
      const snitch = s.crew.filter((m) => m.uid !== 'boss' && m.loyal < 35);
      if (snitch.length) {
        const m = pick(snitch);
        this.addHeat(12);
        this.log(`${m.name} redet mit den Ermittlern, weil kein Geld kommt. Akte +12.`);
      }
    }
    if (s.unpaidDays >= 3) {
      const mine = this.ownedKieze();
      if (mine.length) {
        const k = pick(mine);
        const g = k.guards.map((u) => this.member(u)).filter(Boolean);
        const r = s.rivals.filter((x) => x.alive && !x.allied).sort((a, b) => b.strength - a.strength)[0];
        if (r && g.length) {
          const m = pick(g);
          this.removeMember(m.uid);
          r.strength += 4;
          this.log(`${m.name} läuft mit Wissen über ${KIEZ_DEF.get(k.id).name} zu ${r.name} über.`);
        }
        if (k.rackets.length) this._executeRaid(k);
      }
    }
  }

  // Illoyale Leute klauen, petzen oder laufen über
  _loyaltyChecks() {
    const s = this.state;
    s.crew.slice().forEach((m) => {
      if (m.uid === 'boss' || m.status === 'haft') return;
      const shaky = m.loyal < 25 || (m.type === 'erpresst' && m.loyal < 40);
      if (!shaky || Math.random() > (m.type === 'erpresst' ? 0.05 : 0.06)) return;
      const x = Math.random();
      if (x < 0.4) {
        const stolen = Math.round(s.dirtyCash * 0.06);
        s.dirtyCash -= stolen;
        this.log(`${m.name} hat ${fmt(stolen)} aus der Kasse abgezweigt.`);
      } else if (x < 0.75) {
        this.addHeat(8);
        this.log(`${m.name} hat bei der Polizei geplaudert. Akte +8.`);
      } else {
        const r = s.rivals.filter((y) => y.alive).sort(() => Math.random() - 0.5)[0];
        this.removeMember(m.uid);
        if (r) r.strength += 2;
        this.log(`${m.name} ist zu ${r ? r.name : 'der Konkurrenz'} übergelaufen.`);
        if (this.cb.onToast) this.cb.onToast(`${m.name} ist übergelaufen!`, 'error');
      }
    });
    // Gute Stimmung: Leute mit Aufgabe und Respekt der Organisation werden treuer
    if (s.respect > 200) s.crew.forEach((m) => { if (m.uid !== 'boss' && m.type === 'uebernommen') m.loyal = Math.min(100, m.loyal + 0.5); });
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
