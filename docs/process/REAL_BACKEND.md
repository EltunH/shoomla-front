# Running the frontend against the real backend (local)

Owner 2026-12-03: live checks, own live runs, parity gates and e2e send and receive data through the real backend, not
only the MSW mock. This page is the measured local recipe (2026-12-24, backend `main` at `509b7def`). The backend's own
recipe is its `README.md` «Run it locally»; the steps below follow it and add only what this machine needs.

## Ports and names

| What                      | Where                                                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Backend repo              | `C:\Users\user\Desktop\Shoomla Backend` (NestJS, yarn 4.14.1)                                                     |
| PostgreSQL + PostGIS      | container `shoomla-postgres`, `127.0.0.1:5433` (volume `shoomla_shoomla-pgdata`)                                  |
| API                       | `http://localhost:5000` (`PORT` in the backend `.env`), Swagger `/docs`, `GET /health`                            |
| Frontend, real backend    | `http://localhost:5180` (`npm run dev`; without a browser tab `npx vite --mode backend --port 5180 --strictPort`) |
| Frontend, MSW mock (demo) | `http://localhost:5173` (`npm run dev:mock`; `npx vite`)                                                          |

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
DATABASE_PORT=5433 APP_PUBLIC_URL=http://localhost:5180 AUTH_COOKIE_SECURE=false AUTH_THROTTLE_LIMIT=1000 \
  BREVO_SMTP_HOST=127.0.0.1 BREVO_SMTP_PORT=9 node dist/main
```

- `APP_PUBLIC_URL` is the origin of the invite / reset links the API writes (`/parol-teyin-et?token=…`).
- `AUTH_COOKIE_SECURE=false`: plain-http development, the refresh cookie is `shoomla_refresh` without Secure (backend README
  «Auth»). `AUTH_THROTTLE_LIMIT=1000`: live scripts sign in often (default 10 a minute); leave it out for a throttle test.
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
own origin, and the `/v1` proxy in `vite.config.ts` forwards to `http://localhost:5000`. Why the proxy: since
2026-12 the backend takes login / refresh / logout only from the `APP_PUBLIC_URL` origin (403 `3.1-origin`), so the proxy
sends that origin for every dev server, whatever its port. Same-origin needs no CORS. The mock mode never calls `/v1` on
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

## Planner statistics (after a reset, a seed or many live runs)

`docker exec shoomla-postgres psql -U postgres -d shoomla -c "analyze"`

A young database has no statistics for its small tables, and `GET /v1/alerts/summary?farmId=all` then runs into the 30 s
statement limit and answers 503 (BI-2). It changes no data.

## Smoke

`node scripts/parity/backend/smoke.mjs > scripts/parity/backend/out/smoke.txt` logs in as the Owner, opens each built screen by
client-side navigation and lists every API answer >= 400 and every contract (Zod) error. An empty farm proves little: row
shapes appear only with data. The refusals of 2026-12-03 (missing routes, refused query keys, lost session on reload) were
measured against `cdf45683`; at `e6c1b287` (2026-12-24) the session survives a reload and those routes answer.

## Scenario tests (cross-module chains through the UI)

`e2e-backend/` holds Playwright chains on the real API: a season, the money, the people, tara, lots and loads, a machine
and its fuel, agronomy and water. Each makes its own orchard, works out its figures by hand and archives the orchard at the
end. They are not part of `npm run verify` or `npm run e2e`.

```bash
npx vite --mode backend --port 5180 --strictPort   # in another terminal
npm run e2e:backend                                # all; `npm run e2e:backend -- season` for one
```

`roles`, `session` and `platform` run on the filled orchard «Demo Bağı» instead and make their own users, roles and customer; the
customer cannot be deleted and stays suspended. `platform` reads the administrator from the backend's `.env` and waits while
another run is inside a support session.

`SHOOMLA_APP` = the app's address (default `http://localhost:5180`), `SHOOMLA_API` = the API's (default
`http://localhost:5000`), `SHOOMLA_TRACK` = the organisation of the users (default `b`).

## Separate organisations for parallel runs

`SHOOMLA_TRACK=a node scripts/parity/backend/seed-users.mjs` creates «Shoomla Demo A» with two farms and the users
`sahib.a@shoomla.az`, `muhasib.a@` ... (any hex digit, password `demo1234`). One API and one database serve them all.
