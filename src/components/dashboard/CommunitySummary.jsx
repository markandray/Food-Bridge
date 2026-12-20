import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package, Leaf, Utensils, Boxes, Heart } from 'lucide-react';
import useResource from '../../hooks/useResource';
import { getCommunityImpact } from '../../services/impact.service';
import { ROUTES } from '../../utils/constants';

const cards = [
  ['pickups', 'Completed pickups', Package],
  ['kg', 'Kilograms collected', Leaf],
  ['packets', 'Packets collected', Utensils],
  ['boxes', 'Boxes collected', Boxes],
  ['meals', 'Estimated meals', Heart],
];

function ImpactValue({ value, animate }) {
  const ref = useRef(null);
  const formatted = value.toLocaleString('en-IN');
  useEffect(() => {
    if (!animate || !value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const node = ref.current;
    const start = performance.now();
    const format = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
    let frame;
    function tick(time) {
      const t = Math.max(0, (time - start) / 750);
      if (t >= 1) {
        node.textContent = formatted;
        return;
      }
      node.textContent = format.format(Math.floor(value * (1 - (1 - t) ** 3)));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      node.textContent = formatted;
    };
  }, [animate, formatted, value]);
  return <><span className="sr-only">{formatted}</span><span aria-hidden="true" ref={ref}>{formatted}</span></>;
}

export default function CommunitySummary({ children }) {
  const { data, loading, error, refresh } = useResource('community', getCommunityImpact, 'Impact totals are unavailable.');
  return (
    <section aria-label="Community totals">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">All-time community impact</h2>
          {!children && <Link to={ROUTES.IMPACT} className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-300">Explore impact <ArrowRight size={16} /></Link>}
        </div>
        {loading ? <p role="status" className="py-4">Loading totals…</p> : error ? (
          <p role="alert" className="mt-3 text-red-700 dark:text-red-300">{error} <button className="underline" onClick={refresh}>Try again</button></p>
        ) : !data ? <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Community totals will appear after the first impact report is published.</p> : (
          <>
            <dl className="my-6 grid grid-cols-2 gap-5 lg:grid-cols-5">
              {cards.map(([key, title, Icon]) => (
                <div key={key} className="flex flex-col gap-1">
                  <dt className="order-last text-sm text-slate-600 dark:text-slate-300">{title}</dt>
                  <dd className="break-words text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                    <Icon aria-hidden="true" className="mb-2 size-5 text-emerald-600 dark:text-emerald-400" />
                    <ImpactValue value={data.total[key]} animate={!children} />
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
              <span>{data.restaurants} participating {data.restaurants === 1 ? 'restaurant' : 'restaurants'} · {data.ngos} {data.ngos === 1 ? 'NGO' : 'NGOs'}</span>
              <span>Updated {new Date(data.asOf).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST</span>
            </div>
          </>
        )}
      </div>
      {data && children?.(data)}
    </section>
  );
}
