// Weather on the island: clear, drizzle, ashstorm. Rain cools the castaway and dims fires;
// ashstorms roll in from the ashfields and bring wraiths. Weather changes every so often,
// and the HUD names it.
export const CLEAR = 'Clear';
export const RAIN = 'Rain';
export const ASHFALL = 'Ashfall';

export function createWeather() {
  return { kind: CLEAR, intensity: 0, target: 0, timer: 70, drops: [], wind: 0.35 };
}

export function updateWeather(weather, dt, random, viewW, viewH) {
  weather.timer -= dt;
  if (weather.timer <= 0) {
    const roll = random.next();
    weather.kind = roll < 0.45 ? CLEAR : roll < 0.8 ? RAIN : ASHFALL;
    weather.target = weather.kind === CLEAR ? 0 : random.range(0.5, 1);
    weather.timer = random.range(50, 110);
    weather.wind = random.range(-0.6, 0.6);
  }
  weather.intensity += (weather.target - weather.intensity) * Math.min(1, dt * 0.4);
  fillDrops(weather, random, viewW, viewH);
  for (const d of weather.drops) {
    d.x += (d.vx + weather.wind * 120) * dt;
    d.y += d.vy * dt;
    if (d.y > viewH + 10 || d.x < -40 || d.x > viewW + 40) resetDrop(d, weather, random, viewW, false);
  }
}

function fillDrops(weather, random, viewW, viewH) {
  const wanted = Math.floor(weather.intensity * (weather.kind === ASHFALL ? 160 : 260));
  while (weather.drops.length < wanted) {
    const d = {};
    resetDrop(d, weather, random, viewW, true, viewH);
    weather.drops.push(d);
  }
  if (weather.drops.length > wanted) weather.drops.length = wanted;
}

function resetDrop(d, weather, random, viewW, anywhere, viewH = 0) {
  d.x = random.range(-30, viewW + 30);
  d.y = anywhere ? random.range(0, viewH) : random.range(-40, -5);
  const ash = weather.kind === ASHFALL;
  d.vx = ash ? random.range(-20, 20) : 0;
  d.vy = ash ? random.range(30, 70) : random.range(520, 700);
  d.size = ash ? random.range(1.5, 3.5) : random.range(9, 16);
}

/** How much the weather chills the castaway, per second. */
export function weatherChill(weather) {
  return weather.kind === RAIN ? weather.intensity * 0.9 : weather.kind === ASHFALL ? weather.intensity * 0.3 : 0;
}
