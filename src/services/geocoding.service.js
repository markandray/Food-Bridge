// src/services/geocoding.service.js
//
// Geocodes a pickup address to { latitude, longitude } using the Google
// Geocoding API. The same VITE_GOOGLE_MAPS_API_KEY used for MapPreview
// (Maps Embed API) is reused here — Geocoding API must also be enabled
// on that key in Google Cloud Console.
//
// This module is the only place in the codebase that calls the Geocoding
// API — keeps network logic out of components and makes it easy to swap
// the provider later (e.g. OpenStreetMap Nominatim for production).
//
// ⚠️  VITE_ env vars are bundled into the client JS and visible to anyone
// who inspects the build. Restrict this key in Google Cloud Console:
//   - HTTP referrer restriction to your domains
//   - API restriction to Maps Embed API + Geocoding API only
//
// Privacy note: coordinates are stored on the listing document (restaurant's
// pickup address) — never on the NGO's profile or in Firestore from the
// NGO browse flow. NGO browser location stays client-side only.

const GEOCODING_BASE = 'https://maps.googleapis.com/maps/api/geocode/json';

// ---------------------------------------------------------------------------
// geocodeAddress
//
// Converts a street address + city string to lat/lng coordinates.
// Returns null (never throws) when:
//   - API key is missing
//   - Network request fails
//   - Google returns ZERO_RESULTS or any non-OK status
//   - Response shape is unexpected
//
// Callers must handle null gracefully — listing creation must still
// succeed even when geocoding fails.
//
// @param  {string}      address - Full street address e.g. "12, MG Road"
// @param  {string}      city    - City name e.g. "Bengaluru"
// @returns {Promise<{latitude: number, longitude: number} | null>}
// ---------------------------------------------------------------------------
export const geocodeAddress = async (address, city) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    console.warn('geocodeAddress: VITE_GOOGLE_MAPS_API_KEY is not set. Skipping geocoding.');
    return null;
  }

  if (!address?.trim() && !city?.trim()) {
    console.warn('geocodeAddress: no address or city provided. Skipping.');
    return null;
  }

  // Combine address and city for the most accurate result.
  // If only one is available, use whichever exists.
  const query = [address?.trim(), city?.trim()]
    .filter(Boolean)
    .join(', ');

  try {
    const url = `${GEOCODING_BASE}?address=${encodeURIComponent(query)}&key=${apiKey}`;
    const response = await fetch(url);

    if (!response.ok) {
      console.warn(`geocodeAddress: HTTP ${response.status} from Geocoding API.`);
      return null;
    }

    const data = await response.json();

    if (data.status !== 'OK') {
      // ZERO_RESULTS is common for partial addresses — not an error worth logging loudly
      if (data.status !== 'ZERO_RESULTS') {
        console.warn(`geocodeAddress: API returned status "${data.status}".`);
      }
      return null;
    }

    const result = data.results?.[0];
    if (!result) return null;

    const { lat, lng } = result.geometry.location;

    // Validate that we got actual numbers back
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      console.warn('geocodeAddress: unexpected coordinate shape in API response.');
      return null;
    }

    return { latitude: lat, longitude: lng };
  } catch (error) {
    // Network failure, JSON parse error, etc.
    console.warn('geocodeAddress: request failed.', error.message);
    return null;
  }
};