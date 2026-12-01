// One fixed step of the whole island: the castaway acts on the controls, then the clock, the
// weather, fires, creatures, survival, regrowth, effects and goals advance.
import { ITEMS, RECIPES, STEP } from '../config.js';
import { stepPlayer, damagePlayer } from '../entities/player.js';
import { spawnCreatures, updateCreatures } from '../entities/creatures.js';
import { advanceClock, isNight } from '../world/dayNight.js';
import { updateWeather } from '../world/weather.js';
import { collectLights, placeHeld, tendFire, updateStructures } from './building.js';
import { craft } from './crafting.js';
import { swing, regrowNodes } from './gathering.js';
import { eat, updateSurvival } from './survival.js';
import { heldItem, selectSlot } from './inventory.js';
import { burst, embers, floatText, logMessage, updateEffects } from './effects.js';
import { markFlag, updateGoals } from './goals.js';
import { sfx } from '../audio/sound.js';

const NODE_COLORS = { tree: '#c08a4a', pine: '#a8763e', rock: '#b8b4aa', bush: '#c2365a', reed: '#c8c27a', emberroot: '#ff7a2a' };

/** Controls with nothing pressed, for scripted steps. */
export function idleControls() {
  return { move: { x: 0, y: 0, moving: false }, sprint: false, aimX: 0, aimY: 0, attack: false, place: false, slot: null, wheel: 0, toggleCraft: false, craftIndex: null, eat: false, interact: false };
}

export function stepGame(game, c, dt = STEP) {
  const p = game.player;
  const fx = game.effects;
  const say = (text) => logMessage(fx, text, game.time);
  game.time += dt;

  if (p.alive) {
    p.aim = Math.atan2(c.aimY - p.y, c.aimX - p.x);
    if (c.slot !== null) selectSlot(game.inventory, c.slot);
    if (c.wheel) selectSlot(game.inventory, game.inventory.selected + c.wheel);
    if (c.toggleCraft) game.craftOpen = !game.craftOpen;
    if (c.craftIndex !== null) {
      const message = craft(game.inventory, c.craftIndex);
      if (message) {
        say(message);
        if (message.startsWith('Crafted')) {
          sfx.craft();
          markFlag(game, RECIPES[c.craftIndex].out);
          floatText(fx, p.x, p.y - 30, `+ ${ITEMS[RECIPES[c.craftIndex].out].name}`, '#ffe08a');
        }
      } else say('Missing materials');
    }
    if (c.eat) {
      const message = eat(game);
      if (message) {
        sfx.eat();
        markFlag(game, 'ate');
      }
      say(message ?? 'Nothing to eat');
    }
    if (c.interact) {
      const message = tendFire(game);
      if (message) say(message);
    }
    stepPlayer(game, p, c.move, c.sprint, dt);
    if (c.place && heldItem(game.inventory) && ITEMS[heldItem(game.inventory).id].place) {
      const message = placeHeld(game, c.aimX, c.aimY);
      if (message) {
        say(message);
        if (message.startsWith('Built')) {
          sfx.build();
          burst(fx, game.random, c.aimX, c.aimY, '#9a7a52', 10, 80);
          const kind = message.includes('Campfire') ? 'campfire' : message.includes('Lantern') ? 'lantern' : 'built';
          markFlag(game, kind);
        }
      }
    } else if (c.attack) {
      const result = swing(game);
      if (result) reactToSwing(game, result, say);
    }
  }

  const wasNight = isNight(game.clock);
  if (advanceClock(game.clock, dt)) {
    game.nightsSurvived += 1;
  }
  const nowNight = isNight(game.clock);
  if (!wasNight && nowNight) {
    say('Night falls. The Gloomhounds are hunting.');
    sfx.howl();
  } else if (wasNight && !nowNight) {
    say(`Dawn of Day ${game.clock.day}. You survived.`);
    sfx.dawn();
  }
  updateWeather(game.weather, dt, game.random, game.viewW ?? 1280, game.viewH ?? 800);
  for (const m of updateStructures(game, dt)) say(m);
  game.lights = collectLights(game);
  spawnCreatures(game, dt);
  for (const hit of updateCreatures(game, dt)) {
    if (damagePlayer(p, hit.damage)) {
      sfx.hurt();
      fx.shake = Math.min(1, fx.shake + 0.55);
      burst(fx, game.random, p.x, p.y, '#e2445c', 10, 120);
      floatText(fx, p.x, p.y - 24, `-${hit.damage}`, '#ff6b6b');
    }
  }
  updateSurvival(game, dt);
  if (Math.floor(game.time * 2) !== Math.floor((game.time - dt) * 2)) regrowNodes(game);
  for (const l of game.lights) if (l.kind === 'campfire' && game.random.chance(dt * 9)) embers(fx, game.random, l.x, l.y);
  updateEffects(fx, dt);
  const goal = updateGoals(game);
  if (goal) {
    say(`Goal done: ${goal}`);
    sfx.gain();
  }
  if (!p.alive && !game.over) {
    game.over = true;
    say('You have fallen.');
    sfx.death();
  }
}

function reactToSwing(game, result, say) {
  const fx = game.effects;
  if (result.kind === 'miss') {
    sfx.swing();
    return;
  }
  if (result.kind === 'creature') {
    sfx.hit();
    fx.shake = Math.min(1, fx.shake + 0.25);
    burst(fx, game.random, result.x, result.y, result.creature.kind === 'boar' ? '#c94a4a' : '#7d6cff', 10, 130);
    if (result.killed) say(`Slew a ${result.creature.kind === 'boar' ? 'Tuskback' : result.creature.kind === 'hound' ? 'Gloomhound' : 'Ash Wraith'}`);
  } else if (result.kind === 'node') {
    const kind = result.node.kind;
    if (kind === 'rock') sfx.knock();
    else if (kind === 'tree' || kind === 'pine') sfx.chop();
    else sfx.pick();
    burst(fx, game.random, result.x, result.y - 10, NODE_COLORS[kind], 6, 80, 0.5, 2.5);
    if (result.blocked) say(result.blocked);
  }
  if (result.gained) {
    sfx.gain();
    floatText(fx, result.x, result.y - 26, `+${result.gained.count} ${ITEMS[result.gained.id].name}`);
  }
}
