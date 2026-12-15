import { toDate } from './dateHelpers.js';

export function deadline(value, now) {
  const end = toDate(value)?.getTime();
  if (!Number.isFinite(end)) return null;
  const minutes = Math.ceil((end - now) / 60000);
  const hours = Math.floor(minutes / 60);
  const left = hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
  return {
    end,
    closed: minutes <= 0,
    urgent: minutes <= 15,
    soon: minutes <= 60,
    label: minutes <= 0 ? 'Window closed' : `Ends in ${left}`,
  };
}

export function pickupReminders(pickups, now) {
  return pickups.flatMap(pickup => {
    if (pickup.status !== 'claimed') return [];
    const time = deadline(pickup.pickupWindowEnd, now);
    return time?.soon ? [{ ...time, id: pickup.id, name: pickup.foodName }] : [];
  }).sort((a, b) => Number(a.closed) - Number(b.closed) || a.end - b.end);
}
