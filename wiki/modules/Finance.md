---
type: module
updated: 2026-10-29
tags: [module, finance, accounts]
---
# Finance

«Maliyyə» (finance + accounts): income (`GS-` sales), expenses (`MS-`), capex (`SR-`), per-farm kassa (`KS-`),
payments (`ÖD-`) with debts and balances, monthly salaries (`MW-`), maya (cost price) and the period lock. Sixth
module, after [[Materials and Stock]], which already writes into it (purchases `MA-`, purchase beh `ÖD-`, transfer
debts `TR-`, stocktake shortages). Status row in [[Module Status]]. Back to [[index]].

- Phase 17, started 2026-10-29 (owner «Tövsiyyə etdiyinlə davam edək» on the recommendation Finance next).
- **17a done (repo 77adf6d)**: spec `docs/design/FINANCE_SPEC.md` over two cited extracts made in parallel by
  subagents and spot-checked: `FINANCE_PROTOTYPE.md` (every tab, form, text and the ~45 figures the prototype computes,
  `P:` lines) and `FINANCE_BACKEND.md` (built state, endpoints with roles, request / response names, rules and errors,
  20 contradictions). API needs AN-93..AN-113 ([[API Needs]]); owner question Q50 ([[Open Questions]]).

## Scope

| Part | Decision |
| --- | --- |
| Tabs Gəlir, Məsrəf, Kassa & Balanslar, Maya, Sərmayə | build (tab bar «Gəlir · Məsrəf · Kassa · Maya» + «Daha çox») |
| Ziyan | Q50 (default: iteration 3 against mocks, AN-110) |
| Göndərmələr, Saxlama lotları and their form pieces | never built (MVP: no cold storage / post-harvest logistics, [[Working Rules]] 4) |
| İxrac / CSV | «tezliklə» (AN-108) |

Roles: Sahib and Mühasib write; Menecer sees the module (Q3) and may only pay wage / employee debts (backend); Baxış
reads; Aqronom and Operator have no finance. The prototype has no Menecer entry; Q3 settles it.

## Backend state

`main` = `62ba099` (2026-10-14): MS-/SR-, KS-, R-01, ÖD- + balances, GS- sales, receivable aging + nisyə, cashbook
search, maya + seasons, MW- salary, machine / fuel links, R-52 lock, alerts, dashboard (FINANCE_BACKEND 1.1). Not built:
kassa sayımı, owner equity, inter-farm net, payable aging, sale beh, exports, Ziyan, income kinds, R-53, QS-029
low point, event filters, «İlkin sərmayə», record date fix. Response names mostly (inferred) until `openapi.json`.

## Key decisions (spec section 5)

Backend wins on the data model: salary series `MW-` (prototype `MS-`), server doc numbers, one ÖD with `targets[]`
(prototype one ÖD per record), no past nisyə due date, per (party, farm) balances. Prototype wins on the UI: one cash
journal including ÖD rows (AN-111), every prototype figure shown from a backend read or a mocked preview (AN-93..AN-98).

## Iteration split (spec section 8)

| Sub | Scope |
| --- | --- |
| 17b | skeleton, tab bar, lock chip read, MSW ledger, roles |
| 17c-17e | read: Məsrəf, Sərmayə + Gəlir, Kassa & Balanslar |
| 17f-17j | write: void + detail, Məsrəf / Sərmayə drawers, Kassa drawer + count, payments, Gəlir drawer |
| 17k-17n | salaries, Maya tab, period lock, Ziyan (Q50) |

## Next

17b: `features/finance` skeleton and the MSW ledger (spec section 7: one ledger shared with the materials and field-work
mocks, cash balance derived from it). Source: repo `task_plan.md` phase 17, `docs/design/FINANCE_SPEC.md`.
