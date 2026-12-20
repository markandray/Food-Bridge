import DashboardHeader from '../../components/dashboard/DashboardHeader';
import MonthlyImpact from '../../components/dashboard/MonthlyImpact';
import { summarizeImpact } from '../../utils/communityImpact';
import useSubscription from '../../hooks/useSubscription';
import { subscribeVerification } from '../../services/admin.service';
import { formatDateTime } from '../../utils/dateHelpers';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Package, CheckCircle, Leaf, Clock, Archive } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useListings from '../../hooks/useListings';
import usePickups from '../../hooks/usePickups';
import StatsCard from '../../components/dashboard/StatsCard';
import ImpactCounter from '../../components/dashboard/ImpactCounter';
import ActivityFeed from '../../components/dashboard/ActivityFeed';
import Sidebar from '../../components/layout/Sidebar';
import { ROUTES, ROLES } from '../../utils/constants';

const NgoDashboard = () => {
  const { userProfile } = useAuth();
  const verification = useSubscription(userProfile?.uid, subscribeVerification, 'Could not load verification status.');
  const decision = verification.data[0];

  const { listings: availableListings, loading: listingsLoading } = useListings(
    { city: userProfile?.city }, 'browse'
  );
  const { pickups, activePickups, completedPickups, loading: pickupsLoading } = usePickups(
    userProfile?.uid, ROLES.NGO
  );

  const impact = useMemo(() => summarizeImpact(completedPickups), [completedPickups]);

  const activityItems = useMemo(() => {
    return pickups
      .slice(0, 10)
      .map((p) => ({ ...p, type: 'pickup' }))
      .sort((a, b) => (b.claimedAt?.toDate?.() || 0) - (a.claimedAt?.toDate?.() || 0))
      .slice(0, 8);
  }, [pickups]);

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  };

  return (
    <div className="flex min-h-screen dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">

        <DashboardHeader
          area="NGO dashboard"
          title={`${getGreeting()}, ${userProfile?.name?.split(' ')[0] || 'there'}`}
          description={listingsLoading ? 'Checking local availability…' : `${availableListings.length} available in ${userProfile?.city}. Browse donations or manage pickups.`}
        >
          <Link
            to={ROUTES.NGO_BROWSE_LISTINGS}
            className="bg-orange-300 text-emerald-950 hover:bg-orange-200"
          >
            <Search className="h-4 w-4" />
            Browse Listings
            {availableListings.length > 0 && (
              <span className="bg-white text-emerald-700 text-xs font-bold px-1.5 py-0.5 rounded-full">
                {availableListings.length}
              </span>
            )}
          </Link>
          <Link
            to={ROUTES.NGO_CLAIMED_PICKUPS}
            className="border border-white/50 hover:bg-white/10"
          >
            <Package className="h-4 w-4" />
            My Pickups
            {activePickups.length > 0 && (
              <span className="bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-bold px-1.5 py-0.5 rounded-full">
                {activePickups.length}
              </span>
            )}
          </Link>
        </DashboardHeader>

        {verification.error && <p role="alert">{verification.error}</p>}
        {decision && (
          <section aria-label="Organization verification" className="mb-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <p role="status" className="font-semibold">
              {decision.verified ? 'Verified NGO' : decision.reason ? 'Verification removed' : 'Verification pending'}
            </p>
            {decision.reason && <p className="mt-1">{decision.reason} · {formatDateTime(decision.at)}</p>}
            <p className="mt-1 text-xs">{decision.verified ? 'Your verified badge appears on your organization profile.'
              : 'You can continue to browse donations and coordinate pickups without a badge.'}</p>
          </section>
        )}

        {/* Active pickup alert */}
        {activePickups.length > 0 && (
          <div className="mb-8 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-5">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <div>
                <p className="font-semibold text-amber-800 dark:text-amber-300">
                  You have {activePickups.length} active pickup{activePickups.length > 1 ? 's' : ''}
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-400 mt-0.5">
                  Don't forget to collect! Check the pickup window times.
                </p>
                <Link to={ROUTES.NGO_CLAIMED_PICKUPS} className="inline-flex items-center gap-1 text-sm font-semibold text-amber-800 dark:text-amber-300 hover:text-amber-900 mt-2">
                  View my pickups →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatsCard title="Available Now"      value={availableListings.length}    icon={Search}      color="emerald" loading={listingsLoading} subtitle={`In ${userProfile?.city}`} />
          <StatsCard title="Active Pickups"     value={activePickups.length}        icon={Clock}       color="amber"   loading={pickupsLoading} subtitle="Claimed by you" />
          <StatsCard title="Completed Pickups"  value={impact.total.pickups} icon={CheckCircle} color="blue"    loading={pickupsLoading} subtitle="All time" />
          <StatsCard title="Total Claims" value={pickups.length} icon={Package} color="purple" loading={pickupsLoading} subtitle="All time" />
        </div>

        {/* Impact */}
        <div className="mb-8">
          <h2 className="mb-3 text-lg font-bold tracking-tight text-slate-900 dark:text-white">Your impact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <ImpactCounter value={impact.total.kg} suffix=" kg" label="Weight collected" icon={Leaf} loading={pickupsLoading} />
            <ImpactCounter value={impact.total.packets} label="Packets Collected" color="orange" icon={Package}      loading={pickupsLoading} />
            <ImpactCounter value={impact.total.boxes}   label="Boxes Collected"   color="purple" icon={Archive}      loading={pickupsLoading} />
          </div>
        </div>

        {!pickupsLoading && impact.total.pickups > 0 && <MonthlyImpact months={impact.months} scope="ngo" />}

        {/* Feed + city snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <ActivityFeed items={activityItems} loading={pickupsLoading} role={ROLES.NGO} title="Your Pickup Activity" />
          </div>

          {/* City snapshot */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">{userProfile?.city}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Food available right now</p>

            {listingsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-slate-100 dark:bg-slate-700 rounded-xl motion-safe:animate-pulse" />
                ))}
              </div>
            ) : availableListings.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-6">
                No food available right now in {userProfile?.city}.
              </p>
            ) : (
              <div className="space-y-2">
                {availableListings.slice(0, 4).map((listing) => (
                  <div key={listing.id} className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{listing.foodName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{listing.restaurantName}</p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 ml-2 flex-shrink-0">
                      {listing.quantity} {listing.unit}
                    </span>
                  </div>
                ))}
                {availableListings.length > 4 && (
                  <Link to={ROUTES.NGO_BROWSE_LISTINGS} className="block text-center text-sm text-emerald-600 dark:text-emerald-400 font-medium hover:text-emerald-700 dark:hover:text-emerald-300 pt-2">
                    +{availableListings.length - 4} more available →
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NgoDashboard;