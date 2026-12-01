// The castaway's journal: a short chain of goals that teaches the loop (gather, craft, build a
// fire before dusk, survive the night), then keeps going with tougher nights.
import { countItem } from './inventory.js';

const CHAIN = [
  { id: 'wood', text: 'Gather 6 Wood from trees', done: (g) => countItem(g.inventory, 'wood') >= 6 || g.goals.flags.axe },
  { id: 'axe', text: 'Craft a Flint Axe  [C]', done: (g) => g.goals.flags.axe },
  { id: 'food', text: 'Pick Duskberries (eat with F)', done: (g) => countItem(g.inventory, 'berry') >= 3 || g.goals.flags.ate },
  { id: 'fire', text: 'Build a Campfire before dusk', done: (g) => g.goals.flags.campfire },
  { id: 'torch', text: 'Craft a Torch to keep hounds away', done: (g) => g.goals.flags.torch },
  { id: 'night', text: 'Survive the first night', done: (g) => g.clock.day >= 2 },
  { id: 'walls', text: 'Ring your fire with Palisades', done: (g) => g.structures.filter((s) => s.kind === 'wall').length >= 4 },
  { id: 'lantern', text: 'Dig Ember Root in the ashfields, make a Lantern', done: (g) => g.goals.flags.lantern },
  { id: 'night3', text: 'Survive until Day 4', done: (g) => g.clock.day >= 4 },
];

export function createGoals() {
  return { index: 0, flags: {}, justDone: null, doneAt: -10 };
}

export function markFlag(game, flag) {
  game.goals.flags[flag] = true;
}

/** Advances the chain; returns the text of a goal just finished, or null. */
export function updateGoals(game) {
  const goals = game.goals;
  while (goals.index < CHAIN.length && CHAIN[goals.index].done(game)) {
    goals.justDone = CHAIN[goals.index].text;
    goals.doneAt = game.time;
    goals.index += 1;
    return goals.justDone;
  }
  return null;
}

export function currentGoal(game) {
  const g = CHAIN[game.goals.index];
  return g ? g.text : `Endure: Day ${game.clock.day + 1} awaits`;
}

export function goalProgress(game) {
  return { done: game.goals.index, total: CHAIN.length };
}
