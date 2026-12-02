import { useState } from 'react';

const shift = (text, k) => text.replace(/[A-Z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + k) % 26) + 65));
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export default function CipherWheel({ params, submit, busy }) {
  const [k, setK] = useState(0);
  const [wrong, setWrong] = useState(false);
  const decoded = shift(params.text, k);

  const check = async () => {
    const ok = await submit(String(k));
    if (!ok) {
      setWrong(true);
      setTimeout(() => setWrong(false), 1600);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-xl rotate-[-1deg] bg-[#e6dcc6] p-6 text-center shadow-2xl">
        <div className="font-type text-[10px] uppercase tracking-[0.3em] text-ink/50">Original</div>
        <div className="mt-1 font-type text-sm tracking-[0.25em] text-ink/60">{params.text}</div>
        <div className="mt-5 font-type text-[10px] uppercase tracking-[0.3em] text-blood">Your reading</div>
        <div className={`mt-1 font-scrawl text-2xl leading-relaxed ${wrong ? 'text-blood' : 'text-ink'}`}>{decoded}</div>
      </div>

      {/* the wheel: outer alphabet vs shifted inner alphabet */}
      <div className="mt-6 w-full max-w-xl overflow-hidden rounded-sm border border-ash bg-soot p-3 font-type text-[11px] tracking-[0.2em]">
        <div className="flex justify-between text-smoke">{ABC.split('').map((c) => <span key={c}>{c}</span>)}</div>
        <div className="mt-1 flex justify-between text-blood-bright">{ABC.split('').map((c) => <span key={c}>{shift(c, k)}</span>)}</div>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <button onClick={() => setK((k + 25) % 26)} className="rounded-full border border-ash px-4 py-2 text-paper hover:border-blood-bright" aria-label="Turn left">◀</button>
        <input type="range" min="0" max="25" value={k} onChange={(e) => setK(Number(e.target.value))} className="w-48 accent-[#c4141f]" aria-label="Cipher shift" />
        <button onClick={() => setK((k + 1) % 26)} className="rounded-full border border-ash px-4 py-2 text-paper hover:border-blood-bright" aria-label="Turn right">▶</button>
      </div>
      <div className="mt-2 font-type text-[10px] uppercase tracking-[0.3em] text-smoke">Shift {k}</div>

      <button onClick={check} disabled={busy} className="mt-5 rounded-sm border border-blood-bright bg-blood px-7 py-3 font-type text-xs uppercase tracking-[0.3em] text-paper hover:bg-blood-bright disabled:opacity-50">
        {wrong ? 'That isn’t it' : busy ? 'Reading…' : 'This reads true'}
      </button>
    </div>
  );
}
