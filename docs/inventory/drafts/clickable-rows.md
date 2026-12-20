# Inventory: cross-screen - clickable rows (Phase CR, 2026-12-20)

Status: draft
Scope: owner bug 2026-12-20 (screenshot): on «Bağlar & Torpaq» at 1280 a click on a kvartal row outside its name
opened nothing. The prototype puts `onClick` and `cursor:pointer` on the whole row. Audit of every list whose prototype
row / card is clickable, then the same fix.
Prototype: P:795-811 (land ledger row), P:10866-10878 (`buildLedgerRow` `rowStyle` / `select`); the other lists in the
audit table below.
Map: `wiki/prototype/Land Orchards Logic.md:131` and the maps named in the audit table.
Gate: docs/inventory/gates/clickable-rows.md

Lesson (2026-12-20): «row is clickable» is not «row has a link». A test and a gate click a part of the row that is not
the name link or a control of its own (a number cell, a badge, the chevron), with real hit testing (Playwright
`page.mouse.click` at the cell centre; jsdom has no layout, so a stretched link cannot be checked there).

Fix pattern (already used in `ParcelPlantingList.tsx:162`, `AlertRow.tsx:125`): the row is `relative cursor-pointer`,
its name link / button gets `after:absolute after:inset-0`, so it stays the one interactive element of the row (no
nested controls, Enter and a middle click keep working); an inner control of its own sits above it (`relative z-10`).

## CR1 - land ledger (1280)

| id   | element                                  | prototype            | status | ref                                                |
| ---- | ---------------------------------------- | -------------------- | ------ | -------------------------------------------------- |
| CR-1 | ledger row click outside the name        | P:796, P:10876-10877 | built  | src/features/land/components/ParcelTable.tsx:100   |
| CR-2 | ledger row cursor pointer (every cell)   | P:10876              | built  | src/features/land/components/ParcelTable.tsx:92    |
| CR-3 | same under «Bütün bağlar» (view only)    | P:10598, P:796       | built  | src/features/land/components/ParcelTable.tsx:100   |
| CR-4 | phone card list (390), whole card a link | P:840                | built  | src/features/land/components/ParcelCardList.tsx:98 |

Behaviour table

| row  | input / action                                                                   | prototype result                                           | P:line         | test                                                                                             |
| ---- | -------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------ |
| CR-1 | mouse click at the centre of the tenure / trees / chevron cell of «2-ci kvartal» | the kvartal detail opens                                   | P:796, P:10877 | e2e/land.spec.ts «a click anywhere on a ledger row» (red 2026-12-20: cursor auto, no navigation) |
| CR-2 | computed cursor of those cells                                                   | pointer                                                    | P:10876        | same test                                                                                        |
| CR-1 | Tab to the name link, Enter                                                      | n-a in the prototype (div, no keyboard); app: detail opens | -              | same test                                                                                        |
| CR-3 | `teskilat@`, «Bütün bağlar», click the area cell of the first row                | the detail, view only                                      | P:10598        | e2e/land.spec.ts «under «Bütün bağlar»» (red 2026-12-20)                                         |

## Audit (all lists)

Filled from `docs/inventory/drafts/clickable-rows/*.md` (one per screen group).
