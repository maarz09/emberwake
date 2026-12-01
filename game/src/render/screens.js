// Full-screen overlays: the title card with how to play, the pause card, and the fallen screen
// with the run's record.
import { panel, text } from './hud.js';

export function drawTitle(ctx, u, w, h, time) {
  ctx.fillStyle = 'rgba(12, 10, 24, 0.55)';
  ctx.fillRect(0, 0, w, h);
  const glow = 0.8 + Math.sin(time * 2) * 0.2;
  ctx.shadowColor = `rgba(255, 140, 40, ${glow})`;
  ctx.shadowBlur = 30 * u;
  text(ctx, 'EMBERWAKE', w / 2, h * 0.3, 84 * u, '#ffcf7a', 'center', 800);
  ctx.shadowBlur = 0;
  text(ctx, 'Keep the fire alive. Outlast the Gloom.', w / 2, h * 0.3 + 58 * u, 22 * u, '#f6e6d0', 'center', 600);
  const pw = 560 * u;
  const ph = 190 * u;
  panel(ctx, (w - pw) / 2, h * 0.47, pw, ph, 14 * u);
  const lines = [
    ['WASD', 'move    Shift sprint'],
    ['Left click', 'gather / strike toward the mouse'],
    ['Right click', 'build the held structure'],
    ['C  F  E', 'craft   eat   feed or cook at a fire'],
    ['1-8 / wheel', 'choose a hotbar slot     M mute'],
  ];
  lines.forEach(([k, v], i) => {
    const y = h * 0.47 + 32 * u + i * 31 * u;
    text(ctx, k, w / 2 - 70 * u, y, 17 * u, '#ffd27a', 'right');
    text(ctx, v, w / 2 - 50 * u, y, 17 * u, '#fff6e0', 'left', 600);
  });
  const blink = Math.sin(time * 4) > -0.3;
  if (blink) text(ctx, 'Click or press Space to wash ashore', w / 2, h * 0.47 + ph + 40 * u, 22 * u, '#ffffff', 'center');
}

export function drawPaused(ctx, u, w, h) {
  ctx.fillStyle = 'rgba(10, 8, 20, 0.55)';
  ctx.fillRect(0, 0, w, h);
  text(ctx, 'PAUSED', w / 2, h / 2 - 10 * u, 56 * u, '#ffd27a', 'center', 800);
  text(ctx, 'Press Esc or P to return', w / 2, h / 2 + 40 * u, 20 * u, '#fff6e0', 'center', 600);
}

export function drawFallen(ctx, game, u, w, h) {
  ctx.fillStyle = 'rgba(30, 6, 10, 0.62)';
  ctx.fillRect(0, 0, w, h);
  text(ctx, 'YOU HAVE FALLEN', w / 2, h * 0.34, 64 * u, '#ff8a7a', 'center', 800);
  const pw = 460 * u;
  panel(ctx, (w - pw) / 2, h * 0.42, pw, 170 * u, 14 * u);
  const stats = [
    ['Days survived', `${game.clock.day - 1}`],
    ['Nights endured', `${game.nightsSurvived}`],
    ['Creatures slain', `${game.player.kills}`],
    ['Structures standing', `${game.structures.length}`],
  ];
  stats.forEach(([k, v], i) => {
    const y = h * 0.42 + 34 * u + i * 34 * u;
    text(ctx, k, w / 2 - 20 * u, y, 19 * u, '#e8d8c0', 'right', 600);
    text(ctx, v, w / 2 + 20 * u, y, 22 * u, '#ffd27a', 'left');
  });
  text(ctx, 'Press Space to wash ashore again', w / 2, h * 0.42 + 210 * u, 20 * u, '#ffffff', 'center');
}
