# Inventory: land - the ledger scrolls sideways inside its panel below ~1144 px (grid minimum 846) (owner Q104 b)

Status: complete
Tests: `src/test/landLedgerGeo.test.tsx` «Q104 b …» (2, red first; the old «gate G-2, G-4 … clips» test rewritten).
Own live run: `node scripts/parity/s3-fw19/ledger-scroll-app.mjs [login] [widths]` (`out/ledger-scroll-app.txt`): sahib@ 820 / 900 / 1024 / 1127 / 1128 box `auto`, client 522 / 602 / 726 / 829 / 830, scroll 846, after scrolling «Suvarma» right edge inside the box, header row 846 with its fill to the end, document = window; 1280 client = scroll 982; yeni@ (empty orchard) and teskilat@ («Bütün bağlar») the same. Found: the grid minimum is 846, not the 830 of F-B12-2, so the overflow lasts to 1143 px (the old clip hid 16 px at 1128-1143). Not verified: the scrollbar height on desktop Chrome (headless shows overlay scrollbars, bar 0).
Scope: owner answer Q104 b (`MORNING_QUESTIONS.md` «Owner answers 2026-11-14», question file
`docs/questions/land-b14d-b15.md`): below about 1128 px window width (asked; measured: below 1144 px) the ledger grid (asked as minimum 830 px; measured
846, so up to 1143 px, gate fw19 G-7) is wider than its panel; the panel scrolls sideways inside itself, every column reachable, a scrollbar under the ledger. Was: clipped as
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

| id  | element                                                                                                                                 | prototype | status   | ref                                                                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------- | ----------------------------------------------------------------------------------------------- |
| I-1 | 820 .. 1143 px (panel narrower than the grid minimum 846): the ledger box scrolls sideways (`overflow-x: auto`), every column reachable | P:778     | deferred | Q104 (owner 2026-11-14 b; the prototype clips); src/features/land/components/ParcelList.tsx:158 |
| I-2 | the table keeps the grid minimum 846 (744 track + 70 gap + 32 padding): header and rows whole while scrolled                            | P:10865   | built    | src/features/land/components/ParcelTable.tsx:148                                                |
| I-3 | from 1144 px: no overflow, the ledger fills the panel as today                                                                          | P:778     | built    | src/features/land/components/ParcelList.tsx:158                                                 |
| I-4 | the empty orchard's header-only ledger: the same scroll box                                                                             | P:777-781 | deferred | Q104 (owner 2026-11-14 b); src/features/land/components/ParcelList.tsx:143                      |
| I-5 | no page-level horizontal scroll at 820 / 900 / 1024 / 1127 / 1128 (document width = window)                                             | P:778     | built    | src/features/land/components/ParcelList.tsx:158                                                 |
| I-6 | phone (< 820): the cards, no scroll box                                                                                                 | P:10853   | built    | src/features/land/components/ParcelList.tsx:161                                                 |
| I-7 | the panel's rounded frame still clips the scroll box corners                                                                            | P:778     | built    | src/shared/ui/Card.tsx:8                                                                        |

## Behaviour table

| id  | input / state              | expected (owner Q104 b)                                                      | source        |
| --- | -------------------------- | ---------------------------------------------------------------------------- | ------------- |
| B-1 | window 1024, one orchard   | ledger box `overflow-x: auto`, scrollWidth > clientWidth, scrollbar under it | Q104 b        |
| B-2 | scroll the box to its end  | «Suvarma» and the arrow fully visible; the header row background whole       | Q104 b        |
| B-3 | window 1280                | no horizontal overflow in the box (scrollWidth = clientWidth)                | Q104 b, P:778 |
| B-4 | window 1024, empty orchard | the header-only ledger in the same scroll box                                | Q104 b        |
| B-5 | window 1024, the page      | document scrollWidth = window width                                          | P:778         |
| B-6 | «Bütün bağlar» at 1024     | the same scroll box over every orchard section                               | Q104 b        |
