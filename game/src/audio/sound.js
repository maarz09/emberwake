// Every sound in Emberwake is synthesized with Web Audio at play time: no audio files. Chops,
// rock knocks, pickups, crafting chimes, hurts, the hound howl at nightfall and a fire crackle.

let ctx = null;
let master = null;
let muted = false;

function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.35;
  return muted;
}

function tone(freq, duration, type = 'sine', volume = 0.4, slideTo = null, delay = 0) {
  const a = audio();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noise(duration, volume = 0.3, filterFreq = 1200, delay = 0) {
  const a = audio();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const length = Math.floor(a.sampleRate * duration);
  const buffer = a.createBuffer(1, length, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = a.createGain();
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export const sfx = {
  chop: () => { noise(0.12, 0.5, 700); tone(180, 0.08, 'triangle', 0.3, 90); },
  knock: () => { noise(0.08, 0.4, 2400); tone(320, 0.06, 'square', 0.12, 160); },
  pick: () => tone(660, 0.12, 'sine', 0.25, 990),
  gain: () => { tone(520, 0.09, 'triangle', 0.25); tone(780, 0.14, 'triangle', 0.22, null, 0.07); },
  craft: () => { tone(392, 0.12, 'triangle', 0.25); tone(523, 0.12, 'triangle', 0.25, null, 0.08); tone(784, 0.25, 'sine', 0.22, null, 0.16); },
  build: () => { noise(0.18, 0.5, 400); tone(140, 0.2, 'sine', 0.35, 70); },
  hit: () => { noise(0.1, 0.5, 900); tone(220, 0.1, 'sawtooth', 0.15, 110); },
  hurt: () => { tone(300, 0.25, 'sawtooth', 0.25, 120); noise(0.15, 0.3, 500); },
  eat: () => { noise(0.06, 0.3, 1600); noise(0.06, 0.3, 1400, 0.1); },
  swing: () => noise(0.09, 0.18, 3000),
  howl: () => { tone(330, 1.4, 'sine', 0.18, 520); tone(335, 1.6, 'sine', 0.12, 260, 0.6); },
  dawn: () => { tone(523, 0.5, 'sine', 0.18); tone(659, 0.5, 'sine', 0.16, null, 0.2); tone(784, 0.9, 'sine', 0.16, null, 0.4); },
  crackle: () => noise(0.04, 0.12, 3200),
  death: () => { tone(220, 1.2, 'triangle', 0.3, 55); },
};
