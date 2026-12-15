// src/services/admin.service.js
//
// Firestore logic for the admin verification panel.
// Verification updates the private user and the directory entry together.

import {
  collection,
  doc,
  getDocs,
  writeBatch,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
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
// verifyNGO
//
// Sets isVerified: true on the NGO's user document.
// Records verifiedAt timestamp and the admin's UID as verifiedBy.
//
// @param {string} ngoUid   - UID of the NGO to verify
// @param {string} adminUid - UID of the admin performing the action
// ---------------------------------------------------------------------------
export const verifyNGO = async (ngoUid, adminUid) => {
  try {
    const ref = doc(db, COLLECTIONS.USERS, ngoUid);
    const batch = writeBatch(db);
    batch.update(ref, {
      isVerified: true,
      verifiedAt: serverTimestamp(),
      verifiedBy: adminUid,
    });
    batch.update(doc(db, 'profiles', ngoUid), { isVerified: true });
    await batch.commit();
  } catch (error) {
    console.error('verifyNGO failed:', error);
    throw error;
  }
};

// ---------------------------------------------------------------------------
// unverifyNGO
//
// Reverts isVerified to false and clears verification metadata.
//
// @param {string} ngoUid - UID of the NGO to unverify
// ---------------------------------------------------------------------------
export const unverifyNGO = async (ngoUid) => {
  try {
    const ref = doc(db, COLLECTIONS.USERS, ngoUid);
    const batch = writeBatch(db);
    batch.update(ref, {
      isVerified: false,
      verifiedAt: null,
      verifiedBy: null,
    });
    batch.update(doc(db, 'profiles', ngoUid), { isVerified: false });
    await batch.commit();
  } catch (error) {
    console.error('unverifyNGO failed:', error);
    throw error;
  }
};

// ---------------------------------------------------------------------------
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
