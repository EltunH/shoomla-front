# SS1 - shared SearchSelect keyboard (Tab leaves the field)

Status: draft (built 2026-12-04, own slice after group TX; gate: TX gate G-3 re-check pending)

Source finding: TX gate G-3 (`docs/inventory/gates/tx-group.md:34`), TX4-5 (`tx4-machinery-form.md:182`), TX7-38
(`tx7-fuel-tank-purchase.md:227`), TX8-21. Component: `src/shared/ui/SearchSelect.tsx` (prototype `mkSel`, P:7767-7781;
map [[Planting Drawer Logic]] §1, [[Field Work Drawer Crew Logic]] `mkSel` row).

## Users (grep `SearchSelect`, 2026-12-04)

Shared: `src/shared/ui/SearchSelect.tsx`, `src/shared/ui/FormSearchSelect.tsx` (react-hook-form wrapper), `src/shared/ui/index.ts`.
Features (23 files): finance `ExpenseDrawer`, `PaymentDialog`, `ExpenseDetailDialog`, `SalaryDialog`, `IncomeDrawer`,
`StorageLotForm`, `CapexDrawer`, `WriteOffRecordDialog`, `MayaExplain`, `CashOperationDrawer`; machinery `FuelIssueDialog`,
`FuelPurchaseDialog`, `MachineFormDialog`; field-work `PlanDrawer`, `CompleteDialog`; materials `TaraReceiptForm`,
`TransferDialog`, `PurchaseDrawer`, `TaraMoneyBlock`; plantings `PlantingDrawer`, `PlantingRanges`; land
`wizard/StepPlace`; registry `hooks/useNewStaff`. Tests: `src/shared/ui/searchSelectOverlay.test.tsx`,
`src/test/tx4MachineryForm.test.tsx` and every feature test that drives a picker (full vitest below).

## Prototype, live (`scripts/parity/ss/ss1-searchselect-proto.mjs`, out `ss1-proto-1280.txt` / `-390.txt`)

Machine add «Sürücü» (A), materials purchase «Təchizatçı» (C); the fuel purchase «Təchizatçı» (B) is a plain text input in
the prototype (`INPUT text`, no `data-selbox`), its Tab goes to «Ödəniş» (`SELECT|Nağd`).

- The list opens on focus (A K1 list 2, C K1 list 13). The add row is a `SPAN` (tabIndex -1): no Tab stop.
- ArrowDown / ArrowUp / Enter do nothing (K2 .. K5: focus, value and list unchanged; the prototype has no key handling).
- Escape keeps the list and the modal (K6). The app keeps owner OQ-32 a / Q679 a / Q691 a: Escape closes the list only.
- Tab, no text: A → «İmtina» (K7). C → the first option `DIV` «AgroKimya MMC» (the drawer's option rows are focusable
  there; a prototype quirk, not followed: the app's options are reached by the arrows). No pick on Tab.
- Tab with text «zzq»: A → «İmtina», C → «Tarix» (K11); the typed text stays in the box, nothing is picked.
- Shift+Tab: the previous field (A «çiləyicidirsə», C «Ödəniş», K12).
- The list is not closed by a Tab (it closes on an outside pointerdown, K13); the app closes it (APG combobox).
- A chosen value: the clear «×» is a `BUTTON` tabIndex 0, the next Tab stop (K14, both pickers).

## Behaviour table (expected = APG combobox + prototype facts above)

| Row    | Input / action                         | Expected (source)                                                                | App before (TX gate r1, live)                 | App after (evidence)                                                                             | Ending |
| ------ | -------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------ |
| SS1-1  | focus / click on the field             | list opens, no row marked (proto K1; gate G-5)                                   | same                                          | live K1 `expanded true`, `marked null`; `searchSelectOverlay` G-5 test                           | built  |
| SS1-2  | typing                                 | filters; ≥ 2 chars, no match → quick add row (Q462 b)                            | same                                          | live K2 «zzq» → quick row; SS1-9                                                                 | built  |
| SS1-3  | ArrowDown / ArrowUp                    | marks options in turn (app, gate G-17; the prototype has none)                   | same, stops at the last option                | live K3 ArrowUp marks the last option; G-17 test                                                 | built  |
| SS1-4  | Enter on a marked option               | picks it, list closes (G-17)                                                     | same                                          | G-17 test                                                                                        | built  |
| SS1-5  | ArrowDown past the last option, Enter  | marks the add row (`aria-activedescendant`, bg brand-100), Enter runs it, closes | not reachable by arrows; reached only by Tab  | SS1-5, SS1-5b (quick add with the typed name); live K5 `marked «+ Yeni …»` bg rgb(220, 252, 231) | built  |
| SS1-5c | add row without a handler («tezliklə») | not marked by the arrows                                                         | -                                             | SS1-5c                                                                                           | built  |
| SS1-6  | Tab stops inside the list              | none: options and the add row tabIndex -1 (proto add row is a SPAN)              | add row was a Tab stop                        | SS1-6; live K1 `tabindex=-1`                                                                     | built  |
| SS1-7  | Escape with the list open              | list closes, dialog stays (OQ-32 a, Q679 a, Q691 a)                              | same                                          | `searchSelectOverlay` Escape test; live K7 `expanded false`, `dialogOpen true`                   | built  |
| SS1-8  | Tab, list open, no text                | next control, list closed, nothing picked (proto K7)                             | dialog card `DIV`, then the class chips (G-3) | SS1-8, SS1-8b, T11 (tx4); live A K8 «İmtina» → «Əlavə et», B «Ödəniş», C «Tarix»                 | built  |
| SS1-9  | Tab, list open, typed text             | next control, text dropped, value unchanged, no quick add (proto K11 picks none) | dialog card `DIV`                             | SS1-9; live K9 A «İmtina», B «Ödəniş», C «Tarix», value ``                                       | built  |
| SS1-10 | Tab, list closed (after Escape)        | next control                                                                     | next control                                  | SS1-10; live K10                                                                                 | built  |
| SS1-11 | Shift+Tab, list open                   | previous control, list closed (proto K12)                                        | dialog card `DIV`                             | SS1-8b, SS1-11; live K11 A «Çiləyici baraban tutumu», B «Qiymət», C «Ödəniş»                     | built  |
| SS1-12 | Tab with a chosen value                | the clear «×», then the next control (proto K14)                                 | same                                          | SS1-9                                                                                            | built  |
| SS1-13 | outside click                          | list closes, dialog stays                                                        | same                                          | live K13 `expanded false`, `dialogOpen true`                                                     | built  |

Prototype differences kept on purpose: the arrows / Enter (app gates G-5 / G-17), Escape closes the list (owner OQ-32 a),
Tab closes the list (APG; the prototype leaves it drawn until an outside pointerdown), the drawer options are no Tab stops.

## Cause and fix

The input's `onBlur={close}` removed the list while the focus was moving: during the blur `document.activeElement` is
body, and the dialog's focus trap (Radix FocusScope, `node_modules/@radix-ui/react-focus-scope/dist/index.mjs:69-71`: a
removed node with the focus on body focuses the container) took the Tab. Fix in `SearchSelect.tsx`: the Tab / Shift+Tab
keydown closes the list while the input still holds the focus (no pick); the add row is `tabIndex={-1}` and reached as
the row after the options by the arrows, Enter runs it. No prop changed; the only look change is the arrow-marked add row
(`bg-brand-100`, the option rows' marking has its own `bg-canvas`).

## Evidence

- Red: `scripts/parity/ss/out/ss1-red.txt` (SS1-5, SS1-5b, SS1-6, SS1-8, T11 failed), `ss1-red-b.txt` (SS1-8b failed;
  added after the first live run showed jsdom passing while Chrome still lost the Tab).
- Green: `ss1-green.txt` (3 files, 35 tests); full vitest `ss1-full-vitest.txt` 316 files / 4933 tests passed (an
  earlier run started before the keydown fix, `ss1-full-vitest-pre-keydown.txt`, failed only SS1-8b).
- Bundle: `ss1-bundle.txt` app 800.1 / 800.1 KB (no budget change).
- Live app: `ss1-app-mock-1280.txt`, `ss1-app-mock-390.txt`, `ss1-app-real-1280.txt` (one login, read-only; the 4xx in its
  error line are page reads / previews of these screens, not the picker).
