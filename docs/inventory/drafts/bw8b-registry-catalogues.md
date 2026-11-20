# BW8b - Registry catalogues move to the backend contract - inventory and behaviour table (draft)

Status: draft (2026-11-20). BW8b1 .. BW8b5 built 2026-11-20 (see «BW8b1» .. «BW8b5» below); no drift entry tagged
`BW8b` is left. Written while another agent was
editing `src/`: every `src/` line number below was read on 2026-11-20 from the working tree (with
`src/features/registry/api/materialsApi.ts` and `src/features/materials/api/materialsApi.ts` modified and uncommitted);
grep again before editing.

Backend: read-only clone of `w9` head `82533ed` (the same commit as `api/openapi.json`, `api/SOURCE.md`), nothing built
or run. `BE:` = a path in that clone. «openapi» = `api/openapi.json`. The comparison report
`docs/backend/w9/cmp-registry.md` was written on head `15faf63`; where it disagrees with openapi, openapi wins and the
row says so (example: units are organisation-wide at `82533ed`, the report says per farm).

## 1. Source decisions

- Owner Q441 a (`docs/questions/backend-w9.md:25-41`): types from `openapi.json`, module by module, the mock follows the
  backend contract; rule differences go to the backend as requests. Q442 b (`:43-51`): start now.
- Q446 a (`:102-116`): «Bütün bağlar» sends `farmId=all` (done in BW8a, `src/shared/api/farmScope.ts:5`; the backend
  accepts it only after BR-05).
- Q449 a (`:167-179`): system rows stay English with `systemKey`; the app shows them through an az / en label map.
- Q450 a (`:181-195`): no `includeDeleted`; a deleted row's name comes from the record (done in BW2a / BW2b).
- Q451 b (`:197-212`): the unique key folds case and İ/I/ı only; «oxşar ad var» is a warning (done in BW1,
  `src/mocks/names.ts:1-24`).
- Q455 note (`:307`, Müzakirə `:430-431`): the frontend computes nothing; a figure the backend does not send yet shows «—»
  and the form stays usable.
- `docs/backend/w9/BACKEND_REQUESTS.md` (BR, 2026-11-19 16:56): BR-05, BR-08, BR-10, BR-21 .. BR-34, BR-56 are the filed
  catalogue requests (quoted per row below).
- `docs/questions/OPEN-2026-11-19.md` (2026-11-19 16:28). Its header (`:10`): «Boş qalan sual «Tövsiyəm» kimi qəbul
  olunur». No «Cavab:» line of the RC questions is filled. So:
  - Resolved by the sources (its table «Həll olunanlar», file end): Q204 a, Q216 a (backend seeds 5 products), Q218 a,
    Q224 **b** (unit from «Vahidlər», «qurulan a dəyişməlidir»), Q229 a, Q234 **b** (ripening season + two whole
    months), Q253 a (PHI whole days, 0 kept), Q262 a, Q263 a, Q275 a (the drawer matches a typed name itself, no
    backend change), Q312 a, Q315 a corrected («boş göndərilə bilməz; sahə bu günlə əvvəlcədən dolur»), Q345 **b**
    (existing category picked, toast «{ad} artıq var — o seçildi»).
  - Open, «Tövsiyəm» applies while blank [Ehtimal: the owner may still answer]: Q206 b, Q222 b (category rename + B3
    delete, backend adds PATCH / DELETE), Q223 b (product categories per farm), Q225 a (two texts of a base sort from
    the label map), Q228 a (one colour per sort for the organisation; needs a backend field), Q232 b (no «(məhsul)»
    suffix), Q236 a, Q239 c (FERTIGATION is a real switch, backend unchanged), Q247 a (backend writes the new unit in
    the same operation), Q252 a (no forced reason; the backend warns), Q257 a (app-only confirm before clearing prep
    values), Q265 a, Q346 b (long unit names in the tab, short in pickers).
  - BR-31 / BR-33 / BR-34 still cite the older answers (Q239 a, Q223 a, Q232 a, Q234 a). See «Conflicts» 1 and
    Q-BW8b-1.

## 2. Backend facts (openapi and BE code at `82533ed`)

Cross-cutting, every catalogue below:

- Strict whitelist: an undeclared body or query key is 422 (`BE:src/app.module.ts:119-124`); the mock guard does the
  same since BW8a (`src/mocks/contractGuard.ts:76-105`).
- Lists are paged `{data, meta}`, `limit` 1..100, default 20 (openapi `page`, `limit` params; cmp-registry #32). Order is
  «by name» (openapi descriptions), i.e. by the stored English name for system rows.
- `farmId` is a required uuid on every catalogue list and DELETE query, and a required body key on every PATCH, except
  units (organisation-wide, «sending one answers 422», openapi `GET /v1/units` description; Z-19 b). `farmId=all` is
  not accepted yet (uuid), BR-05.
- Every create needs `clientUuid` (uuid); «Sending the same clientUuid again returns the … it created» (each POST
  description).
- DELETE answers **200** with the row as it was deleted (each DELETE response schema); a system row answers 422 rule
  `R-33`. The mock answers 204 today (`src/mocks/respond.ts:14-16`, used by every catalogue handler).
- A name clash is 422 `VALIDATION` rule `3.10.5-unique` with **no details** (`BE:src/modules/registry/services/unit.service.ts:254-258`,
  the same `nameTaken()` shape in each service). Product categories are the exception: a known name returns that row
  (openapi `POST /v1/product-categories`).
- Rows carry `createdAt`, `updatedAt`, `systemKey | null` («the UI shows its label by this key (D16)») and `active`
  (product categories have no `active`; worker categories have no `systemKey`).
- `?similarTo=` (1..200 chars) and `?active=` on every list except product categories.
- No `delete-impact`, no `usage`, no `/varieties/{id}/color`, no `/materials/catalog/preview`, no PATCH / DELETE on
  `/product-categories` (openapi path list: `/v1/product-categories` has GET and POST only).
- System rows (`BE:src/modules/registry/registry-seed.constant.ts`): units `:18-27` (8 rows), product categories
  `:30-41`, products `:61-65`, varieties `:81-92`, task types `:108-117`, fin categories `:127-151`, materials
  `:161-169`, loss reasons `:196-202`. Locked: task types `HARVEST`; fin categories `LABOUR`, `ORCHARD_PLANTING_LABOUR`,
  `MONTHLY_SALARY` (`BE:src/modules/registry/registry.constant.ts:57-60`).

DTOs (openapi `components.schemas`; `*` = required, `?` = optional):

| catalogue          | response DTO fields                                                                                                                                                                                                                | create body                                                                                                                                                                                      | update body (all optional except `*`)                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| units              | `id, createdAt, updatedAt, systemKey, name, shortName, active`                                                                                                                                                                     | `clientUuid*, name*, shortName*` (max 200)                                                                                                                                                       | `updatedAt*, name, shortName, active` (no `farmId`)                            |
| loss reasons       | `id, createdAt, updatedAt, farmId, systemKey, name, active`                                                                                                                                                                        | `clientUuid*, farmId*, name*` (min **3**, max 200)                                                                                                                                               | `farmId*, updatedAt*, name (min 3), active`                                    |
| product categories | `id, createdAt, updatedAt, farmId, systemKey, name` (no `active`)                                                                                                                                                                  | `clientUuid*, farmId*, name*`                                                                                                                                                                    | none (no PATCH)                                                                |
| products           | `id, createdAt, updatedAt, farmId, systemKey, name, categoryId (uuid), unitId (uuid \| null), lifespanYears (int \| null), active`                                                                                                 | `clientUuid*, farmId*, name*, categoryId*, unitId?, lifespanYears?`                                                                                                                              | `farmId*, updatedAt*, name, categoryId, unitId, active, lifespanYears`         |
| varieties          | `id, createdAt, updatedAt, farmId, systemKey, name, productId, ripening (SUMMER \| LATE_SUMMER \| AUTUMN \| null), storageMonthsMin, storageMonthsMax (int \| null), active`                                                       | `clientUuid*, farmId*, name*, productId*, ripening?, storageMonthsMin?, storageMonthsMax?` (0..32767, both or neither, low <= high: rule `3.10.5-storage`)                                       | `farmId*, updatedAt*, name, productId, ripening, storageMonthsMin/Max, active` |
| task types         | `id, createdAt, updatedAt, farmId, systemKey, name, unitId (uuid \| null), needsMaterial, workGroup (GENERAL \| WATER \| CHEMICAL), active, locked, pieceRateE4? (int \| null), pieceUnit (TASK \| TREE \| null)`                  | `clientUuid*, farmId*, name*, unitId?, needsMaterial?, workGroup?` (CHEMICAL needs `needsMaterial` true: rule `3.10.5-work-group`)                                                               | `farmId*, updatedAt*, name, unitId, needsMaterial, workGroup, active`          |
| fin categories     | `id, createdAt, updatedAt, farmId, systemKey, name, type (INCOME \| EXPENSE \| CAPEX \| CHANNEL), active, locked, machineCostClass (FUEL \| REPAIR \| null)`                                                                       | `clientUuid*, farmId*, name*, type*` (not CHANNEL)                                                                                                                                               | `farmId*, updatedAt*, name, type, active, machineCostClass`                    |
| worker categories  | `id, createdAt, updatedAt, farmId, name, payType (DAILY \| MONTHLY), rate? , rateFemale? (qəpik, left out for a role without the finance read), active, paySchedule ({everyDays, startOn} \| {weekdays} \| null)` (no `systemKey`) | `clientUuid*, farmId*, name*, payType*, rate?, rateFemale?, paySchedule?`                                                                                                                        | `farmId*, updatedAt*, name, payType, rate, rateFemale, active, paySchedule`    |
| materials catalog  | `id, createdAt, updatedAt, farmId, systemKey, name, unitId, minQuantityMilli, isPreparation, phiDays, activeIngredient, doseNormMilli, doseUnit, reiHandDays, reiMachineDays, washHours, seedlingProductId, active`                | `clientUuid*, farmId*, name*, unitId*, minQuantityMilli?, isPreparation?, phiDays?, activeIngredient?, doseNormMilli?, doseUnit?, reiHandDays?, reiMachineDays?, washHours?, seedlingProductId?` | the create fields (all optional) + `farmId*, updatedAt*, active`               |

Rules not in the DTOs (BE code):

- Units: writes only by «a caller who covers every farm (D20)», else 403 `FORBIDDEN_SCOPE` (openapi POST / PATCH / DELETE
  `/v1/units` descriptions). A system unit keeps name and short name (422 `3.10.5-system`) but may be switched off.
- Pay schedule: a different schedule than the stored one by a non-Owner is 403 `FORBIDDEN_SCOPE` rule
  `3.10.5-pay-schedule` `details {field: 'paySchedule'}`; `startOn` outside farm today − 366 .. today + everyDays is
  422 rule `3.10.5-pay-schedule` `details {field: 'paySchedule.startOn', min, max}`
  (`BE:src/modules/registry/services/worker-category.service.ts:214-243`).
- Materials: clearing `isPreparation` needs the label fields cleared in the same PATCH, else 422 `3.7.5-preparation`;
  a dose norm needs its unit (422 `3.7.5-preparation` field `doseUnit`)
  (`BE:src/modules/materials/services/material.service.ts:118-122`, `:299-320`).
- Loss records already show the pattern this draft proposes for snapshots: `DamageJournalRowResponseDTO.lossReasonSystemKey`
  («the UI shows its label by it, `reason` holding the English name», openapi).

## 3. Frontend calls today (file:line)

Generic family `catalogApi` (`src/features/registry/api/catalogApi.ts:32-52`): `list` = `apiRequest(path, z.array(schema))`
with `farmScopeQuery` (`:40-44`: no paging, reads only the first 20 rows of a real backend page, cmp-registry #32);
`create` posts the form fields (`:45`); `update` PATCH `{updatedAt} & ({active} | Partial<F>)` (`:24`, `:46-47`), no
`farmId`; `remove` DELETE without query (`:48`); `deleteImpact` GET `{one}/delete-impact` (`:49-50`). Similar names
`useSimilarNames` GET `?farmId&similarTo=` (`src/features/registry/api/useSimilarNames.ts:20-35`).

| catalogue          | reads                                                                                                                 | writes                                                                                                                                                                                                     | other features on the same path                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| units              | list `unitsApi.ts:7` (generic, `'organisation'`, no `farmId`); usage `:14-15`; similar `UnitFormDialog.tsx:32`        | create / PATCH `UnitFields {name, short}` (`types.ts:62`); switch `CatalogActiveSwitch.tsx:29`; DELETE                                                                                                     | none                                                                                                                                        |
| loss reasons       | list `lossReasonsApi.ts:9` (generic); picker `:16-21`                                                                 | create `{farmId, name}` (`types.ts:67`); PATCH without `farmId`; DELETE without `farmId`                                                                                                                   | `plantings/components/LossDialog.tsx:64` (picker hook)                                                                                      |
| product categories | list `productsApi.ts:39-53` (generic, `farmId=all`: `useProductCategoriesQuery()` takes no farm)                      | create `{name}` only (`types.ts:99`: **no `farmId`**, the backend requires it); PATCH; DELETE                                                                                                              | none                                                                                                                                        |
| products           | list `productsApi.ts:22-28` (`apiPage`, limit 100); usage `:30-31`; similar `ProductFormDialog.tsx:40`                | create / PATCH `ProductFields {farmId, name, categoryId, newCategory, unit}` (`types.ts:76-82`, `ProductFormDialog.tsx:86-88`); DELETE                                                                     | `land/api/landApi.ts:150-155` (`productSchema`, `land/schemas.ts:350-361`)                                                                  |
| varieties          | list `varietiesApi.ts:26-27` (`apiAllPages`); usage `:32-33`; similar `VarietyFormDialog.tsx:41`                      | create `:29-30` `VarietyFields {farmId, productId, name, ripen, keep}` (`types.ts:90-96`); colour PUT `:35-36`; PATCH; DELETE                                                                              | `plantings/api/plantingsApi.ts:89-90` (list), `:147-148` (create `{farmId, productId, name, reuseExisting?}`, `plantings/types.ts:109-114`) |
| task types         | list `tasksApi.ts:21-24` (`apiAllPages`, drops `LEGACY_FERTIGATION`); similar `TaskTypeFormDialog.tsx:56`             | create `:26-27` `TaskTypeFields {farmId, name, unit, newUnit, group, needsMaterial, norm}` (`types.ts:109-117`); PATCH (norm cell, material cell, switch); DELETE                                          | `field-work/api/fieldWorkApi.ts:109-110` (`taskTypeSchema`, `field-work/schemas.ts:33-45`)                                                  |
| fin categories     | list `finCategoriesApi.ts:6` (generic); usage `:18-19`; similar `FinCategoryFormDialog.tsx:50`                        | create `{farmId, kind, name}` (`types.ts:150`); finance quick add `hooks/useQuickFinCategory.ts:32-33` (`CapexDrawer.tsx:93`, `ExpenseDrawer.tsx:188`); PATCH; DELETE                                      | finance reads its pickers from `/finance/categories` (another path, BW8j)                                                                   |
| worker categories  | list `workersApi.ts:21-22` (`apiAllPages`); similar `WorkerCategoryFormDialog.tsx:71`                                 | create / PATCH `WorkerCategoryFields {farmId, name, rate, rateFemale, schedule}` (`types.ts:181-191`, form `:100-104`); DELETE                                                                             | `field-work/api/fieldWorkApi.ts:111-112` (`workerCategorySchema`, `field-work/schemas.ts:48-56`)                                            |
| materials catalog  | list `registry/api/materialsApi.ts:20-21` (`apiAllPages`); preview POST `:38-52`; similar `MaterialFormDialog.tsx:77` | create `:23-24` `MaterialFields` (`types.ts:128-144`: `unit, newUnit, category, cropId, phi, reEntryHand, reEntryMachine, wash, doseNorm, doseUnit, minStock, similarReason, confirmClear`); PATCH; DELETE | `materials/api/materialsApi.ts:77-78` (`catalogMaterialSchema`, `materials/schemas.ts:42-48`)                                               |

## 4. Field map (frontend schema → backend DTO)

Frontend schemas: `src/features/registry/schemas.ts`. «join» = the reader looks the name up by id in a list it reads
(no figure is computed). «label» = the system-row label map of section 5.

| catalogue          | frontend field (schemas.ts line)                                           | backend                                                 | change                                                                                                                   |
| ------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| units              | `short` (:146)                                                             | `shortName`                                             | rename; not nullable                                                                                                     |
| units              | `kind` (:145, `unitKindSchema` :139)                                       | none                                                    | label map by `systemKey` (vault 3.10:30 «Tip display-dır, sxemdə yox»); user unit = «İstifadəçi əlavəsi»                 |
| units              | usage `{stockLines}` (:280), impact (:200-207)                             | no route                                                | BR-25 / BR-30 (Q-BW8b-2)                                                                                                 |
| loss reasons       | (:156-162)                                                                 | + `farmId`, `createdAt`                                 | shape matches; mock `view` strips `farmId` (`src/mocks/handlers/lossReasons.ts:25`): keep it                             |
| product categories | `active` (:172)                                                            | none                                                    | drop from the schema (chips have no switch)                                                                              |
| product categories | (none)                                                                     | `farmId`                                                | per farm (Q223 b, BR-21 «Product categories stay per farm»)                                                              |
| products           | `category {id, name}` (:184)                                               | `categoryId`                                            | join with the farm's categories (label for system rows)                                                                  |
| products           | `unit` text (:185)                                                         | `unitId \| null`                                        | join with `/v1/units` (short label); the form picks a unit (Q224 b)                                                      |
| products           | `varietyNames` (:189)                                                      | none                                                    | BR-30; Q-BW8b-2                                                                                                          |
| products           | (none)                                                                     | `lifespanYears`                                         | not shown in the registry today; nothing to do                                                                           |
| varieties          | `product {id, name}` (:304)                                                | `productId`                                             | join with the farm's products                                                                                            |
| varieties          | `fullName` (:303), `chipName` (:316)                                       | one `name`                                              | label map gives both texts for system rows (Q225 a); user rows have one name                                             |
| varieties          | `ripen`, `keep` free text (:305-306)                                       | `ripening` enum, `storageMonthsMin/Max`                 | Q234 b: season select + two whole months                                                                                 |
| varieties          | `overridden` (:307)                                                        | none                                                    | Q-BW8b-7                                                                                                                 |
| varieties          | `color` (:308)                                                             | none                                                    | BR-34 (AN-222); plantings `color` already defaults to null (`plantings/schemas.ts:18`)                                   |
| varieties          | `renamedFrom` (:322), plantings `existing` (:27)                           | none                                                    | drop (Q232 b, Q275 a)                                                                                                    |
| task types         | `unit` text (:349)                                                         | `unitId \| null`                                        | join with `/v1/units`                                                                                                    |
| task types         | `group` GENERAL / IRRIGATION / SPRAY_FERT (:335, :350)                     | `workGroup` GENERAL / WATER / CHEMICAL                  | rename + enum (same meaning: BE `registry-seed.constant.ts:108-117` groups = mock `src/mocks/fieldWork.ts:19-33` groups) |
| task types         | `statusLocked` (:355)                                                      | `locked`                                                | rename                                                                                                                   |
| task types         | `norm`, `inheritedNorm`, `normByFarm` (:356-358)                           | none                                                    | BR-29 (AN-225)                                                                                                           |
| task types         | `median`, `entryCount`, `completedCount` (:359-361)                        | none                                                    | BR-29 / BR-30 (AN-226, AN-227)                                                                                           |
| task types         | `createdUnit` (:366)                                                       | none                                                    | drop (the unit is its own POST, Q-BW8b-3)                                                                                |
| task types (field) | `pieceRate` qəpik (`field-work/schemas.ts:42`)                             | `pieceRateE4?` (ten-thousandths of ₼)                   | qəpik = E4 / 100 (unit conversion at the parse, like `fromQepik`); key may be absent                                     |
| fin categories     | `kind` (:447, enum :436)                                                   | `type` (+ CHANNEL)                                      | rename; CHANNEL never listed by default (vault 3.10 Kanal line; OPEN Q263 a)                                             |
| fin categories     | `statusLocked` (:449)                                                      | `locked`                                                | rename                                                                                                                   |
| fin categories     | `farmId` nullable (:445)                                                   | `farmId` uuid                                           | not nullable                                                                                                             |
| fin categories     | usage `{recordCount, amount}` (:455-458)                                   | no route                                                | AN-243 (BR-30 by its «counts» wording; Q-BW8b-2)                                                                         |
| worker categories  | `kind` (:268)                                                              | `payType`                                               | rename                                                                                                                   |
| worker categories  | `schedule {mode, everyDays, startDate}` (:251-256)                         | `paySchedule {everyDays, startOn} \| {weekdays}`        | no `mode`; `startOn` required (Q315 a corrected)                                                                         |
| worker categories  | `rate`, `rateFemale` nullable (:269-270)                                   | optional (left out for a role without money)            | `.nullish()`                                                                                                             |
| worker categories  | `farmName` (:266)                                                          | none                                                    | join with the session farms by `farmId`                                                                                  |
| worker categories  | `systemKey: null` (:273)                                                   | none                                                    | the parse adds `systemKey: null` (the frame's `CatalogRow`, `types.ts:194-200`)                                          |
| worker categories  | `entryCount`, `balance` (:274-275)                                         | none                                                    | BR-30 / BR-25                                                                                                            |
| materials          | `unit` text (:387)                                                         | `unitId`                                                | join with `/v1/units`                                                                                                    |
| materials          | `category` INVENTORY / AGROCHEMICAL / SEEDLING (:392)                      | `isPreparation`, `seedlingProductId`                    | derived 1:1 (AGROCHEMICAL = `isPreparation`; SEEDLING = `seedlingProductId` set; else INVENTORY)                         |
| materials          | `crop {id, name}` (:393)                                                   | `seedlingProductId`                                     | join with the farm's products                                                                                            |
| materials          | `phiDays`, `reEntryHandDays`, `reEntryMachineDays`, `washHours` (:394-397) | `phiDays`, `reiHandDays`, `reiMachineDays`, `washHours` | rename                                                                                                                   |
| materials          | `dose {norm, unit}` (:398)                                                 | `doseNormMilli`, `doseUnit`                             | thousandths                                                                                                              |
| materials          | `minStock` (:399)                                                          | `minQuantityMilli`                                      | thousandths                                                                                                              |
| materials          | `level` (:391)                                                             | none («not a column yet», BE seed `:155-160`)           | label map for the seven system rows (static P:7117-7119 data); BR-56 asks it                                             |
| materials          | `stock` (:400-408)                                                         | none                                                    | BR-56 (AN-235); Q-BW8b-2                                                                                                 |
| materials          | `createdUnit` (:413)                                                       | none                                                    | drop (Q-BW8b-3)                                                                                                          |
| materials          | `materialNumberErrorSchema` (:420-423), `materialClearsSchema` (:426-428)  | none                                                    | drop (Q253 a resolved: numbers are integers in the form; Q257 a: app-only confirm)                                       |

## 5. System keys and the label map (Q449 a)

The mock keys are not the backend keys. One map (new file in `src/features/registry/`, i18n keys under
`registry.system.<catalogue>.<KEY>` in both `az.json` and `en.json`) gives the shown text of a system row; the `az`
text is today's mock name (so UI tests that read texts keep passing), the `en` text is the backend's English name.
A key the map does not have shows the backend `name` (row B1-12). Mock seeds take the backend key and the backend
English name; the registry endpoints answer them.

| catalogue (mock seed)                                      | mock key → backend key, az text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| units (`src/mocks/units.ts:32-48`)                         | pcs → PIECE «ədəd» · «əd»; metre → METRE «metr» · «metr» (backend short `m`); kg → KILOGRAM «kq» · «kq»; litre → LITRE «litr» · «L»; row → ROW «cərgə» · «cərgə»; ha → HECTARE «ha» · «ha»; t → TON «t» · «t»; azn → MANAT «₼» · «₼»; **set «dəst» has no backend row** (Q-BW8b-4). With Q346 b the tab shows the long names «Kiloqram», «Ton», «Ədəd», «Hektar», «Manat» (P:7114-7116); METRE, LITRE, ROW have no prototype long name (not verified beyond Q346's own text)                                                                                                                                                                                                                                                                                                                                                                          |
| loss reasons (`src/mocks/lossReasons.ts:8-14`)             | dried → DRIED_OUT «Quruma»; unproductive → UNPRODUCTIVE_REMOVED «Məhsuldar deyil — çıxarıldı»; pest → PEST_DISEASE «Zərərverici / xəstəlik»; mechanical → MECHANICAL_DAMAGE «Mexaniki zədə»; frost → FROST_HAIL «Şaxta / dolu»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| product categories (`src/mocks/productCategories.ts:5-16`) | fruit → FRUIT «Meyvə»; pome → POME_FRUIT «Tumlu meyvə»; stone → STONE_FRUIT «Çəyirdəkli meyvə»; berry → BERRY «Giləmeyvə»; nut → NUT «Qərzəkli»; citrus → CITRUS «Sitrus»; grape → GRAPE «Üzüm»; veg → VEGETABLE «Tərəvəz»; grain → GRAIN «Dənli»; other → OTHER «Digər»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| products (`src/mocks/fixtures.ts:427-451`)                 | alma → APPLE «Alma»; uzum → GRAPE «Üzüm»; armud → PEAR «Armud»; saftali → PEACH «Şaftalı»; nar → POMEGRANATE «Nar». The backend seeds all five on every farm (Q216 a); the mock keeps its per-farm owner data (DoD 5: states reachable), only keys and names change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| varieties (`src/mocks/plantings.ts:80-149`)                | golden → GOLDEN_DELICIOUS chip «Golden», registry «Golden Delicious»; fuji → FUJI; gala → GALA; rozblov → ROZBLOV; medrese → MADRASA «Mədrəsə»; bayansire → BAYANSHIRA «Bayanşirə»; cresthaven → CRESTHAVEN; redhaven → REDHAVEN; elegant-lady → ELEGANT_LADY; konfrans → CONFERENCE «Konfrans» (en «Conference»); williams → WILLIAMS; guloyse → GULOYSHA «Gülöyşə». Ripening / storage of the mock seed equal the backend seed (Payız = AUTUMN, Yay sonu = LATE_SUMMER, Yay = SUMMER; «6-8» = 6 and 8)                                                                                                                                                                                                                                                                                                                                              |
| task types (`src/mocks/fieldWork.ts:19-51`)                | SPRAY → SPRAYING «Dərmanlama»; IRRIGATION «Suvarma»; FERTIGATION «Fertiqasiya»; PRUNING «Budama»; FERTILIZE → FERTILIZING «Gübrələmə»; BURY → POST_SETTING «Parsinka basdırma»; TIE → TRELLIS_TYING «İplə bağlama»; MOW → MOWING «Ot biçini»; HARVEST «Məhsul yığımı»; SCOUTING «Scouting» (today's mock name). `LEGACY_FERTIGATION` has no backend row (field work AN-143, BW8g)                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| fin categories (`src/mocks/finance.ts:32-55`)              | key = mock key upper-cased (`:78`): CROP_SALES «Məhsul satışı», SERVICES «Xidmət», OPERATIONS «Əməliyyat», UTILITIES «Kommunal», LABOUR «Əmək», REPAIRS «Təmir», TRANSPORT «Nəqliyyat», PACKAGING «Qablaşdırma», LOGISTICS «Logistika», MATERIAL_PURCHASE «Material alışı», WELL_WATER, EARTHWORKS, TRELLIS_INSTALL, ORCHARD_PLANTING_LABOUR, MACHINERY, BUILDINGS, FUEL «Yanacaq», MONTHLY_SALARY «Aylıq maaş» (mock kind SYSTEM → EXPENSE); TRADE_GOODS → PURCHASED_GOODS «Alınmış məhsul (ticarət malı)» (mock kind SYSTEM → EXPENSE); SEASON / OFF_SEASON / EXPORT (CHANNEL) have no backend row; backend TARA «Returnable packaging» (CAPEX) has no az text in the mock registry seed (the tara mock writes `Tara — {type}` rows, `src/mocks/handlers/tara.ts:694-704`): the builder takes a prototype text if one exists, else files a question |
| materials (`src/mocks/materials.ts:52-60`)                 | post → TRELLIS_POST «Parsinka (stolba)»; anchor → ANCHOR «Anker»; wire → WIRE «Məftil»; cable → CABLE «Tros»; hose → IRRIGATION_HOSE «Suvarma şlanqı»; gripple → GRIPPLE «Gripler»; mainline → MAIN_LINE_PIPE «Ana xətt turba (160-lıq)»; the «Səviyyə» of each (ROW / PARCEL + note) moves into the same map                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

Containment (decision D-1): BW8b changes only the catalogue endpoints. Records of other modules that the mock stores
with a name snapshot (parcels, seasons, plantings, work lines, finance) keep their stored text until their own slice
(BW8e .. BW8j). Any reader that shows a catalogue row it read from a BW8b endpoint uses the label helper: registry tabs,
`land` products picker (`land/api/useLandQueries.ts:118`), `plantings` variety pickers (`plantings/api/usePlantingQueries.ts:43`,
`PlantingsView.tsx:302`), the loss dialog (`plantings/components/LossDialog.tsx:64`), field-work task / crew pickers
(`field-work/api/useFieldWorkQueries.ts:32`, `:39`), the materials catalogue reader (`materials/api/useMaterialsQueries.ts:16`).
The helper runs at render (it needs `t`, so a language switch re-labels), not inside a Zod transform.

A record that names a system row by id resolves the label through the list (system rows are never deleted, only
switched off, and switched-off rows stay listed: R-33, openapi «deactivated ones are listed unless active=true»). A
record with a name snapshot and no id needs the key from the backend: proposed AN-283 (section 9).

## 6. Drift entries (all 76 tagged BW8b) and what removes each

`src/mocks/contractDrift.ts:28-..` in file order. «test-only» = only a unit test sends it (the app does not).

| #   | op                                            | key            | kind     | sub-slice | removed by                                                                                                                                                                         |
| --- | --------------------------------------------- | -------------- | -------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | DELETE /v1/fin-categories/{id}                | farmId         | required | B3        | `catalogApi.remove(id, farmId)` sends `?farmId=<row.farmId>` (B1-8, B3-18); test calls (`registryCatalogRc7.test.tsx:241-250`, `RcvDelete:112`) add it                             |
| 2   | DELETE /v1/loss-reasons/{id}                  | farmId         | required | B2        | same (B2-6)                                                                                                                                                                        |
| 3   | DELETE /v1/materials/catalog/{id}             | farmId         | required | B5        | same (B5-14); `RcvDelete:137-171`                                                                                                                                                  |
| 4   | DELETE /v1/product-categories/{id}            |                | route    | B2        | Q-BW8b-2: a) re-tag `pending` (BR-33 + proposed extension); b) the chip × leaves the app                                                                                           |
| 5   | DELETE /v1/products/{id}                      | farmId         | required | B2        | `?farmId` (B2-19); `RcvDelete:77`                                                                                                                                                  |
| 6   | DELETE /v1/task-types/{id}                    | farmId         | required | B4        | `?farmId` (B4-10); `RcvDelete:97`                                                                                                                                                  |
| 7   | DELETE /v1/varieties/{id}                     | farmId         | required | B3        | `?farmId` (B3-13); `RcvDelete:57`                                                                                                                                                  |
| 8   | DELETE /v1/worker-categories/{id}             | farmId         | required | B4        | `?farmId` (B4-20); `registryWorkersRs2a.test.tsx:312`, `:342`                                                                                                                      |
| 9   | GET /v1/fin-categories                        | farmId         | required | B3        | test-only: `registryCatalogRc7.test.tsx:83` (T-12 «no farmId = merge») asks `?farmId=all` (B3-15)                                                                                  |
| 10  | GET /v1/fin-categories/{id}/delete-impact     |                | route    | B3        | Q-BW8b-2 (BR-25)                                                                                                                                                                   |
| 11  | GET /v1/fin-categories/{id}/usage             |                | route    | B3        | Q-BW8b-2 (AN-243; BR-30 extension proposed)                                                                                                                                        |
| 12  | GET /v1/loss-reasons/{id}/delete-impact       |                | route    | B2        | Q-BW8b-2 (BR-25)                                                                                                                                                                   |
| 13  | GET /v1/materials/catalog/{id}/delete-impact  |                | route    | B5        | Q-BW8b-2 (BR-25)                                                                                                                                                                   |
| 14  | GET /v1/product-categories                    | farmId         | required | B2        | test-only: `RcvDelete:41` (`names(…, '/product-categories')`) and the delete-rights list (`registryCatalogDeleteRights.test.tsx:29`) add `farmId`; the app reads per farm (B2-7)   |
| 15  | GET /v1/product-categories/{id}/delete-impact |                | route    | B2        | Q-BW8b-2 (BR-25)                                                                                                                                                                   |
| 16  | GET /v1/products                              | includeDeleted | query    | B2        | test-only (`plantingsLandNamesBw2b.test.tsx:221`, `RcvDelete:80`): the entry goes, the guard's 422 replaces the mock's own (`src/mocks/db.ts:348-352`); the tests still expect 422 |
| 17  | GET /v1/products/{id}/delete-impact           |                | route    | B2        | Q-BW8b-2 (BR-25)                                                                                                                                                                   |
| 18  | GET /v1/products/{id}/usage                   |                | route    | B2        | Q-BW8b-2 (AN-215; BR-30 extension)                                                                                                                                                 |
| 19  | GET /v1/task-types                            | includeDeleted | query    | B4        | test-only (`plantingsLandNamesBw2b.test.tsx:222`, `RcvDelete:99`), as #16                                                                                                          |
| 20  | GET /v1/task-types/{id}/delete-impact         |                | route    | B4        | Q-BW8b-2 (BR-25, AN-228)                                                                                                                                                           |
| 21  | GET /v1/units/{id}/delete-impact              |                | route    | B1        | Q-BW8b-2 (BR-25, AN-204)                                                                                                                                                           |
| 22  | GET /v1/units/{id}/usage                      |                | route    | B1        | Q-BW8b-2 (AN-205; BR-25 names it)                                                                                                                                                  |
| 23  | GET /v1/varieties                             | includeDeleted | query    | B3        | test-only (`plantingsLandNamesBw2b.test.tsx:220`, `RcvDelete:59`), as #16                                                                                                          |
| 24  | GET /v1/varieties/{id}/delete-impact          |                | route    | B3        | Q-BW8b-2 (BR-25)                                                                                                                                                                   |
| 25  | GET /v1/varieties/{id}/usage                  |                | route    | B3        | Q-BW8b-2 (AN-221; BR-30 extension)                                                                                                                                                 |
| 26  | GET /v1/worker-categories                     | farmId         | required | B4        | test-only: `registryWorkersRs2a.test.tsx:330` asks `?farmId=all`                                                                                                                   |
| 27  | GET /v1/worker-categories                     | includeDeleted | query    | B4        | test-only (`registryWorkersRs2a.test.tsx:237`), as #16                                                                                                                             |
| 28  | GET /v1/worker-categories/{id}/delete-impact  |                | route    | B4        | Q-BW8b-2 (BR-25, AN-256)                                                                                                                                                           |
| 29  | PATCH /v1/materials/catalog/{id}              | category       | body     | B5        | `isPreparation` + `seedlingProductId` (B5-4)                                                                                                                                       |
| 30  | PATCH /v1/materials/catalog/{id}              | confirmClear   | body     | B5        | app-only confirm, the PATCH sends the cleared fields as null (Q257 a, B5-10)                                                                                                       |
| 31  | PATCH /v1/materials/catalog/{id}              | cropId         | body     | B5        | `seedlingProductId` (B5-7)                                                                                                                                                         |
| 32  | PATCH /v1/materials/catalog/{id}              | doseNorm       | body     | B5        | `doseNormMilli` (integer thousandths, B5-4)                                                                                                                                        |
| 33  | PATCH /v1/materials/catalog/{id}              | minStock       | body     | B5        | `minQuantityMilli` (B5-4)                                                                                                                                                          |
| 34  | PATCH /v1/materials/catalog/{id}              | newUnit        | body     | B5        | the unit is its own `POST /v1/units` (Q-BW8b-3, B5-11)                                                                                                                             |
| 35  | PATCH /v1/materials/catalog/{id}              | phi            | body     | B5        | `phiDays` (B5-4)                                                                                                                                                                   |
| 36  | PATCH /v1/materials/catalog/{id}              | reEntryHand    | body     | B5        | `reiHandDays`                                                                                                                                                                      |
| 37  | PATCH /v1/materials/catalog/{id}              | reEntryMachine | body     | B5        | `reiMachineDays`                                                                                                                                                                   |
| 38  | PATCH /v1/materials/catalog/{id}              | unit           | body     | B5        | `unitId` (B5-12)                                                                                                                                                                   |
| 39  | PATCH /v1/materials/catalog/{id}              | wash           | body     | B5        | `washHours`                                                                                                                                                                        |
| 40  | PATCH /v1/product-categories/{id}             |                | route    | B2        | Q-BW8b-2 (BR-33, Q222 b)                                                                                                                                                           |
| 41  | PATCH /v1/products/{id}                       | newCategory    | body     | B2        | a typed category is its own `POST /v1/product-categories` first (B2-15)                                                                                                            |
| 42  | PATCH /v1/products/{id}                       | unit           | body     | B2        | `unitId` (B2-18)                                                                                                                                                                   |
| 43  | PATCH /v1/task-types/{id}                     | group          | body     | B4        | `workGroup`                                                                                                                                                                        |
| 44  | PATCH /v1/task-types/{id}                     | newUnit        | body     | B4        | own `POST /v1/units` (Q-BW8b-3, B4-6)                                                                                                                                              |
| 45  | PATCH /v1/task-types/{id}                     | norm           | body     | B4        | not sent (BR-29; B4-7)                                                                                                                                                             |
| 46  | PATCH /v1/task-types/{id}                     | unit           | body     | B4        | `unitId` (B4-9)                                                                                                                                                                    |
| 47  | PATCH /v1/units/{id}                          | short          | body     | B1        | `shortName` (B1-5)                                                                                                                                                                 |
| 48  | PATCH /v1/varieties/{id}                      | keep           | body     | B3        | `storageMonthsMin` / `storageMonthsMax` (B3-9)                                                                                                                                     |
| 49  | PATCH /v1/varieties/{id}                      | ripen          | body     | B3        | `ripening` (B3-9)                                                                                                                                                                  |
| 50  | PATCH /v1/worker-categories/{id}              | schedule       | body     | B4        | `paySchedule` (B4-15 .. B4-19)                                                                                                                                                     |
| 51  | POST /v1/fin-categories                       | kind           | body     | B3        | `type` (form and quick add, B3-16)                                                                                                                                                 |
| 52  | POST /v1/materials/catalog                    | category       | body     | B5        | as #29                                                                                                                                                                             |
| 53  | POST /v1/materials/catalog                    | confirmClear   | body     | B5        | never sent on a create (`MaterialFields.confirmClear` goes)                                                                                                                        |
| 54  | POST /v1/materials/catalog                    | cropId         | body     | B5        | as #31                                                                                                                                                                             |
| 55  | POST /v1/materials/catalog                    | doseNorm       | body     | B5        | as #32                                                                                                                                                                             |
| 56  | POST /v1/materials/catalog                    | minStock       | body     | B5        | as #33                                                                                                                                                                             |
| 57  | POST /v1/materials/catalog                    | newUnit        | body     | B5        | as #34                                                                                                                                                                             |
| 58  | POST /v1/materials/catalog                    | phi            | body     | B5        | as #35                                                                                                                                                                             |
| 59  | POST /v1/materials/catalog                    | reEntryHand    | body     | B5        | as #36                                                                                                                                                                             |
| 60  | POST /v1/materials/catalog                    | reEntryMachine | body     | B5        | as #37                                                                                                                                                                             |
| 61  | POST /v1/materials/catalog                    | similarReason  | body     | B5        | not sent (Q252 a, B5-8)                                                                                                                                                            |
| 62  | POST /v1/materials/catalog                    | unit           | body     | B5        | `unitId` (required)                                                                                                                                                                |
| 63  | POST /v1/materials/catalog                    | wash           | body     | B5        | as #39                                                                                                                                                                             |
| 64  | POST /v1/materials/catalog/preview            |                | route    | B5        | Q-BW8b-2 (BR-08, AN-233; Q252 a)                                                                                                                                                   |
| 65  | POST /v1/products                             | newCategory    | body     | B2        | as #41 (B2-15)                                                                                                                                                                     |
| 66  | POST /v1/products                             | unit           | body     | B2        | `unitId` (B2-14)                                                                                                                                                                   |
| 67  | POST /v1/task-types                           | group          | body     | B4        | `workGroup` (B4-3)                                                                                                                                                                 |
| 68  | POST /v1/task-types                           | newUnit        | body     | B4        | as #44                                                                                                                                                                             |
| 69  | POST /v1/task-types                           | norm           | body     | B4        | not sent (B4-7)                                                                                                                                                                    |
| 70  | POST /v1/task-types                           | unit           | body     | B4        | `unitId` (B4-3)                                                                                                                                                                    |
| 71  | POST /v1/units                                | short          | body     | B1        | `shortName` (B1-1)                                                                                                                                                                 |
| 72  | POST /v1/varieties                            | keep           | body     | B3        | `storageMonthsMin` / `Max` (B3-3)                                                                                                                                                  |
| 73  | POST /v1/varieties                            | reuseExisting  | body     | B3        | the drawer matches its own list first (Q275 a, B3-11); never sent                                                                                                                  |
| 74  | POST /v1/varieties                            | ripen          | body     | B3        | `ripening` (B3-3)                                                                                                                                                                  |
| 75  | POST /v1/worker-categories                    | schedule       | body     | B4        | `paySchedule` + `payType: 'DAILY'` (B4-15)                                                                                                                                         |
| 76  | PUT /v1/varieties/{id}/color                  |                | route    | B3        | Q-BW8b-2 (BR-34, AN-222, Q228 a)                                                                                                                                                   |

Count: B1 4, B2 14, B3 15, B4 17, B5 26 = 76 (query 4, required 10, body 45, route 17).

Route entries (17) under Q-BW8b-2 a: the app keeps calling them, the mock keeps serving them, and they move from
`slice: 'BW8b'` to a new tag `'pending'` whose note names the BR (decision D-2: `DriftSlice` in `contractDrift.ts:15-16`
gains `'pending'`), so the BW8b work list ends at 0 while the backend gaps stay visible. Under b) the app stops calling
them and the entries are deleted.

Differences the guard does **not** see (no drift entry, still BW8b work): a missing required body key (every
catalogue create lacks `clientUuid`; every per-farm PATCH lacks `farmId`; the product-category create lacks `farmId`),
response shapes, and the 204 vs 200 DELETE answer. They are closed by typing the bodies with `ApiBody<…>`
(`src/shared/api/contract.ts:18-22`: a missing required key fails `npm run typecheck`) and by one parse test per
catalogue with an openapi-shaped row (rows B1-10, B2-8, B2-20, …).

## 7. Backend gaps: decision per row

| need (UI today)                                                      | backend at `82533ed`                            | decision                                                                                                                                                                                                                        |
| -------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| delete impact for every catalogue (B3 warning / block)               | no route                                        | (a) BR-25; interim Q-BW8b-2                                                                                                                                                                                                     |
| detail usage counts (units, products, varieties, fin categories)     | no route                                        | (a) BR-30 «counts» covers it only by wording; proposed BR-30 extension naming AN-205, AN-215, AN-221, AN-243; interim Q-BW8b-2                                                                                                  |
| products `varietyNames`, worker / task-type counts, worker `balance` | no field                                        | (a) BR-30, BR-25; interim Q-BW8b-2                                                                                                                                                                                              |
| task-type hand norm, median, completed count                         | no field                                        | (a) BR-29 (AN-225 .. AN-227); interim Q-BW8b-2                                                                                                                                                                                  |
| FERTIGATION locked                                                   | not locked                                      | (c) Q-BW8b-1: OPEN Q239 c says no backend change; BR-31 asks the lock                                                                                                                                                           |
| product category rename                                              | no PATCH                                        | (a) BR-33                                                                                                                                                                                                                       |
| product category delete (+ impact)                                   | no DELETE                                       | (b) not in any BR: proposed BR-33 extension (Q222 b; AN-216 already describes it)                                                                                                                                               |
| product categories organisation-wide (AN-216 text)                   | per farm                                        | (c) OPEN Q223 b follows the backend; no request (Q-BW8b-1)                                                                                                                                                                      |
| variety «(məhsul)» suffix + `renamedFrom`                            | no                                              | (c) OPEN Q232 b drops it; BR-34 still asks it (Q-BW8b-1)                                                                                                                                                                        |
| variety free-text ripen / keep                                       | enum + two ints                                 | (c) resolved Q234 b follows the backend; BR-34 still asks free text (Q-BW8b-1)                                                                                                                                                  |
| variety colour                                                       | no route / field                                | (a) BR-34 (AN-222, Q228 a); interim Q-BW8b-2                                                                                                                                                                                    |
| `reuseExisting` (drawer picks an existing sort)                      | not declared                                    | (c) resolved Q275 a: the app matches its list; no request                                                                                                                                                                       |
| `details.existing` on 3.10.5-unique                                  | no details                                      | (a) BR-26; interim: field error with the typed name (B1-16)                                                                                                                                                                     |
| «+ Yeni vahid» inside a task-type / material create                  | `unitId` only; units need an all-farm caller    | (b) proposed AN-284 (Q247 a); interim Q-BW8b-3                                                                                                                                                                                  |
| material tara-like warning (preview)                                 | no route                                        | (a) BR-08 (AN-233); the forced reason goes (Q252 a)                                                                                                                                                                             |
| material numbers as typed text (AN-232)                              | integers / thousandths                          | (c) resolved Q253 a: the form takes whole numbers; AN-232 is to be closed                                                                                                                                                       |
| material `category` (AN-79), `level`                                 | `isPreparation` / `seedlingProductId`; no level | the app derives the category 1:1 and labels the seven system levels from the map; BR-56's `category` and `level` items can be withdrawn [Ehtimal] (not verified: whether a user material ever has a «Səviyyə» in the prototype) |
| material stock in the row                                            | no field                                        | (a) BR-56 (AN-235); interim Q-BW8b-2                                                                                                                                                                                            |
| worker category open-balance delete block                            | no check                                        | (a) BR-25 («apply B3 or state the balance is not per category»); the mock keeps the block                                                                                                                                       |
| one name space for staff and categories                              | per table                                       | (a) BR-32; the mock keeps it (BW8c owns the staff side)                                                                                                                                                                         |
| system rows in uniqueness / `similarTo` by their az labels           | English names only                              | (b) proposed AN-285 / Q-BW8b-6                                                                                                                                                                                                  |
| units «dəst»                                                         | not seeded                                      | (c) Q-BW8b-4                                                                                                                                                                                                                    |
| loss reason name ≥ 2 (P:16430)                                       | ≥ 3                                             | (c) Q-BW8b-5                                                                                                                                                                                                                    |
| catalogue «Bütün bağlar» (merge, AN-5)                               | `farmId=all` refused (uuid)                     | (a) BR-05; the mock keeps merging (BW8a C-14)                                                                                                                                                                                   |
| base-first order (AN-202)                                            | ordered by name                                 | none needed: the app orders system rows by the map's order, then user rows by `createdAt` (sorting, not computing; Q202 a)                                                                                                      |

## 8. Mock changes (`src/mocks/`)

- Shared: a retry store by `clientUuid` per catalogue (the `db.createdByClient` pattern,
  `src/mocks/handlers/fieldWork.ts:99`, `:1176`, `:1294`); DELETE answers `ok(row)` (200) instead of `noContent()`; every list answers `page(…)`
  (`src/mocks/respond.ts:10-12`) so `apiAllPages` works and `limit` > 100 is refused by the guard; system keys and
  English names in the seeds (section 5); a 3.10.5-unique answer without `details` where BR-26 is still open (or keep
  `details.existing` as BR-pending: decision with Q-BW8b-2, default keep, the UI must work without it).
- `handlers/units.ts`: bodies `{clientUuid, name, shortName}` / `{updatedAt, name?, shortName?, active?}`
  (`:20-24`); `kind` leaves the row (`src/mocks/units.ts:4-22`); system unit: name / shortName → 422 rule
  `3.10.5-system`, `active` allowed (`:83-84` refuses all today); DELETE system → 422 rule `R-33` (`:110`); writes by a
  caller who does not cover every farm → 403 `FORBIDDEN_SCOPE`; `GET /units` paged.
- `handlers/lossReasons.ts`: PATCH requires `farmId` (`:19-23`); name min 3; keep `farmId` in the row (`:25`); DELETE
  reads `farmId`.
- `handlers/products.ts`: product body `{clientUuid, farmId, name, categoryId, unitId?, lifespanYears?}` (`:29-38`),
  no `newCategory`; the row view `:60-70` answers `categoryId`, `unitId`, `lifespanYears`, `createdAt`, no
  `category {}` / `unit` / `varietyNames` (or keeps `varietyNames` as BR-pending extra: Q-BW8b-2); categories per farm
  (seed per farm: `pc-f1-fruit` …), `GET` needs `farmId`, POST `{clientUuid, farmId, name}` returns the existing row
  for a known name instead of 409 `DUPLICATE` (`:53-54`, Q345 b); PATCH / DELETE / impact of categories stay
  BR-pending under Q-BW8b-2 a.
- `handlers/varieties.ts`: bodies with `ripening`, `storageMonthsMin/Max`, `clientUuid` (`:43-58`); 422
  `3.10.5-storage`; no suffix, no `renamedFrom`, no `reuseExisting` (`:206-228`); row `productId` instead of
  `product {}`, no `fullName` / `overridden` / `color` (colour route BR-pending).
- `handlers/taskTypes.ts`: bodies `{clientUuid, farmId, name, unitId, needsMaterial, workGroup}` (`:31-51`), no `norm`
  / `newUnit` / `unit` / `group`; row `unitId`, `workGroup`, `locked`, `pieceRateE4`, `pieceUnit`; 422
  `3.10.5-work-group` for CHEMICAL without material; `LOCKED_TASK_KEYS` (`src/mocks/fieldWork.ts:52`) per Q-BW8b-1.
- `handlers/finCategories.ts`: body `type` (`:22-23`); PATCH requires `farmId`; row `type`, `locked`,
  `machineCostClass`; SYSTEM kind rows answer EXPENSE; CHANNEL rows only with `?type=CHANNEL`.
- `handlers/workerCategories.ts`: body `payType`, `paySchedule {everyDays, startOn} | {weekdays}` (`:46-65`); 403
  `3.10.5-pay-schedule` for a non-Owner schedule change; 422 window on `paySchedule.startOn`; row `payType`,
  `paySchedule`, no `farmName` / `systemKey` / counts (`entryCount`, `balance` BR-pending extras); `rate` keys left
  out for a role without money; type and seeds `src/mocks/fieldWork.ts:116-118`, `:139-140` (`startDate` → `startOn`,
  no `mode`).
- `handlers/materialsCatalog.ts`: bodies per the openapi DTOs (`:25-56`); 422 `3.7.5-preparation`, `3.7.5-seedling`,
  `3.7.5-unit`; row per `MaterialResponseDTO` (no `category`, `crop`, `level`, `stock`, `dose {}`); no `similarReason`
  / `confirmClear` / 409 `material-category-clears`; preview BR-pending.
- `src/mocks/db.ts:348-352`: the `includeDeleted` branch stays (employees, BW8c); for the four BW8b lists the guard
  answers first.

## 9. Proposed API needs (not filed; next free number at writing: AN-283)

- **AN-283** - A record that carries a catalogue name snapshot without the row id also carries the row's `systemKey`
  (the pattern of `DamageJournalRowResponseDTO.lossReasonSystemKey`), so a system row reads in the user's language.
  Known today in openapi: `FinEventResponseDTO.productName`, `LeaseRegisterRowResponseDTO.productName`,
  `LeaseContractParcelDTO.productName`, `CreateSaleRequestDTO.productName`. Readers: BW8e (tenure), BW8j (finance).
  Source: Q449 a, BR-22, BR-24.
- **AN-284** - «+ Yeni vahid» in the same write: `POST /v1/task-types` and `POST /v1/materials/catalog` accept
  `newUnit {name, shortName}` instead of `unitId`, create the unit and the row in one transaction (nothing written on a
  refusal), allowed to every writer of that catalogue (today a unit write needs a caller who covers every farm,
  openapi `/v1/units`). Source: OPEN Q247 a; prototype keeps the unit on a refused row (live L-15, `rc6-proto-1280-add.txt`, per Q247).
- **AN-285** - (only if Q-BW8b-6 a) The unique key and `?similarTo=` of every catalogue also match a system row's az
  and en labels (the frontend's map, sent to the backend as a static table keyed by `systemKey`), so «Quruma» or «kq»
  typed by a user meets the system row. Source: Q449 a + Q451 b.
- BR-33 extension (AN-216 already has it): product category `DELETE /v1/product-categories/{id}` (B3: used → warning
  - soft delete) and its delete impact (OPEN Q222 b).
- BR-30 extension: name the detail reads AN-205 (unit stock lines), AN-215 (product kvartals), AN-221 (variety
  plantings / kvartals), AN-243 (fin category records and amount), AN-227 (task-type counts).
- To close after the build: AN-232 (material numbers as text; Q253 a), AN-79 (material category; derived), AN-219
  suffix (if Q-BW8b-1 a), AN-208 (units from typed text).

## 10. UI readers that change (grep 2026-11-20, `src/features/`)

- Units `short` / `kind`: `registry/catalogTabs.ts:358` (kind label), `components/UnitDetail.tsx`,
  `components/UnitFormDialog.tsx`, the unit pickers of `TaskTypeFormDialog.tsx:69-70` and `MaterialFormDialog.tsx`
  (name lists become `unitId` options).
- Product `category` / `unit` / `varietyNames`: `components/ProductCategoryChips.tsx` (`:45`, `:50`, `:65`),
  `ProductDetail.tsx`, `ProductFormDialog.tsx` (`:36`, `:43`, `:86-88`, `:145-181`), `catalogTabs.ts`.
- Variety `ripen` / `keep` / `overridden` / `product` / `fullName` / `color` / `renamedFrom`: `VarietyDetail.tsx`
  (`:23-38`), `VarietyFormDialog.tsx`, `VarietyColorCell.tsx`, `catalogTabs.ts`, `api/useSimilarNames.ts:10-11`
  (`fullName`), plantings `PlantingDrawer.tsx:316` + `api/usePlantingMutations.ts:54-67` (create, `existing`).
- Task type `unit` / `group` / `statusLocked` / norm / counts / `createdUnit`: `TaskMaterialCell.tsx`,
  `TaskTypeDetail.tsx`, `TaskTypeFormDialog.tsx`, `TaskNormCell.tsx`, `catalogTabs.ts`; field work
  `PlanDrawer.tsx` (7 hits of `.unit` / `.group` / `.pieceRate`), `CompleteDialog.tsx` (2), `JournalCard.tsx` (1),
  `hooks/useFieldWorkLookups.ts` (1), `water.ts` (1).
- Fin category `kind` / `statusLocked`: `FinCategoryChips.tsx`, `FinCategoryDetail.tsx`, `FinCategoryFormDialog.tsx`,
  `hooks/useQuickFinCategory.ts:21-60`, `catalogTabs.ts`.
- Worker category `kind` / `schedule` / `farmName` / counts: `WorkerCategoryFormDialog.tsx:69-104`, `WorkerDetail.tsx`,
  `workerText.ts:11`, `catalogTabs.ts`; field work `PlanDrawer.tsx:190-856` (`worker.kind`, 6 hits),
  `useFieldWorkLookups.ts:69`, `field-work/schemas.ts:648`.
- Materials `unit` / `category` / `crop` / `dose` / `minStock` / `stock` / `level` / `reEntry*` / `createdUnit`:
  `MaterialFormDialog.tsx`, `MaterialDetail.tsx`, `materialPrep.ts`, `CatalogDeleteDialog.tsx` (stock block),
  `catalogTabs.ts`; materials feature readers of `catalogMaterialSchema` (`materials/schemas.ts:42-48`).
- Delete impact (all): `CatalogDeleteDialog.tsx:35-41`, `:71-100` (an impact error blocks the delete today:
  `isBlocked={!impact.data || blocked}`).
- Similar names: `api/useSimilarNames.ts:7-12` (row schema gains `systemKey` for the label).

## 11. Tests that flip (grep 2026-11-20, `src/test/`)

Counted hits are grep lines, not each a failing test.

- B1: `apiContractBw8a.test.ts` (C-10 takes the first entry of each kind: after BW8b it is a BW8c entry; the
  `query` kind still exists there, 3 entries), `registryCatalogRc1.test.tsx`, `registryCatalogRc1Dialogs.test.tsx`
  (20 `short`), `registryNamesBw1.test.tsx:66` (`GET /units`, 7 `short`), `registryCatalogRcvUnique.test.tsx:146`
  (`DELETE /units`, 204), `registryCatalogDeleteRights.test.tsx` (impact rights); every test that asserts a create
  body with `toEqual` (gains `clientUuid`).
- B2: `registryCatalogRc2*.test.tsx`, `registryCatalogRc3*.test.tsx` (30 `category`, 15 `unit` in Rc3Dialogs),
  `registryCatalogRcvDelete.test.tsx` (`:38-45` categories, `:73-80` products, 204 → 200),
  `registryCatalogRcvUnique.test.tsx`, `plantingsLandNamesBw2b.test.tsx:218-222` (still 422), plantings loss tests that
  pick a reason (`plantingLossVoid.test.tsx`, `landRowLosses.test.tsx`: the picker shows the label, stored text per D-1).
- B3: `registryCatalogRc4*.test.tsx` (30 `ripen` / `keep` hits in Rc4Dialogs), `plantingDrawerSave.test.tsx`
  (`renamedFrom`, `existing`), `registryCatalogRc7*.test.tsx` (Rc7 `:83` T-12, `:225-250` usage / delete; 15 `kind`),
  `RcvDelete:53-59`, `:108-112`.
- B4: `registryCatalogRc5*.test.tsx` (14 `group` in Rc5Dialogs), `fieldWork.test.tsx` (task and crew pickers),
  `registryWorkersRs2a.test.tsx` (`:159-342`), `registryWorkersRs2b.test.tsx` (26 `schedule`, 15 `kind`),
  `RcvDelete:93-99`.
- B5: `registryCatalogRc6*.test.tsx` (32 `category`, 28 `unit`, 5 × 204 in Rc6Dialogs), `RcvDelete:131-171`,
  `materials.test.tsx`, `materialsImportIm3.test.tsx`, `materialsStockFigures.test.tsx`, `materialsStockLf5.test.tsx`,
  `materialsTaraTypeForm.test.tsx`, `fieldWorkNormDose.test.tsx` (they read the seeded material names; not opened line
  by line).
- e2e: `e2e/registry.spec.ts`, `e2e/materials.spec.ts`, `e2e/fieldWork.spec.ts`, `e2e/plantings.spec.ts` read these
  screens (not opened line by line).

## 12. Behaviour table

Tests: one file per sub-slice, `src/test/registryContractBw8b<n>.test.tsx`, test name = row id. Every request row is
asserted on the wire (method, path, query keys, body keys = the openapi set) and with the mock guard on (no drift
entry left for it). «mock» rows are asserted with `send(...)` against the handler.

### BW8b1 - shared layer + units (19 rows; drift #21, #22, #47, #71)

**Built 2026-11-20 (BW8b1):** all 19 rows, tests `src/test/registryCatalogBW8b1.test.tsx` (test name = row id; 18 red
first, 19 green), live run `scripts/parity/s3-bw/bw8b1-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8b1-app-*.txt`).
Owner questions on their «Tövsiyəm»: Q494 a (= Q-BW8b-2), Q496 b (= Q-BW8b-4); Q346 b (long names in the tab, shorts in
pickers). Drift removed: #47, #71, and #1, #2, #3, #5, #6, #7, #8 (the shared `remove` sends `?farmId` for every
per-farm catalogue, so B2 .. B5 no longer own them); #21, #22 re-tagged `pending` (BR-25 / BR-30). Shared layer:
`catalogApi` reads every page (`limit` 100), a create carries the open form's `clientUuid` (`useClientUuid`, new
after a save; the tasks / varieties / materials creates too), a PATCH carries the selected orchard's `farmId` (units
none), a DELETE `?farmId`; an impact 404 asks the plain confirm; a delete drops the gone row's impact / usage reads instead of refreshing them (no 404). Mock lists of loss reasons, product categories and fin
categories answer paged (`respond.ts` `paged`). Labels: `src/features/registry/systemLabels.ts`
(`registry.system.units.<KEY>`). Interim until BW8b4 / BW8b5: the task and material unit pickers show a system unit's
short and still send the text; the other mocks keep their stored az unit texts (`src/mocks/units.ts` `unitTexts`).
**Deviation closed by AU-fix (2026-11-20):** BW8b1 sent the shown short as the text («əd», «L»; in English «pcs»), so a
write followed the UI language. The picker value is now the stored, language-independent text
(`systemLabels.ts` `unitTextOption` / `storedUnitText`: PIECE «ədəd», METRE «metr», KILOGRAM «kq», LITRE «litr», ROW
«cərgə», HECTARE «ha», TON «t», MANAT «₼», the pre-BW8b1 values); the short is only its text. An edited material whose
stored text is a system short («L», seed «Topaz 100 EC») keeps it as the value of that unit's row (one «L» row).
Tests `src/test/auFixReaders.test.tsx` U-1 .. U-6 (az and en create the same stored text); the three tests BW8b1
flipped to the short as stored value assert the stored text again (`registryCatalogRc5Dialogs` B-44,
`registryCatalogRc6Dialogs` I-8, I-17). Live `scripts/parity/s3-au/out/au-fix-app-*.txt` «U». BW8b4 / BW8b5 replace
`unitTextOption` with `unitId` (B4-3, B5-4). The task / material list «Vahid» cell still shows the stored text in both
languages until B4-1 / B5-1.
Not built (no B1 row): Q498 (= Q-BW8b-6), so a user unit «kq» next to the system «Kilogram» is accepted (the mock, as
the backend, compares the stored English name).

| #     | input / action                                                                                                   | expected result                                                                                                                                   | source                                                                                                                                     | test  |
| ----- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| B1-1  | Owner, «Vahidlər» → «Yeni vahid» «Qutu» / «qt», save                                                             | one `POST /v1/units`, body keys exactly `clientUuid, name, shortName` (uuid v4, «Qutu», «qt»); 201; the list shows «Qutu · qt»                    | openapi `CreateUnitRequestDTO`; drift #71                                                                                                  | B1-1  |
| B1-2  | B1-1, the first POST fails after the mock wrote it (network error), save again in the same open form             | the second POST has the same `clientUuid`; the mock answers the row it created; one «Qutu» in the list                                            | openapi POST `/v1/units` («Sending the same clientUuid again returns the unit it created»); `src/mocks/handlers/fieldWork.ts:1176` pattern | B1-2  |
| B1-3  | close the form, open «Yeni vahid» again, save «Qutu2»                                                            | a new `clientUuid` (one per open form, `useState(() => crypto.randomUUID())`)                                                                     | `bw8-codegen.md` «Not in BW8a»                                                                                                             | B1-3  |
| B1-4  | one create per catalogue through the shared frame                                                                | each body carries `clientUuid`; the writes are typed `ApiBody<path, 'post'>`, so a missing required key fails `npm run typecheck`                 | `src/shared/api/contract.ts:18-22`; ADR 0003                                                                                               | B1-4  |
| B1-5  | rename «Qutu» → «Qutu böyük», short «qtb»                                                                        | `PATCH /v1/units/{id}` body keys `updatedAt, name, shortName` (no `farmId`); 200                                                                  | openapi `UpdateUnitRequestDTO`; drift #47                                                                                                  | B1-5  |
| B1-6  | switch a per-farm row (loss reason of f1) off through the shared switch                                          | `PATCH` body `{farmId: 'f1', updatedAt, active: false}`                                                                                           | openapi `Update*RequestDTO.farmId*`; `CatalogActiveSwitch.tsx:29`                                                                          | B1-6  |
| B1-7  | Owner deletes the user unit «test»                                                                               | `DELETE /v1/units/{id}` with no query; mock 200 `{data: <row>}`; toast «… silindi»; the row leaves the list                                       | openapi DELETE `/v1/units/{id}` (200 `UnitResponseDTO`)                                                                                    | B1-7  |
| B1-8  | delete a per-farm row (generic `remove`)                                                                         | `DELETE /v1/{catalogue}/{id}?farmId=<row.farmId>`; the same call without `farmId` → guard 422 on `farmId`                                         | openapi `farmId*` query; BW8a C-15                                                                                                         | B1-8  |
| B1-9  | units list with 101 rows (test seed adds 86 user units)                                                          | `GET /v1/units?page=1&limit=100`, then `page=2`; 101 rows shown; never a request without `limit`                                                  | `pagination.constant.ts` (cmp-registry #32); `src/shared/api/allPages.ts:10-24`                                                            | B1-9  |
| B1-10 | `GET /v1/units` answers rows exactly as openapi (`id, createdAt, updatedAt, systemKey, name, shortName, active`) | parses, no `CONTRACT` error; the tab renders                                                                                                      | openapi `UnitResponseDTO`                                                                                                                  | B1-10 |
| B1-11 | system row `{systemKey: 'KILOGRAM', name: 'Kilogram', shortName: 'kg'}`, az then en                              | az: name per Q346 («Kiloqram» with b, «kq» with a), short «kq»; en: «Kilogram», «kg»; pickers show the short label                                | Q449 a; Q346; P:7114-7116                                                                                                                  | B1-11 |
| B1-12 | system row with a key the map lacks (`systemKey: 'FOO', name: 'Foo'`)                                            | shows «Foo»; no missing-key text, no crash                                                                                                        | BR-24 (keys asked stable)                                                                                                                  | B1-12 |
| B1-13 | «Tip» column                                                                                                     | KILOGRAM, TON → «Çəki»; PIECE → «Say»; HECTARE → «Sahə»; MANAT → «Pul»; METRE, ROW, LITRE → «—»; user unit → «İstifadəçi əlavəsi» (today's texts) | vault 3.10:30; P:7114-7116; `catalogTabs.ts:358`                                                                                           | B1-13 |
| B1-14 | list order, no header sort                                                                                       | system rows in the map's order, then user rows by `createdAt` ascending; a header click sorts as today                                            | AN-202 order (P:9779-9780); openapi «Ordered by name»                                                                                      | B1-14 |
| B1-15 | type «Kilo gram» in «Yeni vahid»                                                                                 | `GET /v1/units?similarTo=Kilo%20gram` (no `farmId`); hint «Oxşar ad var: «Kiloqram»» (label of the similar system row)                            | `useSimilarNames.ts:20-39`; Q451 b                                                                                                         | B1-15 |
| B1-16 | rename a user unit to «TEST» while «test» exists                                                                 | 422 rule `3.10.5-unique`, no `details` → field error under «Ad» with the typed name; modal stays                                                  | `BE:…/unit.service.ts:254-258`; BR-26                                                                                                      | B1-16 |
| B1-17 | system unit row (Owner); mock `PATCH {name}` and `PATCH {active: false}` on it                                   | UI: no switch, no pencil (Q206 b); mock: name → 422 rule `3.10.5-system`; active → 200                                                            | openapi PATCH `/v1/units/{id}`; OPEN Q206 b                                                                                                | B1-17 |
| B1-18 | a writer who does not cover every farm of the organisation saves a unit (seed one if none, DoD 5)                | 403 `FORBIDDEN_SCOPE` → error toast; nothing written                                                                                              | openapi `/v1/units` writes («a caller who covers every farm (D20)»)                                                                        | B1-18 |
| B1-19 | unit detail «Anbar sətirlərində» and the delete dialog, the mock answers 404 on usage / impact                   | Q-BW8b-2 a: detail «—»; delete confirm enabled with no warning; the backend's own refusals still show                                             | drift #21, #22; BR-25                                                                                                                      | B1-19 |

### BW8b2 - loss reasons, product categories, products (20 rows; drift #2, #4, #5, #12, #14 .. #18, #40 .. #42, #65, #66)

**Built 2026-11-20 (BW8b2):** all 20 rows, tests `src/test/registryCatalogBW8b2.test.tsx` (test name = row id, plus three
«Q498 a» tests; 23 of 25 red first, B2-2 and B2-4 already held with the BW8b1 layer), live run
`scripts/parity/s3-bw/bw8b2-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8b2-app-*.txt`). Owner questions on their
«Tövsiyəm»: Q493 a (categories per orchard, OPEN Q223 b; rename / delete stay BR-33 `pending`), Q494 a, Q497 a (name
≥ 3: the field says «Ən azı 3 simvol yazın», the existing `validation.reasonTooShort`, no new key), Q498 a (a typed
name equal to a system row's label in the UI language is refused by the app: loss reason and product field error,
a category picks that chip; until AN-285). Drift removed: #14, #16, #41, #42, #65, #66; re-tagged `pending`: #4, #12,
#15, #17, #18, #40 (#2, #5 went in BW8b1). Labels: `systemLabels.ts` `lossReasonName`, `productCategoryName`,
`productName` (`registry.system.losses|prodcat|products.<KEY>`), list order system rows in the map's order then user
rows by `createdAt`; one tab-level `name` (switch texts and toasts, delete dialog, detail title, pencil label). The
product list joins its orchard's categories, the units and the active sorts (`productsSource.api.list`, a lookup);
the chips key a system category by `systemKey`, a user one by its name (one chip per category under «Bütün bağlar»).
Readers: the land product list labels system products (`useProductsQuery` select, `SortFinder`, `PlantingsView`), the
tree-loss picker shows the label and keeps the stored az text as the value (`lossReasonOption`, the AU-fix rule; until
BW8f sends `lossReasonId`). Mock: English names and backend keys for the three seeds; product records keep the az
`name` the other mocks join by (D-1) and the products endpoint answers `productApiName`; `details.existing` stays on
3.10.5-unique as a BR-26 extra (the forms work without it).
Deviations: the product «Sortlar» join reads `variety.product.id` of today's variety row (BW8b3 moves it to
`productId`); the mock products list keeps its old order (the land pickers read it unsorted, D-1); a typed az label in
the English UI (or the reverse) is not caught by the Q498 check (only the UI language's labels are loaded).

| #     | input / action                                                   | expected result                                                                                                                                                 | source                                                      | test  |
| ----- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----- |
| B2-1  | Quba Bağı, «İtki səbəbləri»                                      | `GET /v1/loss-reasons?farmId=f1&page=1&limit=100`; the five system rows by label (Quruma … Şaxta / dolu) in that order, then user rows                          | openapi; P:7111-7112                                        | B2-1  |
| B2-2  | «Bütün bağlar»                                                   | `farmId=all`; merged rows as today                                                                                                                              | Q446 a; BR-05; BW8a C-14                                    | B2-2  |
| B2-3  | add «Qu»                                                         | Q-BW8b-5 a: field error «Ən azı 3 simvol yazın» (new key, az + en); no request                                                                                  | `CreateLossReasonRequestDTO.name` minLength 3               | B2-3  |
| B2-4  | add «Dolu»                                                       | `POST /v1/loss-reasons` keys `clientUuid, farmId, name`; 201; the tree-loss dialog of f1 offers it                                                              | openapi                                                     | B2-4  |
| B2-5  | switch «Quruma» off in f1                                        | `PATCH {farmId: 'f1', updatedAt, active: false}`; `LossDialog` of f1 no longer offers it; f2 still does                                                         | openapi; `lossReasonsApi.ts:16-21`                          | B2-5  |
| B2-6  | delete the user reason «Dolu»; mock `DELETE` of a system reason  | `DELETE /v1/loss-reasons/{id}?farmId=f1` → 200, gone; system → 422 rule `R-33`                                                                                  | openapi; drift #2                                           | B2-6  |
| B2-7  | Quba Bağı, «Məhsullar» chips                                     | `GET /v1/product-categories?farmId=f1&page=1&limit=100`; 10 system chips by label + f1's own; «Bütün bağlar» `farmId=all`                                       | openapi; OPEN Q223 b; BR-21                                 | B2-7  |
| B2-8  | a category row exactly as openapi (no `active`)                  | parses; chips render                                                                                                                                            | openapi `ProductCategoryResponseDTO`                        | B2-8  |
| B2-9  | «Yeni kateqoriya» «Ekzotik»                                      | `POST /v1/product-categories` keys `clientUuid, farmId, name` (`farmId` is new); 201; chip «Ekzotik · 0»                                                        | openapi; `types.ts:99`                                      | B2-9  |
| B2-10 | «Yeni kateqoriya» «SIRF test UCUN» while f1 has «Sirf test ucun» | the mock returns the existing row (no error); its id is already in the list → modal closes, that chip is selected, toast «Sirf test ucun artıq var — o seçildi» | openapi POST `/v1/product-categories`; OPEN resolved Q345 b | B2-10 |
| B2-11 | chip pencil / × on «Sirf test ucun»                              | Q-BW8b-2 a: as today on the mock (BR-pending routes, re-tagged); against a 404: rename → error toast, nothing changes; delete confirm without impact            | drift #4, #15, #40; BR-33                                   | B2-11 |
| B2-12 | «Məhsullar» rows of f1                                           | `GET /v1/products?farmId=f1&page=1&limit=100`; «Kateqoriya» = label / name of `categoryId` in f1's categories; «Vahid» = short label of `unitId`, «—» for null  | openapi `ProductResponseDTO`                                | B2-12 |
| B2-13 | «Sortlar» column                                                 | Q-BW8b-2 a: names of f1's active varieties with that `productId` (labels for system sorts), read from `GET /v1/varieties?farmId=f1`; nothing counted            | BR-30 (`varietyNames`)                                      | B2-13 |
| B2-14 | add «Heyva-2», category «Meyvə», unit «kq»                       | `POST /v1/products` keys `clientUuid, farmId, name, categoryId, unitId` (f1's FRUIT id, KILOGRAM id)                                                            | openapi; OPEN resolved Q224 b; drift #65, #66               | B2-14 |
| B2-15 | add «Liçi» with «+ Yeni kateqoriya» «Ekzotik»                    | `POST /v1/product-categories {clientUuid, farmId, name: 'Ekzotik'}` → id, then `POST /v1/products` with that `categoryId`; chip «Ekzotik · 1»                   | resolved Q218 a; cmp-registry #17                           | B2-15 |
| B2-16 | B2-15 where the product POST is refused (name taken)             | the category stays (a valid row; no one-step write exists); name field error; chip «Ekzotik · 0»                                                                | cmp-registry #17; same shape as Q-BW8b-3                    | B2-16 |
| B2-17 | product form «Vahid»                                             | a select of the active units (short labels) with a first «—» option (`unitId: null`); no free text                                                              | OPEN resolved Q224 b                                        | B2-17 |
| B2-18 | rename «Heyva-2», change unit to «t»                             | `PATCH /v1/products/{id}` keys `farmId, updatedAt, name, unitId`                                                                                                | openapi; drift #41, #42                                     | B2-18 |
| B2-19 | delete «Fındıq»; mock `DELETE` of the system product APPLE       | `DELETE /v1/products/{id}?farmId=f1` → 200; APPLE → 422 `R-33`                                                                                                  | openapi; drift #5                                           | B2-19 |
| B2-20 | kvartal wizard product picker gets openapi-shaped rows           | `landApi.products` parses (its schema is a DTO subset, `land/schemas.ts:350-361`); `systemKey: 'APPLE'` shows «Alma»                                            | Q449 a; D-1                                                 | B2-20 |

### BW8b3 - varieties and fin categories (18 rows; drift #1, #7, #9 .. #11, #23 .. #25, #48, #49, #51, #72 .. #74, #76)

**Built 2026-11-20 (BW8b3):** all 18 rows, tests `src/test/registryCatalogBW8b3.test.tsx` (test name = row id, plus
Q498 a, Q499 a, RCV-3 and the products' «Sortlar» join; 24 of 28 red first, B3-2, B3-10, B3-15 and the join already
held), live run `scripts/parity/s3-bw/bw8b3-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8b3-app-*.txt`). Owner
questions on their «Tövsiyəm»: Q493 a (no «(məhsul)» suffix, OPEN Q232 b; ripening as the season, storage as two whole
months, resolved Q234 b), Q494 a (the colour, usage and delete-impact routes stay called: their 404 is the error toast /
«—» / the plain confirm), Q498 a (a typed base label is refused by the app: the variety form under the same product by
the registry or the chip label, the planting drawer «Digər sort…» when the matching listed sort is switched off, the
finance category form), Q499 a (no override marker; «Mənbə» reads «baza qeydi»); new Q506 (az text of the backend's
TARA category, default «Tara»). Drift removed: #9, #23, #48, #49, #51, #72, #73, #74; re-tagged `pending`: #10, #11,
#24, #25, #76 (#1, #7 went in BW8b1). Labels: `systemLabels.ts` `varietyName` / `varietyChipName`
(`registry.system.varieties.<KEY>.name|chip`, owner Q225 a), `finCategoryName` (`registry.system.fincat.<KEY>`); base
rows first in the map's order, then user rows by `createdAt`. Varieties: the row is `VarietyResponseDTO` (+ the mock's
BR-34 `color`); the tab joins the orchard's products (`varietiesSource.api.list`; `api.rows` is the raw list the
products' «Sortlar» join reads by `productId`, chip labels at render); the form has a season select and two whole-month
fields (both or neither, low <= high, whole and >= 0: field errors, no request); a base sort's edit sends only `ripening`
and the two months; a detail-less 3.10.5-unique is the field error with the typed name. Planting readers:
`useVarietiesQuery` names a base sort by its chip label (`select`, it follows the UI language), the «Bütün bağlar» list
too; the drawer matches its own list by the chip or the registry label (no `reuseExisting`) and posts `{clientUuid,
farmId, productId, name}` (one retry key per typed sort). Finance categories: the row is `FinCategoryResponseDTO`
(`type`, `locked`, `machineCostClass`); a CHANNEL row never reaches the tab (owner Q263 a); the form and the drawer quick
add send `type`; a detail-less 3.10.5-unique names the typed text (`registry.catalog.categories.taken`). Mock: the
varieties answer the backend keys and English names (`varietyApiName`; the records keep the chip name the other mocks
join on, D-1) and each record holds its own season / storage; 3.10.5-storage, 3.10.5-system, 3.10.5-fk, R-33, the
`clientUuid` retry, DELETE 200 with the row. The finance categories answer English names (the records keep the az names
`/finance/categories` reads, D-1), a SYSTEM record as EXPENSE, `locked` by the backend's three keys (PURCHASED_GOODS is
not locked), a CHANNEL row only for `?type=CHANNEL`, the tara mock's per-type TARA rows left out (D-1); 3.10.5-channel,
3.10.5-system, R-33, the `clientUuid` retry, DELETE 200 with the row.
Deviations: the mock varieties list keeps its seed order (the planting pickers read it as sent; the backend orders by
name, the registry tab orders itself); the English names of the base sorts and finance categories are this mock's own
except GOLDEN_DELICIOUS «Golden Delicious» and LABOUR «Labour» (openapi examples; the backend seed file was not
re-opened); `machineCostClass` is null on every mock row; the Q498 check is not in the finance drawer quick add (its
picker reads `/finance/categories`, BW8j); the drift entries were removed after the code change, not before (verify
step 1): the wire tests assert the openapi key sets with the entries gone.

| #     | input / action                                                       | expected result                                                                                                                                                                                     | source                                                          | test  |
| ----- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----- |
| B3-1  | «Sortlar», Quba                                                      | `GET /v1/varieties?farmId=f1&page=1&limit=100`; «Məhsul» = label of `productId`; «Yetişmə» AUTUMN «Payız», LATE_SUMMER «Yay sonu», SUMMER «Yay», null «—»; «Saxlama» «6-8» from 6 / 8, «—» for null | openapi `VarietyResponseDTO`; BE seed `:81-92`                  | B3-1  |
| B3-2  | system sort GOLDEN_DELICIOUS                                         | registry «Golden Delicious»; pickers, chips and plantings «Golden»                                                                                                                                  | OPEN Q225 a; P:7096, P:7953                                     | B3-2  |
| B3-3  | «Yeni sort» «Aport», Alma, Payız, 3 .. 5                             | `POST /v1/varieties` keys `clientUuid, farmId, productId, name, ripening, storageMonthsMin, storageMonthsMax` (`AUTUMN`, 3, 5)                                                                      | openapi; resolved Q234 b; drift #72, #74                        | B3-3  |
| B3-4  | storage «3» and empty                                                | field error «İki dəyəri yazın və ya ikisini də boş saxlayın» (new key, az + en); no request                                                                                                         | openapi rule `3.10.5-storage`                                   | B3-4  |
| B3-5  | storage 5 .. 3                                                       | field error (low > high); no request                                                                                                                                                                | same                                                            | B3-5  |
| B3-6  | storage «2,5» or «-1»                                                | field error (whole months, 0 or more); no request                                                                                                                                                   | openapi integer, minimum 0                                      | B3-6  |
| B3-7  | «Fuji» under Armud (Fuji exists under Alma)                          | Q-BW8b-1 a: saved as typed «Fuji»; no suffix, no `renamedFrom` toast                                                                                                                                | OPEN Q232 b; openapi POST description                           | B3-7  |
| B3-8  | «fuji» under Alma                                                    | 422 `3.10.5-unique` → field error with the typed name                                                                                                                                               | openapi                                                         | B3-8  |
| B3-9  | edit system «Golden»: Yay sonu, storage cleared                      | `PATCH /v1/varieties/{id}` keys `farmId, updatedAt, ripening, storageMonthsMin, storageMonthsMax` (`LATE_SUMMER`, null, null)                                                                       | openapi; drift #48, #49                                         | B3-9  |
| B3-10 | «Rəng» cell, pick a colour                                           | Q-BW8b-2 a: `PUT /v1/varieties/{id}/color` on the mock as today (route re-tagged); a 404 → error toast, colour unchanged                                                                            | drift #76; BR-34; Q228 a                                        | B3-10 |
| B3-11 | planting drawer «Digər sort…» «golden» under Alma                    | the drawer selects the listed GOLDEN_DELICIOUS sort (its chip or full label matches); no POST; `reuseExisting` is never sent                                                                        | resolved Q275 a; drift #73                                      | B3-11 |
| B3-12 | planting drawer «Digər sort…» «Aport-2»                              | `POST /v1/varieties` keys `clientUuid, farmId, productId, name`; 201; picker selects it                                                                                                             | `plantingsApi.ts:147-148`; openapi                              | B3-12 |
| B3-13 | delete «Aport»                                                       | `DELETE /v1/varieties/{id}?farmId=f1` → 200; impact / usage per Q-BW8b-2                                                                                                                            | openapi; drift #7, #24, #25                                     | B3-13 |
| B3-14 | «Maliyyə kateqoriyaları», Quba                                       | `GET /v1/fin-categories?farmId=f1&page=1&limit=100`; «Tip» from `type`; LABOUR, ORCHARD_PLANTING_LABOUR, MONTHLY_SALARY (`locked`) show the locked text; FUEL switchable; no CHANNEL row            | openapi; `BE:…/registry.constant.ts:57-60`; OPEN Q262 a, Q263 a | B3-14 |
| B3-15 | «Bütün bağlar»                                                       | `farmId=all` (test T-12 `registryCatalogRc7.test.tsx:83` moves to it)                                                                                                                               | Q446 a; drift #9                                                | B3-15 |
| B3-16 | add «Sığorta-2» Xərc in the tab; the expense drawer quick add «Su-2» | both `POST /v1/fin-categories` keys `clientUuid, farmId, name, type` (`EXPENSE`)                                                                                                                    | openapi; `useQuickFinCategory.ts:32-33`; drift #51              | B3-16 |
| B3-17 | quick add «qa-sığorta» while «QA-Sığorta» exists                     | 422 `3.10.5-unique`, no details → error toast with the typed name; nothing picked (Q265 a needs BR-26)                                                                                              | BR-26; OPEN Q265 a                                              | B3-17 |
| B3-18 | delete «QA-Sığorta»                                                  | `DELETE /v1/fin-categories/{id}?farmId=f1` → 200; usage / impact per Q-BW8b-2                                                                                                                       | openapi; drift #1, #10, #11                                     | B3-18 |

### BW8b4 - task types and worker categories (20 rows; drift #6, #8, #19, #20, #26 .. #28, #43 .. #46, #50, #67 .. #70, #75)

**Built 2026-11-20 (BW8b4):** all 20 rows, tests `src/test/registryCatalogBW8b4.test.tsx` (test name = row id, plus Q498 a
and the en (AU-fix) checks of B4-1, B4-3, B4-11, B4-12; 28 tests, 24 red against the code before the slice, run in a
temporary worktree at `1e71aa6`; B4-11 az, B4-11 / B4-12 prefill, B4-12 without the key and B4-13 already held), live run
`scripts/parity/s3-bw/bw8b4-app.mjs` (outputs `scripts/parity/s3-bw/out/bw8b4-app-*.txt`). Verify step 1: the 13 entries
were deleted first; 35 existing tests then failed on the guard's 422 (Rc5, Rc5Dialogs, Rc5Readers, Rs2a, Rs2b). Owner
questions on their «Tövsiyəm»: Q493 a (FERTIGATION a real switch, only HARVEST `locked`, Q239 c), Q494 a (the hand
norm, the median and the work-line counts «—»: the norm cell and the form field are the coming-soon note, AN-225; the
task delete impact and the category delete impact `pending`), Q495 a («+ Yeni vahid» in the task form: `POST /v1/units`
first, then the task with that `unitId`; a task the backend refuses keeps the unit, which the select then holds; hidden
for a writer whose `farmIds` is not empty, D20), Q498 a (a typed base label, «budama», is the field error naming the base
row, no request). Drift removed: #19, #26, #27, #43 .. #46, #50, #67 .. #70, #75 (13); re-tagged `pending`: #20, #28
(#6, #8 went in BW8b1). Task types: the row is `TaskTypeResponseDTO`; the tab joins the units (`tasksSource.api.list`),
«Vahid» is the unit row's short label (`taskText.ts` `taskUnitText`; PIECE now «əd» in az), base rows by
`systemLabels.ts` `taskTypeName` (`registry.system.tasks.<KEY>`), the group by `workGroup` (texts unchanged, keys
GENERAL / WATER / CHEMICAL); the form sends `name, unitId, workGroup, needsMaterial` (a CHEMICAL task always with
material, the select offers only «Tələb olunur»), a 422 `3.10.5-unit` is the field error under «Vahid», `3.10.5-work-group`
under the field it names; no lock box (no `completedCount`). Worker categories: the row is `WorkerCategoryResponseDTO`
(+ the mock's BR-30 / BR-25 `entryCount` / `balance` extras; without them the detail shows «—»), the parse adds
`systemKey: null`; «Bağ» from the session farms; the form sends `payType: 'DAILY'` on a create and `paySchedule`
(`{everyDays, startOn}` / `{weekdays}` / null), the first day prefilled with today when «Hər N gündən bir» is picked and
an empty one is a field error with save off (resolved Q315 a corrected); a 403 `3.10.5-pay-schedule` is the field error
under «Ödəniş qrafiki», a 422 on `paySchedule.startOn` under the first day. Field work: `taskTypeSchema` parses the DTO
(group from `workGroup`, the piece rate in qəpik = `pieceRateE4` / 100, TASK = WORK), `useTaskTypesQuery` joins the
units list and names a base task by its label (the plantings `select` pattern); a task keeps the unit's stored,
language-independent text for the rules (`unit === 'cərgə'` row pay, `'kq'` weight) and shows `unitLabel`
(`taskUnitLabel`; a line whose task is gone shows its stored text, D-1); `workerCategorySchema` reads `payType` and a
missing rate as null. Mock: base task types answer the backend keys and English names (`taskTypeApiName`; the records
keep the az name, the unit text and the group the other mocks read, D-1), `unitId` by the unit's stored text, `locked`
for HARVEST only, `pieceRateE4` left out for a role without money; 3.10.5-fk, -work-group, -unit, -system, R-33, the
`clientUuid` retry, DELETE 200 with the row. Worker categories answer `payType` / `paySchedule`, rates left out for a
role without money, 403 / 422 `3.10.5-pay-schedule` (window farm today − 366 .. today + N, the device's day), 3.10.4-5,
the `clientUuid` retry, DELETE 200 with the row (the 3.10.5-balance block stays while BR-25 is open).
Deviations: B4-1 shows the observation text «müşahidə (kəmiyyətsiz)» for `unitId: null` (what the user saw before) and
«—» only for a unit id the list lacks; B4-4's «row toggle shows the error» has no UI path (a CHEMICAL row shows
«həmişə», no toggle): the mock answer and the form are tested; B4-6's 403 is reached only by a stubbed answer (Q495 a
hides the option for that caller); a role the units list refuses (the mock's Agronomist; the backend rule is not
verified, section 16) keeps its field-work task types with unit texts «—»; the English names of the base task types are
the mock's own except HARVEST «Harvest» (openapi example); `LEGACY_FERTIGATION` has no backend row (BW8g): the registry
leaves it out, the field-work picker still lists it; the mock records keep their hand norm for the complete preview's
below-norm check (BW8g), the app never writes it now. The Rc5 norm-input tests went (Q494 a: no field to send).

| #     | input / action                                                                         | expected result                                                                                                                                                                                                            | source                                                        | test  |
| ----- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----- |
| B4-1  | «Əməliyyatlar», Quba                                                                   | `GET /v1/task-types?farmId=f1&page=1&limit=100`; «Vahid» = short label of `unitId`, «—» for null; group texts by `workGroup` (WATER / CHEMICAL show today's IRRIGATION / SPRAY_FERT texts); HARVEST `locked` → locked text | openapi `TaskTypeResponseDTO`; BE seed `:108-117`             | B4-1  |
| B4-2  | FERTIGATION row status                                                                 | Q-BW8b-1 a (Q239 c): a real switch; off → `PATCH {farmId, updatedAt, active: false}` → the plan drawer no longer offers it                                                                                                 | OPEN Q239; `BE:…/registry.constant.ts:57-58`                  | B4-2  |
| B4-3  | add «Kölgə toru» (metr, Dərman-gübrə); add «Baxış-2» (no unit)                         | `POST /v1/task-types` keys `clientUuid, farmId, name, unitId, needsMaterial, workGroup` (METRE id, true, `CHEMICAL`); the observation one `unitId: null`, `GENERAL`                                                        | openapi; drift #67, #70                                       | B4-3  |
| B4-4  | mock `PATCH {needsMaterial: false}` on a CHEMICAL row                                  | 422 rule `3.10.5-work-group` `details.field: 'needsMaterial'`; the row toggle shows the error; the form never offers it (P:7631)                                                                                           | openapi Update description                                    | B4-4  |
| B4-5  | «+ Yeni vahid» «dəstə» / «dst» in the task form, then save                             | Q-BW8b-3 b: `POST /v1/units {clientUuid, name, shortName}` → id, then `POST /v1/task-types` with that `unitId`; a refused task leaves the unit                                                                             | OPEN Q247; drift #44, #68                                     | B4-5  |
| B4-6  | B4-5 by a Manager who does not cover every farm                                        | the unit POST is 403 → error toast; no task POST                                                                                                                                                                           | openapi `/v1/units` (D20)                                     | B4-6  |
| B4-7  | hand norm cell (writer)                                                                | Q-BW8b-2: no `norm` key is ever sent; the cell shows «—» with the coming-soon note (AN-225, BR-29; `npm run guards` needs the AN comment)                                                                                  | drift #45, #69; BR-29                                         | B4-7  |
| B4-8  | detail «Median», «İş qeydləri»                                                         | «—» (AN-226, AN-227)                                                                                                                                                                                                       | BR-29, BR-30                                                  | B4-8  |
| B4-9  | change the unit of «Tor çəkmə» (completed work)                                        | `PATCH … {farmId, updatedAt, unitId}` → 422 rule `3.10.5-unit` → field error under «Vahid» (the select is no longer pre-locked: `completedCount` is gone)                                                                  | openapi Update description; cmp-registry §2 AN-224; drift #46 | B4-9  |
| B4-10 | delete «Baxış işi»                                                                     | `DELETE /v1/task-types/{id}?farmId=f1` → 200; impact per Q-BW8b-2                                                                                                                                                          | openapi; drift #6, #20                                        | B4-10 |
| B4-11 | field work plan drawer, task picker                                                    | `GET /v1/task-types?farmId=f1` (`fieldWorkApi.ts:109-110`) parsed from the DTO; «Dərmanlama» for SPRAYING; unit text from the units list; group rules unchanged                                                            | `field-work/schemas.ts:33-45`; D-1                            | B4-11 |
| B4-12 | piece-pay prefill, row `pieceRateE4: 15000`; a row without the key                     | prefill 1,50 ₼ (150 qəpik); no key → no prefill                                                                                                                                                                            | openapi `pieceRateE4` («ten-thousandths of a manat»)          | B4-12 |
| B4-13 | «Günəmuzd kateqoriyaları», Quba                                                        | `GET /v1/worker-categories?farmId=f1&page=1&limit=100`; «Növ» from `payType`; «Bağ» = farm name of `farmId` from the session farms; counts and «Qalıq» per Q-BW8b-2                                                        | openapi `WorkerCategoryResponseDTO`                           | B4-13 |
| B4-14 | the same list for a role without the finance read (rows without `rate` / `rateFemale`) | parses; rate cells «—»                                                                                                                                                                                                     | openapi `rate?` description                                   | B4-14 |
| B4-15 | add «Yığımçı-2», 25 ₼, women 20 ₼, every 7 days from the prefilled day                 | `POST /v1/worker-categories` keys `clientUuid, farmId, name, payType, rate, rateFemale, paySchedule` (`DAILY`, 2500, 2000, `{everyDays: 7, startOn: <farm today>}`)                                                        | openapi; `PayEveryDaysDTO`; drift #75                         | B4-15 |
| B4-16 | «Hər N gündən bir» with the first day emptied                                          | field error; no request (the field is prefilled with today when the mode is picked)                                                                                                                                        | resolved Q315 a (corrected)                                   | B4-16 |
| B4-17 | weekdays Mon + Fri; then «Ümumi qrafik»                                                | `PATCH … {farmId, updatedAt, paySchedule: {weekdays: [1, 5]}}`; then `paySchedule: null`                                                                                                                                   | `PayWeekdaysDTO`; drift #50                                   | B4-17 |
| B4-18 | Manager changes a category's schedule                                                  | 403 `FORBIDDEN_SCOPE` rule `3.10.5-pay-schedule` → field error under «Ödəniş qrafiki» (new key; Q470 a pattern: the app sends, the backend refuses); sending the stored schedule back → 200                                | `BE:…/worker-category.service.ts:214-226`                     | B4-18 |
| B4-19 | first day 400 days ago                                                                 | 422 rule `3.10.5-pay-schedule` `details.field: 'paySchedule.startOn'` → field error under the first day                                                                                                                    | `BE:…/worker-category.service.ts:234-243`                     | B4-19 |
| B4-20 | delete «Yığım» (open wage balance on the mock)                                         | `DELETE /v1/worker-categories/{id}?farmId=f1`; the mock keeps 422 `3.10.5-balance` while BR-25 is open; a category without balance → 200                                                                                   | BR-25; cmp-registry #10; drift #8, #28                        | B4-20 |

### BW8b5 - materials catalogue (15 rows; drift #3, #13, #29 .. #39, #52 .. #64)

**Built 2026-11-20 (BW8b5):** all 15 rows, tests `src/test/registryCatalogBW8b5.test.tsx` (test name = row id, plus Q498 a,
the en (AU-fix) checks of B5-1, B5-4, B5-15 and the detail-less 3.10.5-unique; 27 tests written first, 24 red on the
code before the slice, B5-1 category, B5-9 and B5-13 already held), live run `scripts/parity/s3-bw/bw8b5-app.mjs` (outputs
`scripts/parity/s3-bw/out/bw8b5-app-*.txt`). Verify step 1: the 25 entries were taken out first; 17 existing tests then
failed, every one a material write with the old body (Rc6Dialogs 12, Rc6Readers 3, RcvUnique 1, auFixReaders 1). Owner questions on their «Tövsiyəm»: Q494 a
(the stock relations «—» without the mock's BR-56 `stock`; the delete impact (#13) and the tara-like preview (#64)
re-tagged `pending`, BR-25 / BR-08), Q495 a («+ Yeni vahid» in the material form as in the task form), Q498 a (a typed
base label, «məftil», picks the base row on a new form (Q255 a) and is the rename field error); OPEN Q252 a (the tara
warning without a reason; `similarReason` never sent), resolved Q253 a (whole days / hours, thousandths for the dose and
the minimum; a text that does not read is its field error before any request, the old backend number error went), Q257 a
(the category change asks in the app, the PATCH clears the label fields with `isPreparation: false`, no `confirmClear`).
Drift removed: #29 .. #39, #52 .. #63 (23); re-tagged `pending`: #13, #64 (#3 went in BW8b1). The row is
`MaterialResponseDTO` (+ the mock's BR-56 `stock`); the tab joins the units (`materialsSource.api.list`), «Vahid» is the
unit row's short label (PIECE now «əd» in az), base rows by `systemLabels.ts` `materialName` and their «Səviyyə» by
`materialLevel` (`registry.system.materials.<KEY>.name|note`), the category is derived (`materialPrep.ts`
`materialCategory`). The form sends `name, unitId, isPreparation, minQuantityMilli`, the label fields on a preparation
(`doseUnit` only with a dose norm), `seedlingProductId` on a seedling; a PATCH sends every key (label fields null when not
a preparation, `activeIngredient` null with them). The backend's 3.7.5-seedling is the field error under «Vahid» or the
crop, 3.7.5-unit under «Vahid», 3.7.5-preparation on `doseUnit` under «Doza vahidi»; a detail-less 3.10.5-unique names
the typed text; a DELETE refused with 3.7.5-stock (no impact read) is the error toast naming the stock. The purchase drawer
and the trellis step read `catalogMaterialSchema` (a DTO subset, no unit) and name a base material by its label.
`unitTextOption` / `storedUnitText` are gone. Mock: base materials answer the backend keys and English names
(`materialApiName`; the records keep the az name, the unit text, the category and the dose the other mocks read, D-1);
`unitId` by the stored text or short; 3.10.5-fk, 3.10.5-system, 3.7.5-preparation, 3.7.5-seedling (live active product,
Piece, one per product), 3.7.5-unit (batches), 3.7.5-stock, R-33, the `clientUuid` retry, DELETE 200 with the row.
Deviations: B5-6's «dose with no unit» cannot be typed: the dose-unit select always holds one of the prototype's four
units (I-12), so the backend's refusal is tested with a stubbed answer; B5-7 «Ting for Alma» is refused (Quba already has
«Alma tingi (M9)», one seedling per product): the success is tested with Armud, Alma is the crop field error; B5-9 finds
user rows only (the mock compares the stored English names; a base row's az label is AN-285); B5-15 «unit short from the
units list»: no materials reader shows the unit, so the schema drops it instead of joining; the English names of the base
materials are this mock's own except WIRE «Wire» (openapi example); a dose of 0 is sent as no dose (openapi minimum 1, the
old behaviour); the delete refusal has its own text (`registry.catalog.blocked.materialStockRefused`).

| #     | input / action                                                                                 | expected result                                                                                                                                                                                                                                           | source                                                                      | test  |
| ----- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----- |
| B5-1  | «Materiallar», Quba                                                                            | `GET /v1/materials/catalog?farmId=f1&page=1&limit=100`; «Vahid» = short label of `unitId`; «Kateqoriya»: Gübrə-dərman when `isPreparation`, Ting when `seedlingProductId`, else İnventar                                                                  | openapi `MaterialResponseDTO`                                               | B5-1  |
| B5-2  | system material TRELLIS_POST                                                                   | «Parsinka (stolba)»; «Səviyyə» «Cərgə» + «10 m-ə bir» from the map                                                                                                                                                                                        | BE seed `:155-169`; P:7117-7119; `src/mocks/materials.ts:52-60`             | B5-2  |
| B5-3  | detail «Qalıq»                                                                                 | «—» (AN-235, BR-56), Q-BW8b-2                                                                                                                                                                                                                             | BR-56                                                                       | B5-3  |
| B5-4  | add «Topaz-2» Gübrə-dərman, L, PHI 0, dose 0,5 ml/100 L, REI hand 1, machine 2, wash 6, min 10 | `POST /v1/materials/catalog` keys `clientUuid, farmId, name, unitId, isPreparation, phiDays, doseNormMilli, doseUnit, reiHandDays, reiMachineDays, washHours, minQuantityMilli` (LITRE id, true, 0, 500, `ML_PER_100L`, 1, 2, 6, 10000)                   | openapi; resolved Q253 a; drift #52 .. #60, #62, #63                        | B5-4  |
| B5-5  | PHI «1,5», «-1», «abc»                                                                         | field error under PHI (whole days, 0 or more); no request                                                                                                                                                                                                 | openapi `phiDays` integer ≥ 0; resolved Q253 a                              | B5-5  |
| B5-6  | dose «0,5» with no dose unit                                                                   | field error under «Doza vahidi»; no request                                                                                                                                                                                                               | `BE:…/material.service.ts:315-318`                                          | B5-6  |
| B5-7  | Ting for Alma; then the unit changed to «kq»                                                   | `isPreparation: false, seedlingProductId: <f1 APPLE id>, unitId: <PIECE id>`; with «kq» → 422 rule `3.7.5-seedling` → field error                                                                                                                         | openapi POST description; drift #31, #54                                    | B5-7  |
| B5-8  | İnventar «Yeşik» (looks like a tara type)                                                      | no reason field and no `similarReason` (Q252 a); the tara warning per Q-BW8b-2 (`/materials/catalog/preview`, BR-08)                                                                                                                                      | OPEN Q252; drift #61, #64                                                   | B5-8  |
| B5-9  | type «Topaz 100ec»                                                                             | `GET /v1/materials/catalog?farmId=f1&similarTo=…` → «Oxşar ad var» hint                                                                                                                                                                                   | `MaterialFormDialog.tsx:77`; Q451 b                                         | B5-9  |
| B5-10 | edit «Topaz 100 EC» Gübrə-dərman → İnventar (PHI and dose stored)                              | app confirm naming the values that go (Q257 a); confirm → `PATCH` with `isPreparation: false` and `phiDays, doseNormMilli, doseUnit, reiHandDays, reiMachineDays, washHours: null` (and `activeIngredient: null`); no `confirmClear`; cancel → no request | OPEN Q257 a; `BE:…/material.service.ts:118-122`, `:299-313`; drift #29, #30 | B5-10 |
| B5-11 | «+ Yeni vahid» in the material form                                                            | as B4-5 / B4-6 (Q-BW8b-3)                                                                                                                                                                                                                                 | drift #34, #57                                                              | B5-11 |
| B5-12 | change the unit of «Topaz 100 EC» (has batches)                                                | `PATCH … {farmId, updatedAt, unitId}` → 422 rule `3.7.5-unit` → field error                                                                                                                                                                               | openapi PATCH description; drift #38                                        | B5-12 |
| B5-13 | switch «Anker» off                                                                             | `PATCH {farmId, updatedAt, active: false}`; the purchase drawer no longer offers it                                                                                                                                                                       | openapi                                                                     | B5-13 |
| B5-14 | delete «Topaz 100 EC» (stock left)                                                             | `DELETE /v1/materials/catalog/{id}?farmId=f1` → 422 rule `3.7.5-stock` → error toast; impact per Q-BW8b-2                                                                                                                                                 | openapi DELETE description; drift #3, #13                                   | B5-14 |
| B5-15 | materials screen catalogue reader (purchase drawer picker)                                     | `materialsApi.catalog` (`materials/api/materialsApi.ts:77-78`) parses the DTO; unit short from the units list; system names by label                                                                                                                      | `materials/schemas.ts:42-48`; D-1                                           | B5-15 |

## 13. Verify (per sub-slice, then the whole slice)

1. Remove the sub-slice's drift entries first and run its existing tests: the calls that still drift fail with the
   guard's 422 (proof the entry was needed); after the change they pass. The ratchet C-12
   (`src/test/apiContractBw8a.test.ts:236-258`) only checks the entries against the contract, not that a request
   still hits them, so this step is the real check.
2. A record run of the registry, plantings, land, field-work and materials tests with `VITE_CONTRACT_DRIFT_RECORD=true`:
   no `[contract-drift]` line names a BW8b operation.
3. End state: `grep -c "slice: 'BW8b'" src/mocks/contractDrift.ts` = 0 (route entries re-tagged `pending` with their
   BR under Q-BW8b-2 a, or deleted under b); `apiContractBw8a.test.ts` green.
4. `npm run api:check` exit 0 (BW8b does not change `api/openapi.json`); `npm run typecheck` (bodies typed with
   `ApiBody`); `npm run i18n:check` (label keys and new texts in az and en); `npm run guards` (each new `<ComingSoon`
   with its AN-n).
5. The catalogue tests: `registryCatalogRc1` .. `Rc7` (+ Dialogs / Readers / Tab / Drawers), `registryCatalogRcv*`,
   `registryCatalogDeleteRights`, `registryNamesBw1`, `registryWorkersRs2a`, `Rs2b`, `plantingsLandNamesBw2b`,
   `plantingDrawerSave`, `fieldWork`, the materials tests of section 11, and the new `registryContractBw8b1` .. `5`.
6. Own live run at 1280 / 390 (`npx vite`, a new `scripts/parity/s3-bw/bw8b-app.mjs`): every catalogue tab, add /
   edit / switch / delete, the pickers of land, plantings, field work and materials; network log: body keys equal the
   openapi sets, no 422, no `CONTRACT` error, `farmId=all` under «Bütün bağlar».
7. `npm run e2e` once before the group gate (registry, materials, field work, plantings specs read these screens).

## 14. Open questions

- **Q-BW8b-1 - BR-31, BR-33 and BR-34 against the 2026-11-19 re-check.** Fact: `BACKEND_REQUESTS.md` (16:56) asks the
  backend for the FERTIGATION lock (BR-31, «Q239 a»), product category rename (BR-33, «Q223 a»), the variety suffix and
  free-text ripen / keep (BR-34, «Q232 a, Q234 a»). `OPEN-2026-11-19.md` (16:28) resolved Q234 as b from the vault
  (season + two whole months) and recommends Q239 c (real switch, backend unchanged), Q232 b (no suffix), Q222 b
  (rename and delete) and Q223 b (categories per farm); blank answers count as the recommendation (`:10`). The two
  files disagree and the backend developer gets BR. Choices: a) the OPEN answers stand: BR-31 and the suffix /
  free-text parts of BR-34 are withdrawn, BR-33 becomes «rename + delete per farm»; b) the BR text stands (the app
  keeps the lock, the suffix and free text, and those writes stay broken on the real backend until the backend
  changes); c) item by item (write which). Tövsiyəm: a (the vault and the backend already agree on three of the
  four; only the category rename / delete is new backend work, and B3 wants it).
- **Q-BW8b-2 - What the app does while a filed request is open.** Fact: the backend has no delete impact (BR-25), no
  detail usage counts, `varietyNames`, worker / task-type counts or balance (BR-30), no hand norm or median (BR-29), no
  variety colour (BR-34), no category rename / delete (BR-33), no material stock in the row (BR-56) and no tara-like
  preview (BR-08). A field the backend does not declare can never be sent: the write would be 422 (`BE:src/app.module.ts:119-124`).
  Today a failed impact read blocks the delete (`CatalogDeleteDialog.tsx:62`). Choices: a) routes stay called and
  the mock keeps serving them (re-tagged `pending`); a 404 or a missing field shows «—», a delete without impact asks
  the plain confirm, the backend's own refusals still show; the hand norm cell is read-only «—» (no field to send);
  products «Sortlar» are joined by id from the variety list (a lookup, nothing counted); b) every such control is
  hidden until its BR lands (`<ComingSoon` with the AN); c) mixed: a) for reads, b) for writes (colour, category
  rename / delete). Tövsiyəm: a (the owner's Q455 note pattern: «—», the form stays usable; nothing silently goes).
- **Q-BW8b-3 - «+ Yeni vahid» inside the task-type and material forms.** Fact: the backend takes only `unitId`; a unit
  is written by `POST /v1/units`, and only by a caller who covers every farm (openapi, D20). OPEN Q247 recommends a
  one-step backend write (nothing kept on a refusal); the prototype keeps the unit (live L-15 per Q247). Choices:
  a) proposed AN-284 now, and until it lands the app writes the unit first, then the row (a refused row leaves the
  unit, as in the prototype); a caller who cannot write units does not see «+ Yeni vahid»; b) hide «+ Yeni vahid»
  until AN-284; c) two writes for good (no backend request). Tövsiyəm: a.
- **Q-BW8b-4 - the system unit «dəst».** Fact: the backend seeds 8 units, no «dəst» (`BE:src/modules/registry/registry-seed.constant.ts:18-27`);
  the app has 9 system units, «dəst» from the prototype material picker (MORNING Q346, P:16333). Choices: a) ask the
  backend to seed SET «dəst» (new AN); b) «dəst» is not a system row; an orchard adds it as its own unit. Tövsiyəm: b
  (the vault's static units are the backend's list; nothing is lost, the name is typed once).
- **Q-BW8b-5 - loss reason name length.** Fact: the backend wants 3 letters at least (`CreateLossReasonRequestDTO`,
  openapi «Three letters at least»); the prototype and the app accept 2 (P:16430, `LossReasonFormDialog.tsx:13`).
  Choices: a) the form asks 3 («Ən azı 3 simvol yazın»); b) ask the backend for 2. Tövsiyəm: a (Q441 a: rule
  differences go to the backend only when they are the owner's; this one is not).
- **Q-BW8b-6 - a user row named like a system row's Azerbaijani label.** Fact: system rows are stored in English
  («Dried out», «Kilogram»); the unique key and `?similarTo=` compare stored names only (`1790264641000-FoldCatalogueNames.ts:28`,
  `CatalogueSimilarKey.ts:28` per cmp-registry), so a user can add «Quruma» or «kq» next to the system «Quruma» / «kq»
  and gets no warning. Choices: a) proposed AN-285: the backend also matches the label table; until then the app
  checks the typed name against its own label map and shows the 3.10.5-unique field error itself; b) only the app
  check, for good; c) allow it. Tövsiyəm: a (the duplicate rule belongs to the backend; the app check closes the gap
  meanwhile).
- **Q-BW8b-7 - «bağ üzrə dəyişdirilib» on a system sort.** Fact: the app marks a system sort whose ripen / keep differ
  from the base values (`VarietyDetail.tsx:23-25`, `overridden`, Q229 a). The backend keeps one row per farm with its
  own values and no base copy (resolved Q229 a; vault 3.10:78). Choices: a) the marker goes; the source shows «Baza»;
  b) the app compares with the seed values kept in its label map. Tövsiyəm: a (b is a frontend rule over backend data).

## 15. Conflicts found

1. `BACKEND_REQUESTS.md` BR-31 / BR-33 / BR-34 vs `OPEN-2026-11-19.md` Q239 / Q222 / Q223 / Q232 / Q234 (Q-BW8b-1).
2. `cmp-registry.md` row 4 and BR-21 say units are seeded per farm; openapi at `82533ed` already lists them for the
   organisation with no `farmId` («OQ2 §49 Z-19 b»). BR-21 is done in the contract; the report line is stale.
3. `bw8-codegen.md` C-12 says the ratchet fails on an entry no request hits; the test checks the contract only
   (`apiContractBw8a.test.ts:236-258`). Verify step 1 covers it.
4. `bw8-codegen.md` says `contract.gen.ts` records which operations accept `farmId=all`; the generated row has no such
   field (`src/mocks/contract.gen.ts:3-11`) and the guard does not check the uuid. Against the real backend
   `farmId=all` on a catalogue list is 422 until BR-05.
5. The guard does not check missing required body keys, so `clientUuid`, the PATCH `farmId` and the product-category
   create `farmId` (all missing today) have no drift entry (section 6, last paragraph).
6. AN-216 (organisation-wide categories, a rename spreads to every orchard) vs the backend per farm and BR-21 «Product
   categories stay per farm».
7. Mock answers that differ from the contract and are not drift: DELETE 204 (backend 200 + row); product category
   duplicate 409 `DUPLICATE` (backend returns the existing row); worker `rate: null` (backend leaves the key out);
   task type `pieceRate` qəpik (backend `pieceRateE4`); fin category kinds `SYSTEM` / `CHANNEL` in the seed; the
   `LEGACY_FERTIGATION` task type (no backend row; BW8g).
8. The mock guard answers before auth (422 where the backend gives 401; `progress.md` BW8a «Known»): a rights test that
   sends a drifting request sees 422, not 403.

## 16. Not verified

- The status code of a `clientUuid` replay (201 or 200): openapi says only «returns the … it created».
- Which roles may read the units list and the catalogues on the backend (cmp-registry #29 says Agronomist reads none;
  `rbac-matrix.ts` was not re-read at `82533ed`).
- Whether a user material can have a «Səviyyə» in the prototype (B5-2 assumes system rows only).
- az texts for the TARA fin category and the long names of METRE / LITRE / ROW (Q346 b names five).
- Whether any demo user is a writer who does not cover every farm of its organisation (B1-18, B4-6 may need a seed).
- Line-by-line content of the materials and e2e tests listed in section 11.
- Backend line numbers quoted from `cmp-registry.md` (head `15faf63`) that this draft did not re-open: the name-key
  migrations, `rbac-matrix.ts`, `catalogue.repo.ts:91`.
