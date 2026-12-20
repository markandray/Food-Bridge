import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  signInWithPopup,
} from 'firebase/auth';
import { doc, writeBatch, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import { COLLECTIONS } from '../utils/constants';

async function saveProfile(ref, data) {
  const { name, photoURL, city, role, createdAt } = data;
  const batch = writeBatch(db);
  batch.set(ref, data);
  batch.set(doc(db, 'profiles', ref.id), { name, photoURL, city, role, createdAt, isVerified: false });
  await batch.commit();
}

export const loginWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result       = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
  const firebaseUser = result.user;
  const userDocRef   = doc(db, COLLECTIONS.USERS, firebaseUser.uid);
  const userSnap     = await getDoc(userDocRef);
  if (!userSnap.exists()) {
    return { isNewUser: true, firebaseUser, userData: null };
  }
  return { isNewUser: false, firebaseUser, userData: userSnap.data() };
};

export const createGoogleUserProfile = async ({
  firebaseUser, name, role, city, cities, phone,
}) => {
  // Feature J: cities array — NGOs pass cities[], restaurants pass [city].
  // We always write both `city` (primary/legacy) and `cities` (multi-city).
  // city = first selected city for NGOs, or the single city for restaurants.
  const primaryCity  = role === 'ngo' ? (cities?.[0] ?? city) : city;
  const citiesArray  = role === 'ngo' ? (cities ?? [city])    : [city];

  const userDocRef = doc(db, COLLECTIONS.USERS, firebaseUser.uid);
  await saveProfile(userDocRef, {
    uid:      firebaseUser.uid,
    name:     name.trim(),
    email:    firebaseUser.email.toLowerCase().trim(),
    role,
    city:     primaryCity,   // backward-compatible primary city
    cities:   citiesArray,   // NEW — array for multi-city queries
    phone:    phone.trim(),
    photoURL: firebaseUser.photoURL || null,
    createdAt: serverTimestamp(),
  });
  await updateProfile(firebaseUser, { displayName: name });
  return userDocRef;
};

export const signupUser = async ({
  email, password, name, role, city, cities, phone,
}) => {
  // Feature J: same dual-write pattern as createGoogleUserProfile
  const primaryCity = role === 'ngo' ? (cities?.[0] ?? city) : city;
  const citiesArray = role === 'ngo' ? (cities ?? [city])    : [city];

  let firebaseUser = null;
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    firebaseUser = userCredential.user;
    await updateProfile(firebaseUser, { displayName: name });

    const userDocRef = doc(db, COLLECTIONS.USERS, firebaseUser.uid);
    await saveProfile(userDocRef, {
      uid:      firebaseUser.uid,
      name:     name.trim(),
      email:    email.toLowerCase().trim(),
      role,
      city:     primaryCity,
      cities:   citiesArray,
      phone:    phone.trim(),
      photoURL: null,
      createdAt: serverTimestamp(),
    });
    return firebaseUser;
  } catch (error) {
    if (firebaseUser && error.code !== 'auth/email-already-in-use') {
      try { await firebaseUser.delete(); } catch (deleteError) {
        console.error('Failed to clean up orphaned auth account:', deleteError);
      }
    }
    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
};

export const logoutUser = async () => {
  await signOut(auth);
};

export const getUserProfile = async (uid) => {
  const userDocRef = doc(db, COLLECTIONS.USERS, uid);
  const userSnap   = await getDoc(userDocRef);
  if (!userSnap.exists()) return null;
  return userSnap.data();
};

export const getFriendlyAuthError = (error) => {
  const errorMessages = {
    'auth/popup-closed-by-user':     'The login window was closed before finishing.',
    'auth/email-already-in-use':     'An account with this email already exists.',
    'auth/invalid-email':            "That email address doesn't look right.",
    'auth/weak-password':            'Password must be at least 6 characters.',
    'auth/user-not-found':           'No account found with this email.',
    'auth/wrong-password':           'Incorrect password. Please try again.',
    'auth/invalid-credential':       'Invalid email or password.',
    'auth/too-many-requests':        'Too many failed attempts. Please wait.',
    'auth/network-request-failed':   'Network error. Check your connection.',
  };
  return errorMessages[error.code] || 'Something went wrong. Please try again.';
};
