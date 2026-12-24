import { addNote, COLORS, isMate, keeper, kiezChanges, MAX_MEMBERS, newCode, newId, newLobby, online, ONLINE_MS, ownerOf, sendPost, setMember, setOwners, takePost, toLocal } from './lobby.js';

// ---------------------------------------------------------------------------
// Eine laufende gemeinsame Stadt: gleicht den eigenen Spielstand mit dem geteilten Dokument ab.
// ---------------------------------------------------------------------------
const NEAR = 70, SHARE = 0.25, MAX_GOT = 400;

// Namen anderer landen auch in Karten, die HTML bauen: ohne Sonderzeichen
const plain = (x) => String(x).replace(/[<>&"']/g, '');

export class Session {
  constructor({ engine, transport, now = () => Date.now(), rnd = Math.random }) {
    Object.assign(this, { engine, transport, now, rnd });
    this.lobby = null; this.last = {}; this.peers = new Map(); this.running = null; this.sent = []; this.on = {};
    engine.jobShare = (pay) => this._share(pay);
  }

  get active() { return Boolean(this.lobby); }
  get data() { return this.engine.state.multi; }
  get me() { return this.data && this.data.me; }
  slot(code, id) { return `stadt_${code}_${id}`; }
  // Figuren dieser Stadt, die auf diesem Gerät einen Spielstand haben
  mine(lobby) { return Object.values(lobby.members).filter((m) => this.engine.store.has(this.slot(lobby.code, m.id))); }

  info() {
    const e = this.engine, s = e.state;
    return { name: s.bossName, org: s.orgName, look: s.player.look, tier: s.tier, crew: s.crew.length, day: e.clockDay, power: Math.round(Math.min(130, 25 + s.crew.length * 1.5)), seen: this.now(), gone: false };
  }

  // Aus dem laufenden Spiel eine Stadt machen oder mit ihm beitreten
  async create(name) { const code = newCode(this.rnd); await this.transport.commit(code, () => newLobby(name, code)); return this.join(code); }

  async join(code) {
    const l = this.transport.read(code);
    if (!l) return { ok: false, why: 'fehlt' };
    if (Object.values(l.members).filter((m) => !m.gone).length >= MAX_MEMBERS) return { ok: false, why: 'voll' };
    const id = newId(this.rnd), used = Object.values(l.members).map((m) => m.color), color = COLORS.find((c) => !used.includes(c)) || COLORS[Object.keys(l.members).length % COLORS.length];
    // Wer schon in einer anderen Stadt war, bringt von dort nur die eigenen Kieze mit
    this.engine.dropMates();
    this.engine.state.multi = { code, me: id, got: [], read: l.log.map((x) => x.id) };
    this.engine.lane = this.slot(code, id);
    // Wer beitritt, übernimmt die Stadt, wie sie ist; eigene Kieze zählen nur, wo noch niemand sitzt
    this.engine.state.kieze.forEach((k) => { const o = l.owners[k.id]; if (o && (isMate(o.o) || k.owner !== 'player')) this.engine.setKiezOwner(k, toLocal(o.o, id)); });
    return this._open(l, { color });
  }

  // Den eigenen Stand in dieser Stadt weiterspielen
  async resume(code, id) {
    const l = this.transport.read(code);
    if (!l || !l.members[id]) return { ok: false, why: 'fehlt' };
    if (this.now() - l.members[id].seen < 6000 && !l.members[id].gone) return { ok: false, why: 'läuft' };
    if (!this.engine.load(this.slot(code, id))) return { ok: false, why: 'stand' };
    return this._open(l, {});
  }

  async _open(l, extra) {
    this.lobby = l; this.peers.clear();
    const { code, me, read } = this.data;
    this.engine.lane = this.slot(code, me);
    this.engine.store.currentSlot = this.engine.lane;
    this.transport.open(code, (m) => this._msg(m));
    const news = l.log.filter((x) => !read.includes(x.id) && x.by !== me);
    this.data.read = l.log.map((x) => x.id);
    this.last = {};
    if (this.data.kieze) this.last = { ...this.data.kieze };
    await this.sync(extra);
    this.engine.save('auto');
    return { ok: true, code, news };
  }

  async leave(forever = false) {
    if (!this.lobby) return;
    const me = this.me, code = this.data.code;
    // Noch nicht verschickte Geschenke gehen vorher raus
    if (this.running) await this.running;
    await this.sync();
    this.engine.save('auto');
    const lobby = this.lobby;
    this.lobby = null;
    await this.transport.commit(code, (l) => setMember(l || lobby, me, { seen: this.now() - ONLINE_MS, ...(forever ? { gone: true } : {}) }));
    this.transport.send({ k: 'weg', id: me });
    this.transport.close();
    this.engine.lane = null; this.engine.store.currentSlot = 'auto';
    this.engine.mates.clear(); this.peers.clear();
  }

  // Fenster wird geschlossen: sichern und abmelden, ohne zu warten
  leaveNow() {
    if (!this.lobby) return;
    const me = this.me;
    this.engine.save('auto');
    this.transport._write(this.data.code, (l) => (l ? setMember(l, me, { seen: this.now() - ONLINE_MS }) : l));
    this.transport.send({ k: 'weg', id: me });
  }

  // --- Abgleich -----------------------------------------------------------------------------
  _owners() { return Object.fromEntries(this.engine.state.kieze.map((k) => [k.id, k.owner])); }

  // Läuft schon ein Abgleich, wartet man auf ihn
  sync(extra = {}) {
    if (!this.running) this.running = this._sync(extra).finally(() => { this.running = null; });
    return this.running;
  }

  async _sync(extra) {
    if (!this.lobby) return;
    const me = this.me, now = this.now(), e = this.engine, sent = this.sent;
    this.sent = [];
    const local = this._owners(), last = this.last, mine = this.data;
    let got = [];
    try {
      const l = await this.transport.commit(this.data.code, (cur) => {
        let n = cur || this.lobby;
        const old = n.members[me], tier = e.state.tier;
        n = setMember(n, me, { ...this.info(), ...extra });
        if (old && old.tier && tier > old.tier) n = addNote(n, me, 'stufe', { tier }, now);
        n = setOwners(n, me, kiezChanges(n, me, local, last, keeper(n, now) === me), now);
        sent.forEach((p) => { n = sendPost(n, me, p, now); });
        got = Object.values(n.post).filter((p) => p.to === me && !p.done);
        return takePost(n, got.map((p) => p.id));
      });
      // Inzwischen verlassen oder anderes Spiel geladen: nichts mehr anwenden
      if (!this.lobby || this.data !== mine) return;
      this._apply(l, got, local);
    } catch (err) { this.sent = sent.concat(this.sent); throw err; }
  }

  _apply(l, got, local) {
    const e = this.engine, me = this.me, read = this.data.read || [];
    this.lobby = l;
    e.mates.clear();
    Object.values(l.members).filter((m) => m.id !== me).forEach((m) => {
      e.mates.set(ownerOf(m.id), { id: ownerOf(m.id), name: plain(m.org || m.name), leader: plain(m.name), color: m.color, strength: m.power || 30, relation: 100, alive: true, allied: true, war: false, mate: true, district: null });
    });
    let changed = false;
    e.state.kieze.forEach((k) => {
      const o = l.owners[k.id];
      if (!o) return;
      const want = toLocal(o.o, me);
      // Während des Abgleichs selbst geändert: kommt beim nächsten Mal dran
      if (k.owner !== want && k.owner === local[k.id]) { e.setKiezOwner(k, want); changed = true; }
    });
    this.last = Object.fromEntries(Object.entries(l.owners).map(([k, v]) => [k, v.o]));
    this.data.kieze = this.last;
    // Geschenke genau einmal: abgeholt steht im Dokument und im eigenen Spielstand
    const fresh = got.filter((p) => !this.data.got.includes(p.id));
    fresh.forEach((p) => { e.state.dirtyCash += p.sum; });
    if (fresh.length) { this.data.got = this.data.got.concat(fresh.map((p) => p.id)).slice(-MAX_GOT); e.save('auto'); }
    const news = l.log.filter((x) => !read.includes(x.id) && x.by !== me);
    this.data.read = l.log.map((x) => x.id);
    if (changed) { e.recount(); }
    if (this.on.change) this.on.change({ news, gifts: fresh, changed });
  }

  // --- Geld und gemeinsame Aufträge ----------------------------------------------------------
  give(to, sum) {
    const s = this.engine.state;
    if (!this.lobby || sum <= 0 || s.dirtyCash < sum || !this.lobby.members[to]) return false;
    s.dirtyCash -= sum;
    this.sent.push({ to, sum });
    // Erst der eigene Stand, dann das Dokument: Geht dazwischen etwas schief, ist Geld weg statt doppelt
    this.engine.save('auto');
    this.sync();
    return true;
  }

  // Wer beim Abschluss in der Nähe steht, bekommt einen Anteil obendrauf
  _share(pay) {
    if (!this.lobby || pay <= 0) return;
    const near = [...this.peers.values()].filter((p) => this.now() - p.at < 4000 && this.pos && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < NEAR);
    near.forEach((p) => this.sent.push({ to: p.id, sum: Math.round(pay * SHARE), kind: 'anteil' }));
    if (near.length && this.on.together) this.on.together(near.map((p) => this.lobby.members[p.id]).filter(Boolean));
  }

  // --- Schnelle Nachrichten ---------------------------------------------------------------------
  _msg(m) {
    if (!this.lobby) return;
    if (m.k === 'neu') { this.dirty = true; return; }
    const mate = this.lobby.members[m.id];
    if (!mate || m.id === this.me) return;
    if (m.k === 'weg') { this.peers.delete(m.id); this.dirty = true; return; }
    if (m.k === 'ort' && [m.x, m.z, m.h, m.v].every(Number.isFinite)) {
      const p = this.peers.get(m.id) || { id: m.id, x: m.x, z: m.z, h: m.h };
      Object.assign(p, { tx: m.x, tz: m.z, th: m.h, v: m.v, car: m.car ? { type: String(m.car.type), color: String(m.car.color) } : null, room: Boolean(m.room), job: m.job ? String(m.job).slice(0, 60) : null, at: this.now() });
      if (Math.hypot(p.x - p.tx, p.z - p.tz) > 60) { p.x = p.tx; p.z = p.tz; }
      this.peers.set(m.id, p);
    } else if (m.k === 'gruss' && this.on.greet) this.on.greet(mate, m.n | 0, m.to === this.me);
  }

  online() { return this.lobby ? online(this.lobby, this.now()) : []; }
  mates() { return this.lobby ? Object.values(this.lobby.members).filter((m) => m.id !== this.me && !m.gone) : []; }
}
