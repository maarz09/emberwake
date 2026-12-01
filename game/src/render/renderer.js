// Draws a frame: the camera (it leads toward the mouse and toward hunters, so danger shows before
// it arrives), the painted ground and water, y-sorted nodes, structures, creatures and the
// castaway, a ghost of the structure about to be built, particles, then lighting, glowing eyes and
// flames, weather, floating text, the HUD and any overlay screen.
import { ITEMS, TILE } from '../config.js';
import { drawCreature, drawCreatureGlow, drawNode, drawPlayer, drawStructure, drawStructureGlow } from './sprites.js';
import { drawWater, paintTerrain } from './terrainPainter.js';
import { createLighting, drawLighting, drawWeather } from './lighting.js';
import { drawClock, drawGoal, drawHotbar, drawLog, drawThreats, drawVitals, text } from './hud.js';
import { drawCraftPanel } from './craftPanel.js';
import { drawFallen, drawPaused, drawTitle } from './screens.js';
import { canPlace, snap } from '../systems/building.js';
import { heldItem } from '../systems/inventory.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FALLEN = 'fallen';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lighting = createLighting();
  let groundFor = null;
  let ground = null;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  /** Scale of world pixels to screen pixels, and of the HUD. */
  function scales() {
    const h = canvas.height;
    const w = canvas.width;
    return { zoom: Math.max(0.8, h / 440), u: Math.max(0.6, Math.min(h / 700, w / 1120)) };
  }

  function updateCamera(game, mouse, dt, snapNow = false) {
    const { zoom } = scales();
    const p = game.player;
    let tx = p.x;
    let ty = p.y;
    if (mouse) {
      tx += ((mouse.x - canvas.width / 2) / zoom) * 0.18;
      ty += ((mouse.y - canvas.height / 2) / zoom) * 0.18;
    }
    const hunters = game.creatures.filter((c) => c.alive && c.state === 'chase');
    if (hunters.length > 0) {
      let hx = 0;
      let hy = 0;
      for (const c of hunters) {
        hx += c.x;
        hy += c.y;
      }
      tx += (hx / hunters.length - p.x) * 0.2;
      ty += (hy / hunters.length - p.y) * 0.2;
    }
    const k = snapNow ? 1 : Math.min(1, dt * 5);
    game.camera.x += (tx - game.camera.x) * k;
    game.camera.y += (ty - game.camera.y) * k;
  }

  function draw(game, screen, options = {}) {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    const { zoom, u } = scales();
    game.viewW = w;
    game.viewH = h;
    if (groundFor !== game.terrain) {
      ground = paintTerrain(game.terrain, game.seed);
      groundFor = game.terrain;
    }
    const shake = game.effects.shake * 6;
    const camX = game.camera.x + (shake ? Math.sin(game.time * 80) * shake : 0);
    const camY = game.camera.y + (shake ? Math.cos(game.time * 70) * shake : 0);
    const view = { x: camX - w / zoom / 2, y: camY - h / zoom / 2, w: w / zoom, h: h / zoom };
    const toScreen = (x, y) => ({ x: (x - view.x) * zoom, y: (y - view.y) * zoom });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1c4870';
    ctx.fillRect(0, 0, w, h);
    ctx.setTransform(zoom, 0, 0, zoom, -view.x * zoom, -view.y * zoom);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(ground, view.x, view.y, view.w, view.h, view.x, view.y, view.w, view.h);
    drawWater(ctx, game.terrain, view, game.time);

    // Ghost of the structure the castaway is about to build.
    const held = heldItem(game.inventory);
    if (screen === SCREEN_PLAY && held && ITEMS[held.id].place && options.aim) {
      const spot = snap(options.aim.x, options.aim.y);
      const ok = canPlace(game, spot.x, spot.y);
      ctx.fillStyle = ok ? 'rgba(140, 255, 140, 0.25)' : 'rgba(255, 90, 90, 0.25)';
      ctx.strokeStyle = ok ? 'rgba(170, 255, 170, 0.9)' : 'rgba(255, 120, 120, 0.9)';
      ctx.lineWidth = 2;
      ctx.fillRect(spot.x - TILE / 2, spot.y - TILE / 2, TILE, TILE);
      ctx.strokeRect(spot.x - TILE / 2, spot.y - TILE / 2, TILE, TILE);
    }

    const margin = 80;
    const inView = (o) => o.x > view.x - margin && o.x < view.x + view.w + margin && o.y > view.y - margin && o.y < view.y + view.h + margin * 1.5;
    const drawables = [];
    for (const s of game.structures) if (inView(s)) drawables.push({ y: s.y + (s.kind === 'wall' ? TILE / 2 : 4), draw: () => drawStructure(ctx, s, game.time, TILE) });
    for (const n of game.nodes) if (n.alive && inView(n)) drawables.push({ y: n.y + 8, draw: () => drawNode(ctx, n, game.time) });
    for (const c of game.creatures) if (inView(c)) drawables.push({ y: c.y + 10, draw: () => drawCreature(ctx, c, game.time) });
    if (game.player.alive || screen === SCREEN_FALLEN) {
      drawables.push({ y: game.player.y + 12, draw: () => drawPlayer(ctx, game.player, held?.id ?? null, game.time) });
    }
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    for (const p of game.effects.particles) {
      if (p.gravity < 0) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Lighting and glow.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawLighting(ctx, lighting, game, toScreen, zoom, w, h);
    ctx.setTransform(zoom, 0, 0, zoom, -view.x * zoom, -view.y * zoom);
    for (const s of game.structures) if (inView(s)) drawStructureGlow(ctx, s, game.time);
    for (const c of game.creatures) if (inView(c)) drawCreatureGlow(ctx, c, game.time);
    for (const p of game.effects.particles) {
      if (p.gravity >= 0) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawWeather(ctx, game.weather, w, h);

    // Name tags over whatever is hunting the castaway.
    const tagNames = { boar: 'Tuskback', hound: 'Gloomhound', wraith: 'Ash Wraith' };
    for (const c of game.creatures) {
      if (!c.alive || c.state !== 'chase' || !inView(c)) continue;
      const s = toScreen(c.x, c.y - (c.kind === 'wraith' ? 50 : 36));
      text(ctx, tagNames[c.kind], s.x, s.y, 12 * u, c.kind === 'hound' ? '#c8b8ff' : c.kind === 'wraith' ? '#ffb07a' : '#ffb0a0', 'center');
    }

    for (const f of game.effects.floaters) {
      const s = toScreen(f.x, f.y);
      ctx.globalAlpha = Math.min(1, f.life / 0.4);
      text(ctx, f.text, s.x, s.y, 16 * u, f.color, 'center');
    }
    ctx.globalAlpha = 1;

    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, u, w, h, game.time);
      return;
    }
    drawVitals(ctx, game, u);
    drawGoal(ctx, game, u);
    drawClock(ctx, game, u, w);
    drawThreats(ctx, game, u, w, h, toScreen);
    drawHotbar(ctx, game, u, w, h);
    drawLog(ctx, game, u, h);
    if (game.craftOpen) drawCraftPanel(ctx, game, u, w, h, options.hoverRecipe ?? -1);
    if (screen === SCREEN_PAUSED) drawPaused(ctx, u, w, h);
    if (screen === SCREEN_FALLEN) drawFallen(ctx, game, u, w, h);
  }

  /** Screen pixels to world coordinates. */
  function toWorld(game, sx, sy) {
    const { zoom } = scales();
    return { x: game.camera.x + (sx - canvas.width / 2) / zoom, y: game.camera.y + (sy - canvas.height / 2) / zoom };
  }

  return { draw, updateCamera, toWorld, scales, resize };
}
