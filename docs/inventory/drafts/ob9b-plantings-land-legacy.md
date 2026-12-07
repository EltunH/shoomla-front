# Inventory: plantings and land dialogs on the one close rule, and the legacy props removed (group OB, slice OB9b)

Status: draft (built 2026-12-07, group OB; group gate pending)
Scope: `src/features/plantings/components/` CloseSeasonDialog, DeletePlantingDialog, LossDialog, LossVoidDialog,
PlantingDrawer, ReopenSeasonDialog, ReplantDialog, SeasonSortDialog; `src/features/land/components/` ArchivedParcels
(restore confirm), DeleteParcelDialog, ParcelWizard (+ `wizard/StepPlace.tsx` position pick), `wizard/ImpactDialog.tsx`;
then the legacy props `dismissible` (Modal, ConfirmDialog, CatalogFormModal) and `closeOnEscape` (Drawer) removed with
their shell branches, tests and source pins (the brief's OB9 row, second half). Re-grep
`<(Modal|Drawer|ConfirmDialog|CatalogFormModal|ImportModal)\b` in `src/features/{plantings,land}` 2026-12-07: 12 usages
in these 12 files, none the research missed. Owner: Q717 a (`docs/questions/oa.md:46-65`), Q720 a / Q721 a / Q722 a
(`oa.md:92-121`). Research: `docs/inventory/drafts/ob-close-rule-research.md` §2 rows :133-136, :160-167, §5
(`land.test.tsx:365`, `plantingDrawerGate.test.tsx:108`, `cf1ConfirmFrame.test.tsx:68-84`). Shared API: `ob3-close-shared.md`;
useState dirty source `useChanged` (`src/shared/lib/useChanged.ts`). No new owner question: every dialog fits Q717 / Q720
.. Q722 (PlantingDrawer's edit: see row OB9b-5).

## Prototype (one form per module)

The rule is the owner's (Q717 a), not a prototype element; the app follows Q717 a either way. Live
(`scripts/parity/ob/ob9b-proto.mjs`, owner data, 1280, `out/ob9b-proto.txt`):

- Plantings: «Ağac itkisi / köçürmə» (`lossOpen`, P:6557-6600; opened by «İtki / köçür» of a planting row P:1143,
  `askLoss` P:8991; overlay P:6559 has no click handler, the card P:6560 `stop`s; only `lossCancel` P:13628 closes): a
  count typed + Escape → stays, value kept; + outside click → stays; unchanged + Escape / outside click → stays.
- Land: «Yeni kvartal» drawer («Kvartal əlavə et» P:281 / P:8672, `openCreate` P:16622 → `kvOpen` P:10603; drawer
  overlay P:4976-4978 without a click handler; × `closeDrawer` P:4984): changed + Escape → stays, value kept; + outside
  click → stays; unchanged + Escape / outside click → stays. No Escape handler for either (the only document keydown is
  `_numGuard` P:8393-8394; grep, not proven exhaustive).

## Dialogs

Kinds: M = Modal, D = Drawer, CD = ConfirmDialog. «Today» = the close before OB9b (HEAD `666b74ec`). A row with a request
moved its `onOpenChange` busy guard into `busy` and wrapped its footer close in `<DialogClose asChild>` (its `onClick`
removed, its `disabled` kept).

| #       | Dialog (file:line after OB9b)            | Kind | Today                                                                          | Start values / dirty source                                                                                                                                                                                                                                                            | Busy                                      | Footer close                                     | End                                        |
| ------- | ---------------------------------------- | ---- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------ | ------------------------------------------ |
| OB9b-1  | CloseSeasonDialog.tsx:251                | M    | guard `!inFlight.pending`; «Ləğv et» own `onClick`                             | RHF `{endOn: today, reason: ''}` → `form.formState.isDirty`; the date prefilled with today is a start value (Q722 a)                                                                                                                                                                   | `inFlight.pending`                        | «Ləğv et» wrapped                                | built (S1, S2)                             |
| OB9b-2  | DeletePlantingDialog.tsx:94              | M    | guard `!inFlight.pending`; «Ləğv et» own `onClick`; no input                   | read-only                                                                                                                                                                                                                                                                              | `inFlight.pending`                        | «Ləğv et» wrapped                                | built (D1)                                 |
| OB9b-3  | LossDialog.tsx:285 (dirty :112)          | M    | guard `!inFlight.pending`; «Ləğv et» own `onClick`                             | `useChanged` over mode, count, date (today), rows, target, target rows, the reason pick (the catalogue's first reason = start) and the typed custom reason (trimmed). Not `isDirty`: the segment buttons and the reason picker `setValue` without marking                              | `inFlight.pending`                        | «Ləğv et» wrapped                                | built (L1, L2, L3; live 1280 / 390)        |
| OB9b-4  | LossVoidDialog.tsx:68                    | M    | guard `!inFlight.pending` (comment «Not dismissible»); «Ləğv et» own `onClick` | reason `''` → `reason.trim() !== ''`                                                                                                                                                                                                                                                   | `inFlight.pending`                        | «İmtina» wrapped                                 | built (R3)                                 |
| OB9b-5  | PlantingDrawer.tsx:751                   | D    | guard `!inFlight.pending`; «Ləğv et» own `onClick`                             | create: no `dirty`, the draft is kept on every way out (Q721 a, OQ-30 a). Edit: nothing is kept (`keepDraft` skips an edit, :453), so Q717 a applies: `isEdit && form.formState.isDirty` (RHF `values` = the planting)                                                                 | `inFlight.pending`                        | «Ləğv et» wrapped                                | built (P1, P2; plantingDrawerGate I-5/I-6) |
| OB9b-6  | ReopenSeasonDialog.tsx:64                | M    | guard `!inFlight.pending`; «Ləğv et» own `onClick`                             | RHF `{reason: ''}` → `form.formState.isDirty`                                                                                                                                                                                                                                          | `inFlight.pending`                        | «Ləğv et» wrapped                                | built (S3)                                 |
| OB9b-7  | ReplantDialog.tsx:154 (dirty :63)        | M    | guard `!inFlight.pending`; «Ləğv et» own `onClick`                             | count `null` = the maximum shown (prefilled, Q722 a), date today → `useChanged(qty, plantDate)`                                                                                                                                                                                        | `inFlight.pending` (save, mark)           | «Ləğv et» wrapped                                | built (R1, R2)                             |
| OB9b-8  | SeasonSortDialog.tsx:133                 | M    | guard `!inFlight.pending`; «Bağla» own `onClick`                               | no `dirty`: each window date is saved as typed (`change`, :82), nothing is left unsaved                                                                                                                                                                                                | `inFlight.pending` (done / undo)          | «Bağla» wrapped; the maya link kept (navigation) | built (S4)                                 |
| OB9b-9  | ArchivedParcels.tsx:40 (restore confirm) | CD   | closes; no input                                                               | -                                                                                                                                                                                                                                                                                      | CD (`isPending`)                          | CD cancel                                        | n-a: check only, no legacy prop, closes    |
| OB9b-10 | DeleteParcelDialog.tsx:106               | M    | guard `!inFlight.pending`; «İmtina» own `onClick`                              | archive form: reason `''` → `isArchive && reason.trim() !== ''`; the hard delete has no input                                                                                                                                                                                          | `inFlight.pending`                        | «İmtina» wrapped                                 | built (A1, A2)                             |
| OB9b-11 | ParcelWizard.tsx:237 (dirty :213, :240)  | D    | `closeOnEscape={false}` (OQ-18 b); `close` with the `saveOnce` guard (:216)    | RHF `isDirty` (the registry defaults and the first fruit fill untouched fields without marking: start values, Q722 a) or the step 4 material changed (`useChanged(trellis)`); the position pick now `shouldDirty` (StepPlace.tsx:214, W2 red without it). A step change alone is clean | `saveOnce.pending` (was `close`, removed) | «İmtina» wrapped                                 | built (W1, W2, W3; live 1280 / 390)        |
| OB9b-12 | wizard/ImpactDialog.tsx:77               | M    | guard `!isSaving`; «Geri qayıt» own `onClick`; no input                        | read-only                                                                                                                                                                                                                                                                              | `isSaving` (= `saveOnce.pending`)         | «Geri qayıt» wrapped                             | built (W3)                                 |

## Legacy props removed

| #       | Where                                                                                                                             | Change                                                                                                                                                            | End        |
| ------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| OB9b-X1 | `src/shared/ui/Modal.tsx`                                                                                                         | prop `dismissible` and its two branches (`onInteractOutside`, `onEscapeKeyDown`) removed; the open search list's Escape rule (OQ-32 a) and `keepOpenOnToast` stay | built (X1) |
| OB9b-X2 | `src/shared/ui/Drawer.tsx`                                                                                                        | prop `closeOnEscape` and its branch removed; the open search list rule stays                                                                                      | built (X1) |
| OB9b-X3 | `src/shared/ui/ConfirmDialog.tsx`, `src/features/registry/components/CatalogFormModal.tsx`                                        | prop `dismissible` (pass-through) removed                                                                                                                         | built (X1) |
| OB9b-X4 | `src/test/cf1ConfirmFrame.test.tsx` CF1-B1 / B2 Escape test, `src/test/ob3CloseRule.test.tsx` OB3-17 / 18 (T11), its `Shell` type | the legacy rows removed (the props are gone; `ob9bLegacyProps` X1 pins that no `dismissible` / `closeOnEscape` is left in `src/` outside the tests)               | built      |

Callers left before the removal (grep 2026-12-07, outside `src/test/`): only ParcelWizard (`closeOnEscape={false}`,
OB9b-11) and the LossVoidDialog comment; every other caller was migrated in OB4 .. OB9a. After the removal: `npm run
typecheck` clean (no caller passes either prop), X1 green, CF1-B1 / B2 keeps its plain-confirm half; the OB3 rows
OB3-17 / OB3-18 (`ob3-close-shared.md:43-44`) are retired with T11. The `not.toContain('dismissible')` pins of
CF1-B1 / B2 / B9 stay (still true).

## Behaviour table (tests in `src/test/ob9bPlantingsClose.test.tsx`, `ob9bLandClose.test.tsx`, `ob9bLegacyProps.test.ts`)

| #   | Input / action                                                          | Expected                                     | Source | Test                                          |
| --- | ----------------------------------------------------------------------- | -------------------------------------------- | ------ | --------------------------------------------- |
| C1  | Form clean, Escape                                                      | closes at once, no ask                       | Q717 a | L1, S1, S3, R1, R3, P2, W1, A1; live L1       |
| C2  | Typed, Escape                                                           | ask opens, form stays                        | Q717 a | L1, S1, S3, R1, R3, P2, W1, A1; live L2       |
| C3  | Ask, «Formaya qayıt»                                                    | only the ask closes, the value stays         | Q717 a | same; live L3                                 |
| C4  | Changed, footer «Ləğv et» / «İmtina»                                    | ask opens                                    | Q720 a | L1, S1, S3, R1, R3, P2, W1, A1                |
| C5  | Ask, «Bəli, bağla»                                                      | the form closes                              | Q717 a | same; live                                    |
| C6  | Prefilled untouched, Escape (close date today; replant count max)       | closes at once                               | Q722 a | S1, R1                                        |
| C7  | A request running, Escape, outside press                                | nothing closes, no ask                       | Q717 a | L3, S2, S3, S4, R2, R3, D1, P2, W3, A1, A2    |
| C8  | Clean, outside click                                                    | closes at once                               | Q717 a | live 1280 (390: the wizard covers the screen) |
| C9  | Changed, outside click (390 drawer: ×)                                  | ask opens                                    | Q717 a | live L4                                       |
| C10 | A non-text change: loss segment, position pick                          | ask opens; switched back is clean            | Q717 a | L2, W2                                        |
| C11 | No input (planting delete, sort card, impact card, hard delete), Escape | closes                                       | Q717 a | D1, S4, W3, A2                                |
| C12 | Create planting drawer changed, Escape                                  | closes at once, no ask (draft kept)          | Q721 a | P1; plantingDrawerGate I-5 / I-6              |
| C13 | The ask at 390                                                          | card inside the screen, both buttons visible | OB3-22 | live L2 (390)                                 |
| C14 | `dismissible` / `closeOnEscape` anywhere in `src/` (not tests)          | none                                         | Q717 a | X1                                            |

Old tests changed with the rule:

- `land.test.tsx` «Escape does not close the wizard (owner OQ-18 b)» (research §5): now Escape closes the untouched
  wizard; the changed one asks (W1).
- Found by the run of the old files (`out/ob9b-green.txt`, which ran the whole suite: 342 files, 8 failed, each the
  new rule or X1 before the removal): `landDeleteArchive` B-54 / I-11, `plantingLossVoid` V-4, `plantingReplant` R-6,
  `seasonReopen` I-6 / I-10 and I-9, `registryCatalogRc2Dialogs` step 6 (the tree-loss dialog): a typed form's close
  asks; each test answers «Bəli, bağla». `financeKassaRest` S-4 (the salary modal, slice OB7, pinned «no Escape»,
  P:4050): untouched it closes on Escape now; the test reopens it and closes it by ×.

## Result

- Tests: red 11 failed / 8 passed (`scripts/parity/ob/out/ob9b-red.txt`: the three new files before the code; every
  failure «no ask» or «still open», X1 the six files with a legacy prop). The busy rows passed before the code (the old
  guards); seen red with `busy={false}` in LossDialog, ParcelWizard and DeleteParcelDialog (`ob9b-red-busy.txt`: L3 the
  ask opened, W3 / A2 the dialog closed), then restored.
- Green: the slice files 18 / 18 (`ob9b-green-slice.txt`); the whole suite (`ob9b-green.txt`): 5183 passed, 8 failed
  (the seven old tests above and X1 before the removal); the seven updated files 126 / 126 (`ob9b-green-fix.txt`).
- Typecheck and lint clean. Bundle: app 808.5 KB gzip against 808.6, no raise.
- Full vitest once after the legacy removal (`npx vitest run`, `out/ob9b-full-vitest.txt`): 350 files, 5265 tests
  passed, 0 failed (540 s).
- Live, mock app (`scripts/parity/ob/ob9b-live.mjs`, `out/ob9b-live-<width>.txt`, `out/ob9b-ask-<form>-<width>.png`):
  «Ağac itkisi / köçürmə» and «Yeni kvartal» at 1280 and 390: clean Escape closes; clean outside click closes (1280,
  and the loss card at 390; the wizard at 390 is full width, x=0 w=390, no outside area); changed Escape, outside click
  (390 wizard: ×) and the footer close ask; «Formaya qayıt» keeps the value; «Bəli, bağla» closes; ask 400×110 at x=440
  (1280), 350×129 at x=20 (390), inside the screen, both buttons visible.
- Known limits (not bugs of the rule, stated): ReplantDialog: typing the maximum it already shows counts as a change
  (the start is «no count typed»). LossDialog: a count typed and cleared again is clean. ParcelWizard: the first fruit
  preselected by an effect is not a change, but once any field is marked RHF compares every field with the defaults,
  so a field typed and put back can stay dirty while the fruit differs from the empty default (read from RHF's
  `isDirty` rule, not measured).
- Gate round 1 G-5 (2026-12-07), measured with a throw-away vitest file (`scripts/parity/ob/out/r1fix-g5-measure.txt`,
  each case expecting «closes, no ask»): untouched never asks: replant opened with its maximum, the create wizard on
  step 2, the edit wizard on step 1 and step 2, the edit wizard row count typed back to its value: Escape closes, no
  ask. Change and back asks: replant count cleared and the shown maximum (140) typed again; create wizard row count
  typed «10» and cleared. Left as built (over-asking only, nothing is lost; RHF / `useChanged` compare with the start
  «nothing typed»), per the gate's nit and the fix brief.
- Not verified: `npm run e2e` (once before the group gate, per the group run order); the season, replant, void,
  delete, sort and impact dialogs live (tests only); the restore confirm (check only).
