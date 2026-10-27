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
| Plantings   | «İdarə et ›» seasons panel                         | iteration 2    |
| Plantings   | «Cərgə xəritəsi» tab                               | AN-19          |
| Plantings   | «Sil» on a planting                                | AN-39, Q18     |
| Plantings   | drawer «Yeni əkin» mode, loss «köçürmə»            | AN-32, AN-36   |
| Field work  | header İmport / İxrac                              | S6:186, S6:197 |
| Field work  | «Davamiyyət tabeli» tab                            | iteration 2    |
| Field work  | plan drawer «İşə görə» pay mode                    | AN-53          |

## Remaining differences and why

| Where                                       | Prototype                                                                                                      | App                                                      | Reason                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Top bar                                     | desktop / phone preview toggle                                                                                 | not shown                                                | prototype-only tooling, excluded by the brief                                                    |
| Brand                                       | «agri» tile                                                                                                    | Shoomla logo                                             | the brief: logo from the export's `brend/` folder; the prototype still shows the old placeholder |
| Registry sidebar                            | İşçilər, Kataloq and other registry groups                                                                     | only Tərəflər                                            | those registry tabs are not built yet                                                            |
| Registry detail                             | «Mənbə», «Əlaqəli qeydlər — canlı»                                                                             | not shown                                                | need AN-3 (related records) and a source field                                                   |
| Land list                                   | «Meyvə · Sort» with variety band, fruit-group totals                                                           | fruit only, no group totals                              | need plantings overlay (AN-19) and group rollups (AN-22)                                         |
| Land detail                                 | Sıxlıq, Yaradan, per-row list                                                                                  | not shown                                                | plantings module and AN-13 / AN-19 / L-27                                                        |
| Land wizard                                 | owner picker also for Mülkiyyət                                                                                | hidden for owned land                                    | backend rejects an owner on OWNED (L-11)                                                         |
| Land wizard                                 | label preview «4-cü kvartal», density «~1515 ağac/ha», position select                                         | «yeni kvartal», no density, appended at the end          | the frontend must not compute them (L-6, L-21, L-32)                                             |
| Land wizard step 4                          | trellis norm lines                                                                                             | note only                                                | materials module (L-43)                                                                          |
| Archive dialog                              | title «Kvartalı arxivə göndər?», linked-record count                                                           | «Arxivə göndərilsin?», effect text                       | the accusative of a tenant term cannot be built safely; the count needs AN-17                    |
| Registry delete                             | «Heç bir qeyddə istifadə olunmayıb» usage line                                                                 | not shown                                                | needs AN-3 (usage / related records)                                                             |
| Land phone cards                            | variety band between title and figures                                                                         | figures right under the title                            | plantings overlay (AN-19)                                                                        |
| 404 / placeholders                          | no counterpart (every module is built in the prototype)                                                        | own pages                                                | nothing to compare against                                                                       |
| Plantings list                              | «3,88 ha» + «5 880 ağac» per parcel                                                                            | area only                                                | live trees per parcel need a backend rollup (AN-13, AN-29)                                       |
| Plantings panel                             | sort colour squares, stage chip and life bar, «Sahə» per planting                                              | not shown                                                | AN-40 (colour), AN-28 (stage), AN-27 (area)                                                      |
| Plantings drawer                            | live calculation, row strip, pre-save R-15 banners, «sort/tarix fərqləndir»                                    | server answer after submit, one variety per save         | AN-26 (dry run), AN-19; multi-variety save is one POST per variety (P-11)                        |
| Plantings Tarixçə                           | per-season yield / income cards                                                                                | losses only                                              | per-planting seasons were dropped by the backend (P-38)                                          |
| Sezonlar panel                              | status «açıq · N/M sort bitdi» / «bağlamağa hazır», PƏNCƏRƏ and STATUS values, row click opens the sort window | «açıq», «—» cells, rows not clickable                    | per-variety «yığım bitdi» and windows are not in the backend (AN-43)                             |
| Sezonlar panel                              | «Kvartallar (N) · …» maturity list with year inputs                                                            | not shown                                                | maturity year and owner override are not in the backend (AN-44)                                  |
| Sezonlar archive                            | «bağladı: who · when», «səbəb: …», «məxrəc şübhəli»                                                            | range + «bağlı» only; «Mayaya bax» «tezliklə»            | who / why live in the audit (AN-42); the maya page is the finance module                         |
| Close season F7                             | 5-item checklist before submit                                                                                 | warnings after the first submit (422 R-07a-checks)       | checks are the backend's (AN-46); the prototype computes them in JS                              |
| Replant F5                                  | «maksimum N» under the count, blocked state before submit                                                      | no maximum; blocked state after the 409                  | free space has no read field (AN-31, AN-47)                                                      |
| Sezonlar on phone                           | same six-column grid at 390px (checked 2026-10-27)                                                             | same grid; long figures wrap inside their cell           | prototype values are «0 kq»; real figures would run into the next column                         |
| Field work drawer                           | search-as-you-type pickers (category, parcel, task) with «+ Yeni …» add rows                                   | native selects, no inline catalogue add                  | registry writes from the drawer are not in scope; same control height and radius                 |
| Field work drawer                           | rate prefilled 25, Yadda saxla greyed until valid                                                              | catalogue rate as dark placeholder, errors after submit  | an untouched rate is sent as no override (catalogue rate, PF F-d); repo forms validate on submit |
| Field work drawer                           | machinery / driver / day-over attendance rows, agronomy and PHI banners                                        | not shown                                                | branches w5a/w5b, N2 is a hard 422 (F-27), PHI not built (iteration 2)                           |
| Complete F2                                 | «Plan qədər» / «tam ölçü» fill, material lines with batch, dose check, irrigation hours, motor-hours, fuel     | measured fact only; «Materialsız tamamla» + reason       | no plan quantity or geometry read (AN-54); materials and dose are iteration 2                    |
| Journal (checked 1280 / 390, 2026-10-27)    | same card, filters, column widths, sticky actions                                                              | same; text search is a client filter on the loaded range | the backend has no text search (F-20)                                                            |
| Attendance F5                               | «0 daimi işçi · günəmuzd 0 nəfər» (sum of typed counts), searchable picker list stays open under the input     | «N daimi işçi · M günəmuzd sətri», picker opens on focus | owner rule: no frontend sums; the saved day shows the backend record                             |
| Attendance sheet                            | staff note mentions drivers from machinery lines                                                               | drivers not mentioned                                    | machinery is a later sub-phase (15e)                                                             |
| Attendance (checked 1280 / 390, 2026-10-27) | today card, month row, 3 cards, F5 at 880px                                                                    | same; staff rows wrap on a phone                         | the prototype row does not wrap and pushes the page wider with real names                        |
