import { useState } from 'react';

export default function Field({ label, error, type = 'text', hint, ...props }) {
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  return (
    <label className="block">
      <span className="font-type text-[11px] uppercase tracking-[0.25em] text-smoke">{label}</span>
      <div className="relative mt-1.5">
        <input
          type={isPw && show ? 'text' : type}
          className={`w-full rounded-sm border bg-ink/80 px-3.5 py-3 font-type text-paper outline-none transition placeholder:text-smoke/50 focus:border-blood-bright focus:shadow-[0_0_0_3px_rgba(196,20,31,0.2)] ${error ? 'border-blood-bright' : 'border-ash'}`}
          aria-invalid={!!error}
          {...props}
        />
        {isPw && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-1 top-1/2 min-h-8 min-w-12 -translate-y-1/2 px-2 font-type text-[10px] uppercase tracking-widest text-smoke hover:text-paper"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error ? (
        <span className="mt-1 block font-type text-xs text-blood-bright">{error}</span>
      ) : hint ? (
        <span className="mt-1 block font-type text-xs text-smoke/80">{hint}</span>
      ) : null}
    </label>
  );
}
