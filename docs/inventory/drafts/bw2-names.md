# BW2 - names from the record, no `includeDeleted` (owner Q450 a) - inventory and behaviour table

Status: BW2a (field work) and BW2b (plantings + land: variety / product names, mock `listed()` 422) built 2026-11-19.
Reader map: `docs/inventory/drafts/bw2-readers.md`. API need: AN-280 (`docs/API_NEEDS.md`); backend request BR-22
(`docs/backend/w9/BACKEND_REQUESTS.md`).

Rule (Q450 a, vault R-25 `3.10-registry.md:73`, R-55 `Backend Handoff.md:306`): a record shows the name stored on it.
The backend never lists a deleted row and answers 422 to `includeDeleted`; a switched-off (not deleted) row stays in
the list (Q276 b), so the pickers keep filtering `active`. No prototype screen changes: the prototype stores names as
text on its records (P:9696, P:9671), which is what the snapshot reproduces. No new UI text, no layout change.

## BW2a - field work

| #   | input / action                                                                 | expected result                                                                                                                                                                 | source                                                | test                                   |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------- |
| N-1 | Sahə işləri opens (task types, worker categories, staff lists)                 | the three reads carry no `includeDeleted`                                                                                                                                       | BR-22, Q450 a                                         | `fieldWorkNamesBw2a` N-1               |
| N-2 | `GET /v1/work-entries`                                                         | each line has `taskUnit` and `names` for its crew categories and monthly staff                                                                                                  | AN-280                                                | N-2                                    |
| N-3 | a used day-wage category is deleted, then Sİ-007 detail opens                  | «İcra edənlər» names the category as written                                                                                                                                    | R-25; P:15259 (detail crew line)                      | N-3 (red after the API drop)           |
| N-4 | the line's monthly staff and its task are deleted, then Sİ-008 detail opens    | staff names as written; the fact keeps the task's unit («420 metr»)                                                                                                             | R-25; P:15240 fact text                               | N-4 (red after the API drop)           |
| N-5 | a category and a person are deleted, then the October sheet opens              | the «artıq» line and the staff lists name them from the sheet's `names`                                                                                                         | AN-280; P:14540-14543                                 | N-5                                    |
| N-6 | a category is renamed after its records were written                           | old records keep the old name (R-25); `attendance.test` FW-01b nits writes its records under the new names                                                                      | R-25                                                  | `attendance` FW-01b nits               |
| N-7 | pickers (plan drawer, complete dialog, attendance dialog, finance / materials) | live rows only; a deleted person or category is no longer offered (before: `ExpenseDrawer.tsx:311`, `PaymentDialog.tsx:193` offered deleted staff, they had no `active` filter) | Q276 b                                                | finance + materials suites (618 / 618) |
| N-8 | a line or a day without a stored name (older mock records, tests)              | falls back to the list, then «—»                                                                                                                                                | `useFieldWorkLookups.ts` `personName`, `categoryName` | typecheck + suites                     |

Mock: `recordNames` / `taskUnitOf` (`src/mocks/fieldWork.ts`) are taken when a line (seed, plan, import) or an
attendance day is written; the monthly sheet joins its records' `names`. The registry tests that still ask for
`includeDeleted` (D-1, D-3, D-4, RS1a S-21, RS2a) move to the record name in BW2b with the `listed()` change.

Not covered: a still-planned line whose task was deleted completes as a plain task (no `systemKey`, `needsMaterial`
from the line); the backend keeps the FK, so its own completion rules still apply (BR-22).

## BW2b - plantings + land

Records gain the snapshot fields (AN-280 widened): parcel and season `productName`, planting `varietyName`; the work
entry `names` also covers its `varietyIds` and harvest `varietyId`. `useProductName(farmId)` answers
`(productId, stored?) => stored ?? list name ?? '—'`; `usePlantingsByParcel` `varietyName(varietyId, stored?)` answers
`stored ?? the name on the orchard's planting records ?? list name ?? '—'` (a variety id with no record of its own, such
as a row-map run or a season sort row, reads the planting that named it). Products and varieties are read without
`includeDeleted`; the mock `listed()` answers 422 to it.

| #    | input / action                                                                                                   | expected result                                                                                                                                                                                                   | source                                    | test                            |
| ---- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------- |
| N-9  | Torpaq and Əkinlər open (products, varieties)                                                                    | the two reads carry no `includeDeleted`                                                                                                                                                                           | BR-22, Q450 a                             | `plantingsLandNamesBw2b` N-9    |
| N-10 | `GET /v1/parcels`, `/v1/seasons`, `/v1/plantings`, `/v1/work-entries`                                            | parcel and season carry `productName`, planting `varietyName`; a work line's `names` names its `varietyIds` and its harvest split sorts                                                                           | AN-280                                    | N-10                            |
| N-11 | the used product «Alma» (f1) is deleted, then Torpaq opens                                                       | the «Alma bağı» group header and the row «Alma ·» keep the name (desktop table and phone cards)                                                                                                                   | R-25; P:10892 group header                | N-11                            |
| N-12 | same deleted product: the 1-ci kvartal detail; «Şaftalı» deleted and its 4-cü kvartal archived, then the archive | the detail reads «Alma bağı · 1-ci kvartal»; the archive row «Şaftalı bağı · 4-cü kvartal»                                                                                                                        | R-25; P:864-873                           | N-12                            |
| N-13 | same deleted product: Əkinlər list, the 1-ci kvartal panel, the season strip                                     | heading «Alma», panel «Alma · 1-ci kvartal», strip «Quba Bağı · Alma · 01.01.2026 → açıq» (season `productName`)                                                                                                  | R-25                                      | N-13                            |
| N-14 | the used variety «Fuji» (f1) is deleted: Əkinlər list, panel rows, row map, Tarixçə, loss dialog                 | «Golden · Fuji · Rozblov», the Fuji row, the segment title «Fuji · cərgə 60–75» and the loss dialog «Sort» keep «Fuji»                                                                                            | R-25; planting `varietyName`              | N-14                            |
| N-15 | same deleted variety: Sezonlar panel sort rows                                                                   | the season sort row names «Fuji» (from the planting records)                                                                                                                                                      | R-25                                      | N-15                            |
| N-16 | same deleted variety: Sahə işləri journal and the entry detail of Sİ-024 (`varietyIds`), Sİ-007 (harvest split)  | the journal sub-line and the detail keep «Fuji»; the fact «4 t (Golden 3 t, Fuji 1 t)» keeps the sort                                                                                                             | AN-280; P:15240 fact text                 | N-16                            |
| N-17 | «Alma» and «Fuji» are renamed after their records were written                                                   | the land list, the plantings list and the panel keep «Alma» / «Fuji» (R-25); a planting written after the rename carries the new name (kvartal / season product name replaced by OA3, owner Q463 b: current name) | R-25                                      | N-17                            |
| N-18 | a registry list is asked with `includeDeleted` (`listed()`: varieties, products, task types, staff, categories)  | 422 VALIDATION; registry tests D-1 / D-3 / D-4, RS1a S-21, RS2a now check that the list drops the row and the record keeps the name                                                                               | Q450 a                                    | N-18; registry suites           |
| N-19 | pickers: planting drawer product / variety, Capex / Expense product groups, sort finder hit                      | live list only; a deleted product or variety is no longer offered, a switched-off one stays out by `active`                                                                                                       | Q276 b                                    | N-19; plantings, finance suites |
| N-20 | a planting whose variety was deleted is edited                                                                   | the variety select keeps the planting's own variety under its stored name (the list no longer has it)                                                                                                             | 3.10 «aktiv süzgəci yeni seçimlərə»; R-25 | N-20                            |
| N-21 | a record without a stored name (older mock records, test fixtures)                                               | the list name, then «—»                                                                                                                                                                                           | `useProductName`, `usePlantingsByParcel`  | typecheck + suites              |

Call sites, stored vs list (BW2b):

| site                                                                                                | reads                                                  |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `ParcelTable` orchard header, group header, row; `ParcelCardList` group header, card                | stored (`parcel.productName`, group: its first parcel) |
| `ParcelDetailView`, `ArchivedParcels`                                                               | stored                                                 |
| `LossDialog` parcel, move targets, target hint                                                      | stored (each a parcel record)                          |
| `ParcelPlantingList` row and group title; `ParcelPlantingPanel` title; `PlantingsView` dialogs      | stored                                                 |
| `PlantingsView` «Bütün bağlar» search rows                                                          | stored, then the list                                  |
| `SeasonsPanel` parcel rows, season label / product (`season.productName`); `SeasonStrip`            | stored                                                 |
| `PlantingDrawer` parcel options                                                                     | stored (parcel record)                                 |
| `PlantingDrawer` form `productId` (lifespan placeholder, calc), product picker                      | list (picker)                                          |
| `CapexDrawer` / `ExpenseDrawer` product groups (`productName(id)`)                                  | list (picker)                                          |
| `CapexDrawer` / `ExpenseDrawer` parcel options, `WriteOffRecordDialog`, `IncomeDrawer` sort product | stored (parcel record)                                 |
| `useFieldWorkLookups` `parcelName`                                                                  | stored (parcel record)                                 |
| `SortFinder` hit                                                                                    | list (finder result over live rows)                    |
| variety: panel rows, Tarixçə, loss / delete / replant / void dialogs                                | stored (`planting.varietyName`)                        |
| variety: row-map runs, season sort rows, planted-variety options (complete, plan, expense, income)  | the orchard's planting records, then the list          |
| variety: journal, entry detail, fact split                                                          | the entry's `names`, then as above                     |

Not covered: a capex / expense product group whose product was deleted while its parcels stay reads «—» in the picker
(pickers read the live list by decision; the parcel options under it keep the name).
