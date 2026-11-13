# Inventory: app shell at 820-959 px and the top bar boxes (follow-up F-B12-5)

Status: complete (2026-11-13, session 13; build `0a69932`, gate round 1 fail fixed `c1688b1`, round 2 fail (G-1, G-12 risk, G-9 bug), closed in docs/inventory/gates/shell-narrow.closeout.md)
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

| id   | input / state                                                                                         | expected                                                                                                                       | source                             |
| ---- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| B-1  | 820-959 px, sidebar not collapsed                                                                     | aside 236, main padding 26px 30px, content x 266                                                                               | P:8519, P:8546                     |
| B-2  | sidebar toggle at 820-959, then again                                                                 | collapses to 64 (desktop rule, not the phone menu); second click 236                                                           | P:16743                            |
| B-3  | any width, any role                                                                                   | avatar group has a 6px start padding: the bell ends 22px before the avatar                                                     | P:230                              |
| B-4  | below 820 px                                                                                          | logo tile 30 × 30, 10px after the menu button; farm button at x 92                                                             | P:171, P:8538                      |
| B-5  | 820-907 px (prototype), 820-863 px (app)                                                              | the bell shrinks to 20 wide (no `flex:none` on it)                                                                             | P:226                              |
| B-6  | Operator, Aqronom (the app hides the bell, owner answer N3 a; the prototype shows it without a badge) | the avatar group keeps the same padding                                                                                        | P:230; N3 a (MORNING_QUESTIONS.md) |
| B-7  | collapsed sidebar                                                                                     | each row, «Çıxış» too, keeps `padding:10px 12px`: row 39 × 39 at x 12, icon at x 24                                            | P:8606, P:254                      |
| B-8  | sidebar toggle                                                                                        | the width changes over .18s ease                                                                                               | P:8546                             |
| B-9  | reload or a phone-width round trip while collapsed                                                    | prototype: expanded again (not stored); app: stays collapsed (Q107 a)                                                          | P:6955                             |
| B-10 | sidebar toggle while the width animates                                                               | labels never wrap (`white-space:nowrap; overflow:hidden`): every row stays 39 high (Reyestr 44), nothing runs out of the aside | P:8607                             |
| B-11 | pointer over «Çıxış»                                                                                  | the green nav hover: background #f0fdf4, text #15803d                                                                          | P:31, P:254                        |

Tests: `src/test/shellTopBar.test.tsx` (B-3, B-4; B-7, B-8 from gate G-4, G-5; B-10, B-11 from round 2 G-9 .. G-11;
each seen red before its code,
2026-11-13). B-1, B-2, B-5: no code changed, measured live above. Live B-7 after the fix
(`gate-narrow-collapse.mjs proto|app 820 959`): rows 39 × 39 at x 12, padding 10px 12px, icon x 24 on both.

## Elements

| id   | element                                                                                     | prototype         | status   | where / why (app)                                                                                                                                                                                                                                                                                |
| ---- | ------------------------------------------------------------------------------------------- | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1  | sidebar width at 820-959 (not collapsed)                                                    | P:8546            | built    | src/app/layout/AppLayout.tsx:47 (`w-[236px]`); 236 / 266 on both at 820, 900, 959                                                                                                                                                                                                                |
| I-2  | sidebar toggle at 820-959 collapses to 64, again 236                                        | P:16743           | built    | src/app/layout/AppLayout.tsx:47 (`w-16`), src/app/layout/TopBar.tsx:40; 64 and content 696 / 835 on both                                                                                                                                                                                         |
| I-3  | avatar group start padding 6px                                                              | P:230             | built    | src/app/layout/TopBar.tsx:86 (`ps-1.5`); language and bell x equal at 1280, 1024, 959, 390                                                                                                                                                                                                       |
| I-4  | phone logo tile 30 × 30, 10px after the menu button                                         | P:171, P:8538     | built    | src/app/layout/TopBar.tsx:48 (`ms-1`, `size-[30px]`); farm button x 92 on both                                                                                                                                                                                                                   |
| I-5  | device toggle and the page it widens to 908 at 820-907                                      | P:221-224         | n-a      | owner answer AR-27 (`docs/OWNER_QUESTIONS_2026-11-03.md`): prototype tooling, not built. The app row is 90 px shorter but still does not always fit below 888 px: see I-6 (gate round 2 G-12)                                                                                                    |
| I-6  | top bar row too short for its controls: bell squeezed to 20 wide, the page scrolls sideways | P:226, P:163      | deferred | owner Q106 open, default a applied (as the prototype rule). Live app: bell 20 wide at 820-863; page 823 / 820 with sezon@ at 820, up to 68 px with a farm name cut at 140 px (820) and 24 px at 864 (`gate2-narrow-header-fit.mjs`); prototype page 908 at 820-907; src/app/layout/TopBar.tsx:72 |
| I-7  | search box width above 1024 px (app 287.2 against 255.2 at 1280)                            | P:8539, P:221-224 | n-a      | owner answer AR-27: the room of the device toggle the app does not build is shared by the search box and the spacer; language, bell and avatar x equal (gate G-2); src/app/layout/TopBar.tsx:53                                                                                                  |
| I-8  | collapsed sidebar row padding 10px 12px (icon x 24), «Çıxış» too                            | P:8606, P:254     | built    | src/app/layout/SidebarNav.tsx:85 (`itemClasses`, `px-3` at :14) and :126 («Çıxış»); gate G-4, G-10                                                                                                                                                                                               |
| I-9  | sidebar width transition .18s ease                                                          | P:8546            | built    | src/app/layout/AppLayout.tsx:46 (`transition-[width] duration-[180ms] ease-[ease]`); gate G-5                                                                                                                                                                                                    |
| I-10 | sidebar toggle hover: brightness filter on a transparent button                             | P:30-34, P:169    | n-a      | the app gives every button variant its own hover (`wiki/design/Design System.md:316`, IconButton `ghost` `hover:bg-divider`, src/shared/ui/IconButton.tsx:10); gate G-6 nit kept                                                                                                                 |
| I-11 | collapsed state not stored (a reload expands the sidebar)                                   | P:6955            | deferred | owner Q107 open, default a applied (the app keeps the state in `shoomla.nav`); src/app/layout/useNavStore.ts:18; gate G-7                                                                                                                                                                        |
| I-12 | nav labels do not wrap while the sidebar width animates                                     | P:8607            | built    | src/app/layout/SidebarNav.tsx:90 and :131 (`overflow-hidden whitespace-nowrap`), src/app/layout/AppLayout.tsx:46 (`overflow-x-hidden`); rows 39 / 44 through the whole transition on both (`gate2-narrow-expand-rows.mjs`); gate G-9                                                             |
| I-13 | «Çıxış» hover is the green nav hover                                                        | P:31, P:254       | built    | src/app/layout/SidebarNav.tsx:126 (`hover:bg-brand-50 hover:text-brand-700`); rgb(240, 253, 244) / rgb(21, 128, 61) on both (`gate2-narrow-sidebar.mjs`); gate G-11                                                                                                                              |

## Notes

- 820-959 prototype measurements filed earlier through the old helper were re-run on 2026-11-13; corrections are in
  docs/inventory/gates/land-ledger-geo.md («Correction 2026-11-13»), docs/inventory/gates/land-empty-card.md (same) and
  docs/inventory/drafts/land-kpi-narrow.md.
- Gate G-1: the same «first visible button below 960» click sat in 44 lines of other saved prototype scripts
  (`scripts/parity/**`, e.g. `fin-a/lib.mjs`, `mat/stock.mjs`, `s3-b12/roles-proto.mjs`); moved to `< 820`
  (2026-11-13); round 2 found three more of another shape (`fin-a/tabs-lock.mjs` `PHONE`,
  `s3-b10/gate-mirror-r2-app.mjs` `isPhone`, `s3-b11/gate-money-app-flow.mjs`), moved in the closeout. No filed result other than the land ones above cites a prototype width of 820-959 (grep of
  `docs/inventory`, `wiki`, `MORNING_QUESTIONS.md`); results measured at other widths are not affected.
- The land page header at 820 is 62 high in the prototype against 46 in the app: the prototype has a third button
  «İxrac» (audit LND-01, S3 B18, pending), which wraps the row. Not a shell difference.
