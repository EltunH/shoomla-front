# Phase BS - the frontend on the finished backend (owner 2026-12-24)

This file is the brief. Every agent reads it first. State lives here and in `progress.md`; owner decisions taken by
default live in `docs/questions/bs.md`.

## The task (the owner's prompt, made precise)

1. Take the newest backend, run it locally (PostgreSQL in Docker, every migration applied, API on :5000).
2. Make every frontend call, body and parsed answer match what that backend really does. The backend is the fact.
3. Then review the code, then run scenario tests, then security tests. In that order.
4. Frontend and backend run together during every check: requests really go and come back, and what the UI saved is read
   back from the backend.
5. No invented data, field, route, rule or number. A shape comes from `api/openapi.json` or the backend code (file:line).
6. No stop for questions: the recommended option is taken and written to `docs/questions/bs.md`.
7. Three jobs in parallel, with disjoint files or separate worktrees; every merge is checked as a whole.

## Measured start (2026-12-24, 01:00)

| Fact                          | Value                                                                                                | Source                                                 |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Backend taken                 | `main` `e6c1b287` (local clone was `cdf45683`, 606 commits behind)                                   | `git log`                                              |
| Open backend branches         | `final-fix-b` (6 fixes, 3 migrations, same `openapi.json`), `final-scenarios` (tests only)           | `git diff`                                             |
| Migrations applied            | 99, database backed up first (`Desktop/Data/shoomla-db-backups/2026-12-24-before-pull.sql`)          | migration log                                          |
| Contract                      | operations 270 -> 402: 134 added, 2 removed, 266 changed; schemas 423 -> 863                         | contract diff                                          |
| Removed                       | `PUT /v1/roles/{role}/permissions`, `PUT /v1/custom-roles/{id}/permissions`                          | contract diff                                          |
| Typecheck on the new contract | 118 errors in 46 files                                                                               | `scripts/parity/backend/out/typecheck-base.txt`        |
| Live smoke, almost empty farm | 2 contract errors: `/balances/wages/categories`, `/finance/maya/explain`; a reload keeps the session | `scripts/parity/backend/out/smoke-2026-12-24-base.txt` |
| Free RAM                      | 3.9 of 15.6 GB                                                                                       | Windows                                                |

An empty farm proves little: most row shapes appear only with data. BS2 and BS5 therefore run on farms filled through
the UI or the API.

## Rules for every agent

- **Truth order:** backend code, then `api/openapi.json`, then the live answer. The mock and older docs are not evidence.
  If the code and the openapi differ, note it in the backend issue list (below) and follow the running code.
- **Backend repo is read-only** (`C:\Users\user\Desktop\Shoomla Backend`). A backend bug goes to
  `docs/backend/BACKEND_ISSUES-2026-12.md` with file:line, the request, the answer and the expected answer.
- **Frontend feature the backend lacks:** keep it and list it there as a request (owner 2026-11-30). No business math in
  the frontend.
- **Mock (MSW) is for unit tests only** and must answer in the backend's shape. When a route now exists, remove its
  `contractDrift` entry, its «no route yet» fallback in the UI, and the test of that fallback. A real error still shows
  an error state.
- Zod: parse what the screen uses; `satisfies` the generated type stays. Never widen a type or cast (`as`, `any`,
  `@ts-expect-error`) to silence a mismatch. A key the backend may leave out (hidden money) is optional and shows «—».
  When a shared field becomes nullable or optional, check every reader.
- Every UI text in `az.json` and `en.json`. Logical Tailwind utilities only. No visual redesign (style is frozen).
- Code edits follow the `karpathy-guidelines` skill: smallest change, no drive-by refactor. Tests red first, then green.
- Never `--no-verify`, never force-push, never kill a process by name. Never touch ports or containers of other projects.
- **Heavy commands** (full typecheck + build, more than 5 test files, a commit, e2e) run through the machine-wide lock:
  `bash scripts/backend-sync/heavy.sh <command>`. Output goes whole to a file; read only the summary and the failures.
- Budget: about 60 tool calls per agent. Near it, commit what is green and hand the rest back.
- An agent reports: what changed (file:line), what it measured (command + result), what is left, issues filed. «Done»
  only with evidence.

## Phases

### BS0 - Environment

Status: complete (`c502dd91`)

- Backend pulled, migrated, built, running; `openapi.json` vendored, `api:gen` run.
- `seed-users.mjs` sends `Origin`; one organisation per track, so parallel agents never share data.
- The Vite proxy sends the origin the API expects, so several dev servers can use one API.
- `heavy.sh` lock.
- Mock answer check: a mock answer is validated against the openapi response schema (`z.fromJSONSchema`, zod 4.6.7,
  no new dependency). Record mode first: its output is the work list of BS2.

### BS1 - Compile on the new contract

Status: complete (`c502dd91`; first full vitest 83 failed of 5620, then the 58 touched files 1227 / 1227; the next full run is at the
first BS3 merge)

Three agents in the main tree, disjoint files, no commits by agents. Fix the 118 type errors from facts, not casts.

- T1: auth, farm-scope, registry, audit, alerts, dashboard, platform (code, mocks, tests)
- T2: land, plantings, field-work, irrigation, machinery (code, mocks, tests)
- T3: finance, materials + tara (code, mocks, tests)
- Exit: `npm run verify:fast` green, full vitest green, one commit. Worktrees start from it.

### BS2 - Module by module, against the running backend

Status: complete (17 slices; the last ones A5 `16e122f4`, C5 `27dac5c4`, C4b `496ac0c3`)

Three worktrees with their own `node_modules`, one branch and one organisation each. Slices of a track run one after
another, tracks in parallel.

| Track    | Slices, in order                                                                                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A `bs/a` | A1 auth + session + roles + users · A2 registry parties, staff, settings · A3 registry catalogues, imports, exports · A4 dashboard, alerts, search, audit · A5 platform (Super Admin)           |
| B `bs/b` | B1 land + tenure · B2 plantings + seasons · B3 field work (plan, complete, preview) · B4 attendance, irrigation · B5 machinery + fuel, agronomy                                                 |
| C `bs/c` | C1 materials · C2 tara · C3 finance income + sales + lots + shipments · C4a expense, capex, cash, lock, then C4b balances, payments, wages, salaries · C5 maya, write-offs, inter-farm, exports |

Each slice:

1. List the module's calls. For each: query keys, body keys, required keys, enums, limits, answer keys, nullability,
   error codes and rules, role access. Compare with the backend code. Table in `docs/backend/sync-2026-12/<slice>.md`.
2. Fix the frontend; connect the routes that were «pending»; remove dead fallbacks.
3. Bring the mock and tests to the backend shape. No mismatch left for the slice's operations.
4. Live run on the real backend with a filled farm: create, edit, void / delete, list, filter, page 2, a refused write,
   a read-only role. After each write read it back from the API. Script in `scripts/parity/backend/live-<slice>.mjs`.
5. Commit.

No screen may behave differently on the mock and on the real backend. `env.isApiMocking` stands today in `agronomyApi.ts:147`,
`RecommendationForm.tsx:213`, `auditApi.ts:51,81`, `AuditView.tsx:175`, `PlanDrawer.tsx:700` (2026-12-24); after BS2 only
`src/main.tsx` may read it (track A: audit; track B: agronomy, plan drawer).

Exit of a slice: no `CONTRACT` console error, no unexpected 4xx / 5xx, every write read back equal.

### BS3 - Merge

Status: complete (last slice merge `08ca05c4`); the full check of the final code is in BS7. Wave 4 (`0dc15c24`): vitest 5892 / 5892 in
419 files, 15 live scripts passed (c4a on its repeat). Wave 1 (`a4004556`, without `36d44348`): vitest 5665 / 5665 in 408 files, lint, i18n, guards, build and bundle
green (app 841.9 / 845 KB, finance 241.7 / 245 KB); live-a1, live-b1, live-c1 passed on the merged code.

After every wave merge the three tracks into `feat/backend-sync`: typecheck, lint, i18n, guards, full vitest, build,
smoke on the real backend. A conflict is solved by the backend fact, never by «take ours».

### BS4 - Code review

Status: complete (five reviews A .. E, tables in `bs1-notes.md`; fixes `40f3faa1`, `bacfc8ba`, `2057bb83`, `3797397e`, `f7da203a`)

Three read-only reviewers at high effort (one per track area) over the whole diff, then one for cross-module flows
(shared types, cache invalidation, permissions, money and quantity units). Every finding is fixed with a test, or
answered with evidence.

### BS5 - Scenario tests on the real backend

Status: complete (`2b916c29` season, money, people; `a976d426` tara, lots, machines, agronomy; `85322a8b` roles, sessions,
platform)

`e2e-backend/` (Playwright, UI on :5180, API on :5000, no mock), kept in the repo with its own npm script:

- season: kvartal -> planting -> purchase -> work -> harvest -> sale -> payment -> season close -> reopen;
- money: expense, credit, partial payment, void, cash count, transfer between farms;
- wages and salaries; tara with deposit; storage lot and shipment; fuel and machine; recommendation -> work -> evaluation;
- roles: Owner, Accountant, Manager, Agronomist, Operator, Viewer: what each sees and what is refused;
- session: reload, expiry, logout, two tabs, suspended customer; Super Admin: customer, licence, payment, entry session.

Each step asserts the screen and the API answer. The backend's own `final-scenarios` tests are the source of the
expected figures.

### BS6 - Security tests (local instance only)

Status: complete (`98b01a73`, `docs/backend/sync-2026-12/bs6-security.md`; development tools `cd169d7f`)

`security-audit` skill, own local stack only: sign-in throttle, token storage, refresh cookie flags, Origin check,
logout revocation; role and farm checks by direct API calls for every role; a second organisation reading the first
one's ids; injection in text fields shown on screen; CSV formulas in exports; open redirects; secrets in the bundle;
response headers of `nginx.conf`; dependency audit. Frontend findings are fixed, backend findings are filed.

### Parallel: Phase DS - the present design, polished by the «unslop» rules (owner 2026-12-24)

Status: in_progress (worktree `Desktop\shoomla-bs\unslop`, branch `design/unslop`)

- The owner looked at the first redesign (`design/no-slop`, last commit `9de00c89`) and rejected it: branch and worktree
  deleted. The present design stays.
- Reference: github.com/heydamir/unslop (CC BY 4.0, Damir Sokolovsky), read only, not installed. Its «light slop» mode:
  palette, type family, layout and order of sections stay; only the signs found by the audit are fixed.
- Pilot first (shell, dashboard, one list, one dialog), before / after shown to the owner; the other screens only after
  the owner's word. Not merged into `feat/backend-sync` without it.
- Way back: branch `archive/working-2026-12-24` = tag `working-2026-12-24` (`b17ceff8`), the code that runs on :8080.

### BS7 - Close

Status: complete (pushed `ad9f3650` through the full pre-push hook: vitest 6044 / 6044, mock e2e 48 / 48). Backend taken to `509b7def` (58 commits, 4 migrations, backup
`2026-12-24-before-509b7def.sql`); adaptation on `bs/c`. `npm run dev` opens the real backend, `npm run dev:mock` the demo
(Q753). Unused locale keys removed (`a7e0ff86`): 0.3 KB only.

Final check on `e1b8ff5c`: vitest 6043 / 6044, `e2e:backend` 22 / 22, mock e2e 46 / 48, live scripts 17 / 22. The
failures were the checks themselves (`59219093`), no app fault: T-10 lost a race with the preview's 403 (now 6 / 6), the e2e line
expected a rate the backend does not serve (now 12 / 12), a4 looked for a link on a card without one, b1 / b2 read only the first 20
farms, c3 gave no reason below the norm (all four pass now); a1 7.6 read a cached screen (passes after the 30 s staleTime; its
reset-mail rows 7.1, 7.2, 10.2 passed before organisation a reached its limit of 100 mails a day).

- Fetch the backend again; if `main` moved: pull, migrate, vendor the contract, repeat the live runs.
- Bundle: look at splitting the finance chunk, remove unused locale keys, then set `bundle-budget.json` back to measured + 0.1 KB
  (865 / 253 KB is headroom for the parallel slices only).
- Full `verify`, mock e2e, `e2e-backend`; push the branch; docs, wiki ingest, `progress.md`, report to the owner.
