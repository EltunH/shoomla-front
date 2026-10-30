---
type: module
updated: 2026-10-30
tags: [module, finance, kassa]
---
# Finance

«Maliyyə» (finance): per-farm kassa (cash box) and cashbook, payments (`ÖD-`), Məsrəf (expense, `MS-`), Sərmayə
(capital expense, `SR-`), Gəlir (income: harvest sales `GS-`), Maya dəyəri (cost price per variety and season),
monthly salary (`MW-`), period lock, and in iteration 2 kassa count, inter-farm debts, Ziyan (loss) journal,
Göndərmələr (shipments) and Saxlama lotları (storage lots). Sixth module, after [[Materials and Stock]], whose
purchases, stocktake shortages and the [[Field Work]] wages already write finance events. Status row in
[[Module Status]]. Full spec: repo `docs/design/FINANCE_SPEC.md` (sections 0-11, 776 lines).

- Phase 17, started 2026-10-30 (owner «Düzgün struktur nədisə onla davam edək»: Finance before Materials 16h / 16i,
  [[Decision Log]] §1).
- **17a done**: spec written by a subagent and spot-checked (5 random prototype citations, scope citation). API needs
  AN-93..AN-117 ([[API Needs]]), owner questions Q50-Q53 built with their defaults (continuous mode,
  [[Open Questions]]).

- **17b done (repo 2ec0013)**: `src/features/finance` (`FinanceView`, `FinanceTabs`, `tabs.ts`, `permissions.ts`),
  `src/pages/FinancePage.tsx`, route `/finance`. Sub-tabs in `?tab=` (`income · opex · cash · cost-price` daily;
  `capex · shipments · storage-lots · write-offs` behind «Daha çox ▾»; Gəlir default, an active hidden tab stays in the
  row; switching replaces the history entry like the prototype). Header subtitle and primary per tab from the
  prototype maps (P:8536-8562: no primary on Maya / Ziyan, no subtitle on Ziyan); primary only for writers (Sahib,
  Mühasib), shown «tezliklə» until its form exists; «İxrac» «tezliklə» (AN-115). Lock chip from `GET
  /v1/farm-settings` `lockDate` (`farmSettingsSchema` + `useFarmLockDates` in farm-scope): «Dövr kilidi» / «Kilid:
  {tarix}» / «Kilid: bağ-bağ» in «Bütün bağlar» when farms differ; hidden on a failed read; disabled until 17n.
  Permissions: `canWrite` Sahib + Mühasib, `canPayWages` + Menecer, `canLock` Sahib. Mock kassa is now derived
  (`src/mocks/finance.ts`: categories `fc-{farm}-{key}`, `KS-` operations, `MS-` / `SR-` events, `cashBalance` =
  openings + operations ± paid events − «Nağd» / «Köçürmə» purchases, void / retro / owed move nothing; openings sized
  at seed time to 1 250 000 / 300 000 and the seed throws if it overspends; field-work wages join in 17g).
  `db.cashBalances` is gone; the purchase mock reads `cashBalance`. Parity 1280 / 390 equal (VISUAL_DIFF «Finance
  17b»); on the way [[PageHeader]] phone buttons were corrected for every page.

## Scope

Göndərmələr and Saxlama lotları are **in scope**: owner 2026-10-11, «Saxlama lotları və tara uçotu
soyuducu/çeşidləmə modulu deyil, saxlama xərcinin maya dəyərinə yığılmasıdır — scope daxilindədir» (product wiki
`Decisions.md:42`, `Product Overview.md:18`). Cold-room places, chambers and temperature stay out. Harvest sales are in
scope (backend PLAN-sales, built). The backend has no table design for lots, shipments or the Ziyan journal, so they
come in iteration 2 against mocks.

## Backend state (spec framing)

On `main`: manual Məsrəf / Sərmayə events (`/v1/finance/events`, lines with targets, `PAID · OWED · RETRO`), per-farm
kassa as a derived view (`/v1/accounts/cash`, cashbook with text search `q`), cash operations `KS-`
(`OPENING · CASH_IN · CASH_OUT · OWNER_WITHDRAWAL · TRANSFER`, `/v1/cash-operations`), R-01 `OVERDRAFT` 409 on every
cash out, voids (`…/cancel`, reason ≥ 3; auto rows only through their source), auto events from purchases `MA-`, field
work `Sİ-` («Əmək») and fuel `YN-`, payments `ÖD-` to parties / wages / employees with targets and FIFO, balances,
nisyə, receivable aging, sales `GS-`, monthly salary `MW-`, maya + seasons, R-52 period lock on every money write.
Not built: kassa count, inter-farm debt, payable aging, beh / avans, «Digər mədaxil», finance export, Ziyan journal,
lots, shipments, maya forecast, lock delegation, money-record date edit. Units: money integer qəpik; sale weight
`quantityGram`; maya `costPerKgE4`. The frontend never adds, splits, allocates or nets.

## Sub-tabs and roles

Sticky strip under the header (P:1392-1396): «Gəlir · Məsrəf · Kassa · Maya» always, «Sərmayə · Göndərmələr · Saxlama
lotları · Ziyan» behind «Daha çox ▾»; lock chip on the right («Dövr kilidi» / «Kilid: {tarix}»). Roles: Sahib full and
the only one who moves the lock; Menecer reads and pays only wage / employee debts (backend RBAC, Q3); Mühasib full
write except the lock; Baxış view; Aqronom and Operator do not see the module. Every finance reader sees money.

## Iteration split (spec section 8)

| Sub | Scope |
| --- | --- |
| 17b | Skeleton `features/finance`, sub-tab strip with «Daha çox», tab in the URL, lock chip read, mocks (kassa derived from records, still 1 250 000 / 300 000 qəpik) |
| 17c | Kassa read: section cards, kassa cards, cashbook (search, kind chips), movement detail |
| 17d | Balance sections: «Bu gün», Alacaq / Verəcək kənar, aging chips, party and nisyə modals |
| 17e | Payment modal (party / wage / employee), ÖD void; Menecer only wage rows |
| 17f | Kassa drawer (4 ops + «Açılış qalığı», Q52), KS void (Q53) |
| 17g | Məsrəf read: totals, salary banner, Veriləcəklər, category groups, detail, void |
| 17h | Məsrəf drawer: target lines, machine, persons, köhnə qeyd, late-season reason, preview |
| 17i | Sərmayə tab and drawer, «İlkin sərmayə» |
| 17j | Gəlir read: summary strip (Q50), Yerli / İxrac cards, product balance, other income, sales list |
| 17k | Gəlir drawer: sale, İxrac, past due with reason, beh, other income |
| 17l | Maya tab (plantings maya reads and season modals) |
| 17m | Monthly salary modal |
| 17n | Period lock modal + one shared 423 R-52 mapper |
| 17o-17s | Iteration 2 (mocked): kassa count + inter-farm debts, Ziyan, Göndərmələr, Saxlama lotları, export / date edit / forecast |

## Source contradictions found by the spec

Transfer void (3.09:79 says none, code voids); one payment receipt with targets (backend) vs one per record
(prototype); lock delegation and reason ≥ 5 (prototype, R-54) vs Sahib only and ≥ 3 (backend); past-due nisyə sale
with a reason (owner QS-057) vs 422 (backend); Yerli / İxrac vs `channelId`; Gəlir totals strip vs owner Q12 a (Q50);
cashbook and payment list merged (prototype D-22) vs separate (3.09, ⏳ C1); gap report says no kassa count but the
prototype added one 19.10; auto «Əmək» date work day (backend) vs today (prototype); zero-harvest season Ziyan (R-07d)
vs owner Q5 c; shipment finalise freezes figures vs no snapshot in season close; Sərmayə «Köhnə qeyd» allowed by the
backend, no button in the prototype; customer required on a cash sale (prototype) vs optional (backend); kassa
opening `OPENING` (backend) vs no such operation (prototype, Q52). Each is resolved in the sub-phase that builds it:
the prototype for UI, the backend for data and rules; a real conflict goes to [[Open Questions]].

## Next

17c: Kassa read - section cards, kassa cards (`GET /v1/accounts/cash`), cashbook (`/v1/accounts/cashbook`, `q`, kind
chips AN-105 mocked), movement detail; spec 2.3 and 8.1.
