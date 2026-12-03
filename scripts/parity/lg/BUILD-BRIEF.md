# Brief: build one Audit log slice (group LG)

Group LG (`task_plan.md` «Phase LG»). Slices are built one after another (LG1, LG2, LG3, LG4); the prompt names yours.
Earlier slices are committed; read `git log --oneline -15` and their code before you start.

## Read

1. Project `CLAUDE.md` (Non-negotiables, «Slice run order», «Group run order», Definition of done 0-5), and the
   karpathy-guidelines skill (`~/.claude/skills/karpathy-guidelines`): state assumptions, smallest code, tests red first.
2. Your inventory `docs/inventory/drafts/lg<n>-*.md` (rows, behaviour table, «Tests to write first»; LG1 holds the
   shared `/v1/audit` MSW mock spec). Build from it and from the map `wiki/prototype/Audit Logic.md`; do not re-read
   prototype code (the live check stays).
3. Owner questions `docs/questions/lg.md` Q676 .. Q683 and its «sual olmayanlar» decisions: build every question on its
   «Default» (a blank «Cavab:» = Default).
4. Real backend contract: `C:\Users\user\Desktop\Shoomla Backend\src\modules\audit\` (controller, `AuditListQueryDTO`,
   `AuditEntryResponseDTO`, `audit-journal.service.ts`, `audit.constant.ts`), `src/app.module.ts` (`forbidNonWhitelisted`),
   the probe `scripts/parity/lg/out/lg0-backend.txt`. Zod schemas in `src/features/audit/schemas.ts` follow the real DTOs.
5. `docs/process/REAL_BACKEND.md` (API :5000, app on the real backend http://localhost:5180, demo users). Both app servers
   (5173 mock, 5180 real) are running; do not start or stop them.

## Build

- Feature folder `src/features/audit/` (api, schemas, components), route `/audit` replacing today's placeholder, a lazy
  chunk. Reuse existing shared components and formatters (grep first: tables, date inputs, `Modal`, the export drawer
  of DS1, avatar initials); no new dependency.
- The backend computes and filters; the frontend formats only. A value the backend lacks shows «—»; file it in
  `docs/API_NEEDS.md` (next free AN) and, when it is a frontend feature the backend must add, in
  `docs/backend/w9/BACKEND_REQUESTS.md` (next free BR; these go to backend document 2). Check the highest numbers in
  both files first (another slice may have added some).
- MSW handler `/v1/audit` in `src/mocks/` per the LG1 spec: params, fields, enums, 403 `FORBIDDEN_SCOPE` for Aqronom /
  Operator, 422 rules, per-reader rule, newest first, caps; rows derived from the mock's own records (never a fixed demo
  list); signals derive from the data and disappear when their cause does.
- Every UI string in `az.json` and `en.json`; `npm run i18n:check`. RTL: logical Tailwind utilities only.
- Every request button: disabled + spinner, in-flight guard (`useInFlight`), re-enabled after the answer.
- Known build items from the inventories: `src/features/exports/api/exportsApi.ts:16` the `audit` export type sits under
  module `finance` (LG4 decides: Q131 b, journal readers, keep the money gate); stated deviations (focus trap and focus
  return in the modal, keyboard-reachable sort heads) are noted in the inventory rows.

## Tests and checks

- Tests from the inventory's list, seen red before the code, in `src/test/lg<n>*.test.tsx`. MSW path
  `${env.apiBaseUrl}/v1/...`; no shared query key between tests; mock 403 always `FORBIDDEN_SCOPE`; dates through
  `todayIso` / `addDaysIso`; a debounced search through `findBy*` / `waitFor`; search older tests that pin `/audit` as
  a placeholder and update them. Before adding seed rows, find the test files that read that seed.
- Own live run with a saved script `scripts/parity/lg/lg<n>-*-app.mjs` at 1280 and 390, element by element against the
  inventory's prototype measurements, on BOTH (a) the mock app http://localhost:5173, every role and state the inventory
  lists (reach mock states by importing the mock module through the `?t=` URL from `performance` resources); (b) the
  real backend app http://localhost:5180: log in ONCE (the API throttles login), then in-app navigation only (a reload
  or `goto` ends the session, BR-02); record per request status, Zod parse, value shown. Outputs in
  `scripts/parity/lg/out/`. After each fix, re-measure every control that reads the changed data. Fix every difference.
- Run only your slice's test files by hand; the hooks run the rest (no manual `npm run verify`).
- Bundle: if `bundle:check` fails, raise `bundle-budget.json` to measured + 0.1 KB in its OWN commit
  (`chore(budget): ...`), never mixed with code.

## Finish

- Inventory: each row's ending and the evidence (test name, live output file); Status line
  `Status: draft (built 2026-12-03, group LG; group gate pending)`; the «Built:» line of each Q in `docs/questions/lg.md`
  your slice built.
- `task_plan.md` Phase LG: add / update your slice line `- LG<n> … Status: built 2026-12-03, group gate pending (<hashes>)`.
- Commit by pathspec only: `git commit -F <msg file> -- <files>`; stage whole changed files; `git diff --cached
  --name-only` first; message `feat(audit): LG<n> <what>` ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  The pre-commit hook runs verify:fast and staged tests; never `--no-verify`. Never stage `docs/process/PARITY_GATE.md`
  or EOL-only files (the `src/` files with only line-ending changes in `git status`: leave them). Do not push.
- Never kill processes by name (only PIDs you started). Never use heredoc, `python -c`, `node -e`, `sed -i`,
  `printf >>` or PowerShell Set-Content: write files with the Write / Edit tools; multi-line patches via a script file
  written with Write.
- Stop well before ~150 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Commits; rows built / api-need / deferred / n-a; tests (count, seen red); live run result on mock and real backend
(differences left, if any); new AN / BR numbers; new questions (unnumbered, with default); your own mistakes.
