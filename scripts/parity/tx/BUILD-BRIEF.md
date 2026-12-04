# Brief: build one Machinery slice (group TX)

Group TX (`task_plan.md` «Phase TX»). Slices are built one after another (TX1 .. TX8); the prompt names yours. Earlier
slices are committed; read `git log --oneline -20` and their code before you start.

## Read

1. Project `CLAUDE.md` (Non-negotiables, «Slice run order», «Group run order», Definition of done 0-5), and the
   karpathy-guidelines skill (`~/.claude/skills/karpathy-guidelines`): state assumptions, smallest code, tests red first.
2. Your inventory `docs/inventory/drafts/tx<n>-*.md` (rows, behaviour table, «Tests to write first»; TX1 holds the shared
   `/v1/machines*` MSW mock spec, TX6 the fuel mock spec). Build from it and from the maps
   `wiki/prototype/Machinery Logic.md` and `wiki/prototype/Machinery Fuel Logic.md`; do not re-read prototype code (the
   live check stays).
3. Owner questions `docs/questions/tx.md` Q704 .. Q705 and its «sual olmayanlar» decisions: build every question on its
   «Default» (a blank «Cavab:» = Default). Fill the «Built:» line of each Q your slice builds.
4. Real backend contract: `C:\Users\user\Desktop\Shoomla Backend\src\modules\machinery\` (controllers, DTOs, services,
   constants; fuel services too), `src/app.module.ts` (`forbidNonWhitelisted`: an unknown body / query key is a 422), the
   rbac matrix, the probe `scripts/parity/tx/out/tx0-backend.txt`, `api/openapi.json` `/v1/machines*`, `/v1/fuel-*`. Zod
   schemas in the feature's `schemas.ts` follow the real DTOs; prototype fields the backend lacks are optional, filled by
   the mock only, and listed as pending contract-drift entries (`src/mocks/contractDrift.ts`) with their BR. On the real
   backend the app sends only the keys the DTO accepts (until the BR lands).
5. `docs/process/REAL_BACKEND.md` (API :5000, app on the real backend http://localhost:5180, demo users). Both app servers
   (5173 mock, 5180 real) are running; do not start or stop them.

## Build

- Feature folder `src/features/machinery/` (api, schemas, components), route replacing today's placeholder, a lazy chunk.
  Reuse existing shared components and formatters (grep first: tabs, cards, `Modal` (`dismissible={false}` for forms),
  `ConfirmDialog`, `Callout` tone `readOnly`, selects, `SearchSelect` with quick add, the registry party picker, date
  inputs, the expense drawer, the warehouse «Texnika & Aqreqat» mirror); no new dependency.
- The backend computes and filters; the frontend formats only (amortization, fuel value, FIFO cost, balances: backend
  figures). A value the backend lacks shows «—»; file it in `docs/API_NEEDS.md` (next free AN) and, when it is a frontend
  feature the backend must add, in `docs/backend/w9/BACKEND_REQUESTS.md` (next free BR; these go to backend document 2).
  Check the highest numbers in both files first.
- Text search folding (if any search): fold İ / I / ı → i on both sides (`nameKey`, `src/shared/lib/nameKeys.ts`).
- MSW handlers in `src/mocks/` per the TX1 / TX6 spec: routes, fields, enums, 403 `FORBIDDEN_SCOPE`, 409, 422 rules,
  per-role rights as the real backend; rows derived from the mock's own records (never a fixed demo list); signals derive
  from the data and disappear when their cause does. Writes append audit rows through the journal
  (`src/mocks/journal.ts` WRITES route table) the way the real backend writes them.
- Every UI string in `az.json` and `en.json`; `npm run i18n:check`. RTL: logical Tailwind utilities only.
- Every request button: disabled + spinner, in-flight guard (`useInFlight`), re-enabled after the answer. A success toast,
  close or navigate comes from the `mutateAsync` promise, not from per-call callbacks (they do not run after unmount). A
  mutation's `onSettled` awaits only the read the next screen needs fresh; other invalidations start without await
  (gate NT G-3). Destructive actions through `ConfirmDialog` (with the reason field where the backend wants one).
- «Bütün bağlar» is view only (OQ-2 c): no write button there.

## Tests and checks

- Tests from the inventory's list, seen red before the code, in `src/test/tx<n>*.test.tsx`. MSW path
  `${env.apiBaseUrl}/v1/...`; no shared query key between tests; mock 403 always `FORBIDDEN_SCOPE`; dates through
  `todayIso` / `addDaysIso`; debounced / async UI through `findBy*` / `waitFor` (wait for the state, never hold one node);
  a busy-state test holds the request with `holdRequests`. If a test needs the real-backend path, toggle
  `env.isApiMocking` the way `src/test/ag5AgronomySaveDone.test.tsx` does. Search older tests that pin the machinery
  route as a placeholder or read the moved machine handlers (`fieldWork.ts`, `materials.ts`) and update them. Before
  adding seed rows, find the test files that read that seed.
- Own live run with a saved script `scripts/parity/tx/tx<n>-*-app.mjs` at 1280 and 390, element by element against the
  inventory's prototype measurements, on BOTH (a) the mock app http://localhost:5173, every role and state the inventory
  lists (reach mock states by importing the mock module through the `?t=` URL from `performance` resources); (b) the
  real backend app http://localhost:5180: log in ONCE (throttled), then in-app navigation only (a reload or `goto` ends
  the session, BR-02); at 390 the sidebar is hidden (use the menu button); click aria-disabled only with `force: true`;
  guard every step so a missing element cannot end the run early; record per request status, Zod parse, value shown.
  At most one real-backend write per new write route, ids noted. Outputs in `scripts/parity/tx/out/`. After each fix,
  re-measure every control that reads the changed data.
- Run only your slice's test files by hand (plus every test that reads a shared mock you changed); after a change to a
  shared mock (`db.ts`, `session.ts`, journal, moved handlers) run the full vitest once and save it to
  `scripts/parity/tx/out/tx<n>-full-vitest.txt`. No manual `npm run verify`.
- Bundle: measure before the first code commit (`npm run build`, `npm run bundle:check`); if over, raise
  `bundle-budget.json` to measured + 0.1 KB in its OWN commit (`chore(budget): ...`), never mixed with code.

## Finish

- Inventory: each row's ending and the evidence (test name, live output file); Status line
  `Status: draft (built 2026-12-0x, group TX; group gate pending)`; the «Built:» lines in `docs/questions/tx.md`.
- `task_plan.md` Phase TX: add / update your slice line `- TX<n> … Status: built <date>, group gate pending (<hashes>)`.
- Commit by pathspec only: `git commit -F <msg file> -- <files>`; stage whole changed files; `git diff --cached
  --name-only` first, `git show --stat HEAD` after; message `feat(machinery): TX<n> <what>` ending
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The pre-commit hook runs verify:fast and staged tests; never
  `--no-verify`. Never stage `docs/process/PARITY_GATE.md`, `progress.md`, `MORNING_QUESTIONS.md` or EOL-only files (the
  `src/` files with only line-ending changes in `git status`: leave them). Do not push.
- Never kill processes by name (only PIDs you started). Never heredoc (not even an empty one), no `python -`, no `<<<`, no
  `python -c`, no `node -e`, no `sed -i`, no `printf >>`, no PowerShell Set-Content, nothing that reads stdin: write files
  with the Write / Edit tools; multi-line patches via a script file written with Write.
- Stop well before ~140 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Commits; rows built / api-need / deferred / n-a; tests (count, seen red); live run result on mock and real backend
(differences left, if any); new AN / BR numbers; new questions (unnumbered, with default); your own mistakes.
