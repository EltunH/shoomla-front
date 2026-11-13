# Inventory: app shell at 820-959 px and the top bar boxes (follow-up F-B12-5)

Status: draft (2026-11-13, session 13, built, awaiting gate round 1)
Gate: docs/inventory/gates/shell-narrow.md
Scope: follow-up F-B12-5 (`task_plan.md`, gate F-B12-2 round 2 G-8): «at 820-959 px the app sidebar leaves the content
524 wide against the prototype's 696 (narrow rail, content x 95 against 267)». Prototype: header P:163-236, `R.aside`
P:8542-8546, `M = vw < 820` P:8519, `logoWrap` P:8538, `toggleSidebar` P:16743 (map `wiki/prototype/Shell Logic.md`
§2). App: src/app/layout/AppLayout.tsx, src/app/layout/TopBar.tsx.

## Cause of G-8: the parity helper, not the shell

`protoNav` in scripts/parity/a3-pl/gate/h.mjs clicked the first visible button when the width was below 960, meant to
open the phone menu. The prototype is a phone only below 820 (P:8519); at 820-959 that first button is the desktop
sidebar toggle, so the click collapsed the sidebar to 64 (P:8546, P:16743). Every prototype run through `protoNav` at
820-959 measured a collapsed sidebar the user never chose. Fixed 2026-11-13: the helper clicks only below 820.

## Live runs (2026-11-13, owner export agri-data-2026-11-03.json, Sahib / sahib@)

`scripts/parity/s3-b12/shell-narrow.mjs proto|app [width ...] [--collapsed] [--twice]`: aside / content x / content w.

| width            | prototype       | app             | note                                       |
| ---------------- | --------------- | --------------- | ------------------------------------------ |
| 820              | 236 / 266 / 524 | 236 / 266 / 524 | equal                                      |
| 900              | 236 / 266 / 604 | 236 / 266 / 604 | equal                                      |
| 959              | 236 / 266 / 663 | 236 / 266 / 663 | equal                                      |
| 1024             | 236 / 266 / 728 | 236 / 266 / 728 | equal                                      |
| 820 --collapsed  | 64 / 82 / 696   | 64 / 94 / 696   | equal; prototype x is less its page scroll |
| 959 --collapsed  | 64 / 94 / 835   | 64 / 94 / 835   | equal                                      |
| 820 second click | 236 / 254 / 524 | 236 / 266 / 524 | equal; prototype x is less its page scroll |

The prototype page is 908 wide at 820-907 (document scrollWidth 908, the header's content does not fit), so after a
click its boxes read 12 px to the left; the app page keeps the window width (see I-5).

`scripts/parity/s3-b12/topbar-items.mjs proto|app [width ...]`: top bar controls, x (width) prototype / app, after the
build.

| width | farm button | language      | bell                    | avatar group    |
| ----- | ----------- | ------------- | ----------------------- | --------------- |
| 1280  | 258 / 258   | 1027 / 1027   | 1084.1 / 1084.1         | 1136.1 / 1136.1 |
| 1024  | 258 / 258   | 842.9 / 842.9 | 900 / 900               | 952 / 952       |
| 959   | 258 / 258   | 777.9 / 777.9 | 835 / 835               | 887 / 887       |
| 900   | 258 / 258   | 772.5 / 718.9 | 829.7 (20) / 776 (36)   | 865.7 / 828     |
| 820   | 258 / 258   | 772.5 / 682.5 | 829.7 (20) / 739.7 (20) | 865.7 / 775.7   |
| 390   | 92 / 92     | 246.9 / 246.9 | 294 / 294               | 336 / 336       |

Before the build the app language button and bell sat 6 px further (1280: 1033 and 1090.1; 390: 252.9 and 300) and the
phone farm button at x 90 (mark 32 at x 52; prototype tile 30 at x 56). At 900 and 820 the prototype row holds the
device toggle (74 wide, AR-27), which the app does not build, so the controls before it differ by design there.

## Behaviour table

| id  | input / state                            | expected                                                                   | source         |
| --- | ---------------------------------------- | -------------------------------------------------------------------------- | -------------- |
| B-1 | 820-959 px, sidebar not collapsed        | aside 236, main padding 26px 30px, content x 266                           | P:8519, P:8546 |
| B-2 | sidebar toggle at 820-959, then again    | collapses to 64 (desktop rule, not the phone menu); second click 236       | P:16743        |
| B-3 | any width, any role                      | avatar group has a 6px start padding: the bell ends 22px before the avatar | P:230          |
| B-4 | below 820 px                             | logo tile 30 × 30, 10px after the menu button; farm button at x 92         | P:171, P:8538  |
| B-5 | 820-907 px (prototype), 820-863 px (app) | the bell shrinks to 20 wide (no `flex:none` on it)                         | P:226          |
| B-6 | Operator, Aqronom (no bell)              | the avatar group keeps the same padding                                    | P:230, P:16879 |

Tests: `src/test/shellTopBar.test.tsx` (B-3, B-4; both seen red before the code, 2026-11-13). B-1, B-2, B-5: no code
changed, measured live above.

## Elements

| id  | element                                                | prototype     | status   | where / why (app)                                                                                                    |
| --- | ------------------------------------------------------ | ------------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| I-1 | sidebar width at 820-959 (not collapsed)               | P:8546        | built    | src/app/layout/AppLayout.tsx:47 (`w-[236px]`); 236 / 266 on both at 820, 900, 959                                    |
| I-2 | sidebar toggle at 820-959 collapses to 64, again 236   | P:16743       | built    | src/app/layout/AppLayout.tsx:47 (`w-16`), src/app/layout/TopBar.tsx:40; 64 and content 696 / 835 on both             |
| I-3 | avatar group start padding 6px                         | P:230         | built    | src/app/layout/TopBar.tsx:86 (`ps-1.5`); language and bell x equal at 1280, 1024, 959, 390                           |
| I-4 | phone logo tile 30 × 30, 10px after the menu button    | P:171, P:8538 | built    | src/app/layout/TopBar.tsx:48 (`ms-1`, `size-[30px]`); farm button x 92 on both                                       |
| I-5 | device toggle and the page it widens to 908 at 820-907 | P:221-224     | n-a      | owner answer AR-27 (`docs/OWNER_QUESTIONS_2026-11-03.md`): prototype tooling, not built; without it the app row fits |
| I-6 | bell squeezed to 20 wide when the row is short         | P:226         | deferred | owner Q106 open, default a applied (as the prototype rule; app band 820-863); src/app/layout/TopBar.tsx:72           |

## Notes

- 820-959 prototype measurements filed earlier through the old helper were re-run on 2026-11-13; corrections are in
  docs/inventory/gates/land-ledger-geo.md («Correction 2026-11-13»), docs/inventory/gates/land-empty-card.md (same) and
  docs/inventory/drafts/land-kpi-narrow.md.
- The land page header at 820 is 62 high in the prototype against 46 in the app: the prototype has a third button
  «İxrac» (audit LND-01, S3 B18, pending), which wraps the row. Not a shell difference.
