# Inventory: materials - Anbar search chip, zero rows, Operator banner, bulk-price meta (group LF, slice LF5, audit M-10, M-11, M-12, M-17 materials)

Status: draft
Scope: group LF, slice LF5, four materials rows of the audit: M-10 «Search lacks the «N qeyd» chip; group counts hidden
while searching» (`docs/AUDIT_2026-11-03.md:439`), M-11 «Anbarda drops materials at 0» (`:440`), M-12 «Operator gets the
read-only callout» (`:441`), M-17 «bulk price meta is always «{bağ} anbarı»» (`:327`). M-12 is answered by the sources
(the owner data and the backend give the Operator a view role): Q400, «mənbə cavablayır». M-17's answer is on file
(`docs/OWNER_QUESTIONS_2026-11-03.md:446`: «the meta line follows the prototype: record place + quantity … the place comes
from the backend»): no question, an API need for the place. Open: Q398 (chip and counts), Q399 (zero rows).
Not here: the category cards, the strip, the import, the transfer / stocktake dialogs (built: `materials-*.md`).
Prototype: P:2957-2963 (unpriced banner), P:2964-3006 (search, groups, rows), P:4016-4040 (bulk price) markup; logic
P:10226, P:10281-10308 (search, groups, `canCount` / `canXfer`), P:11941-11956 (bulk price), P:7864-7869, P:16791
(roles, banner).
Map: `wiki/prototype/Materials Stock Logic.md` §1 roles (`:70-77`), §10 (`:162-199`), Live checks (`:201-235`);
`Materials Stock Dialogs Logic.md` §2 (`:76-110`). P:lines through the maps; not re-opened in `sources/agri FMS.dc.html`
today.
Gate: docs/inventory/gates/leftovers-lf.md
API: AN-78 (stock summary, state counts), AN-80 (read shapes, `q` filter, batch row fields), AN-172 (field rows in the
bulk-price list); proposed AN-new-LF-3 (a batch's place text, the record location, for the bulk-price meta and the
search), AN-new-LF-4 (a stock row only for a material that has had a batch, at 0 too). Backend: `3.07-materials.md:133`
(«Operator = yalnız baxış (R-21: alış, sayım, transfer YOX)»), `:142` (stock GET, Operator ✓ without money).
Owner answers used: Q39 a (Operator view, `MORNING_QUESTIONS.md:436-442`), Q40 a (one row per batch, `:444-450`), Q46 a
(spent batches stay in the bulk list, `:492`), OQ-2 c (`docs/OWNER_QUESTIONS_2026-11-03.md:11`), the M-17 source answer
(`:446`). Open: Q398, Q399; source-answered: Q400.
Live: `scripts/parity/s3-lf/out/lf5-proto-1280.txt` (zero, roles, bulk; its search part has a wrong group selector),
`lf5-proto-1280-search.txt` (chip; its «heads» are the category cards, not the state groups); app today
`lf-app-today-1280.txt`, `-390.txt` (rows «M-…»).

Draft convention as LF1. Element rows: 22 (above ~20: the four audit rows share one tab; split S / Z if the owner wants
smaller slices).

| id  | element                                                                                                                                                               | prototype                                       | status   | ref                                                                      | now / plan                                                                                                                                                        |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-1 | Chip «{N} qeyd» beside the input with a query: `tnum` #dcfce7 / #15803d, radius 7, padding 4px 10px, 11.5px / 700                                                     | P:2967-2968; live S                             | api-need | AN-78 (Q398 b)                                                           | now none (`StockView.tsx:515-536`: input + «Təmizlə»); app live «parsinka»: no chip                                                                               |
| S-2 | N = Σ group counts of the matching records: Quba «parsinka» 16, «anbarı» 11, «7» 5, «zzz» 0, «0,5» 0, «0.8» 0; «Bütün bağlar» «parsinka» 18                           | P:10282, P:10307; live S                        | api-need | AN-80 (Q398 b)                                                           | what N counts in the app (batch lines of the matched materials) is Q398                                                                                           |
| S-3 | Group head «{n} qeyd» stays while searching (map live «parsinka» 8 / 6 / 2)                                                                                           | P:2976                                          | api-need | AN-78 (Q398 b)                                                           | now hidden (`StockView.tsx:553` `count={query ? null : …}`, `StockGroup.tsx:39`)                                                                                  |
| S-4 | No hit: chip «0 qeyd», every group dropped, no other text                                                                                                             | P:10307; live «zzz»                             | built    | src/features/materials/components/StockView.tsx:587-592 (Q398 b, Q613 b) | now groups dropped + app-only «Axtarışa uyğun material tapılmadı.» (`StockView.tsx:539-542`)                                                                      |
| S-5 | Only spaces = no query: no chip, no «× Təmizlə»                                                                                                                       | P:10226; live « »                               | built    | src/features/materials/components/StockView.tsx:574                      | now «Təmizlə» shows for spaces (`{search && …}`, live); plan: trimmed query                                                                                       |
| S-6 | «× Təmizlə» empties the input, chip gone                                                                                                                              | P:2969; live clear                              | built    | src/features/materials/components/StockView.tsx:574-583                  | reuse                                                                                                                                                             |
| S-7 | Match «{name} {place} {raw price text}»: a place search («anbarı») finds the store records                                                                            | P:10282; live «anbarı» 11                       | api-need | AN-new-LF-3                                                              | now name, orchard, batch label «MA-№ · date» and price (`StockView.tsx:253-259`); the batch has no place (`materials/schemas.ts:185-210`)                         |
| S-8 | Upper case «PARSİNKA» finds nothing in the prototype (JS lower-case of «İ»)                                                                                           | live «PARSİNKA» 0                               | n-a      | src/features/materials/components/StockView.tsx:648                      | the app folds «I / İ / ı» (`searchKey`), a prototype defect not copied                                                                                            |
| S-9 | Category card counts do not change with the search (Quba 65 / 1 / 4)                                                                                                  | live S                                          | built    | src/features/materials/components/StockView.tsx:399                      | not measured in the app today (the cards read the summary); re-check in the build                                                                                 |
| Z-1 | «Anbarda» lists a material at 0: Test «QA-Boru · Sayım · 0 metr»; Quba Ting «Ting (nar) · 1 yer · Sayım · 0 ədəd»                                                     | P:10282, map `:197-199`; live Z                 | api-need | AN-276 (Q399 a)                                                          | now dropped (`StockView.tsx:296` `> 0`)                                                                                                                           |
| Z-2 | «Sayım» on a 0 row; «Transfer» only when the total > 0                                                                                                                | P:10301-10302                                   | built    | src/features/materials/components/StockView.tsx:366-395                  | now Transfer has no total check (0 rows never shown); plan: hide Transfer at 0                                                                                    |
| Z-3 | Only a material that has had a batch is listed (records, not the catalogue)                                                                                           | P:7506-7516                                     | api-need | AN-new-LF-4                                                              | the mock returns every catalogue material of the orchard (`mocks/materials.ts:424-428`); plan: mock rows only with batches                                        |
| Z-4 | The group count «{n} qeyd» includes the 0 rows                                                                                                                        | P:2976                                          | api-need | AN-78                                                                    | `stateCounts` from the summary                                                                                                                                    |
| Z-5 | A 0 material's place rows: the prototype shows its location rows at 0                                                                                                 | map `:197`                                      | built    | src/features/materials/components/StockView.tsx:252 (Q399 a)             | app lines are batches (Q40 a); which lines a 0 row shows is Q399                                                                                                  |
| R-1 | Operator (owner data perm 1): grey banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik lazımdırsa Sahibə müraciət edin.», only «İxrac» | P:285-287, P:16791; live R kamran@, qa-operator | n-a      | Q400 (mənbə cavablayır)                                                  | app the same (`MaterialsView.tsx:161`, live «M-12 operator callout»); the audit read the default matrix (P:7865 Operator 2), the owner data and 3.07:133 say view |
| R-2 | Baxış: banner, «İmport» + «İxrac», money shown                                                                                                                        | live R qa-baxis                                 | n-a      | IM3 rule (`docs/inventory/materials-import-anb-im3.md`)                  | not re-measured in the app today                                                                                                                                  |
| R-3 | Mühasib, Aqronom: no nav item (owner data)                                                                                                                            | live R                                          | n-a      | `3.07-materials.md:142` (Mühasib ✓ read)                                 | app: Mühasib reads (`materials/permissions.ts:3-6`), Aqronom none; backend matrix, not the owner's cfgRolePerms                                                   |
| K-1 | Bulk-price meta «{place} · {qty with a decimal comma} {unit}»: «Nar · 1-ci kvartal · 2 ədəd», «Alma · 1-ci kvartal · 30240 metr»                                      | P:4028, P:11947; live B                         | api-need | AN-new-LF-3                                                              | now «{farm} anbarı · {qty}» (`BulkPriceDialog.tsx:120-126`, az `materials.bulkPrice.store`); live app «Quba Bağı anbarı · 1465 ədəd»                              |
| K-2 | Quantity raw, no thousands space: «30240 metr», «1500 ədəd»                                                                                                           | P:11947; live B                                 | built    | src/features/materials/components/BulkPriceDialog.tsx:159                | `rawQuantity` «1465 ədəd»; reuse                                                                                                                                  |
| K-3 | Spent batch «0 kq — tam sərf olunub»; lock suffix « · KİLİDLİ: …»                                                                                                     | Q46 a; P:11946                                  | built    | src/features/materials/components/BulkPriceDialog.tsx:157-162            | reuse                                                                                                                                                             |
| K-4 | Field (sahədə) unpriced rows in the list: Quba five «Nar · 1-ci kvartal» rows                                                                                         | P:11941; live B Quba                            | api-need | AN-172                                                                   | app list = store batches only; AN-172 already asks the field rows                                                                                                 |
| K-5 | «Bütün bağlar»: dialog with every orchard's rows (520×765)                                                                                                            | live B «Bütün bağlar»                           | n-a      | OQ-2 c                                                                   | app: no «Toplu qiymət ver» there (`StockView.tsx:487` `canWrite && farmId`)                                                                                       |

## Behaviour table

| row  | input / action                  | prototype result                                                                     | P:line / live             |
| ---- | ------------------------------- | ------------------------------------------------------------------------------------ | ------------------------- |
| B-1  | no query                        | no chip; groups with their counts                                                    | lf5 S0                    |
| B-2  | «parsinka»                      | chip «16 qeyd» (#dcfce7 / #15803d 11.5px / 700) + «× Təmizlə»                        | lf5 S                     |
| B-3  | the same query again            | the same «16 qeyd»                                                                   | lf5 S (second «parsinka») |
| B-4  | «zzz» (no hit)                  | «0 qeyd», no group                                                                   | lf5 S; map `:232`         |
| B-5  | decimal «0,5» / «0.8»           | «0 qeyd» (the raw price text is «0.8 ₼/metr», shown «0,80»: no hit either way today) | lf5 S; map `:171-172`     |
| B-6  | «7» (a price)                   | «5 qeyd»                                                                             | lf5 S                     |
| B-7  | only spaces                     | no chip, no «Təmizlə»                                                                | lf5 S « »                 |
| B-8  | «× Təmizlə»                     | input empty, no chip                                                                 | lf5 S clear               |
| B-9  | «Bütün bağlar» «parsinka»       | «18 qeyd»                                                                            | lf5 S all farms           |
| B-10 | Test orchard                    | «QA-Boru» row «Sayım · 0 metr»                                                       | lf5 Z Test                |
| B-11 | Quba › Ting                     | «Ting (nar) · 1 yer · Sayım · 0 ədəd» among 4 rows                                   | lf5 Z Ting                |
| B-12 | Operator (kamran@, qa-operator) | banner, «İxrac» only                                                                 | lf5 R                     |
| B-13 | Quba «Toplu qiymət ver»         | 520×511, five rows «Nar · 1-ci kvartal · … »                                         | lf5 B Quba                |
| B-14 | Şamaxı                          | no banner, no «Toplu qiymət ver»                                                     | lf5 B Şamaxı              |
| B-15 | failed stock read               | n-a in the prototype; app `ErrorState` (unchanged)                                   | app                       |

## App today (`lf-app-today-1280.txt`)

Placeholder «material, yer və ya qiymətə görə axtar…»; «parsinka», «PARSİNKA»: no chip, group counts hidden; «zzz»:
«Axtarışa uyğun material tapılmadı.»; spaces: «Təmizlə» shown, counts «13 qeyd · 6 qeyd · 1 qeyd»; no 0 row in Quba;
bulk dialog 520×328 «Karbamid · Quba Bağı anbarı · 50 kq», «Parsinka (stolba) · Quba Bağı anbarı · 1465 ədəd»; Operator
callout and «İxrac» only.

## Not verified

- The state-group counts while searching in the prototype today (the script read the category cards); the map's live
  «8 / 6 / 2» (2026-11-06) is the source. Closed 2026-11-19 before the build: `scripts/parity/s3-lf/lf5-proto-groups.mjs`
  reads the group heads (13px / 600 «{n} qeyd» of the group cards), `out/lf5-proto-1280-groups.txt`: Quba no query
  «Sahədə işlək 52 · Anbarda 14 · Yararsız 4 qeyd»; «parsinka» chip 16 = 8 + 6 + 2 (one material row per group);
  «anbarı» 11 (Anbarda only); «7» 5; «zzz» chip 0, no group; «Bütün bağlar» «parsinka» 18 = 9 + 7 + 2.
- R-2 in the app today; S-9 in the app today. R-2 closed in the build: Baxış banner, «İxrac» only (`lf5-app-1280.txt`);
  S-9 not measured live (the cards read the summary, `StockView.tsx` category cards, no search input).

## Build (2026-11-19, commit 0c74496)

Built on the «Tövsiyəm» lines of Q398 a and Q399 a (Q398 later read as b, rebuilt 2026-12-02: see «BG5 fix round 1»
below); Q400 a source-answered
(n-a). The backend sends `hasBatches` on a stock row (AN-276, replaces AN-new-LF-4) and `place` on a batch (AN-277,
replaces AN-new-LF-3), mocked; seed: Şamaxı «Anker» counted in and all used (a priced stocktake batch at 0, no
purchase, finance record or bulk-price row). New question Q406 (the 0 row reads «0 yer» and the head does not count
it, built a). Final status per element row: built 11 (S-1 .. S-6, S-9, Z-2, Z-5, K-2, K-3), api-need 6 (S-7 AN-277,
Z-1 AN-276, Z-3 AN-276, Z-4 AN-78, K-1 AN-277, K-4 AN-172), n-a 5 (S-8, R-1 Q400 a, R-2, R-3, K-5), coming-soon 0,
deferred 0. The table above keeps the draft statuses; the code per row:

| id  | final           | where                                                                                                                                                                                       |
| --- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-1 | api-need AN-78  | Q398 b (gate BG5 G-1, 2026-12-02): no chip until the backend sends the search count (AN-78 / AN-80); the 0c74496 chip removed                                                               |
| S-2 | api-need AN-80  | Q398 b: N is the backend's; nothing counted from the shown lines                                                                                                                            |
| S-3 | api-need AN-78  | Q398 b: `StockView.tsx:602` `count={query ? null : …}`: no head count while searching, the summary's count without                                                                          |
| S-4 | built (Q613 b)  | Q398 b + Q613 default b: «zzz»: no chip, no group, the text «Axtarışa uyğun qeyd yoxdur.» (`StockView.tsx:587-592`, key `materials.stock.noMatch`)                                          |
| S-5 | built           | only spaces: no chip, no «Təmizlə», summary counts (the clear button reads the trimmed query)                                                                                               |
| S-6 | built           | «Təmizlə» empties the input, the chip goes (live B-8)                                                                                                                                       |
| S-7 | api-need AN-277 | the search reads `batch.place` (`match`, `StockView.tsx:260`): «anbarı» finds the five store materials                                                                                      |
| S-8 | n-a             | «PARSİNKA» finds the rows (`searchKey`), a prototype defect not copied                                                                                                                      |
| S-9 | built           | the category cards read the summary, not the search                                                                                                                                         |
| Z-1 | api-need AN-276 | `StockView.tsx:335` «Anbarda» lists `hasBatches` rows: Şamaxı «Anker · 0 yer · Sayım · 0 ədəd»                                                                                              |
| Z-2 | built           | `StockView.tsx:380` «Transfer» only with stock left; «Sayım» at 0                                                                                                                           |
| Z-3 | api-need AN-276 | a catalogue material never received (Şamaxı «Tros») is not listed (mock `stockRows` `hasBatches`)                                                                                           |
| Z-4 | api-need AN-78  | the head without a search is the backend count (Şamaxı «2 qeyd», the 0 row not counted; Q406)                                                                                               |
| Z-5 | built (Q399 a)  | no spent batch under a 0 row (the batches read with `state=IN_STOCK`); Q406                                                                                                                 |
| R-1 | n-a             | Q400 a: Operator banner, «İxrac» only (live)                                                                                                                                                |
| R-2 | n-a             | IM3 rule: Baxış banner, «İxrac» only (live)                                                                                                                                                 |
| R-3 | n-a             | `3.07-materials.md:142`                                                                                                                                                                     |
| K-1 | api-need AN-277 | `BulkPriceDialog.tsx:50-52` `batch.place` as sent: «Quba Bağı anbarı · 50 kq»; a sent «Nar · 1-ci kvartal» shows as is (test); key `materials.bulkPrice.store` and the `farmName` prop gone |
| K-2 | built           | `rawQuantity` «1465 ədəd»                                                                                                                                                                   |
| K-3 | built           | unchanged                                                                                                                                                                                   |
| K-4 | api-need AN-172 | the field rows in the bulk list wait for AN-172                                                                                                                                             |
| K-5 | n-a             | OQ-2 c                                                                                                                                                                                      |

Behaviour table rows → app mock result: B-1 Quba «Sahədə işlək 13 · Anbarda 6 · Yararsız 1 qeyd», no chip; B-2 / B-3
«parsinka» chip «2 qeyd» twice, «Anbarda 1 qeyd · Yararsız 1 qeyd» (the mock's field group has no Parsinka); B-4
«zzz» «0 qeyd», no group; B-5 «0,5» «0 qeyd»; B-6 «7» «1 qeyd»; B-7 spaces no chip, no «Təmizlə»; B-8 cleared; B-9
«Bütün bağlar» «parsinka» «2 qeyd»; B-10 Şamaxı «Anker 0 ədəd» with «Sayım» only; B-11 Quba has no 0 material in the
seed; B-12 Operator and Baxış banner, «İxrac»; B-13 520 × 328 «Karbamid · Quba Bağı anbarı · 50 kq», «Parsinka (stolba)
· Quba Bağı anbarı · 1465 ədəd»; B-14 Şamaxı has no unpriced batch (no banner, no button); B-15 unchanged.

Tests (seen red first, 7 of 8; the store-place guard «Quba Bağı anbarı» passed before, the frontend composed the same
text): `src/test/materialsStockLf5.test.tsx`; `materials.test.tsx` search (group count «2 qeyd», no-hit chip) and the
two bulk-price meta rows follow Q398 a and the sent place. Readers of the changed shapes: the stock rows
(`WriteOffRecordDialog` reads `useStockQuery`; finance tests green), the batches read (field-work complete modal
`stockBatchSchema` takes a subset; fieldWork tests green). Live (`node scripts/parity/s3-lf/lf5-app.mjs {1280|390}`;
`out/lf5-app-1280.txt`, `-390.txt`).

## BG5 fix round 1 (gate `docs/inventory/gates/bg5-materials-tara.md` G-1, G-3; 2026-12-02)

Q398's accepted answer is b (blank «Cavab:», Default b, Tövsiyəm b, `docs/questions/open-2026-11-23.md:813-835`), so
S-1 .. S-4 were rebuilt from a to b; the two tables above now carry the b statuses and today's line refs (G-3).

| row  | input / action | expected (Q398 b)                                                | source                 |
| ---- | -------------- | ---------------------------------------------------------------- | ---------------------- |
| B-2b | «parsinka»     | matching rows, «× Təmizlə», no chip, group heads without a count | Q398 b; AN-78 / AN-80  |
| B-4b | «zzz» (no hit) | no chip, no group, «Axtarışa uyğun qeyd yoxdur.»                 | Q398 b; Q613 default b |
| B-7  | only spaces    | unchanged: no chip, no «Təmizlə», summary counts                 | P:10226                |
| B-1  | no query       | unchanged: the summary's counts on the heads                     | AN-78                  |

Tests (red on the Q398 a code, green after): `materialsStockLf5.test.tsx` «S-1 S-2 S-3 (b)», «S-4 (b, Q613 default)»,
S-7; `materials.test.tsx` «search filters …»; `contractBW8h1.test.tsx` H1-18 «anbarı». Moot with b: gate G-2 (a 0 row
counted «0 qeyd»).

Differences left: the app's lines are batches (Q40 a), so its counts are not the prototype's merged records; the 0 row
reads «0 yer» and is not in the head count (Q406); field rows in the bulk list (AN-172); the 390 search bar wrap with
the chip not measured for a horizontal scroll.
