# Closeout: materials-field-group

Date: 2026-11-11
Result: closed

Round 2 (`materials-field-group.md`) failed on G-6 (bug) and G-11 (risk). G-6: a plain trellis norm line over several
row groups is now one record at the kvartal place (P:13152-13160, AN-128), a custom line with typed rows names them even
over every row (P:13167-13168), and the seed Gripler record names its rows (DoD 5). G-11: owner Q40 answered (a) «one
row per batch», so the field group lists one place line per stored record (the backend still sums the row). Nits G-12
(a duplicate refresh after a NEW planting, made dead by G-7) and G-13 (AN-80 «{N} yer» wording) fixed. Re-run:
`materialsFieldGroup.test.tsx` (12 passed), `npm run verify`, `npm run e2e`, `scripts/parity/s3-b9/app.mjs` at 1280.

| id   | fix file:line                                                                                                                                 | test name                                                                                                    |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| G-1  | `src/mocks/handlers/materials.ts:347` section place (`9e337f6`), confirmed live by round 2                                                    | G-1: a planting on a section is its own place «… · {n}-ci seksiya» (P:7510)                                  |
| G-2  | `src/mocks/handlers/materials.ts:315` records at 0 kept (`9e337f6`), confirmed live by round 2                                                | G-2, G-3: a field record at 0 stays and counts; the backend merges places and sums them                      |
| G-3  | `src/mocks/handlers/materials.ts:362` the backend sums the row; places one per record since R2 G-11                                           | R2 G-11: each field record is its own place line (owner Q40 a «one row per batch»), the backend sums the row |
| G-6  | `src/mocks/parcelPreview.ts` plain norm lines merged over the row groups, typed custom rows `rowsExplicit`; seed `src/mocks/db.ts` Gripler    | R2 G-6: a norm line over two row groups is one record without rows; typed custom rows always name them       |
| G-7  | `src/features/plantings/api/usePlantingMutations.ts:31`, `src/features/land/api/useParcelMutations.ts` (`9e337f6`), confirmed live by round 2 | G-7: a planting write refreshes the field rows (P:7508-7511)                                                 |
| G-11 | `src/mocks/handlers/materials.ts:362` one place line per stored record (owner Q40 a)                                                          | R2 G-11: each field record is its own place line (owner Q40 a «one row per batch»), the backend sums the row |

Nits kept in the report: G-10 (a spaces-only search shows «Təmizlə», older code).
