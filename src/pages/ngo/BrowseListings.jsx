import { requestError } from '../../utils/requestError';
import useToast from '../../hooks/useToast';
import { useState, useMemo, useCallback } from 'react';
import { Search, Navigation, X } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useListings from '../../hooks/useListings';
import useDebounce from '../../hooks/useDebounce';
import RecommendedListings from '../../components/listings/RecommendedListings';
import ListingGrid from '../../components/listings/ListingGrid';
import ListingFilters from '../../components/listings/ListingFilters';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import { ROLES, DEBOUNCE_DELAY } from '../../utils/constants';
import { calculateDistanceKm } from '../../utils/distance';
import Sidebar from '../../components/layout/Sidebar';

// ---------------------------------------------------------------------------
// Geolocation error code → human-readable message
// ---------------------------------------------------------------------------
const GEO_ERRORS = {
  1: 'Location permission was denied. You can still browse listings normally.',
  2: 'Your location could not be determined. Please try again.',
  3: 'Location request timed out. Please try again.',
};

const BrowseListings = () => {
  const { showSuccess, showError } = useToast();
  const { userProfile } = useAuth();

  // ── City setup (Feature J) ───────────────────────────────────────────────
  const userCities = useMemo(() => userProfile?.cities?.length
    ? userProfile.cities
    : userProfile?.city ? [userProfile.city] : [], [userProfile]);

  const isMultiCity = userCities.length > 1;

  // ── Filter state ─────────────────────────────────────────────────────────
  const [rawSearch, setRawSearch]       = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [activeCities, setActiveCities] = useState(userCities);
  const [filters, setFilters]           = useState({
    city:   isMultiCity ? '' : (userProfile?.city || ''),
    unit:   '',
    sort:   '',
    radius: '',
  });

  const debouncedSearch                   = useDebounce(rawSearch, DEBOUNCE_DELAY);
  const [actionLoading, setActionLoading] = useState(null);
  const [claimModal, setClaimModal]       = useState({ open: false, listing: null });

  // ── Feature N: NGO geolocation state ────────────────────────────────────
  // ngoLocation stays client-side only — never written to Firestore.
  const [ngoLocation, setNgoLocation]       = useState(null);  // { latitude, longitude }
  const [geoLoading, setGeoLoading]         = useState(false);
  const [geoError, setGeoError]             = useState('');

  const handleUseLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setNgoLocation({
          latitude:  position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setGeoLoading(false);
        showSuccess('Location enabled. Listings now show distances.');
      },
      (err) => {
        setGeoError(GEO_ERRORS[err.code] || 'Could not get your location.');
        setGeoLoading(false);
      },
      { timeout: 10000, maximumAge: 300000 }
      // maximumAge: reuse a cached position up to 5 min old — avoids
      // asking the GPS hardware every time the button is clicked.
    );
  }, [showSuccess]);

  const handleClearLocation = useCallback(() => {
    setNgoLocation(null);
    setGeoError('');
    // Also reset location-dependent filters so they don't silently
    // filter out listings after location is cleared.
    setFilters((prev) => ({ ...prev, sort: prev.sort === 'nearest' ? '' : prev.sort, radius: '' }));
  }, []);

  // ── Firestore listing filters ────────────────────────────────────────────
  const listingFilters = useMemo(() => {
    if (isMultiCity) {
      return {
        cities:       activeCities,
        unit:         filters.unit,
        searchTerm:   debouncedSearch,
        selectedTags,
      };
    }
    return {
      city:         filters.city,
      unit:         filters.unit,
      searchTerm:   debouncedSearch,
      selectedTags,
    };
  }, [isMultiCity, activeCities, filters.city, filters.unit, debouncedSearch, selectedTags]);

  const { listings, loading, error, claimListing } = useListings(listingFilters, 'browse');

  // ── Feature N: enrich listings with distanceKm ──────────────────────────
  // Derived view models — original listing objects are not mutated.
  // Runs only when listings array or ngoLocation changes.
  const listingsWithDistance = useMemo(() => {
    return listings.map((listing) => {
      if (!ngoLocation || !listing.location) return { ...listing, distanceKm: null };
      const distanceKm = calculateDistanceKm(
        ngoLocation.latitude,
        ngoLocation.longitude,
        listing.location.latitude,
        listing.location.longitude
      );
      return { ...listing, distanceKm };
    });
  }, [listings, ngoLocation]);

  // ── Feature N: radius filtering ──────────────────────────────────────────
  // Applied client-side after Firestore fetch.
  // Listings without coordinates remain visible on "All distances" but are
  // excluded from finite radius filters — never faked.
  const radiusFilteredListings = useMemo(() => {
    const radiusKm = filters.radius ? Number(filters.radius) : null;
    if (!radiusKm || !ngoLocation) return listingsWithDistance;
    return listingsWithDistance.filter((l) => {
      if (l.distanceKm === null) return false; // no coords — exclude
      return l.distanceKm <= radiusKm;
    });
  }, [listingsWithDistance, filters.radius, ngoLocation]);

  // ── Feature N: sorting ───────────────────────────────────────────────────
  const sortedListings = useMemo(() => {
    const result = [...radiusFilteredListings];
    if (filters.sort === 'nearest' && ngoLocation) {
      result.sort((a, b) => {
        // Listings without coordinates sort to the end
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    } else if (filters.sort === 'expiring') {
      result.sort((a, b) => {
        const aTime = a.expiryTime?.toDate?.() || a.expiryTime || new Date(0);
        const bTime = b.expiryTime?.toDate?.() || b.expiryTime || new Date(0);
        return aTime - bTime;
      });
    } else if (filters.sort === 'recent') {
      result.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.() || a.createdAt || new Date(0);
        const bTime = b.createdAt?.toDate?.() || b.createdAt || new Date(0);
        return bTime - aTime;
      });
    }
    // Default: keep the order returned by Firestore (createdAt desc)
    return result;
  }, [radiusFilteredListings, filters.sort, ngoLocation]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleFilterChange = useCallback((name, value) => {
    if (name === 'searchTerm') setRawSearch(value);
    else setFilters((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleCityToggle = useCallback((city) => {
    setActiveCities((prev) => {
      if (prev.includes(city)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== city);
      }
      return [...prev, city];
    });
  }, []);

  const handleSelectAllCities = useCallback(() => {
    setActiveCities(userCities);
  }, [userCities]);

  const resultLabel = useMemo(() => {
    if (loading) return '';
    if (sortedListings.length === 0) return 'No listings found';
    return `${sortedListings.length} listing${sortedListings.length === 1 ? '' : 's'} found`;
  }, [sortedListings.length, loading]);

  const handleClaimClick = useCallback((listing) => {
    setClaimModal({ open: true, listing });
  }, []);

  const confirmClaim = async () => {
    const { listing } = claimModal;
    setClaimModal({ open: false, listing: null });
    setActionLoading(listing.id);
    try {
      await claimListing(listing, userProfile);
      showSuccess(`You've claimed ${listing.foodName}! Head to My Pickups to track it.`);
    } catch (err) {
      showError(requestError(err, 'Failed to claim listing. Please try again.'));
    } finally {
      setActionLoading(null);
    }
  };

  const gridProps = {
    listings: sortedListings, loading, error, role: ROLES.NGO,
    onClaim: handleClaimClick, actionLoading, ngoLocation,
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-emerald-200 flex items-center justify-center">
              <Search className="h-6 w-6 text-emerald-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">Browse Listings</h1>
              <p className="text-slate-600 dark:text-slate-400 text-base mt-1">
                Find surplus food from restaurants near you
              </p>
            </div>
          </div>

          {/* Feature N: location bar */}
          <div className="mb-4">
            {!ngoLocation && !geoLoading && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleUseLocation}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                >
                  <Navigation className="h-4 w-4" />
                  Use my location
                </button>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Use your location to see nearby food donations.
                </p>
              </div>
            )}

            {geoLoading && (
              <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin inline-block" />
                Getting your location...
              </p>
            )}

            {ngoLocation && !geoLoading && (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  <Navigation className="h-4 w-4" />
                  Location enabled
                </span>
                <button
                  onClick={handleClearLocation}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear location
                </button>
              </div>
            )}

            {geoError && (
              <p className="text-sm text-amber-600 dark:text-amber-400 mt-1">
                {geoError}
              </p>
            )}
          </div>

          {/* Feature J: multi-city toggle */}
          {isMultiCity && (
            <div className="mb-4">
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">
                  Cities:
                </span>
                <button
                  onClick={handleSelectAllCities}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                    activeCities.length === userCities.length
                      ? 'bg-emerald-600 dark:bg-emerald-500 text-white border-emerald-600 dark:border-emerald-500'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
                  }`}
                >
                  All
                </button>
                {userCities.map((city) => {
                  const isActive = activeCities.includes(city);
                  return (
                    <button
                      key={city}
                      onClick={() => handleCityToggle(city)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                        isActive
                          ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-400 dark:border-emerald-600'
                          : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="mb-6">
            <ListingFilters
              filters={{ ...filters, searchTerm: rawSearch }}
              onChange={handleFilterChange}
              onTagsChange={setSelectedTags}
              selectedTags={selectedTags}
              showSearch
              showCity={!isMultiCity}
              showUnit
              showTags
              showSort
              showRadius
              locationAvailable={Boolean(ngoLocation)}
            />
          </div>

          {!loading && filters.sort !== 'recommended' && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{resultLabel}</p>
          )}

          {filters.sort === 'recommended' ? (
            <RecommendedListings key={userProfile.uid} uid={userProfile.uid} {...gridProps} />
          ) : (
            <ListingGrid
              {...gridProps}
              emptyTitle="No available listings"
              emptyDescription={
                filters.radius && ngoLocation
                  ? `No food available within ${filters.radius} km of your location. Try a larger radius.`
                  : isMultiCity
                    ? `No food available in ${activeCities.join(', ')} right now. Check back soon!`
                    : filters.city
                      ? `No food available in ${filters.city} right now. Check back soon!`
                      : 'No food listings available. Try changing your filters.'
              }
            />
          )}

          {/* Claim confirmation modal */}
          <Modal
            isOpen={claimModal.open}
            onClose={() => setClaimModal({ open: false, listing: null })}
            title="Confirm Claim"
            footer={
              <>
                <Button variant="secondary" onClick={() => setClaimModal({ open: false, listing: null })}>Cancel</Button>
                <Button variant="primary" onClick={confirmClaim}>Yes, claim this pickup</Button>
              </>
            }
          >
            {claimModal.listing && (
              <div className="space-y-3">
                <p className="text-slate-600 dark:text-slate-300">You are about to claim:</p>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 space-y-2">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{claimModal.listing.foodName}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {claimModal.listing.quantity} {claimModal.listing.unit} from{' '}
                    <span className="font-medium">{claimModal.listing.restaurantName}</span>
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">📍 {claimModal.listing.city}</p>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Once claimed, you commit to collecting this food during the pickup window. You can cancel if needed.
                </p>
              </div>
            )}
          </Modal>
        </div>
      </main>
    </div>
  );
};

export default BrowseListings;
