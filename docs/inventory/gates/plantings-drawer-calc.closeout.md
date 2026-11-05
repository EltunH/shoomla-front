# Closeout: plantings-drawer-calc

Date: 2026-11-05
Result: closed

Round 2 (`plantings-drawer-calc.md`) confirmed G-1..G-13 fixed, answered (G-6, owner OQ-33 b) or written as a gap, and
found one risk, G-15, plus the nits G-14, G-16, G-17, G-18 and the G-7 remainder. There is no round 3 (PARITY_GATE «Round
limit»): G-15 is closed here with its fix and a test seen red without the fix and green with it. The nits were fixed
the same way: G-16 / G-18 with a test seen red first, G-14 and the G-7 remainder as ref fixes, G-17 written into the
I-17 gap. The rows for G-1, G-2 and G-5 repeat the round 2 confirmation so the guard sees every bug / risk closed.

| id   | fix file:line                                            | test name                                                                                                                        |
| ---- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| G-1  | src/features/plantings/components/PlantingCalc.tsx:27    | `src/test/plantingDrawerCalc.test.tsx` «G-1: NEW with a failed read never shows «✓ Anbarda kifayət edir»» (round 2: fixed)       |
| G-2  | src/features/plantings/components/PlantingCalc.tsx:27    | `src/test/plantingDrawerCalc.test.tsx` «G-2: while the answer for a new mode or product loads …» (round 2: fixed)                |
| G-5  | src/features/plantings/components/PlantingDrawer.tsx:238 | `src/test/plantingDrawerCalc.test.tsx` «OQ-33 b: a decimal row number is refused at once …» (round 2: fixed)                     |
| G-15 | src/features/plantings/components/PlantingDrawer.tsx:308 | `src/test/plantingDrawerCalc.test.tsx` «G-15: the save shortage alert goes away once the form changes» (red before, green after) |

G-15 evidence: the test failed with the alert kept in plain state until the next submit; it passes now that the alert
belongs to the values it answered (shown only while the form still holds them; no effect, so the React compiler keeps
the component). Re-run after the fixes: full vitest 377 / 377; live `scripts/parity/a3-pd/calc.mjs` and
`calc-edges.mjs` (app, unchanged results) and the D1 `fields.mjs`. The inventories' `PlantingDrawer.tsx` refs were
renumbered by line content after the fixes moved the file (D1, D1 closeout, D2), and I-27 / I-29 checked by hand.
