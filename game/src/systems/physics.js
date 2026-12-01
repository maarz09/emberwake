// Movement against the island: circles slide around trees, rocks and palisades, and never walk
// into deep water.
import { TILE } from '../config.js';
import { isWalkable } from '../world/terrain.js';

/** Moves `body` by (dx, dy) and pushes it out of anything solid. */
export function moveBody(game, body, dx, dy) {
  const nx = body.x + dx;
  if (isWalkable(game.terrain, nx + Math.sign(dx) * body.radius, body.y)) body.x = nx;
  const ny = body.y + dy;
  if (isWalkable(game.terrain, body.x, ny + Math.sign(dy) * body.radius)) body.y = ny;
  pushOutOfSolids(game, body);
}

function pushOutOfSolids(game, body) {
  for (const node of nearbyNodes(game, body.x, body.y, 60)) {
    if (!node.alive || node.radius === 0) continue;
    pushFromCircle(body, node.x, node.y + 6, node.radius);
  }
  for (const s of game.structures) {
    if (!s.solid || s.hp <= 0) continue;
    pushFromBox(body, s.x - TILE / 2, s.y - TILE / 2, TILE, TILE);
  }
}

function pushFromCircle(body, cx, cy, r) {
  const dx = body.x - cx;
  const dy = body.y - cy;
  const dist = Math.hypot(dx, dy);
  const min = r + body.radius;
  if (dist < min && dist > 0.001) {
    body.x = cx + (dx / dist) * min;
    body.y = cy + (dy / dist) * min;
  }
}

function pushFromBox(body, x, y, w, h) {
  const px = Math.max(x, Math.min(body.x, x + w));
  const py = Math.max(y, Math.min(body.y, y + h));
  const dx = body.x - px;
  const dy = body.y - py;
  const dist = Math.hypot(dx, dy);
  if (dist < body.radius) {
    if (dist > 0.001) {
      body.x = px + (dx / dist) * body.radius;
      body.y = py + (dy / dist) * body.radius;
    } else {
      body.y = y - body.radius;
    }
    body.blocked = true;
  }
}

/** Resource nodes within `range` of a point, through the coarse spatial grid. */
export function nearbyNodes(game, x, y, range) {
  const cell = game.nodeGridCell;
  const out = [];
  const x0 = Math.floor((x - range) / cell);
  const x1 = Math.floor((x + range) / cell);
  const y0 = Math.floor((y - range) / cell);
  const y1 = Math.floor((y + range) / cell);
  for (let gy = y0; gy <= y1; gy += 1) {
    for (let gx = x0; gx <= x1; gx += 1) {
      const list = game.nodeGrid.get(`${gx},${gy}`);
      if (list) for (const n of list) out.push(n);
    }
  }
  return out;
}

export function buildNodeGrid(game) {
  game.nodeGridCell = 128;
  game.nodeGrid = new Map();
  for (const n of game.nodes) {
    const key = `${Math.floor(n.x / 128)},${Math.floor(n.y / 128)}`;
    if (!game.nodeGrid.has(key)) game.nodeGrid.set(key, []);
    game.nodeGrid.get(key).push(n);
  }
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
