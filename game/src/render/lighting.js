// Night lighting: a darkness layer tinted by the hour, with soft holes cut by fires, lanterns and
// the torch, then a warm additive glow around each flame. During the day it only adds the golden
// hour wash.
import { darkness, goldenHour, nightTint } from '../world/dayNight.js';

export function createLighting() {
  const layer = document.createElement('canvas');
  return { layer, ctx: layer.getContext('2d') };
}

/** Paints the darkness over the screen. `toScreen(x, y)` maps world to screen pixels. */
export function drawLighting(ctx, lighting, game, toScreen, zoom, w, h) {
  const dark = darkness(game.clock) + (game.weather.kind === 'Rain' ? game.weather.intensity * 0.12 : 0) + (game.weather.kind === 'Ashfall' ? game.weather.intensity * 0.18 : 0);
  const gold = goldenHour(game.clock);
  if (gold) {
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, w, h);
  }
  if (dark <= 0.01) return;
  const { layer } = lighting;
  if (layer.width !== w || layer.height !== h) {
    layer.width = w;
    layer.height = h;
  }
  const lc = lighting.ctx;
  const [r, g, b] = nightTint(game.clock);
  lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, w, h);
  lc.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.9, dark)})`;
  lc.fillRect(0, 0, w, h);
  lc.globalCompositeOperation = 'destination-out';
  // The castaway always sees a little around them.
  const p = toScreen(game.player.x, game.player.y);
  cutHole(lc, p.x, p.y, 70 * zoom, 0.55);
  for (const l of game.lights) {
    const s = toScreen(l.x, l.y);
    cutHole(lc, s.x, s.y, l.radius * zoom, 1);
  }
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(layer, 0, 0);
  // Warm glow on top.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const l of game.lights) {
    const s = toScreen(l.x, l.y);
    const rad = l.radius * zoom * 0.75;
    const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad);
    const a = Math.min(0.2, dark * 0.22 + 0.03);
    grad.addColorStop(0, `rgba(255, 150, 60, ${a})`);
    grad.addColorStop(0.5, `rgba(255, 110, 40, ${a * 0.4})`);
    grad.addColorStop(1, 'rgba(255, 90, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(s.x - rad, s.y - rad, rad * 2, rad * 2);
  }
  ctx.restore();
}

function cutHole(lc, x, y, radius, strength) {
  const grad = lc.createRadialGradient(x, y, radius * 0.15, x, y, radius);
  grad.addColorStop(0, `rgba(0,0,0,${strength})`);
  grad.addColorStop(0.6, `rgba(0,0,0,${strength * 0.75})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  lc.fillStyle = grad;
  lc.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Rain streaks or drifting ash in screen space. */
export function drawWeather(ctx, weather, w, h) {
  if (weather.intensity < 0.02) return;
  if (weather.kind === 'Rain') {
    ctx.strokeStyle = `rgba(190, 215, 255, ${0.35 * weather.intensity + 0.1})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const d of weather.drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + weather.wind * 10, d.y + d.size);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(40, 60, 90, ${0.12 * weather.intensity})`;
    ctx.fillRect(0, 0, w, h);
  } else if (weather.kind === 'Ashfall') {
    ctx.fillStyle = `rgba(110, 90, 90, ${0.16 * weather.intensity})`;
    ctx.fillRect(0, 0, w, h);
    for (const d of weather.drops) {
      ctx.fillStyle = d.size > 3 ? 'rgba(255, 140, 60, 0.8)' : 'rgba(200, 190, 185, 0.7)';
      ctx.fillRect(d.x, d.y, d.size, d.size);
    }
  }
}
