# LG group gate, round 1 - checker brief

You are the round 1 checker of the parity gate of group LG (Audit log, `/audit`) in the repo
`c:\Users\user\Desktop\Shoomla Front` (branch `feat/finance-17i`). Group LG (`task_plan.md` «Phase LG») has four slices:

- LG1 shell: `docs/inventory/drafts/lg1-audit-shell.md`
- LG2 table: `docs/inventory/drafts/lg2-audit-table.md`
- LG3 filters and paging: `docs/inventory/drafts/lg3-audit-filters-paging.md`
- LG4 detail modal and export: `docs/inventory/drafts/lg4-audit-detail-export.md`

Write the report to `docs/inventory/gates/lg-group.md` in the format of `docs/inventory/gates/ff-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified»).

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does» 1-5, report format, severities).
- Repo `CLAUDE.md` (non-negotiables: the backend calculates and filters, the frontend formats only; frontend logic
  first with backend requests; every UI string in az + en; RTL logical utilities; «Bütün bağlar» view only; every
  request button disabled + spinner + in-flight guard; no claim without evidence; never invent numbers or values).
- Every inventory row, its behaviour table and «Build evidence»; the owner questions `docs/questions/lg.md` Q676 .. Q683
  and `MORNING_QUESTIONS.md` Q685 (blank «Cavab:» = Default stands) and the file's «sual olmayanlar» decisions.
- The map `wiki/prototype/Audit Logic.md` and the prototype `sources/agri FMS.dc.html` at the cited P:lines.
- The code: `src/features/audit/` (all), the route, nav and role guard, `src/features/exports/api/exportsApi.ts`, the
  mock `src/mocks/audit.ts`, `src/mocks/handlers/audit.ts`, the `db.auditLog` writers (grep), `src/mocks/contractDrift.ts`
  audit entries; tests `src/test/lg1*.test.tsx` .. `lg4*.test.tsx`. Commits: `git log --oneline --grep audit -20`.
- The real backend code `C:\Users\user\Desktop\Shoomla Backend\src\modules\audit\` (controller, `AuditListQueryDTO`,
  `AuditEntryResponseDTO`, `audit-journal.service.ts`, `audit.constant.ts`) and the probe
  `scripts/parity/lg/out/lg0-backend.txt`.
- The builders' own live runs `scripts/parity/lg/lg*-app.mjs` and outputs `scripts/parity/lg/out/` (read each «Usage»
  line). Your evidence is your own run.

## Specific risks to judge with evidence

- Every query param the app sends is one the real DTO accepts (`forbidNonWhitelisted` makes an unknown key a 422 for
  the whole list); the only accepted exception is `sort` / `dir` (Q682 a, Q685). The mock refuses what the backend
  refuses (403 FORBIDDEN_SCOPE for Aqronom / Operator, 422 reversed range, `q` under 3).
- The mock rows derive from the mock's own records: a write in another module (live, through the `?t=` mock module)
  adds its journal row; sign-in rows; refused reads; nothing is a fixed demo list.
- Per role (Owner `sahib@`, `muhasib@`, `menecer@`, `aqronom@`, `operator@`, Viewer `baxis@`, `teskilat@` «Bütün
  bağlar», `yeni@` empty orchard): nav item, page or refusal, rows, export button.
- Search (3-letter rule, hint, 300 ms, 100 chars), date range (default window, cleared field, reversed «Aralıq tərsdir»,
  no request), «× Təmizlə», paging «Daha 50 göstər (N qalıb)» with the capped «+», a failed next page, double click,
  sort heads, detail modal fields and diff parts, refusal rows, close by × only (Q679 a), focus return, export of the
  current filter, at 1280 and 390, element geometry against the inventories' prototype measurements.
- Each «Holds» claim of the builders that looks too easy: re-measure it.
- Regressions: other readers of the shared pieces the LG slices touched (`src/test/requests.ts` `holdRequests`, the
  export drawer and its other types, `queryRoots.audit` invalidation after writes, `handlers/auth.ts`).

## Real backend (owner rule 2026-12-03)

`docs/process/REAL_BACKEND.md`: API :5000, the app against it at http://localhost:5180 (Owner `sahib@shoomla.az`, Viewer
`baxis@shoomla.az`, password `demo1234`). Run `/audit` there as Owner at 1280 and 390 (list, search, dates, paging,
detail, export) and as Viewer: each request's status, Zod parse, value shown, no crash, no overflow. Log in ONCE per
user (the API throttles); then in-app navigation only (a reload or `goto` ends the session, BR-02). Do not create,
change or delete backend data; do not start, stop or restart the backend. If it does not answer, write «real backend:
down» under «Not verified».

## Environment, browser and rules

- Mock app http://localhost:5173, prototype http://127.0.0.1:8090 with
  `export SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
  Never start, stop or kill a server or a process by name. Demo logins in repo `CLAUDE.md`, password `demo1234`.
- Launch the browser only via `import { launch } from '../bg5/lock.mjs'` (scripts in `scripts/parity/gates/lg/`), close
  it in a `finally`; one run at a time, under 4 minutes, `timeout 280 node ...`.
- Read only: edit no repo file except the report. You may create `scripts/parity/gates/lg/*.mjs` and outputs in
  `scripts/parity/gates/lg/out/`. No git add / commit. Write files only with the Write tool; never heredoc (not even an
  empty one), `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content. No subagents.
- Walk EVERY row of the four inventories: `built` rows live at 1280 and 390 and in the code at the cited line;
  `api-need` rows have their AN / BR in `docs/API_NEEDS.md` / `docs/backend/w9/BACKEND_REQUESTS.md`. Severities `bug`,
  `risk`, `nit`, `q` (map a `q` onto Q676 .. Q685 and older answers first). Finish well before ~120 tool calls; list
  what you could not check under «Not verified».

## Final message

Counts by severity, Result, each bug / risk in one line, the report path, wall time.
