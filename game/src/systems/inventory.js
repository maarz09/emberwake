// The castaway's pack: 8 hotbar slots and 16 bag slots of stacks. Items stack up to their
// limit; tools and structures stack per their definition (tools never stack).
import { BAG_SIZE, HOTBAR_SIZE, ITEMS } from '../config.js';

export function createInventory() {
  return { slots: new Array(HOTBAR_SIZE + BAG_SIZE).fill(null), selected: 0 };
}

function stackLimit(id) {
  const def = ITEMS[id];
  if (def.tool || def.damage || def.light) return 1;
  return def.stack ?? 10;
}

/** Adds `count` of `id`; returns how many did not fit. */
export function addItem(inv, id, count = 1) {
  const limit = stackLimit(id);
  let left = count;
  for (const slot of inv.slots) {
    if (left === 0) break;
    if (slot && slot.id === id && slot.count < limit) {
      const moved = Math.min(limit - slot.count, left);
      slot.count += moved;
      left -= moved;
    }
  }
  for (let i = 0; i < inv.slots.length && left > 0; i += 1) {
    if (!inv.slots[i]) {
      const moved = Math.min(limit, left);
      inv.slots[i] = { id, count: moved };
      left -= moved;
    }
  }
  return left;
}

export function countItem(inv, id) {
  let n = 0;
  for (const slot of inv.slots) if (slot && slot.id === id) n += slot.count;
  return n;
}

/** Removes `count` of `id` from the back of the pack first; returns true when it had enough. */
export function removeItem(inv, id, count = 1) {
  if (countItem(inv, id) < count) return false;
  let left = count;
  for (let i = inv.slots.length - 1; i >= 0 && left > 0; i -= 1) {
    const slot = inv.slots[i];
    if (slot && slot.id === id) {
      const taken = Math.min(slot.count, left);
      slot.count -= taken;
      left -= taken;
      if (slot.count === 0) inv.slots[i] = null;
    }
  }
  return true;
}

export function heldItem(inv) {
  return inv.slots[inv.selected];
}

export function heldDef(inv) {
  const slot = heldItem(inv);
  return slot ? ITEMS[slot.id] : null;
}

/** The best tool of a kind in the pack (an axe in the bag still chops). */
export function hasTool(inv, tool) {
  return inv.slots.some((s) => s && ITEMS[s.id].tool === tool);
}

export function selectSlot(inv, index) {
  inv.selected = ((index % HOTBAR_SIZE) + HOTBAR_SIZE) % HOTBAR_SIZE;
}
