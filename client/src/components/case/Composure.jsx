const LABEL = { calm: 'Calm', nervous: 'Nervous', rattled: 'Rattled', breaking: 'Breaking' };
const TONE = { calm: 'text-smoke', nervous: 'text-brass', rattled: 'text-blood-bright', breaking: 'text-blood-bright glow-pulse' };

export default function Composure({ stress = 10, mood = 'calm', compact = false }) {
  const composure = Math.max(0, 100 - stress);
  return (
    <div>
      <div className="flex items-baseline justify-between font-type text-[10px] uppercase tracking-[0.25em]">
        <span className="text-smoke">Composure</span>
        <span className={TONE[mood]}>{LABEL[mood]}</span>
      </div>
      <div className={`mt-1.5 overflow-hidden rounded-full bg-ash ${compact ? 'h-1' : 'h-1.5'}`}>
        <div
          className="h-full rounded-full bg-gradient-to-r from-blood to-paper-dim transition-all duration-700"
          style={{ width: `${composure}%` }}
        />
      </div>
    </div>
  );
}
