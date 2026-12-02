import Silhouette from './Silhouette.jsx';

const SUSPECTS = [
  { name: 'Vera Holloway', role: 'The Widow', quote: 'I was asleep by ten. I took something to help me sleep.', variant: 'bun', tint: '#1a1614' },
  { name: 'Felix Crane', role: 'The Business Partner', quote: 'I left before eleven. Ask anyone.', variant: 'hat', tint: '#1f1416', lie: true },
  { name: 'Dr. Anand Mehra', role: 'The Family Doctor', quote: 'He was in perfect health. I examined him last week.', variant: 'glasses', tint: '#16191a' },
  { name: 'Rosa Lin', role: 'The Housekeeper', quote: "I didn't hear anything. I never hear anything. Not anymore.", variant: 'plain', tint: '#191614' },
];

export default function SuspectsScene() {
  return (
    <div className="sus-inner relative flex h-full w-full flex-col justify-center overflow-hidden bg-[#070707]">
      <div className="flicker absolute left-1/2 top-0 h-[70vh] w-[90vw] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(200,215,190,0.11),transparent_65%)]" />
      <div className="vignette absolute inset-0" />

      <header className="sus-head relative z-10 mx-auto w-full max-w-6xl px-6 sm:px-10">
        <div className="font-type text-sm tracking-[0.3em] text-blood-bright">02 / INTERROGATION</div>
        <h2 className="mt-3 font-display text-4xl sm:text-6xl"><span className="glitch" data-text="Question the suspects.">Question the suspects.</span></h2>
        <p className="mt-3 max-w-lg text-paper-dim">Every one has an alibi, a motive and a secret. They will lie to you. One of them is watching you read this.</p>
      </header>

      <div className="relative z-10 mt-10 w-full">
        <div className="sus-track flex w-max gap-5 px-6 sm:gap-8 sm:px-[max(2.5rem,calc((100vw-72rem)/2+2.5rem))]">
          {SUSPECTS.map((s) => (
            <article key={s.name} className="sus-card relative w-[min(72vw,300px)] shrink-0 rounded-sm border border-ash bg-soot p-4 shadow-2xl">
              <Silhouette variant={s.variant} tint={s.tint} eyes={!!s.lie} eyesClass="liar-eyes" className="aspect-[5/6] w-full rounded-sm" />
              <div className="mt-4 font-display text-2xl">{s.name}</div>
              <div className="font-type text-xs uppercase tracking-widest text-smoke">{s.role}</div>
              <div className="relative mt-4 rounded-sm bg-ash/70 p-3 font-type text-sm text-paper-dim">
                “{s.quote}”
                {s.lie && (
                  <span className="lie-stamp absolute -right-2 -top-4 rotate-[-12deg] border-[3px] border-blood-bright bg-ink/80 px-3 py-0.5 font-type text-lg tracking-[0.25em] text-blood-bright">
                    LIE
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
