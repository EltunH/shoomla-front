# BW2 - drop `includeDeleted`, names from the record (owner Q450 a) - reader map

Status: draft input for BW2 (2026-11-19, read-only code map, not live-checked). Q450 a: a record shows the name stored
on it (vault R-25 `3.10-registry.md:73`, R-55 `Backend Handoff.md:306`); the backend never returns deleted rows and
answers 422 to `includeDeleted`. Backend request: `docs/backend/w9/BACKEND_REQUESTS.md` (name snapshot item).

## Request sites (5)

`src/features/field-work/api/fieldWorkApi.ts:98-111` task types, worker categories, employees;
`src/features/land/api/landApi.ts:149-153` products; `src/features/plantings/api/plantingsApi.ts:82-83` varieties.
Mock: `src/mocks/db.ts` `listed()` (the `includeDeleted` branch), comments `handlers/employees.ts:172`,
`handlers/workerCategories.ts:173`. Tests sending it: `registryCatalogRcvDelete.test.tsx:59,78,95`,
`registryStaffRs1a.test.tsx:331`, `registryWorkersRs2a.test.tsx:236`.

## Id -> name lookups and whether the record already carries the name

| list              | lookup                                                                                                                                                                                                                                  | record field today                                                                                                                                             |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| task types        | `useFieldWorkLookups.ts:38` `taskType(id)` (CompleteDialog:131, JournalCard:114/308/362/370, EntryDetailDialog:49, PlanDrawer:208/371/500/520/1109)                                                                                     | `workEntrySchema.taskName` (`field-work/schemas.ts:209`) exists; JournalCard already prefers it (:307). Unit / pieceRate also read from the type               |
| worker categories | `useFieldWorkLookups.ts:52` `categoryName(id)` (AttendanceView:75-76, EntryDetailDialog:175)                                                                                                                                            | none: `crewLineSchema` :127, attendance crews :797, report crews :873, `crewCountSchema` :818, `categoryGapSchema` :824                                        |
| employees         | `useFieldWorkLookups.ts:46-51` `personName(id)` (EntryDetailDialog:207, AttendanceView:77/234, PlanDrawer:862)                                                                                                                          | none for `staffIds` (:240), attendance `staffIds` (:808); `driverName` :343 and report `staff[].name` :841 exist                                               |
| products          | `useProductName` (`land/hooks/useProductName.ts:4-8`): ~40 readers in land, plantings, finance, field work; `PlantingsView.tsx:312-319`, `SortFinder.tsx:115`                                                                           | none on `parcelSchema` (`land/schemas.ts:23`), `seasonSchema` (`plantings/schemas.ts:256`), `varietySchema` (:14); finance records have `productName`          |
| varieties         | `usePlantingsByParcel` `varietyName` (`useParcelPlantings.ts:19`) -> JournalCard, EntryDetailDialog, fact.ts:38, CompleteDialog, PlanDrawer, SeasonsPanel, PlantingsView, ParcelVarieties, ParcelPlantingList, Expense / Income drawers | none on `plantingSchema` (`plantings/schemas.ts:37-40`), work entry `varietyIds` (:211), harvest `varietyId` (:256); land / finance records have `varietyName` |

Pickers (active rows only) stay on the lists: `useFieldWorkLookups.ts:60-61`, PlanDrawer / CompleteDialog person
pickers, finance drawers, `StepPlace.tsx:43-45`, `PlantingDrawer.tsx:302,313`. Note: `ExpenseDrawer.tsx:311` and
`PaymentDialog.tsx:193` pass `employees.data` without an active filter.

## Open for the slice

- Each «none» row needs a name field on the record (backend snapshot) or a schema addition marked AN-n; the mock
  records then carry it. Split BW2 by module (field work, plantings / land) to stay at ~15-20 rows per slice.
