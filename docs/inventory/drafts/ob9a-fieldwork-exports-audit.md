# Inventory: field-work dialogs, the export drawer and the audit detail on the one close rule (group OB, slice OB9a)

Status: draft (built 2026-12-07, group OB; group gate pending)
Scope: `src/features/field-work/components/` AttendanceDialog, AttendanceView (StaffMonthDialog), CancelDialog,
CompleteDialog, EntryDetailDialog with its inline EntryPhiBlock / EntryWaterBlock forms, the EntryPhiBlock undo confirm,
PlanDrawer, JournalImportDialog; `src/features/exports/components/ExportDrawer.tsx`;
`src/features/audit/components/AuditDetail.tsx` (the brief's OB9 row split: plantings, land and the removal of the
legacy props `dismissible` / `closeOnEscape` are OB9b). Re-grep `<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b`
in `src/features/{field-work,exports,audit}` 2026-12-07: 10 usages in these 10 files, none the research missed. Owner:
Q717 a (`docs/questions/oa.md:46-65`), Q720 a / Q721 a / Q722 a (`oa.md:92-121`). Research:
`docs/inventory/drafts/ob-close-rule-research.md` §2 rows :87-97, §5 (`ds1DashboardShell.test.tsx:105`,
`lg4AuditDetailExport.test.tsx:236`). Shared API: `ob3-close-shared.md`; useState dirty source `useChanged`
(`src/shared/lib/useChanged.ts`). No new owner question: every dialog fits Q717 / Q720 .. Q722.

## Prototype (one form per module)

The rule is the owner's (Q717 a), not a prototype element; the app follows Q717 a either way. Live
(`scripts/parity/ob/ob9a-proto.mjs`, owner data, 1280, `out/ob9a-proto.txt`):

- Field work: the owner's data has no pending line, so no «Səhər planını ləğv et?» (`fwcOpen`, P:6143-6150; its × on a
  pending line P:1410) could be opened (measured: 0 cancel buttons). The plan drawer «Yeni əməliyyat» instead (action
  «Yeni iş qeydi» P:8672, title map P:16619, overlay P:4976-4978 has no click handler, the panel `stop`s): typed + Escape
  → stays, text kept; typed + outside click → stays; empty + Escape → stays; empty + outside click → stays.
- Exports: «Hesabat ixracı» (`drawer:'export'`, `openExport` P:16657, the same drawer overlay P:4976): type changed fin
  → ziyan + Escape → stays, value kept; + outside click → stays; unchanged + Escape / outside click → stays.
- Audit: the detail is read-only (no form); its close is owner Q679 b, already built (LG4).

## Dialogs

Kinds: M = Modal, D = Drawer, CD = ConfirmDialog, IM = ImportModal. «Today» = the close before OB9a (HEAD `b96ab14b`).
A row with a request moved its `onOpenChange` busy guard into `busy` and wrapped its footer close in
`<DialogClose asChild>` (its `onClick` removed, its `disabled` kept).

| #       | Dialog (file:line after OB9a)             | Kind | Today                                                                       | Start values / dirty source                                                                                                                                                                                                                                                                                                                                                                                               | Busy                                            | Footer close           | End                                           |
| ------- | ----------------------------------------- | ---- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------- | --------------------------------------------- |
| OB9a-1  | AttendanceDialog.tsx:257 (dirty :101)     | M    | guard `!isBusy`; «Ləğv et» own `onClick`                                    | the existing derived `isDirty` (:101): a staff / day-wage row touched or a note typed (trimmed); the day picked is kept by the page (`onDayChange`), so a day switch alone is clean                                                                                                                                                                                                                                       | `isBusy` (save or approve)                      | «Ləğv et» wrapped      | built (A1, A2; live n-a: covered by tests; staff list Escape C13, gate G-2: A4, live) |
| OB9a-2  | AttendanceView.tsx:470 (StaffMonthDialog) | M    | closes on Escape, outside click, «Bağla»; no input                          | read-only                                                                                                                                                                                                                                                                                                                                                                                                                 | -                                               | «Bağla» `onClick` kept | n-a: already closes (A3 Escape row)           |
| OB9a-3  | CancelDialog.tsx:109                      | M    | guard `!inFlight.pending`; «İmtina» own `onClick`                           | RHF `reason: ''` → `form.formState.isDirty`                                                                                                                                                                                                                                                                                                                                                                               | `inFlight.pending`                              | «İmtina» wrapped       | built (C1; live 1280 / 390)                   |
| OB9a-4  | CompleteDialog.tsx:1066 (dirty :311)      | M    | guard `!inFlight.pending`; «Bağla» own `onClick`                            | RHF defaults (:207-239) plus the seeded batch line (`seedBatch`, prototype `_seedConfirmMats`) as a start value → whole-value compare `JSON(useWatch) !== JSON({...defaultValues, materials: seed})`. Not `isDirty`: the segment buttons (outcome, wage status, piece mode) set values without marking them (C4 red with `isDirty`, `out/ob9a-red-c4.txt`) and the seed marked the form (C2 red, `out/ob9a-red-seed.txt`) | `inFlight.pending`                              | «Bağla» wrapped        | built (C2, C3, C4)                            |
| OB9a-5  | EntryDetailDialog.tsx:129                 | M    | guard `!isWriting`; «Bağla» own `onClick`                                   | read-only card; dirty = the inline PHI resolve form open with a reason typed (EntryPhiBlock.tsx:88, `isAsking && reason.trim() !== ''`) or the inline water form open and changed from the fact it opened on (EntryWaterBlock.tsx:63, RHF `isDirty` after the open's `reset`; the lake pick now `shouldDirty`); each block reports it through a new `onDirtyChange` prop                                                  | `isWriting` (a water or PHI write of this line) | «Bağla» wrapped        | built (D1, D2, D3)                            |
| OB9a-6  | EntryPhiBlock.tsx:194 (undo confirm)      | CD   | closes; no input                                                            | -                                                                                                                                                                                                                                                                                                                                                                                                                         | CD (`isPending`)                                | CD cancel              | n-a: check only, closes (RB-60)               |
| OB9a-7  | PlanDrawer.tsx:772                        | D    | guard `!inFlight.pending`; «Ləğv et» own `onClick`                          | RHF `planDefaults` (reset on another orchard and once its catalogues load, Q396 a) → `form.formState.isDirty`, plus another orchard picked (`farmId !== entryFarmId`: the pick resets the defaults) and the day-over reason (outside the form values, trimmed)                                                                                                                                                            | `inFlight.pending`                              | «Ləğv et» wrapped      | built (P1, P2; live 1280 / 390; names / sorts list Escape C14, C15, gate G-1: P3, P4, live) |
| OB9a-8  | JournalImportDialog.tsx:25                | IM   | the shared ImportModal (OB3: `dirty` raw / header / map, `busy` in-flight)  | (ImportModal)                                                                                                                                                                                                                                                                                                                                                                                                             | (ImportModal)                                   | (ImportModal)          | n-a: check only, no legacy prop (OB3 tests)   |
| OB9a-9  | ExportDrawer.tsx:108 (dirty :85)          | D    | `closeOnEscape={false}`; guard `!inFlight.pending`; «Ləğv et» own `onClick` | the report type it opened on → `useChanged(type)`; picked back to it is clean                                                                                                                                                                                                                                                                                                                                             | `inFlight.pending` (the file)                   | «Ləğv et» wrapped      | built (E1, E2, E3; ds1 B1-5; live 1280 / 390) |
| OB9a-10 | AuditDetail.tsx:49                        | M    | closes on ×, Escape, outside click (owner Q679 b); no input                 | read-only                                                                                                                                                                                                                                                                                                                                                                                                                 | -                                               | -                      | n-a: already closes (lg4AuditDetailExport T2) |

Nested dialogs opened from these forms are other slices' (registry OB4): StaffFormDialog (CompleteDialog's «+ Yeni işçi»),
TaskTypeFormDialog and NewWorkerDialog (PlanDrawer). `grep dismissible|closeOnEscape` in
`src/features/{field-work,exports,audit}` = 0 after OB9a.

## Behaviour table (tests in `src/test/ob9aFieldWorkClose.test.tsx`, `ob9aExportClose.test.tsx`)

| #   | Input / action                                                           | Expected                                     | Source | Test                                              |
| --- | ------------------------------------------------------------------------ | -------------------------------------------- | ------ | ------------------------------------------------- |
| C1  | Form clean, Escape                                                       | closes at once, no ask                       | Q717 a | A1, P1, C1, C2, D1, E1; live L1                   |
| C2  | Typed, Escape                                                            | ask opens, form stays                        | Q717 a | A1, P1, C1, C2, D1, D3, E1; live L2               |
| C3  | Ask, «Formaya qayıt»                                                     | only the ask closes, the value stays         | Q717 a | same; live L3                                     |
| C4  | Changed, footer «Ləğv et» / «İmtina» / «Bağla»                           | ask opens                                    | Q720 a | A1, P1, C1, C2, D1, E1; live                      |
| C5  | Ask, «Bəli, bağla»                                                       | the form closes                              | Q717 a | same; live                                        |
| C6  | Prefilled untouched, Escape (seeded batch line; water form opened as-is) | closes at once                               | Q722 a | C2 (seeded line), D1 (water form open, untouched) |
| C7  | A request running, Escape, outside press                                 | nothing closes, no ask                       | Q717 a | A2, P2, C1, C3, D2, E3                            |
| C8  | Clean, outside click                                                     | closes at once                               | Q717 a | live 1280 (390: drawers cover the screen, n-a)    |
| C9  | Changed, outside click (390 drawers: ×)                                  | ask opens                                    | Q717 a | live L4                                           |
| C10 | A non-text change: staff ticked, orchard picked, segment button, type    | ask opens; changed back is clean             | Q717 a | A2, P2, C4, E1, E2                                |
| C11 | Read-only dialog (staff month, work detail without a form), Escape       | closes                                       | Q717 a | A3, D1                                            |
| C12 | The ask at 390                                                           | card inside the screen, both buttons visible | OB3-22 | live L2 (390): x=20 w=350 for all three forms     |
| C13 | «Günlük davamiyyət» clean, staff search focused (list open), Escape (OB9a-1, gate G-2) | only the list closes, no ask; the next Escape closes the clean dialog | OQ-32 a | A4; live `r1fix-live` L2 1280 / 390 |
| C14 | «Yeni əməliyyat» sorts list open on the clean drawer, Escape (OB9a-7, gate G-1)    | only the list closes, no ask; the next Escape closes the drawer       | OQ-32 a | P3; live `r1fix-live` L3 1280 / 390 |
| C15 | «Yeni əməliyyat» names list open on a monthly line, Escape (OB9a-7, gate G-1)       | only the list closes, no ask; the next Escape asks (a line was changed) | OQ-32 a | P4; live `r1fix-live` L3 1280 / 390 |

C13 .. C15 (gate round 1 fixes, 2026-12-07): each list box carries `openListProps` (`src/shared/ui/openList.ts`):
`data-open-list` while open, which the Modal / Drawer Escape guard skips like an open combobox, and its own Escape
closes the list. Every other custom list inside a dialog was grepped (`aria-expanded`, `role="listbox"`,
`shadow-dropdown` in `src/` outside tests): RecommendationForm sorts (OB6 C12), AttendanceDialog staff search, PlanDrawer
names and sorts are the four; SearchSelect is the combobox (already skipped); EntryWaterBlock (inline water form toggle),
SalaryDialog «Necə işləyir» and MayaExplain groups are disclosures, not lists (n-a); the rest have no importer that
renders a Modal / Drawer (grep of each component's importers, 2026-12-07): GlobalSearch, SidebarNav (also in the phone
nav sheet, a plain `Dialog.Root` without a form), FinanceTabs, CostPriceView, MayaAttention, LakesTab, LandHeader,
ParcelTimeline, MachineList, ParcelFieldMaterials, StockGroup, ParcelPlantingPanel, SeasonStrip, SeasonsPanel. Red
`scripts/parity/ob/out/r1fix-red.txt` (A4, P3, P4 fail before the code), green `r1fix-green-own.txt`.

Old tests changed with the rule:

- `ds1DashboardShell.test.tsx` B1-5 (research §5 :314): was «Escape keeps»; now Escape closes it untouched, then «Ləğv
  et» closes a reopened one.
- `financeZiyanExport.test.tsx` I-1 .. I-7 (found by the old-test run): pinned «Escape keeps the export drawer»; now
  Escape closes it untouched and the test reopens it to download.
- `lg4AuditDetailExport.test.tsx` T9 (found by the old-test run): the type was changed to «audit», so «Ləğv et» asks;
  the test answers «Bəli, bağla».
- `attendance.test.tsx` FW-08 G-6 (found by the old-test run): a typed note, «Ləğv et» asks; answers «Bəli, bağla».
- `fieldWork.test.tsx` Q27 b (a machine picked in the plan drawer) and the «yığım bitdi» harvest (a typed kg in
  «İşi tamamla»): the footer close asks; both answer «Bəli, bağla».

## Result

- Tests: red 12 failed / 17 passed (`scripts/parity/ob/out/ob9a-red.txt`: the two new files and `ds1DashboardShell`
  before the code; every failure «no ask» or «still open»; C3 failed only after its release on a season gate of the
  test's own setup, fixed by the season marks `fieldWork.test.tsx` sets). The busy rows C3, D2, E3 passed before the
  code (the old guards); seen red with `busy` dropped from CompleteDialog, EntryDetailDialog and ExportDrawer
  (`ob9a-red-busy.txt`: E3 the drawer closed, C3 / D2 the ask opened), then restored. C2 seen red with the plain RHF
  `isDirty` (the seeded line marks the form, `ob9a-red-seed.txt`); C4 seen red with `isDirty` (the segment button is not
  marked, `ob9a-red-c4.txt`).
- Green: the slice files and ds1 30 / 30 (`ob9a-green-slice.txt`); every old test file that names a dialog, key or
  component of this scope (54 files from `out/ob9a-oldfiles.txt` plus `ob3CloseRule`): 892 passed, 5 failed
  (`ob9a-green.txt`, the five «old tests changed» above, each the new rule); updated, then the four files 149 / 149
  (`ob9a-green-fix.txt`).
- Typecheck and lint clean. Bundle: app 808.5 KB gzip against 808.1: raised to 808.6 in its own commit `79cc94e3`.
- Live, mock app (`scripts/parity/ob/ob9a-live.mjs`, `out/ob9a-live-<width>.txt`, `out/ob9a-ask-<form>-<width>.png`):
  «Səhər planını ləğv et?» (Sİ-011), «Yeni əməliyyat» and «Hesabat ixracı» at 1280 and 390: clean Escape closes; clean
  outside click closes (1280; at 390 the drawers are full width, x=0 w=390, so no outside area); changed Escape, outside
  click (390 drawers: ×) and the footer close ask; «Formaya qayıt» keeps the value; «Bəli, bağla» closes; ask 400×110 at
  x=440 (1280), 350×129 at x=20 (390), inside the screen, both buttons visible.
- Known limits (not bugs of the rule, stated): PlanDrawer: a date changed, then another orchard picked and the first
  picked back, counts clean (the orchard pick resets the defaults to the carried date). CompleteDialog: the seeded line
  is recomputed from the stock read, so a stock refetch that changes the first batch would count as a change. Work
  detail: picking the lake the water form already shows (default `''` → the same lake id) counts as a change.
- Not verified: `npm run e2e` (once before the group gate, per the group run order); the attendance dialog, the work
  detail's water / PHI forms and «İşi tamamla» live (tests only); the PHI undo confirm live.
