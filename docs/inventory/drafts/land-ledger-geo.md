# Inventory: land - ledger and phone card geometry (follow-up F-B12-2)

Status: draft (2026-11-12, built session 11; awaiting gate round 1)
Gate: docs/inventory/gates/land-ledger-geo.md
Scope: follow-up F-B12-2 (`task_plan.md`): ledger rows in `border-collapse`, header row and column 3-7 positions, phone
chips row; plus the row area decimal (seen in B12b, `docs/inventory/land-list-b12b.md:58`, never inventoried).
Prototype: P:777-851, P:10847-10910, `ledgerGridCols` P:10865. Map: `wiki/prototype/Land Orchards Logic.md` §6.
App: src/features/land/components/ParcelTable.tsx, ParcelCardList.tsx, GroupMoreButton.tsx, TenureBadge.tsx.

## Live runs (owner data QA-SEZON; app sezon@ «Sezon Bağı», the same groups)

Script: `scripts/parity/s3-b12/ledger-geo.mjs proto|app [width] [farm|login] [farm]`; header text boxes:
`empty-order-geo.mjs proto QA-SEZON` / `app sezon@shoomla.az`.

Desktop 1280, ledger rows (y, height):

| row                      | prototype        | app       |
| ------------------------ | ---------------- | --------- |
| header                   | 293, 36          | 293, 35.5 |
| orchard row              | 329, 42          | 328.5, 43 |
| first fruit group header | 371, 33          | 371.5, 32 |
| kvartal row              | 53               | 53        |
| last row of a group      | 53               | 57        |
| later fruit group header | 41 (9 white top) | 36        |
| group header + row above | 94               | 93        |
| paging row (not last)    | 61               | 65        |
| paging row (last)        | 61               | 61        |

Header text x (left, or right for right-aligned): KVARTAL 283 / 283, MEYVƏ · SORT 504 / 504, MÜLKİYYƏT 739 / 745,
CƏRGƏ right 913 / 903.4, SAHƏ right 989 / 993.9 («SAHƏ (HA)»), AĞAC right 1083 / 1114.5 («AĞAC (TUTUM)»), SUVARMA
1093 / 1130.5.

Phone 390, first card: prototype 362 × 107, app 362 × 109; chips row prototype y 75 h 18, app y 75 h 20 (tenure badge
20 against 18; the texts at 78 against 77).

## Elements (to confirm and build)

| id   | element                                                                                                    | prototype             | status | where / why (app)                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------- | --------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------- |
| I-1  | ledger header row 36 high (padding 11px 16px, 10.5px text, bottom border 1px)                              | P:779                 | built  | src/features/land/components/ParcelTable.tsx:65 (grid row, border on the row); live 36 / 36                                |
| I-2  | header and rows on the grid `minmax(150px,1.5fr) minmax(150px,1.6fr) 104px 60px 66px 84px 110px 20px`      | P:10865               | built  | src/features/land/components/ParcelTable.tsx:31; tracks 283 / 504 / 739 / 853 / 923 / 999 / 1093 / 1213 both               |
| I-3  | orchard row 42 high, first fruit group header 33                                                           | P:783-794             | built  | src/features/land/components/ParcelTable.tsx:97, :116; live 42 / 33                                                        |
| I-4  | later fruit group header 41 (9px white top + 32), the row above it 53                                      | P:10892-10896         | built  | src/features/land/components/ParcelTable.tsx:116; live 41 / 53                                                             |
| I-5  | paging row 61 under a group that a later group follows                                                     | P:813, P:10910        | built  | src/features/land/components/ParcelTable.tsx:170; live 61                                                                  |
| I-6  | phone chips row 18 high (tenure badge 18, padding 2px 9px, radius 6, 11px)                                 | P:840-845, P:10853    | built  | src/features/land/components/TenureBadge.tsx:14; card 107, chips row 18, texts y 77 both                                   |
| I-7  | row and card area with a dot decimal («4.7», «5.3 ha»), raw `toFixed(1)`; KPI and summaries keep the comma | P:807, P:843, P:10874 | built  | src/features/land/components/ParcelTable.tsx:155, ParcelCardList.tsx:56 (`areaHaRaw`, src/features/land/format.ts)         |
| I-8  | desktop tenure badge is a grid item: stretched over the 104px track, 18 high at y 18 of the row            | P:805, P:10853        | built  | src/features/land/components/ParcelTable.tsx:149 (`fill`); live 104 × 18 at x 472 y 18 both                                |
| I-9  | right-aligned header labels on one line, end edge on the numbers                                           | P:779                 | built  | src/features/land/components/ParcelTable.tsx:36; «AĞAC (TUTUM)» (Q13) 85.7 wide runs 1.7px into the gap; en «Trees (cap.)» |
| I-10 | 8 tracks for every role; the caret track empty where the detail does not open (aqronom@, operator@)        | P:779, P:810          | built  | src/features/land/components/ParcelTable.tsx:163                                                                           |
| I-11 | long parcel name and irrigation text: one line, ellipsis inside the track                                  | P:799, P:809          | built  | src/features/land/components/ParcelTable.tsx:41, :160                                                                      |

## Behaviour table (session 11, from P:777-851, P:10853-10910; confirmed live with `ledger-geo.mjs` above)

| id   | input / state                                     | expected (prototype)                                                                                   | source                    |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------- |
| B-1  | desktop, any orchard with parcels                 | header row 36 high: padding 11 16, 10.5px caps, 1px bottom line                                        | P:779                     |
| B-2  | header and every parcel row                       | one grid `minmax(150px,1.5fr) minmax(150px,1.6fr) 104px 60px 66px 84px 110px 20px`, gap 10, padding 16 | P:10865, P:10876          |
| B-3  | 1280, QA-SEZON / Sezon Bağı                       | header text x 283, 504, 739, right 913, right 989, right 1083, 1093                                    | live, both orchards       |
| B-4  | orchard row, first fruit group header             | 42 high (padding 13 16); group header 33 (1px line top and bottom, padding 8 16)                       | P:783, P:10892            |
| B-5  | parcel row, also the last one of a group          | 53 high, its own 1px top line #f1f5f9, padding 11 16                                                   | P:10876                   |
| B-6  | later fruit group header                          | 41 high: 9px white top border + 32                                                                     | P:10892                   |
| B-7  | paging row under a group                          | 61 high: padding 8 16, button min-height 44, 1px bottom line                                           | P:813                     |
| B-8  | role without the detail (viewer)                  | grid keeps its 8 tracks, the 20px caret track is empty (app hides the caret, older rule)               | P:779, P:810              |
| B-9  | tenure badge, desktop row and phone card          | padding 2px 9px, radius 6, 11px / 600; green own, blue lease; phone chips row 18, card 107             | P:10853, P:840            |
| B-10 | row area, card area                               | raw `toFixed(1)` with a dot: «0.8», «5.3 ha», «1234.5» (no thousands space), «0.0»                     | P:10874, P:807, P:843     |
| B-11 | KPI «Ümumi sahə», orchard and fruit group summary | keep the comma: «50,3 ha», «10 kvartal · 50,3 ha · …»                                                  | P:10860, P:10891, P:10899 |
| B-12 | long parcel name, long irrigation text            | one line with an ellipsis inside its track                                                             | P:799, P:809              |
| B-13 | empty orchard (yeni@ Test Bağı)                   | header row only, 36 high, same header x as B-3                                                         | P:777-781                 |
| B-14 | `dir=rtl`                                         | grid tracks mirror (logical utilities only)                                                            | CLAUDE.md RTL             |

Build decision: Chromium treats a `calc(% - px)` width on a table cell as `auto` in both table layouts (scratch test
2026-11-12: 982 px table gave 231 / 231 fixed, 217 / 245 auto, against 227 / 235 needed), so a `<table>` cannot hold the
two `fr` tracks, and `border-collapse` splits the 1px / 9px lines (I-1, I-3 .. I-5). The ledger becomes the
prototype's grid with ARIA table roles (`table`, `rowgroup`, `row`, `columnheader`, `cell`), borders on the rows.

## Notes for the build

- `border-separate border-spacing-0` with the borders on the cells (not on `tr`) keeps every border whole; check
  every row type after the change on both orchards (sezon@ Sezon Bağı, Böyük Bağ; sahib@ Quba, Şamaxı) and the empty
  orchard header (F-B12-1).
- I-7 needs a raw helper (CLAUDE.md slice rule: raw `String(n)` places use a raw helper, not the app formatter); test a
  1000+ and a decimal area by a write if the seed lacks one.
