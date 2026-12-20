import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Code2, Database, Monitor, ShieldCheck } from 'lucide-react';
import DemoLauncher from '../components/DemoLauncher';
import { ROUTES } from '../utils/constants';

const repo = 'https://github.com/markandray/Food-Bridge';
const layers = [
  [Monitor, 'React on Firebase Hosting', 'Restaurants, NGOs and reviewers use separate dashboards.'],
  [ShieldCheck, 'Authentication and Firestore rules', 'Firebase identifies the user. Rules check each read and write.'],
  [Database, 'Cloud Firestore', 'A transaction links the listing to one pickup. Listeners update both dashboards.'],
];

const decisions = [
  {
    question: 'What if two NGOs claim the same meal?',
    answer: 'Both can see an available listing. I put the availability check, pickup creation and listing update in one transaction. If another claim wins, Firestore retries the transaction. The second NGO sees that the food is already reserved.',
    file: 'src/services/pickups.service.js', label: 'Read the pickup transaction',
  },
  {
    question: 'How can visitors see impact without seeing pickup addresses?',
    answer: 'I wrote a script that counts completed pickups and publishes a dated summary. The public dashboard reads that one document. Publishing is manual to stay on the Spark plan, so recent pickups can take time to appear.',
    file: 'scripts/community-impact.mjs', label: 'See how the summary is published',
  },
  {
    question: 'Why was the homepage loading Google sign-in scripts?',
    answer: 'A mobile network trace showed Firebase preparing a Google popup before anyone asked to sign in. I kept session persistence and moved popup setup to the sign-in action. In two live mobile Lighthouse runs, the initial transfer fell from 348 KiB to 208 KiB. Both runs measured the same homepage text.',
    file: 'scripts/pwa.test.mjs', label: 'See the browser regression check',
  },
];

export default function About() {
  return (
    <div className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <header className="bg-linear-to-br from-emerald-950 to-teal-800 text-white">
        <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="font-semibold text-emerald-200">About FoodBridge · Built by Markandray Rathod</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            From a restaurant kitchen <span className="text-orange-200">to a verified pickup</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-emerald-50">
            A restaurant has 12 packets of pulao left after lunch. Two nearby NGOs can collect them.
            I built FoodBridge so the restaurant can offer the food once, coordinate with one team and confirm collection before the pickup window closes.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <DemoLauncher />
            <a href={repo} className="inline-flex items-center gap-2 py-2 font-semibold hover:underline"><Code2 aria-hidden="true" /> View source on GitHub</a>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl space-y-14 px-5 py-12 sm:px-8">
        <section aria-labelledby="architecture">
          <h2 id="architecture" className="text-3xl font-bold tracking-tight">How a claim reaches both dashboards</h2>
          <figure className="mt-6">
            <ol className="grid items-stretch gap-3 md:grid-cols-3">
              {layers.map(([Icon, title, text], i) => (
                <li key={title} className="flex flex-col items-center gap-3 md:flex-row">
                  {i > 0 && <ArrowDown aria-hidden="true" className="shrink-0 text-emerald-700 md:-rotate-90 dark:text-emerald-300" />}
                  <div className="h-full w-full rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
                    <Icon aria-hidden="true" className="text-emerald-700 dark:text-emerald-300" />
                    <h3 className="mt-3 font-bold">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <figcaption className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
              The guided demo runs separately in browser memory. You can try both sides of the handoff without creating an account or changing public totals.
            </figcaption>
          </figure>
        </section>
        <section aria-labelledby="decisions">
          <h2 id="decisions" className="text-3xl font-bold tracking-tight">Engineering decisions</h2>
          {decisions.map(({ question, answer, file, label }) => (
            <article key={file} className="grid gap-4 border-b border-slate-200 py-7 md:grid-cols-3 md:gap-10 dark:border-slate-700">
              <h3 className="text-xl font-semibold">{question}</h3>
              <div className="md:col-span-2">
                <p className="leading-7 text-slate-700 dark:text-slate-200">{answer}</p>
                <a href={repo + '/blob/main/' + file} className="mt-3 inline-block font-semibold text-emerald-800 underline underline-offset-4 dark:text-emerald-300">{label}</a>
              </div>
            </article>
          ))}
        </section>
        <Link to={ROUTES.IMPACT} className="inline-flex items-center gap-2 font-bold text-emerald-800 hover:underline dark:text-emerald-300">
          Explore community impact <ArrowRight aria-hidden="true" size={18} />
        </Link>
      </div>
    </div>
  );
}
