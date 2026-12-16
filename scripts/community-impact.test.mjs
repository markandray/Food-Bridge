import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeImpact } from '../src/utils/communityImpact.js';

const now = Date.parse('2026-01-10T12:00:00Z');
const row = { status: 'completed', unit: 'kg', quantity: '1.1', restaurantId: 'private-r',
  ngoId: 'private-n', completedAt: new Date('2025-12-31T18:30:00Z'), pickupAddress: 'private-street' };

test('impact separates units, counts partners once and rounds meals per pickup', () => {
  const result = summarizeImpact([row, row, { ...row, unit: 'boxes', quantity: 3 },
    { ...row, unit: 'packets', quantity: 5, ngoId: 'private-b' }], now);
  assert.deepEqual(result.total, { pickups: 4, kg: 2.2, meals: 4, packets: 5, boxes: 3 });
  assert.equal(result.ngos, 2);
  assert.equal(result.restaurants, 1);
  assert.doesNotMatch(JSON.stringify(result), /private/);
});

test('monthly buckets use IST, include empty months and keep older pickups in all-time totals', () => {
  const result = summarizeImpact([row, { ...row, completedAt: { toMillis: () => row.completedAt.getTime() - 1 } },
    { ...row, completedAt: new Date('2020-03-01') }], now);
  assert.equal(result.months.length, 12);
  assert.equal(result.months[0].month, '2025-02');
  assert.equal(result.months[0].pickups, 0);
  assert.equal(result.months.at(-2).pickups, 1);
  assert.equal(result.months.at(-1).pickups, 1);
  assert.equal(result.total.pickups, 3);
});

test('incomplete, malformed and future records cannot inflate impact', () => {
  const invalid = [{ status: 'claimed' }, { status: 'cancelled' }, { quantity: -1 }, { quantity: 'bad' },
    { unit: 'unknown' }, { completedAt: null }, { completedAt: new Date(now + 1) }];
  assert.deepEqual(summarizeImpact(invalid.map(change => ({ ...row, ...change })), now), summarizeImpact([], now));
});
