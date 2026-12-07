# Brief: build one Dashboard slice (group DS)

Group DS (`task_plan.md` «Phase DS»). Slices are built one after another; the prompt names yours. Earlier slices are
committed; read `git log --oneline -15` and their code before you start.

## Read

1. Project `CLAUDE.md` (Non-negotiables, «Slice run order», «Group run order», Definition of done 0-5), and the
   karpathy-guidelines skill (`~/.claude/skills/karpathy-guidelines`): state assumptions, smallest code, tests red first.
2. Your inventory `docs/inventory/drafts/ds<n>-*.md` (rows, behaviour table, «Tests to write first»). Build from it and
   from the map `wiki/prototype/Dashboard Logic.md`; do not re-read prototype code (the live check stays).
3. Owner questions `docs/questions/ds.md` Q659 .. Q668: build every one on its «Default».
4. Real backend contract: `C:\Users\user\Desktop\Shoomla Backend` (Zami `main` `cdf45683`) `dashboard.controller.ts`,
   `dashboard.service.ts`, DTOs, `openapi.json`. Zod schemas in the feature's `schemas.ts` follow the real DTOs.
5. `docs/process/REAL_BACKEND.md`: how the real backend runs locally (API :5000, frontend `npx vite --mode backend
   --port 5180`, demo users). Check it is up (`curl` the API); if down, start it per that file.

## Build

- Feature folder `src/features/dashboard/` (api, schemas, components), route `/` replacing today's placeholder; the
  screen is a lazy chunk. Reuse existing shared components and formatters (grep first); no new dependency.
- The backend computes every figure; the frontend formats only. A figure the backend lacks shows «—» and gets an
  entry in `docs/API_NEEDS.md` (next free AN number) and, when it is a frontend feature the backend must add, in
  `docs/backend/w9/BACKEND_REQUESTS.md` (next free BR number). Never a frontend formula.
- MSW handler and seed in `src/mocks/` for every dashboard route the slice reads, values derived from the mock's own
  data (never fixed demo numbers), matching the real DTO shape exactly.
- Every UI string in `az.json` and `en.json`; `npm run i18n:check`. RTL: logical Tailwind utilities only.
- Every request button: disabled + spinner, in-flight guard (`useInFlight`), re-enabled after the answer.
- Cards that click: real `button` / link elements (keyboard reachable), noted as a deviation in the inventory.

## Tests and checks

- Tests from the inventory's list, seen red before the code, in `src/test/ds<n>*.test.tsx`. MSW path
  `${env.apiBaseUrl}/v1/...`; no shared query key between tests; mock 403 always `FORBIDDEN_SCOPE`; dates through
  `todayIso` / `addDaysIso`; search older tests that pin «not built yet» for `/` and update them.
- Own live run with a saved script `scripts/parity/ds/ds<n>-*-app.mjs` at 1280 and 390, element by element against
  the inventory's prototype measurements, on BOTH:
  (a) the mock app `http://localhost:5173` (`npx vite` if not up; never `npm run dev`), every role and state the
      inventory lists;
  (b) the real backend app `http://localhost:5180` as the seeded Owner and one other role (owner rule 2026-12-03:
      data goes through the real backend). Record per figure: request status, Zod parse ok / error, value shown. An
      empty DB is expected; create data through the real API only where a route exists, and say what you created.
  Outputs in `scripts/parity/ds/out/`. Fix every difference before you finish.
- Run only your slice's test files by hand; the hooks run the rest (no manual `npm run verify`).
- Bundle: if `bundle:check` fails, raise `bundle-budget.json` to measured + 0.1 KB in its OWN commit
  (`chore(budget): ...`), never mixed with code.

## Finish

- Inventory: each row's ending and the evidence (test name, live output file); Status line 3
  `Status: draft (built 2026-12-03, group DS; group gate pending)`; the «Built:» line of each Q in `docs/questions/ds.md`
  and the same block in `MORNING_QUESTIONS.md` that your slice built.
- `task_plan.md` Phase DS: your slice line `Status: built 2026-12-03, group gate pending (<hashes>)`.
- Commit by pathspec only: `git commit -F <msg file> -- <files>`; stage whole changed files; `git diff --cached
  --name-only` first; message `feat(dashboard): DS<n> <what>` ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  The pre-commit hook runs verify:fast and staged tests; never `--no-verify`. If lint-staged reverts EOL-only files,
  that is known: use the pathspec commit. Never stage `docs/process/PARITY_GATE.md` or EOL-only files. Do not push.
- Never kill processes by name (only PIDs you started). No heredoc / `python -c` / `node -e` / `sed -i` / `printf >>` /
  PowerShell Set-Content writes: Write / Edit tools; multi-line patches via a script file.
- Stop well before ~150 tool calls; if not done, commit a clean state and hand back what remains.

## Hand back (short)

Commits; rows built / api-need / deferred / n-a; tests (count, seen red); live run result on mock and real backend
(differences left, if any); new AN / BR numbers; new questions (unnumbered, with default); your own mistakes.
