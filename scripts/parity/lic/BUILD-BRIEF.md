# Brief: build one LIC2 slice (Phase LIC, licence by bank-transfer payment records)

The prompt names your slice: LIC2a, LIC2b or LIC2c. Earlier slices are committed (`git log --oneline -10`).

## Read first

1. Project `CLAUDE.md` (Non-negotiables, Definition of done 0-5) and the karpathy-guidelines skill
   (`~/.claude/skills/karpathy-guidelines`): state assumptions, smallest diff, tests seen red before code.
2. Inventory + behaviour tables: `docs/inventory/drafts/lic2-licence-payments.md`, your slice's «Rows» and «Behaviour
   table», the «Live runs» notes, «Old rows to update», «Backend points». That file is your spec.
3. Owner answers: `MORNING_QUESTIONS.md:4875-4995` (Q733 .. Q741) and `docs/questions/lic2.md` (Q746 .. Q749). Build
   every open question's «Default» (a «Cavab:» line, if filled, wins). Q740 b, Q741 a.
4. Backend asks: `docs/backend/DOC3-2026-12.md` BR-166, BR-168 .. BR-174, BR-183 (shapes, rules, errors). The mock
   answers exactly those shapes; frontend formats only, the backend (mock) computes `paidUntil`, `daysLeft`, alerts,
   KPI figures (non-negotiable «the backend calculates everything»).
5. Code: `src/features/platform/` and its mocks `src/mocks/platform.ts`, `src/mocks/handlers/platform*.ts`; the shared
   close rule (Modal `dirty` / `busy`, `DialogClose`, Q717 a), request buttons busy (`useInFlight`), money / date
   helpers the inventory cites.

## Slice steps

1. Tests `src/test/lic2<a|b|c>*.test.tsx` from your behaviour table, one per line where a test can show it; run them
   before the code, full output to `scripts/parity/lic/out/lic2<x>-red.txt`. Update old tests that pin the plan model
   (grep `src/test` for `Tarif`, `Standart`, `expiresOn`, `Lisenziya və tarif`, `licence`) and name them in the inventory.
2. Code until green (`lic2<x>-green.txt`), then every test file under `src/test` that touches the platform panel
   (grep `platform`), then the FULL vitest once (`npx vitest run > scripts/parity/lic/out/lic2<x>-full-vitest.txt 2>&1`).
   Token budget (project `CLAUDE.md`): never read a whole test / hook output into context; read only
   `grep -E "Test Files|Tests |FAIL|failed|Error"` of the saved file, and the failing test's block when one fails.
3. i18n az + en for every string (`npm run i18n:check`), logical Tailwind only (`node scripts/check-rtl.mjs`). Plan
   words and plan texts that Q733 removes go away (rows `n-a (Q733)`), with their locale keys when nothing reads them.
4. Live run: saved script `scripts/parity/lic/lic2<x>-live.mjs` (pattern `scripts/parity/lic/app-lic.mjs`), mock app
   http://localhost:5173 (running; do not start / stop servers, never `npm run dev`, never kill processes by name),
   `/platform/login` `admin@shoomla.az` / `demo1234`, at 1280 x 900 and 390 x 844, every behaviour line a live run can
   show; outputs in `scripts/parity/lic/out/`. Fix every difference from the table.
5. Bundle: `npm run build` then `npm run bundle:check`; over → raise `bundle-budget.json` to measured + 0.1 KB in its
   own commit `chore(budget): …` before the code commit.
6. Commit code + tests + mock as `feat(platform): LIC2<x> <short scope> (Q733 .., BR-…)`, then the inventory update as
   `docs(lic): LIC2<x> built`. Redirect the whole commit output to `scripts/parity/lic/out/commit-<x>.txt`; read its
   exit code and the summary / error lines (grep as above), the failing block when the hook fails. Never `--no-verify`. Stage only your files: the working tree has
   unrelated uncommitted files (`docs/process/PARITY_GATE.md`, `docs/inventory/gates/oc-owner-answers.md`,
   `sa-a-group.md`, EOL-only `src` files, `task_plan.md`, untracked briefs / question files) — leave them alone.
7. Inventory: your rows end `built` (with test name + `file:line`) / `api-need (BR-n)` / `n-a` / `deferred`; the
   slice's «Old rows to update» applied to the SA inventories it names. Status line: `draft (LIC2<x> built
   2026-12-xx; group gate pending)`.

Shell: write scripts with Write and run them with `node <file>` / `python <file>`; no heredoc, no `python -c`, no
`node -e`. Hard cap ~60 tool calls (owner token budget 2026-12-10): plan the steps before you start, batch reads,
no exploratory re-reads; near the cap, commit what is green, list the rest in the inventory under «Left over», and
report.

## Report back (short)

Commits, test counts (red / green / full), live result per behaviour line, decisions you added, anything open.
