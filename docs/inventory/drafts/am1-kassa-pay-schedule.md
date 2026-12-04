# Inventory: Kassa & Balanslar - salary months in the due row and the crew pay schedule chip (group AM, slice AM1)

Status: draft (built 2026-12-04, group AM; group gate `docs/inventory/gates/am-group.md` Result: pass in round 1 (0 bug / 8 nit); nits G-5 / G-8 fixed in AMF `92368002`, G-1 / G-7 by the orchestrator, G-3 / G-4 / G-6 kept)
Scope: group AM («audit rows the mock can carry», `docs/process/BACKLOG-2026-12-04.md` row 48), AM1: audit F-3 (the
«Verəcəyik — bu gün» row of a monthly employee names the unpaid months «2 ay maaş (Avq, Sen)») and F-4 (the crew pay
schedule: the label «qrafik: …» in the «Bu gün» crew row and the chip in «Verəcək — kənar» that cycles həftəlik → 2
həftəlik → aylıq). Audit rows: `docs/AUDIT_2026-11-03.md:448` (F-3), `:449` (F-4); still open in
`docs/inventory/drafts/A4-open-2026-11-19.md:129-130`.
Prototype: P:9238-9244 (chip), P:9255-9265 (today's rows), P:7799-7830 (schedule, label), P:9257 (months).
Map: `wiki/prototype/Finance Kassa Logic.md` §2 rows (:60-72), pay schedule (:78-84), §5 Verəcək (:108-118), live (:185-197);
`wiki/prototype/Registry Settings Logic.md:117-118`.
API: backend `src/modules/finance/models/payroll/payroll-today-response.dto.ts`: wage group `scheduleCategoryId` (:20-24),
`schedule` (`PayEveryDaysDTO | PayWeekdaysDTO | PayGeneralScheduleDTO`, :26-30; general = `{period, weekday}` :5-12),
`count` (:32-33); employee row `PayrollEmployeeDTO` (:48-76: `farmId`, `employeeId`, `name`, `surname`, `open`,
`oldestDueOn`, `overdueDays`; no months, no debt list). Category schedule write: `PATCH /v1/worker-categories/{id}`
(`src/modules/registry/controllers/worker-category.controller.ts:66`, schedule body
`registry/models/worker-category/pay-schedule.dto.ts`, AN-254: `EVERY_N` / `WEEKDAYS` / null = general). No per-crew override
of the general period in the backend (grep `payOverride|pay_override` in `src/modules`: 0).
Live: prototype `scripts/parity/am/am-proto.mjs 1280 kassa` → `scripts/parity/am/out/am-kassa-1280.txt` (K1 .. K4).
App today: `src/features/finance/components/TodaySection.tsx:126-135` (employee row: sub only the farm),
`:107-114` (crew row: sub «{n} qeyd», no «qrafik: …»), `src/features/finance/components/PayablesSection.tsx:174-187` (chip
disabled inside `ComingSoon`, AN-103); `src/features/finance/schemas.ts:117-120` (`schedule {period, nextDue}`, inferred);
mock `src/mocks/handlers/finance.ts:568-576` (a category with its own schedule is shown as `WEEKLY`, +7 days,
`WAGE_PERIOD_DAYS` :483), `:7029-7047` (`/balances/wages/categories`).
Owner answers used: OQ-1 a / «frontend logic first» (2026-11-30: a sound prototype feature the backend lacks is built on
the mock with a backend request), Q556 b (a crew is paid by its category), Q596 b (parties' dues, BR-62). New question:
Q707 (how the chip maps onto the backend's category schedule), `docs/questions/am.md`.

Element rows: 16. Planned ending: built 16 (mock-only extensions marked api-need, backend requests to file).

## «Verəcəyik — bu gün» rows (F-3, F-4 label)

| id    | element                                                                                                                       | prototype (map / P)          | prototype live (2026-12-04)                                                                  | backend source                                                                       | app today → plan                                                                                                                                                                               | ending |
| ----- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AM1-1 | Monthly employee row sub «[{farm} · ]{N} ay maaş ({Avq, Sen…})»                                                               | Kassa §2 :69, P:9257         | K1 «Elnur Məmmədov · İşçi / briqada · gecikib 94 gün · 2 ay maaş (Avq, Sen) · 1 600 ₼ · Ödə» | none: `PayrollEmployeeDTO` has no months (:48-76)                                    | sub only the farm (`TodaySection.tsx:133`) → the months text from a mock-only `months: ['2026-08', '2026-09']` on the employee row (api-need, BR to file: the unpaid salary months of the row) | built  |
| AM1-2 | Month short names «Yan, Fev, Mar, Apr, May, İyn, İyl, Avq, Sen, Okt, Noy, Dek»                                                | P:9257                       | K1 «Avq, Sen»                                                                                | -                                                                                    | own keys `finance.balances.monthShort.m01..m12` (formatting only); order oldest first, as served                                                                                               | built  |
| AM1-3 | «+ k qeyd» after the months when the person also has open non-salary records                                                  | Kassa §2 :69                 | not reached (owner data: none of the three salary rows has one)                              | none                                                                                 | mock-only `otherCount` beside `months` (api-need, same BR); « + {k} qeyd» only when > 0; live check on the mock only (prototype state not reachable: «not verified» on the prototype)          | built  |
| AM1-4 | No months (driver wage only) → «{n} qeyd»                                                                                     | Kassa §2 :69 («\| {n} qeyd») | K1 crew «1 qeyd»                                                                             | `PayrollEmployeeDTO.open` covers a driver's wage too (:62-69)                        | months empty → the existing `finance.balances.records` text with the mock `count`                                                                                                              | built  |
| AM1-5 | Crew row sub « · qrafik: {label}»                                                                                             | Kassa §2 :70, :83-84         | K1 «56 nəfər · 2 mənbə · … · 1 qeyd · qrafik: həftəlik · C.»                                 | wage group `schedule` (:26-30)                                                       | sub without the label (`TodaySection.tsx:113`) → append `finance.balances.scheduleOf` with the label of AM1-6 from the served `schedule`                                                       | built  |
| AM1-6 | Label `paySchedLbl`: «hər {n} gündən bir · {dmy}-dən», «həftə: {days}», «həftəlik · C.», «2 həftəlik · C.», «aylıq · ay sonu» | Kassa :83-84, P:7808-7809    | K1 «həftəlik · C.»; K3 «2 həftəlik · C.», «aylıq · ay sonu»                                  | `EVERY_N {everyDays, startDate}`, `WEEKDAYS {weekdays}`, general `{period, weekday}` | one label helper for AM1-5 and AM1-8 (formatting of served values; weekday short names of `registry.settings.payDays`)                                                                         | built  |

## «Verəcək — kənar» schedule chip (F-4)

| id     | element                                                                                                            | prototype (map / P) | prototype live (2026-12-04)                                                                                  | backend source                                                                                                                                                                                             | app today → plan                                                                                                                                                                                                                                                                        | ending |
| ------ | ------------------------------------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AM1-7  | Chip on an «İşçi / briqada» row: 10.5px / 700 #92400e, bg #fffbeb, border #fde68a, r 999, padding 2px 9px, pointer | Kassa §5 :112-114   | K2 186×19, 10.5px 700 rgb(146,64,14), rgb(255,251,235), 1px solid rgb(253,230,138), 999px, 2px 9px, pointer  | -                                                                                                                                                                                                          | same look, enabled (today disabled in `ComingSoon`, `PayablesSection.tsx:176`)                                                                                                                                                                                                          | built  |
| AM1-8  | Chip text «{label} · növbəti {dmy}»                                                                                | Kassa §5 :114       | K2 «həftəlik · C. · növbəti 04.12.2026»; K3 «aylıq · ay sonu · növbəti 31.12.2026»                           | next due: not served (AN-103)                                                                                                                                                                              | the AM1-6 label + «növbəti» from the served `schedule.nextDue` (mock; the mock dates a category's own schedule by its rule, not +7: AN-254)                                                                                                                                             | built  |
| AM1-9  | Title «Ödəniş qrafiki (S2d) — klik dövrü dəyişir: həftəlik → 2 həftəlik → aylıq. Gün Tənzimləmələrdən.»            | Kassa §5 :113       | K2 the same text                                                                                             | -                                                                                                                                                                                                          | `title` + `aria-label` key `finance.balances.scheduleTitle`                                                                                                                                                                                                                             | built  |
| AM1-10 | Click: həftəlik → 2 həftəlik → aylıq → həftəlik; equal to the general schedule → the override removed              | Kassa §5 :116       | K3 click 1 «2 həftəlik», 2 «aylıq · ay sonu», 3 «həftəlik» (override removed, audit «(ümumi defolt)»)        | no per-crew period override (grep 0); category schedule `PATCH` :66                                                                                                                                        | Q707 default a: a mock-only write `PUT /v1/worker-categories/{id}/pay-period {period \| null}` (api-need, BR to file); the category's own schedule (AN-254) still wins over it, as P:7799 does                                                                                          | built  |
| AM1-11 | Toast «{party} — qrafik: {həftəlik \| 2 həftəlik \| aylıq (ay sonu)}»                                              | Kassa §5 :117       | K3 «Elnur Məmmədov — qrafik: 2 həftəlik», «… aylıq (ay sonu)», «… həftəlik»                                  | -                                                                                                                                                                                                          | toast key `finance.balances.scheduleSaved` with `finance.balances.periods.*`                                                                                                                                                                                                            | built  |
| AM1-12 | Audit «Kassa & Balanslar · dəyişdirildi · S2d qrafik: {party} → {label}[ (ümumi defolt) \| (briqada istisnası)]»   | Kassa §5 :115-116   | K3 «S2d qrafik: Elnur Məmmədov → 2 həftəlik (briqada istisnası)»; back to weekly «→ həftəlik (ümumi defolt)» | the backend writes its own audit row for a category write                                                                                                                                                  | the mock appends the audit row through `src/mocks/journal.ts` (action `UPDATE`, entity the category)                                                                                                                                                                                    | built  |
| AM1-13 | After the click the «Bu gün» list and the crew's due day follow the new period                                     | Kassa :78-84        | K3 «aylıq» → «növbəti 31.12.2026»                                                                            | due days by the backend (AN-103)                                                                                                                                                                           | invalidate the payables, «Bu gün» (`payroll-today`) and `/balances/wages/categories` reads; the mock derives the due day from the period                                                                                                                                                | built  |
| AM1-14 | Who may click                                                                                                      | §5 («not gated»)    | K4 qa-muhasib cycles «QA-S Budamaçılar 5 nəfər — qrafik: 2 həftəlik»                                         | `@Requires(RegistrySubject.WORKER_CATEGORIES, Action.UPDATE)` (`worker-category.controller.ts:67`); a pay schedule change is the Owner's only (`writesPaySchedules`, `worker-category.service.ts:222-225`) | built: the Owner only (the backend's pay schedule right, found while building; the category write roles of the plan would let the Menecer change it, which the backend refuses for a schedule); for the others the chip is plain text (not a button); «Bütün bağlar» view only (OQ-2 c) | built  |
| AM1-15 | Busy and failure                                                                                                   | -                   | n-a (the prototype never refuses)                                                                            | 403 / 422 / 500                                                                                                                                                                                            | busy + in-flight guard (a double click writes once); 403 → the write-error text toast; 500 → toast, the chip keeps the old label                                                                                                                                                        | built  |
| AM1-16 | English texts of the months, label, title, toast                                                                   | -                   | -                                                                                                            | -                                                                                                                                                                                                          | `en.json` beside `az.json`; `npm run i18n:check`                                                                                                                                                                                                                                        | built  |

## Behaviour table

| row   | input / action                                        | prototype result                                | P:line / live | app plan (test)                                                        |
| ----- | ----------------------------------------------------- | ----------------------------------------------- | ------------- | ---------------------------------------------------------------------- |
| B1-1  | Quba Bağı, «Bu gün», Elnur Məmmədov (Avq, Sen unpaid) | «2 ay maaş (Avq, Sen)»                          | P:9257 · K1   | the same from mock `months` (T1)                                       |
| B1-2  | employee with one month                               | «1 ay maaş (Sen)»                               | P:9257        | the same (T1)                                                          |
| B1-3  | employee with months and 2 other open records         | «… + 2 qeyd»                                    | Kassa :69     | the same (T1)                                                          |
| B1-4  | driver with wages only (no months)                    | «{n} qeyd»                                      | Kassa :69     | the same (T1)                                                          |
| B1-5  | crew row, general weekly schedule, pay day Friday     | «1 qeyd · qrafik: həftəlik · C.»                | K1            | the same (T2)                                                          |
| B1-6  | crew row, category EVERY_N 10 from 01.11.2026         | «qrafik: hər 10 gündən bir · 01.11.2026-dən»    | P:7808        | the same (T2)                                                          |
| B1-7  | crew row, category WEEKDAYS [1, 4]                    | «qrafik: həftə: B.e, C.a»                       | P:7809        | the same (T2)                                                          |
| B1-8  | Verəcək chip click ×1 / ×2 / ×3                       | 2 həftəlik / aylıq · ay sonu / həftəlik, toasts | K3            | one PUT per click with BIWEEKLY / MONTHLY / null, label and toast (T3) |
| B1-9  | chip double click                                     | two cycles                                      | -             | one write (in-flight guard) (T3)                                       |
| B1-10 | crew whose category has its own schedule, chip click  | (override stored, the category schedule wins)   | Kassa :78     | the chip shows the category label; the click per Q707 (T3)             |
| B1-11 | Mühasib / Viewer / «Bütün bağlar»                     | Mühasib cycles (K4)                             | K4            | plain text, no button (T4)                                             |
| B1-12 | write answers 403 / 500                               | n-a                                             | -             | toast, old label kept (T4)                                             |
| B1-13 | Escape / Tab on the chip                              | Tab reaches it (button)                         | -             | a native button: Tab focus ring, Enter / Space click (T3)              |
| B1-14 | 390                                                   | rows wrap                                       | -             | live app run 1280 / 390                                                |

## Tests to write first (`src/test/am1KassaPaySchedule.test.tsx`, red before the code)

1. T1 «B1-1 .. B1-4: the employee due row names the unpaid months, + k qeyd, or the record count» (AM1-1 .. AM1-4)
2. T2 «B1-5 .. B1-7: the crew row ends with the schedule label of each mode» (AM1-5, AM1-6)
3. T3 «B1-8 .. B1-10, B1-13: the chip cycles the period, one write per click, toast, refetch» (AM1-7 .. AM1-13)
4. T4 «B1-11, B1-12: read-only roles and «Bütün bağlar» get text, failures keep the label» (AM1-14, AM1-15)

## Mock the build needs

- `GET /v1/finance/payroll-today`: employee rows gain mock-only `months: string[]` (YYYY-MM of the confirmed salaries still
  open, oldest first) and `otherCount` (open non-salary records), derived from the mock's own salary and expense records;
  marked «NOT IN BACKEND YET (api-need)».
- `PUT /v1/worker-categories/{id}/pay-period` (mock-only, Q707 a): `{farmId, period: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | null}`;
  roles of the category write; 403 / 422; journal row. `wageRows` and `generalDue` read the stored period; a category with its
  own schedule (AN-254) is dated by its rule instead of `WAGE_PERIOD_DAYS`.
- Backend requests to file in `docs/backend/w9/BACKEND_REQUESTS.md` (next free BR, not filed by this inventory): the months
  of the employee due row; the per-crew period override (or the chosen Q707 mapping).

## Build evidence (2026-12-04)

Endings: built 16 (AM1-1 .. AM1-16); the mock-only parts are api-need AN-377 (months, `otherCount`; BR-148) and AN-378
(the crew period route and `payPeriod`; BR-149), contract drift `PUT /v1/worker-categories/{id}/pay-period` pending.

- Code: `src/features/finance/payScheduleLabel.ts` (AM1-6), `components/TodaySection.tsx` (AM1-1 .. AM1-5),
  `components/PayablesSection.tsx` `ScheduleChip` (AM1-7 .. AM1-15; `ComingSoon` removed), `schemas.ts`
  (`payScheduleSchema` on the wage group as the real DTO; `months`, `otherCount`, crew `payPeriod` optional),
  `api/useFinanceMutations.ts` `useSetCrewPayPeriodMutation` (awaits the payables read only), `permissions.ts`
  `canSetPayPeriod`. Mock: `handlers/finance.ts` (`ownDue` as BE `wage_due_on_category`, `wageDueOf`, `apiPayScheduleOf`,
  months / `otherCount`, a crew with its own period is its own payroll group), `handlers/workerCategories.ts` (the PUT,
  Owner only, 404 / 422, equal to the general period → null), `journal.ts` (row `worker_category_updated`),
  `fieldWork.ts` (`payPeriod`).
- Deviation from the plan, AM1-14: the chip is the Owner's only, not the category write roles: the backend lets only the
  Owner change a pay schedule (`writesPaySchedules`, `worker-category.service.ts:222-225`); Q707 «Built:» says so.
- Tests `src/test/am1KassaPaySchedule.test.tsx` (10, T1 .. T4): red before the code
  (`scripts/parity/am/out/am1-red.txt`, 10 failed); two of them (T2, B1-10) also had a fixture bug then (their
  `server.use` answers lacked the `{data}` envelope), fixed after the code, so their red run is weaker evidence; green
  `scripts/parity/am/out/am1-green.txt` (10 passed). Full vitest after the last code change
  (`scripts/parity/am/out/am1-full-vitest.txt`): 4945 passed, 3 failed, each pinning the old mock: `financeDateFixFc1`
  (the own-schedule +7 days, now the weekday rule: 11 / 28 days late), `bfGateR1AlertsFinance` G-13 (a line due today
  under the +7 rule; now a weekday schedule of today), `permsParityRe5` (the new key `finance.canSetPayPeriod`); updated,
  the four files green (`scripts/parity/am/out/am1-fix-tests.txt`, 55 passed).
- Live, script `scripts/parity/am/am1-kassa-app.mjs`: mock 1280 (`am1-app-mock-1280.txt`): «Bu gün» crew rows «9 qeyd ·
  qrafik: həftəlik · C.», «2 qeyd · qrafik: həftə: B.e, C.»; chip BUTTON 186×19, 10.5px 700 rgb(146,64,14), bg
  rgb(255,251,235), 1px solid rgb(253,230,138), padding 2px 9px, pointer, the title (= K2); three clicks: PUT BIWEEKLY →
  «2 həftəlik · C.», MONTHLY → «aylıq · ay sonu · növbəti 31.12.2026», WEEKLY → answer `period: null`, «həftəlik · C.»,
  the three toasts as K3. Mock 390 (`am1-app-mock-390.txt`): same rows, no overflow (390/390). Mühasib 1280
  (`am1-app-mock-1280-muhasib.txt`): the chips are SPAN text, cursor auto. Real backend 1280 (`am1-app-real-1280.txt`, one
  login, no write): `payroll-today` 200 with `schedule {period WEEKLY, weekday 5}`, row «1 qeyd · qrafik: həftəlik · C.»;
  `/balances/wages/categories` 404 (BR-78) → no crew row, no chip, no write.
- Not verified live: the employee months text on the dev mock (its seed has no confirmed salary due: no employee row in
  «Bu gün»); covered by T1 against the mock's own `MW-` records. Prototype state AM1-3 («+ k qeyd») not reachable there
  either (inventory).
