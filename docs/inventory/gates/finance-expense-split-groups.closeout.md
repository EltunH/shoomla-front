# Closeout: finance-expense-split-groups

Date: 2026-11-10
Result: closed

Round 2 (`finance-expense-split-groups.md`) failed on one risk and no bug: G-8, a product with no season row was left
out of a group line in the Maya, where the prototype gives it a virtual open season (P:7262-7266). Fixed with a red /
green test; the round 1 G-1 test now uses a season that does not cover the date. Re-run: `financeExpenseGroups.test.tsx`
(9 passed), `npm run verify`, `npm run e2e`, the app script `scripts/parity/s3-b6/app.mjs` at 1280 and 390.

| id  | fix file:line                                                                                                    | test name                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| G-1 | `src/mocks/handlers/finance.ts:1236` `expandLine` member rule (round 1 `efbd732`), confirmed by round 2          | G-1: a group line goes to every member with a season on the record date by area; a sort goes to all of them |
| G-2 | `src/features/finance/components/ExpenseDrawer.tsx:312` group count and sorts with archived kvartals (`efbd732`) | G-2: the group count and sorts read the archived kvartals too; the list offers only active ones             |
| G-8 | `src/mocks/handlers/finance.ts:1218` `inSeasonOn`: a product with no season row is in a virtual open season      | G-8: a product with no season at all counts as in season (virtual season, P:7262-7266)                      |

Nits kept in the report: G-3 .. G-6 (fixed in round 1), G-7 (the Maya explain names «Kvartal 2», the prototype «2-ci
kvartal»; older code), G-9 (the Sərmayə drawer group count is still active-only, P:15864), G-10 (the app Maya drops an
archived kvartal, the prototype keeps its row, P:7884).
