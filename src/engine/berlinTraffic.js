import * as THREE from 'three';

export class BerlinTrafficSystem {
  constructor(scene, streetCurves, ringbahnCurve, u1Curve) {
    this.scene = scene;
    this.streetCurves = streetCurves; // [{ name, curve, width, bus, tram }]
    this.ringbahnCurve = ringbahnCurve;
    this.u1Curve = u1Curve;

    this.vehicles = [];    // cars, taxis, vans, bvg buses, trams, bikes, scooters
    this.trains = [];      // S-Bahn + U-Bahn
    this.planes = [];      // BER airliners + ground shadows
    this.pedestrians = []; // animated Berlin sidewalk pedestrians
    this.policeCars = [];  // active Polizei patrol / pursuit cars

    this._buildVehicles();
    this._buildTrains();
    this._buildPlanes();
    this._buildPedestrians();
  }

  _makeCarMesh(color, isTaxi = false, isVan = false) {
    const g = new THREE.Group();
    const len = isVan ? 1.85 : 1.45;
    const h = isVan ? 0.65 : 0.42;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, h, len),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
    );
    body.position.y = h / 2 + 0.14;
    body.castShadow = true;
    g.add(body);

    if (!isVan) {
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.3, 0.72),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.25 })
      );
      cabin.position.set(0, h + 0.25, -0.05);
      g.add(cabin);
    }

    if (isTaxi) {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.14, 0.18),
        new THREE.MeshBasicMaterial({ color: '#facc15' })
      );
      sign.position.set(0, h + 0.45, -0.05);
      g.add(sign);
    }

    // Headlights & taillights
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.12, 0.06),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    head.position.set(0, 0.32, len / 2 + 0.01);
    g.add(head);

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.12, 0.06),
      new THREE.MeshBasicMaterial({ color: '#ef4444' })
    );
    tail.position.set(0, 0.32, -len / 2 - 0.01);
    g.add(tail);

    return g;
  }

  _makeBVGBusMesh() {
    // Iconic Berlin BVG Yellow Double-Decker Bus!
    const g = new THREE.Group();
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#f4c430', roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.2 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 3.2), yellowMat);
    body.position.y = 0.8;
    body.castShadow = true;
    g.add(body);

    // Lower & Upper deck window strips
    const winLow = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.28, 2.7), glassMat);
    winLow.position.y = 0.62;
    g.add(winLow);

    const winHigh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.32, 2.85), glassMat);
    winHigh.position.y = 1.18;
    g.add(winHigh);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.15, 0.06),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    head.position.set(0, 0.35, 1.62);
    g.add(head);

    return g;
  }

  _makeTramMesh() {
    // Berlin BVG Yellow Straßenbahn (2 articulated cars)
    const g = new THREE.Group();
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.4 });
    const winMat = new THREE.MeshBasicMaterial({ color: '#93c5fd' });
    [-1.6, 1.6].forEach((oz) => {
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 2.9), yellowMat);
      car.position.set(0, 0.62, oz);
      car.castShadow = true;
      g.add(car);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.34, 2.4), winMat);
      win.position.set(0, 0.72, oz);
      g.add(win);
    });
    return g;
  }

  _makeBicycleMesh(riderColor) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.32, 0.78),
      new THREE.MeshStandardMaterial({ color: '#38bdf8' })
    );
    frame.position.y = 0.24;
    g.add(frame);

    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.42, 0.24),
      new THREE.MeshStandardMaterial({ color: riderColor })
    );
    torso.position.set(0, 0.62, -0.05);
    g.add(torso);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.22),
      new THREE.MeshStandardMaterial({ color: '#f1c27d' })
    );
    head.position.set(0, 0.94, 0.02);
    g.add(head);
    return g;
  }

  _makeEScooterMesh(brandColor, riderColor) {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.08, 0.62),
      new THREE.MeshStandardMaterial({ color: brandColor })
    );
    deck.position.y = 0.12;
    g.add(deck);

    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.62, 0.08),
      new THREE.MeshStandardMaterial({ color: brandColor })
    );
    stem.position.set(0, 0.42, 0.24);
    g.add(stem);

    if (riderColor) {
      const rider = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.68, 0.22),
        new THREE.MeshStandardMaterial({ color: riderColor })
      );
      rider.position.set(0, 0.54, -0.05);
      g.add(rider);
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        new THREE.MeshStandardMaterial({ color: '#e0ac69' })
      );
      head.position.set(0, 0.98, -0.05);
      g.add(head);
    }
    return g;
  }

  _buildVehicles() {
    const carColors = ['#ef4444', '#3b82f6', '#f8fafc', '#1e293b', '#10b981', '#f97316', '#94a3b8'];
    const riderColors = ['#ec4899', '#22c55e', '#f59e0b', '#6366f1', '#14b8a6', '#e11d48'];
    const scooterBrands = ['#2dd4bf', '#84cc16', '#38bdf8']; // Tier / Lime / Bolt vibe

    this.streetCurves.forEach((st, idx) => {
      // 3 Cars/Taxis/Vans per street
      for (let i = 0; i < 3; i++) {
        const isTaxi = (idx + i) % 4 === 0;
        const isVan = !isTaxi && (idx + i) % 5 === 0;
        const col = isTaxi ? '#e8d5a3' : carColors[(idx * 3 + i) % carColors.length];
        const mesh = this._makeCarMesh(col, isTaxi, isVan);
        this.scene.add(mesh);
        this.vehicles.push({
          type: isTaxi ? 'taxi' : 'car',
          mesh,
          curve: st.curve,
          t: (i * 0.33 + idx * 0.07) % 1,
          dir: i % 2 === 0 ? 1 : -1,
          laneOffset: (i % 2 === 0 ? 1 : -1) * (st.width * 0.24),
          speed: 0.018 + ((idx + i) % 4) * 0.004
        });
      }

      // BVG Double-Decker Bus on bus avenues
      if (st.bus && idx % 2 === 0) {
        const bus = this._makeBVGBusMesh();
        this.scene.add(bus);
        this.vehicles.push({
          type: 'bus',
          mesh: bus,
          curve: st.curve,
          t: (idx * 0.19) % 1,
          dir: idx % 4 === 0 ? 1 : -1,
          laneOffset: (idx % 4 === 0 ? 1 : -1) * (st.width * 0.26),
          speed: 0.012
        });
      }

      // BVG Straßenbahn (Tram) on East Berlin tram corridors
      if (st.tram) {
        const tram = this._makeTramMesh();
        this.scene.add(tram);
        this.vehicles.push({
          type: 'tram',
          mesh: tram,
          curve: st.curve,
          t: (idx * 0.23) % 1,
          dir: idx % 2 === 0 ? 1 : -1,
          laneOffset: 0,
          speed: 0.015
        });
      }

      // Berliner Radfahrer (Bikes) along bike lane
      if (st.width >= 2.8) {
        const bike = this._makeBicycleMesh(riderColors[idx % riderColors.length]);
        this.scene.add(bike);
        this.vehicles.push({
          type: 'bike',
          mesh: bike,
          curve: st.curve,
          t: (idx * 0.31) % 1,
          dir: idx % 2 === 0 ? 1 : -1,
          laneOffset: (idx % 2 === 0 ? 1 : -1) * (st.width * 0.44),
          speed: 0.0085
        });
      }

      // E-Scooters zipping along streets
      if (idx % 2 === 1) {
        const scooter = this._makeEScooterMesh(
          scooterBrands[idx % scooterBrands.length],
          riderColors[(idx + 2) % riderColors.length]
        );
        this.scene.add(scooter);
        this.vehicles.push({
          type: 'scooter',
          mesh: scooter,
          curve: st.curve,
          t: (idx * 0.41) % 1,
          dir: idx % 3 === 0 ? 1 : -1,
          laneOffset: (idx % 3 === 0 ? 1 : -1) * (st.width * 0.48),
          speed: 0.0105
        });
      }
    });
  }

  _buildTrains() {
    // 2 S-Bahn Ringbahn trains (S41 & S42)
    if (this.ringbahnCurve) {
      [0, 0.5].forEach((offset, idx) => {
        const train = new THREE.Group();
        const lowerMat = new THREE.MeshStandardMaterial({ color: '#c1121f' });
        const upperMat = new THREE.MeshStandardMaterial({ color: '#f4c430' });
        for (let c = 0; c < 4; c++) {
          const lower = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 1.9), lowerMat);
          lower.position.set(0, 0.18, c * 2.1);
          train.add(lower);
          const upper = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 1.9), upperMat);
          upper.position.set(0, 0.52, c * 2.1);
          train.add(upper);
        }
        this.scene.add(train);
        this.trains.push({ mesh: train, curve: this.ringbahnCurve, t: offset, dir: idx === 0 ? 1 : -1, y: 1.55, speed: 0.025, loop: true });
      });
    }

    // Yellow Berlin U1 Hochbahn Train (Warschauer Str. <-> Kottbusser Tor <-> Gleisdreieck)
    if (this.u1Curve) {
      const u1 = new THREE.Group();
      const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 });
      const winMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });
      for (let c = 0; c < 3; c++) {
        const car = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 1.9), yellowMat);
        car.position.set(0, 0.38, c * 2.05);
        u1.add(car);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.25, 1.55), winMat);
        win.position.set(0, 0.45, c * 2.05);
        u1.add(win);
      }
      this.scene.add(u1);
      this.trains.push({ mesh: u1, curve: this.u1Curve, t: 0.2, dir: 1, y: 2.35, speed: 0.045, loop: false });
    }
  }

  _buildPlanes() {
    // 2 BER Airliners flying over Berlin with ground shadows
    for (let i = 0; i < 2; i++) {
      const plane = new THREE.Group();
      const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
      const tailMat = new THREE.MeshStandardMaterial({ color: i === 0 ? '#1d4ed8' : '#ef4444' });

      const fuselage = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 4.6), whiteMat);
      plane.add(fuselage);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 1.1), whiteMat);
      wings.position.set(0, -0.05, 0.2);
      plane.add(wings);
      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.9), tailMat);
      tailFin.position.set(0, 0.65, -1.9);
      plane.add(tailFin);

      const navL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
      navL.position.set(-2.4, 0, 0.2);
      plane.add(navL);
      const navR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
      navR.position.set(2.4, 0, 0.2);
      plane.add(navR);

      // Soft dark shadow gliding across Berlin below
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 4.2),
        new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;

      this.scene.add(plane);
      this.scene.add(shadow);
      this.planes.push({
        mesh: plane,
        shadow,
        x: -110 + i * 95,
        z: -35 + i * 55,
        y: 26 + i * 5,
        vx: 10.5,
        vz: 3.4
      });
    }
  }

  _buildPedestrians() {
    const jacketColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#e2e8f0', '#1e293b', '#14b8a6'];
    const skinColors = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];

    // 96 animated Berlin pedestrians walking along real sidewalks!
    for (let i = 0; i < 96; i++) {
      const st = this.streetCurves[i % this.streetCurves.length];
      const ped = new THREE.Group();

      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.4, 0.2),
        new THREE.MeshStandardMaterial({ color: jacketColors[i % jacketColors.length] })
      );
      torso.position.y = 0.52;
      torso.castShadow = true;
      ped.add(torso);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        new THREE.MeshStandardMaterial({ color: skinColors[i % skinColors.length] })
      );
      head.position.y = 0.84;
      ped.add(head);

      const legMat = new THREE.MeshStandardMaterial({ color: '#1e293b' });
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.12), legMat);
      legL.position.set(-0.07, 0.18, 0);
      ped.add(legL);

      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.12), legMat);
      legR.position.set(0.07, 0.18, 0);
      ped.add(legR);

      this.scene.add(ped);
      const side = i % 2 === 0 ? 1 : -1;
      this.pedestrians.push({
        mesh: ped,
        legL,
        legR,
        curve: st.curve,
        t: (i * 0.137) % 1,
        dir: i % 3 === 0 ? -1 : 1,
        sidewalkOffset: side * (st.width * 0.58 + 0.35),
        speed: 0.0028 + (i % 5) * 0.0005,
        phase: i * 1.1
      });
    }
  }

  spawnPoliceNear(x, z) {
    if (this.policeCars.length >= 5) return;
    const car = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.44, 1.62),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.4 })
    );
    body.position.y = 0.34;
    body.castShadow = true;
    car.add(body);

    const hood = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.14, 1.64),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0' })
    );
    hood.position.y = 0.38;
    car.add(hood);

    const sirenMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.16, 0.24),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    sirenMesh.position.y = 0.64;
    car.add(sirenMesh);

    car.position.set(x + 8, 0.48, z + 8);
    this.scene.add(car);
    this.policeCars.push({ mesh: car, sirenMesh, life: 22 });
  }

  findNearestVehicle(px, pz, maxDist = 3.5) {
    let best = null;
    let bestD = maxDist;
    this.vehicles.forEach((v) => {
      if (v.type === 'tram') return;
      const d = Math.hypot(v.mesh.position.x - px, v.mesh.position.z - pz);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    });
    return best;
  }

  update(dt, elapsedTime, playerPos, wantedStars) {
    const up = new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3();
    const right = new THREE.Vector3();

    // Update road vehicles
    this.vehicles.forEach((v) => {
      v.t += v.dir * dt * v.speed;
      if (v.t > 1) { v.t = 1; v.dir = -1; v.laneOffset = -v.laneOffset; }
      else if (v.t < 0) { v.t = 0; v.dir = 1; v.laneOffset = -v.laneOffset; }

      const pos = v.curve.getPointAt(v.t);
      v.curve.getTangentAt(v.t, tangent).normalize();
      if (v.dir < 0) tangent.negate();
      right.crossVectors(tangent, up).normalize();

      v.mesh.position.set(
        pos.x + right.x * v.laneOffset,
        0.48,
        pos.z + right.z * v.laneOffset
      );
      v.mesh.lookAt(
        v.mesh.position.x + tangent.x,
        0.48,
        v.mesh.position.z + tangent.z
      );
    });

    // Update S-Bahn & U-Bahn trains
    this.trains.forEach((tr) => {
      tr.t += tr.dir * dt * tr.speed;
      if (tr.loop) {
        tr.t = (tr.t + 1) % 1;
      } else {
        if (tr.t > 0.98) { tr.t = 0.98; tr.dir = -1; }
        else if (tr.t < 0.02) { tr.t = 0.02; tr.dir = 1; }
      }
      const pos = tr.curve.getPointAt(tr.t);
      const nextT = tr.loop ? (tr.t + 0.01 * tr.dir + 1) % 1 : Math.max(0, Math.min(1, tr.t + 0.01 * tr.dir));
      const nextPos = tr.curve.getPointAt(nextT);
      tr.mesh.position.set(pos.x, tr.y, pos.z);
      tr.mesh.lookAt(nextPos.x, tr.y, nextPos.z);
    });

    // Update airplanes
    this.planes.forEach((p) => {
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (p.x > 125) { p.x = -125; p.z = -55 + Math.random() * 90; }
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.lookAt(p.x + p.vx, p.y, p.z + p.vz);
      p.shadow.position.set(p.x - 4, 0.56, p.z + 4);
      p.shadow.rotation.z = -Math.atan2(p.vz, p.vx);
    });

    // Update animated Berlin pedestrians
    this.pedestrians.forEach((p) => {
      p.t += p.dir * dt * p.speed;
      if (p.t > 1) { p.t = 1; p.dir = -1; }
      else if (p.t < 0) { p.t = 0; p.dir = 1; }

      const pos = p.curve.getPointAt(p.t);
      p.curve.getTangentAt(p.t, tangent).normalize();
      if (p.dir < 0) tangent.negate();
      right.crossVectors(tangent, up).normalize();

      p.mesh.position.set(
        pos.x + right.x * p.sidewalkOffset,
        0.48,
        pos.z + right.z * p.sidewalkOffset
      );
      p.mesh.lookAt(
        p.mesh.position.x + tangent.x,
        0.48,
        p.mesh.position.z + tangent.z
      );

      // Cute pixel walking leg swing
      const swing = Math.sin(elapsedTime * 8 + p.phase) * 0.45;
      p.legL.rotation.x = swing;
      p.legR.rotation.x = -swing;
    });

    // Update Polizei patrol / chase cars
    for (let i = this.policeCars.length - 1; i >= 0; i--) {
      const pol = this.policeCars[i];
      pol.life -= dt;
      const blue = Math.floor(elapsedTime * 10) % 2 === 0;
      pol.sirenMesh.material.color.set(blue ? '#00a8ff' : '#ef4444');

      if (playerPos && wantedStars >= 1) {
        const dx = playerPos.x - pol.mesh.position.x;
        const dz = playerPos.z - pol.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 3.5) {
          const spd = 4.2 + wantedStars * 1.1;
          pol.mesh.position.x += (dx / dist) * spd * dt;
          pol.mesh.position.z += (dz / dist) * spd * dt;
          pol.mesh.lookAt(playerPos.x, 0.48, playerPos.z);
        }
      }

      if (pol.life <= 0) {
        this.scene.remove(pol.mesh);
        this.policeCars.splice(i, 1);
      }
    }
  }
}
