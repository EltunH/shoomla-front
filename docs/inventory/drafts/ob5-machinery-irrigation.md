# Inventory: machinery and irrigation dialogs on the one close rule (group OB, slice OB5)

Status: draft (built 2026-12-07, group OB; group gate pending)
Scope: `src/features/machinery/components/*`, `src/features/irrigation/components/*` (re-grep
`<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b`, 2026-12-07: 16 files, 17 usages; no Drawer, no
CatalogFormModal, no ImportModal). Owner: Q717 a (`docs/questions/oa.md:46-65`), Q720 a / Q721 a / Q722 a
(`oa.md:92-121`). Research: `docs/inventory/drafts/ob-close-rule-research.md` §2 rows :126-146, §5. Shared API:
`ob3-close-shared.md`; useState dirty source `useChanged` (`src/shared/lib/useChanged.ts`, OB4).

## Prototype (one representative form per module)

The rule is the owner's (Q717 a), not a prototype element; the app follows Q717 a either way. Live
(`scripts/parity/ob/ob5-proto.mjs`, owner data, 1280, `out/ob5-proto.txt`):

- Machinery «Yeni çən / depo» (`fuTankOpen`, P:3781-3797): the overlay `div` (P:3782) has no click handler. Typed +
  Escape → form stays, text kept; typed + outside click → stays; empty + Escape → stays; empty + outside click → stays.
- Irrigation «Suvarma yaz» (`irLogOpen`, P:2430-2444): the overlay `div` (P:2430) has no click handler. The same four
  results: the form stays every time.
- The only Escape handler in the prototype is the capacity inline edit (P:10970).

## Dialogs

Kinds: M = Modal, CD = ConfirmDialog (busy = its own in-flight, «Ləğv et» / «Bağla» in `DialogClose` since OB3).
«Today» = the close before OB5 (HEAD `adbb2121`). Every M row: the `onOpenChange` guard `!inFlight.pending` / `!isBusy`
moved into `busy`, `dismissible={false}` deleted, the footer cancel wrapped in `<DialogClose asChild>` (its `onClick`
removed). The docstrings that said «Escape and an outside click keep it» now name Q717 a.

| #      | Dialog (file:line after OB5)                                   | Kind | Today                                                         | Start values / dirty source                                                                                                                                                                                  | Busy                                                  | Footer cancel    | End                                                                                                 |
| ------ | -------------------------------------------------------------- | ---- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------- |
| OB5-1  | FuelTankDialog.tsx:117 (dirty :58)                             | M    | `dismissible={false}`; «İmtina» own `onClick`                 | name (or the create's `defaultName`), capacity, minimum → `useChanged(name.trim(), capacity.trim(), min.trim())`                                                                                             | `inFlight.pending`                                    | «İmtina» wrapped | built (M1a-c; live tank L1-L4)                                                                      |
| OB5-2  | FuelTankDeleteDialog.tsx:51 (dirty :54)                        | M    | same                                                          | start `''` → `dirty={trimmed !== ''}`                                                                                                                                                                        | `inFlight.pending`                                    | «İmtina» wrapped | built (M2a-b)                                                                                       |
| OB5-3  | FuelPurchaseDialog.tsx:194 (dirty :198)                        | M    | same; guard `!isBusy`                                         | RHF; «Ödəyən» is put in by an effect once the cash list is read (`setValue`, not a user change) → `dirty={Object.keys(formState.dirtyFields).length > 0}` (see note 1); the new staff pick now `shouldDirty` | `isBusy` = save or quick supplier                     | «İmtina» wrapped | built (M3a-b)                                                                                       |
| OB5-4  | FuelIssueDialog.tsx:223 (dirty :227)                           | M    | same; guard `!isBusy`                                         | RHF; the first machine is put in by an effect (same as OB5-3) → `dirtyFields` count; the target radio now `setValue(..., { shouldDirty: true })` (it was not marked)                                         | `isBusy` = save or quick party                        | «İmtina» wrapped | built (M4a-c; M4b target was red)                                                                   |
| OB5-5  | FuelCountDialog.tsx:109 (dirty :112)                           | M    | same                                                          | RHF `defaultValues` (first tank, today, empty fact / reason) = start values → `form.formState.isDirty`                                                                                                       | `inFlight.pending`                                    | «İmtina» wrapped | built (M5a-b)                                                                                       |
| OB5-6  | FuelReturnDialog.tsx:90 (dirty :93)                            | M    | same                                                          | RHF `defaultValues` (first tank, today, litres = the whole debt) → `isDirty`; the prefilled litres are clean (Q722 a)                                                                                        | `inFlight.pending`                                    | «İmtina» wrapped | built (M6a-b; live L5)                                                                              |
| OB5-7  | FuelMoveDetail.tsx:29                                          | M    | `dismissible={false}` + own window Escape listener; read-only | no input → no `dirty`; the window listener removed (Radix closes on Escape now, the listener would call `onClose` twice)                                                                                     | none                                                  | «Bağla» as is    | built (M7; tx6 T6; live L6)                                                                         |
| OB5-8  | MachineFormDialog.tsx:407 (dirty :151)                         | M    | `dismissible={false}`                                         | add empty / edit prefilled (`draftOf`) → `useChanged(...Object.values(draft).map(trim))`; the raw `typeId`, not the shown first type (it arrives with the type list)                                         | `inFlight.pending \|\| typeFlight.pending` (new type) | «İmtina» wrapped | built (M8a-c; M8b edit untouched closes)                                                            |
| OB5-9  | MachineServiceDialog.tsx:133 (dirty :51)                       | M    | same                                                          | today, counter, empty note, next target → `useChanged(date, atH.trim(), note.trim(), nextH.trim())`                                                                                                          | `inFlight.pending`                                    | «İmtina» wrapped | built (M9a-b)                                                                                       |
| OB5-10 | MachineDeleteDialog.tsx:54 (dirty :57)                         | M    | same                                                          | start `''` → `dirty={trimmed !== ''}`                                                                                                                                                                        | `inFlight.pending`                                    | «İmtina» wrapped | built (M10a-b)                                                                                      |
| OB5-11 | LogDialog.tsx:118 (dirty :48)                                  | M    | `dismissible={false}`                                         | kvartal (or the schedule's), today, hours (or the schedule's), no lake, me, empty note → `useChanged(parcelId, day, hours.trim(), lakeId, personId, note.trim())`                                            | `inFlight.pending`                                    | «Bağla» wrapped  | built (I1a-c; live log L1-L4)                                                                       |
| OB5-12 | LakeDialog.tsx:271 (dirty :142)                                | M    | same                                                          | `draftOf(lake, served)` → `useChanged` of the trimmed texts, status, mode, the numbers and the sources / kvartals sorted (a chip toggled off and on is no change)                                            | `inFlight.pending`                                    | «İmtina» wrapped | built (I2a-c; I2b edit untouched closes)                                                            |
| OB5-13 | LakeRemoveDialog.tsx:92 (dirty :95)                            | CD   | `dismissible={usage === null}` (archive kept, delete closed)  | the archive reason, start `''` → `dirty={trimmed !== ''}` (the plain delete has no input: clean)                                                                                                             | CD                                                    | CD               | built (I3; Ir3 D-18 plain delete Escape)                                                            |
| OB5-14 | CancelLogDialog.tsx:56 (dirty :59)                             | CD   | `dismissible={false}`                                         | reason, start `''` → `dirty={trimmed !== ''}`                                                                                                                                                                | CD                                                    | CD               | built (I4a-b)                                                                                       |
| OB5-15 | PlanDialogs.tsx:53 EndPlanDialog (dirty :56)                   | CD   | `dismissible={false}`                                         | reason, start `''` → `dirty={trimmed !== ''}`                                                                                                                                                                | CD                                                    | CD               | built (I5)                                                                                          |
| OB5-16 | PlanDialogs.tsx:121 DeletePlanDialog, LakesTab.tsx:181 restore | CD   | plain confirm, no legacy prop, no input                       | no input                                                                                                                                                                                                     | CD                                                    | CD               | n-a: already closes (Ir2 C-17 Escape), check only; `grep dismissible` in both folders = 0 after OB5 |

Note 1 (OB5-3, OB5-4): `isDirty` compares every value with `defaultValues`, so a value put in by an effect with
`setValue` makes the form dirty at the user's next change and keeps it dirty when the user types back. `resetField(...,
{ defaultValue })` was tried first: on a second open the query answers from cache, the effect runs before the field is
registered and `resetField` does nothing (seen in a debug run of M4a). `dirtyFields` holds only the fields the user
changed (a field typed back leaves it), which is Q722 a exactly. Not a shared helper: two callers.

## Behaviour table (tests in `src/test/ob5MachineryClose.test.tsx`, `src/test/ob5IrrigationClose.test.tsx`)

| #   | Input / action                                                                              | Expected                                       | Source              | Test                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Form clean, Escape                                                                          | closes at once, no ask                         | Q717 a              | every `closeRule` (M1a-M10a, I1a-I5)                                                                                                                                    |
| C2  | Typed, Escape                                                                               | ask opens, form stays                          | Q717 a              | same                                                                                                                                                                    |
| C3  | Ask, «Formaya qayıt»                                                                        | only the ask closes, the typed value stays     | Q717 a              | same                                                                                                                                                                    |
| C4  | Typed, footer «İmtina» / «Bağla»                                                            | ask opens                                      | Q720 a              | same                                                                                                                                                                    |
| C5  | Ask, «Bəli, bağla»                                                                          | the form closes                                | Q717 a              | same                                                                                                                                                                    |
| C6  | Prefilled untouched (by default or by an effect), Escape                                    | closes at once                                 | Q722 a              | M3a, M4a (effect), M6a, M8b, M9a, I2b (prefilled); live L5                                                                                                              |
| C7  | A request running, Escape, outside click, ×, footer cancel (each checked at once, gate G-4) | nothing closes, no ask after each attempt      | Q717 a              | M1c, M2b, M3b, M4c, M5b, M6b, M8c, M9b, M10b, I1c, I2c, I4b (through `src/test/closeAttempts.ts`, gate r1 fix; seen red with a guard removed: `out/r1fix-red-busy.txt`) |
| C8  | Clean, outside click                                                                        | closes at once                                 | Q717 a              | M1b, I1b; live L1                                                                                                                                                       |
| C9  | Typed, outside click                                                                        | ask opens                                      | Q717 a              | live L4                                                                                                                                                                 |
| C10 | Read-only detail, Escape and outside click                                                  | closes                                         | Q717 a              | M7; live L6                                                                                                                                                             |
| C11 | Another target radio (fuel issue), Escape                                                   | ask opens                                      | Q717 a              | M4b                                                                                                                                                                     |
| C12 | Archive dialog over the lake dialog: clean Escape / «Bəli, bağla»                           | only the archive closes, the lake dialog stays | Q717 a; R §1 nested | I3                                                                                                                                                                      |
| C13 | The ask at 390                                                                              | card inside the screen, both buttons visible   | OB3-22              | live L2 (390)                                                                                                                                                           |

Old tests changed with the rule (research §5 rows in this scope, plus the ones the old-test run found):

- `tx4MachineryForm.test.tsx` T3 (B4-3, B4-4): was «Escape and an outside click keep it»; now a typed form asks on Escape
  and «İmtina», «Bəli, bağla» closes.
- `tx5MachineryServiceDelete.test.tsx` T3 (B5-8): the clean service modal closes on Escape; T6 (B5-13): a typed reason
  asks, «Formaya qayıt» keeps it.
- `tx7FuelTankPurchase.test.tsx` T3 (B7-6): the clean tank and purchase forms close on Escape; T5 (B7-10, the tank
  delete reason): asks, «Formaya qayıt» keeps (not in research §5; found by reading the file).
- `tx8FuelIssueCountReturn.test.tsx` T10 (B8-19): the three clean forms close on Escape and «İmtina».
- `irrigationIr1.test.tsx` B-25 (clean log closes on Escape), B-28 (typed cancel reason asks; not in §5),
  `irrigationIr2.test.tsx` C-14 (typed end reason asks), `irrigationIr3.test.tsx` D-17 (clean lake closes on Escape).
- `cf1ConfirmFrame.test.tsx` CF1-B1 / B2 / B9: the source pins of the plan end, log cancel and lake archive are now
  `dirty={trimmed !== ''}` and no `dismissible`; Ziyan / lot / shipment pins stay (OB8). Found by the old-test run.
- Unchanged and green: `tx6FuelLayout` T6 (detail closes on Escape and «Bağla»), `irrigationIr3` D-18 (plain delete
  closes on Escape), `irrigationIr2` C-17 (plan delete closes on Escape).

## Result

- Tests: red 30 failed / 160 passed (`scripts/parity/ob/out/ob5-red.txt`: the two new files and the eight updated pin
  files); green 205 / 205 (`ob5-green.txt`: the same plus `cf1ConfirmFrame`).
- Old test files that open a dialog of this scope (23 files: every `tx*`, `irrigation*` file and the grep hits of the
  component names and titles in `src/test/`): `ob5-green-old.txt` 366 passed, 1 failed (CF1-B1 / B2 / B9, the pin listed
  above); after its update `cf1ConfirmFrame` passes in `ob5-green.txt`.
- Typecheck and lint clean. Bundle: app 807.0 KB gzip against 806.9; raised to 807.1 in its own commit `1228bfd0`.
- Live, mock app (`scripts/parity/ob/ob5-live.mjs`, `out/ob5-live-<width>.txt`, `out/ob5-ask-<form>-<width>.png`):
  - 1280: tank form and log form each: clean Escape and outside click close; typed Escape, outside click and the footer
    cancel ask; «Formaya qayıt» keeps the text; «Bəli, bağla» closes; ask 400×110 at x=440. Return prefilled untouched:
    Escape closes (L5). Move detail: an outside click closes (L6).
  - 390: the same rows for both forms; ask 350×129 at x=20, inside the screen, both buttons visible.
- Not verified: `npm run e2e` (run once before the group gate, per the group run order); the fuel issue's object /
  outside targets and the machine form's class switch were not each opened live (they use the same dirty sources).
- Pre-existing, not changed (out of the recipe): the `DeletePlanDialog` docstring (PlanDialogs.tsx:84-87) still says
  «Escape and an outside click keep it open», but the dialog closes (Ir2 C-17).
