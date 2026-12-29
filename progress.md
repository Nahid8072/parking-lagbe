# Progress

Claude Code reads this file at the start of every step and updates it at the end.

## Status

States: Not started, In progress, Partial, Done.

| Step | Name | State | Finished |
| --- | --- | --- | --- |
| 1 | Project setup | Done | 2026-12-29 |
| 2 | Database | Not started | |
| 3 | Go services, Redis and gateway | Not started | |
| 4 | Website foundation and design system | Not started | |
| 5 | Sign-in, roles and profile | Not started | |
| 6 | Garage management | Not started | |
| 7 | Map, location and discovery | Not started | |
| 8 | Booking | Not started | |
| 9 | Payment | Not started | |
| 10 | Reviews | Not started | |
| 11 | Home, dashboards and notifications | Not started | |
| 12 | Full mobile UI and speed audit | Not started | |
| 13 | Full functional testing | Not started | |
| 14 | Pilot with real users | Not started | |
| 15 | Learn, then open to everyone | Not started | |

## Decisions

"Default" means the guide's suggestion is in use until the user changes it.

| Topic | Decision | Set by |
| --- | --- | --- |
| Launch order | Mobile-first website, pilot with real users, public website, then Android and iOS apps | User, 2026-12-29 |
| Rewards | Not in the first version. The PRD lists them as a future feature. | Default |
| Billing | Round up to the next hour | Default |
| Payment deadline | 15 minutes after booking, never later than the start | Default |
| Overnight parking | Not supported. A booking stays within one day. | Default |
| Roles | One role per account | Default |
| New garages | Live at once. An admin can suspend them. | Default |
| Payment gateway | SSLCommerz | Default |
| Refund rules | **Open. Needed before Step 9.** | |
| Pilot payments | **Open. Needed before Step 14.** Test payments are recommended, so no real money moves. | |
| Server and domain | **Open. Needed before Step 14.** Refunds need a fixed outgoing IP address. | |
| Email sending service | **Open. Needed before Step 14.** | |

## Waiting on the user

- Protect `main` on GitHub, so changes arrive through pull requests.
- Start Docker Desktop before Step 2. It is installed, but its engine was not running on 2026-12-29.

## Known problems

- `npm audit` reports 3 moderate problems in packages that came with the Expo template. Not investigated. `npm audit fix --force` would make breaking changes, so it was not run.
- `eslint` 9 is marked as no longer supported, but it is the version `expo lint` installs for SDK 58.

## Log

Newest first.

<!--
Rules for Claude Code

- Start of a step: set its state to In progress.
- End of a step: update the Status table (dates as YYYY-MM-DD), Decisions, Waiting on the user, and
  Known problems. Remove items that are resolved. Then add one entry at the top of the Log.
- Describe only what was really done. List failed and unrun checks as plainly as passed ones.
- Keep an entry under about 40 lines. Never put secrets here.
- Do not rewrite old entries. If one was wrong, say so in a new entry.

Entry format

### Step N: name (YYYY-MM-DD) - Done | Partial

**Done**
- N.1 What was built, with the main files

**Checks**
- Passed: command or check, and its result
- Not run: check, and why

**Different from the guide**
- What changed and why, or "Nothing"

**For the next step**
- Anything the next session must know, or "Nothing"
-->

### Step 1: Project setup (2026-12-29) - Done

**Done**
- 1.1 Tools: Node 26.15.1, Go 1.27.5, Git 2.55.0, Docker 29.9.3 (client only, engine not running)
- 1.2 Expo SDK 58 website in `app/`, demo screens removed, one start screen in `app/src/app/index.tsx`
- 1.3 `services/` copied from reference, unchanged
- 1.4 `supabase/` created, with project ID `parking-lagbe`
- 1.5 `.env.example`, `app/.env.example`, `compose.yaml` and the ignore rules
- 1.6 `.github/workflows/ci.yml`, on Node 26 and the Go version in `go.mod`
- 1.7 `README.md`

**Checks**
- Passed, in the project and again in a clean clone: `npx tsc --noEmit`, `npx expo lint`, `npx expo install --check`, `npx expo export -p web`, `go vet ./...`, `go build ./...`. `npm ci` passed in the clone.
- Passed: `git status` shows no secret or generated file, and every ignore rule in 1.5 matches
- Passed: the production build shows the start screen in a browser at 320 px wide
- Not run: the workflow on GitHub, because nothing is pushed yet
- Not run: `go test` and the Compose file. They need a database and Docker, and belong to Steps 2 and 3.

**Different from the guide**
- Also removed the template's `AGENTS.md`, `.claude/settings.json`, README and licence. `AGENTS.md` gave install rules that conflict with `CLAUDE.md`, and the settings file turned on a Claude plugin nobody asked for.
- Added a two-colour `app/src/theme.ts`, so the start screen follows the colour rule. Step 4 fills it in.

**For the next step**
- The Supabase CLI (3.8.0) now writes `supabase/config.jsonc`, not `config.toml`. Use that file wherever the docs say `config.toml`.
- Folders still empty hold a `.gitkeep`. Delete it when the first real file arrives.
