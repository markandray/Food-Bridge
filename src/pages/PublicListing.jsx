// src/pages/PublicListing.jsx
//
// Public read-only listing page — no authentication required.
// Route: /listing/:listingId
//
// Visibility rules:
//   - Logged-out visitors: city only, no pickup address, no map
//   - Logged-in NGO:       full address + MapPreview (same as ListingCard)
//   - Logged-in restaurant / admin: read-only view, no claim action
//
// Claim flow: never duplicated here.
//   - Logged-out  → /login?return=/listing/:id
//   - Logged-in NGO → /ngo/browse-listings with listingId in route state

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin, Clock, Package, Calendar,
  Navigation, AlertCircle, Home, ExternalLink,
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import MapPreview from '../components/maps/MapPreview';
import Spinner from '../components/common/Spinner';
import { getPublicListing } from '../services/listings.service';
import { LISTING_STATUS, STATUS_COLORS, ROLES, ROUTES } from '../utils/constants';
import {
  formatDateTime,
  formatPickupWindow,
  getExpiryLabel,
} from '../utils/dateHelpers';

// ---------------------------------------------------------------------------
// Status message map — human-readable label for each listing state
// ---------------------------------------------------------------------------
const STATUS_MESSAGES = {
  [LISTING_STATUS.AVAILABLE]:  { text: 'Available for pickup',  color: 'emerald' },
  [LISTING_STATUS.CLAIMED]:    { text: 'Already claimed',        color: 'amber'   },
  [LISTING_STATUS.COMPLETED]:  { text: 'Pickup completed',       color: 'blue'    },
  [LISTING_STATUS.EXPIRED]:    { text: 'This listing has expired', color: 'red'   },
  cancelled:                   { text: 'Unavailable',             color: 'red'    },
};

// ---------------------------------------------------------------------------
// NotFound — shown when listingId doesn't exist in Firestore
// ---------------------------------------------------------------------------
const ListingNotFound = () => (
  <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
    <AlertCircle className="h-16 w-16 text-slate-300 dark:text-slate-600 mb-4" />
    <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">
      Listing Not Found
    </h1>
    <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-sm">
      This listing doesn't exist, has been removed, or the link may be incorrect.
    </p>
    <Link
      to={ROUTES.HOME}
      className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors"
    >
      <Home className="h-4 w-4" />
      Back to Home
    </Link>
  </div>
);

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
const PublicListing = () => {
  const { listingId }          = useParams();
  const { currentUser, role }  = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate               = useNavigate();

  const [listing,  setListing]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [notFound, setNotFound] = useState(false);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!listingId) { setNotFound(true); setLoading(false); return; }

    const fetchListing = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getPublicListing(listingId);
        if (!data) { setNotFound(true); return; }
        setListing(data);

        // Dynamic page title
        document.title = `FoodBridge | ${data.foodName} — ${data.city}`;
      } catch (err) {
        console.error('PublicListing fetch error:', err);
        setError('Failed to load this listing. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchListing();

    // Reset title on unmount
    return () => { document.title = 'FoodBridge'; };
  }, [listingId, currentUser]);

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  // ── Not found ─────────────────────────────────────────────────────────────
  if (notFound) return <ListingNotFound />;

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
        <AlertCircle className="h-12 w-12 text-red-400 mb-4" />
        <p className="text-red-600 dark:text-red-400 font-medium mb-2">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
        >
          Try again
        </button>
      </div>
    );
  }

  // ── Derived values ────────────────────────────────────────────────────────
  const isLoggedIn    = Boolean(currentUser);
  const isNgo         = role === ROLES.NGO;
  const isAvailable   = listing.status === LISTING_STATUS.AVAILABLE;
  const statusColor   = STATUS_COLORS[listing.status] || 'slate';
  const statusMessage = STATUS_MESSAGES[listing.status] || { text: listing.status, color: 'slate' };

  // Logged-in NGOs may see the full address — same visibility as ListingCard
  const showFullAddress = isLoggedIn && isNgo && listing.pickupAddress;
  const showMap         = showFullAddress;

  // ── Claim / CTA handlers ──────────────────────────────────────────────────
  const handleClaim = () => {
    if (!isLoggedIn) {
      // Preserve return URL so after login the user lands back here
      navigate(`${ROUTES.LOGIN}?return=/listing/${listingId}`);
      return;
    }
    if (isNgo && isAvailable) {
      // Hand off to the existing authenticated claim flow.
      // BrowseListings reads listingId from route state and can pre-select.
      navigate(ROUTES.NGO_BROWSE_LISTINGS, {
        state: { highlightListingId: listingId },
      });
    }
  };

  const handleSignup = () => {
    navigate(`${ROUTES.SIGNUP}?return=/listing/${listingId}`);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-4 py-12">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500 mb-6">
        <Link to={ROUTES.HOME} className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
          FoodBridge
        </Link>
        <span>/</span>
        <span className="text-slate-600 dark:text-slate-300 truncate">{listing.foodName}</span>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">

        {/* Photo or placeholder */}
        <div className="h-48 bg-gradient-to-br from-emerald-50 to-orange-50 dark:from-emerald-900/20 dark:to-orange-900/20 relative flex-shrink-0">
          {listing.photoURL ? (
            <img
              src={listing.photoURL}
              alt={listing.foodName}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-6xl">🍱</span>
            </div>
          )}
          {/* Status badge */}
          <div className="absolute top-3 right-3">
            <Badge color={statusColor} dot>{listing.status}</Badge>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8">

          {/* Title + restaurant */}
          <div className="mb-5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-1">
              {listing.foodName}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Posted by{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {listing.restaurantName}
              </span>
            </p>
          </div>

          {/* Status banner */}
          <div className={`rounded-xl px-4 py-3 mb-6 border ${
            isAvailable
              ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-400'
          }`}>
            <p className="text-sm font-medium">{statusMessage.text}</p>
          </div>

          {/* Details grid */}
          <div className="space-y-3 mb-6">

            {/* Quantity */}
            <div className="flex items-center gap-2 text-sm">
              <Package className="h-4 w-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                {listing.quantity} {listing.unit}
              </span>
            </div>

            {/* City — always shown */}
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <MapPin className="h-4 w-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              <span>{listing.city}</span>
            </div>

            {/* Address — logged-in NGOs only */}
            {showFullAddress ? (
              <div className="flex items-start gap-2 text-sm">
                <Navigation className="h-4 w-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700 dark:text-slate-300 leading-snug">
                  {listing.pickupAddress}
                </span>
              </div>
            ) : listing.pickupAddress ? (
              // Address exists but visitor is logged out or not an NGO
              <div className="flex items-start gap-2 text-sm">
                <Navigation className="h-4 w-4 text-slate-300 dark:text-slate-600 flex-shrink-0 mt-0.5" />
                <span className="text-slate-400 dark:text-slate-500 italic">
                  Exact pickup address is available to authenticated NGOs.
                </span>
              </div>
            ) : null}

            {/* Expiry */}
            {listing.expiryTime && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                <span className={`text-xs font-medium ${
                  isAvailable
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}>
                  {getExpiryLabel(listing.expiryTime)}
                </span>
              </div>
            )}

            {/* Pickup window */}
            {(listing.pickupWindowStart || listing.pickupWindowEnd) && (
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                <span className="text-xs">
                  Pickup: {formatPickupWindow(listing.pickupWindowStart, listing.pickupWindowEnd)}
                </span>
              </div>
            )}

            {/* Description */}
            {listing.description && (
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                {listing.description}
              </p>
            )}
          </div>

          {/* Tags */}
          {listing.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-6">
              {listing.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Map — logged-in NGOs only */}
          {showMap && (
            <div className="mb-6">
              <MapPreview
                address={listing.pickupAddress}
                city={listing.city}
                title={`Pickup location for ${listing.foodName}`}
                compact={false}
              />
            </div>
          )}

          {/* Posted date */}
          <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">
            Posted {formatDateTime(listing.createdAt)}
            {listing.updatedAt && ` · Updated ${formatDateTime(listing.updatedAt)}`}
          </p>

          <div className="border-t border-slate-100 dark:border-slate-700 pt-6">

            {/* ── CTA: logged-out visitor ── */}
            {!isLoggedIn && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 text-center">
                  Sign in as an NGO to claim this donation.
                </p>
                <div className="flex gap-3">
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={handleClaim}
                  >
                    Login
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={handleSignup}
                  >
                    Sign Up
                  </Button>
                </div>
              </div>
            )}

            {/* ── CTA: logged-in NGO + listing available ── */}
            {isLoggedIn && isNgo && isAvailable && (
              <div className="space-y-2">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleClaim}
                >
                  View & Claim in App
                </Button>
                <p className="text-xs text-center text-slate-400 dark:text-slate-500">
                  You'll be taken to Browse Listings where you can confirm the claim.
                </p>
              </div>
            )}

            {/* ── CTA: logged-in NGO + listing not available ── */}
            {isLoggedIn && isNgo && !isAvailable && (
              <p className="text-sm text-center text-slate-500 dark:text-slate-400">
                This listing is no longer available for claiming.
              </p>
            )}

            {/* ── CTA: restaurant or admin ── */}
            {isLoggedIn && !isNgo && (
              <p className="text-sm text-center text-slate-500 dark:text-slate-400">
                This is a read-only public view of the listing.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Back link */}
      <div className="mt-6 text-center">
        <Link
          to={ROUTES.HOME}
          className="text-sm text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
        >
          ← Back to FoodBridge
        </Link>
      </div>
    </div>
  );
};

export default PublicListing;