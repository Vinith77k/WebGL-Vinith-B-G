import * as THREE from 'three';

export class Dragon {
  constructor(scene, config) {
    this.scene = scene;
    this.name = config.name;
    this.maxHp = config.hp;
    this.hp = config.hp;
    this.scale = config.scale || 1;
    this.bodyColor = config.color || 0x2a1f1e;
    this.glowColor = config.glow || 0xff5a00;

    this.group = new THREE.Group();
    this.group.position.copy(config.position);
    this.group.scale.setScalar(this.scale);

    this.state = 'IDLE';
    this.stateTimer = 0;
    this.attackCooldown = 2.0;
    this.hitFlash = 0;
    this.active = false;

    this.buildModel();
    this.scene.add(this.group);
  }

  buildModel() {
    this.skinMat = new THREE.MeshStandardMaterial({
      color: this.bodyColor,
      roughness: 0.7,
      metalness: 0.25,
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: this.glowColor });

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 5.2), this.skinMat);
    body.position.y = 2.4;
    body.castShadow = true;
    this.group.add(body);

    const core = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 2.6), glowMat);
    core.position.set(0, 1.5, 0.8);
    this.group.add(core);

    const neck = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 2.8), this.skinMat);
    neck.position.set(0, 3.6, 3.2);
    neck.rotation.x = -0.35;
    neck.castShadow = true;
    this.group.add(neck);

    this.head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 2.3), this.skinMat);
    this.head.position.set(0, 4.3, 4.9);
    this.head.castShadow = true;
    this.group.add(this.head);

    const eyeGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const lEye = new THREE.Mesh(eyeGeo, glowMat);
    lEye.position.set(-0.55, 4.55, 5.85);
    const rEye = new THREE.Mesh(eyeGeo, glowMat);
    rEye.position.set(0.55, 4.55, 5.85);
    this.group.add(lEye, rEye);

    this.leftWing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 3.2), this.skinMat);
    this.leftWing.position.set(-4.6, 3.5, 0.4);
    this.leftWing.castShadow = true;

    this.rightWing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 3.2), this.skinMat);
    this.rightWing.position.set(4.6, 3.5, 0.4);
    this.rightWing.castShadow = true;
    this.group.add(this.leftWing, this.rightWing);

    this.tail = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 5.6), this.skinMat);
    this.tail.position.set(0, 2.2, -4.8);
    this.tail.castShadow = true;
    this.group.add(this.tail);
  }

  takeDamage(amount) {
    if (this.state === 'DEAD') return;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.14;
    if (this.hp <= 0) {
      this.state = 'DEAD';
      this.stateTimer = 0;
    }
  }

  getMouthWorldPos() {
    const pos = new THREE.Vector3(0, 4.2, 6.2);
    return this.group.localToWorld(pos);
  }

  update(dt, player, effects, audio, onSlamHitPlayer) {
    if (this.state === 'DEAD') {
      this.group.position.y = Math.max(-2.2, this.group.position.y - dt * 1.4);
      this.group.rotation.z = THREE.MathUtils.lerp(this.group.rotation.z, 0.5, dt * 1.5);
      return;
    }

    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.skinMat.emissive.setHex(0x882200);
    } else {
      this.skinMat.emissive.setHex(0x000000);
    }

    const toPlayer = new THREE.Vector3().subVectors(player.group.position, this.group.position);
    const flatDist = Math.hypot(toPlayer.x, toPlayer.z);
    const targetYaw = Math.atan2(toPlayer.x, toPlayer.z);

    if (!this.active) {
      if (flatDist < 42) {
        this.active = true;
        this.state = 'CHASE';
        audio.roar();
      }
      return;
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.stateTimer += dt;

    const flapSpeed = this.state === 'FLY' ? 7.5 : 3.2;
    const flap = Math.sin(performance.now() * 0.001 * flapSpeed) * (this.state === 'FLY' ? 0.55 : 0.18);
    this.leftWing.rotation.z = flap;
    this.rightWing.rotation.z = -flap;
    this.tail.rotation.y = Math.sin(performance.now() * 0.003) * 0.25;

    this.group.rotation.y = targetYaw;

    if (this.state === 'CHASE') {
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 0, dt * 4);
      if (flatDist > 7.5) {
        const dir = toPlayer.setY(0).normalize();
        this.group.position.addScaledVector(dir, 6.2 * dt);
      }

      if (this.attackCooldown <= 0) {
        const roll = Math.random();
        if (flatDist < 11 && roll < 0.55) {
          this.state = 'SLAM';
          this.stateTimer = 0;
        } else if (roll < 0.78) {
          this.state = 'FIRE_BREATH';
          this.stateTimer = 0;
          audio.fireBreath();
        } else {
          this.state = 'FLY';
          this.stateTimer = 0;
          audio.roar();
        }
      }
    } else if (this.state === 'FIRE_BREATH') {
      if (this.stateTimer > 0.25 && Math.floor(this.stateTimer * 8) !== Math.floor((this.stateTimer - dt) * 8)) {
        const origin = this.getMouthWorldPos();
        const dir = new THREE.Vector3().subVectors(
          player.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)),
          origin
        );
        effects.spawnFireball(origin, dir, 24);
      }
      if (this.stateTimer > 1.45) {
        this.state = 'CHASE';
        this.attackCooldown = 2.4;
      }
    } else if (this.state === 'SLAM') {
      if (this.stateTimer < 0.55) {
        this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 5.5, dt * 5);
      } else {
        this.group.position.y = 0;
        effects.spawnShockwave(this.group.position, 14 * this.scale, this.glowColor);
        effects.spawnExplosion(this.group.position, this.glowColor, 26, 9);
        effects.addShake(0.65);
        audio.groundSlam();
        if (flatDist < 12 * this.scale) {
          onSlamHitPlayer(22);
        }
        this.state = 'CHASE';
        this.attackCooldown = 2.8;
      }
    } else if (this.state === 'FLY') {
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 11.5, dt * 2.5);
      if (this.stateTimer > 0.9 && this.stateTimer < 2.2) {
        if (Math.floor(this.stateTimer * 3) !== Math.floor((this.stateTimer - dt) * 3)) {
          const origin = this.getMouthWorldPos();
          const dir = new THREE.Vector3().subVectors(player.group.position, origin);
          effects.spawnFireball(origin, dir, 26);
          audio.fireBreath();
        }
      }
      if (this.stateTimer > 3.0) {
        this.state = 'CHASE';
        this.attackCooldown = 2.0;
      }
    }
  }
}
