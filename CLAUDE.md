# Parking Lagbe

Parking marketplace for Bangladesh. **Now: a website for phone browsers.** Android and iOS apps come later, from the same code. Expo (web), Go microservices, Redis, PostgreSQL on Supabase, Google Maps.

## Files that guide the work

- `DEVELOPMENT_GUIDE.md`: the build, as numbered steps. Read only the step you are on.
- `progress.md`: what is done, decisions, open problems. Read it first, update it last.
- `docs/ARCHITECTURE.md`: design, reasons, versions, cost.
- `docs/UI_GUIDE.md`: interface, animation and speed rules, and how to run the UI audit.
- `docs/reference/`: tested starter code, laid out like the final repository.
- `Parking-Lagbe_PRD.md`: product requirements. It is long, so find the section by its heading number and read only that.

If they disagree: the user's latest instruction, then `progress.md` decisions, then `DEVELOPMENT_GUIDE.md`, then the PRD.

## When the user says "complete step N"

Also applies to "step N", "do step N.M" and "next step" (the first step in `progress.md` that is not Done).

1. Read `progress.md`. If an earlier step is not Done, name it and ask before going on.
2. In `DEVELOPMENT_GUIDE.md`, find `## Step N:` and read to the next `## Step`. Then read what its **Read** line lists.
3. Check **Needs from the user**. If something is missing, do every task that does not depend on it, and list exactly what is missing.
4. Work on a branch named `step-N-short-name`, started from the latest `main`. Do the tasks in order. Commit after each task that works.
5. Run every check under **Verify**. Fix what fails and run it again.
6. Update `progress.md` using the rules in that file, and commit it with the work.
7. Reply with what works now, what was not checked, what the user must do, and the next step.

Do one step per request. Do not start the next one unasked.

## When the user says "run the UI audit"

Follow Part 2 of `docs/UI_GUIDE.md` for the pages they name, or for every built page. Fix the problems, do not only list them. Write the report in `docs/UI_AUDIT.md`, and claim only what you really tested.

## Status

If the user asks for "status", answer from `progress.md` and `git log`, and change nothing.

## Marking work done

- A step is **Done** only when every Verify check ran and passed. Otherwise it is **Partial**, and the entry says what is left.
- Never write that a check passed if you did not run it. Say "not run" and why.
- Do not weaken, skip or delete a test to make it pass.

## Rules that must not break

- PostgreSQL is the source of truth. Never decide capacity, price or payment from Redis or the browser.
- Capacity is enforced by the `booking.guard_booking` trigger. Do not add an `available_spaces` counter.
- Only server-side verification with the gateway can mark a payment paid. A redirect or a button never can.
- Change the database only with a new file in `supabase/migrations/`. Never edit a migration that is already on `main`.
- Each service uses its own schema and its own database login. It reads another service's data only through a view or function made for it.
- An event and the change it describes are written in one transaction, through the outbox. Consumers must accept the same event twice.
- Take the user ID from the token, never from the request body. Put ownership in the SQL `where`.
- Money is `numeric` in SQL and text in JSON. Never a float. Show ৳, never $.
- Store times as `timestamptz`. Read opening hours in `Asia/Dhaka`.
- The website uses Supabase only for sign-in, image upload and realtime. Everything else goes through the Go API.
- Build pages from React Native components. Keep browser-only code (`window`, `document`, HTML tags) in small separate files, so the apps can reuse the rest. Do not add packages or code for Android or iOS yet.
- Every page works at 320 px wide, with 44 px touch targets and 16 px input text. Colours, layers and animation times come only from `theme.ts`.
- Secrets never go in Git, in logs, or in a name starting with `EXPO_PUBLIC_`.

## Ask the user first

Pushing to `main`, anything on the production Supabase project, `supabase db push`, putting anything online, inviting or emailing real people, anything that costs money, live payment keys, deleting data, and any choice listed as open in `progress.md`.

## Commands

```bash
cd app && npx expo start --web                 # run the website
cd app && npx tsc --noEmit && npx expo lint    # check the website
cd app && npx expo export -p web && npx expo serve   # production build, use this for audits
cd app && npx playwright test audit            # check every page at 11 sizes; needs WEB_URL
cd services && go vet ./... && go test ./...   # check the services
npx supabase start && npx supabase db reset    # rebuild the local database
docker compose up --build                      # API at http://localhost:8000
```

- Install website packages with `npx expo install`, not `npm install`, so versions match the Expo SDK.
- `go test -race` needs a C compiler. Windows often has none, so there run plain `go test` and let CI run `-race`.
- After changing a library's major version, read its current docs instead of relying on memory.
