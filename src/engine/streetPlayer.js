import * as THREE from 'three';
import { Crowd, makeVehicleGroup } from './models.js';
import { VEHICLE_STATS } from '../data/streetCatalog.js';

const TWO_WHEELS = new Set(['bike', 'scooter']);

// Spielfigur: zu Fuß oder in jedem Fahrzeug, das sie geklaut hat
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
    this.crowd.setLook(0, { ...look, hair: look.bald ? look.skin : look.hair });
    this.crowd.scaleVar[0] = 1.03 * (look.build || 1);
  }

  vehicleSpeed() {
    const st = VEHICLE_STATS[this.vehicleType];
    return (st ? st.speed : 15) * this.driveMult;
  }

  enterVehicle(type, color) {
    this.dropVehicle();
    this.vehicleType = type;
    this.vehicleColor = color;
    this.inVehicle = TWO_WHEELS.has(type) ? 'bike' : 'car';
    const g = makeVehicleGroup(type, color);
    this.vehicleMesh = g;
    this.group.add(g);
    this.charModel.visible = this.inVehicle === 'bike';
    return `${VEHICLE_STATS[type]?.name || 'Fahrzeug'}: los geht's!`;
  }

  // Aussteigen: das Fahrzeug bleibt auf der Straße stehen
  exitVehicle() {
    if (!this.vehicleMesh) return null;
    const type = this.vehicleType;
    if (this.parked) this.scene.remove(this.parked.mesh);
    const mesh = this.vehicleMesh;
    this.group.remove(mesh);
    mesh.position.copy(this.pos);
    mesh.position.y = 0;
    mesh.rotation.y = this.heading;
    this.scene.add(mesh);
    this.parked = { mesh, type, color: this.vehicleColor, x: this.pos.x, z: this.pos.z };
    // neben das Fahrzeug treten
    this.pos.x += Math.cos(this.heading) * 1.8;
    this.pos.z -= Math.sin(this.heading) * 1.8;
    this.group.position.copy(this.pos);
    this._clearVehicle();
    return type;
  }

  enterParked() {
    const p = this.parked;
    if (!p) return false;
    this.scene.remove(p.mesh);
    this.parked = null;
    this.pos.set(p.x, 0.28, p.z);
    this.heading = p.mesh.rotation.y;
    this.enterVehicle(p.type, p.color);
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
    this.charModel.visible = true;
  }

  // Kompatibilität: Aussteigen
  toggleVehicle() {
    if (this.inVehicle) { this.exitVehicle(); return 'Ausgestiegen'; }
    return this.enterParked() ? 'Eingestiegen' : 'Kein Fahrzeug in der Nähe';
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

  update(dt, elapsedTime, keys, camYaw, canStandAt = null, bounds = null) {
    let moveForward = 0;
    let moveRight = 0;
    if (keys.has('w') || keys.has('arrowup')) moveForward += 1;
    if (keys.has('s') || keys.has('arrowdown')) moveForward -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveRight += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveRight -= 1;
    const pose = this.vehicleType === 'scooter' ? 2 : (this.vehicleType === 'bike' ? 1 : 0);
    const riderY = this.vehicleType === 'scooter' ? 0.15 : 0;

    const moving = moveForward !== 0 || moveRight !== 0;
    if (moving) {
      const len = Math.hypot(moveForward, moveRight);
      const nf = moveForward / len;
      const nr = moveRight / len;
      const sin = Math.sin(camYaw);
      const cos = Math.cos(camYaw);
      const wx = (-sin * nf + cos * nr);
      const wz = (-cos * nf - sin * nr);

      const sprint = keys.has('shift') ? (this.inVehicle ? 1.3 : 1.6) : 1.0;
      const speed = (this.inVehicle ? this.vehicleSpeed() : 4.4 * this.footMult) * sprint;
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
      this.sprinting = sprint > 1 && !this.inVehicle;
      this._animTime = elapsedTime * (this.sprinting ? 1.5 : 1);
      this.crowd.setAnim(0, 0, this.inVehicle ? (pose === 1 ? 1 : 0) : (this.sprinting ? 1.25 : 0.9), pose);
    } else {
      this.speed = 0;
      this.sprinting = false;
      this._animTime = elapsedTime;
      this.crowd.setAnim(0, 0, 0, pose);
    }
    this.crowd.write(0, this._proxy, true, riderY);
    this.crowd.commit(this._animTime);

    this.ring.scale.setScalar(1 + Math.sin(elapsedTime * 4) * 0.06);
    return moving;
  }
}
