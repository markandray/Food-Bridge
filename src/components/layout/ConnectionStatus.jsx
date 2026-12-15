import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

function subscribe(listener) {
  window.addEventListener('offline', listener);
  window.addEventListener('online', listener);
  return () => {
    window.removeEventListener('offline', listener);
    window.removeEventListener('online', listener);
  };
}

export default function ConnectionStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  return (
    <div role="status">
      {!online && (
        <p className="bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-950">
          <WifiOff className="mr-2 inline size-4" aria-hidden="true" />
          You’re offline. Listings may be out of date. Reconnect before confirming a pickup.
        </p>
      )}
    </div>
  );
}
