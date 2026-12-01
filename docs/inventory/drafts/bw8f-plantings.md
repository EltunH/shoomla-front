# BW8f - Plantings and seasons move to the backend contract - inventory and behaviour table (draft)

Status: draft (2026-11-20). BW8f1, BW8f2, BW8f3, BW8f4 built 2026-11-21 (see «BW8f1 built» .. «BW8f4 built» under
their tables); BW8f4 built: the BW8f group is built.
Written while another
agent edits `src/`: every `src/` line number was read on 2026-11-20 from the working tree (with finance, materials,
field-work and auth files modified and uncommitted); `src/mocks/contractDrift.ts` moved by two lines while this draft was
written (the BW8f block is `:448-524` at the last read). Grep again before editing.

Backend: read-only clone `zami` at `82533ed` (= `api/openapi.json`, `api/SOURCE.md`). `BE:` = a path there, «openapi» =
`api/openapi.json` (read with a `python -I` script). Reports: `docs/backend/w9/cmp-land.md` rows 16-27, 35 (head
`15faf63`; openapi wins where they disagree) and the re-check `docs/backend/w9/recheck-2026-11-19.md:83-86`. Pattern:
`docs/inventory/drafts/bw8b-registry-catalogues.md` (D-1, D-2, «BW8b1» .. «BW8b5 built»), `bw8c-parties-employees.md`,
`bw8d-farm-settings-users.md`. The land slice draft `bw8e-land-tenure.md` is being written at the same time by another
agent and was not read: the overlaps are named in section 13 and Q535.

## 1. Source decisions

- Owner Q441 a / Q442 b (`docs/questions/backend-w9.md`): types from openapi, module by module; the mock follows the
  backend contract. Q446 a: «Bütün bağlar» sends `farmId=all` (BR-05).
- Q455 a with the owner's note (`docs/questions/backend-w9.md:307`): «bütün hesablamalar backenddə olmalıdır, frontenddə
  heç nə hesablanmamalıdır, sadəcə data göndərilir və cavab alınır». No sum, difference or count of figures in the
  frontend; a missing figure is «—» and an API need.
- Q494 a (`MORNING_QUESTIONS.md:2178-2190`, «Tövsiyəm», built in BW8b1 .. BW8b5): a route the backend lacks stays called,
  the mock keeps serving it, its drift entry is re-tagged `pending` with its BR; a 404 or a missing field shows «—».
  BR-08 (`docs/backend/w9/BACKEND_REQUESTS.md:126-131`, Müzakirə): while a preview does not exist «the frontend shows «—»
  in place of the figure, keeps the form usable and lets the backend compute on save».
- Q450 a / BR-22: a record keeps the name it was written with; Q463 (`MORNING_QUESTIONS.md:1888-1899`, open, default a,
  «Tövsiyəm» b): plantings keep their written `varietyName` under both choices. The backend has no `varietyName` on a
  planting (BR-22, AN-280).
- Owner §46 (`sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:268`): a planting with records (work, harvest,
  cost) is not deleted, only archived (BR-36). OQ-14 a (`docs/OWNER_QUESTIONS_2026-11-03.md:16`): the delete is built
  against the mock with a ConfirmDialog (Q18 «wait for AN-39» was answered before it, `MORNING_QUESTIONS.md:261-268`).
- §48 / §49 (`OWNER-QERARLAR-2.md:280-330`; the tie-breaker for design vs backend, not `sources/wiki/Decisions.md:26`):
  Z-01 b (a season without harvest → automatic Ziyan; the backend derives it, recheck land#26), Z-05 b (fruit-level
  maya), Z-09 b (bearing year = first planting year + 2 for every fruit, the Sahib changes it per kvartal; backend
  `GET / PATCH /v1/seasons/{id}/parcels`), Y-04 (R-07g «yığım bitdi» carry; backend marks), Y-08 (tree move inside the
  farm, not a loss; backend `POST /v1/plantings/{id}/moves`), Y-14 (loss reasons per farm).
- Recheck land#25 (`recheck-2026-11-19.md:85`): «backend right on the 4 checks; the pre-save read stays AN-140».
- Q19 a (`MORNING_QUESTIONS.md:272-279`): the Mühasib does not see Əkmələr (prototype matrix), although the backend gives
  the accountant `READ_EXPORT` (`BE:src/modules/auth/models/rbac/rbac-matrix.ts:159`). No change in BW8f.
- Q56 a (read-only window dates for a non-Sahib), Q57 a, Q58 a (no void / replant on a move line, void kept on a rowless
  loss), OQ-16 a (no future loss date), OQ-34 a (empty range skipped, half range = that row), Q20 a, Q211 a (a typed loss
  reason uses the catalogue row of the same name), Q272 (resolved by the source, `docs/questions/OPEN-2026-11-19.md:1671`:
  a typed reason equal to a switched-off one is refused by the backend, the app shows a field error with a new text).
- BW8b patterns kept: one `clientUuid` per open form (`PlantingDrawer.tsx:318` already); bodies typed `ApiBody<…>`;
  response shapes from the generated types; system rows labelled from `src/features/registry/systemLabels.ts`; data
  never depends on the UI language.

Decisions of this draft (builder applies them unless an owner answer says otherwise):

- **D-f1 containment** (as BW8b D-1): the mock's loss records keep their stored az `reason` text because other mocks
  read it (`src/mocks/handlers/finance.ts:869` Ziyan, `src/mocks/handlers/land.ts:546`, `:558` row list / detail,
  `src/mocks/timeline.ts:55`); the plantings endpoints add `lossReasonId`; the plantings screens label a system reason
  by its id, so the stored text is shown only for a typed or legacy reason. `LOSS_STORED` / `lossReasonOption`'s stored
  value (`systemLabels.ts:125-141`) go dead in BW8f3 and are removed there (the picker sends the id).
- **D-f2 maya stays with finance**: the Sezonlar panel reads `GET /v1/finance/maya` with the plantings schema
  `seasonMayaSchema` (`src/features/plantings/schemas.ts:321-332`), which differs from `MayaResponseDTO` (cmp-land #27).
  It is a finance read: BW8j moves it; BW8f does not touch it (section 7 names the reader for BW8j).
- **D-f3 harvest window entry**: `PUT /v1/farms/{id}/varieties/{id}/harvest-window` is tagged `BW8d`
  (`contractDrift.ts:312-317`); BW8d decision D-d1 / Q522 a («Tövsiyəm», no answer) re-tags it `BW8f` in BW8d1's commit.
  If BW8d1 has not run when BW8f4 starts, BW8f4 re-tags it itself (straight to `pending`, row F4-8).

## 2. Backend facts (openapi and BE code at `82533ed`)

| operation                                                                     | request                                                                                                                                                                                                                                                                                                         | answer / refusals                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /v1/plantings`                                                           | `page, limit, farmId* (uuid), parcelId, varietyId, productId, plantYear`                                                                                                                                                                                                                                        | paged `PlantingResponseDTO {id, createdAt, updatedAt, farmId, parcelId, varietyId, productId, sectionIndex, rowRanges[{fromRow, toRow, treesPerRow\|null}], plantDate, treeAge, mode RETROSPECTIVE / NEW, lifespanYears\|null, lifespanDefault\|null, replantOfLossId\|null, treeCount, lostCount, liveCount}`; within a kvartal whole-row before one-section, then by first row (`BE:src/modules/plantings/controllers/planting.controller.ts:36-39`); rights `NavModule.PLANTINGS` READ: Owner, Manager FULL, Accountant and Viewer READ_EXPORT, Agronomist and Operator NONE (`rbac-matrix.ts:115`, `:159`, `:202`, `:244`, `:287`, `:326`)                                                                                                         |
| `GET /v1/plantings/{id}`                                                      | `farmId*`                                                                                                                                                                                                                                                                                                       | `PlantingDetailResponseDTO` = the row + `losses[]` (live, by date); another farm's or a deleted one 404 (`planting.controller.ts:50-66`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `POST /v1/plantings`                                                          | `clientUuid*, farmId*, parcelId*, varietyId*, sectionIndex? (1..100), rowRanges*[{fromRow* ≥1, toRow* ≥1, treesPerRow? 1..100000}], plantDate*, treeAge* (0..1000), mode?, lifespanYears? (1..1000)`; optional keys not nullable; nested ranges validated (no `varietyId` / `plantDate` / `treeAge` in a range) | 201 row. 422 `3.5.5-rows` (backwards / overlapping / outside), `3.5.5-section` (`details.sectionCount`), `R-15-clip` (rows in details), `3.10.5-fk` (`details.field: 'parcelId'` or the variety), `R-17` (future date); 409 `OVERLAP_CONFLICT` rule `R-15` `details {same[{fromRow, toRow}], needCount[...], carve[...]}`, and with `carveRefused` when a whole-row record cannot be split (`BE:src/modules/plantings/services/planting.service.ts:844-864`); NEW: 423 `LOCKED` R-52 on the plant date (`:186-190`), 409 `STOCK_INSUFFICIENT` `details {productId \| materialId, requestedMilli, availableMilli}` (`BE:src/modules/materials/services/stock-ledger.service.ts:105-108`, `:164-166`) - no `shortage`; same `clientUuid` returns the row |
| `PATCH /v1/plantings/{id}`                                                    | `farmId*, updatedAt*, varietyId?, sectionIndex? (null = whole rows), rowRanges?, plantDate?, treeAge?, lifespanYears? (null = standard)`                                                                                                                                                                        | 200 row; `parcelId` sent 422; 409 `STALE_UPDATE`; R-15 as create (never against itself); losses on rows it would leave 422 `3.5.5-loss-rows`, losses above the trees left 422 `3.5.5-loss-qty` (`planting.service.ts:892-903`); an archived parcel 422 `3.10.5-fk` (`:769-771`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `DELETE /v1/plantings/{id}`                                                   | `farmId*`                                                                                                                                                                                                                                                                                                       | 200 row; no work-entry / harvest guard («comes with the modules that point», `planting.service.ts:273-279`, BR-36); NEW gives the seedlings back (423 on a locked today, `:286-289`); a move's planting undoes the move or 422 `3.5.5-move` `details {lossIds, row, free, need}` (`planting.controller.ts:93`)                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `POST /v1/plantings/{id}/losses`                                              | `clientUuid*, farmId*, qty* (1..1000000), lossReasonId? xor reason? (3..200), lossDate*, fromRow?, toRow?`                                                                                                                                                                                                      | 201 `PlantingLossResponseDTO`; both or neither reason 422 `3.5.5-loss-reason`; a switched-off or another farm's reason (id or name) 422 `3.10.5-fk`; a written reason the farm lacks joins the catalogue (`planting.controller.ts:72-75`); 422 `3.5.5-loss-rows`, `3.5.5-loss-date` (no details), `3.5.5-loss-qty` `details.liveCount` or `details.room` (`planting.service.ts:550-563`)                                                                                                                                                                                                                                                                                                                                                               |
| `POST /v1/plantings/{id}/moves`                                               | `clientUuid*, farmId*, qty*, moveDate*, fromRow?, toRow?, targetParcelId*, targetFromRow*, targetToRow*`                                                                                                                                                                                                        | 201 `PlantingMoveResponseDTO {loss, planting}`; the loss checks; 422 / 409 `3.5.5-move` (`planting.controller.ts:87-104`, `planting.service.ts:430-439`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `POST /v1/plantings/{id}/losses/{lossId}/replant`                             | `clientUuid*, farmId*, qty*, plantDate*, treeAge? (default 1, `planting.service.ts:632`)`                                                                                                                                                                                                                       | 201 `PlantingResponseDTO`; 422 `3.5.5-replant` `details.lossQty` or `details.free`, `3.5.5-replant-date` `details {lossDate, today}`, `3.5.5-loss-filled` (`:601-620`, `:1017-1023`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `POST /v1/plantings/{id}/losses/{lossId}/fill`                                | `{farmId*}`                                                                                                                                                                                                                                                                                                     | 200 `PlantingLossResponseDTO`; no rows or already filled 422 `3.5.5-loss-filled`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `DELETE /v1/plantings/{id}/losses/{lossId}`                                   | query `farmId*`; no body, no reason                                                                                                                                                                                                                                                                             | 200 `PlantingLossResponseDTO`; filled 422 `3.5.5-loss-filled` (`planting.service.ts:727-729`); a moved loss while its planting stands 422 `3.5.5-move`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `PlantingLossResponseDTO`                                                     |                                                                                                                                                                                                                                                                                                                 | `{id, createdAt, updatedAt, plantingId, qty, reason (the catalogue row's name at that moment), lossReasonId\|null, lossDate, fromRow\|null, toRow\|null, filledByPlantingId\|null, filledOn\|null, movedToPlantingId\|null}`; a move is a loss with `movedToPlantingId` and the text `Köçürüldü` (`BE:src/modules/plantings/plantings.constant.ts:22`)                                                                                                                                                                                                                                                                                                                                                                                                 |
| `lostCount`                                                                   |                                                                                                                                                                                                                                                                                                                 | the sum of every live loss, moved ones included (`BE:src/modules/plantings/repos/planting.repo.ts:525-528`); `liveCount = treeCount − lostCount`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GET /v1/seasons`                                                             | `page, limit, farmId*, productId`                                                                                                                                                                                                                                                                               | paged `SeasonResponseDTO {id, createdAt, updatedAt, farmId, productId, startOn, endOn\|null, status OPEN / CLOSED, harvestDone[{varietyId, doneOn}]}`; no product name, no closed-by / at / reason                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GET /v1/seasons/{id}/parcels`                                                | `page, limit, farmId*`                                                                                                                                                                                                                                                                                          | paged `SeasonParcelResponseDTO {parcelId, position, plantYear\|null, bearingYear\|null, ownerSet, young, updatedAt}` (Z-09 b)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `PATCH /v1/seasons/{id}/parcels/{parcelId}`                                   | `farmId*, updatedAt* (the parcel's), bearingYear*\|null`                                                                                                                                                                                                                                                        | 200 row; same year 200 no journal; stale 409; owner only (`FinanceSubject.SEASONS` UPDATE, `rbac-matrix.ts:95`, others NONE); year 1901..2199 (`plantings.constant.ts:46`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `POST /v1/seasons/{id}/close`                                                 | `farmId*, endOn*, reason? (3..200)`                                                                                                                                                                                                                                                                             | 200 season, the next season opens the day after; not open 409 (`BE:…/season.service.ts:92-93`); 422 `R-07a` `details {field: 'endOn', startOn, today}` (`:96-101`); amber checks without a reason 422 `R-07a-checks` `details {field: 'reason', warnings[{check NO_HARVEST \| UNFINISHED_VARIETIES \| OPEN_WORK \| OVERSOLD, varietyIds?, count?}]}` (`:103-105`, `:465-470`)                                                                                                                                                                                                                                                                                                                                                                          |
| `POST /v1/seasons/{id}/reopen`                                                | `farmId*, reason* (3..200)`                                                                                                                                                                                                                                                                                     | 200 season; 409 `R-07a-reopen`; 423 `LOCKED` `R-07a-reopen` `details.seasonId` (`season.service.ts:166-179`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `POST /v1/seasons/{id}/varieties/{varietyId}/harvest-done` / `harvest-reopen` | `{farmId*}`                                                                                                                                                                                                                                                                                                     | 200 `SeasonResponseDTO`; closed season or already marked / not marked 409 (`season.service.ts:216`, `:230-232`); a variety not of the product 422 `R-07g`; owner only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `PATCH /v1/seasons/{id}`                                                      | `farmId*, updatedAt*, startOn?, endOn?`                                                                                                                                                                                                                                                                         | not called by the app (no prototype control found; n-a)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `GET /v1/finance/maya`                                                        | `farmId*, seasonId*, parcelId, varietyId`                                                                                                                                                                                                                                                                       | `MayaResponseDTO` (D-f2: BW8j)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| not in openapi                                                                |                                                                                                                                                                                                                                                                                                                 | `/plantings/preview` (AN-26), `/plantings/parcel-summary` (AN-13/29/30/44), `/plantings/kpis` (AN-29/30), `/plantings/{id}/seasons` (AN-134), `/plantings/{id}/row-trees` (AN-19), `/plantings/{id}/delete-check` (AN-39), `/plantings/{id}/losses/{lossId}/replant-check` (AN-31), `/seasons/{id}/status` (AN-43 windows, AN-141), `/seasons/{id}/close-checks` (AN-140), `/farms/{id}/varieties/{id}/harvest-window` (AN-141), `/parcels/{id}/maturity` (replaced by the seasons parcels PATCH)                                                                                                                                                                                                                                                      |

Path params are UUID-piped (`UUID_PARAM_PIPE`, `planting.controller.ts:62`): on the real backend
`GET /v1/plantings/parcel-summary` and `GET /v1/plantings/kpis` answer **422 VALIDATION** on the id, not 404.

## 3. Frontend calls today (file:line)

| area           | call                                                                                                                                                                                                                                                                                                                              | readers                                                                                                                                                                                                                                                                                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| list           | `plantingsApi.list` `src/features/plantings/api/plantingsApi.ts:78-79` (`apiAllPages('/plantings', plantingSchema, {farmId})`)                                                                                                                                                                                                    | `usePlantingsQuery` (`usePlantingQueries.ts:12-17`) → `usePlantingsByParcel` (`hooks/useParcelPlantings.ts:6-39`: name chain stored → planted → list → «—» `:29-30`), `PlantingDrawer.tsx:311`, `PlantingsView.tsx:296-297` (per farm under «Bütün bağlar»); other modules: `field-work/hooks/useFieldWorkLookups.ts:25`, `:71`, `:94`; `pages/ParcelPage.tsx` (`ParcelVarieties`) |
| card           | `card` `:80-84` (`plantingCardSchema`, `schemas.ts:248-250`)                                                                                                                                                                                                                                                                      | `PlantingHistory.tsx:81` (loss lines `:86-125`)                                                                                                                                                                                                                                                                                                                                    |
| season history | `plantingSeasons` `:97-101` (`z.array(plantingSeasonSchema)`, `schemas.ts:108-118`)                                                                                                                                                                                                                                               | `PlantingHistory.tsx:156-165` (`useQueries`; one failure shows `ErrorState` for the whole block, `:164`)                                                                                                                                                                                                                                                                           |
| parcel summary | `summary` `:90-91` (`apiAllPages('/plantings/parcel-summary')`: sends `page` / `limit`, drift #2, #3)                                                                                                                                                                                                                             | `PlantingsView.tsx:108`, `:248`, `:374`; `ParcelPlantingList.tsx:60`, `:186`; `ParcelPlantingPanel.tsx:416` (`varietyCount ?? 0`)                                                                                                                                                                                                                                                  |
| KPIs           | `kpis` `:92-96` (`farmScopeQuery(farmId)`: `farmId=all` for «Bütün bağlar»)                                                                                                                                                                                                                                                       | `PlantingKpis.tsx:44`, `:70`                                                                                                                                                                                                                                                                                                                                                       |
| preview        | `preview` `:136-141` (`POST /plantings/preview`, body `types.ts:80-104`)                                                                                                                                                                                                                                                          | `PlantingDrawer.tsx:390`; save grey until a fresh preview answer (`PlantingDrawer.tsx:672`; wiki «A3-PD D5»)                                                                                                                                                                                                                                                                       |
| create / edit  | `create` `:148-149`, `update` `:150-151`; body `toFields` `PlantingDrawer.tsx:195-224` (`sectionIndex: null`, `treesPerRow: null`, `lifespanYears: null` sent; range `varietyId` / `plantDate` / `treeAge` overrides `:214-216`, AN-137); `clientUuid` `:318`, create `:598-599`, update `:586` (`usePlantingMutations.ts:69-82`) | R-15 answer read as `details.rows` / `details.kind` (`PlantingDrawer.tsx:238-243`), `STOCK_INSUFFICIENT` `details.shortage` (`:452-456`), `R-15-mix` / `R-15-clip` (`:481`, `:490`)                                                                                                                                                                                                |
| typed sort     | `createVariety` `:146-147` (BW8b3, done)                                                                                                                                                                                                                                                                                          | `PlantingDrawer.tsx:535-536`                                                                                                                                                                                                                                                                                                                                                       |
| delete         | `deleteCheck` `:113-117`, `remove` `:152-153` (`apiCommand` DELETE `?farmId`)                                                                                                                                                                                                                                                     | `DeletePlantingDialog.tsx:45-46`, `:70-72`                                                                                                                                                                                                                                                                                                                                         |
| loss / move    | `addLoss` `:165-169` (answer parsed as the card), `move` `:154-155` (answer parsed as a planting); body `LossDialog.tsx:156-191` (`reason` + `saveReason: isCustom` `:188`; move body `:165-176`; no `clientUuid`); `rowTrees` `:102-112`                                                                                         | `LossDialog.tsx:65-66`, `:113`, save needs `rowTrees.isSuccess` when rows are typed (`:131`); errors by `field` (`:137-150`); picker value = stored text (`:95-99`, `lossReasonOption`)                                                                                                                                                                                            |
| replant / fill | `replantCheck` `:118-123`, `replant` `:171-175` (no `clientUuid`), `fill` `:180-184` (answer parsed as the card)                                                                                                                                                                                                                  | `ReplantDialog.tsx:44-46`, `:78`, `:101`; land row detail via `pages/ParcelPage.tsx`                                                                                                                                                                                                                                                                                               |
| loss void      | `voidLoss` `:177-178` (`DELETE` with body `{farmId, reason}`, no query)                                                                                                                                                                                                                                                           | `LossVoidDialog.tsx:27`, `:42` (reason ≥ 5, P:13659-13660 per `src/test/plantingLossVoid.test.tsx:63`)                                                                                                                                                                                                                                                                             |
| seasons        | `seasons` `:85-86`; `seasonStatus` `:124-128`; `closeChecks` `:130-134`; `closeSeason` `:191-192`; `reopenSeason` `:193-194`                                                                                                                                                                                                      | `SeasonsPanel.tsx:360-361`, `:589`; `SeasonStrip.tsx:16`, `:35`, `:55-56`; `CloseSeasonDialog.tsx:140`, `:155-158`, `:171-191`; `ReopenSeasonDialog.tsx:36`, `:50`                                                                                                                                                                                                                 |
| marks / window | `setHarvestDone` `:163-164` (`PUT /seasons/{id}/varieties/{v}/done {farmId, done}`), `setHarvestWindow` `:158-162`                                                                                                                                                                                                                | `SeasonSortDialog.tsx:47-48`, `:76-99`; marks read from the status (`SeasonsPanel.tsx:116-151`, `:368-376`)                                                                                                                                                                                                                                                                        |
| maturity       | `setMaturity` `:156-157` (`PUT /parcels/{id}/maturity {farmId, matureFrom}`)                                                                                                                                                                                                                                                      | `SeasonsPanel.tsx:185-190`, rows from `status.parcels` (`:196-320`)                                                                                                                                                                                                                                                                                                                |
| maya           | `maya` `:186-190` (`GET /finance/maya`)                                                                                                                                                                                                                                                                                           | `SeasonsPanel.tsx:360` (D-f2)                                                                                                                                                                                                                                                                                                                                                      |

## 4. Field map (frontend schema → backend DTO)

| object         | frontend field (file:line)                                                                                          | backend                                                                         | change                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| planting       | `varietyName` optional (`schemas.ts:40`)                                                                            | none (BR-22, AN-280)                                                            | unchanged: the name chain falls to the list, a deleted sort «—»                                              |
| planting       | `movedCount` default 0 (`:56`)                                                                                      | none; `lostCount` includes moves                                                | Q532                                                                                                         |
| planting       | `currentAge`, `lifeStage`, `lifePercent`, `areaM2`, `rowsCount` default null (`:60-68`)                             | none (AN-27, AN-28, AN-19; BR-39)                                               | unchanged parse; `rowsCount ?? 0` (`ParcelPlantingPanel.tsx:308`) → «—»                                      |
| planting       | (none)                                                                                                              | `farmId`, `productId`, `replantOfLossId`                                        | parsed through, not shown                                                                                    |
| loss           | `movedToParcelId` default null (`schemas.ts:243`)                                                                   | `movedToPlantingId`                                                             | rename; the move marker is `movedToPlantingId !== null` (`PlantingHistory.tsx:107`, `:119`)                  |
| loss           | (none)                                                                                                              | `lossReasonId`, `updatedAt`                                                     | parse; label by id (D-f1)                                                                                    |
| loss write     | `{farmId, qty, reason, lossDate, fromRow, toRow, saveReason}` (`types.ts:121-130`)                                  | `{clientUuid, farmId, qty, lossReasonId \| reason, lossDate, fromRow?, toRow?}` | one reason key; null rows left out; `clientUuid` per open dialog                                             |
| loss answer    | card (`plantingsApi.ts:166`)                                                                                        | `PlantingLossResponseDTO`                                                       | own schema                                                                                                   |
| move           | body without `clientUuid` (`types.ts:136-145`); answer a planting                                                   | `clientUuid*`; answer `{loss, planting}`                                        | add; new answer schema                                                                                       |
| replant        | `{farmId, qty, plantDate}` (`types.ts:169`)                                                                         | `+ clientUuid*`, `treeAge?`                                                     | add `clientUuid`; leave `treeAge` out (backend 1)                                                            |
| fill answer    | card (`plantingsApi.ts:181`)                                                                                        | `PlantingLossResponseDTO`                                                       | own schema                                                                                                   |
| void           | body `{farmId, reason}` (`types.ts:151`)                                                                            | query `farmId*`, no reason (BR-42)                                              | `farmId` to the query; reason per Q531                                                                       |
| create         | `sectionIndex: null`, `lifespanYears: null`, `treesPerRow: null` (`PlantingDrawer.tsx:202`, `:213`, `:222`)         | optional, not nullable                                                          | leave the keys out on a create                                                                               |
| create / edit  | range `varietyId`, `plantDate`, `treeAge` (`types.ts:54-58`)                                                        | not in `PlantingRowRangeDTO`                                                    | Q529                                                                                                         |
| R-15 answer    | `details.rows`, `details.kind` (`PlantingDrawer.tsx:238-243`)                                                       | `details.same[]`, `needCount[]`, `carve[]`, `carveRefused?` (spans)             | read the spans, format «4–5»                                                                                 |
| NEW shortage   | `details.shortage` (`PlantingDrawer.tsx:453`)                                                                       | `requestedMilli`, `availableMilli`                                              | no subtraction (Q455): the number only when `shortage` is sent (mock extra), AN-294                          |
| season         | `productName` optional, `closedBy`, `closedAt`, `closeReason`, `denominatorSuspect` defaults (`schemas.ts:258-267`) | none (BR-22, AN-42)                                                             | unchanged parse; «—» / hidden when absent                                                                    |
| season         | (none)                                                                                                              | `harvestDone[{varietyId, doneOn}]`, `createdAt`                                 | parse; marks from here (Q534)                                                                                |
| status         | `seasonStatusDetailSchema` (`schemas.ts:275-306`)                                                                   | no route; marks in the season, parcels in `/seasons/{id}/parcels`               | Q534: parcels and marks from the backend, windows / ready / young cost stay on the pending read              |
| maturity row   | `{plantYear, maturity MATURE/YOUNG, matureFrom, matureSource AUTO/MANUAL}`                                          | `{plantYear, young, bearingYear, ownerSet, updatedAt}`                          | `young` → YOUNG, `bearingYear` → `matureFrom`, `ownerSet` → MANUAL; the row's `updatedAt` is the write token |
| maturity write | `PUT /parcels/{id}/maturity {farmId, matureFrom}`                                                                   | `PATCH /seasons/{id}/parcels/{parcelId} {farmId, updatedAt, bearingYear}`       | Q535                                                                                                         |
| marks write    | `PUT …/done {farmId, done}`                                                                                         | `POST …/harvest-done` / `…/harvest-reopen {farmId}`                             | two routes by the current mark                                                                               |
| close refusal  | the mock's `details.warnings` (`src/mocks/handlers/plantings.ts:413`, `:1007-1013`)                                 | `warnings[{check, varietyIds?, count?}]`                                        | read `check` (recheck land#25)                                                                               |

## 5. Drift entries (12 tagged BW8f + 1 from BW8d) and what removes each

`src/mocks/contractDrift.ts:448-524` in file order, then the BW8d entry `:312-317` (D-f3). «pending» = re-tagged
`slice: 'pending'` with its BR in the note (Q494 a, BW8b D-2).

| #   | op                                                               | key        | kind     | sub-slice | removed by                                                                                                                                         |
| --- | ---------------------------------------------------------------- | ---------- | -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | DELETE /v1/plantings/{id}/losses/{lossId}                        | farmId     | required | F3        | the void sends `?farmId=<farm>` (F3-17)                                                                                                            |
| 2   | GET /v1/plantings/{id}                                           | limit      | query    | F1        | this is `GET /plantings/parcel-summary` matched as `{id}` (`contractGuard.ts:44-54`); re-tag `pending`, BR-39 (AN-13, AN-29, AN-30, AN-44) (F1-9)  |
| 3   | GET /v1/plantings/{id}                                           | page       | query    | F1        | as #2                                                                                                                                              |
| 4   | GET /v1/plantings/{id}/delete-check                              |            | route    | F2        | re-tag `pending`, BR-36 (AN-39) (F2-16, F2-17)                                                                                                     |
| 5   | GET /v1/plantings/{id}/losses/{id}/replant-check                 |            | route    | F3        | re-tag `pending`; AN-31 has no BR: the note names AN-295 (F3-14, F3-15)                                                                            |
| 6   | GET /v1/plantings/{id}/row-trees                                 |            | route    | F3        | re-tag `pending`, BR-39 (AN-19) (F3-7, F3-8)                                                                                                       |
| 7   | GET /v1/plantings/{id}/seasons                                   |            | route    | F1        | re-tag `pending`, BR-39 (AN-134) (F1-12)                                                                                                           |
| 8   | GET /v1/seasons/{id}/close-checks                                |            | route    | F4        | re-tag `pending`, BR-08 (AN-140) (F4-13, F4-14)                                                                                                    |
| 9   | GET /v1/seasons/{id}/status                                      |            | route    | F4        | Q534 a: re-tag `pending`, BR-39 (AN-141; windows, ready count, young cost), after the marks and parcels moved to backend reads (F4-4, F4-9, F4-10) |
| 10  | POST /v1/plantings/preview                                       |            | route    | F2        | re-tag `pending`, BR-08 (AN-26) (F2-5, F2-6)                                                                                                       |
| 11  | POST /v1/plantings/{id}/losses                                   | saveReason | body     | F3        | never sent: `reason` (typed) or `lossReasonId` (picked) (F3-1, F3-2)                                                                               |
| 12  | PUT /v1/seasons/{id}/varieties/{id}/done                         |            | route    | F4        | `POST …/harvest-done` / `…/harvest-reopen` (F4-5, F4-6)                                                                                            |
| 13  | PUT /v1/farms/{id}/varieties/{id}/harvest-window (tagged `BW8d`) |            | route    | F4        | re-tag `pending`, BR-39 (AN-141) (F4-8; D-f3)                                                                                                      |

Count: 13 (required 1, query 2, body 1, route 9). End state: 0 `slice: 'BW8f'`; removed 3 (#1, #11, #12); re-tagged
`pending` 10 (#2 .. #10, #13; #9 stays `pending` under both Q534 choices).

Taken over from another tag (proposal, Q535): `PUT /v1/parcels/{id}/maturity` (`contractDrift.ts:442-447`, tagged
`BW8e`, note «AN-87»). Its only caller is the Sezonlar panel (`plantingsApi.ts:156-157`, `usePlantingMutations.ts:128-135`,
`SeasonsPanel.tsx:185-190`); the backend replaced it with `PATCH /v1/seasons/{id}/parcels/{parcelId}` (recheck land#23).
Under Q535 a BW8f4 deletes it (F4-11) and the BW8e draft lists it as done by BW8f.

Differences the guard does **not** see (still BW8f work): every missing `clientUuid` (loss, move, replant); the nested
range keys of AN-137 (the guard checks top-level keys only); `null` on optional create keys; the `/plantings/kpis` read
(matched as `GET /v1/plantings/{id}` with a declared `farmId`: no entry, yet no such route); the void's body on a
DELETE (the guard checks bodies of POST / PATCH / PUT only, `contractDrift.ts:6-8`); every response shape of section 4;
the refusal shapes (R-15 spans, `warnings[].check`, rule-only 422s); the mock's 204 on DELETE (`handlers/plantings.ts:559`,
`:952`) vs 200 with the row; the mock's 409 `STALE_UPDATE` for a filled loss (`:950`, `:963`) vs 422 `3.5.5-loss-filled`.

## 6. Mock changes (`src/mocks/`)

- `handlers/plantings.ts` list / card (F1): `withCounts` (`src/mocks/plantings.ts:884-920`) answers `PlantingResponseDTO`
  plus the BR extras (`varietyName` BR-22, `currentAge` / `lifeStage` / `lifePercent` / `areaM2` / `rowsCount` BR-39,
  `movedCount` AN-293) under Q494 a; `farmId`, `productId`, `replantOfLossId` added; `lostCount` as the backend counts it (moves
  included, `planting.repo.ts:525-528`) and `movedCount` plus a lost-only figure as the AN-293 extras (Q532; names set by the builder, noted in AN-293). Losses answer `movedToPlantingId` (the planting the move made) and `lossReasonId` (D-f1),
  `updatedAt`; `movedToParcelId` stays only in the land row-detail mock (`src/features/land/schemas.ts:245`, BW8e).
  `/parcel-summary`, `/kpis`, `/{id}/seasons` stay (pending). The list keeps `LIST_READERS` (`:49`, Q536 a).
- Create / edit / delete (F2): POST reads `clientUuid` as today, refuses `null` on `sectionIndex` / `lifespanYears` /
  `treesPerRow` of a create (422, as class-validator would only if `@IsOptional` let null through: not verified, so the
  app leaves them out and the mock accepts both); R-15 409 `details {same, needCount, carve}` spans (`violationResponse`
  `:204-216`), `carveRefused` where the mock refuses a split; `R-15-mix` stays (AN-137 extra under Q529 c); NEW short:
  `details {productId, requestedMilli, availableMilli}` plus the `shortage` extra; DELETE 200 with the row; `/preview`,
  `/delete-check` stay (pending).
- Losses / moves / replant (F3): POST losses takes `lossReasonId` xor `reason` (422 `3.5.5-loss-reason` both / neither),
  a switched-off reason by id or name 422 `3.10.5-fk`, a typed new one joins the catalogue (no `saveReason`;
  `lossBody` `:114-122`, `:766-797`); `clientUuid` retry store; 201 loss DTO; refusals by rule (`3.5.5-loss-qty`
  `details.liveCount` / `room`, `3.5.5-loss-date`, `3.5.5-loss-rows`) instead of `details.field` (`rowsViolation`
  `:242-262`); moves with `clientUuid`, 201 `{loss, planting}`, 422 / 409 `3.5.5-move`; replant with `clientUuid`, 422
  `3.5.5-replant` `details.free` / `lossQty`, `3.5.5-replant-date`; fill 200 loss DTO, 422 `3.5.5-loss-filled`; void
  takes `farmId` from the query (`voidLossBody` `:146`), keeps reading the body's reason as the BR-42 extra (Q531 a),
  200 loss DTO, 422 `3.5.5-loss-filled`. `/row-trees`, `/replant-check` stay (pending).
- Seasons (F4): `GET /v1/seasons` answers `harvestDone[]` from `db.seasonMarks` (`src/mocks/plantings.ts:1308-1352`);
  `productName`, `closedBy` / `closedAt` / `closeReason`, `denominatorSuspect` stay as BR extras; new
  `GET /v1/seasons/:id/parcels` (from `maturityOf` `:1234-1251` and `db.maturityOverrides`, with a per-parcel
  `updatedAt` token) and `PATCH /v1/seasons/:id/parcels/:parcelId` (owner only, 409 stale, 1901..2199) replace
  `PUT /v1/parcels/:id/maturity` (`:859-873`, Q535 a); `POST …/harvest-done`, `…/harvest-reopen` replace
  `PUT …/done` (`:1109-1124`), 409 already marked / not marked, 422 `R-07g`; close answers 422 `R-07a` with
  `details {field: 'endOn', startOn, today}` and `R-07a-checks` with `warnings[{check, varietyIds?, count?}]` from
  `closeChecks` (`:410-414`, `:1007-1013`); `/status`, `/close-checks`, `/farms/:farmId/varieties/:varietyId/harvest-window`
  stay (pending). One marks store already (finding 2026-11-06 `findings.md:118-121`: the field-work gates read
  `src/mocks/seasonGates.ts`; not merged here).
- `/v1/finance/maya` (`:1126-1135`): unchanged (D-f2).

## 7. UI readers that change (grep 2026-11-20, `src/features/`, `src/pages/`)

- Schemas / API: `plantings/schemas.ts` (loss, season, new loss / move / season-parcel schemas typed `z.ZodType<DTO>`),
  `types.ts:121-169` (bodies to `ApiBody<…>`), `api/plantingsApi.ts`, `api/usePlantingMutations.ts` (`saveReason` branch
  `:95-99`, move / fill answers, maturity → seasons parcels, done → two routes), `api/usePlantingQueries.ts` (new
  `useSeasonParcelsQuery`).
- F1: `PlantingHistory.tsx:86-125` (move marker, reason label, i18n move text), `:156-165` (a failed season read no
  longer replaces the loss list), `hooks/useLossBadge.ts:8-13`, `ParcelPlantingPanel.tsx:308`, `:416` (`?? 0` → «—»),
  `ParcelPlantingList.tsx:60`, `:186`, `PlantingKpis.tsx:44-70` (failure state).
- F2: `PlantingDrawer.tsx:195-224` (`toFields` leaves null keys out on a create), `:238-243` (R-15 spans), `:452-456`
  (shortage), `:481-490`, `:672` (save while the preview failed), `PlantingCalc.tsx:58` (`areaM2 ?? 0` → «—»),
  `PlantingChecks.tsx`, `PlantingStrip.tsx` (empty on a failed preview), `DeletePlantingDialog.tsx:45-72` (Q530).
- F3: `LossDialog.tsx:95-99` (picker sends the id), `:113`, `:126-133` (save without row-trees), `:137-150` (errors by
  rule), `:156-191` (bodies, `clientUuid`); `ReplantDialog.tsx:44-101` (no block when the check failed; `clientUuid`);
  `LossVoidDialog.tsx:42`; `registry/systemLabels.ts:125-141` (`LOSS_STORED`, the stored value of `lossReasonOption`
  removed, D-f1); land readers of the same dialogs `pages/ParcelPage.tsx`, `land/components/ParcelRowCard.tsx:113`
  (reads the land mock's `movedToParcelId`: BW8e).
- F4: `SeasonsPanel.tsx:116-151` (marks from the season), `:185-320` (maturity rows and write), `:368-385`, `:572`
  (closed archive line «—»), `SeasonStrip.tsx:16-27`, `SeasonSortDialog.tsx:47-99` (two mark routes),
  `CloseSeasonDialog.tsx:155-191` (`warnings[].check` rows on a 422).
- Other modules (no change in BW8f, named for their slices): `field-work/hooks/useFieldWorkLookups.ts:25` reads the
  plantings list as Operator / Agronomist (Q536, BW8g); `SeasonsPanel.tsx:360` maya read (D-f2, BW8j); the finance
  Ziyan journal's tree-loss lines from the finance mock (`handlers/finance.ts:869`, BW8j).

## 8. Tests that flip (grep 2026-11-20, `src/test/`; counts are grep lines)

- F1: `plantingsList.test.tsx` (2 `parcel-summary`, 2 `plantings/kpis`, 2 `maturity`), `plantingsPanel.test.tsx` (card
  fields, 4 `maturity`, 1 `/v1/seasons`), `plantings.test.tsx` (card and loss lines `:186-231`),
  `plantingsLandNamesBw2b.test.tsx` (2 `varietyName`), `landRowLosses.test.tsx` (2 `movedToParcelId|movedCount`: land
  mock, BW8e reads), `apiContractBw8a.test.ts:273-284` (2 `plantings/kpis`: keep passing, the route stays).
- F2: `plantingDrawerCalc.test.tsx` (4 `plantings/preview`), `plantingDrawerRanges.test.tsx` (1), `plantingDrawerSave.test.tsx`
  (1; bodies with `null` keys, R-15 details), `plantingDrawer.test.tsx`, `plantingDrawerGate.test.tsx`,
  `plantingDrawerChecks.test.tsx` (1 `varietyName`), `plantingsTermF2b.test.tsx` (1 preview), `plantingDelete.test.tsx`
  (1 `delete-check`; the 204 answer).
- F3: `plantingLossVoid.test.tsx` (195 lines; body reason, no query), `plantingReplant.test.tsx` (3 `replant-check`, 2
  `/fill`, 1 `/replant`), `plantings.test.tsx:216-231` (`POST …/losses` bodies), `landRowLosses.test.tsx` (the dialogs
  from the land row detail), `registryCatalogRc2Dialogs.test.tsx:245-267` (losses seeded by reason text, D-f1 keeps it),
  `registryCatalogBW8b2.test.tsx` (4 `lossReason`: the picker value).
- F4: `seasonSort.test.tsx` (2 `harvest-window`, 1 `/done`, 1 `/status`; `:333-337` holds `PUT …/done`),
  `seasonClose.test.tsx` (5 `close-checks`, 1 `/close`; the R-07a-checks re-read), `seasonReopen.test.tsx` (7 `/reopen`;
  unchanged intent), `plantingsPanel.test.tsx` (maturity write), `plantingsList.test.tsx` (maturity cell),
  `landDetailCellsA.test.tsx` (1 `maturity`).
- `apiContractBw8a.test.ts` C-10 takes the first entry of each kind: after BW8f the first `required` / `query` / `body`
  entries are BW8g .. BW8j ones; it keeps passing while each kind exists (bw8c draft section 8).
- e2e: `e2e/plantings.spec.ts` (22 lines), `e2e/land.spec.ts` — not opened line by line.

## 9. API needs

Filed (BR, `docs/backend/w9/BACKEND_REQUESTS.md`): BR-05 (`farmId=all`), BR-08 (planting preview AN-26, close checks
AN-140), BR-22 (written names: `varietyName`, season `productName`), BR-34 (variety colour AN-40), BR-36 (planting
delete guard and archive, AN-39), BR-39 (live trees AN-13, row-trees AN-19, AN-27 .. AN-30, AN-41, AN-42 closed-season
who / when / why, AN-134 season history, AN-141 windows and «ready N / M»), BR-42 (void reason, AN-38), BR-64 (maya
carry AN-135, BW8j).

Open, no BR at the draft: AN-31 (replant maximum), AN-36 remainder (moved count, see AN-293), AN-59 (Operator reference
read of plantings, Q536), AN-137 («Rows not turned into requests», `BACKEND_REQUESTS.md:800-801`: atomicity needs the
owner; Q529). Filed 2026-12-01 (gate BG3 G-27): `docs/backend/REQUESTS-2026-12.md` BR-39 «Plantings» part names
AN-31 / AN-295 (`replant-check`), AN-19 (`row-trees`), AN-293, AN-294, AN-296 (Q529 c) and AN-59 (Q536 a).

Covered by the backend, to close after the build: AN-33 (typed sort, BW8b3), AN-36 (move route), AN-37 (a typed reason
joins the catalogue), AN-43 marks part (`harvestDone[]`, harvest-done / reopen), AN-44 (bearing year, Z-09 b), AN-32 NEW
seedlings (taken on create, given back on delete; the stock read for the preview stays AN-26).

Filed in `docs/API_NEEDS.md:301-304` (proposed here at the draft; the BR is BR-39 of `REQUESTS-2026-12.md`, above):

- **AN-293** - Planting `movedCount` (trees moved out) and `lostCount` without moves, or a `kind` on the loss total,
  so «−N itki» and «N köçürülüb» show apart as in the prototype (P:8993 per `schemas.ts:53`) (Q532, either choice).
- **AN-294** - `409 STOCK_INSUFFICIENT` on a NEW planting carries `details.shortage` (seedlings missing, pieces), so
  the drawer names the number without a frontend subtraction (Q455 note).
- **AN-295** - Replant maximum read (AN-31): `GET /v1/plantings/{id}/losses/{lossId}/replant-check?farmId` →
  `{freeTrees, maxTrees, blocked}`, as a BR-39 extension (the backend computes `free` already on save,
  `planting.service.ts:615-620`).
- **AN-296** - Per-range variety / date / age on `POST` / `PATCH /v1/plantings` in one transaction (AN-137), as a BR
  once Q529 is answered.

## 10. Behaviour table

Tests: one file per sub-slice, `src/test/plantingsContractBw8f<n>.test.tsx`, test name = row id. Every request row is
asserted on the wire (method, path, query keys, body keys = the openapi set) with the guard on. Seeds: Quba Bağı `f1`;
the mock's Fuji planting `e2` with a loss, Rozblov `e3` (`src/test/plantings.test.tsx:186`); add a moved loss and a loss
with a system `lossReasonId` where the seed lacks one (DoD 5).

### BW8f1 - plantings read, the card and its history (17 rows; drift #2, #3, #7)

| #     | input / action                                                                        | expected result                                                                                                                                                                                                                             | source                                                                               | test  |
| ----- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----- |
| F1-1  | Quba, Əkmələr › Kvartallar                                                            | `GET /v1/plantings?farmId=f1&page=1&limit=100` (every page); rows exactly `PlantingResponseDTO` (no `varietyName`, `movedCount`, derived extras) parse; the list renders                                                                    | openapi; `plantingsApi.ts:78-79`                                                     | F1-1  |
| F1-2  | a planting row without `varietyName`, its sort listed / deleted                       | the list's name (a base sort by its label, Q449 a); a deleted sort with no stored name «—» in the list, the card, `ParcelVarieties` and the field-work sort cell                                                                            | BR-22; `useParcelPlantings.ts:29-30`; Q450 a                                         | F1-2  |
| F1-3  | the same row with the mock's BR-22 extra `varietyName: 'Golden'`                      | «Golden» as today (the stored name wins)                                                                                                                                                                                                    | Q463 (both choices keep a planting's written name)                                   | F1-3  |
| F1-4  | a card without `currentAge`, `lifeStage`, `lifePercent`, `areaM2`                     | «—» in the age and area cells, no life bar (today's null path `ParcelPlantingPanel.tsx:95-104`, `:168`)                                                                                                                                     | AN-27, AN-28; BR-39; Q494 a                                                          | F1-4  |
| F1-5  | a card without `rowsCount`                                                            | «—» (today «0 cərgə», `ParcelPlantingPanel.tsx:308` `?? 0`)                                                                                                                                                                                 | Q455 note                                                                            | F1-5  |
| F1-6  | `lifespanYears: null, lifespanDefault: 25`; both null                                 | «25 il · standart» as today; both null «—»                                                                                                                                                                                                  | openapi `lifespanDefault`                                                            | F1-6  |
| F1-7  | Tarixçə, `GET /v1/plantings/{id}?farmId=f1`                                           | `PlantingDetailResponseDTO` parses; the losses in the order sent (by date)                                                                                                                                                                  | openapi                                                                              | F1-7  |
| F1-8  | a loss with `lossReasonId` of the system DRIED_OUT, `reason: 'Dried out'`; az then en | «Quruma» / the en label (from `GET /v1/loss-reasons`, not the stored text); a user reason by its name; `lossReasonId: null` → the stored `reason`                                                                                           | D-f1; `systemLabels.ts:119-122`; openapi «a system one is labelled by its systemKey» | F1-8  |
| F1-9  | a loss with `movedToPlantingId` set, `reason: 'Köçürüldü'`                            | shown as a move with the app's own move text (az / en, not the stored text); no «Yenidən əkin», no trash (Q58 a)                                                                                                                            | openapi; `PlantingHistory.tsx:107`, `:119`; data never by UI language                | F1-9  |
| F1-10 | a planting with a 20-tree move and no other loss                                      | Q532 b: one neutral badge «−20 ağac» from `lostCount` (new key az + en); no «itki» / «köçürülüb» split without `movedCount` (no subtraction); with the mock's AN-293 extras (`movedCount` and the lost-only figure) the two badges as today | `planting.repo.ts:525-528`; `useLossBadge.ts:8-13`                                   | F1-10 |
| F1-11 | Kvartallar list summary                                                               | `GET /plantings/parcel-summary?farmId=f1&page=1&limit=100` still sent (entries #2, #3 re-tagged `pending`, BR-39); mock figures as today                                                                                                    | drift #2, #3; Q494 a                                                                 | F1-11 |
| F1-12 | the summary read fails (404, or 422 on the real backend's id pipe)                    | live trees, sort count, maturity and harvest cells «—» (not 0: `ParcelPlantingPanel.tsx:416`); the list and panel work                                                                                                                      | Q455 note; section 2 note                                                            | F1-12 |
| F1-13 | KPI cards, Quba and «Bütün bağlar»                                                    | `GET /plantings/kpis?farmId=f1` / `?farmId=all` still sent (no drift entry); a failed read: the three cards «—», no crash                                                                                                                   | AN-29, AN-30; BR-39                                                                  | F1-13 |
| F1-14 | Tarixçə, `GET /plantings/{id}/seasons` answers 404                                    | the season history «—» (empty), the loss lines with their buttons still render (today one failure replaces the block with `ErrorState`, `PlantingHistory.tsx:164`)                                                                          | drift #7; BR-39 (AN-134)                                                             | F1-14 |
| F1-15 | the same read answers (mock)                                                          | the season lines as today (`PlantingSeason`)                                                                                                                                                                                                | AN-134 extra                                                                         | F1-15 |
| F1-16 | «Bütün bağlar» Əkmələr                                                                | one list read per farm (`farmId=<farm>`); `farmId=all` only on the KPI read                                                                                                                                                                 | `PlantingsView.tsx:296`; BR-05                                                       | F1-16 |
| F1-17 | roles: Viewer, Manager, Mühasib                                                       | Viewer reads, no write controls; Manager writes; Mühasib has no Əkmələr (Q19 a)                                                                                                                                                             | `permissions.ts:6-13`; `rbac-matrix.ts:159`                                          | F1-17 |

**BW8f1 built** (2026-11-21). Tests `src/test/contractBW8f1.test.tsx` (22: F1-1 .. F1-17, F1-8, F1-10 and F1-12 two
each, F1-17 three); first run on the old code 12 of 22 red (F1-1 the parsed `farmId` / `productId`, F1-5, F1-6, F1-8 × 2,
F1-9, F1-10 neutral badge, F1-11, F1-12 × 2, F1-13, F1-14), the 10 green were behaviour that already held (F1-2, F1-3,
F1-4, F1-7, F1-10 with the extras, F1-15, F1-16, F1-17 × 3); then 22 green. Drift: none removed; #2, #3 (`GET
/v1/plantings/{id}` `limit` / `page`, the parcel summary read as `{id}`) and #7 (`/plantings/{id}/seasons`) re-tagged
`pending` with BR-39; `grep -c "slice: 'BW8f'"` 14 → 11 (the 12 tagged BW8f plus the maturity and harvest-window entries
re-tagged in BW8e1 / BW8d1). The guard refused nothing after the re-tag (no entry was deleted).
Code: `plantingSchema` typed `z.ZodType<PlantingResponseDTO & extras>` (every DTO key: `farmId`, `productId`,
`replantOfLossId`, ranges with `treesPerRow` null when not counted), `plantingLossSchema` `z.ZodType<PlantingLossResponseDTO>`
(`lossReasonId`, `updatedAt`, `movedToPlantingId`; `movedToParcelId` gone from the plantings reads), `plantingCardSchema`
`z.ZodType<PlantingDetailResponseDTO & extras>`; the extras (`varietyName` BR-22, `movedCount` / `lossOnlyCount` AN-293,
`currentAge` / `lifeStage` / `lifePercent` / `areaM2` / `rowsCount` BR-39) are optional or default null. «Tarixçə»: a
system reason is named by its `lossReasonId` row's label from `GET /v1/loss-reasons` (the picker's request, every row;
`useLossReasonsQuery`), a user reason, an unknown id or none by the stored text (D-f1, F1-8); a loss with
`movedToPlantingId` reads the app's own text `plantings.history.moved` («20 ağac · Köçürüldü», the prototype's text P:13644;
en «20 trees · Moved») with no replant or trash; the list of plantings in the tab is `lostCount > 0` (moves included).
Badge (Q532 b, built b): without `movedCount` and `lossOnlyCount` one neutral `plantings.card.treesBadge` «− N ağac» from
`lostCount`; with both the two badges as before. Card: `rowsCount` null → `plantings.rowMap.legendUnknown` «— cərgə ·
…» (was «0 cərgə»); neither lifespan → the life row reads «—» with no bar (was hidden); the panel header without the
summary → `plantings.panel.summaryUnknown` «… · — · — sort» (was «— · 0 sort»). The no-route reads (`isNoRoute`: 404,
or 422 where the backend's id pipe meets the word): a failed parcel summary or KPI read leaves the cells «—» without the
error box, a failed season history is no history and the loss lines stay. The replant / fill / void dialogs take a
`LossRef` (the fields they read), so the land row detail's loss still fits them (its shape is BW8e's, F3-18 later).
Mock: `withCounts` answers the DTO keys (`farmId` and `productId` from the parcel, `replantOfLossId` from the record,
`treesPerRow: null`), `lostCount` adds the moves as the backend does (`planting.repo.ts:525-528`), `movedCount` and
`lossOnlyCount` are the AN-293 extras (names noted on AN-293); a stored loss is the DTO plus `movedToParcelId` (the land
row detail's reader, BW8e), answered without it (`lossDto`); seed losses carry the system row id (`lr-f1-dried_out`,
`lr-f1-frost_hail`, `lr-f4-dried_out`) and keep their az text (D-f1); a written loss gets the id of the row its text
names (a typed new reason the new row's), a move `movedToPlantingId` = the planting it made, a replant `replantOfLossId`.
The list keeps `LIST_READERS` (Q536 a, built a).
Deviations from the table: F1-12 / F1-13 / F1-14 - only a 404 / 422 reads «—» (the route the backend lacks); another
failure (500) keeps the error box with «Yenidən cəhd et» (above the loss lines for the season history), the rule of
BW8e1 (`LandKpis`) and of the existing tests plantingsList I-24 / G-2. F1-2 - the field-work sort cell was not tested
(the list, the card and the land «Sortlar» were). The replant and void dialogs still show the stored reason text (their
rows are F3's). Flipped tests: `registryCatalogRc2Dialogs.test.tsx` helper `lossRecord` gets `lossReasonId`,
`movedToPlantingId`, `updatedAt` (type only, same intent). Full suite 3103 of 3103 green (193 files). e2e 42 of 42 green (desktop and phone). Bundle 930.4 / 932 KB gzip
(plantings 206.3 / 245; no raise). Live run `scripts/parity/s3-bw/bw8f1-app.mjs` (outputs `out/bw8f1-app-1280.txt`,
`-390.txt`): every list read `?farmId,page,limit` per orchard (f1, f2), the summary `?farmId,page,limit`, KPIs `?farmId`
(f1, f2, `all` under «Bütün bağlar»), the card `?farmId`, `/loss-reasons ?farmId,page,limit`; the Quba / Şamaxı /
«Bütün bağlar» KPI and list texts, the f1k1 header «3,88 ha · 5 710 ağac · 3 sort», the Fuji card («7 / 25 il · standart
Alma», «− 150 itki»), the row map legend «16 cərgə · 60–75» and the history lines «150 ağac · Quruma», «20 ağac · Şaxta /
dolu» with their two buttons each as before; a move of 20 Fuji trees from f1k3 row 30 to 2-ci kvartal row 1 through the
app gives the badge «20 köçürülüb» and the line «20 ağac · Köçürüldü» without buttons; the land «Sortlar» «Golden, Fuji,
Rozblov» and the row 61 card «−150 Fuji … · Quruma» as before; the Viewer has no write button, the Manager «Redaktə»,
«İtki / köçür», «Sil». No 4xx, no console error, no page overflow at 1280 or 390.

### BW8f2 - planting create, edit, delete (18 rows; drift #4, #10)

| #     | input / action                                                             | expected result                                                                                                                                                                                                                                          | source                                                      | test  |
| ----- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----- |
| F2-1  | «Yeni əkin», retrospective, whole rows 1-10, Golden, age 3, lifespan empty | `POST /v1/plantings` body keys exactly `clientUuid, farmId, parcelId, varietyId, rowRanges, plantDate, treeAge, mode`; `rowRanges: [{fromRow: 1, toRow: 10}]`; no `sectionIndex`, `lifespanYears`, `treesPerRow` keys (no nulls on a create); 201 parses | openapi `CreatePlantingRequestDTO` (optional, not nullable) | F2-1  |
| F2-2  | the same in section 2 with «ağac/cərgə» 70 and lifespan 20                 | `sectionIndex: 2`, `rowRanges: [{fromRow, toRow, treesPerRow: 70}]`, `lifespanYears: 20`                                                                                                                                                                 | openapi                                                     | F2-2  |
| F2-3  | the first POST fails after the mock wrote it, save again                   | the same `clientUuid` (one per open drawer, `PlantingDrawer.tsx:318`); one planting                                                                                                                                                                      | openapi «returns the planting it created»                   | F2-3  |
| F2-4  | «sort/tarix fərqləndir» on range 2 with Fuji                               | Q529 c: the body as today (range keys); the mock makes two plantings (AN-137 extra); a real 422 → error toast «Aralıq üzrə fərqli sort / tarix hələ backend-də yoxdur» (new key az + en); a save without the toggle sends no range key                   | AN-137; `PlantingDrawer.tsx:214-216`                        | F2-4  |
| F2-5  | typing ranges                                                              | `POST /plantings/preview` still sent (#10 re-tagged `pending`, BR-08); «Canlı hesablama», strip and banners as today                                                                                                                                     | drift #10; AN-26                                            | F2-5  |
| F2-6  | the preview answers 404                                                    | figures «—» (area too: `PlantingCalc.tsx:58` `?? 0`), empty strip and banners; save enabled once the form parses (today grey until a fresh answer, `:672`); the backend refuses on save                                                                  | BR-08 «keeps the form usable»                               | F2-6  |
| F2-7  | rows 4-5 where Golden already stands                                       | 409 `R-15` `details.same: [{fromRow: 4, toRow: 5}]` → the «same» text with rows «4–5» (today read from `details.rows` / `kind`)                                                                                                                          | `planting.service.ts:844-850`                               | F2-7  |
| F2-8  | rows 6-9 with Fuji, no count                                               | 409 `R-15` `details.needCount: [{fromRow: 6, toRow: 9}]` → «ağac sayını yazın» text for «6–9»                                                                                                                                                            | same                                                        | F2-8  |
| F2-9  | one section over a whole-row record that carries a count                   | 409 `R-15` with `carveRefused` → the carve-refused text naming its rows (new key az + en if none fits)                                                                                                                                                   | `planting.service.ts:858-864`                               | F2-9  |
| F2-10 | rows past the parcel; section 3 of a 2-section parcel; a short row         | 422 `3.5.5-rows` → range field error; `3.5.5-section` → section field error; `R-15-clip` → the clip text as today (`:490`)                                                                                                                               | `planting.service.ts:1070-1124`                             | F2-10 |
| F2-11 | plant date tomorrow                                                        | 422 `R-17` → the future-date toast as today                                                                                                                                                                                                              | `:995-996`                                                  | F2-11 |
| F2-12 | NEW, 300 trees, 120 seedlings in stock                                     | 409 `STOCK_INSUFFICIENT` `details {requestedMilli: 300000, availableMilli: 120000}` → the shortage text without a number (no subtraction); with the mock's `shortage: 180` extra «180 ting çatmır» as today                                              | Q455 note; AN-294                                           | F2-12 |
| F2-13 | NEW on a locked day                                                        | 423 `LOCKED` R-52 → the lock text                                                                                                                                                                                                                        | `planting.service.ts:186-190`                               | F2-13 |
| F2-14 | edit: sort Fuji, rows 1-12, lifespan cleared                               | `PATCH /v1/plantings/{id}` keys `farmId, updatedAt, varietyId, sectionIndex, rowRanges, plantDate, treeAge, lifespanYears` (`lifespanYears: null` = standard, `sectionIndex: null` = whole rows: both nullable on PATCH); no `parcelId`, no `mode`       | openapi `UpdatePlantingRequestDTO`                          | F2-14 |
| F2-15 | stale edit; edit that leaves rows a loss stands on                         | 409 `STALE_UPDATE` → toast + refetch (`usePlantingMutations.ts:80`); 422 `3.5.5-loss-rows` / `3.5.5-loss-qty` → error toast naming the losses (new keys)                                                                                                 | `planting.service.ts:808`, `:892-903`                       | F2-15 |
| F2-16 | «Sil» on a planting                                                        | `GET /plantings/{id}/delete-check` still sent (#4 re-tagged `pending`, BR-36); with the mock's answer the dialog as today (block list, seasons note)                                                                                                     | drift #4; AN-39; OQ-14 a                                    | F2-16 |
| F2-17 | the delete-check answers 404                                               | Q530 b: «Sil» disabled with the «tezliklə» hint; no `DELETE` sent                                                                                                                                                                                        | §46; Q18; BR-36                                             | F2-17 |
| F2-18 | delete confirmed (mock check clean)                                        | `DELETE /v1/plantings/{id}?farmId=f1` → 200 with the row; toast; lists refetch; 422 `3.5.5-move` (a move's place filled since) → toast; 423 for a NEW one on a locked today → lock text                                                                  | openapi DELETE; `planting.controller.ts:93`, `:127-139`     | F2-18 |

**BW8f2 built** (2026-11-21, `5b8826e1`). Tests `src/test/contractBW8f2.test.tsx` (26: F2-1 .. F2-18; F2-4, F2-14, F2-15 and
F2-18 more than one each, F2-10 three); first run on the old code 18 of 26 red (F2-1 the null keys, F2-4 the AN-137 toast,
F2-5, F2-7 .. F2-10 rows / section, F2-12, F2-13, F2-14 the cleared lifespan, F2-15 loss rows / qty, F2-16, F2-17, F2-18
the 200 row and the move / lock texts; F2-3 was red for a test fault, its second click inside the drawer's 400 ms lock,
fixed in the test: the same key already held); the green ones were behaviour that already held (F2-2, F2-4 no range key,
F2-6, F2-10 clip, F2-11, F2-14 typed lifespan, F2-15 stale, F2-18 dialog delete); then 26 green; the no-re-read assertion
added to F2-18 after the live run was seen red, then green. Drift: none removed; #4
(`GET /v1/plantings/{id}/delete-check`, BR-36, AN-39, Q530 b) and #10 (`POST /v1/plantings/preview`, BR-08, AN-26)
re-tagged `pending`; `grep -c "slice: 'BW8f'"` 11 → 9. Both are `route` entries, which the guard passes through, so the
re-tag refused nothing (the Verify «guard refuses» step has no 422 to see here); the null keys of a create are declared
keys, also invisible to the guard: F2-1 asserts the wire body.
Code: `CreatePlantingRequest` / `UpdatePlantingRequest` typed from `ApiBody<'/v1/plantings', 'post'>` /
`ApiBody<'/v1/plantings/{id}', 'patch'>`, ranges `PlantingRowRangeDTO` plus the AN-137 overrides (`RowRangeInput`);
the drawer's `toRanges` sends `treesPerRow` only when counted (never null, on edit too: the nested DTO is not nullable); a
create leaves out `sectionIndex` (whole rows) and `lifespanYears` (standard); an edit sends `sectionIndex: null` for whole
rows and no `parcelId` / `mode`. R-15 is read from the spans (`carveRefused` → new `errors.carveRefused`, else `same`,
else `needCount`, «4–5» by `formatRowRanges`); refusals by rule: `3.5.5-rows` the rows text, `3.5.5-section` a field error
under «Hara əkilib» (the field had no error slot; new `errors.section`), `3.5.5-loss-rows` / `3.5.5-loss-qty` toasts
(new keys, the backend's spans and figures formatted), a nested 422 on `rowRanges` with a range override the AN-137 toast
(`errors.rangeOverrides`, Q529 c, built c), without one the rows text; STOCK_INSUFFICIENT names the count only from the
mock's AN-294 `shortage`, else `errors.saplingShortUnknown` (no subtraction); every other error through
`useWriteErrorText` (423 R-52 «Dövr bağlıdır (Quba Bağı): …»). «Əkməni sil?»: a 404 / 422 check (`isNoRoute`) keeps «Sil»
disabled in `<ComingSoon>` with no error box (Q530 b, built b); a 500 keeps the error box (G-10); `3.5.5-move` →
`deleteDialog.moveBlocked`, 423 → the lock text; the check read is disabled while the delete runs, so the refresh after
it no longer reads the deleted planting's check (a 404 seen in the live run; test F2-18 seen red first).
Mock: create keys `sectionIndex` / `lifespanYears` / `mode` optional (null taken as missing); PATCH every field optional
(a missing one kept, `lifespanYears: null` = standard, split-off groups the typed lifespan or none); `plantingViolation`
answers the backend shapes (`3.5.5-section` `details.sectionCount`, `3.5.5-rows` `details.rowCount`, R-15
`details {same, needCount, carve}` spans) and the carve refusal of `planCarve` (two whole-row records, a recorded count,
another section, a loss of the record on the rows → `carveRefused`); PATCH refuses `3.5.5-loss-rows` /
`3.5.5-loss-qty` (`assertLossesStay`); NEW on a locked plant date and a NEW delete on a locked today 423 R-52;
STOCK_INSUFFICIENT `details {productId, requestedMilli, availableMilli}` + the `shortage` extra; DELETE 200 with the row.
Deviations from the table: F2-14 - a cleared lifespan on edit is left out of the PATCH (the planting keeps its own), not
sent as `null`: the prototype keeps it (P:13481, read 2026-11-21) and so does test plantingDrawerSave I-18 / G-10; a typed
one is sent. F2-10 - `3.5.5-rows` keeps today's rows text in the drawer callout (not a range field error). F2-9 - the mock
refuses a split by the backend's rules; an allowed split (no count, loss or section there) is still answered as today
(R-15 `same` / `needCount` on the whole-row rows), not carved: the mock does not split records (pre-existing gap). F2-3 -
the lost answer is a network error before the mock wrote; the same `clientUuid` on the retry and one planting are
asserted. Flipped tests: none (the listed drawer, delete, term and land tests stayed green unchanged). Full suite 3129 of 3129 green (194 files).
e2e 42 of 42 green (desktop and phone). Bundle 932 / 932 KB gzip (plantings 206.7 / 245; at the limit, no raise). Live run
`scripts/parity/s3-bw/bw8f2-app.mjs` (outputs `out/bw8f2-app-1280.txt`, `-390.txt`): the f2k4 create body
`{clientUuid, farmId, mode, parcelId, plantDate, rowRanges, treeAge, varietyId}` with `[{fromRow: 1, toRow: 10}]`, the block create
with `sectionIndex: 1`, `treesPerRow: 30`, `lifespanYears: 20`, the f1k1 section 2 Rozblov rows 60-62 refused with the
carve text, the e5 edit PATCH `{farmId, plantDate, rowRanges, sectionIndex: null, treeAge, updatedAt, varietyId}` and «5 /
22 il» kept, the e2 edit to rows 63-75 refused «Cərgə 60–62: bu əkmənin itkiləri …», the e9 delete (seasons note, `DELETE
?farmId`, «Yadda saxlanıldı», «əkmə yoxdur»), the land f2k4 «Sortlar» «Golden» and the Şamaxı list; the only 4xx are the
two intended refusals (409, 422), no other console error, no page overflow at 1280 or 390.

### BW8f3 - losses, moves, replant, fill, void (18 rows; drift #1, #5, #6, #11)

| #     | input / action                                                                       | expected result                                                                                                                                                                           | source                                                              | test  |
| ----- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----- |
| F3-1  | loss 5, reason «Quruma» (system), no rows                                            | `POST /v1/plantings/{id}/losses` body exactly `{clientUuid, farmId, qty: 5, lossReasonId: <DRIED_OUT id>, lossDate}`; no `reason`, `saveReason`, `fromRow`, `toRow` keys                  | openapi; drift #11                                                  | F3-1  |
| F3-2  | «+ Başqa səbəb…» «Su basması»                                                        | `{clientUuid, farmId, qty, reason: 'Su basması', lossDate}`; no `lossReasonId`; the reason tab and the picker refetch (it joined the catalogue)                                           | `planting.controller.ts:72-75`; P:13650                             | F3-2  |
| F3-3  | typed reason «Su»                                                                    | field error «ən azı 3» as today; no request                                                                                                                                               | `lossFormSchema` `schemas.ts:524-529`; openapi `reason` minLength 3 | F3-3  |
| F3-4  | typed reason equal to a switched-off reason                                          | 422 `3.10.5-fk` → field error under the reason: «Bu səbəb söndürülüb — Reyestrdə yandırın və ya siyahıdan seçin.» (new key az + en)                                                       | Q272 (`OPEN-2026-11-19.md:1671`)                                    | F3-4  |
| F3-5  | the answer                                                                           | 201 `PlantingLossResponseDTO` parses (today parsed as a card, cmp-land #16); card, list, badges refetch; toast as today                                                                   | openapi                                                             | F3-5  |
| F3-6  | retry after a lost answer; close and reopen the dialog                               | the same `clientUuid` in the open dialog (one loss); a new one after reopening                                                                                                            | openapi; BW8b B1-3 pattern                                          | F3-6  |
| F3-7  | rows «60-68» typed                                                                   | `GET /plantings/{id}/row-trees?farmId&fromRow=60&toRow=68` still sent (#6 re-tagged `pending`, BR-39); the live count and the limit as today                                              | drift #6; AN-19                                                     | F3-7  |
| F3-8  | row-trees answers 404                                                                | the live count «—»; save allowed with qty ≥ 1 and a valid date (today blocked, `LossDialog.tsx:131`); a backend 422 `3.5.5-loss-qty` `details.room` → qty field error naming the room     | BR-08 rule; `planting.service.ts:563`                               | F3-8  |
| F3-9  | qty above the planting's live trees, no rows                                         | 422 `3.5.5-loss-qty` `details.liveCount` → qty field error (matched by rule, today by `field: 'qty'`)                                                                                     | `planting.service.ts:558`                                           | F3-9  |
| F3-10 | loss date before the plant date                                                      | 422 `3.5.5-loss-date` (no details) → date field error as today's text                                                                                                                     | `:550-551`                                                          | F3-10 |
| F3-11 | rows not the planting's; only `fromRow` sent (test)                                  | 422 `3.5.5-loss-rows` → rows field error                                                                                                                                                  | `:1039-1053`                                                        | F3-11 |
| F3-12 | move 20 trees, rows 60-68 → kvartal 2 rows 1-2                                       | `POST /v1/plantings/{id}/moves` keys `clientUuid, farmId, qty, moveDate, fromRow, toRow, targetParcelId, targetFromRow, targetToRow`; 201 `{loss, planting}` parses; toast as today       | openapi `MoveTreesRequestDTO`; Y-08                                 | F3-12 |
| F3-13 | move onto rows where the sort stands with no open place; target rows past the parcel | 409 `3.5.5-move` → toast (new key); 422 `3.5.5-move` → target-rows field error                                                                                                            | `planting.controller.ts:93`; `planting.service.ts:430-439`          | F3-13 |
| F3-14 | «Yenidən əkin» on a loss with rows                                                   | `GET …/replant-check` still sent (#5 re-tagged `pending`, AN-295); body `{clientUuid, farmId, qty, plantDate}` (no `treeAge`: backend 1); 201 planting parses                             | openapi; `planting.service.ts:632`                                  | F3-14 |
| F3-15 | replant-check answers 404                                                            | no block on open, maximum «—», save with qty ≥ 1; 422 `3.5.5-replant` `details.free` / `lossQty` → qty field error naming the maximum; `3.5.5-replant-date` → date field error            | `planting.service.ts:601-620`                                       | F3-15 |
| F3-16 | «Yeri doldurulub»; on an already filled loss                                         | `POST …/fill {farmId}` → 200 loss DTO parses (today a card); 422 `3.5.5-loss-filled` → toast + refetch (mock today 409)                                                                   | openapi                                                             | F3-16 |
| F3-17 | void with «səhv yazılıb»                                                             | `DELETE /v1/plantings/{id}/losses/{lossId}?farmId=f1`; Q531 a: the reason stays in the body (mock stores it; BR-42); 200 loss DTO; a filled one 422 `3.5.5-loss-filled` → toast + refetch | drift #1; BR-42                                                     | F3-17 |
| F3-18 | the same dialogs from the land row detail (`ParcelPage`)                             | the same bodies and answers as F3-14 .. F3-17                                                                                                                                             | `pages/ParcelPage.tsx`; Q57 a                                       | F3-18 |

**BW8f3 built** (2026-11-21, `312381c9`). Tests `src/test/contractBW8f3.test.tsx` (25: F3-1 .. F3-18; F3-1 two (the
body, the picker value by id in az / en), F3-15 three, F3-16, F3-17, F3-18 two each, D-f1 one for the replant / void
dialogs); first run on the old code 24 of 25 red (every row but F3-3, the «ən azı 3» check that already held); then 25
green. Three test faults fixed in the test, not the code: the mock's answers are under `data` / `error` (the `send`
helper), F3-9 asked a room above the planting's live trees (the backend checks `liveCount` first, so the test now asks
row 60's live trees + 1), F3-11 / F3-15 / F3-17 (row 60 left no live tree for qty 1, a second save inside the replant
dialog's 400 ms lock, the filled seed loss hid a replant button the helper waits for). Drift: removed #1 (`DELETE
/v1/plantings/{id}/losses/{lossId}` `farmId` required) and #11 (`POST /v1/plantings/{id}/losses` `saveReason`); re-tagged
`pending` #5 (`GET …/losses/{id}/replant-check`, AN-31, AN-295: BR-39) and #6 (`GET /v1/plantings/{id}/row-trees`, AN-19:
BR-39); `grep -c "slice: 'BW8f'"` 9 → 5. With the two entries gone the guard refused 7 existing tests on 422 (plantings
«records a loss», S4 RB-21, plantingLossVoid V-3, G-9, S4 RB-22, landRowLosses B-30, registryCatalogRc2Dialogs Q211 a),
then green with the code.
Code: `CreateLossRequest` / `CreateMoveRequest` / `ReplantRequest` typed from `ApiBody<…>` (`ReplantRequest` without
`treeAge`: the backend's default 1); the loss dialog sends one `clientUuid` per open dialog (loss and move), a picked
reason as `lossReasonId` (the picker's value is the row id; `LOSS_STORED` and `lossReasonOption` removed from
`systemLabels.ts`, D-f1), a typed one as `reason` (it joins the catalogue, the «İtki səbəbləri» reads refetch), the rows
only when named (no nulls); the answers parse `PlantingLossResponseDTO` (loss, fill, void) and `PlantingMoveResponseDTO`
(`plantingMoveSchema`). Refusals by rule on their fields: `3.5.5-loss-qty` `room` → «… ~N ağac var …», `liveCount` → the qty
range text, `3.5.5-loss-date` → the date text, `3.5.5-loss-rows` → the rows field (it had no error slot), `3.10.5-fk` → new
`lossDialog.reasonOff` under «Səbəb» (Q272), `3.5.5-move` field `targetFromRow` / `targetToRow` → the target rows text,
field `qty` with `free` → new `lossDialog.moveRoom`, the 409 → new `lossDialog.moveSame` toast. A row-trees 404 leaves the new
`lossDialog.rangeUnknown` «Cərgə N: … hazırda — ağac …» and the save open (BR-08). Replant: one `clientUuid` per open
dialog; a replant-check 404 opens the form unblocked with «maksimum — ağac» and an empty count; a 500 keeps the error and no
form (G-4b); `3.5.5-replant` `free: 0` → the blocked card with the mark (was a 409 `kind`; the R-15 `SAME` / `NEED_COUNT`
reading is gone: the backend replant has no R-15 check, `planting.service.ts:569-575`), `free` / `lossQty` → the qty texts
naming the backend's figure, `3.5.5-replant-date` → new `replantDialog.dateRange`. Fill, replant and void on 422
`3.5.5-loss-filled` → new `replantDialog.alreadyFilled` toast, the dialog closes and the farm's reads refetch
(`refreshAfterLoss`; a void's 404 / 409 still just closes, G-1). Void: `DELETE …?farmId` with `{reason}` in the body (Q531 a,
built a). The replant and void dialogs name a system reason by its row (`useLossReasonText`, shared with «Tarixçə»); the
land row detail's loss has no `lossReasonId` (BW8e) and shows its stored text. Every success toast follows the awaited
`mutateAsync`, not a per-call callback.
Mock: losses take `clientUuid` (a retry answers the loss it made), `lossReasonId` xor `reason` (`3.5.5-loss-reason`), a
switched-off or another farm's reason by id or by folded name 422 `3.10.5-fk`, the backend's order of checks
(`lossViolation`: `3.5.5-loss-rows` with `details.rows` spans, `3.5.5-loss-date` `{plantDate, today}`, `3.5.5-loss-qty`
`liveCount` then `room`), 201 loss DTO; moves `clientUuid` (retry), the target of the same product (`refusedMove` 422
`3.5.5-move` with the field), the loss checks, the variety on the target rows only into an open loss's place of it (409
`OVERLAP_CONFLICT` rule `3.5.5-move`; such a move fills that loss), 201 `{loss, planting}`; replant `clientUuid` (retry),
`treeAge` default 1, `3.5.5-loss-filled`, `3.5.5-replant-date`, `3.5.5-replant` `lossQty` then `free`; fill 200 loss DTO, 422
`3.5.5-loss-filled`; void `farmId` from the query, the body's reason optional (≥ 5 when sent, AN-38 extra), a moved loss whose
planting stands 422 `3.5.5-move`, filled 422 `3.5.5-loss-filled`, 200 loss DTO. The stored `reason` text stays (D-f1).
Deviations from the table: F3-17 - a filled void shows the toast and closes (as the table) but a 404 / 409 still closes
without a toast (the existing G-1, P:13660). F3-15 - the count starts empty when no check was read (no maximum to default
to). F3-13 - the mock's 409 `details.same` is the target run, not the backend's overlap spans; the mock does not check the
target rows' free room (backend `freeByRow`), so the `qty` / `free` refusal is reached only by a test override. F3-4 - the
void reason is not stored by the mock (no reader). Flipped tests: plantingReplant G-4 (the late block now from 422
`3.5.5-replant` `free: 0`, same intent); registryCatalogBW8b2 B2-5 and registryCatalogRc2Dialogs I-9 / I-10 (the picker's
value is the row id, D-f1: same intent, the value never follows the UI language); registryCatalogRc2Dialogs «a folded
match of an off reason» (changed intent by Q272 (`docs/questions/OPEN-2026-11-19.md:1671`, «Qurulan a dəyişməlidir»): a
typed name of a switched-off reason is refused with `reasonOff`, no loss, no twin). Full suite 3154 of 3154 green (195 files). e2e 42 of 42 green (desktop and phone). Bundle
933.7 / 935 KB gzip (plantings 207.1 / 245; the total raised 932 → 935 KB in its own commit `34d2361d`, Q500 b). Live run `scripts/parity/s3-bw/bw8f3-app.mjs` (outputs `out/bw8f3-app-1280.txt`, `-390.txt`): the f1k1 Fuji loss
`{clientUuid, farmId, lossDate, lossReasonId, qty}` («Yadda saxlanıldı», badge «− 155 itki»), the typed «Su basması» on row 63
(`row-trees ?farmId,fromRow,toRow`, «Cərgə 63: … ~70 ağac», body `{clientUuid, farmId, fromRow, lossDate, qty, reason,
toRow}`, then listed in «Reyestr › İtki səbəbləri»), the move of 20 to 2-ci kvartal (the nine `MoveTreesRequestDTO` keys,
«20 ağac köçürüldü», «20 ağac · Köçürüldü» in «Tarixçə»), the move onto 3-cü kvartal's Fuji (the intended 409, the
`moveSame` toast), the Fuji replant (`replant-check ?farmId`, «maksimum 140 ağac (boş yer)», body `{clientUuid, farmId,
plantDate, qty}`), the Rozblov mark (`/fill {farmId}`), the void of the 5-tree loss and of the row-63 loss from the land
row card (`DELETE ?farmId` body `{reason}`), the row 61 card «… → yeri doldurulub (…)»; the only 4xx is the intended 409,
no other console error, no page overflow at 1280 or 390.

### BW8f4 - seasons, marks, windows, bearing year, close / reopen (19 rows; drift #8, #9, #12, #13; maturity per Q535)

| #      | input / action                                                            | expected result                                                                                                                                                                                                                | source                                                   | test          |
| ------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | ------------- |
| F4-1   | Sezonlar, Quba                                                            | `GET /v1/seasons?farmId=f1&page=1&limit=100`; rows exactly `SeasonResponseDTO` (with `harvestDone`, no `productName`, `closedBy`, `closedAt`, `closeReason`, `denominatorSuspect`) parse                                       | openapi                                                  | F4-1          |
| F4-2   | a season without `productName`                                            | the product label from the products list; a deleted product «—»; with the mock's BR-22 extra as today                                                                                                                          | BR-22                                                    | F4-2          |
| F4-3   | a closed season without who / when / why                                  | the archive line shows dates only, «—» for the missing parts (`SeasonsPanel.tsx:572`); with the mock extras as today                                                                                                           | AN-42; BR-39                                             | F4-3          |
| F4-4   | `harvestDone: [{varietyId: fuji, doneOn: '2026-10-05'}]`                  | Fuji «yığım bitdi 05.10.2026» from the season row (Q534 a), also when the status read fails                                                                                                                                    | openapi; Y-04                                            | F4-4          |
| F4-5   | Sahib, sort modal, «Yığım bitdi»                                          | `POST /v1/seasons/{id}/varieties/{varietyId}/harvest-done {farmId}` → 200 season; the mark shows; `PUT …/done` never sent                                                                                                      | drift #12                                                | F4-5          |
| F4-6   | «Geri al»; the same twice (two tabs)                                      | `POST …/harvest-reopen {farmId}`; the second → 409 → toast + refetch                                                                                                                                                           | `season.service.ts:230-232`                              | F4-6          |
| F4-7   | a mark on a closed season (test)                                          | 409 → toast + refetch                                                                                                                                                                                                          | `season.service.ts:216`                                  | F4-7          |
| F4-8   | window dates (Sahib)                                                      | `PUT /farms/{farmId}/varieties/{id}/harvest-window` still sent (#13 re-tagged `pending`, BR-39); a failure → error toast, the field goes back (today's 500 path, `seasonSort.test.tsx:267`)                                    | drift #13; AN-141; D-f3                                  | F4-8          |
| F4-9   | the status read answers 404                                               | no window («— təyin edin»), no out-of-window or ended warning, no «hazır N / M» text; the strip «Açıq» (`SeasonStrip.tsx:27`); the marks still from F4-4                                                                       | drift #9; Q534 a                                         | F4-9          |
| F4-10  | the bearing-year rows                                                     | `GET /v1/seasons/{id}/parcels?farmId=f1&page=1&limit=100`; `young: true` → «cavan»; `bearingYear: 2027, ownerSet: true` → 2027 «əl ilə»; `ownerSet: false` → «avtomatik»; `plantYear: null` → the no-plant-year text           | openapi; Z-09 b; `SeasonsPanel.tsx:226-295`              | F4-10         |
| F4-11  | Sahib types 2028; then «Avtomatik»                                        | `PATCH /v1/seasons/{id}/parcels/{parcelId} {farmId, updatedAt: <row's>, bearingYear: 2028}`, then `bearingYear: null`; 200 row; `PUT /parcels/{id}/maturity` never sent (Q535 a)                                               | openapi; recheck land#23                                 | F4-11         |
| F4-12  | another tab changed the year; year 1900                                   | 409 → toast + refetch; 1900 reverts in the field, no request (1901..2199 as today, `SeasonsPanel.tsx:282`)                                                                                                                     | `season.service.ts:362`; `plantings.constant.ts:46`      | F4-12         |
| F4-13  | «Sezonu bağla»                                                            | `GET /seasons/{id}/close-checks` still sent (#8 re-tagged `pending`, BR-08); the six rows as today on the mock                                                                                                                 | drift #8; AN-140; Q533 a                                 | F4-13         |
| F4-14  | the close-checks read answers 404                                         | the reason box shows, save after a 3-letter reason (`CloseSeasonDialog.tsx:158` `checks.isError`); `POST /v1/seasons/{id}/close {farmId, endOn, reason}`                                                                       | today's error path; openapi                              | F4-14         |
| F4-14b | the close-checks read answers 404 / 422 (no route) vs 500 (gate BG3 G-25) | 404 / 422: a muted «—» where the checks sit, no `role=alert` «Qeyd tapılmadı.»; 500: the error alert stays; both keep the reason box and the save                                                                              | Q494 a, BW8f1 rule (`isNoRoute`, `plantingsApi.ts:51`)   | F4-14, F4-14b |
| F4-15  | close without a reason while a check is amber                             | 422 `R-07a-checks` `details.warnings: [{check: 'UNFINISHED_VARIETIES', varietyIds}]` → the reason box opens and lists the named checks (NO_HARVEST, UNFINISHED_VARIETIES, OPEN_WORK, OVERSOLD texts; sort names from the list) | `season.service.ts:103-105`, `:465-470`; recheck land#25 | F4-15         |
| F4-16  | end before the start; already closed                                      | 422 `R-07a` `details {field: 'endOn', startOn, today}` → date field error; 409 → toast, the dialog closes (as today)                                                                                                           | `season.service.ts:92-101`                               | F4-16         |
| F4-17  | «Yenidən aç» with «səhv bağlanıb»                                         | `POST …/reopen {farmId, reason}` as today; 409 `R-07a-reopen` → toast + refetch; 423 `R-07a-reopen` → toast, no refetch                                                                                                        | `season.service.ts:166-179`                              | F4-17         |
| F4-18  | Manager, Viewer                                                           | no close / reopen / mark / window / year controls (`permissions.ts:12`); mock 403 `FORBIDDEN_SCOPE` on each write                                                                                                              | `rbac-matrix.ts:95`                                      | F4-18         |
| F4-19  | the season's sort table figures                                           | `GET /v1/finance/maya` as today (D-f2)                                                                                                                                                                                         | D-f2                                                     | F4-19         |

Rows: F1 17, F2 18, F3 18, F4 19 = 72.

**BW8f4 built** (2026-11-21). Tests `src/test/contractBW8f4.test.tsx` (23: F4-1 .. F4-19; F4-1 two (the wire and the
mock's DTO keys, the exact-DTO parse), F4-15 two (the dialog, the mock's `warnings` shape), F4-18 two (the controls, the
mock's 403s), one drift test); first run on the old code 17 of 23 red; the 6 green were behaviour that already held (the
exact DTO parsed because the old schema ignored `harvestDone`, F4-2 «—», F4-14, F4-17, F4-18 controls, F4-19); then 23
green. Two test faults fixed in the test: F4-10 had two «Kvartal: 3» toggles (the override answers every season), F4-12
read the field after the 409 while it still held the typed year (the code now puts the saved year back, below). Drift:
removed `PUT /v1/seasons/{id}/varieties/{id}/done` (#12) and `PUT /v1/parcels/{id}/maturity` (Q535 a); re-tagged
`pending` `GET /v1/seasons/{id}/close-checks` (#8, BR-08), `GET /v1/seasons/{id}/status` (#9, BR-39) and
`PUT /v1/farms/{id}/varieties/{id}/harvest-window` (#13, BR-39; BW8d1 had moved it to `BW8f`, D-f3);
`grep -c "slice: 'BW8f'"` 5 → 0. All five are `route` entries, which the guard always lets through
(`contractGuard.ts:120-123`), so deleting them made no existing test fail on 422; the flips came from the tests that
named the routes. Record run (`VITE_CONTRACT_DRIFT_RECORD=true`, plantings, season, contractBW8f / BW8e, land, fieldWork,
registry, 111 files): five `[contract-drift]` lines, none a season, planting or maturity operation (loss-reasons DELETE
`farmId`, its delete-impact route, tenure PATCH and parcels POST query `farmId`, users PATCH `email`: the refusals
other slices' tests send on purpose); 4 tests fail in record mode because it refuses nothing (not identified by name).
Code: `seasonSchema` typed `SeasonResponseDTO` + extras (`productName`, `closedBy` / `closedAt` / `closeReason`,
`denominatorSuspect`: mock extras, BR-22 / AN-42); new `seasonParcelSchema` (`SeasonParcelResponseDTO`) and
`useSeasonParcelsQuery` (`GET /v1/seasons/{id}/parcels`, every page); the status schema keeps only what the backend
lacks (windows, warnings, «hazır N / M», young count / cost per parcel). Bodies `ApiBody<…>`: `SetBearingYearRequest`,
`HarvestMarkRequest`, `CloseSeasonRequest`, `ReopenSeasonRequest`. Sezonlar panel (Q534 a): a row's mark from the
season's `harvestDone`, its window and warnings from the status read; a status 404 / 422 shows the rows (planted
varieties of the product, the maya's and the marked ones, by name) with «— təyin edin», no warning, no «N/M bitdi»
chip, no error box; another status error keeps the error box as before. «Kvartallar» rows from the season parcels
(`young` → «cavan — sərmayə», `bearingYear`, `ownerSet` → «əl ilə» / «avtomatik»), the young count / cost and «N kq
yığım var» from the status read (without it only «hamısı məhsuldar» when no row is young). The year is written
`PATCH /v1/seasons/{id}/parcels/{parcelId} {farmId, updatedAt: <row's>, bearingYear}`; a failed save puts the saved year
back in the field, a 409 refreshes the farm's reads; «Avtomatik» and «Bu sezondan məhsuldar» run one write at a time
with a spinner (`useInFlight`). Marks: `POST …/harvest-done` or `…/harvest-reopen {farmId}` by the mark on screen,
200 season parsed; a 409 toasts and refreshes. Close dialog: a 422 R-07a-checks keeps its re-read of the checks and
now also opens the reason box with the named checks (new keys `closeDialog.warningsTitle`, `closeDialog.warnings.*`
az + en; sort names from the list); a 422 R-07a shows the date error under the date (`endBeforeStart` with the
backend's `startOn`, else `endInFuture`), the dialog stays. A closed season without `closedAt` shows «bağladı: — · —».
Mock: `GET /v1/seasons` answers `seasonDto` (the stored record + `harvestDone` from `db.seasonMarks`, the store the
finance Maya reads, `harvestDoneOn`); `createdAt` seeded; new `GET` / `PATCH /v1/seasons/:id/parcels[/:parcelId]` (from
`maturityOf` and `db.maturityOverrides`; the parcel's `updatedAt` is the token and is bumped by a change; the same year
200 with no token check; stale 409; 1901..2199; owner only); `POST …/harvest-done` / `…/harvest-reopen` (owner only,
422 R-07g for another product's variety, 409 R-07g closed / already as asked, 200 season); close 422 R-07a `details
{field: 'endOn', startOn, today}` and R-07a-checks `details {field: 'reason', warnings[{check, varietyIds?, count?}]}`
with the backend's four checks (late sales stay a row of the read only, Q533 a), the reason stored whenever sent; reopen
409 with rule `R-07a-reopen`; close / reopen answer the DTO. Removed: `PUT /v1/parcels/:id/maturity`,
`PUT /v1/seasons/:id/varieties/:varietyId/done`, `SetMaturityRequest`, `SetHarvestDoneRequest`. Owner questions: Q533 a,
Q534 a, Q535 a built (MORNING_QUESTIONS.md); no new question. API needs: AN-43 (marks covered, windows open), AN-44
(Sezonlar rows covered, the list chip still on the parcel summary). Deviations from the table: F4-12 - 1900 on an
automatic row reverts with no request; on a manual row it still returns the parcel to automatic (`bearingYear: null`,
P:7289-7290, as before). F4-17 - already held (409 / 423 → «blocked» toast and close; a refresh only on 409). Flipped tests (same intent): contractBW8d1 D-d1 (the
harvest window entry left BW8d: now `pending` with BR-39, not `BW8f`), contractBW8e1 D-e1 and contractBW8e4 E4-8 (the
maturity entry handed to BW8f is gone; E4-8 records the `PATCH …/parcels/{parcelId}` write), seasonSort S4 RB-26 (one
`POST …/harvest-done` instead of one `PUT …/done`). Full suite 3177 of 3177 green (196 files). e2e 42 of 42 green (desktop and phone). Code commit `e6e2cec5`. Bundle 935.1 / 937 KB gzip (plantings 207.8 / 245;
the total raised 935 → 937 KB in its own commit `683db2e2`, Q500 b). Live run `scripts/parity/s3-bw/bw8f4-app.mjs`
(outputs `out/bw8f4-app-1280.txt`, `-390.txt`): the strip «Quba Bağı · Alma · 01.01.2026 → açıq», the sort rows as before
(Golden «✓ bitdi · 25.09.2026» from the season row), reads `GET /v1/seasons ?farmId,page,limit`, `…/status ?farmId`,
`…/parcels ?farmId,page,limit`, `/finance/maya ?farmId,seasonId`; Fuji «Yığım bitdi» (`POST …/harvest-done` body
`{farmId}`, «✓ bitdi · 21.11.2026») and «Geri al» (`…/harvest-reopen`), the window (`PUT …/harvest-window {from,to}`,
«01.09–08.10»), 1-ci kvartal 2028 (`PATCH …/parcels/f1k1 {bearingYear,farmId,updatedAt}`, «cavan — sərmayə», «əl ilə»)
then «Avtomatik» (back to «məhsuldar», «avtomatik»), the close with a reason (the six rows, `POST …/close
{endOn,farmId,reason}`, «Sezon bağlandı»), the reopen (`POST …/reopen {farmId,reason}`, «Sezon yenidən açıldı»), the Maya
tab and the field-work journal, the Manager's panel (no «Sezonu bağla», no «Yığım bitdi», the window disabled); no page
overflow at 1280 or 390. Found: after the reopen the deleted next season's block is still mounted while the farm's reads
refresh, so its status, maya and (new) parcels reads answer 404 once (three console lines) before the season list drops
it; the status and maya part is the same refresh as before BW8f4 (`refreshAfter` invalidated the farm), not fixed here.

## 11. Verify (per sub-slice, then the slice)

1. Delete (or re-tag) the sub-slice's drift entries first and run its existing tests: the calls that still drift fail
   with the guard's 422; record the count; then build until green.
2. Record run with `VITE_CONTRACT_DRIFT_RECORD=true` over the plantings, land, field-work and registry tests: no
   `[contract-drift]` line names a BW8f operation or `PUT /v1/parcels/{id}/maturity` (Q535 a).
3. End state: `grep -c "slice: 'BW8f'" src/mocks/contractDrift.ts` = 0; `pending` +10 (#2 .. #10, #13); removed 3
   (#1, #11, #12) + the maturity entry under Q535 a; `apiContractBw8a.test.ts` green.
4. `npm run api:check` exit 0; `npm run typecheck` (bodies typed `ApiBody<…>`: every `clientUuid`, the one-of reason);
   `npm run i18n:check` (new keys: R-15 carve refusal, the 3.5.5-* texts, the switched-off reason, the move text, the
   four close checks, AN-137 toast); `npm run guards` (each new `<ComingSoon` with its AN).
5. The slice's own tests by hand; the hooks run the rest.
6. Own live run at 1280 / 390 (`npx vite`, new `scripts/parity/s3-bw/bw8f<n>-app.mjs`): Kvartallar list and panel,
   drawer create / edit / delete, loss / move / replant / fill / void from Əkmələr and from the land row detail,
   Sezonlar (marks, window, bearing year, close, reopen); network log: body keys = openapi sets (plus the `pending`
   routes), no 4xx except intended refusals, no `CONTRACT`.
7. `npm run e2e` once before the gate.

## 12. Open questions

- **Q529 - Per-range sort / date / age («sort/tarix fərqləndir», AN-137).** Fact: the drawer sends `varietyId`,
  `plantDate`, `treeAge` inside `rowRanges[]` (`PlantingDrawer.tsx:214-216`) and the mock makes one planting per group;
  the backend validates each range as `{fromRow, toRow, treesPerRow}` only (`BE:src/modules/plantings/models/planting/create-planting-request.dto.ts:96-97`,
  cmp-land #22), so such a save is 422 on the real backend; `Backend Handoff.md:66` says «1 əkmə = 1 sort»; the BR file
  left it to you because of atomicity (`BACKEND_REQUESTS.md:800-801`). Choices: a) the app posts one planting per group
  (several requests, not atomic: the first may save and the second fail); b) the toggle shows «tezliklə» until the
  backend splits (AN-296); c) the toggle stays, the body as today: the mock works, on the real backend only a save
  that uses the toggle fails with a clear toast; AN-296 asks the backend. Tövsiyəm: c (nothing you have goes
  silently, plain saves are unaffected, and the one-transaction split stays the backend's job instead of a non-atomic
  frontend loop).
- **Q530 - «Sil» while the backend has no delete guard.** Fact: the backend deletes a planting with its losses and has
  no work / harvest check (`planting.service.ts:273-279`); your §46 says such a planting is only archived (BR-36);
  the app asks `GET /plantings/{id}/delete-check` first (mock). Choices: a) a failed check read → the plain confirm (the
  Q494 a rule for impact reads) → on the real backend a planting with work can be deleted; b) a failed check read →
  «Sil» disabled with «tezliklə» until BR-36 (Q18's earlier answer); with the mock check as today. Tövsiyəm: b (data
  loss against §46 is the one case where «—» is not harmless).
- **Q531 - Reason of a loss void.** Fact: `DELETE …/losses/{lossId}` takes `farmId` in the query and no reason (BR-42
  asks one); the prototype asks a reason of 5+ letters (P:13659-13660). Choices: a) the dialog keeps the reason and sends
  it in the DELETE body (the mock stores it; the real backend ignores a body it does not read - not verified - until
  BR-42); b) the reason field goes until BR-42; c) the reason as a query key (the real backend refuses it, 422).
  Tövsiyəm: a (the feature stays, the void works on both; BR-42 is filed).
- **Q532 - Lost trees and moved trees.** Fact: the backend's `lostCount` adds every loss, moves included
  (`planting.repo.ts:525-528`), and has no moved count; the prototype shows «−N itki» without moves and «N köçürülüb»
  apart (P:8993 per `schemas.ts:53`, `useLossBadge.ts:8-13`); the app may not subtract (your Q455 note). Choices: a) the
  badge shows the backend's figure as «itki» (moves included) and no moved badge until AN-293; b) one neutral badge
  «−N ağac» (new text) until AN-293. Tövsiyəm: b (with a the word «itki» would be wrong for moved trees; b says only
  what the figure is).
- **Q533 - The close window's six rows.** Fact: the backend has four amber checks on submit (NO_HARVEST,
  UNFINISHED_VARIETIES, OPEN_WORK, OVERSOLD) and no pre-save read; the app shows six rows from the pending read (with
  «gec satış» and «məxrəc»); the re-check says «drop the lateSales / denominator rows» (`recheck-2026-11-19.md:85`).
  Choices: a) keep the six rows while the pending read answers (mock); on the real backend the reason box and the 422's
  four checks (F4-14, F4-15); b) drop «gec satış» now and map «məxrəc» to OVERSOLD. Tövsiyəm: a (dropping a prototype row
  is a cut that needs your word; BR-08 already asks the pre-save read).
- **Q534 - Where the season marks and bearing years come from.** Fact: the backend now has the marks
  (`SeasonResponseDTO.harvestDone`) and the bearing years (`GET /v1/seasons/{id}/parcels`, Z-09 b) but no windows, no
  out-of-window count, no «hazır N / M», no young-parcel cost per parcel (BR-39, AN-141); the app reads all of them from
  one mock route `/seasons/{id}/status`. Choices: a) marks and bearing years from the backend reads, the rest from the
  pending status read («—» / no window on its failure); b) everything stays on the pending status read until AN-141 (only
  the writes move). Tövsiyəm: a (on the real backend b would show no mark and no bearing year at all although the
  backend has them).
- **Q535 - Which slice removes the maturity drift entry.** Fact: `PUT /v1/parcels/{id}/maturity` is tagged BW8e by its
  `/parcels` path (`contractDrift.ts:442-447`); only the Sezonlar panel calls it (`plantingsApi.ts:156-157`); the backend
  replaced it with `PATCH /v1/seasons/{id}/parcels/{parcelId}`. Choices: a) BW8f4 removes it (same panel and data as
  Q534); b) BW8e. Tövsiyəm: a (as Q522 a for the harvest window; the BW8e draft should list it as done by BW8f).
- **Q536 - The Operator's and Aqronom's plantings read.** Fact: field-work forms read the plantings list for the sorts
  of a parcel (`useFieldWorkLookups.ts:25`), and the mock lets the Operator and the Aqronom read it
  (`handlers/plantings.ts:44-49`, AN-59, LND-27); the backend gives both `PLANTINGS` NONE (`rbac-matrix.ts:244`,
  `:287`), so their sort pickers would be empty. Choices: a) the mock keeps them as readers, AN-59 goes to the backend as
  a BR (BR-14 already asks the Aqronom's land and field-work reads), BW8g decides the picker's source; b) the mock
  follows the backend now. Tövsiyəm: a (b breaks the Operator's plan drawer with nothing in its place).

Not asked again (answered or settled): Q19 a (Mühasib), Q450 a / Q463 (written names), Q272 (switched-off reason),
Q56 a, Q57 a, Q58 a, OQ-14 a, OQ-16 a, Q455 note (no frontend arithmetic: F2-12 shortage, F1-5 / F1-12 «—»), BR-08
(form usable while a preview is missing: F2-6, F3-8, F3-15).

## 13. Conflicts found

1. The guard reads `/plantings/parcel-summary` and `/plantings/kpis` as `GET /v1/plantings/{id}`
   (`contractGuard.ts:44-54`): drift #2 / #3 are the summary, the KPI read has no entry; on the real backend both answer
   422 on the UUID pipe, not 404 (section 2 note), so the «—» fallback must catch any error.
2. `PUT /v1/parcels/{id}/maturity` is tagged `BW8e`, the harvest window `BW8d`; both are plantings calls (Q535, D-f3).
3. Backend `lostCount` includes moves; the app and the prototype keep them apart (Q532).
4. The backend deletes a planting without a work guard; §46 and Q18 say archive only (Q530, BR-36).
5. Q19 a hides Əkmələr from the Mühasib; the backend gives `READ_EXPORT` (`rbac-matrix.ts:159`): answered, no change.
6. Operator / Aqronom read the plantings list in the mock; the backend gives NONE (Q536).
7. Recheck land#25 «drop lateSales / denominator» vs DoD 2 «no silent cut» (Q533).
8. The mock refuses a void reason under 5 (`handlers/plantings.ts:146`, AN-38); the backend has no reason (BR-42, Q531).
9. `planting.controller.ts:110-111` says a create is «a record of trees already in the ground: no stock moves», yet the
   service takes seedlings for `mode: NEW` (`planting.service.ts:186-190`, `:231-233`): the description is stale, the
   code wins.
10. The mock answers a filled loss's fill / void with 409 `STALE_UPDATE` (`handlers/plantings.ts:950`, `:963`) and the
    R-15 409 with `details {rows, kind}` (`:204-216`); the backend answers 422 `3.5.5-loss-filled` and
    `details {same, needCount, carve}`.
11. cmp-land «Consistent» (`cmp-land.md` after row 35) calls the planting / card / loss response shapes consistent;
    they parse only because the frontend-only fields default (`schemas.ts:40-68`, `:240-243`), and `movedToParcelId` vs
    `movedToPlantingId` changes which loss counts as a move (cmp-land #17 has it).
12. The land row-detail mock keeps `movedToParcelId` (`src/features/land/schemas.ts:245`,
    `land/components/ParcelRowCard.tsx:113`): BW8e's reader, not changed here.

## 14. Not verified

- Whether class-validator's `@IsOptional` lets `null` through on the create's optional keys (`sectionIndex`,
  `lifespanYears`, `treesPerRow`, loss `fromRow` / `toRow`): the rows leave the keys out to be safe.
- Whether Nest ignores a body on `DELETE …/losses/{lossId}` (no `@Body` in `planting.controller.ts:189-208`), which Q531 a
  relies on.
- The `details.field` the backend gives for a nested range key (`rowRanges.0.varietyId` or similar) under Q529 c.
- Which i18n keys already exist for the carve refusal, `3.5.5-loss-rows`, `3.5.5-move`, `R-07g` and the four close
  checks (only `plantings.drawer.checks.carve` `az.json:2016` and `movedBadge` `:1892` were seen).
- The backend list order within a kvartal vs the app's grouping (`ParcelPlantingList.tsx:107-112`,
  `PlantingsView.tsx:343-345`): not compared.
- The mock seed for a loss with a system `lossReasonId` and for a moved loss (DoD 5 may need seed rows).
- The prototype was not opened for this draft; every P:line is taken from code comments, tests or the wiki maps
  (`wiki/prototype/Plantings Loss Replant Logic.md`, `Season Dialogs Logic.md`, `Planting Drawer Logic.md`).
- `bw8e-land-tenure.md` (written at the same time) was not read; the maturity entry and the land row-detail readers may
  be claimed there too (Q535).
- e2e specs (`e2e/plantings.spec.ts`, `e2e/land.spec.ts`) were not read line by line.
