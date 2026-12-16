import { useState } from 'react';
import { CirclePlay } from 'lucide-react';
import Modal from './common/Modal';

const roles = ['Restaurant', 'NGO', 'Admin'];

// Keep the entire sample session inside the dialog. Closing it discards all changes.
function DemoSession() {
  const [role, setRole] = useState(null);
  const [status, setStatus] = useState('Draft');
  const [verified, setVerified] = useState(false);

  const actions = {
    Restaurant: status === 'Draft'
      ? ['Publish donation', () => setStatus('Available')]
      : status === 'Claimed' && ['Confirm collection', () => setStatus('Collected')],
    NGO: status === 'Available' && ['Claim donation', () => setStatus('Claimed')],
    Admin: !verified && ['Approve verification', () => setVerified(true)],
  };
  const next = {
    Draft: 'Choose Restaurant to publish the donation.',
    Available: 'Choose NGO to claim the donation.',
    Claimed: 'Choose Restaurant to confirm collection.',
    Collected: 'Pickup complete! The NGO collected all 12 packets.',
  };

  return (
    <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
      <p>Choose a role to try a sample pickup. No sign-in needed. Closing the demo resets your changes.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Demo role">
        {roles.map(name => (
          <button key={name} aria-pressed={role === name} onClick={() => setRole(name)}
            className="flex-1 rounded-lg border border-emerald-600 px-3 py-2 font-semibold aria-pressed:bg-emerald-700 aria-pressed:text-white">
            {name}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="rounded-xl bg-slate-100 dark:bg-slate-900 p-4 space-y-2">
        {role === 'Admin' ? (
          <>
            <h3 className="font-bold">Sunrise Community Kitchen</h3>
            <p>{verified ? 'NGO verified' : 'NGO verification pending'}</p>
            <p>Registration and address checks passed in this sample review.</p>
          </>
        ) : (
          <>
            <h3 className="font-bold">Vegetable pulao · 12 packets</h3>
            <p>Garden Café · {status}</p>
            {role && <p>Sunrise Community Kitchen{verified && ' · Verified NGO'}</p>}
            {!actions[role] && <p>{next[status]}</p>}
          </>
        )}
      </div>
      {actions[role] && (
        <button className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 py-3 font-semibold text-white"
          onClick={actions[role][1]}>
          {actions[role][0]}
        </button>
      )}
    </div>
  );
}

export default function DemoLauncher() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button aria-haspopup="dialog" onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-emerald-900 hover:bg-emerald-50">
        <CirclePlay size={20} aria-hidden="true" /> Try Live Demo
      </button>
      <Modal title="FoodBridge demo" isOpen={open} onClose={() => setOpen(false)}>
        <DemoSession />
      </Modal>
    </>
  );
}
