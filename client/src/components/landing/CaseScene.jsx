import Silhouette from './Silhouette.jsx';

const TIMELINE = [
  ['21:10', 'Dinner ends. Five guests remain.'],
  ['22:15', 'Raised voices from the study.'],
  ['22:52', 'A watch stops. A door locks.'],
  ['23:42', 'Body found. Study locked from inside.'],
];

export default function CaseScene() {
  return (
    <div className="case-inner relative h-full w-full overflow-hidden bg-[#15120f]">
      <div className="lamp absolute inset-x-0 -top-20 h-[90vh] opacity-80" />
      <div className="vignette absolute inset-0" />

      <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-center gap-8 px-6 py-20 sm:px-10">
        <header className="case-head">
          <div className="font-type text-sm tracking-[0.3em] text-blood-bright">01 / THE CRIME</div>
          <h2 className="mt-3 font-display text-4xl font-extrabold sm:text-6xl">A crime is written.</h2>
          <p className="mt-3 max-w-lg text-paper-dim">
            The AI builds a fresh case every time: victim, scene, timeline, and a sealed truth file nobody sees.
          </p>
        </header>

        <div className="folder relative mx-auto w-full max-w-4xl [perspective:1600px]">
          <div className="relative rounded-md bg-[#b8995e] p-3 shadow-2xl sm:p-5">
            <div className="absolute -top-5 left-6 h-6 w-32 rounded-t-md bg-[#b8995e]" />
            <div className="docs grid grid-cols-3 gap-2 sm:gap-5">
              {/* victim */}
              <article className="doc rotate-[-2deg] bg-paper p-2 text-ink shadow-lg sm:p-3">
                <Silhouette variant="glasses" className="aspect-[5/6] w-full" />
                <div className="mt-2 font-type text-[10px] leading-tight sm:text-sm">
                  <div className="font-bold">EDMUND BLACKWOOD, 61</div>
                  <div className="text-ink/60">Victim · Host</div>
                </div>
              </article>

              {/* scene report */}
              <article className="doc rotate-[1.5deg] bg-[#efe6d2] p-2 font-type text-[9px] leading-relaxed text-ink shadow-lg sm:p-4 sm:text-xs">
                <div className="mb-2 border-b border-ink/30 pb-1 font-bold tracking-widest">SCENE REPORT</div>
                <p>Blackwood Estate, the study. Door locked from inside. Window latched. Fire still warm.</p>
                <p className="mt-2">Glass of brandy, half full. Desk drawer forced.</p>
                <p className="mt-2 text-blood">Cause: undetermined.</p>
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

          {/* front cover — flips open */}
          <div className="folder-cover absolute inset-0 z-20 flex origin-top flex-col items-center justify-center rounded-md bg-[#c9aa6c] shadow-2xl [backface-visibility:hidden]">
            <div className="font-type text-xs tracking-[0.4em] text-ink/60 sm:text-sm">CASE #0413</div>
            <div className="mt-2 font-display text-2xl font-extrabold text-ink sm:text-4xl">THE BLACKWOOD ESTATE</div>
            <div className="mt-4 rotate-[-4deg] border-2 border-blood px-3 py-1 font-type text-xs tracking-[0.3em] text-blood">CONFIDENTIAL</div>
          </div>

          <div className="sealed absolute -bottom-6 -right-2 z-30 rotate-[8deg] rounded-sm border-2 border-blood-bright bg-ink/90 px-4 py-2 font-type text-[10px] tracking-[0.3em] text-blood-bright shadow-xl sm:-right-6 sm:text-sm">
            TRUTH FILE · SEALED
          </div>
        </div>
      </div>
    </div>
  );
}
