import { useState } from 'react';
import { Link } from 'react-router-dom';
import { decisions, decideReport, subscribeReports } from '../../services/moderation.service';
import { requestError } from '../../utils/requestError';
import { formatDateTime } from '../../utils/dateHelpers';
import useSubscription from '../../hooks/useSubscription';
import useToast from '../../hooks/useToast';
import Button from '../common/Button';
import Modal from '../common/Modal';

const tabs = { open: 'Open reports', suspended: 'Suspended', dismissed: 'Dismissed', reinstated: 'Reinstated' };
const actions = { dismissed: 'Dismiss report', suspended: 'Suspend account', reinstated: 'Reinstate account' };

export default function ModerationQueue({ adminId }) {
  const [status, setStatus] = useState('open');
  const [count, setCount] = useState(20);
  const [review, setReview] = useState(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const { showSuccess } = useToast();
  const { data, loading, error } = useSubscription(JSON.stringify([adminId, status, count + 1]), subscribeReports, 'Could not load reports.');
  function start(item, action) {
    setReason('');
    setFailure('');
    setReview({ item, action });
  }
  async function confirm() {
    setSaving(true);
    try {
      await decideReport(review.item.id, review.action, reason);
      setReview(null);
      showSuccess('Moderation decision saved.');
    } catch (cause) {
      setFailure(requestError(cause, 'Could not save the decision. Try again.'));
    } finally {
      setSaving(false);
    }
  }
  return (
    <section aria-label="Moderation queue" className="mb-8 text-sm text-slate-700 dark:text-slate-200">
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(tabs).map(([key, label]) => (
          <button key={key} aria-pressed={status === key} onClick={() => { setStatus(key); setCount(20); }}
            className="rounded-full px-4 py-2 font-medium bg-white dark:bg-slate-800 aria-pressed:bg-emerald-700 dark:aria-pressed:bg-emerald-700 aria-pressed:text-white">{label}</button>
        ))}
      </div>
      {error ? <p role="alert">{error}</p> : loading ? <p>Loading reports…</p> : !data.length && <p>No reports in this view.</p>}
      {data.slice(0, count).map(item => (
        <article key={item.id} className="mb-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 space-y-2 break-words">
          <p className="text-xs font-semibold uppercase tracking-wide">{item.kind} · {formatDateTime(item.createdAt)}</p>
          <h2 className="text-lg font-semibold">{item.name}</h2>
          <p className="font-medium">{item.reason}</p>
          {item.details && <p className="whitespace-pre-wrap">{item.details}</p>}
          <div className="flex flex-wrap gap-4 text-emerald-700 dark:text-emerald-300 underline">
            <Link to={`/profile/${item.subject}`}>View organization</Link>
            {item.kind === 'listing' && <Link to={`/listing/${item.target}`}>View listing</Link>}
          </div>
          <p className="text-xs">Reporter ID · {item.reporter}</p>
          {item.reviewedAt && <p>{item.status === 'dismissed' ? 'Dismissed' : 'Suspended'} · {item.decision} · {formatDateTime(item.reviewedAt)} · Admin {item.reviewedBy}</p>}
          {item.restoredAt && <p>Reinstated · {item.restoreReason} · {formatDateTime(item.restoredAt)} · Admin {item.restoredBy}</p>}
          <div className="flex flex-wrap gap-2">
            {(status === 'open' ? ['dismissed', 'suspended'] : status === 'suspended' ? ['reinstated'] : []).map(action =>
              <Button key={action} variant={action === 'suspended' ? 'danger' : 'secondary'} onClick={() => start(item, action)}>{actions[action]}</Button>)}
          </div>
        </article>
      ))}
      {data.length > count && <Button onClick={() => setCount(count + 20)}>Load more</Button>}
      {review && <Modal isOpen title={actions[review.action]} onClose={() => { if (!saving) setReview(null); }}
        footer={<><Button variant="secondary" disabled={saving} onClick={() => setReview(null)}>Cancel</Button>
          <Button variant={review.action === 'suspended' ? 'danger' : 'primary'} loading={saving} disabled={!reason || saving} onClick={confirm}>Confirm decision</Button></>}>
        <div className="space-y-3 text-sm break-words text-slate-700 dark:text-slate-200">
          <strong>{review.item.name}</strong>
          <p>Organization ID · {review.item.subject}</p>
          {review.action === 'suspended' && <p>This blocks new activity for the entire organization. Existing pickups can still be completed or cancelled.</p>}
          <label className="block">Decision reason
            <select className="block w-full rounded-lg border mt-1 p-2 dark:bg-slate-800" value={reason} onChange={e => setReason(e.target.value)}>
              <option value="">Choose a reason</option>
              {decisions[review.action].map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          {failure && <p role="alert" className="text-red-600 dark:text-red-300">{failure}</p>}
        </div>
      </Modal>}
    </section>
  );
}
