import gsap from 'gsap';
import { sting } from './dread.js';

let used = false;

/** full-screen face for a split second. Once per visit, forward scroll only. */
export function jumpScare() {
  if (used) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  used = true;
  sting();
  navigator.vibrate?.([120, 40, 200]);
  gsap
    .timeline()
    .set('.scare', { autoAlpha: 1, scale: 1.35 })
    .to('.scare', { scale: 1, duration: 0.14, ease: 'power4.out' })
    .to('.scare-face', { x: 'random(-12, 12)', y: 'random(-8, 8)', duration: 0.04, repeat: 5, yoyo: true }, 0)
    .to('.scare', { autoAlpha: 0, duration: 0.08 }, 0.42);
}
