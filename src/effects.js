import * as THREE from 'three';

export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.shockwaves = [];
    this.fireballs = [];
    this.slashArcs = [];
    this.shakeIntensity = 0;

    this.particleGeo = new THREE.SphereGeometry(0.14, 6, 6);
    this.fireGeo = new THREE.SphereGeometry(0.55, 10, 10);
  }

  addShake(amount) {
    this.shakeIntensity = Math.min(1.2, this.shakeIntensity + amount);
  }

  spawnExplosion(position, color = 0xff6a00, count = 20, speed = 8) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(position);
      const dir = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 1.4,
        (Math.random() - 0.5) * 2
      ).normalize();
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: dir.multiplyScalar(speed * (0.4 + Math.random() * 0.8)),
        life: 0.4 + Math.random() * 0.45,
        maxLife: 0.85,
      });
    }
  }

  spawnShockwave(position, maxRadius = 14, color = 0xff5500) {
    const geo = new THREE.RingGeometry(0.8, 1.4, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position.x, 0.12, position.z);
    this.scene.add(mesh);
    this.shockwaves.push({
      mesh,
      radius: 1,
      maxRadius,
      life: 0.55,
      maxLife: 0.55,
    });
  }

  spawnSlashTrail(position, rotationY, heavy = false) {
    const radius = heavy ? 3.2 : 2.3;
    const geo = new THREE.RingGeometry(radius - 0.45, radius, 20, 1, -Math.PI * 0.45, Math.PI * 0.9);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: heavy ? 0xffae33 : 0xeef5ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position.x, position.y + 1.25, position.z);
    mesh.rotation.y = rotationY + Math.PI / 2;
    this.scene.add(mesh);
    this.slashArcs.push({ mesh, life: 0.2, maxLife: 0.2 });
  }

  spawnFireball(origin, direction, speed = 22) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
    const mesh = new THREE.Mesh(this.fireGeo, mat);
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.fireballs.push({
      mesh,
      vel: direction.clone().normalize().multiplyScalar(speed),
      life: 3.2,
    });
  }

  update(dt, player, onFireHitPlayer) {
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.setScalar(0.5 + (p.life / p.maxLife));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const t = 1 - s.life / s.maxLife;
      const scale = 1 + t * s.maxRadius;
      s.mesh.scale.set(scale, 1, scale);
      s.mesh.material.opacity = Math.max(0, 1 - t);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      const a = this.slashArcs[i];
      a.life -= dt;
      a.mesh.material.opacity = Math.max(0, a.life / a.maxLife);
      a.mesh.scale.multiplyScalar(1 + dt * 1.2);
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        a.mesh.geometry.dispose();
        a.mesh.material.dispose();
        this.slashArcs.splice(i, 1);
      }
    }

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const f = this.fireballs[i];
      f.life -= dt;
      f.mesh.position.addScaledVector(f.vel, dt);

      const hitGround = f.mesh.position.y <= 0.4;
      const hitPlayer = f.mesh.position.distanceTo(player.group.position.clone().add(new THREE.Vector3(0, 1, 0))) < 1.5;

      if (hitPlayer) {
        onFireHitPlayer(18, f.mesh.position);
      }

      if (hitGround || hitPlayer || f.life <= 0) {
        this.spawnExplosion(f.mesh.position, 0xff4500, 14, 7);
        this.scene.remove(f.mesh);
        f.mesh.material.dispose();
        this.fireballs.splice(i, 1);
      }
    }
  }
}
