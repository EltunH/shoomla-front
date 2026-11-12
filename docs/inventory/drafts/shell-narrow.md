# Inventory: app shell at 820-959 px (follow-up F-B12-5)

Status: draft (2026-11-12, session 12, both sides measured live while the F-B12-3 gate ran)
Gate: docs/inventory/gates/shell-narrow.md
Scope: follow-up F-B12-5 (`task_plan.md`, gate F-B12-2 round 2 G-8): «at 820-959 px the app sidebar leaves the content
524 wide against the prototype's 696 (narrow rail, content x 95 against 267)». Prototype: `R.aside` P:8542-8546,
`M = vw < 820` P:8519, `toggleSidebar` P:16743 (map `wiki/prototype/Shell Logic.md`). App:
src/app/layout/AppLayout.tsx:47.

## Cause of G-8: the parity helper, not the shell

`protoNav` in scripts/parity/a3-pl/gate/h.mjs clicks the first visible button when the width is below 960, meant to
open the phone menu. The prototype is a phone only below 820 (P:8519); at 820-959 that first button is the desktop
sidebar toggle, so the click collapses the sidebar to 64 (P:8546, P:16743). Every prototype run through `protoNav` at
820-959 measured a collapsed sidebar the user never chose.

## Live runs

`scripts/parity/s3-b12/shell-narrow.mjs proto|app [width ...] [--collapsed]` (prototype «Bağlar & Torpaq» opened from
the nav without the helper click; app sahib@ /orchards):

| width           | prototype aside / content x / w | app aside / content x / w | note                                  |
| --------------- | ------------------------------- | ------------------------- | ------------------------------------- |
| 820             | 236 / 266 / 524                 | 236 / 266 / 524           | equal                                 |
| 900             | 236 / 266 / 604                 | 236 / 266 / 604           | equal                                 |
| 959             | 236 / 266 / 663                 | 236 / 266 / 663           | equal                                 |
| 960             | 236 / 266 / 664                 | 236 / 266 / 664           | equal                                 |
| 1024            | 236 / 266 / 728                 | 236 / 266 / 728           | equal                                 |
| 1280            | 236 / 266 / 984                 | 236 / 266 / 984           | equal                                 |
| 820 --collapsed | 64 / 82 / 696                   | not run                   | the state G-8 measured (helper click) |

## Behaviour table

| id  | input / state                     | expected                                           | source         |
| --- | --------------------------------- | -------------------------------------------------- | -------------- |
| B-1 | 820-959 px, sidebar not collapsed | aside 236, main padding 26px 30px, content x 266   | P:8519, P:8546 |
| B-2 | sidebar toggle at 820-959         | collapses to 64 (desktop rule, not the phone menu) | P:16743        |

## Elements

| id  | element                                   | prototype | status  | where / why (app)                                                                  |
| --- | ----------------------------------------- | --------- | ------- | ---------------------------------------------------------------------------------- |
| I-1 | sidebar width at 820-959 (not collapsed)  | P:8546    | pending | src/app/layout/AppLayout.tsx:47 (`w-[236px]`); measured equal, confirm in the gate |
| I-2 | sidebar toggle at 820-959 collapses to 64 | P:16743   | pending | src/app/layout/AppLayout.tsx:47 (`w-16`); live check of the toggle still to run    |

## Notes

- Fix the helper (`protoNav`: click only below 820) after the F-B12-3 gate ends; then re-run the 820-959 prototype
  measurements filed through it: F-B12-2 G-8 (`gate2-ledger-rows.mjs proto 820`), Q104 (ledger clip, panel client 694 at
  820 was the collapsed state), and any other inventory that cites a 820-959 prototype width.
