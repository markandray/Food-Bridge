import { useCallback, useEffect, useState } from 'react';
import { requestError } from '../utils/requestError';

// One-shot reads. Ignore responses after navigation, logout or a newer refresh.
export default function useResource(key, load, fallback) {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!key) return;
    let active = true;
    async function fetchData() {
      try {
        const data = await load(key);
        if (active) setResult({ key, load, revision, data, error: null });
      } catch (cause) {
        if (!active) return;
        console.error(fallback, cause);
        setResult({ key, load, revision, data: null, error: requestError(cause, fallback) });
      }
    }
    fetchData();
    return () => { active = false; };
  }, [key, load, revision, fallback]);

  const current = key && result?.key === key && result.load === load && result.revision === revision;
  return {
    data: current ? result.data : null,
    error: current ? result.error : null,
    loading: Boolean(key && !current),
    refresh,
  };
}
