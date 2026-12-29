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

The API starts working in Step 3 of the guide.

Settings: copy `.env.example` to `.env`, and `app/.env.example` to `app/.env.local`. Never commit the copies.

## Where things are

- [DEVELOPMENT_GUIDE.md](DEVELOPMENT_GUIDE.md): the build, step by step
- [progress.md](progress.md): what is done and what is waiting
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): design, reasons and cost
- [docs/UI_GUIDE.md](docs/UI_GUIDE.md): interface rules
- `app/` is the website, `services/` the Go API, `supabase/` the database
