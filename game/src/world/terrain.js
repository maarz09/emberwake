// The island of Emberwake: tiles from fractal noise shaped by a radial falloff (deep sea, shallows,
// sand, meadow, old forest, ashfield), then resource nodes scattered by biome.
import { NODES, TILE, WORLD_H, WORLD_W } from '../config.js';
import { fractalNoise } from '../random.js';

export const T_DEEP = 0;
export const T_SHALLOW = 1;
export const T_SAND = 2;
export const T_MEADOW = 3;
export const T_FOREST = 4;
export const T_ASH = 5;

export function generateTerrain(seed) {
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  const shade = new Float32Array(WORLD_W * WORLD_H);
  for (let y = 0; y < WORLD_H; y += 1) {
    for (let x = 0; x < WORLD_W; x += 1) {
      const nx = (x / WORLD_W) * 2 - 1;
      const ny = (y / WORLD_H) * 2 - 1;
      const falloff = 1 - Math.min(1, Math.pow(Math.hypot(nx * 1.05, ny * 1.15), 2.2));
      const height = fractalNoise(x / 18, y / 18, seed) * 0.75 + falloff * 0.62 - 0.32;
      const moisture = fractalNoise(x / 14 + 40, y / 14 + 40, seed + 7);
      const ash = fractalNoise(x / 11 + 90, y / 11 - 20, seed + 13);
      let t;
      if (height < 0.12) t = T_DEEP;
      else if (height < 0.2) t = T_SHALLOW;
      else if (height < 0.25) t = T_SAND;
      else if (ash > 0.66 && height > 0.33) t = T_ASH;
      else if (moisture > 0.53) t = T_FOREST;
      else t = T_MEADOW;
      tiles[y * WORLD_W + x] = t;
      shade[y * WORLD_W + x] = fractalNoise(x / 3, y / 3, seed + 29, 2);
    }
  }
  return { tiles, shade };
}

export function tileAt(terrain, x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return T_DEEP;
  return terrain.tiles[ty * WORLD_W + tx];
}

export function isWalkable(terrain, x, y) {
  return tileAt(terrain, x, y) !== T_DEEP;
}

/** Scatter trees, rocks, bushes, reeds and ember roots by biome, never too close together. */
export function scatterNodes(terrain, random) {
  const nodes = [];
  const taken = new Set();
  for (let ty = 2; ty < WORLD_H - 2; ty += 1) {
    for (let tx = 2; tx < WORLD_W - 2; tx += 1) {
      const t = terrain.tiles[ty * WORLD_W + tx];
      let kind = null;
      const r = random.next();
      if (t === T_FOREST) kind = r < 0.2 ? 'pine' : r < 0.32 ? 'tree' : r < 0.36 ? 'bush' : null;
      else if (t === T_MEADOW) kind = r < 0.035 ? 'tree' : r < 0.07 ? 'bush' : r < 0.085 ? 'rock' : null;
      else if (t === T_ASH) kind = r < 0.12 ? 'rock' : r < 0.15 ? 'emberroot' : null;
      else if (t === T_SAND) kind = r < 0.03 ? 'rock' : r < 0.08 ? 'reed' : null;
      else if (t === T_SHALLOW) kind = r < 0.06 ? 'reed' : null;
      if (!kind) continue;
      const key = `${tx >> 1},${ty >> 1}`;
      if (taken.has(key) && kind !== 'reed') continue;
      taken.add(key);
      nodes.push(makeNode(kind, (tx + 0.5) * TILE + random.range(-8, 8), (ty + 0.5) * TILE + random.range(-8, 8), random));
    }
  }
  return nodes;
}

export function makeNode(kind, x, y, random) {
  const def = NODES[kind];
  return {
    kind,
    x,
    y,
    hp: def.hp,
    alive: true,
    regrowAt: 0,
    shake: 0,
    variant: random ? random.next() : 0.5,
    radius: kind === 'tree' || kind === 'pine' ? 12 : kind === 'rock' ? 13 : 0,
  };
}

/** A walkable meadow spot near the island's middle, for the castaway's start. */
export function findStart(terrain) {
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  for (let r = 0; r < 40; r += 1) {
    for (let a = 0; a < 16; a += 1) {
      const tx = Math.round(cx + Math.cos(a) * r);
      const ty = Math.round(cy + Math.sin(a) * r);
      if (terrain.tiles[ty * WORLD_W + tx] === T_MEADOW) return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
    }
  }
  return { x: cx * TILE, y: cy * TILE };
}
