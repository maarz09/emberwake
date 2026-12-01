// Placing and keeping structures: campfires (warmth, light, cooking; they burn fuel and can be fed
// wood), palisade walls, thorn spikes and ember lanterns. Structures snap to the tile grid.
import { ITEMS, STRUCTURES, TILE } from '../config.js';
import { T_DEEP, T_SHALLOW, tileAt } from '../world/terrain.js';
import { addItem, countItem, heldItem, removeItem } from './inventory.js';
import { nearbyNodes } from './physics.js';

export function makeStructure(kind, x, y) {
  const def = STRUCTURES[kind];
  return { kind, x, y, hp: def.hp, maxHp: def.hp, solid: def.solid, warm: def.warm, light: def.light, fuel: def.fuel ?? 0, shake: 0, flicker: Math.random() * 10 };
}

/** The tile centre under a world point. */
export function snap(x, y) {
  return { x: (Math.floor(x / TILE) + 0.5) * TILE, y: (Math.floor(y / TILE) + 0.5) * TILE };
}

export function canPlace(game, x, y) {
  const t = tileAt(game.terrain, x, y);
  if (t === T_DEEP || t === T_SHALLOW) return false;
  if (Math.hypot(game.player.x - x, game.player.y - y) > 120) return false;
  if (game.structures.some((s) => s.hp > 0 && Math.abs(s.x - x) < TILE / 2 && Math.abs(s.y - y) < TILE / 2)) return false;
  if (nearbyNodes(game, x, y, 40).some((n) => n.alive && n.radius > 0 && Math.hypot(n.x - x, n.y + 6 - y) < n.radius + 14)) return false;
  return true;
}

/** Places the held structure at the aimed tile; returns a log message or null. */
export function placeHeld(game, worldX, worldY) {
  const slot = heldItem(game.inventory);
  if (!slot || !ITEMS[slot.id].place) return null;
  const spot = snap(worldX, worldY);
  if (!canPlace(game, spot.x, spot.y)) return 'Cannot build there';
  const kind = ITEMS[slot.id].place;
  if (kind === 'wall' && Math.hypot(game.player.x - spot.x, game.player.y - spot.y) < TILE * 0.8) return 'Step back to build';
  removeItem(game.inventory, slot.id, 1);
  game.structures.push(makeStructure(kind, spot.x, spot.y));
  return `Built ${ITEMS[slot.id].name}`;
}

/** Burns campfire fuel and clears wrecked structures. Returns log messages. */
export function updateStructures(game, dt) {
  const messages = [];
  for (const s of game.structures) {
    s.flicker += dt;
    s.shake = Math.max(0, s.shake - dt);
    if (s.kind === 'campfire' && s.fuel > 0) {
      s.fuel = Math.max(0, s.fuel - dt * (game.weather.kind === 'Rain' ? 1.5 : 1));
      if (s.fuel === 0) messages.push('A campfire burned out');
    }
  }
  const before = game.structures.length;
  game.structures = game.structures.filter((s) => s.hp > 0);
  if (game.structures.length < before) messages.push('A structure was destroyed');
  return messages;
}

/** Interacting with a nearby campfire: feed it wood, or cook raw meat on it. */
export function tendFire(game) {
  const p = game.player;
  const fire = game.structures.find((s) => s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 70);
  if (!fire) return null;
  if (countItem(game.inventory, 'meat') > 0 && fire.fuel > 0) {
    removeItem(game.inventory, 'meat', 1);
    addItem(game.inventory, 'cooked', 1);
    return 'Roasted Tusk Meat over the fire';
  }
  if (removeItem(game.inventory, 'wood', 1)) {
    fire.fuel = Math.min(240, fire.fuel + 40);
    return 'Fed the fire (+40s)';
  }
  return 'Need wood or raw meat';
}

/** Every light on the island this frame: fires, lanterns and the held torch. */
export function collectLights(game) {
  const lights = [];
  for (const s of game.structures) {
    if (!s.light) continue;
    if (s.kind === 'campfire' && s.fuel <= 0) continue;
    const flick = 1 + Math.sin(s.flicker * 9) * 0.03 + Math.sin(s.flicker * 23) * 0.02;
    const fuelScale = s.kind === 'campfire' ? 0.6 + 0.4 * Math.min(1, s.fuel / 60) : 1;
    lights.push({ x: s.x, y: s.y - 6, radius: s.light * flick * fuelScale, warm: true, scares: true, kind: s.kind });
  }
  const held = heldItem(game.inventory);
  if (held && ITEMS[held.id].light) {
    lights.push({ x: game.player.x, y: game.player.y - 10, radius: ITEMS[held.id].light * (1 + Math.sin(game.time * 11) * 0.03), warm: true, scares: true, kind: 'torch' });
  }
  return lights;
}
