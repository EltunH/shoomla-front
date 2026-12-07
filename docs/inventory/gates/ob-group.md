# Gate: OB - one close rule for every dialog (group gate, round 1)

Date: 2026-12-07
Checked: one fresh checker on `scripts/parity/gates/ob/BRIEF.md`, 17:01 - 17:11 AST (wall time about 10 min). Inventories
`docs/inventory/drafts/ob3-close-shared.md`, `ob4-registry.md`, `ob5-machinery-irrigation.md`, `ob6-materials-agronomy.md`,
`ob7-finance-a.md`, `ob8-finance-b.md`, `ob9a-fieldwork-exports-audit.md`, `ob9b-plantings-land-legacy.md`; owner answers
`docs/questions/oa.md` Q717 a, Q720 a, Q721 a, Q722 a; `docs/OWNER_QUESTIONS_2026-11-03.md:85-87` (OQ-32 a). HEAD
`127ada85`; working tree `src` differs from HEAD only in line endings (`git diff src/` empty). Code read: `Modal.tsx`,
`Drawer.tsx`, `ConfirmDialog.tsx`, `DialogClose.ts`, `useCloseGuard.ts`, `useChanged.ts`, `CatalogFormModal.tsx`, and the
dirty / busy lines of every dialog the greps below list. Live (mock 5173, my own `scripts/parity/gates/ob/ob-gate-live.mjs`
→ `out/ob-gate-live.txt`, `out/ob-gate-ask-390.png`). Tests: `npx vitest run` of the 14 `ob*` files plus
`financeRequestButtons`, `ag4AgronomyForm`, `plantingDrawerGate`, `cf1ConfirmFrame`, `land`: 19 files, 289 passed
(`out/ob-gate-vitest.txt`); my mask demonstration `scripts/parity/gates/ob/busyMask.test.mjs` 2 / 2 (`out/busyMask.txt`);
`npm run i18n:check` ok, 5462 keys. Builder e2e `out/e2e-pre-gate.txt` 42 passed and full vitest
`scripts/parity/ob/out/ob9b-full-vitest.txt` 350 files / 5265 tests (read, not re-run).
Result: fail

Overall: 2 bug, 2 risk, 1 nit, 0 q (G-3 carries an owner question).

## Findings

| id  | severity | inventory row                          | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | evidence                                                                                                                                                                                                 |
| --- | -------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug      | OB6-15 / OB6 C12; OB9a-7 (missing row) | Escape inside an open in-form list does not close the list. «Yeni tövsiyə» sort list (`RecommendationForm.tsx:411-470`, a `button aria-expanded` + `role="group"`, no `role="combobox"`, no Escape handler): Escape opens the ask; after «Formaya qayıt» the list is still open and a second Escape asks again, so Escape can never close the list. The shells skip only `[role="combobox"][aria-expanded="true"]` (`Modal.tsx:285-289`, `Drawer.tsx:63-66`). OQ-32 a says the first Escape closes an open list and calls «Escape in an open list closes the whole drawer» a bug; the prototype kept the list (old ag4 T4 «Escape keeps the list», changed in `e36efaac`). The C12 note («not a new owner question: Q717 a as written») does not weigh OQ-32 a. Same pattern, not in any inventory: PlanDrawer monthly names list (`PlanDrawer.tsx:1061-1064`, `:1125`) and sorts list (`:1377-1380`, `:1392`). Expected: Escape closes only the list (own `onKeyDown` with `stopPropagation`, or the shells' exception widened to an expanded in-form list). | live `ob-gate-live.txt` G1: «Escape: ask = 1», «after «Formaya qayıt»: list open = 1», «second Escape: ask = 1»; `git show e36efaac -- src/test/ag4AgronomyForm.test.tsx`; PlanDrawer by code read only. |
| G-2 | bug      | OB9a-1 (missing row)                   | «Günlük davamiyyət» staff search (`AttendanceDialog.tsx:430-446`: `Input` opens the list on focus, `onKeyDown` handles only Enter, no `role="combobox"`): with the list open on a clean form, Escape closes the whole dialog. This is the exact OQ-32 a case («an open search list takes the first Escape»). Was so before OB9a (guard `!isBusy` only), but OB9a's row and behaviour table do not list the list's Escape; brief risk 4 asks for every custom list.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | live G2: «list shown = 1», «Escape in the open staff list: dialogs = 0».                                                                                                                                 |
| G-3 | risk     | OB6-5 (Q721 a premise)                 | PurchaseDrawer passes no `dirty` because «every way out keeps the draft», but `close` (`PurchaseDrawer.tsx:183-189`) keeps only material, Tip, Ödəniş and the two persons; quantity, price, supplier, due date, advance and date are lost on Escape / outside click / × / «Ləğv et» with no ask. Q721's context (`oa.md:104-106`) told the owner «Bunlarda yazı itmir», which is false for Alış, so the owner's «a» rests on a wrong premise. Owner question: (a) ask when a not-kept field changed (dirty over quantity / price / supplier / due / advance / date), or (b) keep those too, or (c) keep as is knowing the loss. PlantingDrawer create keeps the whole form (`keepDraftInStore(user.id, form.getValues(), …)`, `PlantingDrawer.tsx:452-456`), so Q721 a holds there.                                                                                                                                                                                                                                                                           | live G3: «typed qty 50, Escape: dialogs = 0, ask = 0», «reopened: Miqdar = ""».                                                                                                                          |
| G-4 | risk     | OB5 C7, OB6 C7 (tests)                 | The busy helper `keepsWhileBusy` in `ob5MachineryClose.test.tsx:62-70`, `ob5IrrigationClose.test.tsx:63-71`, `ob6MaterialsClose.test.tsx:87-95`, `ob6AgronomyFarmClose.test.tsx:53-61` presses Escape, then the outside press, and only then checks «no ask». On a dirty form with no busy guard Escape opens the ask and the outside press closes it as «Formaya qayıt», so the test passes: proven with a dirty `Modal busy={false}` (`busyMask.test.mjs` test 1 passes with that order; test 2, the OB7 order «ask checked right after Escape», catches it). 21 calls in the four files. The product guards are present today (`busy=` in every OB5 / OB6 form, grep), so this is lost regression protection, not a live bug. OB7 fixed the same helper in `financeRequestButtons` / `ob7FinanceDrawersClose` (`:39-50`) and OB4 / OB9a / OB9b check after Escape, but OB5 / OB6 were not fixed.                                                                                                                                                           | `out/busyMask.txt` 2 passed; the four helper bodies.                                                                                                                                                     |
| G-5 | nit      | OB9b-7, OB9b-11 (stated limits)        | Over-asking, no loss: ReplantDialog asks when the user types the maximum it already shows (start = «no count typed»); ParcelWizard can stay dirty after a field is typed back while the effect-set first fruit differs from the empty default (RHF `isDirty` compares every field once one is marked; OB5 note 1 solved the same with `dirtyFields`). Both are against Q722 a's «only a change asks» in the strict sense. Builder-stated, not measured by me.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `ob9b-plantings-land-legacy.md:110-114`; `ob5-machinery-irrigation.md:47-51`.                                                                                                                            |

## Holds (measured)

- Coverage (risk 1): `grep -rlE "<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b" src/` outside tests = 109 files
  (`out/dialog-files.txt`); every basename appears in one of the eight inventories (loop over the list: 0 missing).
  `dismissible`, `closeOnEscape`, `onOpenChange={() => undefined}` in `src/` outside tests: 0. `addEventListener('keydown'`
  outside tests: 0; the `'Escape'` handlers left (`CapexCards.tsx:135`, `TaskNormCell.tsx:108`, `GlobalSearch.tsx:221`,
  `SearchSelect.tsx:120`) are inline page edits / the search list, none a dialog close. The only other `Dialog.Root` is the
  phone nav sheet (`AppLayout.tsx:23`), not a form: n-a.
- Every dialog file with inputs and a request has `dirty` / `busy` either itself or through `CatalogFormModal` /
  `ConfirmDialog` / `ImportModal` (grep table, this session); the input-without-dirty files are read-only or filters
  (MayaExplain, PayablesStrip, TaraJournal: OB8-14, OB8-18, OB6-9).
- Every `useChanged` dialog is mounted only while open (34 files: 23 pass a literal `open` to Modal / Drawer, 11 registry
  forms go through `CatalogFormModal`, which is always `open`), so its start snapshot is the
  dialog's own start; LakeDialog's `served` is copied into `draft` once, so a later read does not make it dirty.
- PlantingDrawer builder decision `dirty={isEdit && form.formState.isDirty}`: holds. Edit keeps nothing
  (`keepDraft` skips an edit, `PlantingDrawer.tsx:453-456`), so Q717 a applies; create keeps the whole form (Q721 a). All
  user `setValue` calls pass `{ shouldDirty: true }` (`:255`, `:444-446`, `:682-708`, `:810`, `PlantingRanges.tsx:90-101`),
  and `values` + `keepDirtyValues` re-bases the defaults when the varieties arrive. Live G4: edit untouched Escape closes
  (dialogs 0, ask 0); changed Escape asks; «Formaya qayıt» puts focus back in the changed input; changed outside click
  asks; «Bəli, bağla» closes.
- ExpenseDetailDialog busy: both fix mutations send `id` (`ExpenseDetailDialog.tsx:330-331`, `:415`), so the
  `useIsMutating` predicate (`:58-62`) sees the date fix and the party fix.
- IncomeDrawer drop toast in `cancel` (`IncomeDrawer.tsx:577-578`) runs only through `onOpenChange(false)`, which «Formaya
  qayıt» never calls (`useCloseGuard.ts:24`).
- The ask at 390 over «Yeni bağ»: card x=20 w=350 h=129, «Formaya qayıt» x=103 w=134, «Bəli, bağla» x=244 w=106, inside
  the screen; after «Formaya qayıt» from Escape the focus is the typed input (G5, `out/ob-gate-ask-390.png`).
- i18n: `common.discard` az «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» / «Formaya qayıt» / «Bəli, bağla», en «You have
  unsaved changes. Close anyway?» / «Back to the form» / «Yes, close»; `npm run i18n:check` ok (5462 keys).
- Regressions: 19 files / 289 tests green (`out/ob-gate-vitest.txt`). Updated old tests read (`financeKassaRest` S-4,
  `land` wizard Escape, `seasonReopen` I-9 / I-10, `ag4` T1 / T4): each still asserts the closed or open state, none was
  emptied; ag4 T4 now pins the G-1 behaviour.

## Not verified

- Real backend: not running today; the close rule is client-only, so the mock run covers it.
- Busy live: no request was held in the browser; busy rests on the tests (OB5 / OB6 ones weak, G-4) and the code.
- PlanDrawer names / sorts lists Escape (G-1 second half): code read only.
- PlantingDrawer create live (my G4 create step timed out on the «+ Əkmə» locator); create rests on OB9b P1 and
  `plantingDrawerGate` I-5 / I-6 (green in my run).
- Native `<select>` and `type="date"` popups: assumed the browser keeps Escape inside its own popup; not measured.
- Nested confirm over a form (OB3-16, OB5 C12) and the ask over a drawer at 1280: tests only, plus G4 (ask over the
  edit drawer works).
- The 1280 ask geometry: builders' numbers (400×110 at x=440), not re-measured.
