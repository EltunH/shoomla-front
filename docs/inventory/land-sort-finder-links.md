# Inventory: land - the sort finder, hit links and scope (S3 B14b)

Status: complete
Scope: the B14b rows of `docs/inventory/land-sort-finder.md` (I-11, I-12, I-14, I-23; B-12, B-13, B-16 .. B-23; seed
S-2): the hit as a link, the panel on the kvartal detail, «Bütün bağlar», the archived hit, words, persistence, roles,
keyboard. The ring on the detail rows card is B14c (with B16, Q113).
Prototype: header button P:268-270, P:16965-16978; panel markup P:504-523 (before the breadcrumb P:524); logic
P:10591, P:10596-10600 (`scopedBagIds`, `selKvL`), P:10831-10843.
Maps: `wiki/prototype/Land Orchards Logic.md` §7, `wiki/prototype/Land Kvartal Detail Logic.md`.
Gate: docs/inventory/gates/land-sort-finder-links.md
API: AN-19 (finder read), AN-22 (the read without `farmId`: every orchard of the user), AN-40 (chip colour).

## Live runs (2026-11-13)

Prototype, owner data `agri-data-2026-11-03.json`: `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b14/finder-proto-b.mjs
1280` and `… 390` (`out/out-proto-b-1280.txt`, `out/out-proto-b-390.txt`); earlier runs `finder-proto.mjs` (steps L-V)
and `finder-proto2.mjs` (extras 1-6), see `docs/inventory/land-sort-finder.md` «Live runs».

| what                                         | 1280                                                                    | 390                                 |
| -------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------- |
| panel on the list (Quba, «Fuji», three hits) | 984×212 at 266,190, after the terminology row (y 154), before the KPIs  | 362×300 at 14,227                   |
| panel on the detail (the same pick)          | 984×212 at 266,154: the first block, the breadcrumb follows at y 380    | 362×300 at 14,191, breadcrumb y 505 |
| panel on the detail, nothing picked          | 984×85 at 266,154, breadcrumb y 253                                     | 362×173 at 14,191, breadcrumb y 378 |
| panel margin                                 | margin-bottom 14                                                        | the same                            |
| view role (qa-baxis), detail                 | banner first, panel at y 197, breadcrumb y 385                          | panel at y 236, breadcrumb y 584    |
| hit                                          | 950×31, `cursor: pointer` on the whole box, no hover style, tabIndex -1 | 328×31                              |
| «Bütün bağlar», «Fuji»                       | panel 984×358 at 266,190 (19 chips, five hits), detail 266,154          | 362×518 at 14,227, detail 14,191    |
| scroll width                                 | 1280 / 1280                                                             | 390 / 390                           |

Observed:

- A hit click opens the kvartal detail; the panel stays the first block above the breadcrumb with the sort (1b). A
  second hit clicked on a detail opens that kvartal (1c: «3-cü kvartal»). The same hit again: the same detail
  (finder-proto M2).
- On the detail a chip unpicks (hits box gone, detail stays, 1d), «Filtr» closes the panel (detail stays, 1e) and
  «Təmizlə ×» clears and closes (detail stays, 1f).
- An orchard switch on a detail with the panel: the list of the new orchard with the panel and the sort («Filtr:
  Fuji», Şamaxı chips, the no-hit text, 1g); back to the first orchard: its detail again (1h).
- Another module and back from a detail: the detail and the panel are still there (1i).
- An archived hit (QA-SEZON «Albalı bağı · 1-ci kvartal»): `cursor: pointer` like the others; clicked on the list
  nothing changes (finder-proto2 1); clicked on a detail the list is shown, panel and sort kept (2d).
- «Bütün bağlar»: the panel sits where it sits for one orchard; the second «Alma bağı · 1-ci kvartal» hit opens the
  kvartal of QA-SEZON, the header stays «Bütün bağlar» (3b).
- qa-baxis and qa-aqronom: the hit opens the detail; the read-only banner stays above the panel (4).
- Keyboard: Tab after the last chip skips every hit and lands on «Göllər bölməsi →» (5); Enter and Space on «Filtr»
  toggle the panel.

## Elements

| id   | element                                                                                                                             | prototype                | status   | ref                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I-1  | «Filtr» on the kvartal detail: the live button of the list (styles, label «Filtr: {sort}», toggle)                                  | P:268-270, P:16965-16977 | built    | src/features/land/components/LandHeader.tsx:29 (one button for every land page; the «Tezliklə» branch is gone)                                                                                                                                                                                                                                                                                                                                                                                   |
| I-2  | «Filtr» under «Bütün bağlar», list and detail                                                                                       | P:268-270, P:10598       | api-need | AN-22 (the read without `farmId`, src/features/land/api/landApi.ts:92); button src/features/land/components/LandHeader.tsx:29                                                                                                                                                                                                                                                                                                                                                                    |
| I-3  | panel on the detail: first block, under the read-only banner, above the breadcrumb, margin-bottom 14                                | P:504-524                | built    | src/features/land/components/ParcelDetailView.tsx:224 (after the banners of line 216, before the detail and its breadcrumb)                                                                                                                                                                                                                                                                                                                                                                      |
| I-4  | hit box is the click target: `cursor: pointer`, no hover style                                                                      | P:513-514                | built    | src/features/land/components/SortFinder.tsx:26 (the box is the link, src/features/land/components/SortFinder.tsx:76; live `cursor: pointer`, no hover change)                                                                                                                                                                                                                                                                                                                                    |
| I-5  | hit click opens the kvartal detail; panel and sort kept; from a detail it opens the other kvartal                                   | P:10843                  | built    | src/features/land/components/SortFinder.tsx:76 (`ROUTES.parcel`); panel and sort live in the session store                                                                                                                                                                                                                                                                                                                                                                                       |
| I-6  | the same hit again: the same detail                                                                                                 | P:10843                  | built    | src/features/land/components/SortFinder.tsx:78 (the same address: nothing changes)                                                                                                                                                                                                                                                                                                                                                                                                               |
| I-7  | archived hit: listed; on the list nothing opens, on a detail the list is shown                                                      | P:10600, P:10843         | built    | src/features/land/components/SortFinder.tsx:78 (`status` ARCHIVED leads to the list: on the list nothing changes, on a detail the list opens)                                                                                                                                                                                                                                                                                                                                                    |
| I-8  | chip, «Filtr» and «Təmizlə ×» on the detail act as on the list; the detail stays                                                    | P:10835-10837, P:16965   | built    | src/features/land/components/SortFinder.tsx:154 (chip), src/features/land/components/LandHeader.tsx:29 («Filtr»), src/features/land/components/SortFinder.tsx:133 («Təmizlə ×»)                                                                                                                                                                                                                                                                                                                  |
| I-9  | «Bütün bağlar» chips: the sorts of every orchard of the user, one chip per name                                                     | P:10598, P:10833         | api-need | AN-19, AN-22: mock src/mocks/handlers/land.ts:275 (one chip per name). Order: the prototype lists sorts first seen over the kvartals in creation order across orchards (owner data: «… Redhaven, Mədrəsə, Bayanşirə, Elegant Lady …»), the mock goes orchard by orchard; the order is the backend's (AN-19), the app draws it as it comes (gate G-3)                                                                                                                                             |
| I-10 | «Bütün bağlar» hits: every orchard's parcels in orchard order; the prototype shows no orchard name                                  | P:10840-10843            | api-need | AN-19, AN-22; label Q111 open, default a applied: the orchard name first, src/features/land/components/SortFinder.tsx:65                                                                                                                                                                                                                                                                                                                                                                         |
| I-11 | a hit of another orchard opens its detail; the scope stays «Bütün bağlar» (view only, OQ-2 c)                                       | P:10598-10600            | built    | src/features/land/components/SortFinder.tsx:76; the detail reads the parcel without its orchard (land-all-detail, AN-22), view only                                                                                                                                                                                                                                                                                                                                                              |
| I-12 | an orchard with no active kvartal is out of the «Bütün bağlar» finder (chips and hits)                                              | P:10596                  | api-need | AN-19: mock src/mocks/handlers/land.ts:281                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| I-13 | orchard switch on a detail with the panel: the new orchard's list with panel and sort; back: the detail                             | P:10598-10600            | built    | src/features/land/components/ParcelDetailView.tsx:211 (F-B12-3: the list of the scope with its own panel, URL kept)                                                                                                                                                                                                                                                                                                                                                                              |
| I-14 | another module and back: panel and sort kept                                                                                        | P:10591, P:10832         | built    | src/features/land/store/useSortFinderStore.ts:9 (session state). The prototype also reopens the last detail; the app menu link opens the list: Q114 open, default a applied                                                                                                                                                                                                                                                                                                                      |
| I-15 | hit words: each hit in its own orchard's level-2 word; the subtitle static                                                          | P:16978, P:506           | built    | src/features/land/components/SortFinder.tsx:40 (the hit's own orchard), subtitle src/features/land/components/SortFinder.tsx:130                                                                                                                                                                                                                                                                                                                                                                 |
| I-16 | Viewer: the hit opens the detail, banner above the panel                                                                            | P:10843, P:285-287       | built    | src/features/land/components/SortFinder.tsx:76; banner src/features/land/components/ParcelDetailView.tsx:216 above the panel of line 224                                                                                                                                                                                                                                                                                                                                                         |
| I-17 | Aqronom: the prototype opens the detail; in the app the role still reads the list only (the detail redirects, the mock answers 403) | P:10843                  | n-a      | planned slice B14d «LND-27» (task_plan.md Phase S): the owner answer `docs/OWNER_QUESTIONS_2026-11-03.md:438` (LND-27) gives Aqronom the whole module to read, list and detail, the backend 403 being an API need (AN-178). That changes every land control of the role (ledger links, KPI row, archive, lakes, the detail and its reads), so it is its own slice; until it is built the hit is text like the ledger rows of the role, src/features/land/components/SortFinder.tsx:73 (gate G-1) |
| I-18 | Operator: no module                                                                                                                 | P:7864-7869              | n-a      | nothing to build: operator@ has no «Bağlar & Torpaq» (unchanged since B14a, gate land-sort-finder roles run)                                                                                                                                                                                                                                                                                                                                                                                     |
| I-19 | keyboard: chips are buttons; the prototype hits are unreachable, the app hits are links (Tab, Enter)                                | P:509, P:514             | built    | src/features/land/components/SortFinder.tsx:76 (a link: Tab and Enter; focus ring 2px #16a34a live); the hit that opened the page takes the focus back on the page it leads to, src/features/land/components/SortFinder.tsx:54 (gate G-4); chips src/features/land/components/SortFinder.tsx:154                                                                                                                                                                                                 |
| I-20 | read states of the wider scope: loading, failed read, the other orchards' fruit names and words on their way                        | P:504-523 (local data)   | built    | src/features/land/components/SortFinder.tsx:139 (sorts), src/features/land/components/SortFinder.tsx:175 (hits and fruit names of every orchard in scope), src/features/land/components/SortFinder.tsx:43 (the hit waits for its orchard's words)                                                                                                                                                                                                                                                |
| I-21 | 390: the same blocks, panel 362 wide, hits 328, no page scroll                                                                      | P:504-523                | built    | src/features/land/components/SortFinder.tsx:122 (live 390: 362 wide at x 14, hits 328, scroll width 390)                                                                                                                                                                                                                                                                                                                                                                                         |
| I-22 | ring on the detail rows card                                                                                                        | P:10657                  | n-a      | slice B14c with B16 (Q113)                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

## Behaviour table

Logins: sahib@ (Quba «kvartal», Şamaxı «parsel»), baxis@ (Viewer), aqronom@, operator@. App values are the mock's
answers (checked in the tests), not hand-worked.

| id   | input / action                                             | prototype result (live)                                                 | P:line           | app expected                                                                   |
| ---- | ---------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------ |
| B-1  | open a kvartal detail                                      | «Filtr» live, no panel                                                  | P:268-270        | the same: enabled, no «Tezliklə», `aria-expanded` false                        |
| B-2  | «Filtr» on the detail                                      | panel first, breadcrumb under it; chips of the orchard                  | P:504-524        | the same order; under the read-only banner for a view role                     |
| B-3  | list: pick «Fuji», click hit «Alma bağı · 1-ci kvartal»    | detail of that kvartal; panel above the breadcrumb; «Filtr: Fuji»       | P:10843          | /orchards/f1k1, panel with «Fuji» pressed and its hits, «Filtr: Fuji»          |
| B-4  | the same hit again on the detail                           | the same detail                                                         | P:10843          | stays on /orchards/f1k1                                                        |
| B-5  | another hit on the detail                                  | that kvartal's detail                                                   | P:10843          | /orchards/f1k3 («3-cü kvartal»)                                                |
| B-6  | double click a hit                                         | the detail (two clicks on the same hit)                                 | P:10843          | the detail, once                                                               |
| B-7  | the picked chip again on the detail                        | unpicked, hits box gone, detail stays                                   | P:10836          | the same                                                                       |
| B-8  | «Filtr» on the detail with the panel open                  | panel closes, detail stays, sort kept                                   | P:16965          | the same                                                                       |
| B-9  | «Təmizlə ×» on the detail                                  | sort cleared, panel closed, detail stays                                | P:10837          | the same                                                                       |
| B-10 | breadcrumb orchard on the detail                           | the list, panel and sort kept                                           | P:10628-10633    | the same                                                                       |
| B-11 | orchard switch on the detail with «Fuji»                   | new orchard's list, «Filtr: Fuji», its chips, no-hit text; back: detail | P:10598-10600    | the same (F-B12-3 keeps the URL)                                               |
| B-12 | archived hit clicked on the list                           | nothing changes                                                         | P:10600          | the list stays, panel and sort kept (seed S-2: f1k4 archived in the test)      |
| B-13 | archived hit clicked on a detail                           | the list, panel and sort kept                                           | P:10600          | /orchards, panel and sort kept                                                 |
| B-14 | «Bütün bağlar», «Filtr»                                    | every orchard's sorts, one chip per name; panel above the KPI row       | P:10598, P:10833 | one read without `farmId`; chips of both orchards, «Golden» once               |
| B-15 | «Bütün bağlar», pick «Golden»                              | hits of every orchard, no orchard name                                  | P:10840-10843    | hits «{orchard} · {fruit} bağı · {label}» (Q111 a), each in its orchard's word |
| B-16 | «Bütün bağlar», a hit of another orchard                   | its detail; header stays «Bütün bağlar»                                 | P:10598-10600    | its detail, view only (no write button), scope unchanged, panel kept           |
| B-17 | «Bütün bağlar», an orchard whose kvartals are all archived | out of scope («code»)                                                   | P:10596          | its sorts are no chips, its parcels no hits                                    |
| B-18 | one orchard, hit label                                     | no orchard name                                                         | P:10840          | no orchard name                                                                |
| B-19 | words: Şamaxı «parsel»                                     | hits in the organisation's word; subtitle static                        | P:16978, P:506   | «Alma bağı · 1-ci parsel»; subtitle «… hansı kvartalda …»                      |
| B-20 | another module and back                                    | panel and sort kept                                                     | P:10591          | the same                                                                       |
| B-21 | Viewer clicks a hit                                        | detail; banner above the panel; no toast                                | P:10843          | baxis@: the same                                                               |
| B-22 | Aqronom                                                    | hit opens the detail                                                    | P:10843          | aqronom@: hits are text, no link (I-17)                                        |
| B-23 | Operator                                                   | no module                                                               | P:7864-7869      | unchanged                                                                      |
| B-24 | keyboard: Tab after the last chip; Enter on a hit          | hits skipped                                                            | P:514            | Tab reaches the first hit link, Enter opens its detail                         |
| B-25 | the read without `farmId` loads or fails                   | n-a (local data)                                                        | -                | skeleton; ErrorState with retry in the panel; the page stays usable            |
| B-26 | fruit names or words of another orchard on their way       | n-a                                                                     | -                | the hit row waits: never «— bağı», never the base word first                   |
| B-27 | 390                                                        | panel 362 at x 14, first block on the detail; hits 328                  | P:504-523        | the same                                                                       |

## Build and own live run (2026-11-13)

Read: `GET /v1/parcels/variety-finder?variety` without `farmId` under «Bütün bağlar» (AN-22, mocked): the sorts and
hits of every orchard of the user that has an active kvartal, in orchard order; key under `landKeys.org()`, so a
parcel write of any orchard and a planting write (src/features/plantings/api/usePlantingMutations.ts:36) refresh it.
The mock decides the values: sahib@ «Bütün bağlar» chips Golden, Fuji, Rozblov, Gala, Cresthaven, Redhaven, Mədrəsə,
Bayanşirə; «Golden» → three Quba hits and «Şamaxı Bağı · Alma bağı · 1-ci parsel | cərgə 1–30 · 30 cərgə». The archived
hit of seed S-2 is «Şaftalı bağı · 1-ci kvartal» (f1k4 is the first Şaftalı kvartal; the draft's «4-cü kvartal» was a
hand guess).

Tests `src/test/landSortFinderLinks.test.tsx` (26: 22 of the build, two of gate G-4, two of gate G-7). Seen red before the code: B-1 .. B-9, B-11 .. B-19, B-21, B-24 ..
B-26 and the key test (18), and the planting-write test (red with the invalidation line taken out). Green before the
code, kept as pins of state B14a already held: B-10 (breadcrumb back), B-20 (another module and back), B-22 (Aqronom
text). B-23 (Operator) has no new test: nothing changed for that role. The helper `hits()` of
`src/test/landSortFinder.test.tsx` now reads the spans (the box moved inside the list item).

Own live run, `node scripts/parity/s3-b14/finder-app-b.mjs 1280` / `390` (`out/out-app-b-1280.txt`,
`out/out-app-b-390.txt`), the steps of `finder-proto-b.mjs`; the archived hit is reached by archiving f1k4 through the
app («Sil» → «Arxivə göndər»).

| what                                   | prototype 1280 / 390                                     | app 1280 / 390                                                              |
| -------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| «Filtr» on the detail, closed          | 74×34 / 96×38, white, #e2e8f0                            | 74×34 / 127×38 (no «İxrac» in the row, land-sort-finder I-1), enabled       |
| panel on the list                      | 266,190 / 14,227, after the terminology row              | 266,190 / 14,227, after the terminology row                                 |
| panel on the detail                    | 266,154 / 14,191, first block, breadcrumb right under it | 266,154 / 14,191, breadcrumb right under it (panel margin-bottom 14)        |
| panel on the detail, nothing picked    | 984×85, breadcrumb y 253 / 362×173                       | 984×85, breadcrumb y 253 / 362×137 (six chips on two lines, seven on three) |
| view role, detail                      | banner, panel y 197, breadcrumb                          | banner, panel y 209 (the app banner is 41 high), breadcrumb                 |
| hit box                                | 950×31 / 328×31, `cursor: pointer`, no hover change      | `a` 950×31 / 328×31, `cursor: pointer`, no hover change, no underline       |
| hit click                              | the detail, panel and sort kept                          | /orchards/f1k1, panel and «Filtr: Fuji» kept                                |
| the same hit again / another hit       | the same detail / that kvartal                           | the same address / /orchards/f1k3 (also by a double click)                  |
| chip, «Filtr», «Təmizlə ×» on detail   | unpick / close / clear; the detail stays                 | the same; the address stays /orchards/f1k3                                  |
| orchard switch on the detail           | Şamaxı list, «Filtr: Fuji», no-hit text; back: detail    | the same (panel 984×122 at 266,190); back: the detail with the panel        |
| archived hit on the list / on a detail | nothing changes / the list, panel and sort kept          | /orchards stays / /orchards, panel and «Filtr: Cresthaven» kept             |
| «Bütün bağlar» list                    | panel after the terminology row, before the KPI row      | the same (y 245: the view-only note of Q109 sits above)                     |
| «Bütün bağlar» hit of another orchard  | its detail, header «Bütün bağlar»                        | /orchards/f2k3, «Şamaxı Bağı › Alma bağı › 1-ci parsel», no write button    |
| long hit at 390                        | 328×70 (land-sort-finder I-25)                           | 328×70 («Quba Bağı · Alma bağı · 1-ci kvartal»)                             |
| Viewer / Aqronom hit                   | the detail / the detail                                  | the detail / text, no link (I-17)                                           |
| Tab after the last chip, Enter         | skips the hits                                           | the first hit (outline 2px #16a34a), Enter opens /orchards/f1k1             |
| Enter / Space on «Filtr»               | close / open                                             | close / open                                                                |
| another module and back                | panel and sort kept (and the open detail)                | panel and sort kept, the list (Q114)                                        |
| scroll width                           | 1280 / 390                                               | 1280 / 390 (list, detail, «Bütün bağlar»)                                   |

Differences left on purpose: the orchard name on a «Bütün bağlar» hit (Q111 a); hits reachable by keyboard (I-19);
Aqronom text until slice B14d (I-17); the menu link opens the list (Q114); the hit rows and counts follow Q112 a (land-sort-finder
I-19); the detail breadcrumb gap to the first card is 18 on both sides at 1280 and 390 (prototype: margin-bottom 14 and the
next block's margin-top 18 collapse to 18; app: margin 18; gate G-6); after a hit click on a kvartal not opened before,
the page is short while the detail loads and the scroll falls to 0 (a cached detail keeps the place, as the prototype
always does; the hits sit at the top of the page; gate G-2, listed nit).

## Gate round 1 (2026-11-13, `Result: fail`: one risk, five nits)

Report `docs/inventory/gates/land-sort-finder-links.md`, scripts `scripts/parity/s3-b14/gate-b/`.

- G-1 (risk): I-17 cited Q98 for the Aqronom text; Q98 is about the KPI row and totals, and the owner answer LND-27
  gives Aqronom the detail. Fixed in the documents: I-17 now names LND-27, the slice B14d that builds it
  (task_plan.md), AN-178 and the note under Q98 in `MORNING_QUESTIONS.md`. No app change in this slice.
- G-2 (nit, listed): the scroll place after the first open of a kvartal («Differences left on purpose»).
- G-3 (nit, fixed in the documents): chip order under «Bütün bağlar» recorded in I-9 and AN-19.
- G-4 (nit, fixed): the focus fell to the page body after Enter on a hit. The hit that opened the page takes it
  back (`SortFinder.tsx:54`, link `state`), never from a control the user moved to. Tests «gate G-4 …» (the first
  seen red, the second a pin). Live: `finder-app-b.mjs` step 5 at 1280 / 390.
- G-5 (nit, fixed): AN-22 now names the finder read without `farmId`.
- G-6 (nit, fixed): the breadcrumb gap sentence.

## Gate round 2 (2026-11-13, `Result: pass`) and its two nits

Round 2 confirmed G-1, G-3 .. G-6 fixed and G-2 listed, and found two nits, both closed in the same slice:

- G-7 (nit, fixed): the G-4 fix let the opening hit take the focus whenever it was drawn again with the focus on the
  page body: in a browser that does not focus a button on click (Safari) after a chip or «Filtr», and after a step
  back in the history. Now once per navigation (`location.key`) and never on a POP navigation (`SortFinder.tsx:54`).
  Tests «gate G-7 …» (both seen red). Own live run after the fix: `finder-app-b.mjs` and the gate script
  `gate-b/gate-r2-focus.mjs` at 1280 / 390.
- G-8 (nit, fixed): the leftover «Q98 default a» citations of `land-sort-finder.md` B-21 and AN-22 now name LND-27;
  the rows of `land-list-b12a.md` I-5 and `land-all-orchards.md` I-25 are rewritten by slice B14d (task_plan.md).

## Decisions (from the sources)

- One address per hit: an active kvartal links to its detail, an archived one to the list. That gives the prototype
  result in both places (on the list nothing changes, on a detail the list opens) without a detail read that would
  only redirect.
- The panel is mounted by the page that shows it (list or detail), in the same store state; its reads are cached, so
  a hit click redraws it without a skeleton.
- Under «Bütün bağlar» a hit of another orchard waits for that orchard's words inside its own row (per visit:
  `isPending && !isFetchedAfterMount`), the fruit names of every orchard in scope are waited for by the hits box.

## Open owner questions

- Q111 (filed, default a applied here): the orchard name in front of a hit under «Bütün bağlar».
- Q114 (new, filed with default a): the prototype reopens the last open kvartal detail when the user returns from
  another module; the app menu link opens the list (every page has an address; Back returns to the detail).

## Not verified live

- Operator (no land module): not re-run in this slice.
- I-12 / B-17 (an orchard under «Bütün bağlar» whose kvartals are all archived): code and test only, no seed orchard
  is in that state.
