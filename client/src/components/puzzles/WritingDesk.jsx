import { useState } from 'react';
import { portraitUrl } from '../../lib/assets.js';
import { click, tone } from '../../lib/sfx.js';

const LABEL = { book: 'Book', photo: 'Photograph', envelope: 'Envelope', drawer: 'Drawer', painting: 'Painting' };
const page = (sfx = 520) => tone(sfx, 60, { type: 'triangle', vol: 0.04 });

/** the scene: each object is a hotspot on a dark desk */
function Scene({ objects, open }) {
  const has = (k) => objects.some((o) => o.kind === k);
  return (
    <svg viewBox="0 0 800 450" className="block w-full" role="img" aria-label="A writing desk">
      <defs>
        <radialGradient id="lamp" cx="55%" cy="38%" r="65%">
          <stop offset="0" stopColor="#5a4426" />
          <stop offset="0.45" stopColor="#2a1f12" />
          <stop offset="1" stopColor="#0b0907" />
        </radialGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a18" />
          <stop offset="1" stopColor="#1b130b" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#lamp)" />
      {/* wall panelling */}
      {[80, 240, 400, 560, 720].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="250" stroke="#1a130b" strokeWidth="2" />)}
      {/* desk */}
      <path d="M40 250H760L800 300H0Z" fill="url(#wood)" stroke="#120d07" />
      <rect x="0" y="300" width="800" height="150" fill="#160f08" />
      {/* lamp */}
      <path d="M600 250l14-90h-40l-30 40h56" fill="none" stroke="#6d5630" strokeWidth="4" />
      <path d="M520 200h84l-14-30h-56z" fill="#7a5a2c" opacity="0.9" />
      <ellipse cx="562" cy="210" rx="70" ry="12" fill="#ffd27a" opacity="0.12" />

      {has('painting') && (
        <g onClick={() => open('painting')} className="cursor-pointer" role="button" aria-label="Painting">
          <rect x="300" y="30" width="170" height="190" fill="#2a1d10" stroke="#8a6a35" strokeWidth="10" />
          <image href={portraitUrl('m-old-1')} x="305" y="35" width="160" height="180" preserveAspectRatio="xMidYMid slice" opacity="0.75" />
          <rect x="300" y="30" width="170" height="190" fill="transparent" className="hover:fill-[rgba(255,210,122,0.08)]" />
        </g>
      )}
      {has('book') && (
        <g onClick={() => open('book')} className="cursor-pointer" role="button" aria-label="Book">
          <path d="M120 285l120-14 10 22-122 16z" fill="#4a1a1a" stroke="#1a0808" strokeWidth="2" />
          <path d="M128 309l122-16v6l-120 16z" fill="#d9ccb2" />
          <text x="150" y="292" fill="#c9a45a" fontSize="10" fontFamily="serif" transform="rotate(-6 150 292)">JOURNAL</text>
          <rect x="110" y="262" width="150" height="60" fill="transparent" className="hover:fill-[rgba(255,210,122,0.08)]" />
        </g>
      )}
      {has('photo') && (
        <g onClick={() => open('photo')} className="cursor-pointer" role="button" aria-label="Photograph">
          <rect x="300" y="262" width="62" height="40" fill="#e9e1cf" transform="rotate(4 331 282)" />
          <image href={portraitUrl('f-mid-1')} x="305" y="266" width="52" height="32" preserveAspectRatio="xMidYMid slice" transform="rotate(4 331 282)" opacity="0.85" />
          <rect x="295" y="255" width="75" height="55" fill="transparent" className="hover:fill-[rgba(255,210,122,0.08)]" />
        </g>
      )}
      {has('envelope') && (
        <g onClick={() => open('envelope')} className="cursor-pointer" role="button" aria-label="Envelope">
          <rect x="420" y="268" width="80" height="44" fill="#cdbf9f" transform="rotate(-5 460 290)" />
          <path d="M420 268l40 24 40-24" fill="none" stroke="#8a7a58" transform="rotate(-5 460 290)" />
          <circle cx="460" cy="290" r="6" fill="#7d0a10" />
          <rect x="415" y="260" width="95" height="60" fill="transparent" className="hover:fill-[rgba(255,210,122,0.08)]" />
        </g>
      )}
      {has('drawer') && (
        <g onClick={() => open('drawer')} className="cursor-pointer" role="button" aria-label="Drawer">
          <rect x="300" y="330" width="200" height="70" fill="#24190e" stroke="#3b2a18" strokeWidth="3" />
          <rect x="380" y="358" width="40" height="10" rx="5" fill="#8a6a35" />
          <rect x="300" y="330" width="200" height="70" fill="transparent" className="hover:fill-[rgba(255,210,122,0.08)]" />
        </g>
      )}
    </svg>
  );
}

function Closeup({ obj, onClose }) {
  const [p, setP] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const paper = 'bg-[#d9ccb2] text-ink shadow-2xl';

  let body;
  if (obj.kind === 'book') {
    body = (
      <div className={`${paper} w-full max-w-md p-8`}>
        <div className="font-type text-[10px] uppercase tracking-[0.3em] text-ink/50">Page {p + 1} of {obj.pages.length}</div>
        <p className="mt-4 min-h-24 font-display text-2xl italic leading-snug">{obj.pages[p]}</p>
        <div className="mt-6 flex justify-between font-type text-xs uppercase tracking-[0.25em]">
          <button disabled={p === 0} onClick={() => { page(); setP(p - 1); }} className="disabled:opacity-30">← Back</button>
          <button disabled={p === obj.pages.length - 1} onClick={() => { page(640); setP(p + 1); }} className="disabled:opacity-30">Turn page →</button>
        </div>
      </div>
    );
  } else if (obj.kind === 'photo') {
    body = (
      <div className="flex flex-col items-center">
        <div className={`${paper} w-72 p-3`}>
          {flipped ? (
            <div className="flex aspect-[4/5] items-center justify-center p-4 text-center font-display text-2xl italic">{obj.back}</div>
          ) : (
            <img src={portraitUrl('f-mid-1')} alt="" className="aspect-[4/5] w-full object-cover grayscale" />
          )}
        </div>
        <button onClick={() => { click(); setFlipped(!flipped); }} className="mt-4 font-type text-xs uppercase tracking-[0.25em] text-paper-dim hover:text-paper">Turn it over</button>
      </div>
    );
  } else if (obj.kind === 'envelope') {
    body = flipped ? (
      <div className={`${paper} w-full max-w-md p-8 font-display text-2xl italic leading-snug`}>{obj.letter}</div>
    ) : (
      <button onClick={() => { page(300); setFlipped(true); }} className="rounded-sm border border-paper-dim px-6 py-3 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-paper hover:text-ink">Break the wax seal</button>
    );
  } else if (obj.kind === 'drawer') {
    body = (
      <div className="w-full max-w-md rounded-sm border-4 border-[#3b2a18] bg-[#1b130b] p-6 text-center">
        {flipped ? (
          <p className="font-display text-3xl italic text-paper">{obj.note}</p>
        ) : (
          <>
            <p className="font-type text-sm text-paper-dim">Pens. Unpaid bills. A broken pocket watch. Nothing useful.</p>
            <button onClick={() => { tone(140, 120, { type: 'square', vol: 0.05 }); setFlipped(true); }} className="mt-5 font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">Knock on the bottom</button>
          </>
        )}
      </div>
    );
  } else {
    body = flipped ? (
      <div className="flex h-60 w-72 items-center justify-center bg-[#2a2016] font-display text-3xl tracking-[0.2em] text-paper/80 [text-shadow:0_1px_0_#000]">{obj.behind}</div>
    ) : (
      <div className="flex flex-col items-center">
        <img src={portraitUrl('m-old-1')} alt="" className="h-60 w-48 border-8 border-[#8a6a35] object-cover" />
        <button onClick={() => { click(); setFlipped(true); }} className="mt-4 font-type text-xs uppercase tracking-[0.25em] text-paper-dim hover:text-paper">Lift it off the wall</button>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-ink/90 p-4 backdrop-blur-sm">
      {body}
      <button onClick={onClose} className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke hover:text-paper">Put it back</button>
    </div>
  );
}

export default function WritingDesk({ params, submit, busy, hint }) {
  const [openKind, setOpenKind] = useState(null);
  const [seen, setSeen] = useState([]);
  const [guess, setGuess] = useState('');
  const [shake, setShake] = useState(false);
  const obj = params.objects.find((o) => o.kind === openKind);

  const open = (k) => {
    click();
    setOpenKind(k);
    setSeen((s) => (s.includes(k) ? s : [...s, k]));
  };
  const send = async (e) => {
    e.preventDefault();
    const ok = await submit(guess);
    if (!ok) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-sm border border-ash">
        <Scene objects={params.objects} open={open} />
        {obj && <Closeup key={obj.kind} obj={obj} onClose={() => setOpenKind(null)} />}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2 font-type text-[10px] uppercase tracking-[0.25em]">
        {params.objects.map((o) => (
          <button key={o.kind} onClick={() => open(o.kind)} className={`rounded-sm border px-2.5 py-1 ${seen.includes(o.kind) ? 'border-paper-dim text-paper-dim' : 'border-ash text-smoke'} hover:text-paper`}>
            {LABEL[o.kind]}
          </button>
        ))}
      </div>
      <form onSubmit={send} className="mt-6 flex gap-3" style={shake ? { animation: 'jitter 0.45s steps(2) 1' } : undefined}>
        <input
          value={guess}
          onChange={(e) => setGuess(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12))}
          placeholder="THE WORD"
          aria-label="The hidden word"
          className="w-52 rounded-sm border border-ash bg-ink px-4 py-3 text-center font-type text-lg tracking-[0.3em] text-paper outline-none focus:border-blood-bright"
        />
        <button disabled={busy || !guess} className="rounded-sm border border-blood-bright bg-blood px-5 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-blood-bright disabled:opacity-50">Answer</button>
      </form>
      <p className="mt-3 font-type text-xs text-smoke">Every object hides a word. Only one is the answer: read the riddle again.</p>
    </div>
  );
}
