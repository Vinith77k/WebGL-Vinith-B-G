import * as THREE from 'three';

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 12);

    this.maxHp = 120;
    this.hp = this.maxHp;
    this.maxStamina = 100;
    this.stamina = this.maxStamina;

    this.speed = 9.5;
    this.sprintMultiplier = 1.45;
    this.rollTimer = 0;
    this.rollDir = new THREE.Vector3();
    this.invulnTimer = 0;

    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.heavyAttack = false;
    this.hasDealtHit = false;

    this.buildModel();
    this.scene.add(this.group);
  }

  buildModel() {
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x3b3d42,
      metalness: 0.78,
      roughness: 0.32,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xb89458,
      metalness: 0.8,
      roughness: 0.25,
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x5c1a1b,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.55), armorMat);
    torso.position.y = 1.5;
    torso.castShadow = true;
    this.group.add(torso);

    const pGeo = new THREE.SphereGeometry(0.32, 10, 10);
    const leftP = new THREE.Mesh(pGeo, trimMat);
    leftP.position.set(-0.62, 1.92, 0);
    const rightP = new THREE.Mesh(pGeo, trimMat);
    rightP.position.set(0.62, 1.92, 0);
    this.group.add(leftP, rightP);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.52, 8), armorMat);
    head.position.y = 2.38;
    head.castShadow = true;
    this.group.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffaa33 })
    );
    visor.position.set(0, 2.38, 0.22);
    this.group.add(visor);

    const legGeo = new THREE.BoxGeometry(0.32, 0.9, 0.32);
    this.leftLeg = new THREE.Mesh(legGeo, armorMat);
    this.leftLeg.position.set(-0.24, 0.45, 0);
    this.leftLeg.castShadow = true;
    this.rightLeg = new THREE.Mesh(legGeo, armorMat);
    this.rightLeg.position.set(0.24, 0.45, 0);
    this.rightLeg.castShadow = true;
    this.group.add(this.leftLeg, this.rightLeg);

    this.cape = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.55), cloakMat);
    this.cape.position.set(0, 1.25, -0.34);
    this.cape.rotation.x = 0.22;
    this.group.add(this.cape);

    this.swordPivot = new THREE.Group();
    this.swordPivot.position.set(0.62, 1.45, 0.15);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 2.1, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xd9e1e8, metalness: 0.9, roughness: 0.18 })
    );
    blade.position.y = 1.0;
    blade.castShadow = true;

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.14), trimMat);
    guard.position.y = 0.0;

    this.swordPivot.add(blade, guard);
    this.swordPivot.rotation.set(0.4, 0, -0.2);
    this.group.add(this.swordPivot);
  }

  triggerAttack(heavy, audio, effects) {
    if (this.attackCooldown > 0 || this.rollTimer > 0) return false;
    const cost = heavy ? 28 : 14;
    if (this.stamina < cost) return false;

    this.stamina -= cost;
    this.heavyAttack = heavy;
    this.attackTimer = heavy ? 0.46 : 0.28;
    this.attackCooldown = heavy ? 0.62 : 0.34;
    this.hasDealtHit = false;
    audio.slash();
    effects.spawnSlashTrail(this.group.position, this.group.rotation.y, heavy);
    return true;
  }

  triggerRoll(dir) {
    if (this.rollTimer > 0 || this.stamina < 22) return;
    this.stamina -= 22;
    this.rollTimer = 0.34;
    this.invulnTimer = 0.38;
    this.rollDir.copy(dir.lengthSq() > 0 ? dir.normalize() : new THREE.Vector3(0, 0, -1));
  }

  takeDamage(amount) {
    if (this.invulnTimer > 0 || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.45;
    return true;
  }

  update(dt, input, cameraYaw, obstacles) {
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      const swingProgress = 1 - this.attackTimer / (this.heavyAttack ? 0.46 : 0.28);
      this.swordPivot.rotation.x = Math.sin(swingProgress * Math.PI) * 1.9 + 0.35;
      this.swordPivot.rotation.z = -0.2 + Math.cos(swingProgress * Math.PI) * 0.65;
    } else {
      this.swordPivot.rotation.x = THREE.MathUtils.lerp(this.swordPivot.rotation.x, 0.4, dt * 10);
      this.swordPivot.rotation.z = THREE.MathUtils.lerp(this.swordPivot.rotation.z, -0.2, dt * 10);
    }

    const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const move = new THREE.Vector3();

    if (input.keys['KeyW']) move.add(forward);
    if (input.keys['KeyS']) move.sub(forward);
    if (input.keys['KeyA']) move.sub(right);
    if (input.keys['KeyD']) move.add(right);

    const moving = move.lengthSq() > 0;
    const sprinting = moving && input.keys['ShiftLeft'] && this.stamina > 2;

    if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      this.group.position.addScaledVector(this.rollDir, 18 * dt);
      this.group.rotation.x = Math.sin((this.rollTimer / 0.34) * Math.PI) * 0.45;
    } else {
      this.group.rotation.x = 0;
      if (moving) {
        move.normalize();
        const spd = this.speed * (sprinting ? this.sprintMultiplier : 1);
        this.group.position.addScaledVector(move, spd * dt);
        const targetYaw = Math.atan2(move.x, move.z);
        this.group.rotation.y = targetYaw;

        const walk = Math.sin(performance.now() * (sprinting ? 0.016 : 0.011)) * 0.55;
        this.leftLeg.rotation.x = walk;
        this.rightLeg.rotation.x = -walk;
        this.cape.rotation.x = 0.45 + (sprinting ? 0.35 : 0.1);
      } else {
        this.leftLeg.rotation.x *= 0.8;
        this.rightLeg.rotation.x *= 0.8;
        this.cape.rotation.x = THREE.MathUtils.lerp(this.cape.rotation.x, 0.18, dt * 6);
      }

      if (sprinting) {
        this.stamina = Math.max(0, this.stamina - 18 * dt);
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + 24 * dt);
      }
    }

    for (const obs of obstacles) {
      const dx = this.group.position.x - obs.x;
      const dz = this.group.position.z - obs.z;
      const dist = Math.hypot(dx, dz);
      const minDist = obs.radius + 0.65;
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) / dist;
        this.group.position.x += dx * push;
        this.group.position.z += dz * push;
      }
    }

    const r = Math.hypot(this.group.position.x, this.group.position.z);
    if (r > 95) {
      this.group.position.multiplyScalar(95 / r);
    }

    return move;
  }
}
