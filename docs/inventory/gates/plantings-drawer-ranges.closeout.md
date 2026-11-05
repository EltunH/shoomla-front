# Closeout: plantings-drawer-ranges

Date: 2026-11-05
Result: closed

Round 2 (`plantings-drawer-ranges.md`) confirmed G-1..G-10 fixed or answered (G-4: owner OQ-34 a) and found one bug
(R2-1) and one risk (R2-2) that two round-1 fixes caused, plus the nits G-11 (picker 170 vs 168 px), G-13, R2-3, R2-4.
There is no round 3 (PARITY_GATE «Round limit»): R2-1 and R2-2 are closed here with their fix and a test seen red
without the fix and green with it; the nits are fixed or written down below.

| id   | fix file:line                                            | test name                                                                                                                                      |
| ---- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| R2-1 | src/features/plantings/components/PlantingDrawer.tsx:563 | `src/test/plantingDrawerRanges.test.tsx` «R2-1: a kvartal of the same product keeps the range sort» (red before, green after)                  |
| R2-2 | src/features/plantings/components/PlantingDrawer.tsx:358 | «R2-2: after a section or kvartal change no answer of the old form shows» (red before, green after); «R2-2: a mode card click keeps the strip» |
| R2-3 | src/mocks/handlers/plantings.ts:621                      | mock only, not reachable from the UI (kvartal and orchard are read-only on edit); the PATCH now refuses a range variety of another product     |
| R2-4 | src/features/plantings/format.ts:33                      | doc comment moved back onto `formatRowRanges`; no behaviour                                                                                    |
| G-11 | src/features/plantings/components/PlantingRanges.tsx:185 | nit kept: the app box is `max-width:170px` as P:5042 says; why the prototype measures 168 px is not verified                                   |
| G-13 | docs/inventory/plantings-drawer-ranges.md (I-14 gap)     | nit written down: negatives refused at once (OQ-33 b), letter case of a typed sort ignored (QS-005)                                            |

R2-1 evidence: with `clearRangeSorts` on every parcel pick the test failed («Gala» gone after «Alma bağı · 2-ci
kvartal»); the clear now runs only when the product changes (parcel of another product, another product, another
orchard). The G-5 test still passes (Şaftalı kvartal clears).

R2-2 evidence: the section / kvartal test failed (the amber «ağac sayını yazın!» of the old form and f1k1's Fuji
segment stayed until the new answer). The answer now counts only when its request equals the form apart from the
ranges and the mode (`sameForm`); otherwise every range reads «avto —» and the strip is empty until the new answer. The
mode card test failed when the mode was part of that comparison (the strip went empty on a card click) and passes with
it left out, as the mode reads only the sapling stock. A change of the ranges alone still keeps the last strip while
the next answer loads, the stated rule of the figures (D2 I-16).

After the fixes, every control that reads the changed data was re-run live on the app at 1280 and 390
(`scripts/parity/a3-pd/ranges.mjs`, `ranges-save.mjs`, `ranges-phone.mjs`): unchanged against the round-2 results.
`npm run verify`: see the commit.
