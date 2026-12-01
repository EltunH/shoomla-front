# BG3 round 1 - checker D (bw2-names.md, bw2-readers.md)

Start: 2026-12-01 21:36:44. End: 2026-12-01 22:19:06 (about 42 min of wall time; about 25 min of it went on waiting for the
browser lock and on one run killed by a 590 s `timeout` while it waited for the lock).

Scripts (`scripts/parity/gates/bg3/D/`): `D-names-live.mjs` (setup through the app's own API inside the page, then
every reader at 1280 and 390, wire capture with `page.on('request')`), `D-land-list.mjs` (Torpaq rows and the «—» on
Əkmələr), `D-irrigation-names.mjs` (the irrigation journal before and after deleting an employee). Outputs in `out/`:
`D-names-live.txt`, `D-land-list.txt`, `D-irrigation-names.txt`, `D-vitest-bw2.txt` (fieldWorkNamesBw2a +
plantingsLandNamesBw2b, 19/19 passed), `D-vitest-registry.txt` (registryCatalogRcvDelete, registryStaffRs1a,
registryWorkersRs2a, 46/46 passed).

Live setup used in both widths (Sahib, f1): user product «D Silinən» + kvartal + sort «D SilSort» + planting, then the
sort and the product deleted (200, 200; soft delete, no longer listed); user product «D Köhnə» + kvartal + sort
«D KöhnəSort» + planting, then product renamed «D Yeni», sort renamed «D YeniSort» (200, 200); staff emp-f1-1
«Elşən Quliyev» and emp-f1-2 «Rauf Hüseynov» deleted (200, 200); category «Göylərdən» (wc-f1-goyler, used by Sİ-009)
deleted (200); sort Golden (var-f1-golden) and employee emp-f1-3 «Elnur Məmmədov» switched off (200, 200). Seed system
rows cannot be deleted: Fuji answered `422 Base variety` (`src/mocks/handlers/varieties.ts:300`), «Həmyəlidən
gələnlər» 422 open balance (`workerCategories.ts:315-321`); f1 has no work line with a user task type (D-names-live.txt
`"task":"no line with a user task type"`). Deletes were made through the app's API inside the page, not by clicking in
Registry (same MSW handlers the Registry dialogs call).

## 1. bw2-names.md

Checked: `/orchards`, `/orchards/:id`, `/plantings` (list, `?parcel=` panel for f1k1 and the two new kvartals, row
map, «İdarə et ›» Sezonlar panel, «Yeni əkmə» drawer sort picker), `/field-work` (journal Sİ-007 / Sİ-008 / Sİ-009 /
Sİ-024, the four entry details, «Davamiyyət tabeli» 2026-10); widths 1280 and 390; role Owner (sahib@) only;
D-names-live.txt, D-land-list.txt, D-vitest-bw2.txt, D-vitest-registry.txt; code at the cited files.
Result: fail

Holds (measured): no request of the app carries `includeDeleted` at either width (D-names-live.txt `wire`:
`"includeDeleted":[]`, 91 requests; the five catalogue reads are `GET /products?farmId=*&limit=100`,
`/varieties|task-types|worker-categories|employees?farmId=*&page=1&limit=100`); grep of `src/features` finds no
`includeDeleted`, request sites `fieldWorkApi.ts:165,177,179`, `landApi.ts:156`, `plantingsApi.ts:99` send only
`farmId` / paging. The mock answers 422 to `includeDeleted` on all five lists (`refused`: 422 x5; `db.ts:359-364`).
A deleted user product and sort keep their names: Əkmələr heading «D Silinən», panel title «D Silinən · 1-ci
kvartal», panel row and list row «D SilSort», land detail «D Silinən bağı», land row «D Silinən ·» (1280) and card
«D Silinən · D SilSort» (390); no «— bağı» anywhere. A renamed product shows its current name on kvartal readers
(heading «D Yeni», panel «D Yeni · 1-ci kvartal», land row «D Yeni ·», owner Q463 b) while the planting keeps the
written sort «D KöhnəSort» (Q463 b: plantings keep). Switched-off Golden keeps «Golden · Fuji · Rozblov», the panel
row, the Sezonlar sort row and the Sİ-007 fact «4 t (Golden 3 t, Fuji 1 t)», and is not offered by the «Yeni əkmə» sort
picker (options «Fuji, Gala, Rozblov, Digər sort…»; before the switch-off Golden was offered, first run). Deleted
category «Göylərdən» is named on the Sİ-009 journal line and detail («Göylərdən 2 nəfər · Kişi · 30 ₼/gün») and on the
October sheet; deleted staff are named on Sİ-008 (line «Elşən Quliyev + Rauf Hüseynov», detail «İcra edənlər Elşən
Quliyev, Rauf Hüseynov»), on Sİ-007 «Məsul şəxs», «Tapşırıq verən», «ödəyən» and on the sheet; switched-off driver
«Elnur Məmmədov» stays on Sİ-007. No horizontal overflow on any screen at 1280 or 390. The named tests exist and pass
(19/19 and 46/46). AN-280 exists (`docs/API_NEEDS.md:293`), BR-22 exists (`docs/backend/w9/BACKEND_REQUESTS.md:296`,
`docs/backend/REQUESTS-2026-12.md:393`). Prototype claim P:9696 (work records matched by their `type` text) and P:9671
(a task delete removes only the catalogue row) read in `sources/agri FMS.dc.html`: names are text on records, as the
inventory says. The «—» seen on the Əkmələr list is the last column of a new kvartal with no data (D-land-list.txt
`plantings dash context`), not a name.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| D-1 | risk | The inventory still states the BW2 order for product names, which OA3 (owner Q463 b) reversed: BW2b text «`useProductName(farmId)` answers `(productId, stored?) => stored ?? list name ?? '—'`» (bw2-names.md:35-36), row N-17 «the land list, the plantings list and the panel keep «Alma»» (:51), and the call-site table marking parcel / season / group product names «stored» (:61-66, and «stored, then the list» for the «Bütün bağlar» search rows, :65). The app reads the list first, the stored name only after a delete. Live: renamed «D Köhnə» -> «D Yeni» reads «D Yeni» on the Əkmələr heading, the panel and the land row. The doc contradicts the app and the owner answer. | n-a (Q463 b, `MORNING_QUESTIONS.md:1890-1907`) | `src/features/land/hooks/useProductName.ts:8-11`; `PlantingsView.tsx:325-326`; D-names-live.txt `panel B`; D-land-list.txt `orchards D lines` |
| D-2 | risk | Test N-17 «a product and a variety renamed after their records keep the old names on those records» cannot fail on its product half and asserts the overturned rule. It renames the system product «Alma» (`systemKey` APPLE), whose label comes from i18n by key, so the heading stays «Alma» whatever `useProductName` does; the mock refuses to rename a system product (422 3.10.5-system). The real rename behaviour is covered only by `oa3CurrentProductName.test.tsx` (which clears `systemKey` first, :24-25). | n-a | `src/test/plantingsLandNamesBw2b.test.tsx:190-198`; `src/mocks/fixtures.ts:481`; `src/features/registry/systemLabels.ts:166-168`; `src/mocks/handlers/products.ts:237-239` |
| D-3 | nit | Rows N-3, N-4, N-11 .. N-16, N-20 describe deleting seed system rows («Alma», «Fuji», the task «İplə bağlama», «Həmyəlidən gələnlər» with an open balance) that the app and mock refuse to delete (R-33, open balance); the tests reach those states only by `softDelete` on fixtures. The live run reproduced each reader with user rows instead (all hold, see above). A record whose task type was deleted is not reachable live in f1 (no line uses a user task type), so the task-name half of N-4 is not verified live (code: `useFieldWorkLookups.ts:43-44` prefers `entry.taskName`, :44). CLAUDE.md DoD 5 asks for a seed that reaches the state. | n-a | `varieties.ts:300`, `products.ts:270`, `workerCategories.ts:315-321`; D-names-live.txt `setup` |

Roles: only the Owner was run live. The readers are the same hooks for every role (`useProductName`,
`usePlantingsByParcel`, `useFieldWorkLookups`), so no role-specific difference is expected, but Aqronom, Operator,
Viewer and «Bütün bağlar» (teskilat@) were not verified live.

## 2. bw2-readers.md

Checked: grep of `src/features` for every name lookup (`taskType(...)?.name`, `categoryName(`, `personName(`,
`varietyName(`, `productName(`, `useEmployeesQuery`, `useTaskTypesQuery`, `useWorkerCategoriesQuery`,
`useVarietiesQuery`, `useProductsQuery`); live `/irrigation` «Jurnal» at 1280 and 390 before and after deleting
emp-f1-1 (D-irrigation-names.txt); role Owner.
Result: fail

Holds (measured): every request site the map names now sends no `includeDeleted` (lines moved:
`fieldWorkApi.ts:165-179`, `landApi.ts:156`, `plantingsApi.ts:99`); the mock branch is `db.ts:359-364`; the three
tests the map lists as sending it now assert 422 (`registryCatalogRcvDelete.test.tsx:63,86,106`,
`registryStaffRs1a.test.tsx:330`, `registryWorkersRs2a.test.tsx:237`), all passing. Every «none» row of the map now has
a record field (`names`, `taskUnit`, parcel / season `productName`, planting `varietyName`; AN-280). The pickers named
filter `active` (`useFieldWorkLookups.ts:58, 96-97`, `ExpenseDrawer.tsx:336-342`, `PaymentDialog.tsx:241-242`,
`PlantingDrawer.tsx:422, 919`); the two the map flagged as unfiltered are fixed. Plan-time readers that name only rows
picked in the same form (`PlanDrawer.tsx:399, 461, 471, 519, 609, 850`) read live rows by design.

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |
| D-4 | bug | Reader missing from the map and from AN-280 / BR-22: the irrigation journal and the log dialog name the responsible employee (and a work row's task type) from the catalogue lists only, so a deleted employee reads «—» on old records. Live, after deleting «Elşən Quliyev» (emp-f1-1): «19.10.2026 · Suvarma · Test · məsul: —» (log il-f1-2) and «18.10.2026 · Sİ-017 · Suvarma · məsul: —», at 1280 and 390; before the delete both read «məsul: Elşən Quliyev». The field-work journal keeps the same person on its own lines (D-names-live.txt Sİ-007 «Məsul şəxs Elşən Quliyev»). The prototype stores the name as text on the log (`resp:String(irLF.resp).trim()`) and the journal prints it (`L.resp`, `w.resp`, `w.type`). The task-type half (`taskName`) is the same pattern, not verified live (no user task type on a water line). Owner rule Q450 a / R-25 («a record shows the name stored on it») covers it; AN-299 covers only user names. Needs a stored name on `IrrigationJournalRowDTO` / the log (AN + BR, «frontend logic first») and the mock carrying it. | P:10385 (log row `resp`), P:10388 (work row `resp:(w.resp||'—')`, `type`), P:10397 (log saves `resp` text) | `src/features/irrigation/hooks/useFarmLookups.ts:33-35` (personName), `:45-46` (taskName); `JournalRow.tsx:34,39`; `LogDialog.tsx:73,78`; `src/features/irrigation/schemas.ts:9-25` (no name field); D-irrigation-names.txt |
| D-5 | nit | The map is stale against the code it maps: request-site lines (`fieldWorkApi.ts:98-111` now :165-179, `landApi.ts:149-153` now :156, `plantingsApi.ts:82-83` now :99), mock comment lines (`employees.ts:172` now :221, `workerCategories.ts:173` now :209), `useProductName.ts:4-8` now :8-11, the «record field today: none» column (fields exist since BW2), and the note that `ExpenseDrawer.tsx:311` / `PaymentDialog.tsx:193` lack an `active` filter (fixed at :336-342 / :241-242). Its status line still says «draft input ... not live-checked». | n-a | files as cited |

Roles: Owner only live; the irrigation lookups are role-independent (`useFarmLookups`), other roles not verified.

## Withdrawn

- Finance record names (`financeApi.ts:936-959` `recordNames`, `recordRows.ts:35-60`, `CostPriceView`, `IncomeCards`):
  join by id, then the stored text the record keeps (BR-22), D-j3. Not a BW2 reader (BW8j inventory) and not a
  missing-name case: `nameOf` falls back to the stored name. Dropped from this section.
- `TodaySection.tsx` `CrewPay` names a category from the list only: a category with open wages cannot be deleted
  (422 3.10.5-balance, `workerCategories.ts:315-321`), so the «—» state is not reachable. `CrewName` (schedule rows)
  not verified.
- The first run's «land: false» for «D Silinən bağı» was my selector: the group header is CSS `uppercase`, so
  `innerText` reads «D SİLİNƏN BAĞI»; `textContent` and the rows hold the names (D-land-list.txt). Not a finding.
- The «—» in the Əkmələr rows of the new kvartals is an empty data column, not a name (D-land-list.txt). Not a finding.

## Owner questions

None. D-1 / D-2 follow the existing answer Q463 b; D-4 follows Q450 a (records show the name stored on them) and needs
no new decision, only an AN / BR entry and the fix.
