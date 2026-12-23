import * as THREE from 'three';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = [];
    this.buildLighting();
    this.buildGround();
    this.buildCastleRuins();
    this.buildForest();
    this.buildMountains();
    this.buildAshParticles();
  }

  buildLighting() {
    this.scene.background = new THREE.Color(0x1a1312);
    this.scene.fog = new THREE.FogExp2(0x1f1614, 0.0085);

    const hemi = new THREE.HemisphereLight(0xd9a066, 0x261d1c, 0.65);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffb473, 1.35);
    sun.position.set(45, 70, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 200;
    const d = 75;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);
  }

  buildGround() {
    const geo = new THREE.PlaneGeometry(320, 320, 48, 48);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2c2623,
      roughness: 0.95,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const ringGeo = new THREE.RingGeometry(24, 26, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x5c4c42,
      roughness: 0.9,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 0.03, -28);
    ring.receiveShadow = true;
    this.scene.add(ring);
  }

  buildCastleRuins() {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x514944,
      roughness: 0.88,
    });

    const pillarPositions = [
      [-18, -20], [18, -20],
      [-22, -32], [22, -32],
      [-14, -46], [14, -46],
    ];

    for (const [x, z] of pillarPositions) {
      const height = 6 + Math.random() * 8;
      const geo = new THREE.BoxGeometry(2.6, height, 2.6);
      const mesh = new THREE.Mesh(geo, stoneMat);
      mesh.position.set(x, height / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.obstacles.push({ x, z, radius: 1.8 });
    }

    const leftArch = new THREE.Mesh(new THREE.BoxGeometry(3, 12, 3), stoneMat);
    leftArch.position.set(-7, 6, -50);
    leftArch.castShadow = true;
    this.scene.add(leftArch);

    const rightArch = new THREE.Mesh(new THREE.BoxGeometry(3, 12, 3), stoneMat);
    rightArch.position.set(7, 6, -50);
    rightArch.castShadow = true;
    this.scene.add(rightArch);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.5, 2.5, 3.2), stoneMat);
    lintel.position.set(0, 12.2, -50);
    lintel.castShadow = true;
    this.scene.add(lintel);
  }

  buildForest() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2b1f18, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a3324, roughness: 0.9 });

    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 36 + Math.random() * 75;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist - 10;

      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 5.5, 6), trunkMat);
      trunk.position.y = 2.75;
      trunk.castShadow = true;

      const crown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7.5, 7), leafMat);
      crown.position.y = 7.2;
      crown.castShadow = true;

      tree.add(trunk, crown);
      tree.position.set(x, 0, z);
      this.scene.add(tree);
      this.obstacles.push({ x, z, radius: 0.9 });
    }
  }

  buildMountains() {
    const mtMat = new THREE.MeshStandardMaterial({ color: 0x241f1e, roughness: 1 });
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const dist = 115 + Math.random() * 25;
      const h = 28 + Math.random() * 38;
      const r = 18 + Math.random() * 14;
      const mt = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mtMat);
      mt.position.set(Math.cos(angle) * dist, h / 2 - 2, Math.sin(angle) * dist);
      this.scene.add(mt);
    }
  }

  buildAshParticles() {
    const count = 450;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = Math.random() * 35;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffaa66,
      size: 0.22,
      transparent: true,
      opacity: 0.65,
    });
    this.ash = new THREE.Points(geo, mat);
    this.scene.add(this.ash);
  }

  update(dt) {
    if (!this.ash) return;
    const pos = this.ash.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= dt * 0.9;
      pos[i] += Math.sin(performance.now() * 0.001 + i) * dt * 0.35;
      if (pos[i + 1] < 0) pos[i + 1] = 35;
    }
    this.ash.geometry.attributes.position.needsUpdate = true;
  }
}
