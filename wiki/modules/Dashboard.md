---
type: module
updated: 2026-12-24
tags: [module, dashboard, idare-paneli]
---
# Dashboard («İdarə paneli», route `/`)

The first screen of Sahib, Mühasib, Menecer and Baxış: page head with «İxrac», three hero cards, the signal strip,
«Borclar» and the four year cards, the owner's 05.11 «Gəlir və xərc» chart, «Bu mövsüm yığım — fakt» and «Son
əməliyyatlar». Every figure is a backend field formatted by the app; where the backend has no field yet the app shows
«—» and the gap is an AN / BR. Built in group DS (slices DS1 .. DS5, 2026-12-03); group gate passed in round 2 the same
day. Was `ModulePlaceholderPage` until DS1.

Sources: prototype map [[Dashboard Logic]] (`8f2adfc6`; markup P:262-444, logic P:8689-8813, P:10961-10980,
P:14345-14387; the 05.11 chart from repo `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`, cited C:n);
inventories `docs/inventory/drafts/ds1-shell-hero.md` (22 rows), `ds2-signals.md` (18), `ds3-debts-year-cards.md` (22),
`ds4-income-expense-chart.md` (38), `ds5-harvest-recent.md` (35); gate `docs/inventory/gates/ds-group.md`; owner
questions `docs/questions/ds.md` (Q659 .. Q673); API needs AN-334 .. AN-345 (`docs/API_NEEDS.md:344-355`); backend
requests BR-107 .. BR-117 (`docs/backend/w9/BACKEND_REQUESTS.md:1165-1294`); plan `task_plan.md` «Phase DS».
Neighbours: [[Finance]] (every money card opens a Kassa / Maliyyə tab), [[Field Work]] (S3, S5, recent rows),
[[Alerts]] (the S3 period window), [[Auth and Shell]] (landing, view guard), [[Real Backend]] (the second live target).

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/a4.md`, `a1.md` F11. Wins over older lines of this page where they differ.

- Everything comes from `/v1/dashboard/*`; `/finance/payroll-today` and `/balances/summary` are no longer read here.
- Debt cards show `grandTotal` (outside debts + `interFarm`), Sərmayə `capexTotal`, Ziyan `lossYear.value` (count and
  trees in the «i»), the pay day `todayWages` (sum, count, names).
- Without the money right only `cashByFarm[{farmId}]`, `year` and `lossYear {count, trees}` come; the rest is «—».
- The yield is one row per variety name over all orchards. A recent row falls back to its own `productName` and `parcelNo`.
- For the backend: `employeeDebt.amount` also goes to a reader without the salaries right (BI-10).

## Less text (Phase LT2, 2026-12-20, `6805a7dd`)

Owner decision 2026-12-20: the style stays frozen (font, colours, radius); surplus captions go, needed explanations move
into a click «i» toggletip (`src/shared/ui/InfoTip.tsx`, Radix Popover, panel style of the FarmSwitcher menu, name
«İzah»). Page subtitle removed. Hero, debt and year card sub lines, the chart and season-yield subs are in an «i»; on
link cards the «i» sits at the card's top-end corner beside a full `Link` (a button cannot be inside a link). Off
signals show no chip: one muted line «Başqa siqnal yoxdur» (some on) or «Siqnal yoxdur» (none). Year cards: short
labels (Xərc, Sərmayə, Ziyan; the year is in the «i»), 4 in a row at xl, 2 x 2 below; debt cards stack below xl. Gate
`docs/inventory/gates/lt-group.md` round 1 pass (0 bug, 0 risk), closeout `lt-group.closeout.md`. Inventory
`docs/inventory/drafts/lt2-dashboard-text.md` (owner-decision rows, closed in drafts). Prototype parity n-a for these
rows. Bundle budget 845.0 KB (`e038258f`).

## Built (2026-12-03)

Code `src/features/dashboard/` (`schemas.ts`, `chartFormat.ts`, `api/dashboardApi.ts`, `components/DashboardView.tsx`,
`HeroCards.tsx`, `SignalStrip.tsx`, `DebtsYearRow.tsx`, `IncomeExpenseChart.tsx`, `SeasonYieldCard.tsx`,
`RecentOperations.tsx`), page `src/pages/DashboardPage.tsx` (lazy chunk; `dashboard` in `BUILT_MODULES` of
`src/app/router.tsx`). Each slice raised the bundle budget in its own commit; `bundle-budget.json` now app 740.8 / mock
322.4 KB gzip.

- **DS1** `a8872b2d` (budget `85d3fc27`, test title `352ff00c`, docs `202fcd06`): head «İdarə paneli» / «Təşkilat üzrə
  ümumi göstəricilər» via `PageHeader`; «İxrac» (`Button size="page"`, 81×32, phone full width) opens the shared
  `ExportDrawer` «Hesabat ixracı» on type `fin` with the header farm hint (`farmId=all` under «Bütün bağlar»); the drawer
  type list is filtered by money and module read (Q131 b; Mühasib 7, Baxış / Menecer 10). Hero H1 «Əldə olan pul»
  (`cash`), H2 «Olacaq pul» (`expected`), H3 «Mənfəət — {il}» (`profit`, `year`; null year → «Mənfəət»); H1 / H2 green
  card when ≥ 0, value red below 0, H3 never a green card. Cards are links (deviation DS1-18, accessibility): H1, H2
  `/finance?tab=cash`, H3 `/finance` (Gəlir). Grid 3 × 319 gap 14 at 1280, one column at 390. The summary is read
  again on every visit (`staleTime: 0`, other modules write its figures). Guard: `RequireModule.tsx` now toasts «Bu
  modul rolunuza açıq deyil.» on every module a role cannot open (Q664 a). Tests `src/test/ds1DashboardShell.test.tsx`.
- **DS2** `213cdda3` (budget `1a6126d7`, docs `f4486897`): strip S0 «BU GÜN işçi ödəniş günüdür», S1 «İşçilərə borc»,
  S2 «Gecikmiş alacaq — nisyə», S3 «Norma altı işlər — son N gün», S4 «Baxım vaxtı çatan texnika», S5 «Davamiyyət —
  cari ay»; an amber card when the signal is on, a grey chip otherwise, amber first. Window N from the farm's
  `belowNormWindowDays` (`useBelowNormWindow`, as [[Alerts]]; backend default 7). Clicks: S1
  `/finance?tab=cash&section=payable&type=EMPLOYEE,WORKER` (gate fix G-2 `4d4af12a`: both employee types, so the list
  adds up to the signal), S2 Kassa «Bu gün», S3 journal «Norma altı», S4 `/machinery` (placeholder), S5 «Davamiyyət
  tabeli» of the month. Code `SignalStrip.tsx`. Tests `src/test/ds2DashboardSignals.test.tsx`.
- **DS3** `bf8bf454` (budget `308c9b4f`, docs `3ed1d468`): «Borclar» B1 «Alacaq», B2 «Verəcək» with the kənar line,
  the «bağlararası — öz bizneslərin» line (from `/balances/summary`, else «—», Q665 c) and a two-segment bar (display
  share of two backend figures, P:8743); year cards I1 «Gəlir», I2 «Xərc — illik məsrəf», I3 «Sərmayə (capex)»
  (`capexAllYears`, sub «birdəfəlik investisiya · bütün illər», Q671 a), I4 «Ziyan — {il}» «—» (Q672 a). Clicks:
  Alacaq `section=receivable`, Verəcək `section=payable`, Gəlir `tab=income`, Xərc `tab=opex`, Sərmayə `tab=capex`,
  Ziyan `tab=write-offs`. One shared summary read with DS1. Tests `src/test/ds3DashboardDebtsYear.test.tsx`.
- **DS4** `911269b1` (budget `e34076e7`, docs `996214c8`): the owner's 05.11 «Gəlir və xərc · {il}» card (the repo
  `sources/` prototype still holds the 30.10 card): month bars, cumulative lines, k-format legend and ticks
  (`chartFormat.ts`), current month label bold, phone rule at 390. Legend = the backend's `cumulativeIncome` /
  `cumulativeExpense` of the last non-null month; «İlin xalisi» and the cross mark only from `netToDate` / `crossMonth`
  (absent on both backends today: «İlin xalisi: —», no mark). Empty year axis «0» only (Q659 b); no tooltip on future
  months (Q666 c). No click, no tab stop in the card. Tests `src/test/ds4ChartFormat.test.ts`,
  `src/test/ds4DashboardChart.test.tsx`.
- **DS5** `33f884cb` (budget `18663152`, docs `afcbf9c1`): «Bu mövsüm yığım — fakt» rows «{sort} · 8 035 kq» (Q662 b),
  bar = grams / first row (display scale), total and share «—» (AN-342), empty state two lines; «Son əməliyyatlar»
  five rows (date, task, «{product} bağı · {label}» under the orchard's own term header, status pill «gözləyir /
  tamamlandı / yarımçıq / ləğv»), only the header when empty (Q661 a), rows do not click (Q663 a), the card hidden on a
  403 (Q668 a). Gate fixes `c979afc4`: G-6 the yield row name falls back to an optional `varietyName` (live catalogue
  name first, AN-345 / BR-117), G-7 an archived kvartal on a recent row is named from the archived parcel list (same
  query key, no extra request), G-8 mock seed Sİ-020 PARTIAL / Sİ-021 CANCELLED on f4 «Sezon Bağı». Tests
  `src/test/ds5HarvestRecent.test.tsx`.

Test counts today (`it(` / `test(` lines, grep 2026-12-03): ds1 15, ds2 17, ds3 12, ds4 2 + 19, ds5 21 (18 at the
build plus the G-6 / G-7 / G-8 tests). Each slice's tests were seen red before the code (inventories «Tests» sections).

## Backend routes it reads

| Part | Route | Fields used | Source |
|---|---|---|---|
| Hero, Borclar, year cards | `GET /v1/dashboard/summary?farmId=<uuid>\|all` | `cash`, `cashByFarm[]`, `receivable{}`, `payable{}`, `expected`, `year`, `income`, `expense`, `profit`, `capexAllYears` (qəpik) | `ds1-shell-hero.md:15-19`; backend `dashboard-summary-response.dto.ts:51-85` |
| Signal strip | `GET /v1/dashboard/signals?farmId=&belowNormDays=0\|1\|7\|30` | `overdueReceivables`, `belowNorm`, `serviceDue`, `employeeDebt`, `attendanceMonth?` | `ds2-signals.md:15-23` |
| S0 pay day | `GET /v1/dashboard/signals` (since 2026-12-24) | `todayWages {total, groupCount, names}` | `ds2-signals.md:21-23` |
| Bağlararası lines | `GET /v1/dashboard/summary` `receivable.interFarm` / `payable.interFarm` (since 2026-12-24) | the two inter-farm figures | `ds3-debts-year-cards.md` header |
| Chart | `GET /v1/dashboard/monthly-chart?farmId=` | `year`, `months[12]` {`income`, `expense`, `cumulativeIncome`, `cumulativeExpense`}, null after the current month | `ds4-income-expense-chart.md` header |
| Yield | `GET /v1/dashboard/season-yield?farmId=` | `items[]` {`varietyId`, `harvestGram`}, most grams first | `ds5-harvest-recent.md` header |
| Recent | `GET /v1/dashboard/recent-operations?farmId=&limit=5` | `items[]` {`businessDate`, `taskTypeId`, `parcelId`, `status`}; 403 without field-work READ | `ds5-harvest-recent.md` header |
| «İxrac» hint | `GET /v1/exports/preview` (AN-115) | row count | `ds1-shell-hero.md` DS1-8 |

Roles (backend `rbac-matrix.ts` via the inventories): OWNER, ACCOUNTANT, MANAGER, VIEWER read the dashboard;
AGRONOMIST and OPERATOR get 403, have no nav item and land on Bağlar & Torpaq / Sahə işləri. No money mask today:
Dashboard amounts follow the money toggle only with the Finance masking slice FF-X-5 (DS1-21 deferred on Q611 a,
`docs/backend/FINAL-2026-12.md:30-41`).

Mock: `/dashboard/summary` stays in `src/mocks/handlers/finance.ts:6749` (it reads the finance helpers next to it); the
new routes (signals, monthly-chart, season-yield, recent-operations) are in `src/mocks/handlers/dashboard.ts`. Every mock
figure is derived from the mock's own records: the gate raised one confirmed income in the live MSW `db` and H1, H2, H3
and I1 moved by that amount; a second run moved the chart's July and its legend (`ds-group.md:30-34`, `:163-164`).

## Gaps shown as «—» until 2026-12-24 (api-need, history)

The contract now has the fields of AN-334 .. AN-345 ([[API Needs]]); «—» stays for a reader without the money right.

| AN / BR | Where | What the app shows today |
|---|---|---|
| AN-334 / BR-107 | H2 «Olacaq pul» | the backend `expected` as given, without the inter-farm part |
| AN-335 / BR-108 | S0 pay-day card | card shows on a pay day, sum and count «—», no names (Q669 a) |
| AN-336 / BR-109 | S1 «İşçilərə borc» | «{məbləğ} · — nəfər/briqada» (Q660 b) |
| AN-337 / BR-110 | B1 / B2 debt cards | backend totals without inter-farm; the bağlararası line «—» while `/balances/summary` is missing (Q665 c) |
| AN-338 / BR-111 | I3 «Sərmayə (capex)» | `capexAllYears` only, no «İlkin sərmayə» (Q671 a) |
| AN-339 / BR-112 | I4 «Ziyan — {il}» | «—», sub «mənfəətə/mayaya girmir» (Q672 a) |
| AN-340, AN-341 / BR-113 | chart «İlin xalisi», cross mark | «İlin xalisi: —», no mark |
| BR-114 | chart route text | docs only: `dashboard.controller.ts:52-55` says «six months», the service returns 12 |
| AN-342 / BR-115 | yield total and shares | «—» |
| AN-343 / BR-115 | yield under «Bütün bağlar» | one row per farm × variety, not merged by name |
| AN-344 / BR-116 | recent row task / parcel names | «—» for a deleted task type (archived parcels named since G-7) |
| AN-345 / BR-117 | yield row of a deleted sort | stored `varietyName` when the backend sends it, else «—» |

## Owner questions Q659 .. Q673

All «Cavab:» lines are empty (`docs/questions/ds.md`), so each is built on its «Default»; table in [[Open Questions]].
Q667 has nothing to build until Q611 is answered (a 403 today shows the card error with «Yenidən»).

## Gate (`docs/inventory/gates/ds-group.md`)

- Round 1 (15:04 - 15:17 by the report head, checker B's section says 15:20; two worker-medium checkers: A DS1 .. DS3, B DS4 + DS5; mock 5173 and the real backend 5180,
  1280 / 390) fail: 1 bug (G-2: S1 opened only «İşçi / briqada» while its figure includes salaried employees), 2 risk
  (G-6 deleted sort name, G-7 archived kvartal name), 5 nit (G-1, G-3, G-4, G-5, G-8 stale inventory text and unseeded
  states). Report `3f60dd8a`.
- Fixes `4d4af12a` (G-2), `c979afc4` (G-6, G-7, G-8), `2332a7d3` (docs). Full vitest after the fixes: 280 files, 4528
  tests (`ds5-harvest-recent.md` «Round 1 fixes» G-8 row). e2e before round 1: 42 passed (repo `progress.md`).
- Round 2 (16:48 - 17:08, about 20 min) pass, every round 1 finding confirmed fixed; nits R2-1 (more than 7 yield rows
  and one sort on two farms stay test-only) and R2-2 (real backend: S1 «40 ₼» opens an empty Kassa list because
  `/balances/wages/categories` is 404, BR-78). Commit `7d45b112`.

## Live scripts

`scripts/parity/ds/`: prototype `ds0-dashboard-proto.mjs`, `ds1-shell-hero-proto.mjs`, `ds2-signals-proto.mjs`,
`ds3-debts-year-proto.mjs`, `ds4-chart-proto.mjs` (prints the 05.11 «oracle»), `ds5-harvest-recent-proto.mjs`,
`ds5-row-proto.mjs`; app (mock and `backend` mode) `ds1-shell-hero-app.mjs`, `ds2-signals-app.mjs`,
`ds3-debts-year-app.mjs`, `ds4-chart-app.mjs`, `ds5-harvest-recent-app.mjs`, `ds-fix-r1-app.mjs`; real-backend data
`ds1-backend-seed.mjs`, `ds2-backend-probe.mjs`, `ds3-backend-seed.mjs`, `ds4-backend-seed.mjs`, `ds5-backend-seed.mjs`.
Outputs in `scripts/parity/ds/out/`; gate scripts and outputs in `scripts/parity/gates/ds/`.

## On the real backend on 2026-12-03 (history, `cdf45683`; replaced by «Backend sync» above)

Every dashboard read answers 200 and parses with no contract error for Owner and Viewer at 1280 and 390; the only
refused calls on load are `POST /v1/auth/refresh` 422 and `GET /v1/balances/summary` 422 (the bağlararası lines show «—»). With
the seeded data: H1 «3 315,50 ₼», H2 «2 475,50 ₼», H3 «−1 274,50 ₼» red, B2 «840 ₼», S1 «40 ₼ · — nəfər/briqada», S5
«2 işçi-gün · günəmuzd 2 · aylıq 0», yield «Fuji 1 250 kq», «Gala 55,5 kq», recent Sİ-003 ləğv, Sİ-002 gözləyir, Sİ-001
tamamlandı (`ds-group.md:39-45`, `:191-203`). Not seen there: «Bütün bağlar» (the seeded org has one farm).
Recipe and the other screens: [[Real Backend]].

## Not verified

- S0 live (no pay day on 2026-12-03), S3 «— son 7 gün» live, future months and the cross mark live (fields missing).
- G-6 live (no deleted sort with harvest in either seed), G-7 on the real backend (archiving would write to its DB).
- The 40 ₼ part of the real December expense (likely the DS5 harvest wage; not traced, `ds-group.md:170-171`).
- Whether the backend's kənar equals the prototype's kənar on the owner data (`ds3-debts-year-cards.md` «Not verified»).
