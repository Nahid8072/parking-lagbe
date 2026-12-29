# Architecture

**Current plan: a website for phone browsers first, Android and iOS later.** Notes below about phone apps apply to that later stage, described in `docs/NATIVE_APPS_LATER.md`.

Background for `DEVELOPMENT_GUIDE.md`: the design, the reasons, versions and cost. Prices, limits and versions were checked on 28 December 2026.

## What differs from the PRD and the brief

| Topic | PRD | This guide | Why |
| --- | --- | --- | --- |
| Web app | Separate Next.js app | Expo, exported for web | The Android and iOS apps can reuse it later. The price is a heavier first load: a nearly empty build measured about 515 KB of compressed JavaScript. If the web were the only goal, Next.js would be lighter. |
| Backend | Supabase functions | Go microservices | Your choice. Supabase still provides PostgreSQL, sign-in, file storage and realtime. |
| Map | OpenStreetMap and Leaflet | Google Maps | Your choice. Do not mix the two: Google's terms forbid showing Places, Geocoding or Routes results on a non-Google map. |
| Available spaces | Total minus all overlapping bookings (15.7) | Total minus the **peak** number in use at one moment | The PRD formula rejects valid bookings. With 2 spaces, bookings at 10–11 and 11–12 both overlap a 10–12 request, so it gives 0 left, although 1 space is free throughout. |
| Payment deadline | Booking start time (16.5) | 15 minutes after booking, or the start time if sooner | With the PRD default, someone can hold a space for days without paying. It is one setting, `PAYMENT_HOLD`. |

Two parts of the brief need a plain correction:

- **Redis does not balance load.** It stores data in memory. A gateway (Traefik here) spreads requests across copies of each Go service. Redis is what makes several copies safe: rate limits, caches and events live in it, not in one copy's memory.
- **Google Maps is not entirely free.** The native map on Android and iOS has unlimited free use. The web map and address search have a monthly free allowance, then cost money, and production use needs a Google Cloud billing account. See [Cost](#cost). The user's live position comes from the phone's GPS through `expo-location`, which costs nothing.

## Architecture

```text
  Website in phone browsers (Expo web)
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

**A caution about microservices.** Five services are more work to run than one. The build steps add them one at a time as features need them, so you start with two. If the team is one or two people, you can run several services' routes in one Go program first. The schemas and events stay the same, so splitting later is easy.

### What Redis is used for

| Use | How | If Redis is down |
| --- | --- | --- |
| Events between services | Redis Streams with one consumer group per service | Events wait in the outbox tables |
| Rate limits | Counter with an expiry, shared by all copies | Requests are allowed |
| Search cache | Results for 15–30 seconds, keyed by rounded position, radius, vehicle type and time | Query PostgreSQL |
| Reference data cache | Amenities for 1 hour | Query PostgreSQL |

Never decide whether a space is free from the cache. The cache only draws the map.

## Versions

| Tool | Version | Note |
| --- | --- | --- |
| Node.js | 24 or 26 | Expo SDK 58 needs 22.13+, 24.3+ or 26+ |
| Expo SDK | 58 | React Native 0.88.2, React 19.3.0. SDK 59 is in beta and expected in early January 2027. Start on 58 and upgrade after the MVP. |
| react-native-maps | 1.29.11 | Later, for the phone apps |
| @vis.gl/react-google-maps | 1.10 | Web map only |
| Go | 1.27.5 | |
| pgx / go-redis / chi | 5.14.1 / 9.24.1 / 5.5.0 | Database, Redis and routing |
| golang-jwt / keyfunc | 5.4.0 / 3.9.2 | Checks Supabase sign-in tokens |
| Traefik | 3.8 | Gateway |

Don't use `expo-maps` here. On iOS it supports only Apple Maps.

Install Expo packages with `npx expo install`, never plain `npm install`, so versions match the SDK. This avoids the Expo Go and Metro errors listed in PRD 33.

## Decisions to confirm

PRD section 36 leaves these open. These are the defaults and the reasons. The live record of what was decided is in `progress.md`.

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

## Cost

**Google Maps** (global price list, updated 16 December 2026). Each allowance resets monthly and is shared by all projects on one billing account.

| Used for | Product | Free each month | Then, per 1,000 |
| --- | --- | --- | --- |
| Map on Android and iOS | Maps SDK, without a map ID | Unlimited | Free |
| Map on web | Dynamic Maps | 10,000 loads | $7.00 |
| Address suggestions | Autocomplete Requests | 10,000 | $2.83 |
| Position of a chosen address | Place Details Essentials | 10,000 | $5.00 |
| Address from a map pin | Geocoding | 10,000 | $5.00 |

**In a web-only launch, every map is the billed kind.** The free, unlimited map exists only in the phone apps. 10,000 loads is about 330 a day, which is plenty for a pilot but not for a busy public site. That is why search opens on the list, and the map loads only when someone opens it.

To stay inside the free allowance:

- **Do not set a map ID on Android or iOS.** The unlimited price applies only without one. The web map does need one.
- **Set daily quotas in Google Cloud.** A budget alert only sends an email and does not stop spending. A quota stops requests. About 320 a day keeps you under 10,000 a month.
- Search your own garages and areas first, and call Google only when nothing matches.
- Measure distance with PostGIS, not the Routes API.
- For directions, open the Google Maps app with a link. That needs no API key: `https://www.google.com/maps/dir/?api=1&destination=23.82,90.39`
- On the web, keep one map mounted. Each new map counts as a load.

**Supabase.** Free gives 500 MB of database, 1 GB of files, 50,000 monthly users, 200 realtime connections and no backups, and it pauses a project after one week without activity. That suits development. Use Pro, from $25 a month, for production: 8 GB, daily backups, 500 realtime connections, no pausing.

**Email.** Supabase's built-in email sends 2 messages an hour, only to your own team. Real users need a separate email service. After connecting one in the dashboard, the limit starts at 30 an hour and can be raised.

**Stores, later.** An Apple Developer account and a Google Play developer account are both paid. Check the current fees when you register.

## How far the reference code was tested

`docs/reference/` holds starter code laid out like the final repository.

- **Tested:** the migrations and Go code ran on PostgreSQL 16 with PostGIS and on Redis 7, with stand-ins for the parts Supabase provides. The tests cover parallel bookings, repeated requests, opening hours, cancellation, expiry, late and double payment, event delivery, reviews, permissions and token checks. The website files passed type checking and built. The screen checker ran in Chromium: a correct sample page passed at all 11 sizes, a page with deliberate faults failed at all 11, and it also ran against a real Expo page.
- **Not tested:** a live or local Supabase project, the SSLCommerz sandbox, Google Maps with a real key, the screen checker in WebKit, or a real phone. The Compose file is valid, but its containers were not started.

## Timeline

These are estimates for a team of three or four people, not measurements.

| Steps | Weeks |
| --- | --- |
| 1–4 Foundation and design system | 3–4 |
| 5–11 Features | 11–13 |
| 12–13 UI audit and testing | 2–3 |
| 14 Pilot, including about 2 weeks of use | 3–4 |
| 15 Fixes and public launch | 1–2 |
| **Total** | **20–26** |

To reach real users sooner, leave these for after the pilot: vehicle management, multiple images, clustering, price and amenity filters, and email for anything except confirmations.

## Sources

- Google Maps: [price list](https://developers.google.com/maps/billing-and-pricing/pricing), [billing overview](https://developers.google.com/maps/billing/overview/), [service terms on storing results](https://cloud.google.com/maps-platform/terms/maps-service-terms)
- Expo: [SDK 58](https://expo.dev/changelog/sdk-58), [SDK 59 beta](https://expo.dev/changelog/sdk-59-beta.md), [react-native-maps](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [expo-maps](https://docs.expo.dev/versions/latest/sdk/maps/), [push notifications](https://docs.expo.dev/push-notifications/faq/), [server rendering](https://docs.expo.dev/router/web/server-rendering/), [web apps on the home screen](https://docs.expo.dev/guides/progressive-web-apps/)
- Supabase: [pricing](https://supabase.com/pricing), [database connections](https://supabase.com/docs/guides/database/connecting-to-postgres), [signing keys](https://supabase.com/docs/guides/auth/signing-keys), [access token hook](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook), [realtime broadcast](https://supabase.com/docs/guides/realtime/broadcast), [new-table access change](https://supabase.com/changelog/45329), [email limits](https://supabase.com/docs/guides/auth/auth-smtp)
- [SSLCommerz developer documentation](https://developer.sslcommerz.com/doc/v4/)
- [Go release history](https://go.dev/doc/devel/release)
