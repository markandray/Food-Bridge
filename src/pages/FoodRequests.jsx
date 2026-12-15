import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Clock, HandHeart, MapPin, Plus, ChevronDown } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useSubscription from '../hooks/useSubscription';
import useToast from '../hooks/useToast';
import Sidebar from '../components/layout/Sidebar';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import { FOOD_UNITS, ROLES, ROUTES } from '../utils/constants';
import { formatDateTime, formatPickupWindow } from '../utils/dateHelpers';
import { requestError } from '../utils/requestError';
import { claimListing } from '../services/pickups.service';
import {
  subscribeAvailableDonations, publishRequest, closeRequest, subscribeRequests, subscribeOffers,
  subscribeMyOffer, subscribeOfferedListing, sendOffer, withdrawOffer,
} from '../services/requests.service';

const input = 'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white';
const muted = 'text-sm text-slate-500 dark:text-slate-400';
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800';

function useAction() {
  const [busy, setBusy] = useState(false);
  const { showSuccess, showError } = useToast();
  async function run(action, message) {
    setBusy(true);
    try {
      await action();
      showSuccess(message);
    } catch (error) {
      showError(requestError(error, 'Could not save. Check the request and try again.'));
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

function NewRequest({ user, close }) {
  const { busy, run } = useAction();
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (values.foodName.trim().length < 2) return setError('Describe the food you need.');
    if (!(Date.parse(values.neededBy) > Date.now())) return setError('Choose a future collection deadline.');
    run(async () => {
      await publishRequest(values, user);
      close();
    }, 'Request published.');
  }
  return (
    <Modal isOpen title="New food request" onClose={close}>
      <form onSubmit={submit} className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
        <label className="block">Food needed
          <input className={input} required name="foodName" placeholder="e.g. Cooked rice" maxLength={80} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>Quantity<input className={input} name="quantity" type="number" min="0.1" max="10000" step="0.1" required /></label>
          <label>Unit<select className={input} name="unit">{FOOD_UNITS.map(unit =>
            <option key={unit.value} value={unit.value}>{unit.label}</option>)}</select></label>
        </div>
        <label className="block">City<select className={input} name="city">
          {(user.cities?.length ? user.cities : [user.city]).map(city => <option key={city}>{city}</option>)}
        </select></label>
        <label className="block">Needed by<input className={input} type="datetime-local" name="neededBy" required /></label>
        <p className={muted}>Restaurants in this city will see your organisation and request. Leave out personal contact details.</p>
        {error && <p role="alert" className="text-red-500">{error}</p>}
        <Button fullWidth type="submit" loading={busy}>Publish request</Button>
      </form>
    </Modal>
  );
}

function eligible(item, need, now) {
  return item?.status === 'available' && item.city === need.city && item.expiryTime?.toMillis() > now
    && item.pickupWindowEnd?.toMillis() > now && item.pickupWindowStart?.toMillis() <= need.neededBy.toMillis();
}

function OfferForm({ need, user, now }) {
  const { data, loading, error } = useSubscription(user.uid, subscribeAvailableDonations, 'Unable to load listings.');
  const offer = useSubscription(JSON.stringify([need.id, user.uid]), subscribeMyOffer, 'Unable to check your offer.');
  const { busy, run } = useAction();
  const [selected, setSelected] = useState('');
  const options = data.filter(item => eligible(item, need, now));
  const choice = options.find(item => item.id === selected);
  const current = offer.data[0];
  const sent = options.find(item => item.id === current?.listingId);
  if (loading || offer.loading) return <p>Checking listings…</p>;
  if (error || offer.error) return <p role="alert">{error || offer.error}</p>;
  return (
    <div className="space-y-3">
      {current && <div className="flex flex-wrap items-center justify-between gap-2">
        <p>{sent && current.version?.isEqual(sent.updatedAt ?? sent.createdAt)
          ? `Offered: ${sent.foodName} · ${sent.quantity} ${sent.unit}` : 'Your previous offer has changed or is unavailable.'}</p>
        <Button size="sm" variant="secondary" disabled={busy}
          onClick={() => run(() => withdrawOffer(need.id, user.uid), 'Offer withdrawn.')}>Withdraw offer</Button>
      </div>}
      {options.length ? <>
        <label className="block text-sm">Available listing
          <select className={input} value={choice?.id ?? ''} onChange={event => setSelected(event.target.value)}>
            <option value="">Select a donation</option>
            {options.map(item => <option key={item.id} value={item.id}>{item.foodName} · {item.quantity} {item.unit} · {formatDateTime(item.pickupWindowStart)}</option>)}
          </select>
        </label>
        <p className={muted}>The listing remains available until an NGO claims it.</p>
        <Button disabled={!choice} loading={busy} onClick={() => run(async () => {
          await sendOffer(need.id, choice, user.uid);
          setSelected('');
        }, 'Offer sent.')}>{current ? 'Replace offer' : 'Send offer'}</Button>
      </> : <p>No available listings match this city and deadline. <Link className="underline text-emerald-600" to={ROUTES.RESTAURANT_POST_FOOD}>Post food</Link></p>}
    </div>
  );
}

function Offer({ offer, need, user, now }) {
  const { data, loading, error } = useSubscription(offer.listingId, subscribeOfferedListing, 'Unable to read this offer.');
  const { busy, run } = useAction();
  const navigate = useNavigate();
  const item = data[0];
  if (loading) return <p>Checking availability…</p>;
  if (error) return <p role="alert">{error}</p>;
  if (!eligible(item, need, now) || !offer.version.isEqual(item.updatedAt ?? item.createdAt)) {
    return <p className={muted}>This listing has changed or is no longer available.</p>;
  }
  function accept() {
    run(async () => {
      await claimListing(offer.listingId, user, { ...offer, requestId: need.id, restaurantId: offer.id });
      navigate(ROUTES.NGO_CLAIMED_PICKUPS);
    }, 'Offer accepted. Arrange collection in My Pickups.');
  }
  return (
    <div className="space-y-2 rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950">
      <h3 className="font-semibold">{item.restaurantName} · {item.foodName} · {item.quantity} {item.unit}</h3>
      <p className="text-sm">{item.pickupAddress} · {formatPickupWindow(item.pickupWindowStart, item.pickupWindowEnd)}</p>
      <p className="text-sm">Expires {formatDateTime(item.expiryTime)}. Accepting this entire listing closes your request.</p>
      <Button onClick={accept} loading={busy}>Accept and claim</Button>
    </div>
  );
}

function Offers({ need, user, now }) {
  const { data, loading, error } = useSubscription(need.id, subscribeOffers, 'Could not load offers.');
  const { busy, run } = useAction();
  return (
    <div className="space-y-3">
      {loading ? <p>Loading offers…</p> : error ? <p role="alert">{error}</p> : data.length
        ? data.map(offer => <Offer key={offer.id} {...{ offer, need, user, now }} />)
        : <p className={muted}>No offers yet. New offers will appear here.</p>}
      <Button variant="secondary" size="sm" loading={busy}
        onClick={() => run(() => closeRequest(need.id), 'Request closed.')}>Close request</Button>
    </div>
  );
}

function Board({ user }) {
  const owner = user.role === ROLES.NGO;
  const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const key = JSON.stringify(owner ? ['ngoId', user.uid] : ['city', user.city]);
  const { data, loading, error } = useSubscription(key, subscribeRequests, 'Could not load food requests.');
  const active = data.filter(item => item.neededBy.toMillis() > now);
  return (
    <div className="flex">
      <Sidebar />
      <section className="min-w-0 flex-1 px-4 py-8 text-slate-800 dark:bg-slate-900 dark:text-white sm:px-8">
        <div className="mx-auto max-w-3xl space-y-5">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Food requests</h1>
              <p className={muted}>{owner ? 'Post a need and choose an offer for collection.' : `Offer available food to NGOs in ${user.city}.`}</p>
            </div>
            {owner && <Button icon={Plus} onClick={() => setCreating(true)}>New request</Button>}
          </header>
          {loading ? <p>Loading requests…</p> : error ? <p role="alert">{error}</p> : !active.length ?
            <div className={panel + ' text-center py-12'}>
              <HandHeart className="mx-auto mb-3 text-emerald-600" size={36} />
              <h2 className="font-semibold">No open requests</h2>
              <p className={muted}>{owner ? 'Create a request to let nearby restaurants know what you need.' : 'New local requests will appear here.'}</p>
            </div> : active.map(need => (
              <article key={need.id} className={panel}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 max-w-full break-words">
                    <h2 className="text-lg font-semibold">{need.foodName} · {need.quantity} {need.unit}</h2>
                    {!owner && <p className="text-sm font-medium text-emerald-600">{need.ngoName}</p>}
                    <div className={muted + ' mt-2 flex flex-wrap gap-3'}>
                      <span><MapPin className="inline" size={15} /> {need.city}</span>
                      <span><Clock className="inline" size={15} /> By {formatDateTime(need.neededBy)}</span>
                    </div>
                  </div>
                  <button aria-expanded={expanded === need.id} onClick={() => setExpanded(expanded === need.id ? null : need.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100">
                    {owner ? 'View offers' : 'Offer food'}<ChevronDown size={16} />
                  </button>
                </div>
                {expanded === need.id && <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-700">
                  {owner ? <Offers {...{ need, user, now }} /> : <OfferForm {...{ need, user, now }} />}
                </div>}
              </article>
            ))}
        </div>
        {creating && <NewRequest user={user} close={() => setCreating(false)} />}
      </section>
    </div>
  );
}

export default function FoodRequests() {
  const { userProfile } = useAuth();
  return userProfile.role === ROLES.ADMIN ? <Navigate to={ROUTES.ADMIN_DASHBOARD} replace /> :
    <Board key={userProfile.uid} user={userProfile} />;
}
