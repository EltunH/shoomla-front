# Inventory: land - «Bağlar & Torpaq» list: «Meyvə · Sort», variety band, per-group paging (S3 B12b)

Status: complete
Split 2026-11-12 from the B12 draft (docs/inventory/drafts/land-list-b12.md, renamed to this file); B12a (I-1 .. I-9)
is docs/inventory/land-list-b12a.md.
Gate: docs/inventory/gates/land-list-b12b.md (round 1 fail: G-1, G-2, G-5 fixed `5f81d9b`, G-3, G-4, G-8 fixed, G-6 / G-7 kept;
round 2 pass)
Scope: audit `docs/AUDIT_2026-11-03.md` LND-08 (per-group paging), LND-10 («Meyvə · Sort» column and variety band);
status draft `docs/inventory/drafts/A4-group-b-status.md` item 13.
Prototype: P:777-817 (desktop ledger), P:819-851 (phone cards), P:10595 (`kvSortsL`), P:10866-10878 (rows),
P:10869-10871 (band), P:10904-10911 (sections, groups, paging), P:7531 `_pgBudget`, P:7952 `sortColorOf`, P:16981
(`ledgerSections:T(…)`, terminology). Map: `wiki/prototype/Land Orchards Logic.md` §6.1, §6.2, §6.3. API: AN-41
(sorts on the list), AN-40 (colours), AN-19 (band runs), AN-157 (server paging, optional, stays open).

## Live runs (2026-11-12)

Prototype, owner data `agri-data-2026-11-03.json`, Sahib:

- `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b12/list-proto.mjs 1280` and `… 390` (session 8; every orchard: ledger
  header, group headers, first rows with the band, paging clicks on QA-SEZON, «Bütün bağlar», back to QA-SEZON).
  Output: `scripts/parity/s3-b12/out/proto-1280.txt`, `proto-390.txt`. `roles-proto.mjs 1280` (qa-aqronom,
  qa-muhasib, qa-baxis click «Göstər», no reject toast): `out/roles-proto-1280.txt`. `zero-proto.mjs`:
  `out/zero-proto.txt`.
- Geometry (this session): `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b12/sort-geo.mjs proto 1280 x "Quba Bağı"
"QA-SEZON"` and `… proto 390 …`. Output: `out/sort-proto-1280.txt`, `out/sort-proto-390.txt`.

App before the slice (`node scripts/parity/s3-b12/list-app.mjs 1280 sahib`, `… 390 sahib`; `out/app-before-b12b-1280.txt`,
`out/app-before-b12b-390.txt`): head «MEYVƏ», cell «Alma» only, no band, no paging button, every parcel shown.

Prototype geometry (measured): desktop cell 2 is 225 × 27 at 1280: text line 225 × 15 at (0, 0), `nowrap` / `hidden`
/ `ellipsis`, 12px / 400 line height normal; «{product} ·» #94a3b8, the sorts #475569; band at (0, 20) 225 × 7,
radius 4, border 1px #eef2f6, margin-top 5, segments `flex:{rows} 1 0`. Phone card (362 wide, 390): label row with
the tile at (16, 14) 330 × 34; «{product} · {sorts}» 11.5px / 400 #64748b; band at (16, 58) 330 × 8, radius 4, border
1px #eef2f6, margin 10px 0 9px. Header «MEYVƏ · SORT» 10.5px / 700 #94a3b8 uppercase, letter-spacing 0.42px. Paging
button desktop 146 × 44 («Göstər — 5 kvartal»), 12.5px / 600 #334155, radius 9, border 1px #e2e8f0, #fff, padding 0
16px, in a 61 px high wrapper (padding 8px 16px, bottom border 1px #f1f5f9, centred); phone 362 × 44, 13px / 600,
radius 10, padding 0 14px, margin-bottom 9, no wrapper.

## Elements

| id   | element                                                                                                                                                                                                                                                                                                                                                                                                   | prototype                    | status | where / why (app)                                                                                                                                                                                                                 |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-10 | ledger header «MEYVƏ · SORT» (10.5px / 700 #94a3b8 uppercase .04em, like the other heads)                                                                                                                                                                                                                                                                                                                 | P:780                        | built  | src/features/land/components/ParcelTable.tsx:65 header «Meyvə · Sort» (`land.columns.product`), column 2 at 504 + 225 like the prototype grid (live 1280)                                                                         |
| I-11 | desktop cell «{product} ·» #94a3b8 then the live sorts «Fuji, Rozblov, Golden» 12px #475569, one line, ellipsis; «—» when no sort has a live tree (live: «Nar · —», QA-SEZON 4-cü .. 10-cu «Alma · —»). Sorts = sorts of the kvartal's plantings with live trees > 0, in planting record order (an edited record moves last, P:7395-7396; app: creation order, owner Q101 open, default a), no duplicates | P:801-802, P:10595, P:10873  | built  | src/features/land/components/ParcelTable.tsx:133 «{fruit} ·» `text-subtle` + `liveVarieties` `text-ink-3` 12px, truncate, «—» when empty; mock `parcelVarietyOverlay` (src/mocks/plantings.ts); AN-41                             |
| I-12 | desktop variety band under the cell: 7px, radius 4, border 1px #eef2f6, margin-top 5, overflow hidden; one segment per run of equal colour, `flex:{rows} 1 0`; each planting in planting order paints its range rows in its sort colour (later plantings overwrite, dead plantings included), rows without a planting #e2e8f0. Live 225 × 7 at 1280; Quba 1-ci 11 runs, QA-SEZON 3-cü 12 / 1 / 87 grey    | P:803, P:10869-10871, P:7952 | built  | src/features/land/components/VarietyBand.tsx:17 one segment per backend run, `flex:{rows} 1 0`, null colour `bg-border`; desktop 225 × 7 mt 5 (ParcelTable.tsx:138); border `hairline` #eef2f7 (kept nit, B12a G-4); AN-19, AN-40 |
| I-13 | phone card second line «{product} · {sorts}» 11.5px #64748b ellipsis (live «Alma · Fuji, Rozblov, Golden», «Üzüm · Bayanşirə»)                                                                                                                                                                                                                                                                            | P:836                        | built  | src/features/land/components/ParcelCardList.tsx:45 «{fruit} · {sorts}» 11.5px `text-muted`, truncate                                                                                                                              |
| I-14 | phone variety band: 8px, radius 4, border 1px #eef2f6, margin 10px 0 9px, same runs (live 330 × 8 at 390)                                                                                                                                                                                                                                                                                                 | P:839                        | built  | src/features/land/components/ParcelCardList.tsx:51 band 330 × 8, mt 10, chips 9 under it (live: band at (16, 58), chips at (16, 75) on both sides)                                                                                |
| I-15 | paging budget `_pgBudget(lens, keys, lgOver, 10, 25)`: groups in order (orchards, then fruit groups); B = 25; a group's limit = its override when set, else min(10, B) while B ≥ 3, else 0; shown = min(n, limit); B −= shown. Same at 1280 and 390 (live)                                                                                                                                                | P:7531, P:10905-10906        | built  | src/features/land/parcelGroups.ts:30 `pageGroups` (budget 25, first 10, limit 0 below 3), used in ParcelList.tsx:93 for both layouts                                                                                              |
| I-16 | «Göstər — {more} kvartal» when a group shows 0 (live QA-SEZON: Şaftalı, Qoz-fındıq «Göstər — 5 kvartal», Albalı «Göstər — 4 kvartal»)                                                                                                                                                                                                                                                                     | P:10909, P:813, P:848        | built  | src/features/land/components/GroupMoreButton.tsx:24 `land.paging.show` when the group shows 0                                                                                                                                     |
| I-17 | «Daha {min(25, more)} kvartal göstər ({more} qalıb)» when a group is cut after ≥ 1 row (live «Bütün bağlar»: QA-SEZON Armud 4 of 6 «Daha 2 kvartal göstər (2 qalıb)»)                                                                                                                                                                                                                                     | P:10909                      | built  | src/features/land/components/GroupMoreButton.tsx:24 `land.paging.more` with min(25, more)                                                                                                                                         |
| I-18 | desktop button: in a row padding 8px 16px, bottom border #f1f5f9, centred; button min-height 44, #fff, border #e2e8f0, radius 9, padding 0 16px, 12.5px / 600 #334155 (live 146 × 44 «Göstər — 5 kvartal», 216 × 44 «Daha 2 …»); phone: full width, radius 10, padding 0 14px, 13px / 600, margin 0 0 9px (live 362 × 44)                                                                                 | P:813, P:848                 | built  | src/features/land/components/ParcelTable.tsx:165 row `px-4 py-2` + bottom divider, button 146 × 44 12.5px / 600 radius 9 (live equal); phone ParcelCardList.tsx:120 362 × 44 13px radius 10 mb 9 (live equal)                     |
| I-19 | click: override for that group = shown + 25 (key orchard + fruit); only that group changes; the override is kept across an orchard switch (live QA-SEZON → «Bütün bağlar» → Quba → QA-SEZON: still open); a view role may click (live qa-aqronom, qa-muhasib, qa-baxis: opens, no reject toast); the button text follows the terminology («Göstər — 5 parsel», code read P:16981)                         | P:10910, P:16981             | built  | src/features/land/store/useLandPagingStore.ts:14 override = shown + 25 per `{farmId}                                                                                                                                              | {productId}`, kept across orchard switches, cleared on sign-out (Q100 open, default a applied); no role check; term from `useTerm` |
| I-20 | no list-wide «more»: the prototype pages over the whole kvartal list only per group                                                                                                                                                                                                                                                                                                                       | P:10904-10911                | built  | src/features/land/components/ParcelList.tsx:41 `useAllParcelsQuery` (every page); the list-wide «Daha çox göstər» is gone                                                                                                         |
| I-21 | phone fruit heading margin 2px 2px 9px, later headings 20px on top (gate G-2)                                                                                                                                                                                                                                                                                                                             | P:10886                      | built  | src/features/land/components/ParcelCardList.tsx:91 `mt-5` from the second group                                                                                                                                                   |

12 rows. Out of B12b and left as they are: the «Bütün bağlar» ledger and its cross-orchard budget (LND-07, B13; the
app keeps its notice), the sort finder and the terminology toggle (LND-13), «Ağac» planted vs capacity (LND-11, Q13),
the row area decimal dot «3.9» against the app «3,9» (seen outside B12, not inventoried here).

## Behaviour table

Expected app values are the backend's answer through the mock (the frontend formats only). «live» = measured with the
scripts above; «code» = read from the P:line, not seen live.

| id    | input / action                                                         | prototype result                                                                                                                                                                                       | P:line                | app expected                                                                                                                                                                                                                              |
| ----- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-12  | sorts per kvartal                                                      | live Quba: 1-ci «Alma · Fuji, Rozblov, Golden», 2-ci «Alma · Golden, Gala, Fuji», Şaftalı 1-ci «Cresthaven, Redhaven», Nar 1-ci «Nar · —»                                                              | P:10595, P:10873      | f1k1 «Alma · Golden, Fuji, Rozblov» (e1, e2, e3 order), f1k2 «Alma · Golden, Gala», f1k3 «Alma · Golden, Fuji», f1k4 «Şaftalı · Cresthaven, Redhaven», f2k3 «Alma · Golden» (two plantings, one sort), f2k4 «Alma · —»; desktop and phone |
| B-13  | band runs                                                              | live Quba 1-ci (84 rows): 9 / 1 / 9 / 1 / 9 / 1 / 9 / 1 / 23 / 12 / 9; QA-SEZON 3-cü (100 rows): 12 / 1 / 87 grey #e2e8f0; a kvartal with no planting one grey run (Nar 1-ci, QA-SEZON 4-cü)           | P:10869-10871         | f1k1: Golden 9, Rozblov 1, Golden 9, Rozblov 1, Golden 9, Rozblov 1, Golden 9, Rozblov 1, Golden 19, Fuji 16, Golden 9; f2k4: one grey run of 20; colours = the variety `color`, a run without colour #e2e8f0                             |
| B-14  | a planting with no live tree left                                      | code: its sort is left out of the sorts text (P:10595) but its rows keep the sort colour on the band (P:10869); not in the owner data                                                                  | P:10595, P:10869      | sezon@ «Sezon Bağı» 1-ci kvartal (seed S-5): «Alma · Golden»; band Golden 12, Fuji 4 (all lost), grey 4                                                                                                                                   |
| B-15  | long sorts text                                                        | code: one line, ellipsis (desktop and phone)                                                                                                                                                           | P:802, P:836          | one line with ellipsis; no `title` (the prototype has none)                                                                                                                                                                               |
| B-16  | ≤ 25 kvartals, every group ≤ 10                                        | live Quba (8): every row, no paging button                                                                                                                                                             | P:7531                | Quba (4), Şamaxı (4): every row, no button                                                                                                                                                                                                |
| B-17  | a group of exactly 10                                                  | live QA-SEZON Alma 10: 10 rows, no button                                                                                                                                                              | P:7531, P:10907       | «Sezon Bağı» Alma 10: 10 rows, no button                                                                                                                                                                                                  |
| B-18  | QA-SEZON open (38 kvartals: 10, 6, 8, 5, 5, 4), 1280 and 390           | live, both widths: Alma 10, Armud 6, Gilas 8 (budget 25 → 1), Şaftalı «Göstər — 5 kvartal», Qoz-fındıq «Göstər — 5 kvartal», Albalı «Göstər — 4 kvartal»                                               | P:7531, P:10906-10909 | «Sezon Bağı», the same counts and texts                                                                                                                                                                                                   |
| B-19  | click «Göstər — 5 kvartal» (Şaftalı), then the next two buttons        | live: Şaftalı 5, others unchanged; then Qoz-fındıq 5; then Albalı 4; no button left                                                                                                                    | P:10910               | the same; one click opens one group only                                                                                                                                                                                                  |
| B-20  | a group cut after ≥ 1 row, click «Daha {k} kvartal göstər ({k} qalıb)» | live «Bütün bağlar» Armud 4 of 6: «Daha 2 kvartal göstər (2 qalıb)» → 6 rows, no button                                                                                                                | P:10909-10910         | «Böyük Bağ» (term «Parsel») Alma 40 → 10 rows and «Daha 25 parsel göstər (30 qalıb)»; the step to «Daha 5 parsel göstər (5 qalıb)» → 40 rows, no button                                                                                   |
| B-21  | a group with more ≥ 25 after the first 10                              | code: «Daha 25 kvartal göstər ({more} qalıb)», a click shows 25 more, then «Daha {rest} …»; not reachable in the owner data                                                                            | P:10909-10910         | «Böyük Bağ» Alma: «Daha 25 parsel göstər (30 qalıb)» → 35 rows and «Daha 5 parsel göstər (5 qalıb)» → 40                                                                                                                                  |
| B-21b | an override larger than the budget left                                | code: B −= shown can go below 0, so every later group without an override shows 0 (limit 0 while B < 3); not reachable in one orchard of the owner data                                                | P:7531                | «Böyük Bağ» Armud 3: 3 rows at first (budget 15 left), «Göstər — 3 parsel» after the Alma click (budget 25 − 35 < 3)                                                                                                                      |
| B-22  | open a group, switch orchard and come back                             | live: the opened groups stay open (QA-SEZON → «Bütün bağlar» → Quba → QA-SEZON)                                                                                                                        | P:10905, P:10910      | the same within the session (key orchard + product); after a page reload or a sign-out they are closed again (OQ-B12-2 default)                                                                                                           |
| B-23  | view role clicks «Göstər»                                              | live qa-aqronom, qa-muhasib, qa-baxis: the group opens, no reject toast (paging is UI state, not a write)                                                                                              | P:10910               | the same for every role that sees the list (no role check on the button); live with `sezonbaxis@` (Viewer of «Sezon Bağı», gate G-5)                                                                                                      |
| B-24  | double click on «Göstər — 5 kvartal»                                   | live (gate G-3): the first click opens Şaftalı (5); the second lands on the first Şaftalı row, now under the pointer, and opens that kvartal (QA-SEZON › Şaftalı bağı › 1-ci kvartal), at 1280 and 390 | P:10910               | 390: the same (the card under the pointer opens, `/orchards/f4k25`); 1280: the list stays (Şaftalı 5, Qoz-fındıq «Göstər — 5 kvartal») because a desktop row opens only from its name (audit LND-31, not B12b)                            |
| B-25  | more than one backend page of active parcels in one orchard            | code: the prototype pages the whole list per group only (no list-wide «more»)                                                                                                                          | P:10904-10911         | no global «Daha çox göstər»; the list reads every page (`landApi.allParcels`) and the budget runs over all of them (test: pages of 20 → «Sezon Bağı» still shows Albalı «Göstər — 4 kvartal»)                                             |
| B-26  | a failed list read                                                     | n-a: the prototype reads local data                                                                                                                                                                    | -                     | the existing ErrorState with retry (sorts and band ride on the list read, no second read)                                                                                                                                                 |
| B-27  | loading                                                                | n-a                                                                                                                                                                                                    | -                     | the existing skeleton                                                                                                                                                                                                                     |

## Decisions (from the sources, not owner questions)

- Sorts and band runs ride on the list item (`liveVarieties`, `varietyBand`; AN-41, AN-19, AN-40), computed by the
  backend (mock: `parcelVarietyOverlay`, src/mocks/plantings.ts); the frontend joins the names and draws one segment per
  run with `flex-grow` = the run's row count.
- The paging budget is UI state in the app over the full list (map «What the app gets»: «paging budget (or server
  paging)» may stay in the app). AN-157 (server per-group paging) stays open for orchards too large to read whole.
- OQ-B12-2 (builder default, filed for the owner as Q100): opened groups stay open for the session per orchard +
  product (a zustand store, like the journal view), closed again after a page reload or a sign-out.

## Seed (MSW, rule 5)

- S-2 / S-6: new demo login `sezon@shoomla.az` (Owner), orchards outside FARMS like yeni@'s Test Bağı, so no other
  module's seed or total changes: «Sezon Bağı» f4 with QA-SEZON's groups Alma 10, Armud 6, Gilas 8, Şaftalı 5,
  Qoz-fındıq 5, Albalı 4 (38 parcels), every parcel owned (B12a B-4 «Mülkiyyət 100% · İcarə 0%» runs live).
- S-3 / S-4: «Böyük Bağ» f5 (term «Parsel»): Alma 40, Armud 3.
- S-5: f4k1 plantings e-s1 Golden rows 1-12, e-s2 Fuji rows 13-16 with every tree lost (ls-s2-1, 120).
- S-7: `GET /v1/parcels` items carry `liveVarieties` and `varietyBand` (src/mocks/handlers/land.ts).

## Own live run (2026-11-12, after the build)

`node scripts/parity/s3-b12/sort-geo.mjs app 1280 sahib "Quba Bağı" "Şamaxı Bağı"` (`out/sort2-app-1280.txt`), `… app 390
sahib "Quba Bağı"` (`out/sort2-app-390.txt`), `… app 1280 sezon "Sezon Bağı" "Böyük Bağ" --click=Göstər,Daha` and
`… app 390 sezon "Sezon Bağı" --click=Göstər` (`out/sort-app-sezon-*.txt`), against `out/sort2-proto-1280.txt` /
`out/sort2-proto-390.txt` / `out/sort-proto-*.txt`:

- Header cell: «MEYVƏ · SORT» 10.5px / 700 #94a3b8, ls 0.42px, uppercase, text at x 504 on both sides (before: 477).
- Desktop cell: text 225 × 15, nowrap / hidden / ellipsis, «{fruit} ·» #94a3b8 and the sorts #475569 12px / 400; band
  225 × 7 at 20 px under the text top, radius 4, border 1px, mt 5 (prototype 225 × 7, (0, 20)). Border #eef2f7
  against #eef2f6 (the `hairline` token, kept nit B12a G-4).
- Phone card: line 2 11.5px / 400 #64748b one text; band at (16, 58) 330 × 8, radius 4; chips row at (16, 75) on both
  sides.
- Paging: «Sezon Bağı» Alma 10 (no button), Armud 6, Gilas 8, «Göstər — 5 kvartal», «Göstər — 5 kvartal», «Göstər — 4
  kvartal» at 1280 and 390 (= prototype QA-SEZON); one click opens Şaftalı only (29 rows shown). «Böyük Bağ»: Alma 10
  - «Daha 25 parsel göstər (30 qalıb)», Armud 3 → click → Alma 35 + «Daha 5 parsel göstər (5 qalıb)», Armud «Göstər — 3
    parsel» → click → 40. Buttons: desktop 146 × 44 at x 685 (prototype 146 × 44 at x 685), 12.5px / 600 #334155, radius
    9, border 1px #e2e8f0, padding 0 16px; phone 362 × 44, 13px / 600, radius 10, padding 0 14px, mb 9 (equal).
- Sorts and runs on every Quba / Şamaxı row equal the behaviour table (B-12, B-13).

Observed outside B12b (older than this slice, no B12b row; follow-up F-B12-2 in `task_plan.md`): (1) in the
`border-collapse` ledger the 1px group header bottom line and the first row's top line merge, so every group boundary is
1 px shorter than the prototype (later header 36 against 41 plus the row above 57 against 53: 93 against 94; the paging
row 65 against 61 for the same reason); (2) the phone card chips row is 20 px high against 18 (card 109 against 107).

## Gate round 1 fixes (docs/inventory/gates/land-list-b12b.md)

- G-1 (bug): planting writes now refresh the land list: `useInvalidateFarmPlantings`
  (src/features/plantings/api/usePlantingMutations.ts) also invalidates `landKeys.parcels(farmId)`; test «gate G-1 …»
  seen red first.
- G-2 (bug): phone fruit headings after the first get `mt-5` (margin 20px 2px 9px, P:10886) in ParcelCardList.tsx;
  test «gate G-2 …» seen red first. Element row I-21 below.
- G-3 (risk): B-24 rewritten with the live result on both sides (doc only).
- G-4 (risk): «first planted first» replaced by the planting record order in AN-41, `schemas.ts`, the mock comment and
  I-11; the «edited record moves last» behaviour filed as owner Q101 (default a: creation order).
- G-5 (risk): new demo login `sezonbaxis@` (Viewer of «Sezon Bağı» / «Böyük Bağ»); B-23 test uses it (seen red: no
  such user).
- G-6, G-7 (nits): kept; G-6 is follow-up F-B12-2, G-7 the `hairline` token (B12a G-4).
- G-8 (nit): English paging strings without a plural: «Show — {term}: {count}», «Show {step} more ({count} left)».

## Not verified live

- «Daha 25 kvartal göstər ({more} qalıb)» and B-21b (no group > 35 and no override past the budget inside one orchard
  in the owner data; code P:7531, P:10909).
- The terminology word in the paging buttons with «Parsel» (code P:16981).
- Opened groups after a page reload in the prototype (state in memory only, P:7595 per the gate); a planting with no
  live tree on the band (B-14).
