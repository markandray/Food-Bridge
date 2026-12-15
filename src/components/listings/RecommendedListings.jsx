import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { subscribeRecentPickups } from '../../services/pickups.service';
import { subscribeRequests } from '../../services/requests.service';
import useSubscription from '../../hooks/useSubscription';
import { FOOD_TAGS, ROUTES } from '../../utils/constants';
import { recommendListings } from '../../utils/recommendations';
import ListingGrid from './ListingGrid';

function readPreferences(key) {
  try {
    const tags = JSON.parse(localStorage.getItem(key));
    return FOOD_TAGS.map(tag => tag.value).filter(value => Array.isArray(tags) && tags.includes(value));
  } catch {
    return [];
  }
}

// Mounted only for the Recommended sort. The parent keys this component by NGO.
export default function RecommendedListings({ uid, listings, loading, error, ...gridProps }) {
  const key = 'foodbridge:preferred-tags:' + uid;
  const [preferred, setPreferred] = useState(() => readPreferences(key));
  const [saved, setSaved] = useState(true);
  const [now, setNow] = useState(Date.now);
  const needs = useSubscription(JSON.stringify(['ngoId', uid]), subscribeRequests, 'Open requests unavailable.');
  const recent = useSubscription(uid, subscribeRecentPickups, 'Pickup history unavailable.');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const results = useMemo(() => recommendListings(listings, {
    requests: needs.data, history: recent.data, preferred, now,
  }), [listings, needs.data, recent.data, preferred, now]);

  function save(tags) {
    setPreferred(tags);
    try {
      if (tags.length) localStorage.setItem(key, JSON.stringify(tags));
      else localStorage.removeItem(key);
      window.dispatchEvent(new Event('foodbridge:preferences'));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  return (
    <>
      <section aria-label="Recommendation settings" className="mb-5 rounded-2xl bg-emerald-50 p-5 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-5" /> Recommended for you
          </h2>
          <Link className="text-sm font-medium underline underline-offset-4" to={ROUTES.FOOD_REQUESTS}>Review requests</Link>
        </div>
        <p className="mt-2 text-sm leading-6">
          Open requests, food preferences and recent collections shape this order. Pickup times and distance also count when available.
          Claiming here leaves your request open.
        </p>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold">
            <SlidersHorizontal className="mx-1 inline size-4" /> Food preferences{preferred.length ? ` (${preferred.length})` : ''}
          </summary>
          <p className="my-3">Boost these tags without hiding other foods. Check ingredients with the restaurant.</p>
          <div className="flex flex-wrap gap-2">
            {FOOD_TAGS.map(({ label, value }) => {
              const active = preferred.includes(value);
              return (
                <button key={value} type="button" aria-pressed={active}
                  className="rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-emerald-950 aria-pressed:bg-emerald-700 aria-pressed:text-white"
                  onClick={() => save(active ? preferred.filter(tag => tag !== value) : [...preferred, value])}>
                  {label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-3 text-xs">
            <span>{saved ? 'Preferences stay on this browser for your account.' : 'Browser storage unavailable. Changes apply to this view only.'}</span>
            {preferred.length > 0 && <button type="button" className="underline" onClick={() => save([])}>Clear preferences</button>}
          </div>
        </details>
        {(needs.error || recent.error) && <p className="mt-3 text-sm" role="status">
          {needs.error} {recent.error} Showing suggestions using the remaining information.
        </p>}
      </section>
      {!loading && !error && <p className="mb-4 text-sm text-slate-600 dark:text-slate-300" role="status">
        {needs.loading || recent.loading ? 'Updating recommendations…' :
          `${results.length} listing${results.length === 1 ? '' : 's'} with time left for pickup`}
      </p>}
      <ListingGrid {...gridProps} listings={results} loading={loading} error={error}
        emptyTitle="No pickup windows available" emptyDescription="Try adjusting your filters or check back for new donations." />
    </>
  );
}
