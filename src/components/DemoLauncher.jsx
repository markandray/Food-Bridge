import { lazy, Suspense, useRef, useState } from 'react';
import { CirclePlay } from 'lucide-react';
import Modal from './common/Modal';

const DemoSession = lazy(() => import('./demo/DemoSession'));

export default function DemoLauncher() {
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-300 px-6 py-3 font-bold text-emerald-950 shadow-md hover:bg-orange-200">
        <CirclePlay size={20} aria-hidden="true" /> Try Live Demo
      </button>
      <Modal size="lg" title="FoodBridge demo" isOpen={open} onClose={() => {
        setOpen(false);
        requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
      }}>
        <Suspense fallback={<p role="status" className="text-slate-800 dark:text-white">Loading demo…</p>}>
          <DemoSession />
        </Suspense>
      </Modal>
    </>
  );
}
