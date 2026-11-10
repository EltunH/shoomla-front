# Closeout: finance-shipment-lot-rows

Date: 2026-11-11
Result: closed

Round 2 (`finance-shipment-lot-rows.md`) failed on one risk, R2-1: a load without a live lot took the sale year where
the prototype takes the crop season holding the sale date (P:12511 `_sIso`, P:7265 `seasonAt`). Fixed with a red / green
test; AN-171, AN-112 and inventory I-8 state the rule. Nits N-1 (mock and schema comments, the wiki AN-171 row) and
N-2 (inventory references) fixed. Re-run: `financeShipmentLotRows.test.tsx` (10 passed), `npm run verify`, `npm run e2e`,
`scripts/parity/s3-b8/app-card.mjs` at 1280.

| id   | fix file:line                                                                                                         | test name                                                                                     |
| ---- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| G-1  | `src/features/finance/records.ts:120`, `:137` PAY «100%» on lot / rest rows (`9f53606`), confirmed live by round 2    | G-1: a lot row or the rest row without a maya still shows PAY «100%» (P:16214)                |
| G-2  | `src/mocks/handlers/finance.ts:3400` crop season of the earliest lot (`9f53606`), confirmed live by round 2           | G-2: a lot dated outside every season leaves the load in the sale year (P:12511)              |
| G-3  | `docs/API_NEEDS.md` AN-171 contract (`9f53606`); season rule corrected with R2-1                                      | - (doc)                                                                                       |
| R2-1 | `src/mocks/handlers/finance.ts:3400` the season at the earliest live lot date, else the sale date, then the sale year | R2-1: a load without a live lot takes the crop season holding its sale date (P:12511, P:7265) |

Nits kept in the report: none open (G-4, G-5, G-6 closed in round 1).
