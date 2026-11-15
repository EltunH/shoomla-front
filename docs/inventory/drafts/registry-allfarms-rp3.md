# Inventory: registry parties in «Bütün bağlar» - the merged read-only list (S3 RP3)

Status: draft (built 2026-11-15 session 32; owner Q143 a)
Scope: group RP (registry parties), slice RP3, audit AR-03 (`docs/inventory/drafts/A4-group-b-open-2026-11-15.md:26`).
With «Bütün bağlar» picked, Müştərilər / Təchizatçılar / Torpaq sahibləri list every party of every orchard of the user,
one row per party and orchard («{name} · {orchard}»), read only (owner OQ-2 c, `docs/OWNER_QUESTIONS_2026-11-03.md:11`).
The backend gives the merged list with the orchard label (AN-5); the mock reads `db.parties` over the user's farms.
Not here: import / export (AR-16), the single-orchard list (gated), the detail relations rule (RP1, Q143).
Logic source: `wiki/prototype/Registry Parties Logic.md` §1-§3, §5, `wiki/prototype/Registry Logic.md` §3-§4; prototype
P:9627, P:9792-9803, P:2682-2687, P:17104, P:9398, P:10053.
Live (`scripts/parity/registry-parties-g/proto-run.mjs` 1280 / 390, `proto-allfarms-search.mjs`, owner data, Sahib,
«Bütün bağlar»; `out/proto-1280.txt`, `out/proto-390.txt`, `out/proto-allfarms-search-1280.txt`):

- header «Müştərilər», sub «Reyestr · 16 qeyd», «İmport», «İxrac», no «Yeni müştəri»; banner «**Bütün bağlar — yalnız
  baxış.** Bu siyahı hər bağın öz qeydlərindən birləşib. Əlavə etmək, redaktə və ya import üçün yuxarıdan bağ seçin.»;
  search «bu siyahıda axtar…» 950x33.
- columns «AD, NÖV, TELEFON, ÜNVAN, VÖEN, QEYD, BALANS» (no STATUS, no action); rows in array order, the same name once
  per farm: «Bakı Marketləri ASC · Test | Hüquqi | +994 12 555 10 20 | — | — | — | — hərəkət yoxdur», «Bakı Marketləri
  ASC · Quba Bağı | … | −52 399 ₼»; the balance is the row's own farm. Suppliers 16 rows («Test · Quba Bağı», «Test ·
  Şamaxı Bağı», …), landowners 4.
- search «test» → «Bakı Marketləri ASC · Test» (orchard label) and «Fermer dostu · Quba Bağı» (note text); the sub stays
  «Reyestr · 16 qeyd».
- detail of «Bakı Marketləri ASC · Test»: title the plain name, «Bağ Test — bu bağın tərəfi (digər bağda eyni ad AYRI
  tərəfdir)», «Balans — canlı — hərəkət yoxdur», relations «Satışlar 2 qeyd · 11 ₼ / Açıq nisyə yoxdur / Alınan
  ödənişlər 1 qeyd · 52 400 ₼» (the same as the Quba row: by name over every farm, Q143), only ×, no «Sil» / «Redaktə
  et»; the Quba row's detail keeps the balance link «−52 399 ₼» (880x560).
- 390 cards: «Bakı Marketləri ASC · Test / Hüquqi · +994 12 555 10 20 / — hərəkət yoxdur / Aktiv» 340x88, no
  «Redaktə»; landowner cards «dsfersefewdfw · Quba Bağı / Aktiv» 340x71 (no balance). No horizontal scroll.

App today (code read): `src/features/registry/components/PartiesView.tsx:76-77` shows the notice «Bütün bağlar seçilib.
Tərəflər bağa məxsusdur — siyahını görmək, …» and no list; `usePartiesQuery` needs a `farmId`; the mock `GET /parties`
answers 422 without one (`src/mocks/handlers/parties.ts:86-87`). The mock seed has no name on two farms.
Gate: docs/inventory/gates/registry-parties-rp.md
API: AN-5 (organisation-wide list: shape into `docs/API_NEEDS.md` with this slice).

## Elements

The element cell holds the element and what the app will show. Draft: a `built` row names the file the slice changes
(its current line); the ref is re-read after the build.

| id   | element                                                                                                                                                                                                                                                   | prototype                               | status      | ref                                                                                                                                                                                                                    |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1  | List read without an orchard: `GET /v1/parties?type=&q=&page=` with no `farmId` = every party of the user's orchards, each row with `farmName` (AN-5); paging and «load more» as the orchard list                                                         | P:9627 `_pfOK` (no active farm), P:9803 | built       | src/features/registry/api/partiesApi.ts:35 (no `farmId` = every orchard of the user, AN-5 filed); mock src/mocks/handlers/parties.ts:192                                                                               |
| I-2  | Banner (replaces the app's «Bütün bağlar seçilib …» notice): `eye` icon, «**Bütün bağlar — yalnız baxış.** Bu siyahı hər bağın öz qeydlərindən birləşib. Əlavə etmək, redaktə və ya import üçün yuxarıdan bağ seçin.» #f8fafc / #eef2f6 box, 12px #64748b | P:2682-2687                             | built       | src/features/registry/components/PartiesView.tsx:87 (Callout `eye` #94a3b8, border #eef2f6, 12px / 18px line, bold lead in the text colour; gate G-13)                                                                 |
| I-3  | Search box «bu siyahıda axtar…» stays; the query also matches the orchard name («test» finds «… · Test»)                                                                                                                                                  | P:2829-2832, P:17104                    | built       | src/mocks/handlers/parties.ts:69 (the orchard name is a search column in «Bütün bağlar»)                                                                                                                               |
| I-4  | Sub «Reyestr · {n} qeyd» = the merged total (16 for the owner data); a search does not change it in the prototype, the app's sub follows the list total as in the orchard view (gated there)                                                              | P:16756                                 | built       | src/features/registry/components/PartiesView.tsx:54 (sub = list total, as the orchard view)                                                                                                                            |
| I-5  | Columns: the base columns only (no «STATUS», no action column); sort as in the orchard view                                                                                                                                                               | P:9756 (not actionable)                 | built       | src/features/registry/components/PartyTable.tsx:65 (`canWrite` false: no STATUS / action)                                                                                                                              |
| I-6  | Name cell «{name} · {orchard}», the 45-character cut on the joined text; other cells as the orchard view                                                                                                                                                  | P:9799, P:9792                          | built       | src/features/registry/components/PartyTable.tsx:84 (`nameOf` = «{name} · {orchard}», src/features/registry/components/PartiesView.tsx:41; cut at 45 on the joined text)                                                |
| I-7  | Row order: the creation order of the parties across every orchard (the prototype's array order); the same name on two orchards = two rows                                                                                                                 | P:9789-9806                             | built       | src/mocks/handlers/parties.ts:212 (creation order, also across orchards; gate G-14)                                                                                                                                    |
| I-8  | Balance cell = the row's own orchard (`balance` per party row); link to Maliyyə as in the orchard view                                                                                                                                                    | P:9783-9788 (`farmOnly`)                | built       | src/features/registry/components/PartyBalance.tsx:1 (each row its own party balance; mock `served` src/mocks/handlers/parties.ts:160)                                                                                  |
| I-9  | Inactive party: no dimming in «Bütün bağlar» (the prototype dims only actionable rows); the phone card's status text stays                                                                                                                                | P:10053                                 | built       | src/features/registry/components/PartyTable.tsx:76 (dimmed only when actionable, also a read-only role in one orchard now, P:10053); cards the same, src/features/registry/components/PartyCardList.tsx:44 (gate G-12) |
| I-10 | Row / card click opens the detail: title the plain name; «Bağ {orchard of the row} — bu bağın tərəfi (digər bağda eyni ad AYRI tərəfdir)»; the balance of that orchard; no «Sil» / «Redaktə et»                                                           | P:9800, P:9837, P:9841, P:9921-9923     | built       | src/features/registry/components/PartiesView.tsx:127 (the row party's orchard name; no buttons: `canWrite` false)                                                                                                      |
| I-11 | Detail relations in «Bütün bağlar»: the party's own orchard (Q143 default) - the prototype shows every orchard's records with that name                                                                                                                   | P:9843-9851 (`farmMatch` over all)      | built       | src/mocks/handlers/parties.ts:114 (`recordsOf`, owner Q143 a: own orchard; the prototype counts by name)                                                                                                               |
| I-12 | Header: no «Yeni müştəri» / «Yeni təchizatçı» / «Yeni torpaq sahibi» (live)                                                                                                                                                                               | P:16758                                 | built       | src/features/registry/components/PartiesView.tsx:73 (create only with `canWrite`)                                                                                                                                      |
| I-13 | Header «İmport» (the prototype keeps it in «Bütün bağlar»; the app hides it without write rights) and «İxrac»: both wait for the import / export slices                                                                                                   | P:2675-2681                             | coming-soon | AN-9 («İmport» for a writing role and «İxrac», both disabled in `ComingSoon`, also in «Bütün bağlar», src/features/registry/components/PartiesView.tsx:59; gate G-15)                                                  |
| I-14 | Phone (390): cards «{name} · {orchard}», sub-line, balance (not for landowners), status text, no switch, no «Redaktə»                                                                                                                                     | P:10066-10068                           | built       | src/features/registry/components/PartyCardList.tsx:50 (`nameOf`; no switch / «Redaktə» without `canWrite`)                                                                                                             |
| I-15 | Read-only role in «Bütün bağlar» (baxis@ Viewer, muhasib@): the same list; the read-only banner as in the orchard view                                                                                                                                    | P:2682 (both banners stack)             | built       | src/features/registry/components/PartiesView.tsx:83 (both banners: read-only, then «Bütün bağlar»)                                                                                                                     |
| I-16 | An orchard switch from «Bütün bağlar» to one orchard and back: the right list each time (query key carries the scope)                                                                                                                                     | P:9627                                  | built       | src/features/registry/api/usePartyMutations.ts:11 (a write invalidates the orchard's lists and the «Bütün bağlar» lists; key src/features/registry/api/usePartiesQuery.ts:10; gate G-11)                               |
| I-17 | Empty «Bütün bağlar» (bos@: «Bütün bağlar» over the empty «Test Bağı»): the empty state «… yoxdur» as the orchard view                                                                                                                                    | P:9789 (no rows)                        | built       | src/features/registry/components/PartyList.tsx:85                                                                                                                                                                      |
| I-18 | Seed reach: one name on two orchards (a «Bakı Marketləri ASC» on Şamaxı with no movements), so the merged list shows «· Quba Bağı» and «· Şamaxı Bağı» rows with different balances                                                                       | P:9799                                  | built       | src/mocks/fixtures.ts:282 (`pty-c-07` «Bakı Marketləri ASC» on Şamaxı Bağı, no movement)                                                                                                                               |
| I-19 | Texts in `az.json` and `en.json` (banner, «{name} · {farm}»); `npm run i18n:check`                                                                                                                                                                        | P:2686                                  | built       | src/shared/i18n/locales/az.json:268                                                                                                                                                                                    |
| I-20 | Mock scope: only the user's own orchards (teskilat@'s orchards have no party in the seed: the empty state, no Quba / Şamaxı party)                                                                                                                        | P:9803 `farmMatch`                      | built       | src/mocks/handlers/parties.ts:192 (`heldFarmsOf`; gate G-18)                                                                                                                                                           |
| I-21 | Search over the shown row text: the prototype also finds the kind («hüquqi», 12 rows) and the balance text («hərəkət», 5 rows); the app's search columns are the backend's (name, phone, VÖEN, note, category, address, orchard)                          | P:17104                                 | api-need    | AN-8 (search columns; gate G-16)                                                                                                                                                                                       |

## Behaviour table (tests red first)

| input / state                     | expected                                                                                | source         |
| --------------------------------- | --------------------------------------------------------------------------------------- | -------------- |
| sahib@ «Bütün bağlar», Müştərilər | banner; rows «{name} · Quba Bağı» … «{name} · Şamaxı Bağı»; no STATUS column; no create | P:2682, P:9799 |
| same name on two orchards         | two rows, each with its own balance                                                     | P:9799, P:9783 |
| search «şamaxı»                   | only Şamaxı rows                                                                        | P:17104        |
| row click                         | detail without buttons, «Bağ» of the row                                                | P:9800, P:9921 |
| inactive party                    | not dimmed in the table                                                                 | P:10053        |
| 390                               | cards with «· {orchard}», no switch / «Redaktə»                                         | P:10067        |
| switch to Quba                    | the orchard list with STATUS + actions                                                  | P:9627         |
| teskilat@                         | only its orchards' parties                                                              | P:9803         |
| bos@                              | empty state                                                                             | P:9789         |
| Viewer                            | list + read-only banner                                                                 | P:2682         |

## Own live run (2026-11-15, `scripts/parity/registry-parties-g/app-run.mjs 1280|390 sahib@shoomla.az A`)

`out/app-rp3-1280.txt`, `out/app-rp3-390.txt`. Müştərilər «Reyestr · 7 qeyd», «İxrac» (coming soon), banner verbatim,
columns «AD, NÖV, TELEFON, ÜNVAN, VÖEN, QEYD, BALANS»; rows «Bakı Marketləri ASC · Quba Bağı | … | 12 100 ₼» … «Bakı
Marketləri ASC · Şamaxı Bağı | … | — hərəkət yoxdur»; Təchizatçılar 3, Torpaq sahibləri 3 rows. Detail of the first row:
«Bağ Quba Bağı — …», the balance link, the relations, only «Bağla» (880x586). 390: cards «Bakı Marketləri ASC · Quba Bağı
/ Hüquqi · +994 12 555 10 20 / 12 100 ₼», landowner card «… / Aktiv» without balance, no switch / «Redaktə». No horizontal
scroll at either width. The app's header has no «İmport» in «Bütün bağlar» (I-13, AR-16); the prototype shows it.

## Live check plan (own run, 1280 / 390)

App script `scripts/parity/registry-parties-g/app-run.mjs` part «A»: sahib@, teskilat@, baxis@ in «Bütün bağlar», the
three lists, a search, one detail per list; 390 cards.
