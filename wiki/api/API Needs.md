---
type: api
updated: 2026-10-29
tags: [api, backend, api-needs]
---
# API Needs

Mirror of repo `docs/API_NEEDS.md` (the repo copy wins; update both in the same session). It lists what the frontend
needs from agri-api that the backend contract read so far does not provide: AN-0..AN-61, 62 rows, read 2026-10-28.

Rule: the UI follows the prototype, the data layer follows the backend contract. Each need is mocked in MSW
(`src/mocks/`) and marked in the Zod schema where it is used, so nothing is faked silently. A figure the backend does
not send is never computed in the frontend: it is shown as «tezliklə» ([[ComingSoon]]) or built against a mocked
endpoint, and recorded here. See [[Business Rules]] and [[Working Rules]].

Status values used by the repo file: `open` (all rows unless noted), `decided, backend change needed` (AN-1),
`decided (owner rule), backend change needed` (AN-11), `open - backend question` (AN-48), `open, built against the
mock (15d)` (AN-54). No row is closed yet.

How to read: «Mocked as» says what the app does today. Inferred field names stay inferred until `openapi.json`
exists (AN-0); every inferred name is also marked in the feature's `schemas.ts`.

Repo-file note: rows AN-53 and AN-54 contain `|` inside code (`DAILY | PIECE`, `CREW | EACH`, `WORK | TREE`), which
breaks their Markdown table cells in the repo copy. Here they are written with «or».

Sources: repo `docs/API_NEEDS.md`; gap codes `G-n` from `docs/design/REGISTRY_SPEC.md` section 4, `L-n` from
`LAND_SPEC.md`, `P-n` / `AN-new-n` from `PLANTINGS_SPEC.md` section 9, `F-n` from `FIELD_WORK_SPEC.md`; backend vault
`...\uploads\agri\CONVENTIONS.md`, `3.01-auth.md`, `3.10-registry.md`; gap report `...\hesabat\Backend vault analizi -
*.md`.

## Cross-cutting

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-0 | `openapi.json` (OpenAPI 3.1) from the backend repo, plus a dev API URL | types must be generated, not hand-written; field names in `schemas.ts` are inferred from DB column docs | prompt 0.4 | Zod schemas per feature | open |
| AN-1 | Refresh token in an httpOnly cookie (owner decision 2026-10-27): login and refresh return only `{ accessToken }` and set `Secure; HttpOnly; SameSite=Lax; Path=/v1/auth`; refresh rotates the cookie (reuse detection); logout clears it, is idempotent and is authorized by the cookie alone (no bearer, so it works with an expired access token); CORS with `Access-Control-Allow-Credentials: true` and an exact origin. Suggestion: refresh without a cookie answers 204 instead of 401, so the first visit logs no error | session must survive a reload without a readable token | 3.01 section 3.1.9, ADR 0004 | cookie emulated in `src/mocks/session.ts` | decided, backend change needed |
| AN-6 | Unread alert count endpoint (or field on `/auth/me`) | bell badge in the top bar | prototype L16667 | grey «–» placeholder, «tezliklə» (Q17) | open |
| AN-12 | Effective permissions for the current user (`GET /v1/roles` or on `/auth/me`) | hide write buttons by what the backend will allow instead of a copied matrix | G-17 | static matrix in `permissions.ts` | open |
| AN-25 | Global search endpoint (parties, parcels, document numbers) | top-bar search «Axtarış: müştəri, kvartal, sənəd №» | prototype top bar, VISUAL_DIFF.md | shown disabled, «tezliklə» (Q17) | open |

Consumers: [[Auth and Shell]] (AN-1, AN-6, AN-25), every module (AN-0, AN-12).

## Registry (AN-2..AN-11)

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-2 | `balance` (signed qepik, per party per farm) and a `hasMovements` flag on the party list and detail | balance column, Alacaq / Verəcək label, delete pre-check; the frontend must not sum transactions | G-6, G-8 | `Party.balance` in fixtures | open |
| AN-3 | Party related-records summary: counts and sums of sales, open credit, payments in; purchases, capex, payments out | detail dialog "related records" block | G-7 | not shown | open |
| AN-4 | Usage count per party before delete ("N records reference this party") | delete warning text | G-9 | not shown | open |
| AN-5 | Organisation-wide party list for "Bütün bağlar" (rows labelled `Name · Orchard`) | all-orchards view; list currently requires `farmId` | G-10 | notice instead of list | open |
| AN-7 | `sort` parameter on list endpoints | column sorting across pages (client sort would only sort the loaded page) | G-11 | fixed name order | open |
| AN-8 | Which columns `q` searches (name, phone, taxId, note, category, address?) | search placeholder promises "this list" | G-12 | mock searches all six | open |
| AN-9 | Registry CSV export (file response) and import with dry run | import / export toolbar | G-14, G-15 | toolbar not built | open |
| AN-10 | Text limits: name 120, address / taxId / note unlimited (owner 19.10) vs backend 200 for every text | form `maxLength` and backend 422 disagree | G-18, G-19 | frontend uses name 120 | open |
| AN-11 | Name uniqueness scope and normalisation: owner says unique per orchard across all party types with diacritics folded; backend is per (orchard, type) with only `İIı` folding | duplicate warning must match the backend's answer | G-1, G-2 | mock follows the owner rule | decided (owner rule), backend change needed |

Consumer: [[Registry]].

## Orchards and land (AN-13..AN-24)

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-13 | Planted / live tree count per parcel and per farm (plantings minus losses) | prototype «Ağac» means planted trees; backend `treeCount` is geometric capacity, so the UI labels it «tutum» | LAND_SPEC L-5 | column labelled capacity | open |
| AN-14 | `rowCount` (total rows) on the parcel list and card | rows column and card size line; the frontend must not sum `rowGroups` | LAND_SPEC 2.1 | `Parcel.rowCount` in the mock | open |
| AN-15 | Wizard dry run (`POST /v1/parcels?dryRun=true` or a preview route) returning area, trees, per-group trees and rule errors | prototype shows a live rollup while typing; the frontend must not compute it | LAND_SPEC L-6, 3.6 C8-C9 | no preview, server answer after save | open |
| AN-16 | `status` filter on `GET /v1/parcels` (ACTIVE / ARCHIVED) | archived section under the list | LAND_SPEC L-51 | mock filters by `status` | open |
| AN-17 | Linked-record check before deleting a parcel (count endpoint or 422), plus archive reason and who / when | prototype archives linked parcels with a reason and hard-deletes free ones | LAND_SPEC L-24, 3.3 | archive only, no reason, no hard delete | open |
| AN-18 | Schema of the 423 `LOCKED` impact `details` and the resolution DTO for parcel edits that touch plantings | edit-impact modal (clip / re-target / block) | LAND_SPEC L-23, 3.2 | 423 shown as a blocking message | open |
| AN-19 | Per-row (or per-range) plantings overlay on `/rows`: varieties, live count, losses | row list «Cərgələr → sort», row detail, sort finder | LAND_SPEC L-28, L-29, L-35 | group-level rows only | open |
| AN-20 | Confirm whether the parcel DTO returns a display label («4-cü kvartal») or only `position` | label after delete gaps and renumbering | LAND_SPEC L-21 | label formatted from `position` | open |
| AN-21 | Accept a row group without `lengthCm` when `treesPerRow` is given and derive the length server-side | prototype: empty length = auto | LAND_SPEC L-56 | length required in the form | open |
| AN-22 | Organisation-wide parcel list and fruit-group / org rollups | «Bütün bağlar» ledger and group header totals | LAND_SPEC L-40 (cf. AN-5) | notice instead of list; group headers without totals | open |
| AN-23 | `cfg_start_point` and `cfg_row_space` defaults in `/v1/farm-settings` | wizard defaults («Kənd tərəfi», 2,2 m) | LAND_SPEC L-46 | prototype defaults in the frontend | open |
| AN-24 | Tenure type on the parcel list and card (`tenure`) | Mülkiyyət column and badge without one request per parcel | LAND_SPEC 2.1 | `Parcel.tenure` in the mock | open |

Consumer: [[Orchards and Land]] (AN-13 and AN-19 also block [[Plantings and Seasons]] cells and the row map).

## Plantings and seasons (AN-26..AN-48)

AN-26..AN-44 are `PLANTINGS_SPEC.md` section 9 `AN-new-1..19` (AN-new-n = AN-(25 + n)).

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-26 | Planting dry run (`POST /v1/plantings?dryRun=true` or preview): selected rows, gross trees, area, per-row R-15 class (same / needCount / add / carve / clip / overCap with capacity and free space) | F1 live calc and banners (P-13, P-14) | AN-new-1, P:4976-5057 | not mocked; drawer shows server 409 / 422 after submit | open |
| AN-27 | Planting area (m²) on list / card | «Sahə» per planting (P-23) | AN-new-2, P:1094 | not shown | open |
| AN-28 | Current age / life stage / life % per planting, or owner drops it (№44) | accordion stage chip (P-21) | AN-new-3, P:1098-1099 | stored age at purchase only | open |
| AN-29 | Plantings summary per orchard (and per parcel): planted area, live trees, variety count | KPI row, list column (P-30, P-31, P-33) | AN-new-4, P:16479-16485 | KPI cards «tezliklə» (Q17) | open |
| AN-30 | Harvest this season per parcel (mature / young split) and orchard total | KPI, list, panel (P-32) | AN-new-5, P:16465 | KPI / list cells «tezliklə» (Q17) | open |
| AN-31 | Replant maximum (free space) for a loss | F5 «maksimum N» (C10) | AN-new-6, P:6566 | replant dialog without «maksimum N»; count defaults to the loss qty, backend clamps (422 `details.max`) | open |
| AN-32 | Sapling stock per product for an orchard (or confirm the materials endpoint) | F1 NEW mode (P-6) | AN-new-7, P:5050-5056 | NEW mode card «tezliklə» (Q17) | open |
| AN-33 | «Digər sort…» flow: create variety + planting in one call, or confirm two calls | P-12 | AN-new-8, S5:79 | «Digər sort…» hidden | open |
| AN-34 | Error code / details for rejected carve-outs | P-16 | AN-new-9, S5:68 | generic error | open |
| AN-35 | Auto «yeri doldurulub» when a planting fully covers a loss, or drop it | P-19 | AN-new-10, P:13349-13358 | not built | open |
| AN-36 | Tree move between parcels (not a loss) | P-25 | AN-new-11, P:13446-13477 | «Başqa yerə köçürmə» «tezliklə» (Q17) | open |
| AN-37 | Loss reason catalogue per orchard | P-26 | AN-new-12, P:7026 | fixed base list + free text | open |
| AN-38 | Reason on loss cancel | P-27 | AN-new-13, P:13489 | loss cancel not built | open |
| AN-39 | Delete guard for plantings referenced by harvest / work entries | P-28 | AN-new-14, P:13390, SQ:28 | delete button «tezliklə» (Q17; owner answer Q18: wait for this guard) | open |
| AN-40 | Variety colour (or confirm a frontend palette is acceptable) | P-46 | AN-new-15, P:7841-7843 | no colour squares | open |
| AN-41 | Variety ids / names per parcel on `GET /v1/parcels` | land list «Meyvə · Sort» without paging all plantings | AN-new-16, P:10440 | all plantings pages read per orchard | open |
| AN-42 | `GET /v1/seasons` roles; closed-season `closedBy / closedAt / closeReason` (or an audit query) | P-37 | AN-new-17, P:14275 | archive rows show range + «bağlı» only (no who / when / reason) | open |
| AN-43 | Per-variety «yığım bitdi» mark and harvest windows | P-36 | AN-new-18, P:14244-14272 | «N/M sort bitdi», PƏNCƏRƏ and STATUS cells «—»; no «bağlamağa hazır» | open |
| AN-44 | Maturity year per parcel (default + owner override) on parcel or plantings DTO | P-34, L-33 | AN-new-19, P:7198-7201 | status chip «tezliklə» (Q17) | open |
| AN-45 | `GET /v1/finance/maya` response field names: per variety `varietyId, harvestGram, youngHarvestGram, costQepik, costPerKgE4` and `totals` (only `costPerKgE4` is named in PLAN-mvp2 W4b) | «Sezonlar» panel YIĞIM / XƏRC / MAYA and «mayaya: …» line | PLANTINGS_SPEC 2.3, PM:229 | inferred shape in `seasonMayaSchema`, backend golden figures | open |
| AN-46 | Season close `422 R-07a-checks` `details.warnings` shape and codes (inferred `[{code, message}]`, codes NO_HARVEST · UNFINISHED_VARIETY · OPEN_WORK · SALE_OVER_HARVEST) | F7 checklist is the server's, not a client copy | PLANTINGS_SPEC 3.7, PM:239 | first submit without reason, warnings + required reason after 422 | open |
| AN-47 | Replant / fill request bodies (inferred `{farmId, qty, plantDate}` / `{farmId}`), the «no free space» answer (inferred `409 OVERLAP_CONFLICT` `details.kind NO_FREE_SPACE`), loss fields `filledByPlantingId / filledOn` | F5 replant and the «Yeri doldurulub — işarələ» fallback | PLANTINGS_SPEC 3.5, P-29, PP:73-74 | as inferred; missing loss fields read as not filled | open |
| AN-48 | Replant writes a planting of the same variety on the source planting's rows without R-15 (PP:74), but PATCH re-checks R-15 except itself (PP:69): does a later edit of either planting answer 409 SAME? | editing after a replant must keep working | PP:69, PP:74 | mock answers SAME (same rule as the backend docs) | open - backend question |

Consumer: [[Plantings and Seasons]].

## Field work (AN-49..AN-61)

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-49 | Task group on task types (GENERAL · IRRIGATION · SPRAY_FERT) and a `group` journal filter | prototype «iş qrupu» filter (P:10853) | FIELD_WORK_SPEC F-21 | `taskTypeSchema.group`, `?group=` | open |
| AN-50 | Journal order: pending first, then work date and creation, newest first (or a `sort` param) | prototype order (P:10876-10880) | FIELD_WORK_SPEC F-22 | mock sorts that way | open |
| AN-51 | «Məsul şəxs» on the work plan (`responsibleId`, user or employee) and its name on entries | prototype required field (P:5153, P:13808-13815) | FIELD_WORK_SPEC F-24 | `responsibleId` / `responsibleName` | open |
| AN-52 | Plan preview `POST /v1/work-entries/preview`: head count, day wage, per-line shares (largest remainder) | drawer shows them live; frontend must not compute (owner rule 2026-10-27) | FIELD_WORK_SPEC F-25 | mock computes like the backend | open |
| AN-53 | Piece-rate pay «İşə görə» - full text below | prototype pay mode, rows -> trees and per-worker split (P:5157-5162, P:4777-4793, P:13801-13810, P:14777-14800) | FIELD_WORK_SPEC F-26 | mock in `src/mocks/piece.ts` (trees from the parcel average per row; the backend counts each row) | open |
| AN-54 | «tam ölçü» fill and rows block - full text below | one tap fills the fact with the whole parcel or target rows; rows fact cannot be fractional or exceed the parcel (QS-071) | P:4634-4649, P:14697-14710; FIELD_WORK_SPEC F-32 | `fullSizeOf`, `rowsCheck` in `src/mocks/handlers/fieldWork.ts` | open, built against the mock (15d) |
| AN-55 | Plan and entry response shapes (`businessDate`, crew and wage on list rows, `planLineCount`) | journal row and detail | FIELD_WORK_SPEC F-28, AN-0 | inferred `workEntrySchema` | open |
| AN-56 | Several varieties per parcel line (`varietyIds`) | prototype «Sort:» multi-select (P:5225); backend has one `varietyId` | FIELD_WORK_SPEC F-36 | `varietyIds[]` | open |
| AN-57 | Complete preview `POST /v1/work-entries/{id}/complete-preview`: harvest total, norm check (stock and dose: AN-61) | modal shows «CƏMİ» and the norm gate before submit | FIELD_WORK_SPEC F-29, C2 | mock computes like the backend | open |
| AN-58 | Crew line total `crew[].total` on entries and `lineTotals[]` in the plan preview (headcount × rate per worker line, qepik, masked like the wage) | drawer and detail show a total per worker line (P:5205, P:15075) | FIELD_WORK_SPEC C1 | mock returns both | open |
| AN-59 | Operator reference read of parcels and plantings for the field-work forms (parcel picker, planted varieties) | the plan drawer is the Operator's main form; 3.03:54 says the forms need it, the Operator cell is open (3.03:130) | FIELD_WORK_SPEC 1.3 | mock lets the Operator `GET /v1/plantings` (list only) | open |
| AN-60 | Attendance sheet joins and names - full text below | the prototype sheet shows came vs worked, idle and over-recorded crews (P:14430-14458); the built report (PF F-11) has work facts only | FIELD_WORK_SPEC 2.3 | mock derives them from the day records and the journal | open |
| AN-61 | Material lines of the complete modal - full text below | the prototype blocks a line over the batch stock, sums lines of one batch, shows the dose fact against the label norm live and the per-tank amount (P:4702-4769, P:14713-14935); the frontend may not compute any of it | PF F-i, F-k; PLAN-materials M-k; FIELD_WORK_SPEC C3, C5 | mock seeds 6 batches (f1 Topaz ml/100L, Bordo kq/ha, Karbamid without norm, a sapling batch; f2 Topaz) and computes FIFO, sums and R-36 like PF F-k | open |

Consumer: [[Field Work]].

### AN-53 - piece-rate pay «İşə görə» (full need)
- Plan: `payMode` DAILY or PIECE, plus `pieceRates[{taskTypeId, rate, unit WORK or TREE}]`; the rate is remembered per
  task (task type `pieceRate`, `pieceUnit`).
- Entry: `payMode`, `pieceRate`, `pieceUnit`, `piece{mode, payQuantityMilli, rows[]}`.
- Complete: `piece{mode CREW or EACH, rows[{name, quantityMilli}], rowRanges, treesOverride}`.
- Complete-preview: `piece{unit, rate, payQuantityMilli, factQuantityMilli, amount, headcount, perHead, trees{count,
  exact, rowCount, factRows, avgPerRowMilli, parcelRows, rowsOutside}, rowAmounts[], mismatch, zeroPay}`.
- 422 rules `piece-rate`, `piece-observation`, `piece-monthly` (no monthly staff in a piece plan, owner 2026-10-28),
  `piece-zero`; field `piece`.

### AN-54 - «tam ölçü» fill and rows block (full need)
- Entry `fullSize{quantityMilli, scope}`, scope `ROWS` or `PARCEL`: the task unit × 1000 - distinct rows of the line
  clamped to the parcel, else parcel rows / area ha / trees; null for kq, metr, or rows named on a non-row unit.
- Complete-preview `rows{issue, full}`, issue `WHOLE` or `OVER`.
- Complete 422 rule `rows-over`, field `actual` (rows fact must be whole and not over `fullSize`).

### AN-60 - attendance sheet joins and names (full need)
- Per staff `cameDays`, `unassignedDays`, `days[{day, came, worked}]`, `entries[]`.
- Per day `came`, `unassignedStaffIds`, `idle[]` / `over[]` with `difference`.
- Attendance-day `updatedByName`, `approvedByName`.
- `GET /v1/attendance-days?status=PENDING` without a range (pending days older than the 4-day window stay approvable).

### AN-61 - material lines of the complete modal (full need)
- (a) `GET /v1/materials/batches?farmId&state=IN_STOCK` item names `materialName`, `unit`, `inStockMilli`,
  `effectivePrice`, `unpriced`, `isSeedling` (or a parameter that leaves saplings out for field work, M-o).
- (b) complete-preview takes `materials[]`, `solutionMilli`, `tankCount` and answers `stockShort[{batchId,
  requestedMilli, availableMilli}]` and `dose{thresholdPct, deviation, rows[]}` (per line: `check`, `doseUnit`,
  `normMilli`, `actualMilli`, `deviationPct`, `areaHaMilli`, `areaScope`, `neededMilli`, `usedMilli`, `perTankMilli`).
- (c) work entry `materials[{materialId, batchId, materialName, unit, quantityMilli}]` and `solutionMilli`.
- (d) 409 `STOCK_INSUFFICIENT` with `details.batchId`.

## Field work 15e (AN-62..AN-70)

Proposed 2026-10-28 (repo `docs/design/FIELD_WORK_SPEC.md` 11.5); all open, built against the mock in 15e-1..3.

| ID | Need | Why | Prototype ref |
|---|---|---|---|
| AN-62 | Merge W5a / W5b to `main` and publish names: `/v1/machines/options`, `/v1/fuel-tanks/options` item fields; plan `entries[].machineId/implementId`; complete `machineHoursMilli`, `fuel{tankId, litresMilli}`; entry `machineId, machineName, implementId, implementName, machineHoursMilli, fuel[]`                                  | built only on branches with review pending; the frontend works against the mock until then | P:5133-5148, P:4831-4853                        |
| AN-63 | Driver on the work entry: plan `driverId?` (default the card's `driverId`, overridable, must not be in `staffIds`), entry `driverId, driverName`; driver list = employees `isDriver` with `payMode` `DAILY · HOURLY · MONTHLY`, `hourRate`, `dayRate` (masked per Q3)                                                                | prototype picks and overrides the driver per entry; W5 stores the driver only on the card  | P:5146-5148, P:13955-13972, P:14037             |
| AN-64 | Driver pay (R-39 + daily Task 8) at completion: auto unpaid «Əmək» debt to the driver (hourly hours × rate; daily once per driver per day), own doc №; complete preview `driverPay` (C9); entry `driverPay` (C13)                                                                                                                    | prototype shows and writes it; owner moved R-39 to a separate wave                         | P:4833-4838, P:14994-15022, P:15186-15188       |
| AN-65 | Busy warning (R-58) in the plan preview: `machineBusy[]` for the picked machine / implement (pending entries, same farm)                                                                                                                                                                                                             | amber before save; the frontend may not scan the journal                                   | P:5140-5142, P:13978-13981                      |
| AN-66 | Fuel in the complete preview: request `fuel{tankId, litresMilli}`, answer `fuel{tankId, balanceMilli, short}`                                                                                                                                                                                                                        | live over-balance block before submit                                                      | P:4848-4851, P:14984-14990                      |
| AN-67 | Fuel value on the entry detail: `fuel[].value` (FIFO qəpik), null for Operator                                                                                                                                                                                                                                                       | detail shows «FIFO {₼}»; W5b answers without value                                         | P:15182-15184                                   |
| AN-68 | Water fact of irrigation work: complete `water{lakeId or null, hoursMilli > 0}` required for the IRRIGATION group (incl. fertigation); entry and journal row `water{lakeId, lakeName, hoursMilli}`; `PUT /v1/work-entries/{id}/water {lakeId, hoursMilli, reason?}` for COMPLETED / PARTIAL (reason ≥ 3 when replacing, audit, R-52) | complete, journal line and detail «Su faktını yaz / düzəlt»; no backend model at all       | P:4822-4830, P:1363, P:4496-4511, P:15133-15146 |
| AN-69 | Lake options readable by Operator for the field-work forms (live, non-archived, farm-scoped; `PARCEL_LIST`-style subject)                                                                                                                                                                                                            | Operator completes irrigation; `/v1/lakes` excludes Operator                               | P:14969-14973; WM:25; PL:42                     |
| AN-70 | Complete preview `dose.solutionSuggestionMilli` from the sprayer drum × tank count                                                                                                                                                                                                                                                   | the «Yaz» suggestion is a product of two numbers                                           | P:4754-4756, P:14926-14933                      |

Source: repo `docs/API_NEEDS.md` rows AN-62..AN-70.

## Field work 15f (AN-71..AN-77)

Proposed 2026-10-29 (repo `docs/design/FIELD_WORK_SPEC.md` 12.5); all open.

| ID | Need | Mock |
|---|---|---|
| AN-71 | Complete preview gates, each nullable: `harvestDone{varietyIds}`, `harvestWindow{varietyIds}`, `lateSeason{seasonId, productName, startOn, endOn}`; later `phi`, `reEntry`, `agronomy` | season gates in 15f-1 (`src/mocks/seasonGates.ts`) |
| AN-72 | PHI at completion: warning + `phiReason` ≥ 3 (422 `R-30`), entry `phi{…}`, filter `phi=true`, the 423 `R-30` block mode | mocked in 15f-2 (`src/mocks/phi.ts`) |
| AN-73 | `PUT` / `DELETE /v1/work-entries/{id}/phi-resolution` (Sahib, reason ≥ 5, audit), `phi.resolved{reason, byName, at}` | mocked in 15f-2 |
| AN-74 | Re-entry: hand days, machine days, wash hours; completion gate + `reEntryReason` with its own flag; plan preview `reEntry[]` | mocked in 15f-3 (`src/mocks/phi.ts` `reEntryOf`) |
| AN-75 | Recommendation as data (materials, `AQ-№`, `recommendationId` on the plan line); diff + `agronomyReason`; recommendation dose in R-36 | DIFF mocked in 15f-4 (`src/mocks/agronomy.ts`) |
| AN-76 | «Yığım bitdi» gate: `harvestDoneReason` ≥ 3 (422 `details.field`), entry `harvestDone{reason, varietyIds}`; marks / windows = AN-43 | 15f-1 |
| AN-77 | Merge R-07f (`w4b-maya`) to `main`; does it fire without maya movement (mock: always); preview `lateSeason`; entry `lateReason` | 15f-1 (422 `R-07f` `details.seasonIds`) |

Source: repo `docs/API_NEEDS.md` rows AN-71..AN-77.

## Materials 16a (AN-78..AN-91)

| ID | Need | Spec ref |
| --- | --- | --- |
| AN-78 | Stock summary per farm: counts per state and per category, in-stock value per category and total, priced / unpriced batch counts, machinery count + Σ purchase price per kind | C1-C4, C12, C13 |
| AN-79 | Material `category` on the catalogue, chosen in Registry -> Materials «Kateqoriya» (Task 15b, P:7953), on stock rows; backend fills legacy rows | D-23 |
| AN-92 | «Bütün bağlar» stock: org-wide summary and stock rows across farms (farm name per row), view only (owner Q47) | D-30 |
| AN-80 | Read shapes: stock row joins (`materialName`, `unit`, `category`), text `q` and `state` filters; batch row `docNo`, `unitPrice`, `source`, `unusableMilli`; purchase create / list response; disposal row fields | 2.7, 2.8, 4.2 |
| AN-81 | Purchase preview `POST /v1/purchases/preview`: `amount`, farm kassa balance, `overdraft` (incl. the lowest balance after a past date); mocked and used by the purchase drawer since 16d (mock answers `BALANCE` only) | C6, C7, D-18 |
| AN-82 | Purchase list filter by `kind` and `retro` for the finance Məsrəf / Sərmayə lists (they show purchases as rows) | D-16 |
| AN-83 | Beh on a CREDIT purchase: `advance{amount, paidById}` → auto `ÖD` cash out; preview `advanceAmount` → `advanceIssue` OVER_AMOUNT, beh counted in `overdraft`; 422 `advance`, 409 `OVERDRAFT` (all inferred); mocked and used by the purchase drawer since 16i | C8, D-17 |
| AN-84 | Purchase straight to UNUSABLE (purchase + disposal in one transaction), or confirm the option is dropped | D-4, Q41 |
| AN-85 | Stocktake preview `POST /v1/stocktakes/preview` (inferred: lines `{materialId, countedMilli}` -> `systemMilli`, `countedMilli`, `differenceMilli` ≥ 0, `direction` EQUAL · SHORTAGE · SURPLUS), shortage FIFO value; 409 `STALE_UPDATE` `details` with the live `systemMilli`; mocked and used by the stocktake modal since 16g | C9, F2 |
| AN-86 | Transfer R-34 `POST/GET /v1/stock-transfers` (`TR-`) + preview `POST /v1/stock-transfers/preview` (inferred: `availableMilli`, `insufficient`, FIFO lines with `docNo`, price, value; `value`, `unpricedMilli`, `debt`); persons per farm; mocked and used by the transfer modal since 16h. Open: the receiving farm's catalogue row (mock: same name), split as of a past date | C10, D-14 |
| AN-87 | Field state read: derived tree rows per planting (name, variety, live count, parcel / section label), structure materials, orphan flag; return-to-stock and loss-from-field writes | C14, D-5, F5 |
| AN-88 | Unpriced batch `lockedBy{docNo, date}` when spent in a locked period; 423 `R-52` `details.batchIds`; mocked since 16f (no lock ledger in the mock) | C11, D-13 |
| AN-89 | Stock CSV export `GET /v1/exports?type=anbar` (money columns dropped for roles without finance read, R-63) | D-29 |
| AN-90 | Tara (N1, R-54): types per farm, `TA-` receipts (8 kinds), balances per place × type, FIFO ageing, `cfgTaraDays`, transfer, count | C15, D-28 |
| AN-91 | Person options for purchase / transfer forms: active employees of the farm with a cash-out permission flag (R-53) for the payer; inferred `canPayOut` on `GET /v1/employees`, 422 `paidById` `R-53`; mocked and used by the purchase «Ödəyən» since 16i | D-21 |

Source: repo `docs/API_NEEDS.md` rows AN-78..AN-92, `docs/design/MATERIALS_SPEC.md` 9.

## Summary: what the app does today

| Treatment | IDs |
|---|---|
| Built against a mocked endpoint or mocked field (works in the mock, needs the backend) | AN-1, AN-2, AN-8, AN-11, AN-14, AN-16, AN-24, AN-45..AN-61 |
| Shown as «tezliklə» ([[ComingSoon]]) | AN-6, AN-25, AN-29, AN-30, AN-32, AN-36, AN-39, AN-44 |
| Not shown / not built / generic fallback | AN-3, AN-4, AN-5, AN-9, AN-17, AN-22, AN-26, AN-27, AN-28, AN-33, AN-34, AN-35, AN-38, AN-40, AN-42, AN-43 |
| Frontend workaround (label, default, paging, server answer after submit) | AN-0, AN-7, AN-10, AN-12, AN-13, AN-15, AN-18, AN-19, AN-20, AN-21, AN-23, AN-31, AN-37, AN-41 |

This grouping is a reading aid derived from the «Mocked as» column; the per-row text above is authoritative.

Open owner questions linked to these needs: [[Open Questions]]. Back to [[index]].

## Finance 17a (AN-93..AN-113)

| ID | Need | Ref |
| --- | --- | --- |
| AN-93 | Payment state per finance record: `paidAmount`, `openAmount`, `paymentState` (`UNPAID · PARTIAL · PAID`) and the named ÖD list on `GET /v1/finance/events` rows and detail (R-24 derived, never stored) | S8:55, :84 |
| AN-94 | Filters on `GET /v1/finance/events`: `partyId`, target (`parcelId`, `varietyId`), `q`; and `farmId=all` (Bütün bağlar) | S8:54 |
| AN-95 | Finance summary for Məsrəf / Sərmayə / Gəlir tabs: totals per category (group Σ), Ümumi sərmayə, İllik məsrəf, Sərmayə itkisi, per-farm capex by year, retro included/excluded flag | S8:46, :148; S14:164 |
| AN-96 | Unified payables strip «Veriləcəklər» (top N by amount + searchable list) across parties, wage debts and employees, one call | S8:147; S9:132 |
| AN-97 | Cash low-point check (QS-029): server blocks a past-dated cash exit that makes any later end-of-day balance negative (409 `OVERDRAFT` with `details {balance, lowPoint, lowPointDate}`), and a read `GET /v1/accounts/cash/low-point?farmId&from=` (or the field in every finance preview) | WD:8; P:8154; S9:64 |
| AN-98 | Previews (no write) for finance forms: expense / capex (`amount`, line split, kassa balance, overdraft incl. AN-97), sale (`amount`, default `seasonId`, live harvested / sold / remaining kg, amber flags), payment (party balance, open debts for targets, overpayment → advance amount, B10 minimum date), salary (default amounts, max `paidNow` after advance, R-01 sum) | S8:146-147; PF:PLAN-mvp2.md:328 |
| AN-99 | Beh on credit sale (R-37): `advance{amount, receivedById}` on `POST /v1/finance/sales` → auto `ÖD` in; 422 when ≥ amount; sale form offset banner data (open beh per party) | BH:297; S8:87, :204 |
| AN-100 | Kassa sayımı `POST /v1/cash-counts` (`counted`, reason when difference ≠ 0, adjustment IN/OUT, not maya, R-52) + `lastCountDate` on `/accounts/cash` | BH:199; S9:31-32, :53; GR2b:9 |
| AN-101 | Inter-farm net `GET /v1/inter-farm?farmId` (cash transfers + TR- debts, pairwise net, «Qaytar» prefill), and the №46 rule for «Bütün bağlar» totals | S9:49, :71, :142; S14:195 |
| AN-102 | Owner account `GET /v1/accounts/owner-equity` (Σ CASH_IN equity − Σ OWNER_WITHDRAWAL, chronological list) - or confirm the card reads `/cash-operations?op=` | S9:54, :75, :132 |
| AN-103 | Payable aging (№49) and due dates for wage / employee debts (R-38 schedule) so «gecikib N gün» and `debt_overdue_out` cover MS-/SR- and wages | S9:108, :145; BH:299; S13:268 |
| AN-104 | Cash permissions R-53 `kassa_permissions(person, farm, dir)`: read on person pickers (extends AN-91 `canPayOut` with `canReceive`), write by Sahib, 403 on use | BH:301 |
| AN-105 | Lock delegation R-54 (`lock_managers`, move-forward only, reason ≥ 5 to move back) and one call returning `lockDate` for every farm in scope (Maliyyə lock chip, form pre-checks) | BH:303; S16:164 |
| AN-106 | Opening balances list + void (`GET /v1/opening-balances?farmId`, `POST …/{id}/cancel`, reason ≥ 3, R-52) | PF:OWNER-QERARLAR.md:936-940 |
| AN-107 | Income kinds: «Xidmət / Digər gəlir» (`giKind`, B20) and «Digər mədaxil» (subsidy) - which endpoint and category; export sale `isExport` + `dest.country` (R-44, 422) | S8:87, :181, :188 |
| AN-108 | Finance CSV exports `fin`, `maya`, `mayaiz` (`GET /v1/exports?type=`), maya-izahat columns per BH §6, money masked per R-63 | S16:42, :61; BH:452; BH:202 |
| AN-109 | Maya extras: explain `search` and `type` filters; owner maturity-year override and density threshold setting; maya forecast block (D-12) with expected price (QS-063) | S8:187, :208; WD:8 |
| AN-110 | Ziyan journal and Saxlama lotları (N8 `LT-`, R-40…R-45) - tabs 6 and 7 of Maliyyə | S8:178-180; PF:OWNER-QERARLAR-2.md:144 |
| AN-111 | Cashbook running balance per row (`balanceAfter`) and `farmId=all` for cashbook / events (dashboard already accepts `all`) | S9:131; S14:146 (inferred need) |
| AN-112 | «İlkin sərmayə» initial capital per farm (Sahib edits; no cash, no maya): read + write | P:10807-10815 |
| AN-113 | Date correction of a finance record, or confirm void + new is the only path | P:3368-3378 |

AN-93..AN-96 mocked since 17c (event payment state and filters, tab summary, payables). AN-62 and AN-77: the merges they asked for are done (FINANCE_BACKEND 1.1). Source: repo `docs/API_NEEDS.md`, `docs/design/FINANCE_SPEC.md` 9.
