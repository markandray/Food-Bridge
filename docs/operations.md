# FoodBridge operations

Run commands from the repository root. See the [README](../README.md) for local setup. For your own Firebase project, use [.env.example](../.env.example) as a template. Leave the optional Maps key empty to run without Maps. Never put administrator credentials in VITE_ variables.

## Firestore security

[firestore.rules](../firestore.rules) is the deployable ruleset. Claims link a listing to one active pickup. Cancellation and completion must update both records together. The application writes completion counters and chat events in that transaction. The restaurant cancellation notification is part of the cancellation transaction. Claim and completion notifications are best effort after commit.

Signed-in users can browse listings, including pickup addresses. Anonymous links read only an allowlisted copy in `publicListings/{id}`. Keep contact details out of public descriptions and photos. Signed-in profile pages use `profiles/{uid}`, which omits phone and email. Only the account owner and administrators can read private user records.

## Local tests

Use a recent Node 22 release (22.15 or later) and Java 21. The scripts lockfile supplies the Firebase CLI and Playwright.

```sh
npm ci
npm ci --prefix scripts
npm ci --prefix functions
scripts/node_modules/.bin/playwright install chromium
npm run lint
npm test
VITE_FIREBASE_API_KEY=demo-key VITE_FIREBASE_AUTH_DOMAIN=localhost VITE_FIREBASE_PROJECT_ID=demo-foodbridge npm run build
npm run test:integration
npm run test:hosting
npm run test:pwa
```

The integration command starts local Auth and Firestore emulators for `demo-foodbridge`. It runs expiration and security tests, then browser sessions for all three roles. Hosting checks use the built `dist` directory on port 5002. No production credentials are needed.

## Mobile and offline access

On supported browsers, use Install app or Add to Home Screen. The production service worker caches only the reconnect page and its icon. Reconnect and check My Pickups before retrying a claim. The open app shows a warning when the browser reports it is offline.

The mobile Chrome test uses the latest build. For a local build without production credentials, run `VITE_FIREBASE_API_KEY=demo-key VITE_FIREBASE_PROJECT_ID=demo-foodbridge VITE_FIREBASE_AUTH_DOMAIN=localhost npm run build` before `npm run test:pwa`.

## Community impact and private trends

The homepage and `/impact` each fetch one dated summary from `publicImpact/community`. Guests can read that document only within the impact collection. Apps cannot list or publish community summaries. The NGO dashboard derives its own monthly chart from its existing pickup subscription. The charts support 3, 6 and 12 calendar months, including the current partial month in Indian Standard Time. Download CSV exports the selected months across all measures.

Use a trusted workstation with Firebase Admin Application Default Credentials and the scripts dependencies installed. Preview the target project before publishing.

```sh
node scripts/community-impact.mjs PROJECT_ID
node scripts/community-impact.mjs PROJECT_ID --apply
```

The preview prints aggregate values and the number of excluded records. The apply command recomputes the snapshot and replaces just the summary document. Publish the first summary and deploy the read rule before releasing Hosting. Without a published summary the site displays a first-report message. Repeat the command to refresh the public figures. There is no scheduled job. Each run reads the completed pickups, so check read quota before refreshing large datasets.

Completed pickups with valid dates, positive quantities and supported units count once. Restaurant and NGO totals count distinct participating IDs. Only aggregate numbers, month labels and the report timestamp leave the publisher. Meals are estimated at 2.5 per kg rounded down per pickup. Boxes and packets are counted separately. This report does not infer historical pickups from legacy account counters.

## Reporting and moderation

NGOs can report a listing from its card. Signed-in NGOs and restaurants can report another organization from its profile. Select a reason and optionally add up to 500 characters. Reports are visible only to admins. A per-reporter lock prevents duplicate open reports for the same target. Resolving a report releases its lock so later incidents can be reported.

In **Admin → Review reports**, admins can dismiss a report or suspend the reported organization. **Suspended** lists active restrictions and lets an admin reinstate an organization. The original decision, reviewer and time stay on the report after reinstatement. The reporter receives an outcome in the notification centre. Suspension and reinstatement notices go to the organization without identifying the reporter.

Suspension restricts activity in FoodBridge, while sign-in and reads remain available. Firestore rules block new listings, listing edits, claims, requests, offers, reports, messages and ratings. Existing listings can remain visible, but new claims on a suspended restaurant's listings are blocked. Existing handoffs can still be completed or cancelled. Suspension does not change verification or delete data.

Deploy Firestore rules before publishing the client. Each signed-in organization listens to its own suspension document. The moderation queue listens only while open and initially fetches at most 21 reports for the selected status, including one to detect another page. Rules checks, reports, decisions and notifications use the project's Firestore quota. No scheduled jobs or additional services are required.

## NGO verification reviews

An admin opens Verify or Unverify, reviews the organization and up to five recent decisions, chooses a reason and confirms. The badge records a manual FoodBridge review. It does not establish legal status or food safety, and it does not change pickup permissions.

Each decision updates the private user, the directory badge and an append-only record under `users/{uid}/verificationHistory/{reviewId}` together. Firestore checks the signed-in reviewer, server time and previous review ID. If another admin acted first, refresh and review the new decision. Only admins can read the history. The NGO dashboard watches its own user document for live status and the latest reason. The directory shows only the verification flag alongside existing profile fields.

Existing badges remain valid. History starts with the first decision under these rules. Release the rules and app together and refresh any open admin tabs. Older one-click verification actions will fail once these rules are active. The dashboard listener and review records consume Firestore quota.

## Pickup alerts and expiry

Open the bell in the top bar to see recent activity and active pickup reminders. The unread filter applies to the ten most recent notifications. Pickup alerts stay visible independently of read status. They appear in the last hour, turn urgent at 15 minutes, and show a closed window until the pickup is completed or cancelled.

Restaurants and NGOs each use one additional Firestore listener scoped to their claimed pickups. This consumes Firestore read quota. A shared browser timer refreshes deadlines every ten seconds and on tab return without polling Firestore. Reminders work while the app is open and do not use push delivery, scheduled jobs or reminder writes.

The claim transaction and Firestore rules reject new claims after a specified pickup window closes. Include the updated rules when releasing this change. Existing claims can still be reconciled.

## Notification preferences and cancellation reasons

Open the bell and expand **Notification preferences**. Settings apply to the current account in this browser. Turning off the unread badge leaves the activity list intact. Turning off pickup reminders stops the reminder listener.

NGOs can choose tags in **Browse Listings → Recommended → Food preferences**, then enable **Donation matches** in the bell. While the app is open, an opt-in listener checks the 20 newest listings across saved cities and shows up to three available matches with time left. It uses Firestore reads, stops when disabled or when no tags remain, and creates no notification documents. Matches link to listing details and stay separate from unread counts.

When cancelling a pickup, choose a reason. It appears in NGO pickup history and in the restaurant's notification. Deploy the updated Firestore rules before the new client so cancellations can save the reason and notification together. Older clients can still cancel without a reason.

## Recommended donations

NGOs can select **Browse Listings → Sort listings → Recommended**. The current search, city, unit, radius and tag filters still apply. Food preferences inside the recommendation panel boost categories without hiding alternatives. They are stored per account in this browser and can be cleared there. The default sort is unchanged.

The browser compares listing names and tags with open requests in the same city, checking the pickup deadline and comparing quantities only for equal units. It builds a content profile from completed entries among the latest 25 pickups, weighting recent collections more heavily with a 30-day half-life. Cosine similarity, preferred tags, optional distance and collection timing refine the order. Ties retain the incoming listing order. The view checks the clock every 30 seconds and omits expired or closed windows.

Only Recommended mode subscribes to these additional requests and pickups. Those reads use the existing Firestore quota. There is no external AI service, paid API, new index or background job. The NGO’s coordinates stay on the device. Matching uses words and tags, so review quantities and ingredients directly. Suggestions are not dietary guarantees or confirmed offers. Claiming a donation from Browse does not close a request. Accept an offer in Requests to do both together.

## Food requests

NGOs open **Requests** to publish a food description, quantity, unit, service city and deadline. Restaurants in that city can offer an existing listing whose pickup window overlaps the request period. An offer does not reserve a donation. Each restaurant can replace or withdraw its offer until the deadline or closure.

An NGO can close its request or accept one entire listing. Compare the amount, food type, address and pickup window before accepting. Acceptance atomically closes the request and creates a claimed pickup. Edited or withdrawn offers cannot be accepted. If a pickup is cancelled later, its listing returns to availability and the NGO can post a fresh request.

The board reads open, unexpired requests in deadline order. The NGO sees only its own requests. Restaurants see their local board. Offer listeners run only for the expanded request. Before releasing, deploy the two `foodRequests` indexes in `firestore.indexes.json` and wait for them to finish building, then release the matching rules and frontend together. Older clients cannot complete pickups without verification.

## Pickup verification and free-tier operation

The restaurant generates a code under Manage Listings. Show it in person at handoff. The assigned NGO scans the QR image locally or enters the six digits in My Pickups and confirms collection. Codes expire after ten minutes by Firestore server time. Replacing a code invalidates the old one. Only the assigned NGO can complete the pickup, once. An expired code can be replaced. A shared code establishes possession, not physical presence. There is no server-side attempt throttling.

Keep Firebase billing disabled. Hosting, Firestore rules and indexes are the only deployment targets. No SMS, external QR service or paid scheduler is used. The scheduler prototype in `functions/` is excluded from deployment. Open clients hide expired listings on refresh and the rules reject expired claims even when no client has marked a listing expired. Free quotas can limit availability.

## Quantity validation and release checks

New listings, listing edits and food requests accept 0.1 to 10,000 kg or 1 to 10,000 whole packets or boxes. Changing units preserves the entered value for review. Reposting a historical donation with a fractional count requires a correction. Completed pickups and published summaries keep their original numbers. Confirm source records before correcting historical data.

Deploy the quantity rules and Hosting build together. Refresh open browser tabs after release. Check both donation and request forms by switching 1.25 kg to boxes and confirming that the amount is flagged. Verify that the mobile menu reaches Impact, each public route has a descriptive title and an unknown URL offers a working link home.

## Automated checks and production release

The [FoodBridge workflow](../.github/workflows/foodbridge.yml) runs checks on pull requests and pushes to main. To release through GitHub Actions, run the workflow manually on main with the release checkbox selected. Configure branch restrictions and reviewers on the GitHub `production` environment.

1. Enable email/password and Google sign-in in Firebase Authentication and authorize the hosting domain. Set up Firestore and Firebase Hosting.
2. Set environment variables `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` and `VITE_FIREBASE_APP_ID` from the target web app. Maps is optional. The workflow derives `VITE_FIREBASE_PROJECT_ID` from the target. For a local release build, export `FIREBASE_PROJECT_ID` and set all six Vite fields in `.env.production.local`.
3. Configure Google Workload Identity Federation for this repository and production environment. Set `GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_DEPLOY_SERVICE_ACCOUNT` as environment variables. Grant the deployment identity access to deploy hosting, indexes and rules. Keep service account keys out of the frontend.
4. Compare existing indexes with [firestore.indexes.json](../firestore.indexes.json). Provision required indexes ahead of cutover and wait until they are ready. Complete the migration below for existing installations.
5. Run the release workflow. It validates the web app settings, builds, deploys and checks the default Hosting URL for deep links, security and caching headers, install metadata, app icons, offline fallback and the entry script. Confirm a real sign-in. A failed smoke test does not roll back the release. If needed, restore the previous compatible Hosting release and rules together.

## Existing Firebase projects

Use a trusted workstation with Application Default Credentials. Keep privileged credentials outside this repository and the Vite environment. Back up Firestore, review all existing admin accounts and rehearse in staging. The migration reads users, listings and active pickups into memory.

1. Pause application writes during cutover. Run `node scripts/admin.mjs migrate PROJECT_ID` without flags for a read-only report. Resolve any duplicate, missing or inconsistent active pickups before proceeding.
2. Run `node scripts/admin.mjs migrate PROJECT_ID --apply` to backfill directory profiles, public listing copies and active pickup IDs. Writes are sequential and can be rerun after interruption. Historical impact totals are preserved.
3. Run the production release described above. Older clients make separate writes that these rules reject. Verify anonymous links, profile creation and the pickup flow before reopening writes.

## Administrator provisioning

Use a dedicated account with verified email and an existing FoodBridge profile. Run `node scripts/admin.mjs promote PROJECT_ID UID EMAIL` to check the account. Confirm the project and identity, then repeat with `--apply`. Sign in again to refresh the role. Remove the obsolete invite code from build environments. Client accounts cannot assign roles, including administrators.
