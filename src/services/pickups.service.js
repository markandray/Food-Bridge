import {
  collection,
  doc,
  runTransaction,
  setDoc,
  increment,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { WorkflowError } from '../utils/requestError';
import { db } from './firebase';
import { COLLECTIONS, KG_TO_MEALS_RATIO, CANCELLATION_REASONS } from '../utils/constants';
import { createNotification, NOTIFICATION_TYPES } from './notifications.service';
import { publicListing, publicRef } from './listings.service';

function systemMessage(tx, ref, status, text) {
  tx.set(doc(ref, COLLECTIONS.MESSAGES, status), {
    senderId: null, senderRole: null, senderName: 'System', isSystem: true,
    text, createdAt: serverTimestamp(),
  });
}

export async function claimListing(listingId, ngo, offer = null) {
  const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
  const ref = doc(collection(db, COLLECTIONS.PICKUPS));
  const listing = await runTransaction(db, async (tx) => {
    const data = (await tx.get(listingRef)).data();
    if (data?.status !== 'available' || !(data.expiryTime?.toMillis() > Date.now())) {
      throw new WorkflowError('This listing is no longer available.');
    }
    if (data.pickupWindowEnd && data.pickupWindowEnd.toMillis() <= Date.now()) {
      throw new WorkflowError('The pickup window has closed.');
    }
    if (offer) {
      const requestRef = doc(db, 'foodRequests', offer.requestId);
      const offerRef = doc(requestRef, 'offers', offer.restaurantId);
      const need = (await tx.get(requestRef)).data();
      const current = (await tx.get(offerRef)).data();
      if (need?.status !== 'open' || need.neededBy.toMillis() <= Date.now()
          || current?.listingId !== listingId || !current.version.isEqual(offer.version)
          || !(data.updatedAt ?? data.createdAt).isEqual(offer.version) || !data.pickupWindowEnd) {
        throw new WorkflowError('The request or offer has changed. Review the available offers.');
      }
      tx.update(requestRef, {
        status: 'accepted', restaurantId: offer.restaurantId, listingId,
        pickupId: ref.id, closedAt: serverTimestamp(),
      });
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

// Reuse the NGO + claimedAt index. Only completed entries contribute to the profile.
export function subscribeRecentPickups(ngoId, receive, fail) {
  const source = query(collection(db, COLLECTIONS.PICKUPS),
    where('ngoId', '==', ngoId), orderBy('claimedAt', 'desc'), limit(25));
  return onSnapshot(source, snapshot => receive(snapshot.docs.map(item => item.data())), fail);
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

export async function issuePickupCode(id) {
  const random = new Uint32Array(1);
  // Reject the incomplete last range to give each six-digit value equal odds.
  do { crypto.getRandomValues(random); } while (random[0] >= 4294000000);
  const code = String(random[0] % 1000000).padStart(6, '0');
  await setDoc(doc(db, 'pickupCodes', id), { code, issuedAt: serverTimestamp() });
  return code;
}

async function finishPickup(pickupId, listingId, code, reason) {
  const completing = code !== null;
  if (!completing && !CANCELLATION_REASONS.includes(reason)) {
    throw new WorkflowError('Select a cancellation reason.');
  }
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
    const status = completing ? 'completed' : 'available';
    tx.update(ref, completing
      ? { status, completedAt: serverTimestamp(), completedBy: 'ngo', usedCode: code }
      : { status: 'cancelled', cancelledAt: serverTimestamp(), cancellationReason: reason });
    if (!completing) {
      tx.set(doc(db, COLLECTIONS.NOTIFICATIONS, 'cancel_' + pickupId), {
        userId: p.restaurantId, type: NOTIFICATION_TYPES.PICKUP_CANCELLED,
        listingId, pickupId, isRead: false, createdAt: serverTimestamp(),
        message: `${p.ngoName} cancelled the pickup of ${p.foodName}. Reason: ${reason}.`,
      });
    }
    tx.update(listingRef, completing
      ? { status, completedAt: serverTimestamp(), activePickupId: null }
      : { status, claimedBy: null, claimedByName: null, claimedAt: null, activePickupId: null });
    tx.set(publicRef(listingId), { ...publicListing(listing), status });
    if (completing) recordImpact(tx, p, pickupId);
    systemMessage(tx, ref, completing ? 'completed' : 'cancelled',
      completing ? 'Pickup marked as completed.' : 'Pickup cancelled.');
    return p;
  });
  if (completing) {
    await Promise.all([pickup.restaurantId, pickup.ngoId].map((uid) =>
      createNotification(uid, NOTIFICATION_TYPES.PICKUP_COMPLETE,
        `Pickup of "${pickup.foodName}" from ${pickup.restaurantName} by ${pickup.ngoName} is complete.`,
        listingId, pickupId)));
  }
}

export const cancelPickup = (id, listingId, reason = 'Other') => finishPickup(id, listingId, null, reason);
export function completePickupByNgo(id, listingId, code) {
  if (!/^[0-9]{6}$/.test(code)) throw new WorkflowError('Enter the six-digit pickup code.');
  return finishPickup(id, listingId, code);
}

// Only active pickups for the signed-in participant. Time changes require no reads.
export function subscribeToActivePickups(key, receive, fail) {
  const [field, uid] = JSON.parse(key);
  const source = query(collection(db, COLLECTIONS.PICKUPS),
    where(field, '==', uid), where('status', '==', 'claimed'));
  return onSnapshot(source, snapshot => receive(snapshot.docs.map(item => ({
    id: item.id, ...item.data(),
  }))), fail);
}
