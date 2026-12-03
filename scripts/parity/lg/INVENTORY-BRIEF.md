# Brief: Audit log group inventories (LG1 .. LG4)

Group LG (`task_plan.md` «Phase LG»), group run order (project `CLAUDE.md`): every inventory and its live prototype run
first, then one question file, then the build.

## Your slices

Given in the prompt. The cut (from the map's hand-back) and the map sections of `wiki/prototype/Audit Logic.md`:

- LG1 route `/audit`, nav item, role guard, page head with «İxrac», the filter bar's static parts, default window,
  count text and the empty state (map §1, §2, §3 static, §4) → `docs/inventory/drafts/lg1-audit-shell.md`
- LG2 table head and cells, action badge, «Bax», the four sortable heads, mobile layout (map §5) → `lg2-audit-table.md`
- LG3 text search, date range, «Aralıq tərsdir», «× Təmizlə», paging «Daha 50 göstər (N qalıb)» (map §3 logic, §6,
  §10) → `lg3-audit-filters-paging.md`
- LG4 the detail modal «Audit qeydinin təfsilatı» (fields, diff parts, phone layout, close) and the «İxrac» export of
  the audit view (map §7, §8) → `lg4-audit-detail-export.md`

## Read

1. `docs/process/INVENTORY.md` (format, «Behaviour table», row endings built / coming-soon / api-need / deferred / n-a).
   Model inventories: `docs/inventory/drafts/ds1-shell-hero.md`, `ds5-harvest-recent.md`.
2. `wiki/prototype/Audit Logic.md` (the map; read the map, not prototype code; the live check stays). Owner questions
   already filed: `docs/questions/lg.md` Q676 (search length / labels), Q677 (extra filters), Q678 (header orchard),
   Q679 (modal close), and its «sual olmayanlar» decisions (rows per reader = backend RBAC; export = current filter;
   sort and «/ hamısı» count kept with a backend request, «—» until then; demo part n-a). Cite those; do not re-ask.
3. The app as it is: what `/audit` renders today (`src/app` routes, `ModulePlaceholder`), the shared table, filter,
   date-range, modal and export pieces other modules use (grep `src/shared/ui`, `src/features/*/components`: the Kassa
   cashbook, field-work journal, registry lists, the shared `Modal` / `Drawer`, the export drawer of DS1), and the
   module permission (`NavModule.AUDIT`) in `src/features/auth` / `src/shared/config`.
4. The real backend: code `C:\Users\user\Desktop\Shoomla Backend\src\modules\audit\` (controller, `AuditListQueryDTO`,
   `AuditEntryResponseDTO`, `audit-journal.service.ts`) and the probe output `scripts/parity/lg/out/lg0-backend.txt`
   (already measured: do not log in again unless a row needs a call the probe did not make; then log in ONCE as the
   Owner via the API on :5000, the API throttles login).

## Each inventory

- Every element of its map sections as a row: element, P:line (from the map), prototype value measured live, backend
  source (param / field, backend file:line) or «api-need (to file)», app today, row ending.
- Behaviour table for every interactive row: input / action → expected result → source line; cover empty, 0, invalid,
  same value again, focus + Tab, Escape / outside click, double click, failed request (403 / 422 / 500), no data, many
  pages, each role (Owner, Mühasib, Menecer, Aqronom, Operator, Viewer), «Bütün bağlar» (`teskilat@`), 1280 and 390.
- Live prototype run with a saved script `scripts/parity/lg/lg<n>-*-proto.mjs` (model `lg0-audit-proto.mjs`; read its
  «Usage» line first); outputs in `scripts/parity/lg/out/`. Prototype server on port 8090 is running. Owner data:
  `SHOOMLA_OWNER_DATA="/c/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json"`.
- A «Tests to write first» list (test names, the row each covers), and the MSW mock the build needs (a `/v1/audit`
  handler that follows the real backend's params, fields, enums, 403 / 422 and the per-reader rule; rows derived from
  the mock's own records, not a fixed demo list).
- New questions only where the map, prototype, backend vault and real backend code give no answer: context, prototype
  fact with P:line, choices, «Tövsiyəm», «Default». Do not number them.
- Status line: `Status: draft (inventory 2026-12-03, group LG; not built)`.

## Rules

- Do not touch `src/`, `docs/process/PARITY_GATE.md`, `task_plan.md`, the backend repo.
- Never use heredoc, `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content: write files only with the
  Write / Edit tools.
- Never kill processes by name. Headless Playwright only; never `npm run dev`; do not use app ports 5173 / 5180 (a gate
  runs there).
- Commit by pathspec only: `git commit -F <msg file> -- <your files>` (`git diff --cached --name-only` first), message
  `docs(inventory): LG<n>[..LG<m>] audit log inventories`, ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Never `--no-verify`. Do not push.
- Stop well before ~150 tool calls; hand back what is done and what remains.

## Hand back (short)

Commit hash; per inventory: rows and endings; the unnumbered new questions in full; the api-needs to file (prototype
feature → missing param / field); anything in the map you found wrong (with the live measurement).
