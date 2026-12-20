import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';

const stages = [
  ['Available', 'Garden Café posted 12 packets of vegetable pulao.', 'Claim pickup'],
  ['Claimed', 'Sunrise Community Kitchen reserved all 12 packets.', 'Confirm pickup'],
  ['Collected', 'The kitchen collected all 12 packets. The pickup is complete.', 'Replay'],
];

function Street({ stage }) {
  return (
    <svg viewBox="0 0 480 215" aria-hidden="true" className="w-full">
      <circle cx="260" cy="100" r="88" fill="#ffe3a3" />
      <path fill="#98d7be" d="M46 178V77h48V56h52v47h29V73h13V42h5v31h17v58h32V96h38v27h24V65h41v47h83v66Z" />
      <path fill="#fff7df" d="M124 42q0-14 17-11 12-26 34-8 23-3 22 19ZM302 54q0-14 14-12 13-24 33-6 16 0 17 18Z"/>
      <g fill="#297765">
        {[25, 184, 298, 452].map(x => <rect key={x} x={x - 15} y="109" width="30" height="70" rx="15"/>)}
      </g>
      <path fill="#ffc27d" d="M43 75h115v103H43z"/>
      <path fill="#fff4d9" d="M39 65h123v31H39z"/>
      <text x="100" y="86" textAnchor="middle" fontWeight="800" fontSize="14" fill="#064e3b">CAFÉ</text>
      <path fill="#134e4a" d="M54 124h49v37H54zM113 124h34v54h-34Z"/>
      {Array.from({length: 7}, (_, i) => (
        <path key={i} transform={'translate(' + (34 + i * 19) + ' 95)'} fill={i % 2 ? '#fff6de' : '#ef6739'} d="M0 0h19v16a9.5 9.5 0 0 1-19 0Z"/>
      ))}
      <path fill="#fff4d9" d="M323 99l56-36 56 36v79H323Z"/>
      <path d="M315 101l64-43 64 43" stroke="#ef6739" strokeWidth="11" strokeLinecap="round" fill="none"/>
      <path fill="#116655" d="M359 178v-31a20 20 0 0 1 40 0v31Zm-26-56h16v27h-16Zm76 0h16v27h-16Z"/>
      <path fill="#ef6739" d="M379 115l-13-13c-10-11 5-21 13-11 8-10 23 0 13 11Z"/>
      <rect x="4" y="177" width="472" height="19" rx="9" fill="#06483e"/>
      <path stroke="#91ccb5" strokeWidth="2" strokeDasharray="15 12" d="M22 187h440"/>
      <g className="motion-safe:transition-transform motion-safe:duration-700" style={{ transform: 'translateX(' + [93, 184, 281][stage] + 'px)' }}>
        <rect y="128" width="81" height="50" rx="7" fill="#ff914d"/>
        <path fill="#ffcb75" d="M81 141h21l14 18v19H81Z"/>
        <path fill="#134e4a" d="M87 146h12l9 13H87Z"/>
        <path fill="#fff5d6" d="M24 151h34q-4 24-30 12ZM34 148q-6-10 1-14-2 7 4 14Zm11 0q-6-10 1-14-2 7 4 14Z"/>
        {[21, 93].map(x => <circle key={x} cx={x} cy="178" r="8" fill="#ffe3a3" stroke="#142c33" strokeWidth="7"/>)}
      </g>
    </svg>
  );
}

export default function PickupPreview() {
  const [stage, setStage] = useState(0);
  const [status, message, action] = stages[stage];
  const Icon = stage === 2 ? RotateCcw : ArrowRight;
  return (
    <section aria-label="Sample pickup" className="mx-auto w-full max-w-md">
      <Street stage={stage} />
      <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-xl dark:bg-slate-800 dark:text-white">
        <div className="flex items-center justify-between gap-2 text-sm font-semibold">
          <span>Sample pickup</span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-900">{status}</span>
        </div>
        <p aria-live="polite" className="my-3 min-h-12 leading-6">{message}</p>
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1" aria-hidden="true">
            {stages.map(([name], i) => <span key={name} className={'h-1.5 w-5 rounded ' + (stage >= i ? 'bg-emerald-500' : 'bg-slate-300')} />)}
          </div>
          <button onClick={() => setStage((stage + 1) % stages.length)} className="inline-flex items-center gap-2 py-2 text-sm font-bold text-emerald-800 hover:underline dark:text-emerald-300">
            {action} <Icon size={16} aria-hidden="true"/>
          </button>
        </div>
      </div>
    </section>
  );
}
