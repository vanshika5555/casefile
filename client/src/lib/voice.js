import { useEffect, useState } from 'react';

/**
 * Suspect voices with the browser's built-in speech synthesis (no API cost).
 * Each suspect gets a stable voice picked from their gender and id, and their
 * delivery changes with their mood: rattled suspects speak faster and higher.
 */
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
export const canSpeak = !!synth;

const FEMALE = /female|samantha|victoria|karen|moira|tessa|serena|kate|fiona|zira|susan|hazel|libby|sonia|martha|veena|catherine|allison|ava|joanna|amy|emma/i;
const MALE = /\bmale|daniel|alex\b|fred|oliver|arthur|rishi|george|ryan|thomas|david|mark|james|guy|aaron|gordon|lee|reed/i;

let voices = [];
const load = () => (voices = synth?.getVoices() || []);
if (synth) {
  load();
  synth.addEventListener?.('voiceschanged', load);
}

const hash = (s) => [...String(s)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

function pickVoice(gender, seed) {
  if (!voices.length) load();
  const en = voices.filter((v) => /^en/i.test(v.lang));
  const pool = en.length ? en : voices;
  if (!pool.length) return null;
  const gb = pool.filter((v) => /en-GB/i.test(v.lang));
  const want = gender === 'female' ? FEMALE : gender === 'male' ? MALE : null;
  const byGender = (list) => (want ? list.filter((v) => want.test(v.name) && !(gender === 'male' && FEMALE.test(v.name))) : list);
  const choices = [byGender(gb), byGender(pool), gb, pool].find((l) => l.length);
  return choices[hash(seed) % choices.length];
}

const DELIVERY = {
  calm: { rate: 0.95, pitch: 0 },
  nervous: { rate: 1.02, pitch: 0.04 },
  rattled: { rate: 1.08, pitch: 0.08 },
  breaking: { rate: 1.16, pitch: 0.12 },
};

let enabled = (() => {
  try {
    return localStorage.getItem('cf-voices') !== 'off';
  } catch {
    return true;
  }
})();
const subs = new Set();

export function setVoicesOn(on) {
  enabled = on;
  try {
    localStorage.setItem('cf-voices', on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
  if (!on) synth?.cancel();
  subs.forEach((fn) => fn(on));
}

export function useVoicesOn() {
  const [on, setOn] = useState(enabled);
  useEffect(() => {
    subs.add(setOn);
    return () => subs.delete(setOn);
  }, []);
  return [on, setVoicesOn];
}

export function stopSpeaking() {
  synth?.cancel();
}

/** speak a line as a character. Stage directions in *asterisks* are skipped. */
export function speak(text, { gender, age = 40, seed = '', mood = 'calm', narrator = false, force = false } = {}) {
  if (!synth || (!enabled && !force)) return;
  const line = String(text).replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim();
  if (!line) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(line);
  const v = pickVoice(narrator ? 'male' : gender, narrator ? 'narrator' : seed);
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  }
  const d = DELIVERY[mood] || DELIVERY.calm;
  const base = narrator ? 0.8 : gender === 'female' ? 1.08 : 0.86;
  const ageShift = age >= 60 ? -0.08 : age <= 28 ? 0.06 : 0;
  u.pitch = Math.min(2, Math.max(0.1, base + ageShift + d.pitch + ((hash(seed) % 7) - 3) * 0.02));
  u.rate = narrator ? 0.9 : d.rate;
  u.volume = 1;
  synth.speak(u);
}

/* ── asking out loud (speech recognition) ───────────────────── */
const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const canListen = !!Recognition;

/** dictate one question; calls onText with interim text and onFinal with the result */
export function listen({ onText, onFinal, onEnd }) {
  if (!Recognition) return null;
  const r = new Recognition();
  r.lang = navigator.language || 'en-US';
  r.interimResults = true;
  r.continuous = false;
  let finalText = '';
  r.onresult = (e) => {
    let text = '';
    for (const res of e.results) text += res[0].transcript;
    onText?.(text);
    if (e.results[e.results.length - 1].isFinal) finalText = text;
  };
  r.onerror = () => {};
  r.onend = () => {
    if (finalText.trim()) onFinal?.(finalText.trim());
    onEnd?.();
  };
  stopSpeaking();
  r.start();
  return r;
}
