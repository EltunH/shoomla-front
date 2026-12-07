# Brief: build one OB caller slice (group OB, owner Q717 a)

Group OB (`task_plan.md` «Phase OB»). The shared close rule is built (OB3, `2c1e8a7e`); slices OB4 .. OB9 move the
feature dialogs onto it, one after another. The prompt names your slice. Read `git log --oneline -15` first: earlier
slices are committed.

| Slice | Scope (research `docs/inventory/drafts/ob-close-rule-research.md` §2 rows, §4 slice)                                                                                                                                                    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OB4   | registry: the 12 `CatalogFormModal` consumers, PartyFormDialog, CopyRolesDialog, StaffStatusCell, RolePermissionsDialog, KassaPermissionDialog, CatalogImportDialog, PartyImportDialog; check-only the plain confirms and detail dialogs |
| OB5   | machinery (10 files) + irrigation (6 files)                                                                                                                                                                                             |
| OB6   | materials (11 Modal files, PurchaseDrawer, StockImportDialog) + agronomy (DoneDialog, RecommendationForm: add the busy guard) + farm-scope FarmCreateDialog                                                                             |
| OB7   | finance A: Capex / CashOperation / Expense / Income drawers; CashCount, ExpenseDetail, OpeningBalance, Payment, PeriodLock, Salary                                                                                                      |
| OB8   | finance B: StorageLotForm, StorageLotDialog, ShipmentCard, VoidExpense, VoidMovement, WriteOffDialogs, WriteOffRecord; check-only CapexCards, MayaForecast, MayaExplain, Movement, Nisye, PartyBalance, PayablesStrip                  |
| OB9   | field-work (8 files) + plantings (8) + land (4) + ExportDrawer + AuditDetail; then remove the legacy props `dismissible` (Modal, ConfirmDialog, CatalogFormModal) and `closeOnEscape` (Drawer) and their tests / source pins            |

Re-grep your scope first (`<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b` in the slice's folders): the
research line numbers are of 2026-12-07 before OB3 and may have moved. A dialog the research missed belongs to your
slice if it is in your folders.

## Read

1. Project `CLAUDE.md` (Non-negotiables, «Slice run order», «Group run order», Definition of done 0-5) and the
   karpathy-guidelines skill (`~/.claude/skills/karpathy-guidelines`): state assumptions, smallest diff, tests red first.
2. The owner's rule: `docs/questions/oa.md` Q717 a (:46-65) and Q720 a, Q721 a, Q722 a (:92-121). In short: every dialog
   closes on Escape, outside click, × and the footer cancel; a dialog whose form was changed from its start values first
   asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» («Formaya qayıt» / «Bəli, bağla»); nothing closes while a request
   runs; a drawer that keeps its draft on close (PlantingDrawer, PurchaseDrawer) passes no `dirty`; a prefilled field is
   dirty only after the user changes it.
3. The shared API as built: `docs/inventory/drafts/ob3-close-shared.md` «API» and «Result»; code
   `src/shared/ui/Modal.tsx`, `Drawer.tsx`, `ConfirmDialog.tsx`, `DialogClose.ts`, `useCloseGuard.ts`, `ImportModal.tsx`,
   `src/features/registry/components/CatalogFormModal.tsx`; tests `src/test/ob3CloseRule.test.tsx` (patterns to copy).
4. Research §2 (your rows), §4 «Design» (the caller recipe) and §5 (tests that pin today's non-closing behaviour: the
   ones in your scope change with the rule).

## Caller recipe

- Delete `dismissible={false}` / `closeOnEscape={false}`; replace a noop `onOpenChange={() => undefined}` with the real
  close.
- Move the caller's own busy guard in `onOpenChange` (`!inFlight.pending`, `isBusy`, `isSaving` ...) into `busy={...}`
  and pass the plain close; keep `useInFlight` as the busy source.
- Pass `dirty`: RHF → `form.formState.isDirty` read in render (so it subscribes; check `defaultValues` really are the
  start values, else a `reset` on open); useState → compare the fields with their start values (one small expression or
  a `useMemo`; trim text the way the save does). No new shared helper unless three callers need the same one.
- Footer «İmtina» / «Ləğv et» / «Bağla»: wrap in `<DialogClose asChild>` so it goes through the same guard (Q720 a);
  remove its own `onClick` close.
- A read-only dialog (no input) just closes: remove its legacy props, pass nothing.
- A ConfirmDialog with an input (reason, date, reopen text) passes `dirty` too.
- Do not touch anything else in the file (no refactors, no style changes).

## Slice steps

1. Inventory `docs/inventory/drafts/ob<n>-<area>.md` (model: `ob3-close-shared.md`): one row per dialog in scope with
   file:line, kind, today's close (from the code), start values, dirty source, busy source, footer cancel, and the
   behaviour table rows: clean Escape / outside click / × / footer cancel → closes; dirty → ask, «Formaya qayıt» keeps
   the input, «Bəli, bağla» closes; busy → nothing closes; prefilled untouched → closes. Rows end `built` / `n-a` (with
   why). Prototype: the rule is the owner's (Q717 a), not a prototype element; record for ONE representative form dialog
   of each module of your slice how the prototype closes it (Escape, outside click) from a live run with
   `scripts/parity/proto.mjs` (owner data path in `SHOOMLA_OWNER_DATA`, prototype server 8090; read the script's Usage /
   exports before calling it) and cite the P:line; the app follows Q717 a either way.
2. New owner questions only if a dialog does not fit Q717 / Q720 .. Q722: file it in `MORNING_QUESTIONS.md` with
   «Tövsiyəm», «Default», «Built» (next free Q number: grep `Q7[0-9][0-9]` across `MORNING_QUESTIONS.md` and
   `docs/questions/`), build the default, do not wait.
3. Tests in `src/test/ob<n>*.test.tsx`, seen red before the code (save the red run to
   `scripts/parity/ob/out/ob<n>-red.txt`): per form dialog at least clean Escape closes, typed then Escape asks, «Formaya
   qayıt» keeps the value; per dialog with a request a busy test (`holdRequests`) that Escape keeps it open; per
   ex-non-dismissible read-only dialog Escape closes. Group dialogs of one file into one test file. Update the existing
   tests of research §5 in your scope (they pin the old behaviour) and say which in the inventory.
4. Code, then the slice's own test files and every old test file that opens a dialog of your scope (grep the dialog
   titles / component names in `src/test/`), green; save to `ob<n>-green.txt`. OB9 also runs the full vitest once
   (`ob9-full-vitest.txt`) after removing the legacy props.
5. Own live run, saved script `scripts/parity/ob/ob<n>-live.mjs` (copy the pattern of `ob3-close-live.mjs`), on the
   mock app http://localhost:5173 at 1280 and 390: per module at least one form dialog clean Escape / dirty ask /
   «Formaya qayıt» / «Bəli, bağla», and the ask's geometry at 390 (card inside the screen, both buttons visible). Outputs
   in `scripts/parity/ob/out/`. The app servers are running; do not start or stop them.
6. Bundle: `npm run build` then `npm run bundle:check`; if over, raise `bundle-budget.json` to measured + 0.1 KB in its
   OWN commit (`chore(budget): ...`) before the code commit.

## Finish

- Inventory Status `draft (built 2026-12-0x, group OB; group gate pending)`, each row's ending with its evidence.
- `task_plan.md` Phase OB: replace the «OB4 .. OB9 ... Status: pending» line with per-slice lines as they get built:
  `- OB<n> <scope> (Q717 a callers). Status: built <date>, group gate pending (<hashes>)`.
- Commit by pathspec only: `git commit -F <msg file> -- <files>`; `git diff --cached --name-only` first, `git show --stat
  HEAD` after; message `feat(ui): OB<n> <scope> close rule (Q717 a)` ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. The pre-commit hook runs verify:fast and the staged tests;
  never `--no-verify`. Never stage `docs/process/PARITY_GATE.md`, `src/mocks/machinery.ts` (EOL only), `progress.md` or
  the untracked files you did not write. `scripts/parity/**/out/` is gitignored. Do not push.
- Shell rules: no heredoc (not even empty), no `python -c` / `python -`, no `node -e`, no `sed -i`, no `echo >>`, no
  `cat > file`; every file change with Edit / Write. Kill processes only by a PID you started.
- Final message (max 15 lines): commits, dialogs built / n-a counts, tests red → green counts, live run result per
  width, owner questions filed, anything not verified.
