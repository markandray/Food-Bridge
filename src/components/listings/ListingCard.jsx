import useClock from '../../hooks/useClock';
import { deadline } from '../../utils/deadlines';
import { lazy, memo, Suspense, useContext } from 'react';
import { AuthContext } from '../../context/contexts';
import {
  MapPin,
  Clock,
  Package,
  Calendar,
  CheckCircle,
  Trash2,
  Tag,
  User,
  Pencil,
  Navigation,
  RotateCcw,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';

import Badge from '../common/Badge';
import Button from '../common/Button';
import MapPreview from '../maps/MapPreview';

import {
  LISTING_STATUS,
  STATUS_COLORS,
  ROLES,
  buildPublicListingPath,
} from '../../utils/constants';

import { formatDateTime, formatPickupWindow, getExpiryLabel } from '../../utils/dateHelpers';
import { calculateDistanceKm, formatDistance } from '../../utils/distance';
import useToast from '../../hooks/useToast';

const ReportButton = lazy(() => import('../moderation/ReportButton'));

const ListingCard = memo(({
  listing, role, onClaim, onComplete, onDelete, onEdit, onRepost, onChat, loading,
  ngoLocation,
}) => {
  const suspended = useContext(AuthContext)?.suspended;
  const isThisLoading = loading === listing.id;
  const { showSuccess, showError } = useToast();

  // Feature N: distance badge — only shown for NGO role when both the NGO's
  // browser location and the listing's stored coordinates are available.
  // Returns null silently when either is missing — no badge rendered.
  const distanceLabel = (() => {
    if (role !== ROLES.NGO) return null;
    if (!ngoLocation || !listing.location) return null;

    const km = calculateDistanceKm(
      ngoLocation.latitude,
      ngoLocation.longitude,
      listing.location.latitude,
      listing.location.longitude,
    );

    return formatDistance(km);
  })();

  const now = useClock();
  const expiry = deadline(listing.expiryTime, now);
  const windowEnd = deadline(listing.pickupWindowEnd, now);
  const status = listing.status === LISTING_STATUS.AVAILABLE && expiry?.closed
    ? LISTING_STATUS.EXPIRED : listing.status;
  const statusColor = STATUS_COLORS[status] || 'slate';
  const isAvailable = status === LISTING_STATUS.AVAILABLE;
  const isClaimed = listing.status === LISTING_STATUS.CLAIMED;
  const isCompleted = listing.status === LISTING_STATUS.COMPLETED;
  const isExpired = status === LISTING_STATUS.EXPIRED;

  const handleShare = async (event) => {
    event.stopPropagation();
    event.preventDefault();

    const url = `${window.location.origin}${buildPublicListingPath(listing.id)}`;

    const title = `${listing.foodName} — available in ${listing.city}`;

    const text = `Check out this food donation on FoodBridge: ${listing.foodName} (${listing.quantity} ${listing.unit}) in ${listing.city}.`;

    // Use the native share menu when supported.
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url,
        });

        return;
      } catch (error) {
        // The user closed the share menu without sharing.
        if (error.name === 'AbortError') {
          return;
        }

        // For other errors, continue to the clipboard fallback.
      }
    }

    // Clipboard fallback for browsers without Web Share API support.
    try {
      await navigator.clipboard.writeText(url);
      showSuccess('Link copied to clipboard.');
    } catch {
      showError('Could not copy link. Please copy the URL manually.');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow flex flex-col overflow-hidden">
      {/* Photo or placeholder */}
      <div className="h-40 bg-gradient-to-br from-emerald-50 to-orange-50 dark:from-emerald-900/20 dark:to-orange-900/20 relative flex-shrink-0">
        {listing.photoURL ? (
          <img
            src={listing.photoURL}
            loading="lazy"
            decoding="async"
            alt={listing.foodName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-5xl">🍱</span>
          </div>
        )}

        <div className="absolute top-3 right-3">
          <Badge color={statusColor} dot>
            {status}
          </Badge>
        </div>
      </div>

      {/* Card body */}
      <div className="p-5 flex flex-col flex-1">
        <div className="mb-3">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-base leading-tight mb-1">
            {listing.foodName}
          </h3>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
              <Package className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />

              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                {listing.quantity} {listing.unit}
              </span>
            </div>

            {/* Feature N: distance badge — hidden when location unavailable */}
            {distanceLabel && (
              <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                <Navigation className="h-3 w-3" />
                {distanceLabel}
              </span>
            )}
          </div>

          {role === ROLES.NGO && listing.matchReasons?.length > 0 && (
            <ul aria-label="Why this listing" className="mt-3 space-y-1 border-l-2 border-emerald-400 pl-3 text-xs font-medium leading-5 text-emerald-800 dark:text-emerald-300">
              {listing.matchReasons.map(reason => <li key={reason} className="break-words">{reason}</li>)}
            </ul>
          )}

          {/* Feature L: tags — only rendered when present.
              Old listings without a tags field show nothing here. */}
          {Array.isArray(listing.tags) && listing.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {listing.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2 mb-4 flex-1">
          {role === ROLES.NGO && (
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <User className="h-3.5 w-3.5 flex-shrink-0" />

              <a href={`/profile/${listing.restaurantId}`} className="truncate underline underline-offset-2">
                {listing.restaurantName}
              </a>
            </div>
          )}

          {role === ROLES.RESTAURANT
            && isClaimed
            && listing.claimedByName && (
              <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-1.5">
                <User className="h-3.5 w-3.5 flex-shrink-0" />

                <a href={`/profile/${listing.claimedBy}`} className="truncate text-xs font-medium underline">
                  Claimed by {listing.claimedByName}
                </a>
              </div>
          )}

          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-slate-400 dark:text-slate-500" />

            <span>{listing.city}</span>
          </div>

          {role === ROLES.NGO && listing.pickupAddress && (
            <>
              <div className="flex items-start gap-2 text-sm">
                <Navigation className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500 dark:text-emerald-400 mt-0.5" />

                <span className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  {listing.pickupAddress}
                </span>
              </div>

              {/* Feature K: compact map preview — only for NGOs, only when an
                  address exists. MapPreview itself returns null if address
                  is empty, so this is safe even if pickupAddress is "". */}
              <MapPreview
                address={listing.pickupAddress}
                city={listing.city}
                title={`Map for ${listing.foodName}`}
                compact
              />
            </>
          )}

          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-3.5 w-3.5 flex-shrink-0 text-slate-400 dark:text-slate-500" />

            <span
              className={`text-xs font-medium ${
                expiry?.urgent
                  ? 'text-red-700 dark:text-red-300 font-semibold'
                  : expiry?.soon ? 'text-orange-700 dark:text-orange-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {getExpiryLabel(listing.expiryTime, now)}
            </span>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5 flex-shrink-0 text-slate-400 dark:text-slate-500" />

            <span className="text-xs">
              Pickup:{' '}
              {formatPickupWindow(
                listing.pickupWindowStart,
                listing.pickupWindowEnd,
              )}
            </span>
          </div>

          {listing.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
              {listing.description}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 mb-4">
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Posted {formatDateTime(listing.createdAt)}
          </p>

          {/* Share button — available on all cards regardless of role or status */}
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors px-2 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
            title="Share this listing"
            aria-label={`Share ${listing.foodName}`}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Share
          </button>
        </div>

        {role === ROLES.NGO && !suspended && listing.restaurantId && (
          <Suspense fallback={null}>
            <ReportButton kind="listing" target={listing.id} subject={listing.restaurantId} name={listing.foodName} />
          </Suspense>
        )}
        {/* Actions */}
        <div className="flex gap-2 mt-auto">
          {role === ROLES.NGO && isAvailable && onClaim && (
            <Button
              variant="primary"
              size="sm"
              fullWidth
              loading={isThisLoading}
              disabled={suspended || windowEnd?.closed}
              onClick={() => onClaim(listing)}
              icon={Tag}
            >
              {windowEnd?.closed ? 'Pickup window closed' : 'Claim Pickup'}
            </Button>
          )}

          {role === ROLES.NGO && isClaimed && (
            <div className="flex items-center gap-2 w-full justify-center py-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
              <CheckCircle className="h-4 w-4" />
              Claimed by you
            </div>
          )}

          {role === ROLES.RESTAURANT && isClaimed && onComplete && (
            <div className="flex flex-col gap-2 w-full">
              <Button
                variant="primary"
                size="sm"
                fullWidth
                loading={isThisLoading}
                onClick={() => onComplete(listing.id)}
                icon={CheckCircle}
              >
                Show pickup code
              </Button>

              {onChat && (
                <Button
                  variant="ghost"
                  size="sm"
                  fullWidth
                  onClick={() => onChat(listing)}
                  icon={MessageCircle}
                >
                  Coordinate Pickup
                </Button>
              )}
            </div>
          )}

          {role === ROLES.RESTAURANT && isAvailable && (
            <div className="flex gap-2 w-full">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(listing)}
                  className="p-2 text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 rounded-lg transition-colors flex-shrink-0"
                  title="Edit listing"
                  aria-label="Edit listing"
                >
                  <Pencil size={16} />
                </button>
              )}

              {onDelete && (
                <Button
                  variant="danger"
                  size="sm"
                  fullWidth
                  loading={isThisLoading}
                  onClick={() => onDelete(listing.id)}
                  icon={Trash2}
                >
                  Delete
                </Button>
              )}
            </div>
          )}

          {role === ROLES.RESTAURANT && isClaimed && onEdit && (
            <button
              type="button"
              disabled
              className="p-2 text-slate-300 dark:text-slate-600 cursor-not-allowed rounded-lg flex-shrink-0"
              title="Cannot edit — this listing has already been claimed by an NGO"
              aria-label="Edit not available"
            >
              <Pencil size={16} />
            </button>
          )}

          {/* Feature I: Post Again — completed and expired listings only.
              Ghost variant keeps it visually secondary to other actions.
              Only renders when ManageListings passes onRepost — other consumers
              (BrowseListings) don't pass it so the button stays hidden there. */}
          {role === ROLES.RESTAURANT
            && (isCompleted || isExpired)
            && onRepost && (
              <Button
                variant="ghost"
                size="sm"
                fullWidth
                onClick={() => onRepost(listing)}
                icon={RotateCcw}
              >
                Post Again
              </Button>
          )}

          {isCompleted && !onRepost && (
            <div className="flex items-center gap-2 w-full justify-center py-1.5 text-sm font-medium text-blue-600 dark:text-blue-400">
              <CheckCircle className="h-4 w-4" />
              Completed
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

ListingCard.displayName = 'ListingCard';

export default ListingCard;
