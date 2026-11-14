# Inventory: land - the ledger scrolls sideways inside its panel below ~1127 px (owner Q104 b)

Status: draft
Scope: owner answer Q104 b (`MORNING_QUESTIONS.md` «Owner answers 2026-11-14», question file
`docs/questions/land-b14d-b15.md`): below about 1128 px window width the ledger grid (minimum 830 px) is wider than its
panel; the panel scrolls sideways inside itself, every column reachable, a scrollbar under the ledger. Was: clipped as
the prototype (`docs/inventory/land-ledger-geo.md` I-12, F-B12-2). Replaces that row's behaviour.
Prototype: P:778 (panel `overflow:hidden`), grid P:10865, P:779, P:10876.
Maps: `wiki/prototype/Land Orchards Logic.md` (ledger).
Gate: docs/inventory/gates/fw19-owner-answers.md
API: none (layout only).

## Live runs (2026-11-14)

- `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b12/gate-ledger-panel.mjs proto 1024` / `… app 1024` / `… 1200`
  (`scripts/parity/s3-fw19/out/ledger-{proto,app-before}-{1024,1200}.txt`): prototype «panel y 298 h 1773 | div
  overflow hidden bar 0px»; app before «panel y 306 h 1773 | div overflow hidden bar 0px ; section overflow hidden bar
  0px».

## Elements

| id  | element                                                                                              | prototype | status | ref                                                        |
| --- | ---------------------------------------------------------------------------------------------------- | --------- | ------ | ---------------------------------------------------------- |
| I-1 | 820 .. ~1127 px: the ledger box scrolls sideways (`overflow-x: auto`), every column reachable        | P:778     | built  | src/features/land/components/ParcelList.tsx:155 (to build) |
| I-2 | the header row and every row keep their full grid width while scrolled (lines and backgrounds whole) | P:10865   | built  | src/features/land/components/ParcelTable.tsx (to build)    |
| I-3 | from ~1128 px: no scrollbar, the ledger fills the panel as today                                     | P:778     | built  | src/features/land/components/ParcelList.tsx:155            |
| I-4 | the empty orchard's header-only ledger: the same scroll box                                          | P:777-781 | built  | src/features/land/components/ParcelList.tsx:142 (to build) |
| I-5 | no page-level horizontal scroll at 820 / 900 / 1024 (document width = window)                        | P:778     | built  | src/features/land/components/ParcelList.tsx:155            |
| I-6 | phone (< 820): the cards, no scroll box                                                              | P:10853   | built  | src/features/land/components/ParcelList.tsx:158            |
| I-7 | the panel's rounded frame still clips the scroll box corners                                         | P:778     | built  | src/shared/ui/Card.tsx:8                                   |

## Behaviour table

| id  | input / state              | expected (owner Q104 b)                                                      | source        |
| --- | -------------------------- | ---------------------------------------------------------------------------- | ------------- |
| B-1 | window 1024, one orchard   | ledger box `overflow-x: auto`, scrollWidth > clientWidth, scrollbar under it | Q104 b        |
| B-2 | scroll the box to its end  | «Suvarma» and the arrow fully visible; the header row background whole       | Q104 b        |
| B-3 | window 1280                | no horizontal overflow in the box (scrollWidth = clientWidth)                | Q104 b, P:778 |
| B-4 | window 1024, empty orchard | the header-only ledger in the same scroll box                                | Q104 b        |
| B-5 | window 1024, the page      | document scrollWidth = window width                                          | P:778         |
| B-6 | «Bütün bağlar» at 1024     | the same scroll box over every orchard section                               | Q104 b        |
