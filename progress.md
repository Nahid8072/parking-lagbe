# Progress

Claude Code reads this file at the start of every step and updates it at the end.

## Status

States: Not started, In progress, Partial, Done.

| Step | Name | State | Finished |
| --- | --- | --- | --- |
| 1 | Project setup | Not started | |
| 2 | Database | Not started | |
| 3 | Go services, Redis and gateway | Not started | |
| 4 | App foundation | Not started | |
| 5 | Sign-in, roles and profile | Not started | |
| 6 | Garage management | Not started | |
| 7 | Map, location and discovery | Not started | |
| 8 | Booking | Not started | |
| 9 | Payment | Not started | |
| 10 | Reviews | Not started | |
| 11 | Dashboards and notifications | Not started | |
| 12 | Full testing | Not started | |
| 13 | Deployment | Not started | |

## Decisions

"Default" means the guide's suggestion is in use until the user changes it.

| Topic | Decision | Set by |
| --- | --- | --- |
| Billing | Round up to the next hour | Default |
| Payment deadline | 15 minutes after booking, never later than the start | Default |
| Overnight parking | Not supported. A booking stays within one day. | Default |
| Roles | One role per account | Default |
| New garages | Live at once. An admin can suspend them. | Default |
| Payment gateway | SSLCommerz | Default |
| Refund rules | **Open. Needed before Step 9.** | |
| Host for the Go services | **Open. Needed before Step 13.** Refunds need a fixed outgoing IP address. | |

## Waiting on the user

Nothing recorded yet.

## Known problems

Nothing recorded yet.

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

No steps completed yet.
