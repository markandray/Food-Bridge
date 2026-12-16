import CommunitySummary from '../components/dashboard/CommunitySummary';
import MonthlyImpact from '../components/dashboard/MonthlyImpact';
import { KG_TO_MEALS_RATIO } from '../utils/constants';

export default function Impact() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <header className="bg-gradient-to-br from-emerald-950 to-emerald-800 px-5 pb-20 pt-12 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-200">FoodBridge · Impact report</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">Food collected by our community</h1>
          <p className="mt-4 max-w-2xl text-emerald-100">Explore completed pickups between restaurants and NGOs across FoodBridge.</p>
        </div>
      </header>
      <div className="relative mx-auto -mt-10 max-w-5xl px-4 pb-14">
        <CommunitySummary>{data => <MonthlyImpact months={data.months} scope="community" />}</CommunitySummary>
        <section className="max-w-3xl space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">How we count</h2>
          <p>Each completed pickup with a valid date and quantity counts once. Partner counts include only organizations with completed pickups. Open and cancelled claims are excluded.</p>
          <p>We estimate {KG_TO_MEALS_RATIO} meals per kilogram, rounded down for each pickup. This estimates portions, not how many people ate. Packets and boxes stay separate because their weights vary.</p>
          <p>Totals reflect the latest published report. The public summary contains no participant names, addresses or pickup codes.</p>
        </section>
      </div>
    </div>
  );
}
