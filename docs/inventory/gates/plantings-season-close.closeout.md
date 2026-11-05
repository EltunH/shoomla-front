# Closeout: plantings-season-close

Date: 2026-11-06
Result: closed

Round 2 (`plantings-season-close.md`) left one bug (G-14, caused by the round 1 fix of G-6) and three risks; each closed by
the builder with a fix, a test seen red before it and green after, and the tables of the controls that read the changed
code re-run live (`gate-s1/r2-complete.mjs`, `r2-scroll.mjs`, `r2-others.mjs`, `spacing.mjs`, `dbl.mjs`, `link.mjs`).

| id   | fix file:line                                                                           | test name                                                                                       |
| ---- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| G-1  | src/shared/ui/Modal.tsx:103 (the `card` variant, round 1; the whole card scrolls, G-1b) | G-1b: the card scrolls as a whole, title and buttons with it                                    |
| G-2  | src/features/plantings/components/CloseSeasonDialog.tsx:221                             | G-2: a double click on a valid save closes the season once …                                    |
| G-3  | src/features/plantings/components/CloseSeasonDialog.tsx:38                              | G-3: money in the checks is whole manat                                                         |
| G-4  | src/features/plantings/components/CloseSeasonDialog.tsx:274                             | live gate-s1/measure.mjs (radius 9, 13px, no red frame), equal at 1280 and 390                  |
| G-5  | src/features/plantings/components/CloseSeasonDialog.tsx:202                             | live gate-s1/measure.mjs (44px, 13.5px), equal at 1280 and 390                                  |
| G-6  | src/features/plantings/components/CloseSeasonDialog.tsx:257                             | G-6: «İlk qeydi aç» opens the work entry over Əkmələr, the page stays                           |
| G-12 | src/mocks/handlers/plantings.ts:959                                                     | G-12: after a close the blocks keep the product order                                           |
| G-13 | src/features/field-work/components/FieldWorkView.tsx:113                                | G-13: the work entry opened over Əkmələr has «Tamamla» …                                        |
| G-14 | src/features/field-work/components/FieldWorkView.tsx:89                                 | G-14: a failed field-work read on «İlk qeydi aç» says so and closes; «Sezonu bağla» works again |
| G-15 | docs/inventory/plantings-season-close.md (rows I-22, I-23)                              | doc rows, no test                                                                               |

Nits left listed in the report: G-8 (about 20 ms of the last date's sales after a date change, not reproduced in jsdom),
G-9 (rule now in AN-140), G-10 (link line height), G-16 fixed (AN-138 / AN-139 / AN-140 rows have the six columns).
