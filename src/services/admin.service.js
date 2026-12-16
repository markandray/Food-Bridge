// src/services/admin.service.js
//
// Firestore logic for the admin verification panel.
// Verification updates the private user and the directory entry together.

import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  writeBatch,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { WorkflowError } from '../utils/requestError';
import { COLLECTIONS, ROLES } from '../utils/constants';

// ---------------------------------------------------------------------------
// getAllNGOs
//
// Fetches all user documents where role == 'ngo'.
// Ordered by createdAt descending so newest NGOs appear first.
// Returns safe defaults for verification fields — old docs without
// isVerified/verifiedAt/verifiedBy continue to work correctly.
//
// Returns: NGO[]
// ---------------------------------------------------------------------------
export const getAllNGOs = async () => {
  try {
    const ref = collection(db, COLLECTIONS.USERS);
    const q   = query(
      ref,
      where('role', '==', ROLES.NGO),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      // Safe defaults for old documents missing verification fields
      isVerified: doc.data().isVerified ?? false,
      verifiedAt: doc.data().verifiedAt ?? null,
      verifiedBy: doc.data().verifiedBy ?? null,
    }));
  } catch (error) {
    console.error('getAllNGOs failed:', error);
    throw error;
  }
};

// ---------------------------------------------------------------------------
export const reviewReasons = {
  approve: ['Organization details confirmed', 'Registration checked', 'Partner reference confirmed'],
  revoke: ['Organization details need review', 'Registration needs renewal', 'Organization requested removal'],
};

export async function reviewNGO(ngo, adminId, reason) {
  const verified = !ngo.isVerified;
  if (!reviewReasons[verified ? 'approve' : 'revoke'].includes(reason)) {
    throw new WorkflowError('Select a reason for this decision.');
  }
  const user = doc(db, COLLECTIONS.USERS, ngo.id);
  const event = doc(collection(user, 'verificationHistory'));
  const batch = writeBatch(db);
  batch.update(user, {
    isVerified: verified, verifiedBy: verified ? adminId : null,
    verifiedAt: verified ? serverTimestamp() : null,
    reviewId: event.id, reviewReason: reason, reviewedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'profiles', ngo.id), { isVerified: verified });
  batch.set(event, {
    previousId: ngo.reviewId ?? null, adminId, verified, reason, createdAt: serverTimestamp(),
  });
  await batch.commit();
  return event.id;
}

export async function getReviewHistory(id) {
  const source = collection(db, COLLECTIONS.USERS, id, 'verificationHistory');
  const snapshot = await getDocs(query(source, orderBy('createdAt', 'desc'), limit(5)));
  return snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
}

export function subscribeVerification(id, receive, fail) {
  return onSnapshot(doc(db, COLLECTIONS.USERS, id), snapshot => {
    const data = snapshot.data();
    receive(data ? [{ verified: data.isVerified, reason: data.reviewReason, at: data.reviewedAt ?? data.verifiedAt }] : []);
  }, fail);
}

// getVerificationStats
//
// Derives summary numbers from an already-fetched NGO array.
// Accepts the result of getAllNGOs() so we never make a second Firestore
// read just for stats — the caller already has the data.
//
// @param   {NGO[]} ngos - Array returned by getAllNGOs()
// @returns {{ total, verified, pending, verificationRate }}
// ---------------------------------------------------------------------------
export const getVerificationStats = (ngos) => {
  const total    = ngos.length;
  const verified = ngos.filter((n) => n.isVerified).length;
  const pending  = total - verified;
  const verificationRate = total > 0 ? Math.round((verified / total) * 100) : 0;
  return { total, verified, pending, verificationRate };
};
