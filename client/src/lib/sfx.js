let ctx = null;
const ac = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

/** a short synthesized note */
export function tone(freq, ms = 200, { type = 'sine', vol = 0.15 } = {}) {
  try {
    const a = ac();
    const t = a.currentTime;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + ms / 1000 + 0.05);
  } catch {
    /* audio blocked — the game still works visually */
  }
}

export const click = () => tone(1200, 40, { type: 'square', vol: 0.04 });
export const buzz = () => tone(90, 260, { type: 'sawtooth', vol: 0.08 });
export const chime = () => [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 380, { type: 'triangle', vol: 0.1 }), i * 110));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
