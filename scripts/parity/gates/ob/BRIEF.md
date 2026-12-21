# OB group gate, round 1 - checker brief

You are the round 1 checker of one parity gate over group OB in the repo `c:\Users\user\Desktop\Shoomla Front` (branch
`feat/finance-17i`): the owner's one close rule for every dialog (Q717 a, with Q720 a, Q721 a, Q722 a in
`docs/questions/oa.md:46-121`). Group plan: `task_plan.md` «Phase OB». Builder brief: `scripts/parity/ob/BUILD-BRIEF.md`.

The rule: every Modal / Drawer / ConfirmDialog closes on Escape, an outside click, × and the footer cancel; a form
changed from its start values first asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» («Formaya qayıt» keeps the input,
«Bəli, bağla» closes); nothing closes while a request runs; drawers that keep their draft (PlantingDrawer,
PurchaseDrawer) close at once; a prefilled field is dirty only after a change.

Inventories (every row, behaviour table, evidence; commits in each «Result» / task_plan line):

- OB3 shared shells `docs/inventory/drafts/ob3-close-shared.md` (`2c1e8a7e`)
- OB4 registry `ob4-registry.md` (`be0df259`)
- OB5 machinery + irrigation `ob5-machinery-irrigation.md` (`dde03ecf`)
- OB6 materials + agronomy + farm-scope `ob6-materials-agronomy.md` (`e36efaac`)
- OB7 finance A `ob7-finance-a.md` (`e0ce4836`)
- OB8 finance B `ob8-finance-b.md` (`30d65f00`)
- OB9a field-work + exports + audit `ob9a-fieldwork-exports-audit.md` (`71360b95`)
- OB9b plantings + land + legacy prop removal `ob9b-plantings-land-legacy.md` (see `git log --oneline -12`)

Write the report to `docs/inventory/gates/ob-group.md` in the format of `docs/inventory/gates/oa-group.md` (head,
«Result:» line, findings table `| G-n | severity | inventory row | finding | evidence |`, «Holds (measured)», «Not
verified»). Severities as in `docs/process/PARITY_GATE.md`: bug / risk / nit / q.

## Read first

- `docs/process/PARITY_GATE.md` («What the gate agent does», report format). Repo `CLAUDE.md` non-negotiables.
- The shared code: `src/shared/ui/Modal.tsx`, `Drawer.tsx`, `ConfirmDialog.tsx`, `DialogClose.ts`, `useCloseGuard.ts`,
  `ImportModal.tsx`, `src/shared/lib/useChanged.ts`, `src/features/registry/components/CatalogFormModal.tsx`.

## Specific risks to judge with evidence

1. Coverage: grep `src/` for `<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b` and for `dismissible`,
   `closeOnEscape`, `onOpenChange={() => undefined}`: every dialog is in an inventory, no legacy prop is left, no
   window-level Escape listener of a dialog remains.
2. Dirty correctness per kind: an untouched dialog closes at once, including prefilled ones (OB5 fuel purchase / issue
   with effect-set defaults via `dirtyFields`, OB7 payment amount, OB8 write-off value, OB9a CompleteDialog seeded batch,
   OB6 agronomy repeat, edit forms of the 12 registry catalogue forms through `useChanged`); typing then deleting back to
   the start value: does it still ask (state what happens, judge against Q722 a).
3. Busy: no close and no ask while a request runs, for each dialog with a request; check that the busy tests really test
   it: an outside click closes an open ask, so a test that looks for the ask only after the outside click hides a missing
   busy guard (OB7 found this in `src/test/ob6MaterialsClose.test.tsx` `keepsWhileBusy`; check every slice's helpers).
4. Escape inside an open list / popover of a changed form: OB6 row C12 lets Escape in the open agronomy sort list of
   «Yeni tövsiyə» open the ask (`ag4AgronomyForm.test.tsx` T4 changed to match), while finance `SearchSelect` stops
   Escape itself (OB7 D3b). Judge whether C12 is a bug (expected: Escape closes only the list) and check every other
   custom list / date picker / select inside a form dialog.
5. Side effects on close: IncomeDrawer dropped-tara toast on every close without a save but not on «Formaya qayıt» (OB7);
   PlantingDrawer / PurchaseDrawer keep the draft on every way out; ExpenseDetailDialog inline fixes; Kassa permission
   switches saving.
6. Nested dialogs: a ConfirmDialog over a form dialog, the ask over a drawer, focus after «Formaya qayıt».
7. Live at 1280 and 390 on the mock app http://localhost:5173 (running; do not start or stop it): one form dialog per
   module, clean / dirty / busy rows, the ask's geometry at 390 (inside the screen, both buttons visible). The real
   backend is not running today; the close rule is client-only, so a mock run is enough: say so under «Not verified».
8. i18n: the ask texts in az and en; `npm run i18n:check`.
9. Regressions: run the OB test files and the old test files the inventories say were updated; check the updated
   assertions still test something meaningful (not weakened to pass).

## Rules

- Read-only on `src/` and the inventories: report, do not fix. Scripts you write go in `scripts/parity/gates/ob/`,
  outputs in its `out/` (gitignored).
- Shell: no heredoc, no `python -c`, no `node -e`, no `sed -i`, no `echo >>`; files with Write / Edit. One vitest process
  at a time. Kill only PIDs you started.
- Commit only your report: `git add docs/inventory/gates/ob-group.md scripts/parity/gates/ob/*.mjs`, `git diff --cached
  --name-only`, `git commit -m "docs(ob): group gate round 1" -m "Co-Authored-By: Claude Opus 5.5
  <noreply@anthropic.com>" -- <those files>`, `git show --stat HEAD`.
- Measure your wall time (start / end clock) and write it in the report head.
- Final message (max 15 lines): Result, counts by severity, each bug / risk in one line with its G-n.
