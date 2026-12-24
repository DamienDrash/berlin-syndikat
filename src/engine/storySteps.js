import * as THREE from 'three';
import { Walker } from './pathWalker.js';
import { makeVehicleGroup } from './models.js';
import { settings } from './settings.js';
import { sfx } from './sound.js';
import { t } from '../i18n/index.js';

// ---------------------------------------------------------------------------
// Schrittarten der Geschichten. Jede Art ist ein Objekt mit
//   enter(r, a, st)          Beginn; r = MissionRunner, a = laufender Auftrag, st = Schritt
//   update(r, a, st, dt)     jedes Bild (nur auf der Straße); ruft r._nextStep() oder r._fail(Grund)
//   hud(r, a, st)            { text, progress, dist } für den Auftragszettel
//   interact / hint          Aktionstaste (wahlweise)
// Beschreibung aller Felder: CONTRIBUTING.md
// ---------------------------------------------------------------------------

const near2 = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const netOf = (r, car) => r.world.traffic.nets[car ? 'car' : 'foot'];
const revOf = (r) => r.world.traffic.netRev || 0;
const arrivedOnFoot = (r, a, d = 4.2) => a.target && a.target.snapped && a.dist < d && !r.player.inVehicle;

// Platz auf dem Gehweg an einem Straßenpunkt: frei begehbar, auf keiner Fahrbahn und möglichst gut zu sehen
export function besideRoad(world, x, z, w = 6) {
  const segs = [];
  world.tiles.roadsNear(x, z, 40, (r) => r.c <= 6).forEach((r) => {
    const p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      if (Math.min(Math.hypot(p[i] - x, p[i + 1] - z), Math.hypot(p[i + 2] - x, p[i + 3] - z)) < 120) segs.push([p[i], p[i + 1], p[i + 2] - p[i], p[i + 3] - p[i + 1], r.w / 2]);
    }
  });
  const onRoad = (a, b) => segs.some(([sx, sz, dx, dz, h]) => {
    const u = Math.max(0, Math.min(1, ((a - sx) * dx + (b - sz) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(sx + dx * u - a, sz + dz * u - b) < h + 0.5;
  });
  const yaw = world.footYawAt(x, z) || 0;
  let best = null, low = Infinity;
  for (let d = w / 2 + 1.3; d < w / 2 + 14 && low > 0.6; d += 1.4) {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.2, nx = x + Math.sin(ang) * d, nz = z + Math.cos(ang) * d;
      if (!onRoad(nx, nz) && [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].every(([ox, oz]) => world._canStandAt(nx + ox, nz + oz))) {
        const cover = world.tiles.coverAt(nx, nz, yaw) + (d - w / 2) * 0.03 + (world.tiles.onWater && world.tiles.onWater(nx, nz) ? 3 : 0);   // lieber nicht im Wasser
        if (cover < low) { low = cover; best = { x: nx, z: nz }; }
      }
    }
  }
  return best || standNear(world, x, z);
}

// Am besten sichtbarer Punkt in der Nähe, an dem jemand stehen kann
export function standNear(world, x, z, dist = 3.4) {
  const yaw = world.footYawAt(x, z) || 0;
  let best = null, low = Infinity;
  for (let ring = 0; ring < 4 && low > 0.6; ring++) {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.6, d = dist + ring * 1.5;
      const nx = x + Math.sin(ang) * d, nz = z + Math.cos(ang) * d;
      if (![[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([ox, oz]) => world._canStandAt(nx + ox, nz + oz))) continue;
      const cover = world.tiles.coverAt(nx, nz, yaw);
      if (cover < low) { low = cover; best = { x: nx, z: nz }; }
    }
  }
  return best || { x, z };
}

// Gesprächspartner steht am Ziel, sobald die Umgebung geladen ist
function placeActor(r, a, st) {
  if (a.actor || !a.target || !a.target.snapped || !st.who) return;
  const s = besideRoad(r.world, a.target.x, a.target.z, a.target.w);
  a.actor = r.addActor(st.who, s.x, s.z);
  a.actor.heading = Math.atan2(a.target.x - s.x, a.target.z - s.z);
  Object.assign(a.target, s);
  r.marker.position.set(s.x, 0, s.z);
  a.dist = near2(s, r.player.pos);
}

function openTalk(r, a, st, lines) {
  a.talking = true;
  if (!r.cb.talk) { a.talking = false; r._nextStep(); return; }
  r.cb.talk({ lines, step: st, room: st.room }, () => {
    if (r.active !== a) return;
    a.talking = false;
    if (st.type === 'talk' || st.type === 'choice') r._nextStep();
  });
}

const talk = {
  enter(r, a, st) {
    if (st.at) r._setTarget(st.at);
    else a.wait = 0.35;
  },
  update(r, a, st, dt) {
    placeActor(r, a, st);
    if (a.talking) return;
    if (st.at) {
      if (a.actor && a.dist < 14) r.faceActor(a.actor, r.player.pos);
      a.blocked = a.dist < 9 && (r.cb.getWanted ? r.cb.getWanted() : 0) > 0.01;
      if (a.blocked || !arrivedOnFoot(r, a)) return;
    } else {
      a.wait -= dt;
      if (a.wait > 0) return;
    }
    openTalk(r, a, st, st.type === 'choice' ? r.cb.choiceLines(st) : st.lines);
  },
  hud: (r, a, st) => ({ text: a.blocked ? t('Erst die Verfolger abhängen') : a.target?.snapped && a.dist < 12 && r.player.inVehicle ? t('Steig aus und geh zu Fuß hin') : st.text, dist: st.at ? a.dist : null })
};

// Beschatten (tail) und Verfolgen (chase), zu Fuß oder im Wagen
const tail = {
  enter(r, a, st) {
    a.phase = 'hin';
    a.susp = 0; a.lost = 0; a.look = 0; a.lookIn = 7; a.close = 0;
    if (st.from) r._setTarget(st.from);
    else { a.target = { x: r.player.pos.x + 9, z: r.player.pos.z + 9, snapped: false }; }
  },
  update(r, a, st, dt) {
    const p = r.player.pos, car = Boolean(st.car);
    if (a.phase === 'hin') {
      if (!a.target.snapped || a.dist > (car ? 40 : 26) || !netOf(r, car).lines.length) return;
      const to = r.cb.place(st.to);
      a.walker = new Walker({ x: a.target.x, z: a.target.z, to, speed: st.speed || (st.type === 'chase' ? (car ? 15 : 5.5) : (car ? 9 : 3.4)), foot: !car });
      a.actor = r.addActor(st.who, a.target.x, a.target.z, car ? st.car : null);
      a.phase = 'folgt';
      a.target = null;
      if (st.type === 'chase') sfx.alert();
      return;
    }
    const w = a.walker, sight = r.sight || 1;
    const d = Math.hypot(w.px - p.x, w.pz - p.z);
    a.dist = d;
    const chase = st.type === 'chase';
    // Beim Beschatten bleibt die Person ab und zu stehen und sieht sich um
    if (!chase && !car) {
      a.lookIn -= dt;
      if (a.lookIn <= 0 && a.look <= 0) { a.look = 2.6; a.lookIn = 12 + Math.random() * 7; r.say(a.actor, '?'); }
    }
    if (a.look > 0) {
      a.look -= dt;
      if (a.look < 1.9) r.faceActor(a.actor, p);
      if (a.look < 1.7 && d < 24 * sight && (r.player.speed || 0) > 0.5) a.susp += dt * 0.5;
    } else {
      w.speed = (st.speed || w.speed);
      if (chase && !car) w.speed = (st.speed || 5.5) * (d < 5 ? 1.08 : 1);
      if (chase && car) w.speed = (st.speed || 15) * (d < 12 ? 1.12 : d > 60 ? 0.72 : 1);
      w.update(dt, netOf(r, car), revOf(r));
      r.moveActor(a.actor, w.px, w.pz, w.heading, w.speed);
    }
    const far = (chase ? (car ? 210 : 75) : (car ? 130 : 50)) * (chase ? 1 : 0.55 + 0.45 * sight);
    a.lost = d > far ? a.lost + dt : Math.max(0, a.lost - dt * 2);
    if (a.lost > 8) { r._fail(t('Aus den Augen verloren')); return; }
    if (chase) {
      const grab = car ? 9 : 2.3;
      a.close = d < grab ? a.close + dt : Math.max(0, a.close - dt * 0.4);
      if (a.close > (car ? 2.4 : 0.25) || w.arrived) { r.world.effects?.emit('dust', w.px, 0.6, w.pz, 5, 0.6); a.target = { x: w.px, z: w.pz, snapped: true }; r._nextStep(); }
      return;
    }
    const near = (car ? 13 : 6) * sight;
    if (d < near) a.susp += dt * 0.35;
    else if (!car && r.player.sprinting && d < 16 * sight) a.susp += dt * 0.25;
    else if (a.look <= 0) a.susp = Math.max(0, a.susp - dt * 0.05);
    if (a.susp >= 1) { r._fail(t('Du bist aufgefallen')); return; }
    if (w.arrived) { a.target = { x: w.px, z: w.pz, snapped: true }; r._nextStep(); }
  },
  hud(r, a, st) {
    if (a.phase === 'hin') return { text: st.text, dist: a.dist };
    if (a.lost > 0.5) return { text: t('Du verlierst den Anschluss!'), dist: a.dist, progress: 1 - a.lost / 8 };
    if (st.type === 'chase') return { text: st.car ? t('{text} – dranbleiben und auffahren', { text: st.text }) : st.text, dist: a.dist, progress: st.car ? Math.min(1, a.close / 2.4) : null };
    const why = a.look > 0 ? t('Stehen bleiben! Die Person sieht sich um.') : a.dist < 9 && !st.car ? t('Zu nah. Abstand halten.') : st.text;
    return { text: why, dist: a.dist, progress: Math.min(1, a.susp), label: t('Verdacht') };
  }
};

// Spuren suchen, wahlweise an Wachen vorbei (st.guards)
const search = {
  enter(r, a, st) {
    a.spots = null;
    a.susp = 0;
    if (st.at || st.dist) r._aim(st);
  },
  _setup(r, a, st) {
    const R = st.radius || 22, n = st.spots.length;
    a.spots = st.spots.map((s, i) => {
      let q = null;
      for (let k = 0; k < 40 && !q; k++) {
        const ang = ((i + (k % 8) * 0.12) / n) * Math.PI * 2 + 0.4, d = R * (0.45 + 0.55 * (((i * 7 + k * 3) % 10) / 10));
        const x = a.target.x + Math.sin(ang) * d, z = a.target.z + Math.cos(ang) * d;
        if (r.world._canStandAt(x, z) && r.world._canStandAt(x + 0.8, z) && r.world._canStandAt(x - 0.8, z)) q = { x, z };
      }
      return { ...(q || { x: a.target.x + i, z: a.target.z }), def: s, seen: false };
    });
    r.showClues(a.spots);
    a.guards = Array.from({ length: st.guards || 0 }, (_, i) => {
      const o = { i, ang: (i / st.guards) * Math.PI * 2, dir: i % 2 ? -1 : 1, wait: 0, actor: r.addActor(st.guardLook || 'waechter', a.target.x, a.target.z, null, true) };
      return o;
    });
  },
  update(r, a, st, dt) {
    const p = r.player.pos;
    if (!a.spots) {
      if (a.target.snapped && a.dist < (st.radius || 22) + 8 && !r.player.inVehicle) this._setup(r, a, st);
      return;
    }
    if (a.dist > (st.radius || 22) + 60) { r._fail(t('Du hast den Ort verlassen')); return; }
    const sight = r.sight || 1;
    let seen = false;
    a.guards.forEach((g) => {
      const R = (st.radius || 22) * 0.72;
      if (g.wait > 0) g.wait -= dt;
      else {
        g.ang += (g.dir * dt * 1.9) / R;
        if (Math.random() < dt * 0.12) g.wait = 1.5 + Math.random() * 2;
      }
      const wob = R * (0.82 + 0.18 * Math.sin(g.ang * 3 + g.i));
      let x = a.target.x + Math.sin(g.ang) * wob, z = a.target.z + Math.cos(g.ang) * wob;
      if (!r.world._canStandAt(x, z)) { x = a.target.x + Math.sin(g.ang) * R * 0.35; z = a.target.z + Math.cos(g.ang) * R * 0.35; }
      const ac = g.actor, mv = Math.min(1, dt * 3);
      const nx = ac.x + (x - ac.x) * mv, nz = ac.z + (z - ac.z) * mv;
      const moving = Math.hypot(x - ac.x, z - ac.z) > 0.3;
      r.moveActor(ac, nx, nz, moving && g.wait <= 0 ? Math.atan2(x - ac.x, z - ac.z) : ac.heading + Math.sin(r.time * 0.9 + g.i) * dt * 0.8, moving && g.wait <= 0 ? 1.9 : 0);
      // Blickfeld: 80 Grad, 11 Meter, bei Nebel kürzer
      const dx = p.x - ac.x, dz = p.z - ac.z, d = Math.hypot(dx, dz);
      let da = Math.atan2(dx, dz) - ac.heading;
      da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if ((d < 11 * sight && da < 0.7) || d < 1.6) { seen = true; a.susp += dt * (0.55 + 0.5 * (1 - d / 11)); }
    });
    if (!seen) a.susp = Math.max(0, a.susp - dt * 0.16);
    a.seen = seen;
    if (a.susp >= 1) r._fail(t('Entdeckt'));
  },
  _spot(r, a) {
    if (!a.spots || r.player.inVehicle) return null;
    return a.spots.find((s) => !s.seen && near2(s, r.player.pos) < 2.6) || null;
  },
  hint(r, a) {
    const s = this._spot(r, a);
    return s ? { action: 'interact', text: t('Untersuchen'), anchor: { x: s.x, y: 3.6, z: s.z } } : null;
  },
  interact(r, a, st) {
    const s = this._spot(r, a);
    if (!s || a.talking) return false;
    s.seen = true;
    r.showClues(a.spots);
    sfx.click();
    const done = () => {
      if (r.active !== a) return;
      if (a.spots.filter((x) => x.def.key).every((x) => x.seen)) r._nextStep();
    };
    if (!r.cb.talk || !s.def.lines) { done(); return true; }
    a.talking = true;
    r.cb.talk({ lines: s.def.lines, step: st }, () => { a.talking = false; done(); });
    return true;
  },
  hud(r, a, st) {
    if (!a.spots) return { text: st.text, dist: a.dist };
    const keys = a.spots.filter((s) => s.def.key), n = keys.filter((s) => s.seen).length;
    const close = a.spots.filter((s) => !s.seen).reduce((m, s) => Math.min(m, near2(s, r.player.pos)), Infinity);
    const text = a.guards.length && a.seen ? t('In Deckung! Die Wache sieht dich.') : t('{text} – {n} von {m}, nächste Spur {d} m', { text: st.text, n, m: keys.length, d: Math.round(close) });
    return { text, progress: a.guards.length ? Math.min(1, a.susp) : n / keys.length, label: a.guards.length ? t('Verdacht') : null };
  }
};

// Jemanden sicher ans Ziel bringen
const escort = {
  enter(r, a, st) {
    // Wartet die Person woanders, holt man sie erst dort ab
    const q = st.from && r.spotOf(st.from);
    if (q && near2(q, r.player.pos) > 30) { r._setTarget(st.from); a.phase = 'hin'; } else this._go(r, a, st);
  },
  _go(r, a, st) {
    a.phase = 'los';
    r.addVip(st.who, a.actor);
    if (a.actor) { r.removeActor(a.actor); a.actor = null; }
    r._spawnEscorts();
    r._setTarget(st.at);
    a.waves = (st.waves || []).slice();
    a.total = null;
    a.apart = 0;
  },
  update(r, a, st, dt) {
    if (a.phase === 'hin') {
      placeActor(r, a, st);
      if (a.actor && a.dist < 14) r.faceActor(a.actor, r.player.pos);
      if (a.actor && a.dist < (r.player.inVehicle ? 8 : 5)) { sfx.click(); this._go(r, a, st); }
      return;
    }
    const vip = r.escorts.find((e) => e.vip);
    if (!vip || vip.hp <= 0) { r._fail(t('{name} wurde verletzt', { name: r.cb.castName(st.who) })); return; }
    if (a.total === null && a.target.snapped) a.total = Math.max(1, a.dist);
    const fighting = r.enemies.some((e) => e.hp > 0);
    if (fighting) r._updateFight(dt);
    else r._updateEscortsFollow(dt);
    if (a.total && a.waves.length && a.dist < a.total * a.waves[0]) {
      a.waves.shift();
      r._spawnEnemies(st);
      sfx.alert();
    }
    if (a.target.snapped && a.dist < (r.player.inVehicle ? 8 : 5) && !fighting) r._nextStep();
  },
  hud(r, a, st) {
    if (a.phase === 'hin') return { text: t('Abholen: {name}', { name: r.cb.castName(st.who) }), dist: a.dist };
    const vip = r.escorts.find((e) => e.vip);
    const left = r.enemies.filter((e) => e.hp > 0).length;
    return { text: left ? t('Beschützen: {name}, noch {n} Gegner', { name: r.cb.castName(st.who), n: left }) : st.text, dist: a.dist, progress: vip ? Math.max(0, vip.hp / vip.maxHp) : 0, label: r.cb.castName(st.who) };
  }
};

// Einen Ort über Zeit halten. Gegner greifen den Ort an, wenn niemand sie aufhält.
const defend = {
  enter(r, a, st) { r._setTarget(st.at); a.phase = 'hin'; },
  update(r, a, st, dt) {
    if (a.phase === 'hin') {
      if (!arrivedOnFoot(r, a, 7)) return;
      a.phase = 'halten';
      a.time = st.secs || 75;
      a.wave = 0;
      a.spot = { x: a.target.x, z: a.target.z, hp: st.hp || 160, maxHp: st.hp || 160, place: true };
      const h = st.helpers;
      if (h) r.addHelpers(Math.min(h.max || 3, r.cb.flagValue(h.flag) || 0), h.looks || []);
      r._spawnEscorts();
      sfx.alert();
    }
    const waves = st.waves || 3, len = (st.secs || 75) / waves;
    a.time -= dt;
    const due = Math.min(waves, Math.floor(((st.secs || 75) - a.time) / len) + 1);
    const alive = r.enemies.some((e) => e.hp > 0);
    // nächste Welle nach der Uhr oder sobald die letzte geschlagen ist
    if (a.wave < waves && (a.wave < due || (!alive && a.wave > 0 && a.time > 0))) {
      if (a.wave >= due) a.time = (st.secs || 75) - a.wave * len;
      a.wave += 1;
      r._spawnEnemies(st, { keep: true, at: a.spot, r: 17 });
    }
    r._updateFight(dt, a.spot);
    if (a.spot.hp <= 0) { r._fail(t('Der Laden ist verwüstet')); return; }
    if (a.dist > 60) { r._fail(t('Du hast den Ort verlassen')); return; }
    if (a.wave >= waves && !r.enemies.some((e) => e.hp > 0)) r._nextStep();
  },
  hud(r, a, st) {
    if (a.phase === 'hin') return { text: st.text, dist: a.dist };
    const left = r.enemies.filter((e) => e.hp > 0).length;
    return { text: t('{text} – Welle {n} von {m}, noch {k}', { text: st.text, n: a.wave, m: st.waves || 3, k: left }), progress: Math.max(0, a.spot.hp / a.spot.maxHp), label: t('Zustand') };
  }
};

// Empfindliche Fracht ans Ziel fahren
export const toughFor = (dist) => Math.min(4, Math.max(1, dist / 2000));
const deliver = {
  enter(r, a, st) {
    r._aim(st, 'drive');
    // Auf weiten Wegen hält der Wagen samt Fracht mehr aus: gewertet wird die Fahrweise, nicht die Länge
    a.tough = toughFor(Math.hypot(a.target.x - r.player.pos.x, a.target.z - r.player.pos.z));
    if (st.ride) r.giveRide(st.ride);
    a.cargo = 100;
    a.hp = null;
  },
  update(r, a, st, dt) {
    const p = r.player;
    if (st.melt) a.cargo -= st.melt * dt;
    const right = p.inVehicle && (!st.ride || p.vehicleType === st.ride.type);
    a.inRide = right;
    if (right) {
      if (a.hp !== null && p.vehicleHp < a.hp) { a.cargo -= (a.hp - p.vehicleHp) * (st.fragile || 1); r.world.shake?.(0.2); }
      a.hp = p.vehicleHp;
    } else if (a.hp !== null && !p.parked) { r._fail(t('Die Fracht ist verloren')); return; }
    if (a.cargo <= 0) { r._fail(t('Die Fracht ist zerstört')); return; }
    if (right && a.target.snapped && a.dist < 9 && Math.abs(p.speed) < 6) {
      if (st.score) r.cb.setFlag(st.score, Math.round(a.cargo));
      if (st.consume) { p.dropVehicle(); p.stolen = false; }
      r._nextStep();
    }
  },
  hud: (r, a, st) => ({ text: a.inRide ? st.text : t('Steig in den Wagen: {text}', { text: st.text }), dist: a.dist, progress: Math.max(0, a.cargo / 100), label: st.cargo ? r.cb.tx(st.cargo) : t('Zustand') })
};

// Womit man antritt: auf dem gestellten Zweirad oder in irgendeinem Auto
const mountOf = (st) => (st.ride && ['bike', 'scooter'].includes(st.ride.type) ? 'bike' : 'car');

// Rennen über feste Punkte gegen Fahrer, die demselben Weg folgen
const race = {
  enter(r, a, st) {
    if (st.ride) r.giveRide(st.ride);
    a.points = st.points || r.circuit(st.legs, st.leg);
    r._setTarget(a.points[0]);
    a.phase = 'hin';
    a.cp = 1;
    a.count = 3.2;
  },
  update(r, a, st, dt) {
    const p = r.player;
    if (a.phase === 'hin') {
      if (!a.target.snapped || a.dist > 9 || p.inVehicle !== mountOf(st) || !netOf(r, true).lines.length) return;
      a.phase = 'start';
      a.rivals = st.rivals.map((o, i) => ({
        ...o, cp: 1, actor: r.addActor(o.who, a.target.x + 3 + i * 3, a.target.z + 3, o.car),
        w: new Walker({ x: a.target.x + 2 + i * 2, z: a.target.z + 2, to: r.spotOf(a.points[1]), speed: o.speed || 15, foot: false })
      }));
      r._setTarget(a.points[1]);
      return;
    }
    if (a.phase === 'start') {
      const before = Math.ceil(a.count);
      a.count -= dt;
      p.fwdSpeed = 0; p.vel.x = 0; p.vel.z = 0;
      if (Math.ceil(a.count) < before) sfx.click();
      if (a.count > 0) return;
      a.phase = 'los';
      sfx.levelUp();
    }
    if (!p.inVehicle) { a.out = (a.out || 0) + dt; if (a.out > 15) { r._fail(t('Aus dem Rennen')); return; } } else a.out = 0;
    const myLeft = this._left(r, a, a.cp, p.pos);
    let lost = false;
    a.place = 1;
    a.rivals.forEach((o) => {
      if (o.cp >= a.points.length) { a.place += 1; lost = true; return; }
      const left = this._left(r, a, o.cp, { x: o.w.x, z: o.w.z });
      if (left < myLeft) a.place += 1;
      // Wer weit vorn liegt, nimmt etwas Gas weg; wer zurückfällt, holt auf
      const gap = myLeft - left;
      o.w.speed = (o.speed || 15) * Math.max(0.72, Math.min(1.16, 1 - gap / 1100));
      o.w.update(dt, netOf(r, true), revOf(r));
      r.moveActor(o.actor, o.w.px, o.w.pz, o.w.heading, o.w.speed);
      if (o.w.arrived) {
        o.cp += 1;
        if (o.cp < a.points.length) { o.w.arrived = false; o.w.to = r.spotOf(a.points[o.cp]); o.w.path = null; }
      }
    });
    if (lost) {
      if (st.flag) { r.cb.setFlag(st.flag, 'verloren'); r._nextStep(); } else r._fail(t('Das Rennen ist verloren'));
      return;
    }
    if (a.target.snapped && a.dist < 16) {
      a.cp += 1;
      sfx.unlock();
      if (a.cp >= a.points.length) { if (st.flag) r.cb.setFlag(st.flag, 'gewonnen'); r._nextStep(); } else r._setTarget(a.points[a.cp]);
    }
  },
  _left(r, a, cp, pos) {
    let from = pos, sum = 0;
    for (let i = cp; i < a.points.length; i++) { const q = r.spotOf(a.points[i]); sum += near2(from, q); from = q; }
    return sum;
  },
  hud(r, a, st) {
    if (a.phase === 'hin') return { text: r.player.inVehicle === mountOf(st) ? st.text : mountOf(st) === 'bike' ? t('{text} (auf dem Rad)', { text: st.text }) : t('{text} (im Auto)', { text: st.text }), dist: a.dist };
    if (a.phase === 'start') return { text: a.count > 0.2 ? t('Start in {n} …', { n: Math.ceil(a.count) }) : t('Los!'), dist: null };
    return { text: t('Punkt {n} von {m} · Platz {p}', { n: a.cp, m: a.points.length - 1, p: a.place }), dist: a.dist, progress: (a.cp - 1) / (a.points.length - 1) };
  }
};

export const STEP_KINDS = { talk, choice: talk, tail, chase: tail, search, escort, defend, deliver, race };

// ---------------------------------------------------------------------------
// Bühne: Figuren, Wagen, Spuren und Blickfelder. Wird vom MissionRunner benutzt.
// ---------------------------------------------------------------------------
const MAX_CLUES = 8;

export class Stage {
  constructor(root) {
    this.root = root;
    this.cars = [];
    this.cones = [];
    const geo = new THREE.OctahedronGeometry(0.34);
    this.clueMat = new THREE.MeshBasicMaterial({ color: '#ffd166' });
    this.clues = Array.from({ length: MAX_CLUES }, () => {
      const m = new THREE.Mesh(geo, this.clueMat);
      m.visible = false;
      root.add(m);
      return m;
    });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.85, depthWrite: false }));
    this.ring.visible = false;
    root.add(this.ring);
    this.spots = null;
  }

  car(def) {
    const g = makeVehicleGroup(def.type, def.color);
    this.root.add(g);
    this.cars.push(g);
    return g;
  }

  cone() {
    const geo = new THREE.CircleGeometry(11, 14, Math.PI / 2 - 0.7, 1.4).rotateX(-Math.PI / 2).rotateY(Math.PI);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#e0523a', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
    this.root.add(m);
    this.cones.push(m);
    return m;
  }

  update(time, sight) {
    const calm = settings.values.reduceMotion;
    this.clues.forEach((m, i) => {
      const s = this.spots && this.spots[i];
      m.visible = Boolean(s && !s.seen);
      if (!m.visible) return;
      m.position.set(s.x, 1.5 + (calm ? 0 : Math.sin(time * 3 + i) * 0.18), s.z);
      m.rotation.y = calm ? 0 : time * 1.6;
    });
    this.cones.forEach((m) => m.scale.setScalar(sight));
  }

  clear() {
    this.cars.forEach((g) => { this.root.remove(g); g.userData.paint?.dispose(); });
    this.cones.forEach((m) => { this.root.remove(m); m.geometry.dispose(); m.material.dispose(); });
    this.cars = [];
    this.cones = [];
    this.spots = null;
    this.ring.visible = false;
    this.clues.forEach((m) => { m.visible = false; });
  }
}
