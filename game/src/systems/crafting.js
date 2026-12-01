// Crafting at hand: each recipe spends materials from the pack and adds its output.
import { ITEMS, RECIPES } from '../config.js';
import { addItem, countItem, removeItem } from './inventory.js';

export function canCraft(inv, recipe) {
  return Object.entries(recipe.cost).every(([id, n]) => countItem(inv, id) >= n);
}

/** Crafts recipe `index`; returns a message for the log, or null when it cannot. */
export function craft(inv, index) {
  const recipe = RECIPES[index];
  if (!recipe || !canCraft(inv, recipe)) return null;
  for (const [id, n] of Object.entries(recipe.cost)) removeItem(inv, id, n);
  const left = addItem(inv, recipe.out, recipe.count);
  if (left > 0) {
    for (const [id, n] of Object.entries(recipe.cost)) addItem(inv, id, n);
    return 'Pack is full';
  }
  return `Crafted ${recipe.count > 1 ? `${recipe.count}x ` : ''}${ITEMS[recipe.out].name}`;
}

/** Text like "Wood 3/5 · Stone 1/3" for a recipe's cost against the pack. */
export function costLine(inv, recipe) {
  return Object.entries(recipe.cost).map(([id, n]) => `${ITEMS[id].name} ${Math.min(countItem(inv, id), n)}/${n}`).join('  ');
}
