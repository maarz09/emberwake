// The body's ledger: hunger falls always, warmth falls at night and in rain unless a fire is
// near, an empty belly or a frozen body bleeds health, and a fed, warm body slowly heals.
import { ITEMS, PLAYER, SURVIVAL } from '../config.js';
import { isNight } from '../world/dayNight.js';
import { weatherChill } from '../world/weather.js';
import { heldItem, removeItem } from './inventory.js';

/** Warmth radiating at (x, y) from fires and lanterns, 0..1. */
export function heatAt(game, x, y) {
  let heat = 0;
  for (const s of game.structures) {
    if (!s.warm || s.hp <= 0 || (s.kind === 'campfire' && s.fuel <= 0)) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < s.warm) heat = Math.max(heat, 1 - d / s.warm);
  }
  return heat;
}

export function updateSurvival(game, dt) {
  const p = game.player;
  if (!p.alive) return;
  p.hunger = Math.max(0, p.hunger - SURVIVAL.hungerPerSecond * dt * (game.input?.sprinting?.() ? 1.4 : 1));
  const heat = heatAt(game, p.x, p.y);
  const cold = (isNight(game.clock) ? SURVIVAL.coldPerSecondNight : 0) + weatherChill(game.weather);
  if (heat > 0) p.warmth = Math.min(PLAYER.maxWarmth, p.warmth + SURVIVAL.warmPerSecondFire * heat * dt);
  else p.warmth = Math.max(0, p.warmth - cold * dt + (cold === 0 ? 0.6 * dt : 0));
  p.warmth = Math.min(PLAYER.maxWarmth, p.warmth);
  let drain = 0;
  if (p.hunger <= 0) drain += SURVIVAL.starveDamage;
  if (p.warmth <= 0) drain += SURVIVAL.freezeDamage;
  if (drain > 0) {
    p.health = Math.max(0, p.health - drain * dt);
    if (p.health <= 0) p.alive = false;
  } else if (p.hunger > 45 && p.warmth > 35) {
    p.health = Math.min(PLAYER.maxHealth, p.health + SURVIVAL.regenWhenFed * dt);
  }
}

/** Eats the held food, or else the best food in the pack. Returns a log message or null. */
export function eat(game) {
  const p = game.player;
  const inv = game.inventory;
  const held = heldItem(inv);
  const order = held && ITEMS[held.id].food ? [held.id] : ['cooked', 'berry', 'meat'];
  for (const id of order) {
    if (removeItem(inv, id, 1)) {
      const def = ITEMS[id];
      p.hunger = Math.min(PLAYER.maxHunger, p.hunger + def.food);
      if (def.heal) p.health = Math.min(PLAYER.maxHealth, p.health + def.heal);
      return `Ate ${def.name} (+${def.food} hunger)`;
    }
  }
  return null;
}
