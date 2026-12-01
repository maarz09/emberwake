// Hand-drawn canvas art for everything on the island, in one storybook style: soft shadows, dark
// outlines, a warm limited palette. Each draw function paints at a world position on an already
// camera-transformed context. Glowing bits (eyes, flames) are drawn again by drawGlow* after the
// darkness so they shine at night.

const OUTLINE = '#1d1a22';

function shadow(ctx, x, y, w, h, alpha = 0.28) {
  ctx.fillStyle = `rgba(10, 12, 20, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blob(ctx, x, y, r, fill, stroke = OUTLINE, lw = 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

// ---- resource nodes ----

export function drawTree(ctx, n, time) {
  const sway = Math.sin(time * 1.3 + n.variant * 9) * 1.5 + (n.shake > 0 ? Math.sin(n.shake * 60) * 3 : 0);
  shadow(ctx, n.x + 4, n.y + 10, 22, 8);
  ctx.fillStyle = '#5b3a24';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.fillRect(n.x - 4, n.y - 8, 8, 18);
  ctx.strokeRect(n.x - 4, n.y - 8, 8, 18);
  const hue = n.variant < 0.5 ? ['#3f7a3a', '#56994a', '#79b85a'] : ['#4c7d33', '#679a3f', '#93bf56'];
  const cx = n.x + sway;
  blob(ctx, cx - 10, n.y - 18, 14, hue[0]);
  blob(ctx, cx + 10, n.y - 20, 14, hue[0]);
  blob(ctx, cx, n.y - 32, 17, hue[1]);
  ctx.fillStyle = hue[2];
  ctx.beginPath();
  ctx.arc(cx - 5, n.y - 38, 7, 0, Math.PI * 2);
  ctx.arc(cx + 9, n.y - 26, 5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPine(ctx, n, time) {
  const sway = Math.sin(time * 1.1 + n.variant * 7) * 1.2 + (n.shake > 0 ? Math.sin(n.shake * 60) * 3 : 0);
  shadow(ctx, n.x + 4, n.y + 10, 18, 7);
  ctx.fillStyle = '#4a2f1e';
  ctx.fillRect(n.x - 3, n.y - 4, 6, 14);
  const layers = [['#24503a', 22, 0], ['#2d6045', 18, -14], ['#3a7352', 13, -27]];
  for (const [color, w, dy] of layers) {
    ctx.beginPath();
    ctx.moveTo(n.x + sway * (1 - dy / 40) - w, n.y + dy);
    ctx.lineTo(n.x + sway * 1.4, n.y + dy - 26);
    ctx.lineTo(n.x + sway * (1 - dy / 40) + w, n.y + dy);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }
}

export function drawRock(ctx, n) {
  const shake = n.shake > 0 ? Math.sin(n.shake * 70) * 2 : 0;
  const x = n.x + shake;
  shadow(ctx, x + 3, n.y + 9, 18, 6);
  ctx.beginPath();
  ctx.moveTo(x - 16, n.y + 6);
  ctx.lineTo(x - 13, n.y - 8);
  ctx.lineTo(x - 3, n.y - 15);
  ctx.lineTo(x + 11, n.y - 11);
  ctx.lineTo(x + 17, n.y + 2);
  ctx.lineTo(x + 10, n.y + 9);
  ctx.lineTo(x - 10, n.y + 10);
  ctx.closePath();
  ctx.fillStyle = n.variant > 0.5 ? '#8b8a92' : '#9a948a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x - 11, n.y - 6);
  ctx.lineTo(x - 3, n.y - 12);
  ctx.lineTo(x + 6, n.y - 9);
  ctx.lineTo(x - 4, n.y - 4);
  ctx.closePath();
  ctx.fill();
  if (n.hp < 5) {
    ctx.strokeStyle = 'rgba(30,25,30,0.7)';
    ctx.beginPath();
    ctx.moveTo(x + 2, n.y - 12);
    ctx.lineTo(x - 2, n.y - 2);
    ctx.lineTo(x + 4, n.y + 5);
    ctx.stroke();
  }
}

export function drawBush(ctx, n, time) {
  const s = n.shake > 0 ? Math.sin(n.shake * 60) * 2 : 0;
  shadow(ctx, n.x + 2, n.y + 7, 14, 5);
  blob(ctx, n.x - 7 + s, n.y - 2, 9, '#3e6e3a');
  blob(ctx, n.x + 7 + s, n.y - 2, 9, '#3e6e3a');
  blob(ctx, n.x + s, n.y - 9, 10, '#4f8746');
  const berries = [[-8, -4], [5, -10], [8, 0], [-2, 1], [-4, -12]];
  for (const [bx, by] of berries) blob(ctx, n.x + bx + s, n.y + by, 3, '#c2365a', '#5a1028', 1);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(n.x + 5 + s, n.y - 11, 1.5, 1.5);
  void time;
}

export function drawReed(ctx, n, time) {
  ctx.strokeStyle = '#8f9a4a';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    const sway = Math.sin(time * 2 + n.variant * 5 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(n.x + i * 3, n.y + 6);
    ctx.quadraticCurveTo(n.x + i * 4, n.y - 6, n.x + i * 5 + sway, n.y - 16 - Math.abs(i) * -2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(n.x - 1 + Math.sin(time * 2 + n.variant * 5) * 3, n.y - 20, 3, 7);
}

export function drawEmberroot(ctx, n, time) {
  shadow(ctx, n.x, n.y + 5, 10, 4);
  const pulse = 0.6 + Math.sin(time * 3 + n.variant * 10) * 0.25;
  ctx.strokeStyle = '#3a2420';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(n.x - 8, n.y + 4);
  ctx.quadraticCurveTo(n.x - 2, n.y - 8, n.x + 2, n.y + 4);
  ctx.moveTo(n.x, n.y + 4);
  ctx.quadraticCurveTo(n.x + 6, n.y - 6, n.x + 9, n.y + 3);
  ctx.stroke();
  blob(ctx, n.x, n.y - 4, 5, `rgba(255, ${120 + pulse * 60}, 40, 1)`, '#3a1a10', 1.5);
}

export function drawNode(ctx, n, time) {
  if (n.kind === 'tree') drawTree(ctx, n, time);
  else if (n.kind === 'pine') drawPine(ctx, n, time);
  else if (n.kind === 'rock') drawRock(ctx, n);
  else if (n.kind === 'bush') drawBush(ctx, n, time);
  else if (n.kind === 'reed') drawReed(ctx, n, time);
  else if (n.kind === 'emberroot') drawEmberroot(ctx, n, time);
}

// ---- the castaway ----

export function drawPlayer(ctx, p, heldId, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.walk)) * 2 : Math.sin(time * 2) * 0.6;
  const leg = p.moving ? Math.sin(p.walk) * 4 : 0;
  const x = p.x;
  const y = p.y - bob;
  shadow(ctx, p.x, p.y + 12, 13, 5);
  if (p.hurt > 0.3) ctx.globalAlpha = 0.6 + Math.sin(time * 60) * 0.3;
  // legs
  ctx.fillStyle = '#3b2f2a';
  ctx.fillRect(x - 6, y + 4 + leg * 0.3, 5, 9 + leg * 0.4);
  ctx.fillRect(x + 1, y + 4 - leg * 0.3, 5, 9 - leg * 0.4);
  // cloak body
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 8);
  ctx.quadraticCurveTo(x - 11, y - 8, x, y - 10);
  ctx.quadraticCurveTo(x + 11, y - 8, x + 10, y + 8);
  ctx.closePath();
  ctx.fillStyle = '#3f6d8c';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.fillStyle = '#5a8fb0';
  ctx.fillRect(x - 6, y - 4, 4, 10);
  // scarf
  ctx.fillStyle = '#e8743b';
  ctx.fillRect(x - 8, y - 11, 16, 5);
  const tail = Math.sin(time * 6 + p.walk) * 3;
  ctx.beginPath();
  ctx.moveTo(x - 7 * p.facing, y - 9);
  ctx.lineTo(x - 15 * p.facing, y - 4 + tail);
  ctx.lineTo(x - 12 * p.facing, y - 1 + tail);
  ctx.closePath();
  ctx.fill();
  // head
  blob(ctx, x, y - 18, 9, '#f0c39a');
  ctx.fillStyle = '#4a2c1c';
  ctx.beginPath();
  ctx.arc(x, y - 21, 9.5, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x + 2 * p.facing - 1, y - 19, 2.5, 3);
  ctx.fillRect(x + 6 * p.facing - 1, y - 19, 2, 3);
  ctx.globalAlpha = 1;
  drawHeld(ctx, p, heldId, x, y);
}

function drawHeld(ctx, p, heldId, x, y) {
  const swingT = p.swing > 0 ? 1 - p.swing / 0.32 : 0;
  const arc = p.swing > 0 ? Math.sin(swingT * Math.PI) * 1.6 - 0.8 : 0.35;
  const angle = p.aim + arc;
  ctx.save();
  ctx.translate(x + Math.cos(p.aim) * 8, y - 4 + Math.sin(p.aim) * 6);
  ctx.rotate(angle);
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  if (heldId === 'axe' || heldId === 'pick') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(0, -2, 22, 4);
    ctx.fillStyle = heldId === 'axe' ? '#c9c4bc' : '#a7a29a';
    ctx.beginPath();
    if (heldId === 'axe') {
      ctx.moveTo(16, -2);
      ctx.lineTo(24, -10);
      ctx.lineTo(27, 2);
      ctx.lineTo(18, 3);
    } else {
      ctx.moveTo(12, -10);
      ctx.quadraticCurveTo(22, -6, 30, 6);
      ctx.lineTo(26, 6);
      ctx.quadraticCurveTo(20, -1, 12, -4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (heldId === 'spear') {
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(-6, -1.5, 40, 3);
    ctx.fillStyle = '#e8e2d0';
    ctx.beginPath();
    ctx.moveTo(34, -5);
    ctx.lineTo(46, 0);
    ctx.lineTo(34, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (heldId === 'torch') {
    ctx.fillStyle = '#6a4526';
    ctx.fillRect(0, -2, 20, 4);
    blob(ctx, 22, 0, 6, '#ffb03a', '#8a3a10', 1.5);
  } else {
    blob(ctx, 10, 0, 4, '#f0c39a', OUTLINE, 1.5);
  }
  ctx.restore();
  if (p.swing > 0.12) {
    ctx.strokeStyle = 'rgba(255, 250, 230, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 4, 30, p.aim - 0.9, p.aim + 0.9);
    ctx.stroke();
  }
}

// ---- creatures ----

function hpBar(ctx, c, y) {
  if (c.hp >= c.maxHp) return;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(c.x - 15, y, 30, 5);
  ctx.fillStyle = '#e2445c';
  ctx.fillRect(c.x - 14, y + 1, 28 * Math.max(0, c.hp / c.maxHp), 3);
}

export function drawBoar(ctx, c, time) {
  const f = c.facing;
  const step = Math.sin(c.anim * 12) * (c.state === 'chase' ? 3 : 1.5);
  shadow(ctx, c.x, c.y + 12, 18, 6);
  ctx.save();
  if (!c.alive) ctx.globalAlpha = Math.max(0, c.deathTimer * 2);
  ctx.fillStyle = '#3a2418';
  for (const lx of [-9, -3, 5, 10]) ctx.fillRect(c.x + lx, c.y + 4 + (lx % 2 ? step : -step) * 0.5, 4, 8);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 18, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = c.hurt > 0 ? '#e86a5a' : '#8a5634';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.fillStyle = '#5b3220';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(c.x + i * 5 - 3, c.y - 10);
    ctx.lineTo(c.x + i * 5, c.y - 17);
    ctx.lineTo(c.x + i * 5 + 3, c.y - 10);
    ctx.fill();
  }
  blob(ctx, c.x + 15 * f, c.y + 1, 8, c.hurt > 0 ? '#e86a5a' : '#9a6440');
  ctx.fillStyle = '#f4ecd6';
  ctx.beginPath();
  ctx.moveTo(c.x + 19 * f, c.y + 4);
  ctx.quadraticCurveTo(c.x + 26 * f, c.y + 2, c.x + 25 * f, c.y - 6);
  ctx.lineTo(c.x + 21 * f, c.y + 1);
  ctx.fill();
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(c.x + 15 * f, c.y - 3, 2.5, 2.5);
  ctx.restore();
  hpBar(ctx, c, c.y - 26);
  void time;
}

export function drawHound(ctx, c, time) {
  const f = c.facing;
  const run = Math.sin(c.anim * 16) * 3;
  shadow(ctx, c.x, c.y + 11, 17, 5, 0.35);
  ctx.save();
  if (!c.alive) ctx.globalAlpha = Math.max(0, c.deathTimer * 2);
  // wisps trailing behind
  ctx.fillStyle = 'rgba(90, 70, 160, 0.35)';
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.arc(c.x - f * (12 + i * 7), c.y - 4 + Math.sin(time * 5 + i) * 3, 6 - i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1b1530';
  ctx.fillRect(c.x - 10, c.y + 2 + run * 0.4, 4, 9);
  ctx.fillRect(c.x + 6, c.y + 2 - run * 0.4, 4, 9);
  ctx.beginPath();
  ctx.moveTo(c.x - 16 * f, c.y - 2);
  ctx.quadraticCurveTo(c.x - 4 * f, c.y - 14, c.x + 12 * f, c.y - 8);
  ctx.lineTo(c.x + 14 * f, c.y + 5);
  ctx.quadraticCurveTo(c.x, c.y + 8, c.x - 14 * f, c.y + 4);
  ctx.closePath();
  ctx.fillStyle = c.hurt > 0 ? '#8a6cff' : '#2b2148';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0a0812';
  ctx.stroke();
  // head and ears
  ctx.beginPath();
  ctx.moveTo(c.x + 8 * f, c.y - 12);
  ctx.lineTo(c.x + 12 * f, c.y - 22);
  ctx.lineTo(c.x + 15 * f, c.y - 12);
  ctx.lineTo(c.x + 24 * f, c.y - 6);
  ctx.lineTo(c.x + 14 * f, c.y);
  ctx.closePath();
  ctx.fillStyle = '#2b2148';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  hpBar(ctx, c, c.y - 30);
}

export function drawWraith(ctx, c, time) {
  const float = Math.sin(c.anim * 3) * 4;
  const y = c.y - 8 + float;
  shadow(ctx, c.x, c.y + 12, 15, 5, 0.3);
  ctx.save();
  if (!c.alive) ctx.globalAlpha = Math.max(0, c.deathTimer * 2);
  ctx.beginPath();
  ctx.moveTo(c.x - 14, y + 18);
  for (let i = 0; i <= 6; i += 1) ctx.lineTo(c.x - 14 + i * 4.7, y + 18 + (i % 2 ? -6 : 0) + Math.sin(time * 6 + i) * 2);
  ctx.quadraticCurveTo(c.x + 18, y - 10, c.x, y - 24);
  ctx.quadraticCurveTo(c.x - 18, y - 10, c.x - 14, y + 18);
  ctx.closePath();
  ctx.fillStyle = c.hurt > 0 ? '#d8d0c8' : '#6d6560';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1a1614';
  ctx.stroke();
  ctx.fillStyle = '#1a1614';
  ctx.beginPath();
  ctx.ellipse(c.x, y - 10, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  hpBar(ctx, c, y - 34);
}

export function drawCreature(ctx, c, time) {
  if (c.kind === 'boar') drawBoar(ctx, c, time);
  else if (c.kind === 'hound') drawHound(ctx, c, time);
  else drawWraith(ctx, c, time);
}

/** Eyes that shine in the dark, drawn after the darkness pass. */
export function drawCreatureGlow(ctx, c, time) {
  if (!c.alive) return;
  const f = c.facing;
  if (c.kind === 'hound') {
    ctx.fillStyle = '#7ff7ff';
    ctx.shadowColor = '#7ff7ff';
    ctx.shadowBlur = 10;
    ctx.fillRect(c.x + 15 * f - 1.5, c.y - 10, 3.5, 2.5);
    ctx.shadowBlur = 0;
  } else if (c.kind === 'wraith') {
    const y = c.y - 8 + Math.sin(c.anim * 3) * 4;
    ctx.fillStyle = '#ff8a2a';
    ctx.shadowColor = '#ff6a10';
    ctx.shadowBlur = 12;
    ctx.fillRect(c.x - 5, y - 12, 3, 3);
    ctx.fillRect(c.x + 2, y - 12, 3, 3);
    ctx.shadowBlur = 0;
  }
  void time;
}

// ---- structures ----

export function drawCampfire(ctx, s, time) {
  shadow(ctx, s.x, s.y + 8, 16, 5);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    blob(ctx, s.x + Math.cos(a) * 12, s.y + 2 + Math.sin(a) * 6, 4, '#8a857c', OUTLINE, 1.5);
  }
  ctx.strokeStyle = '#4a2c18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s.x - 10, s.y + 4);
  ctx.lineTo(s.x + 8, s.y - 4);
  ctx.moveTo(s.x + 10, s.y + 4);
  ctx.lineTo(s.x - 8, s.y - 4);
  ctx.stroke();
  if (s.fuel > 0) drawFlame(ctx, s.x, s.y - 2, 1 + Math.min(1, s.fuel / 60) * 0.4, time + s.flicker);
}

function drawFlame(ctx, x, y, scale, t) {
  const layers = [['#ff5a1f', 12], ['#ffa531', 8.5], ['#fff1a8', 4.5]];
  for (const [color, w] of layers) {
    const h = w * 2.2 * scale + Math.sin(t * 13 + w) * 2;
    ctx.beginPath();
    ctx.moveTo(x - w * scale, y);
    ctx.quadraticCurveTo(x - w * 0.6 * scale, y - h * 0.6, x + Math.sin(t * 9) * 2, y - h);
    ctx.quadraticCurveTo(x + w * 0.6 * scale, y - h * 0.6, x + w * scale, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function drawWall(ctx, s, size) {
  const shake = s.shake > 0 ? Math.sin(s.shake * 80) * 2 : 0;
  const x = s.x - size / 2 + shake;
  const y = s.y - size / 2;
  ctx.fillStyle = 'rgba(10,12,20,0.3)';
  ctx.fillRect(x + 3, y + size - 4, size, 7);
  const postW = size / 4;
  for (let i = 0; i < 4; i += 1) {
    const px = x + i * postW;
    const top = y - 12 + (i % 2) * 4;
    const bottom = y + size;
    ctx.fillStyle = i % 2 ? '#8a5a32' : '#a5713f';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, bottom);
    ctx.lineTo(px, top + 6);
    ctx.lineTo(px + postW / 2, top);
    ctx.lineTo(px + postW, top + 6);
    ctx.lineTo(px + postW, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(x, y + 6, size, 3);
  ctx.fillRect(x, y + size - 8, size, 3);
  if (s.hp < s.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x + 2, y - 20, size - 4, 4);
    ctx.fillStyle = '#e0b050';
    ctx.fillRect(x + 2, y - 20, (size - 4) * (s.hp / s.maxHp), 4);
  }
}

export function drawSpikes(ctx, s) {
  ctx.fillStyle = '#4a3a22';
  ctx.fillRect(s.x - 14, s.y + 2, 28, 6);
  ctx.fillStyle = '#d8cfb0';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i += 1) {
    const px = s.x - 12 + i * 6;
    ctx.beginPath();
    ctx.moveTo(px - 3, s.y + 4);
    ctx.lineTo(px, s.y - 10 + (i % 2) * 4);
    ctx.lineTo(px + 3, s.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function drawLantern(ctx, s, time) {
  shadow(ctx, s.x, s.y + 10, 10, 4);
  ctx.fillStyle = '#3a3036';
  ctx.fillRect(s.x - 2, s.y - 20, 4, 30);
  ctx.fillRect(s.x - 8, s.y - 32, 16, 3);
  ctx.fillStyle = '#6a6470';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.fillRect(s.x - 7, s.y - 30, 14, 14);
  ctx.strokeRect(s.x - 7, s.y - 30, 14, 14);
  ctx.fillStyle = `rgba(255, ${170 + Math.sin(time * 4) * 30}, 60, 1)`;
  ctx.fillRect(s.x - 4, s.y - 27, 8, 8);
}

export function drawStructure(ctx, s, time, tile) {
  if (s.kind === 'campfire') drawCampfire(ctx, s, time);
  else if (s.kind === 'wall') drawWall(ctx, s, tile);
  else if (s.kind === 'spikes') drawSpikes(ctx, s);
  else if (s.kind === 'lantern') drawLantern(ctx, s, time);
}

/** Flames and lantern cores again over the darkness, so they burn bright at night. */
export function drawStructureGlow(ctx, s, time) {
  if (s.kind === 'campfire' && s.fuel > 0) drawFlame(ctx, s.x, s.y - 2, 1 + Math.min(1, s.fuel / 60) * 0.4, time + s.flicker);
  if (s.kind === 'lantern') {
    ctx.fillStyle = '#ffd27a';
    ctx.shadowColor = '#ffa030';
    ctx.shadowBlur = 16;
    ctx.fillRect(s.x - 4, s.y - 27, 8, 8);
    ctx.shadowBlur = 0;
  }
}

// ---- item icons for the HUD ----

export function drawItemIcon(ctx, id, x, y, size) {
  const s = size / 32;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 2;
  ctx.strokeStyle = OUTLINE;
  switch (id) {
    case 'wood':
      ctx.fillStyle = '#9c6a3c';
      ctx.save();
      ctx.rotate(-0.5);
      ctx.fillRect(-12, -5, 24, 10);
      ctx.strokeRect(-12, -5, 24, 10);
      ctx.restore();
      blob(ctx, 9, -5, 5, '#d8b07a', OUTLINE, 2);
      break;
    case 'stone':
      blob(ctx, -4, 3, 9, '#9a948a');
      blob(ctx, 6, -3, 7, '#b0aaa0');
      break;
    case 'berry':
      blob(ctx, -5, 3, 6, '#c2365a');
      blob(ctx, 5, 4, 6, '#a82a4c');
      blob(ctx, 0, -5, 6, '#d0406a');
      ctx.fillStyle = '#4f8746';
      ctx.fillRect(-2, -14, 4, 6);
      break;
    case 'fiber':
      ctx.strokeStyle = '#c8c27a';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 3, 12);
        ctx.quadraticCurveTo(i * 5, 0, i * 6, -12);
        ctx.stroke();
      }
      break;
    case 'ember':
      blob(ctx, 0, 0, 9, '#ff7a2a', '#5a1a08');
      blob(ctx, -2, -2, 4, '#ffe08a', null);
      break;
    case 'meat':
    case 'cooked':
      ctx.fillStyle = '#f4ecd6';
      ctx.fillRect(4, 4, 10, 4);
      blob(ctx, -3, -2, 10, id === 'meat' ? '#d0605a' : '#8a4a26');
      blob(ctx, -5, -5, 4, id === 'meat' ? '#f0a0a0' : '#c07a40', null);
      break;
    case 'axe':
    case 'pick':
    case 'spear':
    case 'torch': {
      ctx.rotate(-Math.PI / 4);
      ctx.translate(-14, 0);
      const fake = { aim: 0, swing: 0 };
      void fake;
      ctx.fillStyle = id === 'torch' ? '#6a4526' : '#7a5230';
      ctx.fillRect(0, -2.5, id === 'spear' ? 28 : 22, 5);
      ctx.fillStyle = id === 'axe' ? '#c9c4bc' : '#a7a29a';
      ctx.beginPath();
      if (id === 'axe') {
        ctx.moveTo(15, -2);
        ctx.lineTo(24, -12);
        ctx.lineTo(28, 3);
        ctx.lineTo(17, 3);
      } else if (id === 'pick') {
        ctx.moveTo(12, -12);
        ctx.quadraticCurveTo(22, -6, 30, 8);
        ctx.lineTo(25, 8);
        ctx.quadraticCurveTo(19, -1, 12, -5);
      } else if (id === 'spear') {
        ctx.fillStyle = '#e8e2d0';
        ctx.moveTo(26, -6);
        ctx.lineTo(36, 0);
        ctx.lineTo(26, 6);
      }
      ctx.closePath();
      if (id !== 'torch') {
        ctx.fill();
        ctx.stroke();
      } else {
        blob(ctx, 24, 0, 7, '#ffb03a', '#8a3a10', 2);
      }
      break;
    }
    case 'campfire':
      for (let i = 0; i < 5; i += 1) blob(ctx, -10 + i * 5, 8, 3.5, '#8a857c', OUTLINE, 1);
      drawFlame(ctx, 0, 6, 0.9, 1.3);
      break;
    case 'wall':
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = i % 2 ? '#8a5a32' : '#9c6a3c';
        ctx.fillRect(-12 + i * 8, -10, 8, 22);
        ctx.strokeRect(-12 + i * 8, -10, 8, 22);
      }
      break;
    case 'spikes':
      ctx.fillStyle = '#d8cfb0';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-12 + i * 7, 10);
        ctx.lineTo(-9 + i * 7, -10);
        ctx.lineTo(-5 + i * 7, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    case 'lantern':
      ctx.fillStyle = '#6a6470';
      ctx.fillRect(-8, -10, 16, 18);
      ctx.strokeRect(-8, -10, 16, 18);
      ctx.fillStyle = '#ffc86a';
      ctx.fillRect(-4, -6, 8, 10);
      break;
    default:
      blob(ctx, 0, 0, 8, '#ccc');
  }
  ctx.restore();
}
