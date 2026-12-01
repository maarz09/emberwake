// Paints the island's ground once into a big offscreen canvas: per-tile colour with noise
// shading, soft shorelines, grass tufts, pebbles and ash cracks. Water shimmer is animated
// per frame by drawWater.
import { TILE, WORLD_H, WORLD_W } from '../config.js';
import { createRandom } from '../random.js';
import { T_ASH, T_DEEP, T_FOREST, T_MEADOW, T_SAND, T_SHALLOW } from '../world/terrain.js';

const BASE = {
  [T_DEEP]: [28, 72, 112],
  [T_SHALLOW]: [52, 128, 148],
  [T_SAND]: [218, 196, 140],
  [T_MEADOW]: [104, 150, 78],
  [T_FOREST]: [66, 112, 62],
  [T_ASH]: [92, 84, 86],
};

function rgb(c, k) {
  return `rgb(${Math.round(c[0] * k)}, ${Math.round(c[1] * k)}, ${Math.round(c[2] * k)})`;
}

export function paintTerrain(terrain, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W * TILE;
  canvas.height = WORLD_H * TILE;
  const ctx = canvas.getContext('2d');
  const random = createRandom(seed ^ 0x5eed);
  for (let ty = 0; ty < WORLD_H; ty += 1) {
    for (let tx = 0; tx < WORLD_W; tx += 1) {
      const t = terrain.tiles[ty * WORLD_W + tx];
      const k = 0.9 + terrain.shade[ty * WORLD_W + tx] * 0.2;
      ctx.fillStyle = rgb(BASE[t], k);
      ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
    }
  }
  // Soft blending: each land tile bleeds a little colour into its neighbours.
  ctx.globalAlpha = 0.35;
  for (let ty = 1; ty < WORLD_H - 1; ty += 1) {
    for (let tx = 1; tx < WORLD_W - 1; tx += 1) {
      const t = terrain.tiles[ty * WORLD_W + tx];
      const right = terrain.tiles[ty * WORLD_W + tx + 1];
      const down = terrain.tiles[(ty + 1) * WORLD_W + tx];
      if (right !== t) {
        ctx.fillStyle = rgb(BASE[t], 1);
        ctx.beginPath();
        ctx.ellipse((tx + 1) * TILE, (ty + 0.5) * TILE, 8, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (down !== t) {
        ctx.fillStyle = rgb(BASE[t], 1);
        ctx.beginPath();
        ctx.ellipse((tx + 0.5) * TILE, (ty + 1) * TILE, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  // Details per biome.
  for (let ty = 0; ty < WORLD_H; ty += 1) {
    for (let tx = 0; tx < WORLD_W; tx += 1) {
      const t = terrain.tiles[ty * WORLD_W + tx];
      const x = tx * TILE;
      const y = ty * TILE;
      if (t === T_MEADOW || t === T_FOREST) {
        const n = random.int(1, 3);
        for (let i = 0; i < n; i += 1) {
          const gx = x + random.range(4, 28);
          const gy = y + random.range(6, 28);
          ctx.strokeStyle = t === T_MEADOW ? 'rgba(160, 200, 110, 0.7)' : 'rgba(110, 160, 90, 0.6)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(gx - 3, gy);
          ctx.lineTo(gx - 4, gy - 5);
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx, gy - 7);
          ctx.moveTo(gx + 3, gy);
          ctx.lineTo(gx + 4, gy - 5);
          ctx.stroke();
        }
        if (t === T_MEADOW && random.chance(0.06)) {
          ctx.fillStyle = random.pick(['#f2e27a', '#f0a6c8', '#e8f0ff']);
          ctx.beginPath();
          ctx.arc(x + random.range(6, 26), y + random.range(6, 26), 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (t === T_SAND) {
        if (random.chance(0.4)) {
          ctx.fillStyle = 'rgba(150, 130, 90, 0.5)';
          ctx.fillRect(x + random.range(2, 28), y + random.range(2, 28), 2, 2);
        }
      } else if (t === T_ASH) {
        ctx.strokeStyle = 'rgba(40, 30, 32, 0.6)';
        ctx.lineWidth = 1.5;
        if (random.chance(0.5)) {
          const cx = x + random.range(4, 28);
          const cy = y + random.range(4, 28);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + random.range(-10, 10), cy + random.range(-8, 8));
          ctx.lineTo(cx + random.range(-12, 12), cy + random.range(-10, 10));
          ctx.stroke();
        }
        if (random.chance(0.12)) {
          ctx.fillStyle = 'rgba(255, 110, 40, 0.55)';
          ctx.fillRect(x + random.range(4, 28), y + random.range(4, 28), 2, 2);
        }
      } else if (t === T_SHALLOW || t === T_DEEP) {
        // foam where water meets sand
        const land = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const n = terrain.tiles[(ty + dy) * WORLD_W + tx + dx];
          return n !== undefined && n >= T_SAND;
        });
        if (land) {
          ctx.fillStyle = 'rgba(235, 245, 240, 0.35)';
          ctx.beginPath();
          ctx.arc(x + 16, y + 16, 15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  return canvas;
}

/** Moving glints on the water in view. */
export function drawWater(ctx, terrain, view, time) {
  const tx0 = Math.max(0, Math.floor(view.x / TILE));
  const ty0 = Math.max(0, Math.floor(view.y / TILE));
  const tx1 = Math.min(WORLD_W - 1, Math.ceil((view.x + view.w) / TILE));
  const ty1 = Math.min(WORLD_H - 1, Math.ceil((view.y + view.h) / TILE));
  ctx.strokeStyle = 'rgba(200, 235, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let ty = ty0; ty <= ty1; ty += 1) {
    for (let tx = tx0; tx <= tx1; tx += 1) {
      const t = terrain.tiles[ty * WORLD_W + tx];
      if (t !== T_DEEP && t !== T_SHALLOW) continue;
      if ((tx * 7 + ty * 13) % 5 !== 0) continue;
      const phase = time * 1.4 + tx * 0.7 + ty * 0.45;
      const ox = Math.sin(phase) * 6;
      const x = tx * TILE + 8 + ox;
      const y = ty * TILE + 16 + Math.cos(phase * 0.8) * 3;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 5, y - 3, x + 10, y);
    }
  }
  ctx.stroke();
}
