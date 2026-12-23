import * as THREE from 'three';
import { World } from './world.js';
import { Player } from './player.js';
import { Dragon } from './dragon.js';
import { EffectsManager } from './effects.js';
import { QuestManager } from './quests.js';
import { SoundEngine } from './audio.js';
import { resolvePlayerMelee } from './combat.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 450);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const audio = new SoundEngine();
const world = new World(scene);
const effects = new EffectsManager(scene);
const quests = new QuestManager();
const player = new Player(scene);

const bosses = [
  new Dragon(scene, {
    name: 'CINDERWYRM, ASH-BORN',
    hp: 260,
    scale: 1.0,
    color: 0x2f1e1d,
    glow: 0xff5a00,
    position: new THREE.Vector3(0, 0, -32),
  }),
  new Dragon(scene, {
    name: 'OBSIDIAN SOVEREIGN',
    hp: 380,
    scale: 1.25,
    color: 0x16141a,
    glow: 0xc823ff,
    position: new THREE.Vector3(0, 0, -78),
  }),
];
let currentBossIndex = 0;

const input = { keys: {} };
let cameraYaw = 0;
let cameraPitch = 0.28;
let started = false;

const hpEl = document.getElementById('player-hp');
const staminaEl = document.getElementById('player-stamina');
const bossHudEl = document.getElementById('boss-hud');
const bossNameEl = document.getElementById('boss-name');
const bossHpEl = document.getElementById('boss-hp');
const overlayEl = document.getElementById('overlay');

document.getElementById('start-btn').addEventListener('click', () => {
  audio.init();
  started = true;
  overlayEl.classList.add('hidden');
  document.body.requestPointerLock?.();
});

window.addEventListener('keydown', (e) => {
  input.keys[e.code] = true;
  if (!started) return;

  if (e.code === 'Space') {
    const dir = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    player.triggerRoll(dir);
  }
  if (e.code === 'KeyJ') player.triggerAttack(false, audio, effects);
  if (e.code === 'KeyK') player.triggerAttack(true, audio, effects);
});

window.addEventListener('keyup', (e) => {
  input.keys[e.code] = false;
});

window.addEventListener('mousemove', (e) => {
  if (!started || document.pointerLockElement !== document.body) return;
  cameraYaw -= e.movementX * 0.0028;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + e.movementY * 0.002, 0.08, 0.78);
});

window.addEventListener('mousedown', (e) => {
  if (!started) return;
  if (document.pointerLockElement !== document.body) {
    document.body.requestPointerLock?.();
  }
  if (e.button === 0) player.triggerAttack(false, audio, effects);
  if (e.button === 2) player.triggerAttack(true, audio, effects);
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  world.update(dt);
  quests.update(dt);

  if (started && player.hp > 0) {
    player.update(dt, input, cameraYaw, world.obstacles);

    const boss = bosses[currentBossIndex];
    if (boss) {
      if (player.group.position.z < -4) {
        quests.advanceTo(currentBossIndex === 0 ? 'cinderwyrm' : 'obsidian');
      }

      boss.update(dt, player, effects, audio, (dmg) => {
        if (player.takeDamage(dmg)) {
          audio.hit();
          effects.addShake(0.45);
        }
      });

      resolvePlayerMelee(player, boss, effects, audio);

      if (boss.active && boss.state !== 'DEAD') {
        bossHudEl.classList.add('visible');
        bossNameEl.textContent = boss.name;
        bossHpEl.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
      } else {
        bossHudEl.classList.remove('visible');
      }

      if (boss.state === 'DEAD' && !boss.victoryHandled) {
        boss.victoryHandled = true;
        audio.victory();
        effects.spawnExplosion(boss.group.position, boss.glowColor, 38, 11);
        if (currentBossIndex < bosses.length - 1) {
          currentBossIndex++;
          quests.advanceTo('obsidian', 'NEW FOE AWAKENS');
        } else {
          quests.advanceTo('complete', 'VICTORY – ASHENFALL');
        }
      }
    }

    effects.update(dt, player, (dmg) => {
      if (player.takeDamage(dmg)) {
        audio.hit();
        effects.addShake(0.3);
      }
    });

    if (player.hp <= 0) {
      quests.showBanner('YOU FELL', 6);
    }
  }

  hpEl.style.width = `${(player.hp / player.maxHp) * 100}%`;
  staminaEl.style.width = `${(player.stamina / player.maxStamina) * 100}%`;

  const dist = 10.5;
  const target = player.group.position.clone().add(new THREE.Vector3(0, 2.2, 0));
  const camOffset = new THREE.Vector3(
    Math.sin(cameraYaw) * Math.cos(cameraPitch) * dist,
    Math.sin(cameraPitch) * dist + 1.2,
    Math.cos(cameraYaw) * Math.cos(cameraPitch) * dist
  );

  const desiredPos = target.clone().add(camOffset);
  if (effects.shakeIntensity > 0) {
    desiredPos.x += (Math.random() - 0.5) * effects.shakeIntensity;
    desiredPos.y += (Math.random() - 0.5) * effects.shakeIntensity;
  }

  camera.position.lerp(desiredPos, 0.14);
  camera.lookAt(target);

  renderer.render(scene, camera);
}

animate();
