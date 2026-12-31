# Parking Lagbe: Web Development Guide for Claude Code

Sixteen steps (1 to 15, and 10B) from an empty repository to a public website, tested by real users in their phone browsers. Android and iOS apps come after that, from the same code: see `docs/NATIVE_APPS_LATER.md`.

Each step is written as instructions for Claude Code.

## For you: how to use this

1. Install Claude Code, open a terminal in this repository, and run `claude`.
2. Type **`complete step 1`**. When it finishes, check the result, merge the branch, and type `/clear`.
3. Type **`complete step 2`**, and so on, in order.

| Type this | What happens |
| --- | --- |
| `complete step 7` | Does the whole step, checks it, and updates `progress.md` |
| `complete step 7.2` | Does one task. Useful for the large steps: 4, 6, 7, 8, 9, 11 and 12. |
| `run the UI audit` | Checks every page at 11 screen sizes, fixes the problems, and writes a report |
| `run the UI audit on the garage page` | The same, for one page |
| `next step` | Continues from `progress.md` |
| `status` | Tells you what is done and what is waiting. Changes nothing. |

- **Look at "Needs from the user" before you start a step.** Claude Code cannot create accounts, pay for things or approve policies for you.
- `/clear` between steps loses nothing, because `progress.md` carries the history.
- For steps 2, 8 and 9, where mistakes cost money, use `/effort high`, and run `/code-review` before you merge.
- To change a decision, say so: `Change the payment deadline to 30 minutes and record it in progress.md`.
- If a step ends as Partial, supply what is missing and type `complete step N` again.

### The road

| Stage | Steps | Result |
| --- | --- | --- |
| Build | 1 to 11 | Every feature works, and each screen is checked on phone sizes as it is built |
| Polish and prove | 12 and 13 | Full UI audit, then full functional testing |
| Pilot | 14 | Invited real users on their own phones, with test payments |
| Public website | 15 | Problems from the pilot fixed, real payments on |
| Apps | Later | Google Play and App Store |

### Get these early

| What | Needed for | Note |
| --- | --- | --- |
| Node.js 24 or 26, Go 1.27, Docker Desktop, Git | Step 1 | On Windows, turn on WSL 2 for Docker. Android Studio is not needed now. |
| Supabase projects `parking-dev` and, later, `parking-prod` | Steps 2 and 15 | Choose the region with the lowest delay from Dhaka |
| Google Cloud project with billing | Step 7 | The web map has a free allowance, then costs money. See Cost in `docs/ARCHITECTURE.md`. |
| An Android phone with a USB cable, and an iPhone to borrow | Step 7 on | Real phones find problems that a desktop browser cannot |
| Refund rules | Step 9 | A business decision only you can make |
| SSLCommerz sandbox account | Step 9 | |
| A domain, a server, and an email sending service | Step 14 | Supabase's own email sends 2 messages an hour, and only to your team, so real users could not confirm their accounts |
| 10 to 20 drivers and 3 to 5 garage owners who agree to test | Step 14 | Start asking now |
| **Live SSLCommerz merchant account** | Step 15 | **Apply now.** Approval can delay launch. |

---

# Instructions for Claude Code

`CLAUDE.md` says how to run a step. Read only the step you were asked for.

`docs/reference/` mirrors the final repository: `docs/reference/services/internal/auth/auth.go` belongs at `services/internal/auth/auth.go`. "Copy from reference" means copy the file, then change it only where the task needs it. If a reference file turns out to be wrong, fix the copy and record why in `progress.md`. Ignore `docs/reference/native-later/` for now.

**For every step that builds screens** (4 to 11):

- Follow `docs/UI_GUIDE.md` Part 1.
- Add each new screen to `app/e2e/pages.ts`.
- "Quick audit passes" means: against the production build, `AUDIT=quick npx playwright test audit --project chromium` has no failures, **and** you looked at the screenshots and fixed what looked wrong.

**On a real phone.** Browsers allow location only on `localhost` or HTTPS, so `http://192.168...` will not do.

- Android: connect by USB, open `chrome://inspect` on the computer, and forward ports 8081, 8000 and 54321. The phone can then open `http://localhost:8081`.
- iPhone: needs an HTTPS address, so use a tunnel or the pilot site from Step 14. Ask the user before opening a tunnel.

---

## Step 1: Project setup

**Goal:** the folders, the empty website, the empty Go module and CI all exist and pass.

**Read:** `docs/ARCHITECTURE.md`, all of it, this one time.

**Needs from the user:** Node.js, Go, Docker Desktop and Git, installed.

**Tasks**

- **1.1 Check tools.** Run `node -v`, `go version`, `docker version` and `git --version`. If one is missing, stop and tell the user what to install.
- **1.2 Create the website.** `npx create-expo-app@latest app --template default@sdk-58`. Remove the template's demo screens and leave one start screen.
- **1.3 Create the services.** Copy `docs/reference/services/` to `services/`.
- **1.4 Create the Supabase folder.** `npx supabase init`.
- **1.5 Settings files.** Copy `.env.example`, `app/.env.example` and `compose.yaml` from reference. Ignore `.env`, `.env.local`, `.env.*.local`, `supabase/signing_keys.json`, `node_modules`, `dist`, and `shots*`, `report`, `results` and `.auth` under `app/e2e/` in Git.
- **1.6 CI.** Add `.github/workflows/ci.yml` for pull requests, on the same Node version the user has. App job: `npm ci`, `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `npx expo export -p web`. Services job: `go vet ./...` and `go build ./...`. Step 2 adds the database tests.
- **1.7 README.** Short: what this is, how to run it, and links to the guide and `progress.md`.

Final layout:

```text
app/src/app/            pages: (auth), (customer), (owner), garages/[id]
app/src/components/     shared interface parts
app/src/features/       booking, garage, review ...
app/src/lib/            api, supabase, location, money
app/e2e/                screen checks and browser tests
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

## Step 4: Website foundation and design system

**Goal:** one design system, navigation for both roles, a connection to the API, and an automatic check of every screen.

**Read:** `docs/UI_GUIDE.md` Part 1, `docs/reference/app/`, and PRD 22, 23.4 and 26.7.

**Needs from the user:** a logo if there is one. Without it, make a simple purple "P" mark and say so.

**Tasks**

- **4.1 Packages.** In `app/`:

  ```bash
  npx expo install expo-location expo-image-picker expo-image-manipulator \
    @react-native-async-storage/async-storage @supabase/supabase-js \
    @tanstack/react-query @vis.gl/react-google-maps react-hook-form zod
  npm i -D @types/google.maps @playwright/test @axe-core/playwright
  npx playwright install chromium webkit
  ```

  Remove template packages that nothing uses.

- **4.2 Page shell.** Copy `src/app/+html.tsx` and `public/manifest.json` from reference, and create the 192 and 512 px icons. Set the name, title and description. Do not add a service worker: a wrong cache would keep testers on an old version.
- **4.3 Theme.** `theme.ts` holds colours, text sizes, spacing, corners, layers and animation times from the UI guide. No such values anywhere else.
- **4.4 Shared parts.** Button, IconButton, Input, Select, Chip, Card, StatusBadge, Sheet, ConfirmDialog, Toast, Skeleton, EmptyState, ErrorState, OfflineBar and BottomBar. Build Sheet and BottomBar with most care: scroll lock, focus, Back button, safe area.
- **4.5 Parts page.** A development-only page at `/dev/parts` that shows every part in every state, including long text. Show it only when `EXPO_PUBLIC_SHOW_PARTS=1` is set at build time, as it is for local audits and CI. Never set it on the pilot or public site.
- **4.6 Data.** Copy `supabase.ts` and `api.ts` from reference. Set up TanStack Query. Load all server data through it.
- **4.7 Money and time.** `formatBDT()` takes the API's text and never does arithmetic on it. `formatDhaka()` shows times in Asia/Dhaka whatever the phone's setting. Test both.
- **4.8 Navigation.** Route groups `(auth)`, `(customer)` and `(owner)`. Five bottom tabs per role as in PRD 23.4, and a sidebar from 1024 px. Every screen has its own address, a page title, and works after a reload.
- **4.9 Screen checks.** Copy `playwright.config.ts` and `e2e/` from reference. Add the parts page and the tab screens. Run the quick audit in CI.

**Verify**

- [ ] `npx tsc --noEmit`, `npx expo lint` and `npx expo export -p web` succeed
- [ ] Quick audit passes for the parts page and both tab sets
- [ ] With a sheet open: the page behind does not scroll, and Escape, backdrop and Back all close it
- [ ] With reduced motion on, nothing slides or scales
- [ ] No `$` amount, and no colour or z-index value outside `theme.ts`
- [ ] The first page's compressed JavaScript is recorded in `progress.md` and is under 550 KB

---

## Step 5: Sign-in, roles and profile

**Goal:** customers and owners can register, sign in and manage their profile and vehicles.

**Read:** `supabase/migrations/*_account.sql`, `docs/UI_GUIDE.md` Part 1, and PRD 10.1, 10.2, 24.1 and 26.1.

**Needs from the user:** in the Supabase dashboard of the dev project, add the website's address to the allowed redirect addresses.

**Tasks**

- **5.1 account-service.** `GET` and `PATCH /v1/me`, and full create, read, update and delete on `/v1/vehicles`. Add it to `compose.yaml`.
- **5.2 Auth pages.** Register (name, email, password, optional phone, role, consent), login, forgotten password, reset password, email confirmation. Pass `full_name`, `phone` and `role` in `options.data`. The database creates the profile. Emails are often opened on another device or inside a mail app, so every link must give a clear result there too.
- **5.3 Guests.** Browsing and search need no account (PRD 7.4). Ask for sign-in at the moment of booking, and return to the same booking afterwards.
- **5.4 Session.** Restore it on load without a flash of the login page, refresh it, and return to login when it ends. Clear cached data on sign-out.
- **5.5 Route protection.** Each group's layout redirects the wrong role. This is only for convenience. The services enforce it with `RequireRole`.
- **5.6 Profile, settings and vehicle pages.**
- **5.7 Test accounts.** A script that creates one customer and one owner locally and saves their sign-in for the audit in `e2e/.auth/`. Refuse to run against production.

**Verify**

- [ ] Register, confirm, sign in, reload and sign out all work in a browser
- [ ] Go tests: one user cannot read or change another's vehicle, and `role` cannot be changed through `PATCH /v1/me`
- [ ] A customer opening an owner page is redirected, and calling an owner endpoint gets 403
- [ ] Every message in PRD 26.1 appears in the right case
- [ ] Quick audit passes for all auth, profile and vehicle pages

---

## Step 6: Garage management

**Goal:** an owner can create, edit, open and close a garage from a phone, with a photo and an exact position.

**Read:** `supabase/migrations/*_garage.sql`, `docs/UI_GUIDE.md` Part 1, and PRD 12 and 26.2.

**Needs from the user:** nothing. The map picker gets its real key in Step 7, so build it with a manual position until then.

**Tasks**

- **6.1 garage-service.** Create, list mine, read one, update, open or close, and list amenities. "Delete" sets `is_active = false`, so old bookings keep their garage. Translate `PL005` into a clear message.
- **6.2 Images.** From the camera or the gallery. Turn the photo upright, and make two sizes in the browser: about 1600 px, and 480 px for lists. Phone photos can be over 10 MB, so show progress and allow a retry. Upload to `garage-images/<user id>/<random>.webp` or `.jpg`. The service accepts only a path that starts with the caller's ID.
- **6.3 One form for create and edit.** Sections A to G in PRD 12, as short steps on phones and one page on desktop. Keep a draft in the browser until it is sent. Edit fills in every field, including the photo. Return to the garage list after saving.
- **6.4 Location picker.** Full screen on phones. Start at the saved position, or the centre of Dhaka (23.8103, 90.4125). Tap, drag, or "Use my location". Never move a pin the owner has placed.
- **6.5 Owner's garage list.** The card in PRD 19.6.

Google allows positions from Places or Geocoding to be stored for 30 days at most. Use address search only to move the map. Save the pin the owner places and the address the owner types.

Accept `24:00` as a closing time. Overnight hours are not supported.

**Verify**

- [ ] Go tests: another owner's update returns 404, a customer's create returns 403, and a foreign image path is refused
- [ ] In a browser at 390×844: create with a photo, reload halfway, finish, edit, close and reopen a garage
- [ ] The Edit button opens a filled form, not the home page
- [ ] An empty description saves as null
- [ ] Capacity cannot go below existing bookings
- [ ] Quick audit passes for every form step, the picker and the garage list

---

## Step 7: Map, location and discovery

**Goal:** a customer finds a suitable garage near them in a phone browser.

**Read:** `docs/reference/app/src/components/map/`, `docs/reference/app/src/lib/useMyLocation.ts`, `services/internal/garage/`, `docs/UI_GUIDE.md` Part 1, PRD 13 and 14, and Cost in `docs/ARCHITECTURE.md`.

**Needs from the user:** a Google Cloud project with billing, and:

1. Enabled: Maps JavaScript API, Places API (New), Geocoding API.
2. Two keys: one for the website, limited to its addresses and to Maps JavaScript; one for the server, limited to its IP address and to Places and Geocoding.
3. A map ID for the website.
4. Daily quotas of about 320 for each paid product, and a budget alert. An alert alone does not stop spending.

**Tasks**

- **7.1 Search endpoint.** `GET /v1/garages/search?lat=&lng=&radius=5000&from=&to=&vehicle=car`, open to guests, built on `search.sql`. Add filters for price and amenities. Limit the radius and check every input.
- **7.2 Cache.** Store results in Redis for 15 to 30 seconds, keyed by rounded position, radius, period, vehicle and filters. If Redis fails, query the database.
- **7.3 Search page.** Opens on the **list**. The period is always visible and defaults to the next hour. Filters open in a sheet. Filters and position live in the address, so Back and sharing work.
- **7.4 Garage card.** Price, spaces left and distance at a glance. Used in search, home and recommendations.
- **7.5 Map view.** Copy `GarageMap.tsx`. Load its code only when the user opens the map, and keep that one map mounted, because every new map is billed. Purple is available, red is full, deep purple is selected. Reload about 400 ms after the map stops moving. Add clustering for crowded areas. From 1024 px, show list and map side by side. If the map cannot load or the quota is used up, the list still works and says so.
- **7.6 Location.** Copy `useMyLocation.ts`. Explain why before the browser asks. Follow the user only while the search is open, and only after they tap. If they refuse, offer an area search and explain how to allow it later. Never store or log a customer's position.
- **7.7 Garage sheet and page.** The content in PRD 13.3 with **Book Now** in a fixed bar. Directions open `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>`, which needs no key.
- **7.8 Text search.** Match garage names and areas in the database first. Call Places, through garage-service with session tokens, only when nothing matches.
- **7.9 Recommendations.** Use `score.go`. Show Nearest, Cheapest, Best rated and Best match, each with its reason. Do not call it AI.
- **7.10 Picker.** Connect the Step 6 location picker to the real map.

**Verify**

- [ ] Go tests: a full garage reports 0 spaces, closed and suspended garages are left out, and ranking handles equal prices and unrated garages
- [ ] With 5,000 generated garages, `explain analyze` shows the geographic index in use, and search takes well under 2 seconds
- [ ] In a browser: list, map, pins, sheet, filters, Back, and denied location still leaves a usable search
- [ ] The network log shows no Google Maps request until the map is opened, and only one map load per visit
- [ ] Quick audit passes for search list, search map, open sheet and garage page
- [ ] On a real Android phone: location works, and map and sheet gestures do not fight (the user checks this)

---

## Step 8: Booking

**Goal:** a customer can reserve, view and cancel. Bookings expire and complete by themselves.

**Read:** `supabase/migrations/*_booking.sql`, `services/internal/booking/`, `docs/reference/app/src/lib/useLiveBookings.ts`, `docs/UI_GUIDE.md` Part 1, and PRD 15, 17, 19.3 and 26.4.

**Needs from the user:** confirm the first five defaults under Decisions in `progress.md`.

**Tasks**

- **8.1 Endpoints.** Add to booking-service: my bookings by tab, one booking, and an owner's bookings with only the customer's name, vehicle number and times. Get the name and vehicle through a view made for this.
- **8.2 Quote.** An endpoint that returns billable hours, total and spaces left for a period. The app shows it, but the price is fixed only when the booking is created.
- **8.3 Booking form.** Quick choices first, then date, start and end, vehicle, quote, confirm. The booking bar at the bottom always shows the total. Keep the choices in the address, so Back and reload lose nothing. Create a random key when the form opens and send it as `Idempotency-Key`, so a retry never books twice.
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

The sweep in booking-service moves bookings along every 15 seconds. Do not add timers to the website that change a status.

**Verify**

- [ ] 40 parallel requests for 2 spaces create exactly 2 bookings, through the HTTP API with two copies running
- [ ] Every row of PRD 28.4 has a test that passes
- [ ] An unpaid booking expires with the website closed, and its space is free at the deadline
- [ ] Sending the same key twice returns the same booking
- [ ] One customer cannot view or cancel another's booking
- [ ] In a browser at 390×844: book, see the countdown, cancel, and see the space return
- [ ] Quick audit passes for the booking form, confirmation, my bookings and the owner's bookings

---

## Step 9: Payment

**Goal:** a booking is confirmed only after the server has checked the money with SSLCommerz.

**Read:** `services/internal/payment/`, `OnEvent` in `services/internal/booking/store.go`, PRD 16 and 26.5, and the current [SSLCommerz docs](https://developer.sslcommerz.com/doc/v4/).

**Needs from the user:** the **refund rules** (what share is returned, and until when), and sandbox `SSLCZ_STORE_ID` and `SSLCZ_STORE_PASSWORD` in `.env`. Without the rules, do everything except 9.6 and mark the step Partial. Never invent refund percentages.

**Tasks**

- **9.1 Start a payment.** `POST /v1/payments` takes a booking ID. Read the amount from `payment.v_payable_booking`, insert the payment, and open a gateway session with the payment's ID as `tran_id`. Return the page address.
- **9.2 Return addresses.** SSLCommerz returns the customer with a form POST, which a page of the website cannot receive. Point the success, fail and cancel addresses at payment-service, and answer with a 303 redirect to `/payment/<id>` on the website. These endpoints never change a payment.
- **9.3 Server notice (IPN).** `POST /v1/payments/ipn/sslcommerz`, with no user token. Save the raw notice in `payment_events`, call `Verify`, then `MarkPaid`. Repeats change nothing.
- **9.4 Confirm.** Booking-service receives `payment.succeeded`. Test the whole path through Redis.
- **9.5 Catch missed notices.** Every few minutes, look up payments pending for over 5 minutes with the transaction query.
- **9.6 Refunds.** Handle `booking.unfulfillable` with a full refund, and `booking.cancelled` by the user's rules. Refund each payment at most once. Keep a list of failures for a person to handle.
- **9.7 Website.** Go to the payment page in the same tab, because phone browsers block new windows. The user may return signed in, after a reload, or never. On return, show "Payment is being verified" until the booking changes. Never show success because of the redirect. Label sandbox payments "Test payment".

Limits: SSLCommerz accepts ৳10 to ৳500,000. Use sandbox keys until Step 15. The live refund API works only from an IP address registered with them. A real sandbox notice needs a public address, so use a tunnel, and ask the user before opening one.

**Verify**

- [ ] Tests with a fake gateway: success, failure, wrong amount, wrong currency, risky, repeated notice, gateway down
- [ ] Late payment confirms if a space is free, and is refunded if not
- [ ] A second payment for the same booking is refunded once
- [ ] A forged notice and a forged success redirect both change nothing
- [ ] A real sandbox payment confirms a booking (needs the tunnel)
- [ ] Closing the payment page, going back, and paying after a long wait all end in a clear state
- [ ] Quick audit passes for the payment pages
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

The database calculates averages and counts. Do not calculate them in Go or the browser.

**Verify**

- [ ] Every row of PRD 28.6 has a test or a browser check that passes
- [ ] Quick audit passes with the review sheets open
- [ ] `/v1/bookings/{id}/review` reaches garage-service, and other booking paths still reach booking-service

---

## Step 10B: Pay at the garage

**Goal:** a driver can book now and pay the owner directly at the garage, and the website can run without SSLCommerz.

**Read:** `supabase/migrations/20261229000004_booking.sql`, the reviews part of `*_reviews_payments.sql`, `20261231000002_payments.sql`, `Sweep` and `OnEvent` in `services/internal/booking/store.go`, and PRD 15 and 16.

**Needs from the user:** nothing. The rules below are defaults, so say which one should be different.

**Rules**

- The driver pays by cash, bKash or Nagad, straight to the owner. The website never touches this money, takes no share of it and makes no refund of it.
- Each owner turns it on or off for each garage. It is off until they do.
- A driver can have one booking at a time that is still to be paid at a garage.
- The space is given free 30 minutes after the start, or at the end if that is sooner, unless the owner pressed "Driver is here" or "Payment received". That is a no-show.
- After 2 no-shows in 90 days, a driver can only pay online.

**Tasks**

- **10B.1 Database.** In a new migration: a switch on the garage, a `payment_method` (`online` or `garage`) on the booking that cannot change later, the time the owner said the driver is here, and the time of a no-show. Add the payment status `paid_at_garage`. `paid` keeps its meaning: SSLCommerz confirmed the money. Let `guard_booking` confirm a booking that is not paid only when its method is `garage` and the garage allows it. Enforce one open booking for each driver, and the no-show limit, in the database too.
- **10B.2 Booking.** `POST /v1/bookings` takes the method. A garage booking is confirmed at once, with no payment deadline to count down. It cannot be paid online: keep it out of `payment.v_payable_booking`. Cancelling before the start is free and asks for no refund.
- **10B.3 Owner's buttons.** "Driver is here" and "Payment received", for bookings of the owner's own garages only, with ownership in the SQL. "Payment received" asks first, naming the amount, sets `paid_at_garage`, and records who pressed it and when. It works until 24 hours after the end. A second press changes nothing.
- **10B.4 When time passes.** `Sweep` frees the space of a no-show, and stays safe with several copies running. A booking whose driver came is completed at its end, also when no payment was recorded: show "Payment not recorded", never "Paid".
- **10B.5 Website, driver.** The booking form asks "Pay now" or "Pay at the garage", with the amount and the 30-minute rule in plain words. The booking says "Pay ৳X at the garage" until the owner records it, then "Paid at the garage".
- **10B.6 Website, owner.** The switch in the garage form, and the two buttons on upcoming, active and recent bookings.
- **10B.7 Without SSLCommerz.** When its keys are missing, the API says that online payment is not available, the form offers only the garage, and a garage that does not allow it says so before the driver fills in the form.
- **10B.8 Reviews.** A completed booking can be reviewed when it is `paid` or `paid_at_garage`.

An owner who forgets a button could lose a space that is in use, so make both buttons easy to find. Step 11 reminds the owner.

**Verify**

- [ ] No owner button, request or event except `payment.succeeded` can set `paid`
- [ ] 40 parallel garage bookings for 2 spaces: exactly 2 succeed. Two at once by one driver: exactly 1
- [ ] A no-show frees the space after 30 minutes, for a short booking at its end, and never after "Driver is here"
- [ ] The third booking after 2 no-shows is refused with a clear message, and paying online still works
- [ ] Another owner, a customer and a guest cannot press the owner's buttons
- [ ] A garage booking never starts a payment or a refund, and every payment test of Step 9 still passes
- [ ] With no SSLCommerz keys, a driver can book, park, be recorded as paid, and write a review
- [ ] Quick audit passes for the booking form, the booking page, the owner's bookings and the garage form

---

## Step 11: Home, dashboards and notifications

**Goal:** both roles see what needs attention, and hear about it in time.

**Read:** `docs/UI_GUIDE.md` Part 1, and PRD 17, 19 and 29.3.

**Needs from the user:** nothing. For email reminders, the email service from Step 14, if it is ready.

**Tasks**

- **11.1 notification-service.** Read booking events and write in-app notifications for the customer and the owner. Build `dedupe_key` from the event, the recipient and the type, so a repeat sends nothing twice.
- **11.2 Notification page.** Unread dot on the tab, live updates while the site is open, mark as read, and open the booking on tap.
- **11.3 Email.** A closed website cannot show a notification. So also send a short email for: booking confirmed, booking cancelled, refund made, and new booking for the owner. Put the sender behind one interface, and write to a log when no email service is set up.
- **11.4 Reminders.** Payment due in 5 minutes, booking starts in 30, booking ends in 15. For the owner: a driver who pays at the garage started 15 minutes ago and neither button was pressed. Safe with several copies running.
- **11.5 Customer home.** PRD 19.1 and 19.2, in the order given in the UI guide.
- **11.6 Owner dashboard and earnings.** PRD 19.4 and 19.5. What needs action comes first. Count only verified payments, less refunds. Show money paid at the garage as a separate sum, "recorded by you", and never add the two.
- **11.7 Admin endpoints.** With `RequireRole("admin")`: list and suspend garages and accounts, and list payments that need a person. Record every admin action in a table.

Browser push notifications and rewards are not in this plan.

**Verify**

- [ ] The same event delivered twice creates one notification and one email
- [ ] With two copies running, each reminder is sent once
- [ ] Owner earnings match a hand-made SQL sum, including a refund
- [ ] No owner response contains a customer's phone or email
- [ ] A suspended owner's garages leave the search
- [ ] Quick audit passes for both home pages, earnings and notifications, each with full and with empty data

---

## Step 12: Full mobile UI and speed audit

**Goal:** the whole website feels like one polished, quick product on a phone.

**Read:** `docs/UI_GUIDE.md`, all of it.

**Needs from the user:** 15 minutes with a real Android phone, and an iPhone if possible.

**Tasks**

- **12.1 Test data.** A script that fills the local database with realistic and awkward data: long names, no photos, full garages, 100 bookings, an empty account.
- **12.2 Complete the page list.** Every page, for guest, customer and owner, including sheets, errors and empty states.
- **12.3 Audit and fix.** Follow Part 2 of the UI guide, at all 11 sizes, in Chromium and WebKit. Work through the 11 key screens in 1.5 first.
- **12.4 One product.** Put the screenshots at 390×844 side by side. Make headers, cards, buttons, spacing and wording match.
- **12.5 Speed.** Lighthouse mobile on home, search, garage and booking. Compare with the targets in 1.8. Find the largest packages and photos, and fix the worst first.
- **12.6 Accessibility.** Keyboard only, visible focus, labels, contrast, text at 200% size.
- **12.7 Phone checklist.** A list of about 15 taps for the user to try on real phones, covering what a computer cannot show: thumb reach, keyboard, zoom, gestures, notch and the browser's own bars. Fix what they report.
- **12.8 Report.** Write `docs/UI_AUDIT.md`.

**Verify**

- [ ] The full audit passes at all 11 sizes in both browsers
- [ ] Every page was looked at by eye at 320, 390, 768 and 1366
- [ ] The speed targets are met, or the gap and the reason are in the report
- [ ] All functional tests, types, lint and the build pass after the fixes
- [ ] The report has every heading in 2.5, and says which real phones were used, if any

---

## Step 13: Full functional testing

**Goal:** proof for every requirement before real people use it.

**Read:** PRD 25, 28 and 32.

**Needs from the user:** nothing.

**Tasks**

- **13.1 Coverage list.** Create `docs/TEST_REPORT.md` with every row of PRD 28.1 to 28.7, the test or check that proves it, and its latest result. Write the missing tests.
- **13.2 Whole journeys.** Playwright at 390×844 and 1366×768: register, search, book, pay with a fake gateway, cancel and review; and as an owner: create a garage, receive a booking, see earnings.
- **13.3 Permissions.** Two customers and two owners. Call every endpoint for another account's data, and expect 403 or 404 every time.
- **13.4 Failures.** Stop Redis, one service copy and the gateway mock in turn. Nothing may be lost, doubled or wrongly confirmed.
- **13.5 Weak network.** Slow connection, connection lost while booking, double taps, two tabs, Back in the middle of a payment.
- **13.6 Load.** k6 on search and booking, against the targets in PRD 25.1.
- **13.7 Security.** Run `/security-review`, `govulncheck ./...` and `npm audit`. Search the whole Git history for secrets.

**Verify**

- [ ] Every must-have (P0) item in PRD 32 is Passed in `docs/TEST_REPORT.md`, or listed there as not done, with the reason
- [ ] CI is green on `main`

---

## Step 14: Pilot with real users

**Goal:** invited people use the website on their own phones, and you learn what to fix.

**Read:** PRD 24.6, 24.7 and 30, and Cost in `docs/ARCHITECTURE.md`.

**Needs from the user:** a server with a **fixed outgoing IP address**, a domain, an email sending service, the invited testers, a contact address for problems, and approval of the pilot texts in 14.4. Also a decision on pilot payments: **test payments are recommended**, so no real money moves.

**These tasks cost money or reach real people. Show the plan and get a yes before each one.**

**Tasks**

- **14.1 Pilot site.** Its own address, such as `test.<domain>`, with its own Supabase project, database passwords and keys. Services by Docker Compose, HTTPS with Let's Encrypt, HTTP redirected, Redis and the Traefik dashboard not reachable from outside. Leave `SUPABASE_JWKS_URL` empty.
- **14.2 Website hosting.** The build uses `output: 'server'`, so it needs a Node server or Expo's hosting, where your own domain needs a paid plan. On the same server, run it in a container with Expo's Express adapter. Compress files, cache the hashed ones for a year, and never cache the HTML.
- **14.3 Email.** Connect the email service to Supabase Auth and to notification-service. Raise Supabase's sending limit. Register with a Gmail address and check that the message does not land in spam.
- **14.4 Honest texts.** A "Test version" label on every page, a short privacy notice, and pilot terms. With test payments, say clearly that no money is taken, give the test card details, and say whether the parking space is really reserved.
- **14.5 Invitation only.** Hide the site from search engines. Allow registration only with an invitation code, checked by the server.
- **14.6 Feedback.** A **Report a problem** button on every page. It sends the text, the page, the screen size and the browser, plus a photo if the user adds one. Never the position or other personal data without asking.
- **14.7 See what fails.** Record script errors and failed requests from browsers, and alert on failed sweeps, payments pending over 10 minutes, events unsent for over a minute, and error rate. Count searches, garage views, bookings started and bookings finished, without a tracking service.
- **14.8 Safety.** Daily database backup, one practised restore, and a practised return to the previous version. Write both in `docs/RUNBOOK.md`.
- **14.9 Tester guide.** One page in simple English and Bangla, with 5 tasks to try. The user approves the Bangla.

**Verify**

- [ ] The full audit and the journeys from Step 13 pass against the pilot address
- [ ] On a real Android phone and an iPhone over mobile data: register, find, book, pay, cancel (the user checks this)
- [ ] Location works on both phones, and a confirmation email arrives
- [ ] A problem report and a deliberate script error both arrive
- [ ] Without an invitation code, registration is refused by the server
- [ ] The map quotas are set

---

## Step 15: Learn, then open to everyone

**Goal:** the problems testers found are fixed, and the website is public with real payments.

**Read:** the feedback, `docs/RUNBOOK.md`, and PRD 30 and 37.

**Needs from the user:** the pilot has run for 2 weeks or so; live SSLCommerz keys, with the server's IP address registered with them; Supabase Pro for production; an approved privacy policy, terms and refund policy; and how long to keep financial records.

**These tasks affect real people and real money. Show the plan and get a yes before each one.**

**Tasks**

- **15.1 Findings.** Write `docs/PILOT_REPORT.md`: where people stopped between search and paid booking, the problems reported, on which phones, and how often. Keep names out. Agree with the user what to fix.
- **15.2 Fix.** Most harmful first. Add a test for each bug. Run the UI audit on every page that changed.
- **15.3 Account deletion.** Erase name, phone, vehicles and tokens, disable sign-in, and keep the financial records for the agreed time.
- **15.4 Production.** A separate environment from the pilot. Migrations run from CI after approval, before the new services start, and each must work with the old and the new code. Do not copy pilot accounts across without their consent.
- **15.5 Open.** Remove the test label, the invitation code and the search engine block. Add page titles, descriptions and a sharing image.
- **15.6 Real money.** Switch to the live gateway. One real payment and one real refund, made by the user.
- **15.7 Watch.** Check alerts, errors and payments every day for the first week.

**Verify**

- [ ] Every agreed problem is fixed or listed with a reason
- [ ] The full audit, the journeys and the security checks pass against production
- [ ] The real payment confirmed a booking, and the real refund arrived
- [ ] An alert fires when a service is stopped on purpose
- [ ] No secret starts with `EXPO_PUBLIC_`, and no test key is in production
- [ ] PRD 37 is reviewed line by line in `docs/TEST_REPORT.md`

**After this:** `docs/NATIVE_APPS_LATER.md`, when the user asks for it.
