// Every tuning number of Emberwake in one place: world size, the clock, survival rates,
// creature stats, item and structure definitions.

export const TILE = 32;
export const WORLD_W = 120;
export const WORLD_H = 90;
export const STEP = 1 / 60;

/** One full day lasts DAY_LENGTH seconds; night covers the part between DUSK and DAWN (fractions of a day). */
export const DAY_LENGTH = 240;
export const DUSK = 0.62;
export const DAWN = 0.95;

export const PLAYER = {
  speed: 150,
  sprint: 1.55,
  radius: 11,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  maxStamina: 100,
  reach: 46,
  swingTime: 0.32,
};

export const SURVIVAL = {
  hungerPerSecond: 0.42,
  starveDamage: 3.2,
  coldPerSecondNight: 1.1,
  warmPerSecondFire: 9,
  freezeDamage: 2.4,
  regenWhenFed: 0.9,
  staminaDrain: 24,
  staminaRegen: 16,
};

/** Resource nodes on the island: what they drop, how many hits they take, how fast they grow back. */
export const NODES = {
  tree: { hp: 4, drop: 'wood', amount: [2, 3], tool: 'axe', regrow: 160 },
  pine: { hp: 4, drop: 'wood', amount: [2, 4], tool: 'axe', regrow: 160 },
  rock: { hp: 5, drop: 'stone', amount: [1, 3], tool: 'pick', regrow: 220 },
  bush: { hp: 1, drop: 'berry', amount: [2, 3], tool: null, regrow: 70 },
  reed: { hp: 1, drop: 'fiber', amount: [1, 2], tool: null, regrow: 60 },
  emberroot: { hp: 2, drop: 'ember', amount: [1, 1], tool: null, regrow: 300 },
};

export const ITEMS = {
  wood: { name: 'Wood', stack: 40 },
  stone: { name: 'Stone', stack: 40 },
  berry: { name: 'Duskberry', stack: 20, food: 14 },
  fiber: { name: 'Reed Fiber', stack: 40 },
  ember: { name: 'Ember Root', stack: 10 },
  meat: { name: 'Raw Tusk Meat', stack: 10, food: 8 },
  cooked: { name: 'Roast Meat', stack: 10, food: 36, heal: 10 },
  axe: { name: 'Flint Axe', tool: 'axe', damage: 14 },
  pick: { name: 'Stone Pick', tool: 'pick', damage: 10 },
  spear: { name: 'Bone Spear', damage: 26, reach: 64 },
  torch: { name: 'Torch', light: 170, damage: 8 },
  campfire: { name: 'Campfire', place: 'campfire' },
  wall: { name: 'Palisade', place: 'wall' },
  spikes: { name: 'Thorn Spikes', place: 'spikes' },
  lantern: { name: 'Ember Lantern', place: 'lantern' },
};

export const RECIPES = [
  { out: 'axe', count: 1, cost: { wood: 3, stone: 2 }, note: 'Fell trees faster' },
  { out: 'pick', count: 1, cost: { wood: 3, stone: 3 }, note: 'Break rocks' },
  { out: 'torch', count: 1, cost: { wood: 2, fiber: 1 }, note: 'Light that scares hounds' },
  { out: 'campfire', count: 1, cost: { wood: 5, stone: 3 }, note: 'Warmth, light, cooking' },
  { out: 'spear', count: 1, cost: { wood: 4, stone: 2, fiber: 2 }, note: 'Long reach, heavy hits' },
  { out: 'wall', count: 2, cost: { wood: 4 }, note: 'Blocks creatures' },
  { out: 'spikes', count: 1, cost: { wood: 3, fiber: 2 }, note: 'Hurts what steps on it' },
  { out: 'lantern', count: 1, cost: { stone: 3, ember: 1 }, note: 'Everlasting safe light' },
];

export const STRUCTURES = {
  campfire: { hp: 60, light: 230, warm: 120, fuel: 120, solid: false },
  wall: { hp: 120, light: 0, warm: 0, solid: true },
  spikes: { hp: 80, light: 0, warm: 0, solid: false, damage: 18 },
  lantern: { hp: 90, light: 190, warm: 40, solid: false },
};

export const CREATURES = {
  boar: { name: 'Tuskback', hp: 40, speed: 70, chase: 120, damage: 10, radius: 14, drop: 'meat', day: true },
  hound: { name: 'Gloomhound', hp: 34, speed: 95, chase: 145, damage: 9, radius: 12, drop: 'ember', day: false, fearsLight: true },
  wraith: { name: 'Ash Wraith', hp: 70, speed: 60, chase: 88, damage: 18, radius: 16, drop: 'ember', day: false, fearsLight: false },
};

export const HOTBAR_SIZE = 8;
export const BAG_SIZE = 16;
