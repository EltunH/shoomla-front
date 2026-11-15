# Inventory: field work - header «İxrac» on «Jurnal», export type `fw` «Sahə işləri jurnalı» (S3 B20a, audit FW-14 export part)

Status: draft
Scope: group B19 + B20 (`task_plan.md:622-626`), slice B20a: the export half of audit FW-14
(`docs/AUDIT_2026-11-03.md:241`), status pass `docs/inventory/drafts/A4-group-b-open-2026-11-15.md:82`. The «Sahə
işləri» header «İxrac» on the «Jurnal» tab and the `fw` file. The shared export drawer is built (S3 B3 `ziyan`, S3
B10a `anbar`: `docs/inventory/finance-ziyan-export.md`, `docs/inventory/materials-export.md`); its rows are listed
here only where `fw` adds something. Out of scope: the header «İmport» (`fwj`, kept for the later import group with
AR-16 and M-04, `task_plan.md:625-626`, `A4-group-b-open-2026-11-15.md:126-130`), the `tabel` type (B20b), the
`kvartal` type (B20c).
Prototype: P:274-276 (header button), P:17127-17129 (`exHdrOn`, `exHdrTitle`, `exHdrGo`: `fw` on «Jurnal»),
P:5732-5737 (drawer body), P:14231-14232 (money flag, types), P:14235 (cell quoting), P:14236 (money column drop),
P:14249 (`fw` rows), P:11005 (`fwAllScoped`), P:14278-14285 (names, hint, file, audit, toast, close). The map gives
the `fw` rows as P:14236 (`Field Work Journal Logic.md:174`); in this export they are P:14249. Map: `wiki/prototype/Field Work Journal Logic.md` §3 row «İxrac» (`:71`), §7
(`:163-182`).
Gate: docs/inventory/gates/fieldwork-b19-b20.md (one group gate for B19a, B19b, B20a, B20b, B20c; repo `CLAUDE.md`
«Group run order»)
API: AN-144 (open: `GET /v1/exports?type=fw`, inferred), AN-164 (open, the field-work exports), AN-115 (the export
paths, built for `ziyan`). Owner OQ-1 a (build against the mock, `docs/OWNER_QUESTIONS_2026-11-03.md:11`).

Built in S3 B20a (2026-11-15). Every row has its final status (built / coming-soon / api-need); the file stays in
`drafts/` until the group gate.

## Live runs (2026-11-15)

Scripts `scripts/parity/s3-b19/export-proto.mjs` (prototype) and `export-app.mjs` (app); outputs in
`scripts/parity/s3-b19/out/`.

- Prototype `fw`: Sahib Quba Bağı 1280 (`export-proto-fw-1280-sahib-quba.txt`), Sahib «Bütün bağlar»
  (`…-fw-1280-sahib-all.txt`), Sahib Quba with the journal search «Budama» set (`…-fw-1280-sahib-quba-filter.txt`),
  Operator Rəşad (`…-fw-1280-operator.txt`), Aqronom (`…-fw-1280-aqronom.txt`), QA-S Baxış on QA-SEZON
  (`…-fw-1280-baxis.txt`), Sahib 390 (`…-fw-390-sahib.txt`). Mühasib: no «Sahə işləri» (`detail-proto-1280-muhasib.txt`).
- App before B20a: `export-app-1280-{sahib,operator,aqronom,baxis,muhasib}.txt`, `export-app-390-sahib.txt`.
- App after B20a (`scripts/parity/s3-b19/export-app-fw.mjs`): `export-app-fw-1280-{sahib,sahib-all,sahib-filter,operator,aqronom,baxis,yeni}.txt`,
  `export-app-fw-390-{sahib,aqronom}.txt`; prototype Aqronom 390 `export-proto-fw-390-aqronom.txt`.

### Prototype, observed (live)

- Header (Sahib 1280): «İmport» 93×34 at 925,100, «İxrac» 83×34 at 1028,100 (title «Bu tabın hesabatını CSV kimi
  çıxar»), «Yeni iş qeydi» 129×34. Aqronom / Baxış: «İmport», «İxrac» only (no «Yeni iş qeydi»), «İxrac» at 1167,100.
  390: «İmport» 93×36 at 14,153, «İxrac» 83×36 at 117,153, «Yeni iş qeydi» 166×36 at 210,153.
- Drawer preset `fw`. Options: ten for Sahib and Baxış (QA-S Baxış has Maliyyə read), six for Operator and Aqronom
  (ziyan, fw, anbar, cilame, kvartal, tabel). Hint «Sahə işləri jurnalı — Quba Bağı (yuxarıda seçilmiş bağ) · 29
  sətir. «İxrac et» faylı yükləyir.»; «Bütün bağlar» «… — bütün bağlar · 56 sətir. …»; QA-SEZON 21.
- File `agri-sahe-isleri-2026-11-15.csv`, BOM, CRLF, every cell quoted, «;». Header «Sənəd;Tarix;Bağ;Kvartal;İş;Plan;
  Fakt;Status;Briqada». Rows: «Sİ-074;19.10.2026;Quba Bağı;Alma bağı · 1-ci kvartal;Budama;Test;15 cərgə · Ugurlu
  oldu;tamamlandı;Həmyəlidən gələnlər 4 nəfər», «Sİ-071;…;Ot biçini;Ot bicilecek;Ləğv: 12edqwd;ləğv;…», «Sİ-065;…;Məhsul
  yığımı;Test;5 kq (Cresthaven 5);tamamlandı;Daimi briqada 1 nəfər». Quba: tamamlandı 19, ləğv 8, yarımçıq 2; «Bütün
  bağlar»: 45 / 9 / 2 over QA-SEZON 21, Quba Bağı 29, QA-Bağ 6. Sİ-073 «İş» = «Suvarma» (no « · fertiqasiya» suffix the
  journal row shows). Order: the stored list order (first 19.10.2026, last 09.07.2026; «Bütün bağlar» first Sİ-095
  28.08.2026), not the journal's sort.
- With the journal search «Budama» (journal «1 / 29 qeyd»), the hint and the file still have 29 rows: the journal
  filters are not applied.
- «İxrac et» double click: one download, toast «CSV yükləndi — Excel-də açılır» (Sahib, Operator), drawer closed.
  Aqronom and Baxış: the file downloads, toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (the audit
  write is refused, P:7579-7585).
- Escape keeps the drawer; a click outside keeps it.

### App before B20a

- «Sahə işləri» header: «İmport» and «İxrac» disabled inside `ComingSoon` (83×34 at 1280, 83×36 at 390) for Sahib,
  Operator, Aqronom, Baxış (src/features/field-work/components/FieldWorkView.tsx:358-369). Mühasib: no route.
- The shared drawer (opened from Materiallar) lists `fw` «Sahə işləri jurnalı»; picking it shows «Bu hesabat tipi hələ
  qurulmayıb — backend ixracı gözlənilir (AN-144).» and «İxrac et» disabled (src/features/exports/api/exportsApi.ts:10,
  :19 `BUILT_EXPORTS`; src/mocks/handlers/exports.ts:89-91 answers 501).

### App after B20a (own live run, 2026-11-15)

- Header boxes equal to the prototype: 1280 Sahib / Operator «İxrac» 83×34 at 1028,100, Aqronom / Baxış 83×34 at 1167,100;
  390 Sahib 83×36 at 117,153, Aqronom 83×34 at 117,153 (prototype Aqronom 390: 83×34 at 117,153). Title «Bu tabın
  hesabatını CSV kimi çıxar». The app's disabled «İmport» has no own title (the ComingSoon wrapper carries «tezliklə»).
- Drawer at rest: 560×900 at 720,0 (1280), 390×900 at 0,0 (390); the prototype script measures the overlay (1280×900).
- File structure equal: name, BOM, CRLF, all cells quoted, nine columns on every row, the same header, DD.MM.YYYY,
  «{product} bağı · {n}-ci kvartal», «{category} {n} nəfər», status words, «Ləğv: …». The rows differ because the seed is
  not the owner data (26 mock lines on Quba with 11 pending, the owner data 29 with none pending).
- Harvest Fakt: the app writes the journal's text with the tons rule («4 t (Golden 3 t, Fuji 1 t)», OQ-15); the
  prototype stores the typed text («5 kq (Cresthaven 5)», a split without unit). Accepted with the journal FAKT (FW-02).

## Elements

| id   | element                                                                                                                                                                              | prototype                | status      | where / why                                                                                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İxrac» (outline, icon `file-output` 15, title «Bu tabın hesabatını CSV kimi çıxar») for every role with «Sahə işləri»                                                        | P:274-276, P:17127-17128 | built       | src/features/field-work/components/FieldWorkView.tsx:366-376 (title `fieldWork.exportTitle`); test src/test/fieldWorkExport.test.tsx:70; live 1280 83×34 at 1028,100 (Sahib, Operator) / 1167,100 (Aqronom, Baxış), as the prototype                          |
| I-2  | click on the «Jurnal» tab → the export drawer preset `fw`                                                                                                                            | P:17129                  | built       | src/features/field-work/components/FieldWorkView.tsx:420-430 (`initialType` `fw`); test src/test/fieldWorkExport.test.tsx:70                                                                                                                                  |
| I-3  | drawer: the types of the modules the role reads (Q131 b replaces the prototype's «ten / six»: Sahib, Baxış ten; Operator `fw anbar cilame tabel`; Aqronom `fw cilame kvartal tabel`) | P:14231-14232            | built       | src/features/exports/components/ExportDrawer.tsx:54 (shared, S3 B3, Q131 b); test src/test/fieldWorkExport.test.tsx:176                                                                                                                                       |
| I-4  | hint «Sahə işləri jurnalı — {farm} (yuxarıda seçilmiş bağ) / bütün bağlar · {n} sətir. «İxrac et» faylı yükləyir.»; n from the backend                                               | P:14279                  | built       | src/features/exports/components/ExportDrawer.tsx:141-145; n = mock preview src/mocks/handlers/exports.ts:100-106 (AN-144); test src/test/fieldWorkExport.test.tsx:70, :148                                                                                    |
| I-5  | query: the orchard only; the journal's date range, kvartal, status, group and search are not sent                                                                                    | P:11005, P:14249         | built       | src/features/field-work/components/FieldWorkView.tsx:425 `{farmId}` / `{}`; test src/test/fieldWorkExport.test.tsx:89; live `export-app-fw-1280-sahib-filter.txt` (journal 6 / 26, file 26)                                                                   |
| I-6  | file `agri-sahe-isleri-{today}.csv`, BOM, «;», CRLF, every cell quoted                                                                                                               | P:14278, P:14280-14281   | api-need    | AN-144; mock src/mocks/handlers/exports.ts:81 (`NAMES.fw`), :112-119; test src/test/fieldWorkExport.test.tsx:70                                                                                                                                               |
| I-7  | header «Sənəd;Tarix;Bağ;Kvartal;İş;Plan;Fakt;Status;Briqada»                                                                                                                         | P:14249                  | api-need    | AN-144; mock src/mocks/handlers/fieldWork.ts:791; test src/test/fieldWorkExport.test.tsx:70                                                                                                                                                                   |
| I-8  | one row per entry of the scope: every status and every date                                                                                                                          | P:11005, P:14249         | api-need    | AN-144; mock src/mocks/handlers/fieldWork.ts:767-768 (no filter); test src/test/fieldWorkExport.test.tsx:70, :105                                                                                                                                             |
| I-9  | Sənəd = doc no; Tarix DD.MM.YYYY; Bağ = orchard name; Kvartal = the journal's kvartal text in the orchard's own term; İş = the task name without the fertigation suffix              | P:14249                  | api-need    | AN-144; mock src/mocks/handlers/fieldWork.ts:777-781 (`parcelText` :740-755 with `terminologyL2`, Q132 b); test src/test/fieldWorkExport.test.tsx:105, :148                                                                                                   |
| I-10 | Plan = plan text; Fakt = the journal's fact text (harvest split, note, no-material, «Ləğv: …»), '' for a pending line                                                                | P:14249                  | api-need    | AN-144; mock src/mocks/handlers/fieldWork.ts:782-786: Plan, then the journal's own `factText` (src/features/field-work/fact.ts:15) with plain spaces, never a second formula; test src/test/fieldWorkExport.test.tsx:105                                      |
| I-11 | Status = the status word («gözləyir», «tamamlandı», «yarımçıq», «ləğv»); Briqada = the crew text                                                                                     | P:14249                  | api-need    | AN-144; mock src/mocks/handlers/fieldWork.ts:787-788 (`crewText` :756-765, as the journal's src/features/field-work/hooks/useFieldWorkLookups.ts:51); test src/test/fieldWorkExport.test.tsx:105                                                              |
| I-12 | row order: the stored list order, newest created first                                                                                                                               | P:10994, P:11005         | api-need    | AN-144; mock src/mocks/handlers/fieldWork.ts:769-773 (createdAt, then doc no, newest first); test src/test/fieldWorkExport.test.tsx:105                                                                                                                       |
| I-13 | no ₼ column: every role gets the same nine columns                                                                                                                                   | P:14236, P:14249         | api-need    | AN-144; mock src/mocks/handlers/fieldWork.ts:791 (no money column); test src/test/fieldWorkExport.test.tsx:176; live X9 «columns per row [9]»                                                                                                                 |
| I-14 | «Bütün bağlar»: every orchard in scope, Bağ per row; hint «bütün bağlar»                                                                                                             | P:8364, P:14279          | api-need    | AN-144; mock scope `farmsOf` src/mocks/handlers/exports.ts:85; hint src/features/exports/components/ExportDrawer.tsx:143; test src/test/fieldWorkExport.test.tsx:148; live `export-app-fw-1280-sahib-all.txt` (Quba 26 + Şamaxı 2, «Üzüm bağı · 1-ci parsel») |
| I-15 | success: toast «CSV yükləndi — Excel-də açılır», drawer closed                                                                                                                       | P:14284-14285            | built       | src/features/exports/components/ExportDrawer.tsx:76-77; test src/test/fieldWorkExport.test.tsx:70                                                                                                                                                             |
| I-16 | view roles (Aqronom, Baxış) get the file; the prototype toasts «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»                                                             | P:7579-7585, P:14284     | built       | src/features/exports/components/ExportDrawer.tsx:76: app decision of `finance-ziyan-export` I-13 / `materials-export` I-14 (an export is a read); test src/test/fieldWorkExport.test.tsx:176                                                                  |
| I-17 | audit «Hesabat · ixrac · — → {file} ({n} sətir)»                                                                                                                                     | P:14284                  | api-need    | AN-144 (the backend writes it)                                                                                                                                                                                                                                |
| I-18 | Escape keeps the drawer; outside click (prototype keeps it, app closes it: OQ-18); «İxrac et» once on a double click; a failed file → toast                                          | P:5732, P:14281-14285    | built       | src/features/exports/components/ExportDrawer.tsx:89, :86, :97, :79; test src/test/fieldWorkExport.test.tsx:199; live X2 / X5 / X10                                                                                                                            |
| I-19 | readers: the roles that read «Sahə işləri» (Q131 b): Sahib, Menecer, Operator, Aqronom, Baxış; the Mühasib (no «Sahə işləri») gets no `fw` from another module's drawer              | P:14232, P:17127         | built       | mock readers src/mocks/handlers/exports.ts:22-26 (`canSee(role, 'fieldWork')`, Q131 b); tests src/test/fieldWorkExport.test.tsx:176, src/test/materialsExport.test.tsx:208 (Mühasib 403)                                                                      |
| I-20 | 390: «İxrac» 83×36 between «İmport» and «Yeni iş qeydi» on one row; without «Yeni iş qeydi» (Aqronom) it keeps its width                                                             | P:274-276                | built       | src/features/field-work/components/FieldWorkView.tsx:370 (`max-md:grow-0! max-md:basis-auto!`); live 390 Sahib 83×36 at 117,153, Aqronom 83×34 at 117,153 = prototype (`export-proto-fw-390-sahib.txt`, `export-proto-fw-390-aqronom.txt`)                    |
| I-21 | header «İmport» (`fwj`)                                                                                                                                                              | P:274, P:17126           | coming-soon | src/features/field-work/components/FieldWorkView.tsx:360-365, Q17: the import group (`task_plan.md:625-626`)                                                                                                                                                  |

## Behaviour table

| id   | input / action                                        | prototype result (live unless «code»)                                 | P:line           | app result                                                                                                                                                 | status                                                                                               |
| ---- | ----------------------------------------------------- | --------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| B-1  | Sahib, Quba Bağı, «Jurnal», click «İxrac»             | drawer `fw`, hint «… Quba Bağı (yuxarıda seçilmiş bağ) · 29 sətir. …» | P:17129, P:14279 | drawer `fw`, hint «… · 26 sətir.» (26 = the mock's Quba lines)                                                                                             | built, test src/test/fieldWorkExport.test.tsx:70, live `export-app-fw-1280-sahib.txt` X1             |
| B-2  | «İxrac et»                                            | `agri-sahe-isleri-{today}.csv`, 29 rows, toast, drawer closed         | P:14280-14285    | `agri-sahe-isleri-2026-11-15.csv`, BOM, CRLF, 26 rows, toast, drawer closed                                                                                | built, test src/test/fieldWorkExport.test.tsx:70, live X4-X6                                         |
| B-3  | journal filters set (search «Budama», 1 / 29)         | hint and file still 29                                                | P:11005          | journal «6 / 26 qeyd», hint and file 26; requests carry only `type`, `farmId`                                                                              | built, test src/test/fieldWorkExport.test.tsx:89, live `export-app-fw-1280-sahib-filter.txt`         |
| B-4  | «Bütün bağlar»                                        | 56 rows, three orchards, hint «bütün bağlar»                          | P:8364           | sahib@ «Bütün bağlar»: 28 rows (Quba 26, Şamaxı 2), hint «bütün bağlar», Şamaxı kvartals in its term «parsel»                                              | built, test src/test/fieldWorkExport.test.tsx:148, live `export-app-fw-1280-sahib-all.txt`           |
| B-5  | an orchard with no entries                            | code: «0 sətir», header-only file                                     | P:14279-14281    | yeni@ «Test Bağı»: «0 sətir», the header line only                                                                                                         | built, test src/test/fieldWorkExport.test.tsx:168, live `export-app-fw-1280-yeni.txt`                |
| B-6  | a pending line                                        | code: Plan text, Fakt '', «gözləyir»                                  | P:14249          | Sİ-011 «10 cərgə» / '' / «gözləyir»                                                                                                                        | built, test src/test/fieldWorkExport.test.tsx:105                                                    |
| B-7  | a cancelled line; a harvest split; a fertigation line | «Ləğv: 12edqwd»; «5 kq (Cresthaven 5)»; İş «Suvarma»                  | P:14249          | «Ləğv: Yağış yağdı, iş təxirə salındı»; «4 t (Golden 3 t, Fuji 1 t)» (the journal's FAKT, tons rule OQ-15); Sİ-017 with the fertigation fact: İş «Suvarma» | built, test src/test/fieldWorkExport.test.tsx:105                                                    |
| B-8  | a value with «;» or a double quote                    | code: quoted, «"» doubled                                             | P:14235          | `"A ""blok""; şərq"`                                                                                                                                       | built, test src/test/fieldWorkExport.test.tsx:139                                                    |
| B-9  | Operator                                              | six types, nine columns, toast «CSV yükləndi …»                       | P:14232          | `fw anbar cilame tabel` (Q131 b), nine columns, toast                                                                                                      | built, test src/test/fieldWorkExport.test.tsx:176, live `export-app-fw-1280-operator.txt`            |
| B-10 | Aqronom                                               | six types, file downloads, toast «Rolunuz bu modulda YALNIZ BAXIR …»  | P:14232, P:7579  | `fw cilame kvartal tabel` (Q131 b), the file, toast «CSV yükləndi …» (I-16)                                                                                | built, test src/test/fieldWorkExport.test.tsx:176, live `export-app-fw-1280-aqronom.txt`             |
| B-11 | Baxış                                                 | ten types, file, «YALNIZ BAXIR» toast                                 | P:14232          | ten types, file, «CSV yükləndi …»                                                                                                                          | built, test src/test/fieldWorkExport.test.tsx:176, live `export-app-fw-1280-baxis.txt`               |
| B-12 | Mühasib                                               | no «Sahə işləri»; from the Maliyyə drawer `fw` is offered             | P:14232          | no route; `fw` not offered, the mock answers 403 (Q131 b)                                                                                                  | built, src/test/materialsExport.test.tsx:208                                                         |
| B-13 | Escape                                                | drawer stays                                                          | P:5732           | stays                                                                                                                                                      | built, live X2                                                                                       |
| B-14 | click outside                                         | drawer stays                                                          | P:5732           | closes at 1280 (OQ-18); at 390 the drawer is full width                                                                                                    | built, live X10                                                                                      |
| B-15 | double click «İxrac et»                               | one download                                                          | P:14285          | one file request, one download                                                                                                                             | built, test src/test/fieldWorkExport.test.tsx:199, live X5                                           |
| B-16 | preview read fails; file read fails                   | n-a (local)                                                           | -                | ErrorState with retry; toast «Fayl hazırlanmadı — yenidən cəhd edin.», drawer stays                                                                        | built (shared, src/features/exports/components/ExportDrawer.tsx:79, :128-130; materials-export gate) |
| B-17 | 390                                                   | «İxrac» 83×36 at 117,153; drawer full width                           | P:274-276        | 83×36 at 117,153; drawer 0,0 390×900                                                                                                                       | built, live `export-app-fw-390-sahib.txt`                                                            |
| B-18 | switch to «Davamiyyət tabeli», click «İxrac»          | preset `tabel` (B20b)                                                 | P:17129          | preset `tabel` (its file B20b, AN-164 note until then)                                                                                                     | built, test src/test/fieldWorkExport.test.tsx:209, live X11                                          |

## Seed needs (MSW)

- S-1: `rowsOf` in src/mocks/handlers/exports.ts serves `fw` from `db.workEntries` of the scoped farms (every status and
  date), with the fact text of the journal (reuse of the journal row text; the mock may call the same text builder the
  journal uses for its rows) and `NAMES.fw = 'sahe-isleri'`.
- S-2: `fw` added to `BUILT_EXPORTS` (src/features/exports/api/exportsApi.ts:19); AGRONOMIST added to the non-money
  readers (src/mocks/handlers/exports.ts:21) for the Aqronom's view of «Sahə işləri» (owner FW-19).
- Reachable states: «Bütün bağlar» (teskilat@), empty orchard (bos@ / yeni@), pending and cancelled lines (seed).

## API needs

- AN-144 (open, exists): `GET /v1/exports/preview?type=fw&farmId?` → `{rowCount}`; `GET /v1/exports?type=fw&farmId?` →
  `{fileName, content, rowCount}`; columns and rules I-6 .. I-13; audit line I-17. Inferred, as AN-115.

## Not verified

- B-5 (empty orchard) and B-6 (a pending line in the file): code only; the owner data has no pending entry and every
  orchard in the switcher with entries.
- The Mühasib picking `fw` from the Maliyyə drawer in the prototype (only the option list per role was read: money
  roles see ten types).
- The audit row written by the prototype export (not opened in Audit).

## Owner questions

- OQ-B20-1 answered by owner Q131 b (2026-11-15, `docs/questions/fieldwork-b19-b20.md`): a type only for the roles
  that read its module. Rows I-3, I-19, B-9 .. B-12 follow it. The text below is kept as asked.

- OQ-B20-1 Who gets the field-work and land files from the shared drawer. Context: the drawer lists every type for
  every role, money types excepted; so the Operator (no «Bağlar & Torpaq») can download the kvartal list with landowner
  names and contract areas from «Sahə işləri», and the Mühasib (no «Sahə işləri») can download `fw` / `tabel` from
  Maliyyə. Prototype fact: P:14231-14232 (only fin / maya / mayaiz / audit are dropped without money); live Operator
  options «ziyan, fw, anbar, cilame, kvartal, tabel» and hint «Kvartallar … Quba Bağı · 8 sətir»
  (`export-proto-fw-1280-operator.txt`). App precedent: gate B10a G-1 gave the Operator `ziyan` from Materiallar
  (`docs/inventory/materials-export.md` I-20). Choices: a) as the prototype and G-1: every role that opens the drawer
  gets every non-money type; b) a type only for roles that can read its own module (would also take `ziyan` from the
  Operator, re-opening G-1); c) a, but `kvartal` only for roles that read «Bağlar & Torpaq» (landowner data). Default:
  a (prototype and precedent); c is my pick if landowner names are treated as sensitive.
