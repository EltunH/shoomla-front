---
type: overview
updated: 2026-12-24
tags: [overview, backend, real-backend, live-check]
---
# Running against the real local backend

Owner rule 2026-12-03: live checks, own live runs, gates and e2e send and receive data through the real backend, not only
the MSW mock. Since 2026-12-24 (Phase BS) every module works on it and `npm run dev` opens it (Q753 a). The full recipe is
repo `docs/process/REAL_BACKEND.md`; this page keeps what a new session must know. Back to [[index]]; per module the
section or note «Backend sync» of its page, states in [[Module Status]].

## Setup in short

| What | Where |
|---|---|
| Backend | `C:\Users\user\Desktop\Shoomla Backend` (NestJS, yarn), `main` `509b7def`; read-only for the frontend (Q754 a) |
| Database | Docker container `shoomla-postgres`, `127.0.0.1:5433`: `DATABASE_PORT=5433` on every backend command |
| API | `http://localhost:5000`, `node dist/main` with the variables of `REAL_BACKEND.md` «Start» (no real e-mail leaves) |
| Frontend, real backend | `npm run dev` (http://localhost:5180, opens Chrome); Claude: `npx vite --mode backend --port 5180 --strictPort` |
| Frontend, demo data | `npm run dev:mock` (http://localhost:5173); Claude: `npx vite` |
| Users | `node scripts/parity/backend/seed-users.mjs`: «Shoomla Demo», «Demo Bağı», the six roles `@shoomla.az`, password `demo1234` |
| Parallel runs | `SHOOMLA_TRACK=a node scripts/parity/backend/seed-users.mjs`: own organisation, two orchards, `sahib.a@shoomla.az` ... |

- After every backend pull: `yarn migration:run`, `yarn build`, copy `openapi.json` to `api/`, `npm run api:gen`.
- The `/v1` proxy of Vite sends the origin the API expects; login, refresh and logout are refused from another one
  (403 `3.1-origin`). Same origin, so no CORS.
- Stop the API and Vite by PID, never by name. Start the backend from Git Bash.
- CRLF in `docker/postgres/init/*.sh` breaks the first start of the container: fix in `REAL_BACKEND.md`.

## Two traps of the local data

- **`ANALYZE` after a reset, a seed or many live runs.** Without planner statistics `GET /v1/alerts/summary?farmId=all` runs
  into the 30 s limit and answers 503 (BI-2); after it 0.12 s. It changes no data:
  `docker exec shoomla-postgres psql -U postgres -d shoomla -c "analyze"`. A new customer's database is probably in the same
  state (inferred by the slice, not measured there).
- **Attendance.** Once an orchard has one attendance day, every work of a day needs that day's attendance record first
  (`3.6.5-N2`; today and the 3 days before, pending counts). `live-bs7.mjs` writes the record itself on «Demo Bağı»; the
  attendance steps of `live-b4.mjs` stay on «Demo Bağı 2».

## Checks that run on it

| Check | Command | What |
|---|---|---|
| Smoke | `node scripts/parity/backend/smoke.mjs` | every built screen as the Owner: answers >= 400 and contract errors; an empty orchard proves little |
| Live run per slice | `node scripts/parity/backend/live-<slice>.mjs [appUrl]` | `a1` .. `a5`, `b1` .. `b4`, `b5a`, `b5b`, `c1` .. `c3`, `c4a`, `c4b`, `c5`, reviews `bs4c`, `bs4de`, `cr-a`, `cr-b`, last backend `bs7`; every write is read back |
| Scenarios | `npm run e2e:backend` (`-- season` for one) | `e2e-backend/`: season, money, people, tara, lots, machine, agronomy, roles, session, platform; not part of `verify` or `e2e` |
| Security | `node scripts/security/<name>.mjs` | `tenancy`, `roles`, `session`, `input`, `browser`, `headers`; this machine only |
| Mock against the contract | `VITE_CONTRACT_ANSWERS=record`, `scripts/parity/backend/answers-report.mjs` | mock answers against the response schemas |

- Settings of the scenarios: `SHOOMLA_APP`, `SHOOMLA_API`, `SHOOMLA_TRACK`. Orchards made by a run are archived at its end; a
  platform customer cannot be deleted and stays suspended.
- Never press «Çıxış» in the platform panel during a run: it ends the administrator's sessions of every track.
- Heavy commands of parallel agents go through `bash scripts/backend-sync/heavy.sh <command>` (one lock for the machine).

## Security review (repo `docs/backend/sync-2026-12/bs6-security.md`)

No way was found to read or change another organisation's or orchard's data, or to act above the role. Six frontend findings
(F-1 .. F-6), all fixed, F-6 (development tools) in `cd169d7f`. An image built before 2026-12-24 keeps the old headers until
it is built again. Not checked: the production server, the tunnel, TLS, Firefox and Safari. `tenancy.mjs` reports 3 failures: that is BI-17.

## Backend issues

`docs/backend/BACKEND_ISSUES-2026-12.md` (BI-1 .. BI-20 and the requests). First for the backend team: BI-16 (live secrets in
the backend repository), BI-2 (503 on a young database), BI-4 (a tara purchase valued 0), BI-5 (field moves without a retry
key), BI-20 (dose of a job for one sort).

## History

On 2026-12-03 (`cdf45683`) a reload lost the session and 13 routes were missing; all of it answers now
(`REAL_BACKEND.md` «Smoke», output of that day in `scripts/parity/backend/out/smoke.txt`).
