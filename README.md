# Parking Lagbe

A parking marketplace for Bangladesh. Drivers find and book a space, and garage owners rent theirs out. It starts as a website for phone browsers. Android and iOS apps come later, from the same code.

Built with Expo (web), Go services, Redis, PostgreSQL on Supabase, and Google Maps.

## Run it

You need Node.js 26, Go 1.27, Docker Desktop and Git.

Website, at http://localhost:8081:

```bash
cd app
npm ci
npx expo start --web
```

Local database, with Docker running. `db reset` deletes the local data and builds it again:

```bash
docker compose up -d redis
npx supabase start
npx supabase db reset
```

Check the services against it:

```bash
cd services
go vet ./...
go test ./...
```

The sign-up and access tests are skipped unless `SUPABASE_PUBLISHABLE_KEY` holds the publishable key that `npx supabase status` prints.

Emails that the local Supabase sends, such as the link that confirms a new account, arrive in the mailbox at http://127.0.0.1:54324.

API at http://localhost:8000, with two copies of the booking service. It needs `.env`, copied from `.env.example`, and the local database running:

```bash
docker compose up --build --scale booking=2
```

Check the website. This builds it, makes a test customer and a test owner in the local database, and opens every page. It needs Supabase and the API running, and the settings below. Restart `expo serve` after each build:

```bash
cd app
EXPO_PUBLIC_SHOW_PARTS=1 npx expo export -p web
EXPO_PUBLIC_SHOW_PARTS=1 npx expo serve --port 8090
```

```bash
cd app
export WEB_URL=http://localhost:8090
node e2e/make-accounts.mjs
AUDIT=quick npx playwright test
```

The saved sign-ins last an hour. To sign in by hand, use the accounts at the top of [app/e2e/make-accounts.mjs](app/e2e/make-accounts.mjs).

Settings: copy `.env.example` to `.env`, and `app/.env.example` to `app/.env.local`, with the publishable key that `npx supabase status` prints. Never commit the copies.

## Deployment

Vercel builds the website from `app/`: a merge to `main` updates the live site, and other branches get a preview address. Settings are in [app/vercel.json](app/vercel.json), and [app/api/index.js](app/api/index.js) starts the web server there. The Go services do not run on Vercel. GitHub Actions checks every pull request and every change on `main`. Vercel does not wait for those checks, so `main` must require them.

## Where things are

- [DEVELOPMENT_GUIDE.md](DEVELOPMENT_GUIDE.md): the build, step by step
- [progress.md](progress.md): what is done and what is waiting
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): design, reasons and cost
- [docs/UI_GUIDE.md](docs/UI_GUIDE.md): interface rules
- `app/` is the website, `services/` the Go API, `supabase/` the database
