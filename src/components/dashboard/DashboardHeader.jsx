export default function DashboardHeader({ area, title, description, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-linear-to-br from-emerald-950 via-emerald-900 to-teal-800 p-5 text-white sm:p-7 dark:ring-1 dark:ring-emerald-800">
      <div className="min-w-0 flex-auto">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">{area}</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm leading-6 text-emerald-50 wrap-anywhere">{description}</p>
      </div>
      <div className="flex flex-wrap gap-2 [&>a]:inline-flex [&>a]:items-center [&>a]:gap-2 [&>a]:rounded-xl [&>a]:px-4 [&>a]:py-3 [&>a]:text-sm [&>a]:font-semibold [&>a]:transition-colors">
        {children}
      </div>
    </header>
  );
}
