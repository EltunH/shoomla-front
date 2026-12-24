---
type: module
updated: 2026-12-24
tags: [module, plantings, seasons]
---
> **Backend sync (Phase BS, 2026-12-24).** Source: repo `docs/backend/sync-2026-12/b2.md`; `carveRefused` from commit `c534e66a`. Wins over older lines of this page where they differ.
> - KPIs, parcel summary, preview, delete check, row trees, replant check, season status and close checks are live; the «no route»
>   fallbacks are gone, a failure shows the error state.
> - «Sil» works: blocked by `workEntryCount` (the `workEntries` numbers may be null), 422 `3.5.5-work` on the save.
> - `lostCount` holds losses and moves together. `lossOnlyCount`, `currentAge`, `lifeStage`, `lifePercent` are not sent: the
>   badge stays neutral, age and stage stay hidden, no formula in the app.
> - Hidden money is «—», never 0 or «pending»; without Finance read the maya is not asked for.
> - `GET /seasons/{id}/parcels` lists archived kvartals too: the rows shown are the ones the status read names.
> - A date field cannot show a stored 02-29 in a common year; the stored value is kept on save.
> - `carveRefused` of the preview shuts the planting save. Open work in the close checks has English system names (request).

> **A3-PR V (2026-11-07): loss void (PL-25).** Inventory `docs/inventory/plantings-loss-void.md` (gate 2 rounds +
> closeout), from [[Plantings Loss Replant Logic]] §3: trash icon on an open loss line in Tarixçə, the dialog with the
> reason rule (trimmed ≥ 5 or an error toast), 3.05 `DELETE …/losses/{lossId}` + reason (AN-38). Move lines wait on
> Q58 / OQ-37 (default: no buttons).
>
> **A3-PR R (2026-11-07, repo `42539d1`): replant to parity.** Inventory `docs/inventory/plantings-replant.md` (gate
> round 2 pass), from [[Plantings Loss Replant Logic]] §2: free places read on open (AN-31 `replant-check`), blocked on
> open when none (PL-31 closed), «maksimum N ağac[ (boş yer)]», live errors, grey save, prototype toasts; mock row spread
> as the prototype. The land row-detail entry waits for that screen (Q57 / OQ-36).
>
> **A3-PR D (2026-11-07, repo `291eabc`): «Əkməni sil?» to parity.** Inventory `docs/inventory/plantings-delete.md`
> (gate 2 rounds + closeout), from [[Plantings Loss Replant Logic]] §4: own Modal (430, 880 with the block or the seasons
> note), .44 overlay token `overlay="agri"`, «İmtina» / «Sil» 44px, a click on the grey «Sil» toasts the block (P:13565),
> «Yadda saxlanıldı», double click deletes once. AN-39 now asks the work entries newest first.
>
> **A3-SZ S3 (2026-11-07, repo `63a03f4`): the sort modal.** Inventory `docs/inventory/plantings-season-sort.md`
> (gate 2 rounds + closeout), from [[Season Dialogs Logic]] §2: a sort row opens «Alma · Fuji» with the row figures, the
> window warning, the yearly window saved on change (AN-141, inferred `PUT …/harvest-window`), «Yığım bitdi» / «Geri al»
> (`PUT /v1/seasons/{id}/varieties/{id}/done`) and «Maya izahatına bax ›» to Xərc-izahat on the sort. The mock keeps one
> marks store that the field-work complete gates read too. Read-only roles get disabled dates (Q56 / OQ-35). Open: the
> mock's season maya and finance Xərc-izahat are two seeds that disagree (G-9).
>
> **A3-SZ S2 (2026-11-07, repo `b513335`): «Yenidən aç» to parity.** Inventory
> `docs/inventory/plantings-season-reopen.md` (gate round 2 pass), from [[Season Dialogs Logic]] §4: `card` Modal
> variant, the save grey until the trimmed reason has 3 characters (PL-39 reopen part), a 400 ms submit lock, and the
> result toast kept when «Ləğv» / Escape closes a pending save (mutateAsync promise; the close dialog had the same bug,
> close inventory I-24). 409 re-reads the season list, 423 (the next season has a sale) does not.
>
> **A3-SZ S1 (2026-11-06, repo `c61ebc2`): «Sezonu bağla» with the checks on open.** Inventory
> `docs/inventory/plantings-season-close.md` (gate 2 rounds + closeout), from [[Season Dialogs Logic]] §3. The six checks
> come from `GET /v1/seasons/{id}/close-checks` (AN-140) on open and for each complete end date (harvest + no-harvest
> cost, varieties not done, pending work with «İlk qeydi aç», late lot-free sales, R-07g carry, sales over harvest),
> money whole manat; date errors while typing («Son tarixi seçin.», before start, future); reason only with an amber
> check, the save grey until the date and a 3-character reason hold; 400 ms lock. «İlk qeydi aç» opens the work entry
> over Əkmələr with «Tamamla» (`FieldWorkEntryDetail`). The card is the shared Modal `card` variant. A close keeps
> the block order (the next season takes the closed one's place). Escape / outside click close it (OQ-18 / OQ-24); a typed reason or a changed date asks first (Q717 a, OB9b `eb6a0029`).
>
> **A3-PD D5 (2026-11-06, repo `555a875`): drawer date / age / lifespan, geometry, save.** Inventory
> `docs/inventory/plantings-drawer-save.md` (gate 2 rounds + closeout G-10), from [[Planting Drawer Logic]] §7-§8.
> Date, age and lifespan in one 1fr 1fr grid at every width (lifespan half width, PL-37); 1990 warning (PL-05); a
> future base date is a toast (backend R-17), a range's own late date is marked on the range; empty age = 0; decimal /
> negative age and lifespan 0 refused at once (OQ-33 b, backend 422); the lifespan placeholder from the product's
> `lifespanYears` (`GET /v1/products`, 25 when none set, AN-139); geometry box with the longest row (`rowLengthCm`,
> AN-138). The save is grey (#cbd5e1, stays grey on hover, OQ-21 a) until the form parses and the preview answer for the
> form as typed has rows, trees, no blocking check and enough NEW saplings; 400 ms click lock. A save opens no panel; the
> record is marked expanded. On edit an empty lifespan keeps the planting's own value on the first group only (AN-137).
>
> **A3-PD D4 (2026-11-05, repo `59f64e6`): drawer pre-save banners.** Inventory `docs/inventory/plantings-drawer-checks.md`
> (gate round 2 pass), from [[Planting Drawer Logic]] §5. `PlantingChecks.tsx` words the preview's `checks` (AN-26) into
> the prototype's eight banners in its order and looks: needCnt (amber, runs «Cərgə 6–9: Golden — 70 ağac (… əkilib, −…
> çıxarılıb) · tutum ~70 · boş yer ~0» + bold tail), same (red, section wording, zero-live replant note), rangeBad
> («1–N», «1–0» with no kvartal), mix, add (green, sectioned-kvartal sentence), overCap (amber scale), carve (blue),
> clip (red). On edit the planting never counts against itself in «mövcud» (the prototype counts it through
> `rowSorts`, AN-26 note); a planting alone on its row counts its recorded trees. Banners follow the D3 freshness rule.
>
> **A3-PD D3 (2026-11-05, repo `88080f9`): drawer row ranges, per-range sort and strip.** Inventory
> `docs/inventory/plantings-drawer-ranges.md` (gate 2 rounds + closeout), built from [[Planting Drawer Logic]] §3, §4,
> §6, §8. `PlantingRanges.tsx`: label with its grey row count, range lines (reverse warning at once, «avto N» /
> «avto min–max» / amber «ağac sayını yazın!» from the preview, 32px remove), «sort/tarix fərqləndir» per range (sort
> picker without «Əsas sort», typed «sort adı», date, age; on clears, off drops), «İnterval əlavə et», help with two
> bold parts. `PlantingStrip.tsx`: runs from the preview joined by shown colour, red for same / needCount / mix, axis.
> Save: ranges carry `varietyId` / `plantDate` / `treeAge` overrides and the backend makes one planting per sort, date
> and age (AN-137, mock `groupRanges`); typed range sorts are created first (AN-33); 422 `R-15-mix` shows the
> prototype text with rows as «4–5» (`formatRowList`, also for R-15). Owner OQ-34 a: empty range skipped, half range =
> that row, 0 a row = automatic. A range shows only the preview answer to itself as typed now; a kvartal / section /
> sort / date / age change empties the strip until the new answer. A change to another product clears range sorts
> (the prototype keeps them shown). Mock f2k4 has rows of 100 m and 60 m and two sections (0,64 ha).
>
> **Logic map (2026-11-05):** the planting drawer's prototype logic is in [[Planting Drawer Logic]]; drawer slices read
> it instead of the prototype code.
>
> **A3-PLL (2026-11-05, repo `7ab312b`): Kvartallar list rows and KPI cards.** Inventory
> `docs/inventory/plantings-parcel-list.md` (gate 2 rounds + closeout). KPI cards read `GET /v1/plantings/kpis`
> (one orchard, or every orchard in scope without `farmId`; AN-29, AN-30): area and count of planted kvartals, live
> trees, variety names counted once, mature harvest and the young one in the sub-line; the sub-line says «kvartal»
> literally (P:16690). Rows: area over live trees, maturity chip and harvest shared with the panel header
> (`ParcelFigures.tsx`), empty kvartal «—» chip and «+ Əkmə». Search: name, product and varieties as one text,
> `toLowerCase`, «əkmə yoxdur» searchable, kept across orchard switch / «Bütün bağlar» / leaving the screen
> (`usePlantSearchStore`), empty after reload. Groups sort by product name. Archived kvartals are listed and counted
> (owner OQ-27 b); their panel is view only and they are no move target (OQ-28 a, OQ-29 a). Seed: young-only harvest
> on f2k3; demo login `yeni@` owns the empty orchard «Test Bağı» (f3, outside FARMS). Open nit: «Bütün bağlar» labels
> use the base term, not each orchard's (closeout).
>
> **A3-PL (2026-11-04, repo `7e99525`) supersedes the panel, loss dialog and «Sezonlar» parts below.** Built to the
> inventories `docs/inventory/plantings-parcel-panel.md` and `plantings-loss-dialog.md` (gate 2 rounds + closeout,
> `docs/inventory/gates/*.closeout.md`), against the MSW mock per owner OQ-1 a: panel header (live trees AN-13,
> maturity AN-44, season harvest AN-30, tons from 1 000 kq OQ-15), variety colours AN-40, card current age / area /
> life stage AN-27 / AN-28, «Cərgə xəritəsi» tab, Tarixçə season cards AN-134, delete with the work-entry guard
> AN-39 (OQ-14 a); loss dialog move mode AN-36, reason catalogue AN-37, live row / tree checks AN-19; Sezonlar marks
> and windows AN-43, parcel maturity with the Sahib's year AN-44, carry-over AN-135, closed-season who / when / reason
> AN-42; «Bütün bağlar» merged list, seasons and panel, view only (OQ-2 c). New reads in
> `features/plantings/api/plantingsApi.ts`. MSW seed: f2 Alma parcels f2k3 (young, section plantings, Golden twice)
> and f2k4 (no planting). Open: OQ-25 (view role write buttons, I-94 deferred); sort modal, close / reopen dialog
> content, delete confirm content, Kvartallar list columns and KPIs are their own inventories (OQ-17 a).

# Plantings and Seasons

«Əkmələr & Mövsümlər» (plantings and seasons): perennial plantings per parcel («kvartal»), tree losses, replanting,
and the (orchard, product) harvest seasons with their close / reopen. Third module, after [[Registry]] and
[[Orchards and Land]]; [[Field Work]] reads its parcels and planted varieties. Status row in [[Module Status]].

- Iteration 1 done 2026-10-27, repo commit `58fe4a6`; iteration 2 (seasons panel, replant / fill) done 2026-10-27,
  commit `dd01f13`. Nothing in progress. Next work only when an API need below is answered or the owner asks.
- Backend names: Əkmə = planting, Sort = variety (`varietyId`), Mövsüm / Sezon = season, Ting = sapling, Kvartal =
  parcel, Seksiya = section (`sectionIndex`, 1-based), Cərgə = row. See [[Glossary]].
- Golden rule: the backend computes every figure (tree counts, live counts, free space, maya). The prototype computes
  them in JS; the frontend only formats. Missing figures are shown as «tezliklə» ([[ComingSoon]]) and listed in
  [[API Needs]] (AN-26..AN-48). See [[Business Rules]].

Sources: repo `docs/design/PLANTINGS_SPEC.md` (prototype P:867-1155, P:4901-5058, P:6472-6857; backend
`3.05-plantings.md` = S5, `PLAN-plantings.md` = PP, `PLAN-mvp2.md` W4b = PM), `task_plan.md` phase 13, `progress.md`.

## Where it lives (file map)

| Path (repo `src/`) | Role |
|---|---|
| `features/plantings/schemas.ts` | Zod contract (API shapes + form schemas) |
| `features/plantings/types.ts` | inferred types and request bodies (`CreatePlantingRequest`, `ReplantRequest`, ...) |
| `features/plantings/api/plantingsApi.ts` | endpoints, `plantingKeys` query keys, `allPages` paging helper |
| `features/plantings/api/usePlantingQueries.ts` | `usePlantingsQuery`, `usePlantingCardQuery`, `useSeasonsQuery`, `useSeasonMayaQuery`, `useVarietiesQuery` |
| `features/plantings/api/usePlantingMutations.ts` | create / update / addLoss / replant / fill / closeSeason / reopenSeason mutations |
| `features/plantings/hooks/useActiveParcels.ts` | every ACTIVE parcel of the orchard (reads all land pages) |
| `features/plantings/hooks/useParcelPlantings.ts` | `usePlantingsByParcel` (group by parcel, variety names by id), `useParcelPlantings` |
| `features/plantings/hooks/usePlantingDrawer.tsx` | the drawer and its openers, also used by the land detail |
| `features/plantings/permissions.ts` | `plantingPermissions(role)` -> `canWrite`, `canManageSeasons` |
| `features/plantings/format.ts` | `todayIso`, `nextDayIso`, `lossRows`, `formatRowRanges`, `distinctVarietyIds` |
| `features/plantings/components/PlantingsView.tsx` | page: header, read-only callout, all-orchards notice, layout |
| `components/PlantingKpis.tsx`, `SeasonStrip.tsx`, `SeasonsPanel.tsx` | KPI row, season strip, «Sezonlar» panel |
| `components/ParcelPlantingList.tsx`, `ParcelPlantingPanel.tsx`, `PlantingHistory.tsx` | «Kvartallar» list, parcel panel, «Tarixçə» |
| `components/PlantingDrawer.tsx`, `LossDialog.tsx`, `ReplantDialog.tsx`, `CloseSeasonDialog.tsx`, `ReopenSeasonDialog.tsx` | forms F1, F2, F5, F7, F8 |
| `components/ParcelVarieties.tsx` | land detail attribute «Sortlar» |
| `pages/ParcelPage.tsx` | wires plantings into the land detail (no feature-to-feature cycle) |
| `mocks/plantings.ts`, `mocks/handlers/plantings.ts` | mock data and MSW handlers |
| `test/plantings.test.tsx`, `../e2e/plantings.spec.ts` | tests |

Public barrel `features/plantings/index.ts` exports `PlantingsView`, `ParcelVarieties`, `usePlantingDrawer`,
`useActiveParcels`, `usePlantingsByParcel`, `plantingKeys`, `plantingPermissions`, `distinctVarietyIds`,
`formatRowRanges`, `todayIso` and the types. [[Field Work]] imports from this barrel.

Source: `src/features/plantings/`, `src/pages/ParcelPage.tsx`.

## Roles

| Role | Nav (`features/auth/permissions.ts`) | Writes (`plantingPermissions`) | Seasons close / reopen |
|---|---|---|---|
| Sahib (OWNER) | full | plantings, losses, replant, fill | yes (`canManageSeasons`) |
| Menecer (MANAGER) | full | same as Sahib | no - backend 403 (PM:233) |
| Baxış (VIEWER) | view | none; callout `common.readOnlyRole` | no |
| Mühasib (ACCOUNTANT) | none (owner answer Q19: follow the prototype; the backend would allow read) | - | - |
| Aqronom, Operator | none | - | - |

- `canWrite` is also false in "Bütün bağlar" (all orchards): `PlantingsView` shows the info callout
  «Bütün bağlar seçilib. Əkmələr bağ-bağ aparılır — siyahını görmək və əkmə qeyd etmək üçün yuxarıdan bir bağ seçin.»
- Write buttons are hidden by permission; the prototype renders some without a role check (P-43). Hiding is UX only;
  the backend enforces RBAC (AN-12).
- The mock lets the Operator read `GET /v1/plantings` (list only) for the field-work pickers (AN-59, Q23), without
  showing the module in the nav.

Detail on all roles: [[Roles and Permissions]]. Source: `src/features/plantings/permissions.ts`,
`src/features/auth/permissions.ts`, `PLANTINGS_SPEC.md` 1.4, `MORNING_QUESTIONS.md` Q19, Q23.

## Screens and states

Route `/plantings`; the open parcel and tab live in the URL: `?parcel=<id>&tab=history` (default tab = Sortlar, no
`tab` param), written with `replace`, so reload and back keep them. Page states: `ListSkeleton` while parcels,
plantings or varieties load; `ErrorState` with retry ([[Data States]]).

### Header
Title from nav «Əkmələr & Mövsümlər», subtitle «Çoxillik əkmələr və illik məhsul mövsümləri». Primary «Yeni əkmə»
(writers, one orchard selected) opens the drawer with the kept draft, else on the first parcel with no variety
(P:16651-16652, owner OQ-30 a; see F1 «Entries and draft»).

### V1 KPI row - «tezliklə»
Three cards «Əkili sahə», «Ağac», «Bu sezon yığım», value «—», each wrapped in [[ComingSoon]]. No backend rollup
(AN-29, AN-30, AN-13); summing in the frontend is forbidden.

### V2 Season strip
One card per OPEN season: «{farm} · {product} · {dd.mm.yyyy} → açıq», second line «açıq» (no «N/M sort bitdi»,
AN-43). Trailing button «İdarə et ›» / «Bağla» toggles the V3 panel. Skeleton while loading, `ErrorState` on failure,
nothing when no season is open.

### V3 «Sezonlar» panel (iteration 2)
- Note «Sezon = məhsul: bütün sortlar birgə bağlanır. Hər sortun öz mayası var; sort fərqi «yığım bitdi» işarəsi ilə.»
- One block per open (orchard, product) season: «{farm} · {product}», range «{start} → açıq», totals
  «mayaya: {kg} · {cost}» plus « · cavan kvartallarda +{kg} (sərmayə)» when young harvest > 0, «Sezonu bağla»
  (Sahib only) opens F7.
- Sort table, columns SORT · PƏNCƏRƏ · STATUS · YIĞIM · XƏRC · MAYA. One row per variety planted on that product's
  parcels. YIĞIM «{kg} (+{young} cavan)», XƏRC money, MAYA ₼/kq or «—» - all from `GET /v1/finance/maya`. PƏNCƏRƏ and
  STATUS show «—»; rows are not clickable (no F6 window modal; AN-43).
- Archive «▸ Arxiv: N bağlı sezon»: rows «start → end», chip «bağlı», «Mayaya bax» as [[ComingSoon]] (finance module
  not built), «Yenidən aç» (Sahib, first = last closed season only) opens F8. No «bağladı: who · when» / «səbəb»
  (AN-42).
- Maya loading: skeleton; maya error: `ErrorState` inside the block.

### V4 «Kvartallar» list
Every ACTIVE parcel of the orchard (archived filtered out, P-44), grouped by product. Row: label, variety names
(«əkmə yoxdur» when none), area in ha, status chip and yield cell as «—» [[ComingSoon]] (AN-30, AN-44), «+ Əkmə»
for writers when the parcel has no planting. Search «Axtar: kvartal, sort…» filters the loaded rows by label, product
and variety names (client side; backend has no `q`). No hit: «Kvartal tapılmadı.». Empty orchard: «Bu bağda hələ
kvartal yoxdur — əvvəl Bağlar & Torpaq bölməsində kvartal yaradın.». Clicking the open parcel again closes the panel;
on a phone the list hides while a parcel is open.

### V5 Parcel panel
Title «{product} · {label}», summary «{area} · {N} sort» or «{area} · əkmə yoxdur». Desktop close button «Paneli
bağla»; phone back «‹ Kvartallar». Tabs (only when the parcel has plantings): «Sortlar», «Cərgə xəritəsi»
([[ComingSoon]], needs AN-19), «Tarixçə». Empty: «Bu kvartalda hələ əkmə qeyd olunmayıb.». Footer «+ Əkmə bu
kvartala» (writers).

- **Sortlar** accordion, one row per planting: variety name, loss badge «− N itki» from `lostCount`, expanded fields
  «Əkim tarixi», «Ağacın yaşı (alınarkən)» (stored `treeAge`, age at purchase, not current age - P-22),
  «Ağac sayı» (`liveCount`), «Cərgələr» (`formatRowRanges`, «1–9, 11–19»), «Seksiya» («Bütün cərgə boyu» or
  «Yalnız {ordinal} seksiya»), «Məhsuldar ömür» («{n} il · standart» from `lifespanDefault` or «{n} il»). Buttons
  «Redaktə» (F1 edit), «İtki / köçür» (F2), «Sil» disabled [[ComingSoon]] (Q18, AN-39).
- **Tarixçə**: per planting with losses, the card `GET /v1/plantings/{id}` lists each loss «{qty} ağac · {reason}»,
  «cərgə {rows}», date, «→ yeri doldurulub ({date})» when filled, and «Yenidən əkin» (writers, only when not filled
  and the loss has rows). Empty: «Tarixçə hələ yoxdur — ilk mövsüm bağlananda məhsul, gəlir və plan/fakt burada
  yığılacaq; itkilər də burada görünür.». No per-season yield cards (dropped by the backend, P-38).

### Land hooks
`src/pages/ParcelPage.tsx` gives the land detail «Əkmə qeyd et» (opens F1 for that parcel with its first variety,
writers only) and the «Sortlar» attribute (`ParcelVarieties`, empty text `land.detail.noPlanting`). Wired in the page
layer so land and plantings never import each other ([[Orchards and Land]]).

Source: `src/features/plantings/components/*.tsx`, `src/shared/i18n/locales/az.json` (`plantings.*`),
`PLANTINGS_SPEC.md` 2.1-2.6, 8.1.

## Forms

### F1 Planting drawer (`PlantingDrawer.tsx`)
[[Drawer]] width `ml` = `min(80vw, 950px)`, [[Field]] `size="compact"`. Title «Yeni əkmə» / «Əkməni redaktə et»,
subtitle «Ağaclar anbarda «sahədə işlək» kimi görünür; yeni əkin tingi anbardan da çıxarır» / «Dəyişiklik Audit
jurnalına düşür». Footer «Əkməni yarat» / «Yadda saxla».

| Field (AZ label) | Form value | Client validation (`plantingFormSchema`) | Sent as |
|---|---|---|---|
| mode cards «Mövcud əkinin qeydi» / «Yeni əkin» | `mode` | create only (P:4989-4998); header keeps the draft's mode, parcel entries start «Mövcud» | `mode: 'RETROSPECTIVE' or 'NEW'`; NEW takes the saplings out of the stock, oldest batch first, 409 `STOCK_INSUFFICIENT` `details.shortage` when short (AN-32) |
| «Bağ» | `farmId` | the user's orchards (P:7898); a change loads that orchard: first kvartal, its product, first sort (P:13449); read-only on edit (OQ-31) | the mutation's `farmId` |
| «Kvartal» | `parcelId` | required; search picker sorted by label (P:7766), no «×»; a pick (also of the same one, P:7772) sets the product and first sort and clears the section; read-only on edit (OQ-31, PLAN-plantings P-l) | `parcelId` (create only) |
| «Hara əkilib» (only if the parcel has sections) | `sectionIndex` '' or '1'.. | - | `sectionIndex` null or 1-based number |
| «Məhsul» | `productId` | the orchard's products; a pick sets its first sort, or «Digər sort…» if it has none (P:13454) | not sent (backend derives product from variety) |
| «Sort» | `varietyId` | required; active sorts then «Digər sort…» (`__custom`, P:13282); an edit keeps its own inactive sort (R-25) | `varietyId` |
| «Sortun adını yazın — məs. Qırmızı Gala» (only for «Digər sort…») | `customVarietyName` | required when shown, trimmed; a listed name (any case) is that sort | `POST /v1/varieties` first, then the planting with its id (AN-33) |
| «Cərgələr (kvartalda N cərgə var)» lines «başlanğıc» / «son» / «ağac/cərgə» | `ranges[]` | `fromRow`, `toRow` whole ≥ 1; `toRow ≥ fromRow` (`rangeOrder`); `treesPerRow` '' or whole ≥ 1; min 1 line; «İnterval əlavə et» / «İntervalı sil» | `rowRanges[{fromRow, toRow, treesPerRow: n or null}]` |
| «Əkim tarixi» | `plantDate` | required; default today | `plantDate` |
| «Ağac yaşı (alınarkən)» | `treeAge` | whole ≥ 0; default '1' | `treeAge` |
| «Məhsuldar ömür (il) — istəyə görə» | `lifespanYears` | '' or whole ≥ 1 | number or null |
| geometry box | - | read only: «Cərgə uz. X m · cərgə arası Y m · ağac arası Z m» | - |

- «Canlı hesablama» (`PlantingCalc.tsx`, P:5129-5143): selected rows, trees, area from `POST /v1/plantings/preview`
  (AN-26, mocked) 300 ms after the typing stops; NEW adds «Anbarda ting (product)» and «✓ Anbarda kifayət edir» /
  «✗ Çatmır — N ting əskik» (AN-32), shown only for the answer to the current form («…» / «Ehtiyat yoxlanılır…»
  while it loads, «—» / «Ehtiyat yoxlanılmadı …» after a failed read). A decimal row number is refused at once and its
  range counts nothing (owner OQ-33 b). A save error is shown only while the form holds the values it answered.
- One variety per save: «sort/tarix fərqləndir» is slice D3 (P-11). Slices D2-D5 (mode cards and NEW stock, row
  ranges and strip, banners and live calculation, date / age / lifespan and the save state) are scoped in repo
  `docs/inventory/drafts/plantings-drawer-next.md`; D1 (frame and place fields) is `docs/inventory/plantings-drawer-place.md`.
- Entries and draft (owner OQ-30 a, P:16651-16678, P:13544): the create form is kept in memory per signed-in user
  (`store/usePlantingDraftStore.ts`) whenever the drawer goes away (X, «Ləğv et», outside, Escape, leaving the
  screen). Header entry: the draft while its orchard and kvartal still fit, else the first kvartal with no sort over the
  draft's date / age / lifespan. Row, panel and land entries: that kvartal, its first sort, over the draft's date /
  age / lifespan. After a create only the ranges and the typed name are cleared. An edit never writes or reads it (the
  prototype leaks a cancelled edit into the next create).
- No live calculation, row strip or pre-save R-15 banners: the backend answers after submit (AN-26).
- `clientUuid` is generated once per drawer, so a retried POST is idempotent. PATCH sends the loaded `updatedAt`.
- Server answers mapped (`handleError`):

| Answer | UI |
|---|---|
| 409 `OVERLAP_CONFLICT` `details.kind` SAME (case-insensitive) | form banner «Cərgə {rows}: bu sort onsuz da bu cərgə(lər)dədir — üst-üstə yazılmır. Sayı dəyişmək üçün köhnə qeydi redaktə edin.» |
| 409 `OVERLAP_CONFLICT` NEED_COUNT | banner «Cərgə {rows}: cərgədə artıq başqa sort var. Seçdiyiniz sortu bu cərgələrə ƏLAVƏ etmək üçün intervalın yaşıl xanasına ağac sayını yazın.» |
| 422 rule `R-17` | on «Əkim tarixi»: «Əkmə tarixi gələcəkdə ola bilməz — tarixi yoxlayın.» |
| 422 rule `R-15-clip` | banner «Bəzi cərgələr seçilmiş seksiyaya çatmır (qısa cərgə) — ...» |
| 422 rule `3.10.5-fk` | banner «Kvartal arxivdədir və ya sort aktiv deyil — siyahını yeniləyin.» |
| 422 `details.field = rowRanges` | banner «Cərgə intervalı xətalıdır — rəqəmlər kvartalın cərgə sayı aralığında olmalı, son ≥ başlanğıc.» |
| 422 other `details.field` in parcelId / sectionIndex / varietyId / plantDate / treeAge / lifespanYears | message on that field |
| anything else (incl. 409 `STALE_UPDATE`) | toast via `errorMessageKey`; the update mutation refetches on settle |

### F2 Tree loss (`LossDialog.tsx`)
[[Modal]] `wide` (880px from 960px). Title «Ağac itkisi / köçürmə»; segment «İtki (ziyan)» active, «Başqa yerə
köçürmə» [[ComingSoon]] (AN-36). Context: Kvartal, Cərgələr, Sort, Hazırda (live).

| Field | Validation (`lossFormSchema`) | Sent |
|---|---|---|
| «İtən ağac sayı» `qty` | whole ≥ 1 | `qty` |
| «Tarix» `lossDate` | required | `lossDate` |
| «Səbəb» | select of base reasons «Quruma», «Məhsuldar deyil — çıxarıldı», «Zərərverici / xəstəlik», «Mexaniki zədə», «Şaxta / dolu», or «+ Başqa səbəb…» free text («Səbəbi yazın»); ≥ 3 chars | `reason` (free text, not stored as a catalogue, AN-37) |
| «Cərgə №si» `rows` | '' or «61» / «60-68» (`ROW_SPAN`), end ≥ start | `fromRow`, `toRow` (null when empty) |

422 `details.field = qty` -> «Say 1 ilə mövcud ağac sayı ({live}) arasında olmalıdır.»; `lossDate` -> «Tarix əkim
tarixindən əvvəl ola bilməz.»; else toast. Submit «İtkini qeyd et», cancel «İmtina».

### F5 Replant (`ReplantDialog.tsx`)
[[Modal]], opened from a Tarixçə loss row. Title «{variety} — yenidən əkin», info «{parcel} · cərgə {rows} ·
çıxarılan: {qty} ağac ({reason}, {date})». Fields «Əkilən ağac sayı» (whole ≥ 1) and «Əkin tarixi» (required). No
«maksimum N»: the free-space figure has no read field (AN-31).
- 409 `OVERLAP_CONFLICT` that is not a row conflict (kind other than SAME / NEED_COUNT, inferred `NO_FREE_SPACE`)
  -> blocked state: amber text «Bu cərgələrdə boş yer qalmayıb — ...» and the button «Yeri doldurulub — işarələ»
  (calls fill) instead of «Əkildi qeyd et».
- 422 `qty` with `details.max` -> «Say boş yerdən çoxdur — maksimum {max}.»; 422 `plantDate` + R-17 -> «Əkin tarixi
  gələcəkdə ola bilməz.»; else toast.

### F7 Close season (`CloseSeasonDialog.tsx`)
[[Modal]] `large` (520px), Sahib only. Title «{farm} · {product} — sezonu bağla». Fields «Son tarix» (default today)
and «Səbəb (məcburi — amber bəndlər var)». Line «Növbəti sezon avto açılır» = end + 1 (`nextDayIso`, formatting).
- While typing: end before season start -> «Son tarix sezon başlanğıcından ({start}) əvvəl ola bilməz.»; end after
  today -> «Gələcək tarixlə sezonu bağlamaq olmaz.» (mirror of the prototype input check; backend R-07a decides).
- Flow: first submit goes without a reason. A 422 rule `R-07a-checks` returns `details.warnings[{code, message}]`;
  the dialog lists them in amber (codes NO_HARVEST, UNFINISHED_VARIETY, OPEN_WORK, SALE_OVER_HARVEST have AZ texts,
  unknown codes show the server message or «Bağlamadan əvvəl yoxlanmalı bənd var.») and now requires a reason ≥ 3.
  Warnings are bound to the end date they were checked for; a new date needs a new check.
- 409 `STALE_UPDATE` (season no longer open): toast, dialog closes, list refreshes.

### F8 Reopen season (`ReopenSeasonDialog.tsx`)
[[Modal]] `medium` (480px), Sahib only, last closed season only. Text «Sezon {range} yenidən açılır. {next}-dən
açılmış növbəti sezon silinir və həmin tarixdən sonrakı qeydlər bu sezona qayıdır — maya rəqəmləri dəyişəcək.»,
«Səbəb (məcburi)» ≥ 3. 409 or 423 -> toast «Sezonu yenidən açmaq olmur — növbəti sezona satış yazılıb və ya siyahı
köhnəlib. Siyahını yeniləyin.» (backend docs disagree on 409 vs 423, P-40).

Source: `src/features/plantings/schemas.ts`, `components/PlantingDrawer.tsx`, `LossDialog.tsx`, `ReplantDialog.tsx`,
`CloseSeasonDialog.tsx`, `ReopenSeasonDialog.tsx`, `PLANTINGS_SPEC.md` 3.1-3.8.

## Endpoints and shapes

All under `/v1`, envelope `{data, meta}` / `{error:{code, message, details, requestId, rule?}}`. Lists are paged
(`limit` 100 = backend maximum); `allPages` reads every page because the screens group whole lists by id.

| Method | Path | Request | Response schema |
|---|---|---|---|
| GET | `/plantings?farmId=` | - | page of `plantingSchema` |
| GET | `/plantings/{id}?farmId=` | - | `plantingCardSchema` (planting + `losses[]`) |
| POST | `/plantings` | `CreatePlantingRequest`: `clientUuid, farmId, parcelId, mode 'RETROSPECTIVE', varietyId, sectionIndex, rowRanges, plantDate, treeAge, lifespanYears` | `plantingSchema` (201) |
| PATCH | `/plantings/{id}` | `UpdatePlantingRequest`: the same fields without `parcelId`, `mode`, `clientUuid`, plus `farmId`, `updatedAt` | `plantingSchema` |
| POST | `/plantings/{id}/losses` | `CreateLossRequest`: `farmId, qty, reason, lossDate, fromRow, toRow` | `plantingCardSchema` |
| POST | `/plantings/{id}/losses/{lossId}/replant` | `ReplantRequest` `{farmId, qty, plantDate}` (inferred, AN-47) | `plantingSchema` |
| POST | `/plantings/{id}/losses/{lossId}/fill` | `{farmId}` (inferred) | `plantingCardSchema` |
| GET | `/seasons?farmId=` | - | page of `seasonSchema` |
| POST | `/seasons/{id}/close` | `{farmId, endOn, reason?}` | `seasonSchema` |
| POST | `/seasons/{id}/reopen` | `{farmId, reason}` | `seasonSchema` |
| GET | `/finance/maya?farmId=&seasonId=` | - | `seasonMayaSchema` |
| GET | `/varieties?farmId=` | - | page of `varietySchema` |

Not used: `DELETE /plantings/{id}` (Sil waits for AN-39), `DELETE .../losses/{lossId}` (loss cancel waits for AN-38),
`PATCH /seasons/{id}` (no prototype UI), `/plantings/export` (not built in the backend).

Shapes (`schemas.ts`; (inferred) = name not in a backend source, AN-0):
- `varietySchema`: `id, farmId, productId, name, active`.
- `plantingSchema`: `id, parcelId, varietyId, sectionIndex (1-based or null), rowRanges[{fromRow, toRow,
  treesPerRow?}], plantDate, treeAge (age at purchase), lifespanYears (null), lifespanDefault (product default),
  mode RETROSPECTIVE or NEW, treeCount (gross, inferred name), lostCount, liveCount, createdAt, updatedAt`.
- `plantingLossSchema`: `id, plantingId, qty, reason, lossDate, fromRow, toRow` (inferred names), `filledByPlantingId`
  and `filledOn` (inferred, default null so a missing key reads "not filled"), `createdAt`.
- `seasonSchema`: `id, farmId, productId, startOn, endOn (null = open), status OPEN or CLOSED, updatedAt`.
- `seasonMayaSchema`: `varieties[{varietyId, harvestGram, youngHarvestGram, costQepik, costPerKgE4 (null when no
  harvest)}]`, `totals{harvestGram, youngHarvestGram, costQepik}`. Only `costPerKgE4` (₼/kq × 10⁴) is named in the
  sources (AN-45).
- `closeWarningsSchema`: `{warnings[{code, message?}]}` (inferred, AN-46).

Units: counts int, money qepik, harvest gram, `costPerKgE4` ₼/kq × 10 000. Formatting helpers (`formatKg`,
`formatPerKg`, `formatMoney`, `formatHectares`, `formatDate`, `formatDateLong`) live in `shared/lib/format.ts`.

Source: `src/features/plantings/api/plantingsApi.ts`, `schemas.ts`, `types.ts`, `PLANTINGS_SPEC.md` 4.1-4.4.

## Query keys and refresh

`plantingKeys`: `['plantings', farmId]` prefix, then `list`, `card/{id}`, `seasons`, `maya/{seasonId}`, `varieties`.
The farm is in every key, so switching orchard never shows another farm's data.
- Every planting / loss / replant / fill success invalidates the whole farm prefix (land screens that show varieties
  read the same keys). PATCH invalidates on settle (also after 409 `STALE_UPDATE`).
- Season close / reopen invalidate on success and after a 409, not after the expected 422 `R-07a-checks`.
- [[Field Work]] mutations also invalidate `plantingKeys.farm(farmId)` (harvest feeds the maya).

Source: `src/features/plantings/api/plantingsApi.ts`, `usePlantingMutations.ts`,
`src/features/field-work/api/useFieldWorkMutations.ts`.

## Figures: who computes what

| Figure | Source |
|---|---|
| gross trees, live count, lost count | backend `treeCount`, `liveCount`, `lostCount` |
| maya per variety and totals | `GET /v1/finance/maya` |
| season close checks | backend 422 `R-07a-checks` warnings |
| next season start (end + 1) | `nextDayIso`: date display of the rule PM:239; the backend opens the season |
| KPI planted area, live trees, harvest | none yet - «tezliklə» (AN-29, AN-30, AN-13) |
| per-planting area, age stage, life % | none - not shown (AN-27, AN-28) |
| replant maximum | none - learned from 409 / 422 `details.max` (AN-31) |

Allowed in the frontend: range compression, distinct variety names per parcel (`distinctVarietyIds`, grouping only),
ha from m², kq from grams, date formats. Source: `PLANTINGS_SPEC.md` 3.9, `src/features/plantings/format.ts`.

## Backend rules referenced

| Rule / code | Meaning | Where the UI shows it |
|---|---|---|
| R-15 `OVERLAP_CONFLICT` 409 | same variety already on the row (SAME), or a second variety without a tree count (NEED_COUNT); `details.rows`, `details.kind` | F1 banner |
| `R-15-clip` 422 | a short row does not reach the chosen section | F1 banner |
| R-16 | `treesPerRow` overrides geometry; live = recorded − losses | figures only |
| R-17 422 | plant date after the farm's today | F1 / F5 date field |
| `3.10.5-fk` 422 | archived or foreign parcel, inactive variety | F1 banner |
| `STALE_UPDATE` 409 | old `updatedAt` / season not open | toast + refresh |
| R-07a 422 | season end < start or > today | F7 date |
| `R-07a-checks` 422 | close with warnings and no reason | F7 checklist + required reason |
| R-52 423 `LOCKED` | NEW planting in a locked period | not reachable (NEW mode not built) |

Source: `PLANTINGS_SPEC.md` 4.5, `src/mocks/plantings.ts` (`plantingViolation`). More in [[Business Rules]].

## Mock behaviour (MSW)

`src/mocks/handlers/plantings.ts` follows 3.05 / PLAN-plantings:
- Roles: list readers OWNER, MANAGER, ACCOUNTANT, VIEWER + OPERATOR (AN-59); card / seasons / maya readers the same
  without the Operator; writers OWNER, MANAGER; season admins OWNER; varieties all roles.
- POST: idempotent by `clientUuid` (`db.createdByClient`); unknown parcel or variety -> 422 `3.10.5-fk`; then
  `plantingViolation` (`src/mocks/plantings.ts`): archived parcel 422 `3.10.5-fk`, future date 422 `R-17`, section out
  of range 422 field `sectionIndex`, rows out of bounds or overlapping 422 field `rowRanges`, then R-15 per row:
  same variety -> 409 SAME, other variety on an uncounted row -> 409 NEED_COUNT (whole-row and same-section records
  compete).
- PATCH: 409 `STALE_UPDATE` on an old `updatedAt`; R-15 checked against the other plantings (so replant-then-edit
  answers SAME, AN-48).
- Loss: 422 field `qty` (with `details.live`) above the live count, 422 field `lossDate` before the plant date.
- Replant: 409 `STALE_UPDATE` when already filled or without rows; 409 `OVERLAP_CONFLICT` `details.kind
  NO_FREE_SPACE` for losses in `FULL_ROWS_LOSSES`; 422 `qty` with `details.max` above the loss qty; 422 R-17; creates a
  planting of the same variety over the loss rows (trees spread as evenly as whole trees allow), age 1, and stamps
  the loss filled. Fill: 409 when already filled, else stamps `filledOn` = today.
- Close: 422 `R-07a`; warnings from `closeWarnings` (mock subset: NO_HARVEST, UNFINISHED_VARIETY only - not OPEN_WORK,
  SALE_OVER_HARVEST); success closes the season and opens the next one at end + 1. Reopen: only when the follower
  season (start = end + 1) is open; the follower is deleted.
- Counts are computed on read by `withCounts` (gross from parcel geometry or `treesPerRow`, minus losses) - mock
  stand-in for the SQL functions; app code never does this.

Seeds worth knowing:
- Varieties: f1 Alma Golden, Fuji, Gala, Rozblov; f1 Şaftalı Cresthaven, Redhaven, Elegant Lady; f2 Üzüm Mədrəsə,
  Bayanşirə. Lifespan defaults Alma 25, Şaftalı 18, Üzüm 30.
- Plantings e1..e11 (prototype seed): f1k1 e1 Golden (6 ranges), e2 Fuji 60-75, e3 Rozblov rows 10/20/30/40;
  f1k2 e4 Golden 1-44, e5 Gala 45-60 (lifespan 22); f1k3 e6 Golden, e7 Fuji; f1k4 e10 Cresthaven, e11 Redhaven;
  f2k1 e8 Mədrəsə; f2k2 e9 Bayanşirə.
- Losses: `ls-e2-1` 150 Fuji trees, rows 60-62, «Quruma» (replant succeeds); `ls-e3-1` 20 Rozblov, row 10, «Şaxta /
  dolu», in `FULL_ROWS_LOSSES` (replant answers 409 -> «Yeri doldurulub — işarələ» path).
- Seasons: `sz-f1-alma-2025` CLOSED 2025-01-01..2025-12-31 (archive + reopen), open `sz-f1-alma`, `sz-f1-saftali`,
  `sz-f2-uzum` from 2026-01-01.
- `SEASON_MAYA`: backend golden data - apple Golden 5 000 kq / 80 033 q (`costPerKgE4` 1601) with a mock +120 kq young
  harvest, Fuji 1 000 kq / 37 105 q (3711); peach Redhaven 4 000 kq / 33 074 q (827). Other seasons answer empty.

Source: `src/mocks/handlers/plantings.ts`, `src/mocks/plantings.ts`, `PLANTINGS_SPEC.md` 7.

## Decisions and scope cuts

| Decision | Reason | Source |
|---|---|---|
| Retro mode only; NEW mode card «tezliklə» | no sapling stock read (AN-32) | `PLANTINGS_SPEC.md` 8.2, `task_plan.md` 13 |
| One variety per save | backend: one POST = one planting (P-11) | spec P-11 |
| No live calc / banners / row strip | frontend may not compute; needs dry run AN-26 and AN-19 | spec P-13, P-14 |
| Parcel read-only in edit | backend `parcelId` immutable | spec P-17 |
| «Sil» disabled «tezliklə» | backend has no guard for plantings with harvest / work (owner answer Q18) | `MORNING_QUESTIONS.md` Q18 |
| Loss cancel (F4) not built | backend DELETE takes no reason, prototype needs ≥ 5 chars (AN-38) | spec P-27 |
| Loss move «köçürmə» «tezliklə» | not in backend (AN-36) | spec P-25 |
| Season date PATCH not built | no prototype UI | `task_plan.md` 13 iteration 2 |
| No maturity list, sort windows, «yığım bitdi», F6 | not in backend (AN-43, AN-44) | spec P-36, P-52 |
| Replant entry from Tarixçə, not land row detail | land row detail needs per-row losses (AN-19) | spec 8.2 |
| Close: first submit without reason, then the server's warnings | checks are the backend's (AN-46); prototype computes them | spec 3.7, P-39 |
| Mühasib hidden | owner answer Q19: follow the prototype | Q19 |
| «Ağacın yaşı» = stored age at purchase | backend `treeAge` meaning (P-22) | spec P-22 |
| Kept after review: replant-then-edit SAME | it is the backend's own rule (AN-48) | `progress.md` phase 13 it. 2 |
| Kept after review: client end-date check in F7 | mirrors the prototype input validation; backend decides | `progress.md` |

All decisions across modules: [[Decision Log]]. Source: per row, plus `task_plan.md` phase 13, `progress.md`.

## Deviations from the prototype

| Prototype | App | Why |
|---|---|---|
| a second «Sezonu bağla» / «Sil» click after the 400 ms input lock saves again | one request at a time (in-flight guard) | double submit found 2026-11-09 (`5977856`) |
| list «3,88 ha» + «5 880 ağac» | area only | no per-parcel live-tree rollup (AN-13, AN-29) |
| colour squares, stage chip, life bar, «Sahə» per planting | not shown | AN-40, AN-28, AN-27 |
| drawer live calc, strip, R-15 banners, «sort/tarix fərqləndir» | server answer after submit, one variety per save | AN-26, AN-19, P-11 |
| Tarixçə season cards | losses only | per-planting seasons dropped (P-38) |
| Sezonlar «açıq · N/M sort bitdi» / «bağlamağa hazır», PƏNCƏRƏ, STATUS, clickable rows | «açıq», «—», not clickable | AN-43 |
| «Kvartallar (N)» maturity list with year inputs | not shown | AN-44 |
| archive «bağladı: who · when», «səbəb», «məxrəc şübhəli» | range + «bağlı»; «Mayaya bax» «tezliklə» | AN-42; finance module not built |
| F7 5-item checklist before submit | warnings after the first submit | AN-46 |
| F5 «maksimum N», blocked state before submit | no maximum; blocked after the 409 | AN-31, AN-47 |
| Sezonlar on a phone | same 6-column grid; long figures wrap in their cell | Q20 (open) |

Note: `docs/design/VISUAL_DIFF.md` still lists the «İdarə et ›» seasons panel under «tezliklə / iteration 2»; that row
is stale since iteration 2 built the panel. Method and the rest: [[Visual Parity]].
Source: `docs/design/VISUAL_DIFF.md` «Remaining differences», `progress.md`.

## Open items

- API needs AN-26..AN-48 (full text in [[API Needs]]); the ones that unlock UI: AN-29 / AN-30 / AN-13 (KPIs, list
  cells), AN-26 (live calc), AN-19 (row map), AN-39 (Sil), AN-32 (NEW mode), AN-38 (loss cancel), AN-31 (replant max),
  AN-42 / AN-43 / AN-44 (season panel details), AN-45 / AN-46 / AN-47 (inferred shapes to confirm), AN-48 (backend
  question on replant-then-edit).
- Owner questions: Q18 answered (wait for AN-39), Q19 answered (hidden), Q20 open (phone sort table: same grid by
  default, alternative one card per variety). See [[Open Questions]].
- Spec 10 not verified: `details.kind` casing (SAME vs same; the UI upper-cases), reopen 409 vs 423, `/seasons` role
  matrix, plantings page size.

Source: `docs/API_NEEDS.md`, `MORNING_QUESTIONS.md` Q18-Q20, `PLANTINGS_SPEC.md` 10.

## Later (spec 8.3)

KPI row, list trees / status / yield, planting area, age / stage; live calc and pre-save banners; Cərgə xəritəsi and
land per-row list; sort windows, «yığım bitdi», maturity override, archive who / why; loss move, reason catalogue,
auto «yeri doldurulub», delete guard; multi-variety save, «Digər sort…», «Bütün bağlar» list. Each waits for its API
need. Source: `PLANTINGS_SPEC.md` 8.3.

## Tests

`src/test/plantings.test.tsx` (9 tests): parcels with variety names and «tezliklə» KPIs; open a parcel and record a
loss; second variety in a planted row needs a tree count (R-15); land detail records a planting and lists varieties;
viewer reads without write buttons; Sahib closes a season (warnings make the reason required); Sahib reopens the last
closed season; manager reads the panel but cannot close / reopen; replant from Tarixçə, full rows offer «yeri
doldurulub». E2E `e2e/plantings.spec.ts`: owner opens a parcel and records a tree loss. Gate recorded at the end of
iteration 2: typecheck, lint, i18n 521 keys, 68 tests, build ok; e2e 6 passed (all specs, desktop + phone).

Source: `src/test/plantings.test.tsx`, `e2e/plantings.spec.ts`, `progress.md` 2026-10-27.

Back to [[index]].

## Group F2 term texts (2026-11-16)

- Owner Q138 a / Q128: the list, panel, card, KPI sub line, close-season check, delete block and the shell search
  placeholder (F2a `4f1c036`), the planting drawer and the loss / move dialog (F2b `e75e595`) name the orchard's own
  level-2 / level-3 term with no case ending; «Bütün bağlar» list texts use the base term (Q137 a), each record its own
  orchard's term (Q146 c).
- Gate round 1 fixes `e066c18`: the Sezonlar panel rows take the season's orchard (G-1); the phone back button
  «‹ T siyahısı» wraps at 40 % width so a long free-text term cannot squeeze the title (G-5); the list keeps one group per
  product while product names load (G-3, older bug: same-key React warnings).
- Open nit: `LossDialog` reads the selected orchard's label; unreachable under «Bütün bağlar» (view only, OQ-2 c).
- Inventories (complete) in repo `docs/inventory/`: `plantings-term-list-f2a.md`, `plantings-term-drawer-f2b.md`. Gate `docs/inventory/gates/term-f2.md` (one group gate, see [[log]]).

## Names on the record (BW2b, 2026-11-19)

Owner Q450 a, AN-280: a season carries `productName`, a planting `varietyName`; work lines name their sorts. The app no longer asks for deleted products or sorts (`includeDeleted`, the backend
answers 422); `useProductName(farmId)(productId, stored?)` and `usePlantingsByParcel(farmId).varietyName(varietyId,
stored?)` read the record's name first, then the live list, then «—». Pickers stay on the live list. A rename leaves
the old name on records written before (R-25; owner question Q463 open, recommended: kvartals and seasons follow the
current name). Tests `src/test/plantingsLandNamesBw2b.test.tsx`.

- BW8f1 (2026-11-21): the plantings list and card follow openapi (`PlantingResponseDTO`, `PlantingDetailResponseDTO`, `PlantingLossResponseDTO`); `lostCount` includes the moves (backend), so without the AN-293 extras (`movedCount`, `lossOnlyCount`) the badge is one neutral «− N ağac» (Q532 b); a system loss reason is named by its `lossReasonId` label, a move by the app's own «N ağac · Köçürüldü» without buttons; the parcel summary, KPI and season-history reads stay called (`pending`, BR-39) and their 404 / 422 leaves «—»; a missing `rowsCount` / lifespan / summary reads «—». Commit `5de96c91`; tests `src/test/contractBW8f1.test.tsx`; draft `docs/inventory/drafts/bw8f-plantings.md` «BW8f1 built».
- BW8f2 (2026-11-21): the planting create / edit / delete follow openapi: a create leaves out `sectionIndex` and `lifespanYears` (no null keys), `treesPerRow` only when counted; an edit sends `sectionIndex: null` for whole rows and keeps a cleared lifespan (P:13481); R-15 is read from the spans (`same`, `needCount`, `carveRefused`), the `3.5.5-*` refusals by rule, a NEW shortage without the count unless the mock's `shortage` (AN-294); a range override refused by the backend gives the AN-137 toast (Q529 c); the preview and the delete check stay called (`pending`, BR-08 / BR-36), a 404 check keeps «Sil» «tezliklə» (Q530 b); DELETE 200 with the row. Commit `5b8826e1`; tests `src/test/contractBW8f2.test.tsx`; draft `docs/inventory/drafts/bw8f-plantings.md` «BW8f2 built».
- BW8f3 (2026-11-21): tree losses, moves, replant, «yeri doldurulub» and the void follow openapi: one `clientUuid` per open dialog, a picked reason by `lossReasonId` (the picker's value is the row id), a typed one by `reason`; refusals by rule on their fields (`3.5.5-loss-qty` `liveCount` / `room`, `3.5.5-loss-date`, `3.5.5-loss-rows`, `3.10.5-fk` «Bu səbəb söndürülüb …» (Q272), `3.5.5-move`, `3.5.5-replant` `free` / `lossQty`, `3.5.5-replant-date`), `3.5.5-loss-filled` → toast, close, refetch; the void is `DELETE ?farmId` with the reason in the body (Q531 a); the row-trees and replant-check reads stay called (`pending`, BR-39) and their 404 leaves «—» with the form usable; the replant / void dialogs name a system reason by its row (draft «BW8f3 built»).
- BW8f4 (2026-11-21): seasons follow openapi `SeasonResponseDTO`: the «yığım bitdi» marks come from the season's `harvestDone` and are written by `POST /v1/seasons/{id}/varieties/{varietyId}/harvest-done` / `harvest-reopen` (`PUT …/done` gone); the bearing years come from `GET /v1/seasons/{id}/parcels` and are written by `PATCH /v1/seasons/{id}/parcels/{parcelId}` with the row's `updatedAt` (`PUT /parcels/{id}/maturity` gone, owner Q535 a); the windows, «hazır N / M» and the young cost stay on the pending status read (BR-39; its 404 leaves no window and «açıq», owner Q534 a), the close checks read stays pending (BR-08, Q533 a) and a 422 R-07a-checks names the backend's four checks in the close dialog; a 409 on a mark or a year refreshes; a closed season without who / when shows «—». Draft `docs/inventory/drafts/bw8f-plantings.md` «BW8f4 built».

## Gate BG3 (Phase BG, 2026-12-01 .. 2026-12-02)

Shared with [[Orchards and Land]]: report `docs/inventory/gates/bg3-land-plantings.md`, round 2 (`3303f0b`) «Overall:
pass». For this module:

- «Sezonu bağla» (G-25, `d6a5503`): a 404 or 422 of the close checks read shows a grey «—» line, no alert, the reason box
  and save gate unchanged; a 500 shows the alert «Xəta baş verdi. Yenidən cəhd edin.»; one POST on a double click.
- One harvest figure per season (G-26, seed `78e37ad`): the mock harvest entries Sİ-035 (f1k3 Golden 1,5 t) and Sİ-036
  (f1k4 Redhaven 4 t) make Əkmələr («Bu sezon yığım 10 t»), Sezonlar, «Sezonu bağla», Maya, Gəlir and Sahə işləri read
  the same totals; test `harvestSeedParity`.
- Names: `useProductName` reads the live list name first, then the stored one, then «—» (G-9 / G-10, Q463 b), which
  supersedes «the record's name first» in «Names on the record» above; a renamed user sort keeps its written name on
  plantings (BG1b G-48); the «Silə bilər» toggle of Əkmələr hides «Sil» and the loss void (BG1b G-31).
- «Bütün bağlar» KPIs count only the user's own orchards (BG6 G-43, mock `heldFarmsOf`).
- Not verified: whether a harvest booked after a sort's «bitdi» mark belongs to the open season (no rule in the docs).

## Frontend fixes before the backend handoff (FF, 2026-12-02)

Items FF-b-4 and FF-c of `docs/backend/FINAL-2026-12.md` «Frontend fixes before handoff»; table
`docs/inventory/drafts/ff-frontend-fixes.md`; gate `docs/inventory/gates/ff-frontend-fixes.md` (closeout `Result:
closed`).

- FF-b-4 system sort names (`8228979e`, gate G-6 `a1ac198f`, `57cfc2af`): a planting written with a system sort's
  stored English name («Conference») is labelled by `varietySystemKey` («Konfrans») on the plantings list, in the
  «Bütün bağlar» list search, in the kvartal panel («Sortlar», «Cərgə xəritəsi», «Tarixçə») and in the «İtki / köçür»,
  «Sil», «Yenidən əkin» and loss void dialogs (`useParcelPlantings.ts` `varietyName(id, stored, systemKey)`); a user
  sort stays as written; for a system sort the key wins over the stored name (BR-22).
- FF-c-2 (`e0decce1`): the close checks and the season status take absent cost keys (hidden money) and print «—».
- FF-c-3 (`0fde5cc8`): a 422 of the planting delete check is a refusal (error text, «Sil» blocked); only a 404 keeps
  the «tezliklə» button (Q530 b).
- FF-c-4 (`01e0748a`, mock): the loss void reason is required, 5 .. 200 (422 `details.field: reason`), `lifePercent` is
  null without a lifespan, close-check `lateSales` count lot-free sales only. Its reader: «İtki qeydi ləğv edilsin?»
  now stops the reason at 200 (gate G-2, `LossVoidDialog.tsx:114`), before it a long reason ended in the generic
  toast.

## Loss retry keys and a red negative margin (group FX5, 2026-12-02)

Inventories `docs/inventory/drafts/fx5c-geometry-loss-salary.md` (FX5c-9 .. FX5c-12) and `fx5d-owner-defaults.md`
(FX5d-1 .. FX5d-4); gate `docs/inventory/gates/fx5-group.md` (round 2 pass). Commits `2be2a799` (FX5c), `040902e7`
(FX5d).

- Loss dialog keys (FX5c): one `clientUuid` per record kind (loss, move), each fixed while the dialog is open
  (`LossDialog.tsx:84`, `:195`), so a lost-answer retry returns the same record and a loss never reuses a move's key.
  Closing and reopening the dialog gives new keys. A 409 DUPLICATE shows the generic «Xəta baş verdi. Yenidən cəhd
  edin.», the dialog stays (`LossDialog.tsx:177-189`). Mock: a loss whose key another loss row used (a move, another
  planting) answers 409 DUPLICATE `details.field clientUuid`; a same-planting earlier loss with the key is replayed 201
  (`src/mocks/handlers/plantings.ts:935-946`).
- Season card «Mənfəət» (FX5d, owner Q385 a): a negative value is red (`--color-danger` #dc2626) like the Gəlir «Xalis
  marja» (F-9); 0 and positive stay green `#15803d` (P:1179) (`PlantingHistory.tsx:65-72`). The prototype is always
  green; the owner's data has no negative margin. Mock reach: Şamaxı e9 2024 margin −1 500 ₼
  (`src/mocks/plantings.ts:1582`, was 1 040 ₼). Gate measured «Mənfəət −1 500 ₼» rgb(220, 38, 38) for Menecer and Viewer
  at 1280 / 390 and in English.
