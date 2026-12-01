// Short-lived feedback: wood chips, sparks, blood-ash puffs, floating "+3 Wood" text, the
// screen shake, and the message log in the corner.

export function createEffects() {
  return { particles: [], floaters: [], shake: 0, log: [] };
}

export function burst(effects, random, x, y, color, count = 8, speed = 90, life = 0.6, size = 3) {
  for (let i = 0; i < count; i += 1) {
    const a = random.range(0, Math.PI * 2);
    const s = random.range(speed * 0.3, speed);
    effects.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life, max: life, color, size: random.range(size * 0.6, size * 1.3), gravity: 220 });
  }
}

export function embers(effects, random, x, y) {
  effects.particles.push({ x: x + random.range(-6, 6), y, vx: random.range(-10, 10), vy: random.range(-60, -30), life: 1.1, max: 1.1, color: random.chance(0.5) ? '#ffb347' : '#ff6a2b', size: random.range(1.5, 3), gravity: -10 });
}

export function floatText(effects, x, y, text, color = '#fff6d8') {
  effects.floaters.push({ x, y, text, color, life: 1.2, max: 1.2 });
}

export function logMessage(effects, text, time) {
  if (!text) return;
  const last = effects.log[effects.log.length - 1];
  if (last && last.text === text) {
    last.time = time;
    return;
  }
  effects.log.push({ text, time });
  if (effects.log.length > 5) effects.log.shift();
}

export function updateEffects(effects, dt) {
  for (const p of effects.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  effects.particles = effects.particles.filter((p) => p.life > 0);
  for (const f of effects.floaters) {
    f.life -= dt;
    f.y -= 28 * dt;
  }
  effects.floaters = effects.floaters.filter((f) => f.life > 0);
  effects.shake = Math.max(0, effects.shake - dt * 2.5);
}
