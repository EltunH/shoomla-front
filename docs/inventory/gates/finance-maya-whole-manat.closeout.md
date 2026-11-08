# Closeout: finance-maya-whole-manat

Date: 2026-11-08
Result: closed

Round 2 (`finance-maya-whole-manat.md`) left two risks (G-6, G-4r) and a nit (G-7). The builder corrected the contract
note, the schema note, the test fixture and the inventory, and re-ran the Maya tests and the full suite.

| id   | fix file:line                                                                                               | test name                                                |
| ---- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| G-1  | src/features/finance/components/CostPriceView.tsx:636 (round 1: the carried part)                           | Maya: kvartal, fruit and attention money …               |
| G-2  | src/features/finance/components/CostPriceView.tsx:635 (round 1: 600 / ink)                                  | same (class check)                                       |
| G-3  | docs/API_NEEDS.md AN-135 (whole-manat figures)                                                              | none: api-need                                           |
| G-4  | docs/inventory/finance-maya-whole-manat.md (refs)                                                           | none: inventory                                          |
| G-6  | src/features/finance/schemas.ts:872 and AN-135 (every net figure named; the fixture's kvartal cost net too) | Maya: kvartal, fruit and attention money … (row «330 ₼») |
| G-4r | docs/inventory/finance-maya-whole-manat.md I-1, I-2, I-3 and the behaviour rows (refs)                      | none: inventory                                          |

Nits: G-5 fixed (edge tests), G-7 recorded in I-3 (no live state until the mock carries a per-kvartal carry-out, plan
row). Context C-3..C-7 unchanged (outside the slice).
