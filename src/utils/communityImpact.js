import { KG_TO_MEALS_RATIO } from './constants.js';

const indiaOffset = 330 * 60000;
const monthKey = ms => new Date(ms + indiaOffset).toISOString().slice(0, 7);
const totals = () => ({ pickups: 0, kg: 0, packets: 0, boxes: 0, meals: 0 });

export function summarizeImpact(pickups, asOf = Date.now()) {
  const total = totals();
  const restaurants = new Set();
  const ngos = new Set();
  const today = new Date(asOf + indiaOffset);
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11 + i, 1)).toISOString().slice(0, 7),
    ...totals(),
  }));
  for (const pickup of pickups) {
    const date = pickup.completedAt;
    const ms = date?.toMillis?.() ?? date?.getTime?.();
    const amount = Number(pickup.quantity);
    if (pickup.status !== 'completed' || !Number.isFinite(ms) || ms > asOf ||
        !['kg', 'packets', 'boxes'].includes(pickup.unit) || !Number.isFinite(amount) || amount <= 0) continue;
    const key = monthKey(ms);
    const month = months.find(row => row.month === key);
    for (const row of month ? [total, month] : [total]) {
      row.pickups++;
      row[pickup.unit] += amount;
      if (pickup.unit === 'kg') row.meals += Math.floor(amount * KG_TO_MEALS_RATIO);
    }
    if (pickup.restaurantId) restaurants.add(pickup.restaurantId);
    if (pickup.ngoId) ngos.add(pickup.ngoId);
  }
  for (const row of [total, ...months]) {
    for (const unit of ['kg', 'packets', 'boxes']) row[unit] = Number(row[unit].toFixed(3));
  }
  return { asOf, total, months, restaurants: restaurants.size, ngos: ngos.size };
}
