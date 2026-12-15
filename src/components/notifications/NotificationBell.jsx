import { donationMatches } from '../../utils/recommendations';
import { buildPublicListingPath } from '../../utils/constants';
import { Link } from 'react-router-dom';
import useClock from '../../hooks/useClock';
import { pickupReminders } from '../../utils/deadlines';
import { memo, useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { getRelativeTime } from '../../utils/dateHelpers';
import { NOTIFICATION_TYPES } from '../../services/notifications.service';

// Full class strings for notification type accent colors.
// Tailwind v4 requires complete class names — no dynamic interpolation like
// `bg-${color}-100` because the purger can't detect those at build time.
const TYPE_STYLES = {
  [NOTIFICATION_TYPES.PICKUP_CANCELLED]: {
    dot: 'bg-rose-500',
    bg: 'hover:bg-rose-50 dark:hover:bg-rose-900/20',
  },
  [NOTIFICATION_TYPES.LISTING_CLAIMED]: {
    dot: 'bg-amber-400',
    bg:  'hover:bg-amber-50 dark:hover:bg-amber-900/20',
  },
  [NOTIFICATION_TYPES.PICKUP_COMPLETE]: {
    dot: 'bg-blue-400',
    bg:  'hover:bg-emerald-50 dark:hover:bg-emerald-900/20',
  },
  [NOTIFICATION_TYPES.NEW_MESSAGE]: {
    dot: 'bg-violet-400',
    bg:  'hover:bg-violet-50 dark:hover:bg-violet-900/20',
  },
};

const DEFAULT_STYLE = {
  dot: 'bg-slate-400',
  bg:  'hover:bg-slate-50 dark:hover:bg-slate-700/50',
};

/**
 * NotificationBell — bell icon with unread count badge and dropdown.
 *
 * Props are all stable (from useCallback / primitive values) so React.memo
 * prevents re-renders when Navbar re-renders for unrelated reasons
 * (e.g. mobile menu toggle changes mobileMenuOpen state).
 */
const NotificationBell = memo(({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  loading, error, pickups, pickupError, pickupPath, preferences,
}) => {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const now = useClock(pickups);
  const reminders = pickupReminders(pickups, now);
  const { preferred, recent, toggle, ngo } = preferences;
  const matches = donationMatches(recent.data, preferred.map(tag => tag.value), now);
  const counts = [
    unreadCount && `${unreadCount} unread`,
    reminders.length && `${reminders.length} pickup alert${reminders.length === 1 ? '' : 's'}`,
    matches.length && `${matches.length} donation match${matches.length === 1 ? '' : 'es'}`,
  ].filter(Boolean);
  const visible = unreadOnly ? notifications.filter(item => !item.isRead) : notifications;
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const containerRef    = useRef(null);

  // REACT CONCEPT: useEffect cleanup — outside-click handler.
  // Same pattern as Modal.jsx's Escape key listener:
  // attach on mount, detach on unmount to prevent memory leaks.
  // We use 'mousedown' (not 'click') so the handler fires before React's
  // synthetic onClick, allowing the toggle button to close the dropdown
  // correctly on the same click that opened it.
  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const handleBellClick = () => setOpen((prev) => !prev);

  const handleNotificationClick = (notification) => {
    if (!notification.isRead) {
      onMarkRead(notification.id);
    }
  };

  return (
    // position: relative on the container so the dropdown can be
    // position: absolute relative to the bell, not the viewport
    <div className="relative" ref={containerRef} onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        trigger.current.focus();
      }
    }}>

      {/* Bell button */}
      <button
        ref={trigger}
        aria-expanded={open}
        onClick={handleBellClick}
        className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        aria-label={['Notifications', ...counts].join(', ')}
      >
        <Bell className="h-5 w-5" />
        {(reminders.length > 0 || matches.length > 0) && (
          <span aria-hidden="true" className={`absolute bottom-1 right-1 size-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${reminders.length ? 'bg-amber-500' : 'bg-emerald-500'}`} />
        )}

        {/* Unread count badge — only renders when there are unread notifications.
            Cap display at 9+ to avoid the badge growing too wide. */}
        {preferences.badges && unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold px-1 leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown — conditionally rendered, not hidden with CSS.
          We unmount it entirely when closed so the notification list
          doesn't accumulate stale scroll position between openings. */}
      {open && (
        <div role="region" aria-label="Notification centre" className="fixed inset-x-3 top-16 xl:absolute xl:inset-x-auto xl:right-0 xl:top-full xl:mt-2 xl:w-96 max-h-[calc(100dvh-5rem)] overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg z-50">

          {/* Dropdown header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllRead}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          <details className="px-4 py-2 text-sm text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-700">
            <summary className="cursor-pointer font-medium">Notification preferences</summary>
            <p className="mt-2 text-xs">Saved for this account in this browser.</p>
            {Object.entries({
              badges: 'Show unread badge',
              ...(pickupPath && { reminders: 'Pickup reminders' }),
              ...(ngo && { matches: 'Donation matches' }),
            }).map(([key, label]) => (
              <label key={key} className="flex min-h-11 items-center gap-2 cursor-pointer">
                <input className="size-4 accent-emerald-600" type="checkbox" checked={preferences[key]} onChange={() => toggle(key)} />
                {label}
              </label>
            ))}
            {ngo && <p className="mb-2 text-xs leading-5">
              {!preferences.hasCities ? 'Add a city to your profile.' : preferred.length
                ? 'Looking for ' + preferred.map(tag => tag.label).join(', ') + ' among the 20 newest listings in your saved cities.'
                : 'Choose food preferences under Browse Listings → Recommended to get matches.'}
            </p>}
            {preferences.saveFailed && <p role="alert">Could not save. Enable browser storage and retry.</p>}
          </details>
          {pickupError && <p role="alert" className="px-4 py-2 text-sm text-red-600">{pickupError}</p>}
          {reminders.length > 0 && (
            <section className="px-4 py-3 bg-amber-50 dark:bg-amber-950/40">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-200">Pickup alerts</h4>
              {reminders.map(item => (
                <Link key={item.id} to={pickupPath} onClick={() => setOpen(false)}
                  className="flex items-center justify-between gap-3 py-2 text-sm text-slate-900 dark:text-white hover:underline">
                  <span className="break-words min-w-0">{item.name}</span>
                  <span className={`shrink-0 font-semibold ${item.urgent ? 'text-red-700 dark:text-red-300' : 'text-amber-800 dark:text-amber-200'}`}>{item.label}</span>
                </Link>
              ))}
            </section>
          )}
          {recent.error && <p role="alert" className="px-4 py-2 text-sm text-red-600">{recent.error}</p>}
          {matches.length > 0 && (
            <section aria-label="Donation matches" className="bg-emerald-50 dark:bg-emerald-950 px-4 py-3 text-emerald-950 dark:text-emerald-100">
              <h4 className="text-xs font-semibold uppercase tracking-wide">Donation matches</h4>
              {matches.map(item => (
                <Link key={item.id} to={buildPublicListingPath(item.id)} onClick={() => setOpen(false)}
                  className="block py-2 text-sm break-words hover:underline">
                  <strong>{item.foodName}</strong> · {item.city}
                  <span className="block text-xs">{preferred.filter(tag => item.tags.includes(tag.value)).map(tag => tag.label).join(' · ')}</span>
                </Link>
              ))}
            </section>
          )}
          <div className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Recent activity
            <button aria-pressed={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}
              className="rounded-full px-3 py-1.5 aria-pressed:bg-emerald-700 aria-pressed:text-white bg-slate-100 dark:bg-slate-700">
              Unread only ({unreadCount})
            </button>
          </div>
          {/* Notification list */}
          <div className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {loading ? (
              // Skeleton rows while first snapshot loads
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-3 animate-pulse">
                    <div className="w-2 h-2 rounded-full bg-slate-200 dark:bg-slate-600 mt-1.5 flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-slate-200 dark:bg-slate-600 rounded w-full" />
                      <div className="h-3 bg-slate-200 dark:bg-slate-600 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <p role="alert" className="p-4 text-sm text-red-600 dark:text-red-400">{error}</p>
            ) : visible.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">{unreadOnly ? 'No unread notifications' : 'No notifications yet'}</p>
              </div>
            ) : (
              visible.map((notification) => {
                const style = TYPE_STYLES[notification.type] || DEFAULT_STYLE;
                return (
                  <button
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full text-left px-4 py-3 flex gap-3 transition-colors ${style.bg} ${
                      !notification.isRead ? 'bg-slate-50 dark:bg-slate-700/40' : 'bg-white dark:bg-slate-800'
                    }`}
                  >
                    {/* Colored dot — unread = colored, read = transparent */}
                    <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 transition-colors ${
                      notification.isRead ? 'bg-transparent' : style.dot
                    }`} />

                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${
                        notification.isRead
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-slate-800 dark:text-slate-100 font-medium'
                      }`}>
                        {notification.message}
                      </p>
                      {/* getRelativeTime is already in dateHelpers — shows "2 min ago", "3 hrs ago" etc. */}
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                        {notification.createdAt
                          ? getRelativeTime(notification.createdAt)
                          : 'Just now'}
                      </p>
                      {/* "Just now" fallback: serverTimestamp() is null on the client
                          until Firestore confirms the write. The optimistic local snapshot
                          has createdAt = null for a brief moment after createNotification. */}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer — only when there are notifications */}
          {notifications.length > 0 && (
            <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/30">
              <p className="text-xs text-slate-400 dark:text-slate-500 text-center">
                Showing {visible.length} of {notifications.length} recent notifications
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

NotificationBell.displayName = 'NotificationBell';

export default NotificationBell;
