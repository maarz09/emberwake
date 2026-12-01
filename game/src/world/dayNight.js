// The clock of the island: time of day, day count, the phase name the HUD shows, how dark it is,
// and the tint of the sky light (gold at dawn and dusk, deep blue at night).
import { DAWN, DAY_LENGTH, DUSK } from '../config.js';

export function createClock(startFraction = 0.3) {
  return { time: startFraction * DAY_LENGTH, day: 1 };
}

export function advanceClock(clock, dt) {
  clock.time += dt;
  if (clock.time >= DAY_LENGTH) {
    clock.time -= DAY_LENGTH;
    clock.day += 1;
    return true;
  }
  return false;
}

export function dayFraction(clock) {
  return clock.time / DAY_LENGTH;
}

export function isNight(clock) {
  const f = dayFraction(clock);
  return f >= DUSK || f < 0.02;
}

/** 'Dawn', 'Day', 'Dusk' or 'Night', for the HUD. */
export function phaseName(clock) {
  const f = dayFraction(clock);
  if (f < 0.1) return 'Dawn';
  if (f < DUSK - 0.08) return 'Day';
  if (f < DUSK + 0.02) return 'Dusk';
  if (f < DAWN) return 'Night';
  return 'Dawn';
}

/** Seconds until the next dusk (or dawn, at night). */
export function secondsToChange(clock) {
  const f = dayFraction(clock);
  const target = f < DUSK ? DUSK : DAWN > f ? DAWN : 1 + DUSK;
  return Math.max(0, (target - f) * DAY_LENGTH);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Darkness 0 (noon) .. 0.86 (midnight). */
export function darkness(clock) {
  const f = dayFraction(clock);
  const keys = [
    [0, 0.48], [0.08, 0.12], [0.2, 0], [DUSK - 0.12, 0], [DUSK - 0.02, 0.28],
    [DUSK + 0.06, 0.62], [0.8, 0.68], [DAWN - 0.04, 0.6], [1, 0.48],
  ];
  for (let i = 0; i < keys.length - 1; i += 1) {
    const [f0, d0] = keys[i];
    const [f1, d1] = keys[i + 1];
    if (f >= f0 && f <= f1) return lerp(d0, d1, (f - f0) / (f1 - f0));
  }
  return 0;
}

/** The colour of the dark, as [r, g, b]. */
export function nightTint(clock) {
  const f = dayFraction(clock);
  if (f > DUSK - 0.1 && f < DUSK + 0.06) return [70, 28, 60];
  if (f < 0.1 || f > DAWN - 0.02) return [60, 40, 70];
  return [12, 22, 72];
}

/** A warm wash over the world near sunrise and sunset, as rgba or null. */
export function goldenHour(clock) {
  const f = dayFraction(clock);
  const dusk = 1 - Math.min(1, Math.abs(f - (DUSK - 0.04)) / 0.08);
  const dawn = 1 - Math.min(1, Math.abs(f - 0.06) / 0.07);
  const k = Math.max(dusk, dawn);
  return k > 0 ? `rgba(255, 140, 60, ${(k * 0.22).toFixed(3)})` : null;
}
