// src/pages/admin/AdminSetup.jsx
//
// Hidden admin promotion page — not linked anywhere in the UI.
// Navigate to /admin/setup directly to access it.
//
// Flow:
//   1. User must already be logged in (redirects to /login if not)
//   2. User enters the invite code from VITE_ADMIN_INVITE_CODE
//   3. On match → Firestore role updated to 'admin'
//   4. AuthContext profile refreshed → redirect to /admin
//
// ⚠️  SECURITY NOTE:
// VITE_ env vars are bundled into the client JS and visible to anyone
// who inspects the built assets. This is acceptable for demo/viva only.
// Production admin creation should use Firebase Admin SDK or Cloud Functions.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, Eye, EyeOff } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useToast from '../../hooks/useToast';
import { promoteToAdmin } from '../../services/admin.service';
import { ROUTES } from '../../utils/constants';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const AdminSetup = () => {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const { showSuccess, showError }                   = useToast();
  const navigate                                     = useNavigate();

  const [inviteCode, setInviteCode] = useState('');
  const [showCode, setShowCode]     = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [success, setSuccess]       = useState(false);

  // ── Not logged in ────────────────────────────────────────────────────────
  if (!currentUser) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-8 max-w-md w-full text-center">
          <ShieldCheck className="h-10 w-10 text-violet-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            Admin Setup
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            You must be logged in to access this page.
          </p>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate(ROUTES.LOGIN)}
          >
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  // ── Already an admin ─────────────────────────────────────────────────────
  if (userProfile?.role === 'admin') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-8 max-w-md w-full text-center">
          <ShieldCheck className="h-10 w-10 text-violet-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            Already an Admin
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            Your account already has admin access.
          </p>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate(ROUTES.ADMIN_DASHBOARD)}
          >
            Go to Admin Dashboard
          </Button>
        </div>
      </div>
    );
  }

  // ── Handle submit ────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      setError('Please enter the invite code.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await promoteToAdmin(currentUser.uid, inviteCode);

      // Refresh AuthContext so the new role takes effect immediately
      // without requiring a full logout/login cycle.
      await refreshProfile();

      setSuccess(true);
      showSuccess('Admin access granted! Redirecting to dashboard...');

      // Small delay so the user sees the success state before redirect
      setTimeout(() => navigate(ROUTES.ADMIN_DASHBOARD), 1500);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      showError(err.message || 'Failed to activate admin access.');
    } finally {
      setLoading(false);
    }
  };

  // ── Success state ────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-emerald-200 dark:border-emerald-800 shadow-sm p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            Admin Access Granted
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Redirecting to admin dashboard...
          </p>
        </div>
      </div>
    );
  }

  // ── Main form ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-8 max-w-md w-full">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="h-7 w-7 text-violet-600 dark:text-violet-400" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-1">
            Admin Setup
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Enter the invite code to activate admin access for your account.
          </p>
        </div>

        {/* Current account info */}
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 mb-6">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Logged in as
          </p>
          <p className="font-medium text-slate-800 dark:text-slate-200">
            {userProfile?.name || currentUser.displayName || 'User'}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {currentUser.email}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 capitalize">
            Current role: {userProfile?.role || 'unknown'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Invite code input */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Invite Code
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <KeyRound className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              </div>
              <input
                type={showCode ? 'text' : 'password'}
                value={inviteCode}
                onChange={(e) => {
                  setInviteCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter invite code"
                autoComplete="off"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm
                  bg-white dark:bg-slate-700
                  text-slate-800 dark:text-slate-100
                  placeholder-slate-400 dark:placeholder-slate-500
                  border-slate-200 dark:border-slate-600
                  focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500"
              />
              <button
                type="button"
                onClick={() => setShowCode((prev) => !prev)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                aria-label={showCode ? 'Hide code' : 'Show code'}
              >
                {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={loading}
            icon={ShieldCheck}
          >
            {loading ? 'Activating...' : 'Activate Admin Access'}
          </Button>
        </form>

        {/* Disclaimer */}
        <p className="text-xs text-slate-400 dark:text-slate-500 text-center mt-6 leading-relaxed">
          This page is for authorised personnel only.
          Unauthorised access attempts are logged.
        </p>
      </div>
    </div>
  );
};

export default AdminSetup;