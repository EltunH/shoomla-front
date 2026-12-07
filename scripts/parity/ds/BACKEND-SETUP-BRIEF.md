# Brief: run the real backend locally and point the frontend at it

Owner 2026-12-03: «artıq back-end varsa, back-end işləməlisən» — live checks, own live runs, parity gates and e2e
must send and receive data through the real backend, not only the MSW mock. The backend repo is cloned at
`C:\Users\user\Desktop\Shoomla Backend` (`https://github.com/Bekaring-Development/Zami.git`, branch `main`, head
`cdf45683`, NestJS). The frontend is `C:\Users\user\Desktop\Shoomla Front`; today `.env.development` has
`VITE_API_BASE_URL=http://localhost:3000` and `VITE_API_MOCKING=true`.

## Do

1. Read the backend `README.md`, `CLAUDE.md`, `docker-compose.yml`, `package.json` scripts, `.env*.example` / config
   files. Follow its own documented local-run recipe; do not invent one.
2. Start its services (PostgreSQL and whatever else the compose file needs) with Docker Desktop (installed, Docker
   29.4.3; start Docker Desktop first if the daemon is down). Install backend deps with its package manager
   (`yarn.lock` is there), run its migrations and seed, start the API in the background (`run_in_background`).
   A local `.env` for the backend is fine (do not commit it; do not commit anything to the backend repo; never push it).
3. Find how a first user / organisation / orchard gets created on a fresh database (seed, bootstrap script, Super
   Admin route, register flow). Create the local equivalents of the frontend demo users where the backend allows it
   (Owner `sahib@shoomla.az`, Mühasib, Menecer, Aqronom, Operator, Viewer; password `demo1234`), with at least one
   orchard. Write down exactly how.
4. Frontend: add a way to run against the real backend without breaking the mock default, e.g. a Vite mode file
   `.env.backend` (`VITE_API_MOCKING=false`) started with `npx vite --mode backend`. Check how the app reads these flags
   (`src/shared/config/env*` or similar) before adding anything. Check CORS and the httpOnly refresh cookie across
   5173 → backend port; if cookies fail cross-origin, use the smallest fix (a Vite dev proxy) and say why. Smallest
   change, no new dependency without a stated reason. Never run `npm run dev` (it opens Chrome); use `npx vite`.
5. Smoke check headless (Playwright, scripts under `scripts/parity/backend/`): log in as Owner, open each built
   screen (land, plantings, field work, materials, finance tabs, registry, alerts), and record per screen: works /
   request fails (route, status, error code) / shape mismatch (Zod error). Save the output under
   `scripts/parity/backend/out/`. Do not fix frontend screens in this task; list the failures.
6. Write the recipe in `docs/process/REAL_BACKEND.md` (start, stop, reset the DB, seed users, ports, the frontend
   mode, known failures) and one row in the project `CLAUDE.md` «Commands» table pointing to it.

## Rules

- Never kill processes by name; stop only by PID you started. Leave the backend and the DB running at the end and say
  the PIDs / container names.
- Do not touch `docs/process/PARITY_GATE.md`. No heredoc / `python -c` / `node -e` / `sed -i` / `printf >>` /
  PowerShell Set-Content writes: use the Write / Edit tools.
- Frontend commit by pathspec only: `git commit -F <msg file> -- <files>`, check `git diff --cached --name-only`
  first; message `chore(dev): run the frontend against the local backend`, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The pre-commit hook runs; never `--no-verify`. Do not push.
- Do not change the Vitest unit tests (they stay on MSW).
- If something needs a secret or an external account you do not have, stop that step and report it.
- Stop well before ~150 tool calls; hand back what is done and what remains.

## Hand back (short)

How to start / stop / reset; the users created; the frontend mode command; the commit hash; the smoke table
(screen → works / failing route + status + code); blockers.
