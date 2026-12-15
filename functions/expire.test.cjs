const test = require('node:test');
const assert = require('node:assert/strict');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { expireListings } = require('./expire.cjs');

test('expiration handles multiple pages, preserves private fields and skips claimed and future listings', async t => {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  assert.match(host || '', /^(127\.0\.0\.1|localhost):\d+$/);
  const app = initializeApp({ projectId: 'demo-foodbridge' });
  t.after(() => deleteApp(app));
  const db = getFirestore(app);
  const batch = db.batch();
  const prefix = crypto.randomUUID();
  const listing = i => db.collection('listings').doc(prefix + i);
  const shared = i => db.collection('publicListings').doc(prefix + i);
  for (let i = 0; i < 54; i++) {
    const status = i === 53 ? 'claimed' : 'available';
    batch.set(listing(i), { status, expiryTime: Timestamp.fromMillis(i === 52 ? 2001 : 2000), pickupAddress: 'private' });
    batch.set(shared(i), { status, foodName: 'Rice' });
  }
  await batch.commit();
  const cutoff = Timestamp.fromMillis(2000);
  assert.equal(await expireListings(db, cutoff), 52);
  assert.equal(await expireListings(db, cutoff), 0);
  for (const [i, status] of [[0,'expired'],[51,'expired'],[52,'available'],[53,'claimed']]) {
    assert.equal((await listing(i).get()).get('status'), status);
    assert.deepEqual((await shared(i).get()).data(), { status, foodName: 'Rice' });
  }
});
