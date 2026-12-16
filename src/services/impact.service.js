import {
  doc,
  getDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { COLLECTIONS } from '../utils/constants';

const defaultImpactStats = {
  totalListings: 0,
  totalDonationsKg: 0,
  totalPickups: 0,
  mealsServed: 0,
  completedCount: 0,
};

export const getImpactStats = async (userId) => {
  const impactRef = doc(db, COLLECTIONS.IMPACT, userId);
  const impactSnap = await getDoc(impactRef);

  if (!impactSnap.exists()) {
    return defaultImpactStats;
  }

  return {
    ...defaultImpactStats,
    ...impactSnap.data(),
  };
};

export async function getCommunityImpact() {
  const snapshot = await getDoc(doc(db, 'publicImpact', 'community'));
  return snapshot.exists() ? snapshot.data() : null;
}
