import useSubscription from './useSubscription';
import { useMemo, useCallback } from 'react';
import {
  subscribeToListings,
  subscribeToRestaurantListings,
  updateListing as updateListingService,
  deleteListing as deleteListingService,
  expireListing as expireListingService,
} from '../services/listings.service';
import { claimListing as claimListingService } from '../services/pickups.service';
import { LISTING_STATUS } from '../utils/constants';
import { isExpired } from '../utils/dateHelpers';

const autoExpireListings = (listings) => {
  listings
    .filter((l) => l.status === LISTING_STATUS.AVAILABLE && isExpired(l.expiryTime))
    .forEach((l) => {
      expireListingService(l.id).catch((err) =>
        console.warn('Auto-expiry failed for listing', l.id, err)
      );
    });
};

function subscribe(queryKey, receive, fail) {
  const { mode, ...filters } = JSON.parse(queryKey);
  function handleData(listings) {
    receive(listings);
    autoExpireListings(listings);
  }
  return mode === 'manage'
    ? subscribeToRestaurantListings(filters.restaurantId, handleData, fail)
    : subscribeToListings(filters, handleData, fail);
}

const useListings = (filters = {}, mode = 'browse') => {
  // Changing search text, units or tags only filters the current snapshot.
  const { city, cities, status, restaurantId } = filters;
  const queryKey = mode === 'manage' && !restaurantId
    ? null
    : JSON.stringify({ mode, city, cities, status, restaurantId });
  const { data: listings, loading, error } = useSubscription(
    queryKey, subscribe, 'Could not load listings. Please try again.'
  );

  const filteredListings = useMemo(() => {
    let result = [...listings];

    if (mode === 'browse') {
      result = result.filter(
        (l) => l.status === LISTING_STATUS.AVAILABLE && !isExpired(l.expiryTime)
      );
    }

    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      result = result.filter(
        (l) =>
          l.foodName?.toLowerCase().includes(term) ||
          l.restaurantName?.toLowerCase().includes(term) ||
          l.description?.toLowerCase().includes(term)
      );
    }

    // Feature J: when cities array is active, city filter is handled server-side
    // by subscribeToListings — skip client-side city filtering in that case.
    // Single-city filter (filters.city) still applies client-side as before.
    if (filters.city && !filters.restaurantId && !filters.cities) {
      result = result.filter((l) => l.city === filters.city);
    }

    if (filters.unit) {
      result = result.filter((l) => l.unit === filters.unit);
    }

    // Feature L: client-side tag filtering.
    // selectedTags is string[]. A listing matches if it contains ALL selected tags
    // (AND logic — more specific = fewer results, which is what a user expects
    // when they pick both "veg" and "packed").
    // Listings without a tags field (old data) safely return false for every
    // tag check, so they are hidden only when a tag filter is active —
    // with no tags selected they still appear normally.

    if (filters.selectedTags && filters.selectedTags.length > 0) {
      result = result.filter((l) =>
        Array.isArray(l.tags) &&
        filters.selectedTags.every((tag) => l.tags.includes(tag))
      );
    }

    return result;
  }, [listings, filters.searchTerm, filters.city, filters.cities, filters.unit, filters.selectedTags, filters.restaurantId, mode]);

  const updateListing = updateListingService;
  const deleteListing = deleteListingService;

  const claimListing = useCallback(async (listing, ngoUser) => {
    return claimListingService(listing.id, ngoUser);
  }, []);

  return {
    listings: filteredListings,
    allListings: listings,
    loading,
    error,
    updateListing,
    deleteListing,
    claimListing,
  };
};

export default useListings;
