# FoodBridge

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

FoodBridge helps restaurants share surplus food with local NGOs. Restaurants post what’s available and when to collect it. NGOs find a suitable donation, claim it, and verify the handoff with the restaurant.

[Live app](https://foodbridge-2026.web.app/) · [About & case study](https://foodbridge-2026.web.app/about) · [Community impact](https://foodbridge-2026.web.app/impact) · [Automated checks](https://github.com/markandray/Food-Bridge/actions/workflows/foodbridge.yml)

[![FoodBridge homepage showing donation and pickup options above the community totals](docs/foodbridge-home.png)](https://foodbridge-2026.web.app/)

## Explore without an account

Select **Try Live Demo** on the [homepage](https://foodbridge-2026.web.app/) and choose **Start guided tour** for six steps through a sample pickup and an administrator review. You can exit the tour and explore freely. Starting it again picks up from your current demo progress.

1. As **Restaurant**, adjust the packet count and publish the vegetable pulao.
2. Switch to **NGO**, claim the donation, and send a sample message.
3. Return to **Restaurant** to read the message and generate a six-digit pickup code.
4. Enter the code as **NGO** to confirm collection. Compare the 7-day and 30-day totals or expand pickup history.
5. Try **Admin** to review an NGO and resolve a sample report.

The demo uses fictional data in browser memory. Closing the dialog or selecting **Reset demo** clears your changes. Demo pickups never affect public totals.

Open the [impact dashboard](https://foodbridge-2026.web.app/impact), switch between food quantities and completed pickups, and compare the last 3, 6, or 12 months. Download the monthly data as a CSV to explore it further.

The dashboard shows a published snapshot. It keeps kilograms, packets, and boxes separate. Meal estimates use only donations measured in kilograms.

## How a pickup works

| Role | What you can do |
| --- | --- |
| Restaurant | Publish a donation with a quantity and pickup window, coordinate in chat, and verify collection with a QR code or six-digit code. |
| NGO | Post a food request, browse recommended donations, opt into alerts, claim a listing, and track upcoming pickups. |
| Administrator | Review NGO verification requests, investigate reports, and suspend accounts when needed. |

Restaurants and NGOs can review their own pickup history and export monthly reports as PDF or CSV.

## Dashboard gallery

These screenshots use fictional accounts and sample donations in the Firebase emulators. Select a role to see its dashboard.

<details>
<summary>Restaurant · listings, completed donations and pickup status</summary>

![Garden Café dashboard with listing activity and donation totals](docs/restaurant.png)

</details>

<details>
<summary>NGO · available food, verification and monthly trends</summary>

![Sunrise Kitchen dashboard showing available donations and monthly pickups](docs/ngo.png)

</details>

<details>
<summary>Admin · partner verification and report review</summary>

![NGO verification queue with status filters and review actions](docs/admin.png)

</details>

## Architecture

```mermaid
flowchart TD
  H[Firebase Hosting] --> A[React app]
  A -->|Sign in| F[Firebase Authentication]
  F -->|User identity| A
  A -->|Read or transact| R[Firestore security rules]
  R -->|Authorized operations| D[(Cloud Firestore)]
  D -->|Authorized snapshots| A
  D -->|Completed pickups| P[Manual impact publisher]
  P -->|Write aggregate| S[(Public summary)]
  S -->|One public read| A
  A -->|Sample data only| M[In-memory demo]
```

## Engineering decisions

I built FoodBridge with **React 19, Vite, Tailwind CSS, Firebase Authentication, Cloud Firestore, and Firebase Hosting**. The most important design decisions came from the pickup process itself.

### What if two NGOs claim the same donation?

Both can see an available listing before either finishes claiming it. The [pickup service](src/services/pickups.service.js) uses a Firestore transaction to create the pickup and update the listing together. If another claim wins, Firestore retries against the updated listing. The [security rules](firestore.rules) also enforce the link between the listing and its active pickup.

### Which donations should an NGO see first?

The [recommendation logic](src/utils/recommendations.js) uses open requests, saved preferences, pickup timing, and recent completed pickups. Distance contributes when location data is available. An NGO can still browse donations without sharing its location.

### What can visitors see?

Public listing links read a separate copy that excludes pickup addresses and coordinates. Signed-in users can see pickup addresses. The public dashboard reads one summary document, so visitors can explore trends without access to individual pickup records.

I kept the app on Firebase’s Spark plan. An operator [publishes the summary](scripts/community-impact.mjs) manually, so the dashboard can lag behind completed pickups. The [aggregation code](src/utils/communityImpact.js) defines how totals and meal estimates are calculated.

### Why defer Google sign-in setup?

A mobile network trace showed four Google popup helper requests before anyone clicked sign-in. I preserved the browser session settings in [Firebase initialization](src/services/firebase.js) and passed the popup resolver directly to [Google sign-in](src/services/auth.service.js). The [mobile test](scripts/pwa.test.mjs) checks that the demo and login page leave those helpers unloaded.

In paired mobile Lighthouse runs on the hosted homepage, transferred data fell from 348 KiB to 208 KiB and Largest Contentful Paint fell from 4.1 s to 2.0 s. These are lab measurements from two releases. Network conditions and devices affect the results.

## Run locally

Use Node.js 22.15 or later in the 22.x series and Java 21. The local demo uses Firebase emulators and needs no production credentials.

```sh
git clone https://github.com/markandray/Food-Bridge.git
cd Food-Bridge
npm ci
npm ci --prefix scripts
npm ci --prefix functions
scripts/node_modules/.bin/firebase emulators:start --only auth,firestore --project demo-foodbridge
```

Keep the emulators running. In a second terminal, from the repository root, start Vite.

```sh
VITE_FIREBASE_API_KEY=demo-key \
VITE_FIREBASE_AUTH_DOMAIN=localhost \
VITE_FIREBASE_PROJECT_ID=demo-foodbridge \
npm run dev
```

Open the URL printed by Vite in two browser profiles. Register a restaurant in one and an NGO in the other to try both sides of a pickup.

## Testing and operations

Run `npm run lint` and `npm test` for quick checks. The integration suite exercises Firestore rules and browser workflows for all three roles. Separate tests cover hosting and the offline reconnect screen.

See the [operations guide](docs/operations.md) for the full test sequence, administrator setup, data migrations, and deployment instructions.

Built by [Markandray Rathod](https://github.com/markandray) · [GitHub social preview](docs/github-preview.png)
