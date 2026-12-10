# Closeout: oc-owner-answers

Date: 2026-12-10
Result: closed

Round 2 (`oc-owner-answers.md`, «## Round 2») passed (0 bug, 0 risk, 3 nit). The guard reads the report's last
«Overall:» line, which is round 1's «Overall: 0 bug, 1 risk, …», so it asks a closeout row for the round 1 risk G-1;
the three round 2 nits are closed here as well with a fix (and a test where behaviour changed).

The inventory stays in `docs/inventory/drafts/`: its rows use OC- ids instead of the `I-n` rows
`scripts/check-inventory.mjs` reads and fourteen rows have no prototype P:line (owner answers), so it cannot be
`complete` under the guard as written (see the builder's report).

| id   | fix file:line                                                                                                                                                                         | test name                                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1  | src/mocks/handlers/finance.ts:3553 `salaryRowDto` reads the month sheet's came / closed-work days (commit 06c99410)                                                                   | src/test/phaseOcFinance.test.tsx «OC gate G-1: the mock salary rows carry the month attendance and closed-work days»                                                  |
| R2-1 | doc fix: src/features/finance/components/IncomeDrawer.tsx:157 JSDoc cites P:15651 (`giPhiStr`) (commit eb171af6)                                                                      | doc fix, no test                                                                                                                                                      |
| R2-2 | doc fix: inventory OC-1a `az.json:5072` (`attended_one`), OC-7d `az.json:653` (`namePlaceholder`), re-checked after the closeout locale edits                                         | doc fix, no test                                                                                                                                                      |
| R2-3 | src/features/finance/components/ExpenseCards.tsx:94 keeps the chosen month; src/features/finance/components/SalaryDialog.tsx:127 `onMonthChange` (P:12051, P:11962) (commit eb171af6) | src/test/phaseOcFinance.test.tsx «OC gate R2-3: the chosen month survives a close and reopen (P:12051, P:11962)» (red: «Expected the element to have value: 2026-10») |

Live runs (own script `scripts/parity/gates/agv/closeout/oc-r2-3.mjs`, MSW mock :5173, outputs `out/oc-r2-3-1280.json`,
`out/oc-r2-3-390.json`, gitignored): month 2026-10 + Escape → closed, no ask, reopen 2026-10; 2026-09 + outside click →
closed, no ask, reopen 2026-09; a cleared «Ay» is ignored, reopen 2026-09; both widths. Leaving Maliyyə and coming back
reopens on 2026-12 (1280); at 390 the script found no visible nav link, so that step is not verified at 390. Inventory
rows OC-1d, B23 .. B25.
