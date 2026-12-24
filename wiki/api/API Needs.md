---
type: api
updated: 2026-12-24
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
mock (15d)` (AN-54). Those are the words of the repo file, whose rows were not changed by Phase BS; what the backend
answers today is in the next section.

How to read: «Mocked as» says what the app does today. Inferred field names stay inferred until `openapi.json`
exists (AN-0); every inferred name is also marked in the feature's `schemas.ts`.

Repo-file note: rows AN-53 and AN-54 contain `|` inside code (`DAILY | PIECE`, `CREW | EACH`, `WORK | TREE`), which
breaks their Markdown table cells in the repo copy. Here they are written with «or».

Sources: repo `docs/API_NEEDS.md`; gap codes `G-n` from `docs/design/REGISTRY_SPEC.md` section 4, `L-n` from
`LAND_SPEC.md`, `P-n` / `AN-new-n` from `PLANTINGS_SPEC.md` section 9, `F-n` from `FIELD_WORK_SPEC.md`; backend vault
`...\uploads\agri\CONVENTIONS.md`, `3.01-auth.md`, `3.10-registry.md`; gap report `...\hesabat\Backend vault analizi -
*.md`.

## Status on the finished backend (Phase BS, 2026-12-24)

Wins over the «Today in the app» and «Mocked as» columns below. Two kinds of source: **contract** = the route or key was looked up in
repo `api/openapi.json` at this ingest; a slice table = repo `docs/backend/sync-2026-12/<name>.md`, where the screen side is described. Ids not
named here were not checked again.

Closed (the backend answers):

| Need | Source |
|---|---|
| AN-0 `openapi.json`, AN-1 cookie session, AN-12 effective permissions from `/me` | `api/openapi.json`; `a1.md` |
| AN-6 bell count, AN-25 / BR-89 header search | contract; `a4.md` |
| AN-9, AN-333 imports and exports of parties and the four catalogues with «Bağ» | contract; `a3.md` (the party **export** has no «Bağ») |
| AN-39 delete check of a planting | `b2.md` |
| AN-201 journal import | `a3.md`, `b3.md` |
| AN-315, AN-320, AN-321, AN-325 irrigation search, lake sources, served kvartals, names on the journal | `b4.md` |
| AN-326 .. AN-330 names and figures on alerts, party-less credit record | contract (sample of the keys) |
| AN-334 .. AN-345 / BR-107 .. BR-113, BR-115 .. BR-117 dashboard fields | contract; `a4.md` |
| AN-346, AN-386, AN-387 party-less debt: last day, in «Verəcək», per orchard | contract |
| AN-348, AN-350 .. AN-352, AN-174, AN-385 / BR-156 audit sort, names, word search, field catalogue, export, action word | contract; `a4.md` |
| AN-354 .. AN-357, AN-359 .. AN-361, AN-363, AN-364, AN-366, AN-367 recommendations | contract; `b5.md` |
| AN-370 .. AN-375 machine names, running cost, work history, FIFO batches, author, purchase preview | contract; `b5.md` |
| AN-377 .. AN-379, AN-381 salary months, crew pay period, void check, former names | contract |
| AN-382, AN-383 spray without a recommendation, spray day and PHI days on the sale preview | contract; `b3.md` |
| AN-384 / BR-155 fuel stock line: no key needed, `sourceModule: 'fuel'` says it | `c4.md` |
| AN-389 `trialDaysLeft` | contract; `a5.md` |

Still open:

| Need | Source |
|---|---|
| AN-163 / BR-29 totals of `belowNorm` | `b3.md` R-11 |
| AN-175 irrigation file (`cilame`) | `a3.md`, `c5.md` |
| AN-263 one user name per organisation (a form check of ours) | `a1.md` |
| AN-287, AN-291 longer party note, fuel tolerance with decimals; AN-290 half done | `a2.md` |
| AN-298, AN-299 names of the writer and approver | `b4.md` R-2 |
| AN-316 .. AN-319, AN-322 .. AN-324 irrigation and lakes | `b4.md` |
| AN-347 / BR-119 unfiltered audit total, AN-349 / BR-121 kind of a finance record | `a4.md` |
| AN-358 / BR-130 recommendations over all orchards (`farmId` is still required) | contract |
| AN-376 / BR-147 fuel count preview | `b5.md` |
| AN-380 / BR-151 `carrySeasonId`: not found on `GET /v1/finance/maya` | contract |
| AN-388 / BR-159 money switch and Finance level; its text must be corrected first | `a1.md` |
| BR-178 platform refresh, BR-185 per-user rights | `a5.md`, `a1.md` |

New issues BI-1 .. BI-20 and the requests of every slice: repo `docs/backend/BACKEND_ISSUES-2026-12.md`. Setup: [[Real Backend]].

## Cross-cutting

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-0 | `openapi.json` (OpenAPI 3.1) from the backend repo, plus a dev API URL | types must be generated, not hand-written; field names in `schemas.ts` are inferred from DB column docs | prompt 0.4 | Zod schemas per feature | open |
| AN-1 | Refresh token in an httpOnly cookie (owner decision 2026-10-27): login and refresh return only `{ accessToken }` and set `Secure; HttpOnly; SameSite=Lax; Path=/v1/auth`; refresh rotates the cookie (reuse detection); logout clears it, is idempotent and is authorized by the cookie alone (no bearer, so it works with an expired access token); CORS with `Access-Control-Allow-Credentials: true` and an exact origin. Suggestion: refresh without a cookie answers 204 instead of 401, so the first visit logs no error | session must survive a reload without a readable token | 3.01 section 3.1.9, ADR 0004 | cookie emulated in `src/mocks/session.ts` | decided, backend change needed |
| AN-6 | Unread alert count endpoint (or field on `/auth/me`) | bell badge in the top bar | P:226-229, P:16879 | answered by the contract (BF2a `49e98f81`, 2026-12-02): the bell reads `GET /v1/alerts/summary` `total` (openapi:31831) of the header farm, polled every 60 s; no longer a placeholder ([[Alerts]]) | answered (repo file updated in NT3, gate BF nit G-11) |
| AN-12 | Effective permissions for the current user (`GET /v1/roles` or on `/auth/me`) | hide write buttons by what the backend will allow instead of a copied matrix | G-17 | static matrix in `permissions.ts` | open |
| AN-25 | Global search endpoint (parties, parcels, document numbers): `GET /v1/search?q=` (no `farmId`), at most 8 typed hits `{kind, id, farmId, farmName, …}`, every farm of the caller's scope (Q433 c), per-module role filter (Q432 a), folded match (Q434 a), finance `amount` only with the money toggle; `q` under 2 → 200 `[]`; full shape BR-89 | top-bar search «Axtarış: müştəri, kvartal, sənəd №» | prototype top bar, P:14327-14342 | built against the mock (AU5, 2026-12-02, `src/mocks/handlers/search.ts`); contract drift pending | open |

Consumers: [[Auth and Shell]] (AN-1, AN-6, AN-25), every module (AN-0, AN-12).

## Registry (AN-2..AN-11)

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-2 | `balance` (signed qepik, per party per farm) and a `hasMovements` flag on the party list and detail | balance column, Alacaq / Verəcək label, delete pre-check; the frontend must not sum transactions | G-6, G-8 | `Party.balance` in fixtures | open |
| AN-3 | Party related-records summary `GET /v1/parties/{id}/summary?farmId=`: sales, open credit, payments in; purchases, expense + capex, payments out (count + sum); the party itself on its own orchard (owner Q143 a); plus `source` on the party (Q142 a) | detail «Əlaqəli qeydlər — canlı», «Mənbə» | G-7 | built on the mock (S3 RP1) | open |
| AN-4 | Party delete impact `GET /v1/parties/{id}/delete-impact?farmId=` → `{ balance, linkedCount }` | «Silinsin?» blocked / warn / free | G-9 | built on the mock (S3 RP2) | open |
| AN-5 | Organisation-wide party list: `GET /v1/parties` without `farmId` = every orchard of the user, rows labelled «Name · Orchard», search also on the orchard name | «Bütün bağlar» merged read-only list | G-10 | built on the mock (S3 RP3) | open |
| AN-7 | `sort` parameter on list endpoints | column sorting across pages (client sort would only sort the loaded page) | G-11 | fixed name order | open |
| AN-8 | Which columns `q` searches (name, phone, taxId, note, category, address?) | search placeholder promises "this list" | G-12 | mock searches all six | open |
| AN-9 | Registry CSV export (file response) and import with dry run | import / export toolbar | G-14, G-15 | import mocked as AN-197 / AN-198 (IM1b), export as AN-199 (IM2); Materiallar catalogue import / export mocked (BF1, BR-96, BR-97); Günəmuzd kateqoriyaları (BF1b, BR-99, BR-100), Sortlar (BF1c, BR-101, BR-102), Əməliyyatlar (BF1d, BR-103, BR-104) mocked; one audit line per catalogue import write and export asked of the backend, the mock writes none (gate BF1x) | open |
| AN-10 | Text limits: name 120, address / taxId / note unlimited (owner 19.10) vs backend 200 for every text | form `maxLength` and backend 422 disagree | G-18, G-19 | frontend uses name 120 | open |
| AN-11 | Name uniqueness scope and normalisation: owner says unique per orchard across all party types with diacritics folded; backend is per (orchard, type) with only `İIı` folding | duplicate warning must match the backend's answer | G-1, G-2 | mock follows the owner rule | decided (owner rule), backend change needed |

Consumer: [[Registry]].

## Orchards and land (AN-13..AN-24)

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-13 | Planted / live tree count per parcel and per farm (plantings minus losses) | prototype «Ağac» means planted trees; backend `treeCount` is geometric capacity, so the UI labels it «tutum» | LAND_SPEC L-5 | column labelled capacity | open |
| AN-14 | `rowCount` (total rows) on the parcel list and card | rows column and card size line; the frontend must not sum `rowGroups` | LAND_SPEC 2.1 | `Parcel.rowCount` in the mock | open |
| AN-15 | Wizard dry run `POST /v1/parcels/preview` (inferred) returning, while typing: the new parcel's `position` and `positionCount` in its fruit group, row count, area, trees, longest row; per group `fromRow` / `toRow`, trees per row, auto length, R-29 `isTooShort`, `isLongAuto`; sections `sumCm`, `isValid`, `autoCm` (~105 m split), per-group `split`. The UI shows the area to 0,01 ha rounded half-up (0,495 ha → 0,50); the prototype's float `toFixed(2)` shows 0,49 (P:12953), so the backend should state its rounding. Section sum rule: `isValid` when the sections miss the longest row by less than 0,5 m (`abs(sum − longest) < 50 cm`, P:12955: 149,7 and 150,4 m pass for a 150 m row, 149,4 m does not); the mock uses that tolerance on the preview and on save (`src/mocks/land.ts` `SECTION_SUM_TOLERANCE_CM`) | Prototype shows a live rollup while typing and keeps «Növbəti» grey on R-29 and a wrong section sum (P:13060); the frontend must not compute it | LAND_SPEC L-6, L-20, L-21, 3.6 C8-C9; P:12919-12966 | built against the mock (`src/mocks/parcelPreview.ts`, kvartal wizard 2026-11-03) | open, built against the mock |
| AN-16 | `status` filter on `GET /v1/parcels` (ACTIVE / ARCHIVED) | archived section under the list | LAND_SPEC L-51 | mock filters by `status` | open |
| AN-17 | Linked-record check before deleting a parcel (count endpoint or 422), plus archive reason and who / when | prototype archives linked parcels with a reason and hard-deletes free ones | LAND_SPEC L-24, 3.3 | archive only, no reason, no hard delete | open |
| AN-18 | Schema of the 423 `LOCKED` impact `details` and the resolution DTO for parcel edits that touch plantings | edit-impact modal (clip / re-target / block) | LAND_SPEC L-23, 3.2 | 423 shown as a blocking message | open |
| AN-19 | Per-row (or per-range) plantings overlay on `/rows`: varieties, live count, losses | row list «Cərgələr → sort», row detail, sort finder | LAND_SPEC L-28, L-29, L-35 | group-level rows only; S3 B14a: the land sort finder reads `GET /v1/parcels/variety-finder?farmId&variety` (inferred, mocked): `varieties [{name, color}]` (live sorts, first-seen order, one per name; empty for an orchard with no active parcel) and `hits [{parcelId, farmId, productId, position, status, rows [{fromRow, toRow}], rowCount}]` for the picked name; a row counts while the sort has live trees (owner Q112 open, default a) | open |
| AN-20 | Confirm whether the parcel DTO returns a display label («4-cü kvartal») or only `position` | label after delete gaps and renumbering | LAND_SPEC L-21 | label formatted from `position` | open |
| AN-21 | Accept a row group without `lengthCm` when `treesPerRow` is given and derive the length server-side | prototype: empty length = auto | LAND_SPEC L-56 | built against the mock: `lengthCm: null` accepted on POST / PATCH and derived as trees per row × tree spacing (`src/mocks/handlers/land.ts`); the auto length shows from the preview (AN-15) | open, built against the mock |
| AN-22 | Organisation-wide parcel list and fruit-group / org rollups; one orchard's group totals as `GET /v1/parcels/groups?farmId=` `[{productId, parcelCount, areaM2, treeCount}]` with the list RBAC (owner Q98 open, default a) (inferred) | «Bütün bağlar» ledger and group header totals | LAND_SPEC L-40 (cf. AN-5) | S3 B12a: group header totals mocked; S3 B13a: the «Bütün bağlar» list reads the per-orchard lists and rollups; S3 B13b: the single parcel read without `farmId` mocked (`GET /v1/parcels/{id}`, 404 outside the user's orchards) for the «Bütün bağlar» kvartal detail | open |
| AN-23 | `cfg_start_point` and `cfg_row_space` defaults in `/v1/farm-settings` (mocked as `defaultStartPoint`, `defaultRowSpacingCm`, inferred) | wizard defaults («Kənd tərəfi», 2,2 m) | LAND_SPEC L-46 | built against the mock: the wizard reads them from `/v1/farm-settings`, prototype base values when null | open, built against the mock |
| AN-24 | Tenure type on the parcel list and card (`tenure`) | Mülkiyyət column and badge without one request per parcel | LAND_SPEC 2.1 | `Parcel.tenure` in the mock | open |

Consumer: [[Orchards and Land]] (AN-13 and AN-19 also block [[Plantings and Seasons]] cells and the row map).

## Plantings and seasons (AN-26..AN-48)

A3-PLL (2026-11-05): AN-29 / AN-30 KPI rollup `GET /v1/plantings/kpis` (mock), AN-13 / AN-30 / AN-44 also on the
Kvartallar rows.

A3-sys (2026-11-04): new AN-136, every catalogue row returns `systemKey` and `active` plus the locked keys, so the
Kataloq screens can hide edit / delete on system rows (rule in [[Registry]] «System rows»).

A3-PL (2026-11-04): AN-13, AN-19, AN-27..AN-30, AN-36, AN-37, AN-39, AN-40, AN-42..AN-44 are now in the MSW mock and used by the plantings panel, loss dialog and Sezonlar; new AN-134 (season history per planting) and AN-135 (R-07g carry-over per variety). Repo `docs/API_NEEDS.md` has the current «Frontend now» text.

AN-26..AN-44 are `PLANTINGS_SPEC.md` section 9 `AN-new-1..19` (AN-new-n = AN-(25 + n)).

| ID | Need | Why | Ref | Mocked as | Status |
|---|---|---|---|---|---|
| AN-26 | Planting preview `POST /v1/plantings/preview {farmId, parcelId or null, plantingId, sectionIndex, productId, mode, varietyId, varietyName, plantDate, treeAge, rowRanges as typed with per-range varietyId / varietyName / plantDate / treeAge}` -> `{selectedRows, treeCount, areaM2, sapling{stock, shortage} or null, ranges[{autoTreesMin, autoTreesMax, needsCount}], strip[{fromRow, toRow, state FREE / TAKEN / SELECTED / CONFLICT, color}]}` + `checks` for the pre-save banners (needCount runs with live / planted / lost / capacity / free, same + sameZeroLive, rangeBad, mix, add, overCap runs, carve, clip); «mövcud» never counts the edited planting | F1 live calc, range placeholders, strip, banners | AN-new-1, P:4976-5143 | mocked 2026-11-05 (A3-PD D2 rows / trees / area / NEW stock; D3 ranges and strip; D4 banners `previewChecks`); banners still after submit until D4 | open |
| AN-137 | Per-range overrides on planting create / update: `rowRanges[]` items may carry `varietyId`, `plantDate`, `treeAge`; the backend makes one planting per variety, date and age in one transaction (first group keeps an edited id), 422 `R-15-mix` `details.rows` when two groups claim a row | «sort/tarix fərqləndir» (P:5039-5054, P:13470-13483); spec P-11 had one POST = one planting | PLANTINGS_SPEC P-11, audit PL-33 | mocked 2026-11-05 (A3-PD D3, `groupRanges`); D5: an empty lifespan on PATCH keeps the edited planting's own value on the first group only (P:13481) | open |
| AN-138 | `rowLengthCm` (longest row, cm) on the parcel DTO beside `rowCount` | drawer geometry box «Cərgə uz.» (P:5127, P:7226) | A3-PD D5 | mocked 2026-11-06 (`parcelFigures`) | open |
| AN-139 | Every product returns its default lifespan `lifespanYears`, 25 when none is set | drawer placeholder «boşsa standart: N il — {product}», life figures (P:7954, P:16924, P:13481) | A3-PD D5 gate G-3 | mocked 2026-11-06 (`PRODUCTS`) | open |
| AN-140 | Close checks before the save: `GET /v1/seasons/{id}/close-checks?farmId=&endOn=` with the six checks and their figures | close dialog on open (P:14490-14503, PL-07) | A3-SZ S1 | mocked 2026-11-06 (`closeChecks`) | open |
| AN-141 | Sort modal writes (inferred): `PUT /v1/farms/{farmId}/varieties/{varietyId}/harvest-window` {from, to} and `PUT /v1/seasons/{id}/varieties/{varietyId}/done` {farmId, done} | sort modal window dates and «Yığım bitdi» / «Geri al» (P:7294-7300, P:7328-7331, PL-13) | A3-SZ S3 | mocked 2026-11-07 (`db.seasonMarks`, also read by the field-work complete gates) | open |
| AN-146 | Attendance day `crews[].count` as a decimal head count (inferred `PUT /v1/attendance-days/{day}`; today an integer) | the prototype stores «2,5» as 2.5 people (audit FW-08 gate G-7); owner Q59 / OQ-38, default whole heads | P:14576, P:14584 | not mocked: a positive decimal is a field error (2026-11-08) | open |
| AN-27 | Planting area (m²) on list / card | «Sahə» per planting (P-23) | AN-new-2, P:1094 | not shown | open |
| AN-28 | Current age / life stage / life % per planting, or owner drops it (№44) | accordion stage chip (P-21) | AN-new-3, P:1098-1099 | stored age at purchase only | open |
| AN-29 | Plantings summary per orchard (and per parcel): planted area, live trees, variety count | KPI row, list column (P-30, P-31, P-33) | AN-new-4, P:16479-16485 | KPI cards «tezliklə» (Q17) | open |
| AN-30 | Harvest this season per parcel (mature / young split) and orchard total | KPI, list, panel (P-32) | AN-new-5, P:16465 | KPI / list cells «tezliklə» (Q17) | open |
| AN-31 | Replant maximum (free space) for a loss | F5 «maksimum N» (C10) | AN-new-6, P:6566 | replant dialog without «maksimum N»; count defaults to the loss qty, backend clamps (422 `details.max`) | open |
| AN-32 | Sapling stock per product for an orchard (seedling batches linked to a product); NEW create takes the trees out oldest batch first, 409 `STOCK_INSUFFICIENT` `details.shortage`; stock rows always belong to an orchard (the prototype also counts orchard-less saplings) - confirm | F1 NEW mode | AN-new-7, P:5136-5141, P:13423, P:13538-13540 | mocked 2026-11-05 (A3-PD D2) | open |
| AN-33 | «Digər sort…»: two calls, registry `POST /v1/varieties {farmId, productId, name}` (Sahib, Menecer; trimmed, unique within the product, 409 `DUPLICATE` `details.field=name`), then `POST /v1/plantings` with its id (inferred) | P-12, A3-PD D1 | AN-new-8, S5:79 | mocked 2026-11-05 (`src/mocks/handlers/plantings.ts`); a listed name uses that sort; a failed planting save reuses the created one | open |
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
| AN-83 | Beh on a CREDIT purchase (inferred): request `advance{amount, paidById}` → auto `ÖD` cash out; answer `advance{amount, paidById, docNo}`; preview body `advanceAmount`, answer `advanceIssue: OVER_AMOUNT` and the beh in `overdraft` (R-01, incl. the past-date low point); 422 `advance` when ≥ amount, 409 `OVERDRAFT` | C8, D-17 |
| AN-84 | Purchase straight to UNUSABLE (purchase + disposal in one transaction), or confirm the option is dropped | D-4, Q41 |
| AN-85 | Stocktake preview `POST /v1/stocktakes/preview` (path inferred): per line `differenceMilli` (≥ 0) and `direction` EQUAL / SHORTAGE / SURPLUS against the live stock; 409 `STALE_UPDATE` `details` with the live `systemMilli`; line field paths `lines.N.reason` (inferred). No shortage value: the modal shows none. Mocked since 16g, with the write per M-n | C9, F2 |
| AN-86 | Transfer R-34 `POST/GET /v1/stock-transfers` (`TR-`) + preview `POST /v1/stock-transfers/preview` (inferred: body `{fromFarmId, materialId, quantityMilli, businessDate}`, answer `availableMilli`, `insufficient`, FIFO `lines[{batchId, docNo, unitPrice, quantityMilli, value}]`, `value`, `unpricedMilli`, `debt`); create body adds `toFarmId`, `requestedById` (receiving farm), `handedOverById` (sending farm), `businessDate`, `note`, `clientUuid` (inferred); 409 `STOCK_INSUFFICIENT`. Open: how the receiving farm's catalogue row is found (mock: same name, else 422 `toFarmId` `3.10.5-fk`); split as of a past `businessDate` | C10, D-14 |
| AN-87 | Field state read: derived tree rows per planting (name, variety, live count, parcel / section label), structure materials, orphan flag; return-to-stock and loss-from-field writes | C14, D-5, F5 |
| AN-88 | Unpriced batch `lockedBy{docNo, date}` when spent in a locked period; 423 `R-52` `details.batchIds`; mocked since 16f (no lock ledger in the mock) | C11, D-13 |
| AN-89 | Stock CSV export `GET /v1/exports?type=anbar` (money columns dropped for roles without finance read, R-63) | D-29 |
| AN-90 | Tara (N1, R-54): types per farm, `TA-` receipts (8 kinds), balances per place × type, FIFO ageing, `cfgTaraDays`, transfer, count | C15, D-28 |
| AN-91 | Person options for purchase / transfer forms: active employees of the farm with a cash-out permission flag (R-53) for the payer; inferred name `canPayOut` on `GET /v1/employees`; 422 `paidById` `R-53` when a payer lacks it | D-21 |
| AN-93 | Finance event list: `q` (docNo, party, description, amount), `partyId`, target filters; row joins `categoryName`, `partyName`, `sourceModule`, `sourceDocNo`; derived `paymentState` (PAID · OWED · PARTIAL · SETTLED · RETRO) + `remaining`; void-guard flags (`namedPaymentAlive`, `fifoCovered` amount, `cashSpent`) | 2.1, 2.2, C4, C16 |
| AN-94 | Summaries: Məsrəf total per calendar year + per-category totals + year list; Sərmayə total and sub; «Sərmayə itkisi» line (S8:77) | C9, 2.2, 2.5 |
| AN-95 | `GET /v1/finance/events/{id}` field names (+ nisyə extras F1 2026-11-08: `farmName`, `quantityGram`, `unitPrice`, `destination`, `lotTakes`, `advancePaid`, `createdByName`, `createdAt`, payments `isAdvance`): paid / remaining, targeted payments, person names, labour breakdown («TƏRƏFİN AÇILIŞI»), source chip, machine name | 3.10 |
| AN-96 | Write previews `POST …/preview` for events, sales, cash ops, payments, salaries (a payment opened from one record sends `recordId`: `open` = its remaining capped by the party balance, F1 2026-11-08): amount, line Σ / rest, farm cash balance(s), `overdraft` (incl. the low point after a past date, `HARD_CAP_RETRO` ⏳ S8:111), late-season gate, overpay → avans amount, open-item remaining | C12-C15 |
| AN-97 | «Xidmət / Digər gəlir»: INCOME without product (category INCOME, amount, party, PAID / OWED / RETRO), list + sum, out of sales and maya | D-11, 2.1 |
| AN-98 | Sale extras: `isExport` + `dest{country, market?}` (R-44) instead of / beside `channelId`; past-but-≥-sale due date with `dueLateReason` ≥ 5 (QS-057); PHI-violating harvest reason on sale | D-8, D-9, 3.1 |
| AN-99 | Beh on a nisyə sale (R-37): `advance{amount, receivedById}` → auto targeted ÖD in; 422 when ≥ amount | D-12 |
| AN-100 | Gəlir reads: `income-summary` field names and farm totals (sales, qty, avg price, maya of sold, margin per Q50), Yerli / İxrac cards, «Ziyan — bu il» line; `product-balance` field names incl. lot share | C10, C11 |
| AN-101 | Kassa count R-60: `POST /v1/cash-counts {farmId, countedAmount, reason}` -> `{id, docNo, difference, balance}` (+ preview `{systemBalance, difference}`, mocked 17o-1), `lastCount{date, diff}` on `/accounts/cash`, count rows in the cashbook, void | D-7, C17 |
| AN-102 | Inter-farm: transfer `debt` flag (Q51), `GET /v1/inter-farm?farmId` NET pairs (kassa + TR-) with last movement and gross (mocked 17o-2: `{receivable[], payable[]}` of `{creditorFarmId, debtorFarmId, amount, lastDate, sent, returned}`), «Qaytar» prefill amount | D-4, C8 |
| AN-103 | «Bu gün» lists: payables due today / overdue incl. wage debts with due derived from the category pay schedule (R-38), nisyə due today / overdue, pending salary groups | C7 |
| AN-104 | Balance sections: one payables list (supplier + wage + employee) with type label, type filter, sort amount / date, due range, last movement, section totals for the five cards; payable aging (№49) | C5, C6, 2.3 |
| AN-105 | Cashbook: `kind` filter (sale · cost · purchase · transfer · cash in / out · owner withdrawal · payment in / out), voided ÖD rows with reason and payment id, sum for payment kinds, `what` enum published | C3, D-3 |
| AN-106 | `hasOpening` per farm on `/accounts/cash` (hide «Açılış qalığı» once used, Q52) | D-6 |
| AN-107 | Period lock: delegates (`lock_managers`, R-54: forward only), pre-save `openItems` dry run (mocked 17n: `POST /v1/farm-settings/lock-date/preview` `{farmIds, lockDate}` -> `{openItems}` totals), lock-change notice for the Sahib, reason ≥ 5 server side | D-17, D-18, C22 |
| AN-108 | Money record date edit (`PATCH …/business-date`): old and new date under R-52, not after the earliest targeted payment, audit | D-19 |
| AN-109 | Salary extras: salary start month per farm, early-month reason, pending groups for «Bu gün» | 3.9, C7 |
| AN-110 | Ziyan journal: rows (manual + auto: tree loss, stocktake shortage, disposal, lot remainder), categories, value set later, delete with audit copy, stat cards (read mocked 17p-1: `GET /v1/finance/write-offs` -> `{stats, categories, months[]}`; 17p-2: `PUT …/{id}/value {value|null}`, `DELETE …/{id}` with audit copy, rows carry `canDelete`, `parcelId`; 17p-3: `POST /v1/finance/write-offs` + `/preview` (material stock, FIFO value, the kvartal's recent works)) | D-23, C21 |
| AN-111 | Storage lots N8 (R-40..R-45): `LT-` CRUD, lines, purchase lots with payment, lot card figures, close / reopen (Sahib), expense `lotLinks`, sale `lotTake`. 17r-1 mocked: `GET /v1/finance/storage-lots?farmId&status&q` (counts, rows with remainder, full cost, cost per kq, age, `isOverdue`) and `GET …/{id}` (facts, purchase state, variety rows, linked expenses with weight shares). 17r-2 mocked: `GET …/storage-lots/options` (default warn days, products and varieties), `POST …/preview` (free remainder per line, total, old date, purchase sum and kassa), `POST …/storage-lots` (a purchase writes an `MS-` record with `purchaseLotId`, out of the cost price). 17r-3a mocked: card `remainderValue`; `POST …/{id}/close` (Sahib, remainder → Ziyan row with `lotId`), `POST …/{id}/reopen {reason ≥ 3}` -> `{writeOffRemoved}`. 17r-3b expense link: preview and `POST /v1/finance/events` take `lotIds[]` (exclusive with `shipmentIds`, R-41a; farm-level: no lines, no machine, no late-season gate); the preview answers `lots[{id, docNo, businessDate, product, quantityGram, sharePercent, amount, isClosed}]` (weight shares, the last lot takes the rest; unknown / other-farm lots left out); 422 `lot-link` / `lot-closed` on `lotIds`; the card adds `costCategoryId` (the farm's Logistika, P:12267) | D-23, C20 |
| AN-112 | Shipments: per sale card (production maya + linked costs + tara), `gsLinks` on expenses, open / finalised status (Sahib, frozen figures), reminder days, stats. 17q-1 list mocked: `GET /v1/finance/shipments?farmId&status(OPEN · CLOSED · ALL)&season&q&limit` -> `{stats{count, revenue, net?, completeCount, incompleteCount}, counts{open, closed, all}, seasons[], rows[{id, docNo, businessDate, partyName, product, quantityGram, revenue, fullCost, net?, marginPercent, closedAt, ageDays, reminderDays, isOverdue}]}`; linked expenses leave the cost price (N5); season from the backend (mock: sale year). 17q-2 mocked: `GET /v1/finance/shipments/{id}` card (lines PRODUCTION / EXPENSE / TARA, per-kq figures, `closed{closedAt ISO, closedByName}`, frozen once closed), `PUT …/reminder {days ≥ 1}`, `POST …/close` (Sahib, 422 `ship-incomplete`), `POST …/reopen {reason ≥ 3}`, `isShipment` on the record detail. 17q-3 mocked: `shipmentIds[]` on the expense preview and POST (EXPENSE, farm-level, no machine; 422 `ship-link` / `ship-closed`), preview `shipments[]` with the weight split and `isClosed`, card `farmId`, `costCategoryId` | D-23, D-24, C19 |
| AN-113 | Sərmayə: «İlkin sərmayə» per farm (Sahib, audit), org sum for «Bütün bağlar» | 2.5 |
| AN-114 | Maya extras: forecast per parcel (ton, price) and its figures, attention list, explain `q` / tip filters, product filter | D-28, C18 |
| AN-115 | Finance exports `fin · ziyan · maya · mayaiz` (R-63 role rules) | D-29 |
| AN-116 | Person options for finance forms with the cash permission flag (R-53) per direction (extends AN-91); income receiver `canReceive` mocked and built 2026-11-10 (S3 B5) | D-30 |
| AN-117 | «Bütün bağlar» finance aggregates: kassa total, cross-farm balances with farm label, totals; netting rule №46 | D-27, C2 |
| AN-118 | Payments: cashbook `paymentId`, `/payments/wages` body and answer, preview `open` / `targetsRemaining` / `overpay` / `overdraft` / `minDate`, no collect endpoint for an overpaid crew | 3.5, 3.6 (17e) |
| AN-119 | Cash operations: cashbook `cashOperationId`, `counterparty` text, `/cash-operations/preview`, spent-cash void `details.farmId`, payer of the kassa's farm | 3.4, Q51-Q53 (17f) |
| AN-120 | Sərmayə: `objectGroup` on events, `GET /v1/finance/capex-summary`, `PUT /v1/finance/initial-capital`, list `scopeTotal`, row `kind` and description; all (inferred), mocked | |
| AN-121 | Gəlir read: `kind=INCOME` list with `group`, `channel`, `payment`, `status`, `sort` + `order`; sale row fields, `covered`; detail `kind`; `seasonId` not sent yet; all (inferred), mocked | |
| AN-122 | Gəlir drawer: `/finance/sales/preview` (S3 B5: `stock.inLotsGram`, `freeGram`), sale extras (`isExport`, `dest`, `dueLateReason`, `phiReason`, `advance`, `shipReminderDays`), `/finance/other-income`, categories `kind=OTHER_INCOME`; all (inferred), mocked | |
| AN-123 | Maya tab: `/finance/maya/overview` with the farm × fruit average, varieties, kvartal rows, unallocated; all (inferred), mocked | |
| AN-124 | Xərc-izahat: record grouping, `summary`, `q` / `type` / `categoryId`, crew on the line, a source for lines without a record, all-farms read; (inferred), mocked | |
| AN-125 | Maya attention, `unpriced`, forecast on the overview, forecast preview and save; writers assumed Sahib and Mühasib; (inferred), mocked | |
| AN-126 | Salary F10: rows of `/finance/salaries`, `/finance/salaries/preview`, balance type `EMPLOYEE`; one farm per run; counts for roles without SALARIES READ; (inferred), mocked | |
| AN-127 | Density `densityPerHa` on the wizard preview; (inferred), mocked | L-32 |
| AN-128 | Kvartal wizard trellis material: norm lines, intervals, free lines, totals on the preview; `trellis` on create writes stock «sahədə» records; line `quantityMilli` null = norm, 0 = cleared (P:13008); norm totals in whole units (P:13048, P:13160), free lines two decimals; (inferred), mocked | L-43 |
| AN-129 | Fee and pay schedule on a share lease (owner OQ-8 a; backend refuses them) | L-12 |
| AN-130 | Contract area `leaseAreaM2` on tenure, used by the annual amount; (inferred), mocked | L-14 |
| AN-131 | Lake `source` on `/v1/lakes`; (inferred), mocked | L-52 |
| AN-132 | Parcel `createdBy {name, at}` on the DTO; (inferred), mocked | L-27 |
| AN-133 | Kvartal history `note` (create summary, edit change list, renumber), also to the Audit journal; (inferred), mocked | L-26 |

17g mocks against existing rows: AN-93 Məsrəf list (`group`, `q`, `state`, comma `categoryId`, `state` / `remaining` /
`partyOwed` / `source` / `sourceId`, `groupTotal`, `matchedTotal`), AN-94 year total, AN-95 record detail for every
row, AN-104 `openCount` + `limit` / `rest`; AN-108 date fix stays disabled.

Source: repo `docs/API_NEEDS.md` rows AN-78..AN-92, `docs/design/MATERIALS_SPEC.md` 9.

## Summary: what the app does today

| Treatment | IDs |
|---|---|
| Built against a mocked endpoint or mocked field (works in the mock, needs the backend) | AN-1, AN-2, AN-6 (contract route, since BF2a), AN-8, AN-9, AN-11, AN-14, AN-15, AN-16, AN-21, AN-23, AN-24, AN-25, AN-45..AN-61, AN-127..AN-133 |
| Shown as «tezliklə» ([[ComingSoon]]) | AN-29, AN-30, AN-32, AN-36, AN-39, AN-44 |
| Not shown / not built / generic fallback | AN-3, AN-4, AN-5, AN-17, AN-22, AN-26, AN-27, AN-28, AN-33, AN-34, AN-35, AN-38, AN-40, AN-42, AN-43 |
| Frontend workaround (label, default, paging, server answer after submit) | AN-0, AN-7, AN-10, AN-12, AN-13, AN-18, AN-19, AN-20, AN-31, AN-37, AN-41 |

This grouping is a reading aid derived from the «Mocked as» column; the per-row text above is authoritative.

Open owner questions linked to these needs: [[Open Questions]]. Back to [[index]].

### Changes 2026-11-08 / 2026-11-09 (owner answers, Phase S2)

| AN | change | source |
| --- | --- | --- |
| AN-64 | roles without money read get the driver pay `amount`, `rate` null | owner Q27 b |
| AN-68 | the water fact `PUT` from the detail: Sahib and Menecer only | owner Q30 b |
| AN-73 | PHI resolve / undo: Sahib and Menecer | owner Q37 b |
| AN-75 | a completion with no material: the no-material reason covers the recommendation diff and is stored as its reason | owner Q38 b |
| AN-100 | income summary: `costPerKgByFruit[{farmName, productName, costPerKgE4, quantityGram}]`, maya of sold and margin over the costed sales only, `uncosted{products, quantityGram, amount}` | owner Q54 a, Q70 a, Q71 a |
| AN-154 | new: the automatic wage record party text names the monthly staff after the categories | owner Q67 c |


## 2026-11-09 S3 B0: needs recorded for audit group B

The audit group B rows that had no API need got one (records only, nothing mocked yet; each is mocked when its slice
is built):

| AN | need | audit |
| --- | --- | --- |
| AN-155 | new orchard from the switcher, farm count / limit | AR-01 (form part) |
| AN-156 | kvartal export (14 columns) | LND-01 |
| AN-157 | parcel list paged per fruit group | LND-08 |
| AN-158 | land KPI «Bağ» and tenure split | LND-12 |
| AN-159 | lease annual basis and > 2 % area mismatch | LND-05 |
| AN-160 | kvartal season water and lake link | LND-16 |
| AN-161 | kvartal merged timeline | LND-17 |
| AN-162 | work entry creator / completer and linked records | FW-05 |
| AN-163 | below-norm and dose figures | FW-06 |
| AN-164 | field-work exports `fw`, `tabel` | FW-14 |
| AN-165 | opening stock import; replaced by AN-200 at build (S3 IM3, 2026-11-17) | M-04 |
| AN-166 | disposal line origin and unit price; mocked and built 2026-11-10 (S3 B4: `origin`, `parcelName`, `unitPrice`, oldest first, rows as stored per Q40 a) | M-08 |
| AN-167 | party opening balance «+ İlkin qalıq»: list / create / cancel, audit lines; mocked and built 2026-11-10 (S3 B1) | F-1 |
| AN-168 | income drawer journal harvest check; mocked and built 2026-11-10 (S3 B5, `journal` on the sale preview) | D-4 |
| AN-169 | ÖD receipt linked record; mocked and built 2026-11-10 (S3 B2, `link`, `isDeposit` on the cashbook row) | M-5 |
| AN-170 | Məsrəf split over kvartal groups (extends AN-120); mocked and built 2026-11-10 (S3 B6, `lines[].objectGroup`); still needed: the kvartal archive date | D-5 |
| AN-171 | shipment lot lines (extends AN-112); mocked and built 2026-11-11 (S3 B8b, card `LOT` / `PRODUCTION isRest` lines) | F2-01 |
| AN-172 | second unpriced count (extends AN-78); count mocked and built 2026-11-10 (S3 B4 `pricelessCount`); still needed: the bulk price list and write for unpriced field rows | M-07 |
| AN-173 | archived season Maya; mocked and built 2026-11-11 (S3 B7, `season` on the Maya reads, `archive` chips) | Y-3 |
| AN-177 | organisation land rollup `GET /v1/farms/rollup` (orchard rollup fields without `id` / `name`); mocked and built 2026-11-13 (S3 B13a, `orgRollupSchema`) | LND-07 |
| AN-178 | land reads for Aqronom: card, rows, history, tenure, lease schedule and farm rollups answer 403 today; the owner gave Aqronom the whole module to read (LND-27); not built, slice B14d | LND-27 |
Full rows: repo `docs/API_NEEDS.md`.

## 2026-11-12 S3 B12a: land KPI and group totals mocked

- AN-158: the farm rollup `GET /v1/farms/{id}` gains `orchardCount` (orchards with an active parcel), `ownedPercent`
  (owned area over all active area, whole percent, 0 when the area is 0) and `leasedPercent` (every other tenure);
  the app prints both percentages as given (`farmRollupSchema`, `LandKpis.tsx`).
- AN-22 (one-orchard part): `GET /v1/parcels/groups?farmId=` answers the totals of each fruit group over every active
  parcel (`parcelGroupTotalsSchema`), with the parcel list RBAC so Aqronom reads it (owner Q98 open, default a).

## 2026-11-12 S3 B12b: land list sorts, band and paging mocked

- AN-41: each `GET /v1/parcels` item gains `liveVarieties` (sort names with live trees, planting record order: creation
  order, owner Q101 open, default a).
- AN-19 / AN-40: each item gains `varietyBand`, runs `{fromRow, toRow, color or null}` (null = no planting), colours from
  the variety `color`.
- AN-157 stays open: the app reads every page (`landApi.allParcels`) and pages per fruit group itself.

## 2026-11-13 S3 B14b: the sort finder over every orchard

- AN-19 / AN-22: `GET /v1/parcels/variety-finder?variety` without `farmId` answers the sorts and hits of every orchard
  of the user that has an active kvartal (mocked): one `varieties` item per sort name, each hit with its `farmId`.
  Chip order is the backend's: the prototype lists sorts first seen over the kvartals in creation order across
  orchards (P:10833), the mock goes orchard by orchard.
- AN-178 (new): the land reads Aqronom lacks (owner answer LND-27). The app keeps the role list-only until slice
  B14d.
- Drafted for B15 (`docs/inventory/drafts/land-detail-cells.md`), rows not yet in repo `docs/API_NEEDS.md`: AN-179
  lease basis fields, AN-180 `waterSources`, AN-181 `seasonWater`, AN-182 field-material records and writes of a
  kvartal (extends AN-87), AN-183 the merged kvartal timeline. All five are mocked and read by the app since the
  group B14d + B15 (2026-11-14); AN-183 FIELD_WORK items carry `harvest`, `note`, `noMaterialReason` (gate G-2).

## 2026-11-14 S3 group FW-19: field-work reads and writes for more roles

Owner answer FW-19 (repo `docs/OWNER_QUESTIONS_2026-11-03.md:443`) and Q120 a / Q121 a (repo
`docs/questions/fw19-owner-answers.md`). All four are mocked in `src/mocks/handlers/fieldWork.ts` and read by the app.

- AN-184: field-work reads for Aqronom (AGRONOMIST): `GET /v1/work-entries`, `GET /v1/work-entries/{id}` and the
  catalogues the journal and the detail read; backend 3.06 gives the role nothing (D26⑥). Money masked as for the
  Operator (PF F-12, Q120 a).
- AN-185: `POST /v1/work-entries/{id}/cancel` for OPERATOR, lines of its own orchard; backend 3.06 lists Sahib /
  Menecer. Lock, fuel-issue and 409 rules as for Sahib.
- AN-186: attendance reads for VIEWER and AGRONOMIST (`GET /v1/attendance-days`, `GET /v1/work-entries/attendance`);
  backend PF F-11 / F-w list S Mü M (O for the day records), Baxış «RƏDD» in the product `Decisions.md:22` ⑦.
- AN-187: `GET /v1/work-entries/attendance` for OPERATOR with `earned` omitted (Q121 a; PF F-11 lists S Mü M).
- AN-17 (S3 B17, mocked): `GET /v1/parcels/{id}/links` → `{plantings, workEntries, materials, financeRecords}`;
  `DELETE /v1/parcels/{id}` 204 without links, else 409 `LOCKED` with the counts as `details`; `PATCH` archive needs
  `archiveReason` (trim ≥ 3) and stamps `archivedAt`, `archivedBy`, `archiveReason` (repo `docs/API_NEEDS.md`).
- AN-188 (S3 B16b / B16c, mocked): `GET /v1/parcels/{id}/rows/{n}` row card, with `losses` (the planting loss shape +
  `varietyName`, `who`).
- AN-189 (S3 B16c, mocked): `GET /v1/parcels/{id}/rows/{n}/materials` → the AN-182 field record + `shareMilli`
  (rounded), `approximate`, `note`; split rules of P:10792-10826.

## 2026-11-15 S3 group B19 + B20 + B17r: field-work people, figures and exports

All five are inferred (no `openapi.json`), mocked and read by the app; full rows in repo `docs/API_NEEDS.md`. Export
readers follow owner Q131 b: a type only for the roles that read its module, others get 403 (mock `readersOf`,
`src/mocks/handlers/exports.ts`).

- AN-162 (S3 B19a, FW-05): the work entry read gains `createdBy {name, at} | null`, `completedBy {name, at} | null`
  (any completion, an observation too: Q130 a) and `financeRecords [{docNo, kind WAGE | DRIVER, amount (null when
  masked; DRIVER kept, Q27 b), party, paid, paidByName (payer, else the record writer, P:15270), assignedByName}]`,
  wage first, a cancelled record left out (Q129 a).
- AN-163 (S3 B19b, FW-06): `belowNorm {reason, heads, unit, isHarvest, normPerHeadMilli, actualPerHeadMilli,
  normTotalMilli, actualTotalMilli, shortfallMilli (≥ 0), shortfallPct (0 when the norm is 0), source MANUAL | MEDIAN,
  sampleCount} | {reason} | null`; `doseDeviation {reason, limitPct, tankCount, items [{materialName, doseUnit,
  actualMilli, normMilli, deviationPct}]} | null`; the complete request sends `tankCount` (P:15242 `tankN`).
- AN-144 (S3 B20a, FW-14): `GET /v1/exports/preview?type=fw&farmId?` → `{rowCount}`, `GET /v1/exports?type=fw&farmId?`
  → `{fileName, content, rowCount}`; nine columns «Sənəd;Tarix;Bağ;Kvartal;İş;Plan;Fakt;Status;Briqada», every line of
  the scope (no journal filter, P:11005), «Briqada» the stored crew text, audit line by the backend.
- AN-164 (S3 B20b, FW-14): `type=tabel&farmId?&month=YYYY-MM` (the sheet month, else this month, P:14259); rows from
  the attendance records (staff per name, day-wage per line); the import part still waits.
- AN-156 (S3 B20c, LND-01): `type=kvartal&farmId?`; 14 columns, archived «arxiv», irrigation and tenure as the parcel
  detail reads them (Q133 a), «İcarə haqqı (₼/ha)» dropped without money (P:14236), the orchard's own term in the
  header and the name `agri-{term}-siyahisi-{date}.csv`, the base term under «Bütün bağlar» (Q132 b, Q137 open).

## 2026-11-15 S3 group F1 follow-ups: term texts, crew text, scope

- AN-190 (S3 F1b, mocked): `crewText` on every work entry read and on the timeline FIELD_WORK item (replaces the AN-183
  `crew` list): one name «{name} {n} nəfər», several «{A} + {B} · {n} nəfər», `''` with no crew (P:14185, P:11043).
- AN-191 (gate G-3, not mocked): the timeline structure note names the level-3 unit by the orchard's term («2 blok»,
  «blok arası boşluq …»; P:13107, P:13116-13117); the mock `src/mocks/parcelNotes.ts` still writes «seksiya».
- AN-144 / AN-175: the kvartal column header is the orchard's level-2 term («Kvartal» when unnamed or for «Bütün
  bağlar»). Full rows in repo `docs/API_NEEDS.md`.

## 2026-11-16 S3 group F2: term texts in the other modules

- AN-192 (owner Q147 b, mocked for Ziyan): `farmId` on Ziyan rows, Maya overview parcels and Maya explain lines, so
  each line names its own orchard's level-2 term under «Bütün bağlar». The «Sahədə işlək» field rows already carry it
  (AN-87); the stock orphan tip reads it (gate G-7).
- AN-193 (owner Q148 a, not mocked): server-written names with the orchard term instead of a literal «Kvartal» (stock
  place lines, field loss description, Ziyan `object`, expense record / group lines, Maya parcel names). Full rows in
  repo `docs/API_NEEDS.md`.

## 2026-11-17 security audit run-2

- AN-194 (not mocked): `POST /v1/auth/login`, `/refresh` and `/logout` accept only `application/json` and check
  `Origin`. Today a cross-site form can plant another account's refresh cookie (login CSRF); the mock accepts
  `text/plain`.
- AN-195 (not mocked): neutralise formula cells (`= + - @`, tab, CR) in every CSV export, not only `anbar` (AN-89). The
  mock `quote()` only doubles quotes. Full rows in repo `docs/API_NEEDS.md`.

## 2026-11-17 S3 group IM: import trio (AR-16, M-04, FW-14)

All mocked; full rows in repo `docs/API_NEEDS.md`. One rule for the three imports (owner Q160 b): the dry run answers
per row NEW / UNCHANGED / ERROR, and the write is all or nothing (422 and nothing written with any ERROR; existing rows
skipped, never filled).

- AN-195 (security audit, now partly mocked): formula-like cells get a leading `'` in the party file only
  (`formulaSafe`, `src/mocks/handlers/exports.ts`, Q169 a; the import drops one leading `'`). The imported field-work
  `who` / `note` free text reaches the `fw` export, so AN-195 applies there too (AN-201 note); the mock `fw` file still
  only quotes.
- AN-196 (owner Q165 b): the party import takes `LANDOWNER` (Ad, Telefon, Ünvan, VÖEN, Qeyd); landowners get their own
  export file `agri-reyestr-landowners-{date}.csv` without «Növ».
- AN-197 (IM1b): `POST /v1/imports/parties {type, farmId, dryRun: true, rows}` → per-row `{line, status, error {code,
  value}, values}` + `counts {new, unchanged, error, writable}`; codes NAME_SHORT, NAME_LONG (> 120, Q168 a),
  DUPLICATE_IN_FILE, KIND_INVALID (Q167 a), PHONE_INVALID, NAME_TAKEN. The same shape serves AN-200 and AN-201.
- AN-198 (IM1b): the write with `dryRun: false`, `source: IMPORT`, `{created, skipped}`; writers only, a held orchard
  required; one audit line per import (P:9562).
- AN-199 (IM2): `GET /v1/parties/export?type&farmId?` → `{fileName, content, rowCount}`; BOM, quoted, `;`, CRLF,
  creation order, «Mənbə» «import / əlavə · {bağ}» (Q170 b); no `farmId` = «Bütün bağlar»; Reyestr readers only.
- AN-200 (IM3, replaces AN-165): `POST /v1/imports/stock`; checks LOCKED, number cells (Q163 b), UNKNOWN_MATERIAL,
  QTY_NOT_POSITIVE, DUPLICATE_IN_FILE; a write adds one batch per new row: no document, `receivedOn: null`, first in
  FIFO, place «{bağ} anbarı» (Q171 a), no kassa / debt / expense; the lock dialog's open unpriced batches count it in
  every closed period (gate IM G-4).
- AN-201 (IM4): `POST /v1/imports/work-entries`; checks DATE_FORMAT, DATE_INVALID (Q178 a), LOCKED, number and whole
  head count (Q163 b), TASK_EMPTY, UNKNOWN_TASK, UNKNOWN_PARCEL / AMBIGUOUS_PARCEL (the word in the term position not
  checked, Q196 b), DUPLICATE_IN_FILE; a write adds completed lines with `imported: true`, nullable `parcelId`,
  `importedCrew {name, headcount}` for the detail (G-3), no money; the `fw` export writes «—» for a missing kvartal,
  plan and crew (G-1, G-2).

## 2026-12-02 AU5 global search and the final backend document (BX4)

- AN-25 (AU5): the header search is built against the mock; repo row `docs/API_NEEDS.md:38` rewritten on Q433 c
  (`6798f877`, gate AU5 G-1 / G-2) and «`q` under 2 → 200 with `[]`» (`2a5df3d6`, gate round 2 G-13). The request
  for the backend is BR-89 (`docs/backend/REQUESTS-2026-12.md`, now carried in `docs/backend/FINAL-2026-12.md` Part A).
- BX4: `docs/backend/FINAL-2026-12.md` is the one request document for the backend; it replaces
  `docs/backend/REQUESTS-2026-12.md` and `docs/backend/w9/BACKEND_REQUESTS.md` (its head «Replaces»), keeps their BR
  numbers (BR-01 .. BR-89) and cites AN ids as frontend records. Coverage of every pending route and key by
  `node scripts/backend-doc/pending-coverage.mjs docs/backend/FINAL-2026-12.md`: 158 / 158 (review2 «Resolution»).
- BR-59 «Reopen answer» (FF gate G-7, `docs/backend/w9/BACKEND_REQUESTS.md`): `writeOffRemoved` is true only when a
  live lot remainder row was removed; a remainder row already cancelled with the × answers false.
- No other AN row changed since the Phase BG ingest (`git diff b90a9e80..e935776b -- docs/API_NEEDS.md`: one line,
  AN-25).

## 2026-12-02 group BF: alerts, materials import, party-less tara credit

Repo rows `docs/API_NEEDS.md:19` (AN-6), `:22` (AN-9), `:335-338` (AN-326 .. AN-329), `:340` (AN-330); all `open`.
Module pages [[Alerts]], [[Registry]], [[Finance]], [[Materials and Stock]].

| ID | Need | Mocked as |
|---|---|---|
| AN-6 | Bell count | answered by `GET /v1/alerts/summary` `total`, polled 60 s (BF2a); repo status still `open`, prototype cite stale (gate BF nit G-11) |
| AN-9 | Registry import / export | now also the Materiallar catalogue (BF1): mock `POST /v1/imports/materials`, `GET /v1/materials/catalog/export` |
| AN-326 | Names on `AlertResponseDTO`: `partyName`, `userName`, `materialName` + `unitName`, `machineName`, `tankName`, `varietyName`, `productName` + `parcelPosition`, `taskName`, `names[]` | optional fields in `src/features/alerts/schemas.ts`; the mock joins them (`withNames`); absent = «—» |
| AN-327 | Finance figures on alert rows: `balance` (A9), `count` + `names` (A10), `harvestedGram` / `soldGram` (A13), `ageDays` / `thresholdDays` / `productName` (shipments, lots), `ageDays` (tara), `leftGram` / `place` / `lotId` / `isPurchase` (lots) | optional fields, mock |
| AN-328 | Field figures: `taskName`, `reason`, `doseLines[]`, `count` + `userId` on attendance_pending, `everyDays`; summary `belowNormRows` | optional fields, mock derives them; without `belowNormRows` the period row shows with «Sahə» |
| AN-329 | Machinery figures: `dueDate` (inspection), `diffMilli`, `pctE1`, `tolPct`, `lossAmount` (null without money read), count `docNo`, `lphMilli` | optional fields, mock fixed rows (Texnika not built, Q17) |
| AN-330 | A credit record without a party: OWED with `remaining` = amount, `partyFix` on `GET /v1/finance/events/{id}`, `PATCH /v1/finance/events/{id}/party {farmId, updatedAt, partyId}` (Q631 a, Q639 a) | mock `src/mocks/handlers/finance.ts` (BF3) |

Backend requests filed in `docs/backend/w9/BACKEND_REQUESTS.md` (index rows `:1110-1118`):

- BR-90 alerts «Görüldü» per user: `seenKey` per row, `seen` query on the list and summary, `PUT /v1/alerts/seen
  {farmId, key, seen}` (Q632 a).
- BR-91 no FINANCE alert and no money figure without money read, also in the summary counts (P:14656, Q611 a).
- BR-92 `belowNormDays` absent = each farm's own `belowNormWindowDays` (Q635 a).
- BR-93 `wage_payday_today` (P:14664). BR-94 `lot_open_long`, `lot_maya_incomplete`, `lot_ready_to_close`
  (P:14716-14721). BR-95 `tara_out_long` (P:14739-14750).
- BR-96 `POST /v1/imports/materials` (party import shape, all or nothing, Q637 a, Q640 a). BR-97 `GET
  /v1/materials/catalog/export`.
- BR-98 the party-less credit record: its debt, then its party once (Q631 a, Q639 a).
- The BR-14 contradiction (openapi:31661 AGRONOMIST 403 on `/v1/alerts` against rbac-matrix read) is noted under
  BR-14; the app lets the Aqronom read.

## 2026-12-02 group BF1x: catalogue imports and exports

Repo row `docs/API_NEEDS.md:22` (AN-9, `open`): now also the Günəmuzd kateqoriyaları (BF1b), Sortlar (BF1c) and
Əməliyyatlar (BF1d) catalogue import / export, all mocked, plus «each catalogue import write and export adds one audit
line «Reyestr · import / ixrac» with the catalogue's prototype label (P:9562, P:14321), as AN-198 / AN-199 for the
parties; the mock writes none» (gate BF1x G-2, `09a0e523`). Module page [[Registry]].

| ID | Need | Mocked as |
|---|---|---|
| AN-9 | Registry import / export, four catalogues and their audit lines | `POST /v1/imports/{materials, worker-categories, varieties, task-types}`, `GET /v1/{materials/catalog, worker-categories, varieties, task-types}/export`; no audit line in the mock |

Backend requests in `docs/backend/w9/BACKEND_REQUESTS.md` (sections `:965-1110`, index rows from `:1221`):

- BR-96 / BR-97 (materials) now carry the audit sentences; BR-97 «Bütün bağlar» changed to each farm's own rows with a
  last «Bağ» column (Q645 a; was «a name once», `a599bf9f`).
- BR-99 `POST /v1/imports/worker-categories` (Q641 a, Q650 a); BR-100 `GET /v1/worker-categories/export`.
- BR-101 `POST /v1/imports/varieties` (Q642 a month table is the frontend's proposal, Q643 a); BR-102 `GET
  /v1/varieties/export`.
- BR-103 `POST /v1/imports/task-types` (Q644 a; norm = the farm's hand norm, BR-29); BR-104 `GET /v1/task-types/export`.
- Each import: audit «{label} — CSV/paste: {created} yeni · {skipped} dəyişiksiz»; each export: «— → {fileName}
  ({rowCount} sətir) — {label}»; labels «Materiallar», «Günəmuzd kateqoriyaları», «Sortlar», «Əməliyyat növləri».

## 2026-12-03 group FX5: contract leftovers and owner defaults

Repo rows `docs/API_NEEDS.md:341` (AN-332), `:342` (AN-331), `:343` (AN-333); all `open`. Module pages [[Registry]],
[[Orchards and Land]], [[Materials and Stock]].

| ID | Need | Mocked as |
|---|---|---|
| AN-331 | Amount caps the contract does not name: rule, `details.field` and cap of a material purchase (`POST /v1/purchases`) or tara purchase (`POST /v1/tara-moves/purchases`) past SUMMED_AMOUNT_MAX; the range the late price 422 `3.0.9-2` holds (`POST /v1/price-overrides`) | purchase / tara: nothing built, the generic error stays (FX5b-15 / -16); late price: `src/mocks/handlers/materials.ts` price-overrides on an ASSUMED range, the app shows «Bu qiymət sistemin saxlaya biləcəyindən böyükdür» |
| AN-332 | Two refusals not named on their routes: the parcel PATCH 422 `3.4.5-amount` on a size field (first sent or first changed) and the employee delete 403 `3.10.5-pending-salary` (which role, which owed month) | `src/mocks/tenure.ts` `geometryAmountViolation` names the first size key sent (always `rowGroups`); `src/mocks/handlers/employees.ts` delete with `finance.ts` `isOwedSalary` and the «Maaşı dəyişə bilər» toggle |
| AN-333 | The «Bağ» column on the four catalogue imports: another farm's line skipped with `skipped[].reason` `OTHER_FARM`, an empty cell the picked farm, an unknown farm name a row error on `column: 'Bağ'` | `src/mocks/handlers/parties.ts` `farmScopedRecords` in the four planners; app schema `catalogImportResultSchema` (openapi `ImportResultDTO` has no `OTHER_FARM`) |

Backend requests in `docs/backend/w9/BACKEND_REQUESTS.md`:

- BR-105 (`:1129`) amount caps named in the contract: status, `code`, `rule`, `details.field`, cap in qəpik of the
  purchase / tara refusal, and what the `3.0.9-2` line range is measured on (Q655 a).
- BR-106 (`:1142`) the geometry `3.4.5-amount` and delete `3.10.5-pending-salary` refusals in the route descriptions;
  the edit wizard always sends all five size keys, so please name the first CHANGED size field (Q656 a, Q657 a).
- BR-96 (`:965`) gains the «Bağ» rule (Q651 a, Q658 a; BR-99, BR-101, BR-103 point to it). The backend reads the names
  against the organisation's farms; the mock against the caller's farms, the same for every demo writer (gate FX5 G-10).

## 2026-12-03 group DS: Dashboard (İdarə paneli)

Repo rows `docs/API_NEEDS.md:344-355` (AN-334 .. AN-345), all `open`. Module page [[Dashboard]]; the app shows «—» (or
the backend figure as given) until each lands. The backend has the dashboard routes (`/v1/dashboard/summary`,
`/signals`, `/monthly-chart`, `/season-yield`, `/recent-operations`); these are the fields they lack.

| ID | Need | Today in the app |
|---|---|---|
| AN-334 | H2 «Olacaq pul» with the inter-farm debts netted in (P:8708); `expected` has no inter-farm part | `expected` as given |
| AN-335 | S0 pay day: today's wage total, the count and names of the groups due today (`payroll-today` has only per-group flags) | card on a pay day, sum / count «—», no names (Q669 a) |
| AN-336 | S1 «{n} nəfər/briqada»: count of owed people / crews on `signals.employeeDebt` | «— nəfər/briqada» (Q660 b) |
| AN-337 | B1 / B2 with the inter-farm part: `receivable.interFarm`, `payable.interFarm`, totals including them | backend totals; bağlararası line from `/balances/summary` (BR-62) or «—» (Q665 c) |
| AN-338 | I3 «Sərmayə (capex)» = records + «İlkin sərmayə»: `initialInvestment`, `capexTotal` on the summary (Viewer cannot read `initial-investment`) | `capexAllYears` (Q671 a) |
| AN-339 | I4 «Ziyan — {il}»: `lossYear {count, value, trees}` on the summary | «—» (Q672 a) |
| AN-340 | Chart «İlin xalisi»: `netToDate` on `monthly-chart` | «İlin xalisi: —» |
| AN-341 | Chart cross mark: `crossMonth` ('YYYY-MM' \| null) on `monthly-chart` | no mark |
| AN-342 | Yield `totalGram` and each row's `sharePct` | «—» |
| AN-343 | Yield under «Bütün bağlar» merged by variety name over the farms | one row per farm × variety |
| AN-344 | Recent rows: `taskName` (R-25) and the parcel label snapshot, as AN-325 | «—» for a deleted task type; archived parcels named from the archived list (gate G-7) |
| AN-345 | Yield `varietyName` as written (R-25), for a sort deleted since | live name, else the optional `varietyName`, else «—» (gate G-6) |

Backend requests in `docs/backend/w9/BACKEND_REQUESTS.md`: BR-107 (`:1165`) «Olacaq pul» with inter-farm, BR-108
(`:1177`) pay-day signal, BR-109 (`:1190`) owed people / crews count, BR-110 (`:1201`) debt cards with inter-farm,
BR-111 (`:1214`) capex with the initial investment, BR-112 (`:1227`) the year's losses, BR-113 (`:1239`) chart net to
date and cross month, BR-114 (`:1255`) the chart route description still says six months (docs only), BR-115
(`:1265`) yield total, shares and one row per variety name, BR-116 (`:1282`) recent names as written, BR-117 (`:1294`)
yield sort name as written. Still pending from earlier and read by the dashboard: BR-62 / AN-104 (`/balances/summary`
inter-farm fields; real backend 422), BR-78 (`/balances/wages/categories`; real backend 404), AN-115 (`/exports/preview`;
real backend 404).

## 2026-12-03 group FF: Kassa party-less line

Repo row `docs/API_NEEDS.md:356` (AN-346), `open`; backend request BR-118 (`docs/backend/w9/BACKEND_REQUESTS.md`), goes
to backend document 2. Module page [[Finance]].

| ID | Need | Today in the app |
|---|---|---|
| AN-346 | `payableNoPartyLastDate` on `GET /v1/balances/summary` for the «Təchizatçısız» line (P:2153, P:8325, Q646 a) | «son hərəkət —» |

## 2026-12-03 group LG: Audit log

Repo rows `docs/API_NEEDS.md:357-363` (AN-347 .. AN-353) and `:187` (AN-174, the export, inferred earlier); backend
requests BR-119 .. BR-125 (`docs/backend/w9/BACKEND_REQUESTS.md:1318-1400`), sent in backend document 2 Part L
(`docs/backend/DOC2-2026-12.md`; not sent yet, waits for the Agronomy part). Live probes on backend `cdf45683`
(`scripts/parity/lg/out/lg*-backend.txt`). Module page [[Audit]].

| ID | BR | Need | Today in the app |
|---|---|---|---|
| AN-347 | BR-119 | `meta.totalAll` (+ `totalAllCapped`) on `GET /v1/audit`: the reader's unfiltered total | «{n} / — qeyd» |
| AN-348 | BR-120 | `sort` (`occurredAt` / `actorName` / `sourceModule` / `operation`) and `dir` on `GET /v1/audit`, before the page cut | sent after a head click (Q682 a); real backend 422, list error (Q685) |
| AN-349 | BR-121 | finance record kind on `finance` rows (Gəlir, Məsrəf, Sərmayə, Kassa, Maya, Ziyan) | every finance row reads «Maliyyə» |
| AN-350 | BR-122 | display name of each id in `diff`, as at the write | raw id unless it is one of the reader's orchards (Q681 a) |
| AN-351 | BR-123 | search by the shown words (document 2: the app sends `qModule` / `qOperation` / `qFrom` / `qTo` codes) | `q` matches codes only (`q=giriş` 0 rows); LGF1 |
| AN-352 | BR-125 | field catalogue of `diff` (words, unit, kind per field) | known fields worded in the app, the rest raw |
| AN-353 | - | which failed sign-ins are journalled («⛔ giriş cəhdi», P:16721-16733) | no row: the backend writes none |
| AN-174 | BR-124 | the «Audit jurnalı» export file and its own `report` row | mocked; real backend 404, drawer stays open |

## 2026-12-04 group AG: Agronomy

Repo rows `docs/API_NEEDS.md:364-377` (AN-354 .. AN-367, all `open`); backend requests BR-126 .. BR-138
(`docs/backend/w9/BACKEND_REQUESTS.md:1400` .. `:1535`, index `:1689-1701`), sent in backend document 2 Part M
(`docs/backend/DOC2-2026-12.md:556`, `2814eb61`; document 2 not sent yet, backend-developer read of Parts L + M
pending). Backend `cdf45683`. Module page [[Agronomy]].

| ID | BR | Need | Today in the app |
|---|---|---|---|
| AN-354 | BR-126 | `meta.openCount` on `GET /v1/agro-tasks` («Açıq: N» without executed ones) | mocked; real backend: second read `status=OPEN&limit=1`, its `meta.total` |
| AN-355 | BR-127 | `dueDate`, `isLate`, `lateDays`, `meta.lateCount` | mocked; no late pill on the real backend |
| AN-356 | BR-128 | derived state OPEN / IN_WORK / EXECUTED / DONE from linked work entries | mocked (`stateOf`); real backend OPEN / DONE |
| AN-357 | BR-129 | structured recommendation: «AQ-nnn» number, target, preparations + dose, method, due day, sorts (Q686 a, Q687 a) | mocked; real backend create refuses the keys (422), number «—» |
| AN-358 | BR-130 | list over the caller's farms without `farmId` («Bütün bağlar», Q693 a) | one read per orchard, merged by the app |
| AN-359 | BR-131 | evaluation route and right (Owner, Agronomist; Q690 a) | mocked (AG6) |
| AN-360 | BR-132 | fact of an executed recommendation (material lines, dose, deviation, reasons; AN-75) | mocked (`factOf`); no fact line on the real backend |
| AN-361 | BR-133 | evaluation due days («İcradan N gün keçib») | mocked (`evaluationDueDays`) |
| AN-362 | BR-134 | list order: late, open / in work, executed / closed, newest day | the app sorts by the backend's flags (sort only) |
| AN-363 | - (DOC2 optional request) | observation feed in one read per orchard (observation filter, repeatable `status`, `limit` 8) | task types, then one work-entries read per observation type and status, merged, first 8 |
| AN-364 | BR-135 | the organisation's target list (base 9 + «Başqa», one name once, Q699 a) | mock `GET /v1/agro-targets`; real backend 404, only «Başqa» |
| AN-365 | BR-136 | planted varieties of a parcel for the Aqronom (form «Sort») | real backend plantings 403 for the Aqronom, no Sort field; mock 200 (LND-27, AN-178); DOC2: document 1 BR-39 |
| AN-366 | BR-129, BR-135, BR-137 | the save: structured fields, `text` optional, `docNo`, «Başqa» target row, duplicate preparation refused, journal diff, one transaction | structured keys to the mock only; real backend gets `text` with the picks folded in (Q701 a, gate G-2), over 200 blocks |
| AN-367 | BR-128, BR-131, BR-138 | «Təsirli oldu» evaluation route, «Təkrar lazımdır» as `repeatOfId`, plan line `recommendationId` (AN-75) | buttons only on an executed row (never on the real backend); `repeatOfId` / `recommendationId` to the mock only |

2026-12-04 group NT: AN-368 (`docs/API_NEEDS.md:378`, BR-139) the task norm's bounds (largest norm, decimal rule) for the
norm input and its import; today no maximum and three decimals kept silently (NT-27, gate BF1x G-10). Status open.

## 2026-12-04 group TX: Machinery and fuel

Repo rows `docs/API_NEEDS.md:379-386` (AN-369 .. AN-376, all `open`); backend requests BR-140 .. BR-147 in backend
document 2 Part N (`docs/backend/DOC2-2026-12.md:974`, `513dbcac`; P2: BR-142, 143, 144, 146, 147; P3: BR-140, 141, 145;
document 2 not sent yet). Mock-only routes in `src/mocks/contractDrift.ts` (`slice: 'pending'`). Module page [[Machinery]].

| ID | BR | Need | Today in the app |
|---|---|---|---|
| AN-369 | BR-140 | system machine type names in the user's language (`GET /v1/machine-types` sends English `name` and a `systemKey`; TX1-42) | the app maps `systemKey` to its az / en label; a new system key shows its English name |
| AN-370 | BR-141 | `typeName` and `driverName` on the machine list item, so the list is one read (TX1-49) | joins `/v1/machine-types` and `/v1/employees` per orchard; a failed join shows «Texnika» and no driver |
| AN-371 | BR-142 | `figures.runningValue`: fuel + repair + other running-cost total (TX2-14, TX2-30) | implement «Xərclər» KPI and the «Cəmi» row show «—» (the app never adds the parts) |
| AN-372 | BR-143 | a machine's work history `GET /v1/machines/{id}/work-entries` (as tractor or implement, period, pages of 20, sum; TX3) | mock only; real backend 404 → «İş tarixçəsi» «—»; also read by the issue's work link (TX8) |
| AN-373 | BR-144 | a tank's open FIFO batches oldest first and their count (TX6-18) | no batch box on the real backend (the app does not rebuild batches) |
| AN-374 | BR-145 | the author of a fuel movement (`createdById` + `createdByName`; TX6-43 «Yazan») | time only on the real backend |
| AN-375 | BR-146 | fuel purchase preview `POST /v1/fuel-moves/purchases/preview` (amount, kassa balance, overdraft; TX7-33, TX7-35; extends AN-81) | mock only; real backend 404 → «CƏM» «—», the over block only after the save's 409 |
| AN-376 | BR-147 | fuel count preview `POST /v1/fuel-moves/counts/preview` (expected, difference, optional loss value; TX8-29; as AN-85) | mock only; no «Fərq» line, the reason follows the equality check and the save's 422 R-12 |

## 2026-12-04 group AM: audit rows the mock carries

Repo rows `docs/API_NEEDS.md:387-391` (AN-377 .. AN-381, all `open`); backend requests BR-148 .. BR-152 in backend
document 2 Part P (`docs/backend/DOC2-2026-12.md:1217`, `242115b1`; BR-152 text corrected in
`docs/backend/w9/BACKEND_REQUESTS.md` by `0a79c98f`: the backend sends ids only, the app joins today's names). Document 2
not sent yet. Module pages [[Finance]] (all five).

| ID | BR | Need | Today in the app |
|---|---|---|---|
| AN-377 | BR-148 | `months` (YYYY-MM of open confirmed salaries `MW-`) and `otherCount` on the `GET /v1/finance/payroll-today` employee row (audit F-3, AM1-1 .. AM1-4) | mock only; real backend row without the months |
| AN-378 | BR-149 | a crew's own pay period: `PUT /v1/worker-categories/{id}/pay-period` (WEEKLY / BIWEEKLY / MONTHLY / null, Owner), read back as `payPeriod` (audit F-4, Q707 a) | mock only (contract drift pending); real backend has no crew rows yet (BR-78 404), so no chip |
| AN-379 | BR-150 | void cash check on open: `GET …/void-check` for payments, cash operations, finance events → `{block: null \| {code OVERDRAFT \| HARD_CAP_RETRO, …}}` (audit M-18) | mock only; real backend: the block after the save's 409 |
| AN-380 | BR-151 | `carrySeasonId` on a Maya CARRY_IN / CARRY_OUT line (Q708 a, audit Y-8) | button shown, off, reason `title` (AMF G-8) |
| AN-381 | BR-152 | `formerNames: string[]` on finance list rows (Məsrəf, Sərmayə, Gəlir): names the record was written with that differ from today's (audit F-7) | mock only; real backend no text |

## 2026-12-05 group AV: the open «not verified» audit rows

Repo rows `docs/API_NEEDS.md:392-394` (AN-382 .. AN-384, all `open`); backend requests BR-153 .. BR-155 in
`docs/backend/w9/BACKEND_REQUESTS.md:1719-1760` (gate `docs/inventory/gates/av-group.md` «Holds»). Module pages
[[Field Work]] (AN-382), [[Finance]] (AN-383, AN-384).

| ID | BR | Need | Today in the app |
|---|---|---|---|
| AN-382 | BR-153 | complete preview `agronomy {kind: 'NO_RECOMMENDATION', …}` for a spray no recommendation is linked to; the complete takes `agronomyReason` (trimmed ≥ 3) and stores it on the entry (audit FW-21, Q713 a) | mock only (`src/mocks/agronomy.ts` `agronomyOf`); real backend: no box, no reason asked |
| AN-383 | BR-154 | `sprayedOn` (ISO date) and `phiDays` (int) on each sale preview `phi.entries[]` item (audit D-16, Q715 a) | mock only; real backend the short «{material}: {safe} tarixinə qədər» text |
| AN-384 | BR-155 | `fuelStock` (boolean) on `GET /v1/finance/events/{id}`: true for the expense a fuel purchase wrote (audit M-12) | mock only; real backend no «Təsvir — Yanacaq anbarına mədaxil …» line |

## 2026-12-06 group OA: the owner's answers of 2026-12-06

Repo rows `docs/API_NEEDS.md:395-398` (AN-385 .. AN-388, all `open`); backend requests BR-156 .. BR-159 in
`docs/backend/w9/BACKEND_REQUESTS.md` and backend document 2 part Q (`docs/backend/DOC2-2026-12.md`, `ebd3ef0e`,
`107d1e83`); BR-119 amended (`totalAll` per `farmId`, `521e2a13`), BR-118 / BR-158 the app reads `lastDate` (`4c219cb1`).
Gate `docs/inventory/gates/oa-group.md` «Holds». Module pages [[Audit]] (AN-385), [[Finance]] (AN-386, AN-387),
[[Registry]] (AN-388).

| ID | BR | Need | Today in the app |
|---|---|---|---|
| AN-385 | BR-156 | audit `operation` filter by the action word (Q677 b): `GET /v1/audit` and the export take `operation` repeated, each the whole code or its last part (`created` matches `parcel_created`); today one exact code (`audit-list-query.dto.ts:59-63`, `audit.repo.ts:61-62`) | mock full; real backend only «giriş etdi» / «çıxış etdi» find rows, other words 0 rows (Q718 Default a, open) |
| AN-386 | BR-157 | dashboard «Verəcək» counts the open party-less credit debt (Q674 b): `payable.noParty` (int64 ≥ 0) on `GET /v1/dashboard/summary`, counted in `payable.total` and `expected` | mock; real backend `payable` without it (`dashboard.service.ts:91-99`) |
| AN-387 | BR-158 | party-less payable debt per orchard (Q684 b): `payableNoPartyByFarm: [{ farmId, amount, lastDate }]` on `GET /v1/balances/summary` (Σ = `payableNoParty`; `lastDate` the newest open OWED `businessDate`, OA5) | mock; real backend `/balances/summary` 422, card «—» |
| AN-388 | BR-159 | money switch and Finance level are one rule (Q611, 2026-12-06): Finance VIEW / FULL ⇒ money on; a write that breaks it is 422 `4.3-money-finance` (proposed id); stored inconsistent rows migrate to money on | app + mock enforce it (`seesMoneyWith`); real backend `seesMoney` = Finance read already (`money-visibility.helper.ts:15-17`), the separate flag waits for AN-309 |

## 2026-12-10 group LIC2: licence by bank transfer

Repo row `docs/API_NEEDS.md:399` (AN-389, `open`); backend document 3 BR-168, BR-171, BR-172
(`docs/backend/DOC3-2026-12.md`, `trialDaysLeft` proposed in the 2026-12-11 revision, `DOC3-review-2026-12-11.md` L-5).
Module page [[Super Admin]] (LIC2 section).

| ID | BR | Need | Today in the app |
|---|---|---|---|
| AN-389 | BR-168, BR-171, BR-172 | the trial's day count beside `trialUntil` on the «Lisenziya» list row and the profile (`trialDaysLeft`, «today» as BR-170); the alert carries `days` only inside the 7-day window or after the end, and the app must not count days (LIC2b B-15, lic2 «Backend points» 1) | not mocked: the row shows the date and the TRIAL alert's `days` |
