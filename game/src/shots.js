// Screenshot scenes behind ?shot=NAME: each one builds a real game on a fixed seed and sets it to a
// moment of a run (the camp at night under attack, a morning of gathering, crafting at dusk, a
// wraith clawing at the palisade), then the game's own renderer paints it.
import { DAY_LENGTH, TILE } from './config.js';
import { createGame } from './world/game.js';
import { makeCreature } from './entities/creatures.js';
import { makeStructure, collectLights } from './systems/building.js';
import { addItem } from './systems/inventory.js';
import { burst, embers, floatText, logMessage } from './systems/effects.js';
import { markFlag } from './systems/goals.js';
import { updateWeather } from './world/weather.js';
import { SCREEN_PLAY } from './render/renderer.js';
import { makeNode } from './world/terrain.js';
import { buildNodeGrid } from './systems/physics.js';

/** Clears nodes within `r` of (x, y) so a camp fits. */
function clearAround(game, x, y, r) {
  for (const n of game.nodes) if (Math.hypot(n.x - x, n.y - y) < r) n.alive = false;
}

function at(game, kind, dx, dy) {
  const p = game.player;
  const s = makeStructure(kind, Math.floor((p.x + dx * TILE) / TILE) * TILE + TILE / 2, Math.floor((p.y + dy * TILE) / TILE) * TILE + TILE / 2);
  game.structures.push(s);
  return s;
}

function creature(game, kind, dx, dy, state, facing) {
  const c = makeCreature(kind, game.player.x + dx, game.player.y + dy);
  c.state = state;
  c.facing = facing ?? (dx > 0 ? -1 : 1);
  c.anim = Math.abs(dx + dy) * 0.01;
  game.creatures.push(c);
  return c;
}

function pack(game, items) {
  for (const [id, n] of items) addItem(game.inventory, id, n);
}

function setTime(game, fraction, day) {
  game.clock.time = fraction * DAY_LENGTH;
  game.clock.day = day;
}

function setWeather(game, kind, intensity) {
  const w = game.weather;
  w.kind = kind;
  w.intensity = intensity;
  w.target = intensity;
  w.timer = 999;
  for (let i = 0; i < 40; i += 1) updateWeather(w, 0.05, game.random, game.viewW ?? 1280, game.viewH ?? 800);
}

function settleFire(game) {
  for (let i = 0; i < 60; i += 1) {
    for (const l of game.lights) if (l.kind === 'campfire' && game.random.chance(0.15)) embers(game.effects, game.random, l.x, l.y);
    for (const p of game.effects.particles) {
      p.life -= 1 / 60;
      p.vy += p.gravity / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
    }
    game.effects.particles = game.effects.particles.filter((p) => p.life > 0);
  }
}

/** Night 2 at the camp: fire, palisade, spikes, a lantern, torch in hand, hounds circling. */
function campNight(game) {
  const p = game.player;
  clearAround(game, p.x, p.y, 230);
  setTime(game, 0.74, 2);
  setWeather(game, 'Ashfall', 0.45);
  markFlag(game, 'axe');
  markFlag(game, 'ate');
  markFlag(game, 'campfire');
  markFlag(game, 'torch');
  game.goals.index = 6;
  pack(game, [['spear', 1], ['torch', 1], ['axe', 1], ['wood', 14], ['stone', 9], ['berry', 5], ['wall', 3], ['cooked', 2]]);
  game.inventory.selected = 1;
  at(game, 'campfire', 1, 0).fuel = 110;
  for (const [dx, dy] of [[-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [3, -2], [4, -1], [4, 0], [4, 1], [-2, 2], [-1, 2], [0, 2]]) at(game, 'wall', dx, dy);
  at(game, 'spikes', 2, 2);
  at(game, 'spikes', 3, 2);
  at(game, 'lantern', -2, 0);
  p.health = 64;
  p.hunger = 47;
  p.warmth = 82;
  p.stamina = 70;
  p.aim = 0.25;
  p.facing = 1;
  p.swing = 0.12;
  creature(game, 'hound', 230, 150, 'wary', -1);
  creature(game, 'hound', 300, 40, 'chase', -1);
  creature(game, 'hound', -60, 205, 'wary', 1);
  creature(game, 'wraith', 330, 175, 'chase', -1);
  const hurt = creature(game, 'hound', 66, 36, 'chase', -1);
  hurt.hp = 14;
  hurt.hurt = 0.2;
  game.time = 3.3;
  game.lights = collectLights(game);
  settleFire(game);
  burst(game.effects, game.random, p.x + 60, p.y + 24, '#7d6cff', 12, 120, 0.6, 3);
  floatText(game.effects, p.x + 118, p.y + 22, '-26', '#ffd27a');
  logMessage(game.effects, 'Gathered 3 Wood', game.time - 4);
  logMessage(game.effects, 'Night falls. The Gloomhounds are hunting.', game.time - 2);
  logMessage(game.effects, 'Gloomhounds will not enter firelight', game.time - 0.5);
  return { camera: { x: p.x + 70, y: p.y + 40 } };
}

/** Morning of day 2: chopping trees with the axe, berries in the pack, a Tuskback grazing. */
function morningGather(game) {
  const p = game.player;
  setTime(game, 0.2, 2);
  setWeather(game, 'Clear', 0);
  markFlag(game, 'axe');
  game.goals.index = 2;
  pack(game, [['axe', 1], ['pick', 1], ['wood', 9], ['stone', 4], ['berry', 2], ['fiber', 3]]);
  game.inventory.selected = 0;
  const tree = game.nodes.filter((n) => n.alive && n.kind === 'tree').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  p.x = tree.x - 34;
  p.y = tree.y + 6;
  clearAround(game, p.x, p.y, 190);
  tree.alive = true;
  const extra = [['bush', 70, 80], ['bush', 110, 50], ['rock', -100, -70], ['reed', 140, -60], ['bush', -40, 120], ['tree', 150, -120], ['pine', -150, -110]];
  for (const [kind, dx, dy] of extra) game.nodes.push(makeNode(kind, p.x + dx, p.y + dy, game.random));
  tree.shake = 0.12;
  p.aim = -0.1;
  p.facing = 1;
  p.swing = 0.16;
  p.health = 92;
  p.hunger = 71;
  p.warmth = 96;
  p.stamina = 88;
  game.time = 12;
  burst(game.effects, game.random, tree.x, tree.y - 12, '#c08a4a', 9, 90, 0.5, 3);
  floatText(game.effects, tree.x, tree.y - 40, '+3 Wood');
  const boar = creature(game, 'boar', -165, 70, 'chase', 1);
  boar.provoked = true;
  boar.hp = 26;
  creature(game, 'boar', -250, -60, 'wander', 1);
  buildNodeGrid(game);
  logMessage(game.effects, 'Crafted Flint Axe', game.time - 5);
  logMessage(game.effects, 'A Tuskback charges!', game.time - 1);
  return { camera: { x: p.x - 40, y: p.y + 10 } };
}

/** Dusk: the crafting journal open, a fresh campfire placed, the build ghost for the next one. */
function duskCraft(game) {
  const p = game.player;
  clearAround(game, p.x, p.y, 150);
  setTime(game, 0.6, 1);
  setWeather(game, 'Rain', 0.3);
  markFlag(game, 'axe');
  markFlag(game, 'ate');
  markFlag(game, 'campfire');
  game.goals.index = 4;
  pack(game, [['axe', 1], ['wall', 2], ['wood', 12], ['stone', 7], ['fiber', 4], ['berry', 4], ['ember', 1], ['pick', 1], ['meat', 3], ['spikes', 1], ['wood', 40]]);
  game.inventory.selected = 1;
  game.craftOpen = true;
  at(game, 'campfire', -2, 0).fuel = 120;
  at(game, 'wall', -4, 2);
  at(game, 'wall', -3, 2);
  at(game, 'wall', -2, 2);
  at(game, 'wall', -1, 2);
  p.health = 88;
  p.hunger = 58;
  p.warmth = 61;
  p.aim = 0;
  game.time = 20;
  creature(game, 'hound', -420, -120, 'chase', 1);
  logMessage(game.effects, 'Gathered 2 Reed Fiber', game.time - 6);
  logMessage(game.effects, 'Built Campfire', game.time - 3);
  logMessage(game.effects, 'Crafted 2x Palisade', game.time - 1);
  game.lights = collectLights(game);
  settleFire(game);
  return { camera: { x: p.x + 110, y: p.y + 10 }, aim: { x: p.x, y: p.y + 2 * TILE }, hoverRecipe: 2 };
}

/** Night 3: an Ash Wraith claws through the palisade while the castaway holds the line. */
function wraithSiege(game) {
  const p = game.player;
  clearAround(game, p.x, p.y, 230);
  setTime(game, 0.83, 3);
  setWeather(game, 'Rain', 0.8);
  game.goals.index = 8;
  pack(game, [['spear', 1], ['torch', 1], ['lantern', 1], ['wall', 4], ['wood', 6], ['cooked', 1], ['ember', 2]]);
  game.inventory.selected = 0;
  at(game, 'campfire', -2, 0).fuel = 70;
  for (const dy of [-2, -1, 0, 1, 2]) at(game, 'wall', 2, dy);
  const broken = game.structures[game.structures.length - 3];
  broken.hp = 34;
  broken.shake = 0.1;
  at(game, 'spikes', 3, 2);
  at(game, 'lantern', -3, -2);
  p.health = 38;
  p.hunger = 29;
  p.warmth = 55;
  p.stamina = 34;
  p.aim = 0.05;
  p.facing = 1;
  p.swing = 0.1;
  p.hurt = 0.3;
  creature(game, 'wraith', 112, 4, 'chase', -1);
  creature(game, 'hound', 170, -90, 'chase', -1);
  creature(game, 'hound', 180, 110, 'wary', -1);
  game.time = 7;
  game.lights = collectLights(game);
  settleFire(game);
  burst(game.effects, game.random, p.x + 70, p.y + 4, '#c9a070', 10, 110, 0.5, 3);
  floatText(game.effects, p.x + 4, p.y - 34, '-18', '#ff6b6b');
  game.effects.shake = 0;
  logMessage(game.effects, 'An Ash Wraith tears at the palisade!', game.time - 1);
  return { camera: { x: p.x + 50, y: p.y } };
}

const SCENES = { cover: campNight, day: morningGather, craft: duskCraft, siege: wraithSiege };

export function stageShot(name, seed) {
  const game = createGame(seed);
  game.viewW = window.innerWidth;
  game.viewH = window.innerHeight;
  const scene = SCENES[name] ?? campNight;
  const options = scene(game);
  game.lights = collectLights(game);
  return { game, screen: SCREEN_PLAY, options };
}
