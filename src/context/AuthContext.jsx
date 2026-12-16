import useSubscription from '../hooks/useSubscription';
import { subscribeSuspension } from '../services/moderation.service';
import { AuthContext } from './contexts';
import { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { COLLECTIONS } from '../utils/constants';


export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser]   = useState(null);
  const [userProfile, setUserProfile]   = useState(null);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, COLLECTIONS.USERS, firebaseUser.uid);
          const userSnap   = await getDoc(userDocRef);

          if (userSnap.exists()) {
            setUserProfile(userSnap.data());
          } else {
            setUserProfile(null);
          }
          setCurrentUser(firebaseUser);
        } catch (error) {
          console.error('Error fetching user profile:', error);
          setCurrentUser(firebaseUser);
          setUserProfile(null);
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const restrictions = useSubscription(currentUser && userProfile && userProfile.role !== 'admin' ? currentUser.uid : null,
    subscribeSuspension, 'Could not check account restrictions. Reload to try again.');
  const suspension = restrictions.data[0];
  const needsProfile = Boolean(currentUser && !userProfile);

  const value = {
    suspended: Boolean(suspension),
    currentUser,
    userProfile,
    role:         userProfile?.role ?? null,
    loading,
    needsProfile,  
    refreshProfile: async () => {
      if (!currentUser) return;
      try {
        const userDocRef = doc(db, COLLECTIONS.USERS, currentUser.uid);
        const userSnap   = await getDoc(userDocRef);
        if (userSnap.exists()) setUserProfile(userSnap.data());
      } catch (error) {
        console.error('Error refreshing profile:', error);
      }
    },
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm font-medium">Loading FoodBridge...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {restrictions.error && <p role="alert" className="bg-amber-100 text-amber-950 p-3 text-center">{restrictions.error}</p>}
      {suspension && <div role="alert" className="bg-rose-100 text-rose-950 p-4 text-center text-sm">
        <strong>Account suspended · {suspension.reason}</strong>
        <p>New activity is paused. Existing pickups can still be completed or cancelled.</p>
      </div>}
      {children}
    </AuthContext.Provider>
  );
};
