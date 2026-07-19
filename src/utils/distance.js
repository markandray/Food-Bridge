// src/utils/distance.js
//
// Pure utility functions for distance calculation and formatting.
// No API calls, no Firestore, no React — trivially testable.
//
// Privacy note: these functions operate on numbers only.
// NGO browser coordinates never leave the client — they are passed
// directly to these functions and never written to Firestore.

// ---------------------------------------------------------------------------
// calculateDistanceKm
//
// Haversine formula — calculates the great-circle distance between two
// points on Earth's surface given their latitude/longitude in decimal degrees.
//
// The Haversine formula accounts for Earth's curvature and gives accurate
// results for short distances (< ~500 km) which covers all FoodBridge use
// cases (city-level food donation pickup).
//
// Returns null when any coordinate is missing, non-numeric, or out of range.
// Callers must handle null — never render a distance from a null result.
//
// @param  {number} lat1 - NGO latitude
// @param  {number} lon1 - NGO longitude
// @param  {number} lat2 - Listing latitude
// @param  {number} lon2 - Listing longitude
// @returns {number | null} Distance in kilometres, or null if invalid input
// ---------------------------------------------------------------------------
export const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  // Validate all four inputs are finite numbers within valid ranges
  if (
    typeof lat1 !== 'number' || typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' || typeof lon2 !== 'number' ||
    !isFinite(lat1) || !isFinite(lon1) ||
    !isFinite(lat2) || !isFinite(lon2) ||
    lat1 < -90  || lat1 > 90  ||
    lat2 < -90  || lat2 > 90  ||
    lon1 < -180 || lon1 > 180 ||
    lon2 < -180 || lon2 > 180
  ) {
    return null;
  }

  const EARTH_RADIUS_KM = 6371;

  // Convert degrees to radians
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
};

// ---------------------------------------------------------------------------
// formatDistance
//
// Formats a distance in kilometres into a human-readable string.
//
// Rules:
//   < 1 km    → show metres, rounded to nearest 50 m for readability
//               e.g. 0.23 km → "230 m away"
//   1–10 km   → one decimal place
//               e.g. 2.4 km → "2.4 km away"
//   > 10 km   → whole kilometres
//               e.g. 18.7 km → "19 km away"
//
// Returns null for null/undefined/non-numeric input — caller decides
// whether to show "Distance unavailable" or nothing.
//
// @param  {number | null} distanceKm
// @returns {string | null}
// ---------------------------------------------------------------------------
export const formatDistance = (distanceKm) => {
  if (distanceKm === null || distanceKm === undefined || !isFinite(distanceKm)) {
    return null;
  }

  if (distanceKm < 0) return null;

  if (distanceKm < 1) {
    // Convert to metres, round to nearest 10 m
    const metres = Math.round(distanceKm * 1000 / 10) * 10;
    return `${metres} m away`;
  }

  if (distanceKm < 10) {
    return `${distanceKm.toFixed(1)} km away`;
  }

  return `${Math.round(distanceKm)} km away`;
};