import Landing from './pages/Landing';
import ConnectionStatus from './components/layout/ConnectionStatus';
// src/App.jsx
import { lazy, Suspense, useEffect } from 'react';
import {
  createBrowserRouter,
  useMatches,
  RouterProvider,
  Outlet,
} from 'react-router-dom';
import { AuthProvider }          from './context/AuthContext';
import { ToastProvider }         from './context/ToastContext';
import ProtectedRoute, { CompleteProfileRoute } from './components/layout/ProtectedRoute';
import Navbar                    from './components/layout/Navbar';
import Footer                    from './components/layout/Footer';
import Spinner                   from './components/common/Spinner';
import ErrorBoundary             from './components/common/ErrorBoundary';
import useScrollRestoration      from './hooks/useScrollRestoration';
import { ROLES, ROUTES }         from './utils/constants';

const FoodRequests = lazy(() => import('./pages/FoodRequests'));
const About = lazy(() => import('./pages/About'));
const Impact = lazy(() => import('./pages/Impact'));
const PublicListing       = lazy(() => import('./pages/PublicListing'));
const Login               = lazy(() => import('./pages/Login'));
const Signup              = lazy(() => import('./pages/Signup'));
const NotFound            = lazy(() => import('./pages/NotFound'));
const CompleteProfile     = lazy(() => import('./pages/CompleteProfile'));
const Profile             = lazy(() => import('./pages/Profile')); // NEW — Feature C

const RestaurantDashboard = lazy(() => import('./pages/restaurant/Dashboard'));
const PostFood            = lazy(() => import('./pages/restaurant/PostFood'));
const ManageListings      = lazy(() => import('./pages/restaurant/ManageListings'));
const DonationHistory     = lazy(() => import('./pages/restaurant/DonationHistory'));
const Analytics           = lazy(() => import('./pages/restaurant/Analytics'));

const NgoDashboard        = lazy(() => import('./pages/ngo/Dashboard'));
const AdminDashboard      = lazy(() => import('./pages/admin/AdminDashboard'));

const BrowseListings      = lazy(() => import('./pages/ngo/BrowseListings'));
const ClaimedPickups      = lazy(() => import('./pages/ngo/ClaimedPickups'));
const PickupHistory       = lazy(() => import('./pages/ngo/PickupHistory'));

const RouteEffects = () => {
  useScrollRestoration();
  const title = useMatches().at(-1)?.handle?.title;
  useEffect(() => {
    document.title = title ? `${title} | FoodBridge` : 'FoodBridge';
  }, [title]);
  return null;
};

const PageLoadingFallback = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="flex flex-col items-center gap-3">
      <Spinner size="lg" />
      <p className="text-slate-500 text-sm">Loading page...</p>
    </div>
  </div>
);

const AppLayout = () => (
  <div className="min-h-screen flex flex-col bg-slate-50">
    <RouteEffects />
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:text-black focus:p-4">Skip to content</a>
    <Navbar />
    <ConnectionStatus />
    <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-16">
      <Suspense fallback={<PageLoadingFallback />}>
        <Outlet />
      </Suspense>
    </main>
    <Footer />
  </div>
);

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <ErrorBoundary routeFailure />,
    children: [
      { path: ROUTES.ABOUT, handle: { title: 'About FoodBridge' }, element: <About /> },
      { path: ROUTES.IMPACT, handle: { title: 'Community impact' }, element: <Impact /> },
      { path: ROUTES.HOME, handle: { title: 'Share surplus food' },   element: <Landing /> },
      { path: ROUTES.LOGIN, handle: { title: 'Log in' },  element: <Login />   },
      { path: ROUTES.SIGNUP, handle: { title: 'Sign up' }, element: <Signup />  },

      {
        path: ROUTES.COMPLETE_PROFILE, handle: { title: 'Complete your profile' },
        element: (
          <CompleteProfileRoute>
            <CompleteProfile />
          </CompleteProfileRoute>
        ),
      },

      {
        path: ROUTES.PROFILE, handle: { title: 'Organization profile' },
        element: <ProtectedRoute><Profile /></ProtectedRoute>,
      },

      // Any visitor (logged in or not) can view a single listing.
      // Guests can fetch one address-free publicListings document.
      // ROUTES.PUBLIC_LISTING = '/listing/:listingId'
      {
        path: ROUTES.PUBLIC_LISTING, handle: { title: 'Donation details' },
        element: <PublicListing />,
      },

      {
        path: ROUTES.FOOD_REQUESTS, handle: { title: 'Food requests' },
        element: <ProtectedRoute><FoodRequests /></ProtectedRoute>,
      },

      // Restaurant routes
      {
        path: ROUTES.RESTAURANT_DASHBOARD, handle: { title: 'Restaurant dashboard' },
        element: (
          <ProtectedRoute requiredRole={ROLES.RESTAURANT}>
            <RestaurantDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.RESTAURANT_POST_FOOD, handle: { title: 'Post food' },
        element: (
          <ProtectedRoute requiredRole={ROLES.RESTAURANT}>
            <PostFood />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.RESTAURANT_MANAGE_LISTINGS, handle: { title: 'Manage listings' },
        element: (
          <ProtectedRoute requiredRole={ROLES.RESTAURANT}>
            <ManageListings />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.RESTAURANT_DONATION_HISTORY, handle: { title: 'Donation history' },
        element: (
          <ProtectedRoute requiredRole={ROLES.RESTAURANT}>
            <DonationHistory />
          </ProtectedRoute>
        ),
      },

      {
        path: ROUTES.RESTAURANT_ANALYTICS, handle: { title: 'Donation analytics' },
        element: (
          <ProtectedRoute requiredRole={ROLES.RESTAURANT}>
            <Analytics />
          </ProtectedRoute>
        ),
      },

      // NGO routes
      {
        path: ROUTES.NGO_DASHBOARD, handle: { title: 'NGO dashboard' },
        element: (
          <ProtectedRoute requiredRole={ROLES.NGO}>
            <NgoDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.NGO_BROWSE_LISTINGS, handle: { title: 'Browse donations' },
        element: (
          <ProtectedRoute requiredRole={ROLES.NGO}>
            <BrowseListings />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.NGO_CLAIMED_PICKUPS, handle: { title: 'My pickups' },
        element: (
          <ProtectedRoute requiredRole={ROLES.NGO}>
            <ClaimedPickups />
          </ProtectedRoute>
        ),
      },
      {
        path: ROUTES.NGO_PICKUP_HISTORY, handle: { title: 'Pickup history' },
        element: (
          <ProtectedRoute requiredRole={ROLES.NGO}>
            <PickupHistory />
          </ProtectedRoute>
        ),
      },

      // Admin routes
      {
        path: ROUTES.ADMIN_DASHBOARD, handle: { title: 'Admin dashboard' },
        element: (
          <ProtectedRoute requiredRole={ROLES.ADMIN}>
            <AdminDashboard />
          </ProtectedRoute>
        ),
      },

      { path: ROUTES.NOT_FOUND, handle: { title: 'Page not found' }, element: <NotFound /> },
    ],
  },
]);

const App = () => (
  <AuthProvider>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </AuthProvider>
);

export default App;
