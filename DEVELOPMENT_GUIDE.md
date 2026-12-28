# Parking Lagbe: Step-by-Step Development Guide

Android, iOS and web from one Expo codebase, with Go microservices, Redis, and PostgreSQL on Supabase.

Based on the Parking Lagbe PRD v1.0. Versions, prices and limits were checked on 28 December 2026. References like "PRD 15.6" and "FR-043" point to the PRD.

**How to use this guide.** Part A is the design and the decisions. Part B is the build, in order. Each step ends with a **Done when** line, so don't move on until it is true. Part C holds the full code that the steps refer to.

## Contents

- [Part A: Design](#part-a-design): [what differs](#a1-what-differs-from-the-prd-and-the-brief), [architecture](#a2-architecture), [versions](#a3-versions), [decisions](#a4-decisions-to-confirm), [cost](#a5-cost)
- [Part B: Build](#part-b-build)
  - [Step 0: Accounts and tools](#step-0-accounts-and-tools)
  - [Step 1: Repository](#step-1-repository)
  - [Step 2: Database](#step-2-database)
  - [Step 3: Go services, Redis and gateway](#step-3-go-services-redis-and-gateway)
  - [Step 4: Expo app](#step-4-expo-app)
  - [Step 5: Sign-in and roles](#step-5-sign-in-and-roles)
  - [Step 6: Garage management](#step-6-garage-management)
  - [Step 7: Map, location and discovery](#step-7-map-location-and-discovery)
  - [Step 8: Booking](#step-8-booking)
  - [Step 9: Payment](#step-9-payment)
  - [Step 10: Reviews](#step-10-reviews)
  - [Step 11: Dashboards and notifications](#step-11-dashboards-and-notifications)
  - [Step 12: Testing](#step-12-testing)
  - [Step 13: Deployment](#step-13-deployment)
  - [Timeline](#timeline)
- [Part C: Code](#part-c-code)
- [Sources](#sources)

---

# Part A: Design

## A1. What differs from the PRD and the brief

| Topic | PRD | This guide | Why |
| --- | --- | --- | --- |
| Web app | Separate Next.js app | The same Expo app, exported for web | You asked for Android, iOS and web from React with Expo. The repository is empty, so no Next.js code is lost. |
| Backend | Supabase functions | Go microservices | Your choice. Supabase still provides PostgreSQL, sign-in, file storage and realtime. |
| Map | OpenStreetMap and Leaflet | Google Maps | Your choice. Do not mix the two: Google's terms forbid showing Places, Geocoding or Routes results on a non-Google map. |
| Available spaces | Total minus all overlapping bookings (15.7) | Total minus the **peak** number in use at one moment | The PRD formula rejects valid bookings. With 2 spaces, bookings at 10–11 and 11–12 both overlap a 10–12 request, so it gives 0 left, although 1 space is free throughout. |
| Payment deadline | Booking start time (16.5) | 15 minutes after booking, or the start time if sooner | With the PRD default, someone can hold a space for days without paying. It is one setting, `PAYMENT_HOLD`. |

Two parts of the brief need a plain correction:

- **Redis does not balance load.** It stores data in memory. A gateway (Traefik here) spreads requests across copies of each Go service. Redis is what makes several copies safe: rate limits, caches and events live in it, not in one copy's memory.
- **Google Maps is not entirely free.** The native map on Android and iOS has unlimited free use. The web map and address search have a monthly free allowance, then cost money, and production use needs a Google Cloud billing account. See [A5](#a5-cost). The user's live position comes from the phone's GPS through `expo-location`, which costs nothing.

## A2. Architecture

```text
      Expo app (Android, iOS, web)
        |                     |
        | business API        | sign-in, image upload, realtime
        v                     v
  Traefik gateway         Supabase
   (load balancing)       (Auth, Storage, Realtime)
        |                     ^
        v                     |
  +---------+--------+---------+---------+--------------+
  | account | garage | booking | payment | notification |   Go, 1..n copies each
  +---------+--------+---------+---------+--------------+
        |                          |
        v                          v
  Supabase PostgreSQL            Redis
  (one schema per service)       (events, cache, rate limits)
```

| Service | Owns | Main endpoints |
| --- | --- | --- |
| account | profiles, vehicles | `GET/PATCH /v1/me`, `/v1/vehicles` |
| garage | garages, images, amenities, reviews, search | `/v1/garages`, `/v1/garages/search`, `/v1/garages/{id}/reviews` |
| booking | bookings, status history, expiry and completion | `/v1/bookings`, `/v1/owner/bookings` |
| payment | payments, gateway callbacks, refunds | `/v1/payments`, `/v1/payments/ipn/sslcommerz` |
| notification | in-app notifications, push tokens | `/v1/notifications`, `/v1/push-tokens` |

**Rules that keep this correct**

1. **PostgreSQL is the source of truth** (BR-020). Redis can be wiped without losing a booking or a payment.
2. **The database refuses overbooking.** A trigger takes a lock for that garage and checks capacity, so no service, bug or script can skip it.
3. **Each service has its own schema and its own database login.** What another service may read is published as a view or a function. Foreign keys do cross schemas, because all schemas share one database. If you later move a service to its own database, replace those keys with events.
4. **Services tell each other about changes through events.** A service writes the event to an `outbox` table in the same transaction as the change, and a relay copies it to a Redis Stream. An event is therefore never lost, but it can arrive twice, so every consumer must accept repeats.
5. **The app never touches business tables directly.** It uses Supabase only for sign-in, image upload and realtime.

**A caution about microservices.** Five services are more work to run than one. The steps below add them one at a time as features need them, so you start with two. If the team is one or two people, you can run several services' routes in one Go program first. The schemas and events stay the same, so splitting later is easy.

### What Redis is used for

| Use | How | If Redis is down |
| --- | --- | --- |
| Events between services | Redis Streams with one consumer group per service | Events wait in the outbox tables |
| Rate limits | Counter with an expiry, shared by all copies | Requests are allowed |
| Search cache | Results for 15–30 seconds, keyed by rounded position, radius, vehicle type and time | Query PostgreSQL |
| Reference data cache | Amenities for 1 hour | Query PostgreSQL |

Never decide whether a space is free from the cache. The cache only draws the map.

## A3. Versions

| Tool | Version | Note |
| --- | --- | --- |
| Node.js | 24 LTS | Expo SDK 58 needs 22.13+, 24.3+ or 26+ |
| Expo SDK | 58 | React Native 0.88.2, React 19.3.0. SDK 59 is in beta and expected in early January 2027. Start on 58 and upgrade after the MVP. |
| react-native-maps | 1.29.11 | The version Expo SDK 58 recommends |
| @vis.gl/react-google-maps | 1.10 | Web map only |
| Go | 1.27.5 | |
| pgx / go-redis / chi | 5.14.1 / 9.24.1 / 5.5.0 | Database, Redis and routing |
| golang-jwt / keyfunc | 5.4.0 / 3.9.2 | Checks Supabase sign-in tokens |
| Traefik | 3.8 | Gateway |

Don't use `expo-maps` here. On iOS it supports only Apple Maps.

Install Expo packages with `npx expo install`, never plain `npm install`, so versions match the SDK. This avoids the Expo Go and Metro errors listed in PRD 33.

## A4. Decisions to confirm

PRD section 36 leaves these open. The guide uses the default shown, and each is cheap to change now and costly after launch.

| Decision | Default used here |
| --- | --- |
| Billing | Round up to the next hour |
| Payment deadline | 15 minutes, never later than the start |
| Overnight schedules | Not supported. A garage can close at 24:00, and a booking stays within one day. |
| One account, two roles | No. One role per account. |
| Garage approval by admin | Not required, but an admin can suspend a garage |
| Payment gateway | SSLCommerz first, because one integration covers cards and mobile wallets |
| Amenities | Normalised tables |
| Repository | One repository for everything |
| **Refund percentages** | **No default. The PRD says not to build these until approved, so decide before Step 9.** |

## A5. Cost

**Google Maps** (global price list, updated 16 December 2026). Each allowance resets monthly and is shared by all projects on one billing account.

| Used for | Product | Free each month | Then, per 1,000 |
| --- | --- | --- | --- |
| Map on Android and iOS | Maps SDK, without a map ID | Unlimited | Free |
| Map on web | Dynamic Maps | 10,000 loads | $7.00 |
| Address suggestions | Autocomplete Requests | 10,000 | $2.83 |
| Position of a chosen address | Place Details Essentials | 10,000 | $5.00 |
| Address from a map pin | Geocoding | 10,000 | $5.00 |

To stay inside the free allowance:

- **Do not set a map ID on Android or iOS.** The unlimited price applies only without one. The web map does need one.
- **Set daily quotas in Google Cloud.** A budget alert only sends an email and does not stop spending. A quota stops requests. About 320 a day keeps you under 10,000 a month.
- Search your own garages and areas first, and call Google only when nothing matches.
- Measure distance with PostGIS, not the Routes API.
- For directions, open the Google Maps app with a link. That needs no API key: `https://www.google.com/maps/dir/?api=1&destination=23.82,90.39`
- On the web, keep one map mounted. Each new map counts as a load.

**Supabase.** Free gives 500 MB of database, 1 GB of files, 50,000 monthly users, 200 realtime connections and no backups, and it pauses a project after one week without activity. That suits development. Use Pro, from $25 a month, for production: 8 GB, daily backups, 500 realtime connections, no pausing.

**Stores.** An Apple Developer account and a Google Play developer account are both paid. Check the current fees when you register.

---

# Part B: Build

## Step 0: Accounts and tools

1. Install Node.js 24, Go 1.27, Docker Desktop, Git and Android Studio. On Windows, turn on WSL 2 for Docker.
2. Create accounts for Supabase, Expo, Google Cloud and the SSLCommerz sandbox.
3. **Apply for the live SSLCommerz merchant account now.** Approval depends on them and can hold up the launch.
4. In Supabase, create two projects: `parking-dev` and `parking-prod`. Pick the region with the lowest delay from Dhaka, usually Singapore or Mumbai, and host the Go services in the same city.
5. iOS from Windows: Xcode runs only on macOS, so build iOS in the cloud with EAS Build and test on a real iPhone. This needs the Apple Developer account.

**Done when** `node -v`, `go version` and `docker version` all work.

## Step 1: Repository

```text
parking-lagbe/
├── app/                      # Expo app for Android, iOS and web
│   └── src/
│       ├── app/              # screens; file names are routes
│       │   ├── (auth)/       # login, register, forgot-password
│       │   ├── (customer)/   # home, map, bookings, notifications, profile
│       │   ├── (owner)/      # dashboard, garages, bookings, earnings, profile
│       │   └── garages/[id]/ # index.tsx and edit.tsx
│       ├── components/
│       ├── features/         # booking, garage, review ...
│       └── lib/              # api, supabase, location, money
├── services/                 # one Go module
│   ├── cmd/                  # account, garage, booking, payment, notification
│   ├── internal/             # auth, platform, and one folder per service
│   └── Dockerfile
├── supabase/migrations/      # the only way the database ever changes
├── docs/
├── compose.yaml
└── .env.example
```

1. Create the folders:

   ```bash
   npx create-expo-app@latest app --template default@sdk-58
   mkdir -p services docs
   cd services && go mod init parkinglagbe && cd ..
   npx supabase init
   ```

2. Add `.env`, `.env.*.local`, `node_modules` and `dist` to `.gitignore`. Commit `.env.example` with names and no values.
3. Protect `main`. Work on short branches and merge through pull requests.
4. In CI, run on every pull request: `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `go vet ./...` and `go test -race ./...`.

**Settings**

| Name | Where | Secret |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | app | No |
| `EXPO_PUBLIC_API_URL` | app | No |
| `EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY`, `EXPO_PUBLIC_GOOGLE_MAPS_WEB_MAP_ID` | app | Public, so restrict the key |
| `GOOGLE_MAPS_ANDROID_KEY`, `GOOGLE_MAPS_IOS_KEY` | app build | Ends up in the app, so restrict it |
| `SUPABASE_URL`, `REDIS_URL`, `PAYMENT_HOLD` | services | No |
| `<SERVICE>_DATABASE_URL` | services | **Yes** |
| `SSLCZ_STORE_ID`, `SSLCZ_STORE_PASSWORD`, `GOOGLE_MAPS_SERVER_KEY` | services | **Yes** |

Anything that starts with `EXPO_PUBLIC_` is readable by every user. Never put a secret there.

**Done when** the Expo template opens in a browser with `npx expo start --web`, and CI is green.

## Step 2: Database

### 2.1 Create the migrations

Run this once for each file in [C1](#c1-database-migrations), in order, and paste the SQL in:

```bash
npx supabase migration new foundation      # then account, garage, booking, reviews_payments, access
```

| File | Contents |
| --- | --- |
| 1 foundation | PostGIS, one schema and one login per service |
| 2 account | Profiles, vehicles, profile creation, role in the sign-in token |
| 3 garage | Garages, amenities, images |
| 4 booking | Bookings, capacity guard, status rules, history, events |
| 5 reviews_payments | Reviews, ratings, payments, notifications |
| 6 access | Permissions, row-level security, realtime and storage rules |

### 2.2 Apply them

```bash
npx supabase start          # local copy, needs Docker
npx supabase db reset       # applies every migration from scratch
npx supabase link --project-ref <dev-ref>
npx supabase db push        # applies them to the dev project
```

Never edit tables in the Supabase dashboard. A change that isn't in a migration will be missing in production.

### 2.3 Know what the database enforces

| Rule | Where | Error code |
| --- | --- | --- |
| No overbooking, even with simultaneous requests (FR-043) | `booking.guard_booking` | `PL004` |
| Garage active, booking inside opening hours in Dhaka time (BR-006) | `booking.guard_booking` | `PL002`, `PL003` |
| Price and times fixed once booked (BR-008), only legal status changes | `booking.guard_booking` | `PL001` |
| An owner cannot cut capacity below existing bookings (12.10) | `garage.guard_capacity` | `PL005` |
| Only a paid, completed booking can be reviewed, once (BR-014, BR-015) | `garage.guard_review`, unique key | `PL006`, `23505` |
| Nobody can sign up as admin | `account.handle_new_user` | becomes `user` |

Row-level security is on for every table. Each service login can reach only its own schema, and the app's own Supabase roles reach none.

### 2.4 Connect the services

1. Give each service login a long random password in the SQL editor, never in a migration:

   ```sql
   alter role svc_booking password '<from your password manager>';
   ```

2. Copy the **transaction pooler** address (port 6543) from the Connect dialog, and replace the user name:

   ```text
   postgresql://svc_booking.<project-ref>:<password>@<pooler-host>:6543/postgres?sslmode=require
   ```

   This pooler works over IPv4 and suits many small services. It does not support prepared statements, so the Go code turns them off ([C2](#c2-go-services)).

### 2.5 Turn on the role claim

In Supabase, open **Authentication → Hooks**, enable **Custom Access Token**, and choose `account.access_token_hook`. For local work, add this to `supabase/config.toml`:

```toml
[auth.hook.custom_access_token]
enabled = true
uri = "pg-functions://postgres/account/access_token_hook"
```

Under **JWT signing keys**, check that the project uses an asymmetric key (ES256). The Go services reject the old shared-secret type.

**Done when** `npx supabase db reset` finishes with no errors, and a new sign-up creates a row in `account.profiles`.

## Step 3: Go services, Redis and gateway

1. Add the libraries:

   ```bash
   cd services
   go get github.com/jackc/pgx/v5 github.com/redis/go-redis/v9 github.com/go-chi/chi/v5 \
          github.com/golang-jwt/jwt/v5 github.com/MicahParks/keyfunc/v3
   ```

2. Copy the shared code from [C2](#c2-go-services): `auth` (checks tokens), `platform` (database, events, rate limits).
3. Build the booking service from C2 first, even though its screens come later. It is the reference for the other four: `main.go` for start-up and shutdown, `http.go` for routes and errors, `store.go` for SQL.
4. Add the `Dockerfile` and `compose.yaml` from [C3](#c3-docker-and-gateway).
5. Start it with two copies and watch Traefik share the requests:

   ```bash
   docker compose up --build --scale booking=2
   ```

6. **Allow the web app to call the API.** Browsers block calls to another domain unless the server permits them. Add a Traefik `headers` middleware that allows your web address only, the methods `GET, POST, PATCH, DELETE`, and the headers `Authorization, Content-Type, Idempotency-Key`. Android and iOS are not affected, so this is easy to miss.

**Rules for every service**

- Take the user ID from the token, never from the request body.
- Put ownership in the SQL: `where id = $1 and owner_id = $2`. If no row matches, answer 404.
- Return errors as `{"code": "...", "message": "..."}` using the wording in PRD 26.
- Send money as text such as `"135.00"`, and do sums in PostgreSQL. Never use floating point for money.
- Keep no state in memory between requests, so that any copy can answer.
- Return lists in pages of 20 to 50.

**Done when** `POST /v1/bookings` without a token returns 401, and stopping one of the two copies causes no lasting errors.

## Step 4: Expo app

1. Install the packages:

   ```bash
   cd app
   npx expo install react-native-maps expo-location expo-notifications expo-image-picker \
     expo-image-manipulator expo-web-browser @react-native-async-storage/async-storage \
     @supabase/supabase-js @tanstack/react-query @vis.gl/react-google-maps react-hook-form zod
   npm i -D @types/google.maps
   ```

2. Rename `app.json` to `app.config.ts` so it can read keys from the environment. Keep the template's values and add:

   ```ts
   import type { ExpoConfig } from 'expo/config';

   const config: ExpoConfig = {
     name: 'Parking Lagbe',
     slug: 'parking-lagbe',
     scheme: 'parkinglagbe',
     ios: { bundleIdentifier: 'com.parkinglagbe.app' },
     android: { package: 'com.parkinglagbe.app' },
     web: { output: 'server' },
     plugins: [
       'expo-router',
       ['react-native-maps', {
         androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY,
         iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY,
       }],
       ['expo-location', {
         locationWhenInUsePermission: 'Parking Lagbe uses your location to show nearby parking.',
       }],
       'expo-notifications',
     ],
   };
   export default config;
   ```

3. Put the PRD 22.2 colours, spacing and font sizes in one `theme.ts`, and use only those values.
4. Build the shared parts once: Button, Input, Card, StatusBadge (text and icon as well as colour), Sheet (bottom sheet on phones, dialog on web), and the loading, empty, error and offline states from PRD 26.7.
5. Add `supabase.ts` and `api.ts` from [C4](#c4-expo-app). Every screen loads data through TanStack Query and `api()`.
6. Add one `formatBDT()` function and use it everywhere. No `$` anywhere in the app.
7. Make a development build. Expo Go cannot receive push notifications, and Google Maps on iOS needs your own key in the build:

   ```bash
   npx eas-cli@latest build --profile development --platform android
   ```

**Navigation**: five bottom tabs for each role (PRD 23.4). On wide screens, show the same links as a sidebar.

**Done when** the same start screen runs on an Android device, an iPhone and in a browser.

## Step 5: Sign-in and roles

*FR-001 to FR-014*

1. Register with name, email, password, role (customer or owner) and consent:

   ```ts
   await supabase.auth.signUp({
     email, password,
     options: { data: { full_name: fullName, phone, role } }, // 'user' or 'owner'
   });
   ```

2. The database creates the profile, so it works even while email confirmation is pending.
3. Build login, logout, forgotten password and session restore with Supabase Auth. Add `parkinglagbe://` and your web address to the allowed redirect addresses, or reset links won't open the app.
4. Protect routes with a layout file per group. `(owner)/_layout.tsx` sends anyone who isn't an owner away. This is only for convenience. The Go services do the real check with `RequireRole`.
5. Build **account-service**: read and edit the profile, manage vehicles.
6. Make the first admin by hand in the SQL editor: `update account.profiles set role = 'admin' where id = '...'`.

A changed or suspended role takes effect when the token refreshes, within an hour by default.

**Done when** a customer calling an owner endpoint gets 403, and signing up with `role: 'admin'` creates an ordinary customer.

## Step 6: Garage management

*FR-015 to FR-025*

1. Build **garage-service**: create, read, update, open or close, and archive. When an owner "deletes" a garage, set `is_active = false`, so past bookings keep their garage.
2. Build one form component and use it for both create and edit. This fixes the blank create page and the edit redirect listed in PRD 33. Use the sections in PRD 12.2 to 12.8.
3. **Image upload**: resize to about 1600 px, convert to JPEG or WebP, then upload to `garage-images/<user id>/<random>.webp` with Supabase Storage. Send the path to garage-service, which must check that it starts with that owner's ID.
4. **Location picker**: open at the saved position, or the centre of Dhaka (23.8103, 90.4125). The owner taps the map, drags the pin, or taps "Use my location". Never move a pin the owner has placed.
5. **Google's terms limit what you may store.** Positions returned by Places or Geocoding may be kept for 30 days at most. Use address search only to move the map near the place. Save the position where the owner puts the pin, and the address the owner types.
6. Read times as Dhaka time. Accept `24:00` as a closing time.

**Done when** an owner can create a garage with a photo and edit it, and another owner's attempt to edit it returns 404.

## Step 7: Map, location and discovery

*FR-026 to FR-037, PRD 13 and 14*

### 7.1 Google Cloud

1. Create a project and link a billing account. To try things before you have one, Google offers a Maps Demo Key that needs no billing. It has daily limits and covers the web map but not the Android and iOS SDKs.
2. Enable Maps SDK for Android, Maps SDK for iOS, Maps JavaScript API, Places API (New) and Geocoding API.
3. Create four keys, each limited to its own use:

   | Key | Limited to | APIs |
   | --- | --- | --- |
   | Android | Package name and SHA-1 | Maps SDK for Android |
   | iOS | Bundle ID | Maps SDK for iOS |
   | Web | Your web addresses | Maps JavaScript |
   | Server | Server IP address | Places, Geocoding |

   Add **two** SHA-1 values for Android: one from EAS and one from Google Play app signing. With only the first, the map is blank for people who install from the store.

4. Create a map ID for the web. Set the daily quotas from [A5](#a5-cost), and a budget alert.

### 7.2 Map

Copy `GarageMap.tsx` and `GarageMap.web.tsx` from [C4](#c4-expo-app). Both take the same props, and Expo picks the right file for each platform. Purple means available, red means full, deep purple means selected. Add marker clustering once an area shows more than about 100 pins.

Tapping a pin opens a sheet with the details in PRD 13.3 and a **Book Now** button.

### 7.3 Live location

`useMyLocation.ts` in C4 follows the user only while the map is open, and only after they tap "Use my location". If they refuse, the map stays usable, with search and manual positioning. Do not store customers' positions.

This is the customer's own position. The PRD has no tracking of cars or background location, and adding it would bring extra store review and privacy duties.

### 7.4 Search

`GET /v1/garages/search?lat=&lng=&radius=5000&from=&to=&vehicle=car` runs `search.sql` from [C2](#c2-go-services). It returns only garages that are open for the whole period, with the true number of spaces left. A geographic index keeps it fast.

- Default the period to now until one hour from now, and always show the period on screen.
- Reload when the user stops moving the map, after a pause of about 400 ms.
- Cache results for 15–30 seconds.
- On a garage page, listen to the realtime topic `garage:<id>`. Don't listen to every garage on the map, because each open app uses one of the 200 or 500 realtime connections.

### 7.5 Recommendations

`score.go` in C2 implements PRD 14.4: 50% distance, 30% price, 20% rating. It handles equal prices, and treats an unrated garage as average rather than bad. Show Nearest, Cheapest, Best rated and Best match, each with its reason. Call it "recommended", not "AI".

**Done when** garages appear on Android, iOS and web, denying location still leaves a usable map, and a full garage is red and can't be booked.

## Step 8: Booking

*FR-038 to FR-048, PRD 15 and 17*

1. Screen: choose date, start, end and vehicle. Show the billable hours and the total. The app may show an estimate, but the server's price is the one that counts.
2. Create a random key when the form opens, and send it as `Idempotency-Key`. If the phone loses signal and retries, the user gets the same booking, not a second one.
3. The server creates the booking as `pending_payment` and returns `payment_deadline`. Show a countdown.
4. **Status changes**, all enforced by the database:

   ```text
   pending_payment --paid--> confirmed --start--> in_progress --end--> completed
         |                       |
         |--deadline--> expired  |--cancel--> cancelled
         |--cancel----> cancelled
   ```

   A late payment can still turn `expired` into `confirmed`, but only if a space is free.

5. **Expiry and completion** run inside booking-service every 15 seconds (`Sweep` in C2). It is safe to run in every copy at once, and works when nobody has the app open (PRD 17.5). A lapsed booking frees its space at the deadline, even before the sweep runs.
6. Cancelling is allowed before the start time. Ask for confirmation, and show the amount paid and the refund rule.
7. "My Bookings" has the tabs and actions in PRD 19.3. Use `useLiveBookings.ts` from C4 to refresh it when something changes.

**Done when** 40 simultaneous requests for a garage with 2 spaces create exactly 2 bookings. The appendix code passed this test.

## Step 9: Payment

*FR-049 to FR-055, PRD 16*

**Settle the refund policy first** ([A4](#a4-decisions-to-confirm)).

1. **Start.** The app calls `POST /v1/payments` with the booking ID. Payment-service reads the amount from `payment.v_payable_booking`, inserts a `payments` row, and calls SSLCommerz with that row's ID as `tran_id`. It returns the payment page address.
2. **Pay.** Open that address with `expo-web-browser`. SSLCommerz sends the customer back with a form **POST**, which an app link can't receive. So point `success_url`, `fail_url` and `cancel_url` at payment-service, and have it answer with a 303 redirect to `parkinglagbe://payment/<id>` or to the web page.
3. **Verify.** SSLCommerz calls your IPN address, the server-to-server notice. Save the raw notice in `payment_events`, then call `Verify` from C2. It asks SSLCommerz directly and checks the status, transaction, amount, currency and risk flag. Never trust the redirect or the notice alone.
4. **Record.** `MarkPaid` updates the payment and writes a `payment.succeeded` event in one transaction. Repeated notices change nothing.
5. **Confirm.** Booking-service receives the event and confirms the booking. If the space is gone, or the booking was already paid, it sends `booking.unfulfillable`, and payment-service refunds that payment.
6. **Wait on screen.** After returning, show "Payment is being verified" until the booking changes. Never show success from the redirect.
7. **Catch missed notices.** Every few minutes, look up payments that have been pending for over 5 minutes with the SSLCommerz transaction query.

**Limits to plan for**

- SSLCommerz accepts ৳10 to ৳500,000 per payment. Set a minimum hourly price that respects this.
- The refund API works only from a public IP address registered with SSLCommerz. **Host the services somewhere with a fixed outgoing IP address.**
- The notice address must be public on port 80 or 443. Use a tunnel during development.
- Use sandbox keys everywhere except production, and show a clear "Test payment" label.

**Done when** the sandbox passes every row of PRD 28.5: success, failure, repeated notice, wrong amount, late payment and refund.

## Step 10: Reviews

*FR-056 to FR-063, PRD 18*

1. Add `POST /v1/bookings/{id}/review`, handled by garage-service. Give that path its own Traefik rule with a higher priority, because booking-service owns the rest of `/v1/bookings`.
2. The database checks eligibility and updates the average and count in the same transaction. Don't calculate them in Go.
3. Show **Write review** on every completed, paid booking with no review. Decide this from whether a review exists, not from a flag.
4. **View reviews** opens a sheet and does not leave the page.
5. With no reviews, show "No reviews yet", never 0 or 5 stars. Show a reviewer's first name only.

**Done when** adding and deleting a review both update the garage's rating, and a second review for the same booking is refused.

## Step 11: Dashboards and notifications

*PRD 19 and 29.3*

1. **Customer home**: search, active booking, pending payments, pending reviews, recommendations.
2. **Owner dashboard**: garages, spaces in use now, upcoming bookings, earnings, recent reviews. Count only money with payment status `paid`, less refunds.
3. An owner may see the customer's name, vehicle number and times, but not their phone number or email.
4. Build **notification-service**. It reads booking events and writes in-app notifications. Fill `dedupe_key` with the event ID, so a repeated event sends nothing twice.
5. **Push** goes through Expo's push service, which is free and allows 600 a second. Android needs Firebase credentials and iOS needs the Apple account. Check the delivery receipts, and remove tokens that are no longer valid.
6. Expo push doesn't cover the web, so there use in-app notifications with realtime.
7. Reminders: payment due in 5 minutes, booking starts in 30 minutes, booking ends in 15 minutes.
8. **Admin**: for the MVP, a few endpoints with `RequireRole("admin")` are enough: list and suspend garages and accounts, view payments that need attention. Record every admin action.

**Done when** a confirmed booking reaches the customer and the owner within a few seconds, once each.

## Step 12: Testing

| What | How | Must pass |
| --- | --- | --- |
| Capacity | Go test, 40 parallel bookings on 2 spaces, with `-race` | Exactly 2 succeed |
| Booking rules | Go tests on a real PostgreSQL, not mocks | PRD 28.4 |
| Payment | Sandbox, plus a fake gateway in Go tests | PRD 28.5 |
| Permissions | Two customers and two owners, each trying the other's data | Always 403 or 404 |
| Direct database access | Call the Supabase Data API with the publishable key | No business table is reachable |
| Events | Stop Redis for a minute, make bookings, start it again | Nothing lost, nothing doubled |
| App flows | Maestro on Android and iOS, Playwright on web | Search, book, pay, cancel, review |
| Load | k6 on search and booking | PRD 25.1: search under 2 seconds |
| Devices | A cheap Android phone on mobile data, an iPhone, Chrome, Safari | No blocked screen |
| Accessibility | Screen reader, contrast, keyboard on web | PRD 25.6 |

**Done when** every table in PRD 28 passes on a release build, not only a development build.

## Step 13: Deployment

1. **Services.** Start with one virtual server running Docker Compose. It gives you the fixed IP address that refunds need. Move to a managed container platform when one server is not enough.
2. **HTTPS.** Give Traefik a domain and a Let's Encrypt certificate, and redirect HTTP to HTTPS. Don't expose Redis or the Traefik dashboard to the internet.
3. **Redis.** Keep `appendonly` on and the policy at `noeviction`, because Redis holds events. If the cache grows, give it a separate Redis.
4. **Database.** Production on Supabase Pro. Run `npx supabase db push` from CI after approval, before the new services start. Make each migration work with both the old and the new code. Practise restoring a backup once before launch.
5. **Web.** Run `npx expo export -p web` and deploy the result. With `output: 'server'` it needs a server host, such as EAS Hosting. Use `output: 'static'` for a plain file host.
6. **Android and iOS.**

   ```bash
   npx eas-cli@latest build --profile production --platform all
   npx eas-cli@latest submit --platform all
   ```

   Release to internal testing and TestFlight first.
7. **Store requirements.** Have a privacy policy, a location explanation, the store privacy forms, and account deletion inside the app. Bookings and payments refer to the profile, so "delete" should erase the name, phone and vehicles, disable sign-in, and keep the financial records your accountant requires.
8. **Monitoring.** Alert on failed sweeps, payments pending over 10 minutes, unsent events older than 1 minute, error rate, and slow requests. Never log tokens, card data or the SSLCommerz password.

**Final check before launch**

- [ ] Live gateway keys are set, and one real payment and refund succeeded
- [ ] Google quotas and key limits are set, and the map works in the store build
- [ ] Refund policy, privacy policy and terms are published
- [ ] A backup was restored successfully
- [ ] No secret starts with `EXPO_PUBLIC_`
- [ ] PRD 37 checklist reviewed

## Timeline

These are my estimates for a team of three or four, not measurements. The PRD estimated 11–15 weeks for a Supabase-only backend. Go services, Redis and events add roughly 3–5 weeks.

| Steps | Weeks |
| --- | --- |
| 0–4 Foundation | 3 |
| 5 Sign-in and roles | 1 |
| 6 Garages | 2 |
| 7 Map and discovery | 2–3 |
| 8 Booking | 2–3 |
| 9 Payment | 2 |
| 10 Reviews | 1 |
| 11 Dashboards and notifications | 2 |
| 12–13 Testing and launch | 2–3 |
| **Total** | **17–20** |

If time is short, leave out these P1 items first: vehicle management, multiple images, clustering, price and amenity filters.

---

# Part C: Code

**What was tested.** The migrations and Go code ran on PostgreSQL 16 with PostGIS and Redis 7, with stand-ins for the parts Supabase provides. The tests covered parallel bookings, repeated requests, opening hours, cancellation, expiry, late and double payment, event delivery, reviews, permissions and token checks. The app code passed type checking and built for the web.

**What was not tested.** It has not run on a live Supabase project, the SSLCommerz sandbox, Google Maps with a real key, or a phone. The Compose file is valid, but its containers were not started. Expect small adjustments there.

## C1. Database migrations

### 1. foundation

```sql
create extension if not exists postgis with schema extensions;

-- One schema per service. None of them is exposed through the Supabase Data API.
create schema account;
create schema garage;
create schema booking;
create schema payment;
create schema notify;

-- One login role per service. Set the passwords outside Git (see step 2.4).
create role svc_account login;
create role svc_garage  login;
create role svc_booking login;
create role svc_payment login;
create role svc_notify  login;

grant usage on schema account to svc_account;
grant usage on schema garage  to svc_garage;
grant usage on schema booking to svc_booking;
grant usage on schema payment to svc_payment;
grant usage on schema notify  to svc_notify;
grant usage on schema extensions to svc_garage;

create function account.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
```

### 2. account

```sql
create table account.profiles (
  id          uuid primary key references auth.users(id) on delete restrict,
  full_name   text not null check (length(full_name) between 1 and 120),
  phone       text,
  role        text not null default 'user' check (role in ('user','owner','admin')),
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_touch before update on account.profiles
  for each row execute function account.touch_updated_at();

create table account.vehicles (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references account.profiles(id),
  vehicle_type        text not null check (vehicle_type in ('car','suv','motorcycle','other')),
  brand               text,
  model               text,
  registration_number text not null,
  color               text,
  created_at          timestamptz not null default now(),
  unique (user_id, registration_number)
);

-- Create the profile when Supabase Auth creates the user.
-- Sign-up metadata is written by the client, so only 'owner' is honoured;
-- everything else, including 'admin', becomes 'user'.
create function account.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into account.profiles (id, full_name, phone, role)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'New user'), 120),
    nullif(new.raw_user_meta_data->>'phone', ''),
    case when new.raw_user_meta_data->>'role' = 'owner' then 'owner' else 'user' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function account.handle_new_user();

-- Custom access token hook: puts the role in every JWT so Go can read it.
create function account.access_token_hook(event jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare r text;
begin
  select case when is_active then role else 'suspended' end into r
  from account.profiles where id = (event->>'user_id')::uuid;
  return jsonb_set(event, '{claims,user_role}', to_jsonb(coalesce(r, 'user')));
end $$;
revoke execute on function account.access_token_hook from public, anon, authenticated;
grant usage   on schema account to supabase_auth_admin;
grant execute on function account.access_token_hook to supabase_auth_admin;
grant select  on account.profiles to supabase_auth_admin;

alter table account.profiles enable row level security;
alter table account.vehicles enable row level security;
create policy auth_hook on account.profiles for select to supabase_auth_admin using (true);
create policy svc on account.profiles for all to svc_account using (true) with check (true);
create policy svc on account.vehicles for all to svc_account using (true) with check (true);

-- The service cannot change role or is_active through the normal update path.
grant select on account.profiles to svc_account;
grant update (full_name, phone, avatar_url) on account.profiles to svc_account;
grant select, insert, update, delete on account.vehicles to svc_account;
```

### 3. garage

```sql
create table garage.garages (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references account.profiles(id),
  name           text not null check (length(name) between 2 and 120),
  address        text not null,
  division       text,
  district       text not null,
  area           text not null,
  landmark       text,
  postal_code    text,
  latitude       double precision not null check (latitude  between -90 and 90),
  longitude      double precision not null check (longitude between -180 and 180),
  geog           extensions.geography(point, 4326) generated always as
                 (extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography) stored,
  price_per_hour numeric(10,2) not null check (price_per_hour > 0),
  total_spaces   integer not null check (total_spaces >= 1),
  vehicle_type   text not null check (vehicle_type in ('car','suv','motorcycle','other')),
  open_time      time not null,
  close_time     time not null,             -- '24:00' is valid and means midnight
  description    text check (length(description) <= 1000),
  is_active      boolean not null default true,   -- owner's open/closed switch
  is_suspended   boolean not null default false,  -- admin's switch
  avg_rating     numeric(3,2) not null default 0,
  review_count   integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (close_time > open_time)            -- no overnight schedules in the MVP
);
create index garages_geog_idx  on garage.garages using gist (geog) where is_active and not is_suspended;
create index garages_owner_idx on garage.garages (owner_id);
create trigger garages_touch before update on garage.garages
  for each row execute function account.touch_updated_at();

create table garage.amenities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text,
  is_active boolean not null default true
);
insert into garage.amenities (name) values
  ('CCTV'),('Covered parking'),('Security guard'),('Gated entrance'),('Lighting'),
  ('Wide entrance'),('EV charging'),('Car wash'),('Disabled access'),('Indoor parking');

create table garage.garage_amenities (
  garage_id  uuid references garage.garages(id) on delete cascade,
  amenity_id uuid references garage.amenities(id),
  primary key (garage_id, amenity_id)
);

create table garage.garage_images (
  id           uuid primary key default gen_random_uuid(),
  garage_id    uuid not null references garage.garages(id) on delete cascade,
  storage_path text not null,
  is_primary   boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);
create unique index one_primary_image on garage.garage_images (garage_id) where is_primary;
```

### 4. booking

```sql
create table booking.bookings (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references account.profiles(id),
  garage_id           uuid not null references garage.garages(id),
  vehicle_id          uuid references account.vehicles(id) on delete set null,
  start_time          timestamptz not null,
  end_time            timestamptz not null,
  hourly_rate         numeric(10,2) not null check (hourly_rate > 0),
  billable_hours      numeric(10,2) not null check (billable_hours > 0),
  total_price         numeric(10,2) not null check (total_price >= 0),
  currency            text not null default 'BDT' check (currency = 'BDT'),
  status              text not null default 'pending_payment' check (status in
                      ('pending_payment','confirmed','in_progress','completed','cancelled','expired')),
  payment_status      text not null default 'pending' check (payment_status in
                      ('pending','paid','failed','refunded','partially_refunded')),
  payment_deadline    timestamptz not null,
  idempotency_key     text not null,
  paid_payment_id     uuid,               -- which payment confirmed this booking
  cancelled_at        timestamptz,
  expired_at          timestamptz,
  completed_at        timestamptz,
  cancellation_reason text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (end_time > start_time),
  check (payment_deadline <= start_time),
  unique (user_id, idempotency_key)
);
create index bookings_capacity_idx on booking.bookings (garage_id, start_time, end_time)
  where status in ('pending_payment','confirmed','in_progress');
create index bookings_user_idx     on booking.bookings (user_id, start_time desc);
create index bookings_deadline_idx on booking.bookings (payment_deadline) where status = 'pending_payment';
create index bookings_end_idx      on booking.bookings (end_time) where status in ('confirmed','in_progress');
create trigger bookings_touch before update on booking.bookings
  for each row execute function account.touch_updated_at();

create table booking.booking_status_history (
  id              bigint generated always as identity primary key,
  booking_id      uuid not null references booking.bookings(id),
  previous_status text,
  new_status      text not null,
  changed_by      uuid,               -- null means the system did it
  reason          text,
  created_at      timestamptz not null default now()
);

create table booking.outbox (
  id           bigint generated always as identity primary key,
  topic        text not null,
  payload      jsonb not null,
  created_at   timestamptz not null default now(),
  published_at timestamptz
);
create index outbox_unpublished on booking.outbox (id) where published_at is null;

-- The largest number of spaces in use at any one moment inside [p_from, p_to).
-- Usage only rises when a booking starts, so checking p_from and every
-- start inside the window is enough.
create function booking.peak_usage(p_garage uuid, p_from timestamptz, p_to timestamptz, p_exclude uuid default null)
returns integer language sql stable security definer set search_path = '' as $$
  with active as (
    select start_time, end_time from booking.bookings
    where garage_id = p_garage
      and id is distinct from p_exclude
      and start_time < p_to and end_time > p_from
      and (status in ('confirmed','in_progress')
           or (status = 'pending_payment' and payment_deadline > now()))
  ), moments as (
    select p_from as t union select start_time from active where start_time > p_from
  )
  select coalesce(max(n), 0)::int from (
    select count(a.start_time) as n
    from moments m left join active a on a.start_time <= m.t and a.end_time > m.t
    group by m.t
  ) s
$$;

-- All writers that can change capacity for a garage queue on this lock.
create function booking.lock_garage(p_garage uuid) returns void
language sql security definer set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('garage:' || p_garage::text, 0))
$$;

create function booking.guard_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  g record;
  day date;
  takes_space boolean := new.status in ('pending_payment','confirmed','in_progress');
begin
  if tg_op = 'UPDATE' then
    if (new.garage_id, new.user_id, new.start_time, new.end_time, new.hourly_rate, new.total_price)
       is distinct from
       (old.garage_id, old.user_id, old.start_time, old.end_time, old.hourly_rate, old.total_price) then
      raise exception 'booking terms are fixed' using errcode = 'PL001';
    end if;
    if new.status = old.status then return new; end if;
    if (old.status, new.status) not in (
      ('pending_payment','confirmed'), ('pending_payment','cancelled'), ('pending_payment','expired'),
      ('confirmed','in_progress'), ('confirmed','completed'), ('confirmed','cancelled'),
      ('in_progress','completed'), ('in_progress','cancelled'),
      ('expired','confirmed')               -- late payment; capacity is checked again below
    ) then
      raise exception 'illegal status change % -> %', old.status, new.status using errcode = 'PL001';
    end if;
    if new.status = 'confirmed' and new.payment_status <> 'paid' then
      raise exception 'cannot confirm an unpaid booking' using errcode = 'PL001';
    end if;
    -- Moving between statuses that already hold the space needs no new check,
    -- except when the hold has lapsed.
    if not takes_space or old.status in ('confirmed','in_progress')
       or (old.status = 'pending_payment' and old.payment_deadline > now()) then
      return new;
    end if;
  elsif new.status <> 'pending_payment' then
    raise exception 'bookings start as pending_payment' using errcode = 'PL001';
  end if;

  -- The lock comes first. Under READ COMMITTED the reads below then see
  -- everything that the previous lock holder committed.
  perform booking.lock_garage(new.garage_id);

  select * into g from garage.garages where id = new.garage_id;
  if tg_op = 'INSERT' then
    if new.start_time <= now() then
      raise exception 'start time is in the past' using errcode = 'PL007';
    end if;
    if new.vehicle_id is not null and not exists (
         select 1 from account.vehicles where id = new.vehicle_id and user_id = new.user_id) then
      raise exception 'not your vehicle' using errcode = 'PL008';
    end if;
    if g.id is null or not g.is_active or g.is_suspended then
      raise exception 'garage is not open for booking' using errcode = 'PL002';
    end if;
    day := (new.start_time at time zone 'Asia/Dhaka')::date;
    if new.start_time at time zone 'Asia/Dhaka' < day + g.open_time
       or new.end_time at time zone 'Asia/Dhaka' > day + g.close_time then
      raise exception 'outside operating hours' using errcode = 'PL003';
    end if;
  end if;
  if new.end_time <= now()
     or booking.peak_usage(new.garage_id, new.start_time, new.end_time, new.id) >= g.total_spaces then
    raise exception 'no space for this period' using errcode = 'PL004';
  end if;
  return new;
end $$;
create trigger bookings_guard before insert or update on booking.bookings
  for each row execute function booking.guard_booking();

-- History, outbox event and realtime push, all in the same transaction.
create function booking.after_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status = old.status then return null; end if;
  insert into booking.booking_status_history (booking_id, previous_status, new_status, changed_by, reason)
  values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status,
          nullif(current_setting('app.actor', true), '')::uuid, new.cancellation_reason);
  insert into booking.outbox (topic, payload) values ('booking.' || new.status, jsonb_build_object(
    'booking_id', new.id, 'user_id', new.user_id, 'garage_id', new.garage_id,
    'payment_status', new.payment_status));
  perform realtime.send(jsonb_build_object('booking_id', new.id, 'status', new.status),
                        'booking_changed', 'user:' || new.user_id, true);
  perform realtime.send(jsonb_build_object('garage_id', new.garage_id),
                        'availability_changed', 'garage:' || new.garage_id, true);
  return null;
end $$;
create trigger bookings_after after insert or update on booking.bookings
  for each row execute function booking.after_status_change();

-- An owner may not cut capacity below what is already booked.
create function garage.guard_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.total_spaces < old.total_spaces then
    perform booking.lock_garage(new.id);
    if booking.peak_usage(new.id, now(), 'infinity') > new.total_spaces then
      raise exception 'existing bookings need more spaces' using errcode = 'PL005';
    end if;
  end if;
  return new;
end $$;
create trigger garages_capacity before update of total_spaces on garage.garages
  for each row execute function garage.guard_capacity();
```

### 5. reviews_payments

```sql
create table garage.reviews (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references booking.bookings(id),
  garage_id  uuid not null references garage.garages(id),
  user_id    uuid not null references account.profiles(id),
  rating     integer not null check (rating between 1 and 5),
  comment    text check (length(comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reviews_garage_idx on garage.reviews (garage_id, created_at desc);

create function garage.guard_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from booking.bookings b
                 where b.id = new.booking_id and b.user_id = new.user_id and b.garage_id = new.garage_id
                   and b.status = 'completed' and b.payment_status = 'paid') then
    raise exception 'booking is not eligible for a review' using errcode = 'PL006';
  end if;
  return new;
end $$;
create trigger reviews_guard before insert or update on garage.reviews
  for each row execute function garage.guard_review();

create function garage.refresh_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  -- Sorted, so two transactions can never take the row locks in opposite order.
  for gid in select distinct x from unnest(array[
      case when tg_op <> 'INSERT' then old.garage_id end,
      case when tg_op <> 'DELETE' then new.garage_id end]) x where x is not null order by x
  loop
    perform 1 from garage.garages where id = gid for no key update;
    update garage.garages g set (avg_rating, review_count) =
      (select coalesce(round(avg(rating), 2), 0), count(*) from garage.reviews where garage_id = gid)
    where g.id = gid;
  end loop;
  return null;
end $$;
create trigger reviews_rating after insert or update or delete on garage.reviews
  for each row execute function garage.refresh_rating();

create table payment.payments (
  id                uuid primary key default gen_random_uuid(),   -- sent to the gateway as tran_id
  booking_id        uuid not null references booking.bookings(id),
  user_id           uuid not null references account.profiles(id),
  provider          text not null,
  gateway_reference text,
  amount            numeric(10,2) not null check (amount > 0),
  currency          text not null default 'BDT' check (currency = 'BDT'),
  status            text not null default 'pending' check (status in
                    ('pending','paid','failed','refunded','partially_refunded')),
  paid_at           timestamptz,
  refunded_amount   numeric(10,2) not null default 0 check (refunded_amount between 0 and amount),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (provider, gateway_reference)
);
create index payments_booking_idx on payment.payments (booking_id);
create trigger payments_touch before update on payment.payments
  for each row execute function account.touch_updated_at();

-- Every callback, exactly as received, for audit and reconciliation.
create table payment.payment_events (
  id          bigint generated always as identity primary key,
  payment_id  uuid references payment.payments(id),
  kind        text not null,
  payload     jsonb not null,
  received_at timestamptz not null default now()
);
create table payment.outbox (like booking.outbox including all);

create table notify.notifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references account.profiles(id),
  title        text not null,
  message      text not null,
  type         text not null,
  reference_id uuid,
  is_read      boolean not null default false,
  dedupe_key   text not null unique,
  created_at   timestamptz not null default now()
);
create index notifications_user_idx on notify.notifications (user_id, is_read, created_at desc);
create table notify.push_tokens (
  token      text primary key,
  user_id    uuid not null references account.profiles(id),
  platform   text not null check (platform in ('android','ios')),
  updated_at timestamptz not null default now()
);
```

### 6. access

```sql
-- What another service may see is spelled out as a view, never as a table grant.
create view booking.v_garage_terms as
  select id, price_per_hour, vehicle_type from garage.garages where is_active and not is_suspended;
create view payment.v_payable_booking as
  select id, user_id, total_price, currency, payment_deadline
  from booking.bookings where status = 'pending_payment' and payment_deadline > now();

-- Lock down every table, then open each one to its own service only.
do $$
declare t record;
begin
  for t in select schemaname s, tablename n from pg_tables
           where schemaname in ('garage','booking','payment','notify') loop
    execute format('alter table %I.%I enable row level security', t.s, t.n);
    execute format('create policy svc on %I.%I for all to %I using (true) with check (true)',
                   t.s, t.n, 'svc_' || t.s);
  end loop;
end $$;

grant select, insert, update, delete on all tables in schema garage to svc_garage;
revoke update on garage.garages from svc_garage;
grant update (name, address, division, district, area, landmark, postal_code, latitude, longitude,
              price_per_hour, total_spaces, vehicle_type, open_time, close_time, description, is_active)
  on garage.garages to svc_garage;              -- not owner_id, avg_rating, review_count, is_suspended
grant select, insert, update on all tables in schema booking to svc_booking;
grant select, insert, update on all tables in schema payment to svc_payment;
grant select, insert, update, delete on all tables in schema notify to svc_notify;

revoke execute on all functions in schema booking, garage from public;
grant execute on function booking.peak_usage to svc_booking, svc_garage;
grant usage on schema booking to svc_garage;

-- Realtime: a user hears their own topic; any signed-in user may hear a garage topic.
create policy "receive own and garage topics" on realtime.messages
  for select to authenticated using (
    realtime.messages.extension = 'broadcast' and (
      (select realtime.topic()) = 'user:' || (select auth.uid())::text
      or (select realtime.topic()) like 'garage:%'));

-- Storage: public read, and an owner can only write inside a folder named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('garage-images', 'garage-images', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'garage-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete from own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'garage-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

## C2. Go services

### internal/auth/auth.go

```go
package auth

import (
	"context"
	"net/http"
	"strings"

	"github.com/MicahParks/keyfunc/v3"
	"github.com/golang-jwt/jwt/v5"
)

type Claims struct {
	UserRole string `json:"user_role"` // added by account.access_token_hook
	jwt.RegisteredClaims
}

type User struct{ ID, Role string }

type ctxKey struct{}

func From(ctx context.Context) User { u, _ := ctx.Value(ctxKey{}).(User); return u }

// Middleware checks the Supabase access token against the project's public keys.
// supabaseURL looks like https://<project-ref>.supabase.co
func Middleware(ctx context.Context, supabaseURL string) (func(http.Handler) http.Handler, error) {
	issuer := supabaseURL + "/auth/v1"
	keys, err := keyfunc.NewDefaultCtx(ctx, []string{issuer + "/.well-known/jwks.json"})
	if err != nil {
		return nil, err
	}
	parser := jwt.NewParser(
		jwt.WithValidMethods([]string{"ES256", "RS256"}), // never accept HS256 or "none"
		jwt.WithIssuer(issuer),
		jwt.WithAudience("authenticated"),
		jwt.WithExpirationRequired(),
	)
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
			var c Claims
			if ok {
				_, err := parser.ParseWithClaims(raw, &c, keys.Keyfunc)
				ok = err == nil && c.Subject != "" && c.UserRole != "suspended"
			}
			if !ok {
				http.Error(w, `{"code":"unauthenticated","message":"Please sign in again"}`, http.StatusUnauthorized)
				return
			}
			next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, User{c.Subject, c.UserRole})))
		})
	}, nil
}

func RequireRole(role string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if From(r.Context()).Role != role {
				http.Error(w, `{"code":"forbidden","message":"You do not have permission to do this"}`, http.StatusForbidden)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
```

### internal/platform/db.go

```go
package platform

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func OpenDB(ctx context.Context, url string) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, err
	}
	// Supabase's transaction pooler (port 6543) does not support prepared
	// statements, which pgx uses by default.
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeExec
	cfg.MaxConns = 5 // per replica; see step 2.4
	return pgxpool.NewWithConfig(ctx, cfg)
}
```

### internal/platform/events.go

```go
package platform

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

const Stream = "events"

// RelayOutbox moves committed events from <schema>.outbox to the Redis stream.
// Every replica may run it: SKIP LOCKED gives each one different rows.
// Delivery is at least once, so consumers must tolerate repeats.
func RelayOutbox(ctx context.Context, db *pgxpool.Pool, rdb *redis.Client, schema string) error {
	table := pgx.Identifier{schema, "outbox"}.Sanitize()
	return pgx.BeginFunc(ctx, db, func(tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `select id, topic, payload::text from `+table+`
			where published_at is null order by id limit 100 for update skip locked`)
		if err != nil {
			return err
		}
		type event struct {
			ID             int64
			Topic, Payload string
		}
		events, err := pgx.CollectRows(rows, pgx.RowToStructByPos[event])
		if err != nil {
			return err
		}
		for _, e := range events {
			if err := rdb.XAdd(ctx, &redis.XAddArgs{
				Stream: Stream, MaxLen: 100_000, Approx: true,
				Values: map[string]any{"id": fmt.Sprintf("%s:%d", schema, e.ID), "topic": e.Topic, "payload": e.Payload},
			}).Err(); err != nil {
				return err // the transaction rolls back and the next run retries
			}
			if _, err := tx.Exec(ctx, `update `+table+` set published_at = now() where id = $1`, e.ID); err != nil {
				return err
			}
		}
		return nil
	})
}

type Handler func(ctx context.Context, topic string, payload []byte) error

// Consume reads the stream as one member of a consumer group. The group name is
// the service name, so each event reaches every service once, on any replica.
func Consume(ctx context.Context, rdb *redis.Client, group, consumer string, h Handler) error {
	if err := rdb.XGroupCreateMkStream(ctx, Stream, group, "0").Err(); err != nil && !strings.HasPrefix(err.Error(), "BUSYGROUP") {
		return err
	}
	handle := func(msgs []redis.XMessage) {
		for _, m := range msgs {
			topic, _ := m.Values["topic"].(string)
			payload, _ := m.Values["payload"].(string)
			if err := h(ctx, topic, []byte(payload)); err != nil {
				slog.Error("event failed, will be retried", "group", group, "topic", topic, "id", m.ID, "err", err)
				continue // not acknowledged, so XAutoClaim picks it up again
			}
			rdb.XAck(ctx, Stream, group, m.ID)
		}
	}
	for ctx.Err() == nil {
		// Take over events that a crashed or failing replica left unacknowledged.
		if msgs, _, err := rdb.XAutoClaim(ctx, &redis.XAutoClaimArgs{
			Stream: Stream, Group: group, Consumer: consumer, MinIdle: 30 * time.Second, Start: "0", Count: 50,
		}).Result(); err == nil {
			handle(msgs)
		}
		res, err := rdb.XReadGroup(ctx, &redis.XReadGroupArgs{
			Group: group, Consumer: consumer, Streams: []string{Stream, ">"}, Count: 50, Block: 5 * time.Second,
		}).Result()
		if errors.Is(err, redis.Nil) {
			continue
		}
		if err != nil {
			time.Sleep(time.Second)
			continue
		}
		for _, s := range res {
			handle(s.Messages)
		}
	}
	return ctx.Err()
}
```

### internal/platform/ratelimit.go

```go
package platform

import (
	"context"
	"time"

	"github.com/redis/go-redis/v9"
)

var hit = redis.NewScript(`
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return n`)

// Allow counts in Redis, so the limit holds across every replica.
// If Redis is down the request is allowed: a limiter must not take the API down.
func Allow(ctx context.Context, rdb *redis.Client, key string, limit int64, window time.Duration) bool {
	n, err := hit.Run(ctx, rdb, []string{"rl:" + key}, window.Milliseconds()).Int64()
	return err != nil || n <= limit
}
```

### internal/booking/store.go

```go
package booking

import (
	"context"
	"encoding/json"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	DB   *pgxpool.Pool
	Hold time.Duration // how long an unpaid booking keeps its space
}

type NewBooking struct {
	GarageID  string    `json:"garage_id"`
	VehicleID *string   `json:"vehicle_id"`
	Start     time.Time `json:"start_time"`
	End       time.Time `json:"end_time"`
}

type Booking struct {
	ID              string    `json:"id"`
	GarageID        string    `json:"garage_id"`
	Start           time.Time `json:"start_time"`
	End             time.Time `json:"end_time"`
	BillableHours   string    `json:"billable_hours"`
	TotalPrice      string    `json:"total_price"` // decimal string, never a float
	Currency        string    `json:"currency"`
	Status          string    `json:"status"`
	PaymentStatus   string    `json:"payment_status"`
	PaymentDeadline time.Time `json:"payment_deadline"`
}

const columns = `id::text, garage_id::text, start_time, end_time, billable_hours::text,
	total_price::text, currency, status, payment_status, payment_deadline`

var ErrNotFound = errors.New("not found")

// Create reserves a space. The database trigger does the locking and the capacity
// check, so no code path can skip them. The price comes from the database, never
// from the client. idemKey makes a retried tap return the first booking.
func (s *Store) Create(ctx context.Context, userID, idemKey string, n NewBooking) (Booking, error) {
	if b, err := s.byKey(ctx, userID, idemKey); err == nil {
		return b, nil
	}
	rows, err := s.DB.Query(ctx, `
		insert into booking.bookings (user_id, garage_id, vehicle_id, start_time, end_time,
			hourly_rate, billable_hours, total_price, payment_deadline, idempotency_key)
		select $1::uuid, g.id, $3::uuid, $4::timestamptz, $5::timestamptz,
			g.price_per_hour, h, g.price_per_hour * h,
			least(now() + make_interval(secs => $6::float8), $4::timestamptz), $7::text
		from booking.v_garage_terms g,
			ceil(extract(epoch from ($5::timestamptz - $4::timestamptz)) / 3600) h
		where g.id = $2::uuid
		returning `+columns,
		userID, n.GarageID, n.VehicleID, n.Start, n.End, s.Hold.Seconds(), idemKey)
	if err == nil {
		var b Booking
		if b, err = pgx.CollectExactlyOneRow(rows, pgx.RowToStructByPos[Booking]); err == nil {
			return b, nil
		}
	}
	// A parallel retry with the same key may have won the race.
	if b, e := s.byKey(ctx, userID, idemKey); e == nil {
		return b, nil
	}
	if errors.Is(err, pgx.ErrNoRows) {
		return Booking{}, ErrNotFound
	}
	return Booking{}, err
}

func (s *Store) byKey(ctx context.Context, userID, key string) (Booking, error) {
	rows, err := s.DB.Query(ctx, `select `+columns+` from booking.bookings
		where user_id = $1::uuid and idempotency_key = $2`, userID, key)
	if err != nil {
		return Booking{}, err
	}
	return pgx.CollectExactlyOneRow(rows, pgx.RowToStructByPos[Booking])
}

// Cancel only touches the caller's own booking. app.actor feeds the status history.
func (s *Store) Cancel(ctx context.Context, userID, bookingID, reason string) error {
	return pgx.BeginFunc(ctx, s.DB, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `select set_config('app.actor', $1, true)`, userID); err != nil {
			return err
		}
		tag, err := tx.Exec(ctx, `update booking.bookings
			set status = 'cancelled', cancelled_at = now(), cancellation_reason = $3
			where id = $1::uuid and user_id = $2::uuid
			  and status in ('pending_payment', 'confirmed') and start_time > now()`, bookingID, userID, reason)
		if err == nil && tag.RowsAffected() == 0 {
			return ErrNotFound
		}
		return err
	})
}

// Sweep moves bookings along when time passes. It is safe to repeat and safe to
// run in every replica at once.
func (s *Store) Sweep(ctx context.Context) error {
	for _, q := range []string{
		`update booking.bookings set status = 'expired', expired_at = now() where id in (
			select id from booking.bookings where status = 'pending_payment' and payment_deadline <= now()
			order by id limit 200 for update skip locked)`,
		`update booking.bookings set status = 'completed', completed_at = now() where id in (
			select id from booking.bookings where status in ('confirmed','in_progress') and payment_status = 'paid'
			and end_time <= now() order by id limit 200 for update skip locked)`,
		`update booking.bookings set status = 'in_progress' where id in (
			select id from booking.bookings where status = 'confirmed' and start_time <= now() and end_time > now()
			order by id limit 200 for update skip locked)`,
	} {
		if _, err := s.DB.Exec(ctx, q); err != nil {
			return err
		}
	}
	return nil
}

// OnEvent confirms a booking when payment-service reports verified money.
// If the booking can no longer be honoured it asks payment-service for a refund.
func (s *Store) OnEvent(ctx context.Context, topic string, payload []byte) error {
	if topic != "payment.succeeded" {
		return nil
	}
	var e struct {
		PaymentID string `json:"payment_id"`
		BookingID string `json:"booking_id"`
	}
	if err := json.Unmarshal(payload, &e); err != nil {
		return err
	}
	tag, err := s.DB.Exec(ctx, `update booking.bookings
		set status = 'confirmed', payment_status = 'paid', paid_payment_id = $2::uuid
		where id = $1::uuid and status in ('pending_payment', 'expired')`, e.BookingID, e.PaymentID)
	if err == nil && tag.RowsAffected() == 1 {
		return nil
	}
	if err != nil && Code(err) != "PL004" {
		return err // unexpected: retry later
	}
	// Full, cancelled, or already paid by another attempt. A repeat of the same
	// event matches paid_payment_id and does nothing.
	_, err = s.DB.Exec(ctx, `insert into booking.outbox (topic, payload)
		select 'booking.unfulfillable', jsonb_build_object('booking_id', id, 'payment_id', $2::text)
		from booking.bookings where id = $1::uuid and paid_payment_id is distinct from $2::uuid`,
		e.BookingID, e.PaymentID)
	return err
}

// Code returns the SQLSTATE that the database raised, such as PL004.
func Code(err error) string {
	var pg *pgconn.PgError
	if errors.As(err, &pg) {
		return pg.Code
	}
	return ""
}
```

### internal/booking/http.go

```go
package booking

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"

	"parkinglagbe/internal/auth"
)

var problems = map[string]struct {
	status        int
	code, message string
}{
	"PL001": {409, "not_allowed", "This booking can no longer be changed"},
	"PL002": {409, "garage_unavailable", "This garage is not taking bookings"},
	"PL003": {422, "garage_closed", "Garage is closed during selected time"},
	"PL004": {409, "capacity_unavailable", "No parking is available for this period"},
	"PL007": {422, "invalid_time", "Start time must be in the future"},
	"PL008": {403, "forbidden", "This vehicle is not on your account"},
	"23514": {422, "invalid_time", "End time must be after start time"},
	"22P02": {422, "invalid_input", "Check the booking details"},
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, err error) {
	if errors.Is(err, ErrNotFound) {
		writeJSON(w, 404, map[string]string{"code": "not_found", "message": "Not found"})
		return
	}
	if p, ok := problems[Code(err)]; ok {
		writeJSON(w, p.status, map[string]string{"code": p.code, "message": p.message})
		return
	}
	slog.Error("booking request failed", "err", err)
	writeJSON(w, 500, map[string]string{"code": "internal", "message": "Something went wrong. Please try again"})
}

func Routes(s *Store, authn func(http.Handler) http.Handler) http.Handler {
	r := chi.NewRouter()
	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(http.StatusNoContent) })
	r.Route("/v1/bookings", func(r chi.Router) {
		r.Use(authn, auth.RequireRole("user"))
		r.Post("/", func(w http.ResponseWriter, r *http.Request) {
			key := r.Header.Get("Idempotency-Key")
			var n NewBooking
			dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
			if err := dec.Decode(&n); err != nil || key == "" || len(key) > 100 {
				writeJSON(w, 422, map[string]string{"code": "invalid_input", "message": "Check the booking details"})
				return
			}
			b, err := s.Create(r.Context(), auth.From(r.Context()).ID, key, n)
			if err != nil {
				fail(w, err)
				return
			}
			writeJSON(w, 201, b)
		})
		r.Post("/{id}/cancel", func(w http.ResponseWriter, r *http.Request) {
			if err := s.Cancel(r.Context(), auth.From(r.Context()).ID, chi.URLParam(r, "id"), "cancelled by customer"); err != nil {
				fail(w, err)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		})
	})
	return r
}
```

### cmd/booking/main.go

```go
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/redis/go-redis/v9"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/platform"
)

func must[T any](v T, err error) T {
	if err != nil {
		slog.Error("startup failed", "err", err)
		os.Exit(1)
	}
	return v
}

func every(ctx context.Context, d time.Duration, name string, f func(context.Context) error) {
	for ctx.Err() == nil {
		if err := f(ctx); err != nil && ctx.Err() == nil {
			slog.Error("job failed", "job", name, "err", err)
		}
		select {
		case <-ctx.Done():
		case <-time.After(d):
		}
	}
}

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	db := must(platform.OpenDB(ctx, os.Getenv("DATABASE_URL")))
	defer db.Close()
	rdb := redis.NewClient(must(redis.ParseURL(os.Getenv("REDIS_URL"))))
	authn := must(auth.Middleware(ctx, os.Getenv("SUPABASE_URL")))
	store := &booking.Store{DB: db, Hold: must(time.ParseDuration(os.Getenv("PAYMENT_HOLD")))}

	host, _ := os.Hostname()
	go every(ctx, 15*time.Second, "sweep", store.Sweep)
	go every(ctx, time.Second, "outbox", func(ctx context.Context) error {
		return platform.RelayOutbox(ctx, db, rdb, "booking")
	})
	go every(ctx, time.Second, "events", func(ctx context.Context) error {
		return platform.Consume(ctx, rdb, "booking", host, store.OnEvent)
	})

	srv := &http.Server{Addr: ":8080", Handler: booking.Routes(store, authn), ReadHeaderTimeout: 5 * time.Second}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		srv.Shutdown(shutdown)
	}()
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		slog.Error("server stopped", "err", err)
		os.Exit(1)
	}
}
```

### internal/garage/search.sql

```sql
-- $1 lng, $2 lat, $3 radius in metres, $4 from, $5 to, $6 vehicle type
select g.id::text, g.name, g.area, g.latitude, g.longitude, g.price_per_hour::text,
       g.avg_rating::float8, g.review_count, g.open_time::text, g.close_time::text,
       extensions.st_distance(g.geog, p.geog) as distance_m,
       g.total_spaces - booking.peak_usage(g.id, $4::timestamptz, $5::timestamptz) as spaces_left
from garage.garages g,
     (select extensions.st_setsrid(extensions.st_makepoint($1::float8, $2::float8), 4326)::extensions.geography as geog) p
where g.is_active and not g.is_suspended
  and g.vehicle_type = $6::text
  and extensions.st_dwithin(g.geog, p.geog, $3::float8)
  and $4::timestamptz at time zone 'Asia/Dhaka' >= ($4::timestamptz at time zone 'Asia/Dhaka')::date + g.open_time
  and $5::timestamptz at time zone 'Asia/Dhaka' <= ($4::timestamptz at time zone 'Asia/Dhaka')::date + g.close_time
order by distance_m
limit 100
```

### internal/garage/score.go

```go
package garage

import (
	"cmp"
	"slices"
)

type Weights struct{ Distance, Price, Rating float64 }

var DefaultWeights = Weights{Distance: 0.5, Price: 0.3, Rating: 0.2} // PRD 14.4

type Candidate struct {
	ID        string
	DistanceM float64
	Price     float64 // total for the chosen period; for ranking only, never for billing
	AvgRating float64
	Reviews   int
	Score     float64
}

// Rank expects candidates that already passed the eligibility filter in search.sql.
func Rank(cs []Candidate, radiusM float64, w Weights) []Candidate {
	if len(cs) == 0 {
		return cs
	}
	lo, hi := cs[0].Price, cs[0].Price
	for _, c := range cs {
		lo, hi = min(lo, c.Price), max(hi, c.Price)
	}
	// With few reviews the rating is pulled towards 3.8, so an unrated garage is
	// treated as average and one 5-star review does not win outright.
	const prior, priorWeight = 3.8, 5.0
	for i := range cs {
		c := &cs[i]
		d := 1 - min(c.DistanceM/radiusM, 1)
		p := 1.0 // all prices equal
		if hi > lo {
			p = (hi - c.Price) / (hi - lo)
		}
		n := float64(c.Reviews)
		r := (prior*priorWeight + c.AvgRating*n) / (priorWeight + n) / 5
		c.Score = w.Distance*d + w.Price*p + w.Rating*r
	}
	slices.SortFunc(cs, func(a, b Candidate) int {
		return cmp.Or(cmp.Compare(b.Score, a.Score), cmp.Compare(a.DistanceM, b.DistanceM), cmp.Compare(a.ID, b.ID))
	})
	return cs
}
```

### internal/payment/sslcommerz.go

```go
package payment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"net/url"
	"time"
)

type SSLCommerz struct {
	BaseURL          string // https://sandbox.sslcommerz.com or https://securepay.sslcommerz.com
	StoreID, StorePW string
	HTTP             *http.Client
}

func NewSSLCommerz(base, id, pw string) *SSLCommerz {
	return &SSLCommerz{base, id, pw, &http.Client{Timeout: 15 * time.Second}}
}

type Validation struct {
	Status     string `json:"status"`
	TranID     string `json:"tran_id"`
	ValID      string `json:"val_id"`
	Amount     string `json:"amount"`
	Currency   string `json:"currency"`
	BankTranID string `json:"bank_tran_id"`
	RiskLevel  string `json:"risk_level"`
}

var ErrRejected = errors.New("payment rejected")

// Verify asks SSLCommerz directly. What the browser or the IPN body says is only
// a hint that there is something to check.
func (s *SSLCommerz) Verify(ctx context.Context, valID, wantTranID, wantAmount string) (Validation, error) {
	q := url.Values{"val_id": {valID}, "store_id": {s.StoreID}, "store_passwd": {s.StorePW}, "format": {"json"}}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.BaseURL+"/validator/api/validationserverAPI.php?"+q.Encode(), nil)
	if err != nil {
		return Validation{}, errors.New("sslcommerz: bad base URL")
	}
	res, err := s.HTTP.Do(req)
	if err != nil {
		// Do not wrap err: it contains the URL, and the URL contains the password.
		return Validation{}, errors.New("sslcommerz: validation request failed")
	}
	defer res.Body.Close()
	var v Validation
	if err := json.NewDecoder(res.Body).Decode(&v); err != nil {
		return Validation{}, fmt.Errorf("sslcommerz: unreadable reply, HTTP %d", res.StatusCode)
	}
	switch {
	case v.Status != "VALID" && v.Status != "VALIDATED":
		return v, fmt.Errorf("%w: status %q", ErrRejected, v.Status)
	case v.TranID != wantTranID:
		return v, fmt.Errorf("%w: transaction mismatch", ErrRejected)
	case v.Currency != "BDT" || !sameAmount(v.Amount, wantAmount):
		return v, fmt.Errorf("%w: amount or currency mismatch", ErrRejected)
	case v.RiskLevel == "1":
		return v, fmt.Errorf("%w: flagged as risky, hold for manual review", ErrRejected)
	}
	return v, nil
}

func sameAmount(a, b string) bool {
	x, ok1 := new(big.Rat).SetString(a)
	y, ok2 := new(big.Rat).SetString(b)
	return ok1 && ok2 && x.Cmp(y) == 0
}
```

### internal/payment/store.go

```go
package payment

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// MarkPaid runs after Verify. A repeated callback updates no rows, so the event
// is written exactly once per payment.
func MarkPaid(ctx context.Context, db *pgxpool.Pool, paymentID, bankTranID string) error {
	return pgx.BeginFunc(ctx, db, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			with paid as (
				update payment.payments set status = 'paid', paid_at = now(), gateway_reference = $2
				where id = $1::uuid and status in ('pending', 'failed')
				returning id, booking_id
			)
			insert into payment.outbox (topic, payload)
			select 'payment.succeeded', jsonb_build_object('payment_id', id, 'booking_id', booking_id) from paid`,
			paymentID, bankTranID)
		return err
	})
}
```

## C3. Docker and gateway

### services/Dockerfile

```dockerfile
FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
ARG SERVICE
RUN CGO_ENABLED=0 go build -trimpath -o /out/app ./cmd/${SERVICE}

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/app /app
ENTRYPOINT ["/app"]
```

### compose.yaml

```yaml
x-service: &service
  restart: unless-stopped
  depends_on: [redis]
  environment: &env
    SUPABASE_URL: ${SUPABASE_URL}
    REDIS_URL: redis://redis:6379/0

services:
  gateway:
    image: traefik:v3.8
    command:
      - --providers.docker=true
      - --providers.docker.exposedbydefault=false
      - --entrypoints.web.address=:80
    ports: ["8000:80"]
    volumes: ["/var/run/docker.sock:/var/run/docker.sock:ro"]

  redis:
    image: redis:8-alpine
    # noeviction: Redis holds event streams, which must never be dropped silently
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy noeviction
    volumes: ["redis:/data"]

  booking:
    <<: *service
    build: { context: ./services, args: { SERVICE: booking } }
    environment:
      <<: *env
      DATABASE_URL: ${BOOKING_DATABASE_URL}
      PAYMENT_HOLD: 15m
    labels:
      - traefik.enable=true
      - traefik.http.routers.booking.rule=PathPrefix(`/v1/bookings`)
      - traefik.http.services.booking.loadbalancer.server.port=8080
      - traefik.http.services.booking.loadbalancer.healthcheck.path=/healthz
      - traefik.http.services.booking.loadbalancer.healthcheck.interval=5s

  # account, garage, payment and notification follow the same pattern

volumes:
  redis:
```

## C4. Expo app

### src/lib/supabase.ts

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

// Used for sign-in, image upload and realtime only. Business data goes through the Go API.
export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  {
    auth: {
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  },
);
```

### src/lib/api.ts

```ts
import { supabase } from './supabase';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(process.env.EXPO_PUBLIC_API_URL + path, {
    method: init.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(data.session && { Authorization: `Bearer ${data.session.access_token}` }),
      ...(init.idempotencyKey && { 'Idempotency-Key': init.idempotencyKey }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.code ?? 'unknown', json?.message ?? 'Something went wrong. Please try again');
  return json as T;
}
```

### src/lib/useMyLocation.ts

```ts
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

type State =
  | { status: 'idle' | 'denied' | 'unavailable'; position: null }
  | { status: 'live'; position: { latitude: number; longitude: number } };

/** Follows the user only while the screen is open and only after they tap "Use my location". */
export function useMyLocation() {
  const [state, setState] = useState<State>({ status: 'idle', position: null });
  const watcher = useRef<Location.LocationSubscription | null>(null);

  const start = useCallback(async () => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return setState({ status: 'denied', position: null });
    try {
      watcher.current?.remove();
      watcher.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 50, timeInterval: 10_000 },
        ({ coords }) =>
          setState({ status: 'live', position: { latitude: coords.latitude, longitude: coords.longitude } }),
      );
    } catch {
      setState({ status: 'unavailable', position: null });
    }
  }, []);

  useEffect(() => () => watcher.current?.remove(), []);
  return { ...state, start };
}
```

### src/lib/useLiveBookings.ts

```ts
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from './supabase';

/** The push only says "something changed"; the API stays the source of truth. */
export function useLiveBookings(userId: string) {
  const queryClient = useQueryClient();
  useEffect(() => {
    let active = true;
    const channel = supabase
      .channel(`user:${userId}`, { config: { private: true } })
      .on('broadcast', { event: 'booking_changed' }, () => {
        queryClient.invalidateQueries({ queryKey: ['bookings'] });
      });
    supabase.realtime.setAuth().then(() => active && channel.subscribe());
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);
}
```

### src/components/map/types.ts

```ts
export type GaragePin = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  spacesLeft: number;
};

export type GarageMapProps = {
  center: { latitude: number; longitude: number };
  me?: { latitude: number; longitude: number } | null;
  garages: GaragePin[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
};

// PRD 13.2: purple = available, red = full, deep purple = selected
export const pinColor = (g: GaragePin, selectedId?: string | null) =>
  g.id === selectedId ? '#5B21B6' : g.spacesLeft > 0 ? '#7C3AED' : '#DC2626';

export const pinLabel = (g: GaragePin) =>
  `${g.name}, ${g.spacesLeft > 0 ? `${g.spacesLeft} spaces available` : 'full'}`;
```

### src/components/map/GarageMap.tsx (Android and iOS)

```tsx
// Android and iOS. Metro picks GarageMap.web.tsx on the web.
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { pinColor, pinLabel, type GarageMapProps } from './types';

export function GarageMap({ center, me, garages, selectedId, onSelect }: GarageMapProps) {
  return (
    <MapView
      provider={PROVIDER_GOOGLE}
      style={StyleSheet.absoluteFill}
      initialRegion={{ ...center, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      showsUserLocation={!!me}
    >
      {garages.map((g) => (
        <Marker
          key={g.id}
          coordinate={{ latitude: g.latitude, longitude: g.longitude }}
          accessibilityLabel={pinLabel(g)}
          onPress={() => onSelect(g.id)}
        >
          <View style={[styles.pin, { backgroundColor: pinColor(g, selectedId) }]}>
            <Text style={styles.p}>P</Text>
          </View>
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  pin: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  p: { color: '#FFFFFF', fontWeight: '700' },
});
```

### src/components/map/GarageMap.web.tsx (web)

```tsx
import { AdvancedMarker, APIProvider, Map } from '@vis.gl/react-google-maps';

import { pinColor, pinLabel, type GarageMapProps } from './types';

export function GarageMap({ center, me, garages, selectedId, onSelect }: GarageMapProps) {
  return (
    <APIProvider apiKey={process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY!}>
      <Map
        mapId={process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_MAP_ID}
        defaultCenter={{ lat: center.latitude, lng: center.longitude }}
        defaultZoom={14}
        gestureHandling="greedy"
        style={{ width: '100%', height: '100%' }}
      >
        {me && (
          <AdvancedMarker position={{ lat: me.latitude, lng: me.longitude }} title="You are here">
            <div style={{ width: 16, height: 16, borderRadius: 8, background: '#2563EB', border: '2px solid #FFFFFF' }} />
          </AdvancedMarker>
        )}
        {garages.map((g) => (
          <AdvancedMarker
            key={g.id}
            position={{ lat: g.latitude, lng: g.longitude }}
            title={pinLabel(g)}
            onClick={() => onSelect(g.id)}
          >
            <div
              style={{
                width: 32, height: 32, borderRadius: 16, border: '2px solid #FFFFFF', color: '#FFFFFF', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center', background: pinColor(g, selectedId),
              }}
            >
              P
            </div>
          </AdvancedMarker>
        ))}
      </Map>
    </APIProvider>
  );
}
```

---

## Sources

- Google Maps: [price list](https://developers.google.com/maps/billing-and-pricing/pricing), [billing overview](https://developers.google.com/maps/billing/overview/), [service terms on storing results](https://cloud.google.com/maps-platform/terms/maps-service-terms)
- Expo: [SDK 58](https://expo.dev/changelog/sdk-58), [SDK 59 beta](https://expo.dev/changelog/sdk-59-beta.md), [react-native-maps](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [expo-maps](https://docs.expo.dev/versions/latest/sdk/maps/), [push notifications](https://docs.expo.dev/push-notifications/faq/)
- Supabase: [pricing](https://supabase.com/pricing), [database connections](https://supabase.com/docs/guides/database/connecting-to-postgres), [signing keys](https://supabase.com/docs/guides/auth/signing-keys), [access token hook](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook), [realtime broadcast](https://supabase.com/docs/guides/realtime/broadcast), [new-table access change](https://supabase.com/changelog/45329)
- [SSLCommerz developer documentation](https://developer.sslcommerz.com/doc/v4/)
- [Go release history](https://go.dev/doc/devel/release)
