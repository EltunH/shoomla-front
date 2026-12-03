# Gate: DS - Dashboard (group gate, round 1)

Date: 2026-12-03
Checked: two fresh worker-medium checkers on `scripts/parity/gates/ds/BRIEF.md` (A: DS1 .. DS3, B: DS4 + DS5),
15:04 - 15:17 AST, on the mock app (5173) and the real local backend (5180); scripts and outputs in
`scripts/parity/gates/ds/`. Sections joined verbatim by the builder; only the id cell of each findings row is
renumbered, prose keeps the checker ids: A-1 = G-1, A-2 = G-2, A-3 = G-3, A-4 = G-4, B-3 = G-5, B-1 = G-6, B-2 = G-7, B-4 = G-8.
Overall: fail (1 bug, 2 risk, 5 nit, 0 q).

## Checker A - DS1, DS2, DS3 (round 1)

Date: 2026-12-03
Checked: prototype P:262-352, P:8553-8556, P:8689-8749, P:10958-10980, P:14345-14387, P:9230-9256 (live, owner data
`agri-data-2026-11-03.json`, Sahib on «Quba Bağı» and «Bütün bağlar», 1280 / 390); app `/` on the mock
(http://localhost:5173: sahib on Quba, «Bütün bağlar», Şamaxı; muhasib, menecer, baxis, operator, aqronom; teskilat and
bos on «Bütün bağlar» and their own farm; yeni; sezon on Sezon Bağı and Böyük Bağ; sezonbaxis) and on the real backend
(http://localhost:5180, Owner `sahib@` and Viewer `baxis@`, «Demo Bağı») at 1280 and 390; code of `src/features/dashboard/`
(`schemas.ts`, `api/dashboardApi.ts`, `DashboardView.tsx`, `HeroCards.tsx`, `SignalStrip.tsx`, `DebtsYearRow.tsx`),
`RequireModule.tsx`, the DS diffs of `FieldWorkView.tsx`, `BalanceSections.tsx`, `PayablesSection.tsx`, the mock
`/dashboard/summary` (`src/mocks/handlers/finance.ts:6749-6806`) and `/dashboard/signals` (`src/mocks/handlers/dashboard.ts`),
the backend DTOs (`Shoomla Backend` `cdf45683` `src/modules/dashboard/models/dashboard/*.ts`, service :86-104).
Scripts (mine, read only, launched through `../bg5/lock.mjs`): `scripts/parity/gates/ds/A-app.mjs`, `A-proto.mjs`; outputs
`scripts/parity/gates/ds/out/A-app-1280-{sahib,clicks,derive,roles,farms,farms-all,fail}.txt`, `A-app-390-sahib.txt`,
`A-proto-1280.txt`, `A-proto-390.txt`, `A-real-1280.txt`, `A-real-390.txt`, `A-real-1280-fail.txt`.
Commands: `npm run i18n:check` «en: ok (4823 keys, parity with az)»; `npx vitest run` of the three DS1 .. DS3 test files:
3 files, 44 tests passed.

Common evidence (all three inventories):

- Mock figures follow the mock's own records: `A-app-1280-derive.txt` - one confirmed 2026 INCOME `ev-gs-006` (f1) raised
  by 100 000 qəpik in the live MSW `db` (module imported by its `performance` resource URL); after a visit away and back
  H1 13 440 -> 14 440 ₼, H2 23 115 -> 24 115 ₼, H3 280 -> 1 280 ₼, I1 3 300 -> 4 300 ₼, the summary read 200 with
  `income` 430 000. No fixed demo numbers in `/dashboard/summary` or `/dashboard/signals` (code read: sums of `db`
  records and the finance / alerts helpers).
- Zod vs the real DTOs: `dashboardSummarySchema`, `dashboardSignalsSchema` match the DTO fields one to one (`year`
  nullable, `attendanceMonth` optional with `month` nullable; `signals` DTO :5-63), both typed `satisfies
ApiSchemas[...]`; real backend reads 200 and parse with no contract error for Owner and Viewer at 1280 and 390
  (`A-real-*.txt`: console errors only the two 422 lines below).
- Real backend values equal the backend fields as formatted: summary `cash 331550`, `expected 247550`, `profit -127450`,
  `payable.total 84000`, `income 150000`, `expense 277450`, `capexAllYears 45000` -> «3 315,50 ₼», «2 475,50 ₼»,
  «−1 274,50 ₼» (red, white card), Verəcək «840 ₼», «1 500 ₼», «2 774,50 ₼», «450 ₼»; signals `employeeDebt.amount 4000`
  -> «40 ₼ · — nəfər/briqada» amber; `attendanceMonth {workerDays 2, crewHeadDays 2, staffDays 0}` -> info chip «2
  işçi-gün · günəmuzd 2 · aylıq 0» (the S5 filled text, not reached live before). `/balances/summary` answers 422
  VALIDATION (`uuid is expected`), the bağlararası lines show «—», no retry (one 422 per load). The Viewer sees the same
  figures, no 403 (no `initial-investment` read).
- Failed reads (real app, routes fulfilled 500 once, `A-real-1280-fail.txt`): three ErrorStates (hero, strip, block
  row), head and «İxrac» stay; the hero's «Yenidən cəhd et» re-reads the shared summary and both the hero and the block
  row come back; the strip keeps its own error until its own retry. On the mock the same routing cannot reach MSW's
  service worker (`A-app-1280-fail.txt`: nothing intercepted); covered by the unit tests B1-15, B2-14, B3-11 (passed).
- «Bütün bağlar» under `teskilat@` / `bos@` (`A-app-1280-farms-all.txt`): reads `farmId=all` 200 on summary, signals,
  payroll-today, balances/summary; every figure 0 because the orchards in their scope (f4 / f5, f3) hold no finance
  record (their own farm reads answer 0 as well). Judged data, not a seed gap: the summed «Bütün bağlar» state with
  figures and the inter-farm lines is reachable as Sahib (`A-app-1280-sahib.txt` «S Bütün bağlar»: H1 16 440 ₼ = f1
  13 440 + f2 3 000 from `cashByFarm`, bağlararası 1 000 ₼ on both debt cards).
- Roles (`A-app-1280-roles.txt`): Mühasib, Menecer, Baxış land on `/`, see every figure as Sahib, no read-only banner;
  Operator lands on `/field-work`, Aqronom on `/orchards`, no toast at sign-in, no İdarə paneli nav item; `/` by URL and
  `/finance` by URL both send them back to their landing with «Bu modul rolunuza açıq deyil.» and no dashboard read
  (Q664 a, app-wide guard: other modules redirect as before, now with the toast).

### DS1 `ds1-shell-hero.md`

Result: pass

Rows walked: DS1-1 .. DS1-22 and B1-1 .. B1-18. Built rows confirmed live: head «İdarə paneli» / sub; «İxrac» opens
«Hesabat ixracı», Escape keeps it, outside click closes at 1280 (OQ-18, `docs/OWNER_QUESTIONS_2026-11-03.md:22`) and keeps
it at 390 (full width), «Ləğv et» closes; hero grid `318.656px 318.672px 318.656px` gap 14 mb 20 (proto the same), 390
`362px` gap 12 mb 16 (proto the same); cards 319×109 (390: 362×100), pad 16px 18px (390: 14px 16px), green card
`rgb(240,253,244)` border `rgb(74,222,128)` when the value ≥ 0 on H1 / H2 only, value 30px (390: 26px) `rgb(21,128,61)`
or `rgb(220,38,38)` below 0 (proto Quba H2 / H3 white with red values, app real H3 the same); clicks and Enter: H1, H2
`/finance?tab=cash`, H3 `/finance` (Gəlir); Tab order İxrac -> H1 -> H2 -> H3 -> strip -> blocks (DS1-18 deviation, links);
empty orchard (yeni, bos own farm) every card «0 ₼», H1 / H2 green; overflow 1280/1280 and 390/390. AN-334, BR-107,
AN-115 exist (`docs/API_NEEDS.md`, `docs/backend/w9/BACKEND_REQUESTS.md`). DS1-21 deferred on Q611 a
(`docs/backend/FINAL-2026-12.md:30-41`) holds.

| id  | severity | inventory row | finding                                                                                                                                                                                                                           | evidence                                                                                                        |
| --- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| G-1 | nit      | DS1-9         | Ending «deferred» cites Q131 b, which is an owner answer, not an open question: the row is built on that answer (drawer type list filtered by module read and «Pul məbləğlərini görür»). The ending should read `built` (Q131 b). | `DashboardView.tsx` `seesMoney={allowsToggle(access, 'finance.SEE_MONEY')}`; `docs/questions/bf.md:18` «Q131 b» |

### DS2 `ds2-signals.md`

Result: fail

Rows walked: DS2-1 .. DS2-18 and B2-1 .. B2-17. Confirmed live: row flex gap 10 pb 16 border-bottom 1px
`rgb(226,232,240)` margin 4px 0 20px (= P:302); amber cards first in list order, then chips (mock Quba S1, S2, S4 cards;
S3, S5 chips); card 13px 16px r 12 `rgb(255,251,235)` / `rgb(253,230,138)`, 390 full width 362 (proto the same); chip pad
8px 13px, 33 high, `rgb(248,250,252)`; the S3 label suffix from `belowNorm.days` (mock «— son 7 gün»; real backend reads
without `belowNormDays`, the backend default 7, as the alerts page: the real farm settings carry no
`belowNormWindowDays`); S5 info chip with figures on the real backend; clicks and Enter on every signal: S1
`/finance?tab=cash&section=payable&type=WORKER` (Kassa, «Verəcək — kənar», «İşçi / briqada» pressed), S2 Kassa «Bu gün»,
S3 journal with status «Norma altı», S4 `/machinery`, S5 «Davamiyyət tabeli» month «2026-12»; «Hamısı» drops `type` from
the URL. AN-335, AN-336, BR-108, BR-109 exist. The chip radius `3.35544e+07px` vs `999px` (same pill) as the inventory
says.

| id  | severity | inventory row        | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | -------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-2 | bug      | DS2-14, DS2-6        | S1 «İşçilərə borc» opens a list that hides part of its own figure. The signal's amount is the backend's `employeeDebt.amount` = salaried employees owed + open wages (DTO `dashboard-signals-response.dto.ts:41`), but the link filters Verəcək to `WORKER` («İşçi / briqada», the day-wage crews only); the monthly employees are the separate type `EMPLOYEE` «İşçi» (`features/finance/schemas.ts:107-113`), so their salary debt is not in the opened list. Prototype: the sum and the filter are the same set (P:14368 sums `type==='İşçi / briqada'`, P:14373 filters `apType:'İşçi / briqada'`; every worker debt is that type, P:8325), and the opened list adds up to the signal. Fix needs a target that shows both WORKER and EMPLOYEE rows (no filter, or both types) or a backend split; a test that the S1 target lists every row behind `employeeDebt`. | app mock Quba: S1 «2 235 ₼» (`employeeDebt.amount 223500` = `payable.employees 160000` + `wages 63500`); after the click the list shows only «İşçi / briqada» rows 465 + 100 + 70 ₼ …; after «Hamısı» «Kamran Əliyev · İşçi · 1 600 ₼» appears (`A-app-1280-clicks.txt` «K S1 payables section», «K S1 after Hamısı»). Prototype Quba: S1 «4 856 ₼ · 6 nəfər/briqada», the opened «İşçi / briqada» list 1 600 + 1 200 + 1 000 + 654 + 385 + 17 = 4 856 ₼ (`A-proto-1280.txt` «P S1 click page») |
| G-3 | nit      | Not verified, DS2-11 | The inventory's «Not verified» still lists «The real backend's answer (setup pending)» and «S5 with figures», while its header reports the real backend runs; S5 with figures is now seen on the real backend («2 işçi-gün · günəmuzd 2 · aylıq 0», info chip). Stale text only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `ds2-signals.md:144-147`; `A-real-1280.txt` «chip+info: Davamiyyət — cari ay»                                                                                                                                                                                                                                                                                                                                                                                                                   |

### DS3 `ds3-debts-year-cards.md`

Result: pass

Rows walked: DS3-1 .. DS3-22 and B3-1 .. B3-13. Confirmed live: block row `384.797px 577.188px` gap 22, borc
`185.391px 185.406px`, il `281.594px 281.594px` gap 14 (= proto 1280); 390 `362px` gap 16, borc `362px`, il `175px 175px`
gap 12 (= proto 390); debt cards 185×202 at 1280 (proto 216 with its two-line subs, same stretch rule), 362×141 at 390
(= proto); year cards 282×94 at 1280, 175×108 at 390 (= proto 175×108); white `fnC(false)` cards r 14 pad 16px 18px
(both widths, = proto); texts and colour classes as P:8736-8748, P:10973-10980 with the Q665 c / Q671 a / Q672 a
endings (card totals the backend's, bağlararası from `/balances/summary` or «—», I3 `capexAllYears` with «birdəfəlik
investisiya · bütün illər», I4 «—» with «mənfəətə/mayaya girmir»); bars: mock Quba 95/5 and 100/0, Şamaxı Verəcək 6/94,
real 0/0 and 100/0, empty 0/0; clicks / Enter: Alacaq `section=receivable` («Alacaq — kənar» pressed), Verəcək
`section=payable`, Gəlir `tab=income`, Xərc `tab=opex` («Məsrəf»), Sərmayə `tab=capex`, Ziyan `tab=write-offs`. No
frontend formula beyond the bar's display share of two backend figures (P:8743). AN-337 .. AN-339, BR-110 .. BR-112,
AN-102, AN-104, BR-62 exist.

| id  | severity | inventory row                  | finding                                                                                                                                                                                                                                                                                                                                                 | evidence                                                                                                                                             |
| --- | -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-4 | nit      | Questions, B3-13, Not verified | The section still carries the questions as unnumbered «DS3-QA / QB / QC» (they are Q665, Q671, Q672 in `docs/questions/ds.md`); B3-13 says «while `/balances/summary` 404s» where the real backend answers 422 VALIDATION (the header row says 422); «Not verified» still says «The real backend's figures and shape (setup pending)». Stale text only. | `ds3-debts-year-cards.md:107`, `:126-148`, `:167-170`; `docs/questions/ds.md` Q665 / Q671 / Q672; `A-real-1280.txt` reads «422 /v1/balances/summary» |

### Not verified (checker A)

- S0 «BU GÜN işçi ödəniş günüdür» live (no mock or real wage due on 2026-12-03; unit test B2-8 passed).
- The S3 period pick on Xəbərdarlıqlar followed by the strip (B2-7) live: not re-run, unit test passed.
- S5 click under «Bütün bağlar» (the tabel without a farm pick) live.
- The S5 info chip at 390 with figures wraps to 362×48 on the real backend; the prototype has no state with S5
  figures (no December rows in the owner data), so the wrap is not compared.
- The drawer's start type `fin` and its hint row count live (my run read the drawer's first lines only; code
  `initialType="fin"`, tests B1-5 .. B1-7 passed); the drawer type list per role (Mühasib 7) live.
- Failed reads on the mock live (MSW's service worker is not reachable by Playwright routing); checked on the real
  backend instead.

<!-- Gate DS group, round 1, checker B (DS4, DS5). 2026-12-03, 15:04 - 15:20 AST. -->

## ds4-income-expense-chart.md

Checked: change file `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md` C:80-254 (markup, logic, checks),
P:8519 (`M` = vw < 820; app `--breakpoint-md: 820px`, `src/app/styles.css:13`). Code `IncomeExpenseChart.tsx:1-281`,
`chartFormat.ts:1-23`, `schemas.ts:35-60`, `dashboardApi.ts:58-69`, mock `src/mocks/handlers/dashboard.ts:43-83`.
Backend `cdf45683`: DTO `dashboard-chart-response.dto.ts`, `dashboard.service.ts:109-125`, `fin-event.repo.ts:120-150`,
`dashboard.controller.ts:49-56`, `rbac-matrix.ts:119/172/219/263/316/360`. Own live runs (scripts
`scripts/parity/gates/ds/B-ds45.mjs`, `B-oracle.mjs`, `B-proto.mjs`): mock `out/B-farms-1280.txt`, `out/B-farms-390.txt`
(sahib@ Quba / Şamaxı / «Bütün bağlar», teskilat@ and bos@ own + «Bütün bağlar», yeni@, sezon@ own + Böyük Bağ),
`out/B-oracle-1280.txt`, `out/B-oracle-390.txt`, `out/B-mutate.txt`, `out/B-roles.txt`, `out/B-clicks-1280.txt`,
`out/B-clicks-390.txt`; real backend (5180, Owner + Viewer) `out/B-backend-1280.txt`, `out/B-backend-390.txt`,
`out/B-oracle-backend.txt`; prototype with the owner data `out/B-proto-1280.txt`, `out/B-proto-390.txt`. Vitest
`ds4ChartFormat` + `ds4DashboardChart` + `ds5HarvestRecent` 39 / 39; `npm run i18n:check` «en: ok (4823 keys, parity
with az)».
Result: pass

Holds (measured):

- 05.11 rules on the app's own month figures (B-oracle: C:133-138 k-format, C:160-172 axis, C:193-215 bars and figures,
  phone rule at 390): «oracle diff []» on every mock farm and role at 1280 and 390, and on the real backend for Owner and
  Viewer at both widths; legend and ticks equal the oracle (Quba 3,3k / 3k, ticks 0 / 1,5k / 3k / 4,5k; empty year «0»
  only, Q659 b); current month label 700 Dek, 11px (390: 10px).
- No frontend formula behind a figure: legend = the backend's `cumulativeIncome` / `cumulativeExpense` of the last
  non-null month; net and cross mark only from `netToDate` / `crossMonth` (absent on both backends: «İlin xalisi: —»
  rgb(51,65,85), no mark). Axis step, bar heights and point y are display scaling only (C:13-15). AN-340, AN-341 (BR-113)
  and BR-114 exist; the six-months route text is real (`dashboard.controller.ts:52-55`).
- Zod vs DTO: `year` int|null, `months[]` four int|null figures, matches the DTO; `netToDate` / `crossMonth` optional
  extras. Real backend 200, no contract console error (only 422 `auth/refresh` and 422 `balances/summary`, DS3's).
- «Bütün bağlar»: sahib@ «Bütün bağlar» sends `farmId=all`; every month's income and expense = Quba + Şamaxı
  («months differing: []»), legend 6,3k / 3k, ticks 0 / 2,5k / 5k / 7,5k.
- Mock derived from its own data: raising the confirmed income GS-006 (f1, 2026-07-20) by 10 000 ₼ in the live mock
  `db` moved İyl to «gəlir 10 180 ₼» and the legend 3,3k → 13,3k (`out/B-mutate.txt`).
- Roles: Mühasib, Menecer, Baxış see the Owner's Quba chart; Aqronom → `/orchards`, Operator → `/field-work` with the
  toast «Bu modul rolunuza açıq deyil.» (Q664 a), no dashboard read sent.
- Clicks: a chart month click changes nothing; Tab never stops in the chart card (1280, 390); cursor auto.
- Geometry: card 587×369 at 1280 (proto 353, the 05.11 panel is 16 higher; proto «Bütün bağlar» 428), 362×416 at 390,
  card scroll 585/585, 360/360, page 1280/1280, 390/390; DOM 521 (≤ 1 500, C:254; the row's 454 predates DS5).
- Real backend values against the seeds: İyl expense 700 ₼ and Sen income 1 500 ₼ (`ds4-backend-seed.txt`); Dek expense
  2 074,50 ₼ = DS1 1 234,50 + DS3 800 + 40 ₼ not traced (likely the DS5 harvest wage; not verified).

| id  | severity | inventory row        | finding                                                                                                                                                                                                                                                                                                                                                                                                                             | evidence                                                                                                              |
| --- | -------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| G-5 | nit      | DS4-28, «Built» note | The inventory says «Bütün bağlar» with figures was not reached live («the mock's season orchards have no finance records»). It is reachable: sahib@ «Bütün bağlar» shows legend 6,3k / 3k and each month equals Quba + Şamaxı. The teskilat@ / bos@ zeros are the data, not a seed or handler gap: f3, f4 and f5 hold no finance events, work entries or harvest lines (sezon@ own and Böyük Bağ are empty in all three cards too). | `out/B-farms-1280.txt`, `out/B-oracle-1280.txt` «Bütün = Quba + Şamaxı, months differing: []»; reads `farmId=all` 200 |

## ds5-harvest-recent.md

Checked: P:397-442, P:8345-8362, P:8792-8813 through the live prototype (`out/B-proto-1280.txt`, `-390.txt`: Quba,
«Bütün bağlar», QA-SEZON). Code `SeasonYieldCard.tsx:1-102`, `RecentOperations.tsx:1-111`, `schemas.ts:62-106`,
`dashboardApi.ts:26-56`, mock `dashboard.ts:85-165`, `fieldWork.ts` `inJournalOrder` (commit `33f884cb`: the journal
list's sort moved into the helper unchanged, `.sort` → `.toSorted`). Backend: DTOs `dashboard-season-yield-response`,
`dashboard-recent-response`, `dashboard-recent-query`, `dashboard.constant.ts:4-6`, `maya.repo.ts:100-121`,
`work-entry.repo.ts:143-168`, `dashboard.service.ts:167-178`, `WorkEntryStatus` (4 values),
`CreateWorkEntryHarvests.ts:25` (quantity > 0), `variety.service.ts:165-190`, `catalogue.repo.ts:88-90`. Same runs as
above.
Result: fail

Holds (measured):

- Yield: title 15px/600, sub 11.5px/400 rgb(148,163,184) mb 14 (= proto), row mb 15, name 13px/500 rgb(51,65,85),
  figure 13px/600, share 400 rgb(148,163,184), track 9px rgb(241,245,249) r 6, fill rgb(22,163,74); figures «5 000 kq»,
  «55,5 kq» (Q662 b); total and share «—» (AN-342 exists); empty: the two lines 12.5px/400 rgb(100,116,139) lh 20px pad
  20px 0, no total (Şamaxı, yeni@, sezon@, teskilat@ / bos@ «Bütün bağlar»). Bar width = grams / first row (display
  scale): mock 100 / 80 / 20 %, real 100 / 4 % (Gala 55,5 of Fuji 1 250).
- Recent: card mt 18, head 15px/600 pad 16px 20px, border-bottom rgb(241,245,249); th 11.5px/600 rgb(148,163,184) ls
  0.46px, pads 10px 20px / 10px 12px, thead rgb(248,250,252) (= proto); td date 13px/400 rgb(100,116,139) pad 11px 20px,
  type 13px/500 rgb(15,23,42), block 13px/400 rgb(71,85,105); pills «tamamlandı» rgb(220,252,231)/rgb(21,128,61),
  «ləğv» rgb(254,226,226)/rgb(185,28,28) (real), «gözləyir» rgb(241,245,249)/rgb(71,85,105) 65×20; row h 45; header term
  «KVARTAL» Quba, «PARSEL» Şamaxı; card 984×313 at 1280 (= proto), empty 984×88 (= proto); 390: card 362, table 499 in a
  360 scroller (DS5-29 as written), page 390/390.
- Order and scope: real backend Sİ-003 CANCELLED, Sİ-002 PENDING, Sİ-001 COMPLETED (newest plan first, cancelled row in,
  `ds5-backend-seed.txt`); sahib@ «Bütün bağlar» mixes Quba and Şamaxı rows, each named from its own farm; `limit=5`.
- Mock derived from its own data (`out/B-mutate.txt`): +900 000 kq on Sİ-007's Golden line → «Golden 905 000 kq», the
  other bars 2 %; Sİ-015 re-dated 2026-12-02 → first row «02.12.2026».
- Roles: Mühasib, Menecer, Baxış = the Owner's rows (mock); Baxış = Owner on the real backend; Aqronom / Operator
  redirected with the toast. Clicks: recent row and yield row clicks change nothing, no dialog, no non-auto cursor,
  hover rgb(248,250,252); Tab at 1280 never enters the cards; at 390 only the table's scroll wrapper takes focus, Enter
  there does nothing (DS5-29 / DS5-30 as written).
- Zod vs DTO: yield `harvestGram` int, `totalGram` / `sharePct` optional extras; recent `status` = the four
  `WorkEntryStatus` values, `parcelId` nullable only for the mock's kvartal-less import (looser than the DTO). Real
  backend 200, no contract error. A first row of 0 g cannot happen (CHECK quantity > 0), so the bar never divides by 0.

| id  | severity | inventory row                | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | evidence                                                                                               |
| --- | -------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| G-6 | risk     | DS5-9 (missing state)        | A season's harvest of a user sort deleted since shows «—» as the row name, and the inventory has no row or AN for it. Owner Q230 b: a sort that plantings hold is soft-deleted, never blocked (AN-221); the backend's delete has no usage check (`variety.service.ts:165-190`) and the list drops deleted rows (`catalogue.repo.ts:88-90` with `softDeleted: true`, `variety.repo.ts:27-33`); `useVarietyNames` falls back to «—» (`usePlantingQueries.ts:56`). The prototype keys the row by the sort name on the record (P:8798-8800). Add the row with its ending (AN-221 `includeDeleted` lookup, or a name snapshot on the yield item via a new AN / BR) and a test. Whether `season_harvest` still counts a deleted sort's lines: not verified. | code lines cited; not reproduced live (no deleted sort with harvest in the mock or the real seed)      |
| G-7 | risk     | DS5-24                       | An archived kvartal on a recent row shows «—» although the app already reads archived parcels (`useArchivedParcels`, `src/features/plantings/hooks/useActiveParcels.ts:26-28`, the «Kvartallar» list). `RecentOperations.tsx:84`, `:89` look only at the ACTIVE list, so the label that is in reach is dropped; the journal at least shows the position snapshot (`useFieldWorkLookups.ts:31-32`); the prototype prints the row's stored text (P:435). Frontend logic first (CLAUDE.md 2026-11-30): look the id up in the archived list too, keep AN-344 for what only the backend can give (a deleted task type, a label snapshot).                                                                                                                  | code lines cited; not reproduced live (no archived kvartal among the first five rows of any mock farm) |
| G-8 | nit      | DS5-6, DS5-8, DS5-21, DS5-26 | Definition of done 5: these states are only in unit tests, not live in any seed: more than 7 yield rows (mock max 3, real 2), a PARTIAL «yarımçıq» pill (no PARTIAL entry in the mock seed), «ləğv» among a mock farm's first five rows (one CANCELLED entry, `src/mocks/fieldWork.ts:851`, never in the first five; seen only on the real backend), the same sort name on two farms under «Bütün bağlar» (AN-343's visible case).                                                                                                                                                                                                                                                                                                                    | `out/B-farms-1280.txt`, `out/B-farms-390.txt`; grep `status: 'PARTIAL'` in `src/mocks`: none           |

Not verified (checker B):

- The «İxrac» drawer (Escape / outside click, OQ-18) and the other modules' `RequireModule` guard after Q664 a: DS1,
  checker A's part; B saw the toast only on `/` for Aqronom and Operator.
- Future months live (December is the current month; covered by the DS4-22 test only); the cross mark and the coloured
  net (no `crossMonth` / `netToDate` on either backend).
- The 40 ₼ part of the real backend's December expense (see DS4 «Holds»).
- The money-toggle state (DS4-32, deferred on Q667 / Q611) and the 403 card hiding of DS5-31 live (test only; no custom
  role in the mock run).
- A real-backend «Bütün bağlar» (`farmId=all`): the seeded org has one farm.

## Round 2

Date: 2026-12-03
Wall time: 16:48 - 17:08 AST (about 20 min).
Checked: fix commits `4d4af12a` (G-2), `c979afc4` (G-6, G-7, G-8), `2332a7d3` (docs: G-1 .. G-8), each `git show` read in
full. Mock app http://localhost:5173 (Sahib on Quba and «Bütün bağlar»; Mühasib, Viewer `baxis@`, Menecer; `sezon@`
Sezon Bağı / Böyük Bağ; `teskilat@` «Bütün bağlar» / Sezon Bağı; `sezonbaxis@`), real backend http://localhost:5180
(Owner `sahib@`, Viewer `baxis@`), 1280 and 390, mouse and Enter. Script (mine, read only, through `../bg5/lock.mjs`):
`scripts/parity/gates/ds/R2-app.mjs`; outputs in `scripts/parity/gates/ds/out/`: `R2-kassa-mock-1280.txt`,
`R2-kassa-mock-390.txt`, `R2-kassa-real-1280.txt`, `R2-kassa-real-390.txt`, `R2-roles-mock-1280.txt`,
`R2-recent-mock-1280.txt`, `R2-recent-mock-390.txt`, `R2-g7-mock-1280.txt`, `R2-seed-mock-1280.txt`.
Tests: `npx vitest run` of `ds2DashboardSignals`, `ds5HarvestRecent`, `fieldWork`, `ds3DashboardDebtsYear`,
`fx5dOwnerDefaults`, `bf2bAlertsFinance`, `contractBW8j2`, `finance`, `financeOpening`: 9 files, 352 tests passed
(`R2-vitest.txt`); the 44 test files that sign in as `sezon@` / `teskilat@` (`R2-sezon-test-files.txt`): 744 tests
passed (`R2-vitest-sezon.txt`).

Controls that read `?type=` / `BalanceFilters.types` (grep `[&?]type=`, `filters.type`, `useBalancesQuery(` under
`src`): the only link into Kassa with a `type` is `SignalStrip.tsx:96`; `PayablesSection.tsx:30-50` is the only reader of
`type`; `pickBalances` (`financeApi.ts:362-376`) is the only reader of `types`; `PayablesStrip.tsx:23`, `:136` and
`ReceivablesSection.tsx:58`, `:60` pass no type. The alert targets (`alertRoutes.ts:11-12`), DS3 (`DebtsYearRow.tsx:75`),
the hero (`HeroCards.tsx:39`) and `PartyBalance.tsx:51` carry `section` only. `MayaExplain.tsx:216` `filters.type` is
the Maya filter, another type.

| R2-n | severity | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | evidence                                                                                                  |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| R2-1 | nit      | G-8 follow-up: two DS5 states stay test-only (more than 7 yield rows, DS5-8; the same sort on two farms under «Bütün bağlar», DS5-6). The DS5 reason holds for f4 / f5: no season (`src/mocks/plantings.ts:388-424` seeds f1 / f2 seasons only) and 2 / 0 sorts (`:205-206`). For f1 / f2 it is a cost estimate, not a measurement: f1 / f2 hold 12 sorts (`grep "base('var-f[12]"` = 12) and f2 has its own Golden (`var-f2-golden`, `:203`) beside f1's, so a current-season f2 Golden harvest line would reach DS5-6 live; how many pinned figures it would move was not measured. Same severity as round 1, docs choice, no wrong figure. | `docs/inventory/drafts/ds5-harvest-recent.md` «Not added (G-8)»; plantings.ts lines cited                 |
| R2-2 | nit      | Real backend, not a G-2 regression: S1 «40 ₼ · — nəfər/briqada» opens `type=EMPLOYEE,WORKER`, but no «İşçi» / «İşçi / briqada» chip exists (the crew read `/balances/wages/categories` is 404 and is swallowed to `[]`, `financeApi.ts:703-709`), so no chip is pressed, «Hamısı» is off, and the list says «Seçilmiş bağda açıq verəcək yoxdur.» while the signal says 40 ₼. Documented in the DS2 «Round 1 fixes» G-2 row and «Not verified» (BR-78). The «Not verified» wording understates it: it was measured (0 vs 40), not unverified.                                                                                                 | `R2-kassa-real-1280.txt` lines 2-14, 38-50; `R2-kassa-real-390.txt` the same; `ds2-signals.md` :148, :161 |

Round 1 findings:

- G-1: confirmed fixed. DS1-9 ends `built on the owner answer Q131 b … DS gate G-1, was «deferred»`; the count line reads
  «built 19, api-need 1, deferred 1, n-a 1» (22 rows; the one deferred is DS1-21, Q611 a)
  (`ds1-shell-hero.md:44`, `:56`, `:77-80`).
- G-2: confirmed fixed (mock); real backend as R2-2. Mock Quba, Sahib, 1280 and 390, click and Enter: S1 «2 235 ₼» ->
  `/finance?tab=cash&section=payable&type=EMPLOYEE,WORKER`, chips «İşçi [on]», «İşçi / briqada [on]», «Hamısı» and
  «Təchizatçı» off; rows Kamran Əliyev İşçi 1 600 + 465 + 100 + 70 = 2 235 ₼ = the signal; the same 4 rows as the
  İşçi + İşçi / briqada rows under «Hamısı». «Bütün bağlar»: «2 295 ₼» = 1 600 + 465 + 100 + 70 + 60, 5 = 5 rows. Reload
  keeps the URL and both chips. «İşçi / briqada», «İşçi», «Hamısı» each filter to their type (1 / 3 / 7 rows) and drop
  `type` from the URL; a second pick after the first keeps one type. Edge URLs: `type=FOO,WORKER` keeps WORKER only,
  `type=` -> «Hamısı», `type=SUPPLIER` -> «Təchizatçı», `type=WORKER,WORKER` -> WORKER. The «Alacaq — kənar» card ->
  `?tab=cash` (age chips shown), the «Verəcək — kənar» card -> `?tab=cash`, «Hamısı» on; DS3 Verəcək ->
  `section=payable`, «Hamısı» on; an alert row «… verəcək: 465 ₼» -> `section=payable`, «Hamısı» on. Mühasib, Viewer
  `baxis@`, Menecer: the same URL, chips and 2 235 = 2 235. Overflow 1280/1280, 390/390; console errors only the
  pre-login `401 /auth/refresh` (`R2-kassa-mock-*.txt`, `R2-roles-mock-1280.txt`). Test «Kassa opens «Verəcək — kənar»
  with every row behind `employeeDebt` …» asserts both chips pressed and only those two row types.
- G-3: confirmed fixed. The stale lines are gone; `ds2-signals.md:156` says so; «Not verified» (:158-161) keeps S0, S3
  «son 7 gün», terminology and the real S1 sum (see R2-2).
- G-4: confirmed fixed. Questions carry Q665 / Q671 / Q672 «(was DS3-QA / QB / QC)» (`ds3-debts-year-cards.md:126-144`);
  B3-13 and test 6 name 404 / 422 (:107, :118); the «setup pending» line is gone (:169-170, «Not verified» :175).
- G-5: confirmed fixed. DS4-28 ending cites sahib@ «Bütün bağlar» legend 6,3k / 3k, each month = Quba + Şamaxı
  (`ds4-income-expense-chart.md:66`, `:96-99`).
- G-6: confirmed fixed (code and test; not reproducible live). `useVarietyNames` returns
  `names.get(varietyId) ?? stored ?? '—'` (`usePlantingQueries.ts:59`): the live catalogue name first, the optional
  `varietyName` (`dashboard/schemas.ts:78`) only when the id is not listed, else «—»; only `SeasonYieldCard.tsx:78`
  passes the second argument (grep of `useVarietyNames(` callers: CostPriceView, IncomeCards, damageRows call with one).
  Test DS5-9b passes: «Köhnə sort» from `varietyName`, the live «Golden» over `GOLDEN_DELICIOUS`, «—» without either.
  AN-345 (`docs/API_NEEDS.md:355`) and BR-117 (`docs/backend/w9/BACKEND_REQUESTS.md`) exist and say the DTO has
  `varietyId` only, the list drops soft-deleted sorts, no read by id, `includeDeleted` 422. The mock sends no
  `varietyName`, so the named fallback is test-only.
- G-7: confirmed fixed, live. Sahib Quba: f1k1 (the first recent row, Sİ-015 Budama) set ARCHIVED in the page's mock
  `db`; after the 30 s cache (`STALE_MS`, `queryClient.ts:6`) the land list read answers `f1k1 status ARCHIVED` and the
  row still reads «Alma bağı · 1-ci kvartal» (before the fix the ACTIVE-only lookup gave «—»). One `/v1/parcels` read per
  mount (orchards, then home), no extra request for the archived list (same key `landKeys.parcelList`,
  `useLandQueries.ts:64-68`) (`R2-g7-mock-1280.txt`, `R2-recent-mock-390.txt`). Test DS5-24 (gate G-7) passes.
- G-8: confirmed fixed. `sezon@` Sezon Bağı, `teskilat@` «Bütün bağlar» and Sezon Bağı, `sezonbaxis@`, at 1280 and 390:
  «20.11.2026 | Budama | Alma bağı · 1-ci kvartal | yarımçıq» (pill `rgb(241,245,249)` / `rgb(71,85,105)`) and
  «18.11.2026 | Budama | … | ləğv» (`rgb(254,226,226)` / `rgb(185,28,28)`); Böyük Bağ stays empty. Live mock `db`: the two
  lines have crew 0, staff 0, harvest 0, materials 0, attendees 0, `wageStatus` / `wageTotal` / `wageDocNo` null, no
  finance record, machine and water null, no responsible person; no finance event refers to them; they are the only f4 /
  f5 work lines. `sezon@` screens: journal «2 / 2 qeyd» (the two lines), Məsrəf «Ümumi məsrəf 0 ₼», Maya «cari · 0»
  (`R2-seed-mock-1280.txt`). No alert: `workAlerts` needs `belowNorm` / `doseDeviation` or a PENDING plan
  (`src/mocks/alerts.ts:637-660`); doc numbers Sİ-020 / Sİ-021 were free in the seed (sequence starts at 36). FW-01a:
  `sahib@` holds FARMS (f1, f2; `fixtures.ts:27`), and before the fix every seed line was on f1 / f2, so the narrowed
  count equals the old one; the 44 `sezon@` / `teskilat@` test files pass (744). The two unseeded states: R2-1.

Not verified:

- G-6 live: no deleted user sort with a current-season harvest in the mock or the real seed; the backend sends no
  `varietyName` yet (AN-345).
- G-7 on the real backend: archiving a real kvartal would write to its database (read-only run).
- G-8 tabel and stock screens live: my URLs (`/field-work?tab=attendance`, `/stock`) did not open them; covered by the
  `db` fields above (no staff, attendee or material) and the 744 passing tests.
- The full `npx vitest run` and `npm run e2e`: not run in round 2 (the fix agent reports the full suite).
- The prototype was not re-opened: round 2 used the round 1 prototype facts (P:14368, P:14373, P:8325).

Overall (round 2): pass
