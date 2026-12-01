// The castaway: position, facing, vital stats and the swing timer. Movement reads the input's
// intent; sprinting spends stamina.
import { PLAYER, SURVIVAL } from '../config.js';
import { moveBody } from '../systems/physics.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: PLAYER.radius,
    aim: 0,
    facing: 1,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    warmth: PLAYER.maxWarmth,
    stamina: PLAYER.maxStamina,
    swing: 0,
    hurt: 0,
    walk: 0,
    moving: false,
    alive: true,
    kills: 0,
  };
}

/** Moves the castaway one step. `move` is {x, y, moving}; returns true when it moved. */
export function stepPlayer(game, player, move, sprint, dt) {
  const canSprint = sprint && player.stamina > 4 && move.moving;
  const speed = PLAYER.speed * (canSprint ? PLAYER.sprint : 1) * (player.hunger <= 0 ? 0.75 : 1);
  if (canSprint) player.stamina = Math.max(0, player.stamina - SURVIVAL.staminaDrain * dt);
  else player.stamina = Math.min(PLAYER.maxStamina, player.stamina + SURVIVAL.staminaRegen * dt);
  player.moving = move.moving;
  if (move.moving) {
    moveBody(game, player, move.x * speed * dt, move.y * speed * dt);
    player.walk += dt * (canSprint ? 14 : 10);
  }
  if (Math.cos(player.aim) !== 0) player.facing = Math.cos(player.aim) >= 0 ? 1 : -1;
  player.swing = Math.max(0, player.swing - dt);
  player.hurt = Math.max(0, player.hurt - dt);
  return move.moving;
}

export function damagePlayer(player, amount) {
  if (!player.alive || player.hurt > 0.35) return false;
  player.health = Math.max(0, player.health - amount);
  player.hurt = 0.6;
  if (player.health <= 0) player.alive = false;
  return true;
}
