# Visual diff - app vs rendered prototype

Method (owner instruction 2026-10-27: the whole frontend must look like the prototype): the export
`agri FMS.dc.html` is served read-only on `http://127.0.0.1:8090` and compared with the app at 1280px and 390px;
sizes, colours and spacing are read from computed styles (Playwright `evaluate`), not estimated.

## Aligned (2026-10-27)

| Area                | What now matches                                                                                                                                                                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modals              | `.agri-modal-card`: 420px, 880px for content-rich modals from 960px, 34px / 26px padding, sticky header and button strip with `#eef2f7` hairlines, form buttons left (primary first, delete far right), confirm modals with icon tile, 16px title, no close button, buttons right |
| Form controls       | modal inputs 44px, 10px radius, 11px 13px, 13.5px; login / drawer controls 14px, 9px radius, 40px (44px only on touch); selects without the desktop 44px floor; labels 12.5px/600 (modals) and 13px/600 (login, drawer); `(istəyə bağlı)` marker; grey label suffix hints         |
| Registry form       | save disabled until a name is typed, plain create note, amber edit note with the prototype text                                                                                                                                                                                   |
| Registry detail     | 130px label column, «Balans — canlı», both actions on the right with icons                                                                                                                                                                                                        |
| Registry phone list | inline «Bölmə» select, plain search field, card line «kind · phone», bold «— hərəkət yoxdur», «Redaktə»                                                                                                                                                                           |
| Login               | no «remember me», spacing 28 / 16 / 14 / 22, centred footer, stats with 28px gaps                                                                                                                                                                                                 |
| Shell               | desktop panel toggle collapses the sidebar to an icon rail; Reyestr chevron folds the sub-sections; mobile menu without a close row; brand mark on phones                                                                                                                         |
| Land list           | orchard header with backend rollup, grey fruit headers, tenure badges, numbers 13px/600, lakes card                                                                                                                                                                               |
| Land detail         | module header kept, breadcrumb, prototype attribute order, in-card history, «Sil» / «Redaktə» buttons                                                                                                                                                                             |
| Land wizard         | 80vw drawer, 48px gutters, 4-step full-width stepper, step-1 grid Bağ / Meyvə, spacing, Suvarma / Mülkiyyət, label hints, first fruit preselected                                                                                                                                 |

## Typography and second pass (2026-10-27, later)

The app never loaded Inter (it fell back to Segoe UI) and inherited Tailwind's 1.5 line height, while the prototype
renders Inter 400-700 with `line-height: normal`. Now: self-hosted Inter (`@fontsource-variable/inter`), `html`
line height normal, then every screen below was re-measured. Text positions match to 0-1.5px unless noted.

| Area            | What now matches                                                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Shell           | 9px slate scrollbars, 30px top-bar gutter, 212px toggle + logo block, 32px orchard switcher on desktop, 44px Reyestr nav row, 14px logout gaps |
| Page header     | phone actions 10px padding, primary takes the double share (prototype content-box buttons reproduced with a 28px basis)                        |
| Land list       | KPI gap 12, 15px icons, 87.6px cards; ledger header 11px padding with `#f8fafc`; group rows with `#e5eaf0` lines and 9px gap; lakes card       |
| Land phone list | no outer panel; orchard header, group headers and cards with the prototype margins, inline chevron                                             |
| Land detail     | 13px breadcrumb with «›»; title and actions in one wrapping row; 12px actions; rows card spans two grid rows; two-column attributes on phones  |
| Land wizard     | step-1 hint box, stepper, 12px grid gap, 40px inputs and 42px selects                                                                          |
| Login / forgot  | EN 13px/600, paragraph 18px / 1.6, footer 22px; forgot form 18 / 6 / 26 / 22px; centred «sent» state                                           |
| Registry table  | 20px cell padding, 12px header padding                                                                                                         |
| Modals          | confirm body 12px under the header and 20px above the buttons; footer buttons stretch to the tallest; textarea line height 1.5                 |
| Archive dialog  | 880px, 38px amber tile, orange caution box, 44px «İmtina» / «Arxivə göndər»; «Səbəb» shown disabled (see below)                                |

## Shown disabled with a «tezliklə» hint (owner answer Q17, 2026-10-27)

One shared treatment, `src/shared/ui/ComingSoon.tsx`: the control is disabled, the wrapper adds a «Tezliklə» tooltip
and the same text for screen readers. Each turns live when its backend arrives.

| Where       | Element                                            | Waits for      |
| ----------- | -------------------------------------------------- | -------------- |
| Top bar     | global search «Axtarış: müştəri, kvartal, sənəd №» | AN-25          |
| Top bar     | count badge on the bell (grey «–»)                 | AN-6           |
| Registry    | İmport (writers) and İxrac buttons                 | Q11 backend    |
| Land header | «Filtr» (sort finder)                              | L-35           |
| Land list   | terminology toggle above the KPI row               | L-36           |
| Land list   | «Bağ» and «Mülkiyyət / İcarə» KPI cards            | L-31           |
| Archive     | «Səbəb» field                                      | L-24, AN-17    |
| Plantings   | KPI row (Əkili sahə, Ağac, Bu sezon yığım)         | AN-29, AN-30   |
| Plantings   | list status chip and yield cells                   | AN-30, AN-44   |
| Plantings   | «Cərgə xəritəsi» tab                               | AN-19          |
| Plantings   | «Sil» on a planting                                | AN-39, Q18     |
| Plantings   | drawer «Yeni əkin» mode, loss «köçürmə»            | AN-32, AN-36   |
| Field work  | header İmport / İxrac                              | S6:186, S6:197 |
| Field work  | «Davamiyyət tabeli» tab, Baxış only                | backend read   |

## Remaining differences and why

| Where                                                  | Prototype                                                                                                                  | App                                                                                        | Reason                                                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Top bar                                                | desktop / phone preview toggle                                                                                             | not shown                                                                                  | prototype-only tooling, excluded by the brief                                                    |
| Brand                                                  | «agri» tile                                                                                                                | Shoomla logo                                                                               | the brief: logo from the export's `brend/` folder; the prototype still shows the old placeholder |
| Registry sidebar                                       | İşçilər, Kataloq and other registry groups                                                                                 | only Tərəflər                                                                              | those registry tabs are not built yet                                                            |
| Registry detail                                        | «Mənbə», «Əlaqəli qeydlər — canlı»                                                                                         | not shown                                                                                  | need AN-3 (related records) and a source field                                                   |
| Land list                                              | «Meyvə · Sort» with variety band, fruit-group totals                                                                       | fruit only, no group totals                                                                | need plantings overlay (AN-19) and group rollups (AN-22)                                         |
| Land detail                                            | Sıxlıq, Yaradan, per-row list                                                                                              | not shown                                                                                  | plantings module and AN-13 / AN-19 / L-27                                                        |
| Land wizard                                            | owner picker also for Mülkiyyət                                                                                            | hidden for owned land                                                                      | backend rejects an owner on OWNED (L-11)                                                         |
| Land wizard                                            | label preview «4-cü kvartal», density «~1515 ağac/ha», position select                                                     | «yeni kvartal», no density, appended at the end                                            | the frontend must not compute them (L-6, L-21, L-32)                                             |
| Land wizard step 4                                     | trellis norm lines                                                                                                         | note only                                                                                  | materials module (L-43)                                                                          |
| Archive dialog                                         | title «Kvartalı arxivə göndər?», linked-record count                                                                       | «Arxivə göndərilsin?», effect text                                                         | the accusative of a tenant term cannot be built safely; the count needs AN-17                    |
| Registry delete                                        | «Heç bir qeyddə istifadə olunmayıb» usage line                                                                             | not shown                                                                                  | needs AN-3 (usage / related records)                                                             |
| Land phone cards                                       | variety band between title and figures                                                                                     | figures right under the title                                                              | plantings overlay (AN-19)                                                                        |
| 404 / placeholders                                     | no counterpart (every module is built in the prototype)                                                                    | own pages                                                                                  | nothing to compare against                                                                       |
| Plantings list                                         | «3,88 ha» + «5 880 ağac» per parcel                                                                                        | area only                                                                                  | live trees per parcel need a backend rollup (AN-13, AN-29)                                       |
| Plantings panel                                        | sort colour squares, stage chip and life bar, «Sahə» per planting                                                          | not shown                                                                                  | AN-40 (colour), AN-28 (stage), AN-27 (area)                                                      |
| Plantings drawer                                       | live calculation, row strip, pre-save R-15 banners, «sort/tarix fərqləndir»                                                | server answer after submit, one variety per save                                           | AN-26 (dry run), AN-19; multi-variety save is one POST per variety (P-11)                        |
| Plantings Tarixçə                                      | per-season yield / income cards                                                                                            | losses only                                                                                | per-planting seasons were dropped by the backend (P-38)                                          |
| Sezonlar panel                                         | status «açıq · N/M sort bitdi» / «bağlamağa hazır», PƏNCƏRƏ and STATUS values, row click opens the sort window             | «açıq», «—» cells, rows not clickable                                                      | per-variety «yığım bitdi» and windows are not in the backend (AN-43)                             |
| Sezonlar panel                                         | «Kvartallar (N) · …» maturity list with year inputs                                                                        | not shown                                                                                  | maturity year and owner override are not in the backend (AN-44)                                  |
| Sezonlar archive                                       | «bağladı: who · when», «səbəb: …», «məxrəc şübhəli»                                                                        | range + «bağlı» only; «Mayaya bax» «tezliklə»                                              | who / why live in the audit (AN-42); the maya page is the finance module                         |
| Close season F7                                        | 5-item checklist before submit                                                                                             | warnings after the first submit (422 R-07a-checks)                                         | checks are the backend's (AN-46); the prototype computes them in JS                              |
| Replant F5                                             | «maksimum N» under the count, blocked state before submit                                                                  | no maximum; blocked state after the 409                                                    | free space has no read field (AN-31, AN-47)                                                      |
| Sezonlar on phone                                      | same six-column grid at 390px (checked 2026-10-27)                                                                         | same grid; long figures wrap inside their cell                                             | prototype values are «0 kq»; real figures would run into the next column                         |
| Field work drawer                                      | search-as-you-type pickers (category, parcel, task) with «+ Yeni …» add rows                                               | native selects, no inline catalogue add                                                    | registry writes from the drawer are not in scope; same control height and radius                 |
| Field work drawer                                      | rate prefilled 25, Yadda saxla greyed until valid                                                                          | catalogue rate as dark placeholder, errors after submit                                    | an untouched rate is sent as no override (catalogue rate, PF F-d); repo forms validate on submit |
| Field work drawer                                      | day-over attendance row with a reason, recommendation banner                                                               | not shown (machinery, driver and re-entry banner built in 15e / 15f)                       | N2 is a hard 422 (F-27); recommendations need the agronomy module (AN-75)                        |
| Complete F2                                            | «Plan qədər» fill (legacy plan quantity only, A3 - the contract has none)                                                  | not shown (water, motor-hours, fuel and the gates built in 15e / 15f)                      | no contract field                                                                                |
| Cursor (all screens)                                   | pointer on buttons; selects keep the default arrow                                                                         | pointer on buttons, selects, checkboxes and their labels; not-allowed when disabled        | owner request 2026-10-28                                                                         |
| Piece pay (checked 1280, 2026-10-28)                   | plan rate per task, unit «₼ / ağac», «Tamamlamada»; complete rows -> trees, crew / per-worker split, «İŞ HAQQI (İŞƏ GÖRƏ)» | same layout and figures (2100 ağac, 420 ₼)                                                 | -                                                                                                |
| Piece pay                                              | «0,2 ₼», «2100 ağac»                                                                                                       | «0,20 ₼», «2 100 ağac»                                                                     | shared number format (two decimals, thousands space)                                             |
| Piece pay, Operator                                    | «İşə görə» open to every planner                                                                                           | disabled with a hint for roles without money read                                          | the rate is money, the backend forbids the Operator a rate (3.6.4-rate); Q24                     |
| Piece pay rows                                         | rows text «1-2 4-6»                                                                                                        | same parser; a wrong token falls back to the estimate with the warning, like the prototype | -                                                                                                |
| Complete F2 materials (checked 1280 / 390, 2026-10-28) | modal 880px from 960px, «MATERİAL SƏRFİ», «DOZA YOXLAMASI»                                                                 | same order, sizes and colours; modal was 430px before (fixed)                              | -                                                                                                |
| Complete F2 materials                                  | search-as-you-type batch picker «material axtar…»                                                                          | native select, same height and radius                                                      | same choice as the plan drawer pickers                                                           |
| Complete F2 materials                                  | batch stock «2,5 L»                                                                                                        | «2,50 L»                                                                                   | shared `formatNumber` keeps two decimals everywhere                                              |
| Complete F2 materials                                  | per-line error under the seeded empty line from the start                                                                  | error after submit or for a typed value                                                    | a red line on an untouched form; the gate box already explains it                                |
| Complete F2 materials                                  | default line: the recommendation's product, then a spray / fertiliser category, then FIFO                                  | first batch of the backend list (FIFO)                                                     | agronomy recommendations are 15f; no category on the batch read (AN-61)                          |
| Complete F2 dose                                       | drum L × tank count «Yaz» suggestion; per-tank amount below 1 L in ml                                                      | not shown; per-tank in the material unit                                                   | needs the sprayer tank from machinery (15e); no unit conversion in the frontend                  |
| Complete F2 dose                                       | deviation text «bu sahəyə tövsiyə ilə … lazımdır»                                                                          | «… norma ilə …»                                                                            | without a recommendation the figure is the label norm (recommendations are 15f)                  |
| Complete F2 «Fertiqasiya» task                         | no «Materialsız tamamla» for the system Fertiqasiya type                                                                   | allowed with a reason                                                                      | irrigation is 15e; the backend has no such rule yet                                              |
| Journal (checked 1280 / 390, 2026-10-27)               | same card, filters, column widths, sticky actions                                                                          | same; text search is a client filter on the loaded range                                   | the backend has no text search (F-20)                                                            |
| Attendance F5                                          | «0 daimi işçi · günəmuzd 0 nəfər» (sum of typed counts), searchable picker list stays open under the input                 | «N daimi işçi · M günəmuzd sətri», picker opens on focus                                   | owner rule: no frontend sums; the saved day shows the backend record                             |
| Attendance sheet                                       | staff note mentions drivers from machinery lines                                                                           | drivers not mentioned                                                                      | machinery is a later sub-phase (15e)                                                             |
| Attendance (checked 1280 / 390, 2026-10-27)            | today card, month row, 3 cards, F5 at 880px                                                                                | same; staff rows wrap on a phone                                                           | the prototype row does not wrap and pushes the page wider with real names                        |

## Field work 15e-1 (machinery, fuel)

| Where                     | Prototype                                                                                                          | App                                                                                                                 | Why                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Plan drawer busy banner   | one sentence for machine and implement together (P:13981)                                                          | one sentence per busy unit                                                                                          | the backend answers per unit (AN-65); joining them would be frontend counting |
| Motor-hours in the detail | «6.5 m/saat»                                                                                                       | «6,50 m/saat»                                                                                                       | shared `formatNumber` always shows two decimals (same as «2,50 L»)            |
| Driver vs monthly staff   | driver removed from the monthly names only at the moment of picking; can be added back and counted twice (P:13955) | the driver is left out of the line names, head count and request while driving, and returns when the driver changes | no double counting (S6:179)                                                   |
| Driver pay box, Operator  | amount and rate shown                                                                                              | not shown (the day-done note is)                                                                                    | Q27 revised: no money for roles without money read (PF F-12)                  |

## Field work 15e-3 (irrigation water)

| Where                                  | Prototype                                                                                                           | App                                                                    | Why                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------- |
| Water volume                           | m³ tail in the journal, m³ input in the detail edit for a lake without a pump, pump calc line (P:7739, P:4502-4505) | hours only                                                             | owner N5 note (P:4827), Q26         |
| Detail «Yadda saxla»                   | greyed until valid (#cbd5e1)                                                                                        | enabled, validates on submit; disabled only while lakes load or saving | repo rule: errors after submit      |
| Correction of a lake no longer offered | silently shows another lake                                                                                         | keeps the stored lake as «{ad} (artıq seçilə bilmir)»                  | no silent re-targeting of the water |

## Field work 15f-1 (season gates)

Measured 2026-10-29 at 1280 / 390 on Sİ-024 (Fuji harvest): «yığım bitdi» box 12.5px/600 lh 1.5 `#92400e`, padding
11px 13px, radius 10, `#fffbeb` / `#fde68a`; window box 12.5px/400 lh 1.55 with a 15px icon - as P:4875-4877. No
horizontal scroll at 390.

| Difference                                                                          | Why                                                                                            |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Gap above each gate box is the form's 14px, not the prototype's 10px / 13px margins | the modal body is a flex column with one gap (same as the other 15e blocks)                    |
| The missing reason shows under its field and on «Qeyd», the button is not greyed    | repo convention for every complete gate (norm, dose): errors on the field after submit         |
| The prototype shows no gate seeds                                                   | the boxes were measured against the prototype markup, rendered with mock data (Sİ-024, Sİ-025) |

## Field work 15f-2 (PHI)

Measured 2026-10-29: journal chip 10.5px/700, padding 2px 8px, radius 6, `#fffbeb` / `#b45309` / `#fde68a` (resolved:
`#f8fafc` / `#64748b` / `#e2e8f0`, 600); complete box 12px/600 lh 1.5, padding 10px 12px, radius 10, reason input 44px,
padding 0 10px, radius 8, 13px, 8px under the box; detail block at 390 wraps the button under the text - as
P:1364, P:4484-4491, P:4858-4860.

| Difference                                                                                                                     | Why                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Block mode (423 `R-30`) has its own box text «PHI BLOKU: …» and no input                                                       | the prototype has no block mode (owner 18.10); text proposed, AN-72 |
| The detail text is built from the stored fields (preparation, spray day, safe day, reason), not the prototype's stored message | the backend stores fields, not a message (AN-72)                    |
| Resolution time shows the date only                                                                                            | the backend sends an instant; the app formats dates as DD.MM.YYYY   |

## Confirmations (owner rule 2026-10-29)

Owner: «ümumiyyətlə ləğv, silmək, geri al falan təsdiqlə olmalıdır». Where the prototype acts in one click, the app
asks first through the shared `ConfirmDialog` (cannot be dismissed while the request runs).

| Action                             | Prototype                | App                                                                            |
| ---------------------------------- | ------------------------ | ------------------------------------------------------------------------------ |
| PHI «Geri al» (detail)             | undoes at once (P:15130) | red confirm «{Sİ-№} — PHI həlli geri alınsın?», names the reason being removed |
| Archive «Geri qaytar» (land)       | restores at once         | green confirm ««{kvartal}» arxivdən qaytarılsın?»                              |
| Party active switch off (registry) | toggles at once          | red confirm ««{ad}» deaktiv edilsin?»; switching on stays one click            |

## Field work 15f-3 (re-entry / wash)

Measured 2026-10-29: plan drawer banner 11.5px lh 1.5, padding 9px 11px, radius 9, gap 7, `#fffbeb` / `#fde68a` /
`#92400e`, 14px `shield-alert`, before the green info note - as P:5271. The complete box is the PHI box (P:4858-4860).

| Difference                                                                                                       | Why                                                                                     |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Re-entry has its own reason, flag and detail line; no «PHI» chip, filter or «Partiya həll edildi» on these lines | the prototype stores it as PHI (P:14856, P:15060) - Q33                                 |
| The plan banner lists completed sprays only                                                                      | planned sprays come from linked recommendations, which need the agronomy module (AN-75) |
| Fertigation lines get no wash warning                                                                            | they apply a preparation themselves (spray / fertiliser exclusion, P:14842)             |

## Field work 15f-4 (agronomy)

Measured 2026-10-29 on Sİ-031: box padding 10px 12px, radius 10, amber; text 12px/600 lh 1.5 with a 14px `leaf`, gap
7; reason input inside the box, 44px, padding 0 10px, radius 8, 13px, 8px below the text - as P:4771-4775. Placed after
the dose check, before piece pay.

| Difference                                                                                      | Why                                                                                           |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Only the «differs from the recommendation» case asks; a spray without a recommendation does not | nothing can link a recommendation without the agronomy module, so every spray would ask (Q34) |
| The recommendation's dose does not replace the label norm in the dose check                     | needs recommendations as data (AN-75)                                                         |
| The stored reason shows as a line in the work detail                                            | the prototype shows it on the recommendation card (P:11687), which is the agronomy module     |

## Materials 16c (tab «Anbar»)

Measured 2026-10-29 with a scratch `@playwright/test` chromium script (MCP browser locked), prototype seed vs app mock
(Sahib, Quba Bağı), positions and computed styles. At 1280: category card 237 × 96, padding 12px 14px, radius 12, 5px
`#0ea5e9` left accent, label 13px/700 at x 327 / y 214, value 15px/700 at y 265; value strip 984 × 43, padding 12px
16px; state card 318.7 × 64, padding 14px 16px, count 20px/700 at x 887.4; search bar 38px, padding 10px 14px, input
13px; group header 63px, padding 14px 20px, gap 11, label 14.5px/600; material row 44px, padding 13px 20px, name
13.5px/600 at x 315, total 14px/700 in a 120px column at x 1109; batch line 35px, padding 9px 20px 9px 48px, label
12.5px `#475569`, qty 13px/600; foot note 67.5px, padding 14px 18px - all equal to P:2867-2968. At 390: the same
sizes, every grid one column (card 362 × 86, state card 64, strip 81), no horizontal scroll (scrollWidth 390).

| Difference                                                                                                                               | Why                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| One line per batch «MA-№ · tarix» under a material, not merged «yer» rows                                                                | owner Q40 (a); the backend returns batches                                                                                          |
| «{N} yer» counts the lines shown (batches, disposal lines, field places); no «{N} qeyd» chip in the search bar, no group count in search | S3 B9a: the lines are backend rows, the count is their number; the chip and a searched group count would be frontend counts (AN-80) |
| A search keeps a matching material with all its lines and the backend total (also «Sahədə işlək», S3 B9a)                                | the prototype re-sums the matching records (P:10130, P:10307-10308), which would be frontend math                                   |
| Unpriced banner without «Toplu qiymət ver» (banner 42px, prototype 57px with the button)                                                 | the bulk price modal is 16f                                                                                                         |
| No «Transfer» / «Sayım» on Anbarda rows (rows 44px, prototype 53px with the buttons)                                                     | stocktake 16g, transfer 16h (MATERIALS_SPEC 8.2)                                                                                    |
| «Sahədə işlək» built in S3 B9a (owner Q42 a): card, group, field and tree rows from the backend                                          | AN-87 mocked                                                                                                                        |
| Texnika / Aqreqat cards disabled («Tezliklə»), figures shown                                                                             | the machinery mirror V2 (P:2880-2897) is in no sub-phase yet                                                                        |
| Disposal lines show the disposal value in the price column                                                                               | a disposal row has a FIFO value, not a unit price (PMt:44)                                                                          |
| Batch line background `#f8fafc` (`canvas`), prototype `#fafdfb`                                                                          | near-duplicate neutral collapsed into the scale (Design System)                                                                     |
| «Bütün bağlar»: one row per farm and material, farm name in the «yer» slot (11.5px `#94a3b8`)                                            | owner Q47 b, AN-92; the prototype merges by name across farms                                                                       |
| Empty search shows «Axtarışa uyğun material tapılmadı.»                                                                                  | the prototype shows nothing under the search bar                                                                                    |
| Phone header buttons 38px, prototype 36px (2px lower content from y 205)                                                                 | shared `PageHeader` from 16b, not touched here                                                                                      |

## Materials 16d (purchase drawer)

Compared 2026-10-29 in the Playwright browser at 1280 and 390, prototype seed vs app mock (Sahib, Quba Bağı): drawer
840px, field order, labels, the `mkSel` search pickers (owner correction: no native selects), add rows, grey save
until complete, «0 ₼» cost, kassa line.

| Difference                                                               | Why                                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| No «Vəziyyət» select and its hint                                        | owner Q41 (a): every purchase lands «Anbarda»                      |
| No «Beh» field on a credit purchase                                      | 16i (AN-83, backend MVP-2)                                         |
| «Xərc» shows «—» for the 300 ms until a new preview answer               | the amount is the backend's (AN-81); a stale figure is never shown |
| Price required for Nağd / Köçürmə / Nisyə (save grey without it)         | owner Q44 (a), backend 422                                         |
| Material and worker «+ Yeni … (tam forma)» rows disabled with «tezliklə» | registry catalogue tab and staff module not built (Q17)            |
| Focused picker input has the green focus border                          | repo-wide control focus style (accessibility)                      |

## Materials 16g (stocktake modal, row buttons)

Compared 2026-10-29 in Playwright Chromium at 1280 and 390 (cloud session: the prototype's unpkg scripts were served
from the npm packages of the same versions), prototype seed vs app mock (Sahib, Quba Bağı). Modal geometry, empty and
with a shortage typed, matches to the pixel at 1280 (card 880 x 354 / 421, every label, input, box, note and button at
the same offsets) and vertically at 390. Row buttons «Transfer» / «Sayım»: same size, padding, radius, colours and 12px
gap; at 390 the row total now shrinks like the prototype's (`width:120px` without `flex:none`).

| Difference                                                         | Why                                                                                    |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| «Fiziki sayım» is a text input with a decimal keyboard, no spinner | the app's decimal comma; a number input drops «7,5» (same as the bulk price inputs)    |
| Difference box shows «—» for the 300 ms until a new preview answer | the difference is the backend's (AN-85); a stale figure is never shown                 |
| «Transfer» disabled with «tezliklə»                                | transfer is 16h, backend not built (AN-86, Q17)                                        |
| Card side padding 24px at 390 (prototype 22px)                     | shared Modal padding on phones, all modals                                             |
| Name text runs under the row buttons on a phone                    | the prototype does the same (name `min-width:0`, buttons `flex:none`), kept for parity |
| A 409 shows a red callout «Bu arada anbar qalığı dəyişib…»         | the prototype never re-checks the stock (PMt:45 deviation note); text (inferred)       |

## Field work cancel modal (re-check 2026-10-30)

The prototype card (P:6058-6077) has five or more children, so from 960px it is 880px wide like the stocktake card;
the meta line «Sİ-№ · iş · kvartal · briqada» sits 8px under the header line at 12.5px, not as an 11px header
description; the reason label is 12px, the input 38px (13.5px, padding 10px 12px); «Ləğv et» stays grey until the
reason has 3+ characters (`fwcOk`, P:14633). All four fixed (Modal `narrowWide`). The prototype seed has no pending
line, so the app was measured against the markup values (header 26 + 49, meta +8, label +27, input +21, buttons
+27 after the note). Not built: the green «Səhər götürülən materialların hamısı anbara geri qaytarılacaq.» box
(P:6065) - the backend spends materials at completion only, so a pending line has none.

## Finance 17b (header, sub-tab strip) and page-header buttons on phones

Compared 2026-10-30 at 1280 and 390 (Sahib, Quba Bağı, tab Gəlir): title, subtitle, «İxrac» / «Yeni gəlir», the four
daily tabs, «Daha çox ▾» and the «Dövr kilidi» chip at the same coordinates and sizes; content starts right under the
strip (204 / 239 px) like the prototype's first card. The strip scrolls sideways on a phone (chip off-screen), as in
the prototype.

Fixed on the way (all page headers, measured at 390 on Maliyyə, Materiallar, Sahə işləri, Reyestr, Bağlar): the
prototype's İmport / İxrac buttons keep their own width and 36px height (8px 14px padding on every width), only the
primary takes the free width (`flex:2`, P:8457); land «Filtr» grows with it. `PageHeader` had grown every action and
`size="page"` made the exports 38px - both now match on all five pages.

| Difference                                           | Why                                                           |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Sub-tab bodies show «Bu bölmə tezliklə…»             | 17c-17s build them one by one (FINANCE_SPEC 8)                |
| Header primary and the lock chip disabled «tezliklə» | forms and the lock modal come with their sub-phases (17f-17n) |
| «İxrac» disabled «tezliklə»                          | finance export is not built in the backend (AN-115)           |
| Tabs are buttons with `aria-pressed`, not divs       | keyboard and screen-reader access; same look                  |

## Finance 17c (Kassa: kassa cards, cashbook, movement detail)

Compared 2026-10-30 at 1280 and 390 (Sahib, Quba Bağı). Kassa card (236 x 183 at 1280, 362 x 161 at 390), its
lines, «Kassanı say», the cashbook header, search and the nine kind chips sit at the same offsets as the prototype
(card to cashbook 214 / 192 px, header to chips 89 / 135 px). The prototype demo has no movements, so the table was
checked against its markup values.

| Difference                                                       | Why                                                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| No section cards / «Bu gün» / balances above the kassa cards yet | 17d builds them with their totals (AN-102..AN-104), so cards and lists read one source      |
| Cashbook table scrolls sideways on a phone (min 520px)           | PATTERNS 4: tables scroll; the prototype's `overflow:hidden` card would cut the amounts off |
| «Kassanı say» disabled «tezliklə»                                | kassa count is 17o (AN-101)                                                                 |
| Rows dim while a new search / chip answer is loading             | the previous answer stays on screen (keepPreviousData); dimming says it is not the new one  |
| Opening shows as «Açılış qalığı · KS-001» in the book            | backend `OPENING` (Q52); the prototype has no opening operation                             |

## Finance 17d (Kassa balance sections)

Compared 2026-10-30 at 1280 and 390: section card labels, the «Bu gün» cards and their notes at the prototype's
coordinates (cards top-aligned like the prototype's divs). Differences: inter-farm cards and sections «tezliklə»
(AN-102, 17o; the prototype shows 0 ₼); «Ödə» / «Ödəniş al» «tezliklə» until 17e; the worker schedule chip does not
cycle yet (AN-103); open sale lines in the party detail do not open the sale detail yet (17j).

## Finance 17e (payment modal F5, payment void F7)

Compared 2026-10-30 at 1280 and 390 (Sahib, Quba Bağı; the prototype seeded with one credit expense MS-002 1 200 ₼ of
Box Pak MMC and one ÖD-001 receipt). Payment card 880 x 555 at 1280 (350 x 674 at 390), title, intro, breakdown row
and «Seç», the six fields, the persons note and both buttons at the prototype's offsets (inputs 400 x 38 / 145 x 38).
Void card 880 x 285 at 1280, 350 x 300 at 390, meta, text, textarea and buttons equal.

| Difference                                                         | Why                                                                                    |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Persons start empty; the prototype fills Sahib's own name          | the mock owner is not an employee of the farm (persons come from `/employees`, AN-116) |
| Kassa is always the payee's farm, no farm select in «Bütün bağlar» | paying from another farm's kassa is an inter-farm debt (not built, AN-102)             |
| One receipt with `targets[]`; the prototype writes one per record  | backend AC-4 / owner §24 Q2 a                                                          |
| No «Ödəniş al» on a crew the farm overpaid                         | no wage collect endpoint (AN-118)                                                      |
| Void «spent cash» block shows after the 409, not before            | the pre-check is a backend figure (AN-93); the 409 carries the live kassa              |
| 2px wider side padding at 390                                      | shared Modal phone padding (24px) against the cards' inline 22px; same on every modal  |

## Finance 17f (kassa drawer F4, KS void)

Compared 2026-10-30 at 1280 and 390 (Sahib, Quba Bağı) for «Bağlararası köçürmə», «Mədaxil (digər)» and «Məxaric
(digər)»: drawer 700 x 900 at 1280, full width at 390; every label and control at the prototype's offsets (±1px at
1280, equal at 390; the prototype's blocks sit 19px apart from 768px up and 15px on a phone, measured).

| Difference                                                    | Why                                                                                 |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| «Digər bağ» line shows «—» until a farm is picked             | the prototype writes «— · qalıq 0 ₼», a balance of no farm                          |
| Fifth operation «Açılış qalığı» while the kassa has none      | Q52 a: backend `OPENING` once per farm (AN-106)                                     |
| × on KS rows of the cashbook                                  | Q53 a; the void modal says the operation leaves the journal (it is not kept struck) |
| Payer / receiver picker lists the kassa farm's people only    | R-26 / F-6: the person who hands over or takes the cash works at that kassa         |
| Overdraft and the spent-cash void block come from the backend | R-01 is a backend figure (AN-96, AN-119)                                            |

## Finance 17g (Məsrəf read, record detail F6, void F7)

Compared 2026-10-30 at 1280 and 390 (Sahib, Quba Bağı; the prototype seeded with MS-001 paid, MS-002 nisyə Box Pak
MMC, MS-006 void): «Ümumi məsrəf» card, «Aylıq maaşlar», «Veriləcəklər», the filter bar and the table headers at the
prototype's offsets and sizes (equal at 1280; the salary card's button 35px with `leading-[normal]`); the record detail
880 x 566 at 1280 and 350 x 611 at 390, every line equal; the void modal equal at 1280, the known 2px phone padding of
the shared Modal at 390. Heights below the strip differ with the data (the mock has more debts and rows).

| Difference                                                                   | Why                                                                                                               |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Two cards «Ödəniləsilər» + «Bütün məsrəflər», not one card per category      | the prototype itself since 13.07 (P:9020-9034, owner); FINANCE_SPEC 2.2 item 5 still describes the older layout   |
| Category filter lists the registry EXPENSE categories                        | the prototype lists the categories that have rows; the backend filter takes `categoryId` (one name of every farm) |
| Phone: the action column stays pinned on the right                           | the prototype's `main table{display:block}` rule (P:63) unpins it by accident; the column is `sticky` by design   |
| «Veriləcəklər» chip wraps on a phone when it would overflow                  | mobile-first rule: no horizontal overflow; a chip that fits looks the same                                        |
| «Maaş hesabla» / «İşçi əlavə et» disabled «tezliklə»                         | F10 is 17m; the employee registry is not built                                                                    |
| «TARİXİ DÜZƏLT» date shown disabled «tezliklə»                               | no endpoint (AN-108, D-19)                                                                                        |
| A paid-on debt's void is blocked from the row state; touched batch on answer | the prototype checks both before; the backend answers 423 `3.9.5-named` / R-13 (AN-93)                            |
| Placeholder of the filter search lighter                                     | the shared `Input` placeholder colour (`subtle`)                                                                  |

## Finance 17h (Məsrəf drawer F2)

Compared 2026-10-30 with screenshots at 1280 and 390 (Sahib, Quba Bağı; height 1500 so the whole drawer shows) in four
states: whole farm, «Kvartal üzrə bölgü», «Veriləcək (borc)» and an amount over the kassa. Title, labels, the Bağ /
Tarix, Kateqoriya / Tərəf, scope and payment rows, the split line card, «+ Kvartal əlavə et», CƏMİ, the persons row,
the overdraft box with «Sahibkar qoyuluşu yaz (mədaxil)» and the footer are at the prototype's offsets, widths and
font sizes at both widths (blocks 19px apart from 768px up, 15px on a phone, as the kassa drawer). The payment row is
`1fr 1fr` like the prototype: on a phone the three segments keep their width and the kassa box narrows (with Tailwind's
`grid-cols-2` «Köhnə qeyd» slid under the kassa box). The kassa figure differs with the data (mock 12 500 ₼).

| Difference                                                        | Why                                                                                                   |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| «Texnika» select shows in Quba Bağı                               | the prototype seed has no machines (`xcMachHas` false); the mock farm has two; same markup otherwise  |
| Machines are the farm's own                                       | the prototype lists every farm's; the backend answers 422 `3.8.5-machine` for another farm's (S8:201) |
| No product-group line («Bütün alma bağı»)                         | backend lines carry a `parcelId` (PFn:78); a group target has no field                                |
| No «Göndərməyə / Lota bağla»                                      | shipments and lots are iteration 2 (AN-111, AN-112)                                                   |
| CƏMİ, the row-range and variety × rows errors from the preview    | C13 and R-05 are backend checks (AN-96); the save sends the preview's Σ as the amount                 |
| Late-season amber from the preview's `lateSeasons`; note required | R-07f gate (S8:210); the note is sent as `lateReason` too, the prototype appended it to the note      |
| «+ Yeni kateqoriya əlavə et…» disabled «tezliklə»                 | the registry finance category form is not built                                                       |
| «Sahibkar qoyuluşu yaz» swaps to the kassa drawer as a cash in    | as the prototype (the expense form closes); the shortfall is the preview's `overdraft.shortfall`      |

## Materials 16h (transfer modal)

Compared 2026-10-29 in the same Playwright script at 1280 and 390, prototype seed (Parsinka, unpriced) vs app mock
(Topaz, two priced batches): card 880px at 1280, field grid, labels with their grey suffixes, locked «Haradan» box,
native «Haraya» select, «mövcud» hint, search pickers 36px, split box, «Dəyər», debt line, unpriced box, note, the
lighter grey «Transfer et»; text nodes within 0-5px.

| Difference                                                                 | Why                                                                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Split box, value and debt hidden for the 300 ms until the preview answers  | the figures are the backend's (AN-86); a stale figure is never shown      |
| The over-stock error appears only once the preview says `insufficient`     | whether the quantity fits is the backend's answer, not a frontend compare |
| «mövcud» shows the preview's `availableMilli` once it answered             | the live figure after a 409 re-read                                       |
| A material missing from the receiving catalogue gives an error on «Haraya» | the prototype has no per-farm catalogue; text (inferred), AN-86           |
| Phone: quantity and date columns 145 / 145px (prototype 142 / 152)         | the prototype's date input widens its column by its own min width         |
| Picker «+ Yeni işçi … (tam forma)» row disabled with «tezliklə»            | staff module not built (Q17), as in the purchase drawer                   |

## Materials 16i (beh, payer list)

Checked 2026-10-29 with a Playwright screenshot of the purchase drawer at 1280 (credit, beh over the amount); the beh
field uses the same label, optional marker, input and hint as the due-date field measured in 16d, under it like the
prototype (P:5098).

| Difference                                                                      | Why                                                                     |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Beh error shows as the field error (12px, red input wash), no `alert-circle`    | shared `Field` error style, as the due-date error                       |
| Beh error appears once the preview answers the typed beh                        | the checks are the backend's (AN-83); no frontend comparison of amounts |
| «Ödəyən» lists only people the backend marks `canPayOut`; the user is not added | persons are employees (AN-91); the prototype also lists system users    |

## Finance 17i (Sərmayə)

Compared with the prototype at 1280px and 390px: cards, filter bar, table head and the F3 drawer sit at the same
positions (measured). Rows in the table were not compared one by one: the prototype list was empty at login.

| Difference                                                     | Why                                                                           |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Filter status list always holds «köhnə qeyd (ödəniş izlənmir)» | the prototype shows it when such a row exists; the option list is static here |
| «Daha N göstər» past 100 rows                                  | the backend pages; the prototype lists every row                              |
| «İlkin sərmayə» input is text with a decimal keyboard          | a number input drops «1,2» (the app decimal comma), as every money field      |
| Clearing a recorded «İlkin sərmayə» asks in `ConfirmDialog`    | owner rule 2026-10-29                                                         |
| «+ Yeni kateqoriya» is «tezliklə»                              | the category form belongs to the registry, as in the Məsrəf drawer            |

## Finance 17j (Gəlir)

Compared at 1280px: summary, filter bar and table head sit at the same positions; columns differ by the 9px of the
app's page scrollbar (the prototype's demo page is shorter). 390px: no page overflow, sections 353px wide.

| Difference                                                          | Why                                                        |
| ------------------------------------------------------------------- | ---------------------------------------------------------- |
| «Ödəniş» and «Status» filters list every value                      | the prototype builds them from the rows; the backend pages |
| «Daha N göstər» past 100 sales                                      | the backend pages; the prototype lists every row           |
| Rows with a sold product under its number only; no `LT-` lot number | lots come with 17r                                         |

## Finance 17k (Gəlir drawer)

Compared at 1280px with an empty form: every control sits on the same box after the İxrac segment and reminder input
fixes. Filled states (PHI box, due date, beh, destination) were not compared with the prototype. 390px not measured.

| Difference                                            | Why                                                |
| ----------------------------------------------------- | -------------------------------------------------- |
| No «Öz yığımı / Lotdan» block and no lot lines        | lots come with 17r (AN-111)                        |
| Tara toggle disabled, «tezliklə»                      | tara is not built (AN-90, Q17)                     |
| «+ Yeni gəlir kateqoriyası…» disabled option          | the category form belongs to the registry          |
| Text inputs with a decimal keyboard for kq, ₼ and beh | a number input drops «1,2» (the app decimal comma) |

## Finance 17l-1 (Maya)

The prototype shows its empty state on this data, so the tables follow its markup and styles; rows were not measured
side by side. 390px not measured.

| Difference                                    | Why                                                      |
| --------------------------------------------- | -------------------------------------------------------- |
| No archive-season chip or «Cari sezona qayıt» | the archive view is set from Əkmələr, not built here yet |

## Finance 17l-2 (Xərc-izahat)

Filter controls and the empty card measured against the prototype at 1280: same sizes. Filled rows, bars and the line
detail follow its markup: the prototype has no data here. 390px: no side scroll, not compared side by side.

| Difference                                                  | Why                                                                                |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| «Tam qeydə bax» hidden on a line without a financial record | the prototype jumps to Texnika, Materiallar or a work record; the source is AN-124 |
| A failed bars read shows an error card                      | the prototype has no server call here                                              |

## Finance 17l-3 (attention, forecast)

Forecast column widths measured at 1280: same as the prototype. Its Maya data is empty, so filled cells and the attention
rows follow its markup. 390px: no side scroll, not compared side by side.

| Difference                           | Why                                                            |
| ------------------------------------ | -------------------------------------------------------------- |
| Emptying a saved forecast asks first | clearing a recorded figure is a delete (owner rule 2026-10-29) |
| Fields disabled for read-only roles  | the backend refuses them; the prototype has no role check here |
| A failed preview says «hesablanmadı» | the prototype computes locally                                 |

## Finance 17m (salary F10)

The prototype demo has no monthly staff, so its modal cannot be opened: built from its markup, not measured.

| Difference                                     | Why                                                         |
| ---------------------------------------------- | ----------------------------------------------------------- |
| «Maaş hesabla» disabled in «Bütün bağlar»      | one run is one farm (S8:214), the payer is checked per farm |
| «İndi ödənilən» capped at salary minus advance | S8:214; the prototype caps at the salary                    |
| Row wraps at 390                               | the name fell under the amount                              |
| «+ İşçi əlavə et» disabled, «tezliklə»         | comes with the employee registry                            |

## Finance 17q-1 (Göndərmələr)

Prototype demo has no sales: header, stat tiles, tabs, season select, search and table heads measured equal at 1280
(title, tiles 10px 13px, tabs 44px 8px 14px, select 13px/600, search 12.5px, th 11px); rows from the markup. 390: no
side scroll.

| Difference                         | Why                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| No header subtitle on Göndərmələr  | the rendered prototype has none: its map entry comes after the Maliyyə line (P:8556) |
| Season = sale year in the mock     | the crop season of the sale comes from the backend (AN-112)                          |
| No «Qayıtmayan tara» part in costs | tara is AN-90, lots AN-111                                                           |

## Finance 17q-2 (partiya kartı, close / reopen)

Prototype demo has no sales, so the card cannot be opened there: built from its markup (P:3391-3426, P:4360-4375),
checked by screenshot at 1280 and 390.

| Difference                                          | Why                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| Card table scrolls sideways on a phone              | five fixed-width columns (P:3394-3399) overlapped at 390                 |
| Close / reopen ask through the shared ConfirmDialog | owner rule 2026-10-29: every undo / restore through it («Ləğv et», icon) |
| Reminder days editable by writers only              | Baxış is read-only; the prototype has no role check there                |
| No «+ Xərc əlavə et» yet                            | comes with 17q-3 (expense links)                                         |

## Finance S3 B8b (load card lot rows, 2026-11-11)

| Difference                                            | Why                                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Card row kq grouped («1 500 kq»), prototype «1500 kq» | `formatKg` groups thousands app-wide (OQ-15); the card keeps kq, not tons, as its rows did |

## Finance 17q-3 (shipment cost links)

Prototype demo has no sales, so the drawer cannot be opened with a link there: built from its markup (P:5890-5903),
checked by screenshot at 1280 and 390 (no side scroll).

| Difference                              | Why                                                                   |
| --------------------------------------- | --------------------------------------------------------------------- |
| Weight split text waits for the preview | the shares are the backend's (AN-112), not a frontend formula         |
| Chip shows «…» until its load is read   | «silinmiş/ləğvli qeyd» only once both reads answered without the load |
| No «Lota bağla»                         | lots come with 17r (AN-111)                                           |

## Finance 17r-1 (Saxlama lotları list, lot card)

Prototype demo has no lots: bar, search, chips, count and note measured equal at 1280 and 390 (same boxes, no header
subtitle); rows and the lot card from the markup (P:1919-1930, P:4250-4323).

| Difference                                  | Why                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| Lot card tables scroll sideways on a phone  | fixed-width columns (P:4268-4292) overlap at 390, like the load card     |
| «+ Xərc əlavə et» disabled, «tezliklə»      | the lot link of the Məsrəf drawer is 17r-3                               |
| Tab strip does not scroll to the active tab | `FinanceTabs` (17b) starts at the left on a phone; the prototype scrolls |

## Finance 17r-2 («Yeni saxlama lotu»)

Measured with the prototype modal open at 1280 and 390: card 880 / 350 px, source segment 405×44 / 150×44, date and
farm 400×40 (149 / 142 on a phone), place segment 196×35, «Lotu yarat» 104×39 - equal within 1px.

| Difference                                                         | Why                                                          |
| ------------------------------------------------------------------ | ------------------------------------------------------------ |
| Card height on a phone is the shared Modal's                       | `max-h: 100vh − 40px` (shared Modal) vs the prototype's 85vh |
| Free remainder, total, old date, purchase sum wait for the preview | backend figures (AN-111), not frontend sums                  |
| Seller: quick add only                                             | the full supplier form is the registry's (shown «tezliklə»)  |

## Finance 17r-3a (lot close / reopen)

Prototype demo has no lots: the confirms follow the markup (P:4376-4410).

| Difference                                          | Why                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| Close / reopen ask through the shared ConfirmDialog | owner rule 2026-10-29 («Ləğv et», tile icon); prototype card 440px |
| «LT-n · məhsul» is the first body line              | ConfirmDialog has no subtitle slot                                 |
