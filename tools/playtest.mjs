// A headless play-test: a simple bot plays Emberwake's real rules for a few in-game days and
// prints how the run goes (stats, pack, goals, deaths), to check balance without a browser.
//   node tools/playtest.mjs [seed] [days]
import { createGame } from '../game/src/world/game.js';
import { idleControls, stepGame } from '../game/src/systems/simulation.js';
import { countItem } from '../game/src/systems/inventory.js';
import { RECIPES, STEP, DAY_LENGTH } from '../game/src/config.js';
import { isNight } from '../game/src/world/dayNight.js';
import { currentGoal } from '../game/src/systems/goals.js';

const seed = Number(process.argv[2] ?? 7);
const days = Number(process.argv[3] ?? 3);
const game = createGame(seed);
const recipe = (out) => RECIPES.findIndex((r) => r.out === out);
const slotOf = (id) => game.inventory.slots.findIndex((s, i) => s && s.id === id && i < 8);

function nearest(filter) {
  const p = game.player;
  let best = null;
  let bd = Infinity;
  for (const n of game.nodes) {
    if (!n.alive || !filter(n)) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  return best;
}

function botControls() {
  const c = idleControls();
  const p = game.player;
  const inv = game.inventory;
  const night = isNight(game.clock);
  const fire = game.structures.find((s) => s.kind === 'campfire');
  const threat = game.creatures.find((cr) => cr.alive && cr.state === 'chase' && Math.hypot(cr.x - p.x, cr.y - p.y) < 70);
  for (const out of ['axe', 'pick', 'torch', 'campfire', 'spear', 'wall']) {
    if (countItem(inv, out) === 0 && !(out === 'campfire' && fire)) {
      const i = recipe(out);
      const r = RECIPES[i];
      if (Object.entries(r.cost).every(([id, n]) => countItem(inv, id) >= n)) {
        c.craftIndex = i;
        return c;
      }
    }
  }
  if (p.hunger < 60 && (countItem(inv, 'berry') || countItem(inv, 'cooked') || countItem(inv, 'meat'))) c.eat = true;
  if (threat) {
    const weapon = slotOf('spear') >= 0 ? slotOf('spear') : slotOf('axe');
    if (weapon >= 0) c.slot = weapon;
    c.aimX = threat.x;
    c.aimY = threat.y;
    c.attack = true;
    return c;
  }
  if (countItem(inv, 'campfire') && !fire && (game.clock.time / DAY_LENGTH > 0.45 || night)) {
    c.slot = slotOf('campfire');
    c.aimX = p.x + 40;
    c.aimY = p.y;
    c.place = true;
    game.player.aim = 0;
    return c;
  }
  if (night && fire) {
    const d = Math.hypot(fire.x - p.x, fire.y - p.y);
    if (fire.fuel < 60 && d < 60 && countItem(inv, 'wood') > 0) c.interact = true;
    if (slotOf('torch') >= 0) c.slot = slotOf('torch');
    if (d > 45) {
      c.move = { x: (fire.x - p.x) / d, y: (fire.y - p.y) / d, moving: true };
    }
    return c;
  }
  const want = p.hunger < 70 && countItem(inv, 'berry') < 4 ? (n) => n.kind === 'bush' : countItem(inv, 'stone') < 6 && countItem(inv, 'pick') ? (n) => n.kind === 'rock' : countItem(inv, 'stone') < 5 ? (n) => n.kind === 'rock' : countItem(inv, 'fiber') < 3 ? (n) => n.kind === 'reed' : (n) => n.kind === 'tree' || n.kind === 'pine';
  const target = nearest(want) ?? nearest(() => true);
  if (target) {
    const d = Math.hypot(target.x - p.x, target.y - p.y);
    c.aimX = target.x;
    c.aimY = target.y;
    if (d > 34) c.move = { x: (target.x - p.x) / d, y: (target.y - p.y) / d, moving: true };
    else c.attack = true;
  }
  return c;
}

let lastReport = -1;
const end = days * DAY_LENGTH;
while (game.time < end && !game.over) {
  stepGame(game, botControls(), STEP);
  const minute = Math.floor(game.time / 30);
  if (minute !== lastReport) {
    lastReport = minute;
    const p = game.player;
    const pack = game.inventory.slots.filter(Boolean).map((s) => `${s.id}:${s.count}`).join(' ');
    console.log(`t=${game.time.toFixed(0)}s day ${game.clock.day} ${isNight(game.clock) ? 'NIGHT' : 'day  '} hp ${p.health.toFixed(0)} food ${p.hunger.toFixed(0)} warm ${p.warmth.toFixed(0)} | creatures ${game.creatures.filter((c) => c.alive).length} structs ${game.structures.length} | goal: ${currentGoal(game)} | ${pack}`);
  }
}
console.log(game.over ? `DIED at t=${game.time.toFixed(0)} day ${game.clock.day}` : `Survived ${days} days`);
console.log('log:', game.effects.log.map((l) => l.text).join(' / '));
