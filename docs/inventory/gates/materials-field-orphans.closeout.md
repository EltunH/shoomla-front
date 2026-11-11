# Closeout: materials-field-orphans

Date: 2026-11-11
Result: closed

Round 2 (`materials-field-orphans.md`) failed on G-1 (a move within 0.004 of the whole left a 0,00 record behind),
G-13 (the AN-87 row still split into seven cells: a «|» inside a code span) and the new risk R2 G-18 (no unpriced
orphan in the seed). Each fixed with a red / green test or in the doc; the nits R2 G-17 and G-15 fixed; G-16 filed as
owner question Q84. Re-run: `materialsFieldOrphans.test.tsx` (13 passed), `npm run verify`, `npm run e2e`,
`scripts/parity/s3-b9/app-orphan.mjs` at 1280 and 390.

| id   | fix file:line                                                                                                      | test name                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| G-1  | `src/mocks/handlers/materials.ts` the whole record moves within 0.004 of it (round 1 `c7d6323`, round 2 tolerance) | R2 G-1: a move within 0.004 of the whole takes the whole record (P:10255, P:10273)                 |
| G-13 | `docs/API_NEEDS.md` AN-87 row: no «                                                                                | » inside it (6 cells), `source FIELD`                                                              | - (doc) |
| G-18 | `src/mocks/db.ts` Gripler rows 1–85 of 84, unpriced                                                                | R2 G-18: an unpriced orphan stays reachable: Gripler names no value                                |
| G-2  | `src/mocks/handlers/materials.ts` loss into «Yararsız» (`c7d6323`), confirmed live by round 2                      | G-2, G-3, G-4: a loss shows in «Yararsız» at its place and writes one Ziyan row as a manual record |
| G-3  | `src/mocks/handlers/finance.ts:828` one Ziyan row (`c7d6323`), confirmed by round 2                                | G-2, G-3, G-4: a loss shows in «Yararsız» at its place and writes one Ziyan row as a manual record |
| G-4  | `src/mocks/handlers/finance.ts:855` manual record (`c7d6323`), confirmed by round 2                                | G-2, G-3, G-4: a loss shows in «Yararsız» at its place and writes one Ziyan row as a manual record |
| G-5  | `src/features/materials/components/StockGroup.tsx:103` flex-none (`c7d6323`), measured by round 2                  | - (style, measured live 390)                                                                       |
| G-6  | `src/features/materials/components/FieldOrphanDialog.tsx` number reading (`c7d6323`, R2 G-17)                      | R2 G-17: «.5» and «5.» read as numbers; 0.004 or less moves nothing; «120.0041» is over            |
| G-12 | `src/mocks/db.ts` Anker priced (`c7d6323`), confirmed live by round 2                                              | G-12: the seed orphan has a price: the loss names the full value (P:10295-10296)                   |

Nits kept in the report: G-10 (shared dialog chrome, bold parts, heights), G-11 (one toast), G-19 (one line per record,
owner Q40 a).
