import { useState } from 'react';
import { CirclePlay } from 'lucide-react';
import Modal from './common/Modal';
import DemoSession from './demo/DemoSession';

export default function DemoLauncher() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button aria-haspopup="dialog" onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-300 px-6 py-3 font-bold text-emerald-950 shadow-md hover:bg-orange-200">
        <CirclePlay size={20} aria-hidden="true" /> Try Live Demo
      </button>
      <Modal size="lg" title="FoodBridge demo" isOpen={open} onClose={() => setOpen(false)}>
        <DemoSession />
      </Modal>
    </>
  );
}
