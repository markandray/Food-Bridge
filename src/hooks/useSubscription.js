import { useEffect, useState } from 'react';
import { requestError } from '../utils/requestError';

const empty = [];

// Keep results scoped to the current account, query or chat, even before cleanup runs.
export default function useSubscription(key, subscribe, fallback) {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    if (!key) return;
    let active = true;
    const receive = (data) => {
      if (active) setSnapshot({ key, subscribe, data, error: null });
    };
    const fail = (cause) => {
      if (active) setSnapshot({ key, subscribe, data: empty, error: requestError(cause, fallback) });
    };
    let unsubscribe;
    try {
      unsubscribe = subscribe(key, receive, fail);
    } catch (cause) {
      fail(cause);
    }
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [key, subscribe, fallback]);

  const current = key && snapshot?.key === key && snapshot.subscribe === subscribe;
  return {
    data: current ? snapshot.data : empty,
    error: current ? snapshot.error : null,
    loading: Boolean(key && !current),
  };
}
