# OB group gate, round 2 - checker brief

You are the round 2 checker of the parity gate over group OB in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`). Round 1 (`docs/inventory/gates/ob-group.md`, commit `3aa9409d`) found G-1 .. G-5; the builder fixed
them in one commit `fix(ui): OB gate round 1 fixes G-1 .. G-5` (see `git log --oneline -3`). Round 2 confirms ONLY those
fixes and the controls that read the changed state (owner rule: round 1 finds, round 2 confirms; `docs/process/PARITY_GATE.md`
«Round limit» 2). Do not re-check the rest of the group.

The rule (owner Q717 a, Q720 a, Q721 a, Q722 a in `docs/questions/oa.md:46-121`): every dialog closes on Escape, an
outside click, × and the footer cancel; a form changed from its start values first asks «Yazdıqlarınız yadda
saxlanmayıb. Bağlansın?» («Formaya qayıt» / «Bəli, bağla»); nothing closes while a request runs. OQ-32 a
(`docs/OWNER_QUESTIONS_2026-11-03.md:85-87`): an open list inside a dialog takes the first Escape and closes itself; the
dialog stays.

## The fixes to confirm

1. G-1 / G-2 one shared mechanism: `src/shared/ui/openList.ts` (`keepOpenOnListEscape` used by `Modal.tsx` and
   `Drawer.tsx` as `onEscapeKeyDown`; `openListProps(open, close)` on the box around a custom list's button and rows:
   `data-open-list` while open, its own Escape closes the list). Callers: `RecommendationForm.tsx` sort list,
   `PlanDrawer.tsx` names list (monthly line card) and sorts list (line), `AttendanceDialog.tsx` staff search.
   Check, live at 1280 and 390 (mock app http://localhost:5173, running; do not start or stop it) and in code:
   - each of the four lists: open, Escape → only the list closes, no ask, the dialog stays, the picks stay; the next
     Escape is the dialog's (clean closes, changed asks). Also Escape with the focus on a row inside the list, and on
     the list's own button.
   - the combobox exception still holds (any `SearchSelect` / `FormSearchSelect` in a dialog: Escape in the open list
     closes the list only), and a plain Escape outside any list still closes / asks as before (one Modal, one Drawer).
   - grep: every other custom list / popover inside a dialog (`aria-expanded`, `role="listbox"`, `shadow-dropdown`);
     the builder's list and n-a reasons are in `docs/inventory/drafts/ob9a-fieldwork-exports-audit.md` C13 .. C15 note.
   Inventory rows: OB6 C12 (`ob6-materials-agronomy.md`), OB9a C13 .. C15. Tests: `ag4AgronomyForm.test.tsx` T4,
   `ob9aFieldWorkClose.test.tsx` A4, P3, P4.
2. G-3 PurchaseDrawer (`PurchaseDrawer.tsx`, `KEPT` + `dirty` from RHF `dirtyFields`; owner question Q729 in
   `MORNING_QUESTIONS.md`, built b): only a kept field (material, Tip, Ödəniş, «Təyin edən», «Ödəyən») changed → closes
   at once and keeps it; any of quantity, price, supplier (incl. a quick-added one), due date, beh, date changed → Escape,
   outside click (390: ×) and «Ləğv et» ask; «Formaya qayıt» keeps the input; «Bəli, bağla» closes and the reopen keeps
   only the kept fields; typed back to the start → clean. Also: a successful save still closes without an ask; the busy
   guard still wins over the ask (M10b). Inventory OB6-5, C11 .. C11c. Test `ob6MaterialsClose.test.tsx` M10a, M10b.
3. G-4 the busy helpers: `src/test/closeAttempts.ts` `keepsOnEveryClose`, used by `keepsWhileBusy` in
   `ob5MachineryClose`, `ob5IrrigationClose`, `ob6MaterialsClose`, `ob6AgronomyFarmClose` (21 calls). Check it asserts
   «still open and no ask» right after EACH attempt (Escape, outside press, ×, footer close) and that the × / footer it
   clicks exist in each dialog (it requires at least one). Prove it once yourself: remove one dialog's `busy` (not the
   builder's RecommendationForm; e.g. one OB5 form), run its test, see it red, restore (`git diff` empty for that file
   afterwards). Builder's proof: `scripts/parity/ob/out/r1fix-red-busy.txt`.
4. G-5 (not fixed, measured): ReplantDialog and ParcelWizard never ask untouched; only a change and back asks. Builder's
   measurement `scripts/parity/ob/out/r1fix-g5-measure.txt`, note in `ob9b-plantings-land-legacy.md` «Result». Confirm
   the untouched half (one live or test run each); the change-and-back half stays a nit.

Builder evidence: red `scripts/parity/ob/out/r1fix-red.txt`, green `r1fix-green-own.txt`, `r1fix-green-busy.txt`,
full vitest `r1fix-full-vitest.txt`, live `scripts/parity/ob/r1fix-live.mjs` → `out/r1fix-live-1280.txt`,
`out/r1fix-live-390.txt`.

## Report

Add a «## Round 2» section at the end of `docs/inventory/gates/ob-group.md` (keep round 1 as it is): date, wall time,
«Result: pass | fail», a table `| G-n | round 1 | round 2 | evidence |` for G-1 .. G-5, any new finding as `R2-n` with
severity (bug / risk / nit / q, `docs/process/PARITY_GATE.md`), and «Not verified». Update the top «Result:» line only
if round 2 passes.

## Rules

- Read-only on `src/` and the inventories: report, do not fix. Scripts you write go in `scripts/parity/gates/ob/`,
  outputs in its `out/` (gitignored).
- Shell: no heredoc, no `python -c`, no `node -e`, no `sed -i`, no `echo >>`; files with Write / Edit. One vitest process
  at a time. Kill only PIDs you started.
- Commit only your report: `git add docs/inventory/gates/ob-group.md scripts/parity/gates/ob/*.mjs`, `git diff --cached
  --name-only`, `git commit -m "docs(ob): group gate round 2" -m "Co-Authored-By: Claude Opus 5.5
  <noreply@anthropic.com>" -- <those files>`, `git show --stat HEAD`.
- Measure your wall time (start / end clock) and write it in the report.
- Final message (max 15 lines): Result, counts by severity, each bug / risk in one line with its id.
