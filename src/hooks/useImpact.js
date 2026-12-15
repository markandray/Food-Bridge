import { getImpactStats } from '../services/impact.service';
import { KG_TO_MEALS_RATIO } from '../utils/constants';
import useResource from './useResource';

async function loadStats(userId) {
  const data = await getImpactStats(userId);
  return {
    ...data,
    mealsServed: Math.max(data.mealsServed, Math.floor(data.totalDonationsKg * KG_TO_MEALS_RATIO)),
    completionRate: data.totalListings > 0
      ? Math.round((data.completedCount / data.totalListings) * 100)
      : 0,
  };
}

export default function useImpact(userId) {
  const { data: stats, ...state } = useResource(userId, loadStats, 'Failed to load impact stats.');
  return { stats, ...state };
}
