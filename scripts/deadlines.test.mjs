import test from 'node:test';
import assert from 'node:assert/strict';
import { deadline, pickupReminders } from '../src/utils/deadlines.js';
import { getExpiryLabel } from '../src/utils/dateHelpers.js';

const now = Date.UTC(2026, 11, 16, 9);
const at = minutes => ({ toDate: () => new Date(now + minutes * 60000) });

test('countdowns handle boundaries, missing times and the last partial minute', () => {
  assert.equal(deadline(null, now), null);
  assert.equal(deadline('invalid', now), null);
  assert.equal(deadline(at(60.01), now).soon, false);
  assert.equal(deadline(at(60), now).soon, true);
  assert.equal(deadline(at(15.01), now).urgent, false);
  assert.equal(deadline(at(15), now).urgent, true);
  assert.equal(deadline(at(0.1), now).label, 'Ends in 1m');
  assert.equal(deadline(at(0), now).closed, true);
  assert.equal(getExpiryLabel(at(0.1), now), 'Expires in 1m');
  assert.equal(getExpiryLabel(at(0), now), 'Expired');
});

test('only claimed pickups appear, soonest first with closed windows last', () => {
  const pickups = [-1, 61, 30, 5, 2, 1].map((minutes, i) => ({
    id: i, pickupWindowEnd: at(minutes), status: i === 4 ? 'completed' : i === 5 ? 'cancelled' : 'claimed',
  }));
  assert.deepEqual(pickupReminders(pickups, now).map(item => item.id), [3, 2, 0]);
  assert.equal(pickupReminders(pickups, now + 60000)[0].label, 'Ends in 4m');
});
