import test from 'node:test';
import assert from 'node:assert/strict';
import { donationMatches, recommendListings } from '../src/utils/recommendations.js';

const now = Date.UTC(2026, 11, 15, 10);
const hours = n => new Date(now + n * 3600000);
const rice = Object.freeze({ id: 'one', foodName: 'Steamed rice', status: 'available',
  unit: 'kg', quantity: '4', city: 'Delhi', tags: ['rice'], expiryTime: hours(6) });
const fruit = { ...rice, id: 'two', foodName: 'Fruit', tags: ['fruits'] };
const need = { foodName: 'Rice', quantity: 4, unit: 'kg', city: 'Delhi', status: 'open', neededBy: hours(2) };
const rank = (items, options) => recommendListings(items, { now, ...options });

test('open request and comparable amount outrank proximity without mixing units', () => {
  const result = rank([{ ...fruit, distanceKm: 0 }, { ...rice, unit: 'boxes' }, { ...rice, quantity: 2 }, rice],
    { requests: [need] });
  assert.deepEqual(result.map(x => [x.quantity, x.unit]), [['4','kg'],[2,'kg'],['4','boxes'],['4','kg']]);
  assert.match(result[0].matchReasons[0], /4 of 4 kg/);
  assert.doesNotMatch(result[2].matchReasons[0], /kg/);
});

test('wrong city, past deadline, late windows and unrelated food do not produce request matches', () => {
  for (const change of [{ city: 'Mumbai' }, { status: 'closed' }, { neededBy: hours(-1) }, { foodName: 'Rice flour' }]) {
    assert.deepEqual(rank([rice], { requests: [{ ...need, ...change }] })[0].matchReasons, []);
  }
  assert.deepEqual(rank([{ ...rice, pickupWindowStart: hours(3) }], { requests: [need] })[0].matchReasons, []);
});

test('only completed pickups inform similarity and recent choices have more weight', () => {
  const history = [{ ...fruit, status: 'completed', completedAt: hours(-2000) },
    { ...rice, status: 'completed', completedAt: hours(-1) },
    { ...fruit, status: 'cancelled', completedAt: hours(-1) }];
  const first = rank([fruit, rice], { history })[0];
  assert.equal(first.id, rice.id);
  assert.ok(first.matchReasons.includes('Similar to past pickups'));
});

test('unknown locations, zero distance, preferences and stable cold starts', () => {
  const inputs = Object.freeze([fruit, rice]);
  assert.deepEqual(rank(inputs).map(x => x.id), ['two','one']);
  assert.equal(rank(inputs, { preferred: ['rice'] })[0].id, 'one');
  assert.equal(rank([fruit, { ...rice, distanceKm: 0 }])[0].id, 'one');
  assert.equal(rice.matchReasons, undefined);
});

test('unavailable, expired and impossible windows are excluded and short windows flagged', () => {
  const output = rank([{ ...rice, status: 'claimed' }, { ...rice, expiryTime: hours(0) },
    { ...rice, pickupWindowEnd: hours(-1) }, { ...rice, pickupWindowStart: hours(7) },
    { ...rice, expiryTime: { toMillis: () => now + 60000 } }, { ...fruit, expiryTime: hours(1) }]);
  assert.deepEqual(output.map(x => x.id), ['two','one']);
  assert.match(output[1].matchReasons[0], /15 min/);
});

test('non-veg is not a vegetarian request match and Hindi food names work', () => {
  const [meat] = rank([{ ...rice, foodName: 'Non-veg rice', tags: ['non-veg'] }],
    { requests: [{ ...need, foodName: 'Veg rice' }] });
  assert.deepEqual(meat.matchReasons, []);
  const [result] = rank([{ ...rice, foodName: 'सादे चावल' }],
    { requests: [{ ...need, foodName: 'चावल' }] });
  assert.match(result.matchReasons[0], /चावल/);
});

test('match alerts require an exact saved tag and an open pickup opportunity', () => {
  const items = [fruit, { ...rice, status: 'claimed' }, { ...rice, expiryTime: hours(-1) },
    { ...rice, pickupWindowEnd: hours(0) }, rice];
  assert.deepEqual(donationMatches(items, [], now), []);
  assert.deepEqual(donationMatches(items, ['rice'], now).map(item => item.id), ['one']);
  assert.deepEqual(donationMatches([{ ...rice, tags: ['non-veg'] }], ['veg'], now), []);
  assert.equal(donationMatches([rice, rice, rice, rice], ['rice'], now).length, 3);
});
