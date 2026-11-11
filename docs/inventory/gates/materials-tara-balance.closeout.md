# Closeout: materials-tara-balance

Date: 2026-11-11
Result: closed

Round 2 (`materials-tara-balance.md`) failed on R2 G-17: the round 1 G-1 fix put the party sub on the name line with
`truncate`, so on a phone it was cut (Bakı 96 of 186 px). The sub now wraps beside the cut name (390: row 360 × 47, the
sub in full), as the prototype; the nits R2 G-18 (tag beside the name, test seen red), R2 G-19 (AN-90 cell) and R2
G-20 (the «harada» sum at +75 like the prototype, `src/features/materials/components/TaraBalance.tsx:390`) are fixed. Re-run: `materialsTaraBalance.test.tsx` (17
passed), `npm run verify`, `npm run e2e`, `scripts/parity/s3-b11/gate-balance-r2-app.mjs 390`,
`gate-balance-r2-dividers.mjs app`.

| id   | fix file:line                                                                                                             | test name                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| G-1  | `src/features/materials/components/TaraBalance.tsx:328` one-line party row (round 1 `09ed840`), the phone wrap in R2 G-17 | G-1: a party row keeps its sub on the name line (P:3063-3069)                                        |
| G-2  | `src/mocks/handlers/tara.ts` `types` in the types table order (`09ed840`), confirmed by round 2                           | G-2: the type filter lists the types in the types table order (P:11531, P:11571)                     |
| G-3  | `src/features/materials/components/TaraBalance.tsx` detail total as the header action (`09ed840`), confirmed by round 2   | G-3, G-9, G-10: the detail total sits on the header line; the «harada» sum below it; the .44 overlay |
| G-4  | `src/features/materials/store/useStockViewStore.ts` `taraSearch`, `taraTypeId` (`09ed840`), confirmed by round 2          | G-4: the place search and the type filter survive a farm switch and a tab change                     |
| G-5  | `docs/API_NEEDS.md` AN-90 balance and places fields (`09ed840`)                                                           | - (doc)                                                                                              |
| G-6  | `docs/inventory/materials-tara-balance.md` row cells and P:lines (`09ed840`)                                              | - (doc, guard)                                                                                       |
| G-17 | `src/features/materials/components/TaraBalance.tsx:328` the sub wraps, no `truncate`                                      | R2 G-17: the party sub wraps instead of being cut, so it reads in full on a phone (P:3066)           |

Nits kept in the report: G-7 (modal inner inset), G-8 (batches box colours), R2 G-18 fixed at
`src/features/materials/components/TaraBalance.tsx:105`.
