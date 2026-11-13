# Inventory: land - the sort finder «Filtr» (S3 B14)

Status: complete
Scope: audit `docs/AUDIT_2026-11-03.md` LND-13, sort finder part only (API need AN-19); `docs/inventory/drafts/A4-group-b-status.md`
row LND-13 and plan item 15 («B14 - Land sort finder»). The «Kvartal / Seksiya» terminology toggle of the same audit
row is NOT in range (L-36, owner N5 a). Carried in from: land-all-orchards I-26, land-all-detail I-2.
Prototype: header button P:268-270 with `showLandFilt` / `landFiltToggle` / `landFiltBtnStyle` / `landFiltBtnLabel`
P:16965-16978; panel markup P:504-523; logic `landFilt` P:10591, P:10831-10843; rows-card ring P:10643-10657 (label
before the loss pass P:10661-10669); scope `scopedBagIds` P:10596-10600; hover `.agri-ghost` P:34.
Maps: `wiki/prototype/Land Orchards Logic.md` §7, `wiki/prototype/Land Kvartal Detail Logic.md` §4.1 (row style).
Gate: docs/inventory/gates/land-sort-finder.md
API: AN-19 (finder read: chips and hits; per-row match on the rows read), AN-40 (chip dot colour), AN-22 (scope
«Bütün bağlar»). Every figure (which sorts, which parcels, which rows, how many rows) comes from the backend; the app
only formats («cərgə {runs} · {n} cərgə», en dash, «, » between runs).

## Live runs (2026-11-13)

Scripts in `scripts/parity/s3-b14/`, outputs in `scripts/parity/s3-b14/out/`:

- Prototype, owner data `agri-data-2026-11-03.json`, Sahib:
  `SHOOMLA_OWNER_DATA=… node finder-proto.mjs 1280` and `… 390` (`out-proto-1280.txt`, `out-proto-390.txt`). Steps:
  A list closed, B open, C chip «Fuji», D the same chip again, E double click «Gala», F «Gala», G Escape, H outside
  click, I «Filtr» with a sort picked, J reopen, K double click «Filtr», L-M «Fuji» + hit «Alma bağı · 1-ci kvartal»
  (detail rows), M2 the same hit again, N row card «Cərgə 50», O «Golden» / O2 «Gala» on the detail rows, P breadcrumb
  to the list, Q-R «Bütün bağlar» (every chip and its hits), S a picked sort on Şamaxı Bağı / Test / QA-SEZON, T the
  archive section, U another module and back, V page reload. `python -I finder-sum.py out-proto-1280.txt` condenses it.
- Prototype extras: `SHOOMLA_OWNER_DATA=… node finder-proto2.mjs 1280` (`out-proto2-1280.txt`): 1 archived hit
  (QA-SEZON «Albalı bağı · 1-ci kvartal», archived 21.10.2026), 2 a «Bütün bağlar» hit of another orchard, 3 «Təmizlə
  ×», keyboard, hover, 4 terminology «Parsel», 5 qa-baxis («QA-S Baxış», view), 6 qa-aqronom / qa-operator.
- App before the slice: `node finder-app.mjs 1280` / `… 390` (`out-app-1280.txt`, `out-app-390.txt`), sahib@.

Prototype, measured:

| what                               | 1280                                                                                                                                                                                                                                                                                                                 | 390                                                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| «Filtr» closed                     | 74×34 at x 926, white, border 1px #e2e8f0, radius 9, padding 8px 13px, 13px / 600 #334155, gap 7, icon 15×15                                                                                                                                                                                                         | 96×38 at x 14, padding 10px 13px, `flex: 1 1 0%` (shares the row with «İxrac» and «Kvartal əlavə et») |
| «Filtr» open, nothing picked       | unchanged (no open style)                                                                                                                                                                                                                                                                                            | unchanged                                                                                             |
| «Filtr: Fuji» / «Filtr: Gala»      | 104×34 / 110×34, #f0fdf4, text #15803d, border #16a34a                                                                                                                                                                                                                                                               | 104×38 / 110×38                                                                                       |
| «Filtr» after unpicking            | border rgb(0, 0, 0) (render artefact; a fresh render has #e2e8f0)                                                                                                                                                                                                                                                    | the same                                                                                              |
| panel, nothing picked (Quba)       | 984×85 at 266,190; white, border 1px #e2e8f0, radius 13, padding 14px 16px, margin-bottom 14                                                                                                                                                                                                                         | 362×173 at 14,227                                                                                     |
| head                               | row gap 8, margin-bottom 10; icon 15×15 #16a34a; «Sort tapıcı» 13px / 700 #0f172a; subtitle 11.5px / 400 #94a3b8; «Təmizlə ×» 55×14, no border, transparent, 11.5px / 700 #64748b, at the end                                                                                                                        | the same, subtitle wraps under the title                                                              |
| chips row                          | flex wrap, gap 7                                                                                                                                                                                                                                                                                                     | 328 wide, chips on 3 lines (y 284, 320, 356)                                                          |
| chip                               | 62×29 («Fuji»), radius 8, padding 6px 12px, 12px / 600, gap 7; dot 9×9 radius 2 (Fuji #f59e0b, Rozblov #ef4444, Golden #16a34a, Gala #0ea5e9, Cresthaven #f97316, Redhaven #e11d48, Elegant Lady #2563eb); off: white, #334155, border #e2e8f0; on: #16a34a, white, border #16a34a; hover `filter: brightness(.955)` | the same                                                                                              |
| hits box                           | margin-top 11, border-top 1px #f1f5f9, padding-top 10, column gap 6                                                                                                                                                                                                                                                  | the same                                                                                              |
| hit                                | 950×31, #f8fafc, border 1px #f1f5f9, radius 9, padding 7px 10px, gap 9, wrap; label 12.5px / 600 #0f172a; runs 12px / 600 #15803d `tnum`                                                                                                                                                                             | 328×31                                                                                                |
| panel with three hits (Quba, Fuji) | 984×212                                                                                                                                                                                                                                                                                                              | 362×300                                                                                               |
| no-hit text                        | 950×15, 12px #64748b                                                                                                                                                                                                                                                                                                 | 328×15                                                                                                |
| scroll width                       | 1280 / 1280                                                                                                                                                                                                                                                                                                          | 390 / 390                                                                                             |

Prototype, observed:

- Quba chips: Fuji, Rozblov, Golden, Gala, Cresthaven, Redhaven, Elegant Lady. «Fuji» hits: «Alma bağı · 1-ci kvartal
  | cərgə 50, 60–75 · 17 cərgə», «Alma bağı · 2-ci kvartal | cərgə 3 · 1 cərgə», «Alma bağı · 3-cü kvartal | cərgə
  30–44 · 15 cərgə». «Gala»: «Alma bağı · 2-ci kvartal | cərgə 45–60 · 16 cərgə».
- The ledger rows (desktop) and cards (phone) do not change with a picked sort: opacity 1, no shadow (A, C, I, P).
- Escape and a click outside leave the panel open (G, H). «Filtr» closes it and keeps the sort (I: «Filtr: Gala»);
  reopening shows «Gala» picked (J). A double click on «Filtr» leaves it as it was (K); on a chip it picks and unpicks
  (E).
- A hit click opens the kvartal detail; the panel stays open above the breadcrumb with the sort (M). The rows card of
  «1-ci kvartal» with «Fuji»: 17 of 84 rows have `box-shadow: inset 0 0 0 1.5px #16a34a`, the rest opacity .4; the
  ringed rows are 50 («Golden, Fuji»), 60-63 (shown «Golden … · −70 itki»: Fuji was lost there, Golden replanted) and
  64-75 («Fuji»). «Golden»: 68 ringed (60, 61 among them). «Gala»: none ringed, all 84 at .4. The selected row 50
  keeps its #f0fdf4 background under the ring or the .4 (O, O2). The ring count equals the hit's row count in both
  cases (17, 68).
- The breadcrumb back to the list keeps the panel and the sort (P). Another module and back keeps both (U). A page
  reload clears both (V).
- «Bütün bağlar»: 19 chips, each name once («Golden» of five orchards is one chip); hits have no orchard name, so
  «Alma bağı · 1-ci kvartal» appears for Quba and QA-SEZON in one list («Fuji»: five hits, two of them «Alma bağı ·
  1-ci kvartal»). A hit of QA-SEZON opens its kvartal; the header stays «Bütün bağlar» (extras 2).
- A picked sort survives an orchard switch: Şamaxı Bağı shows «Filtr: Fuji», chips Mədrəsə, Bayanşirə (none picked)
  and «Bu sort seçilmiş bağda tapılmadı.»; the empty orchard «Test» shows the panel under the empty-orchard card (1280
  y 450), no chip, the same text.
- An archived kvartal: its sort is a chip («QA-S Şpanka» on QA-SEZON) and its hit is listed («Albalı bağı · 1-ci
  kvartal | cərgə 1–65 · 65 cərgə»); a click opens nothing, the list stays (extras 1).
- Terminology «Parsel»: hits read «Alma bağı · 1-ci parsel»; the subtitle «Bağlar, parsellar …» changes (extras 4);
  the panel subtitle is static markup (P:506, not checked live under «Parsel»).
- qa-baxis (view): «Filtr» works, «Filtr: Golden», one hit, no reject toast (the only toast is the scope notice of the
  sign-in). qa-aqronom has «Filtr». qa-operator has no «Bağlar & Torpaq» (extras 5, 6).
- Keyboard: chips are buttons (focus + Enter picks, Tab moves to the next chip); hits are `div`s, `tabIndex -1`, not
  reachable by keyboard (extras 3).

App before the slice (out-app-*): «Filtr» disabled inside `ComingSoon` (title «Tezliklə»), 76×34 at 1280 (padding 8px
14px, text #94a3b8, `not-allowed`), 127×38 at 390; the same on the detail /orchards/f1k1. The rows card of the detail
shows row groups («Cərgə 1–84») and «Cərgə üzrə sort bölgüsü Əkmələr modulu ilə gələcək.»: there is no per-row list
for a ring yet (B16).

## Elements

| id   | element                                                                                                                                                                                                                                   | prototype                                | status      | where / why                                                                                                                                                                                                                                                                                                                                                     |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | header «Filtr» on the list of one orchard, closed style (white, #e2e8f0, radius 9, padding 8px 13px, phone 10px 13px and grows, 13px / 600, icon `sliders-horizontal` 15); hover `brightness(.955)` (`agri-ghost`, P:269, P:34; gate G-3) | P:268-270, P:16976, P:8578               | built       | src/features/land/components/LandHeader.tsx:35 (padding 13, not the `page` size 14); live 74×34 at 1280. At 390 it is 127×38 against 96×38: the prototype row has a third button «İxrac» (audit LND-01, S3 B18 pending, inventory land-kpi-narrow), so two buttons share the row; hover src/shared/ui/Button.tsx:16, live `brightness(0.955)` closed and picked |
| I-2  | label «Filtr: {sort}» and the picked style #f0fdf4 / #15803d / border #16a34a                                                                                                                                                             | P:16976-16977                            | built       | src/features/land/components/LandHeader.tsx:44 (style), src/features/land/components/LandHeader.tsx:48 (label; the name is the backend's, shown as it comes)                                                                                                                                                                                                    |
| I-3  | «Filtr» click opens / closes the panel; closing keeps the sort                                                                                                                                                                            | P:16965                                  | built       | src/features/land/store/useSortFinderStore.ts:20 (session store next to `useLandPagingStore`)                                                                                                                                                                                                                                                                   |
| I-4  | panel box and its place on the list: after the terminology row and the empty-orchard card, before the KPI row                                                                                                                             | P:504-505, P:496-503                     | built       | src/features/land/components/LandView.tsx:47 (in the `kpis` slot of ParcelList, keyed so it does not remount when the list arrives, src/features/land/components/ParcelList.tsx:87); box src/features/land/components/SortFinder.tsx:38                                                                                                                         |
| I-5  | head: icon `search` 15 #16a34a, «Sort tapıcı», subtitle «— sort seçin: hansı kvartalda, hansı cərgələrdə» (static under every term)                                                                                                       | P:506                                    | built       | src/features/land/components/SortFinder.tsx:41 (static as the empty-card text, P:500-501)                                                                                                                                                                                                                                                                       |
| I-6  | «Təmizlə ×»: clears the sort and closes the panel                                                                                                                                                                                         | P:507, P:10837                           | built       | src/features/land/components/SortFinder.tsx:46; src/features/land/store/useSortFinderStore.ts:22                                                                                                                                                                                                                                                                |
| I-7  | chips: the sorts with live trees of every parcel in scope, archived parcels included, first-seen order (parcel order, then planting order), one chip per name; dot in the sort colour                                                     | P:508-509, P:10833-10835, P:10595        | api-need    | AN-19 (names, order), AN-40 (colour); mock `varietyFinder` src/mocks/plantings.ts:858, never a frontend list from plantings; an orchard with no active parcel has no chip and no hit (P:10596, gate G-1, src/mocks/handlers/land.ts:279)                                                                                                                        |
| I-8  | chip on / off style; click picks, the same chip again unpicks; one sort at a time                                                                                                                                                         | P:10835-10836                            | built       | src/features/land/components/SortFinder.tsx:67 (`aria-pressed`), pick rule src/features/land/store/useSortFinderStore.ts:21                                                                                                                                                                                                                                     |
| I-9  | hits box under a top border, only while a sort is picked                                                                                                                                                                                  | P:511-512, P:16978                       | built       | src/features/land/components/SortFinder.tsx:86                                                                                                                                                                                                                                                                                                                  |
| I-10 | hit «{fruit} bağı · {label}» + «cərgə {runs} · {n} cərgə» per parcel whose rows hold the sort, in parcel order                                                                                                                            | P:513-517, P:10840-10843                 | api-need    | AN-19: parcel id, orchard, product, position, row runs and row count from the backend; the app formats the runs (src/features/land/format.ts:16)                                                                                                                                                                                                                |
| I-11 | hit click opens the kvartal detail; the panel stays open, the sort stays                                                                                                                                                                  | P:10843                                  | n-a         | planned slice B14b (task_plan.md Phase S «B14b»): in B14a a hit is text, no link, and the detail has no panel yet                                                                                                                                                                                                                                               |
| I-12 | hit of an archived kvartal: nothing opens, the list stays                                                                                                                                                                                 | P:10600, P:10843                         | n-a         | planned slice B14b (needs the hit link, I-11)                                                                                                                                                                                                                                                                                                                   |
| I-13 | no-hit text «Bu sort seçilmiş bağda tapılmadı.»                                                                                                                                                                                           | P:519, P:16978                           | built       | src/features/land/components/SortFinder.tsx:99                                                                                                                                                                                                                                                                                                                  |
| I-14 | «Bütün bağlar»: chips and hits over every orchard of the user; a hit of another orchard opens its detail, the scope stays                                                                                                                 | P:10598, P:10833, P:10840                | n-a         | planned slice B14b (AN-19 with AN-22, the read without `farmId`; hit label Q111); until then I-23                                                                                                                                                                                                                                                               |
| I-15 | the sort and the open panel survive an orchard switch (and the detail, another module: B14b B-19); a reload or sign-out clears them                                                                                                       | P:10591, P:10832                         | built       | src/features/land/store/useSortFinderStore.ts:25 (Q100 a by analogy: session state)                                                                                                                                                                                                                                                                             |
| I-16 | hit labels in the level-2 word of the parcel's own orchard                                                                                                                                                                                | P:16978 (`T(landFiltHits)`), P:8829-8836 | built       | src/features/land/components/SortFinder.tsx:111 (`useParcelLabel(farmId)`, Q110 a: Şamaxı «Alma bağı · 1-ci parsel», live)                                                                                                                                                                                                                                      |
| I-17 | rows card of the detail: matching rows ringed (inset 1.5px #16a34a), the others opacity .4                                                                                                                                                | P:10657                                  | n-a         | planned slice B14c with B16: the app has no per-row list yet (land-all-detail I-15, AN-19); rule Q113                                                                                                                                                                                                                                                           |
| I-18 | ledger rows and phone cards do not change with a picked sort                                                                                                                                                                              | P:10866-10878 (no `landFilt`)            | n-a         | nothing to build; recorded so no ring is added there (live A, C, I, P)                                                                                                                                                                                                                                                                                          |
| I-19 | rows of a sort whose trees were lost still count as hits (no live check)                                                                                                                                                                  | P:10841-10842                            | api-need    | AN-19; Q112 open, default a applied in the mock (a row counts while the sort has live trees on it, src/mocks/plantings.ts:888)                                                                                                                                                                                                                                  |
| I-20 | every role with the module uses it (no write): Viewer live, Aqronom has the button; Operator has no module                                                                                                                                | P:16965, P:7864-7869                     | built       | src/features/land/components/LandHeader.tsx:33 (no role check; the finder read has the parcel list RBAC). Hits are text for every role in B14a; role runs B-20 .. B-22 are B14b                                                                                                                                                                                 |
| I-21 | chip hover `brightness(.955)`                                                                                                                                                                                                             | P:34                                     | built       | src/features/land/components/SortFinder.tsx:70 (live `brightness(0.955)`; «Təmizlə ×» the same, P:507 `agri-ghost`)                                                                                                                                                                                                                                             |
| I-22 | «Filtr» border turns rgb(0, 0, 0) after unpicking (prototype render artefact)                                                                                                                                                             | P:16976                                  | n-a         | live D, E, Q at 1280 and 390; a fresh render shows #e2e8f0, which the app keeps                                                                                                                                                                                                                                                                                 |
| I-23 | header «Filtr» on the kvartal detail and under «Bütün bağlar», with the panel above the breadcrumb                                                                                                                                        | P:268-270, P:524, P:10598                | coming-soon | AN-19 (and AN-22): stays «Tezliklə» until slice B14b (src/features/land/components/LandHeader.tsx:52), as before the slice (land-all-detail I-2, land-all-orchards I-26)                                                                                                                                                                                        |
| I-24 | the finder read while it loads or after it fails (the prototype reads local data)                                                                                                                                                         | P:504-523                                | built       | src/features/land/components/SortFinder.tsx:52 (sorts: error with retry, skeleton), src/features/land/components/SortFinder.tsx:88 (hits; the chips stay)                                                                                                                                                                                                       |
| I-25 | a long hit line wraps: the label keeps its line, the runs go under it (`flex-wrap`, label `flex:none`)                                                                                                                                    | P:513-516                                | built       | src/features/land/components/SortFinder.tsx:105; live at 390 both sides 328×70, label 137×15, runs 306×30                                                                                                                                                                                                                                                       |

## Behaviour table

Logins: sahib@ (Quba Bağı «kvartal», Şamaxı Bağı «parsel»; «Bütün bağlar» over both), teskilat@ («Bütün bağlar» over
Sezon Bağı «kvartal» and Böyük Bağ «parsel»), yeni@ (empty «Test Bağı»), baxis@ (Viewer), aqronom@, operator@. App
values marked «seed» were worked out by hand from `src/mocks/plantings.ts:141-226` and `src/mocks/fixtures.ts:356-448`
under the prototype rule; the mock's answer decides.

| id   | input / action                                                                               | prototype result (live unless «code»)                                                                                                                  | P:line                 | app expected                                                                                                                                                                                                       |
| ---- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| B-1  | open the list (Quba)                                                                         | «Filtr» 74×34 white; no panel                                                                                                                          | P:268-270              | «Filtr» enabled, 74×34 at 1280 (padding 8px 13px), 1280 / 390 styles of «Live runs»; no «Tezliklə»                                                                                                                 |
| B-2  | «Filtr» click                                                                                | panel above the KPI row, under the terminology row; seven chips, none picked; no hits box; button style unchanged                                      | P:504-509              | panel in the same place; seed chips Golden, Fuji, Rozblov, Gala, Cresthaven, Redhaven with their variety colours; no hits box                                                                                      |
| B-3  | chip «Fuji»                                                                                  | chip green; header «Filtr: Fuji» green; three hits                                                                                                     | P:10834-10843          | mock: «Alma bağı · 1-ci kvartal / cərgə 62–75 · 14 cərgə» (Q112 default a), «Alma bağı · 3-cü kvartal / cərgə 30–44 · 15 cərgə»                                                                                    |
| B-4  | the same chip again                                                                          | unpicked; «Filtr»; hits box gone                                                                                                                       | P:10836                | the same; border back to #e2e8f0 (I-22)                                                                                                                                                                            |
| B-5  | double click a chip                                                                          | picked then unpicked: «Filtr»                                                                                                                          | P:10836                | the same; never two picked chips                                                                                                                                                                                   |
| B-6  | another chip while one is picked                                                             | the new one picked, the old one off, hits of the new one                                                                                               | P:10835                | the same; hits of the last pick only, even when the first read answers later                                                                                                                                       |
| B-7  | Escape with the panel open                                                                   | stays open                                                                                                                                             | P:504                  | stays open (the panel is not a drawer; OQ-18 is about drawers)                                                                                                                                                     |
| B-8  | click outside the panel                                                                      | stays open                                                                                                                                             | P:504                  | stays open                                                                                                                                                                                                         |
| B-9  | «Filtr» with «Gala» picked, then «Filtr» again                                               | panel closes, «Filtr: Gala» stays, ledger unchanged; reopened with «Gala» picked                                                                       | P:16965, P:10591       | the same                                                                                                                                                                                                           |
| B-10 | double click «Filtr»                                                                         | as before the double click                                                                                                                             | P:16965                | the same                                                                                                                                                                                                           |
| B-11 | «Təmizlə ×»                                                                                  | sort cleared, panel closed, «Filtr»                                                                                                                    | P:10837                | the same                                                                                                                                                                                                           |
| B-12 | hit «Alma bağı · 1-ci kvartal»                                                               | the detail; panel stays above the breadcrumb with the sort; the same hit again: the same detail                                                        | P:10843, P:524         | /orchards/f1k1, panel and «Filtr: Fuji» kept; a second click stays there                                                                                                                                           |
| B-13 | breadcrumb orchard on that detail                                                            | the list, panel and sort kept                                                                                                                          | P:10628-10633          | the same                                                                                                                                                                                                           |
| B-14 | «Fuji» picked, switch to Şamaxı Bağı                                                         | «Filtr: Fuji»; chips Mədrəsə, Bayanşirə, none picked; «Bu sort seçilmiş bağda tapılmadı.»                                                              | P:10598, P:519         | seed: chips Mədrəsə, Bayanşirə, Golden; the no-hit text; «Filtr: Fuji»                                                                                                                                             |
| B-15 | the empty orchard with the panel open                                                        | under the empty-orchard card; no chips; no-hit text when a sort is picked; head only when none is picked («code»)                                      | P:496-523              | yeni@ «Test Bağı»: the same order; no chips; head only                                                                                                                                                             |
| B-16 | «Bütün bağlar»                                                                               | every orchard's chips, one per name; hits across orchards with no orchard name; a hit of another orchard opens its detail, header stays «Bütün bağlar» | P:10598, P:10833-10843 | sahib@: chips Golden, Fuji, Rozblov, Gala, Cresthaven, Redhaven, Mədrəsə, Bayanşirə; «Golden» hits f1k1, f1k2, f1k3 and «Alma bağı · 1-ci parsel» (f2k3, rows 1–30); label per Q111; f2k3 opens view only (OQ-2 c) |
| B-17 | hit of an archived kvartal                                                                   | listed; click opens nothing                                                                                                                            | P:10600, P:10843       | the hit is listed; click lands on the list /orchards (redirect), panel and sort kept                                                                                                                               |
| B-18 | terminology «Parsel»                                                                         | hit labels «… 1-ci parsel»; panel subtitle static («code»)                                                                                             | P:16978, P:506         | Şamaxı hits in «parsel»; the subtitle «… hansı kvartalda …» on every orchard                                                                                                                                       |
| B-19 | another module and back; page reload                                                         | kept; reload: cleared                                                                                                                                  | P:10591, P:10832       | kept for the session (Q100 a); a reload or sign-out clears it                                                                                                                                                      |
| B-20 | Viewer                                                                                       | «Filtr» works, hits, no reject toast                                                                                                                   | P:16965                | baxis@: the same, under the read-only banner                                                                                                                                                                       |
| B-21 | Aqronom                                                                                      | «Filtr» shown; hit opens the detail («code»: P:10843 has no role check)                                                                                | P:16965, P:10843       | aqronom@: «Filtr», chips, hits as text (no link), as its ledger rows (Q98 default a)                                                                                                                               |
| B-22 | Operator                                                                                     | no module                                                                                                                                              | P:7864-7869            | unchanged: no «Bağlar & Torpaq»                                                                                                                                                                                    |
| B-23 | keyboard                                                                                     | chips: focus, Enter picks, Tab next chip; hits not reachable                                                                                           | P:509, P:514           | chips as live; hits are links: Tab reaches them, Enter opens; «Filtr» has `aria-expanded`                                                                                                                          |
| B-24 | 390                                                                                          | panel 362 wide at x 14; chips wrap; hits 328 wide; scroll width 390                                                                                    | P:504-523              | the same box and wrap; no page scroll beyond 390                                                                                                                                                                   |
| B-25 | ledger rows / phone cards with a pick                                                        | unchanged                                                                                                                                              | P:10866-10878          | unchanged                                                                                                                                                                                                          |
| B-26 | the finder read loads or fails (chips or hits)                                               | n-a (local data)                                                                                                                                       | -                      | a skeleton in the panel while loading; ErrorState with «Yenidən cəhd et» inside the panel on a failure; the header button and the page stay usable                                                                 |
| B-27 | a sort with lost trees on some rows (seed: Fuji rows 60-61 of f1k1 all lost, row 62 in part) | owner data: rows 60-63 counted as Fuji although Golden was replanted there                                                                             | P:10841-10842          | per Q112 (default a: rows with live trees only)                                                                                                                                                                    |
| B-28 | rows card with a pick (B14c)                                                                 | ring on 17 rows for «Fuji» incl. 60-63 shown «Golden»; «Golden» 68; «Gala» 0, every row .4; selected row keeps #f0fdf4                                 | P:10657                | after B16: ring on the rows the hit lists for that parcel, .4 on the rest (Q113)                                                                                                                                   |
| B-29 | substring (B14c, «code»)                                                                     | `sortLabel.indexOf(landFilt)`: «Gala» also rings «Galaxy» rows                                                                                         | P:10657                | per Q113 (default a: exact name)                                                                                                                                                                                   |

## B14a: build and own live run (2026-11-13)

Scope of the slice: B-1 .. B-11, B-14, B-15, B-24 .. B-27 (the list under one orchard). Hits are text (no link), the
kvartal detail and «Bütün bağlar» keep «Filtr» as «Tezliklə» (I-23): B14b. The mock decides the seed values the draft
had worked out by hand: Quba chips Golden, Fuji, Rozblov, Gala, Cresthaven, Redhaven; «Fuji» → «Alma bağı · 1-ci
kvartal | cərgə 62–75 · 14 cərgə» (rows 60-61 lost every Fuji tree, Q112 default a) and «Alma bağı · 3-cü kvartal |
cərgə 30–44 · 15 cərgə»; «Rozblov» → «cərgə 10, 20, 30, 40 · 4 cərgə» (row 10 lost 20 of its trees, not all);
«Gala» → «Alma bağı · 2-ci kvartal | cərgə 45–60 · 16 cərgə»; Şamaxı chips Mədrəsə, Bayanşirə, Golden.

Read: `GET /v1/parcels/variety-finder?farmId&variety` (schema `varietyFinderSchema`), asked twice by the panel: without
`variety` for the chips and with the picked name for the hits, one cache key per orchard and name, under the parcels
key (a parcel or planting write refreshes both). So a pick never redraws the chips and an answer of another pick or
orchard is never shown.

Tests `src/test/landSortFinder.test.tsx` (21, each seen red before the code; the seed expectation of «Rozblov» was
corrected to the mock's answer; the «a write refreshes the finder» test was written after the code).

Own live run, scripts in `scripts/parity/s3-b14/` (outputs in `out/`):

- `node finder-app-a.mjs 1280` / `390` (`out-app-a-1280.txt`, `out-app-a-390.txt`): the steps A-K, S of the prototype
  run, «Təmizlə ×», the empty orchard (yeni@), «Bütün bağlar».
- `node finder-app-fail.mjs 1280` / `390` (`out-app-fail-*.txt`): slow read, failed sorts read and retry, failed hits
  read and retry, closed on a failure and reopened, a failed pick then another pick then the first again.
- `SHOOMLA_OWNER_DATA=… node finder-proto-wrap.mjs 390` (`out-proto-wrap-390.txt`): a long hit line in the prototype.

| what                            | prototype 1280 / 390                            | app 1280 / 390                                                              |
| ------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| «Filtr» closed                  | 74×34, pad 8px 13px / 96×38, pad 10px 13px      | 74×34, pad 8px 13px / 127×38, pad 10px 13px (no «İxrac» in the row, I-1)    |
| «Filtr: Fuji», «Filtr: Gala»    | 104×34, 110×34, #f0fdf4 / #15803d / #16a34a     | 104×34, 110×34, the same colours (390: 127×38, the row share)               |
| panel, nothing picked           | 984×85 at 266,190 / 362×173 (7 chips, 3 lines)  | 984×85 at 266,190 / 362×137 (6 chips, 2 lines)                              |
| head at 390                     | icon 12×15, title 51×32, subtitle 197×28, 45×28 | icon 12×15, title 51×32, subtitle 197×28, «Təmizlə ×» 45×28                 |
| head at 1280                    | «Təmizlə ×» 55×14 at the end                    | icon 15×15, title 65×16, subtitle 254×14, «Təmizlə ×» 55×14 at x 1178       |
| chip                            | «Fuji» 62×29, r 8, pad 6px 12px, 12px / 600     | «Fuji» 62×29, the same; on: #16a34a / white; dot 9×9 r 2 in the sort colour |
| hit                             | 950×31 / 328×31; label 12.5px / 600, runs 12px  | 950×31 / 328×31; label 137×15, runs 136×15 `tabular-nums`                   |
| panel with three hits           | 984×212                                         | 984×212 («Golden», three hits)                                              |
| long hit at 390                 | 328×70, label 137×15, runs 306×30               | 328×70, label 137×15, runs 306×30                                           |
| no-hit text (Şamaxı, «Fuji»)    | 950×15, panel 85 + 37                           | panel 984×122                                                               |
| empty orchard                   | panel under the card at y 450 (1280)            | 984×56 at 266,450; under the card, before the KPI row; head only            |
| Escape, outside click           | stays open                                      | stays open                                                                  |
| chip / «Təmizlə ×» hover        | `brightness(.955)`                              | `brightness(0.955)`                                                         |
| ledger rows / cards with a pick | unchanged                                       | unchanged                                                                   |
| scroll width                    | 1280 / 390                                      | 1280 / 390 (also with the error state in the panel)                         |

Differences left on purpose: the hit has `cursor: auto` (no link until B14b; prototype `pointer`); «Filtr» after
unpicking keeps the #e2e8f0 border (I-22); the header x of «Filtr» (1019 against 926) and its phone width follow from
the missing «İxrac» (B18).

## Decisions (from the sources)

- One read for the panel (inferred, AN-19): chips and, with a picked name, hits of the scope. The pick is the sort NAME
  (the prototype keys `landSortFilter` by name, P:10591, P:10836), so under «Bütün bağlar» one chip stands for every
  orchard's variety of that name (sahib@: var-f1-golden and var-f2-golden are one «Golden»).
- Chip order: first seen in parcel order, then planting record order (P:10833, P:10595); creation order as Q101 a.
- Archived parcels are in the chips and the hits, as the prototype (P:10833 and P:10840 have no `kvArch` filter;
  OQ-27 b followed the prototype for archived kvartals in Əkmələr). A click on such a hit lands on the list.
- Escape and a click outside do not close the panel (live); OQ-18 covers drawers, the panel is inline.
- State: session store, not URL and not storage (Q100 a, «open for the session»).
- Words: each hit in its orchard's level-2 word (Q110 a); the panel subtitle stays static «kvartalda» (P:506 is not
  wrapped by `T()`; the empty-card text is handled the same way, ParcelList.tsx:126).
- Accessibility beyond the prototype, no visible change: hits are links, chips `aria-pressed`, «Filtr»
  `aria-expanded` / `aria-controls`.
- I-22 (black border after unpicking) is a prototype render artefact: the app keeps #e2e8f0.
- The ring (I-17) needs the per-row list of B16; it waits for it (slice B14c) and reads the hit's own rows, so the
  list and the ring can never disagree (in the owner data the counts already agree: 17 / 17, 68 / 68).

## Proposed endpoint (inferred)

`GET /v1/parcels/variety-finder?farmId={id}&variety={name}`; without `farmId` every orchard the user holds (as the
AN-22 list read); `variety` optional.

```json
{
  "varieties": [{ "name": "Golden", "color": "#16a34a" }],
  "hits": [
    {
      "parcelId": "f1k1",
      "farmId": "f1",
      "productId": "prd-f1-alma",
      "position": 1,
      "status": "ACTIVE",
      "rows": [
        { "fromRow": 1, "toRow": 9 },
        { "fromRow": 11, "toRow": 19 }
      ],
      "rowCount": 64
    }
  ]
}
```

`varieties`: live sorts of every parcel in scope, archived included, first-seen order, unique by name. `hits`: `[]`
without `variety`; one item per parcel in scope (archived included, `status` tells) whose rows hold the sort, in parcel
order; `rows` merged runs ascending; `rowCount` the number of rows (never summed by the app). Role access as the parcel
list read. B14c: the detail rings the rows inside `rows` of its own parcel from the same answer (no second rule).

## Seed needs (MSW)

- S-1: the finder handler in `src/mocks/handlers/land.ts`, computed from `db.plantings`, `db.losses`, parcel status and
  the requester's orchards, by the prototype rule (whole-row plantings, last one wins on a row; section plantings
  count their rows; Q112 for lost rows). With the current seed it reaches: sahib@ Quba (six chips, one to three
  hits each), Şamaxı (Mədrəsə, Bayanşirə on a switched-off variety, Golden on two section plantings of f2k3), the
  no-hit text by switching Quba → Şamaxı with «Fuji», «Bütün bağlar» over both; teskilat@ Sezon Bağı (chip Golden only:
  f4k1 Fuji is all lost) and Böyük Bağ (no chips); yeni@ «Test Bağı» (no chips).
- S-2: an archived parcel with a planting (B-17): no seed parcel is archived today; the test archives f1k4 (Cresthaven,
  Redhaven) through the mock `PATCH /v1/parcels/:id` status write (land.ts:392) in its setup, so every other sahib@ view
  and e2e stays as it is.
- S-3: a sort alive on one parcel and all lost on another of the same orchard (Q112 at parcel level): add a live
  Fuji planting on one Sezon Bağı «Alma» parcel other than f4k1 (check the B12b tests that read that parcel first), so
  teskilat@ gets chip «Fuji» and f4k1 rows 13–16 decide in or out. A long hit list (many parcels) comes from a
  test-only handler override, not from the seed.

Gate round 1 (2026-11-13, `Result: pass`, nits G-1 .. G-3, all closed in the same slice): S-1 built; S-2 waits for
B14b (the archived hit, B-17); S-3 dropped: the parcel-level case of Q112 a is reachable without it (teskilat@ Sezon
Bağı: «Golden» lives on f4k1 rows 1–12, «Fuji» on rows 13–16 lost every tree and gives the no-hit text; gate script
`scripts/parity/s3-b14/gate/gate-lost.mjs`, gate G-2). G-1: an orchard whose kvartals are all archived answers no
chip and no hit (mock + AN-19 text, test «gate G-1 …» seen red first).

## Open owner questions (draft numbers; map before filing)

- Q111 (no existing number; Q110 covers words only): under «Bütün bağlar» two hits read the same «Alma bağı ·
  1-ci kvartal» for two orchards (live «Fuji»: Quba and QA-SEZON) and lead to different parcels. Default a) prefix the
  orchard name under «Bütün bağlar» only («Quba Bağı · Alma bağı · 1-ci kvartal»); b) as the prototype, no orchard name.
- Q112 (no existing number; close to Q101 and OQ-27, neither covers it): the prototype counts rows whose trees of
  that sort are all lost (owner data «Fuji» rows 60-63 now hold Golden; P:10841 has no live check), while the chips list
  only sorts with live trees (P:10595). Default a) hits and ring only rows where the sort still has live trees; b) as
  the prototype, every row ever planted with it.
- Q113 (B14c, can wait until B16): the ring matches the row text by substring (P:10657: «Gala» rings «Galaxy»; the
  label is the one before the loss pass, so a «Golden» row rings for a lost «Fuji»). Default a) ring exactly the rows of
  the parcel's hit; b) as the prototype.

## Proposed slices

29 behaviour rows, over the ~20 limit:

- B14a, list, one orchard (B-1 .. B-11, B-14, B-15, B-24 .. B-27): header button, panel, chips, hits, no-hit, empty
  orchard, phone, read states. 19 rows.
- B14b, entries and scope (B-12, B-13, B-16 .. B-23): hit click and the detail placement, «Bütün bağlar», archived
  hit, words, persistence, roles, keyboard. 10 rows. Needs Q111.
- B14c, ring on the rows card (B-28, B-29, I-17): with or right after B16 (per-row list, AN-19). Needs Q113.

## Not verified live

- The panel subtitle under «Parsel» (P:506 static markup, code read only).
- The panel of an orchard with chips but no pick under the empty-orchard card, and of an empty orchard with no pick
  (head only, code P:511).
- A substring ring («Gala» / «Galaxy»): no such pair in the owner data (code P:10657).
- Hover on a hit row (the probe read the wrong element; P:514 has no hover style and no `agri-ghost` class).
- `finder-proto2.mjs` at 390 (the extras ran at 1280 only).
- Aqronom hit click (live run checked the button only; P:10843 has no role check).
