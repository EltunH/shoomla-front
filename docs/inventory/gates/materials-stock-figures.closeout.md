# Closeout: materials-stock-figures

Date: 2026-11-10
Result: closed

Round 2 (`materials-stock-figures.md`) failed on two risks and no bug: G-8 (the G-4 test could not fail for its unit-price
half) and G-9 (I-15 status). The builder fixed both, corrected the inventory references (nits G-10 .. G-12) and re-ran
`src/test/materialsStockFigures.test.tsx` (5 passed) and `npm run verify`.

| id  | fix file:line                                                                                                                                                                  | test name                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| G-1 | filed: api-need AN-172 (inventory I-9), accepted by round 2                                                                                                                    | none: filed                                                                     |
| G-2 | fixed in round 1 (`StockView.tsx`, lines as the backend returns them, Q40 a), confirmed by round 2                                                                             | I-4, I-5, I-7: Yararsız lines name their place … no merge (Q40 a)               |
| G-3 | filed: api-need AN-87 (inventory I-6), accepted by round 2                                                                                                                     | none: filed                                                                     |
| G-4 | fixed in round 1 (`src/mocks/handlers/materials.ts:356`, `:403`); the test completed by G-8                                                                                    | G-4: a role without money gets neither the banner count nor the line unit price |
| G-8 | `src/test/materialsStockFigures.test.tsx:111` (a priced line `dsp-priced` in the operator's farm); red with the `:403` mask removed («expected 700 to be null»), green with it | G-4: a role without money gets neither the banner count nor the line unit price |
| G-9 | `docs/inventory/materials-stock-figures.md` I-15: `api-need` AN-80 (was `n-a` citing a missing audit row)                                                                      | none: doc-only                                                                  |

Nits kept in the report: G-5 (fixed), G-6 (rows added), G-7 (land mutations do not refresh the materials queries), G-10
(back-dated Ziyan order, noted on I-8), G-11 (the dialog after all rows are priced, noted on I-9), G-12 (references,
fixed).
