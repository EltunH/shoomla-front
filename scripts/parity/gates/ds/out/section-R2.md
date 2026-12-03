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

| R2-n | severity | finding | evidence |
| ---- | -------- | ------- | -------- |
| R2-1 | nit | G-8 follow-up: two DS5 states stay test-only (more than 7 yield rows, DS5-8; the same sort on two farms under «Bütün bağlar», DS5-6). The DS5 reason holds for f4 / f5: no season (`src/mocks/plantings.ts:388-424` seeds f1 / f2 seasons only) and 2 / 0 sorts (`:205-206`). For f1 / f2 it is a cost estimate, not a measurement: f1 / f2 hold 12 sorts (`grep "base('var-f[12]"` = 12) and f2 has its own Golden (`var-f2-golden`, `:203`) beside f1's, so a current-season f2 Golden harvest line would reach DS5-6 live; how many pinned figures it would move was not measured. Same severity as round 1, docs choice, no wrong figure. | `docs/inventory/drafts/ds5-harvest-recent.md` «Not added (G-8)»; plantings.ts lines cited |
| R2-2 | nit | Real backend, not a G-2 regression: S1 «40 ₼ · — nəfər/briqada» opens `type=EMPLOYEE,WORKER`, but no «İşçi» / «İşçi / briqada» chip exists (the crew read `/balances/wages/categories` is 404 and is swallowed to `[]`, `financeApi.ts:703-709`), so no chip is pressed, «Hamısı» is off, and the list says «Seçilmiş bağda açıq verəcək yoxdur.» while the signal says 40 ₼. Documented in the DS2 «Round 1 fixes» G-2 row and «Not verified» (BR-78). The «Not verified» wording understates it: it was measured (0 vs 40), not unverified. | `R2-kassa-real-1280.txt` lines 2-14, 38-50; `R2-kassa-real-390.txt` the same; `ds2-signals.md` :148, :161 |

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
