import { portraitUrl } from '../../lib/assets.js';

const TIMELINE = [
  ['21:10', 'Dinner ends. Five guests remain.'],
  ['22:15', 'Raised voices from the study.'],
  ['22:52', 'A watch stops. A door locks.'],
  ['23:42', 'Body found. Study locked from inside.'],
  ['00:13', 'Footsteps upstairs. Everyone is downstairs.'],
];

export default function CaseScene() {
  return (
    <div className="case-inner relative h-full w-full overflow-hidden bg-[#0b0a09]">
      <div className="lamp flicker absolute inset-x-0 -top-20 h-[90vh] opacity-80" />
      <div className="vignette absolute inset-0" />

      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-center gap-8 px-6 py-20 sm:px-10">
        <header className="case-head">
          <div className="font-type text-sm tracking-[0.3em] text-blood-bright">01 / THE CRIME</div>
          <h2 className="mt-3 font-display text-4xl sm:text-6xl"><span className="glitch" data-text="A crime is written.">A crime is written.</span></h2>
          <p className="mt-3 max-w-lg text-paper-dim">
            A fresh case every time: victim, scene, timeline, and a sealed truth file nobody living has read.
          </p>
        </header>

        <div className="folder relative mx-auto w-full max-w-4xl [perspective:1600px]">
          <div className="relative rounded-md bg-[#8d7646] p-3 shadow-2xl sm:p-5">
            <div className="absolute -top-5 left-6 h-6 w-32 rounded-t-md bg-[#8d7646]" />
            <div className="docs grid grid-cols-3 gap-2 sm:gap-5">
              {/* victim */}
              <article className="doc rotate-[-2deg] bg-paper p-2 text-ink shadow-lg sm:p-3">
                <div className="relative aspect-[5/6] w-full overflow-hidden bg-ink"><img src={portraitUrl('m-old-1')} alt="Edmund Blackwood" loading="lazy" draggable="false" className="h-full w-full object-cover object-top grayscale contrast-125 brightness-75" /><div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(80,0,4,0.5),transparent_60%)]" /></div>
                <div className="mt-2 font-type text-[10px] leading-tight sm:text-sm">
                  <div className="font-bold">EDMUND BLACKWOOD, 61</div>
                  <div className="text-blood">DECEASED · Host</div>
                </div>
              </article>

              {/* scene report */}
              <article className="doc rotate-[1.5deg] bg-[#efe6d2] p-2 font-type text-[9px] leading-relaxed text-ink shadow-lg sm:p-4 sm:text-xs">
                <div className="mb-2 border-b border-ink/30 pb-1 font-bold tracking-widest">SCENE REPORT</div>
                <p>Blackwood Estate, the study. Door locked from inside. Window latched. Fire still warm.</p>
                <p className="mt-2">Glass of brandy, half full. Desk drawer forced.</p>
                <p className="mt-2 text-blood">Cause: undetermined. Scratch marks inside the door.</p>
              </article>

              {/* timeline */}
              <article className="doc rotate-[-1deg] bg-paper p-2 font-type text-[9px] text-ink shadow-lg sm:p-4 sm:text-xs">
                <div className="mb-2 border-b border-ink/30 pb-1 font-bold tracking-widest">TIMELINE</div>
                <ul className="space-y-1.5">
                  {TIMELINE.map(([t, e]) => (
                    <li key={t} className="flex gap-2">
                      <span className="shrink-0 text-blood">{t}</span>
                      <span>{e}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>

          {/* blood on the file */}
          <svg className="pointer-events-none absolute -left-4 top-1/3 z-10 w-24 opacity-90 sm:w-36" viewBox="0 0 120 80" aria-hidden="true">
            <path d="M5 40 C20 22 48 30 66 26 C82 22 104 30 116 44 C100 40 86 48 70 46 C52 44 40 56 22 52 C14 50 8 46 5 40Z" fill="#6b070c" />
            <circle cx="96" cy="58" r="4" fill="#6b070c" />
            <circle cx="108" cy="66" r="2.4" fill="#6b070c" />
          </svg>
          <svg className="pointer-events-none absolute bottom-6 right-[30%] z-10 w-10 opacity-60 sm:w-14" viewBox="0 0 40 50" aria-hidden="true">
            <g fill="none" stroke="#7d0a10" strokeWidth="1.6">
              <ellipse cx="20" cy="25" rx="16" ry="21" />
              <ellipse cx="20" cy="25" rx="12" ry="16" />
              <ellipse cx="20" cy="25" rx="8" ry="11" />
              <ellipse cx="20" cy="25" rx="4" ry="6" />
            </g>
          </svg>

          {/* front cover — flips open */}
          <div className="folder-cover absolute inset-0 z-20 flex origin-top flex-col items-center justify-center rounded-md bg-[#9a8150] shadow-2xl [backface-visibility:hidden]">
            <div className="font-type text-xs tracking-[0.4em] text-ink/60 sm:text-sm">CASE #0413</div>
            <div className="mt-2 font-sc text-2xl text-ink sm:text-4xl">THE BLACKWOOD ESTATE</div>
            <div className="mt-4 rotate-[-4deg] border-2 border-blood px-3 py-1 font-type text-xs tracking-[0.3em] text-blood">CONFIDENTIAL</div>
          </div>

          <div className="sealed absolute -bottom-6 -right-2 z-30 rotate-[8deg] rounded-sm border-2 border-blood-bright bg-ink/90 px-4 py-2 font-type text-[10px] tracking-[0.3em] text-blood-bright shadow-xl sm:-right-6 sm:text-sm">
            TRUTH FILE · DO NOT OPEN
          </div>
        </div>
      </div>
    </div>
  );
}
