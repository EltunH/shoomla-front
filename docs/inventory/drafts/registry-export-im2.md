# Inventory: registry - header «İxrac»: the party list as CSV (S3 IM2, audit AR-16 export part)

Status: draft
Scope: group IM (`task_plan.md:654-660`), slice IM2: the export half of audit AR-16 (`docs/AUDIT_2026-11-03.md:174`):
the header «İxrac» on Müştərilər, Təchizatçılar and Torpaq sahibləri, the direct CSV download (no export drawer), its
file name, bytes, columns, «Mənbə» / «Status» values, the toast, roles, «Bütün bağlar». Out of scope: the import
(IM1a, IM1b), the shared export drawer (built, `docs/inventory/materials-export.md`), the catalogue tabs' exports.
Prototype: P:274-276 (header button), P:17127-17129 (`exHdrOn`, `exHdrTitle`, `exHdrGo` → `_regExGo`), P:14235
(`_csvEsc`), P:14289-14297 (`_regExGo` customers / suppliers), P:14317-14321 (file, download, audit, toast),
P:7580-7585 (write gate on the audit). Map: `wiki/prototype/Registry Import Logic.md` §1, §4 (`:17-27`, `:126-143`).
Gate: docs/inventory/gates/registry-import-im.md (one group gate for IM)
API: AN-9 (open, `docs/API_NEEDS.md:22`), AN-new-r3 (the party export file), AN-195 (CSV formula cells, `:208`),
AN-115 (the export paths `GET /v1/exports`, built for the drawer types). Owner N2 a (`MORNING_QUESTIONS.md:82`).

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built.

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

### App today

- `src/features/registry/components/PartiesView.tsx:65-70`: «İxrac» disabled in `ComingSoon`; boxes equal to the
  prototype (1280 1029,98 / 1015,98 / 994,98 / Viewer 1167,98; 390 117,135 83×36).

## Elements

| id   | element                                                                                                                                               | prototype            | status   | where / why                                                                                                                                                                        |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İxrac» (outline, icon `file-output` 15, title «Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə uyğundur»), enabled                | P:274-276, P:17128   | to build | replaces the `ComingSoon` at src/features/registry/components/PartiesView.tsx:65-70                                                                                                |
| I-2  | shown on the three party tabs, to every role that reads Reyestr (Owner, Manager, Accountant, Viewer) and in «Bütün bağlar»                            | P:17127              | to build | readers as `canSee(role, 'registry')` (src/features/auth/permissions.ts:16-24)                                                                                                     |
| I-3  | click: the file downloads at once, no drawer                                                                                                          | P:17129              | to build | a direct call, not the export drawer                                                                                                                                               |
| I-4  | file name `agri-reyestr-{customers / suppliers}-{YYYY-MM-DD}.csv` (local day)                                                                         | P:14318              | api-need | AN-new-r3; mock in src/mocks/handlers/exports.ts (`fileName` :134 pattern)                                                                                                         |
| I-5  | BOM, every cell quoted with `"` doubled, «;», CRLF, no line break after the last row                                                                  | P:14317, P:14235     | api-need | AN-new-r3; mock `quote` and the join of src/mocks/handlers/exports.ts:90, :135                                                                                                     |
| I-6  | header «Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd;Mənbə;Status» (the template's six + two)                                                                       | P:14294              | api-need | AN-new-r3                                                                                                                                                                          |
| I-7  | rows: every party of the tab in the orchard scope, active or not, in creation order                                                                   | P:14297              | api-need | AN-new-r3; mock order as the list (creation order, gate RP G-14, src/mocks/handlers/parties.ts)                                                                                    |
| I-8  | «Növ»: customers «Fiziki» / «Hüquqi» (`legalForm`), suppliers the category; «—» → empty, any other text as stored («-» stays)                         | P:14290, P:14297     | api-need | AN-new-r3; app fields src/features/registry/schemas.ts:16-17                                                                                                                       |
| I-9  | Telefon, Ünvan, VÖEN, Qeyd as stored, full length                                                                                                     | P:14297              | api-need | AN-new-r3                                                                                                                                                                          |
| I-10 | «Mənbə» «əlavə · {orchard}» on every party                                                                                                            | P:14297              | api-need | AN-new-r3; an imported party too (prototype writes import rows as user rows); OQ-IM-10                                                                                             |
| I-11 | «Mənbə» «baza» for base demo rows                                                                                                                     | P:14295-14296        | n-a      | only before the party migration, which runs at login (`reg-baza-proto-1280.txt`); the backend starts empty                                                                         |
| I-12 | «Status» «aktiv» / «deaktiv» (the party's switch on its orchard)                                                                                      | P:14290, P:14297     | api-need | AN-new-r3; `active` (src/features/registry/schemas.ts:22)                                                                                                                          |
| I-13 | «Bütün bağlar»: every orchard in scope, the orchard label in «Mənbə»; the same name on two orchards = two rows                                        | P:14297              | api-need | AN-new-r3; mock scope `heldFarmsOf` (src/mocks/session.ts) as the other exports                                                                                                    |
| I-14 | Torpaq sahibləri: the suppliers file; landowners are never exported                                                                                   | P:9423, P:14293      | to build | OQ-IM-3 (IM1a) decides it with the import                                                                                                                                          |
| I-15 | toast «CSV yükləndi — import formatı ilə uyğundur»                                                                                                    | P:14321              | to build | client, after the file is saved                                                                                                                                                    |
| I-16 | read-only role (Mühasib in the prototype, Viewer): the file downloads; the prototype toasts «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.» | P:7580-7585, P:14321 | to build | app: an export is a read, the success toast (decision of `docs/inventory/materials-export.md` I-14 and `fieldwork-export-journal-b20a.md` I-16); the app Accountant writes parties |
| I-17 | audit «Reyestr · ixrac · — → {file} ({n} sətir) — {Müştərilər / Təchizatçılar}»                                                                       | P:14321              | api-need | AN-new-r3 (the backend writes it)                                                                                                                                                  |
| I-18 | double click: one request, one file (the prototype gives two files and two toasts)                                                                    | P:14319              | to build | in-flight guard + spinner (owner rule «request buttons busy», 2026-11-09; precedent ExportDrawer.tsx:107-109)                                                                      |
| I-19 | a failed file: toast «Fayl hazırlanmadı — yenidən cəhd edin.»                                                                                         | -                    | to build | n-a in the prototype (local); text `exports.failed` (src/shared/i18n/locales/az.json:3900)                                                                                         |
| I-20 | a cell that starts with `=`, `+`, `-`, `@` gets a leading `'` (formula neutralisation); phones start with «+»                                         | P:14235              | api-need | AN-195 (open); OQ-IM-9 (the import must still read an exported file)                                                                                                               |
| I-21 | exports of the catalogue tabs (workers, materials, varieties, tasks)                                                                                  | P:14298-14316        | deferred | OQ-1 a (`docs/OWNER_QUESTIONS_2026-11-03.md:132-133`): built with the catalogue sections (AR-02)                                                                                   |
| I-22 | 390: «İxrac» 83×36 at 117,135 beside «İmport» and the create button                                                                                   | P:274-276            | to build | equal today (`reg-app-header-390-sahib.txt`)                                                                                                                                       |

## Behaviour table

| row  | input / action                             | prototype result (live unless «code»)                                                | P:line            |
| ---- | ------------------------------------------ | ------------------------------------------------------------------------------------ | ----------------- |
| B-1  | Sahib, Quba Bağı, Müştərilər, «İxrac»      | `agri-reyestr-customers-2026-11-17.csv`, 853 bytes, 6 rows, toast «CSV yükləndi — …» | P:14317-14321     |
| B-2  | Təchizatçılar                              | `agri-reyestr-suppliers-…csv`, 637 bytes, Növ = category                             | P:14297           |
| B-3  | Torpaq sahibləri                           | the suppliers file, 637 bytes; no landowner                                          | P:9423            |
| B-4  | a party switched off, then «İxrac»         | its Status «deaktiv»                                                                 | P:14290           |
| B-5  | after an import of 2 new + 1 update        | the new rows «əlavə · Quba Bağı», the filled address / VÖEN in the updated row       | P:14297           |
| B-6  | double click                               | two files, two toasts                                                                | P:14319           |
| B-7  | «Bütün bağlar», Müştərilər / Təchizatçılar | 16 / 16 rows over every orchard, «Mənbə» with the orchard, same name twice           | P:14297           |
| B-8  | Mühasib; QA-S Baxış                        | file downloads, toast «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.»      | P:7580-7585       |
| B-9  | Operator, Aqronom                          | no «Reyestr»                                                                         | P:7864-7869 (map) |
| B-10 | a value with «;» or `"`                    | code: quoted, `"` doubled                                                            | P:14235           |
| B-11 | a value «—»; a value «-»                   | «—» → empty; «-» stays (`QA-S Alıcı Topdan Bakı` phone)                              | P:14290           |
| B-12 | an orchard with no party of the tab        | code: the header line only                                                           | P:14317           |
| B-13 | 390                                        | 83×36 at 117,135, the same file and toast                                            | P:274-276         |
| B-14 | the file request fails                     | n-a (local)                                                                          | -                 |

## Seed needs (MSW)

- S-1: the party file in the mock (`GET /v1/exports?type=parties&partyType=CUSTOMER|SUPPLIER&farmId?`, inferred, or a
  `/v1/parties/export` path; AN-new-r3) built from `db.parties` of the held orchards, readers `canSee(role,
'registry')`.
- S-2: reachable states: an inactive party, a party with every field, a note with «;» and `"`, an empty orchard (bos@ /
  yeni@), «Bütün bağlar» (teskilat@), Viewer (baxis@).

## API needs

- AN-new-r3 (new): `GET` the party list file of one type: `{fileName, content, rowCount}` like AN-115, columns I-6,
  values I-8 .. I-13, readers = the Reyestr readers, audit line I-17. PLAN-field-work says exports run in BullMQ
  (ADR-0013, `sources/uploads/agri/code-sessions/PLAN-field-work.md:24`); no party export endpoint is in the backend
  vault (searched `sources/uploads/agri` for «export» / «ixrac», 2026-11-17). Inferred.
- AN-195 (exists): formula neutralisation; see OQ-IM-9.

## Not verified

- The audit row of the export in «Audit» (not opened).
- B-12 (an orchard with no party): code only; every orchard of the owner data has suppliers or customers.

## Owner questions

- OQ-IM-9 Exported phones and the import. Context: the button title promises «sütunlar import şablonu ilə uyğundur»
  (P:17128); AN-195 asks a leading `'` on every cell that starts with `+` or `-`, so «+994 12 555 10 20» would leave as
  «'+994 12 555 10 20», and the import phone rule (only `+`, digits, spaces, `()-`, P:9492) would reject it on the way
  back. Choices: a) the import drops one leading `'` from every cell before the rules (the file stays safe); b) phones
  are exempt from AN-195. Default: a.
- OQ-IM-10 «Mənbə» of an imported party. Context: the prototype writes «əlavə · {orchard}» for every party, imported or
  typed (P:14297); the app keeps `source` USER / IMPORT and the detail shows «import» (Q142 a). Choices: a) as the
  prototype: «əlavə · {orchard}» for all; b) «import · {orchard}» for an imported party. Default: a.
