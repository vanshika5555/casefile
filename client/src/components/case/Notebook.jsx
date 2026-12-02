export default function Notebook({ notes = [], suspects = [], title = 'Notebook', empty = 'Nothing yet. Make them talk.' }) {
  const name = (id) => suspects.find((s) => s.id === id)?.name || 'Someone';
  return (
    <div className="rounded-sm border border-ash bg-[#11100e] p-5 shadow-inner">
      <div className="flex items-center justify-between">
        <div className="font-type text-xs uppercase tracking-[0.3em] text-smoke">{title}</div>
        <span className="font-type text-[10px] text-smoke">{notes.length} entries</span>
      </div>
      {notes.length === 0 ? (
        <p className="mt-3 font-type text-sm text-smoke/80">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {notes.map((n, i) => (
            <li key={i} className="border-l-2 pl-3 font-type text-sm leading-snug" style={{ borderColor: n.kind === 'admission' ? '#c4141f' : '#5c5650' }}>
              <span className="block text-[10px] uppercase tracking-[0.25em] text-smoke">
                {name(n.suspectId)} · {n.kind === 'admission' ? 'cracked' : 'said'}
              </span>
              <span className={n.kind === 'admission' ? 'text-paper' : 'text-paper-dim'}>{n.text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
