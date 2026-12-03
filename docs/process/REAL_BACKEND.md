# Running the frontend against the real backend (local)

Owner 2026-12-03: live checks, own live runs, parity gates and e2e send and receive data through the real backend, not
only the MSW mock. This page is the measured local recipe (2026-12-03, backend `main` at `cdf45683`). The backend's own
recipe is its `README.md` «Run it locally»; the steps below follow it and add only what this machine needs.

## Ports and names

| What                         | Where                                                                                  |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| Backend repo                 | `C:\Users\user\Desktop\Shoomla Backend` (NestJS, yarn 4.14.1)                          |
| PostgreSQL + PostGIS         | container `shoomla-postgres`, `127.0.0.1:5433` (volume `shoomla_shoomla-pgdata`)       |
| API                          | `http://localhost:5000` (`PORT` in the backend `.env`), Swagger `/docs`, `GET /health` |
| Frontend, real backend       | `http://localhost:5180` (`npx vite --mode backend --port 5180 --strictPort`)           |
| Frontend, MSW mock (default) | `http://localhost:5173` (`npx vite`), unchanged                                        |

Port 5432 is taken on this machine by another project's container (`aqua-postgres`), so the backend's database runs on
5433: `DATABASE_PORT=5433` is set in the shell for every backend command (an environment variable wins over the
backend's tracked `.env`, for Docker Compose and for the API alike). Redis is in the backend's compose file but no
backend code uses it (no `REDIS_` read under `src/`), so only `postgres` is started, as the README says.

## Start (from Git Bash: the backend scripts call `rm`, which PowerShell / cmd lack)

```bash
cd "/c/Users/user/Desktop/Shoomla Backend"
# Docker Desktop must be running (start it from the Start menu if `docker version` has no Server part).
DATABASE_PORT=5433 docker compose up -d --wait postgres
DATABASE_PORT=5433 yarn migration:run        # first time and after every backend pull
yarn build                                   # the API and the bootstrap script run from dist/
DATABASE_PORT=5433 yarn bootstrap:superadmin # first time only: the platform admin from the backend .env
DATABASE_PORT=5433 APP_PUBLIC_URL=http://localhost:5180 BREVO_SMTP_HOST=127.0.0.1 BREVO_SMTP_PORT=9 node dist/main
```

- `APP_PUBLIC_URL` is the origin of the invite / reset links the API writes (`/parol-teyin-et?token=…`).
- `BREVO_SMTP_HOST=127.0.0.1 BREVO_SMTP_PORT=9` stops real e-mail: the backend `.env` carries a working Brevo relay,
  and an invite would otherwise go out to the demo addresses. The API logs «Invitation … was not sent» and still
  creates the user (`user.service.ts` `deliverInvite`).
- `yarn install --immutable` once after the clone or a pull that changes `yarn.lock`.

Then the frontend (from this repo):

```bash
npx vite --mode backend --port 5180 --strictPort
node scripts/parity/backend/seed-users.mjs   # first time on a fresh database: org, orchard, the six users
```

`.env.backend` sets `VITE_API_MOCKING=false` (no MSW) and `VITE_API_BASE_URL=http://localhost:5180`: the app calls its
own origin, and the `/v1` proxy in `vite.config.ts` forwards to `http://localhost:5000`. Why the proxy: the app sends
login / refresh / logout with `credentials: 'include'` (the httpOnly refresh cookie, ADR 0004); the backend's CORS
allows the `APP_PUBLIC_URL` origin but sends no `Access-Control-Allow-Credentials`, so the browser refused the login
preflight cross-origin (measured: `scripts/parity/backend/smoke.mjs` before the proxy, «blocked by CORS policy … the
value of the 'Access-Control-Allow-Credentials' header»). Same-origin needs no CORS. The mock mode never calls `/v1` on
the dev server, so the proxy does not touch it.

## Users (created by `scripts/parity/backend/seed-users.mjs`)

Accounts are not self-registered (backend README «The first accounts»). The script: platform login as the superadmin
(`SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`, read from the environment or the backend's tracked dev `.env`) →
`POST /v1/platform/organizations` (org «Shoomla Demo», owner `sahib@shoomla.az`; the answer carries the first invite
link) → `POST /v1/auth/reset-password` with the link's token → Owner login → `POST /v1/farms` («Demo Bağı», Quba; a new
organisation's farm limit is 1) → per user `POST /v1/users` (scope all farms) → `POST
/v1/platform/organizations/{orgId}/users/{userId}/invite-link` → `reset-password`. Fixed `clientUuid`s make it safe to
run again; a user who can already log in is skipped; a login 429 (throttle: 10 a minute) is waited out.

| E-mail                | Role       |
| --------------------- | ---------- |
| `sahib@shoomla.az`    | OWNER      |
| `muhasib@shoomla.az`  | ACCOUNTANT |
| `menecer@shoomla.az`  | MANAGER    |
| `aqronom@shoomla.az`  | AGRONOMIST |
| `operator@shoomla.az` | OPERATOR   |
| `baxis@shoomla.az`    | VIEWER     |

Password `demo1234` for all. The mock-only states (`yeni@`, `sezon@`, `teskilat@`, `bos@`, «Bütün bağlar» over two
farms, filled data) do not exist here: the database starts empty, and a second farm needs the platform to raise the
limit (`PATCH /v1/platform/organizations/{orgId}/farm-limit`).

## Stop

- API: stop the `node dist/main` process by its PID (`Get-NetTCPConnection -LocalPort 5000 -State Listen` shows it).
  Never by name.
- Frontend: stop the vite process on 5180 by its PID the same way.
- Database: `DATABASE_PORT=5433 docker compose stop postgres` (keeps the data).

## Reset the database

```bash
cd "/c/Users/user/Desktop/Shoomla Backend"
DATABASE_PORT=5433 docker compose down -v      # removes shoomla-postgres and its volume: every row is gone
DATABASE_PORT=5433 docker compose up -d --wait postgres
DATABASE_PORT=5433 yarn migration:run
DATABASE_PORT=5433 yarn bootstrap:superadmin
# restart the API, then: node scripts/parity/backend/seed-users.mjs (from this repo)
```

## Windows pitfall: CRLF in the init scripts

With `core.autocrlf=true` the clone's `docker/postgres/init/*.sh` are checked out with CRLF; the container then fails
them («/bin/bash^M: bad interpreter») and the roles `shoomla_app` / `shoomla_migrator` and the test database are never
created (the migrations then fail to connect). Fix once, before the first `up` (no change to the backend's git
content):

```bash
rm docker/postgres/init/*.sh && git -c core.autocrlf=false checkout -- docker/postgres/init/
```

If the volume was already initialised with the broken scripts, reset it (`down -v`, above).

## Known failures (smoke 2026-12-03, `scripts/parity/backend/out/smoke.txt`)

`node scripts/parity/backend/smoke.mjs > scripts/parity/backend/out/smoke.txt` logs in as the Owner, opens each built
screen by client-side navigation and lists every API answer >= 400 and every contract (Zod) error. «works» means no
refused call and no contract error **on an empty database**: the row shapes of filled lists are not tested yet.

- **Session does not survive a reload**: the app refreshes with the cookie and an empty body; the backend wants
  `{ refreshToken }` in the body (README «Auth: … No cookies»; `POST /v1/auth/refresh` → 422 VALIDATION
  `refreshToken should not be empty`). After a reload the app is on `/login`. Same at app start (harmless there).
- Route missing in the backend (404, or 422 «uuid is expected» where `/:id` caught the segment):
  `GET /v1/parcels/groups`, `/v1/plantings/kpis`, `/v1/materials/stock-summary`, `/v1/materials/field`,
  `/v1/finance/other-income`, `/v1/finance/summary`, `/v1/balances/wages/categories`, `/v1/balances/summary`,
  `/v1/balances/today`, `/v1/finance/maya/overview`, `/v1/finance/capex-summary`, `/v1/finance/shipments`,
  `/v1/finance/storage-lots`.
- Query parameter refused (422 VALIDATION, «property X should not exist»): `GET /v1/plantings/parcel-summary`
  (`page`, `limit`), `GET /v1/finance/events` (`group`), `GET /v1/alerts/summary` (`seen`).
- `GET /v1/finance/income-summary` → 422 `seasonId must be a UUID` (the app sends only `farmId`; the backend requires `seasonId`).
