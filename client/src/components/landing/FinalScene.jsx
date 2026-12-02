export default function FinalScene() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-ink">
      <div className="absolute left-1/2 top-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(179,32,42,0.22),transparent_65%)]" />
      <div className="vignette absolute inset-0" />

      <div className="final-inner relative z-10 flex flex-col items-center px-6 text-center">
        <div className="stamp">Case #0001</div>
        <h2 className="mt-8 font-display text-5xl font-extrabold leading-[0.95] sm:text-7xl">
          Your first case
          <br />
          <em className="font-semibold italic text-blood-bright">is waiting.</em>
        </h2>
        <p className="mt-6 max-w-md font-type text-paper-dim">Five suspects. One truth file. No two cases ever the same.</p>
        <div className="mt-10 flex flex-col items-center gap-3">
          <button
            disabled
            title="Opens in Phase 2"
            className="rounded-sm bg-blood px-8 py-4 font-type uppercase tracking-[0.25em] text-paper transition enabled:hover:bg-blood-bright disabled:cursor-not-allowed disabled:opacity-70"
          >
            Open a case
          </button>
          <span className="font-type text-xs uppercase tracking-widest text-smoke">First case drops in Phase 2</span>
        </div>
      </div>
    </div>
  );
}
