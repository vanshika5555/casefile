import { useEffect, useState } from 'react';

export default function OfflineBanner() {
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[100] border-b border-blood-bright/60 bg-blood/90 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-center font-type text-[11px] uppercase tracking-[0.25em] text-paper backdrop-blur">
      No signal. The phone lines to the house are down.
    </div>
  );
}
