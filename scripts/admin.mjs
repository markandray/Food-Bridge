// Run only from a trusted workstation using Application Default Credentials.
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import process from 'node:process';

const [command, projectId, ...args] = process.argv.slice(2);
const apply = args.at(-1) === '--apply';
if (apply) args.pop();
if (!projectId || !['migrate','promote'].includes(command) ||
    args.length !== (command === 'promote' ? 2 : 0)) {
  throw new Error('Usage: node scripts/admin.mjs migrate PROJECT [--apply] or promote PROJECT UID EMAIL [--apply]');
}
const app = initializeApp({ projectId });
const db = getFirestore(app);
const summary = (u) => ({
  name: u.name, role: u.role, city: u.city, photoURL: u.photoURL ?? null,
  createdAt: u.createdAt, isVerified: u.isVerified ?? false,
});

async function promote(uid, email) {
  const account = await getAuth(app).getUser(uid);
  if (account.disabled || !account.emailVerified || account.email?.toLowerCase() !== email.toLowerCase()) {
    throw new Error('Expected an enabled account with the specified verified email.');
  }
  const ref = db.collection('users').doc(uid);
  await db.runTransaction(async tx => {
    const u = (await tx.get(ref)).data();
    if (u?.uid !== uid || u.email?.toLowerCase() !== email.toLowerCase()) {
      throw new Error('Account and Firestore profile do not match.');
    }
    if (!apply || u.role === 'admin') return;
    tx.update(ref, { role: 'admin', promotedAt: FieldValue.serverTimestamp() });
    tx.set(db.collection('profiles').doc(uid), summary({ ...u, role: 'admin' }));
  });
  console.log(apply ? 'Admin role confirmed' : 'Eligible for promotion', projectId, uid);
}

async function migrate() {
  // Run during a write freeze. Validate all active links before changing anything.
  const [users, listings, pickups] = await Promise.all([
    db.collection('users').get(), db.collection('listings').get(),
    db.collection('pickups').where('status', '==', 'claimed').get(),
  ]);
  const active = new Map();
  for (const p of pickups.docs) {
    const id = p.get('listingId');
    if (active.has(id)) throw new Error('Multiple active pickups for listing ' + id);
    active.set(id, p);
  }
  const writes = [];
  for (const l of listings.docs) {
    const data = l.data();
    const p = active.get(l.id);
    if (data.status === 'claimed' || p) {
      if (!p || data.status !== 'claimed' || p.get('ngoId') !== data.claimedBy ||
          p.get('restaurantId') !== data.restaurantId || (data.activePickupId && data.activePickupId !== p.id)) {
        throw new Error('Review inconsistent listing ' + l.id);
      }
      active.delete(l.id);
      if (!data.activePickupId) writes.push(() => l.ref.update({ activePickupId: p.id }, { lastUpdateTime: l.updateTime }));
    }
    const fields = ['foodName','restaurantName','quantity','unit','description','city',
      'status','photoURL','tags','expiryTime','pickupWindowStart','pickupWindowEnd'];
    const safe = Object.fromEntries(fields.filter(k => k in data).map(k => [k,data[k]]));
    writes.push(() => db.collection('publicListings').doc(l.id).set(safe));
  }
  if (active.size) throw new Error('Orphaned pickup for listing ' + active.keys().next().value);
  for (const u of users.docs) {
    if (u.get('role') === 'admin') console.log('Review existing administrator', u.id);
    writes.push(() => db.collection('profiles').doc(u.id).set(summary(u.data())));
  }
  console.log(projectId, users.size, 'users,', listings.size, 'listings,', writes.length, 'planned writes');
  if (apply) for (const write of writes) await write();
}

if (command === 'promote') await promote(...args);
else await migrate();
if (!apply) console.log('Dry run completed. No writes made.');
