# BW8e - Land (parcels, farm figures, lakes) and tenure move to the backend contract - inventory and behaviour table (draft)

Status: draft (2026-11-20). BW8e1 built 2026-11-20, BW8e2, BW8e3 and BW8e4 built 2026-11-21 (see «BW8eN built» under
each table).
BW8e group done (2026-11-21): E1 .. E4 built; `grep -c "slice: 'BW8e'" src/mocks/contractDrift.ts` = 0; the land routes
the backend lacks are `pending` (BR-08, BR-35, BR-37, BR-39, BR-41, BR-45), #19 is `BW8f`; open: Q582 (BW8g), Q528 (the
lease register, its own slice).
The draft itself was written docs only (no app or prototype live run for it). Every `src/` line
number was read on 2026-11-20 from the working tree while other files were uncommitted (`finance/*`, `materials/*`
among them); grep again before editing. The lease register screen, the farm list / rename / archive and the kvartal
export route are not in this slice (section 12 Q528, section 13).

Backend: read-only clone `zami` at `82533ed` (= `api/openapi.json` when this draft was written). Since FX2 (`ab3ae823`)
and BW8f4 the app follows `cdf4568` (`api/SOURCE.md:10`); the rows marked «cdf4568» below say what changed (gate BG3
G-22). `BE:` = a path there. «openapi» = `api/openapi.json`
(read with a `python -I` script). Reports: `docs/backend/w9/cmp-land.md` rows 1, 2, 4, 5, 8-15, 28-31, 33 (head
`15faf63`; openapi wins where they disagree), `BACKEND_REQUESTS.md` BR-05, BR-08, BR-14, BR-35 .. BR-41, BR-45. Pattern:
`docs/inventory/drafts/bw8b-registry-catalogues.md` («BW8b1» .. «BW8b5 built»), `bw8c-parties-employees.md`,
`bw8d-farm-settings-users.md`.

## 1. Source decisions

- Q441 a / Q442 b (types from openapi, module by module; the mock follows the backend contract; rule differences go
  to the backend as requests); Q446 a (`farmId=all` for «Bütün bağlar», BR-05).
- Q494 a (`MORNING_QUESTIONS.md:2178-2190`): a route the backend lacks stays called, the mock keeps serving it, the
  entry is re-tagged `pending` with its BR; a missing value is «—»; mock-only response fields stay as BR extras. BW8b /
  BW8c / BW8d read it as «an undeclared body key is never sent with declared keys»; BW8d Q-BW8d-1 a sends such a key
  alone with the required `farmId` / `updatedAt` (precedent for Q523).
- Q455 a + owner note (`docs/questions/backend-w9.md:272-307`, `:430-431`): the backend calculates everything; a missing
  preview figure is «—», the form stays usable and the backend computes on save. Item 1: a kvartal with records is
  only archived (§46, `sources/uploads/agri/code-sessions/OWNER-QERARLAR-2.md:268`; BR-35). Item 9: pai fee (OQ-8 a,
  `docs/OWNER_QUESTIONS_2026-11-03.md:293`; BR-38).
- Q459 a (`backend-w9.md:363-377`): archive reason required (≥ 3), who / when kept (BR-37).
- §48 (`OWNER-QERARLAR-2.md:280-284`): code (and the vault spec) stays where design and code differ, unless §49 /
  `DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md` decides the item; `Decisions.md:26` is overturned. §49 Z-21 = 1 a (Subicarə
  stays), 2 a, 3 b (fee on the contract hectares: `contractAreaM2`, resolved on the backend W9 T-9.3,
  `DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md:184-189`). Z-09 b (bearing year: planting year + 2, Sahib overrides).
- Owner §12 B7 (`sources/uploads/agri/code-sessions/OWNER-QERARLAR.md:739-742`, accepted 2026-09-25 «etiraz etməsən»):
  a section change with section plantings is refused; the prototype's re-target «sonra əlavə oluna bilər». Not in the
  DIZAYN-UYGUNSUZLUQLAR list, so §48 keeps it (Q525).
- LND-27 (`docs/OWNER_QUESTIONS_2026-11-03.md:438`) and Z-24 (`OWNER-QERARLAR-2.md:316`): the Aqronom reads Bağlar &
  Torpaq fully, view only; the backend's 403 is BR-14 / AN-178. Q15 (`MORNING_QUESTIONS.md:232-234`): Sahib and Menecer
  restore. Q463 (`MORNING_QUESTIONS.md:1890-1906`): built a at this draft (a kvartal keeps the product name it was
  written with); owner answer b 2026-11-30, built in OA3: a kvartal and a season show the product's current name, the
  stored one after a delete (`useProductName.ts:8-11`). Q471 a / Q472 (Subicarə: we are the sublessee; label «Torpaq
  sahibi» at this draft, «İcarəyə verən» since OA1 `4d68943`, owner Q472 b).
- BW8b / BW8c precedents kept: one `clientUuid` per open form (`useClientUuid`), a PATCH / DELETE carries the row's
  `farmId`, DELETE answers 200 with the row, lists read every page with `limit` 100, a system product shows its label
  (`productName`, `useLandQueries.ts:124-133`), readers many files share keep their field names and the schema maps.

## 2. Backend facts (openapi and BE code at `82533ed`)

| operation                                                                   | request                                                                                                                                                                                                                                                                                                                                                | answer / refusals                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /v1/parcels`                                                           | `page, limit (1..100), farmId*, productId?`; no `status` (`BE:src/modules/land/models/parcel/parcel-list-query.dto.ts:5-10`)                                                                                                                                                                                                                           | paged `ParcelResponseDTO {id, createdAt, updatedAt, farmId, productId, position, rowSpacingCm, treeSpacingCm, rowGroups[{rowCount, lengthCm, treesPerRow\|null}], sectionLengthsCm\|null, sectionGapCm, irrigation\|null, lakeId\|null, startPoint, materialNote\|null, status, rowCount, areaM2, treeCount}`; «fruit by fruit in their order»; archived ones listed; deleted ones gone                                                                      |
| `GET /v1/parcels/{id}`                                                      | `farmId*`                                                                                                                                                                                                                                                                                                                                              | the same DTO; another farm's or a deleted one 404                                                                                                                                                                                                                                                                                                                                                                                                            |
| `POST /v1/parcels`                                                          | `clientUuid*, farmId*, productId*, position? ≥ 1, rowSpacingCm*, treeSpacingCm*, rowGroups* [{rowCount*, lengthCm* ≥ 1, treesPerRow?}], sectionLengthsCm?, sectionGapCm?, irrigation?, lakeId?, startPoint* (≤ 200), materialNote? (≤ 200), tenure?` (no optional key nullable; no `trellis`, «step 4 comes later», `create-parcel-request.dto.ts:65`) | 201 row; 422 `3.3.5-position`, `R-29`, `3.3.5-sections`, `3.10.5-fk` (product / lake not live and active); a tenure refusal writes no parcel; same `clientUuid` returns the parcel; a lake is checked whenever the key is sent (`BE:src/modules/land/services/parcel.service.ts:163-164`)                                                                                                                                                                    |
| `PATCH /v1/parcels/{id}`                                                    | `farmId*, updatedAt*, productId?, rowSpacingCm?, treeSpacingCm?, rowGroups?, sectionLengthsCm? (null removes), sectionGapCm?, irrigation? (null clears), lakeId? (null clears), startPoint?, materialNote? ('' clears, not nullable), status?, applyImpact?`                                                                                           | 200 row; 409 `STALE_UPDATE`; 423 `LOCKED` rule R-19 `details {blocks[{kind PRODUCT, plantingCount} \| {kind SECTION \| ANCHORED, plantingId, rows[]}], clips[{plantingId, cut[], keep[]}]}` (`BE:src/modules/plantings/utils/parcel-impact.helper.ts:20-31`); `applyImpact: true` applies every clip, a block cannot be confirmed; a lake / product is checked only when it changes (`parcel.service.ts:251-259`); no archive reason, no who / when (`:286`) |
| `DELETE /v1/parcels/{id}`                                                   | `farmId*`                                                                                                                                                                                                                                                                                                                                              | 200 the row as deleted; **cascades its plantings and losses** (`parcel.service.ts:339`, BR-35); only 422 `3.3.5-fuel` `details {workEntryIds, fuelDocNos}` refuses (`:314`)                                                                                                                                                                                                                                                                                  |
| `GET /v1/parcels/{id}/rows`, `/history`, `GET /v1/parcels/export`           | `farmId*` (+ `page, limit` on history)                                                                                                                                                                                                                                                                                                                 | row groups with sections; journal rows `{occurredAt, actorName, actorRole, operation, diff[], reason}`; CSV (Land EXPORT). The app calls none of the three today (section 13)                                                                                                                                                                                                                                                                                |
| `GET /v1/farms/{id}`                                                        | none                                                                                                                                                                                                                                                                                                                                                   | `FarmResponseDTO {id, createdAt, updatedAt, name, location, status, parcelCount, areaM2, treeCount}` (no `liveTreeCount`, `orchardCount`, `ownedPercent`, `leasedPercent`); Land READ (`BE:src/modules/land/controllers/farm.controller.ts:47-48`)                                                                                                                                                                                                           |
| `GET /v1/lakes`                                                             | `page, limit, farmId*, active?, similarTo?`                                                                                                                                                                                                                                                                                                            | paged `LakeResponseDTO {id, createdAt, updatedAt, farmId, name, capacity\|null, source\|null, status PLANNED / UNDER_CONSTRUCTION / ACTIVE, active}`; deactivated ones listed unless `active=true`; by name. `POST` / `PATCH` / `DELETE` exist (R-33 `details.parcelCount`), not called by the app                                                                                                                                                           |
| `GET /v1/parcels/{id}/tenure`                                               | `farmId*`                                                                                                                                                                                                                                                                                                                                              | `ParcelTenureResponseDTO {parcelId, farmId, tenure, ownerPartyId, ownerName, leaseFee, leasePay, contractNo, leaseStart, leaseEnd, areaM2, contractAreaM2, areaBasis CONTRACT / SYSTEM, contractAreaDiff, remainingDays, banner EXPIRING / EXPIRED / null, updatedAt\|null}`; no segment = OWNED, `updatedAt: null`; an archived parcel has its card                                                                                                         |
| `PATCH /v1/parcels/{id}/tenure`                                             | `farmId*, updatedAt? (null on the first edit of an owned parcel), tenure*, ownerPartyId?, leaseFee? (0..45 000 000 qəpik/ha/il), leasePay? ANNUAL / QUARTERLY, contractNo? (≤ 200), leaseStart?, leaseEnd?, contractAreaM2? (1..1.99e12)`                                                                                                              | 200 the card; the whole segment is replaced, a key left out is empty; 422 `3.4.4-1` (OWNED any lease field, SHARE_LEASE `leaseFee` / `leasePay`; `details.field` = the first one sent), `3.4.5-owner`, `3.10.5-fk` (`ownerPartyId`), `3.4.5-period` (`leaseEnd`), `3.4.5-amount` (`leaseFee` or `contractAreaM2`) (`BE:src/modules/tenure/utils/parcel-tenure.helper.ts:9-11`, `:43-63`; `tenure.service.ts:143`, `:172`); 409 stale                         |
| `GET /v1/parcels/{id}/lease-schedule`                                       | `farmId*`                                                                                                                                                                                                                                                                                                                                              | `LeaseScheduleResponseDTO {parcelId, tenure, areaM2, contractAreaM2, areaBasis, contractAreaDiff, leaseFee, leasePay, leaseStart, annualAmount\|null (null only without a fee), installments[{dueDate, amount}]}`; Operator 403                                                                                                                                                                                                                              |
| `GET /v1/tenure/lease-register` (+ `/export`, `/contracts`)                 | `farmId*, status?` (`ACTIVE, EXPIRING, EXPIRED, NO_CONTRACT, LABEL`)                                                                                                                                                                                                                                                                                   | `LeaseRegisterRowResponseDTO` (with `productName` in English for a system fruit: AN-283) and contract groups; not called by the app (Q528)                                                                                                                                                                                                                                                                                                                   |
| `GET /v1/seasons/{id}/parcels`, `PATCH /v1/seasons/{id}/parcels/{parcelId}` | PATCH `{farmId, updatedAt, bearingYear}`                                                                                                                                                                                                                                                                                                               | the bearing year (Z-09 b); owner only; plantings slice (Q527)                                                                                                                                                                                                                                                                                                                                                                                                |

Changed at `cdf4568` (gate BG3 G-22; sources `docs/inventory/drafts/fx2-contract-main.md` FX2-18, FX2-19): the tenure
GET leaves out `leaseFee` / `leasePay` for a role without the Finance read (C 2.1), and `lease-schedule` answers 403 to
such a role (BE `tenure.service.ts` `schedule`), so the app does not send it (`ParcelAttributes.tsx:76-77`,
`readsFinance`); `LakeResponseDTO` adds `volumeMilli`, `dimensions`, `note`, `archiveReason`, `archivedAt`,
`archivedById` (FX2-18, C 2.10); the bearing year is `PATCH /v1/seasons/{id}/parcels/{parcelId}` (row above; entry #19
removed by BW8f4); «Bu sezon su» is its own read `GET /v1/irrigation/parcels/{parcelId}/season-water?farmId`
(`land/schemas.ts:410-413`, C 2.11), not a parcel field. The table rows above are the `82533ed` facts.

Rights (`BE:src/modules/auth/models/rbac/rbac-matrix.ts`): LAND FULL for Owner (`:104`) and Manager (`:195`),
READ_EXPORT for Accountant (`:152`) and Viewer (`:319`), NONE for Agronomist (`:235`) and Operator (`:279`); the parcel
list `PARCEL_LIST` READ for every role (`:105`, `:238`, `:281`). Lakes (`RegistrySubject.LAKES`) are read by S Mh M B and
closed to the Agronomist and the Operator (`:43-46`). Tenure and the register: Land READ / UPDATE / EXPORT
(`BE:src/modules/tenure/controllers/parcel-tenure.controller.ts:32`, `:51`, `:70`; `lease-register.controller.ts:29`,
`:43`, `:61`).

## 3. Frontend calls today (file:line)

| area                                      | call                                                                                                                                                                                                                                                                                                                                                                                                                                        | readers                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| parcel list                               | `src/features/land/api/landApi.ts:96-101` (`apiPage('/parcels', {farmId, status, page, limit 100})`), all pages `:117-118` (`{farmId, status}`); hooks `useLandQueries.ts:56-77` (one key per status, `landApi.ts:64-65`)                                                                                                                                                                                                                   | `ParcelList.tsx:56` (ACTIVE), `ArchivedParcels.tsx:120` (ARCHIVED), `plantings/components/PlantingsView.tsx:288`, `:292`; `plantings/hooks/useActiveParcels.ts:8-33` → field work `useFieldWorkLookups.ts`, finance `CapexDrawer`, `ExpenseDrawer`, `IncomeDrawer`, `WriteOffRecordDialog`, plantings `PlantingDrawer`, `SeasonsPanel`, `useParcelPlantings` |
| parcel schema                             | `land/schemas.ts:20-105` (`rowLengthCm` required `:54`; `rowCount` required `:52`; extras optional: `liveTreeCount`, `isBelowCapacity`, `tenure`, `liveVarieties`, `varietyBand`, `densityPerHa`, `archived*`, `matureFrom`, `waterSources`, `seasonWater`, `createdBy`, `productName`)                                                                                                                                                     | `ParcelTable.tsx:102-118`, `ParcelCardList.tsx:30-47`, `ParcelAttributes.tsx:43`, `:191`, `:203-226`, `:244-249`, `ArchivedParcels.tsx`, `plantings/components/PlantingDrawer.tsx:1011` (`rowLengthCm ?? 0`)                                                                                                                                                 |
| parcel detail                             | `landApi.ts:120-124` (`farmScopeQuery(farmId)`: `farmId=all` under «Bütün bağlar»)                                                                                                                                                                                                                                                                                                                                                          | `ParcelDetailView.tsx`, `useLandQueries.ts:80-85`                                                                                                                                                                                                                                                                                                            |
| farm figures                              | `landApi.ts:91-92` (`GET /farms/{id}`, `farmRollupSchema` `schemas.ts:108-122`, four AN-158 fields required), `:94-95` (`/farms/rollup`), `:102-106` (`/parcels/groups`)                                                                                                                                                                                                                                                                    | `LandKpis.tsx:19-20`, `:32-72`; `OrchardSummary.tsx:34`; `ParcelList.tsx:62`                                                                                                                                                                                                                                                                                 |
| land reads not built                      | `landApi.ts:111-115` (`/parcels/variety-finder`), `:126-130` (`/row-list`), `:132-136` (`/rows/{n}`), `:138-148` (`/timeline`), `:184-185` (`/links`), `:173-178` (`POST /parcels/preview`)                                                                                                                                                                                                                                                 | `SortFinder.tsx:102-103`, `ParcelRowList.tsx:29`, `:162-168`, `ParcelRowCard.tsx:328`, `ParcelTimeline.tsx:44`, `ParcelDetailView.tsx:163-169`, `ParcelWizard.tsx:123`                                                                                                                                                                                       |
| parcel writes                             | create `landApi.ts:179-180`; body `hooks/useSaveParcel.ts:45-54` (`clientUuid: crypto.randomUUID()` per submit `:47`, `trellis` `:53`), fields `parcelFields.ts:40-62` (nulls for empty `irrigation`, `lakeId`, `sectionLengthsCm`, `materialNote`, `lengthCm`, `treesPerRow`); update `landApi.ts:181-182`, `useParcelMutations.ts:36-55`, `useSaveParcel.ts:63-66` (`impactResolution`); delete `:187-188`, `useParcelMutations.ts:57-63` | `ParcelWizard.tsx`, `wizard/ImpactDialog.tsx` (per-planting CLIP / DELETE / SECTION answers, `:31-60`), `DeleteParcelDialog.tsx:58-85` (archive `:64` with `archiveReason`; a 409 with counts turns the form, `:76-84`), `ArchivedParcels.tsx:25` (restore)                                                                                                  |
| tenure                                    | card `landApi.ts:160-164` (`parcelTenureSchema` `schemas.ts:629-644`: `leaseAreaM2`, no `ownerName`); schedule `:165-169` (`leaseScheduleSchema` `:651-657`: `basis`, `basisAreaM2`, `systemAreaM2`, `areaMismatch`); PATCH `:170-171`, `useParcelMutations.ts:65-79`; segment `parcelFields.ts:228-240` (`leaseAreaM2`; fee kept on SHARE_LEASE `:224-227`)                                                                                | `ParcelAttributes.tsx:73-112` (lease terms), `:146-166` (expiry), `:189-192` (landowner name joined from `usePartyPickerQuery`, active only), `ParcelDetailView.tsx:157`, `wizard/TenureFields.tsx:16`, `:48`, `TenureBadge.tsx`                                                                                                                             |
| lakes                                     | `landApi.ts:155-159` (first page, no `active`), `lakeSchema` `schemas.ts:365-371`                                                                                                                                                                                                                                                                                                                                                           | `wizard/StepPlace.tsx:41`, `:225`; `LakesCard.tsx:16-19`                                                                                                                                                                                                                                                                                                     |
| other modules' routes tagged BW8e by path | field work `field-work/api/fieldWorkApi.ts:145-149` (`/lakes/options`, AN-69); finance `finance/api/financeApi.ts:360-364` (`/parcels/{id}/field-materials`, AN-87); materials `materials/api/materialsApi.ts:85-91` (`/field-records`, AN-182), `:93-99` (`/rows/{n}/materials`, AN-189); plantings `plantings/api/plantingsApi.ts:156-157` (`PUT /parcels/{id}/maturity`, AN-44)                                                          | field-work completion water fact; `ParcelFieldMaterials`, row card material block (`ParcelDetailView.tsx:275`); `SeasonsPanel.tsx:185-190`                                                                                                                                                                                                                   |

## 4. Field map (frontend schema → backend DTO)

| object      | frontend field (file:line)                                                                                                                                                                           | backend                                                                                                       | change                                                                                                                                                                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| parcel      | `rowLengthCm` required (`land/schemas.ts:54`)                                                                                                                                                        | none (AN-138, BR-39)                                                                                          | `.optional()`; «—» where shown (`ParcelAttributes.tsx:43`, `PlantingDrawer.tsx:1011` today «0 m») - cmp-land #1 blocker                                                                                                                                                     |
| parcel      | `position` nullable (`:29`)                                                                                                                                                                          | integer                                                                                                       | unchanged (wider)                                                                                                                                                                                                                                                           |
| parcel      | `productName` optional (`:28`, AN-280)                                                                                                                                                               | none                                                                                                          | BR-22 extra; `useProductName` reads the products list first, the stored name after a delete, else «—» (Q463 b, OA3)                                                                                                                                                         |
| parcel      | `liveTreeCount`, `isBelowCapacity`, `tenure`, `liveVarieties`, `varietyBand`, `densityPerHa`, `matureFrom`, `waterSources`, `seasonWater`, `createdBy`, `archivedAt/By/Reason`, `groupSectionCounts` | none (BR-39, BR-37; AN-13, AN-274, AN-24, AN-41, AN-19, AN-127, AN-44, AN-180, AN-181, AN-132, AN-17, AN-153) | stay optional BR extras; «—» when absent. `matureFrom` undefined must read «—», not «əkmə yoxdur» (null = no planting). `cdf4568`: `seasonWater` is no parcel extra any more, it is `GET /v1/irrigation/parcels/{parcelId}/season-water` (`land/schemas.ts:88`, `:410-413`) |
| parcel list | query `status` (`landApi.ts:99`, `:118`)                                                                                                                                                             | none; rows carry `status`                                                                                     | not sent; one all-pages read per orchard, split by the row's `status` (a filter on a backend field, no figure)                                                                                                                                                              |
| farm        | `liveTreeCount`, `orchardCount`, `ownedPercent`, `leasedPercent` required (`schemas.ts:115-121`)                                                                                                     | none (AN-158, AN-274)                                                                                         | `.optional()`; KPI cells «—» (cmp-land #4 blocker)                                                                                                                                                                                                                          |
| farm        | (none)                                                                                                                                                                                               | `location`, `status`, `createdAt`, `updatedAt`                                                                | parsed through, not shown                                                                                                                                                                                                                                                   |
| create body | `null` for empty `irrigation`, `lakeId`, `sectionLengthsCm`, `materialNote`, `treesPerRow` (`parcelFields.ts:44-60`)                                                                                 | optional, not nullable; a sent `lakeId` is checked (`parcel.service.ts:163`)                                  | left out on a create; `rowGroups[].lengthCm: null` stays (BR-40, Q455 a: never computed by the app)                                                                                                                                                                         |
| create body | `trellis` (`useSaveParcel.ts:53`)                                                                                                                                                                    | none (BR-41)                                                                                                  | Q526                                                                                                                                                                                                                                                                        |
| create body | `clientUuid` per submit (`useSaveParcel.ts:47`)                                                                                                                                                      | retry key                                                                                                     | one per open wizard                                                                                                                                                                                                                                                         |
| update body | `materialNote: null` (`parcelFields.ts:60`)                                                                                                                                                          | string, `''` clears                                                                                           | `''` when cleared                                                                                                                                                                                                                                                           |
| update body | `impactResolution[]` (`types.ts:155`)                                                                                                                                                                | `applyImpact: boolean`                                                                                        | Q525                                                                                                                                                                                                                                                                        |
| update body | `archiveReason` (`types.ts:153`)                                                                                                                                                                     | none (BR-37)                                                                                                  | Q523                                                                                                                                                                                                                                                                        |
| 423 details | `{rowCount, sectionLengthsCm, items[{plantingId, varietyName, kind CLIP / DELETE / SECTION, rowRanges, sectionIndex}]}` (`schemas.ts:474-489`)                                                       | `{blocks[], clips[{plantingId, cut, keep}]}`                                                                  | new schema; variety names joined from the parcel's plantings by `plantingId` (Q525)                                                                                                                                                                                         |
| delete      | 409 `LOCKED` with link counts (`DeleteParcelDialog.tsx:76-84`); mock 204 (`handlers/land.ts:695`)                                                                                                    | 200 row; 422 `3.3.5-fuel`; no counts                                                                          | Q524; read `details.fuelDocNos`                                                                                                                                                                                                                                             |
| tenure      | `leaseAreaM2` (`schemas.ts:635`, `parcelFields.ts:234`, `:247-248`)                                                                                                                                  | `contractAreaM2` (min 1)                                                                                      | rename (Z-21 3 b); «0» or empty → `null` (prototype 0 = none, `src/mocks/tenure.ts:83-85` P:10689 comment)                                                                                                                                                                  |
| tenure      | (none)                                                                                                                                                                                               | `ownerName`, `parcelId`, `farmId`, `areaM2`, `areaBasis`, `contractAreaDiff`                                  | `ownerName` replaces the party join (`ParcelAttributes.tsx:189-192`); the rest parsed                                                                                                                                                                                       |
| tenure      | `remainingDays`, `banner` optional (`:641-642`)                                                                                                                                                      | required nullable                                                                                             | unchanged (wider)                                                                                                                                                                                                                                                           |
| schedule    | `basis`, `basisAreaM2`, `systemAreaM2`, `areaMismatch` (`schemas.ts:651-657`)                                                                                                                        | `areaBasis`, `contractAreaM2` / `areaM2`, `contractAreaDiff`                                                  | the schema maps: `basis` = `areaBasis`; `basisAreaM2` = `contractAreaM2` when CONTRACT else `areaM2` (a pick by the backend's flag); `systemAreaM2` = `areaM2`; `areaMismatch` = `contractAreaDiff` (cmp-land #11)                                                          |
| schedule    | (none)                                                                                                                                                                                               | `installments[]`, `leaseFee`, `leasePay`, `leaseStart`, `tenure`                                              | parsed, not shown (no prototype place verified)                                                                                                                                                                                                                             |
| lake        | `{id, farmId, name, source}` (`schemas.ts:365-371`)                                                                                                                                                  | + `capacity`, `status`, `active`, `createdAt`, `updatedAt`                                                    | parsed; the wizard asks `active=true` (cmp-land #31)                                                                                                                                                                                                                        |

## 5. Drift entries (all 19 tagged BW8e) and what removes each

`src/mocks/contractDrift.ts:326-449` in file order (`grep -c "slice: 'BW8e'"` = 19; `progress.md:120` «BW8e 19»).
«test-only» = only a unit test sends it.

| #   | op                                       | key              | kind  | sub-slice | removed by                                                                                                                                                                                                        |
| --- | ---------------------------------------- | ---------------- | ----- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | GET /v1/lakes/options                    |                  | route | E4        | re-tag `pending`, BR-45 (AN-69): the field-work water fact; the backend's lakes are closed to the Operator (`rbac-matrix.ts:43-46`) (Q527)                                                                        |
| 2   | GET /v1/parcels                          | status           | query | E1        | never sent: one all-pages read per orchard, split by row `status` (E1-1 .. E1-3); BR-39 keeps asking the filter (AN-16)                                                                                           |
| 3   | GET /v1/parcels/{id}                     | variety          | query | E1        | this is `GET /parcels/variety-finder?farmId&variety` matched as `{id}` (`contractGuard.ts:45-56`); re-tag `pending`, BR-39 (AN-19) (E1-13)                                                                        |
| 4   | GET /v1/parcels/{id}/field-materials     |                  | route | E4        | re-tag `pending`, BR-41 (AN-87): a finance reader (Q527)                                                                                                                                                          |
| 5   | GET /v1/parcels/{id}/field-records       |                  | route | E4        | re-tag `pending`, BR-41 (AN-182): a materials reader (Q527)                                                                                                                                                       |
| 6   | GET /v1/parcels/{id}/links               |                  | route | E3        | re-tag `pending`, BR-35 (AN-17); its failure opens the archive form only (Q524, E3-15)                                                                                                                            |
| 7   | GET /v1/parcels/{id}/row-list            |                  | route | E1        | re-tag `pending`, BR-39 (AN-19) (E1-14)                                                                                                                                                                           |
| 8   | GET /v1/parcels/{id}/rows/{id}           |                  | route | E1        | re-tag `pending`, BR-39 (AN-188) (E1-14)                                                                                                                                                                          |
| 9   | GET /v1/parcels/{id}/rows/{id}/materials |                  | route | E4        | re-tag `pending`, BR-41 (AN-189): a materials reader (Q527)                                                                                                                                                       |
| 10  | GET /v1/parcels/{id}/timeline            |                  | route | E1        | re-tag `pending`, BR-39 (AN-183) (E1-15)                                                                                                                                                                          |
| 11  | PATCH /v1/parcels/{id}                   | farmId           | query | E3        | test-only (`src/test/landAqronomReads.test.tsx:194`): the test sends `{farmId: 'f1'}` in the body; the entry goes (E3-19)                                                                                         |
| 12  | PATCH /v1/parcels/{id}                   | archiveReason    | body  | E3        | Q523 a: re-tag `pending`, BR-37, sent only in the archive PATCH `{farmId, updatedAt, status, archiveReason}` (E3-17); b / c: never sent                                                                           |
| 13  | PATCH /v1/parcels/{id}                   | impactResolution | body  | E3        | `applyImpact: true` (E3-9 .. E3-11, Q525)                                                                                                                                                                         |
| 14  | PATCH /v1/parcels/{id}/tenure            | farmId           | query | E2        | test-only (`landAqronomReads.test.tsx:197`): body `farmId`; the entry goes (E2-16)                                                                                                                                |
| 15  | PATCH /v1/parcels/{id}/tenure            | leaseAreaM2      | body  | E2        | `contractAreaM2` (E2-8 .. E2-10); also inside `POST /v1/parcels` `tenure` (nested, the guard does not see it)                                                                                                     |
| 16  | POST /v1/parcels                         | farmId           | query | E3        | test-only (`landAqronomReads.test.tsx:191`): body `farmId`; the entry goes (E3-19)                                                                                                                                |
| 17  | POST /v1/parcels                         | trellis          | body  | E3        | Q526 a: never in the create; a second write `POST /v1/parcels/{id}/trellis` (new `pending` route entry, BR-41) (E3-4); b: never sent                                                                              |
| 18  | POST /v1/parcels/preview                 |                  | route | E3        | re-tag `pending`, BR-08 (AN-15) (E3-5)                                                                                                                                                                            |
| 19  | PUT /v1/parcels/{id}/maturity            |                  | route | -         | not this slice: a plantings write (`SeasonsPanel.tsx:185-190`) with a backend route (`PATCH /v1/seasons/{id}/parcels/{parcelId}`); decision D-e1: re-tag `BW8f` in BW8e1's commit (Q527, the BW8d D-d1 precedent) |

Count: 19 (route 10, query 5, body 4). End state: 0 `slice: 'BW8e'`; `pending` +12 (#1, #3 .. #10, #18, and #12 under
Q523 a, plus the new `POST /v1/parcels/{id}/trellis` route under Q526 a); `BW8f` +1 (#19).

Differences the guard does **not** see (still BW8e work): `GET /farms/rollup` (matched as `GET /v1/farms/{id}`, no query
key) and `GET /parcels/groups?farmId` (matched as `GET /v1/parcels/{id}` with a declared `farmId`) - both no-route reads
(BR-39, AN-22 / AN-177); `farmId=all` on the parcel detail (BR-05); `leaseAreaM2` inside the create's nested `tenure`;
nulls in the create body; the per-submit `clientUuid`; every response shape of section 4; the mock DELETE 204; `lengthCm:
null` (BR-40); fee / pay on SHARE_LEASE (a value rule, `3.4.4-1`); `active=true` on the wizard's lakes.

## 6. Mock changes (`src/mocks/`)

- `handlers/land.ts`: `GET /parcels` (`:451-469`) ignores `status`, answers both statuses in `listOrder` (`:305-308`,
  fruit then position), rows = `ParcelResponseDTO` + the BR-39 extras (`withTenure`, `parcelVarietyOverlay`,
  `treeFigures`), `rowLengthCm` as an extra; `GET /farms/:id` (`:407-416`) = `FarmResponseDTO` (+ `location`, `status`,
  `createdAt`, `updatedAt`) + the AN-158 extras; `/farms/rollup`, `/parcels/groups`, `/variety-finder`, `/row-list`,
  `/rows/:n`, `/timeline`, `/preview`, `/links` stay (pending). POST (`:588-671`): `createBody` (`:131`) without
  `trellis` (moved to the new `POST /parcels/:id/trellis` handler writing `db.fieldMaterials`, Q526 a), optional keys
  not nullable (422 on `null`, as the backend's `lakeId` check), `lengthCm: null` still derived (BR-40 extra), tenure
  nested `contractAreaM2`. PATCH (`:698-755`): `applyImpact` instead of `impactResolution`, 423 `details {blocks,
clips}` (`src/mocks/parcelImpact.ts` rewritten to the BE helper's rules: PRODUCT, SECTION, ANCHORED blocks; clips with
  `cut` / `keep`; a planting left with no rows deleted), lake / product checked only when changed, `materialNote` `''`
  clears; `archiveReason` kept as the BR-37 extra (Q523 a). DELETE (`:683-696`): 200 with the row; the 409 counts stay
  as the BR-35 extra (the mock does not cascade: §46); 422 `3.3.5-fuel` where a pending fuel-issued work row names the
  parcel (seed one if none, DoD 5). `GET /lakes` (`:758-765`): `active` filter, `LakeResponseDTO`.
- `handlers/tenure.ts` + `src/mocks/tenure.ts`: `leaseAreaM2` → `contractAreaM2` (min 1); the card adds `parcelId`,
  `farmId`, `ownerName` (party name now), `areaM2`, `contractAreaM2`, `areaBasis`, `contractAreaDiff`; the schedule
  answers `LeaseScheduleResponseDTO` (`annualAmount` null only without a fee, `installments` per the BE helper:
  ANNUAL one, QUARTERLY four, the qəpik left over to the first quarters; empty without a start or pay); 422 rules with
  `rule` names (`3.4.4-1`, `3.4.5-owner`, `3.10.5-fk`, `3.4.5-period`, `3.4.5-amount`); SHARE_LEASE fee / pay kept as
  the BR-38 extra (Q523 a); OWNED with any lease field 422 `3.4.4-1`.
- Seeds (`src/mocks/fixtures.ts`, `db.tenures`): `leaseAreaM2` → `contractAreaM2`.
- Rights: `READERS` keep AGRONOMIST in `handlers/land.ts:61` and `handlers/tenure.ts:13` as the BR-14 extra (LND-27,
  Z-24; decision D-e2); `handlers/parties.ts:326-329` (the Aqronom's landowner read, BW8c conflict 3) goes once E2-2 reads
  `ownerName` (nothing else of the Aqronom reads `/parties`; not verified for the export drawer, section 14).
- `handlers/fieldWork.ts:1042`, `handlers/finance.ts:5972`, `handlers/materials.ts:707`, `handlers/plantings.ts:859`:
  unchanged here (Q527).

## 7. UI readers that change (grep 2026-11-20, `src/features/`)

- `land/schemas.ts` (`parcelSchema`, `farmRollupSchema`, `parcelImpactSchema`, `parcelTenureSchema`,
  `leaseScheduleSchema`, `lakeSchema`), `types.ts:61-65`, `:69`, `:85-95`, `:141-156`, `parcelFields.ts:40-62`,
  `:228-254`, `landApi.ts`, `useLandQueries.ts:56-77`, `useParcelMutations.ts`, `hooks/useSaveParcel.ts`.
- `LandKpis.tsx:32-72`, `OrchardSummary.tsx:6`, `:34`, `ParcelList.tsx:56`, `:62`, `ArchivedParcels.tsx:120`,
  `ParcelAttributes.tsx:43`, `:73-112`, `:189-192`, `:219-226`, `wizard/ImpactDialog.tsx`, `DeleteParcelDialog.tsx`,
  `ParcelDetailView.tsx:163-169`, `wizard/StepPlace.tsx:41`, `ParcelWizard.tsx` (trellis save), `wizard/TenureFields.tsx`
  (contract area «0»).
- Other modules: `plantings/hooks/useActiveParcels.ts:8-33` (key and split), `plantings/components/PlantingDrawer.tsx:1011`
  («—»), `PlantingsView.tsx:288`, `:292`.

## 8. Tests that flip (grep 2026-11-20, `src/test/`)

- E1: `land.test.tsx` (`rowLengthCm`), `landAllOrchards`, `landAllDetail`, `landDetailSwitch`, `landListTotals` (AN-158
  fields), `landLiveTreesLf2`, `landSortFinder`, `landSortFinderLinks`, `landRowRing` (`variety-finder`, pending),
  `landRowList`, `landTimeline`, `taskNameSnapshot` (pending routes, keep passing on the mock); every test that asserts
  `status=ACTIVE|ARCHIVED` on the list URL (12 files hit `ARCHIVED`, among them `financeExpenseGroups`,
  `financeMayaCarryArchive`, `landKvartalExport`: open each).
- E2: `landDetailCellsA` (`leaseAreaM2`, `lease-schedule`), `landSubicareBw5` (`leaseAreaM2`, AN-158), `landKvartalExport`
  (`leaseAreaM2` in the export seed), `landAqronomReads.test.tsx:171-202` (B-16: `?farmId` writes → body).
- E3: `land.test.tsx` (wizard create, 423 «Razıyam», `trellis`), `landTermList` (impact texts), `landDeleteArchive` and
  `landTermTexts` (`/links`, `archiveReason`, the 409 counts), `plantingsLandNamesBw2b` (`archiveReason`),
  `fieldWorkTermF2d`, `landRowLosses`, `materialsFieldGroup`, `materialsTermF2e` (`trellis` creates the field records;
  they now come from the second write).
- E4: `landFieldMaterials`, `financeZiyanField` (pending routes, keep passing); the wizard lake picker test in
  `land.test.tsx` (not opened line by line).
- `apiContractBw8a.test.ts` C-10 / C-12: after BW8e the first `query` / `body` entries are BW8f ones; keeps passing while
  each kind exists (BW8c draft section 8).
- e2e: `e2e/land.spec.ts` (list, detail, wizard to step 4, «Növbəti» double click), `e2e/plantings.spec.ts` - not opened
  line by line.

## 9. API needs

Filed (BR): BR-05 (`farmId=all`), BR-08 (wizard preview, AN-15), BR-14 (Aqronom land reads, AN-178), BR-22 (product
name snapshot, AN-280), BR-35 (linked kvartal archived, link counts, AN-17), BR-37 (archive reason, who, when), BR-38
(pai fee, AN-129), BR-39 (status filter AN-16, `rowLengthCm` AN-138, live trees AN-13 / AN-274, farm KPI AN-158, the
no-route reads AN-19 / AN-22 / AN-177 / AN-183 / AN-188, AN-24 .. AN-41, AN-127, AN-132, AN-153, AN-180, AN-181), BR-40
(empty length, AN-21), BR-41 (trellis, field material AN-87 / AN-182 / AN-189, AN-128), BR-45 (lake options, AN-69;
stale since `cdf4568`: the completion reads `GET /v1/lakes?active=true`, `REQUESTS-2026-12.md:33` lists the water
completion done, and BR-45 is now «Water correction rights», `:241`).

Covered by the backend, to close after the build: AN-14 (`rowCount`), AN-20 (position), AN-130 (`contractAreaM2`),
AN-131 (lake `source`), AN-179 (schedule basis), AN-18 (wire shape only; the re-target part becomes AN-292).

Proposed (not filed; next free number after BW8d's AN-290 / AN-291):

- **AN-292** - Parcel edit: re-target a section planting whose section is gone or no longer reached, instead of the
  SECTION block (prototype ImpactDialog default P:13137 per `wizard/ImpactDialog.tsx:31`; owner §12 B7 «sonra əlavə
  oluna bilər»). Only if Q525 a.
- AN-283 (BW8b) covers the register's English `productName` when the register is built (Q528).

## 10. Behaviour table

Tests: one file per sub-slice, `src/test/landContractBw8e<n>.test.tsx`, test name = row id. Every request row is
asserted on the wire (method, path, query keys, body keys = the openapi set) with the guard on.

### BW8e1 - parcel and farm reads (18 rows; drift #2, #3, #7, #8, #10, re-tag #19)

| #     | input / action                                                                   | expected result                                                                                                                                                                                                                                                 | source                                                                              | test  |
| ----- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----- |
| E1-1  | Quba, Bağlar & Torpaq                                                            | `GET /v1/parcels?farmId=f1&page=1&limit=100`, then every page; no `status`; rows exactly as `ParcelResponseDTO` (no extras) parse; no `CONTRACT`                                                                                                                | drift #2; openapi; cmp-land #1, #2                                                  | E1-1  |
| E1-2  | the answer holds 3 ACTIVE and 1 ARCHIVED parcel                                  | the list shows the 3, the archive section the 1; one read (one key) per orchard serves both                                                                                                                                                                     | openapi «archived ones are listed»; `ParcelList.tsx:56`, `ArchivedParcels.tsx:120`  | E1-2  |
| E1-3  | the pickers of other modules (`useActiveParcels`) and the plantings archive list | ACTIVE only / ARCHIVED only, from the same split; the field-work, finance and plantings pickers unchanged                                                                                                                                                       | `useActiveParcels.ts:8-33`; P:7766 (per its comment)                                | E1-3  |
| E1-4  | a row without the BR-39 extras                                                   | «Ağac» «—» (`ParcelTable.tsx:117`), sorts «—» (`:102`), tenure badge «—», no capacity chip, no variety band; phone card the same                                                                                                                                | BR-39; Q494 a                                                                       | E1-4  |
| E1-5  | the same with the mock's extras                                                  | every cell as today                                                                                                                                                                                                                                             | Q494 a                                                                              | E1-5  |
| E1-6  | detail `GET /v1/parcels/{id}?farmId=f1` without `rowLengthCm`                    | parses; the longest-row text «—» (`ParcelAttributes.tsx:43`); the planting drawer «—», not «0 m» (`PlantingDrawer.tsx:1011`)                                                                                                                                    | AN-138; cmp-land #1                                                                 | E1-6  |
| E1-7  | detail without `densityPerHa` and `matureFrom`; then `matureFrom: null`          | «— · bar ili: —»; with `null` «bar ili: əkmə yoxdur» as today                                                                                                                                                                                                   | `ParcelAttributes.tsx:219-226`; AN-127, AN-44                                       | E1-7  |
| E1-8  | detail without `waterSources`, `seasonWater`, `createdBy`                        | the water cells hidden (as an empty list today), «Yaradan» «—». `cdf4568` (FX2 / IR1): «Bu sezon su» comes from `GET /v1/irrigation/parcels/{parcelId}/season-water?farmId` (`landApi.ts:174-175`, `ParcelAttributes.tsx:130`), not from a parcel `seasonWater` | AN-180, AN-181, AN-132; C 2.11                                                      | E1-8  |
| E1-9  | KPI row, `GET /v1/farms/f1` answers `FarmResponseDTO` only                       | parses; «Kvartal» and «ha» from `parcelCount` / `areaM2`; «Bağ», the tree KPI and the tenure split «—» (no bar)                                                                                                                                                 | cmp-land #4; AN-158, AN-274                                                         | E1-9  |
| E1-10 | the orchard summary without `liveTreeCount`                                      | trees «—» (`OrchardSummary.tsx:34`)                                                                                                                                                                                                                             | AN-274                                                                              | E1-10 |
| E1-11 | «Bütün bağlar» KPI                                                               | `GET /farms/rollup` still sent (BR-39); mock answers as today; a 404 / 422 → the KPI cells «—», the list still renders                                                                                                                                          | BR-39 (AN-22, AN-177); Q494 a                                                       | E1-11 |
| E1-12 | group totals                                                                     | `GET /parcels/groups?farmId=f1` still sent; on failure the group header totals «—»                                                                                                                                                                              | BR-39 (AN-22)                                                                       | E1-12 |
| E1-13 | «Filtr» sort finder, pick «Golden»                                               | `GET /parcels/variety-finder?farmId=f1&variety=…` still sent (entry #3 `pending`); a 404 → the finder's error line, the list unchanged                                                                                                                          | drift #3; BR-39 (AN-19)                                                             | E1-13 |
| E1-14 | rows card and row card, the routes answer 404                                    | `/row-list` and `/rows/3` still sent (#7, #8 `pending`); the cards show their error state with retry, the detail stays usable                                                                                                                                   | drift #7, #8; BR-39 (AN-19, AN-188)                                                 | E1-14 |
| E1-15 | timeline, the route answers 404                                                  | `/timeline` still sent (#10 `pending`); the timeline's error state; the rest of the detail renders                                                                                                                                                              | drift #10; BR-39 (AN-183)                                                           | E1-15 |
| E1-16 | a kvartal URL under «Bütün bağlar»                                               | `GET /v1/parcels/{id}?farmId=all`; the mock serves the parcel of any orchard of the user                                                                                                                                                                        | Q446 a; BR-05; `landApi.ts:120-124`                                                 | E1-16 |
| E1-17 | fruit name of a parcel without `productName`; its product later deleted          | the group header and the detail name from the products list (`systemKey` label); deleted → «—»; with the mock's `productName` as today                                                                                                                          | BR-22; Q463 b (OA3: list first, stored after a delete); `useLandQueries.ts:124-133` | E1-17 |
| E1-18 | Operator: a field-work kvartal picker; Aqronom: list and detail                  | Operator reads the list (`PARCEL_LIST`); Aqronom: list and detail on the mock (BR-14 extra, D-e2); a 403 on the detail → its error state, no crash                                                                                                              | `rbac-matrix.ts:235-238`, `:281`; LND-27; BR-14                                     | E1-18 |

**BW8e1 built** (2026-11-20). Tests `src/test/contractBW8e1.test.tsx` (21: E1-1 .. E1-18, E1-6 and E1-17 two each, and
D-e1), 17 red on the old code, then 21 green. Drift: #2 (`GET /v1/parcels` `status`) deleted; #3 (`variety` on
`GET /v1/parcels/{id}`, the sort finder), #7 (`/row-list`), #8 (`/rows/{id}`), #10 (`/timeline`) re-tagged `pending`
(BR-39); #19 (`PUT /parcels/{id}/maturity`) re-tagged `BW8f` (D-e1). Deviation: Q527 a («BW8e1 dörd marşrutu `pending`
edir») also re-tagged #1 (`/lakes/options`, BR-45), #4 (`/field-materials`), #5 (`/field-records`) and #9
(`/rows/{id}/materials`) (BR-41) here, not in BW8e4 as section 5 said; nothing in the app changes for them, E4-5 .. E4-7
still test them. `grep -c "slice: 'BW8e'"` 19 → 9 (all BW8e2 / BW8e3 entries). With #2 deleted and before the fix the
land and plantings tests failed 215 of 535 (the guard's 422 on `status`).
Code: `landApi.allParcels(farmId)` reads every page with `{farmId, page, limit 100}` only; `allParcelsQueryOptions(farmId,
status)` = one key per orchard (`landKeys.parcelList(farmId)`) with a stable `select` by the row's `status` (D-e3), so the
ledger, the archive section, Əkinlər and every picker (`useActiveParcels` / `useArchivedParcels` now `useQuery` over it)
share one request; the paged `landApi.parcels` / `useParcelsQuery` went with it. `parcelSchema.rowLengthCm` optional
(«—» in the detail section text and the planting drawer geometry, «0 m» kept only without a kvartal); `matureFrom`
undefined «—», null «əkmə yoxdur». `farmRollupSchema` typed `z.ZodType<FarmResponseDTO & extras>` (DTO keys required, the
AN-158 / AN-274 figures optional); `orgRollupSchema` its own object. `LandKpis`: a missing figure «—» (the area «—»
without «ha»), the tenure split «—» without its bar; «Bütün bağlar» `/farms/rollup` answering 404 / 422 leaves every cell
«—», any other failure keeps the error box (landAllOrchards B-17). `OrchardSummary`: trees «—» without `liveTreeCount`;
a failed `/parcels/groups` read (null) «—» in the group header. `ArchivedParcels` no longer shows its own error box: it
reads the ledger's request now, whose error box and retry cover it (a second box doubled one failure, found by
landAllOrchards B-16). Mock: `GET /parcels` answers both statuses (no `status` filter); `GET /farms/:id` =
`FarmResponseDTO` (`farmView`) + the four KPI extras. Flipped tests: landListTotals B-4 (the stubbed farm answer gets the
DTO keys `createdAt`, `updatedAt`, `location`, `status`; same intent), landSubicareBw5 S-9 / S-10 (`ownedPercent` is
optional in the type now; same intent), landAllOrchards B-16 (no edit; green after the archive change). Not seen red:
the Q527 a assertion of the D-e1 test was added after its re-tag. Live run `scripts/parity/s3-bw/bw8e1-app.mjs` (outputs
`out/bw8e1-app-1280.txt`, `-390.txt`): every list read `?farmId,page,limit` (no `status`), KPI, group headers, orchard
summaries, detail cells, finder hits, the archive row of sezon@, the Aqronom's list and detail and the pickers as before;
one 404, intended (`GET /parcels/f2k1?farmId=f1` after choosing Quba on a Şamaxı kvartal: the detail goes to the list,
landAllDetail B-11); no console error otherwise; no page overflow (at 390 two drawer inputs scroll their own text,
not touched here). Pre-existing dead code, left: `useAllParcelsQuery` has no caller.

### BW8e2 - tenure (16 rows; drift #14, #15)

| #     | input / action                                                                    | expected result                                                                                                                                                                                         | source                                               | test  |
| ----- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----- |
| E2-1  | `GET /v1/parcels/f1k2/tenure?farmId=f1` answers exactly `ParcelTenureResponseDTO` | parses; no `CONTRACT`                                                                                                                                                                                   | openapi                                              | E2-1  |
| E2-2  | the «Torpaq / İcarə» cell of `f1k2`                                               | «İcarə · Quba Bələdiyyəsi» from `ownerName`; no `/parties` read for it (`ParcelAttributes.tsx:189-192` goes); a switched-off landowner still named (today the active-only picker drops it)              | openapi `ownerName`; BW8c conflict 3                 | E2-2  |
| E2-3  | an owned parcel without a segment                                                 | `updatedAt: null`; «Mülkiyyət»; no lease terms row                                                                                                                                                      | openapi tenure GET                                   | E2-3  |
| E2-4  | lease terms, `areaBasis: 'SYSTEM'`, `annualAmount: 47520`                         | «… · illik ≈ 475 ₼ (sistem {ha} ha)» with `areaM2`; CONTRACT reads `contractAreaM2`; nothing computed                                                                                                   | `LeaseScheduleResponseDTO`; cmp-land #11; Z-21 3 b   | E2-4  |
| E2-5  | `contractAreaDiff: true`                                                          | the amber box with the contract area (`contractAreaM2`) and the system area (`areaM2`)                                                                                                                  | `ParcelAttributes.tsx:102-108`; AN-179               | E2-5  |
| E2-6  | a lease with no fee (`annualAmount: null`); `installments` with 4 items           | no «illik» part, «— haqq qeyd olunmayıb» as today; installments parsed, not shown                                                                                                                       | openapi `annualAmount`                               | E2-6  |
| E2-7  | `banner: 'EXPIRING'`, `remainingDays: 12`; `'EXPIRED'`                            | the orange notice as today (`ParcelAttributes.tsx:146-166`)                                                                                                                                             | openapi; `leaseWarnDays`                             | E2-7  |
| E2-8  | edit `f1k2`, change the fee to 130 ₼                                              | `PATCH /v1/parcels/f1k2/tenure` body keys exactly `farmId, updatedAt, tenure, ownerPartyId, leaseFee, leasePay, contractNo, leaseStart, leaseEnd, contractAreaM2` (13000); no `leaseAreaM2`             | drift #15; openapi                                   | E2-8  |
| E2-9  | contract area «2,5»; then «0»; then empty                                         | `contractAreaM2: 25000`; «0» and empty → `null` (no 422 on the backend's minimum 1)                                                                                                                     | openapi min 1; `src/mocks/tenure.ts:83-85` (P:10689) | E2-9  |
| E2-10 | wizard create with LEASE                                                          | `POST /v1/parcels` `tenure` nested with `contractAreaM2` (no `leaseAreaM2`); OWNED sends no `tenure` (`useSaveParcel.ts:52`)                                                                            | openapi `ParcelTenureFieldsDTO`                      | E2-10 |
| E2-11 | first edit of an owned parcel; a segment was written meanwhile                    | `updatedAt: null` sent; the second → 409 `STALE_UPDATE` → toast, card refetch                                                                                                                           | openapi PATCH                                        | E2-11 |
| E2-12 | the chosen landowner was switched off meanwhile                                   | 422 `3.10.5-fk` `details.field: 'ownerPartyId'` → field error under «Torpaq sahibi» on step 1                                                                                                           | `tenure.service.ts:143`                              | E2-12 |
| E2-13 | end before start typed past the form check (test)                                 | 422 `3.4.5-period` field `leaseEnd` → field error (the form already refuses it, `schemas.ts:586-588`)                                                                                                   | `parcel-tenure.helper.ts:58-63`                      | E2-13 |
| E2-14 | fee 450 001 ₼; a contract whose yearly sum passes the safe integer                | 422 on `leaseFee` → field error; 422 `3.4.5-amount` with `details.field` (`leaseFee` or `contractAreaM2`) → that field's error                                                                          | openapi max 45 000 000; `tenure.service.ts:172`      | E2-14 |
| E2-15 | «İcarə (pai)» with a fee 50 ₼, annual                                             | Q523 a: fee and pay sent; the mock saves (BR-38 extra); a real 422 `3.4.4-1` `details.field: 'leaseFee'` → field error with a pai text (new key az + en); on a create no parcel is written              | OQ-8 a; BR-38; `parcel-tenure.helper.ts:43-50`       | E2-15 |
| E2-16 | rights; test PATCH with `?farmId=f1`                                              | Accountant / Viewer read the card, no edit; Operator 403 on card and schedule; the B-16 test sends `farmId` in the body and still gets the Aqronom's 403; a query `farmId` → guard 422 (entry #14 gone) | drift #14; `parcel-tenure.controller.ts:32-70`       | E2-16 |

**BW8e2 built** (2026-11-21). Tests `src/test/contractBW8e2.test.tsx` (36: E2-1 .. E2-16, several rows two or three
each, plus the mock schedule rule and Q581); first run on the old code 28 of 35 red (E2-4 was one test then, split in two
after), the 7 green were E2-6 «no fee», E2-7 × 2, E2-11 × 2, E2-15 «pai with a fee» and the Operator's 403 (behaviour
that already held); then 36 green. Drift: #14 (`PATCH /v1/parcels/{id}/tenure` query `farmId`) and #15 (body
`leaseAreaM2`) deleted; with them gone and before the fix 3 of 123 tests of the land files failed on the guard's 422
(landAqronomReads B-16, landSubicareBw5 S-11, S-12). `grep -c "slice: 'BW8e'"` 9 → 7 (all BW8e3).
Code: `parcelTenureSchema` / `leaseScheduleSchema` typed `z.ZodType<ParcelTenureResponseDTO>` /
`z.ZodType<LeaseScheduleResponseDTO>` (every DTO key, nothing else); `TenureFields` = `Required<ParcelTenureFieldsDTO>`,
`UpdateTenureRequest` = `ApiBody<'/v1/parcels/{id}/tenure','patch'>`. `toTenureFields` sends `contractAreaM2` (an empty
or «0» area `null`, D-e4); the create nests the same eight keys (E2-10 checks them, the guard does not). `ParcelAttributes`
names the landowner from `ownerName` (its `usePartyPickerQuery` went: no `/parties` read on the detail) and reads the
schedule's own names: the annual part's area is `contractAreaM2` when `areaBasis` is CONTRACT, else `areaM2` (a pick by
the backend's flag); the amber box shows on `contractAreaDiff` with `contractAreaM2` and `areaM2`. Deviation from
section 4: the schedule schema does not map to the old names (`basis`, `basisAreaM2`, `systemAreaM2`, `areaMismatch`):
it has one reader, which now reads the DTO names. `wizardErrorOf` maps the tenure refusals to their field with the app's
text: `3.10.5-fk` on `ownerPartyId` → `land.errors.owner` (new), `3.4.5-owner` → «required», `3.4.5-period` →
`validation.dateOrder`, `3.4.4-1` on `leaseFee` / `leasePay` → `land.errors.shareLeaseMoney` under the fee (new, Q523 a,
BR-38), `3.4.5-amount` and a DTO refusal on `leaseFee` / `contractAreaM2` → `land.errors.leaseAmount` (new); a backend
`contractAreaM2` is the form's `leaseArea`. New decision Q581 a (`MORNING_QUESTIONS.md`): a pai without a fee sends
`leasePay: null` (the form always holds «İllik», so every plain pai would hit the backend's `3.4.4-1`). Bug found by
E2-8 and fixed: the wizard decided «tenure changed» from `form.formState.dirtyFields` read in the save handler, a copy
from the last render, so an edit of the lease terms alone (fee, dates, area, contract no.) never sent the tenure PATCH;
it reads the live `form.getFieldState(field).isDirty` now. Mock: `src/mocks/tenure.ts` follows the BE helpers
(`tenureValuesOf`, `assertOwner`, `leaseInstallments`): body keys optional and not required to be present, `contractAreaM2`
1 .. 1.99e12, DTO refusals as `details[{field, constraints}]`; OWNED with any lease field 422 `3.4.4-1` naming the first
one sent; `3.4.5-owner`, `3.4.5-period`; the landowner checked (`3.10.5-fk`) only when it changes (one kept and switched
off since is accepted, as the backend); the pai's fee and pay accepted (BR-38 extra); the card is the full DTO
(`ownerName` from the party now, `areaBasis`, `contractAreaDiff` = `50 × |c − a| > a`); the schedule's `annualAmount` is
null only without a fee (conflict 7 resolved) and `installments` follow `leaseInstallments` (ANNUAL one, QUARTERLY four
from the anchor with the day cut to the month's last, the qəpik left over one each to the first quarters). 3.4.5-amount
is not reproduced (a contract sum past 2^53 − 1 cannot happen with the mock's areas). Seeds `contractAreaM2`;
`TenureSeed` = the eight segment keys + `updatedAt`. The Aqronom's `GET /parties?type=LANDOWNER` exception in
`handlers/parties.ts` is gone (section 6). Flipped tests: landDetailCellsA B-12, landKvartalExport (two seeds),
landSubicareBw5 (two seeds): `leaseAreaM2` → `contractAreaM2`, same intent; land.test «the lease expiry notice …» and
LND-04 × 5: the stubbed cards get the DTO keys (`F1K3_CARD`), same intent; landAqronomReads B-16 and contractBW8c1 C-19:
the Aqronom's landowner read is 403 now and B-16's tenure PATCH sends `farmId` in the body (the rule changed with
`ownerName`, section 6 / E2-2 / E2-16, not an owner answer; C-19's title says «Agronomist reads none»). Full suite:
3037 of 3039 green, contractBW8c1 C-19 (then flipped, see above) and registry R1 (a Kassa link click, passes alone, 43 of
43 with contractBW8c1 after the flip). Live run `scripts/parity/s3-bw/bw8e2-app.mjs` (outputs `out/bw8e2-app-1280.txt`,
`-390.txt`): the cells of f1k1, f1k2, f1k3 (expired notice), f2k1 (contract basis, amber box 5,6 / 5,33 ha), f2k2 (pai
«— haqq qeyd olunmayıb») as before; the fee edit of f1k2 sends the ten PATCH keys (13 000 qəpik) and reads «130 ₼ … illik ≈
515 ₼»; the owned f1k1's first edit sends `updatedAt: null` and `contractAreaM2: 25000` and shows the contract basis with
the amber box; 450 001 ₼ is the intended 422 with the amount text under the fee; the pai f2k2 sends `leasePay: null`; the
create nests the eight keys; muhasib@ and aqronom@ read the named cell with no `/parties` request and no edit button.
No `/parties` request on any detail; the only 4xx besides the 422 are the script's orchard switch on a kvartal URL
(`GET /parcels/f1k3?farmId=f2` and the like, the detail goes to the list as in BW8e1); no other console error; no
overflow at 1280 or 390. Not done: the wiki API table rows for the tenure / schedule shapes (`wiki/modules/Orchards
and Land.md:501-502`, conflict 9) were left (one wiki line only).

### BW8e3 - parcel writes: create, edit, impact, archive, delete (19 rows; drift #6, #11, #12, #13, #16, #17, #18)

| #     | input / action                                                                                               | expected result                                                                                                                                                                                                                                                                | source                                                               | test  |
| ----- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | ----- |
| E3-1  | «Kvartal əlavə et», Alma, 20 rows × 150 m, save; the first POST fails after the mock wrote it, save again    | body keys from `clientUuid, farmId, productId, position, rowSpacingCm, treeSpacingCm, rowGroups, sectionLengthsCm, sectionGapCm, irrigation, lakeId, startPoint, materialNote, tenure`; the retry has the same `clientUuid` (one per open wizard, not per submit); one kvartal | openapi POST; `useSaveParcel.ts:47`; BW8b B1-2                       | E3-1  |
| E3-2  | create with no lake, no sections, no material note                                                           | `lakeId`, `sectionLengthsCm`, `materialNote` (and `irrigation` when empty) left out, never `null`                                                                                                                                                                              | `CreateParcelRequestDTO` (not nullable); `parcel.service.ts:163-164` | E3-2  |
| E3-3  | a group with trees per row 50 and no length                                                                  | `rowGroups[0].lengthCm: null` still sent (the app never computes it); the mock derives; a real 422 on `rowGroups.0.lengthCm` → field error under that group's length                                                                                                           | BR-40; Q455 a; cmp-land #8                                           | E3-3  |
| E3-4  | step 4: 2 wire rows, a post line changed, save                                                               | Q526 a: the create carries no `trellis`; then `POST /v1/parcels/{id}/trellis` with today's step-4 body (`types.ts:105-124`); the field records appear; a refusal → kvartal saved, toast that the material was not written (partial, `useSaveParcel.ts:20`)                     | drift #17; BR-41; P:7925 (per `parcelFields.ts:88`)                  | E3-4  |
| E3-5  | wizard figures while typing, the preview answers 404                                                         | `POST /parcels/preview` still sent (#18 `pending`); the figures «—», «Yarat» still saves (the backend checks on save)                                                                                                                                                          | drift #18; BR-08; Q455 note a                                        | E3-5  |
| E3-6  | position past the end; a row shorter than its trees; sections not adding up                                  | 422 `3.3.5-position` → position field; `R-29` → the group length; `3.3.5-sections` → the sections field (as today's field map, `wizardErrors.ts`)                                                                                                                              | openapi POST                                                         | E3-6  |
| E3-7  | a lake switched off in another tab, then save                                                                | 422 `3.10.5-fk` `details.field: 'lakeId'` → field error on step 1                                                                                                                                                                                                              | openapi; `parcel.service.ts:163-164`                                 | E3-7  |
| E3-8  | edit: material note cleared, sections turned off                                                             | `PATCH` keys `farmId, updatedAt` + the fields; `materialNote: ''`; `sectionLengthsCm: null`; an unchanged lake that was switched off since is accepted (checked only when changed)                                                                                             | `UpdateParcelRequestDTO`; `parcel.service.ts:258-259`                | E3-8  |
| E3-9  | edit 20 → 15 rows, «Golden» planted on rows 1-20                                                             | 423 `details {blocks: [], clips: [{plantingId, cut: [{16, 20}], keep: [{1, 15}]}]}` → the dialog lists «Golden» (name from the parcel's plantings by `plantingId`) and «16-20-ci cərgə»; «Razıyam» → the same PATCH + `applyImpact: true`                                      | drift #13; openapi PATCH; Q525 a                                     | E3-9  |
| E3-10 | a clip whose `keep` is empty                                                                                 | the line says the planting is removed (today's DELETE text)                                                                                                                                                                                                                    | openapi «a planting left with none is deleted»                       | E3-10 |
| E3-11 | another fruit while plantings stand; a section planting whose section goes; a clip on a planting with losses | 423 with `blocks` PRODUCT / SECTION / ANCHORED → the dialog lists why the edit cannot be saved, no «Razıyam»; nothing saved; the SECTION select is gone (Q525 a, AN-292)                                                                                                       | `parcel-impact.helper.ts:20-31`, `:54-89`; §12 B7                    | E3-11 |
| E3-12 | «Razıyam» double click                                                                                       | one PATCH                                                                                                                                                                                                                                                                      | `useInFlight`; owner rule 2026-11-09                                 | E3-12 |
| E3-13 | edit after another user saved the kvartal                                                                    | 409 `STALE_UPDATE` → toast, the detail refetch (`useParcelMutations.ts:49-53`)                                                                                                                                                                                                 | openapi                                                              | E3-13 |
| E3-14 | «Sil» on a kvartal with no records                                                                           | `GET /parcels/{id}/links?farmId=f1` still sent (#6 `pending`); counts 0 → the delete confirm → `DELETE /v1/parcels/{id}?farmId=f1` → 200 with the row (mock 200, not 204); the page goes to the list                                                                           | drift #6; BR-35; openapi DELETE                                      | E3-14 |
| E3-15 | «Sil», the links read answers 404 (or fails)                                                                 | Q524 a: the archive form opens (reason ≥ 3); no hard delete is offered without the backend's counts                                                                                                                                                                            | §46; BR-35; `parcel.service.ts:339`                                  | E3-15 |
| E3-16 | the delete refused for a pending fuel-issued work row                                                        | 422 `3.3.5-fuel` `details {workEntryIds, fuelDocNos}` → toast naming the document numbers (new key az + en); the kvartal stays                                                                                                                                                 | `parcel.service.ts:314`; openapi DELETE                              | E3-16 |
| E3-17 | archive with «ağaclar çıxarıldı»; with «ab»                                                                  | Q523 a: `PATCH {farmId, updatedAt, status: 'ARCHIVED', archiveReason}` (entry #12 `pending`, BR-37); toast; a real 422 → error toast, nothing archived; «ab» → the toast «Arxivə göndərmə səbəbini yazın.», no request (as today)                                              | drift #12; Q459 a; `DeleteParcelDialog.tsx:58-69`                    | E3-17 |
| E3-18 | «Geri qaytar» by the Sahib and the Menecer; the archive row without `archivedAt/By/Reason`                   | `PATCH {farmId, updatedAt, status: 'ACTIVE'}`; the archive row's who / when / why «—» (BR-37 extra absent)                                                                                                                                                                     | Q15; `ArchivedParcels.tsx:25`, `:95`                                 | E3-18 |
| E3-19 | test POST / PATCH with `?farmId=f1` (B-16)                                                                   | the test sends `farmId` in the body and still gets the Aqronom's 403; a query `farmId` → guard 422 (entries #11, #16 gone)                                                                                                                                                     | drift #11, #16                                                       | E3-19 |

**BW8e3 built** (2026-11-21). Tests `src/test/contractBW8e3.test.tsx` (28: E3-1 .. E3-19, several rows two or three
each, plus the drift test); first run on the old code 20 of 28 red, the 8 green were E3-3 «`lengthCm: null` still sent»,
E3-12, E3-13, E3-17 × 2, E3-18 × 2 and E3-19's tenure text (behaviour that already held); then 28 green. Drift: #11
(`PATCH /v1/parcels/{id}` query `farmId`), #13 (body `impactResolution`), #16 (`POST /v1/parcels` query `farmId`), #17
(body `trellis`) deleted; #6 (`/links`, BR-35), #12 (body `archiveReason`, BR-37, Q523 a), #18 (`/parcels/preview`,
BR-08) re-tagged `pending`; a new `pending` route `POST /v1/parcels/{id}/trellis` (BR-41, Q526 a). With #11, #13, #16,
#17 gone and before the fix 12 of 308 tests of the land files failed on the guard's 422 (every wizard create on
`trellis`, every confirmed impact on `impactResolution`, landAqronomReads B-16 on the query `farmId`). `grep -c "slice:
'BW8e'"` 7 → 0.
Code: `CreateParcelRequest` / `UpdateParcelRequest` typed from `ApiBody` (the group's `lengthCm` stays `number | null`,
BR-40, D-e5; `archiveReason` the BR-37 extra); `toCreateFields` leaves out an empty irrigation, lake, sections and note
(the create takes no `null`), an empty trees per row is left out of every group (create and edit); the edit sends
`materialNote: ''` to clear it and `null` for the sections, irrigation and lake. `useSaveParcel` keeps one `clientUuid`
per open wizard (a retry after a lost answer gets the same kvartal) and writes step 4 after the create through
`landApi.writeTrellis` (`POST /parcels/{id}/trellis`, `{farmId, wireRows, cablesPerRow, lines, custom}`); a failed
write keeps the kvartal and toasts `land.wizard.trellisPartial`. `parcelImpactSchema` = the backend's R-19 details
`{blocks: PRODUCT | SECTION | ANCHORED, clips: {plantingId, cut, keep}}`; `ImpactDialog` lists the clips (the rows each
planting loses and keeps; nothing kept = the planting goes) with one «Razıyam» (`applyImpact: true`), or the blocks under
«Bu dəyişiklik saxlanıla bilməz» with «Geri qayıt» only; the SECTION select went (AN-292). The variety names come from
the plantings module through a new detail slot `plantingName` (`usePlantingNames`, the orchard's planting list the
detail already reads; `src/pages/ParcelPage.tsx`). «Sil»: a failed links read opens the archive form with
`land.archive.noLinks` (Q524 a); the DELETE is `apiRequest` with `parcelSchema` (200 with the row); 422 `3.3.5-fuel`
toasts `land.delete.fuel` with the fuel document numbers. `wizardErrorOf`: `3.3.5-position` → the position field,
`3.10.5-fk` on `lakeId` → the lake field (both fields show their error now), a DTO refusal on `rowGroups` → a step 2
message `land.errors.rowLengthRequired`. A failed preview (`/parcels/preview` 404) no longer stops the wizard: the step
goes on, `ParcelSummary` shows «—» (also before the first answer, was «0»). Mock: `createBody` / `updateBody` follow the
DTOs (no nullable optional key on the create, `applyImpact`, `''` clears the note); a sent lake is checked on the create,
a changed one on the edit (`archived` = switched off); the impact gate `src/mocks/parcelImpact.ts` follows the BE helper
(PRODUCT, SECTION by `parcel_segments`, ANCHORED by a live loss or a filled place; clips applied on `applyImpact`, a
planting with no rows left deleted); `POST /parcels/:id/trellis` writes the field records; DELETE answers 200 with the
row, 422 `3.3.5-fuel` first (a pending work row with a fuel issue), the 409 counts stay (BR-35 extra, §46).
Deviations from the table: E3-3's real refusal cannot land under one group's length: the backend names a nested DTO
error only as `rowGroups` (BE app.module.ts:51-57), so the message is on step 2; E3-6 R-29 stays the step 2 message as
today («as today's field map»); the clip texts name the cut and kept rows (the 423 has no new row count) and keep the
orchard's term («Bu {term} qısalır: …»); AN-292 is filed with the number this draft reserved (section 9), not after
AN-314. Flipped tests: land.test «an edit that cuts planted rows asks per planting first», «a double click on
«Razıyam»…», «wizard on a slow machine…», RB-12 / RB-13 and landTermList I-10: f1k1 → 50 rows became a block (Fuji e2 has
a loss, ANCHORED), so they cut f1k1 to 80 rows (Golden clip) or f1k3 to 25 (I-10) and read the new clip / delete text,
same intent; landTermList I-11: the section planting on Şamaxı is a block now (the blocked title and text, still «blok»,
no «seksiya»), intent changed by Q525 a; landDeleteArchive B-53: a failed links read opens the archive form only (was a
toast, no dialog), intent changed by Q524 a; landAqronomReads B-16: the parcel writes send `farmId` in the body (drift
#11, #16 gone), same intent. Full suite: 3067 of 3067 green (191 files), no flake this run. e2e: 42 of 42 green (desktop and phone). Live run `scripts/parity/s3-bw/bw8e3-app.mjs` (outputs
`out/bw8e3-app-1280.txt`, `-390.txt`): the create sends the nine keys with no null and no `trellis`, then `POST /parcels/{id}/trellis` with `cablesPerRow, custom, farmId, lines, wireRows` (kvartal «4-cü kvartal · Alma» opens, no toast); f1k1 with the note cleared and the sections off sends the eleven PATCH keys (`materialNote: ""`, `sectionLengthsCm: null`) and saves; f1k3 to 35 rows shows «Bu kvartal qısalır: Fuji əkməsindən 36–44-ci cərgələr ÇIXARILACAQ …; 30–35-ci cərgələr toxunulmaz qalır.» and «Razıyam» saves with `applyImpact: true`; f1k1 to 50 rows and Şamaxı f2k3 without blocks show «Bu dəyişiklik saxlanıla bilməz» with the ANCHORED Fuji line and two SECTION Golden lines and «Geri qayıt» only; «Sil» on f2k4 reads `/links?farmId`, DELETE `?farmId` answers 200, toast, to the list; f1k2's archive refuses «ab» with the toast and no request, then sends `{archiveReason, farmId, status, updatedAt}`, the archive row names when / who / why, «Geri qaytar» sends `{farmId, status, updatedAt}`; Əkinlər and Sahə işləri read as before. 4xx: the intended 423s (three), `GET /parcels/f1k1?farmId=f2` (the script's orchard switch on a kvartal URL, as BW8e1) and, after the hard delete, five 404 reads of the deleted f2k4 (detail, tenure, row list, timeline, field records): the invalidation refetches the still-mounted detail before the page goes to the list (the mutation order was the same before BW8e3, not changed here); no other console error; no overflow at 1280 or 390. Not live: E3-15 (the mock serves `/links`) and E3-16 (no pending fuel-issued
work row in the seed; DoD 5 seed not added, the tests set it up), E3-1's lost answer, E3-5's failed preview (tests only).

### BW8e4 - lakes, rights and other modules' routes (11 rows; drift #1, #4, #5, #9)

| #     | input / action                                                 | expected result                                                                                                                                                                                                                                                                                              | source                                                                                            | test  |
| ----- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ----- |
| E4-1  | wizard step 1 «Göl»                                            | `GET /v1/lakes?farmId=f1&active=true&page=1&limit=100` (every page); a switched-off lake is not offered                                                                                                                                                                                                      | cmp-land #31; R-25; openapi `active`                                                              | E4-1  |
| E4-2  | the edit of a kvartal whose lake is switched off               | the select still shows that lake's name (read of every lake, no `active`), the save leaves it unchanged (E3-8)                                                                                                                                                                                               | openapi PATCH «deactivated lake stays on the parcels»                                             | E4-2  |
| E4-3  | `LakesCard`, a row exactly `LakeResponseDTO`                   | parses (`capacity`, `status`, `active`); the chips as today                                                                                                                                                                                                                                                  | openapi; `LakesCard.tsx:16-19`                                                                    | E4-3  |
| E4-4  | Aqronom opens Bağlar & Torpaq on the mock                      | lakes, detail and tenure read; since FX2 (FX2-19, `cdf4568` C 2.1) the tenure has no `leaseFee` / `leasePay` for him and no `lease-schedule` request goes: the lease cell reads only «müqavilə: … → …» (money part `deferred` Q608, default a, built a); the parties read for the tenure cell is gone (E2-2) | LND-27; Z-24; BR-14; FX2-19; Q608; `contractBW8e4.test.tsx:229-243`                               | E4-4  |
| E4-5  | Operator completes an irrigation line                          | since FX2 (owner Q587 a): the lake options are `GET /v1/lakes?farmId=f1&active=true` (entry #1 `GET /v1/lakes/options` gone); a 404 shows the error and holds «Tamamla»                                                                                                                                      | `contractBW8e4.test.tsx:246-248`; Q587 a; `REQUESTS-2026-12.md:33` (water in the completion done) | E4-5  |
| E4-6  | Ziyan / Sərmayə «Material» field picker of a kvartal           | `/parcels/{id}/field-materials` still sent (#4 `pending`, BR-41)                                                                                                                                                                                                                                             | drift #4; AN-87                                                                                   | E4-6  |
| E4-7  | kvartal detail «Sahədəki materiallar»; row card material block | `/parcels/{id}/field-records` and `/rows/{n}/materials` still sent (#5, #9 `pending`, BR-41); a 404 → «—», detail usable                                                                                                                                                                                     | drift #5, #9; AN-182, AN-189                                                                      | E4-7  |
| E4-8  | Sezonlar panel, set a bearing year                             | since BW8f4 (owner Q535 a): `PATCH /v1/seasons/{id}/parcels/{parcelId}`, one write; entry #19 (`PUT /parcels/{id}/maturity`, re-tagged `BW8f` by D-e1) removed                                                                                                                                               | drift #19; Z-09 b; Q535 a; `contractBW8e4.test.tsx:334-347`                                       | E4-8  |
| E4-9  | the Manager writes a kvartal, a tenure, a restore              | allowed (LAND FULL); the Accountant and the Viewer see no write control; mock writes by them → 403                                                                                                                                                                                                           | `rbac-matrix.ts:152`, `:195`, `:319`                                                              | E4-9  |
| E4-10 | a mock land / tenure refusal for a role                        | 403 code as the guard answers today (`session.ts:77` `FORBIDDEN`); see conflict 6 (not changed in BW8e)                                                                                                                                                                                                      | cmp-core #7                                                                                       | E4-10 |
| E4-11 | the whole app after BW8e                                       | `grep -c "slice: 'BW8e'"` = 0; the record run names no BW8e operation except the `pending` ones                                                                                                                                                                                                              | section 5                                                                                         | E4-11 |

**BW8e4 built** (2026-11-21). Tests `src/test/contractBW8e4.test.tsx` (14: E4-1 .. E4-11, E4-1 and E4-9 two each, E4-3
three); first run on the old code 6 of 14 red (E4-1 × 2, E4-2, E4-3 «parses with every key», E4-3 «`active` filter», and
E4-9 «the Manager writes», red on a mock bug, below), the 8 green were behaviour that already held (E4-3 the card, E4-4,
E4-5 .. E4-8, E4-9 / E4-10 Accountant / Viewer, E4-11); then 14 green. Drift: none left to remove (#1, #4, #5, #9 were
re-tagged `pending` in BW8e1, Q527 a); `grep -c "slice: 'BW8e'"` 0 → 0. Record run (`VITE_CONTRACT_DRIFT_RECORD=true`
over the land, contractBW8e, plantings, fieldWork, materials, financeZiyan / Expense / Maya / Capex files, 76 files):
only two `[contract-drift]` lines, both intended (`PATCH /v1/parcels/{id}/tenure` and `POST /v1/parcels` with a query
`farmId`, sent on purpose by E2-16 and E3-19, the two tests that fail in record mode because it refuses nothing).
Code: `lakeSchema` typed `z.ZodType<LakeResponseDTO>` (every DTO key: `capacity`, `status`, `active`, the stamps);
`landApi.lakes(farmId, activeOnly)` reads every page (`apiAllPages`) and sends `active=true` only when asked;
`landKeys.lakes(farmId, activeOnly)` keeps the active list under the lakes root. The create wizard reads
`?farmId&active=true&page&limit` (R-25); the edit reads every lake and offers the active ones plus the lake the kvartal
holds (a switched-off one keeps its name, no other switched-off lake is offered), the products picker's rule. `LakesCard`
reads every lake as before (switched-off ones still shown, «the chips as today»). Mock: `GET /lakes` answers
`LakeResponseDTO` (`active` = `!LAKES[].archived`, `capacity` null, `status` ACTIVE, `createdAt` / `updatedAt` the seed
stamp) and filters by `active` when sent; the BW8e3 lake check (`lakeRefusal`) reads the same `archived` flag, so E3-7 /
E3-8 stay green. Bug found by E4-9 and fixed: the mock create required `sectionGapCm`, which `CreateParcelRequestDTO`
declares optional with default 0 (a create without it 422 «expected number»; the app always sends it, so no screen
showed it); the mock now defaults it to 0.
Deviations from the table: E4-5 - a 404 of `/lakes/options` shows the error with «Yenidən cəhd et» and the completion
waits, as today, not «the completion still possible»: new owner question Q582 (Tövsiyəm a, built a): the lake read and
the `water` key it feeds are both the field-work slice BW8g's (`water` is not in the backend's complete DTO either).
E4-7 - a 404 of `/field-records` or `/rows/{n}/materials` keeps that block's error state with a retry (the detail and the
row card's loss history stay usable), not «—»: the same rule as E1-14 / E1-15 for the other pending detail reads of this
group. E4-10 - the mock 403 is `FORBIDDEN_SCOPE` now (group RE5, `src/mocks/session.ts` `guard`), so conflict 6 is closed
there, not in BW8e. Flipped tests: none (land.test, landAllDetail, landAllOrchards, landAqronomReads, contractBW8e1,
contractBW8e3 and fieldWork green unchanged, 278 tests). Full suite 3081 of 3081 green (192 files); e2e 42 of 42 green
(desktop and phone); bundle 929.8 / 932 KB gzip (no raise). Live run `scripts/parity/s3-bw/bw8e4-app.mjs` (outputs
`out/bw8e4-app-1280.txt`, `-390.txt`; the lakes switched off inside the running app through the module the mock reads):
with «Göl №2» off the card shows both chips (answer keys = the nine DTO keys, `active=true,false`), the create reads
`?farmId=f1&active=true&page=1&limit=100` and offers «Göl №1 (Kanal / çay)» only, the edit of f1k1 reads every lake and
offers «Göl №1» only; with «Göl №1» off the edit of f1k1 still shows «Göl №1 (Kanal / çay)» selected (and «Göl №2»), the
create offers «Göl №2» only; f1k1 «Sahədəki materiallar · 4 qeyd» and row 61's four material lines read
`/field-records`, `/rows/61/materials`; the irrigation completion of Sİ-016 reads `/lakes/options?farmId=f1`; Əkinlər
opens; the Aqronom sees both chips, «İcarə — Quba Bələdiyyəsi», the lease terms with «illik ≈ 475 ₼», no «Redaktə» and
no `/parties` read (true on 2026-11-21; since FX2 the Aqronom's cell has no fee / sum / pay and no `lease-schedule`
read, gate BG3 `scripts/parity/gates/bg3/B/out/B-rerun-bw8e4-app-1280.txt` «aqronom lease cell»; see E4-4, Q608). No 4xx, no console error, no overflow at 1280 or 390. Seen, not changed (BW8g): the field-work mock
`/lakes/options` still offers a switched-off lake (`handlers/fieldWork.ts` does not read `archived`; its schema comment
says «non-archived»).

Rows: E1 18, E2 16, E3 19, E4 11 = 64.

## 11. Verify (per sub-slice, then the slice)

1. Delete (or re-tag) the sub-slice's drift entries first and run its existing tests: the calls that still drift fail
   with the guard's 422; record the count; then build until green.
2. Record run with `VITE_CONTRACT_DRIFT_RECORD=true` over the land, plantings, field-work, materials and finance tests:
   no `[contract-drift]` line names a BW8e operation other than the `pending` ones.
3. End state: `grep -c "slice: 'BW8e'" src/mocks/contractDrift.ts` = 0 (#19 re-tagged `BW8f`); `apiContractBw8a.test.ts`
   green.
4. `npm run api:check` exit 0; `npm run typecheck` (bodies typed `ApiBody<…>`: the create without nulls, the nested
   `tenure.contractAreaM2`, `applyImpact`); `npm run i18n:check` (new keys: pai fee refusal, `3.3.5-fuel`, impact blocks,
   trellis not written); `npm run guards`.
5. The slice's own tests by hand (`landContractBw8e1` .. `4` and the files of section 8); the hooks run the rest.
6. Own live run at 1280 / 390 (`npx vite`, new `scripts/parity/s3-bw/bw8e<n>-app.mjs`): the list (one orchard and «Bütün
   bağlar»), the archive section, the detail of an owned, a leased, a pai and an archived kvartal, the wizard create (with
   step 4) and edit (fewer rows with a planting), «Sil» and the archive, «Geri qaytar», the KPI row; the plantings,
   field-work and finance pickers that read the parcel list. Network log: body keys = openapi sets, no 422 except the
   intended ones, no `CONTRACT`.
7. `npm run e2e` once before the gate.

## 12. Open questions

- **Q523 - Owner rules the backend does not take yet: archive reason and pai fee.** Fact: Q459 a (reason ≥ 3, who /
  when kept) and OQ-8 a (pai keeps fee and pay) are answered; the backend has no `archiveReason` (`UpdateParcelRequestDTO`,
  `parcel.service.ts:286`; BR-37) and refuses fee / pay on SHARE_LEASE with 422 `3.4.4-1`
  (`parcel-tenure.helper.ts:10-11`, `:43-50`; BR-38). Prototype: the archive asks a reason (P:6915-6916, P:13252 per
  `wiki/prototype/Land Tenure Archive Logic.md:79-84`). Choices: a) keep both: the archive PATCH carries
  `{farmId, updatedAt, status, archiveReason}` (entry #12 `pending`), the pai form sends fee / pay; the mock saves both
  (BR extras); on the real backend the archive and a pai with a fee fail with a named error until BR-37 / BR-38; b) send
  the archive without the reason and the pai without fee / pay until the backend has them (the reason and the fee are
  lost on the real backend); c) both controls «tezliklə» until BR-37 / BR-38. Tövsiyəm: a (nothing is lost silently;
  the BW8d Q-BW8d-1 a precedent; the failure is loud and limited to that action).
- **Q524 - «Sil» when the backend gives no link counts.** Fact: `/links` does not exist (drift #6); the backend DELETE
  cascades the plantings and their losses (`parcel.service.ts:339`) and never answers with counts; owner §46 / Q455
  item 1: a kvartal with records is only archived (BR-35 PRIORITY). Q494 a's generic rule is «təsirsiz silmədə sadə
  təsdiq». Today a failed links read only toasts (`ParcelDetailView.tsx:163-169`). Choices: a) a failed or missing links
  read opens the archive form only; the hard delete is offered only with the backend's zero counts; b) toast only, as
  today (no delete, no archive); c) the plain delete confirm (Q494 a) - the real backend then deletes plantings and losses.
  Tövsiyəm: a (c loses data against §46; a keeps the safe path open).
- **Q525 - Edit impact: the backend's gate instead of the per-planting answers.** Fact: the app answers each planting
  with CLIP / DELETE / SECTION re-target (`ImpactDialog.tsx:31-60`, prototype P:13137 per its comment); the backend
  answers 423 `{blocks, clips}`, confirms all clips with `applyImpact: true` and blocks a section change with section
  plantings (`parcel-impact.helper.ts:20-31`, «the prototype re-targets; not in MVP - B7»); owner §12 B7
  (`OWNER-QERARLAR.md:739-742`) accepted that, and the item is not in `DIZAYN-UYGUNSUZLUQLAR` (§48: code stays). Choices:
  a) adopt the backend: clips listed with one «Razıyam», blocks listed without a confirm, the SECTION select goes,
  AN-292 asks the re-target; b) keep the select on the mock and send nothing for it (the real backend blocks anyway).
  Tövsiyəm: a (owner §12 B7 already chose it; b shows a choice the backend cannot carry out).
- **Q526 - Wizard step 4 (trellis) without a backend field.** Fact: `trellis` is not in `CreateParcelRequestDTO`
  («step 4 comes later», `create-parcel-request.dto.ts:65`; BR-41); sending it fails every create (drift #17, Q494 a).
  Choices: a) the create goes without `trellis`; a second write `POST /v1/parcels/{id}/trellis` (frontend path,
  `pending` BR-41) carries step 4; its failure leaves the kvartal created and says the material was not written; b) step 4
  shows «tezliklə» until BR-41, nothing sent (a prototype feature off on the mock too); c) `trellis` stays in the create
  (every real create 422). Tövsiyəm: a (the kvartal is never lost to the material; the partial-save pattern exists,
  `useSaveParcel.ts:15-22`; BR-41 may still put it into the create later).
- **Q527 - Drift entries of other modules tagged BW8e by path.** Fact: `/lakes/options` (field work), `/field-materials`
  (finance), `/field-records`, `/rows/{n}/materials` (materials) have no backend route; `PUT /parcels/{id}/maturity`
  (plantings) has one (`PATCH /v1/seasons/{id}/parcels/{parcelId}`). Choices: a) BW8e1 re-tags the four routes
  `pending` (BR-45, BR-41) and #19 to `BW8f` (decision D-e1, the BW8d harvest-window precedent Q522 a); b) leave the tags.
  Tövsiyəm: a.
- **Q528 - Lease register screen.** Fact: the backend has the register, its contracts view and CSV
  (`GET /v1/tenure/lease-register`, `/contracts`, `/export`); the app has no screen («Not built yet … lease register»,
  `wiki/modules/Orchards and Land.md:621-623`). Choices: a) its own later slice (inventory from the prototype, live run,
  owner questions), not in BW8e; b) inside BW8e. Tövsiyəm: a (BW8 moves contracts; a new screen needs the DoD inventory
  first).

Decisions taken in the draft (no question; reason given): D-e1 = Q527 a. D-e2: the mock keeps the Aqronom's land,
tenure and lake reads as the BR-14 extra (owner LND-27 and Z-24 answered; the backend's 403 is the API need). D-e3: the
parcel list is one all-pages read per orchard split by `status` (the backend refuses `status`; nothing else works).
D-e4: an empty or «0» contract area is `null` (prototype 0 = none; backend minimum 1). D-e5: `lengthCm: null` stays sent
(Q455 a; BR-40).

## 13. Conflicts found

1. The task brief says 20 BW8e entries; the file has 19 (`grep -c` 19, `progress.md:120`).
2. The guard reads `/farms/rollup` as `GET /v1/farms/{id}`, `/parcels/groups` and `/parcels/variety-finder` as
   `GET /v1/parcels/{id}` (`contractGuard.ts:45-56`): two no-route reads have no entry, drift #3 is the finder.
3. cmp-land #12, #13, #14 decide by `Decisions.md:26` («prototype canon»); §48 (2026-11-03) overturned it. The
   outcomes still hold through owner answers (OQ-8 a, Q459 a, §46), not through that canon.
4. cmp-land #15 and `BACKEND_REQUESTS.md:798-799` say the re-target has «no answer in the sources»; owner §12 B7
   (`OWNER-QERARLAR.md:739-742`) answered it on 2026-09-25 (Q525).
5. cmp-land #29 says the app «falls back to capacity, labelled as live trees» without `liveTreeCount`; the app shows «—»
   (`ParcelTable.tsx:117`, `ParcelCardList.tsx:44`, `ParcelAttributes.tsx:206`).
6. The mock role guard answers 403 `FORBIDDEN` (`src/mocks/session.ts:77`); the backend's code is `FORBIDDEN_SCOPE`
   (cmp-core #7). Shared by every module; not changed in BW8e.
7. The mock's annual amount is null without a start or a pay schedule (`src/mocks/tenure.ts:78-81`); the backend's only
   without a fee (openapi `annualAmount`).
8. The mock lets the Aqronom read land, tenure, lakes and landowners (`handlers/land.ts:61`, `handlers/tenure.ts:13`,
   `handlers/parties.ts:326-329`); the backend gives NONE (`rbac-matrix.ts:43-46`, `:235`) - owner LND-27 / Z-24 vs the
   vault's D26⑥ (BR-14).
9. `wiki/modules/Orchards and Land.md:501-502` documents the old tenure / schedule shapes (`{annualAmount}` «inferred»).
10. Backend endpoints the app does not use: `GET /v1/farms` and `PATCH /v1/farms/{id}` (rename, archive, restore an
    orchard), lake writes, `GET /v1/parcels/{id}/rows`, `/history` (the timeline's structure group could read it),
    `GET /v1/parcels/export` (the app exports through `/exports?type=kvartal`, the exports work of BW8j), the lease
    register.

## 14. Not verified

- The prototype and the app were not opened for this draft; P:lines are quoted from code comments and the wiki logic
  map, not re-opened.
- Whether class-validator's `@IsOptional` lets `null` through on the create's optional keys; E3-2 leaves them out.
- How the field-work completion behaves when `/lakes/options` answers 404 (E4-5); the water fact form was not opened.
- Whether the kvartal export drawer or any other Aqronom screen reads `/parties` besides `ParcelAttributes.tsx:189`.
- The order of fruits in the backend list («fruit by fruit in their order»: product order not opened in BE).
- The `installments` amounts of the BE helper (`BE:src/modules/tenure/utils/lease-schedule.helper.ts` not opened); the
  mock rule in section 6 is from the openapi description.
- e2e specs and the 12 test files that hit `ARCHIVED` were not read line by line.
- The variety names for the 423 clips: the edit dialog's access to the parcel's plantings list (plantings module) was
  not traced.
