import useSubscription from './useSubscription';
import { useCallback } from 'react';
import {
  subscribeToNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/notifications.service';

/**
 * Wraps the notifications Firestore listener with the same pattern used by
 * useListings and usePickups: onSnapshot with cleanup, derived values via
 * plain computation (no useMemo needed — these are simple array operations),
 * and stable useCallback handlers.
 *
 * Returns:
 *   notifications  — full array of notification objects (max 10)
 *   unreadCount    — derived from notifications, recomputed on every update
 *   markRead       — marks one notification as read by ID
 *   markAllRead    — marks all unread notifications as read
 *   loading        — true until first snapshot arrives
 */
const useNotifications = (userId) => {
  const { data: notifications, loading, error } = useSubscription(
    userId, subscribeToNotifications, 'Could not load notifications.'
  );

  // Derived — recomputed synchronously on every render where notifications changes.
  // No useMemo needed: filtering a 10-item array is effectively free.
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // useCallback: these are passed as props to NotificationBell (React.memo'd).
  // Stable references prevent unnecessary re-renders of the bell on every Navbar render.
  const markRead = useCallback(async (notificationId) => {
    try {
      await markNotificationRead(notificationId);
      // No local state update needed — onSnapshot fires automatically
      // and updates `notifications` with the new isRead value.
    } catch (error) {
      console.error('markRead error:', error);
    }
  }, []);

  const markAllRead = useCallback(async () => {
    if (!userId) return;
    try {
      await markAllNotificationsRead(userId);
      // Again — no local state update, onSnapshot handles it.
    } catch (error) {
      console.error('markAllRead error:', error);
    }
  }, [userId]);

  return {
    notifications,
    error,
    unreadCount,
    markRead,
    markAllRead,
    loading,
  };
};

export default useNotifications;
