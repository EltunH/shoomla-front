# Inventory: land - Aqronom reads the whole land module, view only (S3 B14d, LND-27)

Status: draft
Scope: owner answer LND-27 (`docs/OWNER_QUESTIONS_2026-11-03.md:438`: «Aqronom reads Bağlar & Torpaq fully (list and
detail), view only; the backend's list-only / 403 is an API need. OPERATOR in `LIST_ONLY`
(`src/features/land/permissions.ts:7`) is dead code»), found missing from the plan by gate land-sort-finder-links G-1;
`task_plan.md` Phase S «B14d». Rewrites `docs/inventory/land-list-b12a.md` I-5, `docs/inventory/land-all-orchards.md`
I-25 and closes gate land-sort-finder-links G-8 (leftover Q98 citations). Also found on the way (same cause, a land
cell hidden by another module's permission): «Sortlar» on the detail is hidden for every role without the Əkmələr
module (Aqronom and Mühasib), the prototype shows it to both (B-12).
Not in range: the new detail cells, field materials and the timeline (B15a .. B15d, their own inventories); the
field-material buttons for view roles (B15b, OQ-25 a).
Prototype: role matrix P:7859-7869 (`_rolePerm25Mig` QS-022 P:7859-7863, `_rolePermDefault` Aqronom `fermalar` 1 =
view P:7866); read-only banner P:285-287; land list P:759-903, detail P:524-640; `canSeeMoney` P:7869 is not used by
the land cells (P:10688-10690 has no money check).
Maps: `wiki/prototype/Land Orchards Logic.md`, `wiki/prototype/Land Kvartal Detail Logic.md`.
Gate: docs/inventory/gates/land-b14d-b15.md (one gate for the group B14d + B15a .. B15d, PARITY_GATE point 8)
API: AN-178 (land reads for AGRONOMIST), AN-22 (group totals and the «Bütün bağlar» reads), AN-12 (permissions from
the API later).

## Live runs (2026-11-14)

- Prototype, owner data `agri-data-2026-11-03.json`, qa-aqronom@qa.az (Aqronom, scope «QA-SEZON») against
  qa-baxis@qa.az (role «QA-S Baxış», every module view): `SHOOMLA_OWNER_DATA=… node
scripts/parity/s3-b14d/roles-proto.mjs 1280` and `… 390` (`scripts/parity/s3-b14d/out/roles-proto-1280.txt`,
  `roles-proto-390.txt`). Result: inside «Bağlar & Torpaq» the two logins are equal line for line at both widths
  (list lines, list buttons, row pointer, sort finder hits, detail lines, detail buttons, row detail «Cərgə 1»); the
  only differences are the side menu (Aqronom: «Bağlar & Torpaq, Sahə işləri, Aqronomluq, Suvarma & Göllər,
  Xəbərdarlıqlar») and the header (Baxış has the bell count «61»).
- Earlier prototype runs that agree: `scripts/parity/s3-b12/out/roles-proto-1280.txt` (Aqronom KPI row «Bağ 1 · Kvartal
  38 · 156,3 ha · 74 640 · Mülkiyyət 83% · İcarə 17%», orchard summary and group totals),
  `scripts/parity/s3-b13/out/gate-b13b-proto-roles-1280.txt` (Aqronom detail with the banner, «Sortlar Golden, Fuji,
  Gala»; qa-muhasib the same), `scripts/parity/s3-b14/out/out-proto-b-1280.txt` step 4 (Aqronom hit `cursor: pointer`,
  the panel on the detail after a hit click).
- App before the slice (MSW), aqronom@shoomla.az against baxis@shoomla.az: `node scripts/parity/s3-b14d/roles-app.mjs
1280` and `… 390` (`out/roles-app-1280.txt`, `out/roles-app-390.txt`). No request failed (the app never asks the
  403 reads for Aqronom).

### Prototype, measured (qa-aqronom = qa-baxis)

| what                    | 1280                                                                                            | 390                   |
| ----------------------- | ----------------------------------------------------------------------------------------------- | --------------------- |
| read-only banner        | 984×35 at 266,148, «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. …»          | 362×50 at 14,172      |
| KPI row                 | first card «Bağ 1» 187×88 at 266,233                                                            | 175×88 at 14,272      |
| ledger row / phone card | `cursor: pointer`, 982×53                                                                       | card 362×107, pointer |
| archive                 | «▸ Arxiv kvartallar (1) hesabatda qalır ·» button 982×44                                        | the same text         |
| lakes card              | «Göllər & Suvarma · — hansı göl hansı ərazini suvarır · Göllər bölməsi →» 982×67 (list, detail) | 360×69                |
| sort finder hit         | «Alma bağı · 1-ci kvartal · cərgə 1–45 · 45 cərgə», `cursor: pointer`                           | the same              |
| detail                  | banner, panel, breadcrumb «QA-SEZON › Alma bağı › 1-ci kvartal», «Sortlar», every cell          | the same              |
| write buttons           | «Əkmə qeyd et», «Redaktə», «Sil» shown (to every view role, OQ-25)                              | the same              |
| scroll width            | 1280 / 1280                                                                                     | 390 / 390             |

### App before the slice, measured (aqronom@ against baxis@, Quba Bağı)

| what                  | aqronom@                           | baxis@                                                                   |
| --------------------- | ---------------------------------- | ------------------------------------------------------------------------ |
| banner                | 984×41 at 266,154 (390: 362×60)    | the same                                                                 |
| KPI row               | none                               | «Bağ 1 · Kvartal 4 · 11,1 ha · 15 616 · Mülkiyyət 48% · İcarə 52%»       |
| orchard summary       | none                               | «4 kvartal · 11,1 ha · 15 616 ağac»                                      |
| group totals          | «3 kvartal · 9,7 ha · 14 696 ağac» | the same                                                                 |
| ledger link / chevron | none (text rows)                   | `a /orchards/f1k1` …; sr-only «Aç» header; phone cards are links 362×107 |
| lakes card            | none                               | «Göllər & Suvarma … Göllər bölməsi →» `/irrigation`                      |
| sort finder hit       | text (`span`)                      | link `/orchards/f1k1`                                                    |
| `/orchards/f1k1`      | redirected to `/orchards`          | detail, breadcrumb links, «Sortlar», «Su mənbəyi Göl №1», «Tarixçə»      |
| failed requests       | none                               | none                                                                     |
| scroll width          | 1280 / 1280, 390 / 390             | the same                                                                 |

### App after the slice (2026-11-14, build B14d)

`node scripts/parity/s3-b14d/roles-app.mjs 1280` and `… 390` (`out/roles-app-after-1280.txt`, `-390.txt`): aqronom@ =
baxis@ line for line on the list, the detail and «Bütün bağlar» at both widths (only the header's user name differs, as
in the prototype); no failed request (the first run found `403 GET /v1/parties`: the tenure cell's landowner name,
fixed in the mock for `type=LANDOWNER`, test B-5 / B-16 red first); scroll 1280 / 1280 and 390 / 390. The banner is
41 high against 35 in the prototype for every view role (known before this slice, not an Aqronom difference).
Tests: `src/test/landAqronomReads.test.tsx` (13, 12 seen red before the code, B-14 already built); rewritten to LND-27:
`land.test.tsx` (agronomist), `landAllDetail` B-13, `landAllOrchards` B-15, `landLedgerGeo` B-8 and G-3,
`landListTotals` B-7, `landSortFinderLinks` B-22.

## Elements

| id   | element                                                                                                                        | prototype                 | status   | where / why                                                                                                                                                                                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | Aqronom role = view in «Bağlar & Torpaq»: the read-only banner on the list and the detail                                      | P:7866, P:285-287         | built    | src/features/land/components/LandView.tsx:27 (`moduleAccess` view), src/features/land/components/ParcelDetailView.tsx (banner); matrix src/features/auth/permissions.ts:21                                                                                                                                            |
| I-2  | KPI row (five cards) for Aqronom, one orchard and «Bütün bağlar»                                                               | P:759-775                 | built    | LandView.tsx:48 `canSeeRollup`; mock `GET /v1/farms/:id`, `/v1/farms/rollup` 403 for AGRONOMIST (src/mocks/handlers/land.ts:206, :212), AN-178                                                                                                                                                                        |
| I-3  | orchard summary line in the ledger «{n} kvartal · {ha} ha · {trees} ağac»                                                      | P:793, P:10888            | built    | ParcelList.tsx:69, :80 (`canSeeRollup`); same reads                                                                                                                                                                                                                                                                   |
| I-4  | fruit group totals                                                                                                             | P:793, P:10891            | built    | already for Aqronom (`groupTotalsQueryOptions`, ALL_ROLES); the Q98 comments become LND-27 (G-8)                                                                                                                                                                                                                      |
| I-5  | ledger row is a link to the kvartal detail, with the chevron and the sr-only «Aç» header; phone card a link with the chevron   | P:795, P:10878, P:827-851 | built    | ParcelTable.tsx:90, :123, :178; ParcelCardList.tsx:41, :105 (`canOpenDetail`)                                                                                                                                                                                                                                         |
| I-6  | archive section «Arxiv kvartallar (n)» with its list, no «Geri qaytar» (view)                                                  | P:855-878, P:13261-13263  | built    | LandView.tsx:57 (`canOpenDetail`); no archived seed parcel: reached in tests by archiving through the mock db                                                                                                                                                                                                         |
| I-7  | lakes card «Göllər & Suvarma» with «Göllər bölməsi →» on the list and the detail                                               | P:881-903                 | built    | LandView.tsx:60 (`canOpenDetail`), the detail's card; mock `GET /v1/lakes` 403 for AGRONOMIST (land.ts:466), AN-178                                                                                                                                                                                                   |
| I-8  | sort finder hit is a link (active kvartal → its detail, archived → the list)                                                   | P:10838-10843             | built    | SortFinder.tsx:199 (`canOpen` from `canOpenDetail`); inventory land-sort-finder-links I-17                                                                                                                                                                                                                            |
| I-9  | kvartal detail opens (no redirect), breadcrumb links, title, every cell, rows card, «Tarixçə», lakes card                      | P:524-640                 | built    | ParcelDetailView.tsx:249 redirects; mock `GET /v1/parcels/:id`, `/rows`, `/history` 403 (land.ts:293, :306, :313), AN-178                                                                                                                                                                                             |
| I-10 | tenure cells «Mülkiyyət», «İcarə şərtləri» with the fee and the annual amount for Aqronom (no money check in the prototype)    | P:553-555, P:10688-10690  | built    | mock `GET /v1/parcels/:id/tenure`, `/lease-schedule` 403 (src/mocks/handlers/tenure.ts:13), AN-178                                                                                                                                                                                                                    |
| I-11 | cell «Sortlar» for every role that reads the detail (Aqronom, Mühasib, not only roles with Əkmələr)                            | P:545-547, P:10702        | built    | src/pages/ParcelPage.tsx:20 `seesPlantings = canSee(role, 'plantings')` hides it for AGRONOMIST and ACCOUNTANT; the cell (`ParcelVarieties`) reads `GET /v1/plantings` (403 for AGRONOMIST, plantings.ts LIST_READERS) and `GET /v1/varieties` (all roles); corrected 2026-11-14 while building: not `parcel-summary` |
| I-12 | no write button on the list or the detail («+ Yeni kvartal», «Əkmə qeyd et», «Redaktə», «Sil», «Geri qaytar», «Arxivə göndər») | P:286 callout, P:495-499  | built    | OQ-25 a (`docs/OWNER_QUESTIONS_2026-11-03.md:46`: hide view-role write buttons, as the callout says); `landPermissions(role).canWrite` false for AGRONOMIST                                                                                                                                                           |
| I-13 | «Bütün bağlar» for an Aqronom with several orchards: list, KPI row, detail, as the Viewer                                      | P:10596-10600             | built    | aqronom@ has every orchard (src/mocks/fixtures.ts:92); the prototype Aqronom has one orchard (scope «QA-SEZON»), so this side is the Viewer's (qa-baxis, inventory land-all-detail)                                                                                                                                   |
| I-14 | Operator has no land module (no menu item; a land URL leaves)                                                                  | P:7865                    | built    | src/features/auth/permissions.ts:23 (`orchards` N), RequireModule                                                                                                                                                                                                                                                     |
| I-15 | dead `LIST_ONLY` / OPERATOR branch and the `canOpenDetail` / `canSeeRollup` flags (always true once Aqronom reads)             | -                         | built    | src/features/land/permissions.ts:7-15: removed with every prop it feeds (LandView, ParcelList, ParcelTable, ParcelCardList, SortFinder, ParcelDetailView)                                                                                                                                                             |
| I-16 | mock: the land reads answer AGRONOMIST (AN-178), writes stay OWNER / MANAGER                                                   | -                         | api-need | AN-178; src/mocks/handlers/land.ts:33, tenure.ts:13, plantings.ts:48 (`parcel-summary` only)                                                                                                                                                                                                                          |
| I-17 | Q98 citations in code comments and docs (gate land-sort-finder-links G-8)                                                      | -                         | built    | useLandQueries.ts:29, ParcelList.tsx:71, schemas.ts:93, src/test/landListTotals.test.tsx:97, land-list-b12a I-5, land-all-orchards I-25, land-sort-finder B-21, AN-22                                                                                                                                                 |

## Behaviour table

Logins: aqronom@shoomla.az (AGRONOMIST, every orchard: Quba Bağı f1, Şamaxı Bağı f2, Test Bağı f3 …), baxis@ (VIEWER),
muhasib@ (ACCOUNTANT), operator@ (OPERATOR), sahib@.

| id   | input / action                                        | prototype result (live)                                                          | P:line               | app expected                                                                                                                                                                                |
| ---- | ----------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-1  | Aqronom opens «Bağlar & Torpaq» (one orchard)         | banner, KPI row, orchard summary, group totals, ledger, archive, lakes (= Baxış) | P:285-287, P:759-903 | aqronom@ Quba Bağı: the banner, «Bağ 1 · Kvartal 4 · 11,1 ha · 15 616 · Mülkiyyət 48% · İcarə 52%», «4 kvartal · 11,1 ha · 15 616 ağac», group totals, lakes card: the same lines as baxis@ |
| B-2  | click a ledger row (1280), a card (390)               | the kvartal detail                                                               | P:795, P:10878       | `/orchards/f1k1`, the detail; Enter on the focused link does the same                                                                                                                       |
| B-3  | open `/orchards/f1k1` by URL                          | n-a (no URL); the detail opens from the list                                     | P:10600              | the detail, no redirect                                                                                                                                                                     |
| B-4  | the detail                                            | banner, panel, breadcrumb, title, cells, rows card, «Tarixçə», lakes card        | P:524-640            | the same lines as baxis@ on f1k1 (breadcrumb links «Quba Bağı», «Alma bağı», «Sortlar Golden, Fuji, Rozblov», «Su mənbəyi Göl №1», «Tarixçə 1 hadisə», rows card, lakes)                    |
| B-5  | a lease kvartal                                       | «İcarə şərtləri» with fee, annual amount, term                                   | P:553, P:10689       | f1k2: «120 ₼/ha/il · illik 475,20 ₼ · İllik · müqavilə: 1 Mart 2021 → 1 Mart 2031» (today's text; B15a changes it for all roles)                                                            |
| B-6  | write buttons                                         | shown to a view role (prototype), the save is refused                            | P:286, P:495         | none: no «Əkmə qeyd et», «Redaktə», «Sil», «Arxivə göndər», «+ Yeni kvartal» (OQ-25 a)                                                                                                      |
| B-7  | archive with an archived kvartal                      | «▸ Arxiv kvartallar (1)», opens the list                                         | P:855-878            | the section and its rows, no «Geri qaytar» (test: a parcel archived in the mock db)                                                                                                         |
| B-8  | sort finder: pick a sort, click a hit, Enter on a hit | the detail of that kvartal; the panel stays                                      | P:10838-10843        | the hit is a link `/orchards/f1k1`; archived hit → `/orchards` (as baxis@, land-sort-finder-links B-16 .. B-22)                                                                             |
| B-9  | 390                                                   | card list, cards pointer, detail; scroll 390                                     | P:827-851            | cards are links with the chevron; no page scroll                                                                                                                                            |
| B-10 | «Bütün bağlar»                                        | n-a for the prototype Aqronom (one orchard); the Viewer's view                   | P:10596-10600        | KPI over every orchard, one section per orchard, links, detail view only, as baxis@ under «Bütün bağlar»                                                                                    |
| B-11 | orchard switch on the detail URL                      | as the Viewer                                                                    | -                    | as the other roles (land-detail-switch): another orchard's kvartal URL → that orchard's list, URL kept                                                                                      |
| B-12 | Mühasib and Aqronom on a detail: «Sortlar»            | «Sortlar Golden, Fuji, Gala» for both (qa-muhasib, qa-aqronom)                   | P:545-547            | muhasib@ and aqronom@ f1k1: «Sortlar Golden, Fuji, Rozblov» (today hidden for both)                                                                                                         |
| B-13 | a read fails for Aqronom (rollup 503, parcel 503)     | n-a                                                                              | -                    | as for every role: the KPI row's own error state; the detail's ErrorState with retry (no redirect)                                                                                          |
| B-14 | Operator opens `/orchards` or `/orchards/f1k1` by URL | no module (no menu item)                                                         | P:7865               | operator@ is sent away by the module guard, as today                                                                                                                                        |
| B-15 | Sahib, Mühasib, Baxış                                 | unchanged                                                                        | -                    | unchanged (the flags removed are always true for them)                                                                                                                                      |
| B-16 | Aqronom writes through the API (mock)                 | n-a                                                                              | -                    | 403 on `POST /v1/parcels`, `PATCH /v1/parcels/:id`, `PATCH …/tenure` (writers stay OWNER / MANAGER)                                                                                         |

## Seed needs (MSW)

- S-1: AGRONOMIST joins the readers of `GET /v1/farms/:id`, `/v1/farms/rollup`, `/v1/parcels/:id`, `/rows`,
  `/history`, `/v1/lakes` (src/mocks/handlers/land.ts:33), `/v1/parcels/:id/tenure`, `/lease-schedule`
  (src/mocks/handlers/tenure.ts:13), `GET /v1/plantings/parcel-summary` (src/mocks/handlers/plantings.ts:481). Other
  plantings reads stay as they are (the Əkmələr module is not Aqronom's).
- S-2: no new seed data; an archived parcel only inside the test.

## API needs

- AN-178 (exists): the backend opens the land reads to Aqronom; to extend with `GET /v1/plantings/parcel-summary`
  (the «Sortlar» cell, read for every role that reads the detail, including Mühasib which the mock already allows).

## Open owner questions

None new. Mapped: LND-27 (Aqronom reads the module, view only) answers Q98 (`MORNING_QUESTIONS.md:1009-1013`); write
buttons for a view role: OQ-25 a. «Sortlar» for Mühasib / Aqronom: answered by the prototype (live, both see it).

## Not verified

- The prototype Aqronom under «Bütün bağlar» (his scope is one orchard: «Bağ əhatəniz «QA-SEZON» ilə məhdudlaşır»).
- The prototype archive list opened for Aqronom (the script's archive click did not match; the button and its count are
  the same for both logins).
