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

16b: feature skeleton and MSW mocks. Source: repo `task_plan.md` phase 16, `docs/design/MATERIALS_SPEC.md` 8.
