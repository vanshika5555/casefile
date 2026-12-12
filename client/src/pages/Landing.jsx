import { useRef, useState } from 'react';
import GuestButton from '../components/auth/GuestButton.jsx';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/auth/Avatar.jsx';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import useLenis from '../lib/useLenis.js';
import Hero from '../components/landing/Hero.jsx';
import CaseScene from '../components/landing/CaseScene.jsx';
import SuspectsScene from '../components/landing/SuspectsScene.jsx';
import BoardScene from '../components/landing/BoardScene.jsx';
import FinalScene from '../components/landing/FinalScene.jsx';
import SystemStatus from '../components/SystemStatus.jsx';
import SoundToggle from '../components/landing/SoundToggle.jsx';
import { setDread } from '../lib/dread.js';
import { jumpScare } from '../lib/scare.js';
import EntryGate from '../components/landing/EntryGate.jsx';
import Haunt from '../components/landing/Haunt.jsx';
import ScareFace from '../components/landing/ScareFace.jsx';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// viewport helpers (re-evaluated on resize thanks to invalidateOnRefresh)
const lensR = () => Math.min(window.innerWidth, window.innerHeight) * 0.17;
const fullR = () => Math.hypot(window.innerWidth, window.innerHeight);

export default function Landing() {
  const root = useRef(null);
  const [entered, setEntered] = useState(() => sessionStorage.getItem('cf_entered') === '1');
  const { user, status } = useAuth();
  useLenis();

  useGSAP(
    () => {
      const track = root.current.querySelector('.sus-track');

      gsap.set('.lens-ring', { width: () => lensR() * 2, height: () => lensR() * 2, xPercent: -50, yPercent: -50 });
      gsap.set('.lens-handle', { x: () => lensR() * 0.7, y: () => lensR() * 0.7, rotate: 45 });
      gsap.set('.l-case', { clipPath: 'circle(0px at 50% 55%)' });
      gsap.set('.l-sus', { clipPath: 'inset(0% 50% 0% 50%)' });
      gsap.set('.l-board', { autoAlpha: 0 });
      gsap.set('.l-final', { clipPath: 'circle(0px at 50% 50%)' });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '.stage',
          start: 'top top',
          end: '+=1100%',
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setDread(self.progress);
            const bpm = 48 + self.progress * 82;
            document.documentElement.style.setProperty('--dread', self.progress.toFixed(3));
            document.documentElement.style.setProperty('--beat', `${(60 / bpm).toFixed(2)}s`);
          },
        },
      });

      // progress bar
      tl.to('.progress', { scaleX: 1, duration: 19.5 }, 0);

      // ── A · hero → magnifying glass → case (the case opens INSIDE the lens)
      tl.to('.scroll-cue', { autoAlpha: 0, duration: 0.4 }, 0)
        .to('.hero-copy', { y: -60, autoAlpha: 0, duration: 1 }, 0)
        .to('.hero-lens', { autoAlpha: 1, duration: 0.6 }, 0.4)
        .fromTo('.hero-lens', { scale: 0.4 }, { scale: 1, duration: 0.9, ease: 'power2.out' }, 0.4)
        .to('.l-case', { clipPath: () => `circle(${lensR() - 3}px at 50% 55%)`, duration: 0.9, ease: 'power2.out' }, 0.4)
        .fromTo('.case-inner', { scale: 2.2 }, { scale: 1.7, duration: 0.9 }, 0.4)
        // dive through the lens
        .to('.l-case', { clipPath: () => `circle(${fullR()}px at 50% 55%)`, duration: 1.8, ease: 'power2.in' }, 1.6)
        .to('.hero-lens', { scale: 8, autoAlpha: 0, duration: 1.8, ease: 'power2.in' }, 1.6)
        .to('.hero-bg', { scale: 1.6, duration: 1.8, ease: 'power2.in' }, 1.6)
        .to('.case-inner', { scale: 1, duration: 1.8, ease: 'power2.out' }, 1.6)
        .fromTo('.case-inner', { filter: 'blur(10px)' }, { filter: 'blur(0px)', duration: 1.6 }, 1.6);

      // ── B · the case file opens
      tl.from('.case-head > *', { y: 50, autoAlpha: 0, stagger: 0.15, duration: 0.7 }, 3.2)
        .to('.folder-cover', { rotateX: -178, duration: 1.3, ease: 'power1.inOut' }, 3.8)
        .from('.doc', { y: 80, scale: 0.85, autoAlpha: 0, stagger: 0.2, duration: 0.8, ease: 'power2.out' }, 4.5)
        .from('.sealed', { scale: 3, autoAlpha: 0, duration: 0.35, ease: 'power4.in' }, 5.8);

      // ── C · interrogation-room door slides open over the case
      tl.to('.l-sus', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power2.inOut' }, 6.8)
        .to('.case-inner', { scale: 0.85, autoAlpha: 0.2, duration: 1.4 }, 6.8)
        .fromTo('.sus-inner', { scale: 1.25, filter: 'blur(8px)' }, { scale: 1, filter: 'blur(0px)', duration: 1.4, ease: 'power2.out' }, 6.8);

      // ── D · suspects line up
      tl.from('.sus-head > *', { y: 40, autoAlpha: 0, stagger: 0.12, duration: 0.6 }, 7.0)
        .from('.sus-card', { y: 80, autoAlpha: 0, stagger: 0.12, duration: 0.7 }, 7.3)
        .to(
          '.sus-track',
          { x: () => Math.min(0, window.innerWidth - track.scrollWidth), duration: 2.6, ease: 'power1.inOut' },
          8.9
        )
        .from('.lie-stamp', { scale: 3.5, autoAlpha: 0, duration: 0.3, ease: 'power4.in' }, 9.9)
        .fromTo('.liar-eyes', { opacity: 0 }, { opacity: 1, duration: 0.25 }, 10.1);

      // ── E · pull back onto the evidence board
      tl.to('.sus-inner', { scale: 0.6, autoAlpha: 0, duration: 1.4, ease: 'power2.in' }, 11.8)
        .to('.l-board', { autoAlpha: 1, duration: 0.6 }, 12.2)
        .fromTo('.board-inner', { scale: 2.4, filter: 'blur(10px)' }, { scale: 1, filter: 'blur(0px)', duration: 1.4, ease: 'power2.out' }, 12.2);

      // ── F · red string
      tl.from('.pin-item', { scale: 0, autoAlpha: 0, stagger: 0.15, duration: 0.45, ease: 'back.out(2)' }, 13.4)
        .from('.target-photo', { scale: 0, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)' }, 13.6)
        .to('.string', { strokeDashoffset: 0, stagger: 0.2, duration: 0.9 }, 14.0)
        .from('.board-head > *', { y: 40, autoAlpha: 0, stagger: 0.12, duration: 0.6 }, 14.4)
        .fromTo('.scrawl', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9 }, 14.9);

      // ── G · zoom into the unknown suspect → final CTA
      tl.to(['.board-head', '.scrawl'], { autoAlpha: 0, duration: 0.5 }, 15.8)
        .call(() => tl.scrollTrigger?.direction === 1 && jumpScare(), null, 15.9)
        .fromTo('.flash', { autoAlpha: 0 }, { autoAlpha: 0.9, duration: 0.06 }, 15.9)
        .to('.flash', { autoAlpha: 0, duration: 0.4 }, 15.96)
        .to('.shake', { keyframes: { x: [0, -16, 14, -10, 7, -3, 0], y: [0, 6, -5, 4, -2, 1, 0] }, duration: 0.6 }, 15.9)
        .to('.board-inner', { scale: 3, duration: 1.8, ease: 'power2.in' }, 15.9)
        .to('.l-final', { clipPath: () => `circle(${fullR()}px at 50% 50%)`, duration: 1.8, ease: 'power3.in' }, 15.9)
        .from('.final-inner > *', { y: 50, autoAlpha: 0, stagger: 0.15, duration: 0.7 }, 17.6)
        .to({}, { duration: 1 }); // hold the ending a beat
    },
    { scope: root }
  );

  return (
    <main ref={root} className="relative bg-ink">
      {/* fixed chrome */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 pt-5 sm:px-10">
        <span className="font-sc text-xl tracking-[0.25em]">
          CASE<span className="text-blood-bright">FILE</span>
        </span>
        <nav className="pointer-events-auto flex items-center gap-4">
          {status === 'authed' ? (
            <>
            <Link to="/cases" className="font-type text-xs uppercase tracking-[0.2em] text-paper-dim hover:text-paper">Cases</Link>
            <Link to="/leaderboard" className="hidden font-type text-xs uppercase tracking-[0.2em] text-paper-dim hover:text-paper sm:inline">Leaderboard</Link>
            <Link to="/training" className="hidden font-type text-xs uppercase tracking-[0.2em] text-paper-dim hover:text-paper sm:inline">Training</Link>
            <Link to="/profile" className="group flex items-center gap-3">
              <span className="hidden font-type text-xs uppercase tracking-[0.2em] text-paper-dim group-hover:text-paper sm:inline">{user.displayName}</span>
              <Avatar avatar={user.avatar} className="h-10 w-[34px] rounded-sm border border-ash group-hover:border-blood-bright" />
            </Link>
            </>
          ) : status === 'guest' ? (
            <>
              <Link to="/training" className="hidden font-type text-xs uppercase tracking-[0.2em] text-paper-dim hover:text-paper sm:inline">Try a puzzle</Link>
              <Link to="/login" className="font-type text-xs uppercase tracking-[0.2em] text-paper-dim hover:text-paper">Log in</Link>
              <GuestButton className="hidden font-type text-xs uppercase tracking-[0.2em] text-paper-dim hover:text-paper md:inline">Play as guest</GuestButton>
              <Link to="/signup" className="rounded-sm border border-blood-bright px-3 py-1.5 font-type text-xs uppercase tracking-[0.2em] text-paper hover:bg-blood">
                Sign the guest book
              </Link>
            </>
          ) : null}
        </nav>
      </header>
      <div className="progress fixed inset-x-0 top-0 z-50 h-[3px] origin-left scale-x-0 bg-blood-bright" />

      {/* pinned stage — scenes stacked, each revealed from inside the previous */}
      <section className="stage relative h-dvh w-full overflow-hidden">
        <div className="shake absolute inset-0">
        <div className="layer l-hero absolute inset-0 z-[1]">
          <Hero />
        </div>
        <div className="layer l-case absolute inset-0 z-[2]" style={{ clipPath: 'circle(0px at 50% 55%)' }}>
          <CaseScene />
        </div>
        <div className="layer l-sus absolute inset-0 z-[3]" style={{ clipPath: 'inset(0% 50% 0% 50%)' }}>
          <SuspectsScene />
        </div>
        <div className="layer l-board absolute inset-0 z-[4]" style={{ opacity: 0, visibility: 'hidden' }}>
          <BoardScene />
        </div>
        <div className="layer l-final absolute inset-0 z-[5]" style={{ clipPath: 'circle(0px at 50% 50%)' }}>
          <FinalScene />
        </div>
        </div>
        <div className="flash pointer-events-none absolute inset-0 z-[6] bg-blood-bright opacity-0 mix-blend-screen" style={{ visibility: 'hidden' }} />
      </section>

      <SoundToggle />
      <Haunt active={entered} />
      <ScareFace />
      {!entered && (
        <EntryGate
          onEnter={() => {
            sessionStorage.setItem('cf_entered', '1');
            setEntered(true);
          }}
        />
      )}

      <footer className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-ash px-6 py-6 sm:px-10">
        <SystemStatus />
        <Link to="/how-it-works" className="font-type text-xs uppercase tracking-widest text-paper-dim hover:text-paper">How it’s built →</Link>
        <span className="font-type text-xs uppercase tracking-widest text-smoke">© {new Date().getFullYear()} Casefile</span>
      </footer>
    </main>
  );
}
