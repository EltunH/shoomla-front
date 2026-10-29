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

- **17b done (repo 8564ce8)**: `src/features/finance` (schemas with the R-24 payment state as AN-93, `financeApi.events`
  paged with `meta` for server counts, permissions), `pages/FinancePage`, route `/finance` built. `FinanceView`: header
  «Maliyyə» with the tab subtitle (none on Maya / Ziyan, as the prototype renders), «İxrac» and the create button
  «tezliklə»; sticky `FinanceTabBar` («Gəlir · Məsrəf · Kassa · Maya» + «Daha çox ▾» with Sərmayə, Ziyan; a picked more
  tab stays visible; `?tab=` with `replace`); lock chip from `farm-settings.lockDate` (R-52, exact name), hidden until
  every farm answered, «Kilid: bağ-bağ» when farms differ (one read per farm until AN-105). Mock: `db.financeEvents`
  (MS-, MW-, SR-, GS- seeds) plus purchase rows derived from `db.purchases`; `GET /v1/finance/events` with kind,
  payment, status, date filters. Shared mock helpers `paged` and `scopedFarms`. Tab bar identical to the prototype at
  1280 / 390 (repo VISUAL_DIFF «Finance 17b»).

- **17c done (repo 985f618)**: Məsrəf tab (`components/ExpensesTab.tsx`, `ExpenseCards`, `PayablesStrip`,
  `EventGroup`): «Ümumi məsrəf» + year select (default this year, `?year=all`), «Aylıq maaşlar» card (banner from the
  backend counts; «Maaş hesabla» / «İşçi əlavə et» «tezliklə»), «Veriləcəklər» (top 5 by amount, «+N tərəf · X —
  hamısına bax», late badge, `ListWide` 640px modal with server search), filters in the URL (`q`, `status`,
  `category`, `from`, `to`; status options map to `state` / `status` / `payment`), result chip = backend `count`,
  groups «Ödəniləsilər» (writers only, `open=true&order=asc`, open rest + «qismən» note) and «Bütün məsrəflər»
  (`open=false` for writers; total = all confirmed, unfiltered, like the prototype), 10 rows then +25 via infinite
  query. Status badge from `eventStatus.ts`. Mocks AN-95 summary, AN-96 payables (party debts only); finance reads
  `staleTime: 0` because purchases and field work feed them. Phone tables: prototype ≤820px rule. Found: main chunk
  500.56 kB (lazy-load `en` locale, follow-up).

## Scope

| Part | Decision |
| --- | --- |
| Tabs Gəlir, Məsrəf, Kassa & Balanslar, Maya, Sərmayə | build (tab bar «Gəlir · Məsrəf · Kassa · Maya» + «Daha çox») |
| Ziyan | iteration 3 against mocks (AN-110), owner Q50 a (2026-10-29) |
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

17d: Sərmayə tab (cards incl. «İlkin sərmayə» AN-112, filters, table) and Gəlir tab (sales summary, channels, product
balance, filters, table). Source: repo `task_plan.md` phase 17, `docs/design/FINANCE_SPEC.md` 2.1, 2.5, 8.1.
