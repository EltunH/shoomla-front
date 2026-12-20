# Problems (owner's parking list)

Owner 2026-12-20: problems the owner raises and wants solved later. Only listed here, not worked on, until the owner
says «həll edək» for an item. Newest at the bottom. Status: `open` | `solving` | `solved (commit / date)`.

## P-1 - Tree spacing per row (ağac arası məsafə hər cərgədə ayrıca)

Status: open (owner 2026-12-20, from the kvartal detail screenshot «2-ci kvartal · Alma», row 47)

- Owner question: is the tree spacing the same in every row? Can the spacing of one row (e.g. row 25) be changed?
- Today: no. Row spacing and tree spacing are one value per kvartal: prototype `rowSpace` / `treeGap`
  (`sources/agri FMS.dc.html:7211-7220`), app `rowSpacingCm` / `treeSpacingCm` (`src/features/land/schemas.ts:31-32`),
  backend `row_spacing_cm` / `tree_spacing_cm` on `parcels` (`sources/uploads/agri/code-sessions/PLAN-land.md:34`).
- Workaround today: split the rows into row groups (1-24, 25, 26-60) and type that group's «ağac/cərgə»
  (prototype `rowTreesOfN`, P:7232). The tree count is right, but «Aralıq» still shows the kvartal's one value. Denser
  than the length allows is refused by R-29 (`schemas.ts:493-495`; backend 409 per `PLAN-land.md:65`, not verified in
  backend code).
- Possible solution (not decided): an own «ağac arası» on a row group, the kvartal value as default; backend computes
  trees and density (a BR for the backend document).
- Open for the owner: the real case (pollinator row, edge row, replanted row) and how often it happens.
