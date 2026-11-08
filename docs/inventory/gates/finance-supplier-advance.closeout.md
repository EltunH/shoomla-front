# Closeout: finance-supplier-advance

Date: 2026-11-08
Result: closed

Round 2 (`finance-supplier-advance.md`) left one bug (G-6) and one risk (G-4b). The builder fixed each with a test (red
before the fix where there is behaviour), re-ran the F3 tests (6) and the full suite.

| id   | fix file:line                                                               | test name                                                                                       |
| ---- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| G-1  | src/mocks/handlers/finance.ts:3637 (round 1: wage lines are owed records)   | F3 G-1: a worker category we overpaid …                                                         |
| G-2  | src/mocks/handlers/finance.ts:3642 (round 1: the `_debtAlloc` pool)         | F3 G-2: under our advance every owed record reads «avansdan örtülüb ✓» (red with an empty pool) |
| G-4  | docs/inventory/finance-supplier-advance.md (round 1: behaviour rows, tests) | F3 G-1, F3 G-2, F3 G-4                                                                          |
| G-6  | src/mocks/handlers/finance.ts:3684 (a wage row shows its record's category) | F3 G-6: a set-up wage booked as Sərmayə … (red before)                                          |
| G-4b | docs/inventory/finance-supplier-advance.md I-8 (rows for the other parties) | F3 G-4b: a credit purchase …; F3 G-1 (wage row number and click)                                |
| G-9  | task_plan.md (A3-rest finance rows: outside F3, existed before)             | none: its own slice                                                                             |
| G-10 | task_plan.md (A3-rest finance rows: outside F3, existed before)             | none: its own slice                                                                             |

Owner question: G-3 is Q61 / OQ-40 (default: live receipts only). Nits: G-5 (shared Modal head), G-7 fixed (order on one
date, src/mocks/handlers/finance.ts:3663), G-8 fixed (AN-147 names the live receipts). Outside this slice, filed in `task_plan.md`: G-9 (the
crew «Ödə» breakdown names a wage line by its Sİ number and «Əmək», the prototype by its MS / SR record and category) and
G-10 (an automatic wage record's detail: the prototype shows the author, the «Qeyd» line and «TARİXİ DÜZƏLT»).
