import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Button from '../common/Button';
import PickupTour from './PickupTour';
import Handoff from './Handoff';

const roles = ['Restaurant', 'NGO', 'Admin'];
const minute = 60000;
const day = 1440 * minute;
const field = 'min-w-0 rounded-lg border border-slate-300 bg-white dark:bg-slate-900 dark:border-slate-600 p-2';

function sampleSession() {
  const now = Date.now();
  return {
    now,
    listings: [
      ['Vegetable pulao', 12, 'Garden Café', 'Sunrise Community Kitchen', 90, 'Draft'],
      ['Dal and rice', 18, 'Cedar Bistro', 'Neighbourhood Pantry', 45, 'Available'],
      ['Chapati rolls', 24, 'Orchard Kitchen', 'Sunrise Community Kitchen', 120, 'Available'],
    ].map(([food, packets, restaurant, ngo, minutes, status]) => ({
      food, packets, restaurant, ngo, status, deadline: now + minutes * minute, messages: [],
    })),
    history: [
      { food: 'Idli', packets: 16, at: now - 2 * day },
      { food: 'Lemon rice', packets: 22, at: now - 12 * day },
      { food: 'Poha', packets: 10, at: now - 21 * day },
    ],
  };
}

function Impact({ history, now }) {
  const [days, setDays] = useState(7);
  const rows = history.filter(row => row.at >= now - days * day);
  const packets = rows.reduce((sum, row) => sum + row.packets, 0);
  return (
    <section className="rounded-xl bg-emerald-950 p-4 text-white space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Community impact</h3>
        <select aria-label="Impact period" value={days} onChange={e => setDays(Number(e.target.value))}
          className="rounded-md bg-emerald-800 p-1.5">
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      <p aria-live="polite" className="text-lg font-bold">{packets} packets · {rows.length} {rows.length === 1 ? 'pickup' : 'pickups'}</p>
      <details>
        <summary className="cursor-pointer text-emerald-200">Pickup history</summary>
        {rows.map(row => (
          <div key={row.at} className="flex justify-between gap-2 pt-2">
            <span>{new Date(row.at).toLocaleDateString()} · {row.food}</span>
            <span>{row.packets} packets</span>
          </div>
        ))}
      </details>
    </section>
  );
}

function Dashboard({ reset }) {
  const [guided, setGuided] = useState(false);
  const [session, setSession] = useState(sampleSession);
  const [role, setRole] = useState('Restaurant');
  const [index, setIndex] = useState(0);
  const [verified, setVerified] = useState(false);
  const [resolved, setResolved] = useState(false);
  const { listings, history, now } = session;
  const item = listings[index];
  const expired = item.deadline <= now;
  const restaurant = role === 'Restaurant';

  useEffect(() => {
    const timer = setInterval(() => setSession(prev => ({ ...prev, now: Date.now() })), 10000);
    return () => clearInterval(timer);
  }, []);

  function update(changes) {
    const time = Date.now();
    if (item.status !== 'Claimed' && item.deadline <= time) {
      setSession({ ...session, now: time });
      return;
    }
    setSession({
      now: time,
      listings: listings.map(row => row === item ? { ...item, ...changes } : row),
      history: changes.status === 'Collected'
        ? [{ food: item.food, packets: item.packets, at: time }, ...history] : history,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="w-full">Sample data only. Switch roles to try both sides of a pickup.</p>
        <Button size="sm" variant="secondary" onClick={() => setGuided(!guided)}>
          {guided ? 'Exit tour' : 'Start guided tour'}
        </Button>
        <button className="flex items-center gap-1 font-semibold underline" onClick={reset}>
          <RotateCcw size={15} /> Reset demo
        </button>
      </div>
      {guided && (
        <PickupTour donation={listings[0]} {...{ now, verified, resolved, role, index }}
          navigate={target => {
            setRole(target);
            setIndex(0);
          }} />
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Demo role">
        {roles.map(name => (
          <button key={name} aria-pressed={role === name} onClick={() => setRole(name)}
            className="flex-1 rounded-lg border border-emerald-600 px-3 py-2 font-semibold aria-pressed:bg-emerald-700 aria-pressed:text-white">
            {name}
          </button>
        ))}
      </div>
      {role === 'Admin' ? (
        <section className="space-y-3 rounded-xl bg-slate-100 dark:bg-slate-900 p-4">
          <h3 className="font-bold">Sunrise Community Kitchen</h3>
          <p>Registration and address checks passed.</p>
          {verified ? <p>NGO verified</p> :
            <Button onClick={() => setVerified(true)}>Approve verification</Button>}
          <hr className="border-slate-300 dark:border-slate-700" />
          <h3 className="font-bold">Report · Duplicate listing</h3>
          <p>The donor removed the duplicate breakfast listing.</p>
          {resolved ? <p>Report resolved</p> :
            <Button variant="secondary" onClick={() => setResolved(true)}>Resolve report</Button>}
        </section>
      ) : (
        <section className="space-y-3">
          <select aria-label="Sample donation" className={field + ' w-full'} value={index} onChange={e => setIndex(Number(e.target.value))}>
            {listings.map((row, i) => (
              <option key={row.food} value={i}>{row.food} · {row.status}</option>
            ))}
          </select>
          <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-4 space-y-3">
            <h3 className="font-bold text-base">{restaurant ? item.restaurant : item.ngo}</h3>
            <p>{restaurant ? 'Partner NGO · ' + item.ngo : 'From ' + item.restaurant}
              {item.ngo === 'Sunrise Community Kitchen' && verified && <strong> · Verified NGO</strong>}</p>
            <p>{item.food} · {item.packets} packets</p>
            {item.status !== 'Collected' && <p>{expired ? 'Pickup window closed' :
              'Pickup closes in ' + Math.ceil((item.deadline - now) / minute) + ' min'}</p>}
            {item.status === 'Draft' && !expired && (restaurant ? (
              <form className="flex flex-wrap items-center gap-2" onSubmit={e => {
                e.preventDefault();
                update({ status: 'Available', packets: e.currentTarget.elements.packets.valueAsNumber });
              }}>
                <label>Packets <input className={field + ' w-20'} type="number" min="1" max="500" required name="packets" defaultValue={item.packets} /></label>
                <Button type="submit">Publish donation</Button>
              </form>
            ) : <p>Switch to Restaurant to publish this draft or choose an available donation.</p>)}
            {item.status === 'Available' && !expired && (restaurant ?
              <p>Switch to NGO to claim this donation.</p> :
              <Button onClick={() => update({ status: 'Claimed' })}>Claim donation</Button>)}
            {item.status === 'Claimed' && <Handoff key={index + role} {...{ item, role, now, update }} />}
            {item.status === 'Collected' && <p role="status" className="font-bold">Pickup complete! Check the updated community impact below.</p>}
          </div>
        </section>
      )}
      <Impact history={history} now={now} />
    </div>
  );
}

export default function DemoSession() {
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
      <Dashboard key={version} reset={() => setVersion(version + 1)} />
    </div>
  );
}
