# Closeout: fieldwork-piece-detail

Date: 2026-11-08
Result: closed

Round 2 (`fieldwork-piece-detail.md`) left two bugs (G-4 part, G-16) and one risk (G-15). The builder fixed each with a
test seen red before the fix where there is behaviour, re-ran the block measures (`gate-piece/app.mjs`, `r2.mjs`) and the
tests (`fieldWork.test.tsx` 63).

| id   | fix file:line                                                                                                                                     | test name                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| G-1  | src/features/field-work/components/PiecePayBlock.tsx (round 1: 6 under the strip = 18 under the header)                                           | live gate-piece/r2.mjs: header→block 18                                                |
| G-2  | src/features/field-work/components/EntryDetailDialog.tsx:113 (round 1: plan / fact 16 below the block)                                            | live r2.mjs: 16                                                                        |
| G-3  | src/features/field-work/components/PiecePayBlock.tsx:22 (round 1: 3px gaps)                                                                       | live r2.mjs: cell 75                                                                   |
| G-4  | src/features/field-work/components/PiecePayBlock.tsx:120 (10 / 10 gaps, label column min-width 0)                                                 | live r2.mjs at 390 pending: bar 87                                                     |
| G-5  | src/features/field-work/components/PiecePayBlock.tsx (round 1: split label 6, name min 120)                                                       | live r2.mjs                                                                            |
| G-6  | src/features/field-work/components/PiecePayBlock.tsx (round 1: completion rows)                                                                   | FW-04 G-6: a completed line shows the rows typed at completion                         |
| G-7  | src/features/field-work/components/PiecePayBlock.tsx:160 (round 1: the finance line)                                                              | FW-04 G-7: the finance line …                                                          |
| G-8  | src/features/field-work/components/PiecePayBlock.tsx (round 1: masked amounts, no formula)                                                        | FW-04 G-8: a role without the money sees no amounts                                    |
| G-9  | src/features/field-work/components/PiecePayBlock.tsx (round 1: rows keyed by position)                                                            | live eachDup: no console error                                                         |
| G-10 | src/features/field-work/components/EntryDetailDialog.tsx:87 (round 1: 85vh cap)                                                                   | live r2.mjs: max-height 765                                                            |
| G-11 | src/test/fieldWork.test.tsx (round 1: tests for the states)                                                                                       | FW-04 G-11 (2)                                                                         |
| G-15 | src/mocks/handlers/fieldWork.ts:227 (the wage doc is the next Məsrəf / Sərmayə number, before the driver's; the expense list names the row by it) | FW-04 G-15: the wage doc number is a new Məsrəf number (red: MS-002 was a seed number) |
| G-16 | src/features/field-work/components/PiecePayBlock.tsx:25 (the sub line always rendered)                                                            | live r2.mjs at 390: cell without a sub 61                                              |

Open nits, kept as listed in the report: G-12 (money with thousands separators per PATTERNS.md), G-14 (`controlSize` prop
warning in the complete dialog, outside FW-04), G-17 (the «KİM» wage card has no doc number, outside FW-04), G-18 (en
plurals «1 rows», «sum of 1 workers»), G-19 (fixed: row I-6 has its gap cell).
