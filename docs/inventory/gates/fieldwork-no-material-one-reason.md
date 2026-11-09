# Gate: fieldwork-no-material-one-reason

Date: 2026-11-09
Checked: owner answer Q38 b (`MORNING_QUESTIONS.md:73`); prototype P:4794 (tick), P:14940 (`cMatGateOk`), P:15094 /
P:15103 (recommendation diff box and its rule; code read, the rows differ on purpose); app `/field-work` «Tamamla» of
Sİ-031 (spray linked to AQ-001) and its detail; widths 1280 / 390; roles Sahib, Menecer, Operator
Result: pass

Round 1 of 2. Open findings: one nit, outside the slice.

## How it was checked

- Builder script rerun: `scripts/parity/s2/no-material.mjs 1280|390` (nohmr preloader): before tick 2 diff texts;
  ticked 1 (only the «Aqronom tövsiyəsi AQ-001: Topaz» header), 0 diff reason inputs; unticked 2; saved; detail
  «Tövsiyə AQ-001 ilə fərq — səbəb: Hava imkan vermədi».
- `node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/no-material-edges.mjs <width> <email>`
- `node --import … scripts/parity/gate-s2/console-prop.mjs <docNo>` for the console warning (G-1).

| row     | measured                                                                                                                                                                                                                 |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| for I-1 | Sahib 1280, Menecer 1280, Operator 390: reason boxes before the tick `["Səbəb * (ən azı 3 hərf)"]` (diff), after `["Səbəb — məs. dərman sifarişlə birbaşa sahəyə gəlib"]` (no-material only); save closes the dialog     |
| for I-1 | empty reason and «ab»: one alert ««Materialsız tamamla» seçin və səbəb yazın (ən azı 3 simvol).», no diff error                                                                                                          |
| for I-2 | test «Q38 b: the API takes a no-material spray with one reason …» green (200; 422 `noMaterialReason` without it); mock `:1102-1104` uses the no-material reason when no line is sent                                     |
| for I-3 | detail after the save: «44 cərgə · [materialsız: Dərman birbaşa sahəyə gəlib]» and «Tövsiyə AQ-001 ilə fərq — səbəb: Dərman birbaşa sahəyə gəlib»                                                                        |
| edge    | diff reason typed first («Köhnə fərq səbəbi»), then ticked: the stored diff reason is the no-material one (above), the stale text is not sent (`CompleteDialog.tsx:751` sends `agronomyReason` only while the box shows) |
| for I-4 | tests «a spray that differs from its recommendation asks a reason …» and «a 422 on the agronomy reason …» (Bordo) green                                                                                                  |
| for I-5 | untick brings the box back (builder script, 1280 and 390)                                                                                                                                                                |

Page width at 390: no horizontal scroll.

| id  | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | prototype | app                                                     |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------- |
| G-1 | nit      | Outside the slice, older code: the «Tamamla» dialog logs a React warning on every open (Sİ-031 and Sİ-011): «React does not recognize the `controlSize` prop on a DOM element» (`console-prop.mjs`). `Field` passes `controlSize` to its render prop for `size="compact"` (`src/shared/ui/Field.tsx:79`); most likely the «Axşam: faktiki kəmiyyət» field spreads it onto a native `<input>` (`CompleteDialog.tsx:993-1003`, blame 2026-10-28), not verified which of the compact fields it is. | -         | `src/shared/ui/Field.tsx:79`, `CompleteDialog.tsx:1001` |

Not verified: the tests red before the code (needs the old code).

Result: pass
