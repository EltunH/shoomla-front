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
Gate: docs/inventory/gates/finance-fc.md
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

| id   | element                                                                                                                                                                                                                                                                                                                                                                            | prototype          | status      | ref                                                     | plan / app today                                                                                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-1  | Header «İxrac» on every finance tab, initial type `ziyan` / `maya` / `fin`                                                                                                                                                                                                                                                                                                         | P:17127-17129, X-1 | built       | src/features/finance/components/FinanceView.tsx:229-241 | reuse                                                                                                                                                                  |
| E-2  | Drawer, type select, hint box, CSV note, «Ləğv et» / «İxrac et», Escape keeps it                                                                                                                                                                                                                                                                                                   | P:5732-5737, X-1   | built       | src/features/exports/components/ExportDrawer.tsx:81-150 | reuse                                                                                                                                                                  |
| E-3  | Type list for the role: money types only with money; only types of modules the role reads (Q131 b)                                                                                                                                                                                                                                                                                 | P:14231-14232, X-5 | built       | src/features/exports/components/ExportDrawer.tsx:52-54  | reuse                                                                                                                                                                  |
| E-4  | `fin` hint «Maliyyə qeydləri (…) — {farm} (yuxarıda seçilmiş bağ) · {n} sətir. …» / «bütün bağlar»                                                                                                                                                                                                                                                                                 | P:14279, X-2, X-4  | api-need    | AN-115                                                  | add `fin` to `BUILT_EXPORTS` (`exportsApi.ts:27`); mock preview                                                                                                        |
| E-5  | `fin` file `agri-maliyye-{today}.csv`: every finance record incl. void (Gəlir, Məsrəf, Sərmayə, Kassa, Anbar transferi), every purchase «Anbar alışı · {type}», every payment incl. void «Ödəniş — alınan / verilən»; newest first                                                                                                                                                 | P:14269-14277, X-3 | api-need    | AN-115                                                  | mock builds the rows from its own records                                                                                                                              |
| E-6  | `fin` columns «Sənəd;Növ;Tarix;Bağ;Kateqoriya/Məhsul;Tərəf;Məbləğ (₼);Ödəniş;Status;Qeyd»; amount with a decimal comma, no grouping; Ödəniş = «köhnə qeyd» / «ödənildi» / «qismən (qalıq X)» / «veriləcək» (FIFO), sales `pay`, kassa / transfer «—»; Status «aktiv» / «ləğv»; purchase Qeyd «{qty unit} × {price} ₼»; payment Kateqoriya «qeyd {doc}» / «ümumi (köhnədən yeniyə)» | P:14268-14277, X-3 | api-need    | AN-115                                                  | mock; the FIFO state is the backend's (AN-93)                                                                                                                          |
| E-7  | `maya` hint and file `agri-maya-deyeri-{today}.csv`, head «Kvartal;Sort;Yığım;Hədəfli xərc;Ortaq pay;Cəmi;Maya», one row per kvartal · sort with the screen strings                                                                                                                                                                                                                | P:14250, X-2, X-3  | api-need    | AN-115                                                  | mock from the Maya table the app shows (`/finance/maya`)                                                                                                               |
| E-8  | `mayaiz` hint and file `agri-maya-izahat-{today}.csv`, head «Tarix;Sənəd;Kvartal;Sort;Tip;Təsvir;Tərəf;Verən/Ödəyən;Pay (₼);Qeydin cəmi», every explain line (not the screen filter), amounts with a decimal comma                                                                                                                                                                 | P:14251, X-3       | api-need    | AN-115                                                  | mock from `/finance/maya/explain` rows                                                                                                                                 |
| E-9  | File: BOM, `;`, CRLF, every value quoted; download, toast «CSV yükləndi — Excel-də açılır», drawer closes                                                                                                                                                                                                                                                                          | P:14280-14284, X-3 | built       | src/mocks/handlers/exports.ts:92-93                     | reuse `csvText`, `formulaSafe` (`:95`)                                                                                                                                 |
| E-10 | Audit line «Hesabat · ixrac · — → {file} ({n} sətir)»                                                                                                                                                                                                                                                                                                                              | P:14282-14284      | api-need    | AN-115                                                  | backend writes it (`3.08-finance.md:68`); mock: none (no audit screen)                                                                                                 |
| E-11 | Baxış: file downloads, audit write refused with the refusal toast (prototype)                                                                                                                                                                                                                                                                                                      | X-5                | api-need    | AN-115                                                  | backend roles S, Mü, Me, B read and export (`3.08-finance.md:68`); the backend writes its own audit, so Baxış gets the file and «CSV yükləndi» (Q375 mənbə cavablayır) |
| E-12 | `audit` type «Audit jurnalı»: whole audit list, head «Kim;Modul;Əməliyyat;Dəyişiklik;Nə vaxt», file `agri-audit-{today}.csv`                                                                                                                                                                                                                                                       | P:14252, X-3       | coming-soon | AN-174                                                  | stays «… gözlənilir (AN-174)»: the Audit module and `/v1/audit/export` do not exist (`3.15-audit.md:53`)                                                               |
| E-13 | «Bütün bağlar»: `fin` every orchard (Bağ column); `maya` / `mayaiz` merged with no Bağ column                                                                                                                                                                                                                                                                                      | X-4                | api-need    | AN-115                                                  | `fin` as the prototype; `maya` / `mayaiz` Q374                                                                                                                         |
| E-14 | Failed preview / file                                                                                                                                                                                                                                                                                                                                                              | -                  | built       | src/features/exports/components/ExportDrawer.tsx:71-79  | reuse (ErrorState, «Fayl hazırlanmadı — yenidən cəhd edin.»)                                                                                                           |
| E-15 | Double click on «İxrac et»                                                                                                                                                                                                                                                                                                                                                         | -                  | built       | src/features/exports/components/ExportDrawer.tsx:69     | reuse `useInFlight`                                                                                                                                                    |
| E-16 | Type change re-counts (staleTime 0)                                                                                                                                                                                                                                                                                                                                                | P:14279            | built       | src/features/exports/components/ExportDrawer.tsx:61-68  | reuse                                                                                                                                                                  |

## Behaviour table (tests red first)

| row  | input / action                                             | prototype result                                            | P:line             |
| ---- | ---------------------------------------------------------- | ----------------------------------------------------------- | ------------------ |
| B-1  | «İxrac» on Gəlir / Kassa / Lotlar                          | `fin` preselected, hint with the farm and count             | P:17129, X-1       |
| B-2  | «İxrac» on Maya                                            | `maya` preselected                                          | P:17129, X-1       |
| B-3  | switch to `mayaiz`                                         | hint 134 sətir                                              | P:14279, X-2       |
| B-4  | «İxrac et» `fin`                                           | file 168 rows, toast, drawer closed                         | P:14280-14284, X-3 |
| B-5  | «İxrac et» `maya` / `mayaiz`                               | files 6 / 134 rows                                          | X-3                |
| B-6  | `audit`                                                    | app: need text AN-174, button disabled                      | E-12               |
| B-7  | «Bütün bağlar» `fin`                                       | «bütün bağlar · 284 sətir», Bağ per row                     | X-4                |
| B-8  | «Bütün bağlar» `maya` / `mayaiz`                           | merged rows, no Bağ                                         | X-4 (Q374)         |
| B-9  | Mühasib                                                    | all types, file                                             | X-5                |
| B-10 | Baxış                                                      | prototype: file + refusal toast; app: file + «CSV yükləndi» | X-5, E-11          |
| B-11 | Operator / Aqronom                                         | no money types (no Maliyyə)                                 | P:14231, X-5       |
| B-12 | a farm with no finance rows (Test Bağı, `yeni@`)           | «· 0 sətir»; file with the head only                        | P:14279 (n-a live) |
| B-13 | failed count / file                                        | app: ErrorState / error toast, drawer stays                 | E-14               |
| B-14 | double click «İxrac et»                                    | app: one file                                               | E-15               |
| B-15 | Escape / outside click                                     | drawer stays (Escape measured; outside click: check)        | X-1                |
| B-16 | a value starting with «=», «+», «-», «@» (a party or note) | app: leading «'» (AN-195, Q169 a)                           | `exports.ts:95`    |

## Mock seed needs

A farm with no finance rows (Test Bağı) for the «0 sətir» state; void records and void payments in the default farm
(present: MS-002 voidable, GS-002 void in the owner data — check the mock seed for a void row).

## Open questions (in `docs/questions/finance-fc.md`)

- Q374 `maya` / `mayaiz` under «Bütün bağlar».
- Q375 Baxış export (mənbə cavablayır).

## Not verified live

Outside click on the drawer; a farm with no finance rows (every owner farm has rows); the money column drop for a role
without money (no such finance reader exists); the exact FIFO «qismən (qalıq X)» cells (read from P:14266 only).
