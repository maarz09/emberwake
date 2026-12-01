// The island's creatures and their minds. Tuskbacks root about by day and charge when provoked.
// Gloomhounds hunt in packs at night but will not cross into firelight. Ash Wraiths drift in on
// ashfall nights, ignore light and claw through palisades to reach the castaway.
import { CREATURES, TILE } from '../config.js';
import { isWalkable } from '../world/terrain.js';
import { distance, moveBody } from '../systems/physics.js';
import { isNight } from '../world/dayNight.js';
import { ASHFALL } from '../world/weather.js';

export function makeCreature(kind, x, y) {
  const def = CREATURES[kind];
  return {
    kind,
    x,
    y,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    state: 'wander',
    heading: 0,
    timer: 0,
    attackCd: 0,
    hurt: 0,
    anim: Math.random() * 10,
    alive: true,
    provoked: false,
    facing: 1,
  };
}

/** Is (x, y) inside any light that frightens creatures? */
export function inLight(lights, x, y, margin = 0) {
  return lights.some((l) => l.scares && Math.hypot(l.x - x, l.y - y) < l.radius * 0.72 + margin);
}

/** Keeps the island stocked: boars by day, hound packs by night, wraiths under ashfall. */
export function spawnCreatures(game, dt) {
  game.spawnTimer -= dt;
  if (game.spawnTimer > 0) return;
  game.spawnTimer = 4;
  const night = isNight(game.clock);
  const counts = { boar: 0, hound: 0, wraith: 0 };
  for (const c of game.creatures) if (c.alive) counts[c.kind] += 1;
  const r = game.random;
  if (!night && counts.boar < 7) trySpawn(game, 'boar', 1);
  if (night) {
    const packCap = Math.min(1 + game.clock.day * 2, 11);
    if (counts.hound < packCap) trySpawn(game, 'hound', r.int(2, 3));
    const wraithCap = game.weather.kind === ASHFALL ? 3 : game.clock.day >= 3 ? 1 : 0;
    if (counts.wraith < wraithCap) trySpawn(game, 'wraith', 1);
  }
}

function trySpawn(game, kind, count) {
  const r = game.random;
  const p = game.player;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const angle = r.range(0, Math.PI * 2);
    const dist = r.range(560, 760);
    const x = p.x + Math.cos(angle) * dist;
    const y = p.y + Math.sin(angle) * dist;
    if (!isWalkable(game.terrain, x, y)) continue;
    for (let i = 0; i < count; i += 1) game.creatures.push(makeCreature(kind, x + r.range(-30, 30), y + r.range(-30, 30)));
    return;
  }
}

/** One step of every creature's mind and body. Returns hits on the player as [{creature, damage}]. */
export function updateCreatures(game, dt) {
  const p = game.player;
  const hits = [];
  const night = isNight(game.clock);
  for (const c of game.creatures) {
    if (!c.alive) {
      c.deathTimer = (c.deathTimer ?? 0) - dt;
      continue;
    }
    const def = CREATURES[c.kind];
    c.anim += dt;
    c.hurt = Math.max(0, c.hurt - dt);
    c.attackCd = Math.max(0, c.attackCd - dt);
    const d = distance(c, p);
    // Night creatures melt away at dawn; far-off ones despawn.
    if ((!def.day && !night && d > 300) || d > 1400) {
      c.alive = false;
      continue;
    }
    let speed = def.speed;
    let tx = c.x;
    let ty = c.y;
    if (c.kind === 'boar') {
      if (c.provoked && d < 360 && p.alive) {
        c.state = 'chase';
        tx = p.x;
        ty = p.y;
        speed = def.chase;
      } else {
        c.state = 'wander';
      }
    } else if (p.alive && d < 520) {
      c.state = 'chase';
      tx = p.x;
      ty = p.y;
      speed = def.chase;
    }
    if (c.state === 'wander') {
      c.timer -= dt;
      if (c.timer <= 0) {
        c.heading = game.random.range(0, Math.PI * 2);
        c.timer = game.random.range(1.5, 4);
        c.resting = game.random.chance(0.35);
      }
      if (!c.resting) {
        tx = c.x + Math.cos(c.heading) * 40;
        ty = c.y + Math.sin(c.heading) * 40;
      }
    }
    let dx = tx - c.x;
    let dy = ty - c.y;
    let len = Math.hypot(dx, dy);
    // Gloomhounds circle at the edge of firelight instead of entering it.
    if (def.fearsLight && inLight(game.lights, c.x + (dx / (len || 1)) * 24, c.y + (dy / (len || 1)) * 24)) {
      const light = game.lights.find((l) => l.scares && Math.hypot(l.x - c.x, l.y - c.y) < l.radius);
      if (light) {
        const ax = c.x - light.x;
        const ay = c.y - light.y;
        dx = -ay + ax * 0.6;
        dy = ax + ay * 0.6;
        len = Math.hypot(dx, dy);
        c.state = 'wary';
      }
    }
    if (len > 1 && !(c.state === 'chase' && d < c.radius + p.radius + 4)) {
      const before = { x: c.x, y: c.y };
      c.blocked = false;
      moveBody(game, c, (dx / len) * speed * dt, (dy / len) * speed * dt);
      c.facing = dx >= 0 ? 1 : -1;
      if (c.blocked && c.state === 'chase') clawStructures(game, c, dt);
      if (Math.hypot(c.x - before.x, c.y - before.y) < 0.2 && c.state === 'wander') c.timer = 0;
    }
    if (c.state === 'chase' && d < c.radius + p.radius + 8 && c.attackCd <= 0) {
      c.attackCd = 1.3;
      hits.push({ creature: c, damage: def.damage });
    }
    // Spikes bite whatever stands on them.
    for (const s of game.structures) {
      if (s.kind === 'spikes' && s.hp > 0 && Math.abs(s.x - c.x) < TILE * 0.6 && Math.abs(s.y - c.y) < TILE * 0.6 && c.hurt <= 0) {
        hitCreature(game, c, 18, s.x, s.y);
        s.hp -= 4;
      }
    }
  }
  game.creatures = game.creatures.filter((c) => c.alive || c.deathTimer > 0);
  return hits;
}

function clawStructures(game, c, dt) {
  for (const s of game.structures) {
    if (!s.solid || s.hp <= 0) continue;
    if (Math.abs(s.x - c.x) < TILE && Math.abs(s.y - c.y) < TILE) {
      s.hp -= (c.kind === 'wraith' ? 14 : 5) * dt;
      s.shake = 0.15;
    }
  }
}

/** Damages a creature and knocks it back from (fromX, fromY); returns true when it dies. */
export function hitCreature(game, c, damage, fromX, fromY) {
  c.hp -= damage;
  c.hurt = 0.3;
  c.provoked = true;
  const dx = c.x - fromX;
  const dy = c.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  moveBody(game, c, (dx / len) * 22, (dy / len) * 22);
  if (c.hp <= 0) {
    c.alive = false;
    c.deathTimer = 0.5;
    return true;
  }
  return false;
}
