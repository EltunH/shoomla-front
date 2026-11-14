# Inventory: field work - header «İxrac» on «Davamiyyət tabeli», export type `tabel` (S3 B20b, audit FW-14, owner change 03.11)

Status: draft
Scope: group B19 + B20 (`task_plan.md:622-626`), slice B20b: the attendance-sheet part of audit FW-14 («03.11 adds the
attendance month export `tabel` (NEW)», `docs/AUDIT_2026-11-03.md:241`), status pass
`docs/inventory/drafts/A4-group-b-open-2026-11-15.md:82`, `:123`. The header «İxrac» on the «Davamiyyət tabeli» tab
and the `tabel` file. Shared parts (drawer, toast, Escape, outside click, double click, failure) as B20a I-3, I-15 ..
I-18; listed here only where `tabel` differs. Depends on B20a (the same header button, built once).
Prototype: P:274-276, P:17127-17129 (header button, `tabel` when `fwTab==='davamiyyet'`), P:1287 and P:14522,
P:14546 (`davAy`, the month input), P:14232 (option «Davamiyyət tabeli (seçilmiş ay)»), P:14235 (quoting), P:14259-14263
(`tabel` rows), P:14278-14285 (name, hint, file, audit, toast, close). Map: `wiki/prototype/Field Work Attendance
Logic.md` §7 (`:139-145`); `wiki/prototype/Field Work Journal Logic.md` §7 (`:175`).
Gate: docs/inventory/gates/fieldwork-b19-b20.md (one group gate for B19a, B19b, B20a, B20b, B20c; repo `CLAUDE.md`
«Group run order»)
API: AN-164 (open: the work journal export `fw` and the monthly attendance sheet export `tabel`); AN-115 (paths).

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built (the guard accepts only
built / coming-soon / api-need / deferred / n-a once the file leaves `drafts/`).

## Live runs (2026-11-15)

`scripts/parity/s3-b19/export-proto.mjs tabel …` and `tabel-proto-extra.mjs`; outputs in `scripts/parity/s3-b19/out/`.

- Sahib Quba Bağı: month 2026-10 (`export-proto-tabel-1280-sahib-quba-2026-10.txt`), 2026-08 (`…-2026-08.txt`), month
  untouched = this month 2026-11 (`…-quba-now.txt`); «Bütün bağlar» 2026-10 (`…-sahib-all-2026-10.txt`; its last step,
  the outside-click check, timed out behind a toast; every step before it completed); Operator 2026-10
  (`…-operator-2026-10.txt`); 390 2026-10 (`…-390-sahib-2026-10.txt`).
- States the owner data lacks (no pending record, no empty-day record, `out/data-scan.txt`): synthetic records in the
  page's own storage, month 2026-09 (`tabel-proto-extra.txt`).
- App today: `export-app-1280-*.txt` (same disabled header button as B20a; the drawer offers `tabel` with «… (AN-164)»
  and «İxrac et» disabled).

### Prototype, observed (live)

- The header buttons are the same on this tab (Sahib: «İmport», «İxrac» 83×34 at 1028,100, «Yeni iş qeydi»). Click →
  drawer preset `tabel`; hint «Davamiyyət tabeli (seçilmiş ay) — Quba Bağı (yuxarıda seçilmiş bağ) · 8 sətir. «İxrac
  et» faylı yükləyir.» (2026-10), 15 (2026-08), 0 (2026-11); «Bütün bağlar» 2026-10: «— bütün bağlar · 15 sətir».
- From «Jurnal» (month never touched) the drawer's `tabel` hint reads «· 0 sətir» (this month, 2026-11).
- File `agri-davamiyyet-tabeli-2026-11-15.csv`, BOM, CRLF, quoted. Header «Tarix;Bağ;Növ;Ad / kateqoriya;Cins;Say;
  Status;Yazan;Qeyd». Rows «01.10.2026;Quba Bağı;Aylıq işçi;Bəxtiyar Vahabzadə;;1;qüvvədə;Elçin Şəfa;», … (2026-10:
  Aylıq işçi 5, Günəmuzd 3; 2026-08: 13 / 2, three staff rows on 09.08.2026). 0 rows: the header line only, no CRLF.
- Synthetic 2026-09: a pending record with two staff names, one day-wage line «Qadın» count 2.5, note `a;"b"` → three
  rows «05.09.2026;Quba Bağı;Aylıq işçi;Syn Ali;;1;təsdiq gözləyir;Syn Yazan;a;""b""» (quoted), «… Syn Vəli …»,
  «05.09.2026;Quba Bağı;Günəmuzd;Syn briqada;Qadın;2.5;təsdiq gözləyir;…»; the empty-day record writes no row; a
  day-wage line with an empty count → «0»; then the owner's «23.09.2026 … Bəxtiyar Vahabzadə … qüvvədə». 5 rows, oldest
  first.
- The month input emptied → it shows 2026-11 again and the hint counts this month («0 sətir»).
- Operator: six types, the 8 rows of 2026-10, toast «CSV yükləndi — Excel-də açılır». Double click: one download;
  drawer closed; Escape keeps it; a click outside keeps it.

## Elements

| id   | element                                                                                                                                                      | prototype              | status   | where / why                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İxrac» on «Davamiyyət tabeli» → drawer preset `tabel` (same button as B20a)                                                                          | P:17129                | to build | src/features/field-work/components/FieldWorkView.tsx:364-369 (`ComingSoon`); preset from `tab` (FieldWorkView.tsx:344)                               |
| I-2  | month: the sheet's month (`davAy`), else this month; an emptied month input falls back to this month; the same month when the drawer is opened from «Jurnal» | P:14259, P:14522       | to build | the sheet month is page state `view.attendance.month` (src/features/field-work/components/AttendanceView.tsx:67); the opener sends `{farmId, month}` |
| I-3  | hint «Davamiyyət tabeli (seçilmiş ay) — {farm} (yuxarıda seçilmiş bağ) / bütün bağlar · {n} sətir. «İxrac et» faylı yükləyir.»                               | P:14279                | api-need | AN-164 preview; text src/features/exports/components/ExportDrawer.tsx:136                                                                            |
| I-4  | file `agri-davamiyyet-tabeli-{today}.csv`, BOM, «;», CRLF, quoted; a 0-row file is the header line only                                                      | P:14278, P:14280-14281 | api-need | AN-164                                                                                                                                               |
| I-5  | header «Tarix;Bağ;Növ;Ad / kateqoriya;Cins;Say;Status;Yazan;Qeyd»                                                                                            | P:14259                | api-need | AN-164                                                                                                                                               |
| I-6  | the attendance records of that month in scope, oldest date first; inside a record the staff rows, then the day-wage rows                                     | P:14260-14262          | api-need | AN-164 (attendance days, `GET /v1/attendance-days`, src/features/field-work/schemas.ts:716-728)                                                      |
| I-7  | per staff name: «{DD.MM.YYYY};{farm};Aylıq işçi;{name};;1;{status};{who};{note}»                                                                             | P:14261                | api-need | AN-164                                                                                                                                               |
| I-8  | per day-wage line: «…;Günəmuzd;{category};{gender};{count};…»; an empty count → 0                                                                            | P:14262                | api-need | AN-164; app counts are whole (owner Q59 a, MORNING_QUESTIONS.md:79; `attendanceCrewSchema.count` int, schemas.ts:709-713), so no «2.5» case          |
| I-9  | Status «təsdiq gözləyir» for a pending record, else «qüvvədə»                                                                                                | P:14260                | api-need | AN-164 from `status PENDING / CONFIRMED` (schemas.ts:707)                                                                                            |
| I-10 | Yazan = who wrote the record; Qeyd = its note, repeated on each of its rows                                                                                  | P:14261-14262          | api-need | AN-164 (`updatedByName`, `note`, schemas.ts:722-724)                                                                                                 |
| I-11 | a record with no staff and no day-wage line writes no row                                                                                                    | P:14261-14262          | api-need | AN-164                                                                                                                                               |
| I-12 | only attendance records (not the work-entry facts of the month sheets); no ₼ column                                                                          | P:14259-14263          | api-need | AN-164                                                                                                                                               |
| I-13 | «Bütün bağlar»: every orchard's records, Bağ per row                                                                                                         | P:14260                | api-need | AN-164                                                                                                                                               |
| I-14 | readers: everyone with «Sahə işləri» (Sahib, Operator, Aqronom, Baxış); from another module's drawer as OQ-B20-1                                             | P:14232                | to build | mock readers src/mocks/handlers/exports.ts:21 (add AGRONOMIST, as B20a S-2)                                                                          |
| I-15 | drawer shared rows (types per role, toast, close, Escape, outside click, double click, failure)                                                              | P:5732, P:14284-14285  | built    | src/features/exports/components/ExportDrawer.tsx:51, :71, :84, :92 (B20a I-3, I-15 .. I-18)                                                          |
| I-16 | audit «Hesabat · ixrac · — → {file} ({n} sətir)»                                                                                                             | P:14284                | api-need | AN-164                                                                                                                                               |

## Behaviour table

| id   | input / action                                  | prototype result (live unless «code»)                                          | P:line           | app expected                                                                                                                                                        |
| ---- | ----------------------------------------------- | ------------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-1  | «Davamiyyət tabeli», month 2026-10, «İxrac»     | preset `tabel`, «· 8 sətir»                                                    | P:17129, P:14279 | sahib@ Quba Bağı, the seed month: preset `tabel`, the mock count (test)                                                                                             |
| B-2  | «İxrac et»                                      | file as I-4 .. I-10, toast, closed                                             | P:14280-14285    | the mock file; toast «CSV yükləndi — Excel-də açılır» (test)                                                                                                        |
| B-3  | change the month, export again                  | 2026-08: 15 rows                                                               | P:14259          | the query carries the new month; the count changes (test)                                                                                                           |
| B-4  | month never touched; month input emptied        | this month (2026-11): «0 sətir», header-only file                              | P:14259, P:14522 | this month (test); an emptied input keeps the last whole month in the app (src/features/field-work/components/AttendanceView.tsx:166-167 sets only a whole YYYY-MM) |
| B-5  | open the drawer from «Jurnal», pick `tabel`     | this month («0 sətir») unless the sheet month was set                          | P:14259          | the same month rule: the opener passes the stored sheet month or this month                                                                                         |
| B-6  | a pending record                                | «təsdiq gözləyir» on each of its rows (synthetic)                              | P:14260          | seed (S-1) pending day → «təsdiq gözləyir» (test)                                                                                                                   |
| B-7  | an empty record (no staff, no crew)             | no row (synthetic)                                                             | P:14261-14262    | test                                                                                                                                                                |
| B-8  | a note with «;» and «"»                         | quoted, «"» doubled (synthetic)                                                | P:14235          | the mock quote (src/mocks/handlers/exports.ts:81) (test)                                                                                                            |
| B-9  | a month with no records                         | «0 sətir», header line only                                                    | P:14279-14281    | the same (test)                                                                                                                                                     |
| B-10 | «Bütün bağlar» 2026-10                          | 15 rows over the orchards                                                      | P:14260          | teskilat@: every orchard's rows                                                                                                                                     |
| B-11 | Operator                                        | six types, 8 rows, «CSV yükləndi …»                                            | P:14232          | operator@: the same                                                                                                                                                 |
| B-12 | Aqronom, Baxış                                  | file; prototype toast «Rolunuz bu modulda YALNIZ BAXIR …» (B20a live for `fw`) | P:7579-7585      | aqronom@, baxis@: the file, «CSV yükləndi …» (B20a I-16)                                                                                                            |
| B-13 | Escape / outside click / double click / failure | as B20a B-13 .. B-16 (live: Escape and outside click keep it, one download)    | P:5732           | as B20a (built)                                                                                                                                                     |
| B-14 | 390                                             | the same file (`…-390-sahib-2026-10.txt`)                                      | P:274-276        | the same row of header buttons; drawer full width                                                                                                                   |

## Seed needs (MSW)

- S-1: `rowsOf` serves `tabel` from `db.attendanceDays` of the scoped farms and the `month` query (default this
  month); staff names from the employees, category names from the categories, gender words «Kişi» / «Qadın»; one
  PENDING day and one empty day in the seed month (check the attendance tests that count the seed days first);
  `NAMES.tabel = 'davamiyyet-tabeli'`; `tabel` in `BUILT_EXPORTS`.

## API needs

- AN-164 (open, exists): `GET /v1/exports/preview?type=tabel&farmId?&month=YYYY-MM` → `{rowCount}`; `GET
/v1/exports?type=tabel&…` → `{fileName, content, rowCount}`; rows I-5 .. I-13; audit I-16. Inferred.

## Not verified

- Who «Yazan» names after a correction or an approval by another user (the owner data rows were written and approved
  by one person, `out/data-scan.txt` sample).
- The order of two records on the same day (stable sort by date only, code P:14260).
- The Mühasib picking `tabel` from the Maliyyə drawer in the prototype.

## Owner questions

- None new. Who may pick `tabel` from another module's drawer is OQ-B20-1 (`fieldwork-export-journal-b20a.md`).
