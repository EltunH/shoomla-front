---
type: overview
updated: 2026-12-03
tags: [overview, backend, real-backend, live-check]
---
# Running against the real local backend

Owner rule 2026-12-03: live checks, the builder's own live runs, parity gates and e2e send and receive data through the
real backend too, not only the MSW mock (repo `docs/process/REAL_BACKEND.md:3-4`; `task_plan.md` «Phase DS» line «Owner
rule 2026-12-03 … Status: complete»). Set up in commit `1c7a7267` (`.env.backend`, `vite.config.ts` `/v1` proxy,
`scripts/parity/backend/seed-users.mjs`, `smoke.mjs`, `out/smoke.txt`). The full recipe stays in the repo file; this
page keeps what a new session must know. Back to [[index]]; first used by [[Dashboard]].

## Setup in short (`docs/process/REAL_BACKEND.md`)

| What | Where |
|---|---|
| Backend repo | `C:\Users\user\Desktop\Shoomla Backend` (NestJS, yarn), measured at `main` `cdf45683` |
| Database | Docker container `shoomla-postgres` on `127.0.0.1:5433` (5432 is taken by another project): `DATABASE_PORT=5433` on every backend command |
| API | `http://localhost:5000`, started with `node dist/main` and `APP_PUBLIC_URL=http://localhost:5180`, `BREVO_SMTP_HOST=127.0.0.1 BREVO_SMTP_PORT=9` (no real e-mail) |
| Frontend on the real backend | `npx vite --mode backend --port 5180 --strictPort` (`VITE_API_MOCKING=false`, calls its own origin, the `/v1` proxy forwards to :5000) |
| Frontend on the mock | `npx vite` on 5173, unchanged |
| Users | `node scripts/parity/backend/seed-users.mjs`: org «Shoomla Demo», orchard «Demo Bağı», `sahib@` OWNER, `muhasib@` ACCOUNTANT, `menecer@` MANAGER, `aqronom@` AGRONOMIST, `operator@` OPERATOR, `baxis@` VIEWER, `@shoomla.az`, password `demo1234` |

- Why the proxy: login / refresh / logout go with `credentials: 'include'`; the backend's CORS sends no
  `Access-Control-Allow-Credentials`, so the browser refused the cross-origin login; same origin needs no CORS
  (`REAL_BACKEND.md:47-53`).
- Start the backend from Git Bash (its scripts call `rm`); stop the API and vite by PID, never by name
  (`REAL_BACKEND.md:22`, `:78-83`).
- The database starts empty: the mock-only states (`yeni@`, `sezon@`, `teskilat@`, `bos@`, «Bütün bağlar» over two
  farms, filled data) do not exist; a second farm needs the platform farm limit raised (`REAL_BACKEND.md:74-76`). Slice
  data is created through the real API by per-slice seed scripts (DS: `scripts/parity/ds/ds*-backend-seed.mjs`).
- Windows pitfall: CRLF in the backend's `docker/postgres/init/*.sh` breaks the container init; fix and reset recipe in
  `REAL_BACKEND.md:96-107`.

## Smoke 2026-12-03 (`scripts/parity/backend/out/smoke.txt`)

`smoke.mjs` logs in as the Owner, opens each built screen by client-side navigation and lists every answer ≥ 400 and
every contract (Zod) error. «Works» means no refused call and no contract error **on an empty database**; filled list
rows are not tested yet (`REAL_BACKEND.md:111-113`).

Works: `/` (dashboard), `/field-work`, `/finance?tab=write-offs`, `/irrigation`, and all 14 registry tabs (customers,
suppliers, landowners, products, varieties, tasks, materials, units, losses, categories, staff, workers, users, config).

Fails, and why:

- **Session does not survive a reload**: the app refreshes with the httpOnly cookie and an empty body (ADR 0004); the
  backend wants `{ refreshToken }` in the body, `POST /v1/auth/refresh` → 422; after a reload the app is on `/login`.
- **Routes missing in the backend** (404, or 422 «uuid is expected» where `/:id` caught the segment), 13:
  `/v1/parcels/groups` (`/orchards`), `/v1/plantings/kpis` (`/plantings`), `/v1/materials/stock-summary`,
  `/v1/materials/field` (`/materials`), `/v1/finance/other-income`, `/v1/finance/summary`,
  `/v1/balances/wages/categories`, `/v1/balances/summary`, `/v1/balances/today`, `/v1/finance/maya/overview`,
  `/v1/finance/capex-summary`, `/v1/finance/shipments`, `/v1/finance/storage-lots` (Maliyyə tabs).
- **Parameters refused** (422 «property X should not exist» or a required one missing), 4:
  `/v1/plantings/parcel-summary` (`page`, `limit`), `/v1/finance/events` (`group`), `/v1/alerts/summary` (`seen`),
  `/v1/finance/income-summary` (requires `seasonId`, the app sends only `farmId`).

Every one of these is already requested in `docs/backend/FINAL-2026-12.md` (repo `progress.md` «RESUME HERE», not
re-checked line by line here), which the owner had not yet sent on 2026-12-03. Those screens stay on MSW until the
backend builds them; re-run the smoke after each backend pull. Backend document 1 (phase BD1) adds this smoke as its
section BD1b ([[Decision Log]] §12, option C).

## What the dashboard showed there

See [[Dashboard]] «On the real backend»: every dashboard read 200 and Zod-clean for Owner and Viewer at 1280 / 390; the
bağlararası lines «—» because `/balances/summary` 422; S1 «40 ₼» opens an empty Kassa list because
`/balances/wages/categories` is 404 (gate DS R2-2, BR-78).
