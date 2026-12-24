import * as THREE from 'three';
import { Crowd, makeVehicleGroup } from './models.js';
import { STEP_KINDS, Stage, standNear, toughFor } from './storySteps.js';
import { CAST } from '../data/story/cast.js';
import { geoToWorld } from '../data/berlinMapGeo.js';
import { MISSION_CATS, WEAPONS, VEHICLE_STATS, VEHICLE_CLASSES } from '../data/streetCatalog.js';
import { sfx } from './sound.js';
import { withKeys } from './inputGlyphs.js';
import { t } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Aufträge in der 3D-Stadt: Zielmarker, Nah- und Fernkampf, Begleitschutz,
// Fahrzeugklau, Fahndung (Polizei abschütteln, ab Stufe X wird geschossen),
// Festnahme und Krankenhaus. Belohnungen verwaltet die GameEngine.
// ---------------------------------------------------------------------------

const MAX_ENEMIES = 10;
const MAX_ESCORTS = 6;
const MAX_ACTORS = 8;
const CONE_Y = 0.34;
const MAX_TRACERS = 16;
const HOSPITAL = geoToWorld(52.5262, 13.3770);   // Charité
const PRECINCT = geoToWorld(52.4766, 13.3853);   // Polizeigewahrsam Tempelhofer Damm
const SEEN_RADIUS = 55;
const ARREST_RADIUS = 5;
export const WAYS = ['deliver', 'drive', 'race', 'tail', 'chase', 'escort'];   // Schritte, die vor allem aus einem Weg bestehen
const PATROL_FROM = 0.3;    // darunter liegt nur Blechschaden: dafür fährt keine Streife los
const W = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

const ENEMY_LOOKS = {
  thug: { skin: '#c68e5f', hair: '#1a1410', top: '#2b2d31', pants: '#1f2937', shoes: '#111111' },
  guard: { skin: '#e0b08a', hair: '#3b2a1a', top: '#1e3a5f', pants: '#111827', shoes: '#111111', accent: '#facc15' },
  debtor: { skin: '#e8c19c', hair: '#6b4f2a', top: '#8b5e34', pants: '#3f3f46', shoes: '#78350f' },
  dummy: { skin: '#c8a26a', hair: '#c8a26a', top: '#d6c3a0', pants: '#a8916b', shoes: '#7a6a50', accent: '#b91c1c' }
};

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// Nur wer wirklich vor oder unter dem Wagen ist, wird angefahren, nicht, wer auf dem Gehweg daneben läuft
export function underCar(pos, heading, q) {
  const dx = q.x - pos.x, dz = q.z - pos.z, s = Math.sin(heading), c = Math.cos(heading);
  const ahead = dx * s + dz * c;
  return ahead > -1 && ahead < 2.6 && Math.abs(dx * c - dz * s) < 1.15;
}

export class MissionRunner {
  constructor(world, cb = {}) {
    this.precinct = PRECINCT;
    this.world = world;
    this.cb = cb;
    this.active = null;
    this.health = 100;
    this.maxHp = 100;
    this.lastHurt = -99;
    this.attackCd = 0;
    this.reloadT = 0;
    this.mag = {};
    this.tempWeapon = null;
    this.arrestT = 0;
    this.spawnT = 0;
    this.time = 0;
    this.crack = null;

    const scene = world.scene;
    this.root = new THREE.Group();
    scene.add(this.root);

    // Zielmarker: Lichtsäule + Bodenring
    this.markerMat = new THREE.MeshBasicMaterial({ color: '#38d9a9', transparent: true, opacity: 0.35, depthWrite: false });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 60, 20, 1, true), this.markerMat);
    this.beam.position.y = 30;
    const ringGeo = new THREE.RingGeometry(3.2, 4, 40);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({ color: '#38d9a9', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    this.ring.position.y = 0.35;
    this.marker = new THREE.Group();
    this.marker.add(this.beam, this.ring);
    this.marker.visible = false;
    this.root.add(this.marker);

    // Gegner und Begleiter als instanzierte Figuren
    this.enemyCrowd = new Crowd(this.root, MAX_ENEMIES);
    this.escortCrowd = new Crowd(this.root, MAX_ESCORTS);
    // Figuren der Geschichten: Gesprächspartner, Verfolgte, Wachen
    this.castCrowd = new Crowd(this.root, MAX_ACTORS);
    this.castCrowd.scaleVar.fill(1);
    this.actors = [];
    this.stage = new Stage(this.root);
    this.enemies = [];
    this.escorts = [];
    this.enemyRings = [];
    const hpGeo = new THREE.RingGeometry(0.55, 0.75, 20);
    hpGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_ENEMIES; i++) {
      const m = new THREE.Mesh(hpGeo, new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.9, depthWrite: false }));
      m.visible = false;
      this.root.add(m);
      this.enemyRings.push(m);
    }
    this.hitFlash = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff7cc' }));
    this.hitFlash.visible = false;
    this.root.add(this.hitFlash);
    this.flashT = 0;
    this._proxy = new THREE.Object3D();
    this._proxy.rotation.order = 'YXZ'; // Umfallen um die eigene Querachse
    this.crashCd = 0;
    this.wrecks = [];        // ausgebrannte Fahrzeuge des Spielers { mesh, t }
    this.burnWarned = false;

    // Zerstörte Fahrzeuge im Verkehr: Explosion trifft alles in der Nähe
    const traffic = world.traffic;
    traffic.cb.onExplosion = (x, z, r, src) => this._explosion(x, z, r, src);
    traffic.cb.onVehicleDestroyed = () => { if (this.cb.addWanted) this.cb.addWanted(0.35); };

    // Mündungsfeuer & Leuchtspuren
    this.tracers = [];
    for (let i = 0; i < MAX_TRACERS; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ffe7a0', transparent: true, opacity: 0.95, depthWrite: false }));
      line.visible = false;
      line.frustumCulled = false;
      this.root.add(line);
      this.tracers.push({ line, t: 0 });
    }
    this.muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd166' }));
    this.muzzle.visible = false;
    this.muzzleT = 0;
    this.root.add(this.muzzle);
  }

  get player() { return this.world.player; }

  // -------------------------------------------------------------------------
  start(job, ctx = {}) {
    this.cancel(true);
    const color = MISSION_CATS[job.cat]?.color || '#facc15';
    this.markerMat.color.set(color);
    this.ringMat.color.set(color);
    this.active = {
      job,
      stepIdx: (ctx.from || 0) - 1,
      step: null,
      target: null,
      holdT: 0,
      timeLeft: job.timeLimit || 0,
      kiezId: null,
      rivalColor: ctx.rivalColor || null,
      rivalKiez: ctx.rivalKiez || null,
      escortsPending: ctx.escorts || []
    };
    this._nextStep();
  }

  cancel(silent = false) {
    if (!this.active) return;
    const job = this.active.job;
    this._endMission();
    if (!silent && this.cb.onFail) this.cb.onFail(job.uid, 'abgebrochen');
  }

  _endMission(reportEscorts = false) {
    this._clearEnemies();
    this._clearEscorts(reportEscorts);
    this._clearStage();
    this.marker.visible = false;
    this.active = null;
    this.tempWeapon = null;
  }

  _fail(reason) {
    if (!this.active) return;
    const job = this.active.job;
    this._endMission(true);
    sfx.error();
    if (this.cb.onFail) this.cb.onFail(job.uid, reason);
  }

  _complete() {
    const a = this.active;
    const escorts = this.escorts.filter((e) => e.uid).map((e) => ({ uid: e.uid, down: e.hp <= 0 }));
    this._endMission(true);
    sfx.levelUp();
    if (this.cb.onComplete) this.cb.onComplete(a.job.uid, a.kiezId, escorts);
  }

  _nextStep() {
    const a = this.active;
    const before = a.step;
    a.stepIdx += 1;
    // Schritte, die auf diesem Zweig der Geschichte nicht vorkommen, werden übersprungen
    while (a.job.steps[a.stepIdx]?.if && !this.cb.test(a.job.steps[a.stepIdx].if)) a.stepIdx += 1;
    if (a.stepIdx >= a.job.steps.length) { this._complete(); return; }
    const step = a.job.steps[a.stepIdx];
    if (a.job.story) {
      // Nach Gesprächen und Entscheidungen beginnt ein neuer Abschnitt
      const talked = before && (before.type === 'talk' || before.type === 'choice');
      const late = step.need && !this.cb.needMet(step.need);
      // Eine geschaffte Fahrt zählt, sobald danach geredet wird: Wer auf dem Rückweg verunglückt, fährt sie nicht noch einmal
      const driven = before && WAYS.includes(before.type) && (step.type === 'talk' || step.type === 'choice');
      if (talked || driven || step.save || late) this.cb.onCheckpoint(a.stepIdx);
      if (late) { this._endMission(true); this.cb.onPauseStory(step); return; }
    }
    this._clearStage();
    a.step = step;
    a.holdT = 0;
    a.tough = 1;
    a.actor = a.walker = a.spots = a.phase = null;
    a.talking = a.blocked = false;
    if (step.wantedOnStart && this.cb.addWanted) this.cb.addWanted(step.wantedOnStart);
    if (step.coupStars && this.cb.addWanted && this.cb.coupStars) this.cb.addWanted(this.cb.coupStars());
    if (step.type === 'evade') this.spawnT = 0;   // die Streife ist sofort da
    if (step.giveWeapon && !(this.cb.hasWeapon && this.cb.hasWeapon(step.giveWeapon))) {
      this.tempWeapon = { id: step.giveWeapon, ammo: 60 };
      this.mag[step.giveWeapon] = W[step.giveWeapon].mag;
    }

    const kind = STEP_KINDS[step.type];
    if (kind) {
      this.marker.visible = false;
      kind.enter(this, a, step);
    } else if (step.type === 'goto' || step.type === 'drive') {
      a.target = this._pickTarget(step);
      // Wie bei Lieferungen: Auf weiten Wegen hält der bereitgestellte Wagen mehr aus
      if (step.ride && !step.ride.tough) a.tough = toughFor(Math.hypot(a.target.x - this.player.pos.x, a.target.z - this.player.pos.z));
      if (step.ride) this.giveRide(step.ride);
      this.marker.visible = true;
      this.marker.position.set(a.target.x, 0, a.target.z);
    } else if (step.type === 'hold') {
      if (step.at) this._setTarget(step.at);
      this.marker.visible = true;
    } else if (step.type === 'fight') {
      this.marker.visible = false;
      const q = step.at && this.cb.place(step.at), p = this.player.pos;
      // Nach einem Abbruch geht der Kampf am richtigen Ort weiter, nicht da, wo man gerade steht
      if (q && Math.hypot(q.x - p.x, q.z - p.z) > 45) { this._setTarget(step.at); a.phase = 'hin'; } else this._startFight(step);
    } else if (step.type === 'evade' || step.type === 'steal') {
      this.marker.visible = false;
      // schon im passenden geklauten Fahrzeug?
      if (step.type === 'steal' && this.player.inVehicle && this.player.stolen && this._matchesClass(this.player.vehicleType, step.vclass)) {
        this._nextStep();
        return;
      }
    }
    if (this.cb.onStep) this.cb.onStep(step);
  }

  _matchesClass(type, vclass = 'any') {
    if (vclass === 'any') return !!type && type !== 'bike' && type !== 'scooter';
    return (VEHICLE_CLASSES[vclass] || []).includes(type);
  }

  // Festes Ziel aus der Ortsliste der Geschichten; rückt nach dem Laden auf die Straße
  spotOf(q) { return typeof q === 'string' ? this.cb.place(q) : q; }

  // Ziel eines Schritts: fester Ort (at) oder irgendwo in der Nähe (dist)
  _aim(step, type = 'goto') {
    if (step.at) { this._setTarget(step.at); return; }
    const a = this.active, q = a.target = this._pickTarget({ dist: step.dist, type });
    a.dist = Math.hypot(q.x - this.player.pos.x, q.z - this.player.pos.z);
    this.marker.visible = true;
    this.marker.position.set(q.x, 0, q.z);
  }

  // Rundkurs aus Straßenpunkten in der Nähe, jeder so weit vom vorigen wie leg angibt
  circuit(n, leg) {
    const net = this.world.traffic.nets.car, out = [];
    let q = this.player.pos;
    for (let i = 0; i <= n; i++) {
      const s = net.randomSpot(q.x, q.z, i ? leg[0] : 60, i ? leg[1] : 160, 40);
      q = s ? { x: s.line.pts[s.vi * 2], z: s.line.pts[s.vi * 2 + 1] } : { x: q.x + leg[0], z: q.z };
      out.push(q);
    }
    return out;
  }

  _setTarget(id) {
    const q = this.spotOf(id);
    this.active.target = { x: q.x, z: q.z, snapped: false, id };
    this.active.dist = Math.hypot(q.x - this.player.pos.x, q.z - this.player.pos.z);
    this.marker.visible = true;
    this.marker.position.set(q.x, 0, q.z);
  }

  // --- Bühne der Geschichten ---------------------------------------------------
  addActor(who, x, z, car = null, cone = false) {
    const used = new Set(this.actors.map((c) => c.slot));
    const slot = Array.from({ length: MAX_ACTORS }, (_, i) => i).find((i) => !used.has(i)) ?? 0;
    const ac = { slot, who, x, z, heading: 0, speed: 0, car: car ? this.stage.car(car) : null, cone: cone ? this.stage.cone() : null };
    if (CAST[who]) this.castCrowd.setLook(slot, CAST[who].look);
    this.actors.push(ac);
    return ac;
  }

  removeActor(ac) {
    this.actors = this.actors.filter((c) => c !== ac);
    this.castCrowd.write(ac.slot, this._proxy, false);
    this.castCrowd.commit(this.time);
  }

  moveActor(ac, x, z, heading, speed) { Object.assign(ac, { x, z, heading, speed }); }

  faceActor(ac, p) { ac.heading = Math.atan2(p.x - ac.x, p.z - ac.z); ac.speed = 0; }

  say(ac, text) { if (this.cb.say) this.cb.say(ac, text); }

  showClues(spots) { this.stage.spots = spots; }

  _clearStage() {
    this.stage.clear();
    this.actors = [];
    for (let i = 0; i < MAX_ACTORS; i++) this.castCrowd.write(i, this._proxy, false);
    this.castCrowd.commit(this.time);
  }

  _writeStage(now) {
    this.actors.forEach((c) => {
      const px = this._proxy;
      px.rotation.set(0, c.heading, 0);
      if (c.car) { c.car.position.set(c.x, 0, c.z); c.car.rotation.y = c.heading; }
      px.position.set(c.x, 0.28, c.z);
      this.castCrowd.setAnim(c.slot, c.slot * 1.7, c.speed > 0.2 ? Math.min(1.3, 0.7 + c.speed * 0.1) : 0, 0);
      this.castCrowd.write(c.slot, px, !c.car);
      if (c.cone) { c.cone.position.set(c.x, CONE_Y, c.z); c.cone.rotation.y = c.heading; }
    });
    if (this.actors.length) this.castCrowd.commit(now);
    // Bodenring unter der verfolgten Person, damit man sie im Gedränge nicht verwechselt
    const w = this.active && this.active.walker ? this.active.actor : null;
    this.stage.ring.visible = Boolean(w);
    if (w) { this.stage.ring.position.set(w.x, 0.33, w.z); this.stage.ring.scale.setScalar(w.car ? 2.6 : 1); }
    this.stage.update(now, this.sight || 1);
  }

  // Person, die man begleitet: läuft wie Leibwachen mit, kämpft aber nicht
  addVip(who, at = null) {
    if (this.escorts.some((e) => e.vip)) return;
    const p = at || { x: this.player.pos.x + 1.5, z: this.player.pos.z + 1.5 }, i = MAX_ESCORTS - 1;
    this.escortCrowd.setLook(i, CAST[who].look);
    this.escorts.push({ uid: null, vip: true, who, i, x: p.x, z: p.z, hp: 130, maxHp: 130, dmg: 0, cd: 0, heading: 0 });
  }

  // Nachbarn, Freunde: kämpfen mit, ohne zur Crew zu gehören
  addHelpers(n, looks) {
    const p = this.player.pos;
    for (let k = 0; k < n; k++) {
      const i = [4, 3, 2].find((j) => !this.escorts.some((e) => e.i === j));
      if (i === undefined) return;
      const who = looks[k % Math.max(1, looks.length)];
      this.escortCrowd.setLook(i, CAST[who] ? CAST[who].look : CAST.herr_brandt.look);
      this.escorts.push({ uid: null, i, x: p.x + Math.cos(k * 2) * 3, z: p.z + Math.sin(k * 2) * 3, hp: 85, maxHp: 85, dmg: 13, cd: 0, heading: 0 });
    }
  }

  // Bestimmten Wagen neben die Figur stellen (außer man sitzt schon darin)
  giveRide(ride) {
    const pl = this.player;
    if (pl.inVehicle && pl.vehicleType === ride.type && pl.vehicleColor === ride.color) return;
    if (pl.parked && pl.parked.type === ride.type && pl.parked.color === ride.color && Math.hypot(pl.parked.x - pl.pos.x, pl.parked.z - pl.pos.z) < 60) return;
    if (pl.inVehicle) pl.exitVehicle();
    pl.clearParked();
    pl.anim = null;
    const s = standNear(this.world, pl.pos.x, pl.pos.z, 5);
    const mesh = makeVehicleGroup(ride.type, ride.color);
    mesh.position.set(s.x, 0, s.z);
    mesh.rotation.y = pl.heading;
    this.world.scene.add(mesh);
    pl.parked = { mesh, type: ride.type, color: ride.color, x: s.x, z: s.z, hp: 9999, maxHp: 9999, burn: 0, tough: (ride.tough || 1) * (this.active?.tough || 1) };
    pl.stolen = false;
    if (this.active) this.active.rideLate = this.world.pendingSnap;   // die Figur rückt gleich noch an ihren Platz
  }

  // Der bereitgestellte Wagen darf nie unerreichbar sein: nach Krankenhaus oder Haft, nach einer Taxifahrt
  // oder wenn man zwischendurch ein anderes Fahrzeug genommen hat, steht er wieder in der Nähe
  _keepRide() {
    const a = this.active, st = a.step, pl = this.player;
    if (!st.ride || pl.inVehicle || this.crack || this.world.pendingSnap) return;
    const car = this._waitingRide(st);
    const far = car ? Math.hypot(car.x - pl.pos.x, car.z - pl.pos.z) : 0, late = a.rideLate;
    a.rideLate = false;
    if (car ? far < (late ? 60 : 300) : st.type !== 'deliver' || !pl.parked) return;
    this.giveRide(st.ride);
  }

  _waitingRide(step) {
    const p = this.player;
    return step.ride && !p.inVehicle && p.parked && p.parked.type === step.ride.type ? p.parked : null;
  }

  // Wohin es gerade geht: zum bereitgestellten Wagen oder zum Ziel
  goal() {
    const a = this.active;
    return a ? this._waitingRide(a.step) || a.target : null;
  }

  // Aktionstaste und Hinweis des laufenden Schritts
  stepHint() {
    const a = this.active, k = a && STEP_KINDS[a.step.type];
    return k && k.hint ? k.hint(this, a, a.step) : null;
  }

  interact() {
    const a = this.active, k = a && STEP_KINDS[a.step.type];
    return Boolean(k && k.interact && k.interact(this, a, a.step));
  }

  _pickTarget(step) {
    const p = this.player.pos;
    if (step.at) { const q = this.cb.place(step.at); return { x: q.x, z: q.z, snapped: false, id: step.at }; }
    if (step.toKiez === 'rival' && this.active.rivalKiez) {
      const t = this.active.rivalKiez;
      return { x: t.x, z: t.z, snapped: false };
    }
    const [minR, maxR] = step.dist || [150, 300];
    const nets = this.world.traffic.nets;
    const net = step.type === 'drive' ? nets.car : nets.foot;
    const spot = (net && net.randomSpot(p.x, p.z, minR, maxR, 40)) || (nets.car && nets.car.randomSpot(p.x, p.z, minR, maxR, 40));
    if (spot) {
      const pts = spot.line.pts;
      return { x: pts[spot.vi * 2], z: pts[spot.vi * 2 + 1], snapped: true };
    }
    const ang = Math.random() * Math.PI * 2;
    const r = minR + Math.random() * (maxR - minR);
    return { x: p.x + Math.cos(ang) * r, z: p.z + Math.sin(ang) * r, snapped: false };
  }

  // -------------------------------------------------------------------------
  // Gegner & Begleiter
  // -------------------------------------------------------------------------
  // opt.keep: vorhandene Gegner bleiben; opt.at, opt.r: rund um diesen Punkt statt um die Figur
  _startFight(step) {
    this._spawnEnemies(step);
    this._spawnEscorts();
  }

  _spawnEnemies(step, opt = {}) {
    if (!opt.keep) this._clearEnemies();
    else this.enemies = this.enemies.filter((e) => e.hp > 0 || (this.enemyCrowd.write(e.i, this._proxy, false), this.enemyRings[e.i].visible = false));
    const slots = Array.from({ length: MAX_ENEMIES }, (_, i) => i).filter((i) => !this.enemies.some((e) => e.i === i));
    const p = opt.at || this.player.pos;
    const spec = step.enemies || { count: step.count || 2, hp: step.hp || 60, weapon: 'faust', boss: step.boss };
    const tier = this.cb.getTier ? this.cb.getTier() : 1;
    const n = Math.min(slots.length, spec.count + (spec.boss ? 1 : 0));
    const dummy = !!spec.dummy;
    for (let j = 0; j < n; j++) {
      const i = slots[j];
      const isBoss = spec.boss && j === 0;
      let x = p.x, z = p.z;
      for (let t = 0; t < 12; t++) {
        const ang = dummy ? (j / n) * Math.PI * 1.2 + this.player.heading - 0.6 + t * 0.3 : Math.random() * Math.PI * 2;
        const r = dummy ? 9 + j * 1.5 : (opt.r || 8) + Math.random() * 9;
        x = p.x + Math.sin(ang) * r;
        z = p.z + Math.cos(ang) * r;
        // nicht in einem abgeschlossenen Hof: nach ein paar Versuchen genügt freier Boden
        if (this.world._canStandAt(x, z) && (dummy || t > 8 || this._clearWay(x, z, p))) break;
      }
      const kind = dummy ? 'dummy' : (spec.look || 'thug');
      const look = { ...ENEMY_LOOKS[kind] };
      if (step.rival && this.active.rivalColor) look.accent = this.active.rivalColor;
      if (step.rival && this.active.rivalColor && Math.random() < 0.6) look.top = this.active.rivalColor;
      if (isBoss) { look.top = '#111111'; look.accent = '#d4af37'; }
      const who = isBoss ? spec.bossWho : null;
      this.enemyCrowd.setLook(i, who && CAST[who] ? CAST[who].look : look);
      this.enemyCrowd.scaleVar[i] = isBoss ? 1.12 : 0.95 + Math.random() * 0.1;
      const hp = isBoss ? spec.boss : spec.hp;
      const wid = isBoss ? (spec.bossWeapon || spec.weapon) : spec.weapon;
      const weapon = dummy ? null : (W[wid] || W.faust);   // 'none' heißt unbewaffnet: dann eben mit Fäusten
      this.enemies.push({
        i, x, z, hp, maxHp: hp, weapon, dummy, boss: isBoss,
        dmg: weapon ? (weapon.type === 'gun' ? weapon.dmg * 0.42 : weapon.dmg * 0.45 + 4) * (isBoss ? 1.4 : 1) * (1 + (tier - 1) * 0.08) : 0,
        cd: 1 + Math.random() * 1.2, heading: 0, down: 0, phase: Math.random() * 6, strafe: Math.random() < 0.5 ? 1 : -1
      });
    }
  }

  _clearWay(x, z, to) {
    const n = Math.ceil(Math.hypot(to.x - x, to.z - z));
    for (let i = 1; i < n; i++) if (!this.world._canStandAt(x + (to.x - x) * i / n, z + (to.z - z) * i / n)) return false;
    return true;
  }

  // Wer lange nicht näher kommt, sitzt hinter einer Mauer fest und taucht an einer offenen Stelle wieder auf
  _freeEnemy(e, tgt, bd, dt) {
    // nah dran, näher gekommen oder die Figur läuft weg: alles in Ordnung
    if (bd < 4 || e.near === undefined || Math.abs(bd - e.near) > (bd < e.near ? 1 : 4)) { e.near = bd; e.lost = 0; return; }
    e.lost += dt;
    if (e.lost < 9) return;
    e.lost = 0;
    for (let t = 0; t < 16; t++) {
      const q = Math.random() * Math.PI * 2, r = 11 + Math.random() * 6, x = tgt.x + Math.sin(q) * r, z = tgt.z + Math.cos(q) * r;
      if (this.world._canStandAt(x, z) && this._clearWay(x, z, tgt)) { e.x = x; e.z = z; e.near = r; return; }
    }
  }

  _clearEnemies() {
    this.enemies = [];
    for (let i = 0; i < MAX_ENEMIES; i++) {
      this.enemyCrowd.write(i, this._proxy, false);
      this.enemyRings[i].visible = false;
    }
    this.enemyCrowd.commit(this.time);
  }

  _spawnEscorts() {
    const a = this.active;
    if (!a.escortsPending.length || this.escorts.some((e) => e.uid)) return;
    const p = this.player.pos;
    a.escortsPending.slice(0, 4).filter((_, i) => !this.escorts.some((e) => e.i === i)).forEach((e, i) => {
      const ang = (i / MAX_ESCORTS) * Math.PI * 2;
      const own = e.uid && this.cb.crewLook && this.cb.crewLook(e.uid);
      this.escortCrowd.setLook(i, own || {
        skin: ['#c68e5f', '#e0b08a', '#8d5524', '#f1c27d'][i % 4],
        hair: '#151110',
        top: ['#16181c', '#26292e', '#3b0d0d', '#0f172a'][i % 4],
        pants: '#1f2937',
        shoes: '#f4f4f4',
        accent: '#facc15'
      });
      const gun = !!(e.weapon && W[e.weapon] && W[e.weapon].type === 'gun');
      this.escorts.push({ ...e, i, gun, x: p.x + Math.cos(ang) * 2, z: p.z + Math.sin(ang) * 2, hp: 80 + e.kampf * 2, maxHp: 80 + e.kampf * 2, dmg: gun ? 14 + e.kampf * 0.5 : 10 + e.kampf * 0.8, cd: 0, heading: 0 });
    });
  }

  _clearEscorts(report = false) {
    if (report && this.cb.onEscortDown) {
      this.escorts.forEach((e) => { if (e.uid && e.hp <= 0) this.cb.onEscortDown(e.uid); });
    }
    this.escorts = [];
    for (let i = 0; i < MAX_ESCORTS; i++) this.escortCrowd.write(i, this._proxy, false);
    this.escortCrowd.commit(this.time);
  }

  // -------------------------------------------------------------------------
  // Waffen des Spielers
  // -------------------------------------------------------------------------
  currentWeapon() {
    // Im Zweikampf zählen nur Fäuste
    if (this.active && this.active.step && this.active.step.duel) return { def: W.faust, ammo: 0 };
    if (this.tempWeapon) return { def: W[this.tempWeapon.id], ammo: this.tempWeapon.ammo, temp: true };
    return this.cb.getWeapon ? this.cb.getWeapon() : { def: W.faust, ammo: 0 };
  }

  _loaded(def, total) {
    if (this.mag[def.id] === undefined) this.mag[def.id] = Math.min(def.mag, total);
    this.mag[def.id] = Math.min(this.mag[def.id], total);
    return this.mag[def.id];
  }

  reload() {
    const { def, ammo } = this.currentWeapon();
    if (def.type !== 'gun' || this.reloadT > 0) return;
    if (this._loaded(def, ammo) >= def.mag || ammo <= this.mag[def.id]) return;
    this.reloadT = def.reload;
    this._reloading = def.id;
    sfx.reload();
  }

  // Leertaste: zielt automatisch; Maus: zielt auf den Bodenpunkt
  attack(aim = null) {
    if (this.world.mode !== 'street' || this.player.inVehicle || this.attackCd > 0 || this.reloadT > 0) return;
    const { def, ammo } = this.currentWeapon();
    if (def.type === 'gun') this._shoot(def, ammo, aim);
    else this._melee(def, aim);
  }

  // Dauerfeuer bei gedrückter Maustaste (nur automatische Waffen)
  holdFire(aim) {
    const { def } = this.currentWeapon();
    if (def.type === 'gun' && def.rate < 0.2) this.attack(aim);
  }

  _melee(def, aim) {
    this.attackCd = def.rate;
    const p = this.player.pos;
    let best = null;
    let bestD = def.range + 0.7;
    this.enemies.forEach((e) => {
      if (e.hp <= 0) return;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < bestD) { bestD = d; best = e; }
    });
    if (!best) {
      // Kein Gegner in Reichweite: Passanten können auch getroffen werden
      const ped = this.world.traffic.nearestPed(p.x, p.z, def.range + 0.7);
      if (ped) {
        const st0 = this.cb.getPlayerStats ? this.cb.getPlayerStats() : { meleeMult: 1 };
        this.player.faceTowards(ped.mesh.position.x, ped.mesh.position.z);
        const killed = this.world.traffic.damagePed(ped, (def.dmg + 8) * st0.meleeMult, p.x, p.z);
        sfx.hit();
        if (this.cb.addWanted) this.cb.addWanted(killed ? 0.45 : 0.15);
        return;
      }
      if (aim) this.player.faceTowards(aim.x, aim.z);
      sfx.click();
      return;
    }
    const st = this.cb.getPlayerStats ? this.cb.getPlayerStats() : { meleeMult: 1 };
    const tier = this.cb.getTier ? this.cb.getTier() : 1;
    const dmg = ((def.dmg + 12) * st.meleeMult + tier * 3) * (0.9 + Math.random() * 0.25);
    best.hp -= dmg;
    this.enemyCrowd.flash(best.i, 1);
    const dx = best.x - p.x, dz = best.z - p.z;
    const len = Math.hypot(dx, dz) || 1;
    if (!best.dummy) { best.x += (dx / len) * 0.7; best.z += (dz / len) * 0.7; }
    best.cd = Math.max(best.cd, 0.5);
    this.player.faceTowards(best.x, best.z);
    this._flash(best.x, best.z);
    sfx.hit();
    if (this.cb.gainXp) this.cb.gainXp('kampf', best.dummy ? 1 : 3);
    if (best.hp <= 0) best.down = 0.001;
  }

  _shoot(def, total, aim) {
    const loaded = this._loaded(def, total);
    if (loaded <= 0) {
      if (total > 0) this.reload();
      else {
        sfx.empty();
        this.attackCd = 0.4;
        if (this.cb.onToast) this.cb.onToast(t('Keine Munition für {weapon}!', { weapon: def.name }), 'error');
      }
      return;
    }
    this.attackCd = def.rate;
    this.mag[def.id] = loaded - 1;
    if (this.tempWeapon) this.tempWeapon.ammo -= 1;
    else if (this.cb.spendAmmo) this.cb.spendAmmo(def.id, 1);

    const p = this.player.pos;
    const st = this.cb.getPlayerStats ? this.cb.getPlayerStats() : { schiessen: 3 };
    let tx, tz;
    if (aim) { tx = aim.x; tz = aim.z; } else {
      const tgt = this._autoTarget(def.range);
      if (tgt) { tx = tgt.x; tz = tgt.z; } else { tx = p.x + Math.sin(this.player.heading) * 10; tz = p.z + Math.cos(this.player.heading) * 10; }
    }
    this.player.faceTowards(tx, tz);
    const base = Math.atan2(tx - p.x, tz - p.z);
    const spread = Math.max(0.012, 0.1 - st.schiessen * 0.0045 + def.acc * 0.5);
    const pellets = def.id === 'schrot' ? 6 : 1;
    const ox = p.x + Math.sin(base) * 0.6, oz = p.z + Math.cos(base) * 0.6;
    let hitAny = false;
    for (let k = 0; k < pellets; k++) {
      const ang = base + gauss() * (pellets > 1 ? 0.16 : spread);
      const dx = Math.sin(ang), dz = Math.cos(ang);
      const hit = this._rayHit(ox, oz, dx, dz, def.range);
      const endD = hit ? hit.t : def.range;
      this._tracer(ox, 1.35, oz, ox + dx * endD, 1.2, oz + dz * endD);
      if (!hit) continue;
      hitAny = true;
      const falloff = 1 - Math.min(0.5, (hit.t / def.range) * 0.5);
      const dmg = def.dmg * (1 + (st.schiessen - 3) * 0.035) * falloff * (pellets > 1 ? 0.3 : 1);
      if (hit.enemy) {
        hit.enemy.hp -= dmg;
        hit.enemy.cd = Math.max(hit.enemy.cd, 0.3);
        this.enemyCrowd.flash(hit.enemy.i, 1);
        if (!hit.enemy.dummy) { hit.enemy.x += dx * 0.25; hit.enemy.z += dz * 0.25; }
        if (hit.enemy.hp <= 0) hit.enemy.down = 0.001;
        if (this.world.effects) this.world.effects.emit(hit.enemy.dummy ? 'dust' : 'hit', hit.enemy.x, 1.3, hit.enemy.z, 4, 0.2);
        this._flash(hit.enemy.x, hit.enemy.z);
      } else if (hit.ped) {
        const killed = this.world.traffic.damagePed(hit.ped, dmg, p.x, p.z);
        if (this.cb.addWanted) this.cb.addWanted(killed ? 0.45 : 0.15);
      } else if (hit.camera) {
        this.world.streetLife.secrets.smash(hit.camera);
      } else if (hit.vehicle) {
        const v = hit.vehicle;
        this.world.traffic.damageVehicle(v, dmg * 0.8);
        if (this.world.effects && Math.random() < 0.4) this.world.effects.emit('glass', v.mesh.position.x, 1.3, v.mesh.position.z, 4, 0.5);
      } else if (hit.police) {
        hit.police.hp -= dmg;
        this._flash(hit.police.mesh.position.x, hit.police.mesh.position.z);
        if (this.world.effects) this.world.effects.emit('spark', hit.police.mesh.position.x, 1, hit.police.mesh.position.z, 3, 0.5);
        if (this.cb.addWanted) this.cb.addWanted(0.12);
        if (hit.police.hp <= 0) {
          const pm = hit.police.mesh.position;
          if (this.world.effects) this.world.effects.explosion(pm.x, pm.z, true);
          sfx.explosion();
          this.world.traffic.removePolice(hit.police);
          this._explosion(pm.x, pm.z, 7, null, hit.police);
          if (this.cb.addWanted) this.cb.addWanted(0.6);
          if (this.cb.onToast) this.cb.onToast(t('Streifenwagen ausgeschaltet!'), 'error');
        }
      }
    }
    this._muzzleFlash(ox, oz);
    // Schüsse lösen Panik aus
    this.world.traffic.panicAround(p.x, p.z, 40);
    sfx.shot(def.id === 'schrot' || def.id === 'sturmgewehr');
    if (this.cb.gainXp) this.cb.gainXp('schiessen', hitAny ? 2 : 0.4);
    // Schüsse auf offener Straße rufen die Polizei (nicht am Schießstand)
    const fighting = this.active && this.active.step && this.active.step.type === 'fight';
    const range = fighting && this.enemies.some((e) => e.dummy);
    if (!range && this.cb.addWanted) this.cb.addWanted(fighting ? 0.03 : 0.12);
  }

  _autoTarget(range) {
    const p = this.player.pos;
    let best = null;
    let bd = range;
    this.enemies.forEach((e) => {
      if (e.hp <= 0) return;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < bd) { bd = d; best = { x: e.x, z: e.z }; }
    });
    if (!best && (this.cb.getWanted ? this.cb.getWanted() : 0) > 0) {
      this.world.traffic.policeCars.forEach((c) => {
        const d = Math.hypot(c.mesh.position.x - p.x, c.mesh.position.z - p.z);
        if (d < bd) { bd = d; best = { x: c.mesh.position.x, z: c.mesh.position.z }; }
      });
    }
    return best;
  }

  _rayHit(ox, oz, dx, dz, range) {
    let best = null;
    const test = (x, z, r, obj) => {
      const rx = x - ox, rz = z - oz;
      const t = rx * dx + rz * dz;
      if (t < 0 || t > range) return;
      const perp = Math.abs(rx * dz - rz * dx);
      if (perp < r && (!best || t < best.t)) best = { t, ...obj };
    };
    this.enemies.forEach((e) => { if (e.hp > 0) test(e.x, e.z, 0.6, { enemy: e }); });
    this.world.traffic.policeCars.forEach((c) => { if (c.life > 0) test(c.mesh.position.x, c.mesh.position.z, 1.5, { police: c }); });
    this.world.traffic.rayTargets(ox, oz, dx, dz, range, test);
    if (this.world.streetLife.secrets) this.world.streetLife.secrets.rayTargets(test);
    // Wände halten Kugeln auf
    if (best) {
      const steps = Math.floor(best.t / 2);
      for (let i = 1; i < steps; i++) {
        if (!this.world._canStandAt(ox + dx * i * 2, oz + dz * i * 2)) return null;
      }
    }
    return best;
  }

  _tracer(x1, y1, z1, x2, y2, z2, color = '#ffe7a0') {
    const tr = this.tracers.find((t) => t.t <= 0) || this.tracers[0];
    const a = tr.line.geometry.attributes.position;
    a.setXYZ(0, x1, y1, z1);
    a.setXYZ(1, x2, y2, z2);
    a.needsUpdate = true;
    tr.line.material.color.set(color);
    tr.line.visible = true;
    tr.t = 0.07;
  }

  _muzzleFlash(x, z) {
    this.muzzle.position.set(x, 1.35, z);
    this.muzzle.visible = true;
    this.muzzleT = 0.05;
  }

  _flash(x, z) {
    this.hitFlash.position.set(x, 1.4, z);
    this.hitFlash.visible = true;
    this.flashT = 0.09;
  }

  _hurtPlayer(dmg) {
    let rest = dmg;
    const pl = this.player;
    // Im Auto fängt die Karosserie das meiste ab
    if (pl.inVehicle === 'car' && pl.vehicleMaxHp) {
      if (pl.damageVehicle(dmg * 0.9)) this._destroyPlayerVehicle();
      rest = dmg * 0.25;
    }
    pl.flash();
    const armor = this.cb.getArmor ? this.cb.getArmor() : 0;
    if (armor > 0) {
      const absorb = Math.min(armor, rest * 0.75);
      rest -= absorb;
      if (this.cb.setArmor) this.cb.setArmor(armor - absorb);
    }
    this.health = Math.max(0, this.health - rest);
    this.lastHurt = this.time;
    if (rest > 2) sfx.hurt();
    if (this.cb.onHurt) this.cb.onHurt(this.health);
  }

  // Explosion: Druckwelle trifft Passanten, Fahrzeuge, Gegner, Polizei und den Spieler
  _explosion(x, z, r, srcAgent = null, srcPolice = null, skipPlayer = false) {
    sfx.explosion();
    const traffic = this.world.traffic;
    traffic.blast(x, z, r, srcAgent);
    this.enemies.forEach((e) => {
      if (e.hp <= 0) return;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < r) { e.hp -= 80 * (1 - d / r) + 10; this.enemyCrowd.flash(e.i, 1); if (e.hp <= 0) e.down = 0.001; }
    });
    traffic.policeCars.forEach((c) => {
      if (c === srcPolice || c.life <= 0) return;
      const d = Math.hypot(c.mesh.position.x - x, c.mesh.position.z - z);
      if (d < r) c.hp -= 90 * (1 - d / r);
    });
    const p = this.player.pos;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < r && !skipPlayer) {
      if (this.player.inVehicle === 'car') {
        if (this.player.damageVehicle(70 * (1 - d / r))) this._destroyPlayerVehicle();
        else this._hurtPlayer(8 * (1 - d / r));
      } else this._hurtPlayer(55 * (1 - d / r) + 5);
    }
    if (this.world.shake) this.world.shake(Math.max(0.2, 1 - d / 60));
  }

  _destroyPlayerVehicle() {
    const pl = this.player;
    const x = pl.pos.x, z = pl.pos.z;
    const name = VEHICLE_STATS[pl.vehicleType]?.name || t('Fahrzeug');
    const twoWheel = pl.inVehicle === 'bike';
    const mesh = pl.wreckVehicle();
    if (mesh) this.wrecks.push({ mesh, t: 20, x, z });
    if (this.world.effects) {
      if (twoWheel) this.world.effects.emit('debris', x, 0.6, z, 8, 0.4);
      else this.world.effects.explosion(x, z, true);
    }
    this.burnWarned = false;
    if (!twoWheel) this._explosion(x, z, 7, null, null, true);
    this._hurtPlayer(twoWheel ? 12 : 30);
    if (this.cb.onToast) this.cb.onToast(twoWheel ? t('{vehicle} ist Schrott.', { vehicle: name }) : t('{vehicle} explodiert!', { vehicle: name }), 'error');
    this._accident(0.3);
  }

  // Unfälle, Feuer und Rauch am eigenen Fahrzeug, abgestellte brennende Autos, Wracks
  _updateVehicles(dt) {
    const pl = this.player;
    const fx = this.world.effects;
    const traffic = this.world.traffic;
    this.crashCd = Math.max(0, this.crashCd - dt);
    const p = pl.pos;

    if (pl.inVehicle && pl.vehicleMaxHp) {
      const speed = Math.abs(pl.speed || 0);
      const car = pl.inVehicle === 'car';
      // Wand
      if (pl.bumped > 7 && this.crashCd <= 0) {
        this.crashCd = 0.6;
        const dmg = (pl.bumped - 6) * (car ? 2.2 : 3);
        if (fx) { fx.emit('spark', p.x + Math.sin(pl.heading) * 2, 0.8, p.z + Math.cos(pl.heading) * 2, 6, 0.6); fx.emit('dust', p.x, 0.5, p.z, 4, 1); }
        sfx.crash();
        if (this.world.shake) this.world.shake(Math.min(1, pl.bumped / 30));
        if (pl.damageVehicle(dmg)) { this._destroyPlayerVehicle(); pl.bumped = 0; return; }
        if (!car) this._hurtPlayer(dmg * 0.5);
      }
      pl.bumped = 0;
      // Andere Fahrzeuge
      if (speed > 4 && this.crashCd <= 0) {
        const hitR = car ? 2.6 : 1.6;
        for (const v of traffic.vehicles) {
          if (!v.line || !v.mesh.visible) continue;
          const d = Math.hypot(v.mesh.position.x - p.x, v.mesh.position.z - p.z);
          if (d > hitR + (v.type === 'bus' ? 2 : 0)) continue;
          this.crashCd = 0.7;
          const dmg = speed * 1.4;
          if (v.maxHp) traffic.damageVehicle(v, dmg * (car ? 1 : 0.3));
          if (fx) fx.emit('spark', (v.mesh.position.x + p.x) / 2, 0.8, (v.mesh.position.z + p.z) / 2, 8, 0.6);
          sfx.crash();
          if (this.world.shake) this.world.shake(Math.min(1, speed / 25));
          // zurückprallen
          const bx = p.x - v.mesh.position.x, bz = p.z - v.mesh.position.z;
          const bl = Math.hypot(bx, bz) || 1;
          const tx = p.x + (bx / bl) * 1.2, tz = p.z + (bz / bl) * 1.2;
          if (this.world._canStandAt(tx, tz)) pl.teleport(tx, tz);   // nicht in die Hauswand
          pl.bounce(0.35);
          if (pl.damageVehicle(dmg * (v.type === 'bus' || v.type === 'tram' ? 1.4 : 0.8))) { this._destroyPlayerVehicle(); return; }
          if (!car) this._hurtPlayer(dmg * 0.6);
          this._accident(0.08);
          break;
        }
      }
      // Passanten anfahren
      if (speed > 5) {
        const ped = traffic.nearestPed(p.x, p.z, car ? 2.9 : 1.2, car ? (q) => underCar(p, pl.heading, q) : null);
        if (ped) {
          const killed = traffic.damagePed(ped, speed * 5, p.x - Math.sin(pl.heading) * 3, p.z - Math.cos(pl.heading) * 3);
          sfx.hit();
          pl.damageVehicle(2);
          this._accident(killed ? 0.5 : 0.2);
        }
      } else if (speed > 0.5) {
        // langsam: Leute springen zur Seite
        const ped = traffic.nearestPed(p.x, p.z, 4);
        if (ped) ped.panic = Math.max(ped.panic, 2);
      }
      // Rauch, Feuer, Explosion
      const frac = pl.vehicleHp / pl.vehicleMaxHp;
      if (frac < 0.25 && !pl.vehicleBurn) {
        pl.vehicleBurn = 5;
        if (!this.burnWarned && this.cb.onToast) { this.burnWarned = true; this.cb.onToast(withKeys(t('Dein Fahrzeug brennt! Raus da ({vehicle})!')), 'error'); }
      }
      if (pl.vehicleBurn > 0) {
        pl.vehicleBurn -= dt;
        if (pl.vehicleBurn <= 0) { this._destroyPlayerVehicle(); return; }
      }
      if (fx && frac < 0.5 && pl.vehicleMesh) {
        this._smokeT = (this._smokeT || 0) - dt;
        if (this._smokeT <= 0) {
          this._smokeT = pl.vehicleBurn ? 0.05 : 0.3;
          const hx = p.x + Math.sin(pl.heading) * (car ? 1.5 : 0.4), hz = p.z + Math.cos(pl.heading) * (car ? 1.5 : 0.4);
          fx.emit(pl.vehicleBurn ? 'fire' : 'smoke', hx, car ? 1.2 : 0.8, hz, 1, 0.3);
        }
      }
    } else pl.bumped = 0;

    // Abgestelltes, brennendes Fahrzeug fliegt trotzdem in die Luft
    const pk = pl.parked;
    if (pk && pk.burn > 0) {
      pk.burn -= dt;
      if (fx) { this._pkT = (this._pkT || 0) - dt; if (this._pkT <= 0) { this._pkT = 0.06; fx.emit('fire', pk.x, 1.2, pk.z, 1, 0.5); } }
      if (pk.burn <= 0) {
        if (pk.mesh.userData.paint) pk.mesh.userData.paint.color.set('#2a2624');
        this.wrecks.push({ mesh: pk.mesh, t: 20, x: pk.x, z: pk.z });
        pl.parked = null;
        if (fx) fx.explosion(pk.x, pk.z, true);
        this._explosion(pk.x, pk.z, 7);
      }
    }
    // Wracks qualmen und verschwinden
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i];
      w.t -= dt;
      if (fx && w.t > 8) { w.fx = (w.fx || 0) - dt; if (w.fx <= 0) { w.fx = 0.25; fx.emit('darkSmoke', w.x, 1.5, w.z, 1, 0.6); } }
      if (w.t <= 0) { this.world.scene.remove(w.mesh); this.wrecks.splice(i, 1); }
    }
  }

  heal(v) {
    this.health = Math.min(this.maxHp, this.health + v);
  }

  // -------------------------------------------------------------------------
  // Fahrzeuge: knacken, einsteigen, aussteigen (Taste F)
  // -------------------------------------------------------------------------
  vehicleAction() {
    const pl = this.player;
    if (this.world.mode !== 'street') return null;
    if (this.crack) { this._cancelCrack(t('Knacken abgebrochen')); return null; }
    if (pl.inVehicle) {
      const type = pl.exitVehicle();
      return t('{vehicle} abgestellt', { vehicle: VEHICLE_STATS[type]?.name || t('Fahrzeug') });
    }
    const p = pl.pos;
    if (pl.parked && Math.hypot(pl.parked.x - p.x, pl.parked.z - p.z) < 4.5) {
      pl.enterParked();
      sfx.unlock();
      return t('Eingestiegen');
    }
    const traffic = this.world.traffic;
    const pol = traffic.findNearestPolice(p.x, p.z, 5);
    const veh = pol ? null : traffic.findNearestVehicle(p.x, p.z, 6);
    if (!pol && !veh) return t('Kein Fahrzeug in der Nähe');
    const type = pol ? (pol.sek ? 'van' : 'police') : veh.model;
    const st = this.cb.getPlayerStats ? this.cb.getPlayerStats() : { crackMult: 1 };
    const need = (VEHICLE_STATS[type]?.crack || 2.5) * st.crackMult;
    if (veh) veh.frozen = true;
    this.crack = { agent: veh, pol, type, color: pol ? (pol.sek ? '#1f2937' : '#e9ecef') : veh.color, t: 0, need, x: p.x, z: p.z };
    sfx.click();
    return null;
  }

  // Hinweis, wenn die Fahrzeugtaste gerade etwas tun würde
  vehicleHint() {
    const pl = this.player, p = pl.pos;
    if (pl.inVehicle) return pl.speed < 0.6 ? { action: 'vehicle', text: t('Aussteigen'), wait: 1 } : null;
    if (pl.parked && Math.hypot(pl.parked.x - p.x, pl.parked.z - p.z) < 4.5) return { action: 'vehicle', text: t('Einsteigen') };
    const traffic = this.world.traffic;
    const pol = traffic.findNearestPolice(p.x, p.z, 4);
    const veh = pol ? null : traffic.findNearestVehicle(p.x, p.z, 4);
    if (!pol && !veh) return null;
    const type = pol ? (pol.sek ? 'van' : 'police') : veh.model;
    // Vorbeifahrende Wagen sollen nicht bei jedem Meter einen Hinweis auslösen
    return { action: 'vehicle', text: t('{name} knacken', { name: VEHICLE_STATS[type]?.name || t('Fahrzeug') }), wait: 0.4 };
  }

  _cancelCrack(msg) {
    if (!this.crack) return;
    if (this.crack.agent) this.crack.agent.frozen = false;
    this.crack = null;
    if (msg && this.cb.onToast) this.cb.onToast(msg);
  }

  _updateCrack(dt) {
    const c = this.crack;
    if (!c) return;
    const p = this.player.pos;
    const src = c.agent ? c.agent.mesh : c.pol.mesh;
    const vx = src.position.x, vz = src.position.z;
    if (Math.hypot(vx - p.x, vz - p.z) > 7 || Math.hypot(c.x - p.x, c.z - p.z) > 3 || (c.pol && c.pol.life <= 0) || (c.agent && !c.agent.line)) {
      this._cancelCrack(t('Knacken abgebrochen'));
      return;
    }
    c.t += dt;
    if (c.t < c.need) return;
    const st = this.cb.getPlayerStats ? this.cb.getPlayerStats() : { alarm: 0.3 };
    const traffic = this.world.traffic;
    const heading = src.rotation.y;
    if (c.agent) traffic.takeVehicle(c.agent);
    if (c.pol) traffic.removePolice(c.pol);
    this.crack = null;
    this.player.teleport(vx, vz);
    this.player.heading = heading;
    this.player.group.rotation.y = heading;
    const hpFrac = c.agent && c.agent.maxHp ? Math.max(0.1, c.agent.hp / c.agent.maxHp) : 1;
    this.player.enterVehicle(c.type, c.color);
    this.player.vehicleHp = Math.round(this.player.vehicleMaxHp * hpFrac);
    this.player.tintVehicle();
    this.player.stolen = true;
    sfx.unlock();
    const twoWheel = c.type === 'bike' || c.type === 'scooter';
    if (!twoWheel && !c.pol && Math.random() < st.alarm && this.cb.addWanted) {
      this.cb.addWanted(1);
      sfx.carAlarm();
      if (this.cb.onToast) this.cb.onToast(t('Alarmanlage! Die Polizei ist unterwegs.'), 'error');
    } else if (this.cb.onToast) {
      this.cb.onToast(t('{vehicle} geknackt!', { vehicle: VEHICLE_STATS[c.type]?.name || t('Fahrzeug') }), 'success');
    }
    if (this.cb.onVehicleStolen) this.cb.onVehicleStolen(c.type, !!c.pol);
    const a = this.active;
    if (a && a.step.type === 'steal' && this._matchesClass(c.type, a.step.vclass)) this._nextStep();
  }

  // -------------------------------------------------------------------------
  update(dt, now) {
    this.time = now;
    this.attackCd = Math.max(0, this.attackCd - dt);
    const street = this.world.mode === 'street';
    const p = this.player.pos;
    const stats = this.cb.getPlayerStats ? this.cb.getPlayerStats() : { maxHp: 100, ausdauer: 3 };
    this.maxHp = stats.maxHp;

    if (this.active && street) this._keepRide();

    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        const { def, ammo } = this.currentWeapon();
        if (def.id === this._reloading) this.mag[def.id] = Math.min(def.mag, ammo);
        this._reloading = null;
      }
    }

    // Lebensenergie regeneriert außerhalb von Kämpfen
    if (now - this.lastHurt > 5 && this.health < this.maxHp) this.health = Math.min(this.maxHp, this.health + dt * (3 + (stats.ausdauer || 3) * 0.4));
    if (this.health > this.maxHp) this.health = this.maxHp;

    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.hitFlash.visible = false; }
    if (this.muzzleT > 0) { this.muzzleT -= dt; if (this.muzzleT <= 0) this.muzzle.visible = false; }
    this.tracers.forEach((tr) => { if (tr.t > 0) { tr.t -= dt; if (tr.t <= 0) tr.line.visible = false; } });

    this._updateCrack(dt);
    if (street) this._updateVehicles(dt);
    this._updatePolice(dt, street);

    const a = this.active;
    if (!a) { if (street && this.health <= 0) this._knockout(); return; }
    const kind = STEP_KINDS[a.step.type];
    this.marker.visible = street && Boolean(a.target) && (kind ? !a.walker && !a.spots && a.phase !== 'halten' : ['goto', 'drive', 'hold', 'fight'].includes(a.step.type));
    this.ring.scale.setScalar(1 + Math.sin(now * 4) * 0.08);
    this.markerMat.opacity = 0.25 + Math.sin(now * 3) * 0.08;

    if (!street) return;

    if (a.timeLeft > 0) {
      a.timeLeft -= dt;
      if (a.timeLeft <= 0) { this._fail(t('Zeit abgelaufen')); return; }
    }

    // Weit entfernte Ziele nachträglich auf eine Straße setzen, sobald die Kachel geladen ist
    if (a.target && !a.target.snapped && this.world.tiles.isLoadedAt(a.target.x, a.target.z)) {
      const r = this.world.tiles.meetingPoint(a.target.x, a.target.z);
      if (r) { a.target.x = r.x; a.target.z = r.z; a.target.w = r.w; this.marker.position.set(r.x, 0, r.z); }
      a.target.snapped = true;
    }

    const st = a.step;
    const dist = a.target ? Math.hypot(a.target.x - p.x, a.target.z - p.z) : 0;

    if (!a.walker || a.target) a.dist = dist;
    if (kind) {
      kind.update(this, a, st, dt);
      if (this.active !== a) return;
    } else if (st.type === 'goto') {
      if (dist < (this.player.inVehicle ? 7 : 4.5)) {
        a.kiezId = this.cb.kiezAt ? this.cb.kiezAt(p.x, p.z) : null;
        sfx.click();
        this._nextStep();
      }
    } else if (st.type === 'drive') {
      if (dist < 8 && this.player.inVehicle) {
        a.kiezId = this.cb.kiezAt ? this.cb.kiezAt(p.x, p.z) : a.kiezId;
        if (st.consume) {
          const type = this.player.vehicleType;
          this.player.dropVehicle();
          this.player.stolen = false;
          if (this.cb.onToast) this.cb.onToast(t('{vehicle} abgeliefert', { vehicle: VEHICLE_STATS[type]?.name || t('Fahrzeug') }));
        }
        sfx.click();
        this._nextStep();
      }
    } else if (st.type === 'hold') {
      const okPos = st.inVehicle ? (dist < 8 && this.player.inVehicle) : (dist < 6 && !this.player.inVehicle);
      // Bei Donner hört niemand die Brechstange: nur dann geht es voran
      const loud = !st.thunder || !this.cb.storm?.() || this.time - (this.world.thunderAt ?? -99) < 5.5;
      a.waiting = okPos && !loud;
      if (okPos && !loud) { /* warten */ } else if (okPos) {
        a.holdT += dt;
        if (a.holdT >= st.secs) {
          if (st.wanted && this.cb.addWanted) this.cb.addWanted(st.wanted);
          this._nextStep();
        }
      } else {
        a.holdT = Math.max(0, a.holdT - dt * 0.5);
      }
    } else if (st.type === 'fight' && a.phase === 'hin') {
      if (a.target.snapped && dist < 8 && !this.player.inVehicle) { a.phase = null; a.target = null; this._startFight(st); }
    } else if (st.type === 'fight') {
      this._updateFight(dt);
      if (st.duel && this._duel(a, st)) return;
      if (this.active && this.enemies.length && this.enemies.every((e) => e.hp <= 0)) {
        if (this.cb.addWanted && a.job.cat === 'gewalt') this.cb.addWanted(0.6);
        this._nextStep();
      }
    } else if (st.type === 'evade') {
      if ((this.cb.getWanted ? this.cb.getWanted() : 0) <= 0.01) this._nextStep();
    }

    if (this.active && this.escorts.length && st.type !== 'fight' && !kind) this._updateEscortsFollow(dt);
    // Steht der Wagen für diesen Schritt bereit, zeigt der Ring erst auf ihn
    const cur = this.active;
    if (cur && cur.step.ride && cur.target && this.marker.visible) {
      const car = this._waitingRide(cur.step);
      this.marker.position.set((car || cur.target).x, 0, (car || cur.target).z);
    }
    this._writeCrowds(now);
    this._writeStage(now);

    if (this.active && this.health <= 0) this._knockout();
  }

  // spot: Ort mit hp, den die Gegner ebenfalls angreifen (Verteidigung)
  _updateFight(dt, spot = null) {
    const p = this.player.pos;
    const tier = this.cb.getTier ? this.cb.getTier() : 1;
    const targets = [{ x: p.x, z: p.z, player: true }].concat(this.escorts.filter((e) => e.hp > 0), spot ? [spot] : []);
    // Nahkämpfer: höchstens zwei (+ je Begleiter einer) greifen gleichzeitig an
    const alive = this.enemies.filter((e) => e.hp > 0 && e.weapon && e.weapon.type !== 'gun')
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const attackers = new Set(alive.slice(0, 2 + this.escorts.filter((x) => x.hp > 0).length));
    this.enemies.forEach((e) => {
      if (e.hp <= 0) { e.down = Math.min(1, e.down + dt * 3); return; }
      if (e.dummy || !e.weapon) { e.moving = false; return; }
      const gun = e.weapon.type === 'gun';
      let tgt = targets[0];
      let bd = Infinity;
      targets.forEach((tg) => {
        const d = Math.hypot(tg.x - e.x, tg.z - e.z);
        if (d < bd) { bd = d; tgt = tg; }
      });
      const dx = tgt.x - e.x, dz = tgt.z - e.z;
      e.heading = Math.atan2(dx, dz);
      e.cd -= dt;
      if (gun) {
        // Abstand halten und seitlich ausweichen
        const want = Math.min(e.weapon.range * 0.55, 11);
        let mx = 0, mz = 0;
        if (bd > want + 2) { mx = dx / bd; mz = dz / bd; } else if (bd < want - 3) { mx = -dx / bd; mz = -dz / bd; } else { mx = (dz / bd) * e.strafe * 0.6; mz = (-dx / bd) * e.strafe * 0.6; }
        e.moving = mx !== 0 || mz !== 0;
        if (e.moving) {
          const nx = e.x + mx * 2.6 * dt, nz = e.z + mz * 2.6 * dt;
          if (this.world._canStandAt(nx, nz)) { e.x = nx; e.z = nz; } else e.strafe *= -1;
        }
        if (bd < e.weapon.range && e.cd <= 0) {
          e.cd = Math.max(0.6, e.weapon.rate * 5) + Math.random() * 0.8;
          const acc = Math.min(0.75, 0.3 + tier * 0.04 + (e.boss ? 0.1 : 0)) * (1 - bd / (e.weapon.range * 1.6));
          const hit = Math.random() < acc;
          const off = hit ? 0 : (Math.random() - 0.5) * 3;
          this._tracer(e.x, 1.35, e.z, tgt.x + off, 1.2, tgt.z + off, '#ffb4a2');
          sfx.farShot();
          if (hit) {
            if (tgt.player) this._hurtPlayer(e.dmg * (this.player.inVehicle ? 0.5 : 1));
            else tgt.hp -= e.dmg;
          }
        }
        return;
      }
      this._freeEnemy(e, tgt, bd, dt);
      const waiting = !attackers.has(e);
      const keep = waiting ? 3.4 : 1.3;
      e.moving = bd > keep;
      if (e.moving) {
        const sp = (waiting ? 2.2 : 3.4) * dt;
        // Steht etwas im Weg, geht es seitlich daran entlang, notfalls andersherum
        const free = [0, 0.8, 1.5, 2, 2.5].some((turn) => {
          const q = Math.atan2(dx, dz) + turn * e.strafe, nx = e.x + Math.sin(q) * sp, nz = e.z + Math.cos(q) * sp;
          if (!this.world._canStandAt(nx, nz)) return false;
          e.x = nx; e.z = nz;
          return true;
        });
        if (!free) e.strafe *= -1;
      }
      if (!waiting && bd < (e.weapon.range > 1.9 ? 1.9 : 1.6) && e.cd <= 0) {
        e.cd = 1.5 + Math.random() * 0.6;
        if (tgt.player) {
          if (!this.player.inVehicle) this._hurtPlayer(e.dmg * (0.8 + Math.random() * 0.4));
        } else {
          tgt.hp -= e.dmg;
        }
      }
    });
    // Begleiter greifen den nächsten Gegner an
    this.escorts.forEach((s) => {
      if (s.hp <= 0) return;
      if (s.vip) { s.moving = false; return; }
      let tgt = null;
      let bd = Infinity;
      this.enemies.forEach((e) => {
        if (e.hp <= 0 || e.dummy) return;
        const d = Math.hypot(e.x - s.x, e.z - s.z);
        if (d < bd) { bd = d; tgt = e; }
      });
      if (!tgt) { s.moving = false; return; }
      const dx = tgt.x - s.x, dz = tgt.z - s.z;
      s.heading = Math.atan2(dx, dz);
      const reach = s.gun ? 12 : 1.3;
      s.moving = bd > reach;
      if (s.moving) {
        const sp = 4 * dt;
        const nx = s.x + (dx / bd) * sp;
        const nz = s.z + (dz / bd) * sp;
        if (this.world._canStandAt(nx, nz)) { s.x = nx; s.z = nz; }
      }
      s.cd -= dt;
      if (bd < reach + 0.3 && s.cd <= 0) {
        s.cd = s.gun ? 1.1 + Math.random() * 0.5 : 0.9 + Math.random() * 0.3;
        if (s.gun) {
          this._tracer(s.x, 1.35, s.z, tgt.x, 1.2, tgt.z, '#bde0fe');
          sfx.farShot();
          if (Math.random() < 0.6) tgt.hp -= s.dmg;
        } else {
          tgt.hp -= s.dmg;
        }
        if (tgt.hp <= 0) tgt.down = 0.001;
      }
    });
  }

  // Zweikampf ohne Krankenhaus: gewonnen, verloren oder abgebrochen (Ring verlassen); alles geht weiter
  _duel(a, st) {
    const p = this.player.pos;
    if (!a.duelAt || a.duelStep !== a.stepIdx) { a.duelAt = { x: p.x, z: p.z }; a.duelStep = a.stepIdx; }
    let out = null;
    if (this.health <= this.maxHp * 0.15) out = 'verloren';
    else if (this.enemies.every((e) => e.hp <= 0)) out = 'gewonnen';
    else if (Math.hypot(p.x - a.duelAt.x, p.z - a.duelAt.z) > 22) out = 'abgebrochen';
    if (!out) return false;
    this.cb.setFlag(st.duel, out);
    this.health = Math.max(this.health, this.maxHp * 0.4);
    this._clearEnemies();
    this._nextStep();
    return true;
  }

  _updateEscortsFollow(dt) {
    const p = this.player.pos;
    this.escorts.forEach((s, idx) => {
      if (s.hp <= 0) return;
      const ang = this.player.heading + Math.PI + (idx - (this.escorts.length - 1) / 2) * 0.7;
      const tx = p.x + Math.sin(ang) * 2.4;
      const tz = p.z + Math.cos(ang) * 2.4;
      const dx = tx - s.x, dz = tz - s.z;
      const d = Math.hypot(dx, dz);
      if (d > 40) { s.x = tx; s.z = tz; s.moving = false; return; }
      s.moving = d > 0.6;
      if (s.moving) {
        const sp = Math.min(d, (d > 6 ? 8 : 4.6) * dt);
        s.x += (dx / d) * sp;
        s.z += (dz / d) * sp;
        s.heading = Math.atan2(dx, dz);
      }
    });
  }

  _writeCrowds(t) {
    const hideEscorts = !!this.player.inVehicle;
    const px = this._proxy;
    this.enemies.forEach((e) => {
      px.position.set(e.x, 0.28, e.z);
      px.rotation.set(e.down ? -Math.PI / 2 * e.down : 0, e.heading, 0);
      if (e.down) px.position.y = 0.28 + 0.25 * e.down;
      this.enemyCrowd.setAnim(e.i, e.phase, e.hp > 0 && e.moving ? 1 : 0, 0);
      this.enemyCrowd.write(e.i, px, true);
      const ring = this.enemyRings[e.i];
      ring.visible = e.hp > 0;
      ring.position.set(e.x, 0.32, e.z);
      ring.scale.setScalar(0.4 + 0.6 * Math.max(0, e.hp / e.maxHp));
    });
    this.escorts.forEach((s) => {
      px.position.set(s.x, 0.28, s.z);
      px.rotation.set(s.hp <= 0 ? -Math.PI / 2 : 0, s.heading, 0);
      this.escortCrowd.setAnim(s.i, s.i * 1.7, s.hp > 0 && s.moving ? 1 : 0, 0);
      this.escortCrowd.write(s.i, px, !hideEscorts || s.hp <= 0);
    });
    this.enemyCrowd.commit(t);
    this.escortCrowd.commit(t);
  }

  // -------------------------------------------------------------------------
  // Polizei: Verfolgung, Schusswechsel (je nach Stufe), Festnahme
  // -------------------------------------------------------------------------
  _updatePolice(dt, street) {
    const wanted = this.cb.getWanted ? this.cb.getWanted() : 0;
    const traffic = this.world.traffic;
    const p = this.player.pos;
    const pl = this.cb.getPoliceLevel ? this.cb.getPoliceLevel() : { gunStars: 3, sekStars: 6, acc: 0.3, tier: 1 };
    const lvl = pl.tier || 1;
    traffic.policeSpeedMult = 1 + (lvl - 1) * 0.1;
    this._playerSpeed = this._lastPos ? Math.hypot(p.x - this._lastPos.x, p.z - this._lastPos.z) / Math.max(dt, 1e-3) : 0;
    this._lastPos = { x: p.x, z: p.z };
    traffic.policeTargetSpeed = this.player.inVehicle ? Math.min(30, this._playerSpeed) : 0;
    if (wanted <= 0.01) { this.arrestT = 0; return; }

    let nearest = Infinity;
    const stars = Math.min(5, Math.ceil(wanted));
    traffic.policeCars.forEach((c) => {
      const d = Math.hypot(c.mesh.position.x - p.x, c.mesh.position.z - p.z);
      if (d < nearest) nearest = d;
      c.life = Math.max(c.life, 6);
      // Ab einer gewissen Fahndungsstufe wird geschossen
      if (street && stars >= pl.gunStars && d < 30 * (this.sight || 1)) {
        c.cd = (c.cd || 1.5) - dt;
        if (c.cd <= 0) {
          c.cd = (c.sek ? 0.9 : 1.6) + Math.random() * 0.8;
          const acc = pl.acc * (1 - d / 45) * (this.player.inVehicle ? 0.7 : 1);
          const hit = Math.random() < acc;
          const off = hit ? 0 : (Math.random() - 0.5) * 4;
          this._tracer(c.mesh.position.x, 1.4, c.mesh.position.z, p.x + off, 1.2, p.z + off, '#a5d8ff');
          sfx.farShot();
          if (hit) this._hurtPlayer((c.sek ? 13 : 8) * (1 + (lvl - 1) * 0.1));
        }
      }
    });

    if (street) {
      // Streifen nachführen, je Stern eine; ab SEK-Stufe gepanzerte Einheiten
      this.spawnT -= dt;
      const want = Math.min(6, stars + (lvl >= 4 ? 1 : 0));
      if (wanted >= PATROL_FROM && traffic.policeCars.length < want && this.spawnT <= 0) {
        this.spawnT = Math.max(1.8, 3.5 - (lvl - 1) * 0.35);
        traffic.spawnPoliceNear(p.x, p.z, { sek: stars >= pl.sekStars, max: lvl >= 4 ? 6 : 5 });
      }
      // Ohne Sichtkontakt sinkt die Fahndung
      if (nearest > SEEN_RADIUS * (this.sight || 1) && this.cb.decayWanted) this.cb.decayWanted(dt * 0.16);
      // Festnahme (bei Schusswechsel dauert es länger)
      const needT = stars >= pl.gunStars ? 3.2 : 2.2;
      if (nearest < ARREST_RADIUS && (!this.player.inVehicle || this._playerSpeed < 3)) {
        this.arrestT += dt;
        if (this.arrestT > needT) this._arrest();
      } else {
        this.arrestT = Math.max(0, this.arrestT - dt);
      }
    } else if (this.cb.decayWanted) {
      this.cb.decayWanted(dt * 0.25);
    }
  }

  // Läuft gerade das Kapitel, das in die Steuerung einführt?
  _intro() { return Boolean(this.active && this.active.job.intro); }

  // Fahrunfälle rufen die Polizei, nur nicht bei den ersten Metern in der Einführung
  _accident(stars) { if (this.cb.addWanted && !this._intro()) this.cb.addWanted(stars); }

  _arrest() {
    this.arrestT = 0;
    // Welpenschutz: Während der Einführung bleibt es bei einer Verwarnung
    if (this._intro() && this.cb.onWarning) {
      this.cb.onWarning();
      this.world.traffic.policeCars.forEach((c) => { c.life = 0; });
      sfx.alert();
      return;
    }
    if (this.active) this._endMission(true);
    this._cancelCrack();
    this.player.dropVehicle();
    this.player.stolen = false;
    this.world.traffic.policeCars.forEach((c) => { c.life = 0; });
    this.player.teleport(PRECINCT.x, PRECINCT.z);
    this.world.pendingSnap = true;
    sfx.alert();
    if (this.cb.onArrest) this.cb.onArrest();
  }

  _knockout() {
    if (this.active) this._endMission(true);
    this._cancelCrack();
    this.health = Math.round(this.maxHp * 0.6);
    this.player.dropVehicle();
    this.player.stolen = false;
    this.world.traffic.policeCars.forEach((c) => { c.life = 0; });
    this.player.teleport(HOSPITAL.x, HOSPITAL.z);
    this.world.pendingSnap = true;
    sfx.error();
    if (this.cb.onKnockout) this.cb.onKnockout();
  }

  // Für HUD und Minimap
  getWeaponHud() {
    const { def, ammo, temp } = this.currentWeapon();
    if (def.type !== 'gun') return { name: def.name, gun: false };
    const loaded = this._loaded(def, ammo);
    return { name: def.name + (temp ? t(' (geliehen)') : ''), gun: true, mag: loaded, reserve: Math.max(0, ammo - loaded), reloading: this.reloadT > 0 };
  }

  getCrackHud() {
    if (!this.crack) return null;
    return { name: VEHICLE_STATS[this.crack.type]?.name || t('Fahrzeug'), progress: Math.min(1, this.crack.t / this.crack.need) };
  }

  getHud() {
    const a = this.active;
    if (!a) return null;
    const st = a.step;
    let text = st.text;
    let progress = null;
    const kind = STEP_KINDS[st.type];
    if (kind) {
      const h = kind.hud(this, a, st);
      return {
        title: a.job.name, cat: a.job.cat, step: a.stepIdx + 1, steps: a.job.steps.length, text: withKeys(h.text || ''),
        dist: h.dist === null || h.dist === undefined ? null : Math.round(h.dist), progress: h.progress ?? null, label: h.label || null, timeLeft: null, story: true
      };
    }
    if (st.type === 'hold') progress = Math.min(1, a.holdT / st.secs);
    if (st.type === 'fight' && a.phase !== 'hin') {
      const left = this.enemies.filter((e) => e.hp > 0).length;
      if (st.duel) progress = this.enemies.length ? Math.max(0, this.enemies[0].hp / this.enemies[0].maxHp) : null;
      else text = t('{text} – noch {n}', { text: st.text, n: left });
    }
    const ride = this._waitingRide(st);
    if (ride) text = t('Steig in den Wagen: {text}', { text: st.text });
    else if (st.type === 'drive' && !this.player.inVehicle) text = t('{text} (Fahrzeug knacken: {vehicle})', { text: st.text });
    if (a.waiting) text = t('Warte auf den Donner …');
    if (st.type === 'hold' && st.inVehicle && !this.player.inVehicle) text = t('{text} (im Fahrzeug)', { text: st.text });
    return {
      title: a.job.name,
      cat: a.job.cat,
      step: a.stepIdx + 1,
      steps: a.job.steps.length,
      text: withKeys(text),
      dist: ride ? Math.round(Math.hypot(ride.x - this.player.pos.x, ride.z - this.player.pos.z)) : (st.type === 'goto' || st.type === 'drive' || a.phase === 'hin') ? Math.round(a.dist || 0) : null,
      progress,
      label: st.duel && a.phase !== 'hin' && this.cb.castName ? this.cb.castName(st.enemies.bossWho) : null,
      story: Boolean(a.job.story),
      timeLeft: a.job.timeLimit ? Math.max(0, Math.ceil(a.timeLeft)) : null
    };
  }
}
