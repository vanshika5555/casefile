import { useEffect, useState } from 'react';

export default function useCountdown(ms) {
  const [left, setLeft] = useState(ms);
  useEffect(() => {
    if (ms == null) return;
    const end = Date.now() + ms;
    setLeft(ms);
    const id = setInterval(() => setLeft(Math.max(0, end - Date.now())), 1000);
    return () => clearInterval(id);
  }, [ms]);
  if (left == null) return '';
  const s = Math.floor(left / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
