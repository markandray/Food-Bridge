// src/components/maps/MapPreview.jsx
//
// Reusable map preview for pickup addresses.
//
// Props:
//   address  (string)  - required. If missing/empty, component renders nothing.
//   city     (string)  - optional, appended to the map query for accuracy.
//   title    (string)  - optional, used as the iframe's accessible title.
//   compact  (boolean) - optional, shrinks the preview height for tighter
//                         layouts (e.g. inside a listing card vs a full page).
//
// Behavior:
//   - If VITE_GOOGLE_MAPS_API_KEY is set, renders a Google Maps Embed iframe.
//   - If the key is missing, falls back to a text card showing the address —
//     never crashes, never shows a broken iframe.
//   - Always shows an "Open in Google Maps" link below the preview.

import { MapPin, ExternalLink } from 'lucide-react';

const MapPreview = ({ address, city, title, compact = false }) => {
  // No address — render nothing. Caller doesn't need to check this themselves.
  if (!address?.trim()) return null;

  const fullQuery   = `${address}, ${city || ''}`.trim();
  const encodedQuery = encodeURIComponent(fullQuery);

  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
  const apiKey   = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const heightClass = compact ? 'h-32' : 'h-48';

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">

      {apiKey ? (
        // ── Embed mode — Google Maps Embed API ──────────────────────────
        <iframe
          title={title || `Map preview for ${address}`}
          src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodedQuery}`}
          className={`w-full ${heightClass} border-0`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        // ── Fallback mode — no API key configured ───────────────────────
        <div className={`w-full ${heightClass} flex flex-col items-center justify-center gap-2 bg-slate-50 dark:bg-slate-700/50 text-center px-4`}>
          <MapPin className="h-6 w-6 text-slate-400 dark:text-slate-500" />
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
            {address}{city ? `, ${city}` : ''}
          </p>
        </div>
      )}

      {/* Always shown — works with or without an embed */}
      <a
        href={mapsLink}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 transition-colors"
      >
        Open in Google Maps
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
};

export default MapPreview;