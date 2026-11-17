# Inventory: registry - header «İxrac»: the party list as CSV (S3 IM2, audit AR-16 export part)

Status: complete (2026-11-17, group IM gate pass, docs/inventory/gates/registry-import-im.md round 2)
Scope: group IM (`task_plan.md:654-660`), slice IM2: the export half of audit AR-16 (`docs/AUDIT_2026-11-03.md:174`):
the header «İxrac» on Müştərilər, Təchizatçılar and Torpaq sahibləri, the direct CSV download (no export drawer), its
file name, bytes, columns, «Mənbə» / «Status» values, the toast, roles, «Bütün bağlar». Out of scope: the import
(IM1a, IM1b), the shared export drawer (built, `docs/inventory/materials-export.md`), the catalogue tabs' exports.
Prototype: P:274-276 (header button), P:17127-17129 (`exHdrOn`, `exHdrTitle`, `exHdrGo` → `_regExGo`), P:14235
(`_csvEsc`), P:14289-14297 (`_regExGo` customers / suppliers), P:14317-14321 (file, download, audit, toast),
P:7580-7585 (write gate on the audit). Map: `wiki/prototype/Registry Import Logic.md` §1, §4 (`:17-27`, `:126-143`).
Gate: docs/inventory/gates/registry-import-im.md (one group gate for IM)
API: AN-9 (open, `docs/API_NEEDS.md:22`), AN-199 (the party export file, S3 IM2), AN-195 (CSV formula cells, `:208`),
AN-115 (the export paths `GET /v1/exports`, built for the drawer types). Owner N2 a (`MORNING_QUESTIONS.md:82`).

Built in S3 IM2 (2026-11-17): every «to build» row is `built` with its `path:line`; the backend rows are `api-need`
AN-199 and mocked.

Client or backend: the file (rows, columns, Mənbə, Status, name, BOM, quoting) is the backend's (map `:168-170`); the
client asks for it, saves it with the Blob download the export drawer uses (src/features/exports/components/ExportDrawer.tsx:18-26)
and shows the toast.

## Live runs (2026-11-17)

Script `scripts/parity/s3-im/reg-export-proto.mjs` (owner data); outputs `scripts/parity/s3-im/out/reg-export-proto-{1280-sahib,1280-muhasib,1280-baxis,390-sahib}.txt`
and every downloaded file `reg-export-E{1..7}-{width}-{role}.csv`; base demo `reg-baza-proto-1280.txt`; after an import
`reg-import-proto-1280-sahib-save.txt` S5; app today `reg-app-header-*.txt`.

### Prototype, observed (live)

- Header «İxrac» 83×34 at 1029,98 (Sahib, Müştərilər), 1015,98 (Təchizatçılar), 994,98 (Torpaq sahibləri), 1167,98
  without the create button (Mühasib, Baxış, «Bütün bağlar»); 390 83×36 at 117,135 (83×34 in «Bütün bağlar»). White,
  #334155 13px / 600, border #e2e8f0, radius 9; title «Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə
  uyğundur».
- One click = one file, no drawer: `agri-reyestr-customers-2026-11-17.csv`, 853 bytes, BOM `efbbbf`, CRLF, no line
  break after the last row, every cell quoted. Header `"Ad";"Növ";"Telefon";"Ünvan";"VÖEN";"Qeyd";"Mənbə";"Status"`;
  six rows in creation order, e.g. `"Bakı Marketləri ASC";"Hüquqi";"+994 12 555 10 20";"";"";"";"əlavə · Quba
Bağı";"aktiv"`; «Fermer dostu» with its whole 200+ char note. Toast «CSV yükləndi — import formatı ilə uyğundur».
- Təchizatçılar: `agri-reyestr-suppliers-2026-11-17.csv`, 637 bytes, «Növ» = the category («Dərman/gübrə», «Gübrə», …).
  Torpaq sahibləri: the same suppliers file (637 bytes); the landowner is in no file.
- After «Bakı Marketləri ASC» is switched off: its Status «deaktiv» (E4). After an import: the new rows «əlavə · Quba
  Bağı» and the filled address / VÖEN (save S5).
- Double click: two downloads, two toasts (E5).
- «Bütün bağlar»: customers 16 rows (1834 bytes) over Test, Quba Bağı, QA-Bağ, QA-SEZON in the stored order, the same
  name twice («Bakı Marketləri ASC» «əlavə · Test» and «· Quba Bağı»); suppliers 16 rows; a phone «-» stays «-».
- Mühasib (`test@agroshefa.az`) and QA-S Baxış (`qa-baxis@qa.az`, QA-SEZON only, no orchard switcher): the file
  downloads, then the toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» (the audit write is refused);
  the map had this as «code read, not verified live» (`Registry Import Logic.md:141-143`): now verified.
- Base demo: also «əlavə · Quba Bağı» for every row (the migration runs at login), so «baza» is never written.

### App before IM2

- `src/features/registry/components/PartiesView.tsx:65-70` (before IM2): «İxrac» disabled in `ComingSoon`; boxes equal to
  the prototype (1280 1029,98 / 1015,98 / 994,98 / Viewer 1167,98; 390 117,135 83×36).

### App after IM2 (own live run, 2026-11-17)

Script `scripts/parity/s3-im/im2-app.mjs` (the E1 .. E7 sequence of `reg-export-proto.mjs` with the same fields, plus
E8 «Bütün bağlar» landowners, E9 an import then the file, S the button style); outputs
`scripts/parity/s3-im/out/im2-app-{1280-sahib,1280-muhasib,1280-baxis,1280-teskilat,1280-bos,390-sahib,390-baxis}.txt`
and every file `im2-app-E{n}-{width}-{user}.csv`. Element by element against `reg-export-proto-*`:

| what                                                          | prototype                                                                                                       | app                                                                                                                  | verdict                                                                                     |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| box 1280 Sahib: Müştərilər / Təchizatçılar / Torpaq sahibləri | 1029,98 / 1015,98 / 994,98 83×34                                                                                | the same                                                                                                             | equal                                                                                       |
| box 1280 Baxış; «Bütün bağlar» (Sahib)                        | 1167,98 83×34                                                                                                   | the same                                                                                                             | equal                                                                                       |
| box 1280 Mühasib                                              | 1167,98 83×34 (the prototype Mühasib reads only)                                                                | 1029,98 / 1015,98 / 994,98                                                                                           | the app Accountant writes parties (REGISTRY_SPEC G-17): «İmport» and the create button stay |
| box 390 Sahib                                                 | 117,135 83×36                                                                                                   | the same                                                                                                             | equal                                                                                       |
| box 390 «Bütün bağlar» (Sahib); 390 Baxış                     | 117,125 / 117,135 83×34 (with «İmport»)                                                                         | 14,135 83×34                                                                                                         | «İmport» hidden there (owner Q161 b, Q162 a); own width kept (I-22)                         |
| style                                                         | white, #334155 13px / 600, border 1px #e2e8f0, radius 9, padding 8px 14px, gap 7, icon `file-output` 15 (P:275) | rgb(255,255,255), rgb(51,65,85) 13px/600, 1px rgb(226,232,240), 9px, 8px 14px, 7px, `lucide-file-output size-[15px]` | equal                                                                                       |
| title                                                         | «Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə uyğundur»                                          | the same                                                                                                             | equal                                                                                       |
| file name customers / suppliers                               | `agri-reyestr-{customers / suppliers}-2026-11-17.csv`                                                           | the same                                                                                                             | equal                                                                                       |
| Torpaq sahibləri                                              | the suppliers file, 637 bytes                                                                                   | `agri-reyestr-landowners-2026-11-17.csv`, header `Ad;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status`                           | owner Q165 b                                                                                |
| BOM `efbbbf`, CRLF, no final line break, every cell quoted    | yes                                                                                                             | yes (an empty orchard: the header only, no CRLF)                                                                     | equal                                                                                       |
| header customers / suppliers                                  | `"Ad";"Növ";"Telefon";"Ünvan";"VÖEN";"Qeyd";"Mənbə";"Status"`                                                   | the same                                                                                                             | equal                                                                                       |
| phones «+994 …»                                               | as stored                                                                                                       | `'+994 …`                                                                                                            | AN-195, owner Q169 a; reads back through the import (test «I-20 round trip»)                |
| «Mənbə»                                                       | «əlavə · Quba Bağı» on every row                                                                                | «əlavə · {orchard}»; imported rows «import · Quba Bağı» (E9)                                                         | owner Q170 b                                                                                |
| Status after a switch-off                                     | «deaktiv» (E4)                                                                                                  | «deaktiv» (E4, E5, E9)                                                                                               | equal                                                                                       |
| double click                                                  | 2 files, 2 toasts (E5)                                                                                          | 1 request, 1 file, 1 toast                                                                                           | owner rule «request buttons busy» (I-18)                                                    |
| «Bütün bağlar»                                                | 16 / 16 rows over 4 orchards, the same name twice                                                               | customers 7 rows over Quba Bağı and Şamaxı Bağı, «Bakı Marketləri ASC» twice; suppliers 3; landowners 3              | seed (the owner data has 4 orchards); the same rule                                         |
| toast                                                         | «CSV yükləndi — import formatı ilə uyğundur»                                                                    | the same, every role                                                                                                 | equal; read-only roles: I-16                                                                |
| Mühasib / Baxış toast                                         | «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» after the file                                        | the success toast                                                                                                    | app decision I-16 (an export is a read)                                                     |
| bytes, row values                                             | owner data (853 / 637 / 1834 / 1535)                                                                            | seed (464 / 342 / 174 / 767)                                                                                         | seed data                                                                                   |

## Elements

| id   | element                                                                                                                                               | prototype                                                  | status   | where / why                                                                                                                                                                                                                                                               |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İxrac» (outline, icon `file-output` 15, title «Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə uyğundur»), enabled                | P:274-276, P:17128                                         | built    | src/features/registry/components/PartiesView.tsx:89-98 (`registry.exportTitle`)                                                                                                                                                                                           |
| I-2  | shown on the three party tabs, to every role that reads Reyestr (Owner, Manager, Accountant, Viewer) and in «Bütün bağlar»                            | P:17127                                                    | built    | src/features/registry/components/PartiesView.tsx:89-98 (no role or farm condition; the route is the Reyestr readers'); mock readers `READERS` src/mocks/handlers/parties.ts:18, :302                                                                                      |
| I-3  | click: the file downloads at once, no drawer                                                                                                          | P:17129                                                    | built    | src/features/registry/components/PartiesView.tsx:54-61 (`partiesApi.exportFile` src/features/registry/api/partiesApi.ts:86, `saveText`)                                                                                                                                   |
| I-4  | file name `agri-reyestr-{customers / suppliers / landowners}-{YYYY-MM-DD}.csv` (local day)                                                            | P:14318                                                    | api-need | AN-199; mock src/mocks/handlers/parties.ts:310 (`todayIso`)                                                                                                                                                                                                               |
| I-5  | BOM, every cell quoted with `"` doubled, «;», CRLF, no line break after the last row                                                                  | P:14317, P:14235                                           | api-need | AN-199; mock `csvText` src/mocks/handlers/exports.ts:92 (shared with the drawer files)                                                                                                                                                                                    |
| I-6  | header «Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status»; landowners without «Növ» (owner Q165 b)                                                         | P:14294                                                    | api-need | AN-199; mock src/mocks/handlers/parties.ts:270-293                                                                                                                                                                                                                        |
| I-7  | rows: every party of the tab in the orchard scope, active or not, in creation order                                                                   | P:14297                                                    | api-need | AN-199; mock `db.parties` order, src/mocks/handlers/parties.ts:273-275                                                                                                                                                                                                    |
| I-8  | «Növ»: customers «Fiziki» / «Hüquqi» (`legalForm`), suppliers the category; trimmed, «—» → empty, any other text as stored («-» stays)                | P:14290, P:14297                                           | api-need | AN-199; mock `cell` src/mocks/handlers/parties.ts:260                                                                                                                                                                                                                     |
| I-9  | Telefon, Ünvan, VÖEN, Qeyd as stored, full length                                                                                                     | P:14297                                                    | api-need | AN-199                                                                                                                                                                                                                                                                    |
| I-10 | «Mənbə» «import · {orchard}» for an imported party, «əlavə · {orchard}» otherwise                                                                     | P:14297                                                    | api-need | owner Q170 b (the prototype writes «əlavə» for all); AN-199; mock src/mocks/handlers/parties.ts:286                                                                                                                                                                       |
| I-11 | «Mənbə» «baza» for base demo rows                                                                                                                     | P:14295-14296                                              | n-a      | only before the party migration, which runs at login (`reg-baza-proto-1280.txt`); the backend starts empty                                                                                                                                                                |
| I-12 | «Status» «aktiv» / «deaktiv» (the party's switch on its orchard)                                                                                      | P:14290, P:14297                                           | api-need | AN-199; mock src/mocks/handlers/parties.ts:287                                                                                                                                                                                                                            |
| I-13 | «Bütün bağlar»: every orchard in scope, the orchard label in «Mənbə»; the same name on two orchards = two rows                                        | P:14297                                                    | api-need | AN-199; mock scope `heldFarmsOf` src/mocks/handlers/parties.ts:306                                                                                                                                                                                                        |
| I-14 | Torpaq sahibləri: its own landowner file (owner Q165 b; the prototype gives the suppliers file, P:9423)                                               | P:9423, P:14293                                            | built    | src/features/registry/components/PartiesView.tsx:55 (the tab's `type`); the file AN-199 / AN-196                                                                                                                                                                          |
| I-15 | toast «CSV yükləndi — import formatı ilə uyğundur»                                                                                                    | P:14321                                                    | built    | src/features/registry/components/PartiesView.tsx:58 (`registry.exportDone`)                                                                                                                                                                                               |
| I-16 | read-only role (Mühasib in the prototype, Viewer): the file downloads; the prototype toasts «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» | P:7580-7585, P:14321                                       | built    | src/features/registry/components/PartiesView.tsx:54-61 (app: an export is a read, the success toast for every reader; decision of `docs/inventory/materials-export.md` I-14 and `fieldwork-export-journal-b20a.md` I-16; owner Q131 b); the app Accountant writes parties |
| I-17 | audit «Reyestr · ixrac · — → {file} ({n} sətir) — {Müştərilər / Təchizatçılar / Torpaq sahibləri}»                                                    | P:14321                                                    | api-need | AN-199 (the backend writes it; the mock writes none)                                                                                                                                                                                                                      |
| I-18 | double click: one request, one file (the prototype gives two files and two toasts)                                                                    | P:14319                                                    | built    | src/features/registry/components/PartiesView.tsx:36, :93-94 (`useInFlight` + Button `loading`; owner rule «request buttons busy», 2026-11-09)                                                                                                                             |
| I-19 | a failed file: toast «Fayl hazırlanmadı — yenidən cəhd edin.»                                                                                         | P:14317-14321 (the file; no failure path in the prototype) | built    | src/features/registry/components/PartiesView.tsx:60 (`exports.failed`); n-a in the prototype (local)                                                                                                                                                                      |
| I-20 | a cell that starts with `=`, `+`, `-`, `@` (also tab / CR, AN-195) gets a leading `'`; the import drops one leading `'`                               | P:14235                                                    | api-need | AN-195 (owner Q169 a); mock `formulaSafe` src/mocks/handlers/exports.ts:95; the import src/shared/lib/importTable.ts:48-51 (IM1b)                                                                                                                                         |
| I-21 | exports of the catalogue tabs (workers, materials, varieties, tasks)                                                                                  | P:14298-14316                                              | deferred | OQ-1 a (`docs/OWNER_QUESTIONS_2026-11-03.md:132-133`): built with the catalogue sections (AR-02)                                                                                                                                                                          |
| I-22 | 390: «İxrac» 83×36 at 117,135 beside «İmport» and the create button; alone (Viewer, «Bütün bağlar») 83×34 at 14,135, its own width                    | P:274-276                                                  | built    | src/features/registry/components/PartiesView.tsx:91 (`max-md:flex-none!`: not the last action's free width of PageHeader)                                                                                                                                                 |

## Behaviour table

Adjusted for the owner answers (Q165 b, Q169 a, Q170 b, Q131 b); the app column from the own live run (`im2-app-*`)
and the tests `src/test/registryExportIm2.test.tsx` (seen red 11 / 11 before the code, green after).

| row  | input / action                                      | prototype result (live unless «code»)                                                | app result (expected = built)                                                         | P:line            | test               |
| ---- | --------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ----------------- | ------------------ |
| B-1  | Sahib, Quba Bağı, Müştərilər, «İxrac»               | `agri-reyestr-customers-2026-11-17.csv`, 853 bytes, 6 rows, toast «CSV yükləndi — …» | the same name, 4 seed rows in creation order, phones `'+…`, the toast                 | P:14317-14321     | B-1                |
| B-2  | Təchizatçılar                                       | `agri-reyestr-suppliers-…csv`, Növ = category                                        | the same, 3 rows                                                                      | P:14297           | B-2                |
| B-3  | Torpaq sahibləri                                    | the suppliers file; no landowner                                                     | `agri-reyestr-landowners-…csv`, `Ad;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status` (Q165 b)    | P:9423            | B-3                |
| B-4  | a party switched off, then «İxrac»                  | its Status «deaktiv»                                                                 | the same                                                                              | P:14290           | B-4 / B-5, live E4 |
| B-5  | after an import                                     | the new rows «əlavə · Quba Bağı»                                                     | «import · Quba Bağı» (Q170 b; Q160 b: an existing name is never filled)               | P:14297           | B-4 / B-5, live E9 |
| B-6  | double click                                        | two files, two toasts                                                                | one request, one file, one toast                                                      | P:14319           | B-6, live E5       |
| B-7  | «Bütün bağlar», Müştərilər / Təchizatçılar          | 16 / 16 rows over every orchard, «Mənbə» with the orchard, the same name twice       | every held orchard in the stored order, no `farmId`, «Bakı Marketləri ASC» twice      | P:14297           | B-7, live E6 .. E8 |
| B-8  | Mühasib; Baxış                                      | the file downloads, toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»  | the file downloads, the success toast (I-16)                                          | P:7580-7585       | B-8                |
| B-9  | Operator, Aqronom                                   | no «Reyestr»                                                                         | no «Reyestr»; the file endpoint answers 403                                           | P:7864-7869 (map) | B-9                |
| B-10 | a value with «;» or `"`                             | code: quoted, `"` doubled                                                            | the same                                                                              | P:14235           | B-4 / B-5          |
| B-11 | a value «—»; a value «-»                            | «—» → empty; «-» stays                                                               | «—» → empty; «-» → `'-` (a formula start, AN-195)                                     | P:14290           | B-4 / B-5          |
| B-12 | an orchard with no party of the tab                 | code: the header line only                                                           | the header line only (yeni@ test; bos@, teskilat@ live)                               | P:14317           | B-12               |
| B-13 | 390                                                 | 83×36 at 117,135, the same file and toast                                            | the same; alone 83×34 at 14,135                                                       | P:274-276         | B-8 (class), live  |
| B-14 | the file request fails                              | n-a (local)                                                                          | toast «Fayl hazırlanmadı — yenidən cəhd edin.», nothing saved, the button works again | -                 | B-14               |
| B-15 | the exported file pasted into «İmport» (round trip) | code: no `'` in the prototype file                                                   | no XƏTA: «0 yeni · 4 dəyişiksiz (ötürülür) · 0 xəta», phones without `'`              | P:9492            | I-20 round trip    |

## Seed needs (MSW)

- S-1: built: `GET /v1/parties/export?type&farmId?` (src/mocks/handlers/parties.ts:301), from `db.parties` of the held
  orchards, readers = the Reyestr readers.
- S-2: reachable states: an inactive party (Fermer Kooperativi, or the switch), an imported party (an import, live
  E9), an empty orchard (yeni@ / bos@ / teskilat@), «Bütün bağlar» (sahib@ switcher), Viewer (baxis@). A value with «;»
  and `"`: tests only (B-4 / B-5), no seed row.

## API needs

- AN-199 (new): the party list file of one type (I-4 .. I-13, I-17).
- AN-195 (exists): formula neutralisation, mocked for this file (owner Q169 a).
- AN-196 (exists, extended): the landowner file (owner Q165 b).
- AN-9 (open): its import part is AN-197 / AN-198, its export part AN-199.

## Not verified

- The audit row of the export in «Audit» (not opened; the mock writes none).
- The prototype's B-12 (an orchard with no party): code only.
- teskilat@ opens on «Sezon Bağı», not «Bütün bağlar», in the app (the run does not switch it): its files are the
  empty orchard's header-only files.

## Owner answers (docs/questions/import-im.md, 2026-11-17)

- Q165 b (the landowner tab): a real landowner export, the landowner import columns, the file `…-landowners-…`; AN-196.
- Q169 a (OQ-IM-9): AN-195 stays in the file; the import drops one leading `'` (IM1b); the round trip is tested.
- Q170 b (OQ-IM-10): «Mənbə» «import · {orchard}» for `source: IMPORT`, «əlavə · {orchard}» otherwise.
- Q131 b / Q161 note: «İxrac» for every Reyestr reader and in «Bütün bağlar»; an export is a read (I-16).
