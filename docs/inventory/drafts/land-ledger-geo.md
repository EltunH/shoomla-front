# Inventory: land - ledger and phone card geometry (follow-up F-B12-2)

Status: draft (2026-11-12, measured live on both sides while the F-B12-1 gate ran; no code yet)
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

| id  | element                                                                                                    | prototype             | status  | where / why (app)                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------- | --------------------- | ------- | ------------------------------------------------------------------------------------------- |
| I-1 | ledger header row 36 high (padding 11px 16px, 10.5px text, bottom border 1px)                              | P:778                 | pending | 35.5: border-collapse halves the bottom border                                              |
| I-2 | header columns 3-8 on the grid `104px 60px 66px 84px 110px 20px`, gap 10                                   | P:10865               | pending | table auto layout; labels «(ha)» / «(tutum)» are owner Q13, so text widths differ by design |
| I-3 | orchard row 42 high, first fruit group header 33                                                           | P:783-794             | pending | 43 / 32: collapsed borders between the two rows                                             |
| I-4 | later fruit group header 41 (9px white top + 32), the row above it 53                                      | P:10892-10896         | pending | 36 and 57: the 9px top border is split between the header and the row above                 |
| I-5 | paging row 61 under a group that a later group follows                                                     | P:813, P:10910        | pending | 65: same split                                                                              |
| I-6 | phone chips row 18 high (tenure badge 18)                                                                  | P:840-845             | pending | 20                                                                                          |
| I-7 | row and card area with a dot decimal («4.7», «5.3 ha»), raw `toFixed(1)`; KPI and summaries keep the comma | P:807, P:843, P:10874 | pending | app `formatHectares` comma in rows and cards                                                |

## Notes for the build

- `border-separate border-spacing-0` with the borders on the cells (not on `tr`) keeps every border whole; check
  every row type after the change on both orchards (sezon@ Sezon Bağı, Böyük Bağ; sahib@ Quba, Şamaxı) and the empty
  orchard header (F-B12-1).
- I-7 needs a raw helper (CLAUDE.md slice rule: raw `String(n)` places use a raw helper, not the app formatter); test a
  1000+ and a decimal area by a write if the seed lacks one.
