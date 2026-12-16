import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { summarizeImpact } from '../src/utils/communityImpact.js';

// Trusted operator only. Each completed pickup is counted once, regardless of the two account counters.
export async function refreshImpact(db, apply = false) {
  const snapshot = await db.collection('pickups').where('status', '==', 'completed')
    .select('status', 'completedAt', 'unit', 'quantity', 'restaurantId', 'ngoId').get();
  const summary = summarizeImpact(snapshot.docs.map(item => item.data()), snapshot.readTime.toMillis());
  if (apply) {
    const target = db.doc('publicImpact/community');
    await db.runTransaction(async tx => {
      const current = await tx.get(target);
      if (current.data()?.asOf > summary.asOf) throw new Error('A newer summary has already been published.');
      tx.set(target, summary);
    });
  }
  return { summary, excluded: snapshot.size - summary.total.pickups };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [projectId, flag, ...extra] = process.argv.slice(2);
  if (!projectId || projectId.startsWith('-') || (flag && flag !== '--apply') || extra.length) {
    throw new Error('Usage: node scripts/community-impact.mjs PROJECT_ID [--apply]');
  }
  const app = initializeApp({ projectId });
  try {
    const result = await refreshImpact(getFirestore(app), flag === '--apply');
    console.log(flag ? 'Published' : 'Preview only', projectId, JSON.stringify(result, null, 2));
  } finally {
    await deleteApp(app);
  }
}
