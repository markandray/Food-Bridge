import {
  collection,
  doc,
  runTransaction,
  increment,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { WorkflowError } from '../utils/requestError';
import { db } from './firebase';
import { COLLECTIONS, KG_TO_MEALS_RATIO } from '../utils/constants';
import { createNotification, NOTIFICATION_TYPES } from './notifications.service';
import { publicListing, publicRef } from './listings.service';

function systemMessage(tx, ref, status, text) {
  tx.set(doc(ref, COLLECTIONS.MESSAGES, status), {
    senderId: null, senderRole: null, senderName: 'System', isSystem: true,
    text, createdAt: serverTimestamp(),
  });
}

export async function claimListing(listingId, ngo) {
  const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
  const ref = doc(collection(db, COLLECTIONS.PICKUPS));
  const listing = await runTransaction(db, async (tx) => {
    const data = (await tx.get(listingRef)).data();
    if (data?.status !== 'available' || !(data.expiryTime?.toMillis() > Date.now())) {
      throw new WorkflowError('This listing is no longer available.');
    }
    tx.set(ref, {
      pickupId: ref.id, listingId, restaurantId: data.restaurantId,
      restaurantName: data.restaurantName, ngoId: ngo.uid, ngoName: ngo.name,
      foodName: data.foodName, quantity: data.quantity, unit: data.unit, city: data.city,
      tags: data.tags ?? [], pickupAddress: data.pickupAddress ?? '',
      pickupWindowStart: data.pickupWindowStart ?? null,
      pickupWindowEnd: data.pickupWindowEnd ?? null,
      claimedAt: serverTimestamp(), completedAt: null, status: 'claimed',
    });
    tx.update(listingRef, {
      status: 'claimed', activePickupId: ref.id, claimedBy: ngo.uid,
      claimedByName: ngo.name, claimedAt: serverTimestamp(),
    });
    tx.set(publicRef(listingId), { ...publicListing(data), status: 'claimed' });
    systemMessage(tx, ref, 'claimed', 'Pickup claimed.');
    return data;
  });
  await createNotification(listing.restaurantId, NOTIFICATION_TYPES.LISTING_CLAIMED,
    `${ngo.name} claimed your listing for "${listing.foodName}".`, listingId, ref.id);
  return ref.id;
}

export const subscribeToNgoPickups = (ngoId, callback, onError) => {
  const pickupsRef = collection(db, COLLECTIONS.PICKUPS);
  const q = query(
    pickupsRef,
    where('ngoId', '==', ngoId),
    orderBy('claimedAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const pickups = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      callback(pickups);
    },
    (error) => {
      console.error('NGO pickups listener error:', error);
      if (onError) onError(error);
    }
  );
};

export const subscribeToRestaurantPickups = (restaurantId, callback, onError) => {
  const pickupsRef = collection(db, COLLECTIONS.PICKUPS);
  const q = query(
    pickupsRef,
    where('restaurantId', '==', restaurantId),
    orderBy('claimedAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const pickups = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      callback(pickups);
    },
    (error) => {
      console.error('Restaurant pickups listener error:', error);
      if (onError) onError(error);
    }
  );
};

function recordImpact(tx, pickup, pickupId) {
  const kg = pickup.unit === 'kg' ? Number(pickup.quantity) : 0;
  const counters = { completedCount: increment(1), lastPickupId: pickupId };
  tx.set(doc(db, COLLECTIONS.IMPACT, pickup.restaurantId), {
    ...counters, totalDonationsKg: increment(kg),
  }, { merge: true });
  tx.set(doc(db, COLLECTIONS.IMPACT, pickup.ngoId), {
    ...counters, totalPickups: increment(1), mealsServed: increment(Math.floor(kg * KG_TO_MEALS_RATIO)),
  }, { merge: true });
}

async function finishPickup(pickupId, listingId, completedBy) {
  const ref = doc(db, COLLECTIONS.PICKUPS, pickupId);
  const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
  const pickup = await runTransaction(db, async (tx) => {
    const p = (await tx.get(ref)).data();
    const listing = (await tx.get(listingRef)).data();
    if (p?.status !== 'claimed' || listing?.status !== 'claimed' ||
        p.listingId !== listingId || listing.activePickupId !== pickupId ||
        listing.claimedBy !== p.ngoId || listing.restaurantId !== p.restaurantId) {
      throw new WorkflowError('This pickup is no longer active.');
    }
    const status = completedBy ? 'completed' : 'available';
    tx.update(ref, completedBy
      ? { status, completedAt: serverTimestamp(), completedBy }
      : { status: 'cancelled', cancelledAt: serverTimestamp() });
    tx.update(listingRef, completedBy
      ? { status, completedAt: serverTimestamp(), activePickupId: null }
      : { status, claimedBy: null, claimedByName: null, claimedAt: null, activePickupId: null });
    tx.set(publicRef(listingId), { ...publicListing(listing), status });
    if (completedBy) recordImpact(tx, p, pickupId);
    systemMessage(tx, ref, completedBy ? 'completed' : 'cancelled',
      completedBy ? 'Pickup marked as completed.' : 'Pickup cancelled.');
    return p;
  });
  if (completedBy) {
    await Promise.all([pickup.restaurantId, pickup.ngoId].map((uid) =>
      createNotification(uid, NOTIFICATION_TYPES.PICKUP_COMPLETE,
        `Pickup of "${pickup.foodName}" from ${pickup.restaurantName} by ${pickup.ngoName} is complete.`,
        listingId, pickupId)));
  }
}

export const cancelPickup = (id, listingId) => finishPickup(id, listingId, null);
export const completePickup = (id, listingId) => finishPickup(id, listingId, 'restaurant');
export const completePickupByNgo = (id, listingId) => finishPickup(id, listingId, 'ngo');
