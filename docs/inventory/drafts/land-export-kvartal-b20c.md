# Inventory: land - header «İxrac», export type `kvartal` «{term} siyahısı (sahə, ağac, sort, torpaq sahibi, icarə)» (S3 B20c, audit LND-01)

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
API: AN-156 (open; mocked in S3 B20c: `GET /v1/exports/preview` and `/v1/exports` with `type=kvartal&farmId?`);
AN-115 (paths); land reads AN-178 (Aqronom), AN-22 («Bütün bağlar»).

Built in S3 B20c (2026-11-15). Every row has its final status (built / api-need / n-a); the file stays in `drafts/`
until the group gate. Tests: `src/test/landKvartalExport.test.tsx` (10 tests, all 10 red before the code), plus the
changed `src/test/materialsExport.test.tsx` (Aqronom `kvartal` 501 -> 200, Operator `kvartal` 403) and
`src/test/financeZiyanExport.test.tsx` (the option label), both red before the code.

Owner answers applied (`docs/questions/fieldwork-b19-b20.md`): Q132 b (the orchard's own term, free text as typed),
Q128 (texts with the term need no case ending: «{term} siyahısı», file `agri-{term}-siyahisi-…`), Q133 a (irrigation,
tenure, landowner, contract area and fee as the parcel detail reads them), Q131 b (readers = the roles that read
«Bağlar & Torpaq»: no Operator).

Rule recorded for «Bütün bağlar» (Q132 b asks for one word in the option, hint, header and name): the base term
`farm.terms.level2` («Kvartal»), as every «Bütün bağlar» screen (`useTerm` without a farm,
src/features/farm-scope/hooks/useTerm.ts:22; the prototype writes «Kvartal» in every scope, P:14232, P:14254); each
row's «{n}-ci …» value keeps its own orchard's term («1-ci parsel» for Şamaxı Bağı). So the option, hint, header and
name always agree, whether or not the orchards share a term.

## Live runs (2026-11-15)

`scripts/parity/s3-b19/export-proto.mjs kvartal …`, `land-header-proto.mjs`, `kvartal-term-proto.mjs`,
`kvartal-ledger-proto.mjs` (prototype); `export-app-kvartal.mjs` (app, after B20c); outputs in
`scripts/parity/s3-b19/out/`.

- Sahib: Quba Bağı 1280 (`export-proto-kvartal-1280-sahib-quba.txt`), «Bütün bağlar» (`…-sahib-all.txt`), QA-SEZON
  (`…-sahib-qasezon.txt`), 390 (`…-390-sahib.txt`). Aqronom (`…-aqronom.txt`), QA-S Baxış on QA-SEZON (`…-baxis.txt`,
  390 `…-390-baxis.txt`), Mühasib (`…-muhasib.txt`), Operator (`…-operator.txt`: no «Bağlar & Torpaq»).
- Header on the list, the kvartal detail and the row detail: `land-header-proto-1280.txt`. Terminology «Parsel»:
  `kvartal-term-proto.txt`. Ledger and detail of Quba «3-cü kvartal»: `kvartal-ledger-proto.txt`.
- App before B20c: `export-app-1280-{sahib,aqronom,baxis,muhasib,operator}.txt`, `export-app-390-sahib.txt`.
- App after B20c: `export-app-kvartal-1280-{sahib,sahib-samaxi,sahib-all,sahib-detail,aqronom,muhasib,baxis,yeni,
teskilat,teskilat-all,sezon-boyuk}.txt`, `export-app-kvartal-390-{sahib,sahib-detail,baxis,aqronom}.txt`.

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

### App, observed after B20c (live, MSW seed)

- Header, Sahib Quba 1280: «Filtr» 74×34 at 926,98, «İxrac» 83×34 at 1010,98 (title «Bu tabın hesabatını CSV kimi
  çıxar», `lucide-file-output` 15×15, 13px/600, padding 8px 14px, radius 9px), «Kvartal əlavə et» 147×34 at 1103,98:
  equal to the prototype. Kvartal detail `/orchards/f1k3`: the same three boxes. Aqronom, Mühasib, Baxış, «Bütün
  bağlar»: «Filtr» 1083,98, «İxrac» 83×34 at 1167,98 (prototype 1167,98). Şamaxı Bağı / Böyük Bağ («Parsel»): «Filtr»
  931,98, «İxrac» 1015,98, «Parsel əlavə et» 142×34 (shorter label).
- 390, Sahib (list and detail): «Filtr» 96×38 at 14,135, «İxrac» 83×38 at 120,135, «Kvartal əlavə et» 163×38 at
  213,135: equal to the prototype. Baxış / Aqronom 390: «Filtr» 269×38 at 14,135, «İxrac» 83×38 at 293,135; the
  prototype QA-S Baxış: the same boxes at y 125 (page-head y, not this slice; see «Not verified»).
- Drawer: preset `kvartal`, option «Kvartal siyahısı (sahə, ağac, sort, torpaq sahibi, icarə)», hint «… — Quba Bağı
  (yuxarıda seçilmiş bağ) · 4 sətir. «İxrac et» faylı yükləyir.»; box 720,0 560×900 (390: 0,0 390×900). Escape keeps
  it; a double click: one file request, one download, toast «✓ CSV yükləndi — Excel-də açılır», drawer closed.
- File `agri-kvartal-siyahisi-2026-11-15.csv`, BOM, CRLF, quoted, 14 columns, rows f1k1 .. f1k4 (Alma 1-3, Şaftalı 1),
  e.g. «Quba Bağı;3-cü kvartal;Alma;1,84;44;2816;2816;Golden, Fuji;Su çəni (traktor);İcarə;Quba Bələdiyyəsi;;110;aktiv»
  (the prototype's blank Quba «3-cü kvartal», Q133 a).
- Şamaxı Bağı: option and hint «Parsel siyahısı (…)», header «Bağ;Parsel;…», values «1-ci parsel», contract area
  «5,6», fee «95», «İcarə (pai)» with «Vüqar Nəsibov», file `agri-parsel-siyahisi-2026-11-15.csv`. Sahib «Bütün
  bağlar»: «— bütün bağlar · 8 sətir», header «Kvartal», values «1-ci kvartal» (Quba) and «1-ci parsel» (Şamaxı).
  teskilat@ «Bütün bağlar»: 82 rows (Sezon Bağı 38, Böyük Bağ 44), one «arxiv» («Böyük Bağ;4-cü parsel;Armud;0,8;…;
  arxiv»). sezon@ Böyük Bağ: 44 rows, «Parsel» header. yeni@ Test Bağı: «0 sətir», header-only file.
- Aqronom: 13 columns (no «İcarə haqqı (₼/ha)», landowner and contract area kept); Mühasib, Baxış: 14; toast «CSV
  yükləndi — Excel-də açılır» for all (B20a I-16 decision).
- Outside click closes the drawer (prototype keeps it): the shared drawer, OQ-18, as B20a / B20b (I-17).

## Elements

| id   | element                                                                                                                                                      | prototype                | status   | where / why                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «İxrac» between «Filtr» and «Kvartal əlavə et» (outline, icon `file-output` 15, title «Bu tabın hesabatını CSV kimi çıxar»), every role with the view | P:268-276, P:17127-17128 | built    | src/features/land/components/LandHeader.tsx:53-62; strings az.json `land.export`, `land.exportTitle` (:612-613)                                                                                                                                                                                                                                                                                                                                                                    |
| I-2  | shown on the list, the kvartal detail and the row detail (the shared page head)                                                                              | P:17127                  | built    | src/features/land/components/LandView.tsx:34 and src/features/land/components/ParcelDetailView.tsx:338 (`LandHeader`; the row detail is inside the parcel detail)                                                                                                                                                                                                                                                                                                                  |
| I-3  | click → drawer preset `kvartal`; scope = the header orchard or «Bütün bağlar», also from a detail                                                            | P:17129, P:14279         | built    | src/features/land/components/LandHeader.tsx:72-80; from any other drawer too since gate G-9: the screen filters go only with their own type (Ziyan `typeQuery.ziyan`, src/features/finance/components/WriteOffsView.tsx:300-309), test src/test/financeZiyanExport.test.tsx:139, live `scripts/parity/s3-b19/out/ziyan-types-query-{1280,390}-sahib.txt`                                                                                                                           |
| I-4  | hint «{label} — {farm} (yuxarıda seçilmiş bağ) / bütün bağlar · {n} sətir. …»                                                                                | P:14232, P:14279         | built    | src/features/exports/components/ExportDrawer.tsx:152 (label with the term), count from the preview src/mocks/handlers/exports.ts:101-107                                                                                                                                                                                                                                                                                                                                           |
| I-5  | file `agri-{term}-siyahisi-{today}.csv` (prototype `agri-kvartallar-…`, Q128 / Q132 b), BOM, «;», CRLF, quoted                                               | P:14278, P:14280-14281   | built    | src/mocks/handlers/land.ts:375 (name, slug :291-299), src/mocks/handlers/exports.ts (fileName, quoting); backend AN-156                                                                                                                                                                                                                                                                                                                                                            |
| I-6  | header «Bağ;{term};Məhsul;Sahə (ha);Cərgə;Ağac (əkilmiş);Tutum (ağac);Sortlar;Suvarma;İstifadə;Torpaq sahibi;Müqavilə sahəsi (ha);İcarə haqqı (₼/ha);Status» | P:14254                  | built    | src/mocks/handlers/land.ts:318-333                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| I-7  | one row per kvartal of the scope, archived included (Status «arxiv», else «aktiv»); per orchard the active ones in list order, then its archived ones        | P:14255-14256            | built    | src/mocks/handlers/land.ts:334-338, :368 (order :284-287, the land list's): the app's own rule. The prototype iterates `Object.keys(this.kvartals)` (storage order, P:14255); its live QA-SEZON file starts «1-ci kvartal Alma», «1-ci kvartal Armud», «2-ci kvartal Alma», «1-ci kvartal Gilas» (`scripts/parity/s3-b19/out/export-proto-kvartal-1280-sahib-qasezon.txt` X8), not the land list order; a backend has no storage order, so the app uses the list order (gate G-15) |
| I-8  | Sahə (ha) = area, up to two decimals, comma, no trailing zero («3,88», «0,8»); Cərgə = row count                                                             | P:14254, P:14256         | built    | src/mocks/handlers/land.ts:354-355                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| I-9  | Ağac (əkilmiş) = live planted trees; Tutum (ağac) = capacity; plain integers, no grouping («5710», «17680»)                                                  | P:14255-14256            | built    | src/mocks/handlers/land.ts:356-361 (live trees as `parcelSummary`, capacity `treeCount`)                                                                                                                                                                                                                                                                                                                                                                                           |
| I-10 | Sortlar = varieties with live trees, planting record order, joined «, »                                                                                      | P:14255                  | built    | src/mocks/handlers/land.ts:362 (`liveVarieties`, the list's sorts, AN-41)                                                                                                                                                                                                                                                                                                                                                                                                          |
| I-11 | Suvarma («Damla», «Kanal», «Su çəni (traktor)»), İstifadə («Mülkiyyət», «İcarə», «İcarə (pai)», «Subicarə»), Torpaq sahibi (name)                            | P:14256                  | built    | src/mocks/handlers/land.ts:363-365: the parcel's irrigation and its tenure record, what the detail reads (owner Q133 a)                                                                                                                                                                                                                                                                                                                                                            |
| I-12 | Müqavilə sahəsi (ha) and İcarə haqqı (₼/ha): the number with a comma, blank when not > 0 («5,6», «4,9», «120,5», «110»)                                      | P:14256                  | built    | src/mocks/handlers/land.ts:366-367                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| I-13 | a role without finance money gets 13 columns: «İcarə haqqı (₼/ha)» dropped; landowner and contract area stay                                                 | P:14236                  | built    | src/mocks/handlers/land.ts:373-377 (`seesMoney`: not OPERATOR / AGRONOMIST); the drawer gets `canSee(role, 'finance')`, LandHeader.tsx:77                                                                                                                                                                                                                                                                                                                                          |
| I-14 | the option label, hint, file header and name use the orchard's own term, free text as typed; «Bütün bağlar» the base term; rows each in their orchard's term | P:14232, P:14254         | built    | src/features/exports/components/ExportDrawer.tsx:61, :127, :152 (owner Q132 b, replaces OQ-B20c-1 default a), az.json `exports.types.kvartal` (:3865); src/mocks/handlers/land.ts:315-317, :340-347                                                                                                                                                                                                                                                                                |
| I-15 | readers: the roles that read «Bağlar & Torpaq» (Sahib, Menecer, Mühasib, Aqronom, Baxış); the Operator neither sees it in any drawer nor gets the file (403) | P:7864-7868, P:14232     | built    | src/features/exports/components/ExportDrawer.tsx:63-65 and `readersOf` src/mocks/handlers/exports.ts:22-29 (`canSee(role, 'orchards')`; owner Q131 b, replaces OQ-B20-1 a)                                                                                                                                                                                                                                                                                                         |
| I-16 | view roles get the file; prototype toast «Rolunuz bu modulda YALNIZ BAXIR …»                                                                                 | P:7579-7585, P:14284     | built    | src/features/exports/components/ExportDrawer.tsx:86 (app decision B20a I-16: «CSV yükləndi …» for every reader)                                                                                                                                                                                                                                                                                                                                                                    |
| I-17 | shared drawer rows (types per role, toast, close, Escape, outside click, double click, failure)                                                              | P:5732, P:14284-14285    | built    | src/features/exports/components/ExportDrawer.tsx:95-99 (B20a; Escape kept, outside click closes: OQ-18), :107 (one request)                                                                                                                                                                                                                                                                                                                                                        |
| I-18 | audit «Hesabat · ixrac · — → {file} ({n} sətir)»                                                                                                             | P:14284                  | api-need | AN-156 (the backend writes it, as AN-115)                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| I-19 | 390: «Filtr», «İxrac» 83×38, «Kvartal əlavə et» on one row; «İxrac» does not grow (unlike «Filtr»)                                                           | P:268-276, P:16976       | built    | src/features/land/components/LandHeader.tsx:56 (`max-md:grow-0! max-md:basis-auto!`)                                                                                                                                                                                                                                                                                                                                                                                               |

## Behaviour table

| id   | input / action                                   | prototype result (live unless «code»)                                                  | P:line           | app (test / live)                                                                                                                  |
| ---- | ------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| B-1  | Sahib, Quba Bağı list, «İxrac»                   | preset `kvartal`, «· 8 sətir»                                                          | P:17129          | preset `kvartal`, «· 4 sətir» (f1k1 .. f1k4) — test :79, live `export-app-kvartal-1280-sahib.txt`                                  |
| B-2  | «İxrac et»                                       | file I-5 .. I-12, toast, closed                                                        | P:14280-14285    | `agri-kvartal-siyahisi-…`, 4 rows pinned cell by cell, toast, closed — test :79                                                    |
| B-3  | from the kvartal detail / row detail             | the same whole-orchard file                                                            | P:17127-17129    | the same 4 rows from `/orchards/f1k3` — test :100, live `…-1280-sahib-detail.txt`, `…-390-sahib-detail.txt`                        |
| B-4  | «Bütün bağlar»                                   | 50 rows, Bağ per row                                                                   | P:14255          | Sahib 8 rows, base header, rows in own term — test :171; teskilat@ 82 rows, one «arxiv» — test :192, live `…-teskilat-all.txt`     |
| B-5  | an archived kvartal                              | «arxiv» row (QA-SEZON Albalı)                                                          | P:14256          | f1k1 archived (db edit) → «arxiv», after the active ones — test :110; seed f5k44 live `…-sezon-boyuk.txt`                          |
| B-6  | an orchard with no kvartal                       | code: «0 sətir», header-only file                                                      | P:14279-14281    | yeni@ Test Bağı «0 sətir», header only — test :200, live `…-1280-yeni.txt`                                                         |
| B-7  | owned kvartal (no lease)                         | blank contract area and fee                                                            | P:14256          | f1k1 «Mülkiyyət;;;» — test :79                                                                                                     |
| B-8  | contract area and decimal fee                    | «4,9», «120,5»; fee «1200» ungrouped                                                   | P:14256          | f1k2 4,9 ha / 120,50 ₼ (db edit) → «4,9» / «120,5» — test :110; seed f2k1 «5,6» / «95» live                                        |
| B-9  | area with one decimal                            | «4,7», «10,8»                                                                          | P:14256          | «0,8» (Böyük Bağ f5k44) live; two decimals «3,88» test :79                                                                         |
| B-10 | Aqronom                                          | 13 columns, file, «YALNIZ BAXIR» toast                                                 | P:14236          | 13 columns, «CSV yükləndi …» — test :208, live `…-1280-aqronom.txt`, `…-390-aqronom.txt`                                           |
| B-11 | Mühasib, Baxış                                   | 14 columns, file, «YALNIZ BAXIR» toast                                                 | P:14236          | 14 columns, «CSV yükləndi …» — test :208, live `…-muhasib.txt`, `…-baxis.txt`                                                      |
| B-12 | Operator                                         | no land view; `kvartal` offered in the «Sahə işləri» drawer (13 columns, code P:14236) | P:14232          | Q131 b: not offered, file 403 — src/test/materialsExport.test.tsx (Operator test), src/test/fieldWorkExport.test.tsx:178           |
| B-13 | terminology «Parsel» / free text                 | «Kvartal» words unchanged in option, hint, file                                        | P:14232, P:14254 | Q132 b: «Parsel siyahısı», header «Parsel», «1-ci parsel», `agri-parsel-siyahisi-…` — test :127; «Sahə Lotu» (db edit) — test :153 |
| B-14 | a base kvartal whose tenure is on another record | blank Suvarma / İstifadə / Torpaq sahibi / fee (Quba «3-cü kvartal»)                   | P:14256          | Q133 a: f1k3 «Su çəni (traktor);İcarə;Quba Bələdiyyəsi;;110» — test :79                                                            |
| B-15 | Escape / outside click / double click / failure  | Escape and outside click keep it; one download                                         | P:5732           | Escape keeps, outside click closes (OQ-18), double click one request — test :228, live X2 / X5 / X10                               |
| B-16 | 390                                              | «İxrac» 83×38 between «Filtr» 96×38 and «Kvartal əlavə et» 163×38                      | P:268-276        | the same boxes and positions — test :79 (class), live `…-390-sahib.txt`                                                            |

## Seed (MSW)

- No seed change. The Q132 b state is reached live with the seed's «Parsel» orchards (Şamaxı Bağı f2, Böyük Bağ f5;
  src/mocks/fixtures.ts:133, :157); a term the toggle does not offer (free text, «Sahə Lotu») only in a test via
  `FARM_SETTINGS` (test :153), because the term toggle cannot write (TermToggle.tsx, Q17). B-5 / B-8 with db edits in
  tests; the archived seed parcel f5k44 and the contract area of f2k1 reach them live.
- `kvartalCsv` (src/mocks/handlers/land.ts:309) reads the user's own orchards (src/mocks/handlers/exports.ts:101-107),
  since `farmsOf` (src/mocks/handlers/finance.ts:76) knows only Quba and Şamaxı; Test Bağı, Sezon Bağı and Böyük Bağ
  list their parcels.

## API needs

- AN-156 (open, row updated): `GET /v1/exports/preview?type=kvartal&farmId?` → `{rowCount}`; `GET
/v1/exports?type=kvartal&farmId?` → `{fileName, content, rowCount}`; 14 columns I-6 .. I-12, the money drop I-13,
  the term in the header and the name I-14, the audit I-18. Inferred.

## Not verified

- B-6 (an orchard with no kvartal) in the prototype: code only.
- The Operator's 13-column `kvartal` file from «Sahə işləri» in the prototype: only the option and the hint were read
  live (moot under Q131 b).
- The page-head y on a phone for a view role: the prototype QA-S Baxış shows the header row at y 125, the Sahib at 135;
  the app has 135 for both. The cause (shell rows above the page head) was not looked at; it is not this slice's button.
- A term in a non-Latin script gives an empty slug; the name then falls back to `kvartal-siyahisi` (code
  src/mocks/handlers/land.ts:375, not tested).

## Owner questions

- OQ-B20c-1 → Q132 b (answered 2026-11-15): the orchard's own term. Built as I-14.
- OQ-B20c-2 → Q133 a (answered 2026-11-15): what the screen shows. Built as I-11, B-14.
