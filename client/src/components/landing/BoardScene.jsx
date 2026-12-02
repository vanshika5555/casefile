import Silhouette from './Silhouette.jsx';

// positions in % of the board
const PINS = [
  { x: 17, y: 25, label: 'Stopped watch', note: '10:52 PM', icon: '⌚', rot: -5 },
  { x: 83, y: 24, label: 'Muddy boots', note: 'Size 9 · back door', icon: '👢', rot: 4 },
  { x: 18, y: 68, label: 'Torn letter', note: '“…by Friday, or else.”', icon: '✉', rot: 3 },
  { x: 82, y: 66, label: 'Pill bottle', note: 'Empty · no label', icon: '💊', rot: -4 },
];

export default function BoardScene() {
  return (
    <div className="board-inner relative h-full w-full overflow-hidden bg-[#140e0a]">
      <div className="cork absolute inset-0" />
      <div className="vignette absolute inset-0" />

      <svg className="absolute inset-0 z-10 h-full w-full" aria-hidden="true">
        {PINS.map((p) => (
          <line
            key={p.label}
            className="string"
            x1={`${p.x}%`}
            y1={`${p.y}%`}
            x2="50%"
            y2="50%"
            pathLength="1"
            stroke="#9e0f18"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="1 1"
            strokeDashoffset="1"
            style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.55))' }}
          />
        ))}
      </svg>

      {PINS.map((p) => (
        <div
          key={p.label}
          className="pin-item absolute z-20 w-[clamp(96px,17vw,180px)] -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        >
          <div className="bg-paper p-2 pb-3 text-ink shadow-xl" style={{ rotate: `${p.rot}deg` }}>
            <div className="flex aspect-square items-center justify-center bg-[#d9ccb2] text-3xl sm:text-5xl">{p.icon}</div>
            <div className="mt-2 font-type text-[10px] font-bold uppercase leading-tight sm:text-xs">{p.label}</div>
            <div className="font-type text-[9px] text-ink/60 sm:text-[11px]">{p.note}</div>
          </div>
          <span className="absolute -top-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-blood-bright shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
        </div>
      ))}

      <div className="target-photo absolute left-1/2 top-1/2 z-30 w-[clamp(120px,20vw,220px)] -translate-x-1/2 -translate-y-1/2">
        <div className="bg-paper p-2 pb-4 shadow-2xl">
          <Silhouette variant="plain" tint="#1d0b0c" eyes eyesClass="glow-pulse" className="aspect-[5/6] w-full" />
          <div className="mt-2 text-center font-type text-xs font-bold tracking-[0.3em] text-ink">WHO?</div>
        </div>
        <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-blood-bright shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
      </div>

      <div className="scrawl absolute left-[8%] top-[42%] z-30 -rotate-6 font-scrawl text-[clamp(16px,2.6vw,34px)] text-blood-bright drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
        he never left the house
      </div>

      <header className="board-head absolute inset-x-0 bottom-[7%] z-30 text-center">
        <div className="font-type text-sm tracking-[0.3em] text-blood-bright">03 / THE ACCUSATION</div>
        <h2 className="mt-2 font-display text-4xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] sm:text-6xl">Name the killer.</h2>
        <p className="mx-auto mt-2 max-w-md px-6 text-paper-dim">Pin the evidence. Catch the contradiction. You get one accusation. Choose wrong and the killer walks.</p>
      </header>
    </div>
  );
}
