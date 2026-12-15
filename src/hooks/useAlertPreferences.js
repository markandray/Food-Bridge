import { useState, useSyncExternalStore } from 'react';
import { FOOD_TAGS, ROLES } from '../utils/constants';
import { subscribeToListings } from '../services/listings.service';
import useSubscription from './useSubscription';

function subscribe(refresh) {
  window.addEventListener('storage', refresh);
  window.addEventListener('foodbridge:preferences', refresh);
  return () => {
    window.removeEventListener('storage', refresh);
    window.removeEventListener('foodbridge:preferences', refresh);
  };
}

function useStoredValue(key) {
  const raw = useSyncExternalStore(subscribe, () => {
    try { return key ? localStorage.getItem(key) : null; }
    catch { return null; }
  });
  try { return JSON.parse(raw); }
  catch { return null; }
}

function subscribeRecent(key, receive, fail) {
  const [, cities] = JSON.parse(key);
  return subscribeToListings({ cities, maxResults: 20 }, receive, fail);
}

export default function useAlertPreferences(uid, profile) {
  const key = uid && 'foodbridge:alerts:' + uid;
  const stored = useStoredValue(key);
  const tags = useStoredValue(uid && 'foodbridge:preferred-tags:' + uid);
  const preferred = FOOD_TAGS.filter(tag => Array.isArray(tags) && tags.includes(tag.value));
  const [failedKey, setFailedKey] = useState(null);
  const ngo = profile?.role === ROLES.NGO;
  const cities = profile?.cities?.length ? profile.cities : profile?.city ? [profile.city] : [];
  const settings = {
    reminders: stored?.reminders !== false,
    badges: stored?.badges !== false,
    matches: ngo && stored?.matches === true,
  };
  function toggle(name) {
    try {
      localStorage.setItem(key, JSON.stringify({ ...settings, [name]: !settings[name] }));
      setFailedKey(null);
      window.dispatchEvent(new Event('foodbridge:preferences'));
    } catch {
      setFailedKey(key);
    }
  }
  const enabled = uid && settings.matches && preferred.length && cities.length;
  const recent = useSubscription(enabled ? JSON.stringify([uid, cities]) : null,
    subscribeRecent, 'Donation matches unavailable.');
  return { ...settings, ngo, preferred, recent, toggle, hasCities: cities.length > 0,
    saveFailed: Boolean(key && failedKey === key) };
}
