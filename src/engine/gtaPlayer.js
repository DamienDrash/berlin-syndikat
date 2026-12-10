import * as THREE from 'three';

// Playable GTA-style Pixel-Art Protagonist (walk/sprint on sidewalks & drive cars/scooters!)
export class GTAPlayer {
  constructor(scene, startX, startZ) {
    this.scene = scene;
    this.pos = new THREE.Vector3(startX, 0.48, startZ);
    this.heading = 0;
    this.inVehicle = null; // null | 'car' | 'scooter'
    this.vehicleMesh = null;

    this.group = new THREE.Group();
    this._buildCharacter();
    this.group.position.copy(this.pos);
    this.scene.add(this.group);

    // Subtle yellow GTA player ring underneath so you never lose your character
    const ringGeo = new THREE.RingGeometry(0.45, 0.62, 16);
    ringGeo.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })
    );
    this.ring.position.y = 0.04;
    this.group.add(this.ring);
  }

  _buildCharacter() {
    this.charModel = new THREE.Group();

    // Dark-jacket Berlin street protagonist (inspired by your pixel GTA reference!)
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: '#f43f5e' });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#166534' });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e0ac69' });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#1c1917' });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.24), jacketMat);
    torso.position.y = 0.56;
    torso.castShadow = true;
    this.charModel.add(torso);

    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.25), shirtMat);
    shirt.position.y = 0.56;
    this.charModel.add(shirt);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat);
    head.position.y = 0.94;
    head.castShadow = true;
    this.charModel.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), hairMat);
    hair.position.set(0, 1.07, -0.02);
    this.charModel.add(hair);

    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.16), pantsMat);
    this.legL.position.set(-0.09, 0.2, 0);
    this.charModel.add(this.legL);

    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.16), pantsMat);
    this.legR.position.set(0.09, 0.2, 0);
    this.charModel.add(this.legR);

    this.group.add(this.charModel);
  }

  _buildPlayerVehicle(mode) {
    if (this.vehicleMesh) {
      this.group.remove(this.vehicleMesh);
      this.vehicleMesh = null;
    }
    if (!mode) {
      this.charModel.visible = true;
      return;
    }

    const g = new THREE.Group();
    if (mode === 'car') {
      // Iconic orange/gold GTA sports coupe!
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.44, 1.72),
        new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 })
      );
      body.position.y = 0.32;
      body.castShadow = true;
      g.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.3, 0.85),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 })
      );
      roof.position.set(0, 0.65, -0.05);
      g.add(roof);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.14, 0.08),
        new THREE.MeshBasicMaterial({ color: '#fef08a' })
      );
      head.position.set(0, 0.34, 0.88);
      g.add(head);

      this.charModel.visible = false;
    } else if (mode === 'scooter') {
      // Mint Berlin E-Scooter
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.08, 0.78),
        new THREE.MeshStandardMaterial({ color: '#2dd4bf' })
      );
      deck.position.y = 0.12;
      g.add(deck);
      const stem = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.72, 0.09),
        new THREE.MeshStandardMaterial({ color: '#2dd4bf' })
      );
      stem.position.set(0, 0.46, 0.3);
      g.add(stem);
      this.charModel.visible = true;
    }
    this.vehicleMesh = g;
    this.group.add(g);
  }

  toggleVehicle(preferredType = 'car') {
    if (this.inVehicle) {
      this.inVehicle = null;
      this._buildPlayerVehicle(null);
      return 'Zu Fuß unterwegs';
    }
    this.inVehicle = preferredType === 'scooter' ? 'scooter' : 'car';
    this._buildPlayerVehicle(this.inVehicle);
    return this.inVehicle === 'scooter' ? 'Auf E-Scooter gestiegen!' : 'In Sportwagen eingestiegen!';
  }

  teleport(x, z) {
    this.pos.set(x, 0.48, z);
    this.group.position.copy(this.pos);
  }

  update(dt, elapsedTime, keys, camYaw) {
    let moveForward = 0;
    let moveRight = 0;
    if (keys.has('w') || keys.has('arrowup')) moveForward += 1;
    if (keys.has('s') || keys.has('arrowdown')) moveForward -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveRight += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveRight -= 1;

    const moving = moveForward !== 0 || moveRight !== 0;
    if (moving) {
      const len = Math.hypot(moveForward, moveRight);
      const nf = moveForward / len;
      const nr = moveRight / len;

      // Move relative to isometric camera yaw
      const sin = Math.sin(camYaw);
      const cos = Math.cos(camYaw);
      const wx = (-sin * nf + cos * nr);
      const wz = (-cos * nf - sin * nr);

      const sprint = keys.has('shift') ? 1.45 : 1.0;
      const baseSpeed = this.inVehicle === 'car' ? 14.5 : (this.inVehicle === 'scooter' ? 9.5 : 5.2);
      const speed = baseSpeed * sprint;

      this.pos.x = Math.max(-84, Math.min(96, this.pos.x + wx * speed * dt));
      this.pos.z = Math.max(-68, Math.min(72, this.pos.z + wz * speed * dt));

      this.heading = Math.atan2(wx, wz);
      this.group.rotation.y = this.heading;
      this.group.position.copy(this.pos);

      if (!this.inVehicle) {
        const swing = Math.sin(elapsedTime * 14 * sprint) * 0.65;
        this.legL.rotation.x = swing;
        this.legR.rotation.x = -swing;
      }
    } else {
      this.legL.rotation.x *= 0.8;
      this.legR.rotation.x *= 0.8;
    }

    this.ring.scale.setScalar(1 + Math.sin(elapsedTime * 4) * 0.06);
    return moving;
  }
}
