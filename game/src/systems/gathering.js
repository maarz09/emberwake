// Striking the island: a swing toward the mouse chops trees, breaks rocks, picks berries and reeds
// and digs ember roots; it lands on creatures first. Spent nodes regrow after a while.
import { ITEMS, NODES, PLAYER } from '../config.js';
import { hitCreature } from '../entities/creatures.js';
import { addItem, hasTool, heldDef } from './inventory.js';
import { nearbyNodes } from './physics.js';

/** The swing's reach and damage from the held item. */
function swingStats(game) {
  const def = heldDef(game.inventory);
  return { reach: def?.reach ?? PLAYER.reach, damage: def?.damage ?? 6 };
}

/**
 * Swings toward the aim. Returns {kind: 'creature'|'node'|'miss', x, y, gained, killed} for
 * the effects and log.
 */
export function swing(game) {
  const p = game.player;
  if (p.swing > 0 || !p.alive) return null;
  p.swing = PLAYER.swingTime;
  const { reach, damage } = swingStats(game);
  const hx = p.x + Math.cos(p.aim) * reach * 0.7;
  const hy = p.y + Math.sin(p.aim) * reach * 0.7;
  let target = null;
  let best = Infinity;
  for (const c of game.creatures) {
    if (!c.alive) continue;
    const d = Math.hypot(c.x - hx, c.y - hy);
    if (d < reach * 0.6 + c.radius && d < best) {
      best = d;
      target = c;
    }
  }
  if (target) {
    const killed = hitCreature(game, target, damage, p.x, p.y);
    const result = { kind: 'creature', x: target.x, y: target.y, killed, creature: target };
    if (killed) {
      p.kills += 1;
      const drop = target.kind === 'boar' ? 'meat' : 'ember';
      const n = target.kind === 'boar' ? 2 : 1;
      addItem(game.inventory, drop, n);
      result.gained = { id: drop, count: n };
    }
    return result;
  }
  let node = null;
  best = Infinity;
  for (const n of nearbyNodes(game, hx, hy, reach)) {
    if (!n.alive) continue;
    const d = Math.hypot(n.x - hx, n.y - hy);
    if (d < reach * 0.55 + 14 && d < best) {
      best = d;
      node = n;
    }
  }
  if (!node) return { kind: 'miss', x: hx, y: hy };
  const def = NODES[node.kind];
  node.shake = 0.25;
  const toolOk = !def.tool || hasTool(game.inventory, def.tool);
  // Bare hands work, slowly: the right tool hits twice as hard.
  node.hp -= def.tool ? (toolOk ? 2 : 1) : 1;
  if (node.hp > 0) return { kind: 'node', x: node.x, y: node.y, node };
  node.alive = false;
  node.regrowAt = game.time + def.regrow;
  const count = game.random.int(def.amount[0], def.amount[1]);
  addItem(game.inventory, def.drop, count);
  return { kind: 'node', x: node.x, y: node.y, node, gained: { id: def.drop, count }, name: ITEMS[def.drop].name };
}

export function regrowNodes(game) {
  for (const n of game.nodes) {
    if (!n.alive && game.time >= n.regrowAt) {
      const p = game.player;
      if (Math.hypot(p.x - n.x, p.y - n.y) > 500) {
        n.alive = true;
        n.hp = NODES[n.kind].hp;
      }
    }
  }
}
