# Inventory: land - kvartal detail field grid cells and the lease basis (S3 B15a)

Status: complete
Scope: slice B15a of `docs/inventory/drafts/land-detail-cells.md` (S3 B15, split 2026-11-14): audit LND-05 (annual
fee basis, contract-area mismatch warning) and LND-16 («Sıxlıq · bar ili», «Bu sezon su», «Yaradan», water source
from the lakes that list the kvartal); carried in from land-all-detail I-11 and gate land-lease-term:57 (cell order).
Depends on slice B14d (built before B15: Aqronom reads the land detail, owner answer LND-27,
`docs/OWNER_QUESTIONS_2026-11-03.md:438`, `task_plan.md:567-573`).
Prototype: P:545-564 (markup), P:10680-10705 (logic), P:7241 and P:7284-7286 (density, bearing year), P:7974
(`dateAz`). Maps: `wiki/prototype/Land Kvartal Detail Logic.md` §2.1; `wiki/prototype/Land Tenure Archive Logic.md` §2.
Gate: docs/inventory/gates/land-b14d-b15.md (one group gate for B14d and B15a .. B15d, repo `CLAUDE.md` «Group run
order», `docs/process/PARITY_GATE.md` «Round limit» 8)
API: AN-127, AN-44, AN-132, AN-130, AN-178 (Aqronom reads, B14d), AN-22 («Bütün bağlar» parcel read); new AN-179
(lease basis and mismatch), AN-180 (water sources), AN-181 (this-season water). Every figure (density, bearing year,
hours, count, season start, annual amount, its basis and area, mismatch) comes from the backend; the app only formats.

«to build» marks a row the slice builds; it becomes `built` with its `path:line` when built (the guard accepts only
built / coming-soon / api-need / deferred / n-a once the file leaves `drafts/`).

## Live runs (confirmed 2026-11-14)

Scripts and outputs in `scripts/parity/s3-b15/` and `scripts/parity/s3-b15/out/`; owner data
`agri-data-2026-11-03.json` (`SHOOMLA_OWNER_DATA`); prototype http://127.0.0.1:8090, app http://localhost:5173 (MSW).

- Prototype, Sahib: `node cells-proto.mjs 1280 all` → `out/confirm-proto-all-1280.txt`; `… 390 all` →
  `out/confirm-proto-all-390.txt` (the 390 run stops in the timeline part, as on 2026-11-13; its cells part is complete
  except QA-SEZON «Albalı bağı · 4-cü» and «Qoz-fındıq bağı · 1-ci», whose phone cards the script does not find).
- Prototype, «Bütün bağlar» and roles: `node cells-proto-extra.mjs 1280 allfarms` → `out/confirm-extra-allfarms-1280.txt`
  (header stays «Bütün bağlar» on every step; the detail is opened from the list row: the header search switches the
  scope to the hit's orchard, `out/confirm-extra-1280.txt` «A … header: agri Quba Bağı»); `… 390 all` →
  `out/confirm-extra-390.txt`; `node water-roles-proto.mjs 1280` → `out/confirm-water-roles-1280.txt` (Mühasib, Aqronom,
  Baxış on QA-SEZON «Alma bağı · 2-ci kvartal»).
- App before the slice: `node cells-app.mjs 1280` / `390` → `out/confirm-app-1280.txt`, `out/confirm-app-390.txt`
  (identical to the 2026-11-13 outputs, `diff` empty). Mock answers: `node mock-probe.mjs` → `out/confirm-mock-probe.txt`
  (the parcel, tenure, lease-schedule, lakes, parcel-summary reads of f1k1 .. f2k4).

### Prototype, measured

| what                  | 1280                                                                                                                                                    | 390                                   | check                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------- |
| field grid            | 445 wide at 285,281, columns 214.5 / 214.5, gap 12 / 16                                                                                                 | 324 wide at 33,318, columns 154 / 154 | confirmed (proto-all C1 cells)                 |
| cell label / value    | 11px / 400 #94a3b8; 13px / 600 #0f172a, margin-top 2                                                                                                    | the same                              | confirmed                                      |
| cell order            | Sortlar, Ölçü, Seksiya, Aralıq, Sıxlıq · bar ili, Mülkiyyət, Başlanğıc nöqtəsi, [İcarə şərtləri], [Su mənbəyi], [Bu sezon su], Suvarma, Yaradan         | the same                              | confirmed (every C … cells line)               |
| «Bu sezon su»         | button title «Göllər bölməsinə keç», transparent, no border, padding 0, pointer, left aligned, 188×31; hours 13px / 600 #0369a1; sub 11px #64748b, mt 1 | button 154×45, sub wraps (154×28)     | confirmed                                      |
| contract-area warning | margin-top 6, 12px / 400 #92400e, line 18px, #fffbeb, border #fde68a, radius 8, padding 7px 10px; 215×124                                               | 154×178                               | confirmed (C-QA2 1280, QA-SEZON Alma 2 at 390) |
| scroll width          | 1280 / 1280                                                                                                                                             | 390 / 390                             | confirmed                                      |

### Prototype, observed

- Confirmed: «Alma bağı · 1-ci kvartal» «~1515 ağac/ha · bar ili: 2020», «Su mənbəyi QA-Göl», «Bu sezon su» «7 saat» /
  «3 suvarma · sezon 08.07.2026-dən», «Yaradan —». «Alma bağı · 4-cü kvartal» «~5682 ağac/ha · bar ili: 2028» (no
  thousands space), «Yaradan Elçin Şəfa · 06.07.2026 15:05», no «Su mənbəyi» (its `waterSrc` is the demo key «g1»,
  `out/data-probe.txt:5`; only user lakes count, P:10696). «Nar bağı · 1-ci» and QA-SEZON «Albalı bağı · 4-cü»
  «~877 ağac/ha · bar ili: əkmə yoxdur». QA-SEZON «Alma bağı · 3-cü» «bar ili: 2021» (owner override). Quba «Alma
  bağı · 2-ci / 3-cü» «Su mənbəyi Testtttt»; 3-cü «1 saat» / «1 suvarma · sezon 08.07.2026-dən»; QA-SEZON 2-ci «6 saat»
  / «1 suvarma · sezon 01.01.2026-dən».
- Added: QA-SEZON «Alma bağı · 2-ci / 3-cü» «Su mənbəyi QA-S Göl Şimal»; «Alma bağı · 4-cü» lease
  «1200 ₼/ha/il · illik ≈ 144 ₼ (sistem 0,12 ha) · İllik · müqavilə: — → 6 İyul 2026» (the fee is the raw string, no
  thousands space, P:10689); Şamaxı «Üzüm bağı · 1-ci» «95 ₼/ha/il · illik ≈ 506 ₼ (sistem 5,33 ha)», «2-ci» «80 ₼/ha/il ·
  illik ≈ 177 ₼ (sistem 2,21 ha) · Rüblük».
- Lease (LND-05), confirmed: «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: — → 1 Mart 2031»; «110
  ₼/ha/il · illik ≈ 202 ₼ (sistem 1,84 ha) · …»; QA-SEZON «120,5 ₼/ha/il · illik ≈ 590 ₼ (müqavilə 4,9 ha) · Rüblük · …»
  with the warning «Müqavilədəki sahə (4,9 ha) sistemin hesabladığından (4,70 ha) fərqlidir — icarə müqavilə ilə
  hesablanır; cərgə/uzunluq məlumatını və ya müqaviləni yoxlayın.»; «Qoz-fındıq bağı · 1-ci» «(müqavilə 10,8 ha)», no
  warning.
- «Bu sezon su» click, confirmed: Sahib → «Suvarma & Göllər», «Jurnal» tab ink #0f172a, header orchard unchanged.
  Added (`out/confirm-water-roles-1280.txt`): qa-aqronom and qa-baxis → «Suvarma & Göllər» with the read-only banner;
  qa-muhasib (no «Suvarma & Göllər» in his menu) → «İdarə paneli».
- Added, «Bütün bağlar» (`out/confirm-extra-allfarms-1280.txt`, `out/confirm-extra-390.txt`): header «Bütün bağlar»
  held; Quba «Alma 1-ci», QA-SEZON «Alma 2-ci» and Quba «Alma 4-cü» show the same cells, values and warning as under
  their own orchard; no read-only banner.
- Added, Aqronom (`out/confirm-extra-1280.txt` «B»): qa-aqronom opens QA-SEZON «Alma bağı · 1-ci kvartal» from the
  list row; banner, every cell («Sıxlıq · bar ili ~2381 ağac/ha · bar ili: 2021», «Su mənbəyi QA-S Göl Şimal»,
  «Yaradan Elçin Şəfa · 21.10.2026 14:44»), the same as qa-baxis and qa-muhasib.

### App before the slice, measured (confirmed: `out/confirm-app-1280.txt` = `out/out-app-1280.txt`)

| what         | 1280                                                                                                                                                                                                     | 390                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| field grid   | `dl` 445 wide at 285,281, columns 214.5 / 214.5, gap 12 / 16; label 11px / 400 #94a3b8, value 13px / 600 #0f172a mt 2                                                                                    | 324 wide at 33,318, columns 154 / 154 |
| cells        | Sortlar, Ölçü, Seksiya, Aralıq, Mülkiyyət, Başlanğıc nöqtəsi, [İcarə şərtləri], Suvarma, [Su mənbəyi]; no «Sıxlıq · bar ili», «Bu sezon su», «Yaradan»                                                   | the same                              |
| lease value  | f1k2 «120 ₼/ha/il · illik 475,20 ₼ · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031», f1k3 «110 ₼/ha/il · illik 202,31 ₼ · …», f2k2 «— haqq qeyd olunmayıb · — · müqavilə: 10 Yanvar 2022 → 10 Yanvar 2027» | the same                              |
| water source | «Göl №1» from `parcel.lakeId` only (f1k1, f1k2; mock lakes carry no served-parcel list, `out/confirm-mock-probe.txt` «f1 lakes»)                                                                         | the same                              |
| scroll width | 1280 / 1280                                                                                                                                                                                              | 390 / 390                             |

Correction to the draft: f1k4 is a Şaftalı kvartal (`prd-f1-saftali`, mock-probe), and the Şamaxı seed has f2k4 (Alma,
no planting: parcel-summary `liveTrees 0`, `matureFrom null`).

### App after the slice (2026-11-14, build B15a)

`node scripts/parity/s3-b15/cells-app-b15a.mjs 1280` / `390` (`out/b15a-app-1280.txt`, `out/b15a-app-390.txt`): grid
445 at 285,281 (1280) and 324 at 33,318 with 154 / 154 (390), the prototype's; the cells in the prototype order; «Bu
sezon su» link 188×31 (1280) and 154×45 (390), hours 13px / 600 #0369a1, sub 11px #64748b mt 1, title «Göllər
bölməsinə keç», pointer, start aligned, click → `/irrigation`; the warning 215×124 (1280) and 154×178 (390), 12px / 400
#92400e on #fffbeb, border 1px #fde68a, radius 8, padding 7px 10px, mt 6, line 18; scroll 1280 / 1280, 390 / 390. The
first run measured the link 215 wide (full cell): fixed with `w-fit` (test red first). Mühasib reads «Bu sezon su» as
text (Q115 b). Mock values (now facts): f1k1 «~1 515 · bar ili: 2020», «Göl №1, Göl №2»; f1k2 «2027» (override), «4
saat» / «1 suvarma · sezon 01.01.2026-dən», «illik ≈ 475 ₼ (sistem 3,96 ha)»; f1k3 «Göl №2», «illik ≈ 202 ₼ (sistem
1,84 ha)»; f2k1 «~3 333 · bar ili: 2019», «illik ≈ 532 ₼ (müqavilə 5,6 ha)» with the warning «(5,6 ha) … (5,33 ha)»;
f2k4 «~1 250 · bar ili: əkmə yoxdur». Tests `src/test/landDetailCellsA.test.tsx` (28: 25 seen red before the code,
B-14 and B-15 already right, the cancelled-irrigation case written after the mock filter); `land.test.tsx` lease text
updated to the new form.

## Elements

| id   | element                                                                                                                                          | prototype                         | status | where / why                                                                                                                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | cell order … Aralıq, Sıxlıq · bar ili, Mülkiyyət, Başlanğıc nöqtəsi, [İcarə şərtləri], [Su mənbəyi], [Bu sezon su], Suvarma, Yaradan             | P:545-564                         | built  | src/features/land/components/ParcelAttributes.tsx:215-224 (density after Aralıq), :236-260 (Su mənbəyi, Bu sezon su, Suvarma, Yaradan after the lease cell); test landDetailCellsA B-1, B-7                                                          |
| I-2  | «Sıxlıq · bar ili»: «~{density} ağac/ha · bar ili: {year}»; «—» without a density; «əkmə yoxdur» without a planting                              | P:550, P:10683, P:7241            | built  | src/features/land/components/ParcelAttributes.tsx:216; mock `densityPerHa` on the parcel read src/mocks/handlers/land.ts:155 (AN-127 stays open for the backend); «~1 515» in the app number format                                                  |
| I-3  | bearing year: the Sahib's override when set, else the earliest planting year + 2                                                                 | P:7284-7286                       | built  | src/features/land/components/ParcelAttributes.tsx:216 (`matureFrom`, «əkmə yoxdur» when null); mock src/mocks/handlers/land.ts:155 from `maturityOf` with the overrides (AN-44 open)                                                                 |
| I-4  | «Yaradan»: «{who} · DD.MM.YYYY HH:MM», «—» for records without a creator                                                                         | P:563, P:10705                    | built  | src/features/land/components/ParcelAttributes.tsx:252-260 «who · DD.MM.YYYY HH:MM» via `formatDateTime`, «—» without `createdBy` (AN-132 open)                                                                                                       |
| I-5  | «Su mənbəyi»: the parcel's own lake plus every lake that lists the parcel, archived lakes left out, no duplicates, joined «, »; hidden when none | P:556-558, P:10695-10697, P:10700 | built  | src/features/land/components/ParcelAttributes.tsx:241-243 joins `waterSources` (AN-180, mock src/mocks/handlers/land.ts:155: own lake first, lakes listing the parcel, archived out, each name once); the `useLakesQuery` lookup by `lakeId` is gone |
| I-6  | «Bu sezon su»: «{hours, rounded 0.1, comma} saat» 13px / 600 #0369a1 over «{n} suvarma · sezon {DD.MM.YYYY}-dən» 11px #64748b; hidden without    | P:559-561, P:10698-10701          | built  | src/features/land/components/ParcelAttributes.tsx:117 `SeasonWater`: hours up to one decimal, count and season start (AN-181, mock src/mocks/handlers/land.ts:155: completed entries with a water fact since the open season)                        |
| I-7  | «Bu sezon su» is a button (title «Göllər bölməsinə keç») to the irrigation journal                                                               | P:560, P:10701                    | built  | src/features/land/components/ParcelAttributes.tsx:134 owner Q115 b: a link (title «Göllər bölməsinə keç», `w-fit`, 188×31 at 1280, 154×45 at 390) for a role with the irrigation module, plain text for the others (Mühasib)                         |
| I-8  | fee part «{fee} ₼/ha/il» with the fee's own decimals («120,5»), not two fixed decimals                                                           | P:10689                           | built  | src/features/land/components/ParcelAttributes.tsx:82 `formatUpTo(fee / 100, 2)`: «120,5», «120,25», «1 200» (app thousands grouping)                                                                                                                 |
| I-9  | annual part «illik ≈ {whole manat} ({müqavilə / sistem} {ha, up to 2 decimals, comma} ha)»                                                       | P:10689                           | built  | src/features/land/components/ParcelAttributes.tsx:86 «illik ≈ manat (müqavilə / sistem ha)» from the lease schedule (AN-179, mock src/mocks/tenure.ts:89)                                                                                            |
| I-10 | contract-area warning under the lease value when the contract area differs from the system area by more than 2 % (exactly 2 % none)              | P:554, P:10690                    | built  | src/features/land/components/ParcelAttributes.tsx:104 the amber box inside the value cell (215×124 at 1280, 154×178 at 390, as the prototype); `areaMismatch` from the backend (AN-179)                                                              |
| I-11 | every role that opens the detail sees every cell: Viewer, Mühasib, Aqronom (after B14d), «Bütün bağlar»                                          | P:285-287, P:10598                | built  | src/features/land/components/ParcelAttributes.tsx:216 (every cell for every role that reads the detail, B14d); test landDetailCellsA B-18                                                                                                            |

## Behaviour table

Logins: sahib@ (Quba Bağı f1k1 .. f1k4, Şamaxı Bağı f2k1 .. f2k4), baxis@ (Viewer), muhasib@, aqronom@ (view role after
B14d), teskilat@. App values: «mock answers X» = read from `out/confirm-mock-probe.txt` or the handler cited; «guess» =
hand-worked, the mock built in the slice decides and the test takes its value.

| id   | input / action                                                                                     | prototype result (live unless «code»)                                                                | P:line                 | app expected                                                                                                                                                                                                       |
| ---- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| B-1  | open an owned kvartal with plantings                                                               | cells in the I-1 order; «~1515 ağac/ha · bar ili: 2020»; «Yaradan —»                                 | P:545-564, P:10683     | f1k1: the I-1 order; «~1 515 ağac/ha · bar ili: 2020» (2020 mock answers on parcel-summary; 1 515 guess from 220 cm × 300 cm); «Yaradan —» (mock answers: no `createdBy`)                                          |
| B-2  | a kvartal with no planting                                                                         | «~877 ağac/ha · bar ili: əkmə yoxdur» (Nar 1-ci, QA-SEZON Albalı 4-cü)                               | P:10683, P:7285        | f2k4: «~1 250 ağac/ha · bar ili: əkmə yoxdur» (no planting mock answers: `matureFrom null`; 1 250 guess from 400 cm × 200 cm)                                                                                      |
| B-3  | a bearing year set by the Sahib                                                                    | QA-SEZON Alma 3-cü «bar ili: 2021»                                                                   | P:7286                 | the override from the backend: `PUT /v1/parcels/{id}/maturity` (src/mocks/handlers/plantings.ts:864-873) then the cell shows it (test)                                                                             |
| B-4  | density unknown (a spacing 0 or missing)                                                           | code: «— · bar ili: …»                                                                               | P:7241, P:10683        | `densityPerHa` null → «— · bar ili: …» (test only; the wizard requires spacings > 0)                                                                                                                               |
| B-5  | a kvartal created in the app, and a seed kvartal                                                   | «Elçin Şəfa · 06.07.2026 15:05»; base kvartals «—»                                                   | P:10705                | wizard create → «{user name} · DD.MM.YYYY HH:MM» (mock answers `createdBy {name, at}`, src/mocks/handlers/land.ts:384); f1k1 «—»                                                                                   |
| B-6  | water source: own lake plus lakes that list it                                                     | «QA-Göl»; «Testtttt»; «QA-S Göl Şimal»; a demo lake key alone → no cell                              | P:10695-10697, P:10700 | guess (S-3): f1k1 «Göl №1, Göl №2», f1k2 «Göl №1», f1k3 «Göl №2», f2k1 no cell; an archived lake left out (test only)                                                                                              |
| B-7  | irrigation this season                                                                             | «7 saat» over «3 suvarma · sezon 08.07.2026-dən»; hours rounded to 0.1 with a comma                  | P:10698-10701          | guess (S-4): f1k2 «4 saat» over «1 suvarma · sezon 01.01.2026-dən»; a 2,5 h answer reads «2,5 saat» (test)                                                                                                         |
| B-8  | no irrigation this season; a cancelled one; one before the start                                   | no cell (Quba «Alma 2-ci», live); code: cancelled and earlier moves left out                         | P:559, P:10698         | f1k1: no cell (guess: its completed irrigation has no water fact, src/mocks/fieldWork.ts:463-474, so no lake move); cancelled / earlier: the backend leaves them out (test answers)                                |
| B-9  | click «Bu sezon su»; Enter on the focused button; Mühasib                                          | «Suvarma & Göllər», tab «Jurnal»; Aqronom / Baxış the same with the banner; Mühasib → «İdarə paneli» | P:10701                | Q115 a: the irrigation route (placeholder); Enter the same; Mühasib → `RequireModule` sends him to «/» (same end as the prototype)                                                                                 |
| B-10 | lease on the system area                                                                           | «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: …»                                 | P:10689                | f1k2: «120 ₼/ha/il · illik ≈ 475 ₼ (sistem 3,96 ha) · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031» (47 520 mock answers; basis SYSTEM and 3,96 ha guess; area 39 600 m² mock answers)                              |
| B-11 | lease on a contract area that differs by more than 2 %                                             | «… (müqavilə 4,9 ha) …» and the warning box                                                          | P:10689-10690, P:554   | guess (S-5): f2k1 with a contract area: «(müqavilə {ha} ha)» and the box with both areas, 12px #92400e on #fffbeb / #fde68a (f2k1 tenure has no `leaseAreaM2` today, mock-probe)                                   |
| B-12 | contract area equal to the system area; exactly 2 % off                                            | «Qoz-fındıq 1-ci» «(müqavilə 10,8 ha)», no box; code: 2 % → no box                                   | P:10690                | `areaMismatch` false → no box (test only for exactly 2 %)                                                                                                                                                          |
| B-13 | a fee with decimals; a fee of four digits                                                          | «120,5 ₼/ha/il»; «1200 ₼/ha/il»                                                                      | P:10689                | 12 050 qəpik → «120,5 ₼/ha/il»; 12 025 → «120,25 ₼/ha/il»; 120 000 → «1 200 ₼/ha/il» (app number format)                                                                                                           |
| B-14 | no fee                                                                                             | «— haqq qeyd olunmayıb · …», no annual part                                                          | P:10689                | f2k2: «— haqq qeyd olunmayıb · — · müqavilə: 10 Yanvar 2022 → 10 Yanvar 2027» (unchanged, app-1280)                                                                                                                |
| B-15 | lease-schedule or parcel read fails or is slow                                                     | n-a (local data)                                                                                     | -                      | the annual part and the box stay out until the lease read answers; the rest of the value shows (as today); a failed parcel read keeps the detail's ErrorState (ParcelDetailView.tsx:227-228)                       |
| B-16 | an owned kvartal                                                                                   | no lease cell, no box                                                                                | P:553                  | f1k1: none                                                                                                                                                                                                         |
| B-17 | 390                                                                                                | grid 324 at x 33, 154 / 154; «Bu sezon su» 154×45; warning 154×178; scroll 390                       | P:545                  | the same boxes, no page scroll                                                                                                                                                                                     |
| B-19 | a field-work write (complete, cancel, plan, a water fact), then the kvartal (gate G-3, G-10, G-12) | n-a (computed on render, P:10496-10498, P:15326)                                                     | P:10698                | «Bu sezon su» read again at once: the field-work writes refresh `landKeys.parcels(farmId)` and `landKeys.org()` (src/features/field-work/api/useFieldWorkMutations.ts:32-33, :81-82); tests landTimeline G-3, G-10 |
| B-18 | Viewer, Mühasib, Aqronom, «Bütün bağlar»                                                           | every cell, banner for the view roles; «Bütün bağlar» the same cells, header kept                    | P:285-287, P:10598     | baxis@, muhasib@, aqronom@ (B14d): every cell under the banner; «Bütün bağlar» f1k1: the cells of Quba's parcel                                                                                                    |

## Seed needs (MSW)

- S-1 (B-1 .. B-4): `GET /v1/parcels/:id` (and the list item, for «Bütün bağlar», AN-22) gains `densityPerHa`
  (round(10 000 / (row × tree spacing in m)), the preview's formula src/mocks/parcelPreview.ts:406: f1k1 1 515, f2k4
  1 250, guess) and `matureFrom` from `maturityOf` with `db.maturityOverrides` (src/mocks/plantings.ts:962; f1k1 2020
  mock answers on parcel-summary).
- S-2 (B-5): reachable already (wizard create, src/mocks/handlers/land.ts:384). Optional `createdBy` on one seed
  parcel; check the wizard tests that read f2k3 first.
- S-3 (B-6): lakes gain the parcels they serve: «Göl №2» (lake-f1-2) serves f1k1 and f1k3 (guess); the parcel read
  answers `waterSources [{lakeId, name}]`; an archived lake only in a test.
- S-4 (B-7, B-8): `seasonWater {hoursMilli, count, seasonStart} | null` from the completed irrigation entries with a
  water fact (AN-68) of the parcel since the open season of its orchard and fruit: f1k2 we-12 4 h on 2026-10-18
  (src/mocks/fieldWork.ts:450-462), season f1 Alma from 2026-01-01 (src/mocks/plantings.ts:270) → «4 saat» / «1
  suvarma · sezon 01.01.2026-dən» (guess). f1k1 we-13 (no water) → null (guess).
- S-5 (B-11, B-13): f2k1 tenure gains `leaseAreaM2` about 5 % off its 53 300 m² (guess: 56 000) and the lease-schedule
  answer `{annualAmount, basis 'CONTRACT', basisAreaM2, systemAreaM2, areaMismatch true}`; a decimal fee (12 050) only in
  a test, so the f1k2 e2e text stays.

## Not verified

- Code only: the 2 % edge (P:10690); density «—» (P:7241); an archived lake, a cancelled or pre-season irrigation
  (P:10696-10698); an empty-string fee (« ₼/ha/il · illik ≈ 0 ₼», map §2).
- 390: the cells of QA-SEZON «Albalı bağı · 4-cü» and «Qoz-fındıq bağı · 1-ci» (phone card not found by the script;
  their texts are confirmed at 1280); the Mühasib click at 390.
- The app side of every new element (none exists yet); every «guess» above.
