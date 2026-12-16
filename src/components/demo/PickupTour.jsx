import { useEffect, useRef } from 'react';
import { Compass } from 'lucide-react';
import Button from '../common/Button';

// Derive the next task from the sample records so exploring out of order,
// leaving the tour, or replacing an expired code never requires a second ledger.
export default function PickupTour({ donation, now, verified, resolved, role, index, navigate }) {
  const heading = useRef(null);
  const claimed = donation.status === 'Claimed';
  const closed = now >= donation.deadline && ['Draft', 'Available'].includes(donation.status);
  const tasks = [
    [donation.status === 'Draft', 'Restaurant', 'Publish the pulao', 'Choose a packet count and select Publish donation to make the food available.'],
    [donation.status === 'Available', 'NGO', 'Reserve the donation', 'Select Claim donation to reserve the packets for Sunrise Community Kitchen.'],
    [claimed && !(donation.validUntil > now), 'Restaurant', 'Arrange the handoff',
      donation.code ? 'The code expired. Generate a fresh pickup code.' :
        'Try sending a pickup message, then generate a six-digit pickup code.'],
    [claimed, 'NGO', 'Confirm the pickup', 'Enter the code from the Restaurant view and select Confirm collection.'],
    [!verified, 'Admin', 'Review the NGO', 'Check the registration result and approve verification for Sunrise Community Kitchen.'],
    [!resolved, 'Admin', 'Resolve the report', 'The duplicate was removed. Select Resolve report to close the case.'],
  ];
  const step = tasks.findIndex(([pending]) => pending);
  const complete = step === -1;
  const [, target, title, hint] = tasks[step] ?? [];
  const here = role === target && (target === 'Admin' || index === 0);
  const showCode = step === 3 && role === 'Restaurant' && index === 0;

  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: 'nearest' });
  }, [step]);

  return (
    <section aria-label="Guided tour" className="space-y-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-50">
      <h3 ref={heading} tabIndex={-1} className="flex items-center gap-2 font-bold">
        <Compass size={18} aria-hidden="true" />
        {complete ? 'Tour complete' : 'Step ' + (step + 1) + ' of ' + tasks.length + ' · ' + title}
      </h3>
      <progress className="block h-2 w-full accent-emerald-600" aria-label="Tour progress"
        value={complete ? tasks.length : step} max={tasks.length} />
      <div aria-live="polite" className="space-y-2">
        {complete ? (
          <p>You collected {donation.packets} packets, verified an NGO and resolved a report. Open Pickup history below to see the donation.</p>
        ) : closed ? (
          <p>The pickup window closed. Reset the demo to start with fresh donations.</p>
        ) : (
          <>
            <p>{showCode ? 'Remember your sample code ' + donation.code + ' before switching roles.' : hint}</p>
            {!here && (
              <Button size="sm" onClick={() => navigate(target)}>
                {role === target ? 'Show vegetable pulao' : 'Switch to ' + target}
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
