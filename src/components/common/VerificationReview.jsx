import { useState } from 'react';
import useResource from '../../hooks/useResource';
import { getReviewHistory, reviewReasons, reviewNGO } from '../../services/admin.service';
import { requestError } from '../../utils/requestError';
import { formatDateTime } from '../../utils/dateHelpers';
import Button from './Button';
import Modal from './Modal';

export default function VerificationReview({ ngo, adminId, onClose, onSaved }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const history = useResource(ngo.id, getReviewHistory, 'Could not load review history.');
  const revoke = ngo.isVerified;
  const stale = history.data && (history.data[0]?.id ?? null) !== (ngo.reviewId ?? null);

  async function submit() {
    setSaving(true);
    setError('');
    try {
      const reviewId = await reviewNGO(ngo, adminId, reason);
      onSaved({ ...ngo, reviewId, reviewReason: reason, isVerified: !revoke,
        verifiedBy: revoke ? null : adminId, verifiedAt: null });
    } catch (cause) {
      setError(cause.code === 'permission-denied'
        ? 'The record or your permissions may have changed. Close this review and refresh the list.'
        : requestError(cause, 'Could not save this decision. Try again.'));
      setSaving(false);
    }
  }

  return (
    <Modal isOpen title={revoke ? 'Remove NGO verification' : 'Verify NGO'}
      onClose={() => { if (!saving) onClose(); }}
      footer={<>
        <Button variant="secondary" disabled={saving} onClick={onClose}>Cancel</Button>
        <Button variant={revoke ? 'danger' : 'primary'} loading={saving}
          disabled={!reason || saving || history.loading || Boolean(history.error || stale)} onClick={submit}>
          {revoke ? 'Remove badge' : 'Confirm verification'}
        </Button>
      </>}>
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-700 break-words">
          <p className="text-base font-semibold">{ngo.name}</p>
          <p>{ngo.city} · {ngo.email}</p>
          {ngo.phone && <p>{ngo.phone}</p>}
        </div>
        <p>{revoke ? 'Removing the badge leaves existing pickups and account access unchanged.'
          : 'Confirm the organization’s details before adding a verified badge to its profile.'}</p>
        <label className="block font-medium">
          Decision reason
          <select className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3 dark:bg-slate-800"
            value={reason} disabled={saving} onChange={event => setReason(event.target.value)}>
            <option value="">Select a reason</option>
            {reviewReasons[revoke ? 'revoke' : 'approve'].map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <p className="text-xs">The NGO will see this reason. Only admins can read the review history.</p>
        <section className="border-t border-slate-200 pt-3 dark:border-slate-700">
          <h3 className="font-semibold">Recent decisions</h3>
          {history.loading && <p>Loading history…</p>}
          {history.error && <p role="alert">{history.error} <button className="underline" onClick={history.refresh}>Retry</button></p>}
          {history.data?.length === 0 && <p>No recorded decisions yet.</p>}
          {history.data?.map(item => (
            <div key={item.id} className="mt-3 break-words">
              <p><strong>{item.verified ? 'Verified' : 'Badge removed'}</strong> · {item.reason}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(item.createdAt)} · Admin {item.adminId}</p>
            </div>
          ))}
        </section>
        {(stale || error) && <p role="alert" className="text-red-700 dark:text-red-300">
          {stale ? 'This record has changed. Close this review and refresh the list.' : error}
        </p>}
      </div>
    </Modal>
  );
}
