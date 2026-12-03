# Brief: build one Agronomy slice (group AG)

Group AG (`task_plan.md` «Phase AG»). Slices are built one after another (AG1 .. AG6); the prompt names yours. Earlier
slices are committed; read `git log --oneline -20` and their code before you start.

## Read

1. Project `CLAUDE.md` (Non-negotiables, «Slice run order», «Group run order», Definition of done 0-5), and the
   karpathy-guidelines skill (`~/.claude/skills/karpathy-guidelines`): state assumptions, smallest code, tests red first.
2. Your inventory `docs/inventory/drafts/ag<n>-*.md` (rows, behaviour table, «Tests to write first»; AG1 holds the
   shared `/v1/agro-tasks` MSW mock spec). Build from it and from the map `wiki/prototype/Agronomy Logic.md`; do not
   re-read prototype code (the live check stays).
3. Owner questions `docs/questions/ag.md` Q686 .. Q700 and its «sual olmayanlar» decisions: build every question on its
   «Default» (a blank «Cavab:» = Default). Fill the «Built:» line of each Q your slice builds.
4. Real backend contract: `C:\Users\user\Desktop\Shoomla Backend\src\modules\agronomy\` (controllers, DTOs, services,
   constants), `src/app.module.ts` (`forbidNonWhitelisted`: an unknown body / query key is a 422), the rbac matrix, the
   probe `scripts/parity/ag/out/ag0-backend.txt`. Zod schemas in `src/features/agronomy/schemas.ts` follow the real DTOs;
   prototype fields the backend lacks are optional, filled by the mock only, and listed as pending contract-drift
   entries (`src/mocks/contractDrift.ts`) with their BR. On the real backend the app must not send keys the backend
   refuses (send only what the DTO accepts until the BR lands).
5. `docs/process/REAL_BACKEND.md` (API :5000, app on the real backend http://localhost:5180, demo users). Both app servers
   (5173 mock, 5180 real) are running; do not start or stop them.

## Build

- Feature folder `src/features/agronomy/` (api, schemas, components), route replacing today's placeholder, a lazy
  chunk. Reuse existing shared components and formatters (grep first: cards, search input, `Modal`, `Drawer`, selects,
  date inputs, the field-work drawer «İş qeydinə çevir» opens); no new dependency.
- The backend computes and filters; the frontend formats only. A value the backend lacks shows «—»; file it in
  `docs/API_NEEDS.md` (next free AN) and, when it is a frontend feature the backend must add, in
  `docs/backend/w9/BACKEND_REQUESTS.md` (next free BR; these go to backend document 2). Check the highest numbers in
  both files first.
- Text search folding: fold İ / I / ı → i (and lower-case the rest) on both the query and the haystack, so «MONILIOZ»
  still finds «Monilioz» (plain `toLocaleLowerCase('az')` breaks it).
- MSW handlers in `src/mocks/` per the AG1 spec: routes, fields, enums, 403 `FORBIDDEN_SCOPE`, 409, 422 rules, per-role
  rights as the real backend; rows derived from the mock's own records (never a fixed demo list); signals (late count,
  open count, alerts) derive from the data and disappear when their cause does. Writes append audit rows to the audit
  mock (`db.auditLog`) the way the real backend's agronomy module writes them.
- Every UI string in `az.json` and `en.json`; `npm run i18n:check`. RTL: logical Tailwind utilities only.
- Every request button: disabled + spinner, in-flight guard (`useInFlight`), re-enabled after the answer. A success toast
  comes from the promise, not from per-call `mutateAsync` callbacks (they do not run after unmount).

## Tests and checks

- Tests from the inventory's list, seen red before the code, in `src/test/ag<n>*.test.tsx`. MSW path
  `${env.apiBaseUrl}/v1/...`; no shared query key between tests; mock 403 always `FORBIDDEN_SCOPE`; dates through
  `todayIso` / `addDaysIso`; debounced search through `findBy*` / `waitFor`; a busy-state test holds the request with
  `holdRequests`, never relies on mock timing. Search older tests that pin the agronomy route as a placeholder and
  update them. Before adding seed rows, find the test files that read that seed.
- Own live run with a saved script `scripts/parity/ag/ag<n>-*-app.mjs` at 1280 and 390, element by element against the
  inventory's prototype measurements, on BOTH (a) the mock app http://localhost:5173, every role and state the inventory
  lists (reach mock states by importing the mock module through the `?t=` URL from `performance` resources); (b) the
  real backend app http://localhost:5180: log in ONCE (the API throttles login), then in-app navigation only (a reload
  or `goto` ends the session, BR-02); record per request status, Zod parse, value shown. Outputs in
  `scripts/parity/ag/out/`. After each fix, re-measure every control that reads the changed data.
- Run only your slice's test files by hand; the hooks run the rest (no manual `npm run verify`).
- Bundle: measure before the first code commit (`npm run build`, `npm run bundle:check`); if over, raise
  `bundle-budget.json` to measured + 0.1 KB in its OWN commit (`chore(budget): ...`), never mixed with code.

## Finish

- Inventory: each row's ending and the evidence (test name, live output file); Status line
  `Status: draft (built 2026-12-0x, group AG; group gate pending)`; the «Built:» lines in `docs/questions/ag.md`.
- `task_plan.md` Phase AG: add / update your slice line `- AG<n> … Status: built <date>, group gate pending (<hashes>)`.
- Commit by pathspec only: `git commit -F <msg file> -- <files>`; stage whole changed files; `git diff --cached
  --name-only` first, `git show --stat HEAD` after; message `feat(agronomy): AG<n> <what>` ending
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The pre-commit hook runs verify:fast and staged tests; never
  `--no-verify`. Never stage `docs/process/PARITY_GATE.md`, `progress.md`, `MORNING_QUESTIONS.md` or EOL-only files (the
  `src/` files with only line-ending changes in `git status`: leave them). Do not push.
- Never kill processes by name (only PIDs you started). Never use heredoc (not even an empty one, not `python -`),
  `python -c`, `node -e`, `sed -i`, `printf >>` or PowerShell Set-Content: write files with the Write / Edit tools;
  multi-line patches via a script file written with Write.
- Stop well before ~150 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Commits; rows built / api-need / deferred / n-a; tests (count, seen red); live run result on mock and real backend
(differences left, if any); new AN / BR numbers; new questions (unnumbered, with default); your own mistakes.
