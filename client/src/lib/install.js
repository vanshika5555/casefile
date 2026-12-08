import { useEffect, useState } from 'react';

/** PWA install: capture the browser's prompt so we can offer it from our own button */
let deferred = null;
const subs = new Set();
const notify = () => subs.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export const isStandalone = () =>
  typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
const isIos = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    subs.add(fn);
    return () => subs.delete(fn);
  }, []);
  if (isStandalone()) return { mode: 'installed' };
  if (deferred)
    return {
      mode: 'prompt',
      install: async () => {
        deferred.prompt();
        await deferred.userChoice.catch(() => null);
        deferred = null;
        notify();
      },
    };
  if (isIos()) return { mode: 'ios' };
  return { mode: 'none' };
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
