# Parking Lagbe: Development Guide for Claude Code

Thirteen steps from an empty repository to the app stores. Each step is written as instructions for Claude Code.

## For you: how to use this

1. Install Claude Code, open a terminal in this repository, and run `claude`.
2. Type **`complete step 1`**. When it finishes, check the result, merge the branch, and type `/clear`.
3. Type **`complete step 2`**, and so on, in order.

| Type this | What happens |
| --- | --- |
| `complete step 7` | Does the whole step, checks it, and updates `progress.md` |
| `complete step 7.2` | Does one task. Useful for the large steps: 6, 7, 8, 9 and 11. |
| `next step` | Continues from `progress.md` |
| `status` | Tells you what is done and what is waiting. Changes nothing. |

- **Look at "Needs from the user" before you start a step.** Claude Code cannot create accounts, pay for things or approve policies for you.
- `/clear` between steps loses nothing, because `progress.md` carries the history.
- For steps 2, 8 and 9, where mistakes cost money, use `/effort high`, and run `/code-review` before you merge.
- To change a decision, say so: `Change the payment deadline to 30 minutes and record it in progress.md`.
- If a step ends as Partial, supply what is missing and type `complete step N` again.

### Get these early

| What | Needed for | Note |
| --- | --- | --- |
| Node.js 24, Go 1.27, Docker Desktop, Git, Android Studio | Step 1 | On Windows, turn on WSL 2 for Docker |
| Supabase projects `parking-dev` and `parking-prod` | Steps 2 and 13 | Choose the region with the lowest delay from Dhaka |
| Expo account | Step 4 | Phone builds run in Expo's cloud |
| Apple Developer account and an iPhone | Step 4 for iOS | Paid. iOS cannot be built on Windows itself. |
| Google Cloud project with billing | Step 7 | See Cost in `docs/ARCHITECTURE.md` |
| Refund rules | Step 9 | A business decision only you can make |
| SSLCommerz sandbox account | Step 9 | |
| **Live SSLCommerz merchant account** | Step 13 | **Apply now.** Approval can delay launch. |

---

# Instructions for Claude Code

`CLAUDE.md` says how to run a step. Read only the step you were asked for.

`docs/reference/` mirrors the final repository: `docs/reference/services/internal/auth/auth.go` belongs at `services/internal/auth/auth.go`. "Copy from reference" means copy the file, then change it only where the task needs it. If a reference file turns out to be wrong, fix the copy and record why in `progress.md`.

---

## Step 1: Project setup

**Goal:** the folders, the empty app, the empty Go module and CI all exist and pass.

**Read:** `docs/ARCHITECTURE.md`, all of it, this one time.

**Needs from the user:** the tools in "Get these early", installed.

**Tasks**

- **1.1 Check tools.** Run `node -v`, `go version`, `docker version` and `git --version`. If one is missing, stop and tell the user what to install.
- **1.2 Create the app.** `npx create-expo-app@latest app --template default@sdk-58`. Remove the template's demo screens and leave one start screen.
- **1.3 Create the services.** Copy `docs/reference/services/` to `services/`.
- **1.4 Create the Supabase folder.** `npx supabase init`.
- **1.5 Settings files.** Copy `.env.example`, `app/.env.example` and `compose.yaml` from reference. Ignore `.env`, `.env.local`, `.env.*.local`, `supabase/signing_keys.json`, `node_modules` and `dist` in Git.
- **1.6 CI.** Add `.github/workflows/ci.yml` for pull requests. App job: `npm ci`, `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`. Services job: `go vet ./...` and `go build ./...`. Step 2 adds the database tests.
- **1.7 README.** Short: what this is, how to run it, and links to the guide and `progress.md`.

Final layout:

```text
app/src/app/            screens: (auth), (customer), (owner), garages/[id]
app/src/components/     shared interface parts
app/src/features/       booking, garage, review ...
app/src/lib/            api, supabase, location, money
services/cmd/           account, garage, booking, payment, notification
services/internal/      auth, platform, one folder per service
services/tests/         tests against a real database
supabase/migrations/
```

**Verify**

- [ ] `npx tsc --noEmit` and `npx expo export -p web` succeed in `app/`
- [ ] `go vet ./...` and `go build ./...` succeed in `services/`
- [ ] `git status` shows no secret or generated file waiting to be added

**Ask the user to** protect `main` on GitHub, so changes arrive through pull requests.

---

## Step 2: Database

**Goal:** the full schema runs locally, and the database itself refuses overbooking and illegal changes.

**Read:** every file in `docs/reference/supabase/`, and PRD 20 and 24.2.

**Needs from the user:** Docker running. For task 2.5 only, the `parking-dev` project reference.

**Tasks**

- **2.1 Migrations.** Copy `docs/reference/supabase/migrations/` and `seed.sql` to `supabase/`. Keep the file order.
- **2.2 Role in the token.** Add to `supabase/config.toml`:

  ```toml
  [auth.hook.custom_access_token]
  enabled = true
  uri = "pg-functions://postgres/account/access_token_hook"
  ```

- **2.3 Token type.** The Go services accept only ES256 and RS256. Sign up a test user locally and decode the token header. If it says HS256, run `npx supabase gen signing-key --algorithm ES256`, save the result as `supabase/signing_keys.json` in the format the current CLI docs show, and set `signing_keys_path = "./signing_keys.json"` under `[auth]`. If local signing still fails, record it and use `parking-dev` for sign-in. Never make the services accept HS256.
- **2.4 Run it.** `npx supabase start`, then `npx supabase db reset`. The reference was tested with stand-ins for Supabase's own schemas, so fix any difference in the migration.
- **2.5 Dev project.** Ask first. Then `npx supabase link --project-ref <ref>` and `npx supabase db push`. Tell the user to enable the hook under Authentication → Hooks, check that the signing key is ES256, and set a long random password for each `svc_` login in the SQL editor.
- **2.6 CI.** Add a job that starts Supabase and Redis, resets the database, and runs `go test -race ./...`.

What the database enforces, with the error codes the services translate:

| Code | Meaning |
| --- | --- |
| `PL001` | Illegal status change, or an attempt to change a booking's price or times |
| `PL002` / `PL003` | Garage closed or suspended / outside opening hours |
| `PL004` | No space for this period |
| `PL005` | Capacity cut below existing bookings |
| `PL006` | Booking not eligible for a review |
| `PL007` / `PL008` | Start time in the past / not this user's vehicle |

**Verify**

- [ ] `npx supabase db reset` finishes with no errors
- [ ] With Redis on port 6379 (`docker compose up -d redis`), `go test ./tests/` passes in `services/`
- [ ] A sign-up with `role: 'admin'` in its metadata creates a `user`
- [ ] The Supabase REST API with the publishable key cannot read `profiles`, `garages`, `bookings` or `payments`
- [ ] A new token contains `user_role`

---

## Step 3: Go services, Redis and gateway

**Goal:** booking-service runs in several copies behind the gateway. It is the pattern for the other four.

**Read:** `services/internal/auth`, `services/internal/platform`, `services/internal/booking`, `services/cmd/booking/main.go`, `compose.yaml`, and PRD 21.7.

**Needs from the user:** nothing.

**Tasks**

- **3.1 Run it.** Create `.env` from `.env.example` and run `docker compose up --build --scale booking=2`. The gateway answers at `http://localhost:8000`.
- **3.2 Shared start-up.** Move what every service repeats (settings, logging, database, Redis, background jobs, clean shutdown) into `internal/platform`, so each `main.go` stays short.
- **3.3 Shared errors.** Move the JSON error helper into `internal/platform`. Every error is `{"code": "...", "message": "..."}`, using the wording in PRD 26.
- **3.4 Rate limits.** Apply `platform.Allow` per user on writes and per address on public reads. The caller's address must come from the gateway's header.
- **3.5 Request log.** One line per request: method, route pattern, status, time taken, request ID. Never tokens or bodies.

Later services follow these rules: keep no state in memory between requests, answer 404 when ownership does not match, and return lists in pages of 20 to 50.

**Verify**

- [ ] `POST /v1/bookings` without a token returns 401, and with an owner's token 403
- [ ] With a customer's token it creates a booking for a garage inserted by SQL
- [ ] A browser-style `OPTIONS` request from `WEB_ORIGIN` is allowed, and from another origin is not
- [ ] With two copies, both appear in the logs. After stopping one, requests succeed again within about 10 seconds.
- [ ] With Redis stopped, a booking still succeeds. After Redis returns, its event reaches the stream.
- [ ] `go test ./...` passes

---

## Step 4: App foundation

**Goal:** one design system, navigation for both roles, and a connection to the API, on all three platforms.

**Read:** `docs/reference/app/src/lib/`, and PRD 22, 23.4 and 26.7.

**Needs from the user:** an Expo account signed in with `npx eas-cli@latest login`, for the phone build only.

**Tasks**

- **4.1 Packages.** In `app/`:

  ```bash
  npx expo install react-native-maps expo-location expo-notifications expo-image-picker \
    expo-image-manipulator expo-web-browser @react-native-async-storage/async-storage \
    @supabase/supabase-js @tanstack/react-query @vis.gl/react-google-maps react-hook-form zod
  npm i -D @types/google.maps
  ```

- **4.2 App config.** Replace `app.json` with `app.config.ts`, because the map keys must come from the environment. Keep the template's icons and splash. Set name `Parking Lagbe`, scheme `parkinglagbe`, IDs `com.parkinglagbe.app`, and these plugins:

  ```ts
  'expo-router',
  ['react-native-maps', {
    androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY,
    iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY,
  }],
  ['expo-location', { locationWhenInUsePermission: 'Parking Lagbe uses your location to show nearby parking.' }],
  'expo-notifications',
  ```

- **4.3 Theme.** Put the PRD 22.2 colours, 22.4 type sizes and spacing in one `theme.ts`. No colour values anywhere else.
- **4.4 Shared parts.** Button, Input, Card, StatusBadge (text and icon as well as colour), Sheet (bottom sheet on phones, dialog on web), and Loading, Empty, Error and Offline states with a retry action.
- **4.5 Data.** Copy `supabase.ts` and `api.ts` from reference. Set up TanStack Query. Load all server data through it.
- **4.6 Money and time.** `formatBDT()` takes the API's text and never does arithmetic on it. `formatDhaka()` shows times in Asia/Dhaka whatever the phone's setting. Add tests for both.
- **4.7 Navigation.** Route groups `(auth)`, `(customer)` and `(owner)`. Five tabs per role as in PRD 23.4. A sidebar on wide screens.
- **4.8 Phone build.** Add `eas.json` with development, preview and production profiles. Give the user the build command. Expo Go is not enough, because it cannot receive push notifications.

**Verify**

- [ ] `npx tsc --noEmit`, `npx expo lint` and `npx expo export -p web` succeed
- [ ] In a browser, both tab sets show at phone width and at desktop width. Take screenshots and compare them with PRD 22.
- [ ] No `$` amount and no colour value outside `theme.ts`
- [ ] The development build opens on a phone (the user checks this)

---

## Step 5: Sign-in, roles and profile

**Goal:** customers and owners can register, sign in and manage their profile and vehicles.

**Read:** `supabase/migrations/*_account.sql`, and PRD 10.1, 10.2, 24.1 and 26.1.

**Needs from the user:** in the Supabase dashboard of the dev project, add `parkinglagbe://**` and the web address to the allowed redirect addresses.

**Tasks**

- **5.1 account-service.** `GET` and `PATCH /v1/me`, and full create, read, update and delete on `/v1/vehicles`. Add it to `compose.yaml`.
- **5.2 Auth screens.** Register (name, email, password, optional phone, role, consent), login, forgotten password, reset password, email confirmation. Pass `full_name`, `phone` and `role` in `options.data`. The database creates the profile.
- **5.3 Session.** Restore it at start-up, refresh it, and return to login when it ends. Clear cached data on sign-out.
- **5.4 Route protection.** Each group's layout redirects the wrong role. This is only for convenience. The services enforce it with `RequireRole`.
- **5.5 Profile and vehicle screens.**

**Verify**

- [ ] Register, confirm, sign in, reload and sign out all work in a browser
- [ ] Go tests: one user cannot read or change another's vehicle, and `role` cannot be changed through `PATCH /v1/me`
- [ ] A customer opening an owner route is redirected, and calling an owner endpoint gets 403
- [ ] Every message in PRD 26.1 appears in the right case

---

## Step 6: Garage management

**Goal:** an owner can create, edit, open and close a garage with a photo and an exact position.

**Read:** `supabase/migrations/*_garage.sql`, and PRD 12 and 26.2.

**Needs from the user:** nothing. The map picker gets its real keys in Step 7, so build it with a manual position until then.

**Tasks**

- **6.1 garage-service.** Create, list mine, read one, update, open or close, and list amenities. "Delete" sets `is_active = false`, so old bookings keep their garage. Translate `PL005` into a clear message.
- **6.2 Images.** The app resizes to about 1600 px and uploads to `garage-images/<user id>/<random>.webp` or `.jpg`. The service accepts only a path that starts with the caller's ID.
- **6.3 One form for create and edit.** Sections A to G in PRD 12. Edit fills in every field, including the photo. Send the user back to their garage list after saving.
- **6.4 Location picker.** Start at the saved position, or the centre of Dhaka (23.8103, 90.4125). Tap, drag, or "Use my location". Never move a pin the owner has placed.
- **6.5 Owner's garage list.** The card in PRD 19.6.

Google allows positions from Places or Geocoding to be stored for 30 days at most. Use address search only to move the map. Save the pin the owner places and the address the owner types.

Accept `24:00` as a closing time. Overnight hours are not supported.

**Verify**

- [ ] Go tests: another owner's update returns 404, a customer's create returns 403, and a foreign image path is refused
- [ ] In a browser: create with a photo, reload, edit, close and reopen a garage
- [ ] The Edit button opens a filled form, not the home page
- [ ] An empty description saves as null
- [ ] Capacity cannot go below existing bookings

---

## Step 7: Map, location and discovery

**Goal:** a customer finds a suitable garage near them on Android, iOS and web.

**Read:** `docs/reference/app/src/components/map/`, `docs/reference/app/src/lib/useMyLocation.ts`, `services/internal/garage/`, PRD 13 and 14, and Cost in `docs/ARCHITECTURE.md`.

**Needs from the user:** a Google Cloud project with billing, and:

1. Enabled: Maps SDK for Android, Maps SDK for iOS, Maps JavaScript API, Places API (New), Geocoding API.
2. Four separate keys: Android (package name and SHA-1), iOS (bundle ID), web (site addresses), server (IP address). Each limited to its own APIs.
3. A map ID for the web only.
4. Daily quotas of about 320 for each paid product, and a budget alert. An alert alone does not stop spending.

**Tasks**

- **7.1 Search endpoint.** `GET /v1/garages/search?lat=&lng=&radius=5000&from=&to=&vehicle=car`, open to guests, built on `search.sql`. Add filters for price and amenities. Limit the radius and check every input.
- **7.2 Cache.** Store results in Redis for 15 to 30 seconds, keyed by rounded position, radius, period, vehicle and filters. If Redis fails, query the database.
- **7.3 Map component.** Copy both `GarageMap` files. Purple is available, red is full, deep purple is selected. **Never set a map ID on Android or iOS**, because the free native map depends on that. Add clustering for crowded areas.
- **7.4 Live location.** Copy `useMyLocation.ts`. Follow the user only while the map is open, and only after they tap. Never store or log a customer's position.
- **7.5 Map screen.** Always show the chosen period, and default it to the next hour. Reload about 400 ms after the map stops moving. Phones get a map with a sheet, desktops a map beside a list. Keep one map mounted on the web, because each new one is billed as a load.
- **7.6 Garage sheet and page.** The content in PRD 13.3, with **Book Now**. Directions open `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>`, which needs no key.
- **7.7 Text search.** Match garage names and areas in the database first. Call Places, through garage-service with session tokens, only when nothing matches.
- **7.8 Recommendations.** Use `score.go`. Show Nearest, Cheapest, Best rated and Best match, each with its reason. Do not call it AI.
- **7.9 Picker.** Connect the Step 6 location picker to the real map.

**Verify**

- [ ] Go tests: a full garage reports 0 spaces, closed and suspended garages are left out, and ranking handles equal prices and unrated garages
- [ ] With 5,000 generated garages, `explain analyze` shows the geographic index in use, and search takes well under 2 seconds
- [ ] In a browser: pins, selection, sheet, filters, and denied location still leaves a usable map
- [ ] The map works on an Android phone and an iPhone (the user checks this)

---

## Step 8: Booking

**Goal:** a customer can reserve, view and cancel. Bookings expire and complete by themselves.

**Read:** `supabase/migrations/*_booking.sql`, `services/internal/booking/`, `docs/reference/app/src/lib/useLiveBookings.ts`, and PRD 15, 17, 19.3 and 26.4.

**Needs from the user:** confirm the first five defaults under Decisions in `progress.md`.

**Tasks**

- **8.1 Endpoints.** Add to booking-service: my bookings by tab, one booking, and an owner's bookings with only the customer's name, vehicle number and times. Get the name and vehicle through a view made for this.
- **8.2 Quote.** An endpoint that returns billable hours, total and spaces left for a period. The app shows it, but the price is fixed only when the booking is created.
- **8.3 Booking form.** Date, start, end, vehicle, quote, confirm. Create a random key when the form opens and send it as `Idempotency-Key`, so a retry never books twice.
- **8.4 Confirmation page.** The fields in PRD 15.8, with a countdown to `payment_deadline`.
- **8.5 My bookings.** The tabs and actions in PRD 19.3. Refresh with `useLiveBookings`.
- **8.6 Cancel.** Before the start only. Ask for confirmation first (PRD 17.2).
- **8.7 Owner's bookings.** Upcoming, active and past, for each garage.

Statuses, enforced by the database:

```text
pending_payment --paid--> confirmed --start--> in_progress --end--> completed
pending_payment --deadline--> expired        pending_payment or confirmed --cancel--> cancelled
expired --late payment, space still free--> confirmed
```

The sweep in booking-service moves bookings along every 15 seconds. Do not add timers to the app that change a status.

**Verify**

- [ ] 40 parallel requests for 2 spaces create exactly 2 bookings, through the HTTP API with two copies running
- [ ] Every row of PRD 28.4 has a test that passes
- [ ] An unpaid booking expires with the app closed, and its space is free at the deadline
- [ ] Sending the same key twice returns the same booking
- [ ] One customer cannot view or cancel another's booking
- [ ] In a browser: book, see the countdown, cancel, and see the space return

---

## Step 9: Payment

**Goal:** a booking is confirmed only after the server has checked the money with SSLCommerz.

**Read:** `services/internal/payment/`, `OnEvent` in `services/internal/booking/store.go`, PRD 16 and 26.5, and the current [SSLCommerz docs](https://developer.sslcommerz.com/doc/v4/).

**Needs from the user:** the **refund rules** (what share is returned, and until when), and sandbox `SSLCZ_STORE_ID` and `SSLCZ_STORE_PASSWORD` in `.env`. Without the rules, do everything except 9.6 and mark the step Partial. Never invent refund percentages.

**Tasks**

- **9.1 Start a payment.** `POST /v1/payments` takes a booking ID. Read the amount from `payment.v_payable_booking`, insert the payment, and open a gateway session with the payment's ID as `tran_id`. Return the page address.
- **9.2 Return addresses.** SSLCommerz returns the customer with a form POST, which an app link cannot receive. Point the success, fail and cancel addresses at payment-service, and answer with a 303 redirect to `parkinglagbe://payment/<id>` or the web page. These endpoints never change a payment.
- **9.3 Server notice (IPN).** `POST /v1/payments/ipn/sslcommerz`, with no user token. Save the raw notice in `payment_events`, call `Verify`, then `MarkPaid`. Repeats change nothing.
- **9.4 Confirm.** Booking-service receives `payment.succeeded`. Test the whole path through Redis.
- **9.5 Catch missed notices.** Every few minutes, look up payments pending for over 5 minutes with the transaction query.
- **9.6 Refunds.** Handle `booking.unfulfillable` with a full refund, and `booking.cancelled` by the user's rules. Refund each payment at most once. Keep a list of failures for a person to handle.
- **9.7 App.** Open the page with `expo-web-browser`. On return, show "Payment is being verified" until the booking changes. Never show success because of the redirect. Label sandbox payments "Test payment".

Limits: SSLCommerz accepts ৳10 to ৳500,000. The live refund API works only from an IP address registered with them. A real sandbox notice needs a public address, so use a tunnel, and ask the user before opening one.

**Verify**

- [ ] Tests with a fake gateway: success, failure, wrong amount, wrong currency, risky, repeated notice, gateway down
- [ ] Late payment confirms if a space is free, and is refunded if not
- [ ] A second payment for the same booking is refunded once
- [ ] A forged notice and a forged success redirect both change nothing
- [ ] A real sandbox payment confirms a booking (needs the tunnel)
- [ ] The store password appears in no log, error or commit

---

## Step 10: Reviews

**Goal:** only a paid, completed booking can be reviewed, once, and ratings update by themselves.

**Read:** the reviews part of `supabase/migrations/*_reviews_payments.sql`, and PRD 18 and 26.6.

**Needs from the user:** nothing.

**Tasks**

- **10.1 Endpoints in garage-service.** `POST /v1/bookings/{id}/review`, and `GET /v1/garages/{id}/reviews` in pages. The first path sits under booking-service's prefix, so give it a gateway rule with a higher priority.
- **10.2 Review state.** Add "reviewed or not" to a customer's bookings by checking whether a review exists. Do not store a flag.
- **10.3 Write review.** Stars are required, the comment is optional. The button stays on every eligible booking until a review is sent.
- **10.4 View reviews.** A sheet that does not leave the page. Show the reviewer's first name only.
- **10.5 No reviews.** Show "No reviews yet", never 0 or 5 stars.

The database calculates averages and counts. Do not calculate them in Go or the app.

**Verify**

- [ ] Every row of PRD 28.6 has a test or a browser check that passes
- [ ] `/v1/bookings/{id}/review` reaches garage-service, and other booking paths still reach booking-service

---

## Step 11: Dashboards and notifications

**Goal:** both roles see what needs attention, and hear about it in time.

**Read:** PRD 17, 19 and 29.3, and the current [Expo push docs](https://docs.expo.dev/push-notifications/overview/).

**Needs from the user:** for push only, Firebase credentials for Android and the Apple account for iOS, added through EAS.

**Tasks**

- **11.1 notification-service.** Read booking events and write in-app notifications for the customer and the owner. Build `dedupe_key` from the event, the recipient and the type, so a repeat sends nothing twice.
- **11.2 Notification list.** Unread count, mark as read, and open the booking on tap.
- **11.3 Push.** Register the phone's token after sign-in and remove it on sign-out. Send through Expo's push service, check the receipts, and delete tokens that no longer work. Ask for permission after a first booking, not at start-up. On the web, use in-app notifications only.
- **11.4 Reminders.** Payment due in 5 minutes, booking starts in 30, booking ends in 15. Safe with several copies running.
- **11.5 Customer home.** PRD 19.1 and 19.2.
- **11.6 Owner dashboard and earnings.** PRD 19.4 and 19.5. Count only verified payments, less refunds.
- **11.7 Admin endpoints.** With `RequireRole("admin")`: list and suspend garages and accounts, and list payments that need a person. Record every admin action in a table.

**Verify**

- [ ] The same event delivered twice creates one notification
- [ ] With two copies running, each reminder is sent once
- [ ] Owner earnings match a hand-made SQL sum, including a refund
- [ ] No owner response contains a customer's phone or email
- [ ] A suspended owner's garages leave the search
- [ ] Push arrives on a real phone (the user checks this)

---

## Step 12: Full testing

**Goal:** a release candidate with proof for every requirement.

**Read:** PRD 25, 28 and 32.

**Needs from the user:** an inexpensive Android phone on mobile data, and an iPhone.

**Tasks**

- **12.1 Coverage list.** Create `docs/TEST_REPORT.md` with every row of PRD 28.1 to 28.7, the test or check that proves it, and its latest result. Write the missing tests.
- **12.2 Whole journeys on the web.** Playwright: register, search, book, pay with a fake gateway, cancel and review.
- **12.3 Permissions.** Two customers and two owners. Call every endpoint for another account's data, and expect 403 or 404 every time.
- **12.4 Failures.** Stop Redis, one service copy and the gateway mock in turn. Nothing may be lost, doubled or wrongly confirmed.
- **12.5 Load.** k6 on search and booking, against the targets in PRD 25.1.
- **12.6 Accessibility.** Contrast, labels, keyboard use and focus on the web. Text size and screen reader on phones.
- **12.7 Security.** Run `/security-review`, `govulncheck ./...` and `npm audit`. Search the whole Git history for secrets.
- **12.8 Phone checklist.** Write a short list for the user to follow on real phones, using a preview build.

**Verify**

- [ ] Every must-have (P0) item in PRD 32 is Passed in `docs/TEST_REPORT.md`, or listed there as not done, with the reason
- [ ] CI is green on `main`

---

## Step 13: Deployment

**Goal:** the product is live, watched and recoverable.

**Read:** PRD 24.6, 24.7, 25.8 and 37, and Cost in `docs/ARCHITECTURE.md`.

**Needs from the user:** a host with a **fixed outgoing IP address**, a domain, Supabase Pro for production, live SSLCommerz keys with that address registered, store accounts, and an approved privacy policy, terms and refund policy.

**Every task here affects real people or money. Show the plan and get a yes before each one.**

**Tasks**

- **13.1 Production Compose file.** HTTPS with Let's Encrypt, HTTP redirected, Redis and the Traefik dashboard not reachable from outside, secrets from the host. Leave `SUPABASE_JWKS_URL` empty.
- **13.2 Database release.** Migrations run from CI after approval, before the new services start. Each must work with the old and the new code. Restore a backup once and write down how, in `docs/RUNBOOK.md`.
- **13.3 Service release.** Build images in CI, tag them with the commit, and describe how to go back one version.
- **13.4 Web release.** `npx expo export -p web`. With `output: 'server'` it needs a server host such as EAS Hosting. `static` works on any file host.
- **13.5 Account deletion.** The stores require it inside the app. Erase name, phone, vehicles and tokens, disable sign-in, and keep the financial records. Ask the user how long to keep them.
- **13.6 Alerts.** Failed sweeps, payments pending over 10 minutes, events unsent for over a minute, error rate, slow requests.
- **13.7 Store builds.** `npx eas-cli@latest build --profile production --platform all`. Internal testing and TestFlight first. Give the user the store text, privacy answers and screenshots to submit. Add the Google Play signing SHA-1 to the Android map key, or the map is blank for people who install from the store.
- **13.8 Launch check.** One real payment and one real refund, made by the user.

**Verify**

- [ ] The live site, API and both store test builds work from start to finish
- [ ] The backup restore and the return to an earlier version were both practised
- [ ] An alert fires when a service is stopped on purpose
- [ ] No secret starts with `EXPO_PUBLIC_`, and the map quotas are set
- [ ] PRD 37 is reviewed line by line in `docs/TEST_REPORT.md`
