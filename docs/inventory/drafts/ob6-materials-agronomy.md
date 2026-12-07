# Inventory: materials, agronomy and farm-scope dialogs on the one close rule (group OB, slice OB6)

Status: draft (built 2026-12-07, group OB; group gate pending)
Scope: `src/features/materials/components/*`, `src/features/agronomy/components/*`,
`src/features/farm-scope/components/*` (re-grep `<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b`,
2026-12-07: 16 files, 17 usages: 13 materials Modal / Drawer / ImportModal usages in 12 files, 2 agronomy, 1
farm-scope; no ConfirmDialog, no CatalogFormModal). Owner: Q717 a (`docs/questions/oa.md:46-65`), Q720 a / Q721 a /
Q722 a (`oa.md:92-121`). Research: `docs/inventory/drafts/ob-close-rule-research.md` §2 rows :85-89, :147-159, §5.
Shared API: `ob3-close-shared.md`; useState dirty source `useChanged` (`src/shared/lib/useChanged.ts`, OB4).

## Prototype (one representative form per module)

The rule is the owner's (Q717 a), not a prototype element; the app follows Q717 a either way. Live
(`scripts/parity/ob/ob6-proto.mjs`, owner data, 1280, `out/ob6-proto.txt`):

- Materials «Yeni tara növü» (`ttOpen`, P:6332-6334): the overlay `div` (P:6333) has no click handler. Typed + Escape →
  form stays, text kept; typed + outside click → stays; empty + Escape → stays; empty + outside click → stays.
- Agronomy «Yeni tövsiyə» (`agAddOpen`, P:3560-3562, opened by «+ Tövsiyə yaz» P:2237): the overlay (P:3561) has no
  click handler. The same four results: the form stays every time.
- Farm-scope «Yeni bağ» (`farmAddOpen`, P:6819-6821): the overlay (P:6820) has no click handler. The same four results.

## Dialogs

Kinds: M = Modal, D = Drawer, IM = ImportModal. «Today» = the close before OB6 (HEAD `e23dfe59`). Every M row with a
form: the `onOpenChange` guard moved into `busy` (or a noop handler replaced by the real close), `dismissible={false}`
deleted, the footer cancel wrapped in `<DialogClose asChild>` (its `onClick` removed). The comments that said «Escape and
an outside click keep it» are gone with the props they described.

| #      | Dialog (file:line after OB6)                     | Kind | Today                                                                                   | Start values / dirty source                                                                                                                                                                                                                                           | Busy                                      | Footer cancel     | End                                                                                                      |
| ------ | ------------------------------------------------ | ---- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| OB6-1  | StocktakeDialog.tsx:155 (dirty :159)             | M    | `dismissible={false}`; guard `!inFlight.pending`; «İmtina» own `onClick`                | count and reason start `''` → `counted.trim() !== '' \|\| reason.trim() !== ''`                                                                                                                                                                                       | `inFlight.pending`                        | «İmtina» wrapped  | built (M1a-b; BW8h3 G-34 stocktake)                                                                      |
| OB6-2  | TransferDialog.tsx:181 (dirty :185)              | M    | same                                                                                    | RHF `defaultValues` (first other farm, today, empty rest) = start values, no effect `setValue` → `form.formState.isDirty`                                                                                                                                             | `inFlight.pending`                        | «İmtina» wrapped  | built (M2a-b; BW8h3 G-34 transfer)                                                                       |
| OB6-3  | BulkPriceDialog.tsx:128 (dirty :132)             | M    | same                                                                                    | prices start `{}`, late reason `null` → any trimmed price or late reason text                                                                                                                                                                                         | `inFlight.pending`                        | «Bağla» wrapped   | built (M3; BW8h3 G-34 bulk price)                                                                        |
| OB6-4  | FieldOrphanDialog.tsx:119 (dirty :58)            | M    | noop `onOpenChange` (no legacy prop); «İmtina» own `onClick`                            | qty prefilled to the full amount, mode `null` → `useChanged(qty.trim(), mode)`; untouched closes (Q722 a)                                                                                                                                                             | `inFlight.pending`                        | «İmtina» wrapped  | built (M4a-b; land B-24 / B-35, orphans G-6; live L5)                                                    |
| OB6-5  | PurchaseDrawer.tsx:299                           | D    | guard `!isBusy`; «Ləğv et» own `onClick={close}`                                        | every way out keeps material, Tip, Ödəniş and the two persons (Q721 a); quantity, price, supplier, due date, beh and date are lost, so (gate G-3, Q729 b) `dirty` = an RHF `dirtyFields` entry outside `KEPT` (typed back to its start = clean)                       | `isBusy` = save or quick supplier         | «Ləğv et» wrapped | built (M10a-b; gate r1 fix: M10a, live `r1fix-live` L4)                                                  |
| OB6-6  | StockImportDialog.tsx:149                        | IM   | ImportModal owns its close since OB3 (`dirty` / `busy` inside, ImportModal.tsx:200-201) | ImportModal                                                                                                                                                                                                                                                           | ImportModal                               | ImportModal       | n-a: no caller change (OB3 T14, the same wrapper as OB4-18)                                              |
| OB6-7  | TaraBalance.tsx:111 (place detail)               | M    | noop + `dismissible={false}`; read-only                                                 | no input → no `dirty`                                                                                                                                                                                                                                                 | none                                      | «Bağla» as is     | built (M9a; TaraBalance I-10 Escape)                                                                     |
| OB6-8  | TaraBalance.tsx:451 (type «harada»)              | M    | same                                                                                    | no input                                                                                                                                                                                                                                                              | none                                      | «Bağla» as is     | built (M9a outside click)                                                                                |
| OB6-9  | TaraJournal.tsx:182 (receipt detail)             | M    | same                                                                                    | no input                                                                                                                                                                                                                                                              | none                                      | «Bağla» as is     | built (M9b; Journal I-14 Escape; live L7)                                                                |
| OB6-10 | TaraCountForm.tsx:168 (dirty :57)                | M    | noop + `dismissible={false}`                                                            | the opener's place and type, empty total and reason → `useChanged(location, typeId, total.trim(), reason.trim())`; the answer swaps the type only when the place's list lacks it (after a place change, so already dirty; the opener passes a type of the home place) | `inFlight.pending`                        | «İmtina» wrapped  | built (M6)                                                                                               |
| OB6-11 | TaraReceiptForm.tsx:372 (dirty :130)             | M    | same                                                                                    | the opener's prefill, today and the money defaults → `useChanged` of every form value (text trimmed); the derived type swap (another farm's place) follows a user place pick                                                                                          | `inFlight.pending`                        | «İmtina» wrapped  | built (M7; ReceiptForm I-4 prefilled Escape closes)                                                      |
| OB6-12 | TaraTypeForm.tsx:230 (dirty :85)                 | M    | same                                                                                    | a new type's defaults (unit `null` = PIECE, life 5) or the edited row → `useChanged(name, picked, newUnit, price, note, life, init)` trimmed                                                                                                                          | `inFlight.pending` (unit write inside it) | «İmtina» wrapped  | built (M5a-b; TypeForm I-1, BW8h4 H4-7)                                                                  |
| OB6-13 | TaraView.tsx:271 DeleteType (dirty :275)         | M    | same                                                                                    | reason, reset to `''` on open → `dirty={reason.trim() !== ''}`                                                                                                                                                                                                        | `inFlight.pending`                        | «İmtina» wrapped  | built (M8a-b; TaraCount I-14)                                                                            |
| OB6-14 | agronomy/DoneDialog.tsx:46 (dirty :51)           | M    | `dismissible={false}`; no busy guard; «İmtina» own `onClick`                            | note start `''` → `dirty={note.trim() !== ''}`                                                                                                                                                                                                                        | `pending` (new: was none)                 | «İmtina» wrapped  | built (A2a-b; ag5 T7)                                                                                    |
| OB6-15 | agronomy/RecommendationForm.tsx:313 (dirty :176) | M    | same                                                                                    | the defaults or the repeat's values → `useChanged(farm, kvartal, sorts, rows [name, dose, unit], method, due, priority, note)`; the repeat's target settles when the list is read, so target / «Başqa» are compared with `targetStart` set at that moment (Q722 a)    | `pending` (new: was none)                 | «İmtina» wrapped  | built (A1a-b; ag4 T1 / T4; ag6 repeat «İmtina» untouched closes; live; sort list Escape C12 gate r1 fix) |
| OB6-16 | farm-scope/FarmCreateDialog.tsx:67 (dirty :71)   | M    | guard `!inFlight.pending`; no legacy prop; «İmtina» own `onClick`                       | name and region start `''` → trimmed text                                                                                                                                                                                                                             | `inFlight.pending`                        | «İmtina» wrapped  | built (F1a-b; Au3 N-8; live)                                                                             |

`grep dismissible` in the three folders = 0 after OB6.

## Behaviour table (tests in `src/test/ob6MaterialsClose.test.tsx`, `src/test/ob6AgronomyFarmClose.test.tsx`)

| #    | Input / action                                                                   | Expected                                                                                      | Source             | Test                                                    |
| ---- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------- |
| C1   | Form clean, Escape                                                               | closes at once, no ask                                                                        | Q717 a             | every `closeRule` (M1a-M8a, A1a, A2a, F1a)              |
| C2   | Typed, Escape                                                                    | ask opens, form stays                                                                         | Q717 a             | same                                                    |
| C3   | Ask, «Formaya qayıt»                                                             | only the ask closes, the typed value stays                                                    | Q717 a             | same                                                    |
| C4   | Typed, footer «İmtina» / «Bağla»                                                 | ask opens                                                                                     | Q720 a             | same                                                    |
| C5   | Ask, «Bəli, bağla»                                                               | the form closes                                                                               | Q717 a             | same                                                    |
| C6   | Prefilled untouched, Escape                                                      | closes at once                                                                                | Q722 a             | M4a (orphan qty), ReceiptForm I-4, ag6 repeat; live L5  |
| C7   | A request running, Escape and outside click                                      | nothing closes, no ask                                                                        | Q717 a             | M1b, M2b, M4b, M5b, M8b, M10b, A1b, A2b, F1b            |
| C8   | Clean, outside click                                                             | closes at once                                                                                | Q717 a             | M1b, A1b; live                                          |
| C9   | Typed, outside click                                                             | ask opens                                                                                     | Q717 a             | live L4                                                 |
| C10  | Read-only detail, Escape and outside click                                       | closes                                                                                        | Q717 a             | M9a, M9b; live L7                                       |
| C11  | Purchase drawer, only a kept field (Tip) changed, Escape                         | closes without the ask; reopen keeps the Tip                                                  | Q721 a, Q729 b     | M10a; live `r1fix-live` L4                              |
| C11b | Purchase drawer quantity typed, Escape / outside click (390: ×) / «Ləğv et»      | the ask opens; «Formaya qayıt» keeps 50; «Bəli, bağla» closes; reopen: Tip kept, Miqdar empty | Q729 b (gate G-3)  | M10a; live `r1fix-live` L4 1280 / 390                   |
| C11c | Purchase drawer quantity typed and cleared, Escape                               | closes without the ask                                                                        | Q729 b             | M10a; live L4                                           |
| C12  | Sort list of «Yeni tövsiyə» open, Escape (form changed)                          | only the list closes: no ask, the pick stays, the form stays; the next Escape asks            | OQ-32 a (gate G-1) | ag4 T4; live `r1fix-live` L1 1280 / 390                 |
| C13  | The ask at 390                                                                   | card inside the screen, both buttons visible                                                  | OB3-22             | live L2 (390)                                           |
| C14  | A request running: Escape, outside press, ×, footer cancel, each checked at once | nothing closes, no ask after each attempt                                                     | Q717 a (gate G-4)  | the busy rows of C7 through `src/test/closeAttempts.ts` |

C12 note (gate r1 fix, G-1): the OB6 build read Escape in the list as Escape on the form; the gate weighed OQ-32 a («an
open list takes the first Escape», `docs/OWNER_QUESTIONS_2026-11-03.md:85-87`). The list box now carries
`openListProps` (`src/shared/ui/openList.ts`): `data-open-list` while open, which the Modal / Drawer Escape guard skips
like an open combobox, and its own Escape closes the list. ag4 T4 pins it again (it pinned «ask» after `e36efaac`).

Old tests changed with the rule (research §5 rows in this scope, plus the ones the old-test run found):

- `contractBW8h3.test.tsx` G-34 (stocktake, transfer, bulk price): was «Escape and an outside click keep»; now the
  untouched dialogs close on Escape.
- `materialsFieldOrphans.test.tsx` G-6..G-8, `landFieldMaterials.test.tsx` B-24 and B-35 (B-35 found by the old-test
  run): a changed qty / choice asks on Escape and «İmtina».
- `materialsTaraJournal.test.tsx` I-14, `materialsTaraBalance.test.tsx` I-10 (not checked in research §5): the
  read-only details close on Escape.
- `materialsTaraReceiptForm.test.tsx` I-4: the untouched form closes on Escape.
- `materialsTaraTypeForm.test.tsx` I-1, `contractBW8h4.test.tsx` H4-7 (found by the run): a typed form asks.
- `materialsTaraCount.test.tsx` I-14 (the delete reason; not checked in research §5): a typed reason asks.
- `ag4AgronomyForm.test.tsx` T1 (a changed form asks) and T4 (C12, found by the run); `ag5AgronomySaveDone.test.tsx`
  T7 (the clean done modal closes on Escape).
- `shellFarmCreateAu3.test.tsx` N-8 (found by the run): a typed form asks on «İmtina».
- `cf1ConfirmFrame.test.tsx`: no pin in this scope (it reads the registry, irrigation, Ziyan, lot and shipment sources);
  green unchanged.

## Result

- Tests: red 28 failed / 184 passed (`scripts/parity/ob/out/ob6-red.txt`: the two new files and the ten pin files of
  research §5 before the code). After the code the old-test run found four more pins (ag4 T4, land B-35, BW8h4 H4-7,
  Au3 N-8), updated as listed above; M2b (transfer busy) was added after the red run and passes. A1c (the repeat
  untouched) was seen red with the `targetStart` line removed (`ob6-red-repeat.txt`), then green with it.
- Green: `ob6-green.txt`, 51 files (the two new files, every `materials*` and `ag*` test, `ob3CloseRule`,
  `cf1ConfirmFrame` and every test file that names a dialog title or component of this scope): 868 passed, 1 failed:
  `ag6AgronomyWorkEval` T1b (the field-work drawer save, not a dialog of this scope; the run overlapped a second vitest
  process). Rerun of the four agronomy files after: 50 / 50 (`ob6-green-agronomy.txt`); the two files fixed after the
  first green run (BW8h4, Au3): 43 / 43 (`ob6-green-fix.txt`).
- Typecheck and lint clean. Bundle: app 807.2 KB gzip against 807.1; raised to 807.3 in its own commit `5b444bda`.
- Live, mock app (`scripts/parity/ob/ob6-live.mjs`, `out/ob6-live-<width>.txt`, `out/ob6-ask-<form>-<width>.png`):
  - 1280: tara type, recommendation and farm forms each: clean Escape and outside click close; typed Escape, outside
    click and the footer cancel ask; «Formaya qayıt» keeps the text; «Bəli, bağla» closes; ask 400×110 at x=440.
    Orphan return prefilled untouched: Escape closes (L5). Purchase typed: Escape closes without the ask, the reopen
    keeps Tip = EXPENSE (L6). Receipt detail: an outside click closes (L7).
  - 390: the same rows for the three forms; ask 350×129 at x=20, inside the screen, both buttons visible.
- Gate round 1 fixes (2026-12-07, `docs/inventory/gates/ob-group.md` G-1, G-3, G-4): C11 .. C12 and C14 above. Red
  `scripts/parity/ob/out/r1fix-red.txt` (ag4 T4, M10a fail before the code), green `r1fix-green-own.txt`; the busy
  helper seen red with RecommendationForm `busy={false}` (`r1fix-red-busy.txt`: A1b, the ask right after Escape), then
  restored; the four helper files 56 / 56 (`r1fix-green-busy.txt`).
- Not verified: `npm run e2e` (run once before the group gate, per the group run order); the tara receipt's other
  openers («Qaytar» from the place detail, the inter-farm return) were not each opened untouched with Escape (same
  dirty source as M7); the agronomy repeat is covered by `ag6AgronomyWorkEval` («İmtina» on the untouched repeat closes
  with no ask), not by a live run.
