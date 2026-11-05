# Closeout: plantings-drawer-place

Date: 2026-11-05
Result: closed

Round 2 (`plantings-drawer-place.md`) confirmed G-1..G-16 fixed or written as a gap and found one new bug, G-17 (and
the nit G-18). There is no round 3 (PARITY_GATE «Round limit»): G-17 is closed here with its fix and a test seen red
without the fix and green with it; G-18 is written into the I-9 gap. The rows for G-1..G-7 repeat the round 2
confirmation so the guard sees every bug / risk of the report closed.

| id   | fix file:line                                              | test name                                                                                                                                                    |
| ---- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G-1  | src/shared/ui/SearchSelect.tsx:78                          | `src/test/plantingDrawerGate.test.tsx` «G-1: the pickers search the visible name only, not the id» (round 2: fixed)                                          |
| G-2  | src/features/plantings/components/PlantingDrawer.tsx:137   | `src/test/plantingDrawerGate.test.tsx` «G-2: a draft of another orchard still gives the header entry its date, age and lifespan» (round 2: fixed)            |
| G-3  | src/features/plantings/components/PlantingDrawer.tsx:776   | `src/test/plantingDrawerGate.test.tsx` «G-3: a listed sort pick keeps the typed name» (round 2: fixed)                                                       |
| G-4  | src/features/plantings/components/PlantingDrawer.tsx:282   | `src/test/plantingDrawer.test.tsx` «a farm change loads that farm … in its own land term» (round 2: fixed)                                                   |
| G-5  | src/shared/ui/SearchSelect.tsx:140                         | `src/shared/ui/searchSelectOverlay.test.tsx` «a list reopened by a click marks no row, so Enter picks nothing» (round 2: fixed)                              |
| G-6  | src/mocks/plantings.ts:85                                  | `src/test/plantingDrawerGate.test.tsx` «G-6: an inactive sort is not offered; an edit of its planting keeps it and saves» (round 2: fixed)                   |
| G-7  | docs/inventory/plantings-drawer-place.md (behaviour table) | `src/test/plantingDrawerGate.test.tsx` I-5 / I-6, I-31, I-46, I-50, G-13; live `scripts/parity/a3-pd/enter.mjs` for I-51 (round 2: fixed)                    |
| G-17 | src/shared/ui/SearchSelect.tsx:87                          | `src/shared/ui/searchSelectOverlay.test.tsx` «a list closed by an Enter pick or Escape starts the arrows from the first row again» (red before, green after) |

G-17 evidence: the test failed with `close` only clearing the query, passed after `close` also drops the arrow mark.
Live `scripts/parity/a3-pd/gate/r2-keys.mjs` after the fix: R2 and R3 mark «Alma bağı · 1-ci kvartal» (before: Alma 3
and Şaftalı 1). The helper's other readers were re-run: full vitest 357 / 357, live
`scripts/parity/a3-pd/shared-pickers.mjs` on /field-work, /materials, /finance expense (filter by name, a pick closes,
a click reopens with no row marked, Escape keeps the drawer).
