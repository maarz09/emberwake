// The HUD, drawn in screen space in the same carved-wood-and-parchment style as the world: vital
// bars (health, hunger, warmth, stamina), the day/night dial, weather and threat warnings, the
// current goal, the hotbar, the message log, and arrows pointing at danger beyond the screen.
import { HOTBAR_SIZE, ITEMS, PLAYER } from '../config.js';
import { dayFraction, phaseName, secondsToChange, isNight } from '../world/dayNight.js';
import { currentGoal, goalProgress } from '../systems/goals.js';
import { drawItemIcon } from './sprites.js';

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const PANEL = 'rgba(28, 22, 20, 0.78)';
const RIM = '#c99a5b';

export function panel(ctx, x, y, w, h, r = 10) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = RIM;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = '#fff6e0', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 5);
  ctx.strokeStyle = 'rgba(15, 10, 8, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, value, max, color, dark, label, icon, u) {
  const k = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  if (k > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(h, w * k), h, h / 2);
    ctx.fill();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = k < 0.25 ? '#ff5a4a' : 'rgba(255, 230, 190, 0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.stroke();
  icon(ctx, x - 16 * u, y + h / 2, 9 * u);
  text(ctx, label, x + 10 * u, y + h / 2 + 1, 13 * u, '#fff6e0', 'left');
  text(ctx, `${Math.ceil(value)}`, x + w - 10 * u, y + h / 2 + 1, 13 * u, '#fff6e0', 'right');
}

function heartIcon(ctx, x, y, r) {
  ctx.fillStyle = '#ff4d5e';
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r);
  ctx.fill();
  ctx.strokeStyle = '#2a1010';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function foodIcon(ctx, x, y, r) {
  ctx.fillStyle = '#f4ecd6';
  ctx.fillRect(x + r * 0.2, y + r * 0.2, r * 0.9, r * 0.35);
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.1, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1510';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function flameIcon(ctx, x, y, r) {
  ctx.fillStyle = '#ffb83a';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.7, y + r * 0.7);
  ctx.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.1);
  ctx.quadraticCurveTo(x + r, y - r * 0.2, x + r * 0.7, y + r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a1a08';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function boltIcon(ctx, x, y, r) {
  ctx.fillStyle = '#9be36a';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.2, y - r);
  ctx.lineTo(x - r * 0.6, y + r * 0.15);
  ctx.lineTo(x, y + r * 0.15);
  ctx.lineTo(x - r * 0.2, y + r);
  ctx.lineTo(x + r * 0.6, y - r * 0.15);
  ctx.lineTo(x, y - r * 0.15);
  ctx.closePath();
  ctx.fill();
}

export function drawVitals(ctx, game, u) {
  const p = game.player;
  const x = 16 * u;
  const y = 14 * u;
  panel(ctx, x, y, 300 * u, 132 * u);
  const bx = x + 38 * u;
  const w = 248 * u;
  const h = 22 * u;
  bar(ctx, bx, y + 12 * u, w, h, p.health, PLAYER.maxHealth, '#ff6b6b', '#b8283a', 'HEALTH', heartIcon, u);
  bar(ctx, bx, y + 42 * u, w, h, p.hunger, PLAYER.maxHunger, '#ffb05a', '#c0601e', 'HUNGER', foodIcon, u);
  bar(ctx, bx, y + 72 * u, w, h, p.warmth, PLAYER.maxWarmth, '#ffe07a', '#4a8ad0', 'WARMTH', flameIcon, u);
  bar(ctx, bx, y + 102 * u, w, 14 * u, p.stamina, PLAYER.maxStamina, '#b8f07a', '#4a9a3a', '', boltIcon, u);
}

export function drawGoal(ctx, game, u) {
  const x = 16 * u;
  const y = 154 * u;
  const prog = goalProgress(game);
  const label = currentGoal(game);
  ctx.font = `700 14px ${FONT}`;
  const w = Math.max(300 * u, (ctx.measureText(label).width + 40) * u);
  panel(ctx, x, y, w, 50 * u, 8 * u);
  text(ctx, `GOAL ${Math.min(prog.done + 1, prog.total)}/${prog.total}`, x + 12 * u, y + 15 * u, 11 * u, RIM);
  text(ctx, label, x + 12 * u, y + 34 * u, 14 * u, '#fff6e0');
  if (game.time - game.goals.doneAt < 3) {
    text(ctx, `✔ ${game.goals.justDone}`, x + 12 * u, y + 66 * u, 13 * u, '#a8f07a');
  }
}

export function drawClock(ctx, game, u, w) {
  const cx = w / 2;
  const cy = 52 * u;
  const r = 34 * u;
  const dx = cx - 105 * u;
  panel(ctx, cx - 150 * u, 12 * u, 300 * u, 82 * u, 14 * u);
  // dial: day arc gold, night arc indigo, a marker for now
  const f = dayFraction(game.clock);
  const dial = (a0, a1, color) => {
    ctx.beginPath();
    ctx.arc(dx, cy, r * 0.9, a0, a1);
    ctx.lineWidth = 9 * u;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  const start = -Math.PI / 2;
  dial(start, start + Math.PI * 2 * 0.62, '#f0c050');
  dial(start + Math.PI * 2 * 0.62, start + Math.PI * 2 * 0.95, '#3a3f8a');
  dial(start + Math.PI * 2 * 0.95, start + Math.PI * 2, '#c07a90');
  const a = start + Math.PI * 2 * f;
  const mx = dx + Math.cos(a) * r * 0.9;
  const my = cy + Math.sin(a) * r * 0.9;
  if (isNight(game.clock)) {
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(mx, my, 8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3f8a';
    ctx.beginPath();
    ctx.arc(mx + 3 * u, my - 2 * u, 6.5 * u, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd04a';
    ctx.shadowColor = '#ffb020';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(mx, my, 8 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  const phase = phaseName(game.clock);
  const tx = cx - 58 * u;
  text(ctx, `DAY ${game.clock.day}`, tx, cy - 14 * u, 22 * u, '#fff6e0');
  text(ctx, phase.toUpperCase(), cx + 136 * u, cy - 14 * u, 18 * u, isNight(game.clock) ? '#a8b4ff' : '#ffd27a', 'right', 800);
  const secs = Math.ceil(secondsToChange(game.clock));
  const next = isNight(game.clock) ? 'Dawn' : 'Nightfall';
  text(ctx, `${next} in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, tx, cy + 15 * u, 13 * u, '#e8d8c0');
  text(ctx, game.weather.kind, cx + 136 * u, cy + 15 * u, 13 * u, game.weather.kind === 'Ashfall' ? '#ff9a5a' : game.weather.kind === 'Rain' ? '#9fd0ff' : '#fff0a0', 'right');
}

/** Threat banner (top right) and red arrows at the screen edge toward hunters off screen. */
export function drawThreats(ctx, game, u, w, h, toScreen) {
  const hunters = game.creatures.filter((c) => c.alive && (c.state === 'chase' || c.state === 'wary'));
  const names = { boar: 'Tuskback', hound: 'Gloomhound', wraith: 'Ash Wraith' };
  if (hunters.length > 0) {
    const counts = {};
    for (const c of hunters) counts[c.kind] = (counts[c.kind] ?? 0) + 1;
    const label = `${Object.entries(counts).map(([k, n]) => `${n} ${names[k]}${n > 1 ? 's' : ''}`).join(', ')} hunting you`;
    const pulse = 0.8 + Math.sin(game.time * 6) * 0.2;
    ctx.font = `700 ${14 * u}px ${FONT}`;
    const bw = ctx.measureText(label).width + 28 * u;
    ctx.globalAlpha = pulse;
    panel(ctx, w - bw - 16 * u, 14 * u, bw, 48 * u, 10 * u);
    ctx.globalAlpha = 1;
    text(ctx, '⚠ THREAT', w - bw - 2 * u, 28 * u, 12 * u, '#ff7a6a');
    text(ctx, label, w - bw - 2 * u, 47 * u, 14 * u, '#ffd0c0');
  }
  for (const c of hunters) {
    const s = toScreen(c.x, c.y);
    if (s.x > 20 && s.x < w - 20 && s.y > 20 && s.y < h - 20) continue;
    const cx = Math.max(30 * u, Math.min(w - 30 * u, s.x));
    const cy = Math.max(240 * u, Math.min(h - 130 * u, s.y));
    const ang = Math.atan2(s.y - h / 2, s.x - w / 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = c.kind === 'hound' ? '#9a7aff' : c.kind === 'wraith' ? '#ff8a3a' : '#ff5a4a';
    ctx.strokeStyle = '#1a0808';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14 * u, 0);
    ctx.lineTo(-8 * u, -10 * u);
    ctx.lineTo(-4 * u, 0);
    ctx.lineTo(-8 * u, 10 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawHotbar(ctx, game, u, w, h) {
  const size = 58 * u;
  const gap = 8 * u;
  const total = HOTBAR_SIZE * size + (HOTBAR_SIZE - 1) * gap;
  const x0 = (w - total) / 2;
  const y = h - size - 18 * u;
  panel(ctx, x0 - 12 * u, y - 12 * u, total + 24 * u, size + 24 * u, 12 * u);
  for (let i = 0; i < HOTBAR_SIZE; i += 1) {
    const x = x0 + i * (size + gap);
    const slot = game.inventory.slots[i];
    const selected = i === game.inventory.selected;
    ctx.fillStyle = selected ? 'rgba(255, 200, 110, 0.32)' : 'rgba(255, 240, 220, 0.08)';
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, 8 * u);
    ctx.fill();
    ctx.lineWidth = selected ? 3 * u : 1.5;
    ctx.strokeStyle = selected ? '#ffd27a' : 'rgba(201, 154, 91, 0.6)';
    ctx.stroke();
    text(ctx, `${i + 1}`, x + 7 * u, y + 10 * u, 11 * u, 'rgba(255, 240, 220, 0.7)');
    if (slot) {
      drawItemIcon(ctx, slot.id, x + size / 2, y + size / 2, size * 0.72);
      if (slot.count > 1) text(ctx, `${slot.count}`, x + size - 6 * u, y + size - 10 * u, 15 * u, '#fff6e0', 'right');
    }
  }
  const held = game.inventory.slots[game.inventory.selected];
  if (held) {
    const def = ITEMS[held.id];
    const hint = def.place ? 'Right-click to build' : def.food ? 'F to eat' : def.light ? 'Keeps Gloomhounds back' : def.damage ? 'Left-click to strike' : '';
    text(ctx, `${def.name}${hint ? `  ·  ${hint}` : ''}`, w / 2, y - 26 * u, 15 * u, '#fff6e0', 'center');
  }
  text(ctx, 'C Craft   F Eat   E Fire   Shift Sprint', w / 2 + total / 2 + 24 * u, h - 14 * u, 11 * u, 'rgba(255, 240, 220, 0.65)', 'left');
}

export function drawLog(ctx, game, u, h) {
  const x = 18 * u;
  let y = h - 30 * u;
  const lines = game.effects.log.slice(-4).reverse();
  for (const line of lines) {
    const age = game.time - line.time;
    if (age > 8) continue;
    ctx.globalAlpha = Math.min(1, (8 - age) / 2);
    text(ctx, line.text, x, y, 14 * u, '#fff1d6');
    y -= 22 * u;
  }
  ctx.globalAlpha = 1;
}
