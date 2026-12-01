// A whole run of Emberwake in one object: the island, its nodes and structures, the castaway, the
// creatures, the clock, the weather, the pack, effects and the goal list.
import { createRandom } from '../random.js';
import { findStart, generateTerrain, scatterNodes } from './terrain.js';
import { createClock } from './dayNight.js';
import { createWeather } from './weather.js';
import { createPlayer } from '../entities/player.js';
import { createInventory } from '../systems/inventory.js';
import { createEffects } from '../systems/effects.js';
import { buildNodeGrid } from '../systems/physics.js';
import { createGoals } from '../systems/goals.js';

export function createGame(seed) {
  const random = createRandom(seed);
  const terrain = generateTerrain(seed);
  const nodes = scatterNodes(terrain, random);
  const start = findStart(terrain);
  // Keep the landing spot clear.
  for (const n of nodes) if (Math.hypot(n.x - start.x, n.y - start.y) < 70) n.alive = false;
  const game = {
    seed,
    random,
    terrain,
    nodes: nodes.filter((n) => n.alive),
    structures: [],
    creatures: [],
    lights: [],
    player: createPlayer(start.x, start.y),
    inventory: createInventory(),
    clock: createClock(0.1),
    weather: createWeather(),
    effects: createEffects(),
    goals: createGoals(),
    time: 0,
    spawnTimer: 2,
    camera: { x: start.x, y: start.y },
    craftOpen: false,
    craftCursor: 0,
    nightsSurvived: 0,
    over: false,
  };
  buildNodeGrid(game);
  return game;
}
