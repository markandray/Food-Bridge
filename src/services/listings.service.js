import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { COLLECTIONS, LISTING_STATUS } from '../utils/constants';
import { createNotification, NOTIFICATION_TYPES } from './notifications.service';

export const subscribeToListings = (filters = {}, callback, onError) => {
  const listingsRef = collection(db, COLLECTIONS.LISTINGS);

  const constraints = [];

  // Feature J: multi-city query
  // Firestore supports up to 30 values in an "in" array
  if (filters?.cities && filters.cities.length > 1) {
    constraints.push(where('city', 'in', filters.cities));
  } else if (filters?.city) {
    constraints.push(where('city', '==', filters.city));
  }

  if (filters?.status) {
    constraints.push(where('status', '==', filters.status));
  }

  if (filters?.restaurantId) {
    constraints.push(where('restaurantId', '==', filters.restaurantId));
  }

  constraints.push(orderBy('createdAt', 'desc'));

  const q = query(listingsRef, ...constraints);

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const listings = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      callback(listings);
    },
    (error) => {
      console.error('Listings listener error:', error);
      if (onError) onError(error);
    }
  );

  return unsubscribe;
};

export const subscribeToRestaurantListings = (restaurantId, callback, onError) => {
  const listingsRef = collection(db, COLLECTIONS.LISTINGS);
  const q = query(
    listingsRef,
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const listings = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      callback(listings);
    },
    (error) => {
      console.error('Restaurant listings listener error:', error);
      if (onError) onError(error);
    }
  );
};

export const createListing = async (listingData) => {
  try {
    const listingsRef = collection(db, COLLECTIONS.LISTINGS);

    // Feature N: location is a plain { latitude, longitude } object or null.
    // null is written explicitly so the field exists on the document —
    // makes future queries easier. Old listings without this field are
    // handled safely via listing.location?.latitude at read time.
    const location = (
      listingData.location?.latitude != null &&
      listingData.location?.longitude != null
    )
      ? { latitude: listingData.location.latitude, longitude: listingData.location.longitude }
      : null;

    const docRef = await addDoc(listingsRef, {
      ...listingData,
      location,
      status: LISTING_STATUS.AVAILABLE,
      claimedBy: null,
      claimedByName: null,
      createdAt: serverTimestamp(),
      expiryTime: Timestamp.fromDate(new Date(listingData.expiryTime)),
      pickupWindowStart: Timestamp.fromDate(new Date(listingData.pickupWindowStart)),
      pickupWindowEnd: Timestamp.fromDate(new Date(listingData.pickupWindowEnd)),
    });

    await updateDoc(docRef, { listingId: docRef.id });

    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const updateListing = async (listingId, updates) => {
  try {
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);

    const sanitized = { ...updates };

    // Feature N: sanitize location — keep only valid coordinate objects.
    // If location is present but malformed, set to null rather than
    // writing a broken object to Firestore.
    if ('location' in sanitized) {
      const loc = sanitized.location;
      sanitized.location = (
        loc?.latitude != null && loc?.longitude != null &&
        isFinite(loc.latitude) && isFinite(loc.longitude)
      )
        ? { latitude: loc.latitude, longitude: loc.longitude }
        : null;
    }

    const timeFields = ['expiryTime', 'pickupWindowStart', 'pickupWindowEnd'];
    timeFields.forEach((field) => {
      if (sanitized[field] && typeof sanitized[field] === 'string') {
        sanitized[field] = Timestamp.fromDate(new Date(sanitized[field]));
      }
    });

    await updateDoc(listingRef, {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw error;
  }
};


export const deleteListing = async (listingId) => {
  try {
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
    await deleteDoc(listingRef);
  } catch (error) {
    throw error;
  }
};

export const claimListing = async (listingId, ngoUser) => {
  try {
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
    const listingSnap = await getDoc(listingRef);

    if (!listingSnap.exists()) {
      throw new Error('Listing no longer exists.');
    }

    const listing = listingSnap.data();

    if (listing.status !== LISTING_STATUS.AVAILABLE) {
      throw new Error(
        `This listing is no longer available — it has been ${listing.status}.`
      );
    }

    await updateDoc(listingRef, {
      status: LISTING_STATUS.CLAIMED,
      claimedBy: ngoUser.uid,
      claimedByName: ngoUser.name,
      claimedAt: serverTimestamp(),
    });

    createNotification(
      listing.restaurantId,
      NOTIFICATION_TYPES.LISTING_CLAIMED,
      `${ngoUser.name} claimed your listing for "${listing.foodName}".`,
      listingId,
      null
    );

    return listingId;
  } catch (error) {
    throw error;
  }
};

export const completeListing = async (listingId) => {
  try {
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
    await updateDoc(listingRef, {
      status: LISTING_STATUS.COMPLETED,
      completedAt: serverTimestamp(),
    });
  } catch (error) {
    throw error;
  }
};

export const expireListing = async (listingId) => {
  try {
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
    await updateDoc(listingRef, {
      status: LISTING_STATUS.EXPIRED,
    });
  } catch (error) {
    throw error;
  }
};

export const getListingById = async (listingId) => {
  try {
    const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
    const listingSnap = await getDoc(listingRef);
    if (!listingSnap.exists()) return null;
    return { id: listingSnap.id, ...listingSnap.data() };
  } catch (error) {
    throw error;
  }
};

// ---------------------------------------------------------------------------
// getPublicListing
//
// Fetches a single listing document by ID for the public listing page.
// Uses getDoc() — one read, no listener, no auth required (Firestore rule:
// allow get: if true).
//
// Returns a display-safe mapped object, or null if the document does not
// exist. Field mapping here is response shaping for UI convenience only —
// it is NOT a security boundary. Listing documents do not contain email,
// phone numbers, or user UIDs in their schema, so no sensitive data is
// present to strip.
//
// Timestamp fields are converted to JS Dates so the page can pass them
// directly to existing date helpers without additional conversion.
//
// @param  {string}      listingId
// @returns {Object|null}
// ---------------------------------------------------------------------------
export const getPublicListing = async (listingId) => {
  try {
    const listingRef  = doc(db, COLLECTIONS.LISTINGS, listingId);
    const listingSnap = await getDoc(listingRef);

    if (!listingSnap.exists()) return null;

    const data = listingSnap.data();

    // Safely convert a Firestore Timestamp to a JS Date.
    // Returns null for missing or already-converted values.
    const toDate = (ts) => {
      if (!ts) return null;
      if (typeof ts.toDate === 'function') return ts.toDate();
      if (ts instanceof Date) return ts;
      return null;
    };

    return {
      id:                listingSnap.id,
      // Core display fields
      foodName:          data.foodName          || '',
      restaurantName:    data.restaurantName    || '',
      quantity:          data.quantity          ?? '',
      unit:              data.unit              || '',
      description:       data.description       || '',
      city:              data.city              || '',
      status:            data.status            || '',
      photoURL:          data.photoURL          || null,
      // Optional fields — safe defaults for old documents
      tags:              Array.isArray(data.tags) ? data.tags : [],
      pickupAddress:     data.pickupAddress     || '',
      // Timestamps converted to JS Dates for date helpers
      expiryTime:        toDate(data.expiryTime),
      pickupWindowStart: toDate(data.pickupWindowStart),
      pickupWindowEnd:   toDate(data.pickupWindowEnd),
      createdAt:         toDate(data.createdAt),
      updatedAt:         toDate(data.updatedAt) || null,
    };
  } catch (error) {
    console.error('getPublicListing failed:', error);
    throw error;
  }
};