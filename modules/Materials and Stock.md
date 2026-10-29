---
type: module
updated: 2026-10-29
tags: [module, materials, stock]
---
# Materials and Stock

«Materiallar & Anbar» (materials and stock): per-orchard stock in three states (Anbarda, Sahədə işlək, Yararsız),
batches with FIFO value, purchases (`MA-`), stocktakes, disposals, bulk retro price, transfer (`TR-`) and tara.
Fifth module, after [[Field Work]], which already reads its batches (`GET /v1/materials/batches`, AN-61). Feeds
Finance (maya from FIFO values). Status row in [[Module Status]].

- Phase 16, started 2026-10-29 (owner «davam edək» on the recommendation: MVP-1, feeds Finance).
- **16a done (repo fa7e866)**: spec `docs/design/MATERIALS_SPEC.md` (sections 0-11), API needs AN-78..AN-91 (see
  [[API Needs]]), owner questions Q39-Q49 with defaults proposed, not yet applied (see [[Open Questions]]).

- Owner answers 2026-10-29: Q39-Q46, Q49 as recommended (Operator view only; one row per batch; no «Yararsız» in
  the purchase drawer; «Sahədə işlək» card «tezliklə»; stocktake reason on a typed difference; price required for
  cash; purchases listed and voided in Finance; spent unpriced batches in the bulk price list; tara in iteration 3).
  Q47: «Bütün bağlar» shows the org total, view only; writes need one farm (prototype P:9374) - AN-92. Q48 withdrawn:
  the prototype settles it (category chosen in Registry -> Materials «Kateqoriya», Task 15b, P:7953); backend gap
  AN-79.
- **16b done (repo 09201c5)**: `src/features/materials` (schemas with nullish money keys, api + hooks, permissions),
  `src/pages/MaterialsPage.tsx`, mocks `src/mocks/materials.ts` (MA-001..MA-009, MA-006 void, disposals, kassa
  balances, system materials) and `src/mocks/handlers/materials.ts` (stock, summary, batches - moved from the field
  work handler -, disposals, purchases + preview, idempotent on `clientUuid`). Header «İxrac» / «Alış» and segment
  «Tara» shown «tezliklə»; read-only banner for Operator. A purchase also refreshes the field-work batch picker
  (`fieldWorkKeys.stock`). New shared helpers: `apiAllPages`, `signalOption` (`shared/api`), mock `seesMoney`
  (`mocks/session.ts`). Field work may spend INVENTORY batches (posts, wire) like the prototype, which excludes only
  saplings (P:14719).
- **16c done (repo 3fa6e69)**: `components/StockView.tsx`, `StockGroup.tsx` - category cards (state counts per
  category from the summary), value strip, state cards («Sahədə işlək» «tezliklə»), unpriced banner (button in 16f),
  client search (folds I / İ / ı and NBSP; the backend has no text filter, AN-80), Anbarda / Yararsız groups with
  batch and disposal lines. «Bütün bağlar»: reads without `farmId`, farm name per row (AN-92 mock). Texnika / Aqreqat
  cards «tezliklə» (V2 mirror moved to iteration 2). The field-work batch key lives under `materialKeys`, so a
  purchase and a completion refresh each other (field work imports materials, never the reverse). `formatQuantity`
  is in `shared/lib/format`. Measured at 1280 / 390 against the prototype: repo VISUAL_DIFF «Materials 16c».

## Backend state (spec framing)

The `materials` branch (M-1..M-16, M-5b) is on `main` since 2026-09-25: catalogue, purchase `MA-` (cash / bank /
credit / «köhnə qeyd»), list, detail, void, stock read, batch read, bulk price override, disposals, single-step
stocktakes, sapling take. R-52 lock and W5 machinery / fuel are on `main` too. Not built: transfer `TR-`, the
«Sahədə işlək» state, tara, beh, stock export, a multi-farm stock total.

## Iteration split (spec section 8)

| Sub | Scope |
| --- | --- |
| 16b | Skeleton `features/materials`, mocks, header «Alış», segment («Tara» «tezliklə»), one farm required (Q47) |
| 16c | Category cards, value strip, state cards, unpriced banner, search, Anbarda / Yararsız groups |
| 16d | Purchase drawer incl. «Köhnə qeyd», persons, credit due date; «Xərc», kassa line, overdraft from a mocked preview (AN-81) |
| 16e | Roles (Q39: Operator view only), docs, wiki |
| 16f-16i | Iteration 2: bulk price + lock flag, stocktake with preview, transfer (mocked), beh + payer list |

Iteration 3: «Sahədə işlək» rows and orphan modals (AN-87), Tara (AN-90), stock export (AN-89).

## Not verified (spec section 10)

Purchase / stock / disposal response field names (no `openapi.json`); R-53 cash permission on `paidById`; who reads
`GET /v1/stock-disposals`; masked money as `null` vs absent key (schemas accept both).

## Next

16d: purchase drawer (material, quantity, price, tip, payment incl. «Köhnə qeyd», persons, credit due date,
supplier, date) with «Xərc», kassa line and overdraft from the mocked purchase preview (AN-81). Source: repo `task_plan.md` phase 16, `docs/design/MATERIALS_SPEC.md` 8.
