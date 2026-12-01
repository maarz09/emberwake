// The crafting journal (C): every recipe with its icon, what it is for and its cost against the
// pack (green when you have enough), plus the 16-slot pack below. Click a recipe to craft it.
import { BAG_SIZE, HOTBAR_SIZE, ITEMS, RECIPES } from '../config.js';
import { canCraft, costLine } from '../systems/crafting.js';
import { drawItemIcon } from './sprites.js';
import { panel, text } from './hud.js';

function layout(u, w, h) {
  const pw = 400 * u;
  const x = w - pw - 18 * u;
  const y = 74 * u;
  const rowH = Math.min(46 * u, (h - 74 * u - 300 * u) / RECIPES.length);
  return { x, y, pw, rowH, ph: Math.min(h - 200 * u, 104 * u + RECIPES.length * rowH + 150 * u) };
}

/** Index of the recipe under the mouse, or -1. */
export function recipeAt(mx, my, u, w, h) {
  const { x, y, pw, rowH } = layout(u, w, h);
  if (mx < x || mx > x + pw) return -1;
  const i = Math.floor((my - (y + 52 * u)) / rowH);
  return i >= 0 && i < RECIPES.length ? i : -1;
}

export function drawCraftPanel(ctx, game, u, w, h, hover) {
  const { x, y, pw, rowH } = layout(u, w, h);
  const rowsH = RECIPES.length * rowH;
  const size = 38 * u;
  const gap = 5 * u;
  panel(ctx, x, y, pw, 62 * u + rowsH + 34 * u + 2 * (size + gap), 14 * u);
  text(ctx, 'CRAFTING', x + 18 * u, y + 24 * u, 20 * u, '#ffd27a');
  text(ctx, 'click a recipe', x + pw - 18 * u, y + 25 * u, 12 * u, 'rgba(255,240,220,0.6)', 'right', 600);
  RECIPES.forEach((recipe, i) => {
    const ry = y + 52 * u + i * rowH;
    const ok = canCraft(game.inventory, recipe);
    ctx.fillStyle = i === hover ? 'rgba(255, 210, 122, 0.22)' : ok ? 'rgba(160, 240, 120, 0.1)' : 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.roundRect(x + 10 * u, ry, pw - 20 * u, rowH - 6 * u, 8 * u);
    ctx.fill();
    drawItemIcon(ctx, recipe.out, x + 34 * u, ry + (rowH - 6 * u) / 2, 34 * u);
    const mid = (rowH - 6 * u) / 2;
    text(ctx, `${ITEMS[recipe.out].name}${recipe.count > 1 ? ` x${recipe.count}` : ''}`, x + 60 * u, ry + mid - 8 * u, 15 * u, ok ? '#fff6e0' : '#c8b8a8');
    text(ctx, recipe.note, x + pw - 22 * u, ry + mid - 8 * u, 11 * u, 'rgba(255, 230, 200, 0.7)', 'right', 600);
    text(ctx, costLine(game.inventory, recipe), x + 60 * u, ry + mid + 9 * u, 12 * u, ok ? '#a8f07a' : '#ff9a8a', 'left', 600);
  });
  const gy = y + 62 * u + rowsH;
  text(ctx, 'PACK', x + 18 * u, gy + 8 * u, 14 * u, '#ffd27a');
  for (let i = 0; i < BAG_SIZE; i += 1) {
    const sx = x + 18 * u + (i % 8) * (size + gap);
    const sy = gy + 22 * u + Math.floor(i / 8) * (size + gap);
    ctx.fillStyle = 'rgba(255, 240, 220, 0.08)';
    ctx.beginPath();
    ctx.roundRect(sx, sy, size, size, 6 * u);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 154, 91, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const slot = game.inventory.slots[HOTBAR_SIZE + i];
    if (slot) {
      drawItemIcon(ctx, slot.id, sx + size / 2, sy + size / 2, size * 0.7);
      if (slot.count > 1) text(ctx, `${slot.count}`, sx + size - 4 * u, sy + size - 8 * u, 12 * u, '#fff6e0', 'right');
    }
  }
}
