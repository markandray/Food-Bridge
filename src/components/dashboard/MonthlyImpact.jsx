import { useState } from 'react';
import { Download } from 'lucide-react';
import { exportToCSV } from '../../utils/csvExport';

const metrics = { pickups: 'Completed pickups', kg: 'Kilograms', packets: 'Packets', boxes: 'Boxes', meals: 'Estimated meals' };
const formatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
const label = month => new Date(month + '-01T00:00:00Z').toLocaleDateString('en-IN', {
  month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
});

export default function MonthlyImpact({ months, scope }) {
  const [period, setPeriod] = useState(6);
  const [metric, setMetric] = useState('pickups');
  const rows = months.slice(-period);
  const max = Math.max(1, ...rows.map(row => row[metric]));
  const sum = rows.reduce((total, row) => total + row[metric], 0);
  const download = () => exportToCSV(rows, `foodbridge-${scope}-${period}-months.csv`, [
    { key: 'month', label: 'Month (IST)' },
    ...Object.entries(metrics).map(([key, label]) => ({ key, label })),
  ]);
  return (
    <section aria-label="Monthly impact" className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm sm:p-7 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold">Monthly impact</h2>
        <button onClick={download} className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:underline">
          <Download size={16} /> Download CSV
        </button>
      </div>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <select aria-label="Impact metric" value={metric} onChange={event => setMetric(event.target.value)}
          className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium dark:border-slate-600 dark:bg-slate-800">
          {Object.entries(metrics).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select>
        <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {[3, 6, 12].map(value => <button key={value} aria-pressed={period === value} onClick={() => setPeriod(value)}
            className="rounded-lg px-2 sm:px-3 py-2 text-xs font-semibold aria-pressed:bg-emerald-700 aria-pressed:text-white">
            {value} months
          </button>)}
        </div>
      </div>
      <p aria-live="polite" className="mb-5 text-sm">
        <strong className="mr-2 text-2xl tabular-nums">{formatter.format(sum)}</strong>
        {metrics[metric].toLowerCase()} · {label(rows[0].month)} – {label(rows.at(-1).month)}
      </p>
      <ol className="space-y-3">
        {rows.map(row => (
          <li key={row.month} className="flex items-center gap-3 text-sm tabular-nums">
            <span className="w-20 shrink-0">{label(row.month)}</span>
            <div aria-hidden="true" className="h-3.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-700">
              <div className="h-full rounded-full bg-linear-to-r from-teal-600 to-emerald-500 dark:from-teal-400 dark:to-emerald-300 motion-safe:transition-[width] motion-safe:duration-300" style={{ width: 100 * row[metric] / max + '%' }} />
            </div>
            <strong className="min-w-12 text-right text-emerald-800 dark:text-emerald-300">{formatter.format(row[metric])}</strong>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-xs leading-5 text-slate-600 dark:text-slate-300">
        Months follow Indian Standard Time. The latest month is partial. CSV includes all five measures for the selected months.
      </p>
    </section>
  );
}
