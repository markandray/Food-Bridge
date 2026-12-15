import {
  collection,
  doc,
  writeBatch,
  runTransaction,
  increment,
  getDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { WorkflowError } from '../utils/requestError';
import { auth, db } from './firebase';
import { COLLECTIONS, LISTING_STATUS } from '../utils/constants';
export const publicRef = (id) => doc(db, 'publicListings', id);

// Only these fields may be read without signing in.
export const publicListing = (data) => Object.fromEntries([
  'foodName', 'restaurantName', 'quantity', 'unit', 'description', 'city',
  'status', 'photoURL', 'tags', 'expiryTime', 'pickupWindowStart', 'pickupWindowEnd',
].filter((key) => data[key] !== undefined).map((key) => [key, data[key]]));

export const subscribeToListings = (filters = {}, callback, onError) => {
  const listingsRef = collection(db, COLLECTIONS.LISTINGS);

  const constraints = [];

  // Feature J: multi-city query
  // Firestore supports up to 30 values in an "in" array
  if (filters?.cities && filters.cities.length > 1) {
    constraints.push(where('city', 'in', filters.cities));
  } else if (filters?.cities?.length === 1) {
    constraints.push(where('city', '==', filters.cities[0]));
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
  if (filters.maxResults) constraints.push(limit(filters.maxResults));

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

  const docRef = doc(listingsRef);
  const data = {
    ...listingData,
    listingId: docRef.id,
    location,
    status: LISTING_STATUS.AVAILABLE,
    claimedBy: null,
    claimedByName: null,
    createdAt: serverTimestamp(),
    expiryTime: Timestamp.fromDate(new Date(listingData.expiryTime)),
    pickupWindowStart: Timestamp.fromDate(new Date(listingData.pickupWindowStart)),
    pickupWindowEnd: Timestamp.fromDate(new Date(listingData.pickupWindowEnd)),
  };
  const batch = writeBatch(db);
  batch.set(docRef, data);
  batch.set(publicRef(docRef.id), publicListing(data));
  batch.set(doc(db, COLLECTIONS.IMPACT, data.restaurantId), {
    totalListings: increment(1), lastListingId: docRef.id,
  }, { merge: true });
  await batch.commit();
  return docRef.id;
};

export const updateListing = async (listingId, updates) => {
  const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);

  const sanitized = { ...updates };
  delete sanitized.id;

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

  await runTransaction(db, async (tx) => {
    const snapshot = await tx.get(listingRef);
    if (snapshot.data()?.status !== LISTING_STATUS.AVAILABLE) {
      throw new WorkflowError('Only available listings can be edited.');
    }
    tx.update(listingRef, { ...sanitized, updatedAt: serverTimestamp() });
    tx.set(publicRef(listingId), publicListing({ ...snapshot.data(), ...sanitized }));
  });
};

export const deleteListing = async (listingId) => {
  const batch = writeBatch(db);
  batch.delete(doc(db, COLLECTIONS.LISTINGS, listingId));
  batch.delete(publicRef(listingId));
  await batch.commit();
};

export const expireListing = async (listingId) => {
  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.LISTINGS, listingId), { status: LISTING_STATUS.EXPIRED });
  batch.set(publicRef(listingId), { status: LISTING_STATUS.EXPIRED }, { merge: true });
  await batch.commit();
};

export const getListingById = async (listingId) => {
  const listingRef = doc(db, COLLECTIONS.LISTINGS, listingId);
  const listingSnap = await getDoc(listingRef);
  if (!listingSnap.exists()) return null;
  return { id: listingSnap.id, ...listingSnap.data() };
};

// ---------------------------------------------------------------------------
// Anonymous links read only the address-free projection.
export const getPublicListing = async (listingId) => {
  try {
    const listingRef = auth.currentUser
      ? doc(db, COLLECTIONS.LISTINGS, listingId)
      : publicRef(listingId);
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
