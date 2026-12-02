import { useState } from 'react';

export default function CodeLock({ params, submit, busy }) {
  const n = params.digits || 4;
  const [digits, setDigits] = useState(Array(n).fill(0));
  const [shake, setShake] = useState(false);

  const roll = (i, d) => setDigits((ds) => ds.map((v, k) => (k === i ? (v + d + 10) % 10 : v)));
  const tryCode = async () => {
    const ok = await submit(digits.join(''));
    if (!ok) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className={`flex gap-3 rounded-md border-4 border-[#6b5326] bg-gradient-to-b from-[#3a2e18] to-[#1c160c] p-5 shadow-[inset_0_4px_20px_rgba(0,0,0,0.8),0_20px_40px_rgba(0,0,0,0.6)]`} style={shake ? { animation: 'jitter 0.45s steps(2) 1' } : undefined}>
        {digits.map((d, i) => (
          <div key={i} className="flex flex-col items-center">
            <button onClick={() => roll(i, 1)} className="px-3 py-1 text-brass hover:text-paper" aria-label={`Digit ${i + 1} up`}>▲</button>
            <div className="flex h-16 w-12 items-center justify-center rounded-sm bg-gradient-to-b from-[#c9a35b] via-[#f0d99a] to-[#8a6a2c] font-type text-4xl text-ink shadow-inner sm:h-20 sm:w-14">{d}</div>
            <button onClick={() => roll(i, -1)} className="px-3 py-1 text-brass hover:text-paper" aria-label={`Digit ${i + 1} down`}>▼</button>
          </div>
        ))}
      </div>
      <button onClick={tryCode} disabled={busy} className="mt-6 rounded-sm border border-brass bg-[#3a2e18] px-7 py-3 font-type text-xs uppercase tracking-[0.3em] text-paper hover:bg-[#4d3d1f] disabled:opacity-50">
        {busy ? 'Turning…' : 'Try the lock'}
      </button>
    </div>
  );
}
