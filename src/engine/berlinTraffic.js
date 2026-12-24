import * as THREE from 'three';
import { VehicleFleet, Crowd, makeVehicleGroup, makeSBahnGroup, makeUBahnGroup, makeAirlinerGroup } from './models.js';

// Verkehr auf dem echten OSM-Straßen- und Gleisnetz rund um den Spieler.
// Fahrzeuge folgen den Straßenpolylinien, biegen an echten Kreuzungen ab und
// werden hinter dem Spieler neu verteilt, wenn sie zu weit weg sind. Maßstab: Meter.

import { settings } from './settings.js';

const KEEP_RADIUS = 750;
const PED_KEEP_RADIUS = 180;
const NET_RADIUS = 750;
const JUMP = 60;                        // so weit bewegt sich die Figur nur bei einem Ortssprung zwischen zwei Bildern
const GROUND_Y = 0.28;

// Lebenspunkte im Verkehr (Straßenbahnen sind unzerstörbar)
const VEH_HP = { sedan: 100, hatch: 90, taxi: 100, sports: 90, suv: 130, van: 150, bus: 260, bike: 25, scooter: 20 };
const WRECK_COLOR = new THREE.Color('#2a2624');
const _col = new THREE.Color();

const nodeKey = (x, z) => `${Math.round(x * 10)},${Math.round(z * 10)}`;

class PolylineNet {
  constructor() {
    this.lines = [];
    this.nodes = new Map();
    this.totalLen = 0;
    this.cum = [];
  }

  build(lines) {
    this.lines = lines.filter((l) => l.pts.length >= 4);
    this.nodes = new Map();
    this.cum = [];
    let total = 0;
    this.lines.forEach((line) => {
      const p = line.pts;
      let len = 0;
      for (let i = 0; i < p.length; i += 2) {
        const k = nodeKey(p[i], p[i + 1]);
        let arr = this.nodes.get(k);
        if (!arr) { arr = []; this.nodes.set(k, arr); }
        arr.push({ line, vi: i / 2 });
        if (i >= 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      }
      total += len;
      this.cum.push(total);
    });
    this.totalLen = total;
  }

  // Zufälliger Punkt im Ring [minR, maxR] um (x, z)
  randomSpot(x, z, minR, maxR, tries = 24) {
    if (!this.lines.length) return null;
    for (let t = 0; t < tries; t++) {
      const r = Math.random() * this.totalLen;
      let lo = 0, hi = this.cum.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (this.cum[mid] < r) lo = mid + 1; else hi = mid;
      }
      const line = this.lines[lo];
      const n = line.pts.length / 2;
      const vi = Math.floor(Math.random() * (n - 1));
      const px = line.pts[vi * 2], pz = line.pts[vi * 2 + 1];
      const d = Math.hypot(px - x, pz - z);
      if (d >= minR && d <= maxR) return { line, vi, dir: 1 };
    }
    return null;
  }
}

export class BerlinTrafficSystem {
  constructor(scene, tiles, effects = null) {
    this.scene = scene;
    this.tiles = tiles;
    this.effects = effects;
    this.road = { speed: 1, brake: 1, crowd: 1, umbrellas: false };   // Straßenzustand nach Wetter
    this.jams = [];         // Hindernisse auf der Fahrbahn: { x, z, q: wartende Wagen, street }
    this.cb = {};           // onVehicleDestroyed(a), onExplosion(x, z, big)

    this.nets = {
      car: new PolylineNet(),
      bus: new PolylineNet(),
      bike: new PolylineNet(),
      foot: new PolylineNet(),
      tram: new PolylineNet(),
      sbahn: new PolylineNet(),
      ubahn: new PolylineNet()
    };
    this._netVersion = -1;
    this._netCenter = { x: Infinity, z: Infinity };
    this._netTimer = 0;

    this.vehicles = [];    // Autos, Taxis, Transporter, Busse, Trams, Räder, E-Scooter
    this.trains = [];      // S-Bahn & U-Bahn
    this.planes = [];      // Flugzeuge (BER-Anflug)
    this.pedestrians = []; // Passanten auf Gehwegen
    this.policeCars = [];  // Polizei-Streifen
    this.agents = [];

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._buildVehicles();
    this._buildTrains();
    this._buildPlanes();
    this._buildPedestrians();
  }

  _addAgent(type, slot, netName, opts) {
    const a = {
      type,
      mesh: new THREE.Object3D(),   // Transform-Proxy (wird in Instanzen geschrieben)
      fleet: slot.fleet || null,
      fi: slot.fi !== undefined ? slot.fi : -1,
      crowd: slot.crowd || null,
      ci: slot.ci !== undefined ? slot.ci : -1,
      riderY: slot.riderY || 0,
      group: slot.group || null,
      net: netName,
      line: null,
      vi: 0,
      dir: 1,
      s: 0,
      speed: opts.speed,
      lateral: opts.lateral || 0,
      y: opts.y !== undefined ? opts.y : GROUND_Y,
      turnChance: opts.turnChance !== undefined ? opts.turnChance : 0.35,
      phase: Math.random() * 10,
      hp: 0, maxHp: 0, dead: 0, panic: 0, stun: 0, burn: 0, fxT: 0
    };
    a.mesh.rotation.order = 'YXZ'; // Umfallen um die eigene Querachse
    a.mesh.visible = false;
    if (a.group) { a.group.visible = false; this.group.add(a.group); }
    this.agents.push(a);
    return a;
  }

  _buildVehicles() {
    const carColors = ['#c0b29d', '#393637', '#f0deb6', '#3a659a', '#984231', '#6c6157', '#5e958c', '#567033', '#c9a871',
      '#424663', '#dfc594', '#a8661f', '#bd2f26', '#6a9ac0'];
    const pickSports = () => ['#d9480f', '#facc15', '#b91c1c', '#111827', '#2563eb', '#f3f4f6'][Math.floor(Math.random() * 6)];
    const carLateral = (line) => (line.w >= 12 ? line.w * 0.32 : Math.max(1.4, line.w * 0.25));
    const mix = [['sedan', 14], ['hatch', 12], ['suv', 9], ['van', 5], ['taxi', 5], ['sports', 2]];
    this.fleets = {};
    const q = settings.resolvedQuality();
    const dens = (n) => Math.max(1, Math.round(n * q.traffic));
    mix.forEach(([type, n0]) => {
      const n = dens(n0);
      const fleet = new VehicleFleet(this.group, type, n);
      this.fleets[type] = fleet;
      for (let i = 0; i < n; i++) {
        const col = type === 'taxi' ? '#ece3c6' : (type === 'van' ? (Math.random() < 0.6 ? '#f2f3f5' : carColors[i % carColors.length]) : (type === 'sports' ? pickSports() : carColors[Math.floor(Math.random() * carColors.length)]));
        fleet.setColor(i, col);
        const speed = type === 'van' ? 8 + Math.random() * 3 : 8.5 + Math.random() * 5;
        const ag = this._addAgent(type === 'taxi' ? 'taxi' : 'car', { fleet, fi: i }, 'car', { speed, lateral: carLateral });
        ag.model = type;
        ag.color = col;
        ag.hp = ag.maxHp = VEH_HP[type] || 100;
        this.vehicles.push(ag);
      }
    });

    // Doppeldecker (13,7 m) auf Hauptstraßen
    const nBus = dens(5);
    const buses = new VehicleFleet(this.group, 'bus', nBus);
    this.fleets.bus = buses;
    for (let i = 0; i < nBus; i++) {
      buses.setColor(i, '#f0c419');
      const ag = this._addAgent('bus', { fleet: buses, fi: i }, 'bus', { speed: 7, lateral: (line) => Math.max(1.8, line.w * 0.3), turnChance: 0.15 });
      ag.model = 'bus';
      ag.color = '#f0c419';
      ag.hp = ag.maxHp = VEH_HP.bus;
      this.vehicles.push(ag);
    }

    // Straßenbahnen auf echten Tramgleisen
    const trams = new VehicleFleet(this.group, 'tram', 4);
    this.fleets.tram = trams;
    for (let i = 0; i < 4; i++) {
      trams.setColor(i, '#f2c200');
      this.vehicles.push(this._addAgent('tram', { fleet: trams, fi: i }, 'tram', { speed: 8.5, lateral: () => 0, turnChance: 0.25 }));
    }

    // Radfahrer & E-Scooter (Fahrer aus der Figuren-Crowd)
    const nBike = dens(12);
    const nScoot = dens(8);
    this.riders = new Crowd(this.group, nBike + nScoot, true, 1.55); // Fahrer passen auf die Räder
    const bikes = new VehicleFleet(this.group, 'bike', nBike);
    const scooters = new VehicleFleet(this.group, 'scooter', nScoot);
    this.fleets.bike = bikes;
    this.fleets.scooter = scooters;
    const bikeCols = ['#1d4ed8', '#111827', '#b91c1c', '#e5e7eb', '#065f46', '#9ca3af'];
    for (let i = 0; i < nBike; i++) {
      bikes.setColor(i, bikeCols[i % bikeCols.length]);
      this.riders.setAnim(i, Math.random() * 6, 0, 1);
      const ag = this._addAgent('bike', { fleet: bikes, fi: i, crowd: this.riders, ci: i, riderY: 0.32 }, 'bike',
        { speed: 4 + Math.random() * 1.5, lateral: (line) => (line.c >= 7 ? 0.5 : line.w / 2 - 0.8) });
      ag.model = 'bike';
      ag.color = bikeCols[i % bikeCols.length];
      ag.hp = ag.maxHp = VEH_HP.bike;
      this.vehicles.push(ag);
    }
    const brands = ['#2dd4bf', '#84cc16', '#ef4444', '#38bdf8'];
    for (let i = 0; i < nScoot; i++) {
      scooters.setColor(i, brands[i % brands.length]);
      this.riders.setAnim(nBike + i, 0, 0, 2);
      const ag = this._addAgent('scooter', { fleet: scooters, fi: i, crowd: this.riders, ci: nBike + i, riderY: 0.15 }, 'bike',
        { speed: 5 + Math.random(), lateral: (line) => (line.c >= 7 ? -0.5 : line.w / 2 - 1.2) });
      ag.model = 'scooter';
      ag.color = brands[i % brands.length];
      ag.hp = ag.maxHp = VEH_HP.scooter;
      this.vehicles.push(ag);
    }
  }

  _buildTrains() {
    for (let n = 0; n < 3; n++) {
      this.trains.push(this._addAgent('sbahn', { group: makeSBahnGroup() }, 'sbahn', { speed: 14, lateral: () => 0, turnChance: 0.1, y: 0.3 }));
    }
    for (let n = 0; n < 2; n++) {
      this.trains.push(this._addAgent('ubahn', { group: makeUBahnGroup() }, 'ubahn', { speed: 11, lateral: () => 0, turnChance: 0.05, y: 7.0 }));
    }
  }

  _buildPlanes() {
    for (let i = 0; i < 2; i++) {
      const plane = makeAirlinerGroup(i === 0 ? '#1d4ed8' : '#b91c1c');
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 36),
        new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.16, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      this.scene.add(plane);
      this.scene.add(shadow);
      this.planes.push({ mesh: plane, shadow, x: 0, z: 0, y: 160 + i * 60, vx: 62, vz: 20, init: false, offset: i });
    }
  }

  _buildPedestrians() {
    // Berlin ist voll: genug Leute, dass Gehwege belebt wirken
    const nPed = Math.max(50, Math.round(180 * settings.resolvedQuality().crowd));
    this.crowd = new Crowd(this.group, nPed);
    for (let i = 0; i < nPed; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const jitter = Math.random() * 1.2;
      const speed = 1.15 + Math.random() * 0.5;
      this.crowd.setAnim(i, Math.random() * 6.28, 0.85 + (speed - 1.15) * 0.4, 0);
      const ped = this._addAgent('ped', { crowd: this.crowd, ci: i }, 'foot', {
        speed,
        lateral: (line) => (line.c >= 7 ? side * (0.4 + jitter * 0.5) : side * (line.w / 2 + 1.0 + jitter)),
        turnChance: 0.45
      });
      ped.hp = ped.maxHp = 30;
      ped.shy = ((i * 61) % 100) / 100;         // wer bei schlechtem Wetter zuerst drinnen bleibt
      ped.walkAmp = 0.85 + (speed - 1.15) * 0.4;
      this.pedestrians.push(ped);
    }
  }

  _rebuildNets(px, pz) {
    const roads = this.tiles.roadsNear(px, pz, NET_RADIUS);
    this.nets.car.build(roads.filter((r) => r.c <= 6));
    this.nets.bus.build(roads.filter((r) => r.c <= 4));
    this.nets.bike.build(roads.filter((r) => (r.c >= 3 && r.c <= 6) || r.c === 8));
    this.nets.foot.build(roads.filter((r) => (r.c >= 2 && r.c <= 8)));
    const rails = this.tiles.railsNear(px, pz, NET_RADIUS).map((r) => ({ pts: r.pts, w: 0, c: -1, t: r.t, e: r.e }));
    this.nets.tram.build(rails.filter((r) => r.t === 3));
    this.nets.sbahn.build(rails.filter((r) => (r.t === 0 || r.t === 1) && r.e === 0));
    this.nets.ubahn.build(rails.filter((r) => r.t === 2 && r.e > 0));
    this.netRev = (this.netRev || 0) + 1;   // Wegsuche (pathWalker) plant danach neu
    this._netVersion = this.tiles.version;
    this._netCenter = { x: px, z: pz };
  }

  _respawn(a, px, pz, initial) {
    const net = this.nets[a.net];
    // Passanten bleiben in der Nähe (knapp außerhalb des Bildes neu), damit Gehwege belebt sind
    const ped = a.type === 'ped';
    const spot = ped
      ? net.randomSpot(px, pz, initial ? 6 : 75, initial ? 140 : 160, initial ? 160 : 24)
      : net.randomSpot(px, pz, initial ? 15 : 220, initial ? 450 : 600, initial ? 160 : 24);
    if (!spot) {
      a.line = null;
      a.mesh.visible = false;
      if (a.group) a.group.visible = false;
      return;
    }
    a.line = spot.line;
    a.vi = spot.vi;
    const n = spot.line.pts.length / 2;
    a.dir = spot.vi >= n - 1 ? -1 : (spot.vi === 0 ? 1 : (Math.random() < 0.5 ? 1 : -1));
    a.s = 0;
    a.mesh.visible = true;
    if (a.group) a.group.visible = true;
    this._revive(a);
  }

  _revive(a) {
    a.hp = a.maxHp;
    a.dead = 0;
    a.panic = 0;
    a.stun = 0;
    a.burn = 0;
    a.frozen = false;
    a.mesh.rotation.x = 0;
    if (a.wrecked) {
      a.wrecked = false;
      if (a.fleet && a.color) a.fleet.setColor(a.fi, a.color);
    }
    if (a.type === 'ped') this.crowd.setAnim(a.ci, Math.random() * 6.28, a.walkAmp || 1, 0);
    else if (a.crowd) a.crowd.setAnim(a.ci, Math.random() * 6, 0, a.type === 'scooter' ? 2 : 1);
  }

  // ---------------------------------------------------------------- Schaden
  // Passant getroffen: aufblitzen, zurückweichen, bei 0 umfallen
  damagePed(a, dmg, fromX, fromZ) {
    if (a.dead || !a.line) return false;
    a.hp -= dmg;
    this.crowd.flash(a.ci, 1);
    const px = a.mesh.position.x, pz = a.mesh.position.z;
    const dx = px - fromX, dz = pz - fromZ;
    const len = Math.hypot(dx, dz) || 1;
    if (this.effects) this.effects.emit('hit', px, 1.4, pz, 5, 0.2);
    if (a.hp <= 0) {
      a.dead = 0.001;
      a.deadT = 14;
      a.mesh.position.x += (dx / len) * 0.8;
      a.mesh.position.z += (dz / len) * 0.8;
      a.mesh.rotation.y = Math.atan2(-dx, -dz); // fällt vom Angreifer weg auf den Rücken
      this.crowd.setAnim(a.ci, 0, 0, 0);
      this.panicAround(px, pz, 25);
      return true;
    }
    a.panic = 8;
    return false;
  }

  // Fahrzeug beschädigt: Farbe dunkelt nach, ab der Hälfte Rauch, im letzten Viertel Feuer, dann Explosion
  damageVehicle(a, dmg) {
    if (!a.maxHp || a.wrecked || !a.line) return false;
    a.hp -= dmg;
    a.frozen = true;
    a.stun = Math.max(a.stun, 3);
    const x = a.mesh.position.x, z = a.mesh.position.z;
    if (this.effects) this.effects.emit('spark', x, 0.9, z, 3, 0.6);
    this._tint(a);
    if (a.hp <= a.maxHp * 0.25 && !a.burn && a.hp > 0) a.burn = 4 + Math.random() * 2;
    if (a.hp <= 0) { this._wreck(a); return true; }
    return false;
  }

  _tint(a) {
    if (!a.fleet || !a.color) return;
    const f = 1 - Math.max(0, a.hp) / a.maxHp;
    a.fleet.setColor(a.fi, _col.set(a.color).lerp(WRECK_COLOR, f * 0.55));
  }

  _wreck(a) {
    a.wrecked = true;
    a.burn = 0;
    a.hp = 0;
    a.frozen = true;
    a.deadT = 18;
    if (a.fleet) a.fleet.setColor(a.fi, WRECK_COLOR);
    const x = a.mesh.position.x, z = a.mesh.position.z;
    const big = a.type !== 'bike' && a.type !== 'scooter';
    if (a.crowd) { a.dead = 0.001; a.crowd.setAnim(a.ci, 0, 0, 0); }
    if (big) {
      if (this.effects) this.effects.explosion(x, z, true);
      if (this.cb.onExplosion) this.cb.onExplosion(x, z, 7, a);
    } else if (this.effects) this.effects.emit('debris', x, 0.6, z, 6, 0.4);
    this.panicAround(x, z, 45);
    if (this.cb.onVehicleDestroyed) this.cb.onVehicleDestroyed(a);
  }

  // Explosion in der Nähe: Passanten und andere Fahrzeuge nehmen Schaden
  blast(x, z, radius, skip = null) {
    this.pedestrians.forEach((p) => {
      if (!p.line || p.dead) return;
      const d = Math.hypot(p.mesh.position.x - x, p.mesh.position.z - z);
      if (d < radius) this.damagePed(p, 70 * (1 - d / radius) + 15, x, z);
    });
    this.vehicles.forEach((v) => {
      if (v === skip || !v.line || v.wrecked || !v.maxHp) return;
      const d = Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z);
      if (d < radius) this.damageVehicle(v, 90 * (1 - d / radius));
    });
  }

  panicAround(x, z, r) {
    this.pedestrians.forEach((p) => {
      if (!p.line || p.dead) return;
      const dx = p.mesh.position.x - x, dz = p.mesh.position.z - z;
      if (dx * dx + dz * dz < r * r) p.panic = Math.max(p.panic, 6 + Math.random() * 4);
    });
  }

  // Treffer entlang eines Strahls (Schüsse): nächster Passant oder nächstes Fahrzeug
  rayTargets(ox, oz, dx, dz, range, test) {
    this.pedestrians.forEach((p) => {
      if (!p.line || p.dead || !p.mesh.visible) return;
      test(p.mesh.position.x, p.mesh.position.z, 0.55, { ped: p });
    });
    this.vehicles.forEach((v) => {
      if (!v.line || !v.mesh.visible || !v.maxHp || v.wrecked) return;
      const r = v.type === 'bus' ? 2.2 : (v.type === 'bike' || v.type === 'scooter' ? 0.7 : 1.4);
      test(v.mesh.position.x, v.mesh.position.z, r, { vehicle: v });
    });
  }

  nearestPed(x, z, maxD, only = null) {
    let best = null, bd = maxD;
    this.pedestrians.forEach((p) => {
      if (!p.line || p.dead) return;
      const d = Math.hypot(p.mesh.position.x - x, p.mesh.position.z - z);
      if (d < bd && (!only || only(p.mesh.position))) { bd = d; best = p; }
    });
    return best;
  }

  _updateDamage(a, dt) {
    // Tote Passanten bleiben liegen, dann verschwinden sie (neuer Passant woanders)
    if (a.dead) {
      a.dead = Math.min(1, a.dead + dt * 4);
      a.mesh.rotation.x = -Math.PI / 2 * a.dead;
      a.mesh.position.y = GROUND_Y + 0.12 * a.dead;
      a.deadT -= dt;
      if (a.deadT <= 0) { a.line = null; a.mesh.visible = false; a.cooldown = 3; this._revive(a); }
      return true;
    }
    if (a.wrecked) {
      a.fxT -= dt;
      if (a.fxT <= 0 && this.effects && a.deadT > 6) { a.fxT = 0.25; this.effects.emit('darkSmoke', a.mesh.position.x, 1.5, a.mesh.position.z, 1, 0.6); }
      a.deadT -= dt;
      if (a.deadT <= 0) { a.line = null; a.mesh.visible = false; a.cooldown = 4; this._revive(a); }
      return true;
    }
    if (a.maxHp && a.hp < a.maxHp * 0.5 && a.type !== 'ped' && this.effects) {
      a.fxT -= dt;
      if (a.fxT <= 0) {
        a.fxT = a.burn ? 0.06 : 0.35;
        const hx = a.mesh.position.x + Math.sin(a.mesh.rotation.y) * 1.4;
        const hz = a.mesh.position.z + Math.cos(a.mesh.rotation.y) * 1.4;
        this.effects.emit(a.burn ? 'fire' : 'smoke', hx, 1.2, hz, 1, 0.3);
        if (a.burn && Math.random() < 0.3) this.effects.emit('darkSmoke', hx, 1.8, hz, 1, 0.3);
      }
    }
    if (a.burn > 0) {
      a.burn -= dt;
      if (a.burn <= 0) this._wreck(a);
    }
    if (a.stun > 0) {
      a.stun -= dt;
      if (a.stun <= 0 && !a.burn) a.frozen = false;
    }
    return false;
  }

  // Agent um `dist` Meter entlang des Netzes bewegen
  _advance(a, dist) {
    const net = this.nets[a.net];
    let guard = 0;
    while (dist > 0 && guard++ < 50) {
      const p = a.line.pts;
      const n = p.length / 2;
      const ni = a.vi + a.dir;
      if (ni < 0 || ni >= n) {
        // Linienende: an Kreuzung weiterfahren oder wenden
        if (!this._tryTurn(a, net, true)) a.dir = -a.dir;
        continue;
      }
      const segLen = Math.hypot(p[ni * 2] - p[a.vi * 2], p[ni * 2 + 1] - p[a.vi * 2 + 1]);
      const remaining = segLen - a.s;
      if (dist < remaining) {
        a.s += dist;
        dist = 0;
      } else {
        dist -= remaining;
        a.vi = ni;
        a.s = 0;
        if (Math.random() < a.turnChance) this._tryTurn(a, net, false);
      }
    }
  }

  _tryTurn(a, net, mustLeave) {
    const p = a.line.pts;
    const opts = net.nodes.get(nodeKey(p[a.vi * 2], p[a.vi * 2 + 1]));
    if (!opts) return false;
    const choices = [];
    opts.forEach((o) => {
      const n = o.line.pts.length / 2;
      [1, -1].forEach((d) => {
        const ni = o.vi + d;
        if (ni < 0 || ni >= n) return;
        if (o.line === a.line && d === a.dir && !mustLeave) return;
        if (o.line === a.line && o.vi === a.vi && d === -a.dir && !mustLeave) return; // nicht wenden
        if (o.line === a.line && mustLeave && d === a.dir) return;
        choices.push({ line: o.line, vi: o.vi, dir: d });
      });
    });
    // Beim Linienende keine Wende auf derselben Linie, wenn es Alternativen gibt
    const filtered = mustLeave ? choices.filter((c) => c.line !== a.line) : choices;
    const pool = filtered.length ? filtered : choices;
    if (!pool.length) return false;
    const c = pool[Math.floor(Math.random() * pool.length)];
    a.line = c.line;
    a.vi = c.vi;
    a.dir = c.dir;
    a.s = 0;
    return true;
  }

  // Steht der Wagen vor einem Hindernis? Jede Richtung bildet eine eigene Schlange
  _jammed(a) {
    const m = a.mesh.position, fx = Math.sin(a.mesh.rotation.y), fz = Math.cos(a.mesh.rotation.y);
    for (const j of this.jams) {
      const dx = j.x - m.x, dz = j.z - m.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx), at = j.q.indexOf(a);
      if (a.net === 'bike' || along < 2 || along > 75 || side > 7) { if (at >= 0) j.q.splice(at, 1); continue; }
      const same = j.q.filter((b) => b !== a && b.line && (b.mesh.position.x - m.x) * fx + (b.mesh.position.z - m.z) * fz > 0 && Math.sin(b.mesh.rotation.y) * fx + Math.cos(b.mesh.rotation.y) * fz > 0.5).length;
      if (along < 8 + same * 7 + (a.v || 0) * 0.6) { if (at < 0) j.q.push(a); return true; }
    }
    return false;
  }

  _place(a) {
    const p = a.line.pts;
    const n = p.length / 2;
    let ni = a.vi + a.dir;
    if (ni < 0 || ni >= n) ni = a.vi - a.dir;
    const ax = p[a.vi * 2], az = p[a.vi * 2 + 1];
    const bx = p[ni * 2], bz = p[ni * 2 + 1];
    let tx = bx - ax, tz = bz - az;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len; tz /= len;
    if (ni === a.vi - a.dir && ni !== a.vi + a.dir) { tx = -tx; tz = -tz; }
    const f = Math.min(1, a.s / len);
    const lat = typeof a.lateral === 'function' ? a.lateral(a.line) : a.lateral;
    // rechts der Fahrtrichtung (Rechtsverkehr)
    const rx = -tz, rz = tx;
    const x = ax + (bx - ax) * f + rx * lat;
    const z = az + (bz - az) * f + rz * lat;
    a.mesh.position.set(x, a.y, z);
    a.mesh.rotation.y = Math.atan2(tx, tz);
  }

  spawnPoliceNear(x, z, opts = {}) {
    if (this.policeCars.length >= (opts.max || 5)) return;
    const sek = !!opts.sek;
    const car = makeVehicleGroup(sek ? 'van' : 'police', sek ? '#1f2937' : '#e9ecef');
    const bar = new THREE.Group();
    const blueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', emissive: '#2563eb', emissiveIntensity: 2.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', emissive: '#1e40af', emissiveIntensity: 0.3 });
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), blueMat);
    const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), redMat);
    const barY = car.userData.roofY + 0.21;
    l1.position.set(-0.3, barY, -0.5);
    l2.position.set(0.3, barY, -0.5);
    bar.add(l1, l2);
    car.add(bar);

    const ang = Math.random() * Math.PI * 2;
    const sx = x + Math.cos(ang) * 70, sz = z + Math.sin(ang) * 70;
    const road = this.tiles.nearestRoadPoint(sx, sz, 6);
    car.position.set(road ? road.x : sx, GROUND_Y, road ? road.z : sz);
    this.scene.add(car);
    this.policeCars.push({ mesh: car, mats: [blueMat, redMat], life: 22, hp: sek ? 260 : 140, maxHp: sek ? 260 : 140, sek, cd: 1.5 + Math.random() });
  }

  // Fahrzeug aus dem Verkehr nehmen (geklaut); taucht später woanders wieder auf
  takeVehicle(a) {
    a.frozen = false;
    a.line = null;
    a.mesh.visible = false;
    a.cooldown = 20;
  }

  findNearestPolice(px, pz, maxDist = 6) {
    let best = null;
    let bestD = maxDist;
    this.policeCars.forEach((c) => {
      const d = Math.hypot(c.mesh.position.x - px, c.mesh.position.z - pz);
      if (d < bestD) { bestD = d; best = c; }
    });
    return best;
  }

  removePolice(c) {
    c.life = 0;
  }

  findNearestVehicle(px, pz, maxDist = 8) {
    let best = null;
    let bestD = maxDist;
    this.vehicles.forEach((v) => {
      if (v.type === 'tram' || v.wrecked || v.burn > 0 || !v.line || !v.mesh.visible) return;
      const d = Math.hypot(v.mesh.position.x - px, v.mesh.position.z - pz);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    });
    return best;
  }

  update(dt, elapsedTime, playerPos, wantedStars, active = true) {
    this.group.visible = active;
    if (active && playerPos) {
      const px = playerPos.x, pz = playerPos.z;
      this._netTimer -= dt;
      // Nach einem Ortssprung wird die neue Umgebung wie beim Spielstart sofort belebt, sobald ihre Kachel da ist
      if (this._last && Math.hypot(px - this._last.x, pz - this._last.z) > JUMP) this._jumped = true;
      this._last = { x: px, z: pz };
      if (this._jumped && this.nets.car.lines.length && this.tiles.isLoadedAt(px, pz)) {
        this._jumped = false;
        this._netTimer = 1.0;
        this._rebuildNets(px, pz);
        this.agents.forEach((a) => {
          const d = a.line ? Math.hypot(a.mesh.position.x - px, a.mesh.position.z - pz) : Infinity;
          if (d > (a.type === 'ped' ? 140 : 450)) this._respawn(a, px, pz, true);
        });
      }
      const moved = Math.hypot(px - this._netCenter.x, pz - this._netCenter.z);
      if (this._netTimer <= 0 && (this.tiles.version !== this._netVersion || moved > 200)) {
        this._netTimer = 1.0;
        const first = this.nets.car.lines.length === 0;
        this._rebuildNets(px, pz);
        if (first) this.agents.forEach((a) => this._respawn(a, px, pz, true));
      }

      const road = this.road;
      this.agents.forEach((a) => {
        if (!a.line) {
          if (a.cooldown > 0) { a.cooldown -= dt; return; }
          if (a.shy >= road.crowd) return;
          if (Math.random() < 0.05) this._respawn(a, px, pz, false);
          return;
        }
        if (this._updateDamage(a, dt)) return;
        if (a.type === 'ped' && a.panic > 0) {
          a.panic -= dt;
          // Panik: rennen mit hochgerissenen Armen
          this.crowd.setAnim(a.ci, a.phase, a.panic > 0 ? 1.5 : (a.walkAmp || 1), a.panic > 0 ? 3 : 0);
          if (!a.frozen) this._advance(a, a.speed * (a.panic > 0 ? 3.2 : 1) * dt);
        } else if (a.type === 'ped') {
          if (!a.frozen) this._advance(a, a.speed * (road.umbrellas ? 1.15 : 1) * dt);
        } else {
          // Fahrzeuge rollen nach einem Treffer aus, auf glatter Straße weiter; wer geknackt wird, steht schon
          const want = a.frozen || (this.jams.length && a.net !== 'tram' && this._jammed(a)) ? 0 : a.speed * (a.net === 'tram' || a.net === 'sbahn' || a.net === 'ubahn' ? 1 : road.speed);
          if (a.v === undefined || (a.frozen && !(a.stun > 0))) a.v = want;
          a.v += Math.max(-9 * road.brake * road.brake * dt, Math.min(4 * road.brake * dt, want - a.v));
          if (a.v > 0.01) this._advance(a, a.v * dt);
        }
        this._place(a);
        const d = Math.hypot(a.mesh.position.x - px, a.mesh.position.z - pz);
        if (a.type === 'ped') {
          this.crowd.setUmbrella(a.ci, road.umbrellas && (a.shy * 7) % 1 < 0.45 && !(a.panic > 0));
          // Wer vor dem Wetter flüchtet, verschwindet außerhalb des Bilds
          if (a.shy >= road.crowd && d > 55) { a.line = null; a.mesh.visible = false; return; }
        }
        if (d > (a.type === 'ped' ? PED_KEEP_RADIUS : KEEP_RADIUS)) this._respawn(a, px, pz, false);
      });
    }

    // Instanzen schreiben
    if (active) {
      this.agents.forEach((a) => {
        const vis = !!a.line && a.mesh.visible;
        if (a.fleet) a.fleet.write(a.fi, a.mesh, vis);
        if (a.crowd) a.crowd.write(a.ci, a.mesh, vis, a.riderY);
        if (a.group) {
          a.group.visible = vis;
          a.group.position.copy(a.mesh.position);
          a.group.rotation.copy(a.mesh.rotation);
        }
      });
      Object.values(this.fleets).forEach((f) => f.commit());
      this.crowd.commit(elapsedTime);
      this.riders.commit(elapsedTime);
    }

    // Flugzeuge kreuzen den Himmel über dem Spieler
    this.planes.forEach((p) => {
      p.mesh.visible = active;
      p.shadow.visible = active;
      if (!active || !playerPos) return;
      const reset = () => {
        p.x = playerPos.x - 1400;
        p.z = playerPos.z - 500 + p.offset * 700 + Math.random() * 300;
      };
      if (!p.init) { reset(); p.x += p.offset * 900; p.init = true; }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (p.x - playerPos.x > 1500) reset();
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.lookAt(p.x + p.vx, p.y, p.z + p.vz);
      p.shadow.position.set(p.x - p.y * 0.5, 0.3, p.z - p.y * 0.35);
      p.shadow.rotation.z = -Math.atan2(p.vz, p.vx);
    });

    // Polizei-Streifen
    for (let i = this.policeCars.length - 1; i >= 0; i--) {
      const pol = this.policeCars[i];
      pol.life -= dt;
      const blue = Math.floor(elapsedTime * 8) % 2 === 0;
      pol.mats[0].emissiveIntensity = blue ? 3.0 : 0.2;
      pol.mats[1].emissiveIntensity = blue ? 0.2 : 3.0;

      if (playerPos && wantedStars >= 1) {
        const dx = playerPos.x - pol.mesh.position.x;
        const dz = playerPos.z - pol.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 2.5) {
          const base = (5.5 + wantedStars * 1.4) * (0.5 + 0.5 * this.road.speed) * (this.policeSpeedMult || 1) * (pol.sek ? 1.1 : 1);
          // Bei Verfolgungsjagden halten die Streifen fast mit (je nach Stufe)
          const spd = Math.max(base, (this.policeTargetSpeed || 0) * 0.82 * (this.policeSpeedMult || 1));
          pol.mesh.position.x += (dx / dist) * spd * dt;
          pol.mesh.position.z += (dz / dist) * spd * dt;
          pol.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }

      if (pol.life <= 0) {
        this.scene.remove(pol.mesh);
        this.policeCars.splice(i, 1);
      }
    }
  }
}
