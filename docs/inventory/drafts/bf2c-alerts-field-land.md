# Inventory: alerts - «Sahə», «Suvarma» and «Torpaq» alert kinds (group BF, slice BF2c)

Status: draft (built 2026-12-02; group gate `docs/inventory/gates/bf-group.md` closed 2026-12-02 by round 2 and
`docs/inventory/gates/bf-group.closeout.md`)
Scope: group BF, BF2: the title, sub, icon, severity and click of the field-work, irrigation and land alerts, worded by
the app from `AlertResponseDTO`; the frame is BF2a. Owns gate BG4 G-3 / I-133 (the three irrigation alerts; the end
dialog promises «ona bildiriş gedir», `task_plan.md` «BG4» BG-follow).
Prototype: P:14648-14650, P:14605, P:14672-14673 (attendance), P:14350-14353, P:14675-14679 (work rows), P:14680-14686
(PHI), P:14687-14698 (irrigation, REI, wash), P:10331-10360 (irrigation states and texts), P:14751-14759 (lease, rows).
Map: `wiki/prototype/Alerts Logic.md` §3.1 rows A11, A12, A14-A19, A34-A36; `wiki/prototype/Irrigation Logic.md` §7.
Gate: docs/inventory/gates/bf-group.md
API: codes `attendance_unassigned_today`, `attendance_pending`, `norma_below`, `dose_deviation`, `plan_overdue`,
`phi_window`, `phi_sold`, `rei_hand_window`, `rei_machine_window`, `wash_window`, `irrigation_due_today`,
`irrigation_overdue`, `irrigation_plan_ended_by_other`, `lease_expired`, `lease_expiring`, `rows_unplanted`
(`api/openapi.json:53933-53957`). Figures and names the row lacks: AN-326 (names: `taskName`, `materialName`,
`userName`, the kvartal's `productName` + `parcelPosition`, `names`), AN-328 (`reason`, `doseLines`, `count` on
attendance_pending, `everyDays`, the summary's `belowNormRows`).
Owner answers used: Q128 / Q147 b (the farm's own term in «{product} bağı · {kv}»), OQ2 §49 Z-12 (dose alert while the
season is open; `belowNormDays` only for below-norm rows), OQ2 §49 Z-26 (REI and wash windows), owner 2026-11-07
`phi_sold` (vault `3.13-alerts.md:127`), D-09 (lease warning days = `leaseWarnDays`, AN-272), Q635 a (the window).
Live: prototype `scripts/parity/bf/out/bf0-alerts-proto-1280.txt`, `bf0b-alerts-proto-1280.txt`; app
`scripts/parity/bf/out/bf2c-app-k.txt` (every «Sahə», «Torpaq», «Suvarma» row click at 1280).
Tests: `src/test/bf2cAlertsFieldLand.test.tsx` (11; seen red 10 / 11 before the code, the window mock test passed with
BF2a).

Code: `src/features/alerts/alertText.ts` (`fieldWords`), `alertRoutes.ts` (attendance day, `?tab=schedule`),
`src/features/field-work/components/FieldWorkView.tsx` (`{ openAttendance }`: the attendance tab on its day and month),
`src/features/irrigation/index.ts` (`planRuleText` export), mock `src/mocks/alerts.ts` (work rows, leases, demo
attendance / PHI / REI rows), `src/mocks/handlers/alerts.ts` (schedules; «ended by another user» 7 days, P:10360 `<=7`).

Element rows: 15.

| id   | element (title / sub)                                                                                                                                | prototype                                | status   | ref                                    | now                                                                                                                                      |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| C-1  | A11 `user-x` «Davamiyyət: {n} işçi bu gün heç bir işə təyin olunmayıb» / «{names} — gəlib işarələnib, amma …»; click → Davamiyyət                    | P:14648-14650, P:14672                   | built    | alertText.ts; names AN-326             | test C-1; live K Sahə 1 → /field-work, attendance tab                                                                                    |
| C-2  | A12 `clipboard-check` «Təsdiq gözləyən davamiyyət: {n} qeyd (keçmiş günə yazılıb)» / «{dmy} — {who} — Davamiyyət tabelində …»; click → that day      | P:14605, P:14673                         | api-need | AN-328 (`count`, `userId` per day row) | the contract has one row per day; test C-2 + click (tab «Davamiyyət tabeli», day and month of the row); live K Sahə 2                    |
| C-3  | A14 `trending-down` «{Sİ-n} · {type} — norma altı» / «{block} · {date} · səbəb: {reason \| —}»; click → the entry detail; window = the period chips  | P:14350-14353, P:14676; live W           | api-need | AN-326 (`taskName`), AN-328 (`reason`) | test C-3, B-1, B-3 (detail opens); the seed's below-norm rows are older than 7 days (live: none under «Son 7 gün», three under «Hamısı») |
| C-4  | A15 `droplets` «{Sİ-n} · {type} — doza kənarı» / «{block} · {date} · {material ±pct%, …} · səbəb: …»; open season only                               | P:14677-14678                            | api-need | AN-328 (`doseLines`, `reason`)         | test C-4; live K Sahə 3 → the Sİ-019 detail                                                                                              |
| C-5  | A16 `clock` «{Sİ-n} · {type} — plan tarixi keçib, tamamlanmayıb» / «{block} · {date} — Tamamla və ya ləğv et»                                        | P:14679                                  | api-need | AN-326 (`taskName`)                    | test C-5; live K Sahə 4-14 → each detail                                                                                                 |
| C-6  | A17 `shield-alert` «{block} — PHI pəncərəsi aktivdir» / ««{material}» — təhlükəsiz yığım {dmy}-dən (MRL/ixrac riski)»; click → Sahə işləri           | P:14680-14686                            | api-need | AN-326 (`materialName`)                | test C-6; live K Sahə 15                                                                                                                 |
| C-7  | `phi_sold` (no prototype alert): «{GS-n} — PHI müddətində yığılmış məhsul satılıb» / «{block} · {dmy}», amber, `shield-alert`                        | vault `3.13-alerts.md:127`               | built    | alertText.ts                           | builder text from the vault (the owner may correct); a `workEntryId` opens the harvest's detail, else Sahə işləri; live K Sahə 16        |
| C-8  | A19 `shield-alert` «{block} — sahəyə çıxış məhduddur (əl işləri \| maşınla işlər)» / ««{material}» vurulub — {label} {dmy}-dən təhlükəsizdir»        | P:14689-14698                            | api-need | AN-326 (`materialName`)                | labels confirmed at P:14696; test C-8; live K Sahə 17                                                                                    |
| C-9  | A19 `droplets` «{block} — suvarma gözləməsi (yağış tipli suvarma)» / the same sub                                                                    | P:14694-14698                            | api-need | AN-326                                 | test C-9; live K Sahə 18                                                                                                                 |
| C-10 | A18 `droplets` «{kv} — bu gün suvarma günüdür» / «{N} gündən bir · {h} saat» (or «hər gün · …»); click → Suvarma qrafiki                             | P:10336, P:10359, P:14688; live Q row 11 | api-need | AN-328 (`everyDays`)                   | the rule is `planRuleText` of the irrigation screen; test C-10, B-8; live K Suvarma 1 → `/irrigation?tab=schedule`                       |
| C-11 | A18 «{kv} — suvarma gecikib» / «{dmy prev} suvarma günü idi · {rule}»                                                                                | P:10359                                  | api-need | AN-328 (`everyDays`)                   | test C-11; live K Suvarma 2                                                                                                              |
| C-12 | A18 «{kv} — suvarma qrafikinizi {who} sonlandırdı» / «səbəb: {reason \| —}»; 7 days, the plan's author only                                          | P:10360                                  | api-need | AN-328 (`reason`), AN-326 (`userName`) | test C-12, B-9 (day 7 shown, day 8 gone, not to the user who ended it)                                                                   |
| C-13 | A34 `calendar-clock` red «{product} bağı · {kv} — icarə müqaviləsinin vaxtı keçib» / «bitmə: {15 Noyabr 2026} — yenilənməlidir»; click → that parcel | P:14756; live K lease                    | built    | alertText.ts                           | test C-13, B-4; live K Torpaq 1 → /orchards/f1k3                                                                                         |
| C-14 | A35 amber «… — icarənin bitməsinə {N} gün qalır» / «bitmə: {date}»                                                                                   | P:14757; live Q row 16                   | built    | alertText.ts                           | `remainingDays` (the farm's `leaseWarnDays`, AN-272); test C-14                                                                          |
| C-15 | A36 `sprout` «… — {N} cərgə sortsuz» / «əkməni qeyd edin (boş cərgə aqro-plana düşmür)»; click → that parcel                                         | P:14758-14759; live S rows 25-26         | built    | alertText.ts                           | test C-15; live K Torpaq 2 → /orchards/f1k4                                                                                              |

## Behaviour table

| row  | input / action                                   | prototype result                                                               | P:line / live   | app (test / live)                                       |
| ---- | ------------------------------------------------ | ------------------------------------------------------------------------------ | --------------- | ------------------------------------------------------- |
| B-1  | below-norm row 3 months old, window 7 / 0        | hidden / shown                                                                 | P:14353; live N | test B-1 (the mock drops it outside `belowNormDays`)    |
| B-2  | dose row, season closed                          | not shown                                                                      | P:14678         | backend rule (the mock keeps no season close for it)    |
| B-3  | norma altı row click                             | Sahə işləri with the entry detail                                              | live W          | test B-3                                                |
| B-4  | lease row click                                  | Bağlar & Torpaq with that kvartal                                              | live K          | test B-4                                                |
| B-5  | lease 13 days left                               | «… icarənin bitməsinə 13 gün qalır» / «bitmə: 15 Dekabr 2026»                  | live Q row 16   | test C-14                                               |
| B-6  | lease end passed                                 | red «… icarə müqaviləsinin vaxtı keçib»                                        | live S row 11   | test C-13; live K Torpaq 1 (red icon box)               |
| B-7  | irrigation due today                             | «Gilas bağı · 2-ci kvartal — bu gün suvarma günüdür» / «7 gündən bir · 6 saat» | live Q row 11   | test C-10; live K Suvarma 1                             |
| B-8  | irrigation row click                             | «Suvarma & Göllər» › Qrafik                                                    | P:14688         | test B-8 (also after the journal tab was left open)     |
| B-9  | my schedule ended by someone else 7 / 8 days ago | shown / gone                                                                   | P:10360         | test B-9                                                |
| B-10 | the irrigation row's category                    | «Suvarma», no chip                                                             | live Q          | Q633 a: chip «Suvarma» (BF2a)                           |
| B-11 | the farm calls its level-2 «parsel»              | the prototype writes «kvartal»                                                 | P:14754         | the farm's own term (`useTerm`, Q147 b)                 |
| B-12 | phi_sold row                                     | n-a                                                                            | vault           | test C-7 words                                          |
| B-13 | a work type / reason missing                     | shown in the prototype                                                         | P:14676         | «—» (AN-326, AN-328); test «səbəb: —»                   |
| B-14 | Aqronom reads these rows                         | yes                                                                            | live Q          | BF2a test B-15 (Sahə, Torpaq, Suvarma rows, no Maliyyə) |

## Not verified

- Live in the prototype: A11, A12, A16, A17, A19, the «ended by other» irrigation row (rule reads only).
- The attendance farm under «Bütün bağlar»: the prototype sets `attFarm`; the app keeps the header farm (the attendance
  dialog is one farm's, owner Q407 b).
