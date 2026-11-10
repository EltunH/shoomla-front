# Closeout: finance-income-drawer-stock

Date: 2026-11-10
Result: closed

Round 2 (`finance-income-drawer-stock.md`) failed on one risk and no bug: G-11, three inventory rows the guard would
refuse. Every risk of both rounds was inventory or doc work; no behaviour changed after the build `3e784c1`, so each is
closed with its doc fix and the existing tests of `src/test/financeIncomeStock.test.tsx` (8 passed) re-run, plus
`npm run guards` and `npm run verify`.

| id   | fix file:line                                                                                                                                        | test name                                                            |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| G-1  | `docs/inventory/finance-income-drawer-stock.md` I-20 deferred, owner question Q78 (`MORNING_QUESTIONS.md`, default b), accepted by round 2           | I-11, I-12: «Digər məhsul…» shows only the free-name warning …       |
| G-2  | I-1 lot remainder rule, `src/features/finance/schemas.ts:846`, AN-122 (`97b3898`); mock note `src/mocks/handlers/finance.ts:1877` (round 2 G-12)     | I-1, I-3, I-4: a sort with own open lots adds « — bunun …»           |
| G-3  | I-19 api-need AN-111 (`97b3898`), confirmed by round 2                                                                                               | none: doc-only                                                       |
| G-4  | rows I-21 (built), I-22, I-23 (api-need AN-111) (`97b3898`), confirmed by round 2                                                                    | none: doc-only (I-21 existing over-line tests in `finance.test.tsx`) |
| G-5  | I-16 cites P:15674 and the R-26 / R-53 reason (`97b3898`), confirmed by round 2                                                                      | none: doc-only                                                       |
| G-11 | `docs/inventory/finance-income-drawer-stock.md` I-14 P:7888-7889, P:15414; I-15 `IncomeDrawer.tsx:209`; I-18 `src/features/finance/permissions.ts:9` | none: doc-only (`npm run guards` inventory check green)              |

Nits kept in the report: G-6 .. G-8, G-10 (fixed), G-9 (decimals below 1 t, not reachable with the mock), G-12 (comment
added), G-13 (P:lines fixed).
