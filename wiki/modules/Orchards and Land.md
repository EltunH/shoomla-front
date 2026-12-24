---
type: module
updated: 2026-12-24
tags: [module, land, tenure, parcels]
---
# Orchards and Land (Bağlar & Torpaq)

> **Backend sync (Phase BS, 2026-12-24).** Source: repo `docs/backend/sync-2026-12/b1.md`. Wins over older lines of this page where they differ.
> - Preview, groups, timeline (needs `group`), links, rows and row list are live; a failed preview stops the wizard after step 1.
> - A writer without the money right sends no `leaseFee` and no `leasePay` (even null is a 403); the stored fee stays.
> - The tenure split percent is made on screen from `ownedAreaM2` / `leasedAreaM2` (recorded exception, repo
>   `docs/questions/bs.md`); no split when the area is 0.
> - Trellis lines are sent only for kept row groups and stay with their own group. Rows typed by hand in the material step count
>   over the whole kvartal and do not move when a group is removed (known limit). At most 10 000 rows.
> - Parcel and tenure have separate `updatedAt` tokens; the first tenure edit sends `null`.
> - Still «—»: «Bütün bağlar» KPIs (`GET /v1/farms/rollup` missing, no longer called), `densityPerHa`, `isBelowCapacity`,
>   `rowLengthCm`. System task names in the timeline come in English. The backend takes a used orchard name (BI-11).

> **S3 group B19 + B20 (2026-11-15): kvartal export B20c and term texts B17r.** Owner answers (repo
> `docs/questions/fieldwork-b19-b20.md`): Q128 (texts that carry the term are phrased with no case ending and use the
> orchard's term), Q131 b (export readers by module), Q132 b (the orchard's own term, free text as typed), Q133 a, Q135
> default b.
> - B20c `53bf673` (audit LND-01, AN-156): header «İxrac» between «Filtr» and «Kvartal əlavə et» on the list, the
>   kvartal detail and the row detail (`LandHeader.tsx`; 83 × 34 at 1280, 83 × 38 at 390, does not grow like «Filtr»)
>   opens the shared `ExportDrawer` on `kvartal`, scope = the header orchard (also from a detail) or «Bütün bağlar».
>   Option and hint «{term} siyahısı (sahə, ağac, sort, torpaq sahibi, icarə)», file `agri-{term}-siyahisi-{date}.csv`
>   (prototype `agri-kvartallar-…`), 14 columns «Bağ;{term};Məhsul;Sahə (ha);Cərgə;Ağac (əkilmiş);Tutum (ağac);Sortlar;
>   Suvarma;İstifadə;Torpaq sahibi;Müqavilə sahəsi (ha);İcarə haqqı (₼/ha);Status», one row per kvartal, archived ones
>   «arxiv» after the active ones of their orchard (list order: the app's rule, the prototype uses storage order, gate
>   G-15); irrigation and tenure as the parcel detail reads them (Q133 a; the prototype leaves Quba «3-cü kvartal»
>   blank); Aqronom gets 13 columns (no «İcarə haqqı»), landowner and contract area kept; the Operator does not get the
>   type (Q131 b, 403). «Bütün bağlar» uses the base term in option, hint, header and name, each row's «{n}-ci …» in its
>   orchard's own term (Q137 open, default a).
> - Mock scope `279ecc1`: every export file reads the orchards the user holds (`orchardsOf` in
>   `src/mocks/handlers/exports.ts`), not the finance `farmsOf` list (Quba, Şamaxı only).
> - B17r `26753d3` (Q128): «Bu {term} silinsin?», «Bu {term} üçün bağlı qeyd yoxdur, ona görə tam silinir.», «Bu {term}
>   arxivə göndərilsin?», «… {Term} silinmir, arxivə keçir …», archive head «Arxivdə: {n} {term}» (Q135 b), restore text
>   «{Term} yenidən aktiv siyahıya qayıdacaq …»; inside a sentence the term is lower-cased (`toLocaleLowerCase('az')`,
>   as the other land texts), at a sentence start as typed; «Bütün bağlar» heads the archive with the base term. az and
>   en; old texts in `src/test` updated, no e2e hit.
> - Tests: `landKvartalExport` (10), `landTermTexts` (10), `exportsScope` (3), changed `materialsExport`,
>   `financeZiyanExport`; all seen red first. Inventories `docs/inventory/land-export-kvartal-b20c.md`,
>   `land-term-texts-b17r.md`; group gate `docs/inventory/gates/fieldwork-b19-b20.md` + `.closeout.md`
>   (see [[Field Work]]).
> - Open: Q134 sweep of the other literal «kvartal» / «seksiya» texts (form, empty state, toasts, subtitle, row card
>   «seksiya», gate land-b16-b17 G-10), default a, its own slice; nit G-16 (0 rows: app «0», prototype blank).

> **Group FW-19 owner answers (2026-11-14): ledger scroll and KPI label.** Q104 b (`0ace1f6`): the ledger box
> (`ParcelList.tsx`, `overflow-x-auto` around `ParcelTable`, grid minimum 846 = 744 track + 70 gap + 32 padding) scrolls
> sideways inside its panel from 820 to 1143 px instead of clipping like the prototype (P:778 `overflow:hidden`); the
> page itself never scrolls sideways; the empty orchard and «Bütün bağlar» use the same box. Measured: the old clip hid
> 16 px at 1128-1143 (F-B12-2 assumed 830). Q119 a = Q105 c (`58ecd13`): the KPI card label is «Ağac (tutum)» / «Trees
> (capacity)» (the ledger column header has the same words); the KPI row height now equals the prototype at 840 / 850 /
> 1000 / 1024 / 1280. Inventories `docs/inventory/land-ledger-scroll.md`, `land-kpi-label.md`; tests
> `src/test/landLedgerGeo.test.tsx`, `landKpiNarrow.test.tsx`; live scripts `scripts/parity/s3-fw19/ledger-scroll-app.mjs`,
> `scripts/parity/s3-b12/kpi-row-1024.mjs`. Group gate `docs/inventory/gates/fw19-owner-answers.md`: round 1 fail (19 min 8 s), fix `2b192ee`, round 2 pass (5 min
> 23 s).
>
> **S3 B13a (2026-11-13): the list under «Bütün bağlar» (LND-07), view only (owner OQ-2 c).** Build `cfbcbd0`,
> gate round 1 fail fixed `7f4121b`, round 2 pass, closeout `a6a451f`; inventory `docs/inventory/land-all-orchards.md`.
> `LandView` no longer stops at a notice: with no orchard chosen it passes every orchard of the user to the same
> blocks. `ParcelList` reads each orchard's own lists, group totals, rollup and fruit names (`useQueries`, the
> Əkmələr pattern), so every cache stays under its orchard key; nothing is summed in the app. The KPI row reads the
> new organisation rollup `GET /v1/farms/rollup` (AN-177, mocked; `landKeys.orgRollup`, invalidated by every parcel
> write). The ledger has one section per orchard that has an active kvartal (`OrchardSection`): desktop header with
> a 7px `hairline` line from the second orchard, phone header 22px lower; the first fruit group of every orchard
> keeps the 1px line. One paging budget of 25 runs over the groups of every orchard in order; the override key
> «{orchard}|{fruit}» is shared with the one-orchard view. Each section speaks its own orchard's word («4 parsel»,
> «1-ci parsel», «Göstər — 40 parsel»); the column header and the KPI label use the base word (owner Q110 open,
> default a applied). A role that may write sees the note `land.allFarmsViewOnly` under the header (not in the
> prototype; owner Q109 open, default a applied); no «Kvartal əlavə et», no «Geri qaytar». No kvartal in any orchard:
> KPI zeros and the header row, no empty-orchard card. Archive and lakes list every orchard; an archive row names
> its orchard there. Under «Bütün bağlar» a failed list, orchard rollup or fruit-name read turns the ledger into
> ErrorState with retry, and the ledger waits as a skeleton until those reads settle. A kvartal URL under «Bütün bağlar» opens the view-only detail (B13b, next paragraph). Demo logins `teskilat@` (every
> orchard: Sezon Bağı + Böyük Bağ) and `bos@` (every orchard: only the empty Test Bağı). Tests
> `src/test/landAllOrchards.test.tsx` (21).

> **S3 B13b (2026-11-13): the kvartal detail under «Bütün bağlar», view only (owner OQ-2 c).** Build `31df365`, gate
> round 1 fail fixed `a89777d`, round 2 fail (G-8, caused by the G-1 fix) closed in the closeout `79033ea`; inventory
> `docs/inventory/land-all-detail.md`. Prototype (live, P:10598-10600): the detail under «Bütün bağlar» equals the
> one-orchard detail; only the lakes card lists the lakes of every orchard in scope, and the breadcrumb orchard goes
> to the list without changing the scope. App: `ParcelDetailView` passes `farmId = null` and the scope list to its
> loader; `useParcelQuery(null, id)` reads `GET /v1/parcels/{id}` without `farmId` (AN-22, mocked: the parcel of any
> orchard of the user, else 404) under the key `land / *org / parcel / id`. Everything after it is read by the
> parcel's own `farmId`, so every word and name is that orchard's (`useParcelLabel(parcel.farmId)`,
> `useTerm(parcel.farmId)` in `ParcelAttributes` and `ParcelRowGroups`, «Sortlar» through the page slot with
> `parcel.farmId`; owner Q110 default a). No «Əkmə qeyd et», «Redaktə», «Sil», no create button; a writer sees the
> list's note `land.allFarmsViewOnly` (Q109 default a, one answer for both pages). An id no orchard of the user
> holds shows the list of every orchard with the URL kept; an archived id goes to `/orchards`. The key
> `land.allFarmsDetailNotice` is gone. Also fixed for both scopes: the read-only banner of a view role now shows on
> the detail (P:285-287, it never did). Rules learned: (1) the detail waits as a skeleton for the first answer of
> the orchard's words and fruit names OF THIS VISIT (`isPending && !isFetchedAfterMount`): plain `isPending` loops
> for ever on a failing read (a failed read without data turns pending again on each retry and the skeleton
> unmounts the blocks whose mount retries it, gate G-1), and `errorUpdateCount` lives as long as the cache, so one
> old failure switched the wait off for the whole session (gate G-8); (2) a parcel write removes the cached
> «Bütün bağlar» parcel answers (`landKeys.orgParcels()`), because an invalidated answer is still drawn while it
> refreshes (an archived kvartal's detail, old values; gate G-2), and refreshes the rest under `landKeys.org()`.
> Tests `src/test/landAllDetail.test.tsx` (19). Kept nits: the shared `Callout` is 41 px against the prototype's 35
> (G-3), a double click on a breadcrumb item pushes the list twice (G-6), the «›» weight (G-7), the KPI row of the
> «Bütün bağlar» list keeps the cached totals while the organisation rollup refreshes (G-9). B14a followed (next paragraph).

> **S3 B14a (2026-11-13): the sort finder «Filtr» on the list of one orchard (LND-13).** Build `fb13628`, gate round
> 1 pass, nits closed `b2ab628`; inventory `docs/inventory/land-sort-finder.md`. Prototype (P:504-523, P:10831-10843,
> live): «Filtr» opens an inline panel under the terminology row and the empty-orchard card, above the KPI row; chips
> are the live sorts of the orchard in first-seen order, one sort at a time, the same chip again unpicks; a picked
> sort turns the header button green «Filtr: {sort}» and lists «{fruit} bağı · {label} | cərgə {runs} · {n} cərgə»
> per kvartal; Escape and a click outside do nothing, «Filtr» closes and keeps the sort, «Təmizlə ×» clears and
> closes; the pick survives an orchard switch («Bu sort seçilmiş bağda tapılmadı.»); ledger rows never change.
> App: `LandHeader` (`hasFinder`), `SortFinder.tsx`, the session store `useSortFinderStore` (pick by sort NAME;
> cleared by a sign-out or a reload, Q100 a by analogy). Read `GET /v1/parcels/variety-finder?farmId&variety`
> (AN-19, inferred, mocked): the panel asks it without `variety` for the chips and with the name for the hits, each
> under its own key below `landKeys.parcels(farmId)`, so a pick never redraws the chips, an answer of another pick
> or orchard is never drawn, and a parcel or planting write refreshes both. The backend decides the rows: a row
> counts while the sort has live trees on it (owner Q112 open, default a; the prototype counts every row ever
> planted), an orchard with no active kvartal answers nothing (P:10596). The app only formats the runs (`rowRuns`:
> «10, 20, 30, 40», «62–75»). Loading and a failed read stay inside the panel (skeleton, ErrorState with retry; the
> chips stay when only the hits fail). The panel sits in the `kpis` slot of `ParcelList`, keyed in every render
> branch: without the key it remounted when the list arrived (an open panel lost its nodes and focus on an empty
> orchard). Tests `src/test/landSortFinder.test.tsx` (22). Left for B14b on purpose: a hit is text, not a link;
> the kvartal detail and «Bütün bağlar» keep «Filtr» as «Tezliklə». Known difference: at 390 «Filtr» is 127 wide
> against 96, because the header has no «İxrac» yet (B18). Next: B14b, then B14c (the ring on the detail rows, with
> B16).

> **S3 B14b (2026-11-13): sort finder hit links, the panel on the kvartal detail, «Bütün bağlar».** Build `3eb7136`,
> gate round 1 fail (one risk in the documents, no app bug) fixed `abfb11c`, round 2 pass, its two nits closed
> `9af8c94`; inventory `docs/inventory/land-sort-finder-links.md`. A hit is a link (`SortFinder.tsx` `Hit`): an active
> kvartal to `/orchards/:id`, an archived one to the list (prototype `selKvL` refuses archived, P:10600: on the list
> nothing changes, on a detail the list opens). The panel is mounted by the detail too, first block above the
> breadcrumb and under the read-only banner (`ParcelDetailView.tsx`, P:504 before P:524); chip, «Filtr» and «Təmizlə ×»
> act there as on the list and the detail stays. «Filtr» is one live button on every land page (the «Tezliklə» branch
> of `LandHeader` is gone). Under «Bütün bağlar» the finder asks `GET /v1/parcels/variety-finder` without `farmId`
> (AN-22, mocked: the requester's orchards in order, an orchard with no active kvartal out, one chip per sort name), key
> under `landKeys.org()`; each hit reads «{orchard} · {fruit} bağı · {label}» (owner Q111 open, default a) in its own
> orchard's word (Q110 a) and waits for that orchard's words (per visit) and for the fruit names. A hit of another
> orchard opens its detail, view only, scope unchanged. Roles: Viewer link; Aqronom text for now (see below); Operator
> no module. Keyboard beyond the prototype: hits are links (Tab, Enter), and the hit that opened a page takes the
> focus back on it, once per navigation and never on a step back in the history (link `state`, `location.key`; a
> guard on «the focus is on the body» alone is not a one-shot, Safari keeps the focus on the body after a button
> click). A planting write now also invalidates `landKeys.org()`. Known differences: the menu link opens the list, the
> prototype reopens the last open detail (owner Q114 open, default a); after the first open of a kvartal the scroll
> falls to 0 while the detail loads (listed nit). Tests `src/test/landSortFinderLinks.test.tsx` (26).
> **Aqronom (found by the gate):** the owner answer LND-27 (`docs/OWNER_QUESTIONS_2026-11-03.md:438`) gives Aqronom the
> whole land module to read, list and detail, view only; the backend 403 is an API need (AN-178). The app still keeps
> the role list-only (`permissions.ts`) and three earlier inventories cited the open Q98 for it. Slice B14d «LND-27»
> (repo `task_plan.md`) builds it; Q98 is answered by LND-27. Left: B14c the ring on the detail rows card, with B16
> (Q113).

> **F-B12-4 (2026-11-13): KPI row at narrow desktop widths.** Build `0a69932` (no land code), gate round 1 fail fixed
> `c1688b1`, round 2 pass. The tree KPI value prints through `treesBreakable` (`src/features/land/format.ts`): the
> thousands are split by a plain, breaking space like the prototype `thou` (P:8847), so a value that does not fit a
> narrow card wraps to 2 lines inside it instead of running out (5 digits: 820 to about 855 px; 6 digits: up to 905
> and beyond). Every other number on the screen keeps the no-break space of `formatNumber` (gate land-row-groups
> G-6). Compared on equal texts (the prototype values put into the app cards), the row height differs only by the
> Q13 label «Ümumi ağac (tutum)»: 4 px at about 820-855 px (126 / 122) and 8 px at about 961-1027 px (102 / 94);
> owner Q105 answered c on 2026-11-14 (Q119 a: label «Ağac (tutum)», see the top note). At 820-859 the row starts 16 px lower in the prototype
> because of its header button «İxrac» (LND-01, S3 B18). Inventory `docs/inventory/land-kpi-narrow.md`, test
> `src/test/landKpiNarrow.test.tsx`, live scripts `scripts/parity/s3-b12/kpi-row-1024.mjs`,
> `gate-narrow-kpi-text.mjs` (swap texts), `gate-narrow-kpi-overflow.mjs`, `narrow-stack.mjs`. Corrections of
> F-B12-2: gate G-8 withdrawn (it measured a prototype sidebar collapsed by the parity helper; the panel is
> 524 × 1789 on both at 820); at 900 the orchard row is 58 in the prototype and 42 in the app only because the two
> data sets have texts of different length. Next: S3 B13 «Bütün bağlar» ledger (LND-07).

> **F-B12-3 (2026-11-12): parcel detail URL and an orchard switch.** Build `4bf6ba1`, gate round 1 fail fixed `952e80e`,
> round 2 risk G-5 closed in the closeout `794f0c0`. A detail URL the active orchard does not hold (the farm-scoped
> read answers 404 `NOT_FOUND`: another orchard's parcel, deleted, typed) renders that orchard's whole `LandView`
> with the URL kept, so switching back reopens the detail (prototype `selKvL` P:10599-10600); other errors keep the
> ErrorState with «Yenidən cəhd et» (`shouldRetry` does not retry a 404). An archived parcel URL goes to /orchards
> (`Navigate` replace; prototype `kvArch`, archive clears `landSel` P:13244); the iteration-1 read-only archived
> detail and its «Arxivdə» badge are gone. The detail loader owns the module header and the create wizard.
> `ArchiveParcelDialog` toasts from the `mutateAsync` promise: the refetched ARCHIVED parcel unmounts the dialog
> before success and TanStack drops per-call callbacks of an unmounted observer (gate G-1); it does not navigate,
> so a Back while the request runs keeps the page the user went to (G-5). «Bütün bağlar» keeps the notice (OQ-2 c,
> AN-22 single parcel read); an open row card across the switch is AN-19. Inventory
> `docs/inventory/land-detail-switch.md`, tests `src/test/landDetailSwitch.test.tsx` (8), live scripts
> `scripts/parity/s3-b12/detail-switch-*.mjs`, `gate-archive-toasts.mjs`, `gate2-switch-back.mjs`.

> **F-B12-2 (2026-11-12): ledger and phone card geometry.** Build `7eaa848`, gate round 1 fail fixed `d64c646`,
> round 2 pass, closeout `2355ec8`. The desktop ledger (`ParcelTable`) is the prototype CSS grid
> `minmax(150px,1.5fr) minmax(150px,1.6fr) 104px 60px 66px 84px 110px 20px`, gap 10, padding 11px 16px (P:10865,
> P:779, P:10876) with ARIA table roles (`table`, `rowgroup`, `row`, `columnheader`, `rowheader`, `cell`), not a
> `<table>`: Chromium treats `calc(% - px)` cell widths as auto, so a table cannot hold the fr tracks, and
> `border-collapse` split the 1px / 9px group lines. Borders sit on the rows: header 36, orchard row 42, first group
> header 33, later group header 41 (9px white top), parcel row 53, paging row 61; tracks equal at 1024 / 1280 / 1440.
> The panel clipped the grid below ~1128 px like the prototype box (P:778 `overflow:hidden`); since Q104 b (2026-11-14) it scrolls sideways below 1144 px; the caret header is
> `relative` so its sr-only «Aç» cannot widen the page (gate G-1) and is empty for list-only roles; the caret track
> stays for every role; rows have no hover paint. `TenureBadge` has the ledger size (2px 9px, radius 6, 11px / 600,
> P:10853) and `fill` stretches it over the 104px track on desktop like the prototype grid item; the phone chips row
> is 18, the card 107. Row and card area print raw `toFixed(1)` with a dot via `areaHaRaw`
> (`src/features/land/format.ts`, P:10874); KPI and summaries keep `formatHectares` (comma). Right-aligned headers
> stay on one line (`TH_END`); en capacity header «Trees (cap.)». Inventory `docs/inventory/land-ledger-geo.md`,
> tests `src/test/landLedgerGeo.test.tsx`, live scripts `scripts/parity/s3-b12/ledger-geo.mjs`, `ledger-head.mjs`,
> `ledger-row.mjs`. Follow-ups: F-B12-4 (KPI cards 102 / 94 at 1024, Q13 label wraps), F-B12-5 (app shell at
> 820-959). Next F-B12-3 (draft `docs/inventory/drafts/land-detail-switch.md`).

> **F-B12-1 (2026-11-12): empty orchard card body (audit LND-29 copy).** Build `1a50e8d`, gate round 1 pass, closeout
> `7737cb7`. The card reads the prototype description «Başlamaq üçün ilk kvartalı yaradın: … → seksiya → materiallar …»
> at line height 1.55 (shared `EmptyState`) and the button «İlk kvartalı yarat» (radius 10, padding 11px 20px, 13.5px /
> 700, margin-top 4), both static under every term like the prototype (only the title follows the term). The button stays
> for roles that may create (owner Q102 open, maps onto OQ-25, default a). Desktop keeps the ledger header row under the
> KPI row on an empty orchard (`ParcelTable` renders no orchard row without groups); phone shows nothing. Inventory
> `docs/inventory/land-empty-card.md`, tests `src/test/landEmptyCard.test.tsx`, live scripts
> `scripts/parity/s3-b12/empty-proto.mjs [width]`, `empty-order-geo.mjs proto|app [width] [farm|login]`. Next F-B12-2
> (draft `docs/inventory/drafts/land-ledger-geo.md`, ledger rows, header columns, phone chips, row area dot decimal).

> **S3 B12b (2026-11-12): «Meyvə · Sort», variety band, per-group paging (LND-10, LND-08).** Build `894b5ce`, gate
> round 1 fixes `5f81d9b`, round 2 pass, closeout `fbf261c`. Each list item carries `liveVarieties` (sort names with live
> trees in planting record order, owner Q101 open, default a) and `varietyBand` (runs `{fromRow, toRow, color or null}`;
> AN-41, AN-19, AN-40); the desktop cell reads «{fruit} ·» grey + sorts (225 px at 1280, columns 1-2 sized to the
> prototype grid), the phone card «{fruit} · {sorts}», each with its band (7 / 8 px). The list reads every page
> (`useAllParcelsQuery`) and pages per fruit group with the prototype budget `_pgBudget(…, 10, 25)` (`pageGroups`,
> `GroupMoreButton`: «Göstər — n kvartal», «Daha 25 kvartal göstər (n qalıb)», word from the terminology); an opened
> group stays open for the session (owner Q100 open, default a); the list-wide «Daha çox göstər» is gone. Planting writes
> refresh the land list (gate G-1). Seed logins `sezon@` (Owner) and `sezonbaxis@` (Viewer) with «Sezon Bağı» (QA-SEZON
> groups) and «Böyük Bağ» (a group of 40). Inventory `docs/inventory/land-list-b12b.md`, tests
> `src/test/landListSorts.test.tsx`, live scripts `scripts/parity/s3-b12/sort-geo.mjs proto|app width [login] [farm ...]
> [--click=a,b]`, `sezon-smoke.mjs [width]`. Follow-ups F-B12-1 (empty card body, draft
> `docs/inventory/drafts/land-empty-card.md`), F-B12-2 (group boundary 1 px, phone chips row), F-B12-3 (detail URL after
> an orchard switch).

> **S3 B12a (2026-11-12): KPI «Bağ», tenure split, group totals (LND-12, LND-09).** Build `8cd16e9`, gate round 1
> fixes `5a488cb`, round 2 pass, closeout `5774464`. The KPI row reads `orchardCount`, `ownedPercent`, `leasedPercent` from the farm rollup (AN-158) and
> prints both percentages as given (bar #16a34a / token `info-bar` #38bdf8, P:770-774); each fruit group header carries
> «{n} kvartal · {ha} ha · {ağac} ağac» from `GET /v1/parcels/groups` (AN-22), read with the parcel list RBAC, so
> Aqronom sees the group totals but no KPI row or orchard summary (owner Q98 open, default a). The mock rollup answers
> the empty orchard f3 (was 404). On an orchard with no kvartal the empty card comes first, the KPI row under it
> (P:496 before P:759, gate G-1); the card body itself (text, button) is audit LND-29. Inventory
> `docs/inventory/land-list-b12a.md`, tests `src/test/landListTotals.test.tsx`, live scripts
> `scripts/parity/s3-b12/kpi-geo.mjs proto|app width [login] [farm]`, `empty-card-geo.mjs proto|app [width]`. Owner
> question Q99 («ağac» or «ağac (tutum)» in the summaries, default a). Next: B12b («Meyvə · Sort», band, per-group
> paging).

> **A3-rest land material note (2026-11-08, `f062946`).** Inventory `docs/inventory/land-material-note.md` (2 rounds, pass):
> the sticky-note box 12px under the block above, the row groups block 13px under it with a #f1f5f9 rule. Filed with
> LND-28: the row groups chips and caption.

> **A3-rest LND-04 (2026-11-08): lease term and expiry notice.** Inventory `docs/inventory/land-lease-term.md` (gate
> round 2 pass, `3730797`): «müqavilə: {start} → {end}» always printed, «—» for a missing date, long dates («1 Mart
> 2031»), the pay part «—» when none; the expiry notice is the prototype's orange box with one calendar-clock. Next land
> row (no audit row yet): the material note box (prototype sticky-note, P:578-583).

«Bağlar & Torpaq» (orchards and land): the land hierarchy every later module hangs on. Iteration 1 (phase 10, repo
f9d4d6d) = list, kvartal detail, wizard, archive / restore; iteration 2 (phase 11, ac03677) = tenure; phase 12 aligned
it with the rendered prototype. Status in [[Module Status]].

Names: Bağ = `farm` (orchard), Kvartal = `parcel` (block; tenant may rename it, e.g. «Parsel»), Seksiya = `section`
(cross-cut division of the rows; tenant may rename, e.g. «Blok»), Cərgə = row, Meyvə = `product` (fruit). Glossary in
[[Glossary]].

Sources: prototype extract `C:\Users\user\Desktop\Shoomla Front\docs\design\LAND_SPEC.md` (views V1-V3, forms F1-F4,
gaps L-1..L-56, prototype lines `P:n`), product page
`C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\modules\Orchards and Land.md`, backend
`...\uploads\agri\texniki-hesabat\03-modullar\3.03-land.md` and `3.04-tenure.md`.

## File map

| Area | Path (repo `C:\Users\user\Desktop\Shoomla Front\`) |
|---|---|
| Barrel | `src/features/land/index.ts` (`LandView`, `ParcelDetailView`, `ParcelPlantingSlots`, `useParcelsQuery`, `useProductsQuery`, `useParcelLabel`, `useProductName`, enum schemas, types) |
| Contract | `src/features/land/schemas.ts` (`parcelSchema`, `farmRollupSchema`, `parcelRowGroupSchema`, `parcelHistoryEntrySchema`, `productSchema`, `lakeSchema`, `parcelFormSchema`, `parcelTenureSchema`, `leaseScheduleSchema`, `TEXT_MAX` 200, `ARRAY_MAX` 100), `types.ts` |
| API + keys | `src/features/land/api/landApi.ts` (`landKeys`, `landApi`, `HISTORY_PAGE_SIZE` 15), `useLandQueries.ts`, `useParcelMutations.ts` |
| Mapping | `src/features/land/parcelFields.ts` (`toParcelFields`, `toTenureFields`, `toFormValues`), `parcelGroups.ts` (`groupByProduct`) |
| Wizard logic | `src/features/land/wizardErrors.ts` (`WIZARD_STEPS`, `STEP_FIELDS`, `wizardErrorOf`), `hooks/useSaveParcel.ts`, `hooks/useCreateParcelWizard.tsx` |
| Labels | `src/features/land/hooks/useParcelLabel.ts`, `useProductName.ts` |
| Roles | `src/features/land/permissions.ts` (`landPermissions`) |
| List | `components/LandView.tsx`, `LandHeader.tsx`, `TermToggle.tsx`, `LandKpis.tsx`, `ParcelList.tsx`, `ParcelTable.tsx`, `ParcelCardList.tsx`, `OrchardSummary.tsx`, `TenureBadge.tsx`, `ArchivedParcels.tsx`, `LakesCard.tsx` |
| Detail | `components/ParcelDetailView.tsx`, `ParcelAttributes.tsx`, `ParcelHistory.tsx`, `ParcelRowGroups.tsx`, `ArchiveParcelDialog.tsx` |
| Wizard | `components/ParcelWizard.tsx`, `components/wizard/WizardStepper.tsx`, `StepPlace.tsx`, `TenureFields.tsx`, `StepRows.tsx`, `StepSections.tsx`, `StepMaterial.tsx` |
| Pages | `src/pages/OrchardsPage.tsx`, `src/pages/ParcelPage.tsx` (wires plantings into the detail) |
| Mock | `src/mocks/handlers/land.ts`, `src/mocks/handlers/tenure.ts`, `src/mocks/land.ts` (geometry + rules), `src/mocks/tenure.ts` (tenure rules), seeds in `src/mocks/fixtures.ts`, `withFigures` in `src/mocks/db.ts` |
| Tests | `src/test/land.test.tsx`, `e2e/land.spec.ts` |

## Names on the record (BW2b, 2026-11-19)

Owner Q450 a, AN-280: a kvartal record carries `productName`. The app no longer asks for deleted products or sorts (`includeDeleted`, the backend
answers 422); `useProductName(farmId)(productId, stored?)` and `usePlantingsByParcel(farmId).varietyName(varietyId,
stored?)` read the record's name first, then the live list, then «—». Pickers stay on the live list. A rename leaves
the old name on records written before (R-25; owner question Q463 open, recommended: kvartals and seasons follow the
current name). Tests `src/test/plantingsLandNamesBw2b.test.tsx`.

Source: the paths above.

## Routes

- `/orchards` -> `OrchardsPage` -> `LandView` (V1 list).
- `/orchards/:parcelId` -> `ParcelPage` -> `ParcelDetailView` (V2 kvartal detail). `ROUTES.parcel(id)` builds it.
  The page passes plantings slots (`ParcelPlantingSlots`): `onAddPlanting` (opens the plantings drawer; only for roles
  that see plantings and may write them) and `varieties` (renders `ParcelVarieties`, empty text «— hələ əkmə
  yoxdur»), so `land` never imports `plantings` ([[Plantings and Seasons]]).
- No V3 row-detail route (needs AN-19). Wizard and dialogs stay on the current route.
- Guard `RequireModule orchards` ([[Auth and Shell]]).

Source: `src/app/router.tsx`, `src/pages/OrchardsPage.tsx`, `src/pages/ParcelPage.tsx`, `docs/design/LAND_SPEC.md` 1.2-1.3.

## Roles

| Role | Module | List | Detail, rows, history, tenure | KPI / rollup | Create, edit, archive, restore |
|---|---|---|---|---|---|
| OWNER (Sahib) | full | yes | yes | yes | yes |
| MANAGER (Menecer) | full | yes | yes | yes | yes |
| ACCOUNTANT (Mühasib) | view | yes | yes | yes | no |
| VIEWER (Baxış) | view | yes | yes | yes | no |
| AGRONOMIST (Aqronom) | view | yes, no links | no (detail route redirects to the list) | no | no |
| OPERATOR | none | not reachable in the UI | - | - | - |

- `landPermissions(role)`: writers OWNER, MANAGER; list-only AGRONOMIST, OPERATOR (`canOpenDetail` and `canSeeRollup`
  false). The Operator is list-only in backend RBAC, but the module matrix gives it `none`, so the nav item and the
  route are hidden; the Operator reads parcels only through the field-work forms (AN-59).
- List-only roles also do not get the archived section or the lakes card (both need reads that answer 403).
- View-only banner «Bu modulda rolunuz yalnız baxışdır — ...» for `view` roles and every non-writer.
- Restore by Sahib and Menecer (backend RBAC, owner Q15), not Sahib only as in the prototype (L-25).
- Writes also need a single orchard selected.

Source: `src/features/land/permissions.ts`, `src/features/auth/permissions.ts`, `src/features/land/components/LandView.tsx`,
`ParcelDetailView.tsx`, `docs/design/LAND_SPEC.md` 1.4, `MORNING_QUESTIONS.md` Q15.

## V1 - list `/orchards`

Order on the page:
1. `LandHeader` ([[UI Patterns]] page header): title «Bağlar & Torpaq», subtitle «Bağlar, kvartallar və onların
   sahəsi»; «Filtr» (sort finder) disabled in [[ComingSoon]] (L-35); primary «{Kvartal} əlavə et» for writers with a
   single orchard (opens the wizard; after create the app navigates to the new parcel).
2. Read-only banner (see Roles).
3. «Bütün bağlar» selected (S3 B13a): for a role that may write the info Callout «Bütün bağlar seçilib — bütün
   bağların cəmi, yalnız baxış. Kvartal əlavə etmək və dəyişmək üçün yuxarıdan bir bağ seçin.» (Q109), then the same
   blocks as below over every orchard (KPI from AN-177, one ledger section per orchard).
4. `TermToggle`: caption «TERMINOLOGIYA» and two disabled buttons with the current level-2 / level-3 names (L-36,
   writes need the settings PATCH).
5. `LandKpis` (rollup roles; [[KpiCard]]; 2 columns on phones, 5 on desktop): «Bağ» «—» in ComingSoon (L-31);
   «{Kvartal}» = `parcelCount`; «Ümumi sahə» «{x} ha»; «Ağac (tutum)» (Q119 a; was «Ümumi ağac (tutum)») = `treeCount` with hint «Tutum — cərgə
   uzunluğu və ağac arasına görə. Əkilmiş ağac sayı Əkmələr modulu ilə gələcək.»; «Mülkiyyət / İcarə» placeholder bar
   in ComingSoon (L-31). Skeleton 62px while loading, ErrorState on failure.
6. `ParcelList` (ACTIVE parcels): `ListSkeleton` / `ErrorState` / onboarding `EmptyState` «Bu bağda hələ kvartal
   yoxdur» + «Başlamaq üçün ilkini yaradın: yer və meyvə → cərgələr → bölgü. Sonra əkmələri qeyd edib sahə işlərinə
   keçə bilərsiniz.» (+ create button for writers); then desktop table or phone cards ([[Table and CardList]]);
   «Daha çox göstər» past 100 rows.
7. `ArchivedParcels` (detail roles), only when the archive has rows: collapsed `<details>` «▸ Arxivdə: {N} {term}»
   (S3 B17r, Q128 / Q135 b; was «Arxiv kvartallar ({N})») with note «hesabatda qalır · siyahıda yox»; each row «{Meyvə} bağı · {label}»,
   «{orchard} · arxivə: {DD.MM.YYYY HH:MM} · {who}», «Səbəb: {reason or —}» (AN-17, P:864-866); writers in one orchard
   «Geri qaytar» after a ConfirmDialog (`PATCH status ACTIVE`, toast «{Meyvə} bağı · {label} arxivdən qaytarıldı.»);
   roles that never restore read «geri qaytarma — yalnız Sahib və Menecer» (Q15, LND-03). S3 B17.
8. `LakesCard` (detail roles): «Göllər & Suvarma — hansı göl hansı ərazini suvarır», link «Göllər bölməsi →» to
   `/irrigation` (placeholder module), lake name chips or «Hələ göl yoxdur — «Göllər bölməsi →» ilə əlavə edin.»
   (L-52).

Desktop ledger (`ParcelTable`, measured on P:736-776): header columns «{Kvartal}», «Meyvə», «Mülkiyyət», «Cərgə»,
«Sahə (ha)», «Ağac (tutum)» (title = capacity hint), «Suvarma», chevron column (detail roles). Then an orchard row
(farm name, fruit names joined « · », `OrchardSummary` «{count} {kvartal} · {area} ha · {trees} ağac» from the
rollup), then per fruit a grey group header «{Meyvə} bağı» (later groups under a 9px white gap) and its parcels:
label «{N}-ci kvartal» (link to the detail only for detail roles), fruit, `TenureBadge` (OWNED green «Mülkiyyət»;
LEASE «İcarə», SHARE_LEASE «İcarə (pai)», SUBLEASE «Subicarə» blue; missing «—»), `rowCount`, ha, `treeCount` (bold
green), irrigation «Damla» / «Su çəni (traktor)» / «Kanal» / «—».

Phone list (`ParcelCardList`, < 820px): no outer panel; orchard header with the summary, grey fruit heading, one card
per parcel (icon, label, fruit, chevron; line: tenure badge, «{N} cərgə», «{x} ha», «tutum {N} ağac»); whole card is
a link for detail roles.

Grouping is display only: `groupByProduct` keeps the backend order (product, position) and computes no totals.

Source: `src/features/land/components/LandView.tsx`, `LandHeader.tsx`, `TermToggle.tsx`, `LandKpis.tsx`,
`ParcelList.tsx`, `ParcelTable.tsx`, `ParcelCardList.tsx`, `OrchardSummary.tsx`, `TenureBadge.tsx`,
`ArchivedParcels.tsx`, `LakesCard.tsx`, `src/shared/i18n/locales/az.json` (`land.*`), `docs/design/LAND_SPEC.md` 2.1.

## V2 - kvartal detail `/orchards/:parcelId`

- Under the same `LandHeader`. All-orchards -> the same notice. Loading `ListSkeleton rows=6`; error `ErrorState`
  (404 -> «Qeyd tapılmadı.»).
- Breadcrumb «{Bağ} › {Meyvə} bağı › {N-ci kvartal}»; the first two crumbs go back to `/orchards`; last one green.
- Two columns on desktop. Left card: title «{label} · {Meyvə}» (+ badge «Arxivdə» when archived). Actions for writers
  on a live parcel: «Əkmə qeyd et» (plantings slot), «Redaktə» (disabled until the tenure card has loaded, because
  edit also writes tenure), «Sil» (reads the linked records, then deletes or archives; S3 B17 below).
- `ParcelAttributes` (prototype order P:504-523; label 11px grey, value 13px/600):
  - «Sortlar» - from the plantings slot, only for roles that see plantings.
  - «Ölçü» «{ha} ha · tutum {treeCount} ağac · {rowCount} cərgə».
  - «{Seksiya}» - «Seksiyasız» (or «Bölgüsüz» for a tenant term, owner Q65) « · {longest} m», + « (ən uzun)» with
    several row groups; or «{count} {seksiya} · {a + b} m»; with several groups «Kəsiklər {a + b} m · qruplar üzrə
    {x / y} {seksiya}» (AN-153; without the counts the cuts alone); plus « · ara boşluq {gap} m» (LND-28, `c45af06`).
  - «Aralıq» «Cərgə {row} m · ağac {tree} m».
  - «Mülkiyyət» «{type} — {landowner name}» (owner name looked up in the registry landowner list).
  - «Başlanğıc nöqtəsi».
  - «İcarə şərtləri» (leased only): «{fee}/ha/il» or «— haqq qeyd olunmayıb» · «illik {amount}» (backend
    `annualAmount`) · «İllik» / «Rüblük» · «№ {no}» · «müqavilə: {start} → {end}».
  - «Suvarma», «Su mənbəyi» (lake name, when found).
  - Expiry warning Callout from the backend banner: EXPIRED «İcarə müqaviləsinin vaxtı keçib ({date}) —
    yenilənməlidir.»; EXPIRING «İcarə müqaviləsi {days} günə bitir ({date}) — yeniləməni planlaşdırın.». No frontend
    clock or threshold.
  - `materialNote` as an amber Callout; row-group chips «{rows} cərgə × {length} m» when there is more than one group.
- `ParcelHistory`: collapsed «Tarixçə» + «{N} hadisə»; rows with action («Yaradıldı», «Redaktə edildi», «Arxivə
  göndərildi», «Arxivdən qaytarıldı»; an unknown action is shown as sent), actor name, date; 15 per page, load more;
  empty «Hələ hadisə yoxdur.». Land audit only (L-26).
- Right card `ParcelRowGroups` «Cərgələr», caption «Cərgə 1 · başlanğıc: {startPoint}», note «Cərgə üzrə sort
  bölgüsü Əkmələr modulu ilə gələcək.»; one item per row group: «Cərgə {a}–{b}» (or «Cərgə {a}»), «{length} m», «×
  {N} ağac» when recorded or «≈ {N} ağac» when estimated, section chips «{N-ci} {seksiya} · {length} m · {trees}
  ağac». Spans two grid rows and scrolls inside on desktop.
- `LakesCard` at the bottom.

«Sil» dialog (`DeleteParcelDialog`, S3 B17, map [[Land Tenure Archive Logic]] §4, P:6897-6924, P:13219-13252): «Sil»
reads `GET /v1/parcels/{id}/links` (AN-17; busy meanwhile, a failed read only toasts). No links: [[Modal]] `narrow`,
red icon, «Kvartalı sil?», «{orchard} — {Meyvə} bağı · {label} silinəcək.», «Bu kvartala bağlı qeyd yoxdur, ona görə
tam silinir.», red «Sil» → `DELETE`, toast «… silindi.» (Q126 a), to `/orchards`; a 409 `LOCKED` with counts turns
the dialog into the archive form. Links: `wide`, amber icon, «Kvartalı arxivə göndər?», «Bağlı qeydlər: {n} əkmə · {n}
iş qeydi · {n} material · {n} maliyyə qeydi. …» (zero kinds left out), «Səbəb (məcburi)» textarea; «Arxivə göndər»
grey `aria-disabled` until the trimmed reason has 3 characters (a click toasts «Arxivə göndərmə səbəbini yazın.»),
then #d97706; sends `PATCH status ARCHIVED, archiveReason`, one toast «{Meyvə} bağı · {label} arxivə göndərildi.»,
the loader sends the archived parcel to the list. Since S3 B17r (2026-11-15, Q128) the titles, note and links text
carry the orchard's term with no case ending («Bu {term} silinsin?», «Bu {term} arxivə göndərilsin?»; callout above).

Source: `src/features/land/components/ParcelDetailView.tsx`, `ParcelAttributes.tsx`, `ParcelHistory.tsx`,
`ParcelRowList.tsx`, `ParcelRowCard.tsx`, `DeleteParcelDialog.tsx`, `src/pages/ParcelPage.tsx`, `docs/design/LAND_SPEC.md` 2.2-2.3, 3.3.

### Group B16 + B14c + B17 (2026-11-14): rows list, row card, ring, delete / archive

- B16a (LND-14, LND-15, AN-19 `row-list`): the rows card «Cərgələr → sort», one line per row (sorts, live trees or
  capacity, « · −n itki», «sortsuz», «boş · əvvəl …»), the empty-row banner and the empty-section chips (writers open
  the planting drawer on that section, readers read text, Q125 a); a row pick is `?row=n` (`useSelectedRow`; a fast
  double click pushes one entry, gate G-3). The card ends with the attribute card (no own minimum height, gate G-1).
- B16b (AN-188 `GET /v1/parcels/{id}/rows/{n}`): the row card «Cərgə N» under the attribute card (after the rows card on
  a phone): «Ağac sayı» (≈ when estimated, capacity note when unplanted), length, section count, section tiles with
  their live sorts and «boş — əkmə qeyd et» on that section and row (Q124 a), the sort split; breadcrumb «› Cərgə N».
- B16c: «İTKİ TARİXÇƏSİ» lines from AN-188 `losses` («−qty sort[ — cərgə a–b üzrə bölünüb] · reason · date[ · who][ →
  yeri doldurulub (date)]»), «Yenidən əkin» and the void on an open loss that is not a move (Q58 a), through the land
  slots `onReplant` / `onVoid` (the page renders the built `ReplantDialog` / `LossVoidDialog`); «MATERİALLAR — cərgənin
  payı» from AN-189 `GET /v1/parcels/{id}/rows/{n}/materials` in the materials feature (`ParcelRowMaterials`, slot
  `rowMaterials`): share with «≈», note «kvartalda …» / «cərgə a–b: …», memo, «Anbara qaytar» / «Yararsız» on the WHOLE
  record, info line with the «Sahə işləri jurnalındadır» link (D-10 rule). Decimal comma («≈ 14,3 metr»; Q127 open,
  default a).
- B14c: with a sort picked in the «Sort tapıcı», the rows list rings the rows of this kvartal's hit runs (inset 1.5px
  #16a34a) and dims the others to .4 (Q113 a); the ring stays when «Filtr» closes the panel.
- B17: «Sil» delete or archive and the archive section (above, V1 item 7).
- Mock: `parcelRowList`, `parcelRowDetail` (with `losses`) in `src/mocks/plantings.ts`; `rowShares` and
  `parcelInScope` (the season orchards f4 / f5 were 404 in the materials reads) in `src/mocks/handlers/materials.ts`;
  `links`, `DELETE`, archive reason and stamps in `src/mocks/handlers/land.ts`; seed: Gripler memo, f2k4 Məftil range
  over two row lengths, archived f5k44 (gate G-2).
- Tests: `landRowList`, `landRowDetail`, `landRowLosses` (22), `landRowRing` (8), `landDeleteArchive` (16),
  `landB16Gate` (7). Inventories `land-rows-list-b16a.md`, `land-row-detail-b16b.md`, `land-row-detail-b16c.md`,
  `land-rows-ring-b14c.md`, `land-delete-archive-b17.md`; gate `docs/inventory/gates/land-b16-b17.md`.

### Group B14d + B15 (2026-11-14): Aqronom reads, detail cells, field materials, merged «Tarixçə»

- B14d (LND-27, AN-178): Aqronom reads the whole land module like the Viewer (KPI row, summaries, ledger and card
  links, archive, lakes, finder links, the detail); `LIST_ONLY`, `canOpenDetail`, `canSeeRollup` removed.
- B15a: cells «Sıxlıq · bar ili», «Su mənbəyi», «Bu sezon su» (link only with the irrigation module, Q115 b),
  «Yaradan», the lease fee and «illik ≈ …» with the contract-area warning (AN-179 .. AN-181).
- B15b / B15c: «Sahədəki materiallar · N qeyd» through the page slot `fieldMaterials` (materials feature, AN-182):
  «Anbara qaytar» and «Yararsız» with the Ziyan / Maya choice and the lock toast; one success toast (Q118 open,
  default a).
- B15d (LND-17, AN-183): `ParcelTimeline` replaces `ParcelHistory`: one timeline of structure rows (AN-133 note),
  plantings, losses and field work (status label, actual with harvest split, fact note and «[materialsız: …]», plan,
  crew, materials), chips «Hamısı / Sahə işləri / Əkmə & itki / Struktur · N» with backend counts, 15 per page with
  «Daha çox göstər (N qalıb)», «Bu süzgəcdə hadisə yoxdur.», dot colours by kind. Open flag and filter in
  `useParcelTimelineStore` for the session (Q116 a); a chip pick and a new visit reset a multi-page cache to the first
  15 with `resetQueries` (a cache write would drop a pending refresh, gate G-9); every reader sees every kind (Q117 a).
  Field-work writes (water fact included) refresh `landKeys.parcels(farmId)` and `landKeys.org()`.
- Mock: `src/mocks/timeline.ts`, `GET /v1/parcels/:id/timeline` (the old `/history` read is gone); seed creation
  notes on every parcel and two edits on f1k1 (16 events, two pages).
- Tests: `landAqronomReads`, `landDetailCellsA`, `landFieldMaterials`, `landTimeline` (28). Inventories
  `docs/inventory/land-aqronom-reads.md`, `land-detail-cells-b15a.md` .. `-b15d.md`; gate
  `docs/inventory/gates/land-b14d-b15.md` + closeout.

## F1 - kvartal wizard (create and edit)

Rebuilt in phase A3 (LND-02, 2026-11-04) from the screen inventory `docs/inventory/land-parcel-wizard.md` (156 rows,
each with its P:line; the inventory is the detailed spec, this section is the summary). Parity gate:
`docs/inventory/gates/land-parcel-wizard.md`.

- [[Drawer]] width `xl` (`min(80vw, 1150px)`), stepper «Yer» → «Cərgələr» → «{Seksiya}» → «Material» (edit: «Xülasə»).
- Closes on Escape, a click outside, X and «İmtina»; a changed wizard asks first (Q717 a, OB9b `eb6a0029`; was «not on
  Escape», OQ-18 b; `closeOnEscape` removed `0561214f`).
- Primary button grey and inert until the step is valid and the backend preview is current (P:16662); stays grey on
  hover (OQ-21 a). 400 ms click lock per click (P:14786), so a double click on «Növbəti» at step 3 does not create.
  LND-02 root cause: the «Növbəti» node was reused as the submit button; fixed with distinct keys.
- Live figures (label, density, area, trees, section sums, trellis totals, history note) come from the backend preview
  (mock `src/mocks/parcelPreview.ts`, AN-15, AN-127, AN-128, AN-133); the component only formats.
- Numbers: text inputs taking a decimal comma or point, digits only (OQ-19 a; «1e3», «Infinity» refused). A «0» is
  selected on focus. A started row group shows what it misses under the field and blocks the step (OQ-22 b);
  spacings required and above 0 (OQ-23 a).
- Section sum passes within 0,5 m of the longest row (P:12955, AN-15). Cleared norm quantities count 0; «ədəd»
  totals are whole units (AN-128).
- Edit: 423 impact modal per planting (clip / delete / re-target section, AN-18), «Razıyam» with its own click lock;
  closes like «Geri qayıt» on a click outside (OQ-24). Row-sort split block item deferred to the sort modal (OQ-20).
- «Bağ» change keeps the fruit by name (P:13067). Create opens the new kvartal, no toast (P:13188).

Source: `src/features/land/components/ParcelWizard.tsx`, `components/wizard/*.tsx`, `schemas.ts`, `parcelFields.ts`,
`hooks/useSaveParcel.ts`, `wizardErrors.ts`, owner answers `docs/OWNER_QUESTIONS_2026-11-03.md`.

## Backend rules and how the UI reacts (`wizardErrorOf`)

| Answer | Meaning | UI |
|---|---|---|
| 422 rule `R-29` | `lengthCm < treesPerRow × treeSpacingCm` | jumps to «Cərgələr», danger Callout «Ağac sayı bu uzunluğa sığmır: uzunluq ən azı «ağac / cərgə × ağac arası» olmalıdır. Uzunluğu artırın və ya ağac sayını azaldın.» |
| 422 rule `3.3.5-sections` | section lengths ≠ longest row length | jumps to «Seksiya», Callout «Hissə uzunluqlarının cəmi ən uzun cərgənin uzunluğuna bərabər olmalıdır.» |
| 422 rule `3.10.5-fk`, field `productId` | fruit not live in this orchard | «Yer», on «Meyvə»: «Bu meyvə bu bağda aktiv deyil — başqasını seçin.» |
| 422 with `details.field` = a form field (e.g. `ownerPartyId`, `leaseFee`, `leaseEnd`, `startPoint`) | field rule, incl. tenure field-set rules of 3.04 | that field on its step, backend message |
| 423 `LOCKED` | edit touches planted rows (impact gate) | jumps to «Cərgələr», Callout «Bu dəyişiklik əkilmiş cərgələrə toxunur — hələlik belə redaktə edilə bilməz. Əvvəl əkmələri dəyişin.» (no resolution UI, L-23 / AN-18) |
| 409 `STALE_UPDATE`, 403, 404, network, other | - | toast via `errorMessageKey` |

Archive / restore / active list errors: toast via `errorMessageKey`. Every parcel or tenure write invalidates the
whole `['land', farmId]` key (list, detail, rollup, tenure), update and tenure also after a failure.

Q14: R-29 is the backend formula; the prototype's rounding rule (299 m, 3 m, 100 trees passes) is retired.

Source: `src/features/land/wizardErrors.ts`, `components/ParcelWizard.tsx`, `api/useParcelMutations.ts`,
`docs/design/LAND_SPEC.md` 4.4, `MORNING_QUESTIONS.md` Q14.

## Endpoints and shapes

| Call | Used by | Response |
|---|---|---|
| `GET /v1/farms/{id}` | KPI row, orchard summary | `{id, name, parcelCount, areaM2, treeCount}` (ACTIVE parcels) |
| `GET /v1/parcels?farmId&status&page&limit=100` | list, archive | `Page<Parcel>`; `status` filter not in the backend yet (AN-16) |
| `GET /v1/parcels/{id}?farmId` | detail | `Parcel` |
| `GET /v1/parcels/{id}/rows?farmId` | «Cərgələr» | `[{fromRow, toRow, lengthCm, treesPerRow, recorded, sections: [{index, lengthCm, trees}]}]` (names beyond `fromRow/toRow/recorded` inferred) |
| `GET /v1/parcels/{id}/history?farmId&page&limit=15` | «Tarixçə» | `Page<{id, action, at, actorName}>` (inferred) |
| `GET /v1/parcels/{id}/tenure?farmId` | detail, edit | `{tenure, ownerPartyId, leaseFee, leasePay, contractNo, leaseStart, leaseEnd, remainingDays?, banner?: EXPIRING\|EXPIRED\|null, updatedAt\|null}` |
| `GET /v1/parcels/{id}/lease-schedule?farmId` | lease terms | `{annualAmount: int\|null}` (inferred name) |
| `GET /v1/products?farmId&limit=100` | fruit names, picker | `Page<{id, farmId, name}>` |
| `GET /v1/lakes?farmId&limit=100` | «Su mənbəyi», lakes card | `Page<{id, farmId, name}>` |
| `GET /v1/parties?farmId&type=LANDOWNER&limit=100` | landowner picker, owner name | via `useLandownersQuery` ([[Registry]]) |
| `POST /v1/parcels` | create | `Parcel` (201) |
| `PATCH /v1/parcels/{id}` | edit, archive (`archiveReason`, AN-17), restore | `Parcel` |
| `GET /v1/parcels/{id}/links?farmId` | «Sil»: delete or archive | `{plantings, workEntries, materials, financeRecords}` (AN-17, inferred) |
| `DELETE /v1/parcels/{id}?farmId` | hard delete of an unlinked kvartal | 204; 409 `LOCKED` with the counts (AN-17, inferred) |
| `GET /v1/parcels/{id}/row-list?farmId` | rows card | AN-19 (inferred) |
| `GET /v1/parcels/{id}/rows/{n}?farmId` | row card, loss lines | AN-188 (inferred) |
| `GET /v1/parcels/{id}/rows/{n}/materials` | row card material share | AN-189 (inferred, materials feature) |
| `PATCH /v1/parcels/{id}/tenure` | edit tenure | tenure card |

`Parcel` (`parcelSchema`): `id, farmId, productId, position (int|null, null after a delete gap), rowSpacingCm,
treeSpacingCm, rowGroups [{rowCount, lengthCm, treesPerRow?}], sectionLengthsCm (int[]|null = seksiyasız),
sectionGapCm, irrigation (DRIP|TANK|CANAL|null), lakeId, startPoint, materialNote, status (ACTIVE|ARCHIVED), areaM2,
treeCount, rowCount, tenure?, createdAt, updatedAt`. Derived by the backend in SQL: `areaM2` (m²), `treeCount`
(geometric capacity, recorded `treesPerRow` overriding - **not planted trees**). Not in the backend yet: `rowCount`
(AN-14), `tenure` on the list and card (AN-24). Several names are (inferred) until `openapi.json` (AN-0).

Requests: `CreateParcelRequest` = `{rowSpacingCm, treeSpacingCm, irrigation, startPoint, lakeId, rowGroups,
sectionLengthsCm, sectionGapCm, materialNote}` + `clientUuid, farmId, productId, tenure?`; `UpdateParcelRequest` =
partial fields + `farmId, updatedAt, status?`; `UpdateTenureRequest` = `{tenure, ownerPartyId, leaseFee (qəpik per
ha per year), leasePay, contractNo, leaseStart, leaseEnd}` + `farmId, updatedAt|null`.

Query keys: `['land', farmId, 'rollup' | 'parcels' | 'products' | 'lakes']`, list `[..., 'parcels', 'list', status]`,
detail `[..., 'parcels', 'detail', id]` with children `'rows'`, `'history'`, `'tenure'`, `'lease-schedule'`.

Labels: «{N-ci} {kvartal}» = `formatOrdinalAz(position)` + the tenant term in lower case (`useParcelLabel`); `null`
position shows just the term (AN-20: does the API return a label?). Figures through `formatHectares`, `formatNumber`,
`formatMetres`, `formatMoney`, `formatDate` in `src/shared/lib/format.ts`.

Source: `src/features/land/schemas.ts`, `types.ts`, `api/landApi.ts`, `api/useLandQueries.ts`, `hooks/useParcelLabel.ts`,
`docs/design/LAND_SPEC.md` section 4, `docs/API_NEEDS.md` AN-13..AN-24.

## Mock behaviour

- Roles: list and products for all six roles; farm rollup, detail, rows, history, lakes, tenure and lease schedule
  for OWNER, MANAGER, ACCOUNTANT, VIEWER (403 for AGRONOMIST and OPERATOR); writes OWNER, MANAGER.
- List: `farmId` required (422); `status` default ACTIVE; sorted by product seed order then `position`; each row gets
  `tenure` from the tenure store (AN-24).
- Figures (`src/mocks/land.ts`, the mock's copy of the backend SQL; app code never does this): sections cut every row,
  a short row stops early; trees per section piece `round(piece / treeSpacingCm)`; `treesPerRow` recorded overrides;
  land length includes the gaps between sections; area = Σ rows × land length × row spacing; `rowCount` = Σ rows.
- Rules: R-29 when a recorded `treesPerRow × treeSpacingCm` exceeds `lengthCm`; `3.3.5-sections` when Σ sections ≠
  longest group length (exact); `3.10.5-fk` (field `productId`) for a fruit of another farm. **No 423 is produced by
  the mock**, so the LOCKED path is untested.
- POST: idempotent by `clientUuid`; tenure validated; `position` = max position in (farm, product) + 1; history
  `CREATED`. PATCH: 409 on stale `updatedAt`, merged-state rule check, history `UPDATED` / `ARCHIVED` / `RESTORED`.
- Tenure (`src/mocks/tenure.ts`, backend 3.04 rules): OWNED rejects an owner or money; others need an active
  LANDOWNER of the same farm (else 422 `3.10.5-fk` on `ownerPartyId`); SHARE_LEASE rejects money; start after end ->
  422 on `leaseEnd`; fee 0..45 000 000 qəpik. Banner: `remainingDays < 0` EXPIRED, `< 180` EXPIRING. Annual amount
  = `floor((leaseFee × areaM2 + 5000) / 10000)`, null without fee, start or pay. PATCH replaces the whole segment;
  OWNED deletes the row; own `updatedAt` -> 409.
- Lakes: always empty.
- Seed (backend units): `f1` Quba Bağı - Alma `f1k1` 84 rows × 210 m, sections 105 + 105 (3,9 ha, capacity 5 880);
  `f1k2` 60 × 300 m, lease Quba Bələdiyyəsi 120 ₼/ha/il yearly 2021-03-01 → 2031-03-01 (annual 475,20 ₼); `f1k3` 44 ×
  190 m, sections 95 + 95, TANK, lease 110 ₼ 2016-11-15 → 2026-11-15 (expiring); Şaftalı `f1k4` 40 × 90 m at 4 × 4
  m, owned. Rollup `f1`: 4 parcels, 11,1 ha, capacity 15 616. `f2` Şamaxı Bağı - Üzüm `f2k1` 130 × 205 m, sections
  110 + 95, lease Şamaxı Bələdiyyəsi 95 ₼ 2019-05-01 → 2029-05-01; `f2k2` 96 × 115 m, SHARE_LEASE Vüqar Nəsibov
  2022-01-10 → 2027-01-10. Spacing 2,2 × 3 m (Alma), 2 × 1,5 m (Üzüm); start point «Kənd tərəfi»; one `CREATED`
  history row each by Elçin Şəfa. `f2` tenant terms «Parsel» / «Blok».

Source: `src/mocks/handlers/land.ts`, `src/mocks/handlers/tenure.ts`, `src/mocks/land.ts`, `src/mocks/tenure.ts`,
`src/mocks/fixtures.ts`, `src/mocks/db.ts`, `src/test/land.test.tsx`.

## Decisions and scope cuts

- The backend computes every figure (area, capacity, rollups, annual lease, days left); the frontend formats. No live
  wizard preview until a dry run exists (L-6, AN-15).
- Tree figures are capacity, labelled «tutum» everywhere (Q13, L-5, AN-13).
- Archive instead of delete: the backend does not yet refuse deleting a parcel with linked records (L-24, AN-17), so a
  hard delete could orphan plantings. The button still reads «Sil» like the prototype.
- Tenure field sets follow the backend (owner hidden for owned land L-11, no money for pai L-12, contract number
  added L-13, SUBLEASE not offered L-10); edit uses two PATCHes (L-19).
- Number and date separators are fixed in `format.ts` (NBSP thousands, decimal comma, true minus) because Playwright's
  Chromium lacks full az-AZ data and printed «11.1 ha»; covered by `e2e/land.spec.ts`.
- Tenant terms are used only in nominative positions («Kvartal əlavə et», «Yeni kvartal», «Kvartal yarat»), because
  Azerbaijani case suffixes cannot be attached reliably to free tenant text. Owner Q128 (2026-11-15) makes this the
  rule for every text with a term: phrase it so it needs no ending and use the orchard's term (S3 B17r reworked the
  B17 delete / archive texts; the rest of the literal «kvartal» texts wait for the Q134 sweep).
- Product read-only on edit (L-22). Spacing and start point required (L-47); their defaults («2,2», «3», «Kənd
  tərəfi») are the prototype's, hard-coded in `parcelFields.ts` until farm settings carry them (L-46, AN-23).
- Land reads the landowner list through the registry barrel (`useLandownersQuery`); plantings plug in only through
  the page slots.

Source: `docs/design/LAND_SPEC.md` sections 3.6, 5, 7, `MORNING_QUESTIONS.md` Q13-Q16, `src/shared/lib/format.ts`,
`docs/design/VISUAL_DIFF.md`, `findings.md`.

## Deviations from the prototype

| Prototype | App | Reason |
|---|---|---|
| the 400 ms click lock is the only guard of the wizard save and «Razıyam» | plus an in-flight guard (one PATCH at a time) | double submit found 2026-11-09 (`5977856`) |
| «Ağac» = planted live trees | «Ağac (tutum)» capacity | AN-13, Q13 |
| «Meyvə · Sort» with a variety band, fruit-group totals | fruit only, no group totals | AN-19, AN-22 |
| «Bütün bağlar»: «Kvartal əlavə et» (wizard on Quba), «Geri qaytar», one word for all orchards, no note | view only with a note; each orchard its own word; the kvartal detail is a note until B13b | OQ-2 c, Q109, Q110, AN-22 |
| detail Sıxlıq, Yaradan, per-row sort list, row detail V3 | not shown | AN-13, AN-19, L-27, L-28 |
| owner picker also for Mülkiyyət | hidden for owned land | backend rejects it (L-11) |
| archive with reason, linked-record count, hard delete of free parcels | archive only, reason disabled | AN-17, L-24 |
| wizard: closes on outside click and Escape, a changed one asks (Q717 a, OB9b `eb6a0029`); invalid button grey on hover; half-filled group blocked; empty spacing refused | prototype: no outside close, dark green hover, group dropped, fallback 2,2 / 3 | OQ-18, OQ-21 a, OQ-22 b, OQ-23 a |
| title «Kvartalı arxivə göndər?» | «Arxivə göndərilsin?» | tenant term case suffix |
| merged timeline (plantings, losses, work) | land audit rows only | L-26 |
| «Filtr» sort finder, terminology toggle, «Bağ» and «Mülkiyyət / İcarə» KPI | disabled «Tezliklə» | L-35, L-36, L-31 (Q17) |
| lake tiles with fill and status | name chips | irrigation module (L-52) |
| phone card variety band | figures right under the title | AN-19 |

Aligned and measured (VISUAL_DIFF, 1280 / 390 px): orchard header with rollup, grey fruit headers, tenure badges,
numbers 13px/600, KPI gap 12, 13px breadcrumb with «›», title and actions in one wrapping row, rows card spanning two
grid rows, two-column attributes on phones, 80vw wizard drawer, 4-step stepper, 40px inputs / 42px selects, archive
dialog 880px with a 38px amber tile. See [[Visual Parity]].

Source: `docs/design/VISUAL_DIFF.md`, `docs/design/LAND_SPEC.md` section 5.

## Open items

- API needs AN-13 planted trees, AN-14 `rowCount`, AN-15 wizard dry run, AN-16 `status` filter, AN-17 linked-record
  check + archive reason, AN-18 423 details, AN-19 per-row plantings overlay, AN-20 label, AN-21 auto length, AN-22
  org-wide list and group rollups, AN-23 settings defaults, AN-24 tenure on the list - [[API Needs]].
- Not built yet (LAND_SPEC 7.2 / 7.3): «Yeni bağ» with the R-51 limit, terminology writes, insert-between position,
  hard delete, sort finder, row detail, lease register and CSV export (CSV export built S3 B20c), tenure split KPI,
  bearing year, water used.
- Aqronom landing on this module, see [[Auth and Shell]]; questions in [[Open Questions]].

Source: `docs/API_NEEDS.md`, `docs/design/LAND_SPEC.md` section 7.

## Group F1 follow-ups (2026-11-15)

- Every literal «kvartal» / «seksiya» text of the land screens now carries the orchard's own term with no case ending
  (owner Q128, Q134 a, Q140 a): create / edit wizard (F1a1 `fcb408b`), list subtitle, empty card, detail, row card,
  sort finder, impact dialog, plantings season card (F1a2 `7e5082f`). Helper `termVars(useTerm())`; `useTerm` falls
  back to the base term on a blank name, as P:8829 (gate G-7, `5392ee2`). «Bütün bağlar» uses the base term (Q137 a).
- Left for group F2 (Q138 a): row card material block (`materials.rowShare.*`), shell search, plantings KPI / list
  texts. The timeline structure note is a backend text: AN-191 ([[API Needs]]).
- Inventories `docs/inventory/land-term-wizard-f1a1.md`, `land-term-list-f1a2.md`; gate
  `docs/inventory/gates/followups-f1.md` round 2 pass.

## Tests

- `src/test/land.test.tsx` (32): list, detail, archive, tenure, and the wizard (create walk, preview texts, Escape
  closes the untouched wizard and asks on a changed one since OB9b `eb6a0029`, fruit kept on a «Bağ» change, half-filled group, number parsing, section tolerance, cleared norm, whole
  units, «0» select on focus, «Razıyam» double click).
- `e2e/land.spec.ts` (desktop + phone, 3 tests): list and detail; the wizard reaches step 4 before it creates (LND-02);
  a double click on «Növbəti» at step 3 creates nothing.
- Not covered: 423 LOCKED, `3.3.5-sections`, `3.10.5-fk` on product, 409 on parcel edit, Accountant / Viewer views.

Source: `src/test/land.test.tsx`, `e2e/land.spec.ts`.

Related: [[Registry]], [[Plantings and Seasons]], [[Field Work]], [[Auth and Shell]], [[Business Rules]],
[[Roles and Permissions]], [[Design System]], [[index]].

## «Subicarə» offered again (BW5, 2026-11-19)

Owner Z-21.1 a: the wizard and the tenure edit offer all four kinds again (`TenureFields.tsx` `OFFERED`); «Subicarə»
uses the İcarə form and badge colours, we are the sublessee and the fee is our cost (Q471 a, vault `3.04-tenure.md:59`),
the counterparty label was «Torpaq sahibi» (Q472 a); since OA1 (`4d68943`, owner Q472 b 2026-11-30) it reads
«İcarəyə verən» (en «Lessor») on «Subicarə» only, the list stays the landowners (`TenureFields.tsx:55-56`; draft
`docs/inventory/drafts/bw5-subicare.md` rows OA1-1, OA1-2). The «SUBLEASE not offered» note
above (L-10) is superseded. Commit `23e173c`; tests `src/test/landSubicareBw5.test.tsx`.

- BW8e1 (2026-11-20): the parcel list is one read per orchard without `status` (the backend has no filter), split by the row's `status` for the ledger, the archive and every picker; parcels and the farm card follow openapi (`ParcelResponseDTO`, `FarmResponseDTO`), the values the backend does not send yet (`rowLengthCm`, live trees, «Bağ», the tenure split, the detail extras) stay mock extras and read «—» without them (BR-39, owner Q494 a); `/farms/rollup`, `/parcels/groups`, the sort finder, the rows / row card and the timeline stay called (`pending`, BR-39), a 404 there leaves «—» or the card's error. Draft `docs/inventory/drafts/bw8e-land-tenure.md` «BW8e1 built».
- BW8e2 (2026-11-21): the tenure card and the lease schedule follow openapi (`ParcelTenureResponseDTO`, `LeaseScheduleResponseDTO`): the «Mülkiyyət» cell names the landowner from the card's `ownerName` (no `/parties` read; a switched-off landowner is still named; the Aqronom's landowner read in the mock is gone), the annual part and the amber box read the backend's `areaBasis`, `contractAreaM2` / `areaM2` and `contractAreaDiff`; the write sends `contractAreaM2` (an empty or «0» area is none) with `farmId` in the body, also nested in the create; a pai keeps its fee and pay (Q523 a, BR-38) and sends no pay without a fee (Q581); the tenure refusals land on their field with the app's text (owner, period, pai money, amount). An edit of the lease terms alone was not saved before (the wizard read a stale `dirtyFields`); fixed. Draft `docs/inventory/drafts/bw8e-land-tenure.md` «BW8e2 built».
- BW8e3 (2026-11-21): the kvartal writes follow openapi (`CreateParcelRequestDTO`, `UpdateParcelRequestDTO`, DELETE 200 with the row): the create leaves every empty optional key out (none is nullable) and keeps one `clientUuid` per open wizard; step 4 is its own write `POST /parcels/{id}/trellis` after the create (Q526 a, BR-41; its failure keeps the kvartal and says the material was not written); the edit's impact is the backend's 423 R-19 `{blocks, clips}`: clips listed with the rows each planting loses and keeps, one «Razıyam» sends `applyImpact: true`; any block (another fruit, a section planting whose section goes, a cut on a planting with a loss) is listed under «Bu dəyişiklik saxlanıla bilməz» with no confirm (Q525 a, owner §12 B7; the section select is gone, the re-target is AN-292); a failed `/links` read opens the archive form only (Q524 a, §46); a 422 `3.3.5-fuel` toasts the fuel documents; the archive still sends its reason (Q523 a, BR-37); a failed preview leaves the wizard usable with «—» figures. Draft `docs/inventory/drafts/bw8e-land-tenure.md` «BW8e3 built».
- BW8e4 (2026-11-21): the lakes follow openapi (`LakeResponseDTO`, every page): the create wizard offers only the active lakes (`active=true`, R-25), the edit reads every lake and still names the switched-off lake the kvartal holds; the lakes card is unchanged; the other modules' routes (`/lakes/options`, `/field-materials`, `/field-records`, `/rows/{n}/materials`) stay called as `pending` and the bearing-year write is BW8f's; a 404 of `/lakes/options` still holds the irrigation completion (Q582 a, BW8g decides); the BW8e group is done (no `BW8e` drift entry left).

## Gate BG3 (Phase BG, 2026-12-01 .. 2026-12-02)

Report `docs/inventory/gates/bg3-land-plantings.md` (with [[Plantings and Seasons]]): round 1 (49 min) 2 bug / 9 risk /
18 nit / 1 q; round 2 (`3303f0b`, 46 min, about 25 of them waiting on the machine browser locks) «Overall: pass», every
fix holds, so no closeout file. For this module:

- The Aqronom gets no lease money on the kvartal (backend `cdf4568`, FX2-19; only the contract dates, no
  `lease-schedule` read); the money part is `deferred` to owner question Q608 (default a, built a).
- The TERMİNOLOGİYA toggle is the Sahib's only (`canWriteSettings`, Q340 b); the «Subicarə» counterparty «İcarəyə
  verən» (OA1, Q472 b) is in the BW5 inventory rows.
- With the «Silə bilər» toggle of Bağlar & Torpaq off, a Menecer sees no «Sil» on kvartals and the mock answers 403
  (BG1b G-31); a user sort renamed after planting still reads its written name on land rows and the sort finder (BG1b
  G-48).
- Nits left: G-2 .. G-8, G-11, G-13, G-18 .. G-21, G-23, G-24, G-28 .. G-31 (G-31: stale line refs in three drafts).
  Not verified: the loss void in a kvartal row card under the toggle.

## Frontend fixes before the backend handoff (FF, 2026-12-02)

Items of `docs/backend/FINAL-2026-12.md` «Frontend fixes before handoff» that touch land; table
`docs/inventory/drafts/ff-frontend-fixes.md`; gate `docs/inventory/gates/ff-frontend-fixes.md` (closeout `Result:
closed`).

- FF-X-2 (`b06da05f`): the lease fee and the lease schedule follow «Pul məbləğlərini görür» (was the Finance level), as
  the kvartal export's «İcarə haqqı» column: without the toggle no `leaseFee` / `leasePay`, the schedule is not asked
  (403 in the mock) and «İcarə şərtləri» shows the dates only (Q608 a keeps the Aqronom without it by default).
- FF-c-1 (`32a3a318`): the kvartal archive reason stops at 200 characters.
- FF-e-2 (`e7bd80b8`): `POST /v1/parcels/{id}/trellis` carries its own `clientUuid`, one per open wizard (BR-41).
- FF-b-4 (`8228979e`): the land list (table and phone card) labels a system sort by `liveVarietySystemKeys`
  («Konfrans», not «Conference»); a user sort as written.
- FF-c-4 (`01e0748a`, mock): DELETE of a kvartal with records answers 409 `STALE_UPDATE` rule `3.3.5-linked` with the
  counts (BR-35).

## Geometry amount refusal (FX5c, group FX5, 2026-12-02)

Inventory `docs/inventory/drafts/fx5c-geometry-loss-salary.md` FX5c-1 .. FX5c-8; owner Q656 a (`docs/questions/fx5.md`,
built on Default); gate `docs/inventory/gates/fx5-group.md` (round 2 pass). Commit `2be2a799`.

- A kvartal edit that changes `rowGroups`, `rowSpacingCm`, `treeSpacingCm`, `sectionLengthsCm` or `sectionGapCm`
  makes the backend re-check the contract's yearly lease sum; past the cap it answers 422 `3.4.5-amount` naming a size
  field (only in the BX1 read `docs/backend/main-2026-11/bx1-c-registry-land-finance.md:79`, not on the openapi route).
  The wizard jumps to that field's step and shows «Bu ölçü ilə illik icarə məbləği sistemin saxlaya biləcəyindən böyük
  olur — ölçünü və ya icarə haqqını azaldın.»: under «Cərgə arası», «Ağac arası» (step 1) or the section gap (step 3);
  in the step callout for row groups (step 2) and section lengths (step 3); no toast, nothing saved
  (`src/features/land/wizardErrors.ts:131-136`). A refusal naming `contractAreaM2` keeps the old lease text.
- The edit always sends all five size keys (`useSaveParcel.ts:83-87`, `parcelFields.ts:44-66`), so «the first sent»
  is always `rowGroups`; BR-106 / AN-332 ask the backend to name the first CHANGED field. The mock
  (`src/mocks/tenure.ts` `geometryAmountViolation`, called from the parcel PATCH `land.ts:1039`) names the first sent,
  so the other four placements are reached only by stubs (tests, gate).
- Open nits: G-7 (a refusal naming `sectionGapCm` on a parcel without sections jumps to step 3 and shows nothing: the
  gap input exists only in the sections branch, `StepSections.tsx:131-146`); G-9 (the mock `/parcels/preview` answer
  for a 1e12 m row spacing fails the app's contract check in the console; the save itself works).

## Gate nits closed (group NT / NTF, 2026-12-04)

Inventory `docs/inventory/drafts/nt-gate-nits.md`, gate `docs/inventory/gates/nt-group.md` (Result: pass).

- FX5 G-7 = NT-7 (NT2 `0cdcf0de`): `wizardErrorOf(error, hasSections)` (`wizardErrors.ts`); a `sectionGapCm` refusal on
  a parcel without sections gets the step 3 callout with the Q656 text (`ParcelWizard.tsx:159` passes
  `form.getValues('hasSections')`). Real backend not run (needs a refused save).
- FX5 G-9 = NT-8 (NT2 `0cdcf0de`): the mock `POST /v1/parcels/preview` refuses a non-safe-integer answer with 422
  VALIDATION (`src/mocks/handlers/land.ts`); the wizard shows «—» and lets the user go on, as for any failed read
  (`ParcelWizard.tsx:72`, BR-08). Real backend: the route is live since 2026-12-24.
- Refusal / close timing (NT-36, NTF `79039938`, gate NT G-3): `useUpdateParcelMutation` (`useParcelMutations.ts`)
  awaits only the parcel's own detail; the other refreshes (farm land, org, materials, `['plantings', farmId]` with the
  full `GET /v1/varieties`) start without being awaited. Live with the varieties read held 4 s: refusal text 143 / 179
  ms, drawer closed 215 / 244 ms (1280 / 390); was about 4.5 s. Other readers checked: `ArchivedParcels.tsx:23-27`,
  `DeleteParcelDialog.tsx:70-80`. Tests `ntfGateNits.test.tsx` NT-36 (2) + guard; `land.test.tsx` RB-11 now holds the
  PATCH with `holdRequests`.
- The Bağlar & Torpaq and kvartal detail view-only banners use the [[Callout]] `readOnly` tone (NT-10,
  `381c46c7`).

## Changes 2026-12-04 (group AM)

AM4, audit LND-32 (`7d8e9e9e`, budget `49e07fe1`); inventory `docs/inventory/drafts/am4-land-lake-tiles.md` «Build
evidence»; gate `docs/inventory/gates/am-group.md` round 1 pass. Replaces the name chips of `LakesCard` (item 8 of the
screen list above); head, link and empty text unchanged. Prototype P:840-900, map [[Land Orchards Logic]] §8.

- `LakesCard.tsx` draws one tile per active lake (archived `active` false gives none): name, status pill (Aktiv / Tikilir
  / Plan), fill bar always 0 % with «Doluluq ölçü yoxdur · {volume}» (no lake moves, IQ-1 default), volume from
  `volumeMilli` → «12 000 m³», else `capacity`, else «yazılmayıb»; «Mənbə: …»; «Suvarır: …» = the served active parcels
  «{product} bağı · {label}» joined « · ».
- The water read is the irrigation module's `lakeWaterQueryOptions` (`src/features/irrigation/api/lakesApi.ts`), handed
  in by the page layer as the new prop **`lakeWater`** (`OrchardsPage.tsx`, `ParcelPage.tsx` → `LandView` /
  `ParcelDetailView`), so land and irrigation do not import each other. A role without the irrigation module (Mühasib)
  gets no slot: no request, «Suvarır: —». Skeleton while loading, «—» on failure.
- No new AN / BR (served parcels stay AN-321 / BR-81). Tests `am4LakeTiles.test.tsx` (5). Live mock 1280 (three tiles
  305×142) and 390 (one column), roles Mühasib / Aqronom / Baxış.
- Kept gate nit G-4: the builder's prototype probe measured the «Aktiv» span transparent 28×14; the app follows the
  prototype source's tinted pill (P:10313, P:10318, P:894); re-measure the prototype badge.
- Not verified: a tile on the real backend (`/v1/lakes` [] on the demo farm); the Plan pill live (test only, no PLANNED
  lake in the seed).

## Clickable rows (Phase CR, 2026-12-20)

Owner bug 2026-12-20: at 1280 a click on a kvartal ledger row outside its name opened nothing. The prototype row has
`onClick` and `cursor:pointer` (P:796, P:10876-10877). Now the name link stretches over the row (`after:absolute
after:inset-0`, `ParcelTable.tsx:100`, row `relative cursor-pointer`), the one interactive element of the row; no name
underline on hover (P:799, gate G-6). Same under «Bütün bağlar». Commits `f424688d`, `38dd7e81`; e2e
`e2e/land.spec.ts` «a click anywhere on a ledger row» clicks number cells with `page.mouse.click`. repo `docs/inventory/clickable-rows.md`, gate `docs/inventory/gates/clickable-rows.md` (r1 fail 2 risk / 5 nit, r2 pass).
