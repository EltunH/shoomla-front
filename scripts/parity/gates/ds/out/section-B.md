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

| id  | severity | inventory row       | finding | evidence |
| --- | -------- | ------------------- | ------- | -------- |
| B-3 | nit      | DS4-28, «Built» note | The inventory says «Bütün bağlar» with figures was not reached live («the mock's season orchards have no finance records»). It is reachable: sahib@ «Bütün bağlar» shows legend 6,3k / 3k and each month equals Quba + Şamaxı. The teskilat@ / bos@ zeros are the data, not a seed or handler gap: f3, f4 and f5 hold no finance events, work entries or harvest lines (sezon@ own and Böyük Bağ are empty in all three cards too). | `out/B-farms-1280.txt`, `out/B-oracle-1280.txt` «Bütün = Quba + Şamaxı, months differing: []»; reads `farmId=all` 200 |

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

| id  | severity | inventory row | finding | evidence |
| --- | -------- | ------------- | ------- | -------- |
| B-1 | risk     | DS5-9 (missing state) | A season's harvest of a user sort deleted since shows «—» as the row name, and the inventory has no row or AN for it. Owner Q230 b: a sort that plantings hold is soft-deleted, never blocked (AN-221); the backend's delete has no usage check (`variety.service.ts:165-190`) and the list drops deleted rows (`catalogue.repo.ts:88-90` with `softDeleted: true`, `variety.repo.ts:27-33`); `useVarietyNames` falls back to «—» (`usePlantingQueries.ts:56`). The prototype keys the row by the sort name on the record (P:8798-8800). Add the row with its ending (AN-221 `includeDeleted` lookup, or a name snapshot on the yield item via a new AN / BR) and a test. Whether `season_harvest` still counts a deleted sort's lines: not verified. | code lines cited; not reproduced live (no deleted sort with harvest in the mock or the real seed) |
| B-2 | risk     | DS5-24 | An archived kvartal on a recent row shows «—» although the app already reads archived parcels (`useArchivedParcels`, `src/features/plantings/hooks/useActiveParcels.ts:26-28`, the «Kvartallar» list). `RecentOperations.tsx:84`, `:89` look only at the ACTIVE list, so the label that is in reach is dropped; the journal at least shows the position snapshot (`useFieldWorkLookups.ts:31-32`); the prototype prints the row's stored text (P:435). Frontend logic first (CLAUDE.md 2026-11-30): look the id up in the archived list too, keep AN-344 for what only the backend can give (a deleted task type, a label snapshot). | code lines cited; not reproduced live (no archived kvartal among the first five rows of any mock farm) |
| B-4 | nit      | DS5-6, DS5-8, DS5-21, DS5-26 | Definition of done 5: these states are only in unit tests, not live in any seed: more than 7 yield rows (mock max 3, real 2), a PARTIAL «yarımçıq» pill (no PARTIAL entry in the mock seed), «ləğv» among a mock farm's first five rows (one CANCELLED entry, `src/mocks/fieldWork.ts:851`, never in the first five; seen only on the real backend), the same sort name on two farms under «Bütün bağlar» (AN-343's visible case). | `out/B-farms-1280.txt`, `out/B-farms-390.txt`; grep `status: 'PARTIAL'` in `src/mocks`: none |

Not verified (checker B):

- The «İxrac» drawer (Escape / outside click, OQ-18) and the other modules' `RequireModule` guard after Q664 a: DS1,
  checker A's part; B saw the toast only on `/` for Aqronom and Operator.
- Future months live (December is the current month; covered by the DS4-22 test only); the cross mark and the coloured
  net (no `crossMonth` / `netToDate` on either backend).
- The 40 ₼ part of the real backend's December expense (see DS4 «Holds»).
- The money-toggle state (DS4-32, deferred on Q667 / Q611) and the 403 card hiding of DS5-31 live (test only; no custom
  role in the mock run).
- A real-backend «Bütün bağlar» (`farmId=all`): the seeded org has one farm.
