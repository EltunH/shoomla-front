# Inventory: land - header «İxrac», export type `kvartal` «Kvartallar (sahə, ağac, sort, torpaq sahibi, icarə)» (S3 B20c, audit LND-01)

Status: draft
Scope: group B19 + B20 (`task_plan.md:622-626`, «optional LND-01 kvartal export (same ExportDrawer)»), slice B20c:
audit LND-01 (`docs/AUDIT_2026-11-03.md:182`), status pass `docs/inventory/drafts/A4-group-b-open-2026-11-15.md:33`.
The «Bağlar & Torpaq» page-head «İxrac» (list, kvartal detail, row detail) and the `kvartal` file. Shared drawer rows as
B20a I-3, I-15 .. I-18. Out of scope: «Filtr» (sort finder, built), «Kvartal əlavə et» (wizard, built), the term toggle.
Prototype: P:274-276 (button), P:17127-17129 (`exHdrOn` for `fermalar`, `exHdrGo` → `kvartal`), P:14232 (option
label), P:14235-14236 (quoting, money column drop), P:14254-14257 (`kvartal` rows), P:14278-14285 (name, hint, file,
audit, toast, close). Map: `wiki/prototype/Land Orchards Logic.md` §3 row «İxrac» (`:66`), §9 (`:197-211`).
Gate: docs/inventory/gates/fieldwork-b19-b20.md (one group gate for B19a, B19b, B20a, B20b, B20c; repo `CLAUDE.md`
«Group run order»)
API: AN-156 (open: the «Kvartallar (…)» export type with its 14 columns); AN-115 (paths); land reads AN-178 (Aqronom),
AN-22 («Bütün bağlar»).

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built (the guard accepts only
built / coming-soon / api-need / deferred / n-a once the file leaves `drafts/`).

## Live runs (2026-11-15)

`scripts/parity/s3-b19/export-proto.mjs kvartal …`, `land-header-proto.mjs`, `kvartal-term-proto.mjs`,
`kvartal-ledger-proto.mjs`; outputs in `scripts/parity/s3-b19/out/`.

- Sahib: Quba Bağı 1280 (`export-proto-kvartal-1280-sahib-quba.txt`), «Bütün bağlar» (`…-sahib-all.txt`), QA-SEZON
  (`…-sahib-qasezon.txt`), 390 (`…-390-sahib.txt`). Aqronom (`…-aqronom.txt`), QA-S Baxış on QA-SEZON (`…-baxis.txt`),
  Mühasib (`…-muhasib.txt`), Operator (`…-operator.txt`: no «Bağlar & Torpaq»).
- Header on the list, the kvartal detail and the row detail: `land-header-proto-1280.txt`. Terminology «Parsel»:
  `kvartal-term-proto.txt`. Ledger and detail of Quba «3-cü kvartal»: `kvartal-ledger-proto.txt`.
- App today: `export-app-1280-{sahib,aqronom,baxis,muhasib,operator}.txt`, `export-app-390-sahib.txt`.

### Prototype, observed (live)

- Header (Sahib 1280): «Filtr» 74×34 at 926,98, «İxrac» 83×34 at 1010,98 (title «Bu tabın hesabatını CSV kimi
  çıxar»), «Kvartal əlavə et» 147×34. Aqronom, Baxış, Mühasib: «Filtr», «İxrac» (at 1167,98). 390: «Filtr» 96×38 at
  14,135, «İxrac» 83×38 at 120,135, «Kvartal əlavə et» 163×38. No «İmport» on this view.
- The same three buttons on the kvartal detail and on the row detail; from the detail the hint is the whole orchard
  («… Quba Bağı (yuxarıda seçilmiş bağ) · 8 sətir.»), not the opened kvartal.
- Drawer preset `kvartal`; hint «Kvartallar (sahə, ağac, sort, torpaq sahibi, icarə) — Quba Bağı (yuxarıda seçilmiş
  bağ) · 8 sətir. «İxrac et» faylı yükləyir.»; QA-SEZON 39; «Bütün bağlar» «— bütün bağlar · 50 sətir.».
- File `agri-kvartallar-2026-11-15.csv`, BOM, CRLF, quoted. Header «Bağ;Kvartal;Məhsul;Sahə (ha);Cərgə;Ağac
  (əkilmiş);Tutum (ağac);Sortlar;Suvarma;İstifadə;Torpaq sahibi;Müqavilə sahəsi (ha);İcarə haqqı (₼/ha);Status».
  Rows «Quba Bağı;1-ci kvartal;Alma;3,88;84;5925;5880;Fuji, Rozblov, Golden;Damla;Mülkiyyət;AgroŞəfa MMC;;;aktiv»,
  «…;2-ci kvartal;Alma;3,96;60;6001;6000;Golden, Gala, Fuji;Damla;İcarə;Quba Bələdiyyəsi;;120;aktiv», «…;4-cü
  kvartal;Alma;0,12;4;580;665;Golden;Damla;İcarə;AgroŞəfa MMC;;1200;aktiv»; QA-SEZON «2-ci kvartal;Alma;4,7;80;11200;
  11200;Gala;Damla;İcarə;QA-S Torpaq sahibi Kamal Əliyev;4,9;120,5;aktiv», «Qoz-fındıq;10,8;…;Su çəni (traktor);İcarə
  (pai);QA-S Torpaq sahibi Səbinə Quliyeva;10,8;80;aktiv»; the archived «QA-SEZON;1-ci kvartal;Albalı;3,28;65;7800;
  7800;QA-S Şpanka;Kanal;Mülkiyyət;AgroŞəfa MMC;;;arxiv» (QA-SEZON 38 aktiv + 1 arxiv; «Bütün bağlar» 49 + 1).
- Quba «3-cü kvartal» (Alma) exports «…;1,84;44;2816;2816;Golden, Fuji;;;;;;aktiv» while its detail shows «İcarə —
  Quba Bələdiyyəsi», «110 ₼/ha/il …», «Suvarma Su çəni (traktor)» and the ledger «İcarə», «Su çəni (traktor)»
  (`kvartal-ledger-proto.txt`): the export reads the kvartal object, the screen another record (map §9 `:203-205`).
- Aqronom: six types, 13 columns (no «İcarə haqqı (₼/ha)»), landowner and contract area kept; file downloads, toast
  «Rolunuz bu modulda YALNIZ BAXIR — dəyişiklik yazılmadı.». Mühasib (Maliyyə read) and QA-S Baxış: 14 columns, the
  same toast. Operator: no «Bağlar & Torpaq», but from «Sahə işləri» the drawer offers `kvartal` («Kvartallar … Quba
  Bağı · 8 sətir», `export-proto-fw-1280-operator.txt`).
- Terminology «Parsel» / «Blok»: the page subtitle reads «Bağlar, parsellar və onların sahəsi», but the option, the
  hint, the file header «Kvartal» and the values «1-ci kvartal» do not change.
- Double click «İxrac et»: one download, toast «CSV yükləndi — Excel-də açılır» (Sahib), drawer closed; Escape keeps
  it, a click outside keeps it.

### App today

- «Bağlar & Torpaq» header: «Filtr» and «Kvartal əlavə et» (Sahib, 74×34 / 147×34; 390 127×38 / 225×38), «Filtr» only
  for Aqronom, Baxış, Mühasib; no «İxrac» (src/features/land/components/LandHeader.tsx:23-51). Operator: no route.
- The shared drawer (from Materiallar) lists `kvartal`; picking it shows «… (AN-156)», «İxrac et» disabled
  (src/features/exports/api/exportsApi.ts:14, :19).

## Elements

| id   | element                                                                                                                                                       | prototype                | status   | where / why                                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İxrac» between «Filtr» and «Kvartal əlavə et» (outline, icon `file-output` 15, title «Bu tabın hesabatını CSV kimi çıxar»), every role with the view  | P:268-276, P:17127-17128 | to build | src/features/land/components/LandHeader.tsx:28-49 (no button)                                                                                                           |
| I-2  | shown on the list, the kvartal detail and the row detail (the shared page head)                                                                               | P:17127                  | to build | `LandHeader` is used by src/features/land/components/LandView.tsx:34 and ParcelDetailView.tsx:338                                                                       |
| I-3  | click → drawer preset `kvartal`; scope = the header orchard or «Bütün bağlar», also from a detail                                                             | P:17129, P:14279         | to build | opener passes `{farmId}` only                                                                                                                                           |
| I-4  | hint «Kvartallar (sahə, ağac, sort, torpaq sahibi, icarə) — {farm} (yuxarıda seçilmiş bağ) / bütün bağlar · {n} sətir. …»                                     | P:14232, P:14279         | api-need | AN-156 preview; text src/features/exports/components/ExportDrawer.tsx:136, label az.json `exports.types.kvartal`                                                        |
| I-5  | file `agri-kvartallar-{today}.csv`, BOM, «;», CRLF, quoted                                                                                                    | P:14278, P:14280-14281   | api-need | AN-156                                                                                                                                                                  |
| I-6  | header «Bağ;Kvartal;Məhsul;Sahə (ha);Cərgə;Ağac (əkilmiş);Tutum (ağac);Sortlar;Suvarma;İstifadə;Torpaq sahibi;Müqavilə sahəsi (ha);İcarə haqqı (₼/ha);Status» | P:14254                  | api-need | AN-156                                                                                                                                                                  |
| I-7  | one row per kvartal of the scope, archived included (Status «arxiv», else «aktiv»); a deleted one not                                                         | P:14255-14256            | api-need | AN-156; archived parcels exist in the app (src/features/land/components/ArchivedParcels.tsx)                                                                            |
| I-8  | Sahə (ha) = area, up to two decimals, comma, no trailing zero («3,88», «4,7», «10,8»); Cərgə = row count                                                      | P:14254, P:14256         | api-need | AN-156                                                                                                                                                                  |
| I-9  | Ağac (əkilmiş) = live planted trees; Tutum (ağac) = capacity; plain integers, no grouping («5925», «11200»)                                                   | P:14255-14256            | api-need | AN-156 (both are backend figures; owner N4 a shows both, MORNING_QUESTIONS.md:84)                                                                                       |
| I-10 | Sortlar = varieties with live trees, first-planted order, joined «, »                                                                                         | P:14255                  | api-need | AN-156                                                                                                                                                                  |
| I-11 | Suvarma («Damla», «Kanal», «Su çəni (traktor)»), İstifadə («Mülkiyyət», «İcarə», «İcarə (pai)»), Torpaq sahibi (name)                                         | P:14256                  | api-need | AN-156; OQ-B20c-2 (which record they come from)                                                                                                                         |
| I-12 | Müqavilə sahəsi (ha) and İcarə haqqı (₼/ha): the number with a comma, blank when not > 0 («4,9», «120,5», «1200»)                                             | P:14256                  | api-need | AN-156                                                                                                                                                                  |
| I-13 | a role without finance money gets 13 columns: «İcarə haqqı (₼/ha)» dropped (any header with «₼»); landowner and contract area stay                            | P:14236                  | api-need | AN-156; the app's no-money roles: OPERATOR, AGRONOMIST (src/mocks/session.ts:56-58)                                                                                     |
| I-14 | the option label, hint and file use the word «Kvartal» whatever the terminology toggle says                                                                   | P:14232, P:14254         | to build | OQ-B20c-1                                                                                                                                                               |
| I-15 | readers: everyone with «Bağlar & Torpaq» (Sahib, Aqronom, Mühasib, Baxış); from another module's drawer as OQ-B20-1 (Operator from «Sahə işləri»)             | P:7864-7868, P:14232     | to build | app land readers OWNER, MANAGER, ACCOUNTANT, AGRONOMIST, VIEWER (src/features/auth/permissions.ts:17-24); mock readers src/mocks/handlers/exports.ts:21 lack AGRONOMIST |
| I-16 | view roles get the file; prototype toast «Rolunuz bu modulda YALNIZ BAXIR …»                                                                                  | P:7579-7585, P:14284     | built    | src/features/exports/components/ExportDrawer.tsx:71 (app decision B20a I-16)                                                                                            |
| I-17 | shared drawer rows (types per role, toast, close, Escape, outside click, double click, failure)                                                               | P:5732, P:14284-14285    | built    | src/features/exports/components/ExportDrawer.tsx:51, :71, :84, :92                                                                                                      |
| I-18 | audit «Hesabat · ixrac · — → {file} ({n} sətir)»                                                                                                              | P:14284                  | api-need | AN-156                                                                                                                                                                  |
| I-19 | 390: «Filtr», «İxrac» 83×38, «Kvartal əlavə et» on one row; «İxrac» does not grow (unlike «Filtr»)                                                            | P:268-276, P:16976       | to build | LandHeader.tsx:20-21 (`grow` only on «Filtr»; materials-export I-19 `max-md:grow-0!` precedent)                                                                         |

## Behaviour table

| id   | input / action                                   | prototype result (live unless «code»)                                                  | P:line           | app expected                                                                               |
| ---- | ------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------ |
| B-1  | Sahib, Quba Bağı list, «İxrac»                   | preset `kvartal`, «· 8 sətir»                                                          | P:17129          | sahib@ Quba Bağı: preset `kvartal`, the mock count (f1k1 .. f1k4 plus archived ones, test) |
| B-2  | «İxrac et»                                       | file I-5 .. I-12, toast, closed                                                        | P:14280-14285    | the mock file (test: header, an owned row, a leased row with owner, contract area and fee) |
| B-3  | from the kvartal detail / row detail             | the same whole-orchard file                                                            | P:17127-17129    | the same file (test from ParcelDetailView)                                                 |
| B-4  | «Bütün bağlar»                                   | 50 rows, Bağ per row                                                                   | P:14255          | teskilat@: every orchard's parcels                                                         |
| B-5  | an archived kvartal                              | «arxiv» row (QA-SEZON Albalı)                                                          | P:14256          | an archived seed parcel → «arxiv» (test)                                                   |
| B-6  | an orchard with no kvartal                       | code: «0 sətir», header-only file                                                      | P:14279-14281    | yeni@ «Test Bağı»: «0 sətir» (test)                                                        |
| B-7  | owned kvartal (no lease)                         | blank contract area and fee                                                            | P:14256          | f1k1: blanks (test)                                                                        |
| B-8  | contract area and decimal fee                    | «4,9», «120,5»; fee «1200» ungrouped                                                   | P:14256          | test with 4,9 ha / 120,50 ₼ → «4,9» / «120,5»                                              |
| B-9  | area with one decimal                            | «4,7», «10,8»                                                                          | P:14256          | test                                                                                       |
| B-10 | Aqronom                                          | 13 columns, file, «YALNIZ BAXIR» toast                                                 | P:14236          | aqronom@: 13 columns (no «İcarə haqqı (₼/ha)»), «CSV yükləndi …»                           |
| B-11 | Mühasib, Baxış                                   | 14 columns, file, «YALNIZ BAXIR» toast                                                 | P:14236          | muhasib@, baxis@: 14 columns, «CSV yükləndi …»                                             |
| B-12 | Operator                                         | no land view; `kvartal` offered in the «Sahə işləri» drawer (13 columns, code P:14236) | P:14232          | OQ-B20-1 default a: offered and downloads 13 columns                                       |
| B-13 | terminology «Parsel»                             | «Kvartal» words unchanged in option, hint, file                                        | P:14232, P:14254 | OQ-B20c-1 default a: unchanged                                                             |
| B-14 | a base kvartal whose tenure is on another record | blank Suvarma / İstifadə / Torpaq sahibi / fee (Quba «3-cü kvartal»)                   | P:14256          | OQ-B20c-2 default a: the values the detail shows                                           |
| B-15 | Escape / outside click / double click / failure  | Escape and outside click keep it; one download                                         | P:5732           | as B20a (built)                                                                            |
| B-16 | 390                                              | «İxrac» 83×38 between «Filtr» 96×38 and «Kvartal əlavə et» 163×38                      | P:268-276        | the same order; «İxrac» keeps its width                                                    |

## Seed needs (MSW)

- S-1: `rowsOf` serves `kvartal` from `db.parcels` of the scoped farms (archived included), with the planted trees and
  capacity the land reads already give (parcel summary), varieties with live trees, irrigation, tenure kind, landowner,
  contract area and fee per ha from the tenure / lease records (src/mocks/handlers/tenure.ts); the fee column dropped for
  OPERATOR / AGRONOMIST (as `ziyanRows`, src/mocks/handlers/exports.ts:76-77); `NAMES.kvartal = 'kvartallar'`;
  `kvartal` in `BUILT_EXPORTS`; AGRONOMIST added to the non-money readers.
- One seed lease with a decimal fee and a contract area (B-8) only in a test, so e2e texts stay.

## API needs

- AN-156 (open, exists): `GET /v1/exports/preview?type=kvartal&farmId?` → `{rowCount}`; `GET /v1/exports?type=kvartal&…`
  → `{fileName, content, rowCount}`; 14 columns I-6 .. I-12, the money drop I-13, the audit I-18. Inferred.

## Not verified

- B-6 (an orchard with no kvartal): code only.
- The Operator's 13-column `kvartal` file from «Sahə işləri»: only the option and the hint were read live, not the file.
- Whether `tt()` ever reaches the export texts with another term pair («Seksiya / Blok» affects no export column).

## Owner questions

- OQ-B20c-1 The term toggle and the kvartal export. Context: an orchard may call its kvartals «Parsel» (owner N5 a:
  per farm, MORNING_QUESTIONS.md:85). Prototype fact: with «Parsel» the subtitle changes but the option «Kvartallar (…)»,
  the hint, the file header «Kvartal» and the values «1-ci kvartal» stay (P:14232, P:14254; `kvartal-term-proto.txt`).
  Choices: a) keep «Kvartal» in the export as the prototype (one fixed header also under «Bütün bağlar» with mixed
  terms); b) follow the farm's term in the label, header and names (under «Bütün bağlar» the header would need one
  word). Default: a.
- OQ-B20c-2 Where the kvartal export reads irrigation, tenure, landowner and fee. Context: for a base kvartal whose
  tenure was saved on the tenure record, the prototype exports blanks while the detail and the ledger show the values.
  Prototype fact: P:14256 reads `kv.irrigation`, `kv.tenure`, `kv.owner`, `kv.leaseHa`, `kv.leaseFee` from the kvartal
  object; live Quba «3-cü kvartal» exports «;;;;;» while its detail shows «İcarə — Quba Bələdiyyəsi», «110 ₼/ha/il»,
  «Su çəni (traktor)» (`export-proto-kvartal-1280-sahib-quba.txt`, `kvartal-ledger-proto.txt`). Choices: a) export
  what the screen shows (the parcel's current tenure and irrigation); b) blanks as the prototype. Default: a.
