import * as THREE from 'three';

export function resolvePlayerMelee(player, dragon, effects, audio) {
  if (player.attackTimer <= 0 || player.hasDealtHit || !dragon || dragon.state === 'DEAD') return;

  const dist = player.group.position.distanceTo(dragon.group.position);
  const reach = 6.2 * dragon.scale;
  if (dist <= reach) {
    player.hasDealtHit = true;
    const dmg = player.heavyAttack ? 34 : 18;
    dragon.takeDamage(dmg);
    audio.hit();
    effects.addShake(player.heavyAttack ? 0.38 : 0.2);

    const hitPos = dragon.group.position.clone().lerp(player.group.position, 0.45);
    hitPos.y += 1.6;
    effects.spawnExplosion(hitPos, player.heavyAttack ? 0xffaa00 : 0xffffff, 14, 7);
  }
}
