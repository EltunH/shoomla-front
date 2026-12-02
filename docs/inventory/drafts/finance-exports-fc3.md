# Inventory: finance - export types `fin`, `maya`, `mayaiz` (and `audit`) of «Hesabat ixracı» (group FC, slice FC3, audit F-16 / Y-10)

Status: draft
Scope: group FC, slice FC3, audit F-16 and Y-10 (`docs/AUDIT_2026-11-03.md:338`, `:358`). The finance header «İxrac»
opens the shared export drawer (built, `src/features/exports/components/ExportDrawer.tsx`); the three money types `fin`,
`maya`, `mayaiz` still show «Bu hesabat tipi hələ qurulmayıb — backend ixracı gözlənilir (AN-115).» FC3 builds their
files on the mock (row count for the hint, CSV file). `audit`: the Audit module is not built (`src/app/router.tsx:15-34`
`ModulePlaceholderPage`; A4 draft §3), so its type keeps the need text (AN-174); row E-12.
Owner / source answers: F-16 «Finance «İxrac» is built … Export type `fin`, `ziyan` or `maya` by tab; backend AN-115.
Timing: OQ-1», Y-10 «Same as F-16» (`docs/OWNER_QUESTIONS_2026-11-03.md:448-449`); OQ-1 a. Types only for the roles that
read their module, money types only with money (owner Q131 b, R-63; `src/features/exports/api/exportsApi.ts:5-9`).
Backend: `POST /v1/finance/export` «CSV ixrac (UTF-8 BOM + `;`): gəlir/məsrəf/sərmayə siyahıları + maya-izahat …;
auditə "ixrac" sətri», roles S ✓ Mü ✓ Me ✓ B ✓, A —, O — (`3.08-finance.md:68`); «İxrac: "Maya izahatı (qeyd-qeyd)"
CSV» (`:149`); audit export `GET /v1/audit/export` «hələ yoxdur» (`3.15-audit.md:51`, `:53`).
Prototype: P:274-276, P:17127-17129 (header button, initial type), P:5732-5737 (drawer body), P:14229-14284 (`exOpts`,
`_exRows0` fin / maya / mayaiz / audit, `_exNames`, `exHint`, `exDownload`). Re-read 2026-11-19.
Maps: `wiki/prototype/Finance Tabs Logic.md` §3 «Finance CSV»; `Finance Maya Explain Logic.md` §6; `Field Work Journal
Logic.md` §7 (drawer).
Gate: docs/inventory/gates/bg6-finance.md
API: AN-115 (`docs/API_NEEDS.md:128`), AN-174 (`:187`).

Draft convention as `finance-date-fix-fc1.md`.

## Live runs (2026-11-19)

`SHOOMLA_OWNER_DATA=… node scripts/parity/s3-fc/fc3-proto.mjs 1280 {types|files|allfarms|roles}`; outputs
`scripts/parity/s3-fc/out/fc3-proto-*.txt`. Sahib, Quba Bağı.

- X-1 Initial type: `fin` on Gəlir, Məsrəf, Kassa, Sərmayə, Göndərmələr, Saxlama lotları; `maya` on Maya; `ziyan` on
  Ziyan. Drawer 560 wide; Escape keeps it. Ten options (labels as the app's, except «Kvartallar (…)», app «{term} siyahısı
  (…)» by Q132 b).
- X-2 Hints: «Maliyyə qeydləri (Gəlir/Məsrəf/Sərmayə/Kassa) — Quba Bağı (yuxarıda seçilmiş bağ) · 168 sətir. «İxrac et»
  faylı yükləyir.»; maya 6, mayaiz 134, audit 1882 (the whole audit list, not the farm).
- X-3 Files (toast «CSV yükləndi — Excel-də açılır», drawer closes, BOM, `;`, CRLF, every value quoted):
  `agri-maliyye-2026-11-19.csv` 168 rows, head «Sənəd;Növ;Tarix;Bağ;Kateqoriya/Məhsul;Tərəf;Məbləğ (₼);Ödəniş;Status;Qeyd»,
  first «MS-116;Məsrəf;26.10.2026;Quba Bağı;Əmək;Bəxtiyar Vahabzadə;600;veriləcək;aktiv;2026-09 aylıq maaşı · …»;
  `agri-maya-deyeri-…csv` 6 rows, head «Kvartal;Sort;Yığım;Hədəfli xərc;Ortaq pay;Cəmi;Maya», «Alma bağı · 1-ci
  kvartal;Golden;5 kq;0 ₼;846 ₼;431 ₼ · −415 ₼ növbəti sezona;86,1494 ₼/kq»; `agri-maya-izahat-…csv` 134 rows, head
  «Tarix;Sənəd;Kvartal;Sort;Tip;Təsvir;Tərəf;Verən/Ödəyən;Pay (₼);Qeydin cəmi», «15.11.2026;TAM-2026-11;…;tara
  amortizasiyası 6,1%;…;—;;0,2;3,25 ₼»; `agri-audit-…csv` 1882 rows «Kim;Modul;Əməliyyat;Dəyişiklik;Nə vaxt».
- X-4 «Bütün bağlar»: fin hint «… — bütün bağlar · 284 sətir», file 284 rows (Bağ column filled per row); maya 10 rows
  and mayaiz 200 rows with no Bağ column (kvartal names repeat across orchards, e.g. «Alma bağı · 1-ci kvartal · Fuji ·
  5 600 kq»).
- X-5 Roles: Mühasib all ten types, file + toast; QA-S Baxış all ten, file downloads, then the audit write is refused:
  toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (no «CSV yükləndi»); Operator (no Maliyyə) gets
  `ziyan, fw, anbar, cilame, kvartal, tabel` from Sahə işləri.

App today (`out/fc-app-today-1280.txt`): initial `fin` on Gəlir / Məsrəf, `maya` on Maya (`FinanceView.tsx:271-276`);
`fin`, `maya`, `mayaiz` show «… gözlənilir (AN-115).», `audit` «… (AN-174).», «İxrac et» disabled
(`ExportDrawer.tsx:59`, `:97`, `:122-126`); the mock answers 501 for them (`src/mocks/handlers/exports.ts:113-115`).

## Elements

| id   | element                                                                                                                                                                                                                                                                                                                                                                            | prototype          | status      | ref                                                                | plan / app today                                                                                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-1  | Header «İxrac» on every finance tab, initial type `ziyan` / `maya` / `fin`                                                                                                                                                                                                                                                                                                         | P:17127-17129, X-1 | built       | src/features/finance/components/FinanceView.tsx:229-241            | reuse                                                                                                                                                                  |
| E-2  | Drawer, type select, hint box, CSV note, «Ləğv et» / «İxrac et», Escape keeps it                                                                                                                                                                                                                                                                                                   | P:5732-5737, X-1   | built       | src/features/exports/components/ExportDrawer.tsx:81-150            | reuse                                                                                                                                                                  |
| E-3  | Type list for the role: money types only with money; only types of modules the role reads (Q131 b)                                                                                                                                                                                                                                                                                 | P:14231-14232, X-5 | built       | src/features/exports/components/ExportDrawer.tsx:52-54             | reuse                                                                                                                                                                  |
| E-4  | `fin` hint «Maliyyə qeydləri (…) — {farm} (yuxarıda seçilmiş bağ) · {n} sətir. …» / «bütün bağlar»                                                                                                                                                                                                                                                                                 | P:14279, X-2, X-4  | api-need    | AN-115                                                             | add `fin` to `BUILT_EXPORTS` (`exportsApi.ts:27`); mock preview                                                                                                        |
| E-5  | `fin` file `agri-maliyye-{today}.csv`: every finance record incl. void (Gəlir, Məsrəf, Sərmayə, Kassa, Anbar transferi), every purchase «Anbar alışı · {type}», every payment incl. void «Ödəniş — alınan / verilən»; newest first                                                                                                                                                 | P:14269-14277, X-3 | api-need    | AN-115                                                             | mock builds the rows from its own records                                                                                                                              |
| E-6  | `fin` columns «Sənəd;Növ;Tarix;Bağ;Kateqoriya/Məhsul;Tərəf;Məbləğ (₼);Ödəniş;Status;Qeyd»; amount with a decimal comma, no grouping; Ödəniş = «köhnə qeyd» / «ödənildi» / «qismən (qalıq X)» / «veriləcək» (FIFO), sales `pay`, kassa / transfer «—»; Status «aktiv» / «ləğv»; purchase Qeyd «{qty unit} × {price} ₼»; payment Kateqoriya «qeyd {doc}» / «ümumi (köhnədən yeniyə)» | P:14268-14277, X-3 | api-need    | AN-115                                                             | mock; the FIFO state is the backend's (AN-93)                                                                                                                          |
| E-7  | `maya` hint and file `agri-maya-deyeri-{today}.csv`, head «Kvartal;Sort;Yığım;Hədəfli xərc;Ortaq pay;Cəmi;Maya», one row per kvartal · sort with the screen strings                                                                                                                                                                                                                | P:14250, X-2, X-3  | api-need    | AN-115                                                             | mock from the Maya table the app shows (`/finance/maya`)                                                                                                               |
| E-8  | `mayaiz` hint and file `agri-maya-izahat-{today}.csv`, head «Tarix;Sənəd;Kvartal;Sort;Tip;Təsvir;Tərəf;Verən/Ödəyən;Pay (₼);Qeydin cəmi», every explain line (not the screen filter), amounts with a decimal comma                                                                                                                                                                 | P:14251, X-3       | api-need    | AN-115                                                             | mock from `/finance/maya/explain` rows                                                                                                                                 |
| E-9  | File: BOM, `;`, CRLF, every value quoted; download, toast «CSV yükləndi — Excel-də açılır», drawer closes                                                                                                                                                                                                                                                                          | P:14280-14284, X-3 | built       | src/mocks/handlers/exports.ts:92-93                                | reuse `csvText`, `formulaSafe` (`:95`)                                                                                                                                 |
| E-10 | Audit line «Hesabat · ixrac · — → {file} ({n} sətir)»                                                                                                                                                                                                                                                                                                                              | P:14282-14284      | api-need    | AN-115                                                             | backend writes it (`3.08-finance.md:68`); mock: none (no audit screen)                                                                                                 |
| E-11 | Baxış: file downloads, audit write refused with the refusal toast (prototype)                                                                                                                                                                                                                                                                                                      | X-5                | api-need    | AN-115                                                             | backend roles S, Mü, Me, B read and export (`3.08-finance.md:68`); the backend writes its own audit, so Baxış gets the file and «CSV yükləndi» (Q375 mənbə cavablayır) |
| E-12 | `audit` type «Audit jurnalı»: whole audit list, head «Kim;Modul;Əməliyyat;Dəyişiklik;Nə vaxt», file `agri-audit-{today}.csv`                                                                                                                                                                                                                                                       | P:14252, X-3       | coming-soon | AN-174                                                             | stays «… gözlənilir (AN-174)»: the Audit module and `/v1/audit/export` do not exist (`3.15-audit.md:53`)                                                               |
| E-13 | «Bütün bağlar»: `fin` every orchard (Bağ column); `maya` / `mayaiz` merged with no Bağ column                                                                                                                                                                                                                                                                                      | X-4                | api-need    | AN-115                                                             | `fin` as the prototype; `maya` / `mayaiz` Q374                                                                                                                         |
| E-14 | Failed preview / file                                                                                                                                                                                                                                                                                                                                                              | -                  | built       | src/features/exports/components/ExportDrawer.tsx:101-102, :139-145 | count: «— sətir» and the file still goes (Q606 a, BW8j9 D-j1; gate BG6 G-11); file: «Fayl hazırlanmadı — yenidən cəhd edin.» toast, drawer stays                       |
| E-15 | Double click on «İxrac et»                                                                                                                                                                                                                                                                                                                                                         | -                  | built       | src/features/exports/components/ExportDrawer.tsx:69                | reuse `useInFlight`                                                                                                                                                    |
| E-16 | Type change re-counts (staleTime 0)                                                                                                                                                                                                                                                                                                                                                | P:14279            | built       | src/features/exports/components/ExportDrawer.tsx:61-68             | reuse                                                                                                                                                                  |

## Behaviour table (tests red first)

| row  | input / action                                             | prototype result                                                                                                     | P:line             |
| ---- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------ |
| B-1  | «İxrac» on Gəlir / Kassa / Lotlar                          | `fin` preselected, hint with the farm and count                                                                      | P:17129, X-1       |
| B-2  | «İxrac» on Maya                                            | `maya` preselected                                                                                                   | P:17129, X-1       |
| B-3  | switch to `mayaiz`                                         | hint 134 sətir                                                                                                       | P:14279, X-2       |
| B-4  | «İxrac et» `fin`                                           | file 168 rows, toast, drawer closed                                                                                  | P:14280-14284, X-3 |
| B-5  | «İxrac et» `maya` / `mayaiz`                               | files 6 / 134 rows                                                                                                   | X-3                |
| B-6  | `audit`                                                    | app: need text AN-174, button disabled                                                                               | E-12               |
| B-7  | «Bütün bağlar» `fin`                                       | «bütün bağlar · 284 sətir», Bağ per row                                                                              | X-4                |
| B-8  | «Bütün bağlar» `maya` / `mayaiz`                           | merged rows, no Bağ                                                                                                  | X-4 (Q374)         |
| B-9  | Mühasib                                                    | all types, file                                                                                                      | X-5                |
| B-10 | Baxış                                                      | prototype: file + refusal toast; app: file + «CSV yükləndi»                                                          | X-5, E-11          |
| B-11 | Operator / Aqronom                                         | no money types (no Maliyyə)                                                                                          | P:14231, X-5       |
| B-12 | a farm with no finance rows (Test Bağı, `yeni@`)           | «· 0 sətir»; file with the head only                                                                                 | P:14279 (n-a live) |
| B-13 | failed count / file                                        | count: «— sətir», the file still goes (Q606 a, BW8j9 D-j1); file: error toast, drawer stays                          | E-14, Q606 a       |
| B-14 | double click «İxrac et»                                    | app: one file                                                                                                        | E-15               |
| B-15 | Escape / outside click                                     | Escape: drawer stays (both sides); outside click: the app closes it (app rule OQ-18 / OQ-24; the prototype keeps it) | X-1, OQ-18, OQ-24  |
| B-16 | a value starting with «=», «+», «-», «@» (a party or note) | app: leading «'» (AN-195, Q169 a)                                                                                    | `exports.ts:95`    |

## Mock seed needs

A farm with no finance rows (Test Bağı) for the «0 sətir» state; void records and void payments in the default farm
(present: MS-002 voidable, GS-002 void in the owner data — check the mock seed for a void row).

## Open questions (in `docs/questions/finance-fc.md`)

- Q374 `maya` / `mayaiz` under «Bütün bağlar».
- Q375 Baxış export (mənbə cavablayır).

## Not verified live

Outside click on the drawer; a farm with no finance rows (every owner farm has rows); the money column drop for a role
without money (no such finance reader exists); the exact FIFO «qismən (qalıq X)» cells (read from P:14266 only).

## Build (2026-11-19, commits 6dba261, 26cb335)

Final status per element row: built 7 (E-1, E-2, E-3, E-9, E-14, E-15, E-16, reused), api-need AN-115 8 (E-4 .. E-8,
E-10, E-11, E-13: the mock carries them), coming-soon AN-174 1 (E-12), deferred 0, n-a 0. Code: `BUILT_EXPORTS` gets
`fin`, `maya`, `mayaiz` (`src/features/exports/api/exportsApi.ts`); the mock builds the rows from the rows the screens
read: `financeCsvRows`, `mayaCsvRows`, `mayaExplainCsvRows` (`src/mocks/handlers/finance.ts`), wired in
`src/mocks/handlers/exports.ts` (file names `maliyye`, `maya-deyeri`, `maya-izahat`, every cell `formulaSafe`). No
frontend formula: the drawer is unchanged.

| id   | final           | note                                                                                                                                                                                             |
| ---- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E-1  | built           | initial `fin` on Gəlir, Məsrəf, Kassa, Sərmayə, Göndərmələr, Saxlama lotları; `maya` on Maya (live)                                                                                              |
| E-2  | built           | 560 wide at 1280, full width at 390, Escape keeps it                                                                                                                                             |
| E-3  | built           | Mühasib 7 types, Baxış 10, Operator 4 (Q131 b, as before)                                                                                                                                        |
| E-4  | api-need AN-115 | hint «… — Quba Bağı (yuxarıda seçilmiş bağ) · 45 sətir.» / «— bütün bağlar · 52 sətir.»                                                                                                          |
| E-5  | api-need AN-115 | events, purchases, field-work wage and driver rows, kassa ops incl. void, payment receipts incl. void, valued materials transfers «Anbar transferi» (26cb335); newest first, stable within a day |
| E-6  | api-need AN-115 | columns as P:14277; amount `mny` with a comma; «Ödəniş» from the FIFO state, a void row its booked state; kassa / transfer / payment «—»; kassa op and sale payment in the screen words (Q384)   |
| E-7  | api-need AN-115 | one row per kvartal × sort, cells equal the Maya table cells (test compares them); kvartal name is the app's term text («Alma bağı · Kvartal 1»)                                                 |
| E-8  | api-need AN-115 | every split line (26 on Quba), tip with its percent unless targeted or whole, «verən: … · ödəyən: …», share with a comma, record total `formatMoney`                                             |
| E-9  | built           | BOM, `;`, CRLF, quoted; toast, drawer closes                                                                                                                                                     |
| E-10 | api-need AN-115 | the audit line is the backend's (no audit store in the mock)                                                                                                                                     |
| E-11 | api-need AN-115 | Baxış: file + «CSV yükləndi» (Q375 a)                                                                                                                                                            |
| E-12 | coming-soon     | «… gözlənilir (AN-174).», «İxrac et» disabled                                                                                                                                                    |
| E-13 | api-need AN-115 | «Bütün bağlar» `fin` with each row's Bağ; `maya` / `mayaiz` start with «Bağ» (Q374 a)                                                                                                            |
| E-14 | built           | file 500 → «Fayl hazırlanmadı — yenidən cəhd edin.», drawer stays (test)                                                                                                                         |
| E-15 | built           | slow double click → one request (test)                                                                                                                                                           |
| E-16 | built           | type change re-counts (live hints per type)                                                                                                                                                      |

Tests (seen red first): `src/test/financeExportsFc3.test.tsx` 13 tests (B-1 .. B-16 and the transfer row); red: 11 of 12
failed on the missing hint (`Unable to find … · \d+ sətir\.`), the transfer test on `.toMatch() … got undefined`.
`src/test/financeZiyanExport.test.tsx` I-9 now checks the not-built text on `audit` (AN-174).

Live (`node scripts/parity/s3-fc/fc3-app.mjs {1280|390} files`, `1280 allfarms`, `1280 roles`;
`scripts/parity/s3-fc/out/fc3-app-*.txt`): Quba `fin` 45 rows, `maya` 3, `mayaiz` 26; «Bütün bağlar» `fin` 52, `maya`
3 and `mayaiz` 26 with «Bağ» (Şamaxı Bağı has no maya rows in the mock); Mühasib and Baxış file + toast; yeni@ «Test
Bağı · 0 sətir», head only; 390 drawer 390 wide, no sideways scroll. Counts differ from the prototype's 168 / 6 / 134
because the data differ (mock seed against the owner's data), not the rule.

Left: kassa op and sale payment words instead of the prototype codes (Q384); the audit line (backend). Not verified
live: outside click; the money column drop for a role without money (no such finance reader).
