# Closeout: plantings-loss-void

Date: 2026-11-07
Result: closed

Round 2 (`plantings-loss-void.md`) left two risks (G-3 doc, G-9) and nits. The builder closed each with a fix and, where
there is behaviour, a test seen red before the fix and green after; then re-ran the controls that read the changed code
(`plantingLossVoid.test.tsx` 9 tests, `void.mjs app 1280 / 390`, gate-v `after.mjs`, `hover.mjs`).

| id  | fix file:line                                                                                                            | test name                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| G-1 | src/features/plantings/components/LossVoidDialog.tsx:46 (round 1 fix: 404 / 409 close silently, the list is read again)  | G-1: the loss already gone (404) or filled (409) … (red before the fix)      |
| G-2 | docs/inventory/plantings-loss-void.md rows I-12..I-15 (round 1)                                                          | the rows name their tests                                                    |
| G-3 | docs/inventory/plantings-loss-void.md row I-16 `deferred` to Q58 / OQ-37 (default a applied)                             | doc only                                                                     |
| G-9 | src/features/plantings/components/LossVoidDialog.tsx:59 and :68 (not dismissible while the void runs; «İmtina» disabled) | G-9: while the void runs the dialog cannot be dismissed (red before the fix) |

Open nits, kept as listed in the report: G-4 (the shared confirm variant puts 12 / 20 where the prototype has 8 / 14; the
dialog's own gaps are now 10 and 16 as P:6701-6704; card 880 × 308 against 298), G-10 (doc wording, fixed in the
inventory: I-2 sizes, the 10px gap, I-14 ref Modal.tsx:97), G-11 (fixed: «Yenidən əkin» is 44 high on touch,
PlantingHistory.tsx).
