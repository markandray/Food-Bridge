const { Timestamp } = require('firebase-admin/firestore');

// Recheck each candidate in a transaction so an edit, claim or overlapping run wins safely.
async function expireListings(db, cutoff = Timestamp.now()) {
  let count = 0;
  const query = db.collection('listings').where('status', '==', 'available')
    .where('expiryTime', '<=', cutoff).orderBy('expiryTime').limit(50);
  let cursor;
  do {
    const page = await (cursor ? query.startAfter(cursor) : query).get();
    if (page.empty) break;
    const results = await Promise.all(page.docs.map(({ ref }) => db.runTransaction(async tx => {
      const data = (await tx.get(ref)).data();
      if (data?.status !== 'available' || !(data.expiryTime instanceof Timestamp)
          || data.expiryTime.toMillis() > cutoff.toMillis()) return false;
      tx.update(ref, { status: 'expired' });
      tx.set(db.collection('publicListings').doc(ref.id), { status: 'expired' }, { merge: true });
      return true;
    })));
    count += results.filter(Boolean).length;
    cursor = page.docs.at(-1);
  } while (cursor);
  return count;
}

module.exports = { expireListings };
