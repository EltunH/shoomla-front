# LG0 brief: Audit log (Audit jurnalı, `/audit`) prototype logic map

Goal: write `wiki/prototype/Audit Logic.md` (split a second page `wiki/prototype/Audit Detail Logic.md` only if the
first passes ~700 lines), so the Audit slices never read prototype code again. Group name «LG» (the «AU» prefix is
taken by the older shell groups `scripts/parity/au*`, `s3-au`).

## Read first

1. `wiki/overview/Working Rules.md` section «Prototype logic map» (format rule) and the model maps
   `wiki/prototype/Dashboard Logic.md` (newest), `wiki/prototype/Alerts Logic.md` (structure: covered P:ranges head,
   numbered sections with `| element | P:line | value |` tables, «Live checks», «What the app gets from the backend»).
2. Prototype `sources/agri FMS.dc.html` (never edit `sources/`):
   - page markup P:2845-2900 (`vAudit`, `auditEmpty`, `auditRows`, head / count `auditCountStr`, filters, sort);
   - detail modal «Audit qeydinin təfsilatı» P:446-~480 (`audDetailOpen`, `audDetailRows`, `audDetailParts`, grid /
     right pad styles, close);
   - logic P:10120-10200 (`auditAll`, `audIsoOf`, `audFrom` / `audTo`, `audRangeBad`, `auditFiltered`, `auditSorted`
     via `applySort(…,'aud',…)`, `_audLim` paging / «more», `audHead`, `audDetail`), and every handler the markup binds
     (grep each `{{ name }}` and follow it to its source line; bindings P:17143-17152, view flag P:16960);
   - data: `baseAudit` seed P:7066+, `userAudit` writes (`persistUser({… userAudit:[…]})`, many places: list every
     module / action pair the prototype writes, as a table with P:line, so the app knows what the journal shows), the
     support-session entries P:7560-7563, nav item P:6998, role gates (who sees the nav item and the page; grep the view
     guard and the role / permission tables the Dashboard map cites P:7858-7871, P:8590-8594).
3. Backend vault `sources/uploads/agri/texniki-hesabat/03-modullar/3.15-audit.md` (and `3.15-audit-be8e7e34.md`),
   `CONVENTIONS.md`; repo `docs/backend/FINAL-2026-12.md`, `docs/API_NEEDS.md`, `docs/backend/w9/BACKEND_REQUESTS.md`
   (grep `audit`).
4. The real backend repo `C:\Users\user\Desktop\Shoomla Backend` (read only): `src/modules/audit/` (controller
   `controllers/audit.controller.ts` `GET /v1/audit` with `AuditListQueryDTO`, `AuditEntryResponseDTO`,
   `services/audit-journal.service.ts`), `src/common/constant/routes.constant.ts`, and where each module writes audit
   rows (grep the audit writer). Exact query params, response fields, enums (module, operation, rejected), role rules
   (Aqronom / Operator 403; non-owner sees only modules its cells read), the 10 000 cap, the default window.

## What the map must hold (each with P:line, backend file:line, or measured value)

- Every block of the screen in order, every text verbatim, every style value, every show condition, 1280 vs mobile.
- Every filter (date range, module, who, operation, text search, «rejected» if present), its default, options, edge
  cases (empty, from > to `audRangeBad`, no rows, many rows / paging, same filter twice, Escape / outside click on the
  modal), the sort columns and direction, the count text, the detail modal fields and parts (before / after diff).
- Each role (Owner `sahib@`, Mühasib, Menecer, Aqronom, Operator, Viewer `baxis@`, «Bütün bağlar» `teskilat@`, empty
  orchard `yeni@`): whether the nav item and page show, which rows.
- «Live checks»: run the prototype on the owner data, script `scripts/parity/lg/lg0-audit-proto.mjs` (model:
  `scripts/parity/ds/ds0-dashboard-proto.mjs`, helpers `scripts/parity/s3-au/au-lib.mjs`; read each script's «Usage»
  line before passing arguments), at 1280 and 390, per role above; outputs under `scripts/parity/lg/out/`. Prototype
  server is running on `http://127.0.0.1:8090`. Owner data:
  `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- Real backend check (owner rule 2026-12-03, `docs/process/REAL_BACKEND.md`): the API runs on `http://localhost:5000`.
  Log in through the API ONCE per role you need (the API throttles login: never in a loop; reuse the token), call
  `GET /v1/audit` with the default window and each filter, and save the answers (trimmed) to
  `scripts/parity/lg/out/lg0-backend.txt`: status, fields, a sample row, the 403 of Aqronom / Operator, a 422 of
  from > to. Script `scripts/parity/lg/lg0-backend-probe.mjs` (model `scripts/parity/ds/ds2-backend-probe.mjs`).
- «What the app gets from the backend»: per element, the backend param / field, or «api-need (to file)» with the exact
  field (do not file AN / BR numbers yourself). Note every prototype feature the backend lacks (front-logic-first rule:
  the feature stays, a backend request is written later in backend document 2).

## Rules

- No claim without evidence. Do not touch `src/`. No `npm run dev`; headless Playwright only. Never kill processes by
  name.
- Never use heredoc, `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content: write files only with the
  Write tool.
- Add the page to wiki `index.md` «Prototype logic maps» list.
- Commit only by pathspec: `git commit -F <msg file> -- <files>` (map page(s), `wiki/index.md`, `scripts/parity/lg/*`),
  message `docs(wiki): audit log prototype logic map`, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Check `git diff --cached --name-only` first; never stage
  `docs/process/PARITY_GATE.md`, `task_plan.md` or EOL-only files. Do not push.
- Size: stop well before ~150 tool calls. If not finished, commit what is done and hand back the list of what remains.

## Hand back (short)

Commit hash; the sections with row counts; a proposed cut into slices (LG1, LG2, ...: ~15-20 rows each); open owner
questions (prototype fact, P:line, choices, default); the backend gaps (prototype feature → missing param / field).
