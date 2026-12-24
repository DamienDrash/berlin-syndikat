import * as THREE from 'three';
import { Crowd, makeVehicleGroup } from '../models.js';
import { besideRoad, standNear } from '../storySteps.js';
import { Walker } from '../pathWalker.js';
import { sfx } from '../sound.js';
import { tx } from '../../data/story/dsl.js';
import { eur, t } from '../../i18n/index.js';
import { LOOKS, MEETS, TIPS } from '../../data/street/meets.js';
import { CHATTER } from '../../data/street/chatter.js';
import { KITS } from './kits.js';

// ---------------------------------------------------------------------------
// Was auf der Straße passiert, ohne Menü: Begegnungen (src/data/street/meets.js), Baustellen, an denen der
// Verkehr sich staut, und kurze Sätze der Passanten. Es läuft höchstens eine Begegnung und eine Baustelle.
// ---------------------------------------------------------------------------
const PEOPLE = 12, REACH = 2.7, HEAR = 17;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const SKIN = ['#c68e5f', '#e0b08a', '#8d5524', '#f1d1b5'];

export class StreetScenes {
  constructor({ world, engine, ui, story }) {
    Object.assign(this, { world, engine, ui, story, book: engine.street });
    this.root = new THREE.Group();
    world.scene.add(this.root);
    this.crowd = new Crowd(this.root, PEOPLE);
    this.crowd.scaleVar.fill(1);
    this.proxy = new THREE.Object3D();
    this.slots = Array(PEOPLE).fill(null);
    for (let i = 0; i < PEOPLE; i++) this.crowd.write(i, this.proxy, false);
    this.crowd.commit(0);
    this.book.busy = () => Boolean(this.scene?.act);
    this.scene = null;             // laufende Begegnung
    this.works = null;             // Baustelle mit Stau
    this.wait = 35; this.workWait = 60; this.chatWait = 6;
    this.said = [];                // zuletzt gehörte Sätze
    const mat = new THREE.MeshBasicMaterial({ color: '#ffd166' });
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 4).rotateX(Math.PI), mat);
    this.arrow.visible = false;
    this.root.add(this.arrow);
  }

  get p() { return this.world.player.pos; }
  get foot() { return !this.world.player.inVehicle; }
  get district() { return this.world.districtAt(this.p.x, this.p.z); }
  say(at, pair) { this.story.speech.say(at, tx(pair)); }

  // --- Bausteine -------------------------------------------------------------
  person(look, x, z, heading = 0, arms = false) {
    const slot = this.slots.indexOf(null);
    if (slot < 0) return null;
    this.crowd.randomLook(slot);
    if (look) this.crowd.setLook(slot, { skin: pick(SKIN), hair: '#2b1d14', shoes: '#1f1410', accent: '#e6d6b2', ...LOOKS[look] });
    return (this.slots[slot] = { slot, x, z, heading, rest: heading, arms, look, walk: 0 });
  }
  free(f) { if (f && this.slots[f.slot] === f) { this.slots[f.slot] = null; this.crowd.write(f.slot, this.proxy, false); this.dirty = true; } }

  thing(kind, x, z, yaw = 0) {
    let mesh;
    if (kind.startsWith('car:')) {
      const [, type, color] = kind.split(':');
      mesh = makeVehicleGroup(type, color);
    } else {
      mesh = new THREE.Mesh(KITS[kind]().geometry(), this.world.tileMats.flat);
      mesh.castShadow = true;
      mesh.userData.own = true;
    }
    mesh.position.set(x, kind === 'drain' ? 0.04 : 0.16, z);
    mesh.rotation.y = yaw;
    this.root.add(mesh);
    return { kind, mesh, get x() { return mesh.position.x; }, get z() { return mesh.position.z; } };
  }
  scrap(o) { if (!o) return; this.root.remove(o.mesh); if (o.mesh.userData.own) o.mesh.geometry.dispose(); }

  // Zufälliger Straßenpunkt im Ring [min, max] um die eigene Figur; test: weitere Bedingung
  spot(min, max, w = 7, test = null) {
    const p = this.p, list = [];
    this.world.traffic.nets.foot.lines.forEach((l) => {
      if (l.w < w) return;
      for (let i = 0; i + 3 < l.pts.length; i += 2) { const d = Math.hypot(l.pts[i] - p.x, l.pts[i + 1] - p.z); if (d >= min && d <= max) list.push([l, i]); }
    });
    for (let n = 0; n < 10 && list.length; n++) {
      const [[l, i]] = list.splice(Math.floor(Math.random() * list.length), 1), q = l.pts;
      const s = { x: q[i], z: q[i + 1], w: l.w, yaw: Math.atan2(q[i + 2] - q[i], q[i + 3] - q[i + 1]) };
      if (this.world.tiles.isLoadedAt(s.x, s.z) && (!test || test(s))) return s;
    }
    return null;
  }

  // --- Begegnungen --------------------------------------------------------------
  usable(m) { return this.engine.story.test(m.if) && !(this.book.meet(m.id)?.day > this.engine.clockDay - 3); }

  choose() {
    const list = MEETS.filter((m) => this.usable(m)), n = (m) => this.book.meet(m.id)?.n || 0;
    const least = Math.min(...list.map(n));
    return pick(list.filter((m) => n(m) === least)) || null;
  }

  start(id = null, near = null) {
    const def = id ? MEETS.find((m) => m.id === id) : this.choose();
    let side = null;
    const free = (q) => { side = besideRoad(this.world, q.x, q.z, q.w); return dist(side, q) < q.w / 2 + 12; };
    const road = def && (near ? free(near) && near : this.spot(26, 62, 7, free));
    if (!road) return false;
    this.stop();
    // Gehweg: x entlang der Straße, z zur Fahrbahn hin
    const into = Math.atan2(road.x - side.x, road.z - side.z), yaw = Math.round((into - road.yaw) / (Math.PI / 2)) * (Math.PI / 2) + road.yaw;
    const local = (x, z, r) => {
      const a = r ? road.yaw : yaw, o = r ? road : side;
      return { x: o.x + Math.cos(a) * x + Math.sin(a) * z, z: o.z - Math.sin(a) * x + Math.cos(a) * z, a };
    };
    const s = this.scene = { def, side, road, t: 0, say: 0, line: 0, district: this.world.districtAt(side.x, side.z), act: null, over: 0, seen: 0 };
    s.props = def.props.map(([kind, x, z, rot = 0, r]) => { const q = local(x, kind.startsWith('car:') && !r ? road.w / 2 - 1.2 + dist(side, road) - road.w / 2 : z, r); const o = this.thing(kind, q.x, q.z, q.a + rot); o.road = r; return o; });
    s.who = def.who.map(([look, x, z, arms, r]) => { const q = local(x, z, r); if (!r && !this.world._canStandAt(q.x, q.z)) Object.assign(q, standNear(this.world, side.x, side.z, 1.2)); const f = this.person(look, q.x, q.z, q.a, arms === 'arme'); if (f) f.road = r; return f; });
    if (def.jam) s.jam = this.jam(road);
    this.book.met(def.id);
    return true;
  }

  jam(road) { const j = { x: road.x, z: road.z, q: [], street: this.world.tiles.nearestStreet(road.x, road.z)?.name || '' }; this.world.traffic.jams.push(j); return j; }
  unjam(j) { if (j) { const l = this.world.traffic.jams, i = l.indexOf(j); if (i >= 0) l.splice(i, 1); } }

  // Größter Stau für den Verkehrsfunk
  get jammed() { const j = [...this.world.traffic.jams].filter((x) => x.street && x.q.length > 1).sort((a, b) => b.q.length - a.q.length)[0]; return j ? { street: j.street, n: j.q.length } : null; }

  stop() {
    const s = this.scene;
    if (!s) return;
    this.unjam(s.jam);
    s.props.forEach((o) => this.scrap(o));
    s.who.forEach((f) => this.free(f));
    if (s.item) this.scrap(s.item);
    if (s.host) this.free(s.host);
    this.world.blackout = 1;
    this.arrow.visible = false;
    this.scene = null;
    this.wait = 45 + Math.random() * 50;
  }

  at(o) { const s = this.scene; return typeof o.at === 'number' ? s.who[o.at] : s.props[Number(o.at.slice(1))]; }

  // Mögliche Antwort in Reichweite
  near() {
    const s = this.scene;
    if (!s || s.act || s.over || !this.foot || this.world.missions.active) return null;
    let best = null, bd = Infinity;
    s.def.opts.forEach((o) => {
      const q = this.at(o);
      if (!q || !this.engine.story.test(o.if) || (o.cost && !this.engine.story.canPay(o.cost))) return;
      const big = q.kind && (q.kind.startsWith('car:') || q.kind === 'sofa'), d = dist(this.p, q) - (big ? 1.6 : 0);
      if (d < REACH && d < bd) { bd = d; best = { o, q }; }
    });
    return best;
  }

  hint() {
    const s = this.scene, a = s && s.act;
    if (a && a.kind === 'hold') return { action: 'interact', text: `${tx(a.o.t)} … ${Math.round(Math.min(1, a.t / a.secs) * 100)} %`, anchor: { x: a.q.x, y: 4.2, z: a.q.z } };
    const n = this.near();
    return n ? { action: 'interact', text: tx(n.o.t), anchor: { x: n.q.x, y: n.q.kind ? 3.4 : 4.2, z: n.q.z } } : null;
  }

  interact() {
    if (this.scene?.act?.kind === 'hold') return true;
    const n = this.near();
    if (n) this.begin(n.o, n.q);
    return Boolean(n);
  }

  begin(o, q) {
    const s = this.scene, k = o.act;
    if (o.cost) this.book.apply({ dirty: -o.cost });
    sfx.click();
    if (!k) { this.end(o, true); return; }
    const a = s.act = { kind: k.kind, o, q, t: 0, secs: k.secs || 1.2 };
    if (k.kind === 'bet') { a.kind = 'hold'; a.p = k.p; a.secs = k.secs || 1.4; }
    if (k.kind === 'catch') {
      const f = s.who[k.who], far = this.world.traffic.nets.foot.randomSpot(f.x, f.z, 90, 170, 40);
      const g = far ? { x: far.line.pts[far.vi * 2], z: far.line.pts[far.vi * 2 + 1] } : { x: f.x + 90, z: f.z };
      f.run = new Walker({ x: f.x, z: f.z, to: g, speed: 5.4 }); a.f = f;
      this.toast(['Lauf hinterher und stell den Dieb.', 'Run and catch the thief.']);
    }
    if (k.kind === 'lead') {
      const g = this.goal(k.dist);
      if (!g) { s.act = null; this.end(o, true); return; }
      a.goal = g; a.trail = []; a.slow = k.slow;
      a.behind = (k.who || []).map((i) => s.who[i]);
      if (k.prop !== undefined) { a.prop = s.props[k.prop]; a.carry = k.carry; if (k.carry) a.prop.mesh.visible = false; }
      if (k.goal) s.host = this.person(k.goal, g.x, g.z, g.yaw);
      this.toast(a.behind.length ? ['Geh zum gelben Pfeil. Sie folgen dir.', 'Head for the yellow arrow. They\'ll follow.'] : ['Bring es zum gelben Pfeil.', 'Take it to the yellow arrow.']);
    }
    if (k.kind === 'fetch') {
      const g = this.goal(k.dist);
      if (!g) { s.act = null; this.end(o, true); return; }
      s.item = this.thing(k.kit, g.x, g.z, 0.4); a.goal = g; a.back = false;
      this.toast(['Hol es beim gelben Pfeil und bring es zurück.', 'Pick it up at the yellow arrow and bring it back.']);
    }
  }

  goal([min, max]) {
    const q = this.spot(min, max, 4);
    if (!q) return null;
    const b = besideRoad(this.world, q.x, q.z, q.w);
    return { ...b, yaw: Math.atan2(q.x - b.x, q.z - b.z) };
  }

  toast(pair) { this.ui.toast(tx(pair), 'info'); }

  // Ergebnis: Satz der Figur, Wirkung, Ruf im Bezirk
  end(o, ok) {
    const s = this.scene, r = ok ? o : o.fail || {}, before = this.engine.state.dirtyCash;
    s.act = null; s.over = 0.01; this.arrow.visible = false;
    const own = this.at(o), who = s.host || (typeof o.at === 'number' ? own : s.who.find((f) => f && !f.gone)) || own;
    if (r.out) this.say(who, r.out);
    this.book.apply(r.fx);
    if (o.heal && ok) { const m = this.world.missions; m.health = Math.min(m.maxHp, m.health + o.heal); }
    if (r.rep) this.book.addRep(s.district, r.rep);
    this.book.met(s.def.id, s.def.opts.indexOf(o) + (ok ? 0 : 10));
    if (o.deed && ok) this.book.note(o.deed, s.district); else this.book.note('begegnung', s.district);
    if (o.tip && ok) { const x = this.book.s.shocks.find((y) => this.book.shockDef(y)); setTimeout(() => this.story.speech.say(who, x ? this.book.shockText(x) : tx(pick(TIPS))), 2600); }
    const parts = [], cash = this.engine.state.dirtyCash - before;
    if (cash > 0) { parts.push(`+${eur(cash)}`); sfx.cash(); }
    if (r.rep) parts.push(t('Ruf in {ort}: {n}', { ort: this.book.districtName(s.district), n: `${r.rep > 0 ? '+' : '–'}${Math.abs(r.rep)}` }));
    if (parts.length) this.ui.toast(parts.join(' · '), r.rep < 0 ? 'info' : 'success');
    this.unjam(s.jam); s.jam = null;
    s.go = ok;                                    // Wagen fahren weiter, Leute räumen die Fahrbahn
    this.world.blackout = 1;
    this.engine.save('auto');
    this.ui.renderAll();
  }

  _tickAct(dt) {
    const s = this.scene, a = s.act, p = this.p;
    a.t += dt;
    if (a.kind === 'hold') {
      if (!this.foot || dist(p, a.q) > REACH + 2.6) { s.act = null; return; }
      if ((a.beat = (a.beat || 0) - dt) <= 0) { a.beat = 0.8; sfx._noise(0.06, 0.05, 900); }
      if (a.t >= a.secs) this.end(a.o, a.p === undefined || Math.random() < a.p + (this.engine.attr('knacken') - 3) * 0.03);
      return;
    }
    if (a.kind === 'catch') {
      const f = a.f, tr = this.world.traffic;
      f.run.speed = a.t < 1.5 ? 8 : a.t > 12 ? 4.6 : 6;          // Vorsprung am Anfang, dann geht ihm die Puste aus
      f.run.update(dt, tr.nets.foot, tr.netRev || 0);
      Object.assign(f, { x: f.run.px, z: f.run.pz, heading: f.run.heading, walk: 1.5 });
      const d = dist(p, f);
      if (d < 2.4) { f.walk = 0; f.arms = true; this.say(f, a.o.out); this.end(a.o, true); } else if (f.run.arrived || a.t > a.secs || d > 90) { f.gone = true; this.free(f); this.end(a.o, false); }
      return;
    }
    if (a.kind === 'lead') {
      const last = a.trail[a.trail.length - 1];
      if (!last || dist(last, p) > 0.5) a.trail.push({ x: p.x, z: p.z });
      if (a.trail.length > 60) a.trail.shift();
      const all = [...a.behind, ...(a.prop && !a.carry ? [a.prop] : [])];
      all.forEach((f, i) => this._follow(f, a, i, dt));
      const lost = all.some((f) => dist(p, f) > 60);
      if (dist(p, a.goal) < 4.5 && all.every((f) => dist(f, p) < 14)) this.end(a.o, true);
      else if (lost || a.t > 240) { s.act = null; s.over = 0.01; this.toast(['Du hast sie unterwegs verloren.', 'You lost them on the way.']); }
      return;
    }
    if (a.kind === 'fetch') {
      if (!a.back && dist(p, a.goal) < 2.2) { a.back = true; s.item.mesh.visible = false; a.goal = a.q; this.toast(['Und jetzt zurück damit.', 'Now take it back.']); } else if (a.back && dist(p, a.q) < 3.2) this.end(a.o, true);
      else if (a.t > 240) { s.act = null; s.over = 0.01; }
    }
  }

  // Der Spur der eigenen Figur nachlaufen, damit niemand durch Häuser geht
  _follow(f, a, i, dt) {
    const gap = 1.7 + i * 1.1, p = this.p, m = f.mesh ? f.mesh.position : f;
    let goal = null;
    if (dist(m, p) > gap) {
      let bi = 0, bd = Infinity;
      a.trail.forEach((q, k) => { const d = dist(q, m); if (d <= bd) { bd = d; bi = k; } });
      goal = a.trail[Math.min(a.trail.length - 1, bi + 2)];
    }
    let walk = 0;
    if (goal) {
      const d = dist(goal, m), v = Math.min(d, (a.slow ? 4.6 : 6.4) * Math.min(1.4, dist(m, p) / 4) * dt), h = Math.atan2(goal.x - m.x, goal.z - m.z);
      if (d > 0.05) { m.x += Math.sin(h) * v; m.z += Math.cos(h) * v; walk = 1.1; if (f.mesh) f.mesh.rotation.y = h; else f.heading = h; }
    }
    if (f.mesh) f.mesh.position.y = 0.16 + (walk ? Math.abs(Math.sin(a.t * 11)) * 0.12 : 0); else f.walk = walk;
  }

  _tickScene(dt, time) {
    const s = this.scene, def = s.def, p = this.p, d = dist(p, s.side);
    s.t += dt;
    if (d > 190 || (!s.act && !s.over && s.t > 200 && d > 45) || (s.over > 25 && d > 40) || s.over > 70) { this.stop(); return; }
    this.world.blackout = def.dark && !s.over && d < 90 ? 0.12 : 1;
    if (s.act) this._tickAct(dt);
    if (this.scene !== s) return;
    if (s.over) {
      s.over += dt;
      // Fahrbahn räumen
      if (s.go) s.props.forEach((o) => {
        if (!o.road || o.away) return;
        if (o.kind.startsWith('car:')) { o.v = Math.min(9, (o.v || 0) + dt * 2.5); o.mesh.position.x += Math.sin(o.mesh.rotation.y) * o.v * dt; o.mesh.position.z += Math.cos(o.mesh.rotation.y) * o.v * dt; if (dist(o, s.road) > 75) { o.away = true; o.mesh.visible = false; } } else this._aside(o.mesh.position, s, dt);
      });
      s.who.forEach((f) => { if (f && f.road && !f.gone) f.walk = this._aside(f, s, dt) ? 1 : 0; });
    } else if (!s.act && d < HEAR && this.foot) {
      s.seen += dt;
      if ((s.say -= dt) <= 0) { const [i, pair] = def.say[s.line++ % def.say.length]; if (s.who[i]) this.say(s.who[i], pair); s.say = 4.6; }
      // Zugesehen und nichts getan: nur einmal
      if (def.left && s.seen > 32 && !this.near()) { s.over = 0.01; if (def.left.rep) this.book.addRep(s.district, def.left.rep); const [i, pair] = def.left.out; if (s.who[i]) this.say(s.who[i], pair); this.unjam(s.jam); s.jam = null; s.go = true; }
    }
    if (def.music && !s.over && d < 60) this._music(dt, Math.max(0, 1 - d / 60));
    if (def.honk && !s.over && d < 80 && (s.horn = (s.horn || 0) - dt) <= 0) { s.horn = 1.6 + Math.random() * 2.4; [0, 0.22].forEach((k) => sfx._tone(392 + (s.line % 3) * 40, 0.16, 'square', 0.02 * (1 - d / 80), k)); }
    const g = s.act && s.act.goal;
    this.arrow.visible = Boolean(g);
    if (g) { this.arrow.position.set(g.x, 4 + Math.sin(time * 3) * 0.2, g.z); this.arrow.rotation.y = time; }
  }

  _aside(q, s, dt) { const d = dist(q, s.side); if (d < 2.4) return false; q.x += ((s.side.x - q.x) / d) * 2.2 * dt; q.z += ((s.side.z - q.z) / d) * 2.2 * dt; if (q.heading !== undefined) q.heading = Math.atan2(s.side.x - q.x, s.side.z - q.z); return true; }

  // Gitarre: gezupfte Moll-Folge, leiser mit der Entfernung
  _music(dt, vol) {
    if ((this.beat = (this.beat || 0) - dt) > 0) return;
    this.beat = 0.27;
    const n = this.step = ((this.step || 0) + 1) % 32, c = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]][n >> 3];
    const m = c[[0, 1, 2, 1][n % 4]] + (n % 8 > 4 ? 12 : 0);
    sfx._tone(440 * 2 ** ((m - 69) / 12), 0.42, 'triangle', 0.045 * vol);
    if (n % 8 === 0) sfx._tone(440 * 2 ** ((c[0] - 81) / 12), 0.7, 'triangle', 0.05 * vol);
  }

  // --- Baustellen --------------------------------------------------------------
  _tickWorks(dt) {
    const w = this.works;
    if (w) {
      w.left -= dt;
      const d = dist(this.p, w);
      if (d > 460 || (w.left <= 0 && d > 70)) { this.unjam(w.jam); this.scrap(w.o); this.works = null; this.workWait = 90 + Math.random() * 90; }
      return;
    }
    if ((this.workWait -= dt) > 0) return;
    this.workWait = 25;
    const q = this.spot(110, 300, 9);
    if (!q || this.world.missions.active) return;
    this.works = { x: q.x, z: q.z, left: 150 + Math.random() * 120, o: this.thing('works', q.x, q.z, q.yaw), jam: this.jam(q) };
  }

  // --- Sätze der Passanten --------------------------------------------------------
  fits(g) {
    const b = this.book, d = this.district;
    if (g.d && g.d !== d) return false;
    if (g.deed && b.recent(24, d)?.k !== g.deed) return false;
    if (g.rep && b.mood(d) !== g.rep) return false;
    if (g.fest && !b.party) return false;
    if (g.markt && !b.market) return false;
    return this.engine.story.test(g.if);
  }

  // Satz zur Lage; wer etwas zu Fahndung oder letzten Taten sagen kann, tut es öfter. Kein Satz zweimal in 60.
  chat() {
    const groups = CHATTER.filter((g) => this.fits(g)).map((g) => ({ g, w: g.id === 'fahndung' ? 9 : g.deed ? 4 : g.rep || g.fest || g.markt ? 3 : g.id === 'immer' ? 2 : 2 }));
    for (let i = 0; i < 12; i++) {
      let r = Math.random() * groups.reduce((n, x) => n + x.w, 0);
      const { g } = groups.find((x) => (r -= x.w) <= 0) || groups[0], k = Math.floor(Math.random() * g.lines.length), id = `${g.id}${k}`;
      if (this.said.includes(id)) continue;
      this.said.push(id);
      if (this.said.length > 60) this.said.shift();
      return g.lines[k];
    }
    return null;
  }

  _tickChat(dt) {
    if ((this.chatWait -= dt) > 0) return;
    this.chatWait = 1.5;
    if (!this.foot || this.world.missions.active?.talking) return;
    const near = this.world.traffic.pedestrians.filter((a) => a.line && !a.dead && !(a.panic > 0) && a.mesh.visible && dist(a.mesh.position, this.p) < 10);
    if (!near.length || (this.scene && dist(this.p, this.scene.side) < HEAR)) return;
    const l = this.chat();
    if (l) { this.say(pick(near).mesh.position, l); this.chatWait = 7 + Math.random() * 7; }
  }

  // --- Takt ---------------------------------------------------------------------
  reset() { this.stop(); if (this.works) { this.unjam(this.works.jam); this.scrap(this.works.o); this.works = null; } this.wait = 35; }

  markers() {
    const s = this.scene, out = [];
    if (s && !s.over) out.push({ x: s.side.x, z: s.side.z, kind: 'npc', label: tx(s.def.name) });
    if (s && s.act && s.act.goal) out.push({ x: s.act.goal.x, z: s.act.goal.z, kind: 'target', label: '' });
    return out;
  }

  update(dt, time) {
    const street = this.world.mode === 'street' && !this.world.hideout.active;
    this.root.visible = street;
    if (!street || !dt || this.story.open) return;
    if (this.state !== this.engine.state) { if (this.state) this.reset(); this.state = this.engine.state; }
    this._tickWorks(dt);
    this._tickChat(dt);
    if (this.scene) this._tickScene(dt, time);
    else if ((this.wait -= dt) <= 0) {
      this.wait = 6;
      if (!this.world.missions.active && !this.engine.state.wanted && !this.engine.isJailed() && (this.foot || this.world.player.speed < 6)) this.start();
    }
    if (!this.dirty && !this.slots.some(Boolean)) return;
    this.dirty = false;
    const p = this.p;
    this.slots.forEach((f) => {
      if (!f) return;
      if (!f.walk) { const w = dist(p, f) < 9 ? Math.atan2(p.x - f.x, p.z - f.z) : f.rest; f.heading += Math.atan2(Math.sin(w - f.heading), Math.cos(w - f.heading)) * Math.min(1, dt * 6); }
      this.proxy.position.set(f.x, 0.28, f.z);
      this.proxy.rotation.set(0, f.heading, 0);
      const arms = f.arms && !this.scene?.over;
      this.crowd.setAnim(f.slot, f.slot * 2.1, f.walk || (arms ? 0.3 : 0), arms && !f.walk ? 3 : 0);
      this.crowd.write(f.slot, this.proxy, true);
    });
    this.crowd.commit(time);
  }
}
