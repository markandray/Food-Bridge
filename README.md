# 🌉 FoodBridge

> A real-time, two-sided platform that connects restaurants with surplus food to NGOs who distribute it to people in need.

FoodBridge is a production-grade full-stack React web application that tackles food waste at the last mile — where restaurants discard edible cooked food daily while NGOs nearby have no visibility into what's available. The platform creates a live, city-scoped bridge between both parties with role-based accounts, real-time listings, full pickup lifecycle management, and a growing suite of coordination, analytics, and impact features.

---

## 🎯 The Problem We're Solving

India wastes approximately **68.8 million tonnes** of food every year — while **189 million people** face hunger. The paradox is sharpest at restaurants: a kitchen prepares food that goes unsold, has no practical donation channel, and ends up in landfill within hours. Meanwhile, NGOs in the same city are making calls, sending messages, and guessing at what might be available.

FoodBridge eliminates that coordination gap with a live, mobile-friendly platform that takes a food donation from kitchen to community in a few taps.

---

## ✨ Features

### 🍽 For Restaurants
- Sign up with a role-specific account and city selection
- Post surplus food listings with food name, quantity, unit type, expiry time, pickup window, and full street address
- Tag listings with food categories (Veg, Non-Veg, Jain, Dairy-Free, Cooked, Packed, Bakery, Fruits, Rice, Snacks)
- Coordinates are automatically geocoded from the pickup address and stored for NGO distance sorting
- See in real time when an NGO claims a listing — the NGO's name appears on the card
- Mark a claimed listing as "Completed" once food is collected
- Manage all listings with live status filters (Available / Claimed / Completed / Expired)
- **Post Again** — repost a completed or expired listing with food details pre-filled; set fresh times before re-submitting
- **Edit listings** — update any available listing; coordinates refresh automatically on save
- Dashboard with animated impact counters, live status breakdown, and activity feed
- Full donation history table with per-unit breakdown (kg, packets, boxes) and CSV export
- **Donation Certificate PDF** — download a professional CSR-style PDF certificate for any selected month, including impact summary, top categories, and NGO partners
- **Food Waste Analytics Dashboard** — bar, line, and pie charts for food saved per week, peak donation times, most donated food types, NGO partner breakdown, veg/non-veg distribution, top tags, tag-wise quantity, and NGO tag preferences
- **Real-time pickup chat** — coordinate each pickup directly with the claiming NGO via a per-pickup message thread
- **Shareable listing links** — copy a public URL for any listing and share via WhatsApp, email, or social media

### 🤝 For NGOs
- Sign up with city selection — browse is automatically scoped to that city; multi-city NGOs can toggle between cities
- Browse all available listings in real time with search, city, unit, and category tag filters
- **Nearby listings** — click "Use my location" to see the distance to each listing and sort by nearest first; filter by radius (5 / 10 / 25 / 50 km)
- **Verified NGO badge** — verified accounts display a purple shield badge throughout the platform
- Claim a listing in one click — confirmation modal before committing
- View active claimed pickups with a **live countdown timer** ticking to the pickup window close
- See the full pickup address and an embedded map preview after claiming
- Mark a pickup as "Collected" directly from the Claimed Pickups page
- Cancel a claim if needed — listing immediately returns to the available pool
- **Real-time pickup chat** — coordinate pickup logistics directly with the restaurant
- Tabbed pickup history: Completed and Cancelled with aggregate stats, CSV export, and restaurant ratings per tab

### 🛡 For Admins
- Hidden setup route (`/admin/setup`) with invite-code-gated role promotion — no public admin signup
- **NGO Verification Panel** — view all registered NGOs, search by name/email/city, filter by pending/verified status
- One-click Verify / Unverify actions — stores `verifiedAt` timestamp and admin UID
- Stats cards: Total NGOs, Verified, Pending, Verification Rate
- Admin sidebar with dedicated navigation; restaurant and NGO menus remain unchanged

### 🌐 Public
- **Shareable listing page** (`/listing/:listingId`) — accessible without login
- Shows food name, restaurant, quantity, tags, expiry, pickup window, city, and status
- Exact pickup address and map hidden from logged-out visitors; shown to authenticated NGOs
- "Sign in as an NGO to claim" CTA for logged-out visitors with login/signup buttons
- Verified NGO badge visible on public NGO profile pages

### 🔄 Platform-Level
- **Role-based routing** — restaurant, NGO, and admin roles enforced at React Router (`ProtectedRoute`) and Firestore security rules level
- **Real-time data** — all listing and pickup states update live via Firestore `onSnapshot` listeners without page refresh
- **Toast notifications** — every create, claim, complete, cancel, delete, and error action shows a self-dismissing, colour-coded toast
- **Skeleton loaders** — listing grids and stat cards show shimmer placeholders while data loads, eliminating layout shift
- **Scroll restoration** — navigating between routes always starts at the top of the page
- **Global error boundary** — uncaught runtime errors show a friendly recovery screen instead of a blank page
- **Code splitting** — every page is lazy-loaded; only the JS for the current page is downloaded on first visit
- **Fully responsive** — single column on mobile, two columns on tablet, three-column grid on desktop
- **Dark mode** — full `dark:` variant coverage across all components, charts, modals, and notification bells

---

## 🛠 Tech Stack

| Layer | Technology | Version | Notes |
|---|---|---|---|
| UI Framework | React | 19.x | Component model, hooks, concurrent features |
| Build Tool | Vite | 8.x | Instant HMR, native ESM, fast production builds |
| Routing | React Router DOM | 7.x | `createBrowserRouter`, nested routes, `useSearchParams` |
| Styling | Tailwind CSS | 4.x | Utility-first, purged in production, zero runtime CSS-in-JS |
| Database | Firebase Firestore | 12.x | Real-time `onSnapshot`, serverless, no separate backend |
| Auth | Firebase Auth | 12.x | Email/password + Google sign-in, session persistence, UID-keyed profiles |
| File Storage | Firebase Storage | 12.x | Listing photo uploads with `uploadBytesResumable` progress |
| Icons | Lucide React | 1.x | Tree-shakeable, consistent 24px stroke-width icon set |
| Charts | Recharts | 3.x | Bar, line, and pie charts for the analytics dashboard |
| PDF | jsPDF | 2.x | Client-side certificate generation — no server required |
| Maps | Google Maps Embed API | — | Pickup address map preview (Feature K) |
| Geocoding | Google Geocoding API | — | Address → coordinates for distance sorting (Feature N) |
| Linting | ESLint + react-hooks plugin | 9.x | Flat config, enforces hooks rules, catches stale closures |

---

## ⚛️ React Concepts — Complete Map

This project was built as a teaching vehicle. Every major React concept appears at least once and is documented with comments at the point of use in the source code.

### Core Concepts

| Concept | Where It Appears |
|---|---|
| `useState` | Every form (`Login`, `Signup`, `ListingForm`), modal open/close, tab toggle in `PickupHistory`, filter state in `ManageListings` and `BrowseListings`, countdown string in `CountdownTimer`, geolocation state in `BrowseListings` |
| `useEffect` | Firestore `onSnapshot` listeners with cleanup in `useListings` and `usePickups`; redirect-on-auth in `Login` and `Signup`; body scroll lock in `Modal`; countdown interval in `ClaimedPickups`; scroll restoration in `useScrollRestoration`; auto-dismiss timer in `Toast`; dynamic page title in `PublicListing` |
| `useEffect` cleanup | `return () => unsubscribe()` in every Firestore hook; `return () => clearInterval()` in countdown; `return () => clearTimeout()` in toast; `return () => document.removeEventListener()` in `Modal` keyboard handler; `return () => { document.title = 'FoodBridge' }` in `PublicListing` |
| Props & composition | `ListingCard` receives `listing`, `role`, `onClaim`, `onComplete`, `onDelete`, `ngoLocation`; `StatsCard` receives `title`, `value`, `icon`, `color`; `Badge` receives `color`, `dot`, `children`; `ChatWindow` receives `pickupId`, `sender`, `pickupLabel` |
| Conditional rendering | Role-based action buttons in `ListingCard`; loading/error/empty three-state pattern in `ListingGrid`, `DonationHistory`, `PickupHistory`; `ProtectedRoute` three-case redirect logic; address/map visibility by auth status in `PublicListing` |
| Lists and keys | `ListingGrid` maps `listings` with `listing.id` as key; `ActivityFeed` maps activity items; history tables map `completedPickups` and `cancelledPickups` using Firestore document IDs as keys; chat messages mapped by `message.id` |

### Intermediate Concepts

| Concept | Where It Appears |
|---|---|
| Lifting state up | Filter state (`searchTerm`, `city`, `unit`, `status`, `sort`, `radius`, `selectedTags`) lives in `BrowseListings` and `ManageListings`, passed down to `ListingFilters` as props. `ListingFilters` never owns its own state. |
| Controlled components | Every `<input>`, `<select>`, and `<textarea>` across `Login`, `Signup`, `ListingForm`, and `ListingFilters` uses `value={state}` + `onChange={handler}` — no uncontrolled inputs anywhere |
| React Router v6 | `createBrowserRouter` in `App.jsx`; `<Outlet />` in `AppLayout`; `useNavigate` for post-login redirect; `useLocation` to read `state.from` for redirect-after-login; `useParams` in `PublicListing` and `Profile`; route state for Post Again template and Browse Listings highlight |
| Context API | `AuthContext` provides `currentUser`, `userProfile`, `role`, `loading`, `refreshProfile` to the entire tree; `ToastContext` provides `showSuccess`, `showError`, `showWarning`, `dismissToast` |
| Custom hooks | `useAuth` wraps `useContext(AuthContext)` with a null safety guard; `useToast` wraps `useContext(ToastContext)`; `useChat` manages a Firestore subcollection listener per pickup; all other hooks encapsulate data-fetching and service logic away from pages |

### Advanced Concepts

| Concept | Where It Appears | Why This Tool |
|---|---|---|
| `useReducer` | `useListings.js` — `listingsReducer` handles `SET_LOADING`, `SET_LISTINGS`, `SET_ERROR`, `RESET` as atomic state transitions | Prevents impossible states like `{ loading: true, error: 'some error' }` simultaneously |
| `useMemo` | `filteredListings` in `useListings`; `resultLabel` in `BrowseListings`; `derivedStats` and `activityItems` in both Dashboards; `summaryStats` in `DonationHistory` and `PickupHistory`; all six tag analytics aggregations in `useAnalytics`; `listingsWithDistance`, `radiusFilteredListings`, `sortedListings` in `BrowseListings`; `certPickups` and `yearOptions` in `DonationHistory` | Avoids re-running expensive array reduce/filter/sort operations on every render |
| `useCallback` | All action handlers passed to `React.memo`-wrapped children: `handleFilterChange`, `handleDelete`, `handleComplete`, `handleClaimClick`, `handleCancelClick`, `handleCompleteClick`, `handleChatClick`, `handleShare`, `handleUseLocation`, `handleClearLocation` | Without `useCallback`, `React.memo` on children is useless — a new function reference on every render forces a re-render regardless |
| `useRef` | `emailRef` / `nameRef` for auto-focus on mount in `Login` and `Signup`; `topRef` in `PostFood` for scroll-to-top after submit; `prevPathnameRef` in `useScrollRestoration` to detect actual route changes; `bottomRef` in `ChatWindow` for auto-scroll to latest message | Holds a mutable value that persists across renders without triggering re-renders |
| `React.lazy + Suspense` | Every page component in `App.jsx` wrapped in `lazy(() => import(...))` with a `<Suspense fallback={<PageLoadingFallback />}>` in `AppLayout` | Each page is a separate JS chunk — only downloaded when the user first visits that route |
| `React.memo` | `ListingCard`, `StatsCard`, `ListingGrid`, `ImpactCounter`, `NotificationBell`, `ChatMessage` | Prevents re-rendering all cards in the grid when parent state changes for unrelated reasons (e.g., modal open/close) |
| `forwardRef` | `Input.jsx` — wraps the component so parent components can attach a `ref` that reaches the underlying `<input>` DOM node | Required for `emailRef.current.focus()` to work from `Login` and `Signup` |
| Class component | `ErrorBoundary.jsx` — uses `getDerivedStateFromError` and `componentDidCatch` | The only React pattern with no hook equivalent; justified exactly once in the entire codebase |

---

## 📁 Project Structure

```
foodbridge/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── chat/
│   │   │   ├── ChatInput.jsx        # Controlled textarea, Enter-to-send, Send button
│   │   │   ├── ChatMessage.jsx      # Message bubble: mine (right/emerald), theirs (left/slate), system (centered)
│   │   │   └── ChatWindow.jsx       # Full chat UI: useChat hook, auto-scroll, empty state
│   │   ├── common/
│   │   │   ├── Badge.jsx            # Coloured status pill — colors: emerald, amber, blue, red, slate, orange, violet
│   │   │   ├── Button.jsx           # Variants: primary, secondary, danger, ghost, orange
│   │   │   ├── EmptyState.jsx       # Icon + title + description for empty list states
│   │   │   ├── ErrorBoundary.jsx    # Class component — catches uncaught render errors
│   │   │   ├── Input.jsx            # Controlled input with forwardRef, error, icon, hint
│   │   │   ├── Modal.jsx            # Accessible dialog: backdrop, Escape key, scroll lock, size prop
│   │   │   ├── SkeletonCard.jsx     # ListingCardSkeleton, StatsCardSkeleton, ListingGridSkeleton
│   │   │   ├── Spinner.jsx          # Animated loading indicator, multiple sizes and colours
│   │   │   ├── StarRating.jsx       # Interactive and read-only star rating component
│   │   │   ├── Toast.jsx            # Self-dismissing notification + ToastContainer
│   │   │   └── VerifiedBadge.jsx    # Violet shield badge for verified NGOs — renders null when not verified
│   │   ├── dashboard/
│   │   │   ├── ActivityFeed.jsx     # Merged listing+pickup activity list with relative timestamps
│   │   │   ├── ImpactCounter.jsx    # Animated count-up number (React.memo + requestAnimationFrame)
│   │   │   ├── NotificationBell.jsx # Bell icon, unread count badge, dropdown with mark-read actions
│   │   │   └── StatsCard.jsx        # Stat tile with icon, value, optional subtitle (React.memo)
│   │   ├── layout/
│   │   │   ├── Footer.jsx           # Site-wide footer
│   │   │   ├── Navbar.jsx           # Sticky nav with role badge, notification bell, mobile hamburger
│   │   │   ├── ProtectedRoute.jsx   # Three-role guard: unauthed → /login, wrong role → own dashboard
│   │   │   └── Sidebar.jsx          # Desktop sidebar with role-specific nav links (restaurant / NGO / admin)
│   │   ├── listings/
│   │   │   ├── ListingCard.jsx      # Food card with role-conditional actions, distance badge, share button (React.memo)
│   │   │   ├── ListingFilters.jsx   # Search + city + unit + status + tags + sort + radius filter bar
│   │   │   ├── ListingForm.jsx      # Controlled form: food details, category tags, time & location, geocoding on submit
│   │   │   └── ListingGrid.jsx      # Responsive 1/2/3-col grid with skeleton loading (React.memo)
│   │   └── maps/
│   │       └── MapPreview.jsx       # Google Maps Embed iframe with text fallback when API key absent
│   ├── context/
│   │   ├── AuthContext.jsx          # Firebase auth listener, profile fetch, loading gate, refreshProfile
│   │   └── ToastContext.jsx         # Toast list state, showSuccess / showError / showWarning
│   ├── hooks/
│   │   ├── useAnalytics.js          # Memoized aggregations: weekly food, food types, peak times, NGO breakdown, tag analytics
│   │   ├── useAuth.js               # Consumes AuthContext with null safety guard
│   │   ├── useChat.js               # Firestore subcollection listener per pickup, send message, loading/error state
│   │   ├── useDebounce.js           # Generic debounce — delays a value update by N milliseconds
│   │   ├── useImpact.js             # Fetches impact doc, derives completionRate and mealsServed
│   │   ├── useListings.js           # useReducer state machine + onSnapshot + useMemo filter pipeline
│   │   ├── usePickups.js            # onSnapshot listener, derived slices (active/completed/cancelled)
│   │   ├── useRatings.js            # Submit rating, check if already rated, fetch ratings for user
│   │   ├── useScrollRestoration.js  # Scrolls to top on pathname change using useRef + useEffect
│   │   └── useToast.js              # Consumes ToastContext with null safety guard
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── AdminDashboard.jsx   # NGO verification panel: search, tabs, verify/unverify actions, stats
│   │   │   └── AdminSetup.jsx       # Hidden invite-code-gated route for promoting a user to admin
│   │   ├── Landing.jsx              # Public marketing page with role toggle + problem stats
│   │   ├── Login.jsx                # Controlled form, direct Firestore role fetch, immediate navigate
│   │   ├── NotFound.jsx             # 404 page
│   │   ├── Profile.jsx              # Public profile page with impact stats, ratings, verified badge
│   │   ├── PublicListing.jsx        # Public read-only listing page — no auth required; address hidden from logged-out visitors
│   │   ├── Signup.jsx               # Role card selection, ?role= URL param support, direct navigate
│   │   ├── ngo/
│   │   │   ├── BrowseListings.jsx   # Real-time grid: debounced search, tag/city/unit/sort/radius filters, geolocation, claim flow
│   │   │   ├── ClaimedPickups.jsx   # Active pickup cards: countdown timers, map preview, chat, collect/cancel
│   │   │   ├── Dashboard.jsx        # Stats, city snapshot, impact counters, activity feed
│   │   │   └── PickupHistory.jsx    # Tabbed completed/cancelled history with aggregate stats and CSV export
│   │   └── restaurant/
│   │       ├── Analytics.jsx        # Charts dashboard: food saved, peak times, food types, NGO breakdown, tag analytics
│   │       ├── Dashboard.jsx        # Derived stats, impact counters, live status, activity feed
│   │       ├── DonationHistory.jsx  # Completed donations table, CSV export, NGO ratings, certificate download
│   │       ├── ManageListings.jsx   # All listings with status filter, edit, delete, complete, post again, chat
│   │       └── PostFood.jsx         # Listing creation form with Post Again template support
│   ├── services/
│   │   ├── admin.service.js         # getAllNGOs, verifyNGO, unverifyNGO, getVerificationStats, promoteToAdmin
│   │   ├── analytics.service.js     # Pure aggregation functions — no Firestore calls; receive completedPickups[]
│   │   ├── auth.service.js          # signupUser (atomic cleanup), loginUser, logoutUser, Google sign-in, getFriendlyAuthError
│   │   ├── chat.service.js          # subscribeToMessages, sendMessage (with notification), createSystemMessage
│   │   ├── firebase.js              # initializeApp singleton — exports auth, db, storage
│   │   ├── geocoding.service.js     # geocodeAddress(address, city) → { latitude, longitude } | null
│   │   ├── impact.service.js        # getImpactStats, initImpactDoc, incrementListingCount, recordCompletedDonation
│   │   ├── listings.service.js      # subscribeToListings, createListing, updateListing, claimListing, completeListing, deleteListing, getPublicListing
│   │   ├── notifications.service.js # createNotification, subscribeToNotifications, markNotificationRead, markAllRead, upsertMessageNotification
│   │   ├── pickups.service.js       # createPickup, subscribeToPickups, cancelPickup, completePickup, completePickupByNgo
│   │   └── ratings.service.js       # submitRating, hasRatedPickup, getRatingsForUser
│   ├── utils/
│   │   ├── constants.js             # COLLECTIONS, ROLES, LISTING_STATUS, PICKUP_STATUS, FOOD_UNITS, FOOD_TAGS, CITIES, ROUTES, buildPublicListingPath, STATUS_COLORS, KG_TO_MEALS_RATIO
│   │   ├── csvExport.js             # exportToCSV — Blob + URL.createObjectURL, no library
│   │   ├── dateHelpers.js           # toDate, formatDateTime, getExpiryLabel, formatPickupWindow, getRelativeTime, toDatetimeLocalString
│   │   ├── distance.js              # calculateDistanceKm (Haversine), formatDistance
│   │   ├── pdf/
│   │   │   └── donationCertificate.js  # generateDonationCertificate — jsPDF layout, stat boxes, tag pills, NGO list
│   │   └── validators.js            # validateSignupForm, validateLoginForm, validateListingForm, isFormValid
│   ├── App.jsx                      # Router config, lazy imports, AppLayout shell, ScrollRestorer
│   ├── index.css                    # Tailwind v4 @import, Inter font, custom keyframes
│   └── main.jsx                     # React root, StrictMode, top-level ErrorBoundary
├── .env                             # Firebase secrets — NEVER commit (in .gitignore)
├── .env.example                     # Template with all required variable names, no values
├── .gitignore
├── eslint.config.js                 # ESLint v9 flat config + react-hooks + react-refresh
├── index.html                       # Entry HTML — viewport, OG tags, theme-color, font preconnect
├── package.json                     # React 19, React Router 7, Firebase 12, Tailwind 4, Vite 8, Recharts 3, jsPDF 2
├── postcss.config.cjs
├── tailwind.config.js
└── README.md
```

---

## 🗄 Firestore Data Model

All collection names are defined as constants in `src/utils/constants.js`. No raw strings appear in components or services.

### `users/{userId}`

```js
{
  uid:        string,
  name:       string,
  email:      string,
  role:       "restaurant" | "ngo" | "admin",
  city:       string,
  cities:     string[],           // multi-city NGOs; single-element array for restaurants
  phone:      string,
  photoURL:   string | null,
  createdAt:  Timestamp,
  // Verification fields — written by admin only
  isVerified: boolean,            // defaults to false for old documents
  verifiedAt: Timestamp | null,
  verifiedBy: string | null,      // admin UID
  promotedAt: Timestamp | null,   // set by AdminSetup
}
```

### `listings/{listingId}`

```js
{
  listingId:         string,
  restaurantId:      string,
  restaurantName:    string,
  foodName:          string,
  quantity:          number,
  unit:              "kg" | "packets" | "boxes",
  description:       string,
  expiryTime:        Timestamp,
  pickupWindowStart: Timestamp,
  pickupWindowEnd:   Timestamp,
  city:              string,
  pickupAddress:     string,
  location:          { latitude: number, longitude: number } | null,  // geocoded on create/edit
  tags:              string[],    // from FOOD_TAGS constant; empty array for old listings
  status:            "available" | "claimed" | "completed" | "expired",
  claimedBy:         string | null,
  claimedByName:     string | null,
  claimedAt:         Timestamp | null,
  completedAt:       Timestamp | null,
  updatedAt:         Timestamp | null,
  createdAt:         Timestamp,
  photoURL:          string | null,
}
```

**Status machine:**
```
available ──claim──▶  claimed ──complete──▶ completed
available ──(expiry)──▶ expired
claimed   ──cancel──▶ available
```

### `pickups/{pickupId}`

```js
{
  pickupId:      string,
  listingId:     string,
  restaurantId:  string,
  restaurantName:string,
  ngoId:         string,
  ngoName:       string,
  foodName:      string,
  quantity:      number,
  unit:          string,
  city:          string,
  pickupAddress: string,
  tags:          string[],        // copied from listing at claim time
  claimedAt:     Timestamp,
  completedAt:   Timestamp | null,
  cancelledAt:   Timestamp | null,
  completedBy:   "ngo" | "restaurant" | null,
  status:        "claimed" | "completed" | "cancelled",
}
```

### `pickups/{pickupId}/messages/{messageId}`

Subcollection — one thread per pickup.

```js
{
  senderId:   string | null,      // null for system messages
  senderName: string,
  senderRole: "restaurant" | "ngo" | null,
  text:       string,
  createdAt:  Timestamp,
  isSystem:   boolean,
}
```

### `notifications/{notificationId}`

```js
{
  userId:    string,
  type:      "listing_claimed" | "pickup_complete" | "new_message",
  message:   string,
  listingId: string | null,
  pickupId:  string | null,
  isRead:    boolean,
  createdAt: Timestamp,
}
```

### `ratings/{ratingId}`

```js
{
  pickupId:    string,
  fromUserId:  string,
  fromRole:    "restaurant" | "ngo",
  toUserId:    string,
  toRole:      "restaurant" | "ngo",
  stars:       number,            // 1–5
  comment:     string,
  createdAt:   Timestamp,
}
```

### `impact/{userId}`

```js
{
  totalListings:    number,
  totalDonationsKg: number,
  totalPickups:     number,
  mealsServed:      number,
  completedCount:   number,
}
```

---

## 🔐 Firestore Security Rules

Security is enforced at two layers: `ProtectedRoute` (client-side UX) and Firestore rules (server-side enforcement). Client checks are for user experience; Firestore rules are the real security boundary.

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() { return request.auth != null; }

    function currentUserData() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }

    function isAdmin() {
      return isSignedIn() && currentUserData().role == 'admin';
    }

    function isPickupParticipant(pickupId) {
      return isSignedIn() && (
        get(/databases/$(database)/documents/pickups/$(pickupId)).data.restaurantId == request.auth.uid ||
        get(/databases/$(database)/documents/pickups/$(pickupId)).data.ngoId == request.auth.uid
      );
    }

    match /listings/{listingId} {
      allow get:    if true;                   // public listing page
      allow list:   if isSignedIn();
      allow create: if isSignedIn() && request.resource.data.restaurantId == request.auth.uid;
      allow update: if isSignedIn();
      allow delete: if isSignedIn() && (resource.data.restaurantId == request.auth.uid || isAdmin());
    }

    match /pickups/{pickupId} {
      allow read:   if isSignedIn() && (resource.data.restaurantId == request.auth.uid || resource.data.ngoId == request.auth.uid || isAdmin());
      allow create: if isSignedIn() && request.resource.data.ngoId == request.auth.uid;
      allow update: if isSignedIn() && (resource.data.restaurantId == request.auth.uid || resource.data.ngoId == request.auth.uid || isAdmin());
      allow delete: if isAdmin();
    }

    match /pickups/{pickupId}/messages/{messageId} {
      allow read, create: if isPickupParticipant(pickupId) || isAdmin();
      allow update, delete: if false;
    }

    match /users/{uid} {
      allow read:   if isSignedIn();
      allow create: if isSignedIn() && request.auth.uid == uid && request.resource.data.role in ['restaurant', 'ngo'];
      allow update: if isSignedIn() && request.auth.uid == uid
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['role', 'isVerified', 'verifiedAt', 'verifiedBy', 'promotedAt']);
      allow update: if isAdmin() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['role', 'isVerified', 'verifiedAt', 'verifiedBy', 'promotedAt']);
      allow delete: if isAdmin();
    }

    match /notifications/{notificationId} {
      allow create: if isSignedIn();
      allow read, update, delete: if isSignedIn() && resource.data.userId == request.auth.uid;
    }

    match /ratings/{ratingId} {
      allow read:          if isSignedIn();
      allow create:        if isSignedIn() && request.resource.data.fromUserId == request.auth.uid;
      allow update, delete: if false;
    }

    match /impact/{uid} {
      allow read:  if isSignedIn();
      allow write: if isSignedIn();
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 🔢 Required Firestore Composite Indexes

| Collection | Field 1 | Field 2 | Used By |
|---|---|---|---|
| `listings` | `restaurantId` ASC | `createdAt` DESC | ManageListings, Restaurant Dashboard |
| `listings` | `city` ASC | `createdAt` DESC | BrowseListings, NGO Dashboard |
| `listings` | `city` IN | `createdAt` DESC | Multi-city NGO browse |
| `pickups` | `ngoId` ASC | `claimedAt` DESC | ClaimedPickups, PickupHistory |
| `pickups` | `restaurantId` ASC | `claimedAt` DESC | DonationHistory |
| `pickups` | `listingId` ASC | `status` ASC | `getPickupByListingId` |
| `notifications` | `userId` ASC | `createdAt` DESC | NotificationBell |
| `users` | `role` ASC | `createdAt` DESC | Admin NGO list |

---

## 🌱 Environment Variables Reference

| Variable | Where to Find It | Required |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase Console → Project Settings → Your Apps | ✅ |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Console → Project Settings → Your Apps | ✅ |
| `VITE_FIREBASE_PROJECT_ID` | Firebase Console → Project Settings → General | ✅ |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Console → Project Settings → Your Apps | ✅ |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Console → Project Settings → Your Apps | ✅ |
| `VITE_FIREBASE_APP_ID` | Firebase Console → Project Settings → Your Apps | ✅ |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Cloud Console → APIs & Services → Credentials | Optional |
| `VITE_ADMIN_INVITE_CODE` | Set to any secret string of your choice | Optional |

> **Google Maps key restrictions:** Enable both **Maps Embed API** (map preview) and **Geocoding API** (distance sorting) on the same key. Restrict by HTTP referrer to your domains. If the key is absent, map preview falls back to a text card and geocoding is skipped — the app never crashes.

> **Admin invite code:** Used by `/admin/setup` only. Vite env vars are visible in built JS — this is acceptable for demo/viva. For production, use a Firebase Admin SDK seed script instead.

---

## 🏗 Architecture Decisions

### Why `createBrowserRouter` over `<BrowserRouter>`?
React Router v6.4+ data APIs (loaders, actions, error elements per route) are only available with `createBrowserRouter`. Starting with it now means data APIs can be adopted later without refactoring every route definition.

### Why a service layer (`src/services/`)?
All Firestore and Firebase Auth calls are isolated in service files. Components and hooks never import from `firebase/firestore` directly. If Firebase's API changes, one file changes instead of twenty; services can be mocked in tests without touching component code.

### Why `useReducer` in `useListings`?
A listing moves through a defined, finite set of states. `useReducer` with explicit action types makes transitions visible and auditable — a state machine with named transitions is harder to break accidentally than freeform `useState`.

### Why client-side distance calculation instead of a Firestore geo query?
Firestore has no native radius query. The alternatives — GeoHash libraries, Firestore GeoPoint queries, or Cloud Functions — all add significant complexity. Since NGO location is never stored in Firestore and listings are already fetched for the city, running the Haversine formula in `useMemo` over an already-loaded array is zero extra network cost, works offline, and keeps NGO coordinates fully client-side.

### Why `analytics.service.js` takes `completedPickups[]` as input instead of querying Firestore?
`DonationHistory` and the analytics hooks already subscribe to completed pickups via `usePickups`. Passing that array into pure aggregation functions means zero extra Firestore reads for analytics — no new listeners, no new indexes, no extra cost.

### Why Firestore subcollections for chat messages?
Chat is pickup-scoped. A top-level `messages` collection would need compound queries and additional indexes. A subcollection at `pickups/{pickupId}/messages` is naturally partitioned — one `onSnapshot` per open chat window, automatic security scoping via the parent pickup document's `restaurantId` and `ngoId`, and no cross-pickup data leakage.

### Why `React.memo` and `useCallback` always appear together?
`React.memo` on a child component skips re-renders only when props are shallowly equal. Function props are recreated on every parent render — a new reference means `React.memo` sees changed props and re-renders anyway. `useCallback` stabilises the function reference. They are a matched pair and must always be used together.

### Why direct Firestore fetch in `Login.jsx` instead of waiting for `AuthContext`?
`AuthContext` updates `role` asynchronously. When `loginUser()` resolves, the `useEffect` watching `[currentUser, role]` fires immediately with `role = null` (the Firestore fetch hasn't completed yet), causing no redirect. `Login.jsx` fetches the Firestore profile directly after login in the same async chain, reads the role immediately, and navigates without waiting for context to catch up.

---

## 🔒 Security Model

| Layer | Mechanism | What It Prevents |
|---|---|---|
| Client routing | `ProtectedRoute` component | Wrong-role users seeing the wrong dashboard UI |
| Database | Firestore security rules | Wrong-role users reading or writing wrong data even via direct API calls |
| Public listing | `allow get: if true` only on listings | Anonymous users can fetch one known listing but cannot query the full collection |
| Address privacy | `PublicListing.jsx` hides `pickupAddress` for logged-out visitors | Exact pickup location not exposed to anonymous traffic |
| Admin promotion | Invite code + Firestore rule restricts verification fields | Self-promotion to admin not possible; verification fields cannot be set by regular users |
| NGO coordinates | Never written to Firestore — client-side only in `BrowseListings` state | Restaurant cannot see NGO's live location |
| Secrets | `VITE_*` env vars, `.gitignore` | Firebase config keys never committed to the repository |
| Auth atomicity | Cleanup in `signupUser` | Orphaned Firebase Auth accounts when the Firestore write fails |

---

## 👨‍💻 Author

Built by **markandray** as a portfolio project demonstrating production-grade React architecture — from `useState` to `useReducer`, `React.memo` to `ErrorBoundary`, real-time Firestore to role-based routing, subcollection chat to geocoded distance sorting.

---

## 📄 Licence

This project is open source under the [MIT License](./LICENSE).