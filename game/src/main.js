// Boot and the game loop. Input becomes controls each frame, the island advances in fixed 1/60 s
// steps, and the renderer paints. Screens: title, play, paused, fallen.
// ?seed=N fixes the island. ?shot=NAME stages a screenshot scene (see shots.js) instead.
import { STEP } from './config.js';
import { createGame } from './world/game.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_FALLEN, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render/renderer.js';
import { recipeAt } from './render/craftPanel.js';
import { idleControls, stepGame } from './systems/simulation.js';
import { toggleMute } from './audio/sound.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function runShot(name) {
  renderer.resize();
  const { game, screen, options } = stageShot(name, seed);
  renderer.updateCamera(game, null, 0, true);
  if (options.camera) Object.assign(game.camera, options.camera);
  let painted = 0;
  function paint() {
    renderer.draw(game, screen, options);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let game = createGame(seed);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  renderer.resize();
  renderer.updateCamera(game, null, 0, true);

  function announce(message) {
    status.textContent = message;
  }

  function readControls() {
    const c = idleControls();
    const aim = renderer.toWorld(game, input.mouse.x, input.mouse.y);
    c.aimX = aim.x;
    c.aimY = aim.y;
    c.move = input.moveVector();
    c.sprint = input.sprinting();
    for (let i = 1; i <= 8; i += 1) if (input.tapped(String(i))) c.slot = i - 1;
    c.wheel = input.mouse.wheel;
    c.toggleCraft = input.tapped('c') || input.tapped('tab');
    c.eat = input.tapped('f');
    c.interact = input.tapped('e');
    const { u } = renderer.scales();
    const over = game.craftOpen ? recipeAt(input.mouse.x, input.mouse.y, u, canvas.width, canvas.height) : -1;
    if (game.craftOpen && input.mouse.clickedLeft && over >= 0) c.craftIndex = over;
    else {
      c.attack = input.mouse.left;
      c.place = input.mouse.clickedRight;
    }
    return { c, aim, over };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    let options = {};
    if (input.tapped('m')) announce(toggleMute() ? 'Sound off' : 'Sound on');
    if (screen === SCREEN_TITLE || screen === SCREEN_FALLEN) {
      if (input.tapped(' ') || input.mouse.clickedLeft) {
        if (screen === SCREEN_FALLEN) game = createGame(Math.floor(Math.random() * 1e9));
        screen = SCREEN_PLAY;
        accumulator = 0;
        announce('You wash ashore on Emberwake. Gather wood before dusk.');
      } else {
        game.time += dt;
      }
    } else if (screen === SCREEN_PAUSED) {
      if (input.tapped('escape') || input.tapped('p')) screen = SCREEN_PLAY;
      accumulator = 0;
    } else {
      if (input.tapped('escape') || input.tapped('p')) {
        if (game.craftOpen) game.craftOpen = false;
        else screen = SCREEN_PAUSED;
      }
      const { c, aim, over } = readControls();
      options = { aim, hoverRecipe: over };
      let first = true;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        stepGame(game, c, STEP);
        if (first) {
          // One-shot actions happen once per frame, not once per step.
          Object.assign(c, { slot: null, wheel: 0, toggleCraft: false, craftIndex: null, eat: false, interact: false, place: false });
          first = false;
        }
        accumulator -= STEP;
      }
      if (game.over) {
        screen = SCREEN_FALLEN;
        announce('You have fallen.');
      }
      const log = game.effects.log[game.effects.log.length - 1];
      if (log && log.time > game.time - STEP * 2) announce(log.text);
    }
    renderer.updateCamera(game, screen === SCREEN_PLAY ? input.mouse : null, dt);
    renderer.draw(game, screen, options);
    input.endFrame();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });
  announce('Emberwake. Click or press Space to begin.');
  requestAnimationFrame(frame);
}

if (params.get('shot')) runShot(params.get('shot'));
else runGame();
