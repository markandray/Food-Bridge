import { useCallback } from 'react';
import useSubscription from './useSubscription';
import {
  subscribeToNgoPickups,
  subscribeToRestaurantPickups,
  cancelPickup as cancelPickupService,
  completePickupByNgo as completePickupByNgoService,
} from '../services/pickups.service';
import { ROLES, PICKUP_STATUS } from '../utils/constants';

const usePickups = (userId, role) => {
  const subscribe = role === ROLES.NGO ? subscribeToNgoPickups : subscribeToRestaurantPickups;
  const { data: pickups, loading, error } = useSubscription(
    role && userId, subscribe, 'Could not load pickups. Please try again.'
  );

  const activePickups    = pickups.filter((p) => p.status === PICKUP_STATUS.CLAIMED);
  const completedPickups = pickups.filter((p) => p.status === PICKUP_STATUS.COMPLETED);
  const cancelledPickups = pickups.filter((p) => p.status === PICKUP_STATUS.CANCELLED);

  const cancelPickup = cancelPickupService;
  const completePickupByNgo = useCallback(
    (pickup, code) => completePickupByNgoService(pickup.id, pickup.listingId, code), []
  );

  return {
    pickups,
    activePickups,
    completedPickups,
    cancelledPickups,
    loading,
    error,
    cancelPickup,
    completePickupByNgo,
  };
};

export default usePickups;
