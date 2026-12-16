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
- Generate a QR code and six-digit code for the assigned NGO at handoff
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
- **Recommended** — rank donations locally using open requests, food preferences, past pickups, collection times and optional distance
- **Nearby listings** — click "Use my location" to see the distance to each listing and sort by nearest first; filter by radius (5 / 10 / 25 / 50 km)
- **Verified NGO badge** — verified accounts display a purple shield badge throughout the platform
- Claim a listing in one click — confirmation modal before committing
- View active claimed pickups with a **live countdown timer** ticking to the pickup window close
- See the full pickup address and an embedded map preview after claiming
- Scan a QR photo or type the restaurant’s code to verify collection in My Pickups
- Cancel a claim if needed — listing immediately returns to the available pool
- **Real-time pickup chat** — coordinate pickup logistics directly with the restaurant
- Tabbed pickup history: Completed and Cancelled with aggregate stats, CSV export, and restaurant ratings per tab

### 🛡 For Admins
- Trusted operators provision administrators with the Firebase Admin SDK
- **NGO Verification Panel** — view all registered NGOs, search by name/email/city, filter by pending/verified status
- One-click Verify / Unverify actions — stores `verifiedAt` timestamp and admin UID
- Stats cards: Total NGOs, Verified, Pending, Verification Rate
- Admin sidebar with dedicated navigation; restaurant and NGO menus remain unchanged

### 🌐 Public
- **Shareable listing page** (`/listing/:listingId`) — accessible without login
- Shows food name, restaurant, quantity, tags, expiry, pickup window, city, and status
- Exact pickup address and map hidden from logged-out visitors; shown to authenticated NGOs
- "Sign in as an NGO to claim" CTA for logged-out visitors with login/signup buttons
- Signed-in members can see verified badges on NGO profiles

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
| File Storage | Firebase Storage | 12.x | Configured. Listing photo uploads are currently disabled. |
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
| `useSubscription` | Listings, pickups, notifications and chat | Clears stale data when the active query changes |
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
│   │   ├── useListings.js           # Scoped Firestore subscription and local filtering
│   │   ├── usePickups.js            # onSnapshot listener, derived slices (active/completed/cancelled)
│   │   ├── useRatings.js            # Submit rating, check if already rated, fetch ratings for user
│   │   ├── useScrollRestoration.js  # Scrolls to top on pathname change using useRef + useEffect
│   │   └── useToast.js              # Consumes ToastContext with null safety guard
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── AdminDashboard.jsx   # NGO verification panel: search, tabs, verify/unverify actions, stats
│   │   ├── Landing.jsx              # Public marketing page with role toggle + problem stats
│   │   ├── Login.jsx                # Controlled form, direct Firestore role fetch, immediate navigate
│   │   ├── NotFound.jsx             # 404 page
│   │   ├── Profile.jsx              # Signed-in profile page with impact stats, ratings, verified badge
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
│   │   ├── admin.service.js         # getAllNGOs, reviewNGO, getReviewHistory, getVerificationStats
│   │   ├── analytics.service.js     # Pure aggregation functions — no Firestore calls; receive completedPickups[]
│   │   ├── auth.service.js          # signupUser (atomic cleanup), loginUser, logoutUser, Google sign-in, getFriendlyAuthError
│   │   ├── chat.service.js          # subscribeToMessages, sendMessage (with notification)
│   │   ├── firebase.js              # initializeApp singleton — exports auth, db, storage
│   │   ├── geocoding.service.js     # geocodeAddress(address, city) → { latitude, longitude } | null
│   │   ├── impact.service.js        # getImpactStats
│   │   ├── listings.service.js      # subscribeToListings, createListing, updateListing, deleteListing, getPublicListing
│   │   ├── notifications.service.js # createNotification, subscribeToNotifications, markNotificationRead, markAllRead, upsertMessageNotification
│   │   ├── pickups.service.js       # claimListing, subscribeToNgoPickups, subscribeToRestaurantPickups, cancelPickup, issuePickupCode, completePickupByNgo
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

The core collections are listed below. The rollout section describes the profile and listing copies.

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
  promotedAt: Timestamp | null,   // set by scripts/admin.mjs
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
  activePickupId:    string | null,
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
  completedBy:   "ngo" | "restaurant" | null, // restaurant only on legacy pickups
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

## 🔐 Firestore security and rollout

[firestore.rules](firestore.rules) is the deployable ruleset. Claims link a listing to one active pickup. Cancellation and completion must update both records together. The application writes completion counters and chat events in that transaction. The restaurant cancellation notification is part of the cancellation transaction. Claim and completion notifications are best effort after commit.

Signed-in users can browse listings, including pickup addresses. Anonymous links read only an allowlisted copy in `publicListings/{id}`. Keep contact details out of public descriptions and photos. Signed-in profile pages use `profiles/{uid}`, which omits phone and email. Only the account owner and administrators can read private user records.

### Local tests

Use a recent Node 22 release (22.15 or later) and Java 21. The scripts lockfile supplies the Firebase CLI and Playwright.

```sh
npm ci
npm ci --prefix scripts
npm ci --prefix functions
scripts/node_modules/.bin/playwright install chromium
npm run lint
npm test
npm run build
npm run test:integration
npm run test:hosting
npm run test:pwa
```

The integration command starts local Auth and Firestore emulators for `demo-foodbridge`. It runs expiration and security tests, then browser sessions for all three roles. Hosting checks use the built `dist` directory on port 5002. No production credentials are needed.

### Mobile and offline access

On supported browsers, use Install app or Add to Home Screen. The production service worker caches only the reconnect page and its icon. Reconnect and check My Pickups before retrying a claim. The open app shows a warning when the browser reports it is offline.

The mobile Chrome test uses the latest build. For a local build without production credentials, run `VITE_FIREBASE_API_KEY=demo-key VITE_FIREBASE_PROJECT_ID=demo-foodbridge VITE_FIREBASE_AUTH_DOMAIN=localhost npm run build` before `npm run test:pwa`.

### Community impact and private trends

The homepage and `/impact` each fetch one dated summary from `publicImpact/community`. Guests can read that document only within the impact collection. Apps cannot list or publish community summaries. The NGO dashboard derives its own monthly chart from its existing pickup subscription. The charts support 3, 6 and 12 calendar months, including the current partial month in Indian Standard Time. Download CSV exports the selected months across all measures.

Use a trusted workstation with Firebase Admin Application Default Credentials and the scripts dependencies installed. Preview the target project before publishing.

```sh
node scripts/community-impact.mjs PROJECT_ID
node scripts/community-impact.mjs PROJECT_ID --apply
```

The preview prints aggregate values and the number of excluded records. The apply command recomputes the snapshot and replaces just the summary document. Publish the first summary and deploy the read rule before releasing Hosting. Without a published summary the site displays a first-report message. Repeat the command to refresh the public figures. There is no scheduled job. Each run reads the completed pickups, so check read quota before refreshing large datasets.

Completed pickups with valid dates, positive quantities and supported units count once. Restaurant and NGO totals count distinct participating IDs. Only aggregate numbers, month labels and the report timestamp leave the publisher. Meals are estimated at 2.5 per kg rounded down per pickup. Boxes and packets are counted separately. This report does not infer historical pickups from legacy account counters.

### Reporting and moderation

NGOs can report a listing from its card. Signed-in NGOs and restaurants can report another organization from its profile. Select a reason and optionally add up to 500 characters. Reports are visible only to admins. A per-reporter lock prevents duplicate open reports for the same target. Resolving a report releases its lock so later incidents can be reported.

In **Admin → Review reports**, admins can dismiss a report or suspend the reported organization. **Suspended** lists active restrictions and lets an admin reinstate an organization. The original decision, reviewer and time stay on the report after reinstatement. The reporter receives an outcome in the notification centre. Suspension and reinstatement notices go to the organization without identifying the reporter.

Suspension restricts activity in FoodBridge, while sign-in and reads remain available. Firestore rules block new listings, listing edits, claims, requests, offers, reports, messages and ratings. Existing listings can remain visible, but new claims on a suspended restaurant's listings are blocked. Existing handoffs can still be completed or cancelled. Suspension does not change verification or delete data.

Deploy Firestore rules before publishing the client. Each signed-in organization listens to its own suspension document. The moderation queue listens only while open and initially fetches at most 21 reports for the selected status, including one to detect another page. Rules checks, reports, decisions and notifications use the project's Firestore quota. No scheduled jobs or additional services are required.

### NGO verification reviews

An admin opens Verify or Unverify, reviews the organization and up to five recent decisions, chooses a reason and confirms. The badge records a manual FoodBridge review. It does not establish legal status or food safety, and it does not change pickup permissions.

Each decision updates the private user, the directory badge and an append-only record under `users/{uid}/verificationHistory/{reviewId}` together. Firestore checks the signed-in reviewer, server time and previous review ID. If another admin acted first, refresh and review the new decision. Only admins can read the history. The NGO dashboard watches its own user document for live status and the latest reason. The directory shows only the verification flag alongside existing profile fields.

Existing badges remain valid. History starts with the first decision under these rules. Release the rules and app together and refresh any open admin tabs. Older one-click verification actions will fail once these rules are active. The dashboard listener and review records consume Firestore quota.

### Pickup alerts and expiry

Open the bell in the top bar to see recent activity and active pickup reminders. The unread filter applies to the ten most recent notifications. Pickup alerts stay visible independently of read status. They appear in the last hour, turn urgent at 15 minutes, and show a closed window until the pickup is completed or cancelled.

Restaurants and NGOs each use one additional Firestore listener scoped to their claimed pickups. This consumes Firestore read quota. A shared browser timer refreshes deadlines every ten seconds and on tab return without polling Firestore. Reminders work while the app is open and do not use push delivery, scheduled jobs or reminder writes.

The claim transaction and Firestore rules reject new claims after a specified pickup window closes. Include the updated rules when releasing this change. Existing claims can still be reconciled.

### Notification preferences and cancellation reasons

Open the bell and expand **Notification preferences**. Settings apply to the current account in this browser. Turning off the unread badge leaves the activity list intact. Turning off pickup reminders stops the reminder listener.

NGOs can choose tags in **Browse Listings → Recommended → Food preferences**, then enable **Donation matches** in the bell. While the app is open, an opt-in listener checks the 20 newest listings across saved cities and shows up to three available matches with time left. It uses Firestore reads, stops when disabled or when no tags remain, and creates no notification documents. Matches link to listing details and stay separate from unread counts.

When cancelling a pickup, choose a reason. It appears in NGO pickup history and in the restaurant's notification. Deploy the updated Firestore rules before the new client so cancellations can save the reason and notification together. Older clients can still cancel without a reason.

### Recommended donations

NGOs can select **Browse Listings → Sort listings → Recommended**. The current search, city, unit, radius and tag filters still apply. Food preferences inside the recommendation panel boost categories without hiding alternatives. They are stored per account in this browser and can be cleared there. The default sort is unchanged.

The browser compares listing names and tags with open requests in the same city, checking the pickup deadline and comparing quantities only for equal units. It builds a content profile from completed entries among the latest 25 pickups, weighting recent collections more heavily with a 30-day half-life. Cosine similarity, preferred tags, optional distance and collection timing refine the order. Ties retain the incoming listing order. The view checks the clock every 30 seconds and omits expired or closed windows.

Only Recommended mode subscribes to these additional requests and pickups. Those reads use the existing Firestore quota. There is no external AI service, paid API, new index or background job. The NGO’s coordinates stay on the device. Matching uses words and tags, so review quantities and ingredients directly. Suggestions are not dietary guarantees or confirmed offers. Claiming a donation from Browse does not close a request. Accept an offer in Requests to do both together.

### Food requests

NGOs open **Requests** to publish a food description, quantity, unit, service city and deadline. Restaurants in that city can offer an existing listing whose pickup window overlaps the request period. An offer does not reserve a donation. Each restaurant can replace or withdraw its offer until the deadline or closure.

An NGO can close its request or accept one entire listing. Compare the amount, food type, address and pickup window before accepting. Acceptance atomically closes the request and creates a claimed pickup. Edited or withdrawn offers cannot be accepted. If a pickup is cancelled later, its listing returns to availability and the NGO can post a fresh request.

The board reads open, unexpired requests in deadline order. The NGO sees only its own requests. Restaurants see their local board. Offer listeners run only for the expanded request. Before releasing, deploy the two `foodRequests` indexes in `firestore.indexes.json` and wait for them to finish building, then release the matching rules and frontend together. Older clients cannot complete pickups without verification.

### Pickup verification and free-tier operation

The restaurant generates a code under Manage Listings. Show it in person at handoff. The assigned NGO scans the QR image locally or enters the six digits in My Pickups and confirms collection. Codes expire after ten minutes by Firestore server time. Replacing a code invalidates the old one. Only the assigned NGO can complete the pickup, once. An expired code can be replaced. A shared code establishes possession, not physical presence. There is no server-side attempt throttling.

Keep Firebase billing disabled. Hosting, Firestore rules and indexes are the only deployment targets. No SMS, external QR service or paid scheduler is used. The scheduler prototype in `functions/` is excluded from deployment. Open clients hide expired listings on refresh and the rules reject expired claims even when no client has marked a listing expired. Free quotas can limit availability.

### Quantity validation and release checks

New listings, listing edits and food requests accept 0.1 to 10,000 kg or 1 to 10,000 whole packets or boxes. Changing units preserves the entered value for review. Reposting a historical donation with a fractional count requires a correction. Completed pickups and published summaries keep their original numbers. Confirm source records before correcting historical data.

Deploy the quantity rules and Hosting build together. Refresh open browser tabs after release. Check both donation and request forms by switching 1.25 kg to boxes and confirming that the amount is flagged. Verify that the mobile menu reaches Impact, each public route has a descriptive title and an unknown URL offers a working link home.

### Automated checks and production release

The [FoodBridge workflow](.github/workflows/foodbridge.yml) runs checks on pull requests and pushes to main. Production releases require a manual run on main with the release checkbox selected. Configure branch restrictions and reviewers on the GitHub `production` environment.

1. Enable email/password and Google sign-in in Firebase Authentication and authorize the hosting domain. Set up Firestore and Firebase Hosting.
2. Set environment variables `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` and `VITE_FIREBASE_APP_ID` from the target web app. Maps is optional. The workflow derives `VITE_FIREBASE_PROJECT_ID` from the target. For a local release build, export `FIREBASE_PROJECT_ID` and set all six Vite fields in `.env.production.local`.
3. Configure Google Workload Identity Federation for this repository and production environment. Set `GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_DEPLOY_SERVICE_ACCOUNT` as environment variables. Grant the deployment identity access to deploy hosting, indexes and rules. Keep service account keys out of the frontend.
4. Compare existing indexes with [firestore.indexes.json](firestore.indexes.json). Provision required indexes ahead of cutover and wait until they are ready. Complete the migration below for existing installations.
5. Run the release workflow. It validates the web app settings, builds, deploys and checks the default Hosting URL for deep links, security and caching headers, install metadata, app icons, offline fallback and the entry script. Confirm a real sign-in. A failed smoke test does not roll back the release. If needed, restore the previous compatible Hosting release and rules together.

### Existing Firebase projects

Use a trusted workstation with Application Default Credentials. Keep privileged credentials outside this repository and the Vite environment. Back up Firestore, review all existing admin accounts and rehearse in staging. The migration reads users, listings and active pickups into memory.

1. Pause application writes during cutover. Run `node scripts/admin.mjs migrate PROJECT_ID` without flags for a read-only report. Resolve any duplicate, missing or inconsistent active pickups before proceeding.
2. Run `node scripts/admin.mjs migrate PROJECT_ID --apply` to backfill directory profiles, public listing copies and active pickup IDs. Writes are sequential and can be rerun after interruption. Historical impact totals are preserved.
3. Run the production release described above. Older clients make separate writes that these rules reject. Verify anonymous links, profile creation and the pickup flow before reopening writes.

### Administrator provisioning

Use a dedicated account with verified email and an existing FoodBridge profile. Run `node scripts/admin.mjs promote PROJECT_ID UID EMAIL` to check the account. Confirm the project and identity, then repeat with `--apply`. Sign in again to refresh the role. Remove the obsolete invite code from build environments. Client accounts cannot assign roles, including administrators.

---

## 🔢 Required Firestore Composite Indexes

| Collection | Field 1 | Field 2 | Used By |
|---|---|---|---|
| `listings` | `status` ASC | `expiryTime` ASC | Expiration query (emulator only) |
| `listings` | `restaurantId` ASC | `createdAt` DESC | ManageListings, Restaurant Dashboard |
| `listings` | `city` ASC | `createdAt` DESC | BrowseListings, NGO Dashboard |
| `listings` | `city` IN | `createdAt` DESC | Multi-city NGO browse |
| `pickups` | `ngoId` ASC | `claimedAt` DESC | ClaimedPickups, PickupHistory |
| `pickups` | `restaurantId` ASC | `claimedAt` DESC | DonationHistory |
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

> **Google Maps key restrictions:** Enable both **Maps Embed API** (map preview) and **Geocoding API** (distance sorting) on the same key. Restrict by HTTP referrer to your domains. If the key is absent, map preview falls back to a text card and geocoding is skipped — the app never crashes.


---

## 🏗 Architecture Decisions

### Why `createBrowserRouter` over `<BrowserRouter>`?
React Router v6.4+ data APIs (loaders, actions, error elements per route) are only available with `createBrowserRouter`. Starting with it now means data APIs can be adopted later without refactoring every route definition.

### Why a service layer (`src/services/`)?
All Firestore and Firebase Auth calls are isolated in service files. Components and hooks never import from `firebase/firestore` directly. If Firebase's API changes, one file changes instead of twenty; services can be mocked in tests without touching component code.

### How are Firestore subscriptions managed?
`useSubscription` scopes results to the current query, removes listeners on cleanup and ignores late events. Changing search text, tags or units filters the existing snapshot locally. `useResource` handles one-time reads and retries.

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
| Public listing | `allow get: if true` only on publicListings | Anonymous users can fetch one known listing but cannot query the full collection |
| Address privacy | Anonymous documents omit addresses and coordinates | Exact pickup location not exposed to anonymous traffic |
| Admin promotion | Trusted Admin SDK provisioner and immutable client roles | Self-promotion to admin not possible; verification fields cannot be set by regular users |
| NGO coordinates | Never written to Firestore — client-side only in `BrowseListings` state | Restaurant cannot see NGO's live location |
| Secrets | `VITE_*` env vars, `.gitignore` | Vite values are public. Never include server credentials |
| Auth atomicity | Cleanup in `signupUser` | Orphaned Firebase Auth accounts when the Firestore write fails |

---

## 👨‍💻 Author

Built by **markandray** as a portfolio project demonstrating production-grade React architecture — from `useState` to custom hooks, `React.memo` to `ErrorBoundary`, real-time Firestore to role-based routing, subcollection chat to geocoded distance sorting.

---

## 📄 Licence

This project is open source under the [MIT License](./LICENSE).
