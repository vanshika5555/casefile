/**
 * In-game soundscape, synthesised (no audio files): weather from the case setting
 * (rain + distant thunder, or wind), a slow clock, and a heartbeat that follows a
 * suspect's stress during interrogation. Off by default; remembered per browser.
 */
let ctx = null;
let master = null;
let nodes = [];
let timers = [];
let heart = { on: false, stress: 0, timer: null };
let weather = 'clear';
const subs = new Set();
const emit = () => subs.forEach((fn) => fn(!!ctx));

const KEY = 'cf-ambience';
export const wantsAmbience = () => {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
};
const remember = (on) => {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
};

export const onAmbienceChange = (fn) => {
  subs.add(fn);
  return () => subs.delete(fn);
};
export const isAmbienceOn = () => !!ctx;

function noiseBuffer(seconds = 2, brown = false) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}

function loopNoise({ brown = false, type = 'lowpass', freq = 800, q = 0.7, gain = 0.1 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3, brown);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start();
  nodes.push(src);
  return { src, f, g };
}

function thunder() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(5, true);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(400, t);
  f.frequency.exponentialRampToValueAtTime(60, t + 4.5);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9, t + 0.25 + Math.random() * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 4.8);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + 5);
  timers.push(setTimeout(thunder, 18000 + Math.random() * 35000));
}

function tick() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'square';
  o.frequency.value = 1800;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.025, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.04);
  timers.push(setTimeout(tick, 1000));
}

function beat() {
  if (!ctx || !heart.on) return;
  const t = ctx.currentTime + 0.02;
  const vol = 0.18 + heart.stress / 250;
  [0, 0.22 - heart.stress / 1000].forEach((dt, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(70, t + dt);
    o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.18);
    g.gain.setValueAtTime(0.0001, t + dt);
    g.gain.exponentialRampToValueAtTime(i ? vol * 0.6 : vol, t + dt + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.25);
    o.connect(g).connect(master);
    o.start(t + dt);
    o.stop(t + dt + 0.3);
  });
  heart.timer = setTimeout(beat, 60000 / (55 + heart.stress * 0.75));
}

function build() {
  if (/storm|rain|thunder|downpour|drizzle/i.test(weather)) {
    loopNoise({ type: 'highpass', freq: 1200, gain: 0.07 }); // rain hiss
    loopNoise({ brown: true, type: 'lowpass', freq: 500, gain: 0.18 }); // rain body
    timers.push(setTimeout(thunder, 4000 + Math.random() * 6000));
  } else {
    const wind = loopNoise({ brown: true, type: 'bandpass', freq: 400, q: 1.2, gain: 0.22 });
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.07;
    depth.gain.value = 220;
    lfo.connect(depth).connect(wind.f.frequency);
    lfo.start();
    nodes.push(lfo);
  }
  timers.push(setTimeout(tick, 600));
}

/** set the weather of the case being played (from setting.weather) */
export function setWeather(w) {
  const next = w || 'clear';
  if (next === weather) return;
  weather = next;
  if (ctx) {
    teardown();
    build();
  }
}

function teardown() {
  nodes.forEach((n) => {
    try {
      n.stop();
    } catch {
      /* already stopped */
    }
  });
  nodes = [];
  timers.forEach(clearTimeout);
  timers = [];
}

export function startAmbience() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(0.6, ctx.currentTime + 2);
  build();
  if (heart.on) beat();
  remember(true);
  emit();
}

export function stopAmbience({ forget = true } = {}) {
  if (!ctx) return;
  teardown();
  clearTimeout(heart.timer);
  const c = ctx;
  master.gain.linearRampToValueAtTime(0, c.currentTime + 0.4);
  setTimeout(() => c.close(), 500);
  ctx = null;
  if (forget) remember(false);
  emit();
}

/** the interrogation heartbeat: on while a suspect is in the room, faster as they crack */
export function setHeartbeat(on, stress = 0) {
  heart.stress = Math.max(0, Math.min(100, stress));
  if (on === heart.on) return;
  heart.on = on;
  clearTimeout(heart.timer);
  if (on && ctx) beat();
}

/* pages that show the toggle keep the sound alive; leaving all of them fades it out */
let holders = 0;
let releaseTimer = null;
export function retainAmbience() {
  holders += 1;
  clearTimeout(releaseTimer);
}
export function releaseAmbience() {
  holders = Math.max(0, holders - 1);
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(() => holders === 0 && stopAmbience({ forget: false }), 400);
}

/* one-shot sounds for haunting events; silent unless the atmosphere is on */
function burst({ dur = 0.6, freq = 1200, type = 'bandpass', vol = 0.4, q = 1 }) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.1);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.1);
}
export const slam = () => burst({ dur: 0.5, freq: 120, type: 'lowpass', vol: 1 });
export const whisperSound = () => burst({ dur: 1.6, freq: 3200, q: 4, vol: 0.12 });
export function shriek() {
  if (!ctx) return;
  burst({ dur: 0.9, freq: 2200, vol: 0.5 });
  const t = ctx.currentTime;
  [740, 784, 1108].forEach((fr) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(fr, t);
    o.frequency.exponentialRampToValueAtTime(fr * 0.55, t + 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 1);
  });
}
