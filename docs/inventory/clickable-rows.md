# Inventory: cross-screen - clickable rows (Phase CR, 2026-12-20)

Status: complete
Ids: I-n here = CR-n in commits, progress and the gate report.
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

| id  | element                                  | prototype            | status | ref                                                |
| --- | ---------------------------------------- | -------------------- | ------ | -------------------------------------------------- |
| I-1 | ledger row click outside the name        | P:796, P:10876-10877 | built  | src/features/land/components/ParcelTable.tsx:100   |
| I-2 | ledger row cursor pointer (every cell)   | P:10876              | built  | src/features/land/components/ParcelTable.tsx:92    |
| I-3 | same under «Bütün bağlar» (view only)    | P:10598, P:796       | built  | src/features/land/components/ParcelTable.tsx:100   |
| I-4 | phone card list (390), whole card a link | P:840                | built  | src/features/land/components/ParcelCardList.tsx:98 |

Behaviour table

| row     | input / action                                                                   | prototype result                                           | P:line         | test                                                                                             |
| ------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------ |
| for I-1 | mouse click at the centre of the tenure / trees / chevron cell of «2-ci kvartal» | the kvartal detail opens                                   | P:796, P:10877 | e2e/land.spec.ts «a click anywhere on a ledger row» (red 2026-12-20: cursor auto, no navigation) |
| for I-2 | computed cursor of those cells                                                   | pointer                                                    | P:10876        | same test                                                                                        |
| for I-1 | Tab to the name link, Enter                                                      | n-a in the prototype (div, no keyboard); app: detail opens | -              | same test                                                                                        |
| for I-3 | `teskilat@`, «Bütün bağlar», click the area cell of the first row                | the detail, view only                                      | P:10598        | e2e/land.spec.ts «under «Bütün bağlar»» (red 2026-12-20)                                         |

## Audit (all lists)

Filled from `docs/inventory/drafts/clickable-rows/*.md` (one per screen group).
Four worker-medium agents, 2026-12-20, each with a live Playwright script that clicks a non-name point
(`scripts/parity/clickable/<group>-check.mjs`, outputs in `out/`, gitignored).

| group | table                                        | ok  | gap | n-a | gaps  |
| ----- | -------------------------------------------- | --- | --- | --- | ----- |
| land  | docs/inventory/drafts/clickable-rows/land.md | 13  | 0   | 5   | -     |
| fin   | docs/inventory/drafts/clickable-rows/fin.md  | 12  | 1   | 3   | FIN-3 |
| ops   | docs/inventory/drafts/clickable-rows/ops.md  | 11  | 0   | 1   | -     |
| reg   | docs/inventory/drafts/clickable-rows/reg.md  | 12  | 1   | 6   | REG-6 |

Not covered by the agents: `wiki/prototype/Field Work Complete Pay Logic.md` (not in the ops list); the land agent's
search matched `{{ item.fn }}` handlers only (a plain `{{ fn }}` on a list container would be missed). The gate checks
both.

## CR3 - the gaps

| id  | element                                                    | prototype             | status | ref                                                        |
| --- | ---------------------------------------------------------- | --------------------- | ------ | ---------------------------------------------------------- |
| I-5 | catalogue phone card (7 tabs) click outside the head       | P:2833, P:10067-10068 | built  | src/features/registry/components/CatalogList.tsx:288       |
| I-6 | catalogue card cursor pointer when it has a detail         | P:10067               | built  | src/features/registry/components/CatalogList.tsx:291       |
| I-7 | Kassa «Alacaq — kənar» row click outside the name (amount) | P:2120                | built  | src/features/finance/components/ReceivablesSection.tsx:138 |
| I-8 | «Ödəniş al» on that row opens the payment only             | P:2127, P:9224        | built  | src/features/finance/components/ReceivablesSection.tsx:170 |

Behaviour table

| row     | input / action                                            | prototype result                             | P:line  | test                                                     |
| ------- | --------------------------------------------------------- | -------------------------------------------- | ------- | -------------------------------------------------------- |
| for I-5 | units tab at phone width, click the «Aktiv» pill of «Ton» | the «Ton» detail opens                       | P:2833  | src/test/clickableRowsCr.test.tsx REG-6 (red 2026-12-20) |
| for I-5 | «Redaktə» on a user card                                  | the edit form only, no detail                | P:10068 | same file, REG-6 «Redaktə»                               |
| for I-5 | the switch, its confirm, the staff kassa aside            | their own job, no detail                     | P:10068 | own() wrappers; live 390 `reg-check.mjs 390`             |
| for I-7 | Kassa, «Alacaq — kənar», click «12 100 ₼» / the amount    | the party detail opens                       | P:2120  | src/test/clickableRowsCr.test.tsx FIN-3 (red 2026-12-20) |
| for I-8 | «Ödəniş al», then a click inside the payment dialog       | the payment only (`openPayAr` stops)         | P:9224  | same file, FIN-3 «Ödəniş al»                             |
| for I-7 | row hover title                                           | «Sətrə klik — tərəfin açıq borcunun tərkibi» | P:2120  | finance.balances.rowTitle (az + en)                      |

## Gate round 1 rows (G-1 .. G-7, `docs/inventory/gates/clickable-rows.md`)

| id   | element                                                                                        | prototype   | status | ref                                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------- | ----------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| I-9  | «Əkinlər» kvartal panel sort row toggles (whole-row button)                                    | P:1118-1120 | built  | src/features/plantings/components/ParcelPlantingPanel.tsx:123                                               |
| I-10 | Maya fruit row toggles its varieties (whole-row button)                                        | P:1606      | built  | src/features/finance/components/CostPriceView.tsx:468                                                       |
| I-11 | Maya variety row narrows the in-page «Xərc-izahat» to it (P:12264, no modal; whole-row button) | P:1607      | built  | src/features/finance/components/CostPriceView.tsx:522                                                       |
| I-12 | Kassa «Nisyə» rows                                                                             | P:2200      | n-a    | unreachable: `kbNisye=false` (P:12865)                                                                      |
| I-13 | Ziyan stat lines `zl.pick`                                                                     | P:1995      | n-a    | dead branch (`wiki/prototype/Finance Ziyan Logic.md:105`)                                                   |
| I-14 | picker options (`p.pick`, `addNew`, `no.toggle`), Field Work Complete Pay P:4863-4960, P:5275  | P:4863-4960 | n-a    | options of a select list, not a list row with a name link; OPS-12                                           |
| I-15 | no underline on the kvartal name, also on row hover                                            | P:799       | built  | src/features/land/components/ParcelTable.tsx:100                                                            |
| I-16 | «İtki səbəbləri» phone card cursor                                                             | P:10068     | built  | src/features/registry/components/CatalogList.tsx:291 (owner Q750 a 2026-12-20: no pointer without a detail) |

CR-15 test: e2e/land.spec.ts «a click anywhere on a ledger row» moves the mouse onto the trees cell and expects
`text-decoration-line: none` (red 2026-12-20 with `hover:underline`: «underline»).

Live after the fix (2026-12-20): `reg-check.mjs 390` all seven catalogue tabs pointer + dialog (losses n-a: no detail);
`fin-check.mjs` FIN-3 OPENED, cursor pointer at 1280 and 390.
