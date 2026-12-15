import { useEffect, useSyncExternalStore } from 'react';

// One timer for all visible cards. Refresh immediately after a sleeping tab resumes.
const listeners = new Set();
let now = Date.now();
let timer;
function tick() {
  now = Date.now();
  listeners.forEach(listener => listener());
}
function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    tick();
    timer = setInterval(tick, 10000);
    document.addEventListener('visibilitychange', tick);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    }
  };
}
export default function useClock(snapshot) {
  useEffect(() => { if (snapshot) tick(); }, [snapshot]);
  return useSyncExternalStore(subscribe, () => now);
}
