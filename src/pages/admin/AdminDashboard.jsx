import DashboardHeader from '../../components/dashboard/DashboardHeader';
import ModerationQueue from '../../components/moderation/ModerationQueue';
// src/pages/admin/AdminDashboard.jsx
//
// Admin verification panel — only accessible to users with role === 'admin'.
// Fetches all NGOs on mount, derives stats client-side, supports
// search + filter, and allows verify/unverify actions.

import { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck, ShieldOff, Search, Users,
  CheckCircle, Clock, TrendingUp, RefreshCw,
} from 'lucide-react';
import { requestError } from '../../utils/requestError';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import Sidebar from '../../components/layout/Sidebar';
import StatsCard from '../../components/dashboard/StatsCard';
import VerificationReview from '../../components/common/VerificationReview';
import VerifiedBadge from '../../components/common/VerifiedBadge';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import {
  getAllNGOs,
  getVerificationStats,
} from '../../services/admin.service';
import { formatDateTime } from '../../utils/dateHelpers';

// ---------------------------------------------------------------------------
// Filter tabs
// ---------------------------------------------------------------------------
const TABS = [
  { key: 'all',      label: 'All NGOs'   },
  { key: 'pending',  label: 'Unverified'    },
  { key: 'verified', label: 'Verified'   },
];

const cn = (...classes) => classes.filter(Boolean).join(' ');

const AdminDashboard = () => {
  const { currentUser }        = useAuth();
  const { showSuccess } = useToast();

  const [moderating, setModerating] = useState(false);
  const [ngos, setNgos]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [review, setReview] = useState(null);
  const [searchTerm, setSearchTerm]       = useState('');
  const [activeTab, setActiveTab]         = useState('all');

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const [revision, setRevision] = useState(0);
  const fetchNGOs = () => {
    setLoading(true);
    setError(null);
    setRevision(value => value + 1);
  };

  useEffect(() => {
    let active = true;
    getAllNGOs().then(data => {
      if (active) setNgos(data);
    }).catch(cause => {
      if (active) setError(requestError(cause, 'Failed to load NGOs. Please try again.'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  // ── Stats ─────────────────────────────────────────────────────────────────
  const stats = useMemo(() => getVerificationStats(ngos), [ngos]);

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filteredNgos = useMemo(() => {
    let result = [...ngos];

    // Tab filter
    if (activeTab === 'pending')  result = result.filter((n) => !n.isVerified);
    if (activeTab === 'verified') result = result.filter((n) =>  n.isVerified);

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter((n) =>
        n.name?.toLowerCase().includes(term)  ||
        n.email?.toLowerCase().includes(term) ||
        n.city?.toLowerCase().includes(term)
      );
    }

    return result;
  }, [ngos, activeTab, searchTerm]);

  // ── Actions ───────────────────────────────────────────────────────────────
  function onSaved(updated) {
    setNgos(items => items.map(item => item.id === updated.id ? updated : item));
    setReview(null);
    showSuccess(updated.isVerified ? `${updated.name} has been verified.` : `Removed verification for ${updated.name}.`);
  }

  if (moderating) return (
    <div className="flex min-h-screen dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="mb-6 flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Moderation</h1>
          <Button variant="secondary" onClick={() => setModerating(false)}>NGO verification</Button>
        </div>
        <ModerationQueue adminId={currentUser.uid} />
      </div>
    </div>
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen dark:bg-slate-950">
      <Sidebar />
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">

        <DashboardHeader area="Administration" title="NGO Verification" description="Review partner accounts and investigate reports.">
          <Button variant="secondary" onClick={() => setModerating(true)}>Review reports</Button>
          <Button variant="ghost" className="text-white! hover:bg-white/10!" onClick={fetchNGOs} disabled={loading}>
            <RefreshCw className={cn('h-4 w-4', loading && 'motion-safe:animate-spin')} /> Refresh
          </Button>
        </DashboardHeader>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatsCard
            title="Total NGOs"
            value={stats.total}
            icon={Users}
            color="blue"
            loading={loading}
            subtitle="Registered"
          />
          <StatsCard
            title="Verified"
            value={stats.verified}
            icon={CheckCircle}
            color="emerald"
            loading={loading}
            subtitle="Approved NGOs"
          />
          <StatsCard
            title="Unverified"
            value={stats.pending}
            icon={Clock}
            color="amber"
            loading={loading}
            subtitle="Pending or badge removed"
          />
          <StatsCard
            title="Verification Rate"
            value={`${stats.verificationRate}%`}
            icon={TrendingUp}
            color="purple"
            loading={loading}
            subtitle="Of all NGOs"
          />
        </div>

        {/* Search + tabs */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">

          {/* Search bar */}
          <div className="px-3 py-4 border-b border-slate-100 dark:border-slate-700">
            <Input
              name="search" aria-label="Search NGOs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email or city..."
              icon={Search}
              inputClassName="text-sm"
            />
          </div>

          {/* Tab bar */}
          <div className="flex flex-wrap border-b border-slate-100 dark:border-slate-700">
            {TABS.map(({ key, label }) => {
              const count =
                key === 'all'      ? stats.total    :
                key === 'pending'  ? stats.pending  :
                stats.verified;
              return (
                <button
                  key={key}
                  aria-pressed={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={cn(
                    'flex items-center gap-1 px-2 sm:px-5 py-3.5 text-sm font-medium transition-colors border-b-2 -mb-px',
                    activeTab === key
                      ? 'text-emerald-700 dark:text-emerald-400 border-emerald-600 dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/20'
                      : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-700 dark:hover:text-slate-200'
                  )}
                >
                  {label}
                  <span className={cn(
                    'text-xs font-bold px-2 py-0.5 rounded-full',
                    activeTab === key
                      ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                  )}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Table */}
          {loading ? (
            <div role="status" className="space-y-4 p-5 motion-safe:animate-pulse">
              <span className="sr-only">Loading NGO accounts</span>
              {[1, 2, 3].map(row => <div key={row} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-700" />)}
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <p className="text-red-600 dark:text-red-400 font-medium">{error}</p>
              <button
                onClick={fetchNGOs}
                className="mt-3 text-sm text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
              >
                Try again
              </button>
            </div>
          ) : filteredNgos.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title={
                activeTab === 'pending'  ? 'No unverified NGOs'  :
                activeTab === 'verified' ? 'No verified NGOs' :
                'No NGOs found'
              }
              description={
                searchTerm
                  ? 'Try a different search term.'
                  : activeTab === 'pending'
                    ? 'All NGOs have been verified.'
                    : 'No NGOs have registered yet.'
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm max-xl:block">
                <thead className="max-xl:sr-only bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    {['NGO', 'Contact', 'City', 'Joined', 'Status', 'Actions'].map((col) => (
                      <th
                        key={col}
                        className="text-left px-6 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="max-xl:block divide-y divide-slate-100 dark:divide-slate-700">
                  {filteredNgos.map((ngo) => {
                    return (
                      <tr
                        key={ngo.id}
                        className="max-xl:grid max-xl:grid-cols-2 max-xl:gap-3 max-xl:p-4 max-xl:[&>td]:p-0 max-xl:[&>td]:min-w-0 max-xl:[&>td]:wrap-anywhere hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                      >
                        {/* NGO name */}
                        <td className="max-xl:col-span-2 px-3 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                                {ngo.name?.charAt(0).toUpperCase() || '?'}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-slate-800 dark:text-slate-200 wrap-anywhere">
                                {ngo.name}
                              </p>
                              {ngo.isVerified && (
                                <VerifiedBadge isVerified size="sm" />
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="max-xl:col-span-2 px-3 py-4">
                          <span aria-hidden="true" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 xl:hidden">Contact</span>
                          <p className="text-slate-600 dark:text-slate-400 wrap-anywhere xl:max-w-[180px]">
                            {ngo.email}
                          </p>
                          {ngo.phone && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                              {ngo.phone}
                            </p>
                          )}
                        </td>

                        {/* City */}
                        <td className="px-3 py-4 text-slate-600 dark:text-slate-400">
                          <span aria-hidden="true" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 xl:hidden">City</span>
                          {ngo.city}
                        </td>

                        {/* Joined */}
                        <td className="px-3 py-4 text-slate-500 dark:text-slate-400 text-xs">
                          <span aria-hidden="true" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 xl:hidden">Joined</span>
                          {ngo.createdAt ? formatDateTime(ngo.createdAt) : '—'}
                        </td>

                        {/* Status */}
                        <td className="px-3 py-4">
                          <span aria-hidden="true" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 xl:hidden">Status</span>
                          {ngo.isVerified ? (
                            <div>
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                <CheckCircle className="h-3.5 w-3.5" />
                                Verified
                              </span>
                              {ngo.verifiedAt && (
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                  {formatDateTime(ngo.verifiedAt)}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                              <Clock className="h-3.5 w-3.5" />
                              {ngo.reviewId ? 'Badge removed' : 'Pending'}
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-3 py-4">
                          {ngo.isVerified ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={ShieldOff}
                              onClick={() => setReview(ngo)}
                            >
                              Unverify
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              icon={ShieldCheck}
                              onClick={() => setReview(ngo)}
                            >
                              Verify
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {review && <VerificationReview ngo={review} adminId={currentUser.uid}
          onClose={() => setReview(null)} onSaved={onSaved} />}
      </div>
    </div>
  );
};

export default AdminDashboard;
