// Content-based ranking. All inputs are local snapshots, and the clock is supplied by the caller.
const hour = 3600000;
const time = value => value?.toMillis?.() ?? (value == null ? NaN : new Date(value).getTime());
const tagsOf = item => Array.isArray(item.tags) ? item.tags : [];
const generic = new Set(['food', 'cooked', 'fresh', 'packed', 'and', 'for', 'with', 'the']);

function words(name) {
  return new Set((String(name ?? '').normalize('NFKC').toLowerCase()
    .replace(/\bnon[ -]?veg(?:etarian)?\b/g, 'nonveg')
    .replace(/\bvegetarian\b/g, 'veg').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
    .filter(word => word.length > 1 && !generic.has(word)));
}

function features(item) {
  return [...Array.from(words(item.foodName), word => 'food:' + word),
    ...new Set(tagsOf(item).map(tag => 'tag:' + tag))];
}

// Build a recency-weighted profile. Cosine similarity avoids rewarding long lists of tags.
function historyProfile(history, now) {
  const weights = new Map();
  for (const pickup of history) {
    if (pickup.status !== 'completed') continue;
    const completed = time(pickup.completedAt);
    if (!Number.isFinite(completed) || completed > now) continue;
    const weight = 2 ** (-(now - completed) / (30 * 24 * hour));
    for (const key of features(pickup)) weights.set(key, (weights.get(key) ?? 0) + weight);
  }
  const norm = Math.hypot(...weights.values());
  return item => {
    const keys = features(item);
    if (!norm || !keys.length) return 0;
    return keys.reduce((sum, key) => sum + (weights.get(key) ?? 0), 0) / (norm * Math.sqrt(keys.length));
  };
}

function bestRequest(item, needs, start) {
  const tokens = words(item.foodName);
  const tags = tagsOf(item).map(tag => tag === 'non-veg' ? 'nonveg' : tag);
  let best = null;
  for (const { need, terms, deadline } of needs) {
    if (terms.has('veg') && (tags.includes('nonveg') || tokens.has('nonveg'))) continue;
    if (item.city !== need.city || start > deadline || !terms.size ||
        ![...terms].every(term => tokens.has(term) || tags.includes(term))) continue;
    const ratio = item.unit === need.unit && Number(need.quantity) > 0
      ? Number(item.quantity) / Number(need.quantity) : 0;
    // Compare only like units. A partial offer still has value.
    const points = 60 + (ratio > 0 ? 20 * Math.min(ratio, 1 / ratio) : 0);
    if (!best || points > best.points) {
      const amount = ratio > 0 ? ` · ${item.quantity} of ${need.quantity} ${need.unit} requested` : '';
      best = { points, reason: `Similar to your request: ${need.foodName}${amount}` };
    }
  }
  return best;
}

export function recommendListings(listings, { now, requests = [], history = [], preferred = [] }) {
  const similarity = historyProfile(history, now);
  const needs = requests.map(need => ({
    need, deadline: time(need.neededBy), terms: words(need.foodName),
  })).filter(({ need, deadline }) => need.status === 'open' && deadline > now);

  const ranked = [];
  for (const item of listings) {
    const expires = time(item.expiryTime);
    const end = item.pickupWindowEnd == null ? expires : Math.min(expires, time(item.pickupWindowEnd));
    const start = item.pickupWindowStart == null ? now : Math.max(now, time(item.pickupWindowStart));
    if (item.status !== 'available' || !(end > start)) continue;

    const reasons = [];
    const match = bestRequest(item, needs, start);
    let score = match?.points ?? 0;
    if (match) reasons.push(match.reason);

    const overlap = preferred.filter(tag => tagsOf(item).includes(tag));
    if (overlap.length) {
      score += 18 * overlap.length / preferred.length;
      reasons.push('Preferred: ' + overlap.join(', '));
    }
    const affinity = similarity(item);
    if (affinity >= 0.3) {
      score += 12 * affinity;
      reasons.push('Similar to past pickups');
    }
    const km = item.distanceKm;
    if (Number.isFinite(km) && km >= 0) {
      score += 12 / (1 + km / 5);
      if (km <= 5) reasons.push('Within 5 km');
    }
    // Favor near-term collections without prioritizing windows about to close.
    const remaining = (end - now) / hour;
    if (remaining < 0.25) {
      score -= 10;
      reasons.unshift('Less than 15 min left');
    } else if (remaining <= 4) {
      score += 8 / (1 + remaining);
      reasons.push(end === expires ? 'Expires within 4 hours' : 'Pickup ends within 4 hours');
    }
    ranked.push({ score, item: { ...item, matchReasons: reasons } });
  }
  // Stable ties preserve the incoming order (newest first).
  return ranked.sort((a, b) => b.score - a.score).map(({ item }) => item);
}

// Keep alert eligibility consistent with the Recommended view, including pickup deadlines.
export function donationMatches(listings, preferred, now) {
  if (!preferred.length) return [];
  const candidates = listings.filter(item => preferred.some(tag => tagsOf(item).includes(tag)));
  return recommendListings(candidates, { preferred, now }).slice(0, 3);
}
