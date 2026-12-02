// Synthesised horror ambience — no audio files. A low drone plus a heartbeat
// that speeds up with scroll progress, and a sting for the jump moment.
let ctx = null;
let master = null;
let beatTimer = null;
let intensity = 0;
let lastSting = 0;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(!!ctx));

export function onDreadChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function thump(t, vol) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(72, t);
  o.frequency.exponentialRampToValueAtTime(36, t + 0.2);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.32);
}

function beat() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.05;
  const vol = 0.5 + intensity * 0.5;
  thump(t, vol);
  thump(t + 0.24 - intensity * 0.06, vol * 0.65);
  const bpm = 48 + intensity * 82;
  beatTimer = setTimeout(beat, 60000 / bpm);
}

export function isDreadOn() {
  return !!ctx;
}

export function startDread() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 2.5);

  // drone: detuned saws through a slowly breathing low-pass
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 160;
  lp.Q.value = 6;
  lp.connect(master);
  [55, 55.35, 82.4, 58.27].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = i === 3 ? 'triangle' : 'sawtooth';
    o.frequency.value = f;
    g.gain.value = i === 3 ? 0.05 : 0.07;
    o.connect(g).connect(lp);
    o.start();
  });
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.06;
  lfoGain.gain.value = 80;
  lfo.connect(lfoGain).connect(lp.frequency);
  lfo.start();

  beat();
  emit();
}

export function stopDread() {
  if (!ctx) return;
  clearTimeout(beatTimer);
  const c = ctx;
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.linearRampToValueAtTime(0, c.currentTime + 0.5);
  setTimeout(() => c.close(), 600);
  ctx = null;
  emit();
}

/** 0 → 1, usually the scroll progress */
export function setDread(p) {
  intensity = Math.max(0, Math.min(1, p));
}

/** short shriek + noise burst for the jump moment */
export function sting() {
  if (!ctx) return;
  const now = performance.now();
  if (now - lastSting < 1500) return;
  lastSting = now;
  const t = ctx.currentTime;

  const len = ctx.sampleRate * 0.9;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1800;
  const ng = ctx.createGain();
  ng.gain.value = 0.5;
  noise.connect(bp).connect(ng).connect(master);
  noise.start(t);

  [880, 932, 1245].forEach((f) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 1);
  });
}

/** a door slowly creaking open */
export function creak() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const bp = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(95, t);
  for (let i = 1; i <= 14; i++) {
    o.frequency.linearRampToValueAtTime(90 + Math.random() * 70 + i * 3, t + i * 0.1);
  }
  bp.type = 'bandpass';
  bp.frequency.value = 900;
  bp.Q.value = 9;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.15);
  for (let i = 2; i <= 14; i++) g.gain.setValueAtTime(0.12 + Math.random() * 0.25, t + i * 0.1);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  o.connect(bp).connect(g).connect(master);
  o.start(t);
  o.stop(t + 1.7);
}

/** a low thud — used for power cuts */
export function thud() {
  if (!ctx) return;
  thump(ctx.currentTime + 0.01, 0.9);
}
