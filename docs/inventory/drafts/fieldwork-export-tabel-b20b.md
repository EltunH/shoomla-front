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
API: AN-164 (open; mocked for `tabel` in S3 B20b: `GET /v1/exports/preview` and `/v1/exports` with `type=tabel&farmId?&month=YYYY-MM`);
AN-115 (paths).

Built in S3 B20b (2026-11-15). Every row has its final status (built / api-need / n-a); the file stays in `drafts/`
until the group gate. Tests: `src/test/fieldWorkTabelExport.test.tsx` (7 tests, all 7 red before the code).

## Live runs (2026-11-15)

`scripts/parity/s3-b19/export-proto.mjs tabel …` and `tabel-proto-extra.mjs` (prototype); `export-app-tabel.mjs`
(app); outputs in `scripts/parity/s3-b19/out/`.

- Sahib Quba Bağı: month 2026-10 (`export-proto-tabel-1280-sahib-quba-2026-10.txt`), 2026-08 (`…-2026-08.txt`), month
  untouched = this month 2026-11 (`…-quba-now.txt`); «Bütün bağlar» 2026-10 (`…-sahib-all-2026-10.txt`; its last step,
  the outside-click check, timed out behind a toast; every step before it completed); Operator 2026-10
  (`…-operator-2026-10.txt`); 390 2026-10 (`…-390-sahib-2026-10.txt`).
- States the owner data lacks (no pending record, no empty-day record, `out/data-scan.txt`): synthetic records in the
  page's own storage, month 2026-09 (`tabel-proto-extra.txt`).
- App before B20b: `export-app-1280-*.txt` (the drawer offered `tabel` with «… (AN-164)» and «İxrac et» disabled).
- App after B20b: `export-app-tabel-1280-sahib-{2026-10,2026-09,2026-08,now,all-2026-10,all-now}.txt`,
  `export-app-tabel-1280-{operator,aqronom}-2026-10.txt`, `export-app-tabel-390-{sahib,baxis}-2026-10.txt`.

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

### App, observed after B20b (live, MSW seed)

- Header (Sahib 1280): «İxrac» 83×34 at 1028,100, title «Bu tabın hesabatını CSV kimi çıxar», «Yeni iş qeydi» 129×34
  at 1121,100 (prototype the same); Aqronom «İxrac» at 1167,100 (B20a prototype the same); 390: «İxrac» 83×36 at
  117,153, «Yeni iş qeydi» 166×36 at 210,153 (prototype the same); Baxış 390 «İxrac» 83×34 at 117,153.
- Drawer preset `tabel`; 2026-10 hint «… Quba Bağı (yuxarıda seçilmiş bağ) · 7 sətir. …» (seed: 3 staff rows, 3
  day-wage rows, 1 pending); request `/exports/preview?type=tabel&farmId=f1&month=2026-10`; file
  `agri-davamiyyet-tabeli-2026-11-15.csv`, BOM, CRLF, 9 cells per row, 7 rows, 20.10 → 26.10. 2026-09: 3 rows (the
  12.09 «nobody came» record writes none); 2026-08: «0 sətir», header line only, no CRLF; untouched: 2026-11, 8 rows.
  «Bütün bağlar» now: 14 rows (Quba Bağı 8, Şamaxı Bağı 6), no `farmId`.
- Escape keeps the drawer; a double click on «İxrac et» → one file request, one download, toast «✓ CSV yükləndi —
  Excel-də açılır», drawer closed. Outside click at 1280 closes it (B20a I-18, OQ-18); at 390 the drawer is the full
  width (390×900), no outside.
- X12: from «Jurnal» the drawer opens on `fw` (`?type=fw&farmId=f1`, no month); `tabel` picked → `month=2026-10`, 7
  rows. X11: month input emptied → «2026-11», hint 8 rows.
- Operator, Aqronom, Baxış: the same 7-row file and «CSV yükləndi …».

## Elements

| id   | element                                                                                                                                                      | prototype              | status   | where / why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İxrac» on «Davamiyyət tabeli» → drawer preset `tabel` (same button as B20a)                                                                          | P:17129                | built    | src/features/field-work/components/FieldWorkView.tsx:373 (button, B20a), :423 (preset); `tabel` in BUILT_EXPORTS src/features/exports/api/exportsApi.ts:27                                                                                                                                                                                                                                                                                                                                                                                                                                |
| I-2  | month: the sheet's month (`davAy`), else this month; an emptied month input falls back to this month; the same month when the drawer is opened from «Jurnal» | P:14259, P:14522       | built    | src/features/field-work/components/FieldWorkView.tsx:428 (`typeQuery.tabel.month` = page state or this month); per-type query src/features/exports/components/ExportDrawer.tsx:35-39, :69; emptied input → null src/features/field-work/components/AttendanceView.tsx:69, :167-171; from any other drawer too since gate G-9: the screen filters go only with their own type (Ziyan `typeQuery.ziyan`, src/features/finance/components/WriteOffsView.tsx:300-309), test src/test/financeZiyanExport.test.tsx:139, live `scripts/parity/s3-b19/out/ziyan-types-query-{1280,390}-sahib.txt` |
| I-3  | hint «Davamiyyət tabeli (seçilmiş ay) — {farm} (yuxarıda seçilmiş bağ) / bütün bağlar · {n} sətir. «İxrac et» faylı yükləyir.»                               | P:14279                | built    | src/features/exports/components/ExportDrawer.tsx:150-155 (text); n from the mock preview src/mocks/handlers/exports.ts:113-119 (AN-164)                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| I-4  | file `agri-davamiyyet-tabeli-{today}.csv`, BOM, «;», CRLF, quoted; a 0-row file is the header line only                                                      | P:14278, P:14280-14281 | built    | src/mocks/handlers/exports.ts:87 (name), :129-130 (BOM, «;», CRLF, quote :89); AN-164                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| I-5  | header «Tarix;Bağ;Növ;Ad / kateqoriya;Cins;Say;Status;Yazan;Qeyd»                                                                                            | P:14259                | built    | src/mocks/attendance.ts:128 (AN-164)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| I-6  | the attendance records of that month in scope, oldest date first; inside a record the staff rows, then the day-wage rows                                     | P:14260-14262          | built    | src/mocks/attendance.ts:96-97 (month + scope, stable sort by day), :108-125; month param src/mocks/handlers/exports.ts:99-101 (AN-164)                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| I-7  | per staff name: «{DD.MM.YYYY};{farm};Aylıq işçi;{name};;1;{status};{who};{note}»                                                                             | P:14261                | built    | src/mocks/attendance.ts:109-116 (AN-164)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| I-8  | per day-wage line: «…;Günəmuzd;{category};{gender};{count};…»; an empty count → 0                                                                            | P:14262                | built    | src/mocks/attendance.ts:117-124; app counts are whole and required (owner Q59 a, MORNING_QUESTIONS.md:79; `attendanceCrewSchema.count` int, src/features/field-work/schemas.ts:776-780), so no «2.5» and no empty-count case (n-a)                                                                                                                                                                                                                                                                                                                                                        |
| I-9  | Status «təsdiq gözləyir» for a pending record, else «qüvvədə»                                                                                                | P:14260                | built    | src/mocks/attendance.ts:104 (from `status PENDING / CONFIRMED`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| I-10 | Yazan = who wrote the record; Qeyd = its note, repeated on each of its rows                                                                                  | P:14261-14262          | built    | src/mocks/attendance.ts:105-106 (`updatedByName`, `note`); seed note src/mocks/attendance.ts:41-48                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| I-11 | a record with no staff and no day-wage line writes no row                                                                                                    | P:14261-14262          | built    | src/mocks/attendance.ts:108-125 (no staff, no crews → no row); seed 12.09 src/mocks/attendance.ts:49                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| I-12 | only attendance records (not the work-entry facts of the month sheets); no ₼ column                                                                          | P:14259-14263          | built    | src/mocks/attendance.ts:89-131 reads only the attendance days; no money column for any role                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| I-13 | «Bütün bağlar»: every orchard's records, Bağ per row                                                                                                         | P:14260                | built    | src/mocks/attendance.ts:101 (Bağ); scope `farmsOf` src/mocks/handlers/exports.ts:92                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| I-14 | readers: everyone with «Sahə işləri» (Sahib, Operator, Aqronom, Baxış); from another module's drawer as OQ-B20-1                                             | P:14232                | built    | src/mocks/handlers/exports.ts:22-29 (`readersOf`, readers by module, Q131 b); types src/features/exports/components/ExportDrawer.tsx:63-65 (B20a)                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| I-15 | drawer shared rows (types per role, toast, close, Escape, outside click, double click, failure)                                                              | P:5732, P:14284-14285  | built    | src/features/exports/components/ExportDrawer.tsx:95-99 (outside click / ×, Escape kept), :107 (one request), :86-89 (toasts) (B20a I-3, I-15 .. I-18)                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| I-16 | audit «Hesabat · ixrac · — → {file} ({n} sətir)»                                                                                                             | P:14284                | api-need | AN-164 (the backend writes it, as B20a I-17)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Behaviour table

| id   | input / action                                  | prototype result (live unless «code»)                                          | P:line           | app result (test / live)                                                                                                                           |
| ---- | ----------------------------------------------- | ------------------------------------------------------------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-1  | «Davamiyyət tabeli», month 2026-10, «İxrac»     | preset `tabel`, «· 8 sətir»                                                    | P:17129, P:14279 | preset `tabel`, «· 7 sətir» (seed) (test :89; live 1280 / 390)                                                                                     |
| B-2  | «İxrac et»                                      | file as I-4 .. I-10, toast, closed                                             | P:14280-14285    | the 7 seed rows exactly, name, BOM, toast, closed; request `type, farmId, month` (test :89)                                                        |
| B-3  | change the month, export again                  | 2026-08: 15 rows                                                               | P:14259          | 2026-10 → 2026-09: 7 → 3 rows (test :105; live)                                                                                                    |
| B-4  | month never touched; month input emptied        | this month (2026-11): «0 sətir», header-only file                              | P:14259, P:14522 | untouched → this month (test :123); emptied → the input shows this month and the file follows (test :134; live X11: «2026-11», 8 rows)             |
| B-5  | open the drawer from «Jurnal», pick `tabel`     | this month («0 sətir») unless the sheet month was set                          | P:14259          | the sheet month 2026-10 is sent; the `fw` request has no month (test :143; live X12)                                                               |
| B-6  | a pending record                                | «təsdiq gözləyir» on each of its rows (synthetic)                              | P:14260          | seed 26.10 «təsdiq gözləyir», Yazan «Rəşad Hüseynov» (test :89)                                                                                    |
| B-7  | an empty record (no staff, no crew)             | no row (synthetic)                                                             | P:14261-14262    | seed 12.09: no row (test :105)                                                                                                                     |
| B-8  | a note with «;» and «"»                         | quoted, «"» doubled (synthetic)                                                | P:14235          | seed 05.09 note `Yağış; "yarım gün"` → `"Yağış; ""yarım gün"""` on its 3 rows (test :105)                                                          |
| B-9  | a month with no records                         | «0 sətir», header line only                                                    | P:14279-14281    | 2026-08: «0 sətir», header only (test :123; live: no CRLF)                                                                                         |
| B-10 | «Bütün bağlar» 2026-10                          | 15 rows over the orchards                                                      | P:14260          | sahib@ «Bütün bağlar»: this month 14 rows over Quba Bağı 8 + Şamaxı Bağı 6, no farmId (test :156; live); 2026-10 seed has f1 records only (7 rows) |
| B-11 | Operator                                        | six types, 8 rows, «CSV yükləndi …»                                            | P:14232          | operator@: the file, «CSV yükləndi …» (test :169; live); types per Q131 b (B20a)                                                                   |
| B-12 | Aqronom, Baxış                                  | file; prototype toast «Rolunuz bu modulda YALNIZ BAXIR …» (B20a live for `fw`) | P:7579-7585      | aqronom@, baxis@: the file, «CSV yükləndi …» (B20a I-16) (test :169; live)                                                                         |
| B-13 | Escape / outside click / double click / failure | as B20a B-13 .. B-16 (live: Escape and outside click keep it, one download)    | P:5732           | Escape keeps it, one request and one download on a double click (live); outside click closes at 1280 (OQ-18, B20a); failure as B20a (built)        |
| B-14 | 390                                             | the same file (`…-390-sahib-2026-10.txt`)                                      | P:274-276        | the same header row (İxrac 83×36 at 117,153 both); drawer 390×900; the same file (live)                                                            |

## Seed (MSW)

- S-1 (done): `tabel` rows `tabelCsvRows` (src/mocks/attendance.ts:89) from `db.attendanceDays` of the scoped farms and
  the `month` query (default this month); staff names from the employees, category names from the categories, gender
  words «Kişi» / «Qadın» (az locale); the October seed already had a PENDING day (26.10); September 2026 adds 05.09
  (two staff, «Həmyəlidən gələnlər» Qadın 2, a note with «;» and «"») and the empty record 12.09, both CONFIRMED (no
  change to the pending badge or the October sheet tests; dates without seed work entries, so no N2 gate change).
  `NAMES.tabel = 'davamiyyet-tabeli'`; `tabel` in `BUILT_EXPORTS`.

## API needs

- AN-164 (open, exists; status cell updated): `GET /v1/exports/preview?type=tabel&farmId?&month=YYYY-MM` →
  `{rowCount}`; `GET /v1/exports?type=tabel&…` → `{fileName, content, rowCount}`; rows I-5 .. I-13; audit I-16.
  Inferred.

## Not verified

- Who «Yazan» names after a correction or an approval by another user (the owner data rows were written and approved
  by one person, `out/data-scan.txt` sample). The mock writes the record's `updatedByName` (the last writer).
- The order of two records on the same day (stable sort by date only, code P:14260); the mock keeps the stored order.
- The Mühasib picking `tabel` from the Maliyyə drawer in the prototype (app: not offered, 403, Q131 b,
  `src/test/materialsExport.test.tsx`).
- A browser without a month picker (text field): emptying it to type a month resets it to this month, as the prototype
  `onAy` does; not run in such a browser.

## Owner questions

- None new. Who may pick `tabel` from another module's drawer is OQ-B20-1 (`fieldwork-export-journal-b20a.md`).
