import { useState } from 'react';
import { Flag } from 'lucide-react';
import { reportReasons, submitReport } from '../../services/moderation.service';
import { requestError } from '../../utils/requestError';
import useToast from '../../hooks/useToast';
import Modal from '../common/Modal';
import Button from '../common/Button';

export default function ReportButton({ kind, target, subject, name }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { showSuccess } = useToast();
  function close() {
    if (!saving) setOpen(false);
  }
  async function send() {
    setSaving(true);
    setError('');
    try {
      await submitReport({ kind, target, subject, name, reason, details });
      setOpen(false);
      setDetails('');
      setReason('');
      showSuccess('Report sent for admin review.');
    } catch (cause) {
      setError(requestError(cause, 'Could not submit this report. Try again.'));
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <button type="button" className="inline-flex items-center gap-1 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
        onClick={() => { setError(''); setOpen(true); }} aria-label={`Report ${kind}: ${name}`}>
        <Flag className="size-3.5" /> Report {kind}
      </button>
      <Modal isOpen={open} onClose={close} title={`Report ${kind}`} footer={<>
        <Button variant="secondary" disabled={saving} onClick={close}>Cancel</Button>
        <Button disabled={!reason || saving} loading={saving} onClick={send}>Submit report</Button>
      </>}>
        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
          <p className="font-semibold break-words">{name}</p>
          <p>Only admins can read your report. Leave out phone numbers, addresses and other private details.</p>
          <label className="block">Reason
            <select className="block w-full rounded-lg border p-2 mt-1 dark:bg-slate-800" value={reason} onChange={e => setReason(e.target.value)}>
              <option value="">Choose a reason</option>
              {reportReasons.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="block">What happened? (optional)
            <textarea maxLength={500} rows={4} value={details} onChange={e => setDetails(e.target.value)}
              className="block w-full rounded-lg border p-2 mt-1 dark:bg-slate-800" />
          </label>
          {error && <p role="alert" className="text-red-600 dark:text-red-300">{error}</p>}
        </div>
      </Modal>
    </>
  );
}
