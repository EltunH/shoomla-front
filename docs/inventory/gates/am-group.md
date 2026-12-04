# Gate: AM - audit rows the mock can carry + Texnika leftovers (group gate, round 1)

Date: 2026-12-04
Checked: one fresh checker on `scripts/parity/gates/am/BRIEF.md`, 22:36 - 23:05 AST (wall time about 29 min); script
`scripts/parity/gates/am/r1-gate.mjs` (parts `am1`, `months`, `am2`, `maya`, `am3`, `am4`, `am5`, `norm`, `roles`, `all`,
`backend`), outputs `scripts/parity/gates/am/out/r1-*.txt`. Inventories `docs/inventory/drafts/am1-kassa-pay-schedule.md`
(AM1-1 .. AM1-16), `am2-void-block-maya-source.md` (AM2-1 .. AM2-17), `am3-old-name.md` (AM3-1 .. AM3-11),
`am4-land-lake-tiles.md` (AM4-1 .. AM4-13), `am5-texnika-alerts-tolerance.md` (AM5-1 .. AM5-16); questions
`docs/questions/am.md` Q707 .. Q708 and its decided list. Commits AM1 `f69fa28d` .. AM5 `db8560f7` (src working tree equal
to `db8560f7`: `git diff --stat` of the `M` src files is line endings only). App mock 5173 at 1280 and 390 as `sahib@`,
`muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@`, `yeni@`, `sezon@`, `sezonbaxis@`, `teskilat@`
(`r1-roles-1280-a/b.txt`, `r1-roles-390-a/b.txt`); «Bütün bağlar» as `sahib@`, `menecer@`, `muhasib@`, `teskilat@`
(`r1-all-1280.txt`). Mock states reached inside the page's own MSW modules (dynamic import of the served `src/mocks/*.ts`)
and, for failures / pending reads, by wrapping the app's `fetch` (MSW answers in the service worker, so Playwright routes
never see the calls). Real backend 5180 / API 5000: one `sahib@shoomla.az` login, 1280 then 390 in the same session,
in-app navigation only, no write (`r1-backend.txt`). Prototype: source read P:7799, P:8184-8237, P:840-900, P:10313-10318,
P:10580-10587; the builder's live probe outputs `scripts/parity/am/out/am-*-1280.txt` read (prototype not re-run).
Backend read: `registry/services/worker-category.service.ts:200-240`, `auth/models/rbac/money-visibility.helper.ts:52-58`,
`grant-rules.ts:66`, `rbac-matrix.ts:130/179/226/273/324/367`, migrations `1790392800000-CreateWageDueOn.ts`,
`1790386100000-CreateFarmCashShortfalls.ts`, `finance/services/cash-balance.service.ts:29-57`,
`finance/repos/cash-balance.repo.ts:36-44`, `1790383000000-AddMachineFuelFigures.ts:134-200` and the later
`1790385000000-SplitStripSignals.ts` (the live definition of `machinery_signals` / `fuel_tank_signals`). Tests run:
`npx vitest run` of the six `am*` files and the eight files whose pins moved, 14 files / 293 passed (`r1-vitest.txt`);
`npm run i18n:check` ok, 5445 keys (`r1-i18n.txt`); `scripts/check-rtl.mjs` ok (`r1-rtl.txt`). Builder e2e
`scripts/parity/am/out/am-e2e.txt` 42 passed (read, not re-run).
Result: pass

Overall: 0 bug, 0 risk, 8 nit, 0 q.

## Findings

| id  | severity | inventory row                    | finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | evidence                                                                                                                                                                    |
| --- | -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | nit      | AM1-14, `am.md` decided list     | The question file's decided list still says the Kassa schedule chip is clickable for «günəmuzd kateqoriyasını yazan rollar» (`@Requires(WORKER_CATEGORIES, UPDATE)`, i.e. Owner + Manager), while Q707 «Built:», the inventory AM1-14 and the code say Owner only. The code is right: a pay schedule change is `writesPaySchedules` = `SettingsSubject.PAY_SCHEDULES` UPDATE, `ownerOnly` in `grant-rules.ts:66`, Owner `[READ, UPDATE]` (`rbac-matrix.ts:130`), every other role `NONE` (`:179`, `:226`, `:273`, `:324`, `:367`); the Manager's category write (`WORKER_CATEGORIES`) gets 403 on a schedule (`worker-category.service.ts:222-225`). The mock route uses the same rule (`handlers/workerCategories.ts` `SCHEDULE_WRITERS = ['OWNER']`). Fix the decided-list sentence (doc only). | `docs/questions/am.md:25-26` vs `:47-49`; `r1-roles-1280-a.txt` Mühasib / Menecer chips `SPAN … cursor auto`, Sahib `BUTTON … pointer`.                                     |
| G-2 | nit      | AM1-5, AM1-6, AM1-10 (T2, B1-10) | Red-first evidence is weak for T2 and B1-10: their `server.use` answers lacked the `{data}` envelope in the red run (`am1-red.txt`: T2 fails on «Unable to find role="heading" … "Verəcəyik — bu gün"», B1-10 on «Unable to find … Qonaqkənddən», not on the missing label). Covered now live: the weekly label «qrafik: həftəlik · C.» and the WEEKDAYS label «qrafik: həftə: B.e, C.» in «Bu gün», and the own-schedule crew «Qonaqkənddən» chip showing its category label «həftə: B.e, C. · növbəti 04.12.2026». The EVERY_N label («hər {n} gündən bir · {dmy}-dən») is seen in T2 only.                                                                                                                                                                                                     | `scripts/parity/am/out/am1-red.txt:534-535`, `:1161`; `r1-am1-1280.txt` K1, K2.                                                                                             |
| G-3 | nit      | AM2-1, AM2-3 (mock rule)         | The mock day walk `cashShortfall` (`src/mocks/finance.ts:682-707`) checks every day before today one by one, but today and later only by the total balance (`balance < amount`). The backend checks every day from the outflow's day with no upper bound (`farm_cash_shortfalls` `WHERE d.day >= l.from_day`, first `closing < 0`; the service answers OVERDRAFT when that day ≥ today). The two differ only when a move is dated after today and the balance dips below zero before it is back; not reached here. Past-day and today answers match: live V1 OVERDRAFT on a today outflow, V2 HARD_CAP_RETRO «Ləğv 29.11.2026 günü Quba Bağı kassasını −36 560 ₼ qalıqla bağlayar …» on an in-10-days-ago / out-5-days-ago / in-today seed, KS-001 (opening 01.03.2026) HARD_CAP_RETRO.           | `r1-am2-1280.txt` V1, V2; `r1-maya-1280.txt` «KS-001»; backend migration `1790386100000-CreateFarmCashShortfalls.ts:52-63`, `cash-balance.service.ts:44-56`.                |
| G-4 | nit      | AM4-5                            | Status pill: the app draws a tinted pill (Aktiv 44×18, bg rgb(240,253,244), text rgb(21,128,61), radius 999; Tikilir 46×18 rgb(255,251,235) / rgb(180,83,9); Plan 39×18 rgb(241,245,249) / rgb(71,85,105)) as the prototype source defines it (`_lkSt` P:10313, `stStyle` «padding:3px 10px … background» P:10318, template `<span style="{{ g.badgeStyle }}">` P:894). The builder's own live probe of the prototype recorded the «Aktiv» span as 28.2×14 with a transparent background and radius 0, and the inventory row cites that «h 14» next to the tinted spec without noting the gap. Either the probe measured an inner node or the rendered prototype drops the badge style; re-measure the prototype badge (its styled element) and record which one the app follows.                 | `scripts/parity/am/out/am-land-1280.txt:2-3` «SPAN\|Aktiv\|11px 700 rgb(21, 128, 61) rgba(0, 0, 0, 0) 14px 28.2031px 0px»; `r1-am4-1280.txt`, `r1-am4-390-sahib.txt` pills. |
| G-5 | nit      | AM5-4 (shared mutation)          | `useUpdateFarmSettingsMutation` `onSettled` returns `queryClient.invalidateQueries()` after a success or 409 (`src/features/farm-scope/api/farmSettings.ts:252-255`), so the settings row's `mutateAsync` (and its toast / busy state) waits for every active query to refetch, against the repo rule. Older than AM (`git log -S`: RS4a `1d2136fa` and RS4b `2f1ff5c2` 2026-11-19, BW8d5 `7d49d0b6` 2026-11-20; `useSetSalaryStartMutation` `:269-272` the same); AM5 only adds the fuel row to the rows that use it. The alerts refresh after a tolerance change does not need it (the global `MutationCache.onSuccess` already invalidates the alerts, `queryClient.ts:24-31`). Belongs to its own fix slice.                                                                                  | `farmSettings.ts:252-255`; live `r1-am5-1280-sezon.txt` «0 + Tab» toast «Yadda saxlanıldı» after the PATCH.                                                                 |
| G-6 | nit      | AM5-7, AM5-9 (mock rule)         | The derived `fuel_norm_exceeded` uses the card's rounded L/h (`fuelPerHourMilli > fuelNormMilli`, `src/mocks/handlers/machinery.ts:96-97`, `:131-134`), the backend compares unrounded (`lph_litres_milli × 1000 > fuel_norm_milli × lph_hours_milli`, `1790383000000-AddMachineFuelFigures.ts:117-118`, kept in `machine_counters`). Pre-existing TX card rule, now also the alert's; they differ only when the rounded L/h equals the norm. Mock only; the builder named it.                                                                                                                                                                                                                                                                                                                    | code read; live `r1-norm-1280.txt` «Belarus MTZ-82 — yanacaq sərfi normadan yuxarı \| 3,08 L/m-saat · norma 1 L/m-saat».                                                    |
| G-7 | nit      | AM5-14                           | Stale comment: `src/features/dashboard/components/SignalStrip.tsx:138` still says «Texnika is the placeholder until it is built (Q17), as the alerts' machine_service_due»; since AM5 the count is derived (live on `sezon@`: «Baxım vaxtı çatan texnika \| 1 maşın», QA-Traktor). Comment only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `r1-norm-1280-sezon.txt` «service tile».                                                                                                                                    |
| G-8 | nit      | AM2-16 (Q708 a)                  | On a carry line (CARRY_IN / CARRY_OUT) «Tam qeydə bax» shows but stays off (grey text rgb(148,163,184), not-allowed) with no title or text saying why, until `carrySeasonId` (AN-380, BR-151) arrives. Q708 a is built as answered; a `title` with the reason (the Q708 c wording «sezon keçidi — ayrıca qeydi yoxdur» or «backend sezonu göndərmir») would tell the user why.                                                                                                                                                                                                                                                                                                                                                                                                                    | `r1-maya-1280.txt`, `r1-maya-1280-muhasib.txt`, `r1-maya-390.txt` «CARRY button … disabled=true».                                                                           |

## Holds (measured)

- AM1 Kassa (mock, `r1-am1-1280.txt`, `r1-months-1280.txt`): «Bu gün» crew rows «9 qeyd · qrafik: həftəlik · C.» and «2 qeyd ·
  qrafik: həftə: B.e, C.»; the chip BUTTON 186×19, 10.5px 700 rgb(146,64,14), bg rgb(255,251,235), 1px rgb(253,230,138),
  radius 999, pointer, title = P:9238 text (= K2). Keyboard: Tab reaches it with an outline, Enter cycles («həftəlik» → «2
  həftəlik», toast «Həmyəlidən gələnlər — qrafik: 2 həftəlik»). A double click sends ONE `PUT …/pay-period` (MONTHLY →
  «aylıq · ay sonu · növbəti 31.12.2026»); the next click sends WEEKLY and the mock answers `period: null` (equal to the
  general, removed). A 500 and a 403 keep the label «aylıq · ay sonu …» with the toasts «Xəta baş verdi. Yenidən cəhd
  edin.» / «Bu əməliyyat üçün icazəniz yoxdur.». F-3 reached live (the builder could not): confirming the October and
  November salaries as «Veriləcək» in the app gives «Elşən Quliyev \| İşçi \| gecikib 34 gün \| 2 ay maaş (Okt, Noy) \| 1 600
  ₼» and the same for Rauf Hüseynov (prototype K1 form «2 ay maaş (Avq, Sen)»). The mock's own-schedule due day matches
  `wage_due_on_category` (EVERY_N: on or before the first day → the first day, else first + ⌈gap ÷ N⌉ × N; WEEKDAYS: the
  first set weekday on or after the day; `handlers/finance.ts` `ownDue`) and the general one `wage_due_on_general`
  (WEEKLY / BIWEEKLY odd-week / MONTHLY last day); the three moved pins follow from that rule (`financeDateFixFc1` 11 / 28
  days for a Mon + Fri schedule, `bfGateR1AlertsFinance` G-13 a weekday schedule of today, restored by
  `resetWorkerCategories` after each test; `permsParityRe5` the new key). The mutation awaits only the payables read
  (`useSetCrewPayPeriodMutation` `onSettled`), the toast comes from `mutateAsync`, busy + `useInFlight` + spinner.
- AM1 roles: Sahib BUTTON at 1280 and 390; Mühasib, Menecer, Baxış SPAN text (cursor auto); «Bütün bağlar» for Sahib,
  Menecer, Mühasib: four SPAN chips over f1 + f2 (`r1-all-1280.txt`); `yeni@`, `sezon@`, `sezonbaxis@`, `teskilat@`: no
  crew chip in their seed. No overflow anywhere (1280/1280, 390/390).
- AM2 void (mock, `r1-am2-1280.txt`, `r1-maya-1280.txt`): V1 the red text before any reason «Bu ödənişin pulu artıq
  xərclənib: Quba Bağı kassasında qalıq −36 260 ₼, ödəniş isə 300 ₼ — …», «Ləğv et» rgb(203,213,225) not-allowed disabled
  with a reason, a forced click keeps the dialog; dialog 880×345 (prototype 880×353, the BG6 callout, recorded by the
  builder). V3 a check held 2.5 s: «Ləğv et» disabled with a reason while pending, rgb(220,38,38) pointer enabled after
  `block: null`. V4 a failed check (500): no callout, the button follows the reason only; the save's 409 HARD_CAP_RETRO then
  shows «Ləğv 20.11.2026 günü Quba Bağı kassasını −45 ₼ qalıqla bağlayar …» and disables the button (the 409 fallback).
  Checks are read only for money in: ÖD-001 (alındı) `GET /v1/payments/pay-001/void-check` → `block: null`; KS-001 (opening)
  blocked HARD_CAP_RETRO; KS-006 sent no check. The two `finance.test.tsx` pins moved to HARD_CAP_RETRO are right for the
  backend rule (the cash went on a past day: `cash-balance.service.ts:44-50`).
- AM2 «Tam qeydə bax» routes (mock, the explain answer rewritten in the page to each source; `r1-maya-1280.txt`, `-390.txt`,
  `-1280-muhasib.txt`): button 141×39 rgb(239,246,255) / 1px rgb(191,219,254) / rgb(37,99,235) 14px 600 r 9 on every line;
  MATERIAL → the work entry dialog «Sİ-001 · 01.10.2026 · Budama \| tamamlandı» over Maliyyə › Maya; FUEL (a split line) →
  `/machinery?tab=fuel` with «Texnika», «Yanacaq» selected; TARA → `/materials` with «Tara» selected; CARRY_IN without a
  season id → shown, off. The same for the Mühasib (field-work entry, Texnika, Materiallar all open for that role) and at 390.
- AM3 (mock, `r1-am3-1280.txt`): a rename through the REGISTRY FORM (Reyestr › Təchizatçılar, «Redaktə et: Box Pak MMC»,
  name «Box Pak MMC (gate)», `PATCH /v1/parties/pty-s-03` 200, toast «… yeniləndi») gives on Məsrəf «Ümumi bağ xərci —
  Quba Bağı · qeyd: Karton qutu və etiketlər — avqust · qeyddə köhnə ad: Box Pak MMC», 12px 400 rgb(100,116,139); a record
  added after the rename (MS-777) shows «Box Pak MMC (gate) · MS-777 …» with no old-name text; Kassa shows no old-name
  span. Material renames: the prototype keeps them for the materials list only (`userMatsA` P:8200-8201); `alWasStr` is read
  by the finance lists alone (P:8224, P:8228, P:8237) over `finList` fields party / cat / channel / sort (P:8205), so the
  builder's deviation (b) cuts nothing.
- AM4 (mock, `r1-am4-1280.txt`, `r1-am4-390-sahib.txt`): Quba tiles «Göl №1 \| Aktiv \| Doluluq ölçü yoxdur · 12 000 m³ \|
  Mənbə: Kanal / çay \| Suvarır: Alma bağı · 1-ci kvartal · Alma bağı · 2-ci kvartal», «Göl №2 \| Tikilir \| … yazılmayıb \|
  Mənbə: Quyu / artezian \| …»; a seeded PLANNED lake shows the Plan pill rgb(71,85,105) on rgb(241,245,249), «Mənbə: —»,
  «Suvarır: kvartal seçilməyib»; a seeded archived lake gets no tile. Mühasib «Suvarır: —» and no `/v1/irrigation/lakes`
  request (the 4 `irrigation/lakes?farmId=f1` calls are Sahib, Aqronom, Baxış, Menecer); Operator is sent to `/field-work`;
  `yeni@` and `teskilat@` (f4 + f5, no lakes) the empty text. 390 one column, no overflow.
- AM5 settings (mock, `r1-am5-1280-sezon.txt`): input 240×33 enabled for the Owner; '' «Bu sahə məcburidir», 'abc' / '-1' /
  '2.5' / '101' «0–100 arası tam ədəd yazın.» and nothing sent; '2' over the stored 2 sends nothing; '0' + Tab saves
  (`PATCH … {"fuelTolPct":0}` 200, toast). Mühasib, Menecer, Baxış, `sezonbaxis@`: text, no input. «Bütün bağlar»: «Bağ seçin —
  hər bağın öz …», no input, for every role.
- AM5 alerts against the backend SQL (rules equal: variance `|counted − expected| × 100 > tol × expected` either way on the
  latest count; streak = the latest two counts both short; inspection ≤ 14 days, RED < 0; service = counter ≥ target on a
  self-propelled card; ordering business day, created, id): `sezon@` «Texnika · 4» (streak RED, Kamaz «VAXTI KEÇİB … 10 gün
  əvvəl bitib», QA-Traktor «hədəf 105 h, cari 106 h», «Sezon çəni — sayım fərqi −15 L (4,2%) \| tolerans 2% · itki dəyəri
  18 ₼ — YN-004»), row click → `/machinery?tab=fuel`; Sahib f1 «Texnika · 1», and with a seeded norm of 1 L/h and an
  inspection in 10 days «Texnika · 3» (norm AMBER «3,08 L/m-saat · norma 1 L/m-saat», «MTZ-80 … 10 gün qalıb» AMBER), row
  click → `/machinery?tab=machines`; dashboard «Baxım vaxtı çatan texnika \| 1 maşın» on `sezon@`. `teskilat@` under «Bütün
  bağlar» «Texnika · 4». `fuel_recount_due` n-a holds: no fuel purchase void exists in the app (TX7-45 n-a).
- Real backend 5180 (`r1-backend.txt`, one login, no write): Kassa «Ümumi ödəniş qrafiki \| … \| 1 qeyd · qrafik: həftəlik ·
  C.»; no chip (`/balances/wages/categories` 404, BR-78); the KS-001 void dialog opens 880×285 / 350×285, its
  `void-check` answers 404 and no block or error shows; Məsrəf / Gəlir / Sərmayə 0 old-name spans; Maya lists real FUEL
  lines (YN-007, YN-002); land `/v1/lakes` 200 [] and the empty text; settings fuel input enabled with 2; alerts «Texnika · 2».
  No Zod / contract error. The 404 / 422 seen are all in `docs/process/REAL_BACKEND.md:119-124` known list (`balances/summary`,
  `balances/today`, `finance/summary`, `other-income`, `income-summary`, `capex-summary`, `maya/overview`, `parcels/groups`,
  `finance/events` `group`, `alerts/summary` `seen`); the `alerts/summary` 422 is older than AM (the `seen` param is BF2a
  `49e98f81`, 2026-12-02). Not from AM: a React «two children with the same key» warning on the real Maya page (AM2 changed
  no key; `MayaExplain.tsx:234` keys parcel options by `parcelId`, which real lines leave empty), and the category click's
  `maya/explain?categoryId=` 422 (filter pending BR-64).
- i18n parity ok (5445 keys), RTL guard ok, AN-377 .. AN-381 in `docs/API_NEEDS.md` and BR-148 .. BR-152 in
  `docs/backend/w9/BACKEND_REQUESTS.md`.

## Not verified

- Prototype screens not re-opened by this checker (no new run of `am-proto.mjs`); prototype facts come from its source and
  the builder's probe outputs. G-4 depends on that.
- AM1-3 «+ k qeyd» after the months, AM1-6 EVERY_N label, AM1-12 the audit row on the «Audit jurnalı» screen: tests only
  (T1, T2, T3) and the `journal.ts` mapping read.
- AM2 on the real backend: a FUEL line's «Tam qeydə bax» (the run clicked a category row, which only filters; one login
  per the rule, so no second pass); a received-payment void dialog (the demo farm lists only KS-001).
- AM3 at 390: the registry edit button of the card layout was not found by the 1280 label, so the 390 run has no rename;
  the builder's `am3-app-mock-390.txt` shows the 390 line. Gəlir and the category rename (two names «A, B») were not re-run
  live here (builder live run and T1 / T2).
- AM5 on the real backend: no tank count on the demo farm, so the variance / streak rows were not seen there.
- Prototype role check K4 (Mühasib cycles the chip in the prototype): not re-run; the app's Owner-only rule is the
  backend's (G-1).

Overall round 1: pass - 0 bug, 0 risk, 8 nit (G-1 .. G-8), 0 q. No inventory row is missing; the nits may stay open as
listed (G-1 and G-4 are doc / measurement fixes, G-5 belongs to its own slice).
