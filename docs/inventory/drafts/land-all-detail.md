# Inventory: land - the kvartal detail under «Bütün bağlar» (S3 B13b)

Status: draft
Scope: `task_plan.md` Phase S «B13b»: the kvartal detail under «Bütün bağlar», view only (owner OQ-2 c); inventory
land-detail-switch I-3, land-all-orchards I-23, gate land-all-orchards G-8. Only what «Bütün bağlar» changes on the
detail is in range; the detail's own content is the one-orchard detail (inventories land-parcel-wizard,
land-lease-term, land-material-note, land-row-groups) and its open slices B15 .. B18.
Prototype: `selKvL` P:10598-10600 (a kvartal of any orchard in scope opens), breadcrumb P:524-531, P:10628-10633,
attribute card P:535-635, rows card P:636-660, lakes card P:881-903 with `scopedBagIds` P:10582-10587, page header
P:266-282, read-only banner P:285-287. Map: `wiki/prototype/Land Kvartal Detail Logic.md` §1, §2.
Gate: docs/inventory/gates/land-all-detail.md
API: AN-22 (a single parcel read without `farmId`, mocked).
Tests: src/test/landAllDetail.test.tsx (15: B-1 .. B-12, B-14 .. B-16 seen red before the code; B-13 guards the
kept redirect).

## Live runs (2026-11-13)

- Prototype, owner data `agri-data-2026-11-03.json`, Sahib:
  `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b13/all-detail.mjs proto 1280` / `… proto 390`
  (`scripts/parity/s3-b13/out/detail-proto-1280.txt`, `detail-proto-390.txt`). The script opens «1-ci kvartal» of
  Quba Bağı under «Bütün bağlar» (A), clicks the breadcrumb orchard (B), reopens and chooses Quba Bağı (C, printing
  every line, card and button that differs from A), then goes back to «Bütün bağlar» (D).
- App before the slice: `node scripts/parity/s3-b13/all-detail.mjs app 1280` (`out/detail-app-before-1280.txt`): the
  header and the note «Bütün bağlar seçilib. Kvartalın detalını açmaq üçün yuxarıdan onun bağını seçin.» only.

Prototype, measured (1280 and 390 alike unless said):

| step                                 | prototype                                                                                                                                                                                                                    |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A «Bütün bağlar», row click          | the kvartal detail: breadcrumb «Quba Bağı › Alma bağı › 1-ci kvartal», title «1-ci kvartal · Alma», «Əkmə qeyd et», «Redaktə», «Sil», every field, «Tarixçə», «Cərgələr → sort»; header «Filtr», «İxrac», «Kvartal əlavə et» |
| A lakes card                         | the lakes of every orchard in scope: five tiles (1280: card 984 × 416; 390: 362 × 859)                                                                                                                                       |
| B breadcrumb «Quba Bağı»             | the list under «Bütün bağlar» (scope unchanged: header «Bütün bağlar», KPI «Bağ 4 · Kvartal 49»)                                                                                                                             |
| C the same kvartal, Quba Bağı chosen | the same detail; the only differences from A: the lakes card has Quba's two tiles (984 × 244; 390: 362 × 388)                                                                                                                |
| D back to «Bütün bağlar»             | the same detail stays                                                                                                                                                                                                        |

No notice about «Bütün bağlar» anywhere on the detail. The read-only banner (P:285-287) sits under the page header
of every view of the module, so also on the detail (source read; no view-role login in the owner data run).

## Elements

| id   | element                                                                                                                                                  | prototype                       | status      | where / why                                                                                                                                                                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | a kvartal of any orchard in scope opens under «Bütün bağlar»                                                                                             | P:10598-10600                   | built       | src/features/land/components/ParcelDetailView.tsx:202; read without `farmId` src/features/land/api/useLandQueries.ts:62, mock src/mocks/handlers/land.ts:276 (AN-22)                |
| I-2  | header «Filtr» (sort finder)                                                                                                                             | P:268-270                       | coming-soon | AN-19 (slice B14), as on the list                                                                                                                                                   |
| I-3  | header «İxrac»                                                                                                                                           | P:274-276                       | n-a         | planned slice B18 (LND-01, AN-156); not on the one-orchard detail either                                                                                                            |
| I-4  | header «Kvartal əlavə et» under «Bütün bağlar»                                                                                                           | P:280-282, P:10603              | deferred    | OQ-2 c (owner 2026-11-03: «Bütün bağlar» stays view only)                                                                                                                           |
| I-5  | breadcrumb «{orchard} › {fruit} bağı › {label}» with the kvartal's own orchard name                                                                      | P:524-531, P:10628-10633        | built       | src/features/land/components/ParcelDetailView.tsx:103 (name from the scope list, src/features/land/components/ParcelDetailView.tsx:99)                                              |
| I-6  | breadcrumb orchard / fruit click: the list, scope unchanged                                                                                              | P:10628-10633                   | built       | src/features/land/components/ParcelDetailView.tsx:49 (link to the list route; the scope is not touched)                                                                             |
| I-7  | title «{label} · {fruit}» and every label with the level-2 word                                                                                          | P:537, P:8823-8843              | built       | src/features/land/components/ParcelDetailView.tsx:90 (the parcel's orchard word; Q110 open, default a applied)                                                                      |
| I-8  | «Əkmə qeyd et», «Redaktə», «Sil» under «Bütün bağlar»                                                                                                    | P:540-542                       | deferred    | OQ-2 c (view only); they come back when the kvartal's orchard is chosen                                                                                                             |
| I-9  | «Sortlar»                                                                                                                                                | P:546, P:10702                  | built       | src/pages/ParcelPage.tsx:32 (read from the parcel's orchard)                                                                                                                        |
| I-10 | field grid values (size, sections, spacing, tenure and owner, start point, lease terms, irrigation, water source) and the level-3 word in them           | P:545-564                       | built       | src/features/land/components/ParcelAttributes.tsx:121 (every read by `parcel.farmId`; the level-3 word of that orchard, also src/features/land/components/ParcelAttributes.tsx:28)  |
| I-11 | fields the one-orchard detail does not have yet: «Sıxlıq · bar ili», «Bu sezon su», «Yaradan», empty-section chips, field materials, the merged timeline | P:550, P:559-563, P:571-600     | n-a         | planned slice B15 (LND-05, LND-16, LND-17, LND-06); the same gap with one orchard                                                                                                   |
| I-12 | lease warning, material note, row-group chips                                                                                                            | P:565-570, P:578-583, P:601-610 | built       | src/features/land/components/ParcelAttributes.tsx:171 (unchanged blocks, read by `parcel.farmId`)                                                                                   |
| I-13 | «Tarixçə»                                                                                                                                                | P:611-634                       | built       | src/features/land/components/ParcelHistory.tsx:22 (land audit rows, as with one orchard)                                                                                            |
| I-14 | rows card «Cərgələr»                                                                                                                                     | P:636-660                       | built       | src/features/land/components/ParcelRowGroups.tsx:57 (row groups, as with one orchard; the level-3 word of the parcel's orchard src/features/land/components/ParcelRowGroups.tsx:11) |
| I-15 | per-row list, row card                                                                                                                                   | P:636-755                       | n-a         | planned slice B16 (LND-14, LND-15, AN-19); the same gap with one orchard                                                                                                            |
| I-16 | lakes card under the detail: the lakes of every orchard in scope                                                                                         | P:881-903, P:10582-10587        | built       | src/features/land/components/ParcelDetailView.tsx:160                                                                                                                               |
| I-17 | lake tiles (status, fill bar, source)                                                                                                                    | P:889-900                       | n-a         | Göllər module, not built (LAND_SPEC L-52); names only, as on the list                                                                                                               |
| I-18 | an id no orchard of the user holds (typed, deleted, another organisation's): the list of every orchard, URL kept                                         | P:10599-10600                   | built       | src/features/land/components/ParcelDetailView.tsx:205 (gate land-all-orchards G-8)                                                                                                  |
| I-19 | an archived id: the list at /orchards                                                                                                                    | P:10600, P:13244                | built       | src/features/land/components/ParcelDetailView.tsx:204                                                                                                                               |
| I-20 | view-only note for a role that may write (not in the prototype)                                                                                          | P:266-289                       | deferred    | OQ-2 c; Q109 open, default a applied: the same note as on the list (`land.allFarmsViewOnly`), src/features/land/components/ParcelDetailView.tsx:214                                 |
| I-21 | read-only banner of a view role under the page header, on the detail of one orchard and of «Bütün bağlar»                                                | P:285-287                       | built       | src/features/land/components/ParcelDetailView.tsx:210 (was missing on the detail since iteration 1)                                                                                 |
| I-22 | roles: Mühasib, Baxış, Menecer open the detail; Aqronom is sent to the list; Operator has no module                                                      | P:7864-7869                     | built       | src/features/land/components/ParcelDetailView.tsx:241                                                                                                                               |
| I-23 | the detail stays when the scope goes from an orchard to «Bütün bağlar» and back                                                                          | P:10599                         | built       | src/features/land/components/ParcelDetailView.tsx:244 (the URL keeps the parcel; each scope has its own read)                                                                       |
| I-24 | a write under one orchard is seen under «Bütün bağlar» at once                                                                                           | P:10598                         | built       | src/features/land/api/useParcelMutations.ts:18 (every organisation read is refreshed by a parcel write)                                                                             |
| I-25 | an open row card (`selRowL`) under «Bütün bağlar»                                                                                                        | P:10601                         | n-a         | planned slice B16 (AN-19): no row card in the app                                                                                                                                   |

## Behaviour table

Logins: sahib@ (Quba Bağı «kvartal» / «seksiya», Şamaxı Bağı «parsel» / «blok»), teskilat@ (Sezon Bağı, Böyük Bağ),
baxis@ (Viewer, the same orchards as sahib@), aqronom@.

| id   | input / action                                                                                     | prototype result (live unless «code»)                                    | P:line           | app expected                                                                                                                                                                      |
| ---- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-1  | «Bütün bağlar», open «1-ci kvartal» of Quba (row click or URL)                                     | the detail with its three write buttons                                  | P:10598-10600    | /orchards/f1k1: breadcrumb «Quba Bağı › Alma bağı › 1-ci kvartal», title «1-ci kvartal · Alma», the fields, «Tarixçə», «Cərgələr»; no «Əkmə qeyd et», «Redaktə», «Sil»            |
| B-2  | the same page, header and notes                                                                    | «Filtr», «İxrac», «Kvartal əlavə et»; no note                            | P:266-282        | «Filtr» (disabled, «Tezliklə»), no «Kvartal əlavə et»; the Q109 note for a writer; no «… detalını açmaq üçün …» note                                                              |
| B-3  | a kvartal of an orchard with other words (Şamaxı «parsel», «blok»)                                 | one word for the organisation                                            | P:8823-8843      | /orchards/f2k1: «Şamaxı Bağı › Üzüm bağı › 1-ci parsel», «1-ci parsel · Üzüm», label «Blok», «2 blok · 110 + 95 m», row chips «1-ci blok · …» (Q110 default a)                    |
| B-4  | «Sortlar»                                                                                          | «Fuji, Rozblov, Golden»                                                  | P:546            | the live sorts of the parcel's orchard («Golden, Fuji, Rozblov» for f1k1), not «—»                                                                                                |
| B-5  | lakes card                                                                                         | five tiles of three orchards                                             | P:10582          | on f2k1 (Şamaxı has no lake): «Göl №1», «Göl №2» of Quba                                                                                                                          |
| B-6  | breadcrumb orchard (or fruit) click                                                                | the list under «Bütün bağlar»                                            | P:10628-10633    | /orchards, the ledger with both orchard sections; the scope stays «Bütün bağlar»                                                                                                  |
| B-7  | an id that does not exist                                                                          | code: `selKvL` null, the list                                            | P:10599-10600    | the list of every orchard, the URL stays, no error, no detail note                                                                                                                |
| B-8  | an id of an orchard the user does not hold                                                         | n-a (one data set)                                                       | -                | as B-7 (sahib@ on /orchards/f4k1)                                                                                                                                                 |
| B-9  | an archived id                                                                                     | code: `kvArch` is never selected                                         | P:10600, P:13244 | redirected to /orchards, the list of every orchard                                                                                                                                |
| B-10 | the parcel read fails (503, network)                                                               | n-a (local data)                                                         | -                | header, then ErrorState with «Yenidən cəhd et»; retry reads again and shows the detail                                                                                            |
| B-11 | choose the kvartal's orchard, then another one, then «Bütün bağlar»                                | the detail (lakes of that orchard); the other orchard's list; the detail | P:10599-10600    | own orchard: the detail with «Əkmə qeyd et», «Redaktə», «Sil» and «Kvartal əlavə et», no Q109 note; other orchard: its list, URL kept; «Bütün bağlar»: the view-only detail again |
| B-12 | a view role (baxis@, muhasib@)                                                                     | code: the read-only banner under the header                              | P:285-287        | the detail, the read-only banner, no Q109 note, no write button                                                                                                                   |
| B-13 | Aqronom on a kvartal URL                                                                           | whole page                                                               | P:7864-7869      | redirected to the list (unchanged; Q98 default a)                                                                                                                                 |
| B-14 | loading: the parcel answered, its orchard's words or fruit names not yet                           | n-a                                                                      | -                | the detail waits as a skeleton; never «1-ci kvartal» for a «parsel» orchard, never «· —»; a failed words / names read falls back to the base word / «—» as everywhere             |
| B-15 | a kvartal seen under «Bütün bağlar», archived under its orchard, opened again under «Bütün bağlar» | the list                                                                 | P:13244          | redirected to /orchards (no stale detail from the cache)                                                                                                                          |
| B-16 | a view role on the detail of one orchard                                                           | code: the read-only banner                                               | P:285-287        | the banner under the header                                                                                                                                                       |
| B-17 | Back after a row click                                                                             | n-a (no history in the prototype)                                        | -                | the list of every orchard at /orchards                                                                                                                                            |
| B-18 | a full page load of the kvartal URL under «Bütün bağlar»                                           | n-a                                                                      | -                | the same view-only detail (the scope survives the reload)                                                                                                                         |
| B-19 | 390                                                                                                | one column: attribute card, rows card, lakes card                        | P:8560-8566      | the same order; no page scroll width beyond 390                                                                                                                                   |
| B-20 | a sub-read fails (tenure, rows, history, lakes of one orchard)                                     | n-a                                                                      | -                | that block's own ErrorState with retry, as with one orchard (unchanged components)                                                                                                |

## Decisions (from the sources)

- One read `GET /v1/parcels/{id}` without `farmId` (AN-22, inferred): the backend answers with the parcel of any
  orchard the user holds, else 404. Everything after it is read by the parcel's own `farmId` with the existing
  per-orchard reads, so nothing new is cached twice besides the parcel itself (key `land / *org / parcel / id`,
  refreshed by every parcel write).
- View only (OQ-2 c): no write button, no create button. The note for a writer is the list's note (Q109, default a):
  the same sentence explains the missing buttons on both pages.
- Words (Q110, default a): the detail belongs to one orchard, so every word on it is that orchard's.
- The read-only banner (I-21) was missing on the detail of one orchard too; it is one line in the same loader, so it
  is fixed here for both scopes.

## Seed (MSW)

- S-1: `GET /v1/parcels/:id` without `farmId` answers for the requester's orchards only
  (src/mocks/handlers/land.ts:276). No new login.

## Not verified live

- Prototype B-7, B-9 under «Bütün bağlar» (no way to type an id in the prototype; code P:10599-10600).
- Prototype B-12, B-16 (the owner data run is Sahib; banner markup P:285-287 sits outside every view block).

## Own live run (2026-11-13, before gate round 1)

- `all-detail.mjs app 1280 / 390` (sahib@, Quba «1-ci kvartal») and `… app 1280 / 390 sahib@shoomla.az "Şamaxı
Bağı" "1-ci parsel"` (outputs `out/detail-app-*.txt`). Against the app's own one-orchard detail (step C) the only
  differences are the Q109 note (1280: 41 + 14 px, 390: 78 + 14 px lower), the missing write buttons (the attribute
  card is 41 px shorter: the button row), the header «Kvartal əlavə et» and the lakes of the scope. Scroll width
  1280 / 1280 and 390 / 390.
- Against the prototype: breadcrumb items 13px / 500 #64748b, last 600 #15803d on both; cards 483 wide at x 266 and
  767 (1280), 362 at x 14 (390) on both. The card heights differ by content the app does not have yet (I-11, I-15).
- Edge set `gate2-detail.mjs 1280` (sahib@: row click, Back, typed URL, unknown id, switch to the other / own
  orchard, full page load, archived id), `… 390 baxis@shoomla.az "1-ci parsel" f2k1 -`, `… 1280 teskilat@shoomla.az
"1-ci kvartal" f5k1 -` (outputs `out/own-edges-*.txt`): every step as the behaviour table says.
