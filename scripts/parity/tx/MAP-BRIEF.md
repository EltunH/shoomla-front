# TX0 brief: Machinery (Texnika) prototype logic map

Goal: write `wiki/prototype/Machinery Logic.md` (split second pages such as `wiki/prototype/Machinery Dialogs Logic.md`
when one passes ~700 lines), so the Machinery slices never read prototype code again. Group name «TX». Today the app
route is a placeholder (`src/app/router.tsx` placeholder list); this is the last module before Super Admin.

## Read first

1. `wiki/overview/Working Rules.md` section «Prototype logic map» (format rule) and the model maps
   `wiki/prototype/Agronomy Logic.md` (newest), `wiki/prototype/Audit Logic.md` (structure: covered P:ranges head,
   numbered sections with `| element | P:line | value |` tables, «Live checks», «What the app gets from the backend»).
2. Prototype `sources/agri FMS.dc.html` (never edit `sources/`):
   - page markup from P:2520 (`vTexnika`, tabs `mxTab*` — Texnika, Yanacaq and any other tab —, the machine list /
     cards, stops, «Texnikanı sil», the info line P:2598) to the end of the page block;
   - dialogs / drawers the page opens (grep every `{{ mx… }}` / `m.…` binding of the markup to its source line; the
     maintenance dialog near P:3759, «Texnikanı sil?» P:3770, fuel dialogs);
   - the logic block of the module (grep `vTexnika`, `mxTab`, `userMachines`, `fuel`, `motor`, `amort`) and every
     handler the markup binds (bindings near P:16867+);
   - data: machine / fuel / maintenance seeds, the `userAudit` rows the module writes (table with P:line), links to other
     screens: field-work completion motor-hours, Məsrəf «Texnika» expense, warehouse category «Texnika & Aqreqat»
     mirror (P:2909-2928), alerts that read machinery (the six Texnika alert kinds; repo `src/mocks/alerts.ts`
     `demoAlerts`, Q17), the dashboard, D-7 / fuel tolerance setting; nav item; role gates (role / permission tables).
3. Backend vault `sources/uploads/agri/texniki-hesabat/03-modullar/` (grep machinery / texnika / yanacaq), `CONVENTIONS.md`,
   OWNER-QERARLAR; repo `docs/backend/FINAL-2026-12.md`, `docs/API_NEEDS.md`, `docs/backend/w9/BACKEND_REQUESTS.md`,
   `MORNING_QUESTIONS.md` and `wiki/` (grep `texnika`, `machin`, `Q17`, `D-7`).
4. The real backend repo `C:\Users\user\Desktop\Shoomla Backend` (read only): `src/modules/machinery/` (controllers, DTOs,
   services, constants, entities), `src/common/constant/routes.constant.ts`, the rbac matrix, `api/openapi.json` in this
   repo (`/v1/machines*`). Exact routes, query params, request / response fields, enums, role rules, transitions, 422 rules.

## What the map must hold (each with P:line, backend file:line, or measured value)

- Every block of the screen in order, every text verbatim, every style value, every show condition, 1280 vs mobile.
- Every control: tabs, filters / search, buttons, each dialog / drawer field with default, options, validation, edge
  cases (empty, 0, invalid, decimal, same value twice, focus + Tab without typing, Escape / outside click, double click,
  failed request, no data, many rows), toasts verbatim («!» = error type, «✓» = success), what each write changes and
  which other screens read it.
- Each role (Owner `sahib@`, Mühasib `muhasib@`, Menecer `menecer@`, Aqronom `aqronom@`, Operator `operator@`, Viewer
  `baxis@`, «Bütün bağlar» `teskilat@` (view only, OQ-2 c), empty orchard `yeni@`): nav item, page, controls.
- «Live checks»: run the prototype on the owner data, script `scripts/parity/tx/tx0-machinery-proto.mjs` (models:
  `scripts/parity/ag/ag0-agronomy-proto.mjs`, helpers `scripts/parity/s3-au/au-lib.mjs`; read each script's «Usage» line
  before passing arguments), at 1280 and 390, per role, including each dialog opened; outputs under
  `scripts/parity/tx/out/`. Prototype server `http://127.0.0.1:8090`. Owner data:
  `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- Real backend check (`docs/process/REAL_BACKEND.md`): API `http://localhost:5000`. Log in through the API ONCE per role
  you need (throttled: never in a loop; reuse the token), call the machinery routes (GET lists; at most a few writes on
  the demo orchard, ids noted), save trimmed answers to `scripts/parity/tx/out/tx0-backend.txt`: status, fields, a sample
  row, 403s, a 422. Script `scripts/parity/tx/tx0-backend-probe.mjs` (model `scripts/parity/ag/ag0-backend-probe.mjs`).
- «What the app gets from the backend»: per element, the backend route / param / field, or «api-need (to file)» with
  the exact field (do not file AN / BR numbers yourself). Front-logic-first: a prototype feature the backend lacks stays;
  note it for backend document 2.

## Rules

- No claim without evidence. Do not touch `src/`. No `npm run dev`; headless Playwright only (browser via
  `scripts/parity/gates/bg5/lock.mjs` `launch`, closed in `finally`, `timeout 280 node ...`). Never kill processes by name;
  never start or stop servers.
- Never heredoc (not even an empty one), no `python -`, no `<<<`, no `python -c`, no `node -e`, no `sed -i`, no
  `printf >>`, no PowerShell Set-Content, nothing that reads stdin: write files only with the Write / Edit tools.
- Add the page(s) to wiki `index.md` «Prototype logic maps» list.
- Commit only by pathspec: `git commit -F <msg file> -- <files>` (map page(s), `wiki/index.md`, `scripts/parity/tx/*`),
  message `docs(wiki): machinery prototype logic map`, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  `git diff --cached --name-only` first and `git show --stat HEAD` after; never stage `docs/process/PARITY_GATE.md`,
  `task_plan.md`, `progress.md`, `MORNING_QUESTIONS.md`, anything under `src/`, or EOL-only files. Never `--no-verify`. Do
  not push.
- Size: stop well before ~150 tool calls. If not finished, commit what is done and hand back the list of what remains.

## Hand back (short)

Commit hash; the sections with row counts; a proposed cut into slices (TX1, TX2, ...: ~15-20 rows each); open owner
questions (prototype fact, P:line, choices, default); the backend gaps (prototype feature → missing route / field).
