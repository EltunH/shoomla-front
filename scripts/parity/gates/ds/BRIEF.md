# DS group gate, round 1 - checker brief

You are a round 1 checker of the parity gate of group DS in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Group DS (`task_plan.md` «Phase DS») = the Dashboard (İdarə paneli, route `/`), built in five
slices. Two checkers share the group; the prompt names your part:

- **A**: DS1 `docs/inventory/drafts/ds1-shell-hero.md`, DS2 `ds2-signals.md`, DS3 `ds3-debts-year-cards.md`.
- **B**: DS4 `ds4-income-expense-chart.md`, DS5 `ds5-harvest-recent.md`.

Write your section to `scripts/parity/gates/ds/out/section-<A|B>.md` (one sub-section per inventory with its own
«Result:» line, a findings table `| <A|B>-n | severity | inventory row | finding | evidence |`). The coordinator joins
the two sections into `docs/inventory/gates/ds-group.md`.

## Read first

- `docs/process/PARITY_GATE.md` (your brief: «What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables: the backend calculates every figure, the frontend formats only; frontend logic
  first with backend requests; every UI string in az + en; RTL logical utilities; «Bütün bağlar» view only; request
  buttons busy; no claim without evidence; never invent numbers, rule names or values).
- Format model: `docs/inventory/gates/fx5-group.md`.
- Your inventories, every row (each row carries its build evidence).
- The map `wiki/prototype/Dashboard Logic.md`; the prototype `sources/agri FMS.dc.html` at the cited P:lines; the
  owner's 05.11 chart `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md` (C:lines).
- Owner answers: `docs/questions/ds.md` Q659 .. Q673. A blank «Cavab:» means «Default» stands.
- The real backend contract: `C:\Users\user\Desktop\Shoomla Backend` (Zami `main` `cdf45683`) `dashboard.controller.ts`,
  `dashboard.service.ts`, the DTOs, `openapi.json`. AN / BR numbers: `docs/API_NEEDS.md`,
  `docs/backend/w9/BACKEND_REQUESTS.md`.
- Builder scripts (read each «Usage» line): `scripts/parity/ds/ds<n>-*-app.mjs`, prototype `ds<n>-*-proto.mjs`,
  outputs `scripts/parity/ds/out/`. Your evidence is your own run.

## Specific risks to judge with evidence

- Any frontend formula behind a figure (sums, percentages, net, cross month, bar widths beyond display scaling):
  the backend must provide it; a missing figure shows «—» with an AN.
- Mock values must be derived from the mock's own data (no fixed demo numbers): change the source record in the live
  mock state (import the mock module by the `?t=` URL from `performance` resources) and see the card follow.
- Zod schemas vs the real DTOs: fields, optionality, nulls (future months null, not 0).
- Roles: Owner, Mühasib, Menecer, Viewer see the page; Operator and Aqronom are redirected with the toast (Q664 a,
  app-wide in `RequireModule`: check other modules' guard did not regress).
- «Bütün bağlar» (`teskilat@`, `bos@`, Owner's own «Bütün bağlar»), the empty orchard (`yeni@`), the season orchards
  (`sezon@`). The builders noted «Bütün bağlar» under `teskilat@` is all zeros in the mock: judge whether that is the
  data or a seed / handler gap (definition of done 5: a prototype state must be reachable).
- Clicks: every card / chip / row target per the inventory, by mouse and Enter; drawer «İxrac» (Escape / outside click
  per OQ-18).
- 1280 and 390 geometry against the inventory's prototype measurements; no horizontal overflow.
- Regressions: other screens the builders touched (`FieldWorkView.tsx` navigation state, `PayablesSection.tsx` /
  `BalanceSections.tsx` `?type=`, alerts `useBelowNormWindow` export, the journal order helper `inJournalOrder`).

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app against it at http://localhost:5180 (Owner `sahib@shoomla.az`,
Viewer `baxis@shoomla.az`, password `demo1234`, org «Shoomla Demo», farm «Demo Bağı», seeded by
`scripts/parity/ds/ds*-backend-seed.mjs`). Run your part there as Owner and Viewer at 1280 and 390: each dashboard
request's status, Zod parse, the shown value against the seeded records. Log in once per run (the API throttles).
Do not create, change or delete backend data; do not start, stop or restart the backend. If it does not answer, write
«real backend: down» under «Not verified».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/ds/`),
  close it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except your section. You may create `scripts/parity/gates/ds/<A|B>-*.mjs` and outputs in
  `scripts/parity/gates/ds/out/`. No git add / commit. Write files with the Write tool; no heredoc / `python -c` /
  `node -e` / `sed -i`. No subagents.
- Walk EVERY row: `built` rows live at 1280 and 390 and in the code at the cited line; `api-need` rows cite an AN / BR
  that exists and say what the backend lacks (check the real backend code); `deferred` / `n-a` rows cite their reason.
- Severities `bug`, `risk`, `nit`, `q` (map a `q` onto Q659 .. Q673 and older answers first). Finish well before ~150
  tool calls; list what you could not check under «Not verified».

## Final message

Counts by severity, Result per inventory, each bug / risk in one line, the section path, wall time.
