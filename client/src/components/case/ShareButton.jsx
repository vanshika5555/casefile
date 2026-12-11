import { useState } from 'react';

/** share a result: native share sheet on phones, copy link elsewhere, and the card as an image */
export default function ShareButton({ c }) {
  const [msg, setMsg] = useState('');
  const url = `${window.location.origin}/r/${c.id}`;
  const text = `${c.reveal?.accusation?.correct ? 'I caught the killer' : 'The killer got away from me'} in “${c.title}” on CASEFILE: ${c.reveal?.accusation?.score ?? 0} points. Can you do better?`;

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CASEFILE', text, url });
        return;
      } catch {
        /* cancelled: fall back to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setMsg('Link copied');
    } catch {
      setMsg(url);
    }
    setTimeout(() => setMsg(''), 2500);
  };

  return (
    <span className="flex flex-wrap items-center gap-4">
      <button onClick={share} className="rounded-sm border border-paper-dim px-6 py-4 font-type text-xs uppercase tracking-[0.25em] text-paper hover:bg-paper hover:text-ink">
        Share result
      </button>
      <a href={`/api/share/${c.id}/card.png`} download={`casefile-${c.id}.png`} className="font-type text-xs uppercase tracking-[0.25em] text-smoke hover:text-paper">
        Download card
      </a>
      {msg && <span className="font-type text-xs text-brass">{msg}</span>}
    </span>
  );
}
