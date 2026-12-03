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

| id  | severity | inventory row | finding | evidence |
| --- | -------- | ------------- | ------- | -------- |
| A-1 | nit | DS1-9 | Ending «deferred» cites Q131 b, which is an owner answer, not an open question: the row is built on that answer (drawer type list filtered by module read and «Pul məbləğlərini görür»). The ending should read `built` (Q131 b). | `DashboardView.tsx` `seesMoney={allowsToggle(access, 'finance.SEE_MONEY')}`; `docs/questions/bf.md:18` «Q131 b» |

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

| id  | severity | inventory row | finding | evidence |
| --- | -------- | ------------- | ------- | -------- |
| A-2 | bug | DS2-14, DS2-6 | S1 «İşçilərə borc» opens a list that hides part of its own figure. The signal's amount is the backend's `employeeDebt.amount` = salaried employees owed + open wages (DTO `dashboard-signals-response.dto.ts:41`), but the link filters Verəcək to `WORKER` («İşçi / briqada», the day-wage crews only); the monthly employees are the separate type `EMPLOYEE` «İşçi» (`features/finance/schemas.ts:107-113`), so their salary debt is not in the opened list. Prototype: the sum and the filter are the same set (P:14368 sums `type==='İşçi / briqada'`, P:14373 filters `apType:'İşçi / briqada'`; every worker debt is that type, P:8325), and the opened list adds up to the signal. Fix needs a target that shows both WORKER and EMPLOYEE rows (no filter, or both types) or a backend split; a test that the S1 target lists every row behind `employeeDebt`. | app mock Quba: S1 «2 235 ₼» (`employeeDebt.amount 223500` = `payable.employees 160000` + `wages 63500`); after the click the list shows only «İşçi / briqada» rows 465 + 100 + 70 ₼ …; after «Hamısı» «Kamran Əliyev · İşçi · 1 600 ₼» appears (`A-app-1280-clicks.txt` «K S1 payables section», «K S1 after Hamısı»). Prototype Quba: S1 «4 856 ₼ · 6 nəfər/briqada», the opened «İşçi / briqada» list 1 600 + 1 200 + 1 000 + 654 + 385 + 17 = 4 856 ₼ (`A-proto-1280.txt` «P S1 click page») |
| A-3 | nit | Not verified, DS2-11 | The inventory's «Not verified» still lists «The real backend's answer (setup pending)» and «S5 with figures», while its header reports the real backend runs; S5 with figures is now seen on the real backend («2 işçi-gün · günəmuzd 2 · aylıq 0», info chip). Stale text only. | `ds2-signals.md:144-147`; `A-real-1280.txt` «chip+info: Davamiyyət — cari ay» |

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

| id  | severity | inventory row | finding | evidence |
| --- | -------- | ------------- | ------- | -------- |
| A-4 | nit | Questions, B3-13, Not verified | The section still carries the questions as unnumbered «DS3-QA / QB / QC» (they are Q665, Q671, Q672 in `docs/questions/ds.md`); B3-13 says «while `/balances/summary` 404s» where the real backend answers 422 VALIDATION (the header row says 422); «Not verified» still says «The real backend's figures and shape (setup pending)». Stale text only. | `ds3-debts-year-cards.md:107`, `:126-148`, `:167-170`; `docs/questions/ds.md` Q665 / Q671 / Q672; `A-real-1280.txt` reads «422 /v1/balances/summary» |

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
