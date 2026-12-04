# Gate: SS1 - shared SearchSelect keyboard, Tab leaves the field (round 1)

Date: 2026-12-04
Checked: one fresh checker, 18:45 - 18:58 AST (wall time about 13 min); commit `4eeb4dab` (`git show 4eeb4dab`,
`src/shared/ui/SearchSelect.tsx` diff read line by line); inventory `docs/inventory/drafts/ss1-searchselect-tab.md` (SS1-1 ..
SS1-13); builder outputs `scripts/parity/ss/out/` (red, green, live mock 1280 / 390, real 1280). Own scripts
`scripts/parity/gates/ss/r1-gate.mjs` (Tab / Shift+Tab open and closed, typed text + Tab, arrows to the end, Escape, mouse
pick, keyboard Enter pick, Tab with a value, clear «×», click inside the dialog, Enter on the add row, Chrome AX tree),
`r1-probe.mjs`, `r1-probe2.mjs` (mouse click from an open list to another control), `r1-real.mjs`; outputs
`scripts/parity/gates/ss/out/r1-1280.txt`, `r1-390.txt`, `r1-probe-1280.txt`, `r1-probe2-1280.txt`, `r1-real-1280.txt`,
`r1-vitest.txt`. Mock 5173 as `sahib@` at 1280 and 390, nothing saved. Places: the builder's A machine add «Sürücü»
(Modal) and C materials purchase «Təchizatçı» (Drawer), plus five other users: P1 finance `ExpenseDrawer` «Kateqoriya»
(Drawer), P2 finance `PaymentDialog` «Ödənişi tapşıran» (Modal), P3 field-work `PlanDrawer` work type (Drawer), P4
materials `TransferDialog` «İstəyən» (Modal, `FormSearchSelect`), P5 land wizard `StepPlace` «Meyvə» (Drawer, no add row,
`clearable={false}`); the add rows of P1 / P2 / P4 open the registry quick forms (`useNewStaff`, category form). Real
backend 5180: one `sahib@shoomla.az` login, in-app navigation to Materiallar & Anbar → «Alış», no Enter, no save.
Tests run: `npx vitest run src/test/ss1SearchSelectKeyboard.test.tsx src/test/tx4MachineryForm.test.tsx
src/shared/ui/searchSelectOverlay.test.tsx` 3 files / 35 passed (`r1-vitest.txt`).
Result: pass (round 2, see «Round 2»; round 1 was fail)

Overall: 1 bug, 0 risk, 3 nit, 0 q.

## Findings

| id  | severity | inventory row           | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | evidence                                                                                                                                                                                                          |
| --- | -------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | bug      | SS1-13, «Cause and fix» | A mouse click from a picker whose list is open to another control in the same dialog is lost: the focus lands on the dialog card, not on the clicked control. Clicking a plain field: the field never gets the focus. Clicking a second picker: its list opens (its `onClick`) with no focus on it, so Escape / Tab / arrows do not reach it and a Shift+Tab stays on the card. Since every picker opens its list on focus, this happens on every move from a picker to the next field with the mouse. Same cause as TX G-3, which SS1 fixed only for the Tab key: `onBlur={close}` (`SearchSelect.tsx:180`) removes the list while `document.activeElement` is body, and the Radix FocusScope focuses the container. Not caused by `4eeb4dab` (the blur line is unchanged; not measured on the pre-fix build). SS1-13 was checked only with a click on a non-focusable spot, so it did not show. Fix direction for the builder (not prescribed): keep the list mounted through the blur (close after the focus has moved, or close on `focusout` only when `relatedTarget` is outside) and add a red-first test that clicks another field with the list open. | `r1-probe2-1280.txt`: P2 S1 log `in INPUT                                                                                                                                                                         | Ödənişi tapşıran`, `in DIV | Ödə — Box Pak MMC`(Məbləğ never focused); P2 S2 focus`DIV`, `expanded true,false`, then Shift+Tab still `DIV`; P1 (Drawer) S1 / S2 / S3 same; A (Modal) S1 same. `r1-1280.txt`/`r1-390.txt`: P1 K11 `DIV | Yeni məsrəf`, `expanded true`; P2 / P4 M1 `DIV`after a pick that followed a click from the open «Ödəyən» / «Təhvil verən». Real backend`r1-real-1280.txt`R S1: list open → click «Tarix» → focus`DIV | Yeni anbar elementi`. Control: S4 (focus from a plain field, then Tab) ends on the next control in all three places. |
| G-2 | nit      | SS1-5                   | The arrow-marked add row is a `BUTTON` outside the `listbox` that `aria-controls` names, and `aria-activedescendant` points at it. Chrome exposes it (AX tree: combobox `activedescendant` = `button «+ Yeni işçi əlavə et… (tam forma)»`), so it is announced as a button; the APG combobox expects an option inside the popup. Screen-reader output not checked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `r1-1280.txt` / `r1-390.txt` «A AX active descendant»; `SearchSelect.tsx:212` (listbox) vs `:256-259` (add button outside it, `id={addId}`).                                                                      |
| G-3 | nit      | SS1-5                   | The new add-row mark is as faint as the option mark, in a different hue: option rest white → marked `bg-canvas` rgb(248, 250, 252), about 1.05:1; add row rest `bg-brand-50` rgb(240, 253, 244) → marked `bg-brand-100` rgb(220, 252, 231), about 1.05:1 (ratios: my own computation from the measured colours). Consistent in strength with the option mark (the add row's rest colour is already green), but neither reaches the 3:1 of WCAG 1.4.11 for a state change. Pre-existing for the options: an arrow-marked option that is the chosen value shows no change at all (`index === active && item.value !== value`, `SearchSelect.tsx:227`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `r1-1280.txt`: A K3 option `bg=rgb(248, 250, 252)`, A K5 add row `bg=rgb(220, 252, 231)` vs K1 `rgb(240, 253, 244)`; P1 K3 / P5 K3 the marked chosen option `bg=rgb(240, 253, 244)` = its unmarked chosen colour. |
| G-4 | nit      | SS1-13                  | The inventory's evidence «live K13 `expanded false`, `dialogOpen true`» does not hold for place C: the builder's click at (3, 3) hit the drawer overlay and closed the drawer (`dialogOpen false`, focus `BODY`). That is the Drawer's design («a click outside still does», `Drawer.tsx` prop comment), not a picker fault, but the row's evidence should say so. A click inside the dialog keeps it open in all seven places.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `scripts/parity/ss/out/ss1-app-mock-1280.txt` «C K13 outside click»; own `r1-1280.txt` / `r1-390.txt` K13 (title click) `dialogs 1`, `expanded false` everywhere.                                                 |

## Holds (measured)

- SS1-1: click opens the list, no row marked (`ad null`) in A, C, P1 .. P5 at 1280 and 390.
- SS1-2: typed «zzq» → no options, add row shown (A, C, P1 .. P4), P5 (no add) shows no add row.
- SS1-3 / SS1-4: ArrowDown marks the first option (`aria-activedescendant` → `option`); keyboard Enter picks it and keeps the
  focus in the field (A, P2 «K4 keyboard Enter pick»).
- SS1-5: ArrowDown past the last option marks the add row in A, C, P1 .. P4 (`ad BUTTON|+ Yeni …`, bg rgb(220, 252, 231));
  Enter on it opens the nested form («Yeni xərc kateqoriyası», «Yeni işçi») with the focus on its «Bağla», the picker
  closes; Escape closes only the nested form (`dialogs 1`). Real backend R K5 marks «+ Yeni təchizatçı əlavə et».
- No add row (P5 «Meyvə»): the arrows stop at the last option «Fındıq» (AX `activedescendant option|Fındıq`).
- SS1-6: add row `tabindex=-1` in every place; options `tabIndex -1` (code `:219`).
- SS1-7: Escape closes the list, the dialog stays, the focus stays in the field (all places, real R K7).
- SS1-8: Tab with the list open goes to the next control: A «İmtina» → «Əlavə et», C «Tarix», P1 «Təmizlə» (chosen
  default «Əməliyyat») → «Tərəf», P2 «Ödəyən», P3 «Sort: Bütün sortlar», P4 «Təhvil verən», P5 «Cərgə arası»; real «Tarix».
- SS1-9: Tab with typed text → next control, text dropped, value unchanged (P1 / P5 keep their chosen value), no quick add.
- SS1-10: Tab after Escape → the same next control.
- SS1-11: Shift+Tab with the list open → previous control (A «Çiləyici baraban tutumu», C «Ödəniş», P2 «Məbləğ», P3 the
  previous picker's «Təmizlə», P4 «Tarix», P5 «Bağ»; P1 «Tarix» in `r1-probe-1280.txt` when reached without G-1); real «Ödəniş».
- SS1-12: with a value, Tab goes to «Təmizlə» first (A, C, P1, P3); P5 (`clearable={false}`) has no «×» and goes on to
  «Cərgə arası».
- Regressions: mouse pick sets the value and keeps the focus in the field (A, C, P1, P3, P5; P2 / P4 too when the list was
  opened from a non-picker, `r1-probe-1280.txt`); the clear «×» empties the value; `aria-expanded` follows the list;
  combobox names come from the field labels (AX `comboName` «Sürücü — …», «Meyvə»); 1280 and 390 give the same results.
- «Drawer that is not a Radix dialog»: none exists; `Drawer.tsx` is Radix `Dialog.Content` too (C, P1, P3, P5 are drawers,
  A, P2, P4 modals). No SearchSelect user outside a dialog was found (MayaExplain in `Modal` `:603`, TaraReceiptForm in
  `Modal` `:366`, StepPlace in the parcel wizard drawer).
- Tests: SS1-5, SS1-5b, SS1-6, SS1-8 and tx4 T11 fail on the old component (red `ss1-red.txt`; by reading: the old add row
  was a tabbable button after the input, the old arrows clamped at `items.length - 1`); SS1-8b fails on the old keydown
  (`ss1-red-b.txt`). SS1-9, SS1-10, SS1-11, SS1-5c pass on the old code too (guards, not red: the «×» comes before the list in
  the DOM, and Shift+Tab never crossed the add row). Green: 35 passed in my run.
- Real backend: the 4xx in `r1-real-1280.txt` are app-wide / page reads (422 `auth/refresh`, 422 `balances/summary`, 404
  `materials/stock-summary`, `materials/field`, `purchases/preview`), none from the picker.

## Not verified

- The disabled / `loading` state live (no reachable disabled picker found quickly; the diff's keydown cannot run on a
  disabled input, code `:161`).
- Screen-reader speech (NVDA / VoiceOver) for the add-row active descendant (G-2); only Chrome's AX tree was read.
- The pre-fix build live (G-1 judged pre-existing from the unchanged `onBlur` line, not measured).
- Plantings `PlantingDrawer` / `PlantingRanges`, field-work `CompleteDialog` (my script did not open it: «Veriləcək —
  işçi borcu» not found on the first «Tamamla» row), the other finance and materials users not listed above;
  `StorageLotForm` container not read.
- Real backend at 390.

Overall round 1: fail - 1 bug, 0 risk, 3 nit, 0 q. G-1 (mouse move from an open list loses the click, same cause as TX
G-3, pre-existing) is open; G-2 .. G-4 are nits.

## Round 2

Date: 2026-12-04, 19:28 - 19:47 AST (wall time about 18 min), one fresh checker. Read: `ss1f-fixes.md`, `git show
44848382 b5ddd875` (budget +0.1 KB; `SearchSelect.tsx` diff, the test file, the inventory rows SS1-5, SS1-13 .. 16),
React 19.3 lane code (`node_modules/react-dom/cjs/react-dom-client.development.js:20702-20712` `requestTransitionLane`,
`:6180-6210` `entangleAsyncAction`), the react-router `startTransition` calls (`node_modules/react-router/dist/production/lib/components.js:153,
231, 406`, all sync callbacks). Own scripts in `scripts/parity/gates/ss/`: `r2-design.mjs` (frame sampler + a
MutationObserver on the picker's `aria-expanded`; S1 second picker, S2 plain field, S3 plain field + typing at once, S4
plain field and at once back, S6 close button = unmount with a close pending, `control` mode = the same close without an
open list), `r2-probe-p6.mjs` (finds a CompleteDialog with pickers), `r2-real.mjs`; re-runs of the gate's `r1-gate.mjs`
and the builder's `ss1f-click-app.mjs`. Outputs `scripts/parity/gates/ss/out/r2-*.txt`. Mock 5173 as `sahib@`, nothing
saved; places A, C, P1 .. P6 and F (fuel purchase «Təchizatçı», Modal with a debounced preview). P6 reached this time:
the second «Tamamla» row (`r2-probe-p6.txt` row 1: «Tapşırıq verən», «Ödəyən», a material row picker). All live runs are
the dev build under `<StrictMode>` (`src/main.tsx:29`).

Result: pass

### Findings (round 2)

| id  | severity | inventory row | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | evidence                                                                                                                                                                                                                                           |
| --- | -------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-5 | nit      | SS1-15        | A click from an open list to a second picker paints both lists for one frame: the second list opens in the sync commit of its focus, the first closes in the next (transition) commit. At normal CPU 1 frame (close 13 - 17 ms after `pointerdown`), at 6x CPU throttle 2 - 3 frames (48 - 67 ms). No functional effect: focus, `aria-expanded` and the end state are right (one list, the clicked picker's). This is the price of deferring the close; the old microtask close never showed two lists but lost the click (G-1). Acceptable as is; noted so the inventory row does not claim «only one list» unconditionally.                                                                                                                                    | `r2-design-1280.txt` / `-390.txt` S1 `twoListFrames 1` in C, P1, P2, P3, P4, F, P6; `r2-design-1280-cpu6.txt` S1 `twoListFrames` 3 / 2 / 2 / 2, `closeMs` 60 / 49 / 48 / 67 (C, P1, F, P6); real `r2-real-1280.txt` R-C and R-F `twoListFrames 1`. |
| G-6 | nit      | SS1-5         | The G-3 fix gave the add row the option mark class, but the add row rests on `bg-brand-50`, so the marked add row now has no luminance change at all: rest rgb(240, 253, 244) → marked rgb(248, 250, 252), about 1.0004:1 (my own computation from the measured colours; round 1 add-row mark was about 1.05:1, the option mark is about 1.05:1 from white). Only a faint green-to-grey hue shift is left, so a sighted keyboard user who arrows past the last option sees the option mark go away and nothing marked, then Enter opens the nested form. «One look» was reached in class, not in what is seen. Fix direction (not prescribed): one visible mark for both kinds of row (e.g. a darker shade or an inset outline), or keep a darker add-row shade. | `r2-table-1280.txt` / `r2-table-390.txt` K5 `ad BUTTON                                                                                                                                                                                             | + Yeni … bg=rgb(248, 250, 252)`vs K3`addRow … bg=rgb(240, 253, 244)`(A, C, P2, P3, P4);`SearchSelect.tsx:268-270`. |

### Holds (measured)

- G-1 fixed. Builder's click script re-run: `r2-click-1280.txt` and `r2-click-390.txt` 21 / 21 rows `onTarget true`
  (SS1-14 in all seven places, SS1-15 in C, P1 .. P4, SS1-16 in A, P1, P2, P3); Escape after SS1-15 closes only the second
  list, `dialogs 1`. Own `r2-design-*.txt` S2 in A, C, P1 .. P6, F at 1280 and 390: focus on the clicked field, the list
  gone 11 - 17 ms after `pointerdown` (one frame with the old list still shown while the focus is already on the field), no
  list after 500 ms. P6 CompleteDialog and F fuel purchase, not reached in round 1, behave the same.
- Design of the deferred close, judged with evidence:
  - Typing at once in the next field (S3, `keyboard.type` with no delay): the text lands in the field in every place
    (`typedLanded true`), the list goes within 28 - 49 ms (2 - 3 frames), and 1.5 s later no list is back. In C and F the
    typed figure drives the debounced preview (parent re-renders), same result; at 6x CPU 20 - 29 ms.
  - Update order (S4, click a plain field and at once back on the picker): the picker ends open with one list and the focus
    on it in every place; React keeps the pending transition update in its queue and rebases the later sync `setQuery('')`
    on it, so a late close cannot shut a list the user reopened.
  - Unmount with a close pending (S6, list open → click the dialog's «Bağla» / «İmtina»): dialog gone, no list left, no
    console error or React warning in any place (mock and real). The focus then lands on BODY, the same as the control run
    with no list open (`r2-design-control-1280.txt`), so that comes from the dialog close, not from the picker.
  - Abandoned transition: a transition render that is interrupted restarts; it is never dropped, and every run converged
    (frame logs show a single close commit). StrictMode dev builds were used throughout.
  - Entanglement: React 19 puts every transition into the lane of a pending async action (`requestTransitionLane` returns
    `currentEntangledLane`), which would hold the close until that action settles. Today nothing creates one: `grep` of
    `src/` finds no `startTransition` / `useTransition` / `useActionState` / `useOptimistic` other than this line, and the
    router's `startTransition` callbacks are synchronous. A future async action (form `action`, `useActionState`) would
    reopen this question; not a finding today.
  - The alternative named in round 1 (`relatedTarget` check) would still have to defer the removal past the focus step,
    so a deferred close is the needed shape; the transition is a sound way to do it.
- Whole SS1 table re-run with the gate's `r1-gate.mjs`: `r2-table-1280.txt` and `r2-table-390.txt` are byte-identical to
  the builder's `ss1f-table-*.txt`; against round 1 `r1-*.txt` only the expected lines differ (K5 add-row mark, P1 K11
  Shift+Tab now «Tarix», P2 / P4 M1 focus kept in the field, K14 then «Təmizlə»). P6 in that script still fails to open
  (its «Veriləcək — işçi borcu» path), covered by `r2-design.mjs` instead.
- G-3: the add-row mark class is `bg-canvas`, measured rgb(248, 250, 252) = the option K3 mark (but see G-6).
- G-2 left: the reason holds. Moving the add row into the listbox as `role="option"` changes the role that tests and
  scripts reach it by (my grep: `getByRole('button', { name: '+ …' / /^\+…/ })` 18 times in 9 files of `src/test` and
  `e2e`, not all of them SearchSelect add rows), the
  option counts, and the `role="status"` similar-name note cannot live in a listbox. Still a nit; screen-reader speech is
  still not verified.
- G-4: SS1-13 row text now names the Drawer overlay case and cites the dialog-title click; live K13 `expanded false`,
  `dialogs 1` in all seven places (`r2-table-1280.txt`).
- Tests (read only, run `r2-vitest.txt`: 4 files, 39 passed). SS1-14b is a real red: `ss1f-red.txt` fails at the
  «focus on body» assertion (the old microtask close let the jsdom Radix trap move the focus to the dialog, line 60 in the
  red run = line 66 now; the file gained comment lines after the red run, the assertions are the same). It fails for any
  close that runs in the microtasks after the blur and passes for any close deferred to a later task, so it guards the
  cause, not the exact API. SS1-14 / 15 / 16 pass on the old code for the reason given (user-event focuses the target in the
  same call stack as the blur); they are end-state guards only, and SS1-15's «one listbox» is checked after the
  transition, so it cannot see G-5.
- Real backend 5180 (`r2-real-1280.txt`, one login, in-app navigation, no typing, no write: `writes []`): materials
  purchase «Təchizatçı» and fuel purchase «Təchizatçı»: list open → click «Miqdar» / «Litr» focuses the field, list gone;
  → second picker («Material» / «Ödəyən») focused with its own list only at the end; → close button: dialog gone, no list.
  4xx are page reads as in round 1 (422 `auth/refresh`, 422 `balances/summary`, 404 `materials/stock-summary`,
  `materials/field`, `purchases/preview`) plus 404 `POST /v1/fuel-moves/purchases/preview` on opening the fuel purchase
  (the TX preview, AN-375, not the picker).
- The 401 in the mock click runs is the `/login` page's refresh call before the login (also in the builder's
  `ss1f-click-1280.txt`).

### Not verified

- A production build (no StrictMode, minified React) live; all runs were the dev server.
- Slow real devices: only Chrome's 6x CPU throttle was measured (C, P1, F, P6 at 1280).
- Whether the one-frame double list (G-5) is visible to the eye; only the painted-frame count was measured.
- Screen-reader speech for the add row (G-2, G-6).
- Real backend at 390; field-work P6 and the other places on the real backend (only C and F there).

Overall round 2: pass - 0 bug, 0 risk, 2 nit, 0 q. G-1 fixed and holds in nine places at 1280 / 390 and on the real
backend; G-3 and G-4 fixed, G-2's reason holds. New nits: G-5 (both lists painted for one frame on a picker-to-picker
click, 2 - 3 frames at 6x CPU) and G-6 (the marked add row has no visible luminance change after the G-3 fix).
