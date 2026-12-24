import { t } from '../i18n/index.js';
import * as THREE from 'three';
import { Crowd, makeVehicleGroup } from './models.js';
import { VEHICLE_STATS } from '../data/streetCatalog.js';
import { sfx } from './sound.js';

const WRECK = new THREE.Color('#2a2624');

const TWO_WHEELS = new Set(['bike', 'scooter']);
// Wie viel ein Fahrzeug aushält, bevor es Feuer fängt und explodiert
export const PLAYER_VEH_HP = { bike: 45, scooter: 35, sports: 110, hatch: 110, sedan: 130, taxi: 130, suv: 160, van: 180, police: 170, bus: 320, tram: 400 };
const ENTER_T = 0.38;
const EXIT_T = 0.32;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
// Fahrverhalten je Fahrzeugtyp: Beschleunigung, Lenkrate (rad/s), Haftung (wie schnell die Fahrt der Richtung folgt)
const HANDLING = {
  default: { accel: 1, turn: 1.9, grip: 7 },
  sports: { accel: 1.35, turn: 2.1, grip: 8 },
  hatch: { accel: 1.05, turn: 2.1, grip: 7 },
  suv: { accel: 0.9, turn: 1.7, grip: 6 },
  van: { accel: 0.75, turn: 1.5, grip: 5.5 },
  police: { accel: 1.15, turn: 2.0, grip: 7.5 },
  bus: { accel: 0.5, turn: 1.1, grip: 5 },
  tram: { accel: 0.5, turn: 1.0, grip: 5 },
  bike: { accel: 0.9, turn: 2.8, grip: 11 },
  scooter: { accel: 1.1, turn: 2.6, grip: 10 }
};

// Spielfigur: zu Fuß oder in jedem Fahrzeug, das sie geklaut hat
export function freeSpot(free, x, z, reach = 8) {
  for (let r = 0.5; r <= reach; r += 0.5) {
    for (let k = 0; k < 16; k++) {
      const q = { x: x + Math.sin(k * Math.PI / 8) * r, z: z + Math.cos(k * Math.PI / 8) * r };
      if (free(q.x, q.z)) return q;
    }
  }
  return null;
}

export class StreetPlayer {
  constructor(scene, startX, startZ) {
    this.scene = scene;
    this.pos = new THREE.Vector3(startX, 0.28, startZ);
    this.heading = 0;
    this.inVehicle = null;      // null | 'car' | 'bike'
    this.vehicleType = null;    // sedan, sports, bus, bike …
    this.vehicleColor = null;
    this.vehicleMesh = null;
    this.parked = null;         // zuletzt abgestelltes Fahrzeug { mesh, type, color, x, z }
    this.footMult = 1;
    this.driveMult = 1;
    this.speed = 0;
    this.vehicleHp = 0;
    this.vehicleMaxHp = 0;
    this.bumped = 0;            // Aufprallgeschwindigkeit des letzten Frames (0 = kein Aufprall)
    this.fwdSpeed = 0;          // Fahrt in Fahrtrichtung (negativ = rückwärts)
    this.vel = { x: 0, z: 0 };  // tatsächliche Bewegung (kann beim Driften seitlich abweichen)
    this.steer = 0;
    this.drift = 0;
    this.road = { grip: 1, brake: 1, accel: 1 };   // Straßenzustand nach Wetter
    this.anim = null;           // laufende Ein-/Aussteige-Animation

    this.group = new THREE.Group();
    this._buildCharacter();
    this.group.position.copy(this.pos);
    this.scene.add(this.group);

    // Gelber Ring unter der Figur, damit man sie nie verliert
    const ringGeo = new THREE.RingGeometry(0.75, 1.0, 20);
    ringGeo.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }));
    this.ring.position.y = 0.04;
    this.group.add(this.ring);
  }

  _buildCharacter() {
    this.charModel = new THREE.Group();
    this.crowd = new Crowd(this.charModel, 1);
    this.crowd.scaleVar[0] = 1.03;
    this.setLook({ skin: '#d9a074', hair: '#141210', top: '#16181c', pants: '#22324a', shoes: '#f4f4f4', accent: '#16181c', build: 1 });
    this.crowd.setAnim(0, 0, 0, 0);
    this._proxy = new THREE.Object3D();
    this.crowd.write(0, this._proxy, true);
    this.crowd.commit(0);
    this.group.add(this.charModel);
  }

  setLook(look) {
    this.look = look;
    this.crowd.setLook(0, { ...look, hair: look.bald ? look.skin : look.hair });
    this.crowd.scaleVar[0] = 1.03 * (look.build || 1);
  }

  vehicleSpeed() {
    const st = VEHICLE_STATS[this.vehicleType];
    return (st ? st.speed : 15) * this.driveMult;
  }

  // hp: Zustand übernehmen (z. B. ein schon angeschossenes Auto aus dem Verkehr), sonst neu
  enterVehicle(type, color, hp = null) {
    sfx.door();
    this.dropVehicle();
    this.vehicleType = type;
    this.vehicleColor = color;
    this.inVehicle = TWO_WHEELS.has(type) ? 'bike' : 'car';
    const g = makeVehicleGroup(type, color);
    this.vehicleMesh = g;
    this.group.add(g);
    this.vehicleMaxHp = PLAYER_VEH_HP[type] || 130;
    this.vehicleHp = hp === null ? this.vehicleMaxHp : Math.max(1, Math.min(this.vehicleMaxHp, hp));
    this.vehicleBurn = 0;
    this.vehicleTough = 1;
    this.fwdSpeed = 0; this.vel.x = 0; this.vel.z = 0; this.steer = 0;
    this.tintVehicle();
    // Animation: Figur geht von der Fahrertür hinein, das Auto federt ein
    this.charModel.visible = true;
    this.anim = { kind: 'enter', t: 0, dur: ENTER_T, bike: this.inVehicle === 'bike' };
    return t('{vehicle}: los geht\'s!', { vehicle: VEHICLE_STATS[type]?.name || t('Fahrzeug') });
  }

  // Lack dunkelt mit dem Schaden nach
  tintVehicle() {
    const g = this.vehicleMesh;
    if (!g || !g.userData.paint) return;
    const f = 1 - Math.max(0, this.vehicleHp) / (this.vehicleMaxHp || 1);
    g.userData.paint.color.copy(g.userData.baseColor).lerp(WRECK, f * 0.55);
  }

  damageVehicle(dmg) {
    if (!this.inVehicle) return false;
    this.vehicleHp -= dmg / (this.vehicleTough || 1);
    this.tintVehicle();
    this.anim = this.anim || { kind: 'bump', t: 0, dur: 0.22 };
    return this.vehicleHp <= 0;
  }

  // Fahrzeug zerstört: Figur wird herausgeschleudert, ein Wrack bleibt stehen
  wreckVehicle() {
    const mesh = this.vehicleMesh;
    if (!mesh) return null;
    this.group.remove(mesh);
    mesh.position.copy(this.pos);
    mesh.position.y = 0;
    mesh.rotation.y = this.heading;
    if (mesh.userData.paint) mesh.userData.paint.color.copy(WRECK);
    this.scene.add(mesh);
    this.pos.x += Math.cos(this.heading) * 2.4;
    this.pos.z -= Math.sin(this.heading) * 2.4;
    this.group.position.copy(this.pos);
    this._clearVehicle();
    this.stolen = false;
    this.anim = { kind: 'tumble', t: 0, dur: 0.6 };
    return mesh;
  }

  // Aussteigen: das Fahrzeug bleibt auf der Straße stehen
  exitVehicle() {
    if (this.inVehicle) sfx.door();
    if (!this.vehicleMesh) return null;
    const type = this.vehicleType;
    if (this.parked) this.scene.remove(this.parked.mesh);
    const mesh = this.vehicleMesh;
    this.group.remove(mesh);
    mesh.position.copy(this.pos);
    mesh.position.y = 0;
    mesh.rotation.y = this.heading;
    this.scene.add(mesh);
    this.parked = { mesh, type, color: this.vehicleColor, x: this.pos.x, z: this.pos.z, hp: this.vehicleHp, maxHp: this.vehicleMaxHp, burn: this.vehicleBurn || 0, tough: this.vehicleTough };
    // neben das Fahrzeug treten
    const twoWheel = this.inVehicle === 'bike';
    this.pos.x += Math.cos(this.heading) * 1.8;
    this.pos.z -= Math.sin(this.heading) * 1.8;
    this.group.position.copy(this.pos);
    this._clearVehicle();
    this.anim = { kind: 'exit', t: 0, dur: EXIT_T, mesh, bike: twoWheel };
    return type;
  }

  enterParked() {
    const p = this.parked;
    if (!p) return false;
    this.scene.remove(p.mesh);
    this.parked = null;
    this.pos.set(p.x, 0.28, p.z);
    this.heading = p.mesh.rotation.y;
    this.group.rotation.y = this.heading;
    this.group.position.copy(this.pos);
    this.enterVehicle(p.type, p.color, p.hp);
    this.vehicleTough = p.tough || 1;
    this.vehicleBurn = p.burn || 0;
    return true;
  }

  // Fahrzeug ist weg (abgeliefert, beschlagnahmt)
  dropVehicle() {
    if (this.vehicleMesh) this.group.remove(this.vehicleMesh);
    this._clearVehicle();
  }

  clearParked() {
    if (this.parked) this.scene.remove(this.parked.mesh);
    this.parked = null;
  }

  _clearVehicle() {
    this.vehicleMesh = null;
    this.inVehicle = null;
    this.vehicleType = null;
    this.vehicleColor = null;
    this.vehicleHp = 0;
    this.vehicleMaxHp = 0;
    this.vehicleBurn = 0;
    this.fwdSpeed = 0; this.vel.x = 0; this.vel.z = 0; this.steer = 0;
    this.charModel.visible = true;
    this.charModel.rotation.z = 0;
  }

  // Treffer: Figur blitzt auf
  flash() { this.crowd.flash(0, 1); }

  _updateAnim(dt) {
    const a = this.anim;
    const cm = this.charModel;
    if (!a) return;
    a.t += dt;
    const f = Math.min(1, a.t / a.dur);
    if (a.kind === 'enter') {
      if (a.bike) {
        // aufs Rad springen
        cm.position.set(0.9 * (1 - easeOut(f)), Math.sin(f * Math.PI) * 0.5, 0);
        cm.scale.setScalar(1);
      } else {
        // von der Fahrertür (links) ins Auto, dabei kleiner werden
        cm.position.set(1.5 - easeOut(f) * 1.1, 0, 0.3);
        cm.scale.setScalar(Math.max(0.01, 1 - f * f));
        if (f >= 1) cm.visible = false;
      }
      if (this.vehicleMesh) this.vehicleMesh.scale.set(1, 1 - Math.sin(f * Math.PI) * 0.08, 1);
    } else if (a.kind === 'exit') {
      // aus der Tür heraustreten (Fahrzeug steht jetzt links von der Figur)
      if (a.bike) {
        cm.position.set(-0.9 * (1 - easeOut(f)), Math.sin(f * Math.PI) * 0.45, 0);
        cm.scale.setScalar(1);
      } else {
        cm.position.set(-1.1 * (1 - easeOut(f)), 0, 0);
        cm.scale.setScalar(Math.max(0.01, 0.35 + easeOut(f) * 0.65));
      }
      if (a.mesh) a.mesh.scale.set(1, 1 - Math.sin(f * Math.PI) * 0.07, 1);
    } else if (a.kind === 'bump') {
      if (this.vehicleMesh) {
        this.vehicleMesh.scale.set(1 + Math.sin(f * Math.PI) * 0.05, 1 - Math.sin(f * Math.PI) * 0.1, 1);
        this.vehicleMesh.rotation.z = Math.sin(f * Math.PI * 3) * 0.05 * (1 - f);
      }
    } else if (a.kind === 'tumble') {
      // nach einer Explosion: umgeworfen, kurz liegen, aufstehen
      const lie = f < 0.25 ? f / 0.25 : (f > 0.7 ? 1 - (f - 0.7) / 0.3 : 1);
      cm.rotation.x = -Math.PI / 2 * lie;
      cm.position.set(0, 0.25 * lie, 0);
    }
    if (f >= 1) {
      if (a.kind !== 'enter' || a.bike) { cm.position.set(0, 0, 0); cm.scale.setScalar(1); }
      cm.rotation.x = 0;
      if (a.kind === 'enter' && !a.bike) { cm.position.set(0, 0, 0); cm.scale.setScalar(1); cm.visible = false; }
      if (this.vehicleMesh) { this.vehicleMesh.scale.set(1, 1, 1); this.vehicleMesh.rotation.z = 0; }
      if (a.mesh) a.mesh.scale.set(1, 1, 1);
      this.anim = null;
    }
  }

  // Kompatibilität: Aussteigen
  toggleVehicle() {
    if (this.inVehicle) { this.exitVehicle(); return t('Ausgestiegen'); }
    return this.enterParked() ? t('Eingestiegen') : t('Kein Fahrzeug in der Nähe');
  }

  faceTowards(x, z) {
    if (this.inVehicle) return;
    this.heading = Math.atan2(x - this.pos.x, z - this.pos.z);
    this.group.rotation.y = this.heading;
  }

  teleport(x, z) {
    this.pos.set(x, 0.28, z);
    this.group.position.copy(this.pos);
  }

  // Stehend in eine Richtung drehen
  face(heading) {
    this.fwdSpeed = 0; this.vel.x = 0; this.vel.z = 0; this.steer = 0;
    this.heading = heading;
    this.group.rotation.y = heading;
  }

  // Nach einem Zusammenstoß zurückprallen
  bounce(f = 0.3) {
    this.fwdSpeed = -this.fwdSpeed * f;
    this.vel.x *= -f;
    this.vel.z *= -f;
  }

  update(dt, elapsedTime, keys, camYaw, canStandAt = null, bounds = null) {
    const pose = this.vehicleType === 'scooter' ? 2 : (this.vehicleType === 'bike' ? 1 : 0);
    const riderY = this.vehicleType === 'scooter' ? 0.15 : (this.vehicleType === 'bike' ? -0.06 : 0);
    const moving = this.inVehicle
      ? this._drive(dt, keys, canStandAt, bounds)
      : this._walk(dt, keys, camYaw, canStandAt, bounds);
    if (this.inVehicle) {
      this._animTime = elapsedTime;
      this.crowd.setAnim(0, 0, pose === 1 && this.speed > 0.5 ? 1 : 0, pose);
    } else if (moving) {
      this._animTime = elapsedTime * (this.sprinting ? 1.5 : 1);
      this.crowd.setAnim(0, 0, this.sprinting ? 1.25 : 0.9, 0);
    } else {
      this._animTime = elapsedTime;
      this.crowd.setAnim(0, 0, 0, pose);
    }
    this._updateAnim(dt);
    this.crowd.write(0, this._proxy, true, riderY);
    this.crowd.commit(this._animTime);
    this.ring.scale.setScalar(1 + Math.sin(elapsedTime * 4) * 0.06);
    return moving;
  }

  // Zu Fuß: Richtung relativ zur Kamera, sofortiges Drehen
  _walk(dt, keys, camYaw, canStandAt, bounds) {
    let moveForward = 0;
    let moveRight = 0;
    if (keys.has('up')) moveForward += 1;
    if (keys.has('down')) moveForward -= 1;
    if (keys.has('right')) moveRight += 1;
    if (keys.has('left')) moveRight -= 1;
    // Analog (Gamepad-Stick, Touch-Joystick): Richtung und Stärke
    let mag = 1;
    const an = keys.analog;
    if (!moveForward && !moveRight && an && (an.x || an.y)) {
      moveRight = an.x;
      moveForward = -an.y;
      mag = Math.min(1, Math.max(0.35, Math.hypot(an.x, an.y)));
    }
    if (!moveForward && !moveRight) { this.speed = 0; this.sprinting = false; return false; }
    const len = Math.hypot(moveForward, moveRight);
    const nf = moveForward / len;
    const nr = moveRight / len;
    const sin = Math.sin(camYaw);
    const cos = Math.cos(camYaw);
    const wx = (-sin * nf + cos * nr);
    const wz = (-cos * nf - sin * nr);
    const sprint = keys.has('sprint') ? 1.6 : 1.0;
    const speed = 4.4 * this.footMult * sprint * mag;
    this.speed = speed;
    let nx = this.pos.x + wx * speed * dt;
    let nz = this.pos.z + wz * speed * dt;
    if (bounds) {
      nx = Math.max(bounds.minX - 1500, Math.min(bounds.maxX + 1500, nx));
      nz = Math.max(bounds.minZ - 1500, Math.min(bounds.maxZ + 1500, nz));
    }
    if (canStandAt && !canStandAt(nx, nz)) {
      if (canStandAt(nx, this.pos.z)) nz = this.pos.z;
      else if (canStandAt(this.pos.x, nz)) nx = this.pos.x;
      else if (canStandAt(this.pos.x, this.pos.z)) { nx = this.pos.x; nz = this.pos.z; }
    }
    this.pos.x = nx;
    this.pos.z = nz;
    this.heading = Math.atan2(wx, wz);
    this.group.rotation.y = this.heading;
    this.group.position.copy(this.pos);
    this.sprinting = sprint > 1;
    return true;
  }

  // Fahren: Gas, Bremse/Rückwärts, Lenken relativ zum Fahrzeug, Trägheit, Handbremse zum Driften.
  // Wände bremsen und lassen das Fahrzeug entlangrutschen statt es festzuhalten.
  _drive(dt, keys, canStandAt, bounds) {
    const H = HANDLING[this.vehicleType] || HANDLING.default;
    const boost = keys.has('sprint') ? 1.2 : 1;
    const max = this.vehicleSpeed() * boost;
    const hb = keys.has('handbrake');
    let f = this.fwdSpeed;
    const road = this.road;
    const accel = max * 0.5 * H.accel * boost * road.accel;
    const brake = max * 1.6 * road.brake;
    const an = keys.analog || {};
    const gas = keys.has('up') ? 1 : an.gas || 0;
    const brk = keys.has('down') ? 1 : an.brake || 0;
    if (gas > 0.05 && gas >= brk) {
      f += (f < -0.5 ? brake : accel) * gas * dt;
    } else if (brk > 0.05) {
      f -= (f > 0.5 ? brake : accel * 0.6) * brk * dt;
      f = Math.max(f, -max * 0.35);
    } else {
      // Ausrollen
      const roll = Math.max(1.5, Math.abs(f) * 0.45) * dt;
      f = Math.abs(f) <= roll ? 0 : f - Math.sign(f) * roll;
    }
    if (hb) {
      const d = brake * 0.55 * dt;
      f = Math.abs(f) <= d ? 0 : f - Math.sign(f) * d;
    }
    f = Math.min(f, max);

    // Lenkung: weich einlenken, bei hohem Tempo weniger Ausschlag
    let steerIn = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    if (!steerIn && an.x) steerIn = Math.max(-1, Math.min(1, an.x));
    this.steer += (steerIn - this.steer) * Math.min(1, dt * (steerIn ? 7 : 10));
    const speedFrac = Math.min(1, Math.abs(f) / Math.max(1, this.vehicleSpeed()));
    const grip = Math.min(1, Math.abs(f) / 4);
    const rate = H.turn * (1 - 0.45 * speedFrac) * (hb ? 1.6 : 1);
    this.heading -= this.steer * rate * grip * Math.sign(f || 1) * dt;

    // Geschwindigkeit folgt der Fahrtrichtung, mit der Handbremse nur langsam (Driften)
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const g = Math.min(1, (hb ? 1.6 : H.grip) * road.grip * dt);
    this.vel.x += (fx * f - this.vel.x) * g;
    this.vel.z += (fz * f - this.vel.z) * g;
    this.drift = Math.abs(this.vel.x * fz - this.vel.z * fx); // Querrutschen in m/s

    // Steht der Wagen doch einmal in einer Wand, rückt er auf den nächsten freien Fleck
    if (canStandAt && !canStandAt(this.pos.x, this.pos.z)) {
      const q = freeSpot(canStandAt, this.pos.x, this.pos.z);
      if (q) { this.pos.x = q.x; this.pos.z = q.z; }
    }
    let nx = this.pos.x + this.vel.x * dt;
    let nz = this.pos.z + this.vel.z * dt;
    if (bounds) {
      nx = Math.max(bounds.minX - 1500, Math.min(bounds.maxX + 1500, nx));
      nz = Math.max(bounds.minZ - 1500, Math.min(bounds.maxZ + 1500, nz));
    }
    if (canStandAt && !canStandAt(nx, nz)) {
      const before = Math.hypot(this.vel.x, this.vel.z);
      if (canStandAt(nx, this.pos.z)) { nz = this.pos.z; this.vel.z *= -0.2; }
      else if (canStandAt(this.pos.x, nz)) { nx = this.pos.x; this.vel.x *= -0.2; }
      else { nx = this.pos.x; nz = this.pos.z; this.vel.x *= -0.3; this.vel.z *= -0.3; }
      const after = Math.hypot(this.vel.x, this.vel.z);
      // Aufprallstärke = verlorene Geschwindigkeit (Streifen ist harmlos, frontal knallt es)
      this.bumped = Math.max(this.bumped, before - after);
      f = (this.vel.x * fx + this.vel.z * fz);
    }
    this.fwdSpeed = f;
    this.pos.x = nx;
    this.pos.z = nz;
    this.speed = Math.abs(f);
    this.group.rotation.y = this.heading;
    this.group.position.copy(this.pos);
    // Fahrzeug neigt sich in die Kurve (Räder stärker)
    if (this.vehicleMesh && !this.anim) {
      const lean = this.steer * speedFrac * (this.inVehicle === 'bike' ? 0.35 : 0.05);
      this.vehicleMesh.rotation.z += (lean - this.vehicleMesh.rotation.z) * Math.min(1, dt * 8);
      this.charModel.rotation.z = this.inVehicle === 'bike' ? this.vehicleMesh.rotation.z : 0;
    }
    this.sprinting = false;
    return this.speed > 0.1;
  }
}
