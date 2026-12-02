# BW8h - Materials (stock, purchases, counts, import) and tara move to the backend contract - inventory and behaviour table (draft)

Status: draft (2026-11-20, docs only; no prototype live run for this draft). BW8h1 built 2026-11-22 (see «BW8h1 built»
under its table); BW8h2 built 2026-12-01 («BW8h2 built»); BW8h3 built 2026-12-01 («BW8h3 built»); BW8h4 built
2026-12-01 («BW8h4 built»); BW8h5 built 2026-12-01 («BW8h5 built»); BW8h6 built 2026-12-01 («BW8h6 built», with the
group-close note: the BW8h drift count is 0). Written while another
agent edits `src/`: every `src/` line number was read on 2026-11-20 from the working tree (materials, finance, auth,
registry and field-work files modified and uncommitted; the materials API files differ from `HEAD` by line endings
only). The BW8h block of `src/mocks/contractDrift.ts` is `:625-727` at the last read (27 entries). Grep again before
editing.

Backend: read-only clone `zami` at `82533ed` (= `api/openapi.json`, `api/SOURCE.md:9`). `BE:` = a path there, «openapi»
= `api/openapi.json` (read with a `python -I` script), generated types `src/shared/api/openapi.gen.ts:1323-1743`,
`:3807`. Reports: `docs/backend/w9/cmp-fieldwork.md` part M, rows M1 .. M34 (`:82-115`, head `15faf63`; openapi wins
where they disagree), the re-check `docs/backend/w9/recheck-2026-11-19.md:98-105`, `:121`, `:143-149`, and
`BACKEND_REQUESTS.md` §7 BR-50 .. BR-57 (`:586-664`). Pattern: `bw8b-registry-catalogues.md` (D-1, D-2, «BW8b5 built»
`:662-700`), `bw8c-parties-employees.md` (import C2, R-53), `bw8e-land-tenure.md` (E4, Q527), `bw8f-plantings.md`.
The field-work draft `bw8g-field-work-attendance.md` is being written by another agent and was not read: the shared
batch read is named in D-h5 and section 13.

## 1. Source decisions

- Owner Q441 a / Q442 b (`docs/questions/backend-w9.md`): types from openapi, module by module, the mock follows the
  backend contract. Q446 a: «Bütün bağlar» sends `farmId=all` (BR-05, `BACKEND_REQUESTS.md:89-104`, which names
  «materials stock / batches / disposals / tara (M16; owner Q47 b overrides the vault LINT)»).
- Q455 a with the owner's note (`docs/questions/backend-w9.md:307`): «bütün hesablamalar backenddə olmalıdır,
  frontenddə heç nə hesablanmamalıdır». No sum, difference, product or count of figures in the frontend; a missing
  figure is «—» plus an API need. Q455 note on previews (`backend-w9.md:430-431`, BR-08 `BACKEND_REQUESTS.md:126-148`):
  until a preview exists the form shows «—», stays usable, and the backend computes on save.
- Q494 a (`MORNING_QUESTIONS.md:2178-2190`, «Tövsiyəm», built BW8b1 .. BW8c1): a route the backend lacks stays called,
  the mock keeps serving it, its drift entry is re-tagged `pending` with its BR; a 404 or a missing field shows «—».
- Materials answers (`MORNING_QUESTIONS.md:436-523`): Q39 a (Operator reads only), Q40 a (one row per batch), Q41 a
  (no «Yararsız» in the purchase drawer), Q42 a («Sahədə işlək» built on AN-87 mocks), Q43 a (the reason field by an
  equality check of the typed count with the shown stock), Q44 a (cash purchase needs a price), Q45 a (purchases listed
  and voided in finance), Q46 a (bulk price list includes spent unpriced batches), Q47 b (org total, view only; writes
  ask for one farm). Q399 a (`docs/questions/leftovers-lf.md:213-231`): «Anbarda» lists only materials that had a
  batch. Q406 a (`MORNING_QUESTIONS.md:1819-1828`, default, no answer).
- Import answers (`docs/questions/import-im.md:41`, `:117`, `:175`; `MORNING_QUESTIONS.md:1403-1406`): Q160 b (all or
  nothing, an existing row is skipped), Q166 b (`.xlsx` read in the browser), Q171 a (an opening batch shows its place
  «{orchard} anbarı», first in FIFO), Q187 a .. Q189 a (`MORNING_QUESTIONS.md:1463-1490`: quantities rounded to
  thousandths, prices to qəpik).
- Tara answers: Q49 a, Q88 a (no tara money for roles without finance read; `MORNING_QUESTIONS.md:894-908`), Q89 a,
  Q90 a, Q91 a (`:909-943`: a party's return into another farm lands on that farm's same-name type), Q95 a (a new unit
  equal to a listed one except case takes the listed one), Q97 a; Q453 b / Z-07 b (`backend-w9.md:237-252`,
  `OWNER-QERARLAR-2.md:299`: no automatic «Qablaşdırma» expense, tara reaches maya by depreciation, a loss at the
  residual); Q460 a (`backend-w9.md:379-393`, `:433`: the deposit is money in the kassa, BR-50); Q464 a .. Q467 (BW3a /
  BW3b defaults, `MORNING_QUESTIONS.md:1905-1940`); Q252 a (`docs/questions/OPEN-2026-11-19.md:276-293`, empty answer =
  «Tövsiyəm» per `:10`: a tara-like name is a warning, `similarReason` is never sent); Q495 a (`MORNING_QUESTIONS.md:2194-2205`:
  «+ Yeni vahid» writes the unit first, then the row with its `unitId`); Q506 a (system fin category TARA «Tara»).
- Recheck verdicts (`recheck-2026-11-19.md:98-103`): M4 «qaldı» keep (backend behind its spec, BR-51), M5 deposit
  (Q460 a then made it money), M6 tara age keep (BR-52), M8 stop sending `similarReason`, M10 / M11 backend right on
  tara money (residual value, no expense). `BACKEND_REQUESTS.md:805`, `:810` («Rows not turned into requests»): the
  purchase beh (M24) «the frontend hides the field», the batch `state` filter (M20) «the frontend … filters
  `inStockMilli > 0` itself».
- §48 / §49 (`OWNER-QERARLAR-2.md`; the tie-breaker for design vs backend, not `sources/wiki/Decisions.md:26`): Z-07 b
  (`:299`), Z-08 a (a material made unusable in a kvartal is always Ziyan, `:300`), W6-1 (a wrong TA- purchase is voided
  as money only, `:344`), the late price in a closed month is refused, «open, write, close again» (`:228`, R-52).
- BW8b patterns kept: one `clientUuid` per open form; bodies typed `ApiBody<…>`; response shapes from the generated
  types; system rows labelled from `src/features/registry/systemLabels.ts` (`materialName` `:313`); data never depends
  on the UI language; DELETE answers 200 with the row.

Decisions of this draft (builder applies them unless an owner answer says otherwise):

- **D-h1 containment** (as BW8b D-1): the mock stores keep their shapes because other mocks read them: the finance kassa
  reads `db.purchases` and `db.taraMoves` (`src/mocks/handlers/materials.ts:101-108`, `src/mocks/handlers/finance.ts:107`,
  `:344`, `:2275`), the finance «qaldı» income writes a tara move through `taraMoveBody` / `writeTaraMove`
  (`handlers/finance.ts:60`, `:1192`), the Ziyan journal reads the az texts the tara mock writes
  (`handlers/tara.ts:1200`). The BW8h endpoints map the stores to the backend DTOs plus the BR extras; the internal
  kind keys (`alis` .. `sayim`) and `f:` / `p:` places stay inside the mock.
- **D-h2 machine mirror stays with BW8i**: `materialsApi.machines` (`src/features/materials/api/materialsApi.ts:126-127`)
  reads `GET /v1/machines`, which openapi declares with `MachineListItemResponseDTO` (`machineClass`, `typeId`, no
  `farmName`, `typeName`); no drift entry exists. The machinery slice owns that DTO; BW8h does not touch
  `MachineMirror.tsx` (cmp F36, `cmp-fieldwork.md:76`).
- **D-h3 finance keeps its writes**: the purchase void (`src/features/finance/api/financeApi.ts:642`, cmp M26), the
  sale's tara lines (`taraLines`, drift `BW8j`, BR-53) and the «qaldı» income with `taraMove`
  (`IncomeDrawer.tsx:484` → `/finance/other-income`, `financeApi.ts:546-547`) are BW8j. System users in the payer
  pickers follow Q512 a (`MORNING_QUESTIONS.md:2355-2360`, a later slice): BW8h parses `paidByUser` and adds no user rows.
- **D-h4 «Bütün bağlar»**: every stock and tara read sends `farmId=all` (already true, `src/shared/api/farmScope.ts`);
  every write asks for one farm as today (Q47 b). A row of an all-farms answer names its farm from the BR-05 extra
  `farmName`, else by joining `farmId` with the session's farms (a join, not a figure).
- **D-h5 the batch `state` filter goes** (`BACKEND_REQUESTS.md:810`): `GET /v1/materials/batches` is called without
  `state` by both callers in one commit, the materials stock (`StockView.tsx:172`) and the field-work batch picker
  (`src/features/field-work/api/fieldWorkApi.ts:131-132`, one key in a BW8g file); the readers keep the lines with
  `inStockMilli > 0`. The field-work schema (`field-work/schemas.ts:470-485`) stays BW8g's: the BW8h1 mock keeps sending
  its extras (`materialName`, `unit`, `effectivePrice`, `isSeedling`, `category`, BR-56) so it still parses.
- **D-h6 tara kinds on the wire**: the backend enum (`OPENING, PURCHASE, SHIP, RETURN, SALE, LOSS, COUNT, TRANSFER`,
  `BE:src/modules/materials/models/tara-move/tara-move-kind.enum.ts:5-14`); the app keeps its kind keys
  (`taraApi.ts:128-137`, `:180-188`) for its form and maps them; «qaldı» has no backend kind (BR-51) and keeps the
  pending route; OPENING gets its own journal chip text.

## 2. Backend facts (openapi and BE code at `82533ed`)

| operation                                       | request                                                                                                                                                                                                                                | answer / refusals                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/materials/stock`                       | `page, limit (≤100, refused above), farmId* (uuid)`                                                                                                                                                                                    | paged `StockLineResponseDTO {materialId, name, systemKey\|null, unitId, active, inStockMilli, unusableMilli, minQuantityMilli\|null, belowMinimum, unpricedBatchCount, valueInStock?}`; every live material of the farm, a never-received one at 0 (`BE:src/modules/materials/repos/stock.repo.ts:20-46`, cmp M18); `valueInStock` left out without the finance read; a void purchase's stock not counted                                                                                                             |
| `GET /v1/materials/batches`                     | `page, limit, farmId*, materialId, unpriced`; no `state`                                                                                                                                                                               | paged `BatchResponseDTO {id, materialId, receivedOn, source PURCHASE \| STOCKTAKE \| OPENING, purchaseId\|null, docNo\|null, inStockMilli, unusableMilli, unpriced, unitPrice?\|null, valueInStock?\|null}`; OPENING first, then by day (`stock.repo.ts:79-97`); no state filter, so spent batches are listed too unless `unpriced` narrows (`:79-80`); price keys left out without the finance read                                                                                                                  |
| `GET /v1/stock-disposals`                       | `page, limit, farmId*, materialId`                                                                                                                                                                                                     | paged `DisposalResponseDTO {id, farmId, businessDate, materialId, quantityMilli, reason, unpricedBatchCount, derivedValue?, valueOverride?\|null, createdAt}`                                                                                                                                                                                                                                                                                                                                                         |
| `POST /v1/stock-disposals`                      | `clientUuid*, farmId*, materialId*, quantityMilli*, businessDate*, reason* (3..200), valueOverride?`                                                                                                                                   | not called by the app: a material loss is written from the finance Ziyan form (BW8j; openapi damage entry «A material loss is a stock move: POST /v1/stock-disposals», `openapi.gen.ts:1835`)                                                                                                                                                                                                                                                                                                                         |
| `POST /v1/purchases`                            | `clientUuid*, farmId*, materialId*, businessDate*, quantityMilli* ≥1, unitPrice? ≥1 (required unless retro), kind* EXPENSE \| CAPEX, retro?, payMethod? CASH \| BANK_TRANSFER \| CREDIT, partyId?, dueDate?, assignedById?, paidById?` | 201 `PurchaseResponseDTO {id, createdAt, updatedAt, farmId, docNo, businessDate, materialId, batchId, quantityMilli, unitPrice\|null, amount\|null, kind, retro, payMethod\|null, partyId\|null, dueDate\|null, assignedById\|null, paidById\|null, paidByUser, status CONFIRMED \| VOID, voidReason\|null, voidedAt\|null}`; the amount priced by the server; 409 `OVERDRAFT` / `HARD_CAP_RETRO`; 422 `3.10.5-fk`; 423 `LOCKED`; no `advance` key (`BE:src/modules/materials/controllers/purchase.controller.ts:87`) |
| `GET /v1/purchases`, `/{id}`, `POST /{id}/void` | finance read; void `{farmId*, reason* ≥3}`                                                                                                                                                                                             | not called by the materials screens (Q45 a); the void is finance's (D-h3)                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `POST /v1/price-overrides`                      | `clientUuid*, farmId*, items*[{batchId*, unitPrice* ≥1}] (1..500), lateReason? (3..200)`                                                                                                                                               | 201 array `PriceOverrideResponseDTO {id, batchId, unitPrice, createdAt}`; all or nothing; 422 `3.7.5-price` (not an unpriced batch of the farm, or a void purchase's); 422 `R-07f` when a batch was used in a closed season without `lateReason`; 423 `R-52` (cmp M27, M28)                                                                                                                                                                                                                                           |
| `POST /v1/stocktakes`                           | `clientUuid*, farmId*, lines*[{materialId*, systemMilli* ≥0, countedMilli* ≥0, reason? ≤200}] (1..500)`                                                                                                                                | 201 `StocktakeResponseDTO {id, farmId, businessDate, createdAt, lines[{materialId, systemMilli, countedMilli, differenceMilli, reason, unpricedBatchCount, shortfallValue?}]}`; 409 `STALE_UPDATE` when a quantity moved since it was read; a differing line without a reason of 3+ letters 422 (R-12); dated today; 423                                                                                                                                                                                              |
| `GET /v1/stocktakes`, `/{id}`                   | `farmId*`                                                                                                                                                                                                                              | not read by the app (no screen lists stocktakes; `handlers/materials.ts:1202-1203`)                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `POST /v1/imports/opening-stock`                | `farmId*, csv*, dryRun?` (null refused); CSV `;`, header exactly `Material;Miqdar;Qiymət (₼/vahid);Qeyd` (`BE:src/modules/imports/imports.constant.ts:40`); ~100 KB                                                                    | 200 `ImportResultDTO {dryRun, created, skipped[{line, name, reason EXISTS \| REPEATED}]}`; any broken row: 422 rule `IM-rows` `details.errors[{line, column, message}]` (English messages, `BE:src/modules/imports/utils/import.helper.ts:30-35`; columns `Material`, `Miqdar`, `Qiymət (₼/vahid)`, `Qeyd`, `BE:src/modules/imports/services/opening-stock-import.service.ts:46-80`); each row a batch dated today, first in FIFO; 423 `LOCKED`; owner and manager                                                    |
| `GET /v1/tara-types`                            | `page, limit, farmId*`                                                                                                                                                                                                                 | paged `TaraTypeResponseDTO {id, createdAt, updatedAt, farmId, name, unitId, price?\|null, lifeYears, note\|null, active}`; active and inactive; no counts, no unit text                                                                                                                                                                                                                                                                                                                                               |
| `POST /v1/tara-types`                           | `clientUuid*, farmId*, name* (2..120), unitId*, price? ≥0, lifeYears? (1..50), note? ≤200, openingMilli? ≥0`                                                                                                                           | 201 row; 409 `DUPLICATE`; 422 `3.10.5-unique`, `3.10.5-fk` (unit), `3.7.5-tara-opening` (an opening quantity without a price > 0); 423 `R-52` (the opening is dated today)                                                                                                                                                                                                                                                                                                                                            |
| `PATCH /v1/tara-types/{id}`                     | `farmId*, updatedAt*, name?, unitId?, price?\|null, lifeYears? (not nullable), note?\|null, active?, openingMilli?`                                                                                                                    | 200 row; 409 `STALE_UPDATE` / `DUPLICATE`; 422 `3.7.5-unit` (a type with movements keeps its unit), `3.7.5-tara-opening`; 423                                                                                                                                                                                                                                                                                                                                                                                         |
| `DELETE /v1/tara-types/{id}`                    | query `farmId*`, `reason*` (≥3)                                                                                                                                                                                                        | 200 the row as deleted (soft); a type any movement names 422 `3.7.5-tara-type-used` (cmp M9); owner and manager (`BE:src/modules/materials/controllers/tara-type.controller.ts:75`)                                                                                                                                                                                                                                                                                                                                   |
| `GET /v1/tara-moves`                            | `page, limit, farmId*, kind (TaraMoveKind), typeId, from, to`; no `q`                                                                                                                                                                  | paged `TaraMoveResponseDTO {id, createdAt, updatedAt, farmId, docNo, businessDate, kind, typeId, quantityMilli (a count: the signed difference), countedMilli\|null, partyId\|null, toFarmId\|null, toTypeId\|null, reason\|null, isRetro, unitPrice?, amount?, payMethod?, dueDate?, assignedById?, paidById?, paidByUser?}`; no names, no deposit, no writer; transfers into the farm included                                                                                                                      |
| `POST /v1/tara-moves/purchases`                 | `clientUuid*, farmId*, typeId*, businessDate*, quantityMilli*, unitPrice* ≥1 (always), retro?, payMethod? (required unless retro), partyId? (credit), dueDate?, assignedById? (unless retro), paidById? (cash / transfer), reason?`    | 201 move; one TA- PURCHASE, a value batch and a CAPEX event under the same number, retro too (`BE:src/modules/materials/services/tara-purchase.service.ts:88`, `:106`, `:119-125`); 409 `OVERDRAFT` / `HARD_CAP_RETRO` / `DUPLICATE`; 422 `3.0.9-3`, `3.7.5-tara-backdate`, `3.7.5-tara-inactive`; 403 `R-53`; 423 `R-52`                                                                                                                                                                                             |
| `POST /v1/tara-moves/{ships,returns,sales}`     | `CreateTaraPartyMoveRequestDTO {clientUuid*, farmId*, typeId*, businessDate*, quantityMilli*, partyId*, reason?}`; no deposit                                                                                                          | 201 move; 409 `STOCK_INSUFFICIENT` (`3.7.5-tara-stock`); 422 `3.10.5-fk`, `3.7.5-tara-backdate`, `3.0.9-3`; 423; a SALE writes no money (Z-07 b, BR-54); a RETURN goes into `farmId`'s own store only (no `toFarmId`)                                                                                                                                                                                                                                                                                                 |
| `POST /v1/tara-moves/losses`                    | `clientUuid*, farmId*, typeId*, businessDate*, quantityMilli*, partyId? (absent = the store), reason* (3..200)`                                                                                                                        | 201 move; 409 `STOCK_INSUFFICIENT`; the value leaves the batches oldest first (Ziyan at the residual, recheck M11)                                                                                                                                                                                                                                                                                                                                                                                                    |
| `POST /v1/tara-moves/counts`                    | `clientUuid*, farmId*, typeId*, partyId?, countedMilli* ≥0, reason?`                                                                                                                                                                   | 201 move (`quantityMilli` = signed difference, `countedMilli`); dated the farm's today (423 `R-52`); no difference 422 `3.7.5-tara-count-same`; a difference without a reason 422 `R-12`                                                                                                                                                                                                                                                                                                                              |
| `POST /v1/tara-moves/transfers`                 | `clientUuid*, farmId*, typeId*, toFarmId*, toTypeId?, businessDate*, quantityMilli*, reason?`                                                                                                                                          | 201 move; onto the receiving farm's named type, else its same-name type, else a new one; 403 without both farms in scope; 422 `3.7.5-tara-transfer` (unit), `3.7.5-tara-backdate`; 423 on either farm                                                                                                                                                                                                                                                                                                                 |
| `GET /v1/tara/balances`                         | `page, limit, farmId*, typeId`                                                                                                                                                                                                         | paged flat `TaraBalanceResponseDTO {typeId, typeName, unitId, partyId\|null (the store), partyName\|null, balanceMilli}`; zero balances left out; by type name, the store first, then parties by name; no totals, ages, deposit                                                                                                                                                                                                                                                                                       |
| `GET /v1/tara/batches`                          | `page, limit, farmId*, typeId`                                                                                                                                                                                                         | value batches (cost, first month, life); not read by the app (Q465 a)                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| rights                                          |                                                                                                                                                                                                                                        | `NavModule.MATERIALS`: Owner FULL, Accountant READ_EXPORT, Manager FULL, Agronomist NONE, Operator READ_ONLY, Viewer READ_EXPORT (`BE:src/modules/auth/models/rbac/rbac-matrix.ts:122`, `:165`, `:208`, `:250`, `:293`, `:332`); every tara write «Owner and manager» (openapi descriptions)                                                                                                                                                                                                                          |
| not in openapi                                  |                                                                                                                                                                                                                                        | `/materials/stock-summary` (AN-78), `/materials/field`, `/materials/field/{id}/return\|write-off` (AN-87, AN-182), `/purchases/preview` (AN-81), `/stocktakes/preview` (AN-85), `/stock-transfers` and `/preview` (AN-86), `/imports/stock` (AN-200), every `/tara/…` path but `/tara/balances` and `/tara/batches` (AN-90)                                                                                                                                                                                           |

The stock DTO's `name` of a base material is the backend's English name with `systemKey` set (BW8b5 built note,
`bw8b-registry-catalogues.md:686`), so every stock reader names it through `materialName`.

## 3. Frontend calls today (file:line)

| area              | call                                                                                                                                                                                                                                          | readers                                                                                                                                                                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| stock             | `materialsApi.stock` `src/features/materials/api/materialsApi.ts:79-80` (`apiAllPages`, `farmScopeQuery`), schema `schemas.ts:56-78`                                                                                                          | `StockView.tsx:171`, `:296-310` (groups, `hasBatches` `:301`, `category` `:302`, `materialName` `:305`); finance Ziyan picker `WriteOffRecordDialog.tsx:104-119`                                                   |
| batches           | `batches` `:121-122` with `batchQuery` `:46-52` (sends `state`); schema `schemas.ts:190-221`; field work `fieldWorkApi.ts:131-132` (`state: 'IN_STOCK'`, schema `field-work/schemas.ts:470-485`)                                              | `StockView.tsx:172`, `:216-230` (label, `effectivePrice`, `place`); `BulkPriceDialog.tsx:28` (`unpriced`); field-work complete modal (`useFieldWorkQueries.ts:81`)                                                 |
| disposals         | `disposals` `:123-124`; schema `schemas.ts:227-248`                                                                                                                                                                                           | `StockView.tsx:173`, `:231-250` (`origin`, `parcelName`, `unitPrice`, `value`)                                                                                                                                     |
| summary           | `summary` `:116-120` (`/materials/stock-summary`); schema `schemas.ts:157-183`                                                                                                                                                                | `StockView.tsx:170`, `:203-207`, `:323-325`; one failure or a missing answer blocks the whole tab (`:189-201`)                                                                                                     |
| field state       | `field` `:82-83`; `fieldReturn` `:104-108`, `fieldWriteOff` `:110-114` (`useFieldMoveMutation` `useMaterialsMutations.ts:100-126`); `parcelField` `:85-91`, `parcelRow` `:93-99` (drift tagged `BW8e`, BR-41)                                 | `StockView.tsx:174`, `:266-293`; `FieldOrphanDialog.tsx:48`; `ParcelFieldMaterials.tsx:46`, `ParcelRowMaterials.tsx:54` (land detail)                                                                              |
| purchase          | `previewPurchase` `:128-133`, `createPurchase` `:134-135`; body `types.ts:57-74` (`advance` `:71`), `PurchaseDrawer.tsx:85-121` (`advance` `:104-110`), preview body `:123-135`; key per body `:236-241`                                      | `PurchaseDrawer.tsx:195-197` (`isFresh`), `:247-251` (answer `advance`), `:320` (save needs a fresh preview); schema `purchaseSchema` `schemas.ts:251-280` (`isRetro` `:263`)                                      |
| bulk price        | `overridePrices` `:150-151`, body a top-level array (`types.ts:77`); answer `{count}` (`schemas.ts:224`)                                                                                                                                      | `BulkPriceDialog.tsx:28-29`; `usePriceOverridesMutation` `useMaterialsMutations.ts:55-61`                                                                                                                          |
| stocktake         | `previewStocktake` `:153-158`, `createStocktake` `:160-161`; body `{farmId, lines}` without `clientUuid` (`useMaterialsMutations.ts:67-74`)                                                                                                   | `StocktakeDialog.tsx:41`, `:72-80`                                                                                                                                                                                 |
| stock transfer    | `previewTransfer` `:163-168`, `createTransfer` `:170-171` (`types.ts:102-121`)                                                                                                                                                                | `TransferDialog.tsx:54`, `:96-100`, `:124`                                                                                                                                                                         |
| opening import    | `importDryRun` `:137-142`, `importWrite` `:144-148` (`/imports/stock`, mapped `rows`); schemas `schemas.ts:457-492`                                                                                                                           | `StockImportDialog.tsx:15-35` (shared `ImportModal`, error codes `materials.import.errors.*`); template `importConfig.ts:33-39`                                                                                    |
| tara types        | `types` `taraApi.ts:365-366`, `createType` `:424-425`, `updateType` `:426-427` (PUT), `deleteType` `:429-430` (no query), `setActive` `:431-435`; schema `:10-25`; body `TaraTypeBody` `:329-341` (`unit` text, `initMilli`, `similarReason`) | `TaraView.tsx:300`, `ActiveToggle` `:160-196`, `DeleteType` `:202-250` (`hasReceipts` `:213`); `TaraTypeForm.tsx:45`, `:64`; `MaterialsView.tsx:50`; `TaraJournal.tsx:157`                                         |
| tara type preview | `previewType` `:418-423`                                                                                                                                                                                                                      | `TaraTypeForm.tsx:45` (duplicate, similar material, unit options)                                                                                                                                                  |
| tara reads        | `summary` `:367-371`, `balances` `:372-376` (object, `apiRequest`), `places` `:377-381`, `transfers` `:382-386`, `receipts` `:387-397` (`q`, `limit` grows by 30), `receipt` `:398-401`                                                       | `TaraView.tsx:77-79`, `:301`; `TaraBalance.tsx:221`, `:239`, `:269-275`, `:390`, `:415-416`; `TaraJournal.tsx:49`, `:156`, `:189`, `:358-363`                                                                      |
| tara writes       | `previewMove` `:402-407`, `createMove` `:408-409` (one body for 7 kinds, `CreateTaraMoveRequest` `:271-278`), `previewCount` `:410-415`, `createCount` `:416-417`                                                                             | `TaraReceiptForm.tsx:151-153`, `:194`, `:207-215` (`canSave` needs the preview), `:223-250` (body: `depositQepik`, `depositPersonId`, `money`, `typeIdTo`, `ret`), `:272`; `TaraCountForm.tsx:45-47`, `:63`, `:95` |

## 4. Field map (frontend schema → backend DTO)

| object            | frontend field (file:line)                                                                                                                                                          | backend                                                                                                                   | change                                                                                                                                                                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| stock row         | `materialName`, `unit` (text), `category`, `hasBatches`, `farmName` (`schemas.ts:59-70`)                                                                                            | `name`, `systemKey`, `unitId`; no category, hasBatches, farmName                                                          | name by `materialName`; unit short from the units list; category from the catalogue row (`materialPrep.ts:14-17`); `hasBatches` BR-56 extra, else «had a batch» = the material is in the batch read (H1-4); `farmName` BR-05 extra / join (D-h4) |
| stock row         | (none)                                                                                                                                                                              | `active`, `minQuantityMilli`, `systemKey`                                                                                 | parsed; not shown                                                                                                                                                                                                                                |
| batch             | `materialName`, `unit`, `effectivePrice`, `isSeedling`, `place`, `lockedBy`, `docNo` string (`schemas.ts:190-221`)                                                                  | `docNo\|null`, `unitPrice?`, `purchaseId`, `valueInStock?`                                                                | joins for name / unit; price = `effectivePrice ?? unitPrice` (a pick; BR-56); `place`, `lockedBy` BR-56 extras or absent                                                                                                                         |
| batch source      | `PURCHASE, STOCKTAKE, TRANSFER, FIELD, IMPORT` (`:209`)                                                                                                                             | `PURCHASE, STOCKTAKE, OPENING`                                                                                            | `IMPORT` → `OPENING`; `TRANSFER` (BR-57), `FIELD` (BR-41) stay as mock-only values in the schema enum                                                                                                                                            |
| disposal          | `materialName`, `unit`, `value`, `origin`, `parcelName`, `unitPrice` (`:227-248`)                                                                                                   | `derivedValue?`, `valueOverride?`, `unpricedBatchCount`                                                                   | value = `valueOverride ?? derivedValue` (a pick, cmp M21); `origin` / `parcelName` / `unitPrice` BR-56 extras (AN-166)                                                                                                                           |
| purchase write    | `{…, advance?}` no `clientUuid` in the type (`types.ts:57-74`)                                                                                                                      | `clientUuid*`; no `advance`                                                                                               | `ApiBody`; `advance` per Q548                                                                                                                                                                                                                    |
| purchase answer   | `isRetro`, `advance` (`schemas.ts:263`, `:273-275`)                                                                                                                                 | `retro`, `paidByUser`, `updatedAt`                                                                                        | rename (cmp M23); `advance` gone                                                                                                                                                                                                                 |
| price override    | `[{batchId, unitPrice}]`; answer `{count}`                                                                                                                                          | `{clientUuid, farmId, items, lateReason?}`; answer array                                                                  | wrap; count = rows answered (a row count, as Q398 a)                                                                                                                                                                                             |
| stocktake write   | `{farmId, lines}`                                                                                                                                                                   | `+ clientUuid*`                                                                                                           | add, one per open dialog                                                                                                                                                                                                                         |
| import            | `POST /imports/stock {farmId, rows, dryRun}`; dry-run `rows[{line, status, error, values}]`, `counts`; write `{created, skipped: number}`                                           | `POST /imports/opening-stock {farmId, csv, dryRun}`; `{dryRun, created, skipped[]}`; 422 `IM-rows`                        | CSV text from the mapped rows; per line status from `skipped` and the 422 list (BW8c2 pattern)                                                                                                                                                   |
| tara type         | `farmName`, `unit` text, `note` string, `inFarmMilli`, `outMilli`, `hasReceipts` (`taraApi.ts:10-25`)                                                                               | `unitId`, `note\|null`, `createdAt`, `updatedAt`                                                                          | unit by join; counts BR-55 extras or «—»; `updatedAt` is the PATCH token                                                                                                                                                                         |
| tara type write   | `{name, unit, price, note, lifeYears\|null, initMilli, similarReason}`, PUT (`:329-341`, `:426-427`)                                                                                | `{clientUuid, farmId, name, unitId, price?, lifeYears?, note?, openingMilli?}`; PATCH with `updatedAt`                    | `unitId` (new unit first, Q495 a); `openingMilli`; no `similarReason` (Q252 a); empty keys left out on a create                                                                                                                                  |
| tara balance      | object `{types, inFarmMilli, outsideMilli, partyCount, rows[{location, label, kind, sourceFarms, ageDays, ageTypeCount, isWarn, deposit, totalMilli, items[…batches]}]}` (`:42-76`) | paged flat rows `{typeId, typeName, unitId, partyId, partyName, balanceMilli}`                                            | group by place in the order sent (display grouping, cmp M7); totals → pending summary (BR-55); ages BR-52, deposit BR-50, `sourceFarms` BR-05 as row extras                                                                                      |
| tara places       | `/tara/types/{id}/places` `{totalMilli, rows[…]}` (`:81-94`)                                                                                                                        | `GET /v1/tara/balances?typeId=`                                                                                           | rows from the balances read; `totalMilli` BR-55 extra or «—»                                                                                                                                                                                     |
| journal row       | `{id (TA-NNN), date, kind (az key), ret, typeName, unit, qtyMilli, totalMilli, fromLabel, toLabel, deposit, note}` (`:140-158`)                                                     | `{id (uuid), docNo, businessDate, kind (enum), typeId, quantityMilli, countedMilli, partyId, toFarmId, toTypeId, reason}` | `docNo` shown; labels joined (farms, parties, types); `deposit`, `ret` BR extras                                                                                                                                                                 |
| journal page      | `{total, matched, rows}`, `limit` 30 / 60 / 90 … (`TaraJournal.tsx:363`)                                                                                                            | `meta.total`, `page`, `limit ≤100`                                                                                        | pages; `matched` = `meta.total`; `total` = `meta.total` of a read without filters                                                                                                                                                                |
| tara write answer | `{id, lossRecorded, capexDocNo}`, count `{id, diffMilli, lossRecorded}` (`:284-315`)                                                                                                | `TaraMoveResponseDTO`                                                                                                     | `docNo`; «Ziyan yazıldı» from `kind` LOSS, or COUNT with `quantityMilli < 0` (a sign check, cmp M13)                                                                                                                                             |
| tara move write   | one body, `from` / `to` `f:` / `p:` strings, `qtyMilli`, `date`, `note`, `money`, `depositQepik`, `typeIdTo`, `ret` (`:271-278`)                                                    | per kind DTO: `partyId`, `toFarmId`, `toTypeId`, `quantityMilli`, `businessDate`, `reason`, money keys flat               | map per kind (cmp M2); `note` → `reason`; deposit per Q543; money per Q544                                                                                                                                                                       |
| tara count write  | `{farmId, location, typeId, totalMilli, reason}` (`TaraCountForm.tsx:95`)                                                                                                           | `{clientUuid, farmId, typeId, partyId?, countedMilli, reason?}`                                                           | `f:<farm>` → that `farmId`, `p:<party>` → `partyId`                                                                                                                                                                                              |

## 5. Drift entries (27 tagged BW8h) and what removes each

`src/mocks/contractDrift.ts:625-727` in file order. «pending» = re-tagged `slice: 'pending'` with its BR in the note
(Q494 a, BW8b D-2). No entry belongs to another module's path: all 27 are called by `src/features/materials/`
(and #2 also by field work, D-h5), so no re-tag to another slice is proposed.

| #   | op                                      | key     | kind     | sub-slice | removed by                                                                                                                          |
| --- | --------------------------------------- | ------- | -------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | DELETE /v1/tara/types/{id}              |         | route    | H4        | `DELETE /v1/tara-types/{id}?farmId&reason` (H4-13, H4-14)                                                                           |
| 2   | GET /v1/materials/batches               | state   | query    | H1        | `state` no longer sent by either caller (D-h5; H1-6, H1-16)                                                                         |
| 3   | GET /v1/materials/field                 |         | route    | H1        | re-tag `pending`, BR-41 (AN-87) (H1-12)                                                                                             |
| 4   | GET /v1/materials/stock                 | farmId  | required | H1        | the app already sends `farmId=all`; the two direct fetches in `src/test/scopeZiyanStock.test.ts:56`, `:72` send `farmId=all` (H1-3) |
| 5   | GET /v1/materials/stock-summary         |         | route    | H1        | re-tag `pending`, BR-56 (AN-78, AN-172) (H1-10, H1-11)                                                                              |
| 6   | GET /v1/tara/receipts                   |         | route    | H5        | `GET /v1/tara-moves` (H5-9 .. H5-12)                                                                                                |
| 7   | GET /v1/tara/receipts/{id}              |         | route    | H5        | re-tag `pending`, BR-55 (receipt detail) (H5-14)                                                                                    |
| 8   | GET /v1/tara/summary                    |         | route    | H5        | re-tag `pending`, BR-55 (totals: location count, in farm, outside, parties) (H5-2)                                                  |
| 9   | GET /v1/tara/transfers                  |         | route    | H5        | re-tag `pending`, BR-55 (inter-farm net and «Qaytar») (H5-7)                                                                        |
| 10  | GET /v1/tara/types                      |         | route    | H4        | `GET /v1/tara-types` (H4-1)                                                                                                         |
| 11  | GET /v1/tara/types/{id}/places          |         | route    | H5        | `GET /v1/tara/balances?typeId=` (H5-6)                                                                                              |
| 12  | PATCH /v1/tara/types/{id}               |         | route    | H4        | `PATCH /v1/tara-types/{id} {farmId, updatedAt, active}` (H4-12)                                                                     |
| 13  | POST /v1/imports/stock                  |         | route    | H3        | `POST /v1/imports/opening-stock` (H3-10 .. H3-15)                                                                                   |
| 14  | POST /v1/materials/field/{id}/return    |         | route    | H1        | re-tag `pending`, BR-41 (AN-87, AN-182) (H1-13)                                                                                     |
| 15  | POST /v1/materials/field/{id}/write-off |         | route    | H1        | as #14                                                                                                                              |
| 16  | POST /v1/purchases                      | advance | body     | H2        | never sent: Q548 c, the beh is a `POST /v1/payments` after the purchase (H2-5); under Q548 a re-tag `pending` with AN-83            |
| 17  | POST /v1/purchases/preview              |         | route    | H2        | re-tag `pending`, BR-08 (AN-81) (H2-7, H2-8)                                                                                        |
| 18  | POST /v1/stock-transfers                |         | route    | H3        | re-tag `pending`, BR-57 (AN-86) (H3-8, H3-9)                                                                                        |
| 19  | POST /v1/stock-transfers/preview        |         | route    | H3        | re-tag `pending`, BR-08 / BR-57 (AN-86) (H3-9)                                                                                      |
| 20  | POST /v1/stocktakes/preview             |         | route    | H3        | re-tag `pending`, BR-08 (AN-85) (H3-6)                                                                                              |
| 21  | POST /v1/tara/counts                    |         | route    | H6        | `POST /v1/tara-moves/counts` (H6-15, H6-16)                                                                                         |
| 22  | POST /v1/tara/counts/preview            |         | route    | H6        | re-tag `pending`, BR-08 (AN-90) (H6-17)                                                                                             |
| 23  | POST /v1/tara/receipts                  |         | route    | H6        | every kind but «qaldı» moves to `/v1/tara-moves/<kind>`; the entry stays for «qaldı»: re-tag `pending`, BR-51 (H6-9)                |
| 24  | POST /v1/tara/receipts/preview          |         | route    | H6        | re-tag `pending`, BR-08 (AN-90) (H6-14)                                                                                             |
| 25  | POST /v1/tara/types                     |         | route    | H4        | `POST /v1/tara-types` (H4-4 .. H4-7)                                                                                                |
| 26  | POST /v1/tara/types/preview             |         | route    | H4        | re-tag `pending`, BR-08 (AN-90; the material ↔ tara warning of Q252 a) (H4-8)                                                       |
| 27  | PUT /v1/tara/types/{id}                 |         | route    | H4        | `PATCH /v1/tara-types/{id}` (H4-9 .. H4-11)                                                                                         |

Count: 27 (query 1, required 1, body 1, route 24). End state: 0 `slice: 'BW8h'`; removed 12 (#1, #2, #4, #6, #10,
#11, #12, #13, #16, #21, #25, #27); re-tagged `pending` 15 (#3, #5, #7, #8, #9, #14, #15, #17 .. #20, #22, #23, #24,
#26). Under Q543 a, four new `pending` entries BR-50: `POST /v1/tara-moves/ships` and `/returns` × `depositQepik`,
`depositPersonId` (kind `body`). Under Q549 a, one new `pending` entry BR (AN-300): `POST /v1/tara-moves/returns`
`toFarmId`.

Entries of other slices that BW8h readers depend on (no change here): `GET /v1/parcels/{id}/field-records`,
`GET /v1/parcels/{id}/rows/{id}/materials` (tagged `BW8e`, `contractDrift.ts:352-357`, `:376-381`; BW8e E4 re-tags
them `pending` BR-41 per its Q527, `bw8e-land-tenure.md:118`, `:122`, `:365`); `PATCH /v1/farm-settings`
`taraWarnDays` (`BW8d`, AN-269, `bw8d-farm-settings-users.md:95`); `POST /v1/finance/sales` `taraLines` (`BW8j`,
BR-53); `GET /v1/materials/catalog/{id}/delete-impact`, `POST /v1/materials/catalog/preview` (already `pending`,
`contractDrift.ts:121-132`).

Differences the guard does **not** see (still BW8h work): the missing `clientUuid` on the stocktake and the price
override; the price-override body is a top-level array, whose keys the guard reads as none
(`src/mocks/contractGuard.ts` `bodyKeys` returns `[]` for an array); `GET /v1/tara/balances` (declared, keys equal,
answer shape different: object vs paged rows); every response shape of section 4; the tara type DELETE 204
(`handlers/tara.ts:1263`) vs 200 with the row, and its 409 `STALE_UPDATE` (`:1259-1260`) vs 422
`3.7.5-tara-type-used`; the journal's growing `limit` (fine on the old route, refused above 100 on `/v1/tara-moves`);
the R-53 payer refusal shape (BW8c4 moves it to 403, `bw8c-parties-employees.md:151-152`).

## 6. Mock changes (`src/mocks/`)

- Stock (H1): `GET /v1/materials/stock` (`handlers/materials.ts:669-685`) answers `StockLineResponseDTO` (`name` = the
  catalogue row's API name with `systemKey`, `unitId`, `active`, `minQuantityMilli`) plus `hasBatches` (BR-56, AN-276)
  and `farmName` on `farmId=all` (BR-05); money keys left out (not `null`) without the finance read, as the backend
  omits them. Batches (`:951-983`): no `state` handling, the DTO keys (`source` IMPORT → OPENING, `docNo` null for an
  opening or stocktake batch, `purchaseId`, `valueInStock`) plus the BR-56 extras the field-work picker and the stock
  lines read (`materialName`, `unit`, `effectivePrice`, `isSeedling`, `category`, `place`, `lockedBy`). Disposals
  (`:985-1002`): `derivedValue` / `valueOverride` / `unpricedBatchCount` plus the AN-166 extras. `/stock-summary`
  (`:919`), `/materials/field` (`:687-705`), `/materials/field/:id/:action` (`:756`) stay (pending).
- Purchases (H2): `POST /v1/purchases` (`:1093-1189`) refuses `advance` (as the backend would) under Q548 c, answers
  `retro` and `paidByUser`, `updatedAt`; R-53 as BW8c4 sets it. `/purchases/preview` (`:1032`) stays (pending).
  `POST /v1/price-overrides` (`:1060`) reads `{clientUuid, farmId, items, lateReason?}`, the retry store, 201 the array;
  422 `R-07f` for a batch the mock marks as used in a closed season (seed row needed, DoD 5); 423 as today.
- Stocktake / transfer / import (H3): `POST /v1/stocktakes` (`:1204-1228`) requires `clientUuid` and replays it, answers
  the DTO with `lines`; the refusal of a missing reason as 422 rule `R-12` (`details` shape per section 14).
  `/stocktakes/preview`, `/stock-transfers`, `/stock-transfers/preview` stay (pending). New
  `POST /v1/imports/opening-stock` (from `planStockImport`, `:611-665`, and `:1338-1393`): reads the CSV with the
  backend header, answers `ImportResultDTO`, 422 `IM-rows` `details.errors[{line, column, message}]`, a header that is
  not the template 422 `IM-format`; `POST /v1/imports/stock` is deleted.
- Tara types (H4): `GET /v1/tara-types` from the handler `handlers/tara.ts:1028-1038` (`typeRows` `:24`) with `unitId`, `createdAt`,
  `updatedAt`, `note` null for empty, plus the BR-55 extras `inFarmMilli`, `outMilli`, `hasReceipts` and BR-05
  `farmName`; `POST` (`clientUuid` replay, `unitId`, `openingMilli`, 422 `3.7.5-tara-opening`, 409 `DUPLICATE`),
  `PATCH` (edit + active, `updatedAt` 409, 422 `3.7.5-unit`), `DELETE ?farmId&reason` (200 row, 422
  `3.7.5-tara-type-used`, reason < 3 → 422) replace `/tara/types` `POST` / `PUT` / `PATCH` / `DELETE`
  (`:1225-1281`); `/tara/types/preview` (`:1216-1223`) stays (pending).
- Tara reads (H5): `GET /v1/tara/balances` (`:1057-1068`) answers the paged flat rows; ages, batches, warning and
  deposit move to row extras (BR-52, BR-50) and `sourceFarms` (BR-05); `typeId` narrows (replaces `/places`,
  `:1070-1083`, deleted). `/tara/summary` (`:1040-1044`) stays and gains the BR-55 totals (`inFarmMilli`,
  `outsideMilli`, `partyCount`, and the per-type total for the places dialog). New `GET /v1/tara-moves` from
  the handler `:1085-1100` (`receiptRows` `:308`) with `kind` enum, `typeId`, `from`, `to`, pages; extras `deposit`, `ret` (BR-50,
  BR-55); `GET /v1/tara/receipts` deleted, `/tara/receipts/:id` (`:1102-1112`) stays (pending, by the move id).
  `/tara/transfers` (`:1046-1055`) stays.
- Tara writes (H6): new `POST /v1/tara-moves/{purchases,ships,returns,sales,losses,counts,transfers}` mapping to
  `writeTaraMove` (D-h1): `clientUuid` replay, 409 `STOCK_INSUFFICIENT` rule `3.7.5-tara-stock`, 422
  `3.7.5-tara-backdate`, `3.7.5-tara-inactive`, `3.7.5-tara-count-same`, `R-12`, 423; deposit keys per Q543 (BR-50
  extras on ships / returns, the kassa booking of BW3b kept); the purchase writes the Sərmayə record at `qty × unitPrice`
  (the mock stands in for the backend); a count shortfall's Ziyan value «—» (null): the residual is the backend's
  (recheck M11, Q465 a). `/tara/receipts` POST stays for «qaldı» only (pending BR-51); `/tara/counts` POST deleted;
  both previews stay (pending).

## 7. UI readers that change (grep 2026-11-20, `src/features/`)

- Schemas / API: `materials/schemas.ts` (stock, batch, disposal, purchase, import schemas typed `z.ZodType<DTO>` plus
  the extras), `types.ts:44-121` (bodies to `ApiBody<…>`), `api/materialsApi.ts`, `api/useMaterialsMutations.ts`,
  `api/useMaterialsQueries.ts`, `api/taraApi.ts` (paths, schemas, kind map).
- H1: `StockView.tsx:189-201` (a failed or missing summary / field read no longer blocks the tab), `:203-207`, `:216-250`
  (labels by source, price pick, disposal value pick), `:296-310` (name by label, unit join, category from the catalogue,
  «had a batch» from the batch read), `:323-325` (counts «—»); `StockGroup.tsx` (no change of shape expected);
  `FieldOrphanDialog.tsx:48`; finance `WriteOffRecordDialog.tsx:104-119` (name, unit of the new stock row);
  field work `fieldWorkApi.ts:132` (`state` dropped, D-h5).
- H2: `PurchaseDrawer.tsx:85-135` (body, beh), `:195-197`, `:320` (save without a preview), `:247-251` (toast without
  `advance`); `BulkPriceDialog.tsx:28-67` (body, `lateReason` field on 422 R-07f per Q547).
- H3: `StocktakeDialog.tsx:41`, `:72-80`, `:219` (difference «—», save allowed); `TransferDialog.tsx:96-124`;
  `StockImportDialog.tsx:15-35` and the shared `ImportModal` (adapted by BW8c2: C2-1 .. C2-7).
- H4: `TaraView.tsx:160-250` (PATCH with `updatedAt`, delete with a reason, `hasReceipts` optional), `:300-400`
  (type rows: unit join, counts «—»); `TaraTypeForm.tsx:45-84` (unit options from the units list, «+ Yeni vahid»,
  `openingMilli`, no `similarReason`); `MaterialsView.tsx:50`.
- H5: `TaraBalance.tsx:40-75`, `:221-345` (grouped flat rows, totals from the summary or «—»), `:390-455` (places from
  the balances read); `TaraView.tsx:77-150` (inter-farm block on a failed read); `TaraJournal.tsx:36-140`, `:156-363`
  (kind chips, labels, pages, counter, detail).
- H6: `TaraReceiptForm.tsx:122-300`, `:740-781` (per kind body, money, deposit, fallbacks, refusals); `TaraMoneyBlock.tsx`
  (per Q544); `TaraCountForm.tsx:38-110`.
- Other modules (named for their slices, no change in BW8h): finance `IncomeDrawer.tsx:484` (`taraMove` on
  `/finance/other-income`, BW8j), `useFinanceMutations.ts:187`; the finance «Material» Ziyan write (BW8j:
  `POST /v1/stock-disposals`); the stock CSV export (`/exports?type=anbar`, AN-89, BW8j / pending); land
  `ParcelFieldMaterials.tsx`, `ParcelRowMaterials.tsx` (BW8e E4-7); `MachineMirror.tsx` (D-h2, BW8i).

## 8. Tests that flip (grep 2026-11-20, `src/test/`; route hits are grep counts)

- H1: `materials.test.tsx` (1303 lines; 1 `materials/batches`, 2 `stock-summary`), `materialsStockFigures.test.tsx`,
  `materialsStockLf5.test.tsx` (1 `materials/batches`; Q399 a / Q406 a rows), `materialsFieldGroup.test.tsx`,
  `materialsFieldOrphans.test.tsx`, `landFieldMaterials.test.tsx` (1 `materials/field/`), `materialsTermF2e.test.tsx`,
  `scopeZiyanStock.test.ts:49-74` (drift #4: `farmId=all` in place of no `farmId`, same intent), finance
  `financeZiyanField.test.tsx:208` (stubbed stock row shape), `financeIncomeStock.test.tsx`.
- H2: `materials.test.tsx` (4 `v1/purchases`, 3 `price-overrides`; the beh tests), `finance.test.tsx` (`advance`
  hits: read before changing, the sale beh is BW8j's).
- H3: `materials.test.tsx` (2 `stocktakes`, 1 `stock-transfers`, 1 `stock-transfers/preview`),
  `materialsImportIm3.test.tsx` (485 lines, 1 `imports/stock`), `registryCatalogRc6Readers.test.tsx` (import reader).
- H4: `materialsTaraTypes.test.tsx` (1 `tara/types`, 1 `tara/types/`, 1 `tara/summary`), `materialsTaraTypeForm.test.tsx`
  (1 `tara/types`).
- H5: `materialsTaraBalance.test.tsx` (1 `tara/balances`), `materialsTaraJournal.test.tsx` (1 `tara/receipts`),
  `materialsTaraInterfarm.test.tsx` (2 `tara/receipts`, 1 `tara/transfers`), `registrySettingsRs4a.test.tsx` (1
  `tara/balances`: the warning days reader).
- H6: `materialsTaraReceiptForm.test.tsx` (1 `tara/receipts`, 3 `tara/receipts/preview`),
  `materialsTaraReceiptMoney.test.tsx` (`depositQepik`), `materialsTaraDepositBw3b.test.tsx` (323 lines, 1
  `tara/receipts`), `materialsTaraCount.test.tsx`, `materialsTaraInterfarm.test.tsx` («Qaytar»), finance
  `financeTaraBw3a.test.tsx`, `financeIncomeTaraFc2.test.tsx` (the tara mock under the finance writes, D-h1: expected to
  hold).
- `materialsMachineMirror.test.tsx`, `materialsExport.test.tsx`: expected unchanged (D-h2, export pending).
- `apiContractBw8a.test.ts` C-10 takes the first entry of each kind (bw8c draft section 8): after BW8h the first
  `query` / `required` / `body` entries are BW8i / BW8j ones; it passes while each kind exists.
- e2e: `e2e/materials.spec.ts` (89 lines: a cash purchase into «Anbarda», a stocktake shortage, a transfer to the other
  farm, the Operator reads) — the transfer case stays on the pending mock route; not opened line by line.

## 9. API needs

Filed (BR, `docs/backend/w9/BACKEND_REQUESTS.md`): BR-05 (`farmId=all`, materials and tara reads), BR-08 (previews:
purchase AN-81, stocktake AN-85, transfer AN-86, tara receipt / count / type AN-90, material catalogue AN-233), BR-41
(«Sahədə işlək» IN_FIELD, field return / write-off, field reads: AN-87, AN-182, AN-189), BR-50 (tara deposit in the
kassa), BR-51 («qaldı» → Gəlir), BR-52 (tara age, «qayıtmır», `cfgTaraDays`), BR-53 (sale and tara in one document,
BW8j), BR-55 (tara reads: totals, places total, inter-farm net, receipt detail, journal `q` and names, type counts),
BR-56 (`hasBatches` AN-276, stock summary AN-78 / AN-172, batch `place` AN-277, effective price, `lockedBy` AN-88,
disposal `origin` / `parcelName` / unit price AN-166, one retro flag name), BR-57 (stock transfer, AN-86).

Open, no BR yet: AN-83 (purchase beh; `BACKEND_REQUESTS.md:805` keeps it out: «the frontend hides the field», Q548),
AN-200 remainder (per-row status of a dry run; the backend's skipped list and 422 list cover it, H3-11 .. H3-13),
AN-289 (proposed in the BW8c draft, `bw8c-parties-employees.md:207`: a stable reason code per import row error; until
then the app's text by column, H3-13).

Covered by the backend, to close after the build: AN-80 (row names: the DTOs exist; joins for names / units), AN-92 (the
all-farms stock: BR-05 path), AN-79 (category: derived from the catalogue row, BW8b5), AN-200 core (opening stock
import), part of AN-90 (tara types, journal, writes, balances, places by `typeId`).

Filed in `docs/API_NEEDS.md` (2026-11-20), no BR yet:

- **AN-300** - `POST /v1/tara-moves/returns` takes `toFarmId` (and `toTypeId?`): a party gives back one farm's tara
  into another farm's store, landing on that farm's same-name type in one transaction (owner Q91 a,
  `MORNING_QUESTIONS.md:931-943`); today a RETURN lands only in `farmId`'s store (Q549).
- **AN-301** - A tara purchase that matches the form: a typed total amount (P:11632-11634 per `TaraReceiptForm.tsx:196-202`)
  instead of a unit price, and an «alış» without a money record (the toggle off, and the Menecer without finance write,
  owner Q3) — the backend always writes a CAPEX event at `quantity × unitPrice` and needs `unitPrice ≥ 1`
  (`tara-purchase.service.ts:88-125`) (Q544).

## 10. Behaviour table

Tests: one file per sub-slice, `src/test/contractBW8h<n>.test.tsx` (brief naming, `docs/process/BW8_MODULE_BRIEF.md`),
test name = row id. Every request row is asserted on the wire (method, path, query keys, body keys = the openapi set)
with the guard on. Seeds: Quba Bağı `f1`, Şamaxı `f2`; the materials mock batches (`src/mocks/materials.ts`), the tara
mock types and moves (`src/mocks/tara.ts`); add an opening batch, a stocktake batch and a spent batch where the seed
lacks one, and a batch used in a closed season (R-07f) (DoD 5).

### BW8h1 - stock reads, «Bütün bağlar», field state (18 rows; drift #2 .. #5, #14, #15)

| #     | input / action                                                      | expected result                                                                                                                                                                                                                        | source                                                     | test  |
| ----- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----- |
| H1-1  | Quba, Materiallar › Anbar                                           | `GET /v1/materials/stock?farmId=f1&page=1&limit=100` (every page); rows exactly `StockLineResponseDTO` parse; a base material by its label (az «Parsinka (stolba)», en its en label); «Vahid» the unit row's short label from `unitId` | openapi; `materialsApi.ts:79-80`; BW8b5 note               | H1-1  |
| H1-2  | «Bütün bağlar» Anbar                                                | stock, batches, disposals sent with `farmId=all`; each row under its farm (`farmName` extra, else the session farm by `farmId`); a refusal of the read → ErrorState with retry, as today                                               | Q446 a; Q47 b; D-h4                                        | H1-2  |
| H1-3  | `scopeZiyanStock` direct fetches                                    | `/materials/stock?farmId=all&limit=100` for teskilat@ / sahib@; same rows as before (intent unchanged); drift #4 gone                                                                                                                  | drift #4; `scopeZiyanStock.test.ts:56`, `:72`              | H1-3  |
| H1-4  | a material spent to 0 that had a batch; one never received          | «Anbarda» lists the first at 0 (Q399 a, P:10282), not the second; with the mock's `hasBatches` that flag decides, without it «is in the batch read»; no arithmetic                                                                     | Q399 a; Q406 a; `StockView.tsx:301`; BR-56                 | H1-4  |
| H1-5  | category chip «Gübrə-dərman»                                        | the category of a stock row comes from its catalogue row (`isPreparation` → AGROCHEMICAL, `seedlingProductId` → SEEDLING, else INVENTORY); a material missing from the catalogue read → no category, shown under «Hamısı» only         | `materialPrep.ts:14-17`; AN-79; Q48                        | H1-5  |
| H1-6  | the «Anbarda» batch lines                                           | `GET /v1/materials/batches?farmId=f1&page=1&limit=100` — no `state`; lines = batches with `inStockMilli > 0`                                                                                                                           | drift #2; D-h5; `BACKEND_REQUESTS.md:810`                  | H1-6  |
| H1-7  | batch labels: PURCHASE MA-012 of 12.09; OPENING; STOCKTAKE of 03.11 | «MA-012 · 12.09.2026»; OPENING «Quba Bağı anbarı» (Q171 a, the date not shown); STOCKTAKE «Sayım · 03.11.2026» (new key az + en)                                                                                                       | `StockView.tsx:216-230`; Q171 a; `BatchResponseDTO.source` | H1-7  |
| H1-8  | batch price, Sahib; the same as Operator                            | Sahib: `effectivePrice` extra when sent, else `unitPrice`, «—» when unpriced; Operator: the keys are absent (backend leaves them out) → no price cell, no error                                                                        | openapi «left out without the finance read»; Q39 a         | H1-8  |
| H1-9  | «Yararsız» lines                                                    | `GET /v1/stock-disposals?farmId=f1…`; value = `valueOverride ?? derivedValue`; unpriced `derivedValue` absent → «—»; without the AN-166 extras the line shows its reason and no unit price                                             | cmp M21; AN-166                                            | H1-9  |
| H1-10 | cards, value strip, unpriced banner                                 | `GET /materials/stock-summary?farmId=f1` still sent (#5 `pending`, BR-56); mock figures as today                                                                                                                                       | drift #5; Q494 a                                           | H1-10 |
| H1-11 | the summary read answers 404                                        | category cards, state cards, group head counts, value strip, banner «—» or hidden; the groups and lines render (no whole-tab ErrorState, no endless skeleton, `StockView.tsx:189-201`)                                                 | Q455 note; BR-08 Müzakirə                                  | H1-11 |
| H1-12 | «Sahədə işlək»                                                      | `GET /materials/field?farmId=f1` still sent (#3 `pending`, BR-41); its 404 → the card «—», the group empty with «—»; Anbarda and Yararsız render                                                                                       | drift #3; Q42 a; Q494 a                                    | H1-12 |
| H1-13 | an orphan field record: «anbara qaytar» / «ziyan yaz»               | `POST /materials/field/{id}/return` / `write-off` still sent (#14, #15 `pending`, BR-41); a 404 → error toast, nothing changes, the dialog stays usable                                                                                | drift #14, #15; AN-87                                      | H1-13 |
| H1-14 | Operator, Viewer, Mühasib                                           | all read; no «Alış», «Sayım», «Transfer», «Toplu qiymət», «İmport»; Operator sees no money (keys absent); Aqronom has no Materiallar                                                                                                   | `rbac-matrix.ts:165`, `:250`, `:293`, `:332`; Q39 a        | H1-14 |
| H1-15 | finance «Ziyan qeydi» › Material, Quba                              | the picker lists stock rows with `inStockMilli > 0`, named by label, unit short from the units list; the stub row in `financeZiyanField.test.tsx:208` is DTO-shaped                                                                    | `WriteOffRecordDialog.tsx:104-119`                         | H1-15 |
| H1-16 | field-work «Tamamla» batch picker                                   | `GET /v1/materials/batches?farmId=f1…` without `state`; the mock's BR-56 extras keep `stockBatchSchema` parsing; the picker lists batches with stock                                                                                   | D-h5; `fieldWorkApi.ts:131-132`                            | H1-16 |
| H1-17 | a material below its minimum; a material with 2 unpriced batches    | the low-stock signal from `belowMinimum`; the row's unpriced count from `unpricedBatchCount` (money roles)                                                                                                                             | `StockLineResponseDTO`                                     | H1-17 |
| H1-18 | search «anbarı»                                                     | matches the batch `place` extra when sent (AN-277); without it the OPENING label (H1-7) still matches; no text built from figures                                                                                                      | `StockView.tsx:228-229`; AN-277                            | H1-18 |

**BW8h1 built** (2026-11-22; bundle limit `05267cc0` 946 → 947, total 946.2 KB gzip). Tests `src/test/contractBW8h1.test.tsx`
(28: H1-1 .. H1-18 plus the mock's own answers: H1-2 three (all farms on the wire, the catalogue farm join, a refused read),
H1-4 two (no extra / the mock's `hasBatches`), H1-8 two (Sahib / Operator), H1-9 two (the line / the mock DTO keys), H1-14 two
(three read roles / the Aqronom), H1-18 two (no extra / the mock place), the stock and batch DTO keys, the drift end state).
First run on the old code 24 of 28 red; the 4 that held are «as today» rows (H1-2 the refused read, H1-14 ×2, H1-18 the mock
place). After the red run only matchers changed, no input: H1-14 `view.unmount` → `cleanup()` (a test bug), H1-1 the en row
scoped to «Anbarda», H1-16 the zero-stock option text `— 0 kq` (the substring `0 kq` matched «250 kq»); not re-run on the old
code. Drift: removed #2 `GET /v1/materials/batches` `state` (query) and #4 `GET /v1/materials/stock` `farmId` (required);
re-tagged `pending` #3 `GET /materials/field` and #14 / #15 the orphan return / write-off (BR-41), #5 `GET
/materials/stock-summary` (BR-56). Deleting them first made 76 existing tests fail on the guard's 422 (`materials.test.tsx`,
`materialsStockLf5`, `materialsStockFigures`, `materialsFieldGroup`, `materialsFieldOrphans`, `materialsTermF2e`,
`fieldWorkTermF2d`, `scopeZiyanStock` among them): the query and required kinds are refused, the re-tagged routes pass through
either way. `grep -c "slice: 'BW8h'"` 27 → 21.
Code: `stockRowSchema` parses `StockLineResponseDTO` (`satisfies z.ZodType<…>`; `hasBatches` BR-56, `farmName` BR-05
optional); `materialsApi.stockRows` joins the unit row by `unitId` (`readUnits`) and the category / farm from the farms'
catalogue rows (`materialCategory`, now exported by registry; a 403 list joins empty); `useStockQuery` names a base material by
its label, the unit by `unitShort` (shown) and `unitStoredText` (`storedUnit`, the Ziyan record's unit), the farm under «Bütün
bağlar» by the extra or the catalogue farm. `materialBatchSchema` = every `BatchResponseDTO` key (`satisfies Record<keyof …>`)
plus the BR-56 extras optional; source `OPENING` (was IMPORT) plus the mock-only `TRANSFER` / `FIELD`; no `state` from either
caller (StockView, `fieldWorkApi.stockBatches`), the readers keep `inStockMilli > 0` (StockView lines, CompleteDialog
`spendable`); labels by source: PURCHASE «MA-… · date», OPENING «{farm} anbarı» (new key `materials.stock.storePlace`),
STOCKTAKE «Sayım · date» (new key `materials.stock.stocktakeLine`), FIELD «{farm} anbarı · date»; price `effectivePrice ??
unitPrice`, «—» unpriced, no cell without money. Disposals parse `DisposalResponseDTO` + the AN-166 extras; the line's unit comes
from its stock row. StockView waits only for stock / batches / disposals: a failed summary leaves the cards without counts («—» on
the state cards, no value strip, no banner), a failed field read leaves «Sahədə işlək» «—» and empty. BulkPriceDialog reads the
now optional extras with «—» fallbacks (its contract is BW8h2). Mock: the stock read answers the DTO + `hasBatches` + `farmName`
(all farms), `valueInStock` left out without money; the batches read has no state filter and answers the DTO + extras (`docNo`
only for MA- / TR-, an opening batch's `receivedOn` = today, money keys left out, `effectivePrice: null` for the field-work
schema); disposals the DTO (`derivedValue` only when priced, `valueOverride: null`, money keys left out). Store shapes unchanged
(D-h1: mock-local `BatchRow`, `DisposalRecord`, `StockFigures`). New Q585 (a role without the catalogue read sees no categories;
Tövsiyəm b, built a).
Flipped tests (same intent): `materials.test.tsx` (schema shape: category via `stockRows`, `derivedValue`; Operator: no
`valueInStock` key, `unpricedBatchCount` is a DTO count every role gets; bulk-price stub `purchaseId: null`; transfer `row.name`,
«100 əd»), `materialsImportIm3` I-18 («əd»), `materialsStockFigures` I-4 («əd»), `materialsStockLf5` Z-3 (`systemKey`), Z-1
(«0 əd»), `scopeZiyanStock` I-3 ×3 (`name`, `farmId=all`), `plantingDrawerCalc` «saplings gone» («200 / 198 əd»). Full `npm run
test` 3328 / 3329, the one failure `plantingDrawerCalc` («ədəd» → «əd») fixed and its file re-run 20 / 20; `npm run e2e` 42 / 42.
Live run `scripts/parity/s3-bw/bw8h1-app.mjs` (out `bw8h1-app-1280.txt`, `-390.txt`). 1280: Quba groups and lines («MA-001 ·
02.09.2026 48 ₼/L 2,50 L», «Yolda qırıldı — 35 əd»), «Gübrə-dərman», «anbarı» 6 qeyd, the opening import of Əlcək («Quba Bağı
anbarı 0,50 ₼/əd 12 əd»), a refresh, Şamaxı «Anker» counted 0 → 3 («Sayım · 22.11.2026 — 3 əd»), «Bütün bağlar» (rows under their
farm, `farmId=all` on stock / batches / disposals / summary / field, the catalogue per farm), the Ziyan picker («Parsinka (stolba)
— anbarda 1 465 əd»), the «Tamamla» picker (5 batches with stock, none spent), Operator (no money, no write), Viewer, Mühasib, the
Aqronom redirected. Reads `?farmId&page&limit`, no `state`. 4xx: only the Operator's `GET /materials/catalog` 403 (intended,
caught: Q585). No overflow at 1280 or 390. At 390 the script's row clicks (lines, import, count) and the Ziyan option pick timed out
(script locators, not investigated: the session stopped at the owner's request); the 390 reads, roles and pickers printed.
Deviations: (1) a piece unit now shows its short «əd» (was the stored «ədəd») in the Anbar, the dialogs and the Ziyan picker, per
H1-1; the field-work picker still shows the mock's `unit` extra «ədəd» (BW8g reader); (2) `belowMinimum` / the row's
`unpricedBatchCount` are parsed and not shown (no Anbar element: the low-stock alert is P:14704-14712 per `wiki/prototype/Materials
Stock Logic.md:252`); (3) the disposal value pick has no reader on this tab (parsed only); (4) the «Sahədə işlək» group count on a
failed field read is hidden, the card «—»; (5) the record run (`VITE_CONTRACT_DRIFT_RECORD=true`, 10 files) printed no line for a
stock operation (it prints no `route` lines at all, gate item). Next sub-slice's first concern (BW8h2): the purchase body loses
`advance` (Q548 c: a `POST /v1/payments` after the purchase), the preview stays pending and the save no longer waits for it;
BulkPriceDialog joins name / unit / place itself (the BR-56 extras are now optional).

### BW8h2 - purchase drawer and bulk price (18 rows; drift #16, #17)

| #     | input / action                                                              | expected result                                                                                                                                                                                                                                                                                                                                                                                  | source                                                          | test  |
| ----- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | ----- |
| H2-1  | «Alış», Karbamid 50 kq × 1,20 ₼, Məsrəf, Nağd, Tapşıran, Ödəyən             | `POST /v1/purchases` body keys exactly `clientUuid, farmId, materialId, businessDate, quantityMilli, unitPrice, kind, payMethod, assignedById, paidById` (`50000`, `120`, `EXPENSE`, `CASH`); 201 parses (`retro`, `paidByUser`); toast with `docNo`                                                                                                                                             | openapi `CreatePurchaseRequestDTO`; `PurchaseDrawer.tsx:85-121` | H2-1  |
| H2-2  | Köçürmə; Nisyə with a supplier and a due date                               | `BANK_TRANSFER` with both persons; `CREDIT` with `partyId`, `dueDate`, `assignedById`, no `paidById`                                                                                                                                                                                                                                                                                             | openapi; R-26                                                   | H2-2  |
| H2-3  | «Köhnə qeyd» without a price                                                | `retro: true`, no `payMethod`, no persons, no `unitPrice`; 201 with `unitPrice: null`, `amount: null`                                                                                                                                                                                                                                                                                            | openapi (R-04); Q44 a                                           | H2-3  |
| H2-4  | the first POST fails after the mock wrote it; save again with the same form | the same `clientUuid` (key per body, `PurchaseDrawer.tsx:236-241`); one purchase                                                                                                                                                                                                                                                                                                                 | openapi «returns the purchase it created»                       | H2-4  |
| H2-5  | Nisyə with «Beh» 20 ₼ and its payer                                         | [superseded: owner Q548 a, built — `advance {amount, paidById}` inside the purchase body, no `/v1/payments`; the text after this is the old Q548 c plan] Q548 c: the purchase body without `advance`; on 201 `POST /v1/payments {clientUuid, farmId, direction: 'OUT', partyId, businessDate, amount: 2000, assignedById, paidById, targets: [{eventId: <purchase id>}]}`; one toast naming both | Q548; openapi `CreatePaymentRequestDTO`; drift #16              | H2-5  |
| H2-6  | the beh payment refused (409 `OVERDRAFT`) after the purchase saved          | the drawer closes; toast «MA-… yazıldı, beh yazılmadı: kassada kifayət qədər pul yoxdur» (new key az + en); no second purchase on retry                                                                                                                                                                                                                                                          | Q548 c                                                          | H2-6  |
| H2-7  | figures «Xərc», kassa line, overdraft box                                   | `POST /purchases/preview` still sent (#17 `pending`, BR-08); mock figures as today                                                                                                                                                                                                                                                                                                               | drift #17; AN-81                                                | H2-7  |
| H2-8  | the preview answers 404                                                     | «Xərc» and the kassa line «—», no overdraft box; save enabled once the form is complete (`PurchaseDrawer.tsx:320` no longer needs a fresh preview)                                                                                                                                                                                                                                               | Q455 note; BR-08                                                | H2-8  |
| H2-9  | save over the kassa; a past date whose later day would close below zero     | 409 `OVERDRAFT` → the overdraft text without a figure the backend did not send; 409 `HARD_CAP_RETRO` → the past-date text                                                                                                                                                                                                                                                                        | openapi 409; R-01                                               | H2-9  |
| H2-10 | a material switched off after the drawer opened                             | 422 `3.10.5-fk` on `materialId` → field error under «Material»                                                                                                                                                                                                                                                                                                                                   | openapi                                                         | H2-10 |
| H2-11 | «Ödəyən» without the «Pul verir» grant                                      | 403 `FORBIDDEN_SCOPE` rule `R-53` → field error under «Ödəyən» (BW8c4 refusal shape)                                                                                                                                                                                                                                                                                                             | `bw8c-parties-employees.md:151-152`                             | H2-11 |
| H2-12 | a date in the closed period                                                 | 423 `LOCKED` R-52 → the lock text                                                                                                                                                                                                                                                                                                                                                                | openapi 423                                                     | H2-12 |
| H2-13 | Mühasib, Viewer, Operator                                                   | no «Alış» (Accountant READ_EXPORT on MATERIALS)                                                                                                                                                                                                                                                                                                                                                  | `rbac-matrix.ts:165`                                            | H2-13 |
| H2-14 | «Toplu qiymət ver», Quba                                                    | `GET /v1/materials/batches?farmId=f1&unpriced=true…`; spent unpriced batches listed with «tam sərf olunub» (Q46 a); without the `lockedBy` extra no batch is blocked before save                                                                                                                                                                                                                 | Q46 a; AN-88                                                    | H2-14 |
| H2-15 | two prices, save                                                            | `POST /v1/price-overrides` keys exactly `clientUuid, farmId, items` (`items: [{batchId, unitPrice}]`); 201 array; toast count = rows answered; stock reads refresh                                                                                                                                                                                                                               | openapi; cmp M27; drift note section 5                          | H2-15 |
| H2-16 | a batch a work row used in a closed season                                  | 422 `R-07f` → Q547 a: a «Gecikmə səbəbi» field (3+ letters) appears; resend with `lateReason`; 201                                                                                                                                                                                                                                                                                               | openapi `lateReason`; cmp M28                                   | H2-16 |
| H2-17 | a batch spent in a closed period                                            | 423 `LOCKED` → lock text; the list refreshes (`usePriceOverridesMutation` 423)                                                                                                                                                                                                                                                                                                                   | `useMaterialsMutations.ts:55-61`; OWNER-QERARLAR-2 `:228`       | H2-17 |
| H2-18 | «Bütün bağlar»: «Alış» / «Toplu qiymət»                                     | asks for one farm as today; no request                                                                                                                                                                                                                                                                                                                                                           | Q47 b                                                           | H2-18 |

**BW8h2 built** (2026-12-01, against backend `main` `cdf4568`: `CreatePurchaseRequestDTO`, `PurchaseResponseDTO`,
`CreatePriceOverridesRequestDTO`, `PriceOverrideResponseDTO` re-read in `src/shared/api/openapi.gen.ts`; the key sets
equal the `82533ed` ones of section 2). Rows re-decided by the owner on 2026-11-30: **H2-5 / H2-6 per Q548 a** (not c):
the beh stays inside the credit purchase as `advance {amount, paidById}`, no `POST /v1/payments`; H2-5 tests the purchase
body with `advance` and no payment call, H2-6 the 409 `OVERDRAFT` of the whole purchase (beh text, nothing else
posted); the new key «beh yazılmadı» was not added. H2-16 per Q547 a (bulk price part; the tara type delete reason is
BW8h4). Tests `src/test/contractBW8h2.test.tsx` (27: H2-1 .. H2-18 plus the mock's own answers: H2-1 the mock DTO keys,
H2-2 two (bank / credit), H2-4 the mock replay, H2-5 the mock `advance` extra, H2-8 two (404 / a preview still on its
way), H2-9 two (OVERDRAFT / HARD_CAP_RETRO), H2-15 the mock body / array / replay / bare array refused, H2-16 the mock
422, the drift end state). First run on the old code 15 of 27 red; the 12 that held are «as today» rows (H2-4 UI and the mock
replay, H2-5 UI, H2-6, H2-7, H2-9 OVERDRAFT, H2-10 .. H2-13, H2-17, H2-18). After the red run only lint casts (`as unknown` on
asymmetric matchers) and prettier changed in the test file, no input or matcher. Drift: #16 `POST /v1/purchases`
`advance` (body) and #17 `POST /v1/purchases/preview` (route) re-tagged `pending` (BR-73, BR-08) and moved to the pending
block; deleting them first made 3 existing tests fail on the guard's 422 (`materials.test.tsx`: the two beh tests and
«R-52: a purchase with a beh …»); the route entry passes either way. `grep -c "slice: 'BW8h'"` 21 → 19.
Code: `purchaseSchema` = every `PurchaseResponseDTO` key (`satisfies Record<keyof …>`: `retro` for `isRetro`,
`paidByUser`, `updatedAt`) plus the BR-73 extra `advance`; `CreatePurchaseRequest` = `ApiBody<'/v1/purchases','post'>`
with `retro` optional (openapi `default: false` is generated as required) and the pending `advance`;
`PriceOverrideRequest` = `ApiBody<'/v1/price-overrides','post'>`, answer `PriceOverrideResponseDTO[]`. PurchaseDrawer:
the save waits only for a complete form and a fresh overdraft / beh answer, never for the preview itself; without a
preview answer the kassa line shows «—» (it was hidden); 409 `HARD_CAP_RETRO` shows its own text
(`materials.purchaseForm.errors.hardCapRetro`, az + en) in the form's danger box like OVERDRAFT. BulkPriceDialog: name and
unit from the stock row by `materialId` (label, unit short), place from the `place` extra else «{farm} anbarı»
(`materials.stock.storePlace`), the mock extras only as a fallback; body `{clientUuid, farmId, items}` with one
`clientUuid` per set of prices; toast count = rows answered; 422 R-07f shows «Gecikmə səbəbi» (`materials.bulkPrice.lateReason`
/ `lateReasonHint`, az + en), fewer than 3 letters is refused in the form (`validation.reasonTooShort`, no request),
the resend carries `lateReason` and the same `clientUuid`. Mock: the store keeps its shape (D-h1: `PurchaseRecord` with
`isRetro`, read by the finance mocks); `POST` / `GET /v1/purchases` answer the DTO via `purchaseView` (`updatedAt` =
`voidedAt ?? createdAt`, `paidByUser: false`, `advance` only on a beh); `POST /v1/price-overrides` reads the DTO body
(a bare array is 422), replays a `clientUuid` with its first answer, refuses a batch of another farm (`3.10.5-fk`),
answers the array 201, and refuses 422 rule `R-07f` `details {field: 'lateReason', seasonIds}` (as
`season-gate.service.ts:58`) for a batch with the new mock flag `closedSeasonIds`: seed Parsinka MA-004 (`bt-7`) carries
`sz-f1-alma-2025` (a mock fact for DoD 5: the seed's purchase date 2026-04-10 is after that season). Flipped tests: none
(`materials.test.tsx`, `contractBW8h1`, `contractBW8c4`, `finance.test.tsx`, `financeKassaRest`, `materialsImportIm3`,
`materialsStockLf5`, `registryCatalogRc6Readers`, `oa2PickerQuickAdd`, `registryStaffRs1Gaps`, `auFixReaders`,
`financeRequestButtons`, `apiContractBw8a`: 363 / 363 green unchanged). Live run `scripts/parity/s3-bw/bw8h2-app.mjs`
(out `bw8h2-app-1280.txt`, `-390.txt`), both widths: cash purchase MA-010 (body = the 10 DTO keys), credit with a 2 ₼ beh
MA-011 (body + `advance {amount, paidById}`, no `/payments` call, toast «Alış + beh 2 ₼ ödənildi»), retro MA-012 (7 keys,
«Xərc» 0 ₼ as the prototype); the Anbar Karbamid lines show the three new batches; bulk price rows «Karbamid Quba Bağı
anbarı · 50 kq», a priced Karbamid + Parsinka save got the intended 422 R-07f, the reason field, the resend with
`lateReason` and «2 qeydə qiymət verildi»; the Anbar and the «Tamamla» picker show the new prices; finance «Məsrəf» lists
MA-010 / MA-012, «Kassa» the beh ÖD-; «Bütün bağlar», Operator, Viewer, Mühasib: no «Alış» / «Toplu qiymət ver». 4xx:
only the intended 422 R-07f; no overflow. Deviations: (1) H2-6 re-decided by Q548 a (no second request, no «beh
yazılmadı» key); (2) the bulk price piece unit is the short «əd» (was the mock's «ədəd»), as BW8h1 deviation 1;
(3) the R-07f seed flag is a mock fact without a matching work row; (4) the mock still checks the batch refusals before the
423 lock (the backend holds the lock first, `price-override.service.ts:57-58`), pre-existing order kept; (5) the real
422 R-07f `details.seasonIds` are not shown (the field hint names no season). Next sub-slice's first concern (BW8h3):
the stocktake body needs `clientUuid` (one per open dialog) and its save still waits for the pending preview
(`StocktakeDialog`), the transfer stays on its pending routes (BR-57), and the opening import moves to
`POST /v1/imports/opening-stock` with the CSV header `Material;Miqdar;Qiymət (₼/vahid);Qeyd`.

### BW8h3 - stocktake, stock transfer, opening stock import (16 rows; drift #13, #18 .. #20)

| #     | input / action                                                                     | expected result                                                                                                                                                                                                                                                                              | source                                                       | test  |
| ----- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----- |
| H3-1  | «Sayım» Topaz, system 10 L, counted 8 L, reason «dağılıb»                          | `POST /v1/stocktakes` keys exactly `clientUuid, farmId, lines`; line `{materialId, systemMilli: 10000, countedMilli: 8000, reason}`; 201 parses; one `clientUuid` per open dialog                                                                                                            | openapi; cmp M29                                             | H3-1  |
| H3-2  | counted equal to the shown system figure                                           | no reason field (equality check, Q43 a); the line has no `reason` key                                                                                                                                                                                                                        | Q43 a; `schemas.ts:440-454`                                  | H3-2  |
| H3-3  | the first POST fails after the write; save again                                   | the same `clientUuid`; one stocktake                                                                                                                                                                                                                                                         | openapi «returns the stocktake it recorded»                  | H3-3  |
| H3-4  | the stock moved since the dialog read it                                           | 409 `STALE_UPDATE` → toast, reads refresh, the dialog shows the new system figure (as today)                                                                                                                                                                                                 | `useMaterialsMutations.ts:67-74`                             | H3-4  |
| H3-5  | a differing line whose reason the backend refuses                                  | 422 (R-12) → the reason field error                                                                                                                                                                                                                                                          | openapi; section 14 (details shape)                          | H3-5  |
| H3-6  | the difference text                                                                | `POST /stocktakes/preview` still sent (#20 `pending`, BR-08); its 404 → the difference text «—», the reason field per Q43 a, save allowed                                                                                                                                                    | drift #20; AN-85; Q455 note                                  | H3-6  |
| H3-7  | today in the closed period                                                         | 423 `LOCKED` → lock text                                                                                                                                                                                                                                                                     | openapi 423                                                  | H3-7  |
| H3-8  | «Transfer» 5 L Topaz Quba → Şamaxı                                                 | `POST /stock-transfers/preview` and `POST /stock-transfers` still sent (#18, #19 `pending`, BR-57 / BR-08); mock as today                                                                                                                                                                    | drift #18, #19; AN-86                                        | H3-8  |
| H3-9  | the preview 404; the write 404                                                     | split, value, debt «—», save allowed; the write's 404 → error toast «Anbarlararası köçürmə hələ backend-də yoxdur» (new key az + en), nothing moves                                                                                                                                          | Q494 a; BR-57                                                | H3-9  |
| H3-10 | «İmport» of a 3-row file, «Yoxla»                                                  | `POST /v1/imports/opening-stock` keys exactly `farmId, csv, dryRun` (`true`); `csv` = `Material;Miqdar;Qiymət (₼/vahid);Qeyd`, then the mapped rows in file order, `;` separated, quoted where needed; quantities to thousandths and prices to qəpik written with the decimal comma (Q187 a) | drift #13; `imports.constant.ts:40`; `importConfig.ts:33-39` | H3-10 |
| H3-11 | dry run `{dryRun: true, created: 2, skipped: [{line: 3, name, reason: 'EXISTS'}]}` | line 3 «DƏYİŞİKSİZ», lines 2 and 4 «YENİ»; counts 2 / 1; «Yaz» enabled                                                                                                                                                                                                                       | `ImportResultDTO`; Q160 b; BW8c2 C2-3                        | H3-11 |
| H3-12 | a material twice in the file                                                       | the second line `REPEATED` → skipped «faylda təkrar» (not an error any more)                                                                                                                                                                                                                 | `ImportSkipReason`; conflict 7                               | H3-12 |
| H3-13 | a line with an unknown material, one with «abc» as quantity, one with a bad price  | 422 `IM-rows` `details.errors[{line, column, message}]` → each line «XƏTA» with the app's text by column (Material: empty cell → «ad boşdur», else «kataloqda yoxdur»; Miqdar; Qiymət); the English message is not shown; «Yaz» disabled                                                     | `import.helper.ts:30-35`; Q160 b; AN-289                     | H3-13 |
| H3-14 | today in the closed period                                                         | 423 `LOCKED` → every row «XƏTA» with the lock text (the existing `LOCKED` code text)                                                                                                                                                                                                         | openapi 423; `schemas.ts:457-464`                            | H3-14 |
| H3-15 | «Yaz»                                                                              | the same body with `dryRun: false`; toast «{created} yeni, {skipped} ötürüldü» (skipped = the rows listed); stock reads refresh                                                                                                                                                              | openapi; `useMaterialsMutations.ts:132-139`                  | H3-15 |
| H3-16 | «Bütün bağlar»: Sayım, Transfer, İmport                                            | ask for one farm as today; no request                                                                                                                                                                                                                                                        | Q47 b                                                        | H3-16 |

**BW8h3 built** (2026-12-01, against backend `main` `cdf4568`; rows H3-1 .. H3-16 built). Contract re-check against
`82533ed`: `CreateStocktakeRequestDTO` / `StocktakeResponseDTO` keys unchanged (BE `stocktake.service.ts` only renamed
an internal call); `GET /v1/stocktakes` now answers `StocktakeSummaryResponseDTO` (`lineCount`, `differentLineCount`; not
read by the app); `ImportRequestDTO.csv` gained `maxLength` 102 400 (over it 422 `VALIDATION` on `csv`) and an import
refuses more than 20 000 data rows with 422 `IM-format`; the opening import gained a `Qiymət (₼/vahid)` refusal for a
line worth less than 1 qəpik or more than a value can hold (`lineValueInRange`, audit F-11); the header, `ImportResultDTO`
and the stock-transfer absence are unchanged. Section 14's open point is settled: the stocktake's missing reason is 422
rule `R-12` `details {materialId}`, the stale count 409 `STALE_UPDATE` rule `3.0.4-1` `details {materialId,
systemMilli}`; `differenceMilli` is counted − system, signed. Tests `src/test/contractBW8h3.test.tsx` (22: H3-1 .. H3-16
plus the mock's own answers: H3-1 the DTO keys and the refused bare body, H3-5 the mock's R-12, H3-6 two (404 / a preview
still on its way), H3-9 two (404 / on its way), H3-13 the mock's IM-rows / IM-format / 403, the drift end state). First run
on the old code 18 of 22 red; the 4 that held are «as today» rows (H3-2, H3-4, H3-8, H3-16). After the red run only
waits changed, no input or matcher: H3-9 waits for the «—» (the save is now enabled before the preview answers), H3-8
waits for the preview call before the save (it would close the dialog first). Drift: removed #13 `POST /v1/imports/stock`;
re-tagged `pending` #18 `POST /v1/stock-transfers` (BR-57), #19 `POST /v1/stock-transfers/preview` (BR-08 / BR-57), #20
`POST /v1/stocktakes/preview` (BR-08). All four are `route` entries, which the guard always passes: deleting them first
made no existing test red (`materials.test.tsx`, `materialsImportIm3`, `registryCatalogRc6Readers`, `apiContractBw8a`:
91 / 91 green). `grep -c "slice: 'BW8h'"` 19 → 15.
Code: `stocktakeSchema` = `StocktakeResponseDTO`; `StocktakeRequest` = `ApiBody<'/v1/stocktakes','post'>`; the dialog
keeps one `clientUuid` per open dialog, saves once the form is complete (never waits for the preview), shows «—» for a 404
preview (another failure keeps its error text), maps 422 R-12 to the reason field, toasts the lock / other refusals by
`useWriteErrorText` (the period-lock text names the farm and date) and picks the success text from the sign of the
answer's `differenceMilli`. The transfer stays on its pending routes; its save waits only for a complete form and a
preview that did not say «over the stock»; a 404 preview shows the split box with value and debt «—»; a 404 write toasts
`materials.transfer.errors.notOnBackend` (new, az + en) and moves nothing. The import posts `{farmId, csv, dryRun}` to
`POST /v1/imports/opening-stock` (`materialsApi.importOpeningStock`, `StockImportRequest` = `ApiBody`): the mapped rows
with a filled cell as the template CSV (`stockImportCsv`, `importConfig.ts`: header `Material;Miqdar;Qiymət
(₼/vahid);Qeyd`, a cell with `;` / `"` quoted, a number cell rounded to thousandths / qəpik per Q187 a and written with the
decimal comma, any other cell as typed); the preview lists the answer per line (BW8c2 `PartyImportDialog` pattern):
`skipped` → DƏYİŞİKSİZ (REPEATED with the note «faylda təkrar», new key `materials.import.skip.REPEATED`), a 422
`IM-rows` line → XƏTA with the app's text by column (Material: empty → «material adı boşdur», else «kataloqda yoxdur»;
Miqdar: a cell that is not a number → «rəqəm deyil», else «0-dan böyük»; Qiymət: not a number → «rəqəm deyil», else the
new range text; Qeyd → over 200; new keys `EMPTY_MATERIAL`, `PRICE_RANGE`, `NOTE_TOO_LONG`, `ROW`; `DUPLICATE_IN_FILE`
removed), a 423 → every line XƏTA with the LOCKED text; IM-format → `registry.importFormat`, 400 or 422 on `csv` →
`registry.importTooLarge`; the toast counts `created` and the `skipped` lines. Mock: `POST /v1/stocktakes` requires
`clientUuid`, replays it with its first answer, holds today to the lock (423), refuses R-12 / STALE_UPDATE as the
backend and answers the DTO (`shortfallValue` only for money roles); `POST /v1/imports/opening-stock` replaces
`/imports/stock` (`planOpeningStock`: the backend header, 20 000 rows, cell counts, the backend's number grammar, the
lock before the catalogue, the name key `nameKey`, IM-rows sorted by line, EXISTS / REPEATED; the CSV reader is the
parties mock's `csvRecords`, now exported); the store keeps its shape (D-h1: opening batches still `IMPORT` inside the
mock). New Q591 (the preview names a material as typed; Tövsiyəm c, built its interim a).
Flipped tests (same intent): `materials.test.tsx` «surplus and equal» (the body gains `clientUuid`), «the backend refuses a
differing line without a reason» (R-12 `details {materialId}` instead of a field path), «a failed preview says so … »
(the save is enabled: the caller's rule that a save never waits for a preview, BR-08); `materialsImportIm3` (10: the new
route and CSV bodies; the row-rules test: a repeat inside a broken file is no longer an error (H3-12, conflict 7), names
as typed (Q591), an empty name «material adı boşdur»; the header-off line lists all three broken cells),
`registryCatalogRc6Readers` I-7 (a switched-off material is a 422 IM-rows Material line), `contractBW8h2` drift count
(`toBeLessThanOrEqual(19)`). The HEAD copy of `materials.test.tsx` run on the new code failed exactly those three.
Full `npm run test` 3650 / 3650 (222 files); `npm run e2e` 42 / 42 (`e2e/materials.spec.ts` count and transfer cases
green on the pending transfer routes). Bundle app 682.8 → 683.8 / 690 KB, mock 295.1 → 295.5 / 300 KB gzip (no raise).
Code commit `87156da6`.
Live run `scripts/parity/s3-bw/bw8h3-app.mjs` (out `bw8h3-app-1280.txt`, `-390.txt`), both widths: «Sayım» Topaz 7,5 → 6 L
«dağılıb» (body `{clientUuid, farmId, lines}`, line with `reason`; toast «Əskik yazıldı…»; MA-001 2,50 → 1 L), an equal
count (no reason field, no `reason` key, «Sayım uyğundur»), «Transfer» 2 L to Şamaxı (pending preview and write, split
MA-001 1 L + MA-002 1 L, «100 ₼ borc»; Şamaxı shows two TR-001 lines), the import: a broken file (5 XƏTA lines with the app
texts, «Yaz — 0», the intended 422 IM-rows), a clean file with a quoted `;` note, a repeated line («DƏYİŞİKSİZ … faylda
təkrar»), `1 000,0004` / `0,805` sent as `1000` / `0,81`, «İmport: 3 yeni, 1 ötürüldü», the same file again (two
DƏYİŞİKSİZ); the Anbar lines («Quba Bağı anbarı — 3,50 əd», «7 ₼/əd 10 əd»), the finance Ziyan picker («Topaz 100 EC —
anbarda 4 L», «Anker — anbarda 3,50 əd»), the «Tamamla» picker, «Bütün bağlar», Operator, Viewer, Mühasib (no
«Sayım» / «Transfer» / «İmport»). 4xx: only the intended 422 IM-rows (with its browser console line «Failed to load
resource»). No overflow. Deviations: (1) the import preview shows names as typed (Q591); (2) a line repeated inside a file
that also has broken lines shows YENİ (the backend reports repeats only for a clean file); (3) the stocktake / transfer
404 paths are tested in Vitest only: the live mock serves both pending routes (Playwright cannot route past the MSW
service worker); (4) a stocktake shortage writes no finance Ziyan line in the mock (pre-existing; the live Ziyan journal
lists no Topaz line); (5) the field-work picker still shows the mock's «ədəd» (BW8g reader, as BW8h1 deviation 1).
Next sub-slice's first concern (BW8h4): the tara types move to `/v1/tara-types` (`TaraTypeResponseDTO` with `unitId`,
`updatedAt`): the create needs `clientUuid` and `unitId` (a «+ Yeni vahid» writes the unit first, Q495 a) and drops
`similarReason` (Q252 a), the edit is a `PATCH` with `updatedAt` (not `PUT`), the delete sends `farmId` and a `reason`
(3+, Q547 a) in the query and reads 200 with the row / 422 `3.7.5-tara-type-used` (the mock answers 204 / 409 today,
conflict 4).

### BW8h4 - tara types (17 rows; drift #1, #10, #12, #25 .. #27)

| #     | input / action                                                              | expected result                                                                                                                                                                                     | source                                            | test  |
| ----- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----- |
| H4-1  | Materiallar › Tara, Quba                                                    | `GET /v1/tara-types?farmId=f1&page=1&limit=100` (every page); `TaraTypeResponseDTO` rows parse; unit short from `unitId`; price for money roles, «—» otherwise (Q88 a)                              | drift #10; openapi                                | H4-1  |
| H4-2  | type row «bağda / kənarda»                                                  | the mock's BR-55 extras `inFarmMilli`, `outMilli` as today; absent → «—» (no sum of the balances)                                                                                                   | BR-55; Q455 note                                  | H4-2  |
| H4-3  | «Bütün bağlar» Tara                                                         | `farmId=all`; each type under its farm (D-h4); writes ask for one farm (`materials.tara.needFarm`)                                                                                                  | Q446 a; Q47 b                                     | H4-3  |
| H4-4  | «Yeni tara növü» «Plastik yeşik», ədəd, 3 ₼, life and note empty, opening 0 | `POST /v1/tara-types` keys exactly `clientUuid, farmId, name, unitId, price` (`300`); no `lifeYears`, `note`, `openingMilli`, `similarReason`; one `clientUuid` per open form; 201 → «əlavə edildi» | drift #25; openapi; Q252 a; recheck M8            | H4-4  |
| H4-5  | opening 50 with price 3; opening 50 with no price                           | `openingMilli: 50000`, `price: 300`; without a price → 422 `3.7.5-tara-opening` → field error under «İlkin qalıq» (new key az + en)                                                                 | openapi                                           | H4-5  |
| H4-6  | «+ Yeni vahid» «yeşik»; «ƏDƏD» beside the listed «ədəd»                     | `POST /v1/units` first, then the type with that `unitId` (Q495 a pattern); a refused type keeps the new unit; «ƏDƏD» takes the listed unit (Q95 a)                                                  | Q495 a; Q95 a                                     | H4-6  |
| H4-7  | a name the farm already has                                                 | 409 `DUPLICATE` (or 422 `3.10.5-unique`) → field error under «Ad»                                                                                                                                   | openapi                                           | H4-7  |
| H4-8  | a name like the material «Plastik yeşik (inventar)»                         | `POST /tara/types/preview` still sent (#26 `pending`, BR-08); its warning as today, no reason field (Q252 a); a 404 → no warning, unit options from the units list, the form usable                 | drift #26; Q252 a; BR-08                          | H4-8  |
| H4-9  | edit: price 3 → 4, note emptied                                             | `PATCH /v1/tara-types/{id}` keys `farmId, updatedAt, name, unitId, price, note` (`note: null`); no PUT; 200 → «yadda saxlanıldı»                                                                    | drift #27; openapi                                | H4-9  |
| H4-10 | edit a type with movements to another unit                                  | 422 `3.7.5-unit` → field error under «Vahid» (new key)                                                                                                                                              | openapi                                           | H4-10 |
| H4-11 | edit after another tab changed the type                                     | 409 `STALE_UPDATE` → toast, list refreshes                                                                                                                                                          | openapi                                           | H4-11 |
| H4-12 | «Deaktiv» on a type                                                         | `PATCH /v1/tara-types/{id} {farmId, updatedAt, active: false}`; «deaktiv edildi»; stale → 409 toast                                                                                                 | drift #12; P:11489-11491 per `TaraView.tsx:160`   | H4-12 |
| H4-13 | «Sil» on an unused type                                                     | Q547 a: the confirm asks a reason (3+); `DELETE /v1/tara-types/{id}?farmId=f1&reason=…`; 200 → «silindi», row gone                                                                                  | drift #1; openapi; Q547                           | H4-13 |
| H4-14 | «Sil» on a used type                                                        | with the mock's `hasReceipts` the toast before asking as today; without it the confirm → 422 `3.7.5-tara-type-used` → the same text `materials.tara.types.hasReceipts`                              | `TaraView.tsx:213-216`; cmp M9                    | H4-14 |
| H4-15 | life 0 or 60                                                                | field error before any request (1..50); empty → the key left out (PATCH: `lifeYears` not nullable)                                                                                                  | openapi                                           | H4-15 |
| H4-16 | Menecer; Mühasib, Viewer, Operator                                          | Menecer writes types; the others read only, no «Yeni», toggle, pencil or trash                                                                                                                      | openapi «Owner and manager»; `rbac-matrix.ts:165` | H4-16 |
| H4-17 | a type of a party-held balance switched off; «Qaytar» of it                 | the off type still shown on that return under its own name (Q97 a); its PATCH unchanged                                                                                                             | Q97 a                                             | H4-17 |

**BW8h4 built** (2026-12-01, against backend `main` `cdf4568`; rows H4-1 .. H4-17 built). Contract re-check against
`82533ed`: the tara-type DTOs gained only `@MaxCodePoints(120)` on `name` (no key change) and the money visibility moved
to `seesMoney(principal)`; the routes, keys and refusals of section 2 hold. Read in the BE code (`tara-type.service.ts`,
`tara-move.guard.ts`, `materials.constant.ts`): a taken name is 422 `3.10.5-unique` `details {field: 'name'}` (not the
409 DUPLICATE the draft named; openapi still lists 409 DUPLICATE, the app maps both to «Ad»); an opening stock without a
price is 422 `3.7.5-tara-opening` `details {field: 'price'}`, on a type with movements `{field: 'openingMilli'}`, on an
inactive type 422 `3.7.5-tara-inactive` `{field: 'active'}`; a unit change of a used type 422 `3.7.5-unit` `{field:
'unitId'}`; a used type's delete 422 `3.7.5-tara-type-used`; `lifeYears` absent on a create = 5 (`TARA_LIMIT
.lifeYearsDefault`; settles section 14's open point; the generated type marks it required because of `default: 5`, typed
optional as BW8h2 did for `retro`). `POST /v1/units` is for a caller who covers every farm only (D20). Tests
`src/test/contractBW8h4.test.tsx` (31: H4-1 .. H4-17 plus the mock's own answers — DTO keys and no `price` without
money, the clientUuid replay, the opening / unit / stale / delete refusals, life 0 / 51 — and the drift end state). First
run on the old code 30 of 31 red; the one that held is H4-3 «Bütün bağlar» delete asks for a farm (as today). After the
red run three test inputs changed, no matcher: H4-4 clears «Ömür» (the row says «life and note empty»; the form opens
with 5), the `bareList` stub answers through the mock pager (its meta lacked `totalCapped`), and the page wait reads the
foot note's fixed start (Şamaxı has its own terms). Drift: removed #1 `DELETE /v1/tara/types/{id}`, #10 `GET
/v1/tara/types`, #12 `PATCH /v1/tara/types/{id}`, #25 `POST /v1/tara/types`, #27 `PUT /v1/tara/types/{id}`; re-tagged
`pending` #26 `POST /v1/tara/types/preview` (BR-08). All six are `route` entries, which the guard always passes: deleting
them first made no existing test red (`materialsTaraTypes`, `materialsTaraTypeForm`, `apiContractBw8a`: 55 / 55 green).
`grep -c "slice: 'BW8h'"` 15 → 9.
Code: `taraApi` reads `/tara-types` with `apiAllPages` and joins the unit rows (`readUnits`, a 403 joins none);
`useTaraTypesQuery` names the unit by its short (`unitShort`, a piece «əd») and the farm from the BR-05 extra or the
session; the row shows the BR-55 `totalMilli` / `inFarmMilli` / `outMilli` or «—» (the app no longer sums in + out; the
mock now sends `totalMilli`, added to BR-55 in `docs/backend/REQUESTS-2026-12.md`). The type form reads the units from
«Reyestr › Vahidlər» by id (`unitOption`; edit keeps its own unit), writes a «+ Yeni vahid» first (`POST /v1/units {name,
shortName}` = the typed text; the select then holds it, so a refused type does not write it twice), takes a listed unit
for a text equal except for case (Q95 a), hides «+ Yeni vahid» for a writer who does not cover every farm (Q495 a), keeps
one `clientUuid` per open form, renders once the units answer and never waits for the preview (a fresh duplicate answer
still blocks; the similar warning shows only for the typed name, no reason field, Q252 a), checks life 1 .. 50 whole
(empty or ≤ 0 left out, Q592), sends `CreateTaraTypeRequestDTO` / `UpdateTaraTypeRequestDTO` (`price` / `note` null when
emptied on a PATCH) and maps 422 / 409 to «Ad», «Vahid», «İlkin qalıq» (new keys `unitLocked`, `lifeRange`,
`initRefused`); the `similar` text lost its «write a reason» sentence and `similarPlaceholder` is gone. The toggle is a
`PATCH {farmId, updatedAt, active}`; the edit reads the row as last read (a save after a 409 toast and re-read goes
through); the delete confirm asks «Silmə səbəbi» (3+, Q547 a, new keys `deleteReason`, `deleteReasonPlaceholder`) and
toasts `hasReceipts` on 422 `3.7.5-tara-type-used`. Mock: `GET /v1/tara-types` (DTO + BR-55 extras, BR-05 `farmName` on
`farmId=all`, no `price` key without money), `POST` (replay, scope 403, name, unit 3.10.5-fk, opening rules, lock 423,
3.10.5-unique), `PATCH` (404 of another farm, lock, 3.7.5-unit, opening rules, 409 STALE_UPDATE, unique), `DELETE`
(reason 3 .. 200, 422 used, 200 with the row) replace the `/tara/types` writes and list; the store keeps its unit text
(D-h1) and gains optional `createdAt` / `updatedAt`; the type preview no longer lists units.
Flipped tests (same intent unless named): `materialsTaraTypes` I-1 (the unit short «əd»), I-16 and I-22 (the new
route); `materialsTaraTypeForm` I-1 and the edit test (option values are unit ids, a system unit by its short), I-13 (the
route), I-6 (intent changed by owner Q252 a, «Tövsiyəm» a built: a warning without a reason field), I-10 / I-14 (the type
is switched on first: the backend refuses an opening stock on an inactive type, 3.7.5-tara-inactive; the intent «an edit
takes an opening stock» stays); `materialsTaraBalance` I-14, G-14 («harada nə qədər» reads the type's unit short);
`materialsTaraCount` I-14 .. I-16 (the delete types the reason, Q547 a); `contractBW8h3` drift count (≤ 15). The HEAD
copies run on the new code failed exactly those 12 tests. Full `npm run test` 3681 / 3681 (223 files); `npm run e2e`
42 / 42. Bundle app 683.8 → 685.0 / 690 KB, mock 295.5 → 296.1 / 300 KB gzip (no raise). Code commit `3417bc71`.
Live run `scripts/parity/s3-bw/bw8h4-app.mjs` (out `bw8h4-app-1280.txt`, `-390.txt`), both widths: the Quba rows
(«Plastik yeşik 78 əd bağda 43 · kənarda 35 3 ₼»), a new «Plastik qutu» (body `{clientUuid, farmId, name, price,
unitId}`), «Yeni yeşik» with «+ Yeni vahid» «yeşik» and opening 10 (`POST /v1/units` then the type with that `unitId`,
`openingMilli` 10000; its row «10 yeşik», its journal line «İlkin qalıq», «harada nə qədər» «cəmi 10 yeşik · 1 yer»),
«ƏDƏD» → `unit-piece` and no unit write, «bim» (preview duplicate, save off), «Anker qutusu» (the warning, no reason
box), life 60 (field error, no request), the «Taxta palet» edit (PATCH keys `farmId, lifeYears, name, note, price,
unitId, updatedAt`, `note: null`), «Plastik yeşik» → kq (the intended 422 `3.7.5-unit` under «Vahid»), «Bim» off and on
(PATCH `{active, farmId, updatedAt}`, the second with the new stamp), «Plastik yeşik» delete (the «qəbzlər var» toast, no
request), «Köhnə səbət» delete (confirm off until the reason, `?farmId=f1&reason=səhv yaradılıb`, row gone); the readers:
«Yeni tara qəbzi» type select and the journal type filter list the new types, the finance «Yeni gəlir» tara lines list
them, «Reyestr › Vahidlər» lists «yeşik»; Şamaxı, «Bütün bağlar» («Plastik yeşik · Quba Bağı», the pencil asks for a
farm), Menecer (writes), Operator (prices «—», no write control), Viewer, Mühasib (no write control). 4xx: only the
intended 422 `3.7.5-unit` (with its console line «Failed to load resource»). No overflow. Deviations: (1) the type rows
and «harada nə qədər» read the unit short «əd» while the balance block, the receipt form's balance line and the journal
still read the mock's text «ədəd» (BW8h5 / BW8h6 move them to `unitId`); (2) H4-15: life 0 (or empty) leaves the key out
as the prototype's «≤ 0 → 5» (P:11720) instead of the draft's field error, and on an edit keeps the stored life (Q592);
(3) an opening stock on an inactive type is refused by the backend with no field of the form: a generic toast; (4) the
journal still labels the opening receipt «Sayım» (the mock store's kind; the OPENING chip is H5-9); (5) 409 DUPLICATE is
mapped to the name field although the backend code answers a taken name with 422 (openapi lists the 409; kept per H4-7).
New Q592 (life 0; Tövsiyəm a, built a).
Next sub-slice's first concern (BW8h5): the balance read becomes paged flat rows (`GET /v1/tara/balances` `{typeId,
typeName, unitId, partyId, partyName, balanceMilli}`, grouped by place in the order sent, no app sum), `/tara/types/{id}
/places` goes to `balances?typeId=`, the journal moves to `GET /v1/tara-moves` (enum kinds with an OPENING chip, `docNo`,
pages of 30 under `limit ≤ 100`, no `q`: Q546 a filters the loaded rows), and the summary, transfers and receipt detail
stay on pending routes (BR-55); the unit texts of those readers then follow `unitId` (deviation 1).

### BW8h5 - tara balance, places, inter-farm block, journal (17 rows; drift #6 .. #9, #11)

| #     | input / action                                                  | expected result                                                                                                                                                                                                                                    | source                                      | test  |
| ----- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ----- |
| H5-1  | «Balans — kimdə nə var», Quba                                   | `GET /v1/tara/balances?farmId=f1&page=1&limit=100` (every page); flat rows grouped by place in the order sent (the store first, then parties); per place its types with `balanceMilli`; no app sum                                                 | openapi; cmp M7                             | H5-1  |
| H5-2  | the line «bağda N · kənarda M · K tərəf» and the location count | from `GET /tara/summary?farmId=f1` (#8 `pending`, BR-55 extras); its 404 → «—»; the place total of a group = the mock's row extra or «—»                                                                                                           | drift #8; Q455 note                         | H5-2  |
| H5-3  | a party holding tara 45 days, `cfgTaraDays` 30                  | age, amber «qayıtmır» and the batch lines from the mock's BR-52 row extras; absent → no age text, no amber, no batch lines                                                                                                                         | BR-52; recheck M6                           | H5-3  |
| H5-4  | a party with an open deposit                                    | the deposit line from the BR-50 row extra (money roles); absent → no line                                                                                                                                                                          | BR-50; Q460 a                               | H5-4  |
| H5-5  | «Bütün bağlar» balance                                          | `farmId=all`; «{farms}-dan» from the BR-05 extra `sourceFarms`, absent → not shown                                                                                                                                                                 | Q446 a; BR-05                               | H5-5  |
| H5-6  | type row › «harada nə qədər»                                    | `GET /v1/tara/balances?farmId=f1&typeId=t1…` (no `/places`); rows as sent; header total from the summary extra or «—»; row count = rows shown                                                                                                      | drift #11; openapi `typeId`                 | H5-6  |
| H5-7  | «Bağlararası köçürmə» block                                     | `GET /tara/transfers` still sent (#9 `pending`, BR-55); mock rows as today; a 404 → the block hidden, the rest renders (`TaraView.tsx:79`)                                                                                                         | drift #9                                    | H5-7  |
| H5-8  | «Qaytar» on an inter-farm row                                   | opens the receipt form as «köçürmə» to the owner farm with its type (write in H6-6)                                                                                                                                                                | `TaraView.tsx:111-125`                      | H5-8  |
| H5-9  | Jurnal, Quba                                                    | `GET /v1/tara-moves?farmId=f1&page=1&limit=30`; rows `TaraMoveResponseDTO`; the number shown is `docNo`; kind chip by the enum (az / en), OPENING «İlkin qalıq» (new key)                                                                          | drift #6; D-h6; cmp M3                      | H5-9  |
| H5-10 | filter «Göndərmə», type, from / to                              | `kind=SHIP`, `typeId`, `from`, `to` on the same read; reset → none                                                                                                                                                                                 | openapi                                     | H5-10 |
| H5-11 | «Daha çox göstər» twice                                         | `page=2`, then `page=3` appended (`limit` stays 30, never above 100)                                                                                                                                                                               | openapi `limit ≤100`; `TaraJournal.tsx:363` | H5-11 |
| H5-12 | counter «{shown} / {total}», «heç nə tapılmadı»                 | `matched` = the filtered read's `meta.total`; `total` = `meta.total` of the unfiltered read (`limit=1`); «none» vs «no match» as today                                                                                                             | `TaraJournal.tsx:189`, `:272`               | H5-12 |
| H5-13 | search «Bakı»                                                   | [superseded: owner Q546 b, built — `q` sent trimmed, a refusal by name shows `searchRefused`] Q546 a: no `q` on the wire; the loaded rows filtered by the joined party / type / note text; a hint that the search covers the loaded rows (new key) | Q546; BR-55                                 | H5-13 |
| H5-14 | a journal row › detail                                          | `GET /tara/receipts/{id}` (move id) still sent (#7 `pending`, BR-55); its 404 → the detail from the row (kind, date, type, qty, from / to, reason, money keys); «Kim», value and the money record «—»                                              | drift #7; Q494 a                            | H5-14 |
| H5-15 | columns «Haradan → Hara», «Depozit»                             | labels joined by kind: farms from the session, parties from the farm's parties read (switched-off ones too), a deleted party «—»; the deposit from the BR-50 row extra, else «—»                                                                   | cmp M14; D-h4                               | H5-15 |
| H5-16 | an inter-farm return row                                        | «Qaytarma» from the mock's BR-55 extra `ret`; without it «Köçürmə»                                                                                                                                                                                 | BR-55; `TaraJournal.tsx:58`, `:330`         | H5-16 |
| H5-17 | Operator, Viewer                                                | read the tabs; money keys absent → price, amount, deposit «—» (Q88 a); no write buttons                                                                                                                                                            | openapi; Q88 a                              | H5-17 |

**BW8h5 built** (2026-12-01, against backend `main` `cdf4568`; rows H5-1 .. H5-17 built). Contract re-check against
`82533ed`: `GET /v1/tara/balances` (`page, limit ≤ 100, farmId*, typeId`; flat `TaraBalanceResponseDTO {typeId,
typeName, unitId, partyId|null, partyName|null, balanceMilli}`, zero balances left out, by type name, the store first,
then the parties by name; `BE:tara-read.repo.ts`) and `GET /v1/tara-moves` (`page, limit ≤ 100, farmId*, kind, typeId,
from, to`, no `q`; `TaraMoveResponseDTO` with `docNo`, `isRetro`, money keys left out without the finance read; the
farm's own moves and the transfers into it, newest first by `business_date, created_at, id`; `BE:tara-move.repo.ts`,
`tara.converter.ts`) hold as section 2 wrote them; no `GET /v1/tara-moves/{id}` exists (the detail stays pending). Q546
was re-decided b (2026-11-30): the search SENDS `q` (built, «Built: b» on Q546), not the draft's a.
Tests `src/test/contractBW8h5.test.tsx` (29: H5-1 .. H5-17 plus the mock's own answers — DTO keys, backend order,
money keys only for money roles, `limit` 101 refused — one live-run row and the drift end state). First run on the old
code 22 of 28 red; the 6 that held were H5-2 (the sums the old mock already sent), H5-3 (amber), H5-5 («Bütün bağlar»
owning farms), H5-12 (no receipt), H5-16 («Qaytarma»), H5-17 (Operator). After the red run three test inputs changed,
no row intent: the text helper reads every whitespace (the money's no-break space), the H5-10 reset check accepts the
cached unfiltered page, and H5-6 «a type at zero» follows deviation 2. Drift: removed #6 `GET /v1/tara/receipts` and
#11 `GET /v1/tara/types/{id}/places` (both `route`: deleting them first made no existing test red, 82 / 82); re-tagged
`pending` BR-55 #7 `GET /v1/tara/receipts/{id}`, #8 `GET /v1/tara/summary`, #9 `GET /v1/tara/transfers` (route); added
`pending` `GET /v1/tara-moves` `q` (`query`, BR-55, Q546 b): removed for a check, the H5-13 search test went red on the
guard's 422, restored. `grep -c "slice: 'BW8h'"` 9 → 4 (#21 .. #24, BW8h6).
Code: `taraApi.balances` reads every page of `/tara/balances` (`typeId` for «harada»); `groupTaraPlaces` groups the
rows by place in the order sent (the store `f:{farmId}`, a party by id; its `location` stays `p:{name}` for the receipt
form until BW8h6); the place total, ages, batches, deposit and owning farms come from the row extras (BR-55
`placeTotalMilli`, BR-52 `ageDays` / `isWarn` / `batchCount` / `batches` / `placeAgeDays` / `placeAgeTypeCount` /
`placeIsWarn`, BR-50 `deposit`, BR-05 `farmId` / `sourceFarms`), «—» or nothing without them; the units of the
balance, «harada», the inter-farm block and the journal follow `unitId` through the types read («əd», closing BW8h4
deviation 1; the place total keeps the prototype's «ədəd» text, P:11562); the type filter lists the types read's
types that have a row. The sums «Bizdə · Kənarda — N tərəfdə» come from the pending summary passed down by the view
(a second summary observer refetched an errored read on mount and unmounted the block in a loop); a summary 404 reads
«—» and the block renders; a transfers 404 hides the block; other failures keep their error box. The journal reads
`/tara-moves` page by page (`useQueries`, 30 a page, a filter change keeps the page count, «Daha çox» reads only the
next page), maps the enum to the app's kind keys (OPENING «İlkin qalıq», new key; `LEFT` is the mock's pending «qaldı»
kind, BR-51), shows `docNo`, joins the type (the farm's types, else the receiving type of a transfer in, else the
user's other farms' types — read only when a row needs them), the farms (session) and the party (BR-55 `partyName`,
else the farm's parties incl. switched-off, read only when a row lacks the name), places by kind (P:11587); the
counter's total is `meta.total` of `GET /v1/tara-moves?farmId=all&page=1&limit=1` (every receipt of the user's farms,
P:11757; «—» without it); a refusal of `q` by name shows `materials.tara.journal.searchRefused` in place of the rows.
The detail stays `GET /tara/receipts/{move id}`; its 404 shows the row with «Dəyər —», «Yazan —». Mock: `GET
/v1/tara/balances` paged flat rows plus the extras; `GET /v1/tara-moves` paged DTO rows plus `partyName`, `ret`,
`deposit` (money roles), `q` filter kept (pending); `/tara/receipts` list and `/tara/types/:id/places` deleted; summary
gains the BR-55 totals; transfers answer `unitId` (and `typeId` on the out rows); the store keeps its shape (an
`opening` flag marks the type's opening stock as OPENING).
Flipped tests (same intent unless named): `materialsTaraBalance` I-1 (the backend's place order: Aaf, Bakı, Fermer by
name instead of by quantity; H5-1), I-4 .. I-6 and I-11 (the unit short «əd»; I-11's order is the backend's, the same
here); `materialsTaraJournal` I-1, I-14 .. I-17 («əd»), I-20 (the failed read stubs `/v1/tara-moves`), G-20
(`taraApi.moves`); `materialsTaraInterfarm` B-1 .. B-11, R-1 («əd»); `materialsTaraDepositBw3b` (the open deposit from
the flat rows' `deposit`); `registrySettingsRs4a` tara warning reader (flat party rows); `contractBW8h4` drift count
(≤ 9). Full `npm run test` 3710 / 3710 (224 files); `npm run e2e` 42 / 42. Bundle app 685.0 → 686.2 / 690 KB, mock
296.1 → 296.5 / 300 KB gzip (no raise). Code commit `37d82a4f`.
Live run `scripts/parity/s3-bw/bw8h5-app.mjs` (out `bw8h5-app-1280.txt`, `-390.txt`), both widths: Quba inter-farm
rows («Bim Şamaxı Bağı-dan köçürülüb 55 əd Qaytar»), the sums «Bizdə 684 · Kənarda 48 — 3 tərəfdə», the places (Quba
684 ədəd · 3 növ, Aaf, Bakı «118 gündür kənarda · açıq depozit 90 ₼», Fermer), the type filter, the Bakı and Quba
details, «harada» Plastik yeşik «cəmi 78 əd · 2 yer» and Köhnə səbət «0 əd · 1 yer»; the journal (counter «20 / 34
qəbz», `kind=SHIP`, `typeId`, `from` / `to`, `q=Bakı` → 3 rows, `kind=OPENING` → «Filtrə uyğun …»), the TA-011 and
TA-004 details; a «Göndərmə» 2 Plastik yeşik → Bakı written through the form (toast «TA-035 yazıldı»; then «Bizdə 682
· Kənarda 50», Bakı 37, the journal «21 / 35» with TA-035 first), a reload, the finance «Yeni gəlir» tara lines, the
warning days 200 in «Reyestr › Tənzimləmələr» (Bakı loses the amber), Şamaxı (TA-014 named «Taxta palet 1 əd»),
«Bütün bağlar» (owning farms, «Daha çox» → `page=2`, 34 / 34), Operator (no deposit, no value, «20 / 20»), Viewer,
Mühasib. 4xx: none (this slice has no intended refusal live); no console error; no overflow.
Deviations: (1) the place order is the backend's (by type name, then the store, then parties by name; the prototype
lists parties by quantity) — the app sorts nothing (H5-1); (2) «harada nə qədər» keeps the own store at 0 (P:11497,
owner rule «frontend logic first») when the backend leaves the zero row out: in one farm whose store has any balance
row, a missing store row is shown as 0 (the openapi says zero balances are left out; nothing is computed) — the
draft said «rows as sent»; (3) the «harada» header total is the type row's BR-55 `totalMilli` (the same figure the
draft placed in the summary); (4) the mock keeps the prototype's journal scope (a party receipt without an orchard
side shows in every farm the user reads, P:11578-11579, gate G-19); the backend lists `farm_id = X OR to_farm_id = X`
only; (5) the counter's total reads `farmId=all` (every farm of the user, P:11757), which the real backend may refuse
(BR-05) → «—»; (6) the refusal of `q` by name and the 404 paths of summary / transfers / detail are tested in Vitest
only (the live mock serves the pending routes); (7) the finance sale with tara lines was not written live (its tara
type list was checked; `financeIncomeTaraFc2` / `financeTaraBw3a` green).
Next sub-slice's first concern (BW8h6): every receipt kind moves to `/v1/tara-moves/{purchases,ships,returns,sales,
losses,counts,transfers}`; the form's places are still `f:` / `p:{name}` strings from the pending preview and the
balance «Qaytar» hands `p:{partyName}` — the per-kind bodies need `partyId` (the balance group already keys parties by
id), and the form's fallback without the preview (Q545) reads holders from `GET /v1/tara/balances?typeId`.

### BW8h6 - tara receipts per kind, deposit, count (18 rows; drift #21 .. #24)

| #     | input / action                                                          | expected result                                                                                                                                                                                                                                                                                                        | source                            | test  |
| ----- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----- |
| H6-1  | «Göndərmə» 20 Plastik yeşik to «Bakı Marketləri», note «avqust»         | `POST /v1/tara-moves/ships` keys exactly `clientUuid, farmId, typeId, businessDate, quantityMilli, partyId, reason` (`20000`); one `clientUuid` per open form; 201 → toast with `docNo`                                                                                                                                | openapi; cmp M2                   | H6-1  |
| H6-2  | «Geri qayıtma» 10 from a party into Quba                                | `/returns`, same keys; the party picked from those holding the type                                                                                                                                                                                                                                                    | openapi                           | H6-2  |
| H6-3  | «Satış» 5 to a buyer                                                    | `/sales`, same keys; no Məsrəf drawer, no expense (Z-07 b, BR-54, BW3a)                                                                                                                                                                                                                                                | Q453 b; BR-54                     | H6-3  |
| H6-4  | «İtki» 3 at the store, reason «qırıldı»; 2 at a party                   | `/losses` with `reason` (3+, required) and no `partyId`; at a party with `partyId`; toast «Ziyan yazıldı» (kind LOSS)                                                                                                                                                                                                  | openapi; cmp M13                  | H6-4  |
| H6-5  | «Köçürmə» 10 to Şamaxı                                                  | `/transfers {…, toFarmId: f2, toTypeId}` (Şamaxı's same-name type per Q89 a; absent when none, the backend makes one); 201                                                                                                                                                                                             | openapi; Q89 a                    | H6-5  |
| H6-6  | «Qaytar» from the inter-farm block                                      | `/transfers` to the owner farm with `toTypeId` = the owner's type; no `ret` key                                                                                                                                                                                                                                        | openapi; H5-16                    | H6-6  |
| H6-7  | «Alış» 100 with money on, Nağd                                          | Q544 a: `/purchases {clientUuid, farmId, typeId, businessDate, quantityMilli, unitPrice, payMethod: 'CASH', assignedById, paidById}`; credit: `payMethod: 'CREDIT', partyId, dueDate?`; toast with the TA- number (the CAPEX event shares it)                                                                          | openapi; cmp M12; Q544            | H6-7  |
| H6-8  | «Alış» with money off; Menecer's «Alış»                                 | Q544 a: `retro: true` with `unitPrice` = the type price, no persons; a type without a price → field error «Növün qiyməti yoxdur» before any request (new key); AN-301 asks the backend                                                                                                                                 | Q544; owner Q3                    | H6-8  |
| H6-9  | «Onlarda qaldı» without the income toggle                               | still `POST /tara/receipts` (#23 `pending`, BR-51) with today's body; mock as today; with the toggle → the Gəlir drawer (finance, BW8j)                                                                                                                                                                                | drift #23; recheck M4             | H6-9  |
| H6-10 | «Göndərmə» with a deposit 20 ₼ and «Qəbul edən»; «qayıt» with 10 ₼ back | Q543 a: `/ships` / `/returns` plus `depositQepik`, `depositPersonId` (new `pending` entries, BR-50); mock books the kassa as BW3b; a real 422 on those keys → toast «Depozit hələ backend-də yoxdur — depozitsiz yazın» (new key)                                                                                      | Q543; Q460 a; Q467                | H6-10 |
| H6-11 | a party returns Quba's tara with «Hara» = Şamaxı                        | Q549 a: `/returns {…, farmId: f1, toFarmId: f2}` (new `pending` entry, AN-300); mock lands it on Şamaxı's same-name type (Q91 a)                                                                                                                                                                                       | Q91 a; Q549                       | H6-11 |
| H6-12 | more than the place holds                                               | 409 `STOCK_INSUFFICIENT` → the over-balance field error without a number (no subtraction)                                                                                                                                                                                                                              | openapi; Q455 note                | H6-12 |
| H6-13 | a date before the type's latest move; an inactive type; a closed period | 422 `3.7.5-tara-backdate` → date field error (new key); `3.7.5-tara-inactive` → type field error; 423 → lock text                                                                                                                                                                                                      | openapi                           | H6-13 |
| H6-14 | the form's options and figures                                          | `POST /tara/receipts/preview` still sent (#24 `pending`, BR-08); mock as today; its 404 → Q545 a: types from `GET /v1/tara-types` (active), places from the farms and the farm's parties, holders from `GET /v1/tara/balances?typeId`, «var» = that row's `balanceMilli`; value, «sonra», over-check «—»; save enabled | drift #24; Q545; BR-08            | H6-14 |
| H6-15 | «Tara sayımı» at Quba store, «İndi neçə var?» 47, reason «sayıldı»      | `POST /v1/tara-moves/counts` keys exactly `clientUuid, farmId, typeId, countedMilli, reason` (no `partyId` at the store; a party place sends `partyId`, another farm's store sends that `farmId`); answer `quantityMilli < 0` → «Ziyan yazıldı»                                                                        | drift #21; openapi                | H6-15 |
| H6-16 | counted equal to the balance; a difference without a reason             | 422 `3.7.5-tara-count-same` → «Fərq yoxdur — qəbz yazılmadı.»; 422 `R-12` → reason field error                                                                                                                                                                                                                         | openapi                           | H6-16 |
| H6-17 | the count card's system figure and difference                           | `POST /tara/counts/preview` still sent (#22 `pending`, BR-08); its 404 → system figure from the balances row of that place and type (a pick), difference «—», the reason field shown, save enabled                                                                                                                     | drift #22; Q545                   | H6-17 |
| H6-18 | Mühasib, Viewer, Operator                                               | no «Qəbz yaz» / «Sayım»; Menecer writes moves without money or deposit fields (owner Q3, Q467 b)                                                                                                                                                                                                                       | openapi «Owner and manager»; Q467 | H6-18 |

**BW8h6 built** (2026-12-01, against backend `main` `cdf4568`; rows H6-1 .. H6-18 built). Contract re-check against
`82533ed` (`git diff 82533ed cdf4568 -- src/modules/materials` in the `zami` clone): no tara-move DTO key changed; the
services moved money visibility to `seesMoney(principal)`, a transfer into an archived farm is now refused (422,
`archivedFarm('toFarmId')`), and a tara value above `SUMMED_AMOUNT_MAX` is 422 `3.0.9-2`. Read in the BE code: 409
STOCK_INSUFFICIENT rule `3.7.5-tara-stock` `details {typeId, partyId, requestedMilli, availableMilli}`; 422
`3.7.5-tara-backdate` / `3.0.9-3` on `businessDate`, `3.10.5-fk` on `partyId`, `3.7.5-tara-count-same` on
`countedMilli`, `R-12` on `reason` (settles the section 14 point); a credit purchase needs `partyId` (422
`3.7.5-payment`), a ship / sale party is an active customer or supplier, a return / loss party any live party; every
party move and transfer needs an active type (`3.7.5-tara-inactive`). Owner decisions built: Q543 a (the deposit on
ships, sales and returns, pending BR-50; sales added: the form takes a deposit with a sale, P:11777), Q544 re-decided b
(the form unchanged: `unitPrice` = the type's price when it has one, a typed «Cəm məbləğ» → `totalQepik`, the switch off
or the Menecer → `noMoneyRecord: true`, pending BR-77 — replaces the draft's H6-7 / H6-8 `retro: true` and the «Növün
qiyməti yoxdur» error), Q545 a, Q549 a (new BR-83). Tests `src/test/contractBW8h6.test.tsx` (34: H6-1 .. H6-18 plus the
mock's own answers — the replay, 409 stock, backdate / inactive, count-same / R-12 — one live-run row and the drift end
state). First run on the old code 32 of 34 red; the 2 that held were H6-18 Mühasib / Operator (no write buttons, as
today). After the red run one test input changed, no row intent: H6-14 «Hara» compares with the farm's active customers
and suppliers read from the mock (the guessed list had a landowner). A row added after the live run (red on the HEAD
calc, then green): a party count moves the balance block's party figure. Drift: removed #21 `POST /v1/tara/counts`;
re-tagged `pending` #22 `POST /v1/tara/counts/preview` and #24 `POST /v1/tara/receipts/preview` (BR-08), #23 `POST
/v1/tara/receipts` («qaldı» only, BR-51) — all four `route`, which the guard always passes: deleting them first made no
existing test red (68 / 68). Added `pending` `body`: `ships`, `sales`, `returns` × `depositQepik`, `depositPersonId`
(BR-50), `returns` `toFarmId` (BR-83), `purchases` `totalQepik`, `noMoneyRecord` (BR-77); removed for a check (ships
`depositQepik`, returns `toFarmId`, purchases `noMoneyRecord`), H6-10 / H6-11 / H6-8 went red on the guard's 422,
restored. `grep -c "slice: 'BW8h'"` 4 → 0.
Code: `taraApi.createMove(body, clientUuid)` maps the form's draft per kind (`moveWire`: the farm whose store or type
moves — the `f:` side, else the active farm; a return is the active farm's, owner Q91 a — the party by id, `note` →
`reason`, deposit and `toFarmId` only when used, `toTypeId` only for the «Qaytar» link) and answers `{docNo, isLoss}`
from `TaraMoveResponseDTO`; «qaldı» keeps today's body on `/tara/receipts`. `createCount` sends `{clientUuid, farmId (the
place's farm), typeId, partyId?, countedMilli, reason}` and reads the signed difference from `quantityMilli`. Places are
`f:{farmId}` / `p:{partyId}` (the balance «Qaytar», the previews' options). The receipt form keeps one `clientUuid` per
open form, toasts the `docNo` (an alış with money «TA-NNN yazıldı · TA-NNN sərmayəyə düşdü»: the Sərmayə event shares the
number), shows 409 STOCK_INSUFFICIENT under «Say» («Balans çatmır — {yer}», new key `errors.overServer`), backdate under
«Tarix» (`errors.backdate`), inactive under «Tara növü» (`errors.inactive`), held until the draft changes (save off
meanwhile), and a whitelist refusal of a pending key by name as `materials.tara.move.refused.{deposit,toFarm,purchase}`;
a preview 404 is not asked again and `useTaraMoveFallback` builds the options from `GET /v1/tara-types` (active),
the session's farms, the farm's active customers and suppliers (`partyNamesQuery`) and the holders of
`GET /v1/tara/balances?typeId` («var» = that row; a place without a row 0, openapi «zero balances are left out»); value,
«sonra», the over and open-deposit checks are the backend's; save open. The count form does the same
(`useTaraCountFallback`: system figure from the balances row, difference «—», reason open, save on a typed figure) and
maps `3.7.5-tara-count-same` to «Fərq yoxdur — qəbz yazılmadı.» (closes) and `R-12` under the reason
(`count.reasonRefused`). Mock: `POST /v1/tara-moves/{ships,sales,returns,losses,transfers,purchases,counts}` (replay
by `clientUuid`, scope, type of the farm, inactive, future, backdate, party, transfer farm, period lock, 409 stock, the
deposit as BW3b incl. R-53 / R-26 / R-01, the purchase's finance-write guard and persons) write the store receipt and
answer the DTO; a transfer that takes back an earlier one is the store's `ret` (BR-55 extra), and such a return or a
party return of a switched-off type is allowed (owner Q97 a, new BR-84); the Sərmayə event takes the receipt's TA-
number; the previews name parties by id; `storeLoc` maps `p:{partyId}` to the store's `p:{name}` for the finance
callers too; a party count now moves the party's share in `taraCalc`; `/tara/counts` POST deleted.
Flipped tests (same intent): `materialsTaraReceiptForm` I-20 (the lock stub on `/tara-moves/ships`);
`materialsTaraReceiptMoney` I-10 ×2 (the Sərmayə number is the receipt's TA-035), G-4 (the direct call's money uses
`totalQepik`); `materialsTaraDepositBw3b` T-19 edge ×3 (the ships route; no deposit leaves `depositQepik` out), T-23
backend (the party by id, dated today: a past date is now a backdate refusal); `materialsTaraInterfarm` B-7 (the body
`toFarmId`, `toTypeId`, no `ret`), G-1 b (no `toTypeId`); `materialsTaraCount` I-3 / I-4, I-3 / I-5 / I-7 (the party
place `p:pty-c-01`), I-12 / I-13 (the counts route); `contractBW8h5` drift count (≤ 4). Full `npm run test` 3744 / 3744
(225 files, before the 8-line party-count fix of the mock calc; the 17 tara files re-ran green after it, 206 / 206);
`npm run e2e` 42 / 42. Bundle app 686.2 → 688.4 / 690 KB, mock 296.5 → 298.8 / 300 KB gzip (no raise). Code commit
`3ae175c1`.
Live run `scripts/parity/s3-bw/bw8h6-app.mjs` (out `bw8h6-app-1280.txt`, `-390.txt`), both widths: the Sahib on Quba
writes a ship 20 with a 20 ₼ deposit (`/ships` keys `businessDate, clientUuid, depositPersonId, depositQepik, farmId,
partyId, quantityMilli, reason, typeId`), a return 10 with 10 ₼ back, a sale 5, a loss at the store and at Bakı, a
transfer 10 to Şamaxı, the inter-farm «Qaytar» (`toTypeId`, no `ret`), a cash purchase («TA-042 yazıldı · TA-042
sərmayəyə düşdü»), a credit purchase with a typed 4 ₼ (`totalQepik`), a purchase with the switch off (`noMoneyRecord`),
«qaldı» without the toggle (`/tara/receipts`), a party return into Şamaxı (`toFarmId`), a store count +4 and a Bakı count
−1 («ziyana düşdü»); the readers after them: the balance (Quba 708, Bakı «açıq depozit 100 ₼ 39»), the inter-farm block,
the journal (TA-035 .. TA-048), «harada» (Quba 122, Bakı 39), the finance kassa rows «Tara depoziti — TA-035 · Bakı … +20
₼» and «— TA-036 … −10 ₼», the Sərmayə rows TA-042 (300 ₼ ödənilib) and TA-043 (4 ₼ veriləcək), the «Yeni gəlir» tara
lines, a reload (the in-browser mock reseeds), Şamaxı; the Menecer (no deposit field, no money switch: `/ships` without
the deposit keys, `/purchases` with `noMoneyRecord`), Operator, Viewer, Mühasib (no «Yeni tara qəbzi», no «Sayım»).
4xx: only the intended 422 `3.7.5-tara-backdate` of a loss dated 2026-01-05 (shown under «Tarix», with its console line
«Failed to load resource»). No overflow, no other console error.
Deviations: (1) H6-5 sends no `toTypeId` for a plain transfer: the backend's own rule picks the receiving farm's
same-name type (openapi `toTypeId` «Absent: its live type of the same name»), so the app copies no name match; only the
«Qaytar» link sends it; (2) H6-7 / H6-8 follow Q544 re-decided b, not the draft's Q544 a (`retro: true`, field error);
(3) H6-10: the deposit keys also ride on `/sales` (the form shows the deposit for a sale, P:11777; BR-50 extended); (4)
a credit purchase without a supplier stays possible (the form's «(istəyə bağlı)»), which the real backend refuses — new
Q593 (default a, built a; added to BR-77); (5) the mock still values a tara loss and a count shortfall at the catalogue
price in the Ziyan journal (conflict 6, section 6 said «no value»): the count note text says «dəyəri kataloq
qiymətindən» and the finance Ziyan readers are BW8j's; (6) the 3.0.9-3 future date is not mapped to a field (no row asks
it; the generic toast shows); (7) the live run's Ziyan list probe found no tara row by its selector (the Vitest rows
cover `db.writeOffs`), not verified live; (8) the fallback forms (preview 404) are tested in Vitest only (the live mock
serves both previews).

**BW8h group closed** (2026-12-01): `grep -c "slice: 'BW8h'" src/mocks/contractDrift.ts` = 0 (27 at the start: 11
removed — #1, #2, #4, #6, #10 .. #13, #21, #25, #27 —; 16 re-tagged `pending`: the draft's 15 plus #16 `advance`, which
owner Q548 a kept as a pending key, BR-73; besides those, BW8h added `pending` keys: Q546 `q`, and the BW8h6 nine of BR-50,
BR-83, BR-77). What stays
pending for BW8h's screens, each with its BR in `docs/backend/REQUESTS-2026-12.md`: the stock summary, `/materials/field`
and the field return / write-off (BR-56, BR-41), the purchase preview and beh (BR-08, BR-73), the stock transfer and its
preview (BR-57, BR-08), the stocktake preview (BR-08), the tara type preview (BR-08), the tara summary, inter-farm net,
receipt detail and journal `q` (BR-55), the tara receipt and count previews (BR-08), «qaldı» (BR-51), the deposit keys
(BR-50), the return into another farm (BR-83), the typed purchase total and the purchase without a money record (BR-77);
BR-84 (a return of a switched-off type) has no drift entry: it is a backend rule, not a key.
Next group's first concern (BW8j1, `docs/inventory/drafts/bw8j-finance-exports.md` J1-1 .. J1-20): the kassa moves to
`GET /v1/accounts/cash` and the cashbook `CashbookLineResponseDTO`; the mock's tara deposit rows («Tara depoziti — TA-NNN
· {tərəf}», booked by the BW8h6 `/tara-moves/ships|sales|returns` mock from `depositKassa`) must keep reaching the new
cashbook shape (pending BR-50), and BW8j4's sale `taraLines` / «qaldı» income `taraMove` keep calling the mock's
`taraMoveRefusal` / `writeTaraMove`, which now take a party as `p:{partyId}` or `p:{name}`.

Rows: H1 18, H2 18, H3 16, H4 17, H5 17, H6 18 = 104.

## 11. Verify (per sub-slice, then the slice)

1. Delete (or re-tag) the sub-slice's drift entries first and run its existing tests: the calls that still drift fail
   with the guard's 422; record the count; then build until green.
2. Record run with `VITE_CONTRACT_DRIFT_RECORD=true` over the materials, tara, finance (Ziyan, income tara), field-work
   (complete modal) and land (field materials) tests: no `[contract-drift]` line names a BW8h operation.
3. End state: `grep -c "slice: 'BW8h'" src/mocks/contractDrift.ts` = 0; `pending` +15 (+4 under Q543 a, +1 under
   Q549 a); removed 12; `apiContractBw8a.test.ts` green.
4. `npm run api:check` exit 0; `npm run typecheck` (every body `ApiBody<…>`: `clientUuid` on stocktake, price override,
   tara writes, type create; `updatedAt` on the type PATCH); `npm run i18n:check` (new keys: STOCKTAKE batch label,
   OPENING chip, beh not written, transfer not on the backend, import column texts, tara opening / unit / backdate /
   inactive / no price / deposit refused, search hint, delete and late-price reason fields); `npm run guards`.
5. The slice's own tests by hand; the hooks run the rest.
6. Own live run at 1280 / 390 (`npx vite`, new `scripts/parity/s3-bw/bw8h<n>-app.mjs`): Anbar (all groups, cards,
   search) for Quba and «Bütün bağlar»; purchase (cash, credit with beh, retro), bulk price, stocktake, transfer,
   import; Tara types (create, edit, toggle, delete), balance, places, inter-farm, journal (filters, pages, detail),
   every receipt kind, deposit, count; the finance Ziyan material picker and the field-work batch picker; network log:
   body keys = openapi sets (plus the `pending` routes and keys), no 4xx except intended refusals, no `CONTRACT`.
7. `npm run e2e` once before the gate (`e2e/materials.spec.ts`).

## 12. Open questions

- **Q543 - The tara deposit on the backend's ship / return.** Context: the app sends `depositQepik` and
  `depositPersonId` with a ship or return and books the kassa (BW3b, `TaraReceiptForm.tsx:234-235`); you made the
  deposit real money (Q460 a). Fact: `CreateTaraPartyMoveRequestDTO` has no deposit key (openapi; drift note
  `contractDrift.ts:715-717`), so with the deposit the real backend answers 422 on the whole receipt; BR-50 is filed.
  Choices: a) the field stays; a receipt without a deposit goes clean, one with a deposit carries the two keys (mock
  books it; real backend refuses with a clear toast «depozitsiz yazın»); b) the deposit field shows «tezliklə» until
  BR-50; c) the receipt is written without the deposit and the deposit as a separate kassa entry (`POST /v1/payments`,
  not atomic, and the open deposit per party is not kept anywhere). Tövsiyəm: a (your Q460 a keeps the feature; only a
  receipt that uses it waits for BR-50, nothing is lost silently).
- **Q544 - The tara «Alış» money block on the backend.** Context: the form writes the Sərmayə record from a typed
  «Cəm məbləğ» (else the value), «Nağd / Nisyə», and no money record when the toggle is off or for the Menecer (owner
  Q3) (`TaraReceiptForm.tsx:196-202`, `:237-249`; P:11632-11634, P:6244-6275 per the code). Fact: the backend's tara
  purchase always needs `unitPrice ≥ 1`, prices the amount itself, takes CASH / BANK_TRANSFER / CREDIT, and writes the
  CAPEX event for every purchase, «Köhnə qeyd» (`retro`) included (`tara-purchase.service.ts:88-125`). Choices: a) the
  block sends the type's unit price («Cəm məbləğ» shows the backend's amount after save, no typed total); «Nağd» →
  CASH, «Nisyə» → CREDIT; toggle off and the Menecer → `retro: true` (a Sərmayə record without cash); AN-301 asks the
  backend for the typed total and a purchase with no record; b) «Alış» keeps the pending route `/tara/receipts` with
  today's body until AN-301 (mock only); c) a «Qiymət (₼/vahid)» field replaces «Cəm məbləğ». Tövsiyəm: a (it works
  on the real backend today; the two gaps go to the backend instead of a frontend amount).
- **Q545 - The tara receipt and count forms when their preview is missing.** Context: both forms take their type list,
  «Haradan» / «Hara» options and balance line from the preview (`taraApi.ts:219-259`, `:295-301`); BR-08 says the form
  stays usable while a preview is missing (Q455 note). Fact: on the real backend the previews answer 404, so the forms
  would offer nothing. Choices: a) on a failed preview the options come from the backend reads (active types, the
  farm's parties, holders from `/v1/tara/balances?typeId`), «var» is that balance row, value / «sonra» / over-check
  «—», the backend refuses an over-quantity on save; b) the forms show «tezliklə» until the previews exist. Tövsiyəm:
  a (lists and picks are not calculations; b blocks every tara write on the real backend).
- **Q546 - The journal's text search.** Context: «Axtar» sends `q` (`taraApi.ts:387-397`, `TaraJournal.tsx:198`). Fact:
  `GET /v1/tara-moves` has no `q` (a 422 if sent) and rows carry ids, not names; BR-55 asks for both. Choices: a) no
  `q`; the search filters the loaded rows by the joined names and the note, with a hint that it covers the loaded
  rows; b) the search box shows «tezliklə» until BR-55; c) the app reads every page and filters. Tövsiyəm: a (the
  filters by kind / type / date stay on the backend; c can read thousands of rows on a phone).
- **Q547 - Reasons the backend requires and the prototype does not ask.** Context: the tara type delete confirm has no
  reason (`TaraView.tsx:202-250`, P:11739-11740 per the code); the bulk price dialog has none (`BulkPriceDialog.tsx`).
  Fact: `DELETE /v1/tara-types/{id}` needs `reason` (3+) in the query; `POST /v1/price-overrides` refuses a batch used
  in a closed season with 422 `R-07f` unless `lateReason` (3+) is sent (openapi; cmp M28). Choices: a) the confirm gets
  a reason field (3+), and the bulk price dialog shows a «Gecikmə səbəbi» field after a 422 R-07f; b) the app sends a
  fixed system text as the reason; c) the actions stay as today and fail on the real backend. Tövsiyəm: a (a reason the
  user writes is the audit trail the rule exists for; b would write the same text for every delete).
- **Q548 - The purchase beh («Beh» on a credit purchase).** Context: the drawer sends `advance {amount, paidById}` with
  a credit purchase (`PurchaseDrawer.tsx:104-110`, AN-83). Fact: `CreatePurchaseRequestDTO` has no `advance` (422 if
  sent); the BR file left it out («the frontend hides the field», `BACKEND_REQUESTS.md:805`); the backend's
  `POST /v1/payments` (OUT, `targets[{eventId}]`) pays part of a credit purchase. Choices: a) keep sending `advance`
  (mock), the real backend refuses the whole purchase when a beh is typed; b) the field shows «tezliklə» until AN-83;
  c) the purchase is written without `advance`, then the beh as a payment against it (two requests; if the second
  fails the purchase stands and the toast says the beh was not written). Tövsiyəm: c (it works on the real backend now
  with its own rules: overdraft, R-53; nothing is hidden).
- **Q549 - A party returns tara into another farm (your Q91 a).** Context: Q91 a lands such a return on the receiving
  farm's same-name type. Fact: `POST /v1/tara-moves/returns` writes into `farmId`'s own store only (no `toFarmId`,
  openapi). Choices: a) the app sends `toFarmId` (a new `pending` key, AN-300); the mock does it; the real backend
  refuses it with a clear toast; b) two requests: the return into the owner farm, then a transfer to the other farm
  (not atomic); c) «Hara» offers only the owner farm for a return until AN-300. Tövsiyəm: a (one transaction stays
  the backend's job, as in BW8f Q529 c; the common return to the owner farm is unaffected).

Not asked again (answered or settled): Q39 a, Q40 a, Q41 a, Q42 a, Q43 a, Q44 a, Q45 a, Q46 a, Q47 b, Q49 a, Q88 a,
Q89 a, Q90 a, Q91 a (the rule; Q549 asks only the transport), Q95 a, Q97 a, Q160 b, Q166 b, Q171 a, Q187 a, Q252 a,
Q399 a, Q406 a, Q453 b / Z-07 b, Q460 a, Q464 a .. Q467, Q494 a, Q495 a, Q512 a (D-h3), Q455 note (no frontend
arithmetic: H1-11, H2-8, H3-6, H5-2, H6-12, H6-14, H6-17).

## 13. Conflicts found

1. The Anbar tab waits for all five reads and shows one ErrorState if any fails (`StockView.tsx:189-201`); two of them
   (summary, field) have no backend route, so on the real backend the whole tab is an error (H1-11, H1-12).
2. The tara receipt and count forms get their option lists from previews the backend lacks (Q545); the purchase,
   stocktake, transfer and receipt saves wait for a fresh preview (`PurchaseDrawer.tsx:320`, `TaraReceiptForm.tsx:214`,
   `TaraCountForm.tsx:81`), against BR-08's «form usable».
3. The batch `state` key is sent by a field-work file (`fieldWorkApi.ts:132`) that the BW8g agent may be changing; the
   entry can go only when both callers stop (D-h5).
4. The mock answers the tara type delete with 204 and refuses a used type with 409 `STALE_UPDATE`
   (`handlers/tara.ts:1259-1263`); the backend answers 200 with the row and 422 `3.7.5-tara-type-used`.
5. The backend tara purchase always writes a CAPEX event, retro included; the app writes no money record with the toggle
   off and for the Menecer (owner Q3) (Q544).
6. The backend values a tara loss and a count shortfall at the residual (recheck M11, Z-07 b); the mock values them at
   the catalogue price (`handlers/tara.ts:1203`, `cmp-fieldwork.md:92` M11): the BW8h6 mock sends no value (Q465 a).
7. Import: the app treats a name twice in the file as an error (`DUPLICATE_IN_FILE`, `schemas.ts:463`); the backend
   skips it as `REPEATED`; the app's `QTY_NOT_NUMBER` / `QTY_NOT_POSITIVE` are one backend message on `Miqdar` (H3-12,
   H3-13).
8. Q171 a shows an opening batch without a date; the backend dates it today (`opening-stock-import.service.ts:67-70`)
   and keeps it first in FIFO by source (`stock.repo.ts:95`): the label keys on `source` OPENING, both hold (H1-7).
9. Backend `/materials/stock` lists never-received materials at 0 (cmp M18); Q399 a lists only materials that had a
   batch: solved by the batch read lookup, no new need beyond AN-276 (H1-4).
10. The purchase answer says `retro`, the tara move says `isRetro` (BR-56 asks one name; cmp M23).
11. `GET /v1/machines` (machine mirror) is declared with another shape and has no drift entry; left to BW8i (D-h2).
12. BW8c4 changes the R-53 refusal to 403 in the materials and tara mocks (`bw8c-parties-employees.md:151-152`); if
    BW8c4 has not run when BW8h2 starts, H2-11 tests the 422 shape of today and notes it.
13. The opening import depends on the shared `ImportModal` reading `ImportResultDTO` and the 422 list, which BW8c2
    builds for parties (C2-3 .. C2-7); if BW8c2 has not run, BW8h3 adapts the modal itself on the same rows.

## 14. Not verified

- Whether `material_batch_balances` lists spent batches when `unpriced` is absent (the SQL has no state filter,
  `stock.repo.ts:79-97`, but the view was not read): H1-4's «had a batch» lookup relies on it.
- Whether a batch's `unitPrice` already carries a late price (the price override) or stays null
  (`price-override.repo.ts:35` joins overrides for `priced`; the view's `unit_price` not read): H1-8 prefers the
  `effectivePrice` extra.
- The `details` shape of the stocktake's missing-reason 422 (R-12) and of the tara count's R-12.
- Whether `POST /v1/payments` `targets[].eventId` takes a material purchase's id (Q548 c): the description says «a
  purchase on credit», the id kind was not checked.
- The backend default of `lifeYears` when a tara type create leaves it out.
- Whether the real backend refuses `farmId=all` on `/materials/stock` and the tara reads with 422 (BR-05 says only 10
  routes accept it): the H1-2 error path is built for it.
- Which i18n keys exist for the tara refusals (`3.7.5-tara-*`, `R-12`) and the OPENING chip; only
  `materials.tara.types.hasReceipts` and `materials.tara.needFarm` were seen (`TaraView.tsx:168`, `:215`).
- The prototype was not opened for this draft; every P:line is taken from code comments, the questions and the cmp
  report. The wiki maps (`wiki/prototype/Materials Stock Logic.md`, `Materials Tara Logic.md`, `Materials Tara Modals
Logic.md`, `Materials Purchase Drawer Logic.md`, `Materials Stock Dialogs Logic.md`) were not read line by line.
- `bw8g-field-work-attendance.md` (being written) was not read; D-h5 may be claimed there too.
- `e2e/materials.spec.ts` was not read line by line; `src/mocks/tara.ts` and `src/mocks/materials.ts` seeds were not
  checked for an opening batch, a stocktake batch, a spent batch or an R-07f batch (DoD 5 may need seed rows).

## 15. BG5 fix round 1 (gate `docs/inventory/gates/bg5-materials-tara.md`)

Behaviour rows of the round 1 fixes (fix agent F5, 2026-12-02). F-n = gate finding G-n. Tests seen red before the code.

| row  | input / action                                                                                                               | expected                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | source                                                                                            | test                                                                               |
| ---- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| F-25 | teskilat@ on «Sezon Bağı» / bos@ on «Test Bağı» opens Tara (`GET /v1/tara-moves?farmId=f4 / f3`)                             | 200, journal of its own farm; «Bütün bağlar» of bos@ lists no receipt of the demo organisation; f1 for teskilat@ still 403 FORBIDDEN_SCOPE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | DoD 5; the backend scopes by organisation; other mocks read `user.farms` (`fieldWork.ts:368-371`) | `bg5FixTaraScope.test.ts`                                                          |
| F-18 | «Tara növü» › «Vahid» opened (new type, Sahib)                                                                               | «əd, dəst, kq, L, metr» (the five tara units, system by short Q346 b), then the active user units by creation, then «+ Yeni vahid əlavə et…»; never ha / t / ₼ / cərgə; an edited type keeps its own unit even outside the list                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | P:11714; P:6351-6358; `materials-tara-type-form.md` I-7                                           | `materialsTaraTypeForm.test.tsx` «F-18 …» (2), I-1 list updated                    |
| F-23 | Tara › «Balans — kimdə nə var»; a place opened; a type row's «harada nə qədər»                                               | places: the stores as sent, then the parties by total, largest first (`placeTotalMilli`; without it the sent quantities give the order, nothing shown); the place detail items by quantity; «harada» the stores first, then by quantity. Ends BW8h5 deviation (1)                                                                                                                                                                                                                                                                                                                                                                                                                                                | P:11536-11538, P:11550, P:11497-11498; `materials-tara-balance.md` I-7                            | `materialsTaraBalance.test.tsx` I-1, «F-23 …»; `contractBW8h5.test.tsx` H5-1, H5-2 |
| F-24 | Journal row of an OPENING move (a type created with an opening stock); kind filter opened; «Sayım» picked; the row opened    | chip «Sayım» (count tone), qty «10 (+10)» (counted = `countedMilli`, else the opening's own quantity), filter options the 8 kinds (no «İlkin qalıq»), «Sayım» sends `kind=COUNT` and lists the opening too (mock; pending BR-86), detail «Qəbz növü Sayım», «Sayım — fakt 10 əd», «Sayım — fərq +10 əd». Replaces D-h6 «İlkin qalıq»                                                                                                                                                                                                                                                                                                                                                                             | P:11732, P:11586, P:11587, P:3111-3113; `materials-tara-journal.md` I-4, I-15; BR-86              | `contractBW8h5.test.tsx` «H5-9 (G-24)», «H5-10 (G-24)»                             |
| F-9  | «Alış» drawer: Karbamid, Məsrəf, Nisyə, «Tapşırıq verən» picked, closed («Ləğv et», save or overlay), reopened               | material Karbamid, Tip Məsrəf, Ödəniş Nisyə, «Tapşırıq verən» / «Ödəyən» kept; Miqdar, Qiymət, Təchizatçı, Beh, due date empty; date today. Material and persons only on the same farm (ids are per farm); Tip and Ödəniş on any farm. Kept for the session (`useStockViewStore.purchase`, cleared at sign-out)                                                                                                                                                                                                                                                                                                                                                                                                  | P:16648; map `Materials Purchase Drawer Logic.md:34-37`, `:129-130`                               | `contractBW8h2.test.tsx` «F-9 …» (commit 4097788f)                                 |
| F-10 | Sayım Topaz (7,5 L): count 6,5 «dağılıb», save; the backend writes it and the answer is lost (500); count changed to 6, save | after the 500 «Sistemdə» is read again (6,5 L); the second save sends a new `clientUuid` with `countedMilli 6000, systemMilli 6500` and the stock ends at 6 L. The same count and reason sent again keep one key (H3-3 unchanged); the key is not on «Sistemdə»                                                                                                                                                                                                                                                                                                                                                                                                                                                  | P:14852-14868 (one save per count); purchase / transfer / bulk price key per body                 | `contractBW8h3.test.tsx` «F-10 …», H3-3                                            |
| F-11 | İmport: a clean dry run («Yaz — 2 qeyd»), then «Yaz» refused 422 `IM-rows` (line 3 «Miqdar») / 423 LOCKED                    | 422: toast «Heç nə yazılmadı: bu arada məlumat dəyişib — XƏTA sətirlərini düzəldin.», the preview lists line 3 XƏTA with the app's column text («miqdar 0-dan böyük olmalıdır»), counts «1 yeni · 0 · 1 xəta», «Yaz — 0 qeyd» grey, the modal stays. 423: every line XƏTA «bu günün tarixi bağlı dövrdədir» (the dry run's text), toast the farm-named lock text, «Yaz» grey. Another file text goes back to the normal dry run                                                                                                                                                                                                                                                                                  | P:9476-9483 (checks before the write); H3-13 / H3-14 texts                                        | `contractBW8h3.test.tsx` «F-11 …» (2), commit f0fc1fff                             |
| F-6  | A material whose farm stock is below its catalogue minimum (`belowMinimum: true` on the stock row)                           | the prototype raises the alert «{name} — anbar qalığı minimumdan aşağı» / «{farm}: qalıq {cur} {unit} < min {minQ} — alış planla» in the Xəbərdarlıqlar feed, its click opens Anbar with «Anbarda»; the Anbar tab itself shows no signal (P:14704-14712). The feed screen is not built (`/alerts` = `ModulePlaceholderPage`): the row is placed on that phase (`task_plan.md` BG5 «BG-follow: the min-stock alert»), not cut. Data on the contract: the feed's `GET /v1/alerts` kind `stock_below_min` (material, `inStockMilli`, `minMilli`; `api/openapi.json:53946`, `:54207-54231`), derived by the backend; the feed reads that kind, not a frontend rule over `belowMinimum` (gate BG5 G-39): no AN, no BR | P:14704-14712; map `Materials Stock Logic.md:252`; openapi `GET /v1/alerts` (`:31659`)            | none yet (no screen); the stock schema keeps the keys (`schemas.ts:69-72`)         |
| F-34 | Stocktake, Transfer, «Toplu qiymət ver» open: Escape; a click on the overlay                                                 | the dialog stays (as the prototype: gate A `proto-1280.txt` P5, B P2 / X3); stocktake and transfer close by «İmtina» only (confirm modals, no ×: `Modal.tsx:210`, gate G-38), the bulk price by «Ləğv et» / «Bağla» and its ×; a pending save still keeps it. The import modal is not changed: the shared `ImportModal` closes on Escape / outside by owner OQ-18 / OQ-24 (its own comment), used by every import; the orphan dialog already keeps itself open                                                                                                                                                                                                                                                   | P:4050 (`dismissible`), maps `Materials Stock Dialogs Logic.md` §1-§3                             | `contractBW8h3.test.tsx` «G-34: …» (3)                                             |

### Rows the build moved past (gate BG5 nits G-8, G-12, G-13, G-14, G-16, G-22, G-26; 2026-12-02)

The tables above keep the plan as written; where a row's text and the build differ, the build and this list win.

- G-12 (Q548): the owner answered **a** (`MORNING_QUESTIONS.md:2855`): the beh goes inside the purchase as
  `advance {amount, paidById}` (pending BR-73; `BACKEND_REQUESTS.md:805` is now «BR-73 Beh on a credit («nisyə») material
  purchase»). Superseded: H2-5 / H2-6 expected texts (marked in H2-5), §5 #16 «never sent: Q548 c», §6 «refuses
  `advance` … under Q548 c», §9 «AN-83 open, no BR yet … the frontend hides the field». The mock takes `advance`.
- G-13: H2-18 and H3-16 cite Q47 b «asks for one farm»; the rule that governs writes is OQ-2 c
  (`docs/OWNER_QUESTIONS_2026-11-03.md:11`): «Bütün bağlar» hides every write button and shows the hint (as
  `materials-stock-figures.md` I-14).
- G-14: H3-4 «409 STALE_UPDATE → toast»: the app shows a danger callout inside the dialog and no toast
  (`StocktakeDialog.tsx`, `staleFor`).
- G-16: H3-12 «a material twice»: a line repeats when material + quantity + price repeat («Anker;2;1» twice → the second
  DƏYİŞİKSİZ «faylda təkrar»; «anker;5;1» stays YENİ), as `schemas.ts` (stock import answer) says.
- G-8: H1-12 «empty with «—»»: the field group shows with no count (deviation (4) «hidden» is the same build); H1-4 /
  H1-7 / H1-11 / H1-18 cite old `StockView.tsx` lines (today `:335`, `:234-248`, `:196-210`, `:259-260`).
- G-22: H4-4 / H4-9 toasts are «{name} əlavə olundu» / «{name} yeniləndi» (as the prototype, P:11738, P:11736); H4-15:
  life 0 / '' are left out of the body (owner Q592 a), only 60 is the field error; H4-7: the backend answers a duplicate
  with 422 `3.10.5-unique`, not 409.
- G-26: H5-13 follows Q546 b (marked in the row); H5-1 / H5-6 «rows as sent» are replaced by F-23 (the prototype's
  order).

## 16. BG5 closeout (gate round 2 `bg5-materials-tara.md` «## Round 2», closeout agent C56, 2026-12-02)

Tests seen red on the round 2 code, green after.

| row  | input / action                                                                                                                                     | expected                                                                                                                                                                                                                     | source                                                                                  | test                                      |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------- |
| F-35 | teskilat@ (empty `farmIds`, holds Sezon / Böyük): a type on «Sezon Bağı», «Bütün bağlar» Tara; a party holding its tara with a deposit, «Qayıtma»  | the type row names «Sezon Bağı» (`farmName`, also the place labels, `sourceFarms`, inter-farm labels); the receipt preview and the return check sum the party's open deposit over the user's own orchards (5 ₼), not f1 / f2 | DoD 5; `land.ts:583`, `parties.ts:414` (farm name from the accounts' orchards); P:11628 | `bg56CloseoutScope.test.ts` «G-35: …» (2) |
| F-36 | Sayım Topaz 7,5 L: 6,5 «dağılıb», save; the backend writes it, the answer is lost (500); «Sistemdə» re-read 6,5 («Uyğundur»); save again unchanged | the retry sends the first `clientUuid` (the key is the count and the reason as typed, not whether they differ), so the backend answers the stocktake it recorded instead of writing a second, no-change one                  | P:14852-14868 (one save per count); openapi retry key (3.0.5)                           | `contractBW8h3.test.tsx` «F-36: …»        |
