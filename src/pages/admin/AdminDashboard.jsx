// src/pages/admin/AdminDashboard.jsx
//
// Admin verification panel — only accessible to users with role === 'admin'.
// Fetches all NGOs on mount, derives stats client-side, supports
// search + filter, and allows verify/unverify actions.

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ShieldCheck, ShieldOff, Search, Users,
  CheckCircle, Clock, TrendingUp, RefreshCw,
} from 'lucide-react';
import { requestError } from '../../utils/requestError';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import Sidebar from '../../components/layout/Sidebar';
import StatsCard from '../../components/dashboard/StatsCard';
import VerifiedBadge from '../../components/common/VerifiedBadge';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import {
  getAllNGOs,
  verifyNGO,
  unverifyNGO,
  getVerificationStats,
} from '../../services/admin.service';
import { formatDateTime } from '../../utils/dateHelpers';

// ---------------------------------------------------------------------------
// Filter tabs
// ---------------------------------------------------------------------------
const TABS = [
  { key: 'all',      label: 'All NGOs'   },
  { key: 'pending',  label: 'Pending'    },
  { key: 'verified', label: 'Verified'   },
];

const cn = (...classes) => classes.filter(Boolean).join(' ');

const AdminDashboard = () => {
  const { currentUser }        = useAuth();
  const { showSuccess, showError } = useToast();

  const [ngos, setNgos]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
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
  const handleVerify = useCallback(async (ngo) => {
    setActionLoading(ngo.id);
    try {
      await verifyNGO(ngo.id, currentUser.uid);
      // Update local state — no re-fetch needed
      setNgos((prev) =>
        prev.map((n) =>
          n.id === ngo.id
            ? { ...n, isVerified: true, verifiedBy: currentUser.uid }
            : n
        )
      );
      showSuccess(`${ngo.name} has been verified.`);
    } catch (err) {
      showError(requestError(err, 'Failed to verify NGO.'));
    } finally {
      setActionLoading(null);
    }
  }, [currentUser, showSuccess, showError]);

  const handleUnverify = useCallback(async (ngo) => {
    setActionLoading(ngo.id);
    try {
      await unverifyNGO(ngo.id);
      setNgos((prev) =>
        prev.map((n) =>
          n.id === ngo.id
            ? { ...n, isVerified: false, verifiedAt: null, verifiedBy: null }
            : n
        )
      );
      showSuccess(`${ngo.name} has been unverified.`);
    } catch (err) {
      showError(requestError(err, 'Failed to unverify NGO.'));
    } finally {
      setActionLoading(null);
    }
  }, [showSuccess, showError]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
              <ShieldCheck className="h-6 w-6 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                NGO Verification
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                Review and verify NGO partner accounts
              </p>
            </div>
          </div>
          <button
            onClick={fetchNGOs}
            disabled={loading}
            className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatsCard
            title="Total NGOs"
            value={stats.total}
            icon={Users}
            color="slate"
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
            title="Pending"
            value={stats.pending}
            icon={Clock}
            color="amber"
            loading={loading}
            subtitle="Awaiting review"
          />
          <StatsCard
            title="Verification Rate"
            value={`${stats.verificationRate}%`}
            icon={TrendingUp}
            color="violet"
            loading={loading}
            subtitle="Of all NGOs"
          />
        </div>

        {/* Search + tabs */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">

          {/* Search bar */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700">
            <Input
              name="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email or city..."
              icon={Search}
              inputClassName="text-sm"
            />
          </div>

          {/* Tab bar */}
          <div className="flex border-b border-slate-100 dark:border-slate-700">
            {TABS.map(({ key, label }) => {
              const count =
                key === 'all'      ? stats.total    :
                key === 'pending'  ? stats.pending  :
                stats.verified;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={cn(
                    'flex items-center gap-2 px-6 py-3.5 text-sm font-medium transition-colors border-b-2 -mb-px',
                    activeTab === key
                      ? 'text-violet-700 dark:text-violet-400 border-violet-600 dark:border-violet-500 bg-violet-50/50 dark:bg-violet-900/20'
                      : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-700 dark:hover:text-slate-200'
                  )}
                >
                  {label}
                  <span className={cn(
                    'text-xs font-bold px-2 py-0.5 rounded-full',
                    activeTab === key
                      ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-400'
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
            <div className="flex justify-center py-20"><Spinner size="lg" /></div>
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
                activeTab === 'pending'  ? 'No pending NGOs'  :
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
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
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
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {filteredNgos.map((ngo) => {
                    const isThisLoading = actionLoading === ngo.id;
                    return (
                      <tr
                        key={ngo.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                      >
                        {/* NGO name */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                                {ngo.name?.charAt(0).toUpperCase() || '?'}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {ngo.name}
                              </p>
                              {ngo.isVerified && (
                                <VerifiedBadge isVerified size="sm" />
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="px-6 py-4">
                          <p className="text-slate-600 dark:text-slate-400 truncate max-w-[180px]">
                            {ngo.email}
                          </p>
                          {ngo.phone && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                              {ngo.phone}
                            </p>
                          )}
                        </td>

                        {/* City */}
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                          {ngo.city}
                        </td>

                        {/* Joined */}
                        <td className="px-6 py-4 text-slate-500 dark:text-slate-400 text-xs">
                          {ngo.createdAt ? formatDateTime(ngo.createdAt) : '—'}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4">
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
                              Pending
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4">
                          {ngo.isVerified ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={ShieldOff}
                              loading={isThisLoading}
                              onClick={() => handleUnverify(ngo)}
                            >
                              Unverify
                            </Button>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              icon={ShieldCheck}
                              loading={isThisLoading}
                              onClick={() => handleVerify(ngo)}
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
      </main>
    </div>
  );
};

export default AdminDashboard;
