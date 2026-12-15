import { useState, useEffect, useCallback } from 'react';
import {
  subscribeToNgoPickups,
  subscribeToRestaurantPickups,
  cancelPickup as cancelPickupService,
  completePickup as completePickupService,
  completePickupByNgo as completePickupByNgoService,
} from '../services/pickups.service';
import { ROLES, PICKUP_STATUS } from '../utils/constants';

const usePickups = (userId, role) => {
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    if (!userId || !role) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const subscribeFn =
      role === ROLES.NGO
        ? subscribeToNgoPickups
        : subscribeToRestaurantPickups;

    // REACT CONCEPT: useEffect cleanup
    // onSnapshot returns an unsubscribe function. We return it from the effect
    // so React calls it when the component unmounts or userId/role changes.
    // Without this, the listener keeps firing after logout.
    const unsubscribe = subscribeFn(
      userId,
      (data) => {
        setPickups(data);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId, role]);

  // Derived slices — plain filter, no useMemo needed (simple array operation)
  const activePickups    = pickups.filter((p) => p.status === PICKUP_STATUS.CLAIMED);
  const completedPickups = pickups.filter((p) => p.status === PICKUP_STATUS.COMPLETED);
  const cancelledPickups = pickups.filter((p) => p.status === PICKUP_STATUS.CANCELLED);

  const cancelPickup = useCallback(cancelPickupService, []);
  const completePickup = useCallback(
    (pickup) => completePickupService(pickup.id, pickup.listingId), []
  );
  const completePickupByNgo = useCallback(
    (pickup) => completePickupByNgoService(pickup.id, pickup.listingId), []
  );

  return {
    pickups,
    activePickups,
    completedPickups,
    cancelledPickups,
    loading,
    error,
    cancelPickup,
    completePickup,
    completePickupByNgo,
  };
};

export default usePickups;