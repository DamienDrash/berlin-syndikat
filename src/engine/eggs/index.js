import * as THREE from 'three';
import { Crowd } from '../models.js';
import { besideRoad } from '../storySteps.js';
import { sfx } from '../sound.js';
import { settings } from '../settings.js';
import { CAST } from '../../data/story/cast.js';
import { tx } from '../../data/story/dsl.js';
import { BEARS_NEEDED, CATS_NEEDED, CAT_SPOTS, CODE, DOENER, EGGS, SPOTS, WHEN, catSpot } from '../../data/secrets/eggs.js';
import { EGG_CAST, LETTERS, LINES, SAY, standLines } from '../../data/secrets/eggTexts.js';
import { RAD } from '../secretPlaces.js';
import * as K from './kits.js';
import { tones, CHASE, SILENCE } from './tones.js';

// ---------------------------------------------------------------------------
// Fünfzehn Geheimnisse der Stadt. Jedes ist ein kleines Objekt mit Ort und Umkreis; nur wer nah ist,
// kostet Rechenzeit. Lebenslauf: where() → start() → tick(dt) … → stop(). hint()/use() für die Aktionstaste.
// Regeln: src/data/secrets/eggs.js, Texte: eggTexts.js, Zustand: state.secrets.eggs[id].
// ---------------------------------------------------------------------------
Object.assign(CAST, EGG_CAST);
const PEOPLE = 10, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const fill = (pair, v) => tx(pair).replace(/\{(\w+)\}/g, (_, k) => v[k]);

class Egg {
  constructor(m, id, r) { Object.assign(this, { m, id, r, world: m.world, on: false }); this.objs = []; this.people = []; }
  get s() { return this.m.book.egg(this.id); }
  get done() { return this.m.book.eggDone(this.id); }
  get open() { return WHEN[this.id](this.m.now); }
  get p() { return this.world.player.pos; }
  get foot() { return !this.world.player.inVehicle; }
  where() { return null; }
  start() {} tick() {} hint() { return null; } use() {}
  stop() {
    this.objs.forEach((o) => { this.world.scene.remove(o); if (o.geometry) o.geometry.dispose(); });
    this.people.forEach((f) => this.m.free(f));
    this.objs = []; this.people = []; this.at = null;
  }
  // Modell in die Welt stellen
  put(kit, x, z, rot = 0, y = 0.16) {
    const o = new THREE.Mesh(kit.geometry(), this.world.tileMats.flat);
    o.castShadow = true;
    o.position.set(x, y, z);
    o.rotation.y = rot;
    this.world.scene.add(o);
    this.objs.push(o);
    return o;
  }
  drop(o) { this.world.scene.remove(o); o.geometry.dispose(); this.objs = this.objs.filter((q) => q !== o); }
  person(who, x, z, heading = 0) { const f = this.m.person(who, x, z, heading); if (f) this.people.push(f); return f; }
  // Fester Platz neben der Straße, zur Kamera gedreht
  beside(q, w = 6) { const a = besideRoad(this.world, q.x, q.z, w); return a && { x: a.x, z: a.z, yaw: this.world.footYawAt(a.x, a.z) || 0 }; }
  near(q, r) { return q && this.foot && dist(this.p, q) < r; }
  say(at, pair, v = {}) { this.m.say(at, fill(pair, v)); }
  hintAt(q, pair, y = 4.2) { return { action: 'interact', text: tx(pair), anchor: { x: q.x, y, z: q.z } }; }
}

// 1 · Riesenrad: nachts dreht es sich, eine Runde mit Blick über die Stadt, danach der Karussellmast
class Rad extends Egg {
  where() { return this.m.places ? RAD : null; }
  start() { this.pl = this.m.places; this.q = this.pl.at('riesenrad', 6, 9); this.mast = this.pl.at('riesenrad', -16, 18); this.quast = this.person('quast', this.q.x, this.q.z); this.beat = this.step = 0; }
  stop() { if (this.ride) this._end(false); if (this.pl) this.pl.turning = false; super.stop(); }
  tick(dt) {
    this.pl.turning = this.open || Boolean(this.ride);
    const d = dist(this.p, RAD);
    if (this.pl.turning && d < 130) {
      if (!this.heard) { this.heard = true; this.m.toast(SAY.spieluhr); }
      if ((this.beat -= dt) <= 0) { this.beat = 0.21; tones.organ(this.step++, this.ride ? 0.8 : Math.max(0.1, 1 - d / 130)); }
    }
    if (!this.ride) return;
    const r = this.ride, w = this.world, g = this.pl.gondola(r.i);
    r.t += dt;
    w.keys.clear();
    this.p.set(r.x, this.p.y, r.z);
    const h = Math.max(0, (g.y - RAD.y) / RAD.r + 1) / 2, q = this.pl.at('riesenrad', 0, g.z);
    if (r.f) Object.assign(r.f, { x: q.x, z: q.z, y: g.y - 2.4, heading: Math.PI / 4 });
    w.desiredZoom = r.zoom / (1 + (settings.values.reduceMotion ? 2.5 : 6 * h));
    [9, 18, 27].forEach((at, i) => { if (r.t > at && r.said === i) { r.said++; this.say(q, SAY.rad_oben[i]); } });
    if (r.t > 39.3) this._end();
  }
  go() {
    const w = this.world, i = this.pl.gondolas.reduce((b, _, k) => (this.pl.gondola(k).y < this.pl.gondola(b).y ? k : b), 0);
    this.ride = { t: 0, i, said: 0, x: this.p.x, z: this.p.z, zoom: w.desiredZoom, f: this.m.person(null, RAD.x, RAD.z) };
    w.player.crowd.mesh.visible = w.player.ring.visible = false;
  }
  _end(talk = true) {
    const w = this.world, r = this.ride;
    this.ride = null;
    this.m.free(r.f);
    w.desiredZoom = r.zoom;
    w.player.crowd.mesh.visible = w.player.ring.visible = true;
    if (!talk) return;
    this.s.ridden = true;
    this.m.engine.skipMinutes(10);
    this.m.talk(LINES.quast_danach);
  }
  hint() {
    if (this.ride) return { action: 'interact', text: tx(['Aussteigen', 'Get out']) };
    if (this.s.ridden && !this.done && this.near(this.mast, 3.2)) return this.hintAt(this.mast, ['Klappe im Mast öffnen', 'Open the flap in the mast']);
    return this.near(this.q, 3.4) ? this.hintAt(this.q, ['Mit Herrn Quast reden', 'Talk to Herr Quast']) : null;
  }
  use() {
    if (this.ride) this._end();
    else if (this.s.ridden && !this.done && this.near(this.mast, 3.2)) this.m.talk(LINES.mast);
    else this.m.talk(this.open ? LINES.quast_nacht : LINES.quast_tag);
  }
}

// 2 · Zahlensender im Autoradio, die Zahlen ergeben eine Straße in der Nähe
class Zahlen extends Egg {
  where() { return [SPOTS.sender, SPOTS.versteck].sort((a, b) => dist(this.p, a) - dist(this.p, b))[0]; }
  start() { this.t = 2; this.i = 0; }
  stop() { this._off(); super.stop(); }
  _off() { if (this.air) { this.air = false; if (sfx.special === SILENCE) sfx.special = null; this.m.ui.showRadio(this.was || ''); } }
  tick(dt) {
    if (this.s.heard && !this.done && !this.at && dist(this.p, SPOTS.versteck) < 200) { this.at = this.beside(SPOTS.versteck); if (this.at) this.put(K.crateKit(), this.at.x, this.at.z, this.at.yaw); }
    const air = this.open && !this.foot && !this.done && dist(this.p, SPOTS.sender) < 900;
    if (!air) { this._off(); return; }
    if (!this.air) { this.air = true; this.was = this.m.ui.radioName; sfx.special = SILENCE; this.t = 1.2; }
    if ((this.t -= dt) > 0) return;
    if (this.i === 0) this.m.toast(SAY.sender, { n: CODE.join(' – ') });
    if (this.i < CODE.length) { this.t = 1.9; tones.number(CODE[this.i]); this.m.ui.showRadio(`* * *  ${CODE[this.i]}  * * *`); this.i++; return; }
    this.i = 0; this.t = 4;
    if (!this.s.heard) { this.s.heard = true; this.m.toast(SAY.sender_notiz); this.m.changed(); }
  }
  hint() { return !this.done && this.near(this.at, 3.4) ? this.hintAt(this.at, ['Alte Kiste öffnen', 'Open the old box'], 3) : null; }
  use() { this.m.talk(LINES.zahlen_kiste); }
}

// 3 · Siemensbahn: bei Nebel nur Geräusche, beim dritten Nebeltag kommt der Zug wirklich
class Zug extends Egg {
  where() { return this.m.places ? this.m.places.site('bahnsteig') : null; }
  start() { this.t = 0; this.stage = 0; this.beat = 0; }
  local(x) { return this.m.places.at('bahnsteig', x, 7.4); }
  tick(dt) {
    if (this.train) { this._drive(dt); return; }
    if (!this.open || dist(this.p, this.where()) > 60) { this.t = 0; this.stage = 0; return; }
    this.t += dt;
    const days = this.s.days || [], day = this.m.now.day;
    if (this.stage === 0 && this.t > 4) { this.stage = 1; tones.gong(); this.m.toast(SAY.gong); this.m.toast(SAY.ansage); }
    if (this.stage === 1 && this.t > 8) {
      this.stage = 2; this.m.toast(SAY.grollen);
      if (!days.includes(day)) this.s.days = [...days, day];
      if (!this.done && this.s.days.length >= 3) { this.x = -150; this.wait = 0; this.train = this.put(K.trainKit(), 0, 0, this.where().rot); this._drive(0); }
    }
    if (this.stage === 2 && this.t < 20 && (this.beat -= dt) <= 0) { this.beat = 0.62; tones.rails(Math.sin(((this.t - 8) / 12) * Math.PI)); }
    if (this.stage === 2 && this.t > 20) { this.stage = 3; this.m.toast(SAY.vorbei); }
    if (this.t > 75) { this.t = 0; this.stage = 0; }
  }
  _drive(dt) {
    const stop = 0;
    if (this.x < stop) {
      this.x = Math.min(stop, this.x + Math.max(0.8, Math.min(16, (stop - this.x) * 0.45)) * dt);
      if (this.x > -14 && !this.squeal) { this.squeal = true; tones.brake(); }
    } else if (!this.leaving) {
      this.wait += dt;
      if (!this.asked && this.wait > 0.8 && this.foot && dist(this.p, this.local(0)) < 26) { this.asked = true; this.m.talk(LINES.zug, () => { this.leaving = 0.4; }); }
      if (this.wait > 40 && !this.asked) this.leaving = 0.4;       // niemand da: nächstes Mal wieder
    } else {
      this.leaving = Math.min(18, this.leaving + dt * 3);
      this.x += this.leaving * dt;
      if (this.x > 170) { this.drop(this.train); this.train = null; this.leaving = this.asked = this.squeal = 0; this.t = 21; this.stage = 3; return; }
    }
    if (this.x !== stop && (this.beat -= dt) <= 0) { this.beat = 0.4; tones.rails(1 - Math.min(0.9, Math.abs(this.x) / 170)); }
    const q = this.local(this.x);
    this.train.position.set(q.x, 0.4, q.z);
  }
}

// 4 · Wildschwein: Diebstahl, Verfolgung mit eigener Musik, je nach Umgang kommt später die Familie
class Schwein extends Egg {
  where() { return SPOTS.schwein; }
  tick(dt) {
    const s = this.s, c = this.m.now;
    if (this.fam) return;
    if (this.boar) { this._chase(dt); return; }
    if (this.done || !this.open || !this.foot || dist(this.p, SPOTS.schwein) > 110) return;
    if (s.friend) { if (c.day >= s.friend + 2) this._family(); return; }
    if (s.day === c.day || this.m.busy) return;
    const a = Math.random() * 6.28, spot = [0, 1, 2, 3, 4, 5].map((i) => ({ x: this.p.x + Math.sin(a + i) * 26, z: this.p.z + Math.cos(a + i) * 26 })).find((q) => this.world._canStandAt(q.x, q.z) && !this.world.tiles.onWater(q.x, q.z));
    if (!spot) return;
    this.boar = this.put(K.boarKit(), spot.x, spot.z);
    Object.assign(this, { phase: 'come', t: 0, run: 0, dir: 0 });
    tones.grunt();
  }
  stop() { this._music(false); this.boar = this.bag = this.fam = null; super.stop(); }
  _music(on) { if (on) sfx.special = CHASE; else if (sfx.special === CHASE) sfx.special = null; }
  _step(speed, want, dt) {
    const b = this.boar.position, ok = (a) => { const x = b.x + Math.sin(a) * 1.8, z = b.z + Math.cos(a) * 1.8; return this.world._canStandAt(x, z) && !this.world.tiles.onWater(x, z); };
    const a = [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.6, -2.6].map((o) => want + o).find(ok);
    if (a !== undefined) { this.dir = a; b.x += Math.sin(a) * speed * dt; b.z += Math.cos(a) * speed * dt; }
    this.run += speed * dt;
    this.boar.rotation.y = this.dir;
    b.y = 0.16 + (settings.values.reduceMotion ? 0 : Math.abs(Math.sin(this.run * 1.6)) * 0.22);
  }
  _chase(dt) {
    const b = this.boar.position, d = dist(b, this.p), away = Math.atan2(b.x - this.p.x, b.z - this.p.z);
    this.t += dt;
    if (this.phase === 'come') {
      this._step(8.5, away + Math.PI, dt);
      if (d < 1.9) {
        const st = this.m.engine.state;
        this.loot = Math.min(120, Math.floor(st.dirtyCash + st.cleanCash));
        if (this.loot) this.m.engine._pay(this.loot, false);
        this.phase = 'flee'; this.t = 0;
        tones.grunt(); this.m.toast(SAY.klau, { n: this.loot }); this.say(b, SAY.grunz); this._music(true);
        this.bag = this.put(K.bagKit(), b.x, b.z);
      } else if (this.t > 14) this._gone();
      return;
    }
    // etwas langsamer als eine rennende Figur, wird müde
    this._step(this.t < 1.5 ? 9 : d < 16 ? Math.max(4.6, 6.5 - this.t * 0.05) : 4, away + Math.sin(this.t * 0.8) * 0.7, dt);
    if ((this.oink = (this.oink || 0) - dt) <= 0) { this.oink = 4; tones.grunt(); this.say(b, SAY.grunz); }
    this.bag.position.set(b.x + Math.sin(this.dir) * 1.8, b.y + 0.5, b.z + Math.cos(this.dir) * 1.8);
    this.bag.rotation.y = this.dir;
    if (this.t > 2 && this.foot && d < 2.3) {
      this._music(false); tones.grunt();
      this.phase = 'talk';
      this.m.talk(LINES.schwein_erwischt, () => { if (this.boar) this._gone(false); });
    } else if (this.phase === 'flee' && (d > 75 || this.t > 90)) this._gone();
  }
  back() { this.m.engine.state.dirtyCash += this.loot || 0; }
  _gone(lost = true) {
    this._music(false);
    this.s.day = this.m.now.day;
    if (lost && this.phase === 'flee') this.m.toast(SAY.schwein_weg);
    if (this.s.friend === true) this.s.friend = this.m.now.day;
    [this.boar, this.bag].filter(Boolean).forEach((o) => this.drop(o));
    this.boar = this.bag = null;
  }
  _family() {
    const q = this.beside({ x: this.p.x, z: this.p.z }, 10) || { x: this.p.x + 12, z: this.p.z };
    const yaw = Math.atan2(this.p.x - q.x, this.p.z - q.z), bx = Math.cos(yaw), bz = -Math.sin(yaw);
    this.fam = { x: q.x, z: q.z };
    this.put(K.boarKit(), q.x, q.z, yaw);
    for (let i = 0; i < 5; i++) this.put(K.boarKit(true), q.x - bx * (1.4 + i * 0.95), q.z - bz * (1.4 + i * 0.95), yaw);
    this.put(K.bagKit('#c98a9c'), q.x + Math.sin(yaw) * 2.2, q.z + Math.cos(yaw) * 2.2, yaw);
    tones.grunt(); this.say(this.fam, SAY.grunz);
  }
  marker() { return this.boar && this.phase === 'flee' ? this.boar.position : null; }
  hint() { return this.fam && !this.done && this.near(this.fam, 4) ? this.hintAt(this.fam, ['Langsam näher gehen', 'Go closer, slowly'], 3) : null; }
  use() { this.m.talk(LINES.schwein_familie); }
}

// 5 · Zwölf Dönerbuden, zwölf Meinungen
class Bude extends Egg {
  constructor(m, site) { super(m, 'doener', 170); this.site = site; }
  where() { return this.site; }
  start() {
    this.at = this.beside(this.site, 9);
    if (!this.at) return;
    this.put(K.standKit(this.site.i), this.at.x, this.at.z, this.at.yaw);
    const n = { x: Math.sin(this.at.yaw), z: Math.cos(this.at.yaw) };
    this.front = { x: this.at.x + n.x * 2.6, z: this.at.z + n.z * 2.6 };
    this.who = this.person(`bude${this.site.i}`, this.at.x - n.x * 0.35, this.at.z - n.z * 0.35, this.at.yaw);
    if (this.who) this.who.y = 1.1;
    this.solid = { ...this.at, r: 2.0 };
    this.world.solids.push(this.solid);
  }
  stop() { if (this.solid) this.world.solids.splice(this.world.solids.indexOf(this.solid), 1); this.solid = null; super.stop(); }
  tick() { if (this.who) this.who.hidden = !this.open; }
  hint() { return this.open && this.near(this.front, 3.2) ? this.hintAt(this.at, ['Einen Döner bestellen', 'Order a doner'], 5.2) : null; }
  use() {
    const n = this.s.n || (this.s.n = {}), i = this.site.i;
    this.m.talk(standLines(i, Boolean(n[i]), !this.done && !n[i] && Object.keys(n).length === DOENER.length - 1));
  }
}

// 6 · Die Katze: Platz je nach Wetter und Uhrzeit
class Katze extends Egg {
  where() { return CAT_SPOTS[1]; }
  _spot() { return catSpot(this.m.now); }
  start() { this.i = -1; }
  tick() {
    const i = this.done ? -1 : this._spot();
    if (i === this.i && this.at) return;
    if (this.at && dist(this.p, this.at) < 45) return;       // sie geht nie, solange man hinschaut
    if (this.cat) this.drop(this.cat);
    this.cat = null; this.i = i; this.at = null;
    if (i < 0) return;
    this.at = this.beside(CAT_SPOTS[i]);
    if (this.at) this.cat = this.put(K.catKit(i % 2 === 0), this.at.x, this.at.z, this.at.yaw);
  }
  hint() { return this.cat && this.near(this.at, 3) ? this.hintAt(this.at, ['Katze streicheln', 'Stroke the cat'], 2.6) : null; }
  use() {
    const seen = this.s.seen || (this.s.seen = {}), old = seen[this.i];
    seen[this.i] = true;
    const n = Object.keys(seen).length;
    tones.purr(); this.say(this.at, SAY.katze);
    this.m.toast(old ? SAY.katze_alt : SAY.katze_neu, { n });
    if (n >= CATS_NEEDED && !this.done) { tones.meow(); this.m.finish('katze', { respect: 15, crewLoyal: 4 }); this.drop(this.cat); this.cat = this.at = null; }
  }
}

// 7 · Landebahn auf dem Tempelhofer Feld
class Landebahn extends Egg {
  where() { return SPOTS.feld; }
  start() { this.wait = 0; this.lamps = []; this.state = 'aus'; }
  stop() { this.plane = this.box = null; super.stop(); }
  tick(dt) {
    const on = this.open || this.state !== 'aus';
    if (on && !this.lamps.length) for (let i = 0; i < 13; i++) [-9, 9].forEach((z) => this.lamps.push(this.put(K.lampKit(i === 0 || i === 12 ? '#ff5a3a' : '#ffe9a0'), SPOTS.feld.x + (i - 6) * 16, SPOTS.feld.z + z)));
    if (!on && this.lamps.length) { this.lamps.forEach((o) => this.drop(o)); this.lamps = []; }
    if (this.state === 'aus') {
      this.wait = this.open && !this.done && dist(this.p, SPOTS.feld) < 110 ? this.wait + dt : 0;
      if (this.wait > 7) { this.state = 'flug'; this.fx = -190; this.beat = 0; this.plane = this.put(K.planeKit(), 0, 0, Math.PI / 2, 26); this.m.toast(SAY.motor); }
    } else if (this.state === 'flug') {
      this.fx += 26 * dt;
      this.plane.position.set(SPOTS.feld.x + this.fx, 26, SPOTS.feld.z - 14);
      if ((this.beat -= dt) <= 0) { this.beat = 0.16; tones.propeller(1 - Math.min(0.9, Math.abs(this.fx) / 190)); }
      if (this.fx > -6 && !this.box) { this.box = this.put(K.chuteKit(), SPOTS.feld.x, SPOTS.feld.z, 0.4, 25); this.m.toast(SAY.abwurf); }
      if (this.box && this.box.position.y > 0.16) this.box.position.y = Math.max(0.16, this.box.position.y - 3.4 * dt);
      if (this.box && this.box.position.y <= 0.16 && !this.at) { this.drop(this.box); this.box = this.put(K.crateKit(), SPOTS.feld.x, SPOTS.feld.z, 0.4); tones.thump(); this.at = { x: SPOTS.feld.x, z: SPOTS.feld.z }; }
      if (this.fx > 230 && this.at) { this.drop(this.plane); this.plane = null; this.state = 'kiste'; }
    }
  }
  hint() { return this.at && !this.done && this.near(this.at, 3.4) ? this.hintAt(this.at, ['Kiste öffnen', 'Open the crate'], 3) : null; }
  use() { this.m.talk(LINES.landebahn, () => { if (this.done && this.box) { this.drop(this.box); this.box = this.at = null; this.state = 'aus'; } }); }
}

// 8 · Gemüseschlacht auf der Oberbaumbrücke
class Gemuese extends Egg {
  where() { return SPOTS.bruecke; }
  start() { this.set = false; }
  stop() { this.game = null; this.set = false; super.stop(); }
  _setup() {
    const w = this.world, r = SPOTS.bruecke;   // die Fahrbahn neben der Hochbahn
    // Richtung der Brücke: von Kreuzberg nach Friedrichshain
    const a = Math.atan2(92, -119), u = { x: Math.sin(a), z: Math.cos(a) }, v = { x: u.z, z: -u.x };
    this.mid = { x: r.x, z: r.z }; this.u = u;
    const free = (x, z) => (w._canStandAt(x, z) ? { x, z } : null);
    this.teams = [-1, 1].map((s) => [-3, -1, 1, 3].map((o) => {
      const q = [10, 8, 12, 6].map((d) => free(r.x + u.x * d * s + v.x * o, r.z + u.z * d * s + v.z * o)).find(Boolean);
      const f = q && this.person(null, q.x, q.z, a + (s > 0 ? Math.PI : 0));
      if (f) f.fix = true;
      return f;
    }).filter(Boolean));
    [-1, 1].forEach((s) => this.put(K.barrelKit(), r.x + u.x * 13 * s, r.z + u.z * 13 * s, a));
    this.boss = this.person('gemuesefrau', r.x + v.x * 5, r.z + v.z * 5);
    this.set = true; this.shots = []; this.cd = 1;
  }
  tick(dt) {
    if (this.open && !this.set) this._setup();
    if (!this.open && this.set && !this.game) { this.stop(); return; }
    if (!this.set) return;
    const g = this.game;
    if ((this.cd -= dt) <= 0) {
      this.cd = g ? 0.75 : 0.6;
      const s = Math.random() < 0.5 ? 0 : 1, me = g ? 1 - g.side : s, from = this.teams[me][Math.floor(Math.random() * this.teams[me].length)];
      const foe = this.teams[1 - me][Math.floor(Math.random() * this.teams[1 - me].length)];
      if (from && foe) this._throw(from, g && Math.random() < 0.7 ? { x: this.p.x, z: this.p.z } : foe, g ? 'me' : null);
    }
    this.shots = this.shots.filter((q) => {
      q.t += dt / q.dur;
      const k = Math.min(1, q.t);
      q.o.position.set(q.a.x + (q.b.x - q.a.x) * k, 1.6 + Math.sin(k * Math.PI) * 2.6, q.a.z + (q.b.z - q.a.z) * k);
      if (k < 1) return true;
      this.drop(q.o);
      const fx = this.world.effects;
      if (fx) fx.emit('debris', q.b.x, 1.2, q.b.z, 5, 0.4);
      if (dist(this.p, q.b) < 40) tones.splat();
      if (q.kind === 'me' && this.game && dist(this.p, q.b) < 1.3) { this.game.taken++; this.say(this.p, SAY.platsch); }
      if (q.kind === 'my' && this.game) { this.game.hits++; this.say(q.b, SAY.platsch); }
      return false;
    });
    if (this.game && this.game.hits >= 10) { this.game = null; this.m.talk(LINES.gemuese_sieg); }
    else if (this.game && this.game.taken >= 6) { this.game = null; this.m.toast(SAY.raus); }
    else if (this.game && dist(this.p, this.mid) > 45) this.game = null;
  }
  _throw(a, b, kind) { const o = this.put(K.veggieKit(Math.floor(Math.random() * 5)), a.x, a.z); this.shots.push({ o, a: { x: a.x, z: a.z }, b: { x: b.x, z: b.z }, t: 0, dur: Math.max(0.45, dist(a, b) / 17), kind }); }
  go() {
    const d = (this.p.x - this.mid.x) * this.u.x + (this.p.z - this.mid.z) * this.u.z;
    this.game = { side: d > 0 ? 1 : 0, hits: 0, taken: 0, cd: 0 };
  }
  hint() {
    if (this.game) return { action: 'interact', text: `${tx(['Werfen', 'Throw'])} · ${this.game.hits} / 10` };
    return this.set && !this.done && this.near(this.boss, 3.6) ? this.hintAt(this.boss, ['Mit Renate reden', 'Talk to Renate']) : null;
  }
  use() {
    const g = this.game;
    if (!g) { this.m.talk(LINES.gemuese); return; }
    const now = performance.now();
    if (now - g.cd < 450) return;
    g.cd = now;
    const foe = this.teams[1 - g.side].reduce((b, f) => (dist(f, this.p) < dist(b, this.p) ? f : b)), d = dist(foe, this.p);
    this.world.player.faceTowards(foe.x, foe.z);
    tones.throw_();
    const miss = d > 24 || Math.random() < 0.2 ? 2.5 : 0;
    this._throw(this.p, { x: foe.x + miss, z: foe.z }, miss ? null : 'my');
  }
}

// 9 · Fernsehturm: der Lichtfleck wandert über den Alex und bleibt an einer Stelle stehen
class Kugel extends Egg {
  where() { return SPOTS.alex; }
  stop() { this.beam = this.spot = null; super.stop(); }
  tick() {
    if (this.done || !this.open) { if (this.spot) this.stop(); return; }
    if (!this.at) {
      const r = this.world.tiles.meetingPoint(SPOTS.alex.x, SPOTS.alex.z);
      this.at = r && this.beside(r);
      if (!this.at) return;
      this.put(K.stoneKit(), this.at.x, this.at.z, 0.5);
      const mat = (o) => new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
      this.spot = new THREE.Mesh(new THREE.CircleGeometry(3, 24).rotateX(-Math.PI / 2), mat(0.55));
      this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.6, 1, 12, 1, true).translate(0, 0.5, 0), mat(0.1));
      [this.spot, this.beam].forEach((o) => { this.world.scene.add(o); this.objs.push(o); });
      tones.shine();
    }
    // zwischen halb fünf und halb sechs steht der Fleck still
    const u = (this.m.now.hour - 16) / 2 - 0.5, off = Math.sign(u) * Math.max(0, Math.abs(u) - 0.25) * 120;
    const x = this.at.x + off, z = this.at.z + off * 0.5, t = SPOTS.turm;
    this.spot.position.set(x, 0.3, z);
    this.beam.position.set(x, 0.3, z);
    const dir = new THREE.Vector3(t.x - x, t.y, t.z - z);
    this.beam.scale.set(1, dir.length(), 1);
    this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.still = off === 0;
  }
  hint() { return this.spot && this.still && this.near(this.at, 3.2) ? this.hintAt(this.at, ['Im Lichtfleck nachsehen', 'Look inside the patch of light'], 3) : null; }
  use() { this.m.talk(LINES.kugel); }
}

// 10 · Rohrpost: ein Brief je Spieltag
class Rohrpost extends Egg {
  where() { return SPOTS.rohrpost; }
  start() { this.at = this.beside(SPOTS.rohrpost); if (this.at) this.put(K.tubeKit(), this.at.x, this.at.z, this.at.yaw); }
  hint() { return this.near(this.at, 3.4) ? this.hintAt(this.at, ['In die Rohrpostbüchse schauen', 'Look into the pneumatic post canister'], 4) : null; }
  use() {
    const s = this.s, day = this.m.now.day, n = s.n || 0;
    if (this.done || s.day === day) { this.m.toast(SAY.rohr_still); return; }
    tones.tube(); this.say(this.at, SAY.rohr);
    this.m.talk(LETTERS[n], () => { s.n = n + 1; s.day = day; tones.tube(); this.m.changed(); });
  }
}

// 11 · Schloss Tegel: klopft nur, wenn man stehen bleibt
class Geist extends Egg {
  where() { return SPOTS.tegel; }
  start() { this.t = 0; this.n = 0; this.lx = this.lz = 0; }
  tick(dt) {
    if (this.done || !this.open || !this.foot || dist(this.p, SPOTS.tegel) > 70) { this.t = this.n = 0; return; }
    if (Math.hypot(this.p.x - this.lx, this.p.z - this.lz) > 0.15) {
      if (this.n) this.m.toast(SAY.still);
      this.t = this.n = 0; this.lx = this.p.x; this.lz = this.p.z;
      return;
    }
    this.t += dt;
    if (this.t < 7 * (this.n + 1)) return;
    this.n++;
    tones.knock();
    const a = this.n * 2.1;
    this.say({ x: this.p.x + Math.sin(a) * 4, z: this.p.z + Math.cos(a) * 4 }, SAY.poch);
    if (this.n === 3) { this.n = 0; this.t = -5; this.m.talk(LINES.geist); }
  }
}

// 12 · Müggelsee bei Vollmond
class See extends Egg {
  where() { return SPOTS.see; }
  start() {
    this.at = this.beside(SPOTS.see, 4);
    if (this.at) this.man = this.person('angler', this.at.x, this.at.z);
    this.t = 0;
  }
  stop() { this.it = null; super.stop(); }
  tick(dt) {
    if (this.man) this.man.hidden = !(this.m.now.hour >= 19 || this.m.now.hour < 5);
    if (this.done || !this.at || (!this.it && (!this.open || !this.foot || dist(this.p, this.at) > 24))) { this.t = 0; return; }
    this.t += dt;
    if (this.t > 5 && !this.it) { tones.deep(); this.m.toast(SAY.see); this.it = this.put(K.lakeKit(), this.at.x - 3, this.at.z + 24, 0, -6); }
    if (!this.it) return;
    const k = (this.t - 5) / 14, up = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);
    this.it.position.set(this.at.x - 6 + k * 14, -5.2 + up * 5.4, this.at.z + 24);
    if (k >= 1) { this.drop(this.it); this.it = null; this.t = -60; this.m.talk(LINES.see); }
  }
  hint() { return this.man && !this.man.hidden && !this.it && this.near(this.at, 3.4) ? this.hintAt(this.at, ['Mit dem Angler reden', 'Talk to the angler']) : null; }
  use() { this.m.talk(this.open && !this.done ? LINES.angler_vorher : LINES.angler_sonst); }
}

// 13 · Die Ampel hat Feierabend
class Ampel extends Egg {
  where() { return SPOTS.ampel; }
  start() { this.at = this.beside(SPOTS.ampel, 12); this.sig = this.at && this.put(K.signalKit(false), this.at.x, this.at.z, this.at.yaw); }
  stop() { this.man = null; super.stop(); }
  tick(dt) {
    if (!this.at || this.done) return;
    if (!this.man) {
      if (!this.open || !this.foot || dist(this.p, this.at) > 16 || this.m.busy) return;
      this.sig.geometry.dispose(); this.sig.geometry = K.signalKit(true).geometry();
      this.man = this.put(K.walkerKit(0.95), this.at.x, this.at.z); this.t = 0; this.with = 0; this.beat = this.step = 0;
      tones.click(); this.m.toast(SAY.ampel);
      return;
    }
    // tanzt eine Acht über die Kreuzung und wartet, wenn niemand folgt
    const o = this.man.position, near = dist(this.p, o) < 9;
    if (near) { this.t += dt; this.with += dt; }
    const a = this.t * 0.42, ease = Math.min(1, this.t / 3), c = SPOTS.ampel;
    const x = c.x + Math.sin(a) * 11, z = c.z + Math.sin(a * 2) * 6;
    this.man.position.set(this.at.x + (x - this.at.x) * ease, 0.16 + (settings.values.reduceMotion ? 0 : Math.abs(Math.sin(this.t * 6)) * 0.35), this.at.z + (z - this.at.z) * ease);
    this.man.rotation.y = settings.values.reduceMotion ? 0 : Math.sin(this.t * 3) * 0.9;
    if (near && (this.beat -= dt) <= 0) { this.beat = 0.24; tones.tap(this.step++); }
    if (this.with > 15) { this.with = -999; this.m.talk(LINES.ampel, () => { if (this.man) { this.drop(this.man); this.man = null; this.sig.geometry = K.signalKit(false).geometry(); } }); }
    else if (dist(this.p, this.at) > 90) { this.drop(this.man); this.man = null; this.sig.geometry = K.signalKit(false).geometry(); }
  }
}

// 14 · Die Laube, in der die Stadt gebaut wird
class Laube extends Egg {
  where() { return this.m.places ? this.m.places.site('lauben') : null; }
  start() { this.at = this.m.places.at('lauben', -1.8, 6.6); }
  hint() { return this.near(this.at, 3.4) ? this.hintAt(this.at, ['In die Laube schauen', 'Look into the hut'], 4.6) : null; }
  use() { this.m.talk(LINES.laube); }
}

// 15 · Der Bär: jeden Tag woanders
class Baer extends Egg {
  where() { return this.m.bear; }
  start() { this.day = this.m.now.day; this.at = this.beside(this.m.bear, 8); if (this.at) this.put(K.bearKit(), this.at.x, this.at.z, this.at.yaw); }
  hint() { return this.at && this.s.day !== this.day && this.near(this.at, 3.6) ? this.hintAt(this.at, ['Dem Bären die Nase reiben', 'Rub the bear\'s nose'], 5) : null; }
  use() {
    const s = this.s;
    s.day = this.day; s.n = (s.n || 0) + 1;
    tones.shine();
    this.m.toast(SAY.nase, { n: Math.min(s.n, BEARS_NEEDED) });
    this.m.book.engine.story.apply({ dirty: 100, respect: 4 });
    if (this.world.effects) this.world.effects.emit('spark', this.at.x, 3.2, this.at.z, 8, 0.6);
    if (s.n >= BEARS_NEEDED && !this.done) this.m.finish('baer', { respect: 40 });
    this.m.changed();
  }
}

export class Eggs {
  constructor({ world, engine, ui, story }) {
    Object.assign(this, { world, engine, ui, story, book: engine.secrets });
    if (!world.solids) world.solids = [];
    this.root = new THREE.Group();
    world.scene.add(this.root);
    this.crowd = new Crowd(this.root, PEOPLE);
    this.crowd.scaleVar.fill(1);
    this.proxy = new THREE.Object3D();
    this.folk = Array(PEOPLE).fill(null);
    for (let i = 0; i < PEOPLE; i++) this.crowd.write(i, this.proxy, false);
    this.crowd.commit(0);
    this.refresh();
    this.list = [new Rad(this, 'rad', 300), new Zahlen(this, 'zahlen', 1000), new Zug(this, 'zug', 230), new Schwein(this, 'schwein', 190), ...DOENER.map((d) => new Bude(this, d)),
      new Katze(this, 'katze', 480), new Landebahn(this, 'landebahn', 320), new Gemuese(this, 'gemuese', 170), new Kugel(this, 'kugel', 220), new Rohrpost(this, 'rohrpost', 150),
      new Geist(this, 'geist', 110), new See(this, 'see', 170), new Ampel(this, 'ampel', 150), new Laube(this, 'laube', 120), new Baer(this, 'baer', 170)];
    this.scan = 0;
  }

  get places() { return this.world.streetLife.places; }
  get busy() { return Boolean(this.world.missions.active) || this.engine.state.wanted > 0 || this.engine.isJailed(); }
  refresh() { this.now = this.book.now(); this.bear = this.book.bearPlace(this.now.day); }

  toast(pair, v = {}) { this.ui.toast(fill(pair, v), 'info'); }
  say(at, text) { this.story.speech.say(at, text); }
  changed() { this.ui.renderAll(); }

  // Gespräch; Wirkungen der Geheimnisse gehen in state.secrets, alles andere an die Geschichten
  talk(lines, done = null) {
    const b = this.story.book, rohr = this.book.egg('rohrpost');
    this.story.dialog.start(lines, {
      test: (c) => (c && c.nett ? (rohr.nett || 0) >= c.nett : b.test(c)),
      canPay: (n) => b.canPay(n),
      apply: (f) => this.apply(f)
    }, { done });
  }

  apply(f) {
    if (!f) return;
    if (f.egg) this.book.egg(f.egg[0])[f.egg[1]] = f.egg[2];
    else if (f.nett) { const s = this.book.egg('rohrpost'); s.nett = (s.nett || 0) + f.nett; }
    else if (f.finish) this.finish(...f.finish);
    else if (f.go) this.list.find((x) => x.id === f.go).go();
    else if (f.back) this.list.find((x) => x.id === 'schwein').back();
    else if (f.eat !== undefined) {
      const s = this.book.egg('doener'), m = this.world.missions;
      (s.n || (s.n = {}))[f.eat] = true;
      tones.eat();
      m.health = Math.min(m.maxHp, m.health + 40);
      this.toast(['Buden probiert: {n} von zwölf', 'Stands tried: {n} of twelve'], { n: Object.keys(s.n).length });
    } else this.story.book.apply(f);
  }

  finish(id, { wait = 0, ...effect } = {}) {
    if (!this.book.finishEgg(id, effect)) return;
    if (wait) this.engine.skipMinutes(wait);
    const e = EGGS.find((x) => x.id === id);
    sfx.unlock();
    this.ui.toast(`${tx(['Geheimnis gelüftet:', 'Secret uncovered:'])} ${tx(e.name)} (${this.book.eggsDone} / ${EGGS.length})`, 'success');
    this.engine.save('auto');
    this.changed();
  }

  // Figuren: who aus CAST, null = irgendwer
  person(who, x, z, heading = 0) {
    const slot = this.folk.indexOf(null);
    if (slot < 0) return null;
    if (who) this.crowd.setLook(slot, CAST[who].look); else this.crowd.randomLook(slot);
    return (this.folk[slot] = { slot, x, z, y: 0.28, rest: heading, heading });
  }
  free(f) { if (f && this.folk[f.slot] === f) { this.folk[f.slot] = null; this.crowd.write(f.slot, this.proxy, false); this.dirty = true; } }

  // Neuer Spielstand
  reset() { this.list.forEach((x) => { if (x.on) { x.on = false; x.stop(); } x.heard = false; }); this.scan = 0; }

  _scan() {
    this.refresh();
    const p = this.world.player.pos;
    this.list.forEach((x) => {
      const q = x.where(), near = q && dist(p, q) < x.r + (x.on ? 40 : 0), moved = x.on && x.id === 'baer' && x.day !== this.now.day && dist(p, x.at || q) > 60;
      if (x.on && (!near || moved)) { x.on = false; x.stop(); }
      else if (!x.on && near && this.world.tiles.isLoadedAt(q.x, q.z)) { x.on = true; x.start(); }
    });
  }

  update(dt, time) {
    const street = this.world.mode === 'street' && !this.world.hideout.active;
    this.root.visible = street;
    if (!street || !dt || this.story.open) return;
    if ((this.scan -= dt) <= 0) { this.scan = 0.6; this._scan(); }
    this.list.forEach((x) => { if (x.on) x.tick(dt); });
    if (!this.dirty && !this.folk.some(Boolean)) return;
    this.dirty = false;
    const p = this.world.player.pos;
    this.folk.forEach((f) => {
      if (!f) return;
      if (!f.fix && !f.hidden) { const w = dist(p, f) < 11 && f.y < 2 ? Math.atan2(p.x - f.x, p.z - f.z) : f.rest; f.heading += Math.atan2(Math.sin(w - f.heading), Math.cos(w - f.heading)) * Math.min(1, dt * 6); }
      this.proxy.position.set(f.x, f.y, f.z);
      this.proxy.rotation.set(0, f.heading, 0);
      this.crowd.setAnim(f.slot, f.slot * 2.1, 0, 0);
      this.crowd.write(f.slot, this.proxy, !f.hidden);
    });
    this.crowd.commit(time);
  }

  // Punkte für die Minikarte
  markers() { return this.list.map((x) => x.on && x.marker && x.marker()).filter(Boolean).map((q) => ({ x: q.x, z: q.z, kind: 'npc', label: '' })); }

  _active() {
    if (this.world.missions.active || this.world.mode !== 'street') return null;
    for (const x of this.list) { const h = x.on && x.hint(); if (h) return { x, h }; }
    return null;
  }
  hint() { return this._active()?.h || null; }
  interact() {
    const a = this._active();
    if (!a) return false;
    a.x.use();
    return true;
  }
}
