import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, updateDoc,
  serverTimestamp, writeBatch, setLogLevel, collection, getDocs } from 'firebase/firestore';

const projectId = 'demo-foodbridge';
const port = Number(globalThis.process.env.FIRESTORE_EMULATOR_HOST?.split(':').at(-1) || 8080);
const run = crypto.randomUUID();
const clients = new Map();
setLogLevel('silent');

// Load the actual Vite services with one isolated emulator connection per actor.
globalThis.foodBridgeClients = clients;
registerHooks({
  resolve(specifier, context, next) {
    const actor = context.parentURL && new URL(context.parentURL).searchParams.get('actor');
    if (!actor || !specifier.startsWith('.')) return next(specifier, context);
    if (specifier === './firebase') {
      const code = `export const {db, auth} = globalThis.foodBridgeClients.get('${actor}')`;
      return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(code) };
    }
    return next(specifier + '.js?actor=' + actor, context);
  },
});

async function client(name, role) {
  const uid = run + name;
  const app = initializeApp({ projectId }, uid);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', port, role ? { mockUserToken: { sub: uid } } : {});
  const actor = { app, db, uid, name, auth: { currentUser: role ? { uid } : null } };
  clients.set(name, actor);
  const listings = await import(`../src/services/listings.service.js?actor=${name}`);
  const requests = await import(`../src/services/requests.service.js?actor=${name}`);
  const pickups = await import(`../src/services/pickups.service.js?actor=${name}`);
  if (role) {
    const batch = writeBatch(db);
    const profile = { name, role, city: 'Delhi', photoURL: null, createdAt: serverTimestamp() };
    batch.set(doc(db, 'users', uid), { ...profile, uid, email: name + '@example.org' });
    batch.set(doc(db, 'profiles', uid), { ...profile, isVerified: false });
    await batch.commit();
  }
  return Object.assign(actor, listings, pickups, requests);
}

const denied = (promise) => assert.rejects(promise, { code: 'permission-denied' });
test('Phase 1 permissions and pickup lifecycle', { timeout: 30000 }, async (t) => {
  t.after(() => Promise.all([...clients.values()].map(({ app }) => deleteApp(app))));
  const r = await client('Kitchen', 'restaurant');
  const a = await client('First', 'ngo');
  const b = await client('Second', 'ngo');
  const guest = await client('Guest');
  await denied(setDoc(doc(guest.db, 'users', 'fake'), { role: 'admin' }));
  await denied(updateDoc(doc(a.db, 'profiles', a.uid), { isVerified: true }));
  await denied(updateDoc(doc(a.db, 'users', a.uid), { role: 'admin' }));
  await denied(updateDoc(doc(a.db, 'users', a.uid), { isVerified: true }));
  await denied(getDoc(doc(b.db, 'users', a.uid)));
  const future = new Date(Date.now() + 3600000);
  const data = { restaurantId: r.uid, restaurantName: r.name, foodName: 'Rice', city: 'Delhi',
    quantity: '2', unit: 'kg', pickupAddress: 'Private', expiryTime: future,
    pickupWindowStart: new Date(), pickupWindowEnd: future };
  for (const unit of ['boxes', 'packets']) {
    await denied(r.createListing({ ...data, unit, quantity: '1.5' }));
    await denied(r.createListing({ ...data, unit, quantity: 0.9 }));
  }
  await denied(r.createListing({ ...data, expiryTime: new Date(0) }));
  const id = await r.createListing(data);
  await denied(updateDoc(doc(r.db, 'publicListings', id), { pickupAddress: 'Private' }));
  await denied(updateDoc(doc(r.db, 'listings', id), { restaurantId: a.uid }));
  await denied(r.updateListing(id, { unit: 'packets', quantity: '301.9' }));
  await r.updateListing(id, { unit: 'boxes', quantity: '4' });
  await r.updateListing(id, { unit: 'kg', quantity: '0.25' });
  await r.updateListing(id, { unit: 'kg', quantity: '4', id });
  await denied(getDoc(doc(guest.db, 'listings', id)));
  await denied(getDocs(collection(guest.db, 'publicListings')));
  assert.equal((await guest.getPublicListing(id)).pickupAddress, '');
  await denied(updateDoc(doc(a.db, 'listings', id), { quantity: '99' }));
  await denied(updateDoc(doc(a.db, 'listings', id), { status: 'claimed' }));
  const results = await Promise.allSettled([a.claimListing(id, a), b.claimListing(id, b)]);
  const wins = results.filter(x => x.status === 'fulfilled');
  if (!wins.length) throw results[0].reason;
  assert.equal(wins.length, 1);
  const [winner, other] = results[0].status === 'fulfilled' ? [a,b] : [b,a];
  const first = wins[0].value;
  await denied(getDoc(doc(other.db, 'pickups', first)));
  await denied(updateDoc(doc(winner.db, 'pickups', first), { status: 'cancelled', cancelledAt: serverTimestamp() }));
  await assert.rejects(winner.cancelPickup(first, id, 'invalid'), /cancellation reason/);
  await winner.cancelPickup(first, id, 'Transport unavailable');
  assert.equal((await getDoc(doc(winner.db, 'pickups', first))).data().cancellationReason, 'Transport unavailable');
  const alert = doc(r.db, 'notifications', 'cancel_' + first);
  const message = (await getDoc(alert)).data();
  assert.equal(message.type, 'pickup_cancelled');
  assert.match(message.message, /Transport unavailable/);
  await denied(getDoc(doc(other.db, 'notifications', 'cancel_' + first)));
  await denied(setDoc(doc(winner.db, 'notifications', 'duplicate_' + first), { ...message, createdAt: serverTimestamp() }));
  const second = await other.claimListing(id, other);
  await assert.rejects(winner.cancelPickup(first, id));
  await denied(other.completePickupByNgo(second, id, '000000'));
  await denied(other.issuePickupCode(second));
  const code = await r.issuePickupCode(second);
  await denied(getDoc(doc(other.db, 'pickupCodes', second)));
  await denied(r.completePickupByNgo(second, id, code));
  await denied(other.completePickupByNgo(second, id, code === '000000' ? '000001' : '000000'));
  await other.completePickupByNgo(second, id, code);
  await assert.rejects(other.completePickupByNgo(second, id, code));
  assert.equal((await guest.getPublicListing(id)).status, 'completed');
  const another = await r.createListing(data);
  const values = { foodName: 'Rice', city: 'Delhi', quantity: 2, unit: 'kg', neededBy: future };
  for (const unit of ['boxes', 'packets']) {
    await denied(other.publishRequest({ ...values, unit, quantity: 1.5 }, other));
  }
  await denied(r.publishRequest(values, r));
  await denied(other.publishRequest({ ...values, city: 'Mumbai' }, other));
  await denied(other.publishRequest({ ...values, neededBy: new Date(0) }, other));
  const need = await other.publishRequest(values, other);
  await denied(winner.closeRequest(need.id));
  const source = doc(r.db, 'listings', another);
  const original = { ...(await getDoc(source)).data(), id: another };
  await denied(winner.sendOffer(need.id, original, winner.uid));
  await r.sendOffer(need.id, original, r.uid);
  const details = { restaurantId: r.uid, requestId: need.id, version: original.createdAt };
  await denied(getDoc(doc(winner.db, 'foodRequests', need.id, 'offers', r.uid)));
  await r.withdrawOffer(need.id, r.uid);
  await assert.rejects(other.claimListing(another, other, details));
  await r.sendOffer(need.id, original, r.uid);
  await r.updateListing(another, { foodName: 'Steamed rice' });
  await assert.rejects(other.claimListing(another, other, details));
  assert.equal((await getDoc(source)).data().status, 'available');
  const updated = { ...(await getDoc(source)).data(), id: another };
  await r.sendOffer(need.id, updated, r.uid);
  details.version = updated.updatedAt;
  const third = await other.claimListing(another, other, details);
  assert.equal((await getDoc(need)).data().pickupId, third);
  await denied(other.closeRequest(need.id));
  await other.completePickupByNgo(third, another, await r.issuePickupCode(third));
  const stats = (await getDoc(doc(r.db, 'impact', r.uid))).data();
  assert.equal(stats.totalDonationsKg, 6);
  assert.equal(stats.completedCount, 2);
  assert.equal(stats.totalListings, 2);
  assert.equal((await getDoc(doc(other.db, 'impact', other.uid))).data().mealsServed, 15);

  const closed = await r.createListing({ ...data, pickupWindowStart: new Date(0), pickupWindowEnd: new Date(1) });
  await assert.rejects(a.claimListing(closed, a), /pickup window has closed/);
  await denied(updateDoc(doc(other.db, 'impact', r.uid), { completedCount: 99 }));
});

test('admin verification keeps the directory in sync and cannot grant roles', async (t) => {
  globalThis.process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + port;
  const { initializeApp: init, deleteApp: remove } = await import('firebase-admin/app');
  const { getFirestore: firestore } = await import('firebase-admin/firestore');
  const seed = init({ projectId }, 'emulator-only');
  const store = firestore(seed);
  t.after(() => remove(seed));
  const admin = await client('Operator', 'ngo');
  const ngo = await client('Charity', 'ngo');
  t.after(() => Promise.all([admin, ngo].map(actor => deleteApp(actor.app))));
  await store.doc('users/' + admin.uid).set({ uid: admin.uid, role: 'admin' });
  const { reviewNGO, getReviewHistory } = await import('../src/services/admin.service.js?actor=Operator');
  const pending = { id: ngo.uid, isVerified: false };
  await assert.rejects(reviewNGO(pending, admin.uid, 'invalid'), /Select a reason/);
  await denied(reviewNGO(pending, 'wrong-actor', 'Registration checked'));
  await denied(updateDoc(doc(admin.db, 'users', ngo.uid), {
    isVerified: true, verifiedBy: admin.uid, verifiedAt: serverTimestamp(),
  }));
  const first = await reviewNGO(pending, admin.uid, 'Registration checked');
  const path = ['users', ngo.uid, 'verificationHistory', first];
  await denied(getDoc(doc(ngo.db, ...path)));
  await denied(updateDoc(doc(admin.db, ...path), { reason: 'changed' }));
  await denied(setDoc(doc(admin.db, 'users', ngo.uid, 'verificationHistory', 'extra'), { adminId: admin.uid }));
  const directory = (await getDoc(doc(ngo.db, 'profiles', ngo.uid))).data();
  assert.equal(directory.reviewReason, undefined);
  assert.equal(directory.verifiedBy, undefined);
  assert.equal((await getDoc(doc(ngo.db, 'profiles', ngo.uid))).data().isVerified, true);
  await denied(updateDoc(doc(admin.db, 'users', ngo.uid), { role: 'admin' }));
  await reviewNGO({ ...pending, isVerified: true, reviewId: first }, admin.uid, 'Registration needs renewal');
  await denied(reviewNGO(pending, admin.uid, 'Registration checked'));
  const history = await getReviewHistory(ngo.uid);
  assert.deepEqual(history.map(item => item.verified), [false, true]);
  assert.equal(history[0].previousId, first);
  assert.equal(history[0].adminId, admin.uid);
  assert.equal((await getDoc(doc(ngo.db, 'users', ngo.uid))).data().reviewReason, 'Registration needs renewal');
  assert.equal((await getDoc(doc(ngo.db, 'profiles', ngo.uid))).data().isVerified, false);
});

test('private reports, duplicate prevention, suspension and reinstatement', async t => {
  const { initializeApp: init, deleteApp: remove } = await import('firebase-admin/app');
  const { getFirestore: firestore } = await import('firebase-admin/firestore');
  const seed = init({ projectId }, 'moderation');
  const admin = await client('Reviewer', 'ngo');
  const ngo = await client('Reporter', 'ngo');
  const kitchen = await client('TestKitchen', 'restaurant');
  t.after(() => Promise.all([remove(seed), ...[admin, ngo, kitchen].map(actor => deleteApp(actor.app))]));
  await firestore(seed).doc('users/' + admin.uid).set({ uid: admin.uid, role: 'admin' });
  const actor = name => import('../src/services/moderation.service.js?actor=' + name);
  const { submitReport } = await actor('Reporter');
  const { decideReport } = await actor('Reviewer');
  const future = new Date(Date.now() + 3600000);
  const food = { restaurantId: kitchen.uid, restaurantName: kitchen.name, foodName: 'Rice', city: 'Delhi',
    quantity: '2', unit: 'kg', pickupAddress: 'Private', expiryTime: future,
    pickupWindowStart: new Date(), pickupWindowEnd: future };
  const listingId = await kitchen.createListing(food);
  const data = { kind: 'listing', name: 'Rice', target: listingId, subject: kitchen.uid,
    reason: 'Food safety concern', details: 'Test report' };
  await denied(submitReport({ ...data, subject: ngo.uid }));
  await denied(submitReport({ ...data, name: 'Fabricated' }));
  const id = await submitReport(data);
  await assert.rejects(submitReport(data), /already have an open report/);
  await denied(getDoc(doc(kitchen.db, 'reports', id)));
  await denied(getDocs(collection(ngo.db, 'reports')));
  await denied((await actor('Reporter')).decideReport(id, 'suspended', data.reason));
  await denied(setDoc(doc(ngo.db, 'suspensions', kitchen.uid), { reportId: id }));
  await decideReport(id, 'suspended', data.reason);
  await denied(kitchen.createListing(food));
  await denied(ngo.claimListing(listingId, ngo));
  await denied(updateDoc(doc(kitchen.db, 'users', kitchen.uid), { role: 'admin' }));
  assert.equal((await getDoc(doc(kitchen.db, 'notifications', 'account_suspended_' + id))).data().userId, kitchen.uid);
  assert.equal((await getDoc(doc(ngo.db, 'notifications', 'report_reviewed_' + id))).data().userId, ngo.uid);
  await assert.rejects(decideReport(id, 'dismissed', 'No violation found'), /already changed/);
  await decideReport(id, 'reinstated', 'Issue corrected');
  const result = (await getDoc(doc(admin.db, 'reports', id))).data();
  assert.equal(result.decision, data.reason);
  assert.equal(result.restoreReason, 'Issue corrected');
  await denied(updateDoc(doc(admin.db, 'reports', id), { decision: 'Other' }));
  const next = await submitReport(data);
  await decideReport(next, 'dismissed', 'Already addressed');
  const org = await (await actor('TestKitchen')).submitReport({ ...data, kind: 'organization', target: ngo.uid, subject: ngo.uid, name: ngo.name });
  const existing = await ngo.claimListing(listingId, ngo);
  await decideReport(org, 'suspended', 'Misleading information');
  await ngo.cancelPickup(existing, listingId, 'Transport unavailable');
  assert.equal((await getDoc(doc(ngo.db, 'pickups', existing))).data().status, 'cancelled');
  await denied(submitReport(data));
  await denied(ngo.claimListing(listingId, ngo));
  await decideReport(org, 'reinstated', 'Review overturned');
  assert.ok(await ngo.claimListing(listingId, ngo));
});

test('only the aggregate impact document is publicly readable and clients cannot publish', async t => {
  globalThis.process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + port;
  const { initializeApp: init, deleteApp: remove } = await import('firebase-admin/app');
  const { getFirestore: firestore } = await import('firebase-admin/firestore');
  const { refreshImpact } = await import('./community-impact.mjs');
  const seed = init({ projectId }, 'impact-preview');
  const guest = await client('ImpactGuest');
  const member = await client('ImpactMember', 'ngo');
  t.after(() => Promise.all([remove(seed), deleteApp(guest.app), deleteApp(member.app)]));
  const db = firestore(seed);
  const ref = doc(guest.db, 'publicImpact', 'community');
  const before = (await getDoc(ref)).data();
  const preview = await refreshImpact(db);
  assert.deepEqual((await getDoc(ref)).data(), before);
  const { summary } = await refreshImpact(db, true);
  assert.deepEqual(preview.summary.total, summary.total);
  assert.deepEqual((await getDoc(ref)).data(), summary);
  assert.doesNotMatch(JSON.stringify(summary), /pickupAddress|restaurantId|ngoId|foodName|usedCode/);
  await denied(getDocs(collection(guest.db, 'publicImpact')));
  await denied(getDoc(doc(guest.db, 'publicImpact', 'other')));
  await denied(getDocs(collection(guest.db, 'pickups')));
  await denied(setDoc(ref, summary));
  await denied(setDoc(doc(member.db, 'publicImpact', 'community'), summary));
});
