# Closeout: finance-ziyan-export

Date: 2026-11-10
Result: closed

Round 2 (`finance-ziyan-export.md`) left two bugs (R2-1, R2-2) and two nits. The builder fixed all four with tests seen
red before the fix and re-ran `gate-export-r2-app.mjs` at 390 (the header «İxrac» 83 wide on every tab, title «Bu tabın
hesabatını CSV kimi çıxar», Maya → `maya`, Ziyan → `ziyan` with hint = journal = file), the export tests (8) and the
full suite.

| id   | fix file:line                                                                          | test name                                                                       |
| ---- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| G-1  | src/features/finance/components/FinanceView.tsx (round 1: the header opens the drawer) | G-1: the header «İxrac» on the Ziyan tab opens the drawer …                     |
| G-2  | src/features/exports/components/ExportDrawer.tsx (round 1: `staleTime 0`)              | G-2, G-7: the count is read again on every open …                               |
| G-3  | src/mocks/handlers/exports.ts (round 1: trees grouped like `thou`, P:8847)             | G-2, G-7 … G-3, G-4: file quantities as the prototype                           |
| G-4  | src/mocks/handlers/exports.ts (round 1: raw quantities)                                | G-2, G-7 … G-3, G-4: file quantities as the prototype                           |
| G-5  | docs/inventory/finance-ziyan-export.md I-12 (api-need AN-115, the audit line)          | none: api-need AN-115                                                           |
| R2-1 | src/features/finance/components/FinanceView.tsx (`maya` on the Maya tab, P:17129)      | R2-1, R2-3: the header «İxrac» opens «Maya dəyəri cədvəli» on the Maya tab …    |
| R2-2 | src/features/finance/components/FinanceView.tsx (`max-md:grow-0! max-md:basis-auto!`)  | R2-2: the header «İxrac» does not stretch on a phone when it is the last action |

Nits fixed: R2-3 (the header title, P:17128), R2-4 («Sətirlər sayılır…» in `text-muted` for AA contrast).
