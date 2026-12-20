import ImpactValue from './ImpactValue';

const tones = {
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  orange: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
};

export default function ImpactCounter({ value, label, suffix = '', icon: Icon, color, loading, className }) {
  const amount = <ImpactValue value={Number(value ?? 0)} animate />;
  if (!label) return <span className={className}>{amount}</span>;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
      <span className={`rounded-xl p-2 ${tones[color] || tones.emerald}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 wrap-anywhere">
        {loading ? (
          <div role="status" className="h-7 rounded-md bg-slate-100 motion-safe:animate-pulse dark:bg-slate-700">
            <span className="sr-only">Loading {label}</span>
          </div>
        ) : (
          <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">{amount}{suffix}</p>
        )}
        <p className="text-sm text-slate-600 dark:text-slate-300">{label}</p>
      </div>
    </div>
  );
}
