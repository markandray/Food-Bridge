import { useReducer, useEffect, useMemo, useCallback } from 'react';
import {
  subscribeToListings,
  subscribeToRestaurantListings,
  createListing as createListingService,
  updateListing as updateListingService,
  deleteListing as deleteListingService,
  expireListing as expireListingService,
} from '../services/listings.service';
import { claimListing as claimListingService } from '../services/pickups.service';
import { LISTING_STATUS } from '../utils/constants';
import { isExpired } from '../utils/dateHelpers';

const initialState = { listings: [], loading: true, error: null };

const ACTIONS = {
  SET_LOADING:  'SET_LOADING',
  SET_LISTINGS: 'SET_LISTINGS',
  SET_ERROR:    'SET_ERROR',
  RESET:        'RESET',
};

const listingsReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_LOADING:  return { ...state, loading: action.payload, error: null };
    case ACTIONS.SET_LISTINGS: return { ...state, listings: action.payload, loading: false, error: null };
    case ACTIONS.SET_ERROR:    return { ...state, error: action.payload, loading: false };
    case ACTIONS.RESET:        return initialState;
    default: throw new Error(`Unknown action type: ${action.type}`);
  }
};

const autoExpireListings = (listings) => {
  listings
    .filter((l) => l.status === LISTING_STATUS.AVAILABLE && isExpired(l.expiryTime))
    .forEach((l) => {
      expireListingService(l.id).catch((err) =>
        console.warn('Auto-expiry failed for listing', l.id, err)
      );
    });
};

const useListings = (filters = {}, mode = 'browse') => {
  const [state, dispatch] = useReducer(listingsReducer, initialState);

  useEffect(() => {
    dispatch({ type: ACTIONS.SET_LOADING, payload: true });

    let unsubscribe;

    if (mode === 'manage' && filters.restaurantId) {
      unsubscribe = subscribeToRestaurantListings(
        filters.restaurantId,
        (listings) => {
          dispatch({ type: ACTIONS.SET_LISTINGS, payload: listings });
          autoExpireListings(listings);
        },
        (error) => dispatch({ type: ACTIONS.SET_ERROR, payload: error.message })
      );
    } else {
      // Feature J: if the filter includes a cities array (NGO multi-city),
      // pass it through to subscribeToListings which will use 'in' query.
      // Single city (filters.city) and no city both work as before.
      unsubscribe = subscribeToListings(
        filters,
        (listings) => {
          dispatch({ type: ACTIONS.SET_LISTINGS, payload: listings });
          autoExpireListings(listings);
        },
        (error) => dispatch({ type: ACTIONS.SET_ERROR, payload: error.message })
      );
    }

    return () => { if (unsubscribe) unsubscribe(); };
  }, [JSON.stringify(filters), mode]);

  const filteredListings = useMemo(() => {
    let result = [...state.listings];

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
  }, [state.listings, filters.searchTerm, filters.city, filters.cities, filters.unit, filters.selectedTags, mode]);

  const createListing = useCallback((listingData, restaurantUser) =>
    createListingService({
      ...listingData,
      restaurantId: restaurantUser.uid,
      restaurantName: restaurantUser.name,
    }), []);

  const updateListing = updateListingService;
  const deleteListing = deleteListingService;

  const claimListing = useCallback(async (listing, ngoUser) => {
    return claimListingService(listing.id, ngoUser);
  }, []);

  return {
    listings: filteredListings,
    allListings: state.listings,
    loading:  state.loading,
    error:    state.error,
    createListing,
    updateListing,
    deleteListing,
    claimListing,
  };
};

export default useListings;