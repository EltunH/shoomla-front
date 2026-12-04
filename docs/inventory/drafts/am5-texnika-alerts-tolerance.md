# Inventory: Texnika leftovers - fuel count tolerance setting and the six Texnika alert kinds from the mock's data (group AM, slice AM5)

Status: draft (built 2026-12-04, group AM; group gate `docs/inventory/gates/am-group.md` Result: pass in round 1 (0 bug / 8 nit); nits G-5 / G-8 fixed in AMF `92368002`, G-1 / G-7 by the orchestrator, G-3 / G-4 / G-6 kept)
Scope: group AM, AM5: the two Texnika leftovers named by `docs/process/BACKLOG-2026-12-04.md` row 47, now that group TX has
built the machinery and fuel mocks: (1) «Yanacaq sayım toleransı (%)» in Reyestr › Tənzimləmələr, held «tezliklə» until
Texnika had a reader (Q339 b, `src/features/registry/components/SettingsView.tsx:378-383`); (2) the six Texnika alert kinds
that the alerts mock still returns as a fixed demo set (BF gate G-21, Q17; `src/mocks/alerts.ts:20-31`, `:166-226`, read at
`:746`): `machine_service_due`, `machine_inspection_due`, `fuel_norm_exceeded`, `fuel_count_variance`,
`fuel_count_shortage_streak`, `fuel_recount_due`. The seventh, `fuel_tank_low`, is already derived (`alerts.ts:617-631`).
Prototype: P:10020 (setting), P:6963 (default «2»), P:11275 (read: non-number or < 0 → 2), P:14701, P:14725-14738 (alerts).
Map: `wiki/prototype/Registry Settings Logic.md:106`, `:122`; `wiki/prototype/Alerts Logic.md:90`, `:96-100`, `:104-108`;
`wiki/prototype/Machinery Fuel Logic.md:195`, `:218`.
API: setting `fuelTolPct` integer `SETTINGS_LIMIT.fuelTolPct` min..max (`Shoomla Backend/src/modules/settings/models/farm-settings/update-farm-settings-request.dto.ts:46`,
response `:51-55`), `PATCH /v1/farm-settings` «The owner only (the manager is ⏳)» (`settings/controllers/farm-settings.controller.ts:49-55`).
Alerts: `machinery/repos/machine.repo.ts:22-45` → SQL `machinery_signals(org, farm, today, fuel_tol_pct)`
(`src/infrastructure/database/migrations/1790383000000-AddMachineFuelFigures.ts:134-200`): service due = self-propelled with
counter ≥ next service (:108-109, :170-172, AMBER); inspection = `inspection_due_on − today ≤ 14`, RED when < 0 (:174-176);
norm = litres bound to completed work rows × 1000 > norm × hours (:117-118, :178-180); tank low (:182-184); recount due =
`fuel_tank_figures.recount_due` (a counted purchase voided later, :186-188, `fuel-tank-list-item-response.dto.ts:20`);
variance = the latest count with `|counted − expected| × 100 > tol × expected` (:190-193, both directions); streak = the
latest two counts both short (:195-199, RED).
Live: prototype `scripts/parity/am/am-proto.mjs 1280 set` → `scripts/parity/am/out/am-set-1280.txt` (S1, S2 the setting;
A1 Texnika rows with the stored tolerance 2; A2 the same after typing 50).
App today: `SettingsView.tsx:293-299` (`fuelRow`, `range(0, 100)`, `disabled: true`, Q517 a), `:378-383` (`ComingSoon` for a
writer); mock setting `src/mocks/handlers/farmSettings.ts:60`, `:103`, fixtures `src/mocks/fixtures.ts:197` (2), `:233` (null);
alerts texts and routes built (`src/features/alerts/alertText.ts:338-360`, `alertRoutes.ts:105-115`); mock data that now
exists: `src/mocks/handlers/machinery.ts:112-134` (`inspectionDays`, `serviceDue`, `fuelNormExceeded`), fuel counts in
`src/mocks/handlers/fuel.ts:695-760`, `recountDue: false` fixed (`src/mocks/fuel.ts:159`; no purchase void route in the mock:
TX7-45 n-a, TX6-19 n-a).
Owner answers used: Q339 b (the row waits for Texnika: Texnika is built, so it turns on), Q517 a (whole 0..100), Q17 /
BF G-21 (the fixed set was a residual «until Texnika is built»), OQ-2 c. New question: none (the backend's SQL decides
every rule; differences from the prototype listed in `docs/questions/am.md` «Mənbələrin cavab verdiyi»).

Element rows: 16. Planned ending: built 15, n-a 1 (AM5-15).

## Setting «Yanacaq sayım toleransı (%)»

| id    | element                                                                                                                                                              | prototype (map / P)        | prototype live (2026-12-04)                                                          | backend source                                | app today → plan                                                                                                               | ending |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------ |
| AM5-1 | Label and description «Çən sayımında fakt ilə gözlənilən arasındakı fərq bu faizdən böyük olanda Xəbərdarlıqlarda siqnal yanır (fərq dəyəri FIFO ilə itki sayılır).» | Settings :106              | S1 the same two lines                                                                | -                                             | as today (keys exist)                                                                                                          | built  |
| AM5-2 | Input, value the stored tolerance (default 2)                                                                                                                        | Settings :106, P:6963      | S1 text input, value «2»                                                             | `fuelTolPct` (default 2, `fixtures.ts:197`)   | enabled for the writer: drop `disabled: true` (`:298`) and the `ComingSoon` wrapper (`:378-383`)                               | built  |
| AM5-3 | Typed values: '' / 'abc' / '-1' / '2.5' / '50'                                                                                                                       | Settings :122 (≥ 0 else 2) | S2: every value saves with the toast «Yadda saxlanıldı» (the reader falls back to 2) | integer 0..100, else 422                      | the row's `range(0, 100)` rule (Q517 a): '' / 'abc' / '-1' / '2.5' / '101' → the row's field message, nothing sent; '50' saves | built  |
| AM5-4 | Save on blur / Enter, toast                                                                                                                                          | Settings                   | S2 toast «✓ Yadda saxlanıldı»                                                        | `PATCH /v1/farm-settings` 200                 | the shared `typed` row behaviour (as the lease / tara rows)                                                                    | built  |
| AM5-5 | Who writes                                                                                                                                                           | -                          | Sahib                                                                                | owner only (`farm-settings.controller.ts:55`) | as the other rows of the section (`canWrite`); others see the value as text                                                    | built  |
| AM5-6 | «Bütün bağlar»                                                                                                                                                       | Settings :74 pattern       | not checked                                                                          | per farm                                      | as the lease / tara rows today (the shared rule of the section)                                                                | built  |

## The six Texnika alert kinds from the mock's own data

| id     | element                                                                                                                  | prototype (map / P)        | prototype live (2026-12-04)                                                          | backend source                  | app today → plan                                                                                                                                     | ending |
| ------ | ------------------------------------------------------------------------------------------------------------------------ | -------------------------- | ------------------------------------------------------------------------------------ | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AM5-7  | `machine_service_due` AMBER: counter ≥ the service target (self-propelled)                                               | Alerts A22 :90, P:14701    | not in the owner data for Quba (A1: Texnika · 3 without it)                          | migration :108-109, :170-172    | derived from the machinery mock's `serviceDue` (`machinery.ts:119-122`) with `counterMilli`, `targetMilli`                                           | built  |
| AM5-8  | `machine_inspection_due`: RED when past, AMBER when ≤ 14 days                                                            | A32 :100, P:14733-14738    | not in the owner data                                                                | :174-176                        | from `inspectionDays` (`machinery.ts:112-115`), live cards only                                                                                      | built  |
| AM5-9  | `fuel_norm_exceeded` AMBER                                                                                               | A31 :99, P:14732           | not in the owner data                                                                | :117-118, :178-180              | from `fuelNormExceeded` (`machinery.ts:131-134`) with `litresMilli`, `hoursMilli`, `normMilli`, `lphMilli`                                           | built  |
| AM5-10 | `fuel_count_variance` AMBER: «{tank} — sayım fərqi {diff} L ({pct}%)» / «tolerans {tol}%[ · itki dəyəri {fmt}] — {YN-n}» | A30 :98, P:14727-14731     | A1 «Əsas çən — sayım fərqi -10 L (5.4%)» / «tolerans 2% · itki dəyəri 13 ₼ — YN-005» | :190-193 (abs, both directions) | from the tank's latest COUNT move in the fuel mock and the farm's `fuelTolPct`; the backend's rule (a surplus beyond the tolerance also signals)     | built  |
| AM5-11 | The tolerance drives the variance row                                                                                    | Settings :122              | A2 tolerance 50 → «Texnika · 2», the variance row gone                               | `p_fuel_tol_pct`                | the mock reads the stored `fuelTolPct` on every alerts read; a settings write invalidates the alerts and summary reads                               | built  |
| AM5-12 | `fuel_count_shortage_streak` RED: the latest two counts both short                                                       | A29 :97, P:14726           | A1 «Əsas çən — 2+ ardıcıl sayım ƏSKİK çıxır» / «itki/oğurluq/kalibr araşdırın …»     | :195-199                        | from the tank's last two COUNT moves                                                                                                                 | built  |
| AM5-13 | Severity, category chip, row click                                                                                       | Alerts :126, :165-166      | A1 «TEXNIKA» chip; Texnika · 3                                                       | `severity`                      | as built (BF2d): routes `/machinery?tab=machines` / `?tab=fuel`                                                                                      | built  |
| AM5-14 | Dashboard «Baxım vaxtı çatan texnika» count reads `machine_service_due`                                                  | -                          | -                                                                                    | `dashboard.service.ts:136`      | the dashboard mock's `of('machine_service_due')` (`handlers/dashboard.ts:191`) now counts derived rows                                               | built  |
| AM5-15 | `fuel_recount_due`: a purchase a count covered was voided later                                                          | Alerts :107 (backend-only) | no prototype alert                                                                   | :186-188                        | n-a: the app has no fuel purchase void (TX7-45 n-a), so the state cannot arise; `recountDue` stays false and the kind stays mapped (text, route)     | n-a    |
| AM5-16 | The fixed demo set goes                                                                                                  | -                          | -                                                                                    | -                               | delete `demoAlerts` (`alerts.ts:166-226`) and its call (`:746`), its comments (`:27-30`); seed the machinery / fuel mocks so f1 shows the same kinds | built  |

## Behaviour table

| row   | input / action                                          | prototype result             | P:line / live | app plan (test)                                 |
| ----- | ------------------------------------------------------- | ---------------------------- | ------------- | ----------------------------------------------- |
| B5-1  | Sahib types 5, blur                                     | toast, stored                | S2            | PATCH `{fuelTolPct: 5}`, toast (T1)             |
| B5-2  | '', 'abc', '-1', '2.5', '101'                           | saves anything               | S2            | field message, no PATCH (Q517 a) (T1)           |
| B5-3  | Mühasib / Menecer                                       | -                            | backend :55   | text, no input (T1)                             |
| B5-4  | count short 5.4 %, tolerance 2                          | variance row                 | A1            | variance row with diff, pct, tol, loss, YN (T2) |
| B5-5  | the same, tolerance 50                                  | no variance row, Texnika · 2 | A2            | no row, count drops (T2)                        |
| B5-6  | count over by 10 %, tolerance 2                         | (shortage only in the map)   | A30           | a variance row (backend :193) (T2)              |
| B5-7  | two short counts in a row                               | streak row RED               | A1            | streak row (T2)                                 |
| B5-8  | machine counter reaches the target                      | service row                  | A22           | service row; a service saved → row gone (T3)    |
| B5-9  | inspection 12 days past / 10 days ahead / 20 days ahead | RED / AMBER / none           | A32           | the same (T3)                                   |
| B5-10 | issues over the norm on completed work rows             | norm row                     | A31           | norm row (T3)                                   |
| B5-11 | empty orchard (`yeni@`)                                 | no Texnika rows              | -             | none (T3)                                       |
| B5-12 | «Bütün bağlar» (`teskilat@`)                            | rows of every orchard        | -             | rows of each farm with its own tolerance (T3)   |

## Tests to write first

1. `src/test/am5FuelTolerance.test.tsx` T1 «B5-1 .. B5-3: the tolerance row writes 0..100 for the Sahib» (AM5-1 .. AM5-6)
2. `src/test/am5TexnikaAlerts.test.ts` T2 «B5-4 .. B5-7: count variance and streak from the fuel mock and the tolerance»
   (AM5-10 .. AM5-12); T3 «B5-8 .. B5-12: service, inspection, norm from the machinery mock; no fixed rows» (AM5-7 .. AM5-9,
   AM5-14, AM5-16)

## Mock the build needs

- `alerts.ts`: `machineryAlerts(farmId)` from the machinery mock's figures and the fuel mock's COUNT moves, with the rules
  of the backend SQL above; `fuelTolPct` from the farm settings mock (null → 2, the backend default); the mock-only text
  figures (`pctE1`, `tolPct`, `lossAmount`, `docNo`) keep their AN-327 .. AN-329 notes.
- Full Vitest once after the change (memory rule: a slice touching shared mocks runs the whole suite).

## Build evidence (2026-12-04)

Endings: built 15 (AM5-1 .. AM5-14, AM5-16), n-a 1 (AM5-15), as planned.

- Code: `SettingsView.tsx` the fuel row is a plain `typed` row (no `disabled`, no `ComingSoon`; the orphaned `disabled`
  option of `typed` and `TypedSetting` removed); `src/mocks/alerts.ts` `machineryAlerts(farmId)` replaces `demoAlerts`:
  per live card its `/machines` figures (`figuresOf`, now exported from `handlers/machinery.ts`): `serviceDue`,
  `inspectionDays ≤ 14` (RED < 0), `fuelNormExceeded` with `fuelRateLitresMilli` / `fuelRateHoursMilli` /
  `fuelNormMilli` / `fuelPerHourMilli`; per live tank its COUNT moves newest first (day, written, id): variance when
  `|counted − expected| × 100 > tol × expected` (both directions, `settingOf(farm, 'fuelTolPct')`, null → 2), loss = the
  count's FIFO takes for a shortage, null for a surplus; streak when the latest two are both short.
- Seed (deviation from «f1 shows the same kinds»): f1 «Əsas çən» holds 500 L with FIFO values that ~8 tests and
  `e2e/fieldWork.spec.ts:117` pin, and any two short counts lower it, so the count signals live on f4 «Sezon çəni» (two
  short counts 2026-11-20 −5 L, 2026-11-25 −15 L, `src/mocks/fuel.ts`); f4 also has QA-Traktor service due and Kamaz
  inspection RED (TX seed). f1 gets the sprayer's inspection 12 days past (`src/mocks/machinery.ts`, the old demo row).
  f1's MTZ-82 L/h is under its 8 L/h norm (T3 B5-10: no row on the seed, a row once the norm is 3 L/h).
- Mock norm rule: the alert follows the card's `fuelNormExceeded` (rounded L/h > norm); the SQL compares
  `litres × 1000 > norm × hours` unrounded (:117-118); they differ only when the rounded L/h equals the norm.
- Tests: `src/test/am5FuelTolerance.test.tsx` (T1, 10) and `src/test/am5TexnikaAlerts.test.ts` (T2 5, T3 5). Red run
  `scripts/parity/am/out/am5-red.txt`: 11 failed (B5-1 and all ten T2 / T3); green before the code: the 9 T1
  validation / reader / «Bütün bağlar» rows (B5-2, B5-3, AM5-6: the disabled input already parsed and readers already
  saw text; kept as regression guards). Green: `am5-green.txt` (20 / 20). Pins updated: `registrySettingsRs4a`
  (fuel enabled), `bf2dAlertsStockMachinery` B-11 (streak on f4 «Sezon çəni»), `tx6FuelLayout` T9 (f4 journal 5 rows).
- Full vitest after the last code change (`out/am5-full-vitest.txt`): 4 988 passed, 1 failed: `contractBW8e4` E4-3 «the
  lakes card shows the chips» pinned a switched-off lake on the card, which AM4 (B4-6, `LakesCard.tsx:54`) leaves out;
  the pin updated to AM4's rule, the file alone green (`out/am5-bw8e4-alone.txt`, 14 / 14). No code changed after it.
- Live mock (`scripts/parity/am/am5-texnika-app.mjs`): `out/am5-app-mock-1280-sezon.txt` Texnika · 4 (streak RED,
  Kamaz RED «10 gün əvvəl bitib», QA-Traktor «hədəf 105 h, cari 106 h», «Sezon çəni — sayım fərqi −15 L (4,2%)» /
  «tolerans 2% · itki dəyəri 18 ₼ — YN-004»); tolerance 50 saved (PATCH 200) → Texnika · 3, the variance row gone;
  restored 2. `am5-app-mock-390-sezon.txt` the same four rows, input 240x33, no overflow (390/390).
  `am5-app-mock-1280-sahib.txt` f1 Texnika · 1 (Çiləyici «12 gün əvvəl bitib»). `am5-app-mock-1280-muhasib.txt` no
  input (text only).
- Live real backend (`out/am5-app-real-1280-sahib.txt`, one login): row enabled with 2; PATCH `fuelTolPct: 3` 200 and
  the restore PATCH `fuelTolPct: 2` 200 (demo farm 014d4396-…); Texnika · 2 (inspection AMBER, tank low) before and
  after: the demo farm has no tank counts. Seen there, not from this slice: names «—» (AN-326), `GET /v1/alerts/summary`
  and `/v1/balances/summary` 422.
