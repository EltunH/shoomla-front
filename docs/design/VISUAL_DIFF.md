# Visual diff - app vs rendered prototype

Method (owner instruction 2026-10-27: the whole frontend must look like the prototype): the export
`agri FMS.dc.html` is served read-only on `http://127.0.0.1:8090` and compared with the app at 1280px and 390px;
sizes, colours and spacing are read from computed styles (Playwright `evaluate`), not estimated.

## Aligned (2026-10-27)

| Area                | What now matches                                                                                                                                                                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modals              | `.agri-modal-card`: 420px, 880px for content-rich modals from 960px, 34px / 26px padding, sticky header and button strip with `#eef2f7` hairlines, form buttons left (primary first, delete far right), confirm modals with icon tile, 16px title, no close button, buttons right |
| Form controls       | inputs 44px, 10px radius, 11px 13px, 13.5px; labels 12.5px/600 (modals) and 13px/600 (login, drawer); `(istəyə bağlı)` marker; grey label suffix hints                                                                                                                            |
| Registry form       | save disabled until a name is typed, plain create note, amber edit note with the prototype text                                                                                                                                                                                   |
| Registry detail     | 130px label column, «Balans — canlı», both actions on the right with icons                                                                                                                                                                                                        |
| Registry phone list | inline «Bölmə» select, plain search field, card line «kind · phone», bold «— hərəkət yoxdur», «Redaktə»                                                                                                                                                                           |
| Login               | no «remember me», spacing 28 / 16 / 14 / 22, centred footer, stats with 28px gaps                                                                                                                                                                                                 |
| Shell               | desktop panel toggle collapses the sidebar to an icon rail; Reyestr chevron folds the sub-sections; mobile menu without a close row; brand mark on phones                                                                                                                         |
| Land list           | orchard header with backend rollup, grey fruit headers, tenure badges, numbers 13px/600, lakes card                                                                                                                                                                               |
| Land detail         | module header kept, breadcrumb, prototype attribute order, in-card history, «Sil» / «Redaktə» buttons                                                                                                                                                                             |
| Land wizard         | 80vw drawer, 48px gutters, 4-step full-width stepper, step-1 grid Bağ / Meyvə, spacing, Suvarma / Mülkiyyət, label hints, first fruit preselected                                                                                                                                 |

## Shown disabled with a «tezliklə» hint (owner answer Q17, 2026-10-27)

One shared treatment, `src/shared/ui/ComingSoon.tsx`: the control is disabled, the wrapper adds a «Tezliklə» tooltip
and the same text for screen readers. Each turns live when its backend arrives.

| Where       | Element                                            | Waits for        |
| ----------- | -------------------------------------------------- | ---------------- |
| Top bar     | global search «Axtarış: müştəri, kvartal, sənəd №» | AN-25            |
| Top bar     | count badge on the bell (grey «–»)                 | AN-6             |
| Registry    | İmport (writers) and İxrac buttons                 | Q11 backend      |
| Land header | «Filtr» (sort finder)                              | L-35             |
| Land list   | terminology toggle above the KPI row               | L-36             |
| Land list   | «Bağ» and «Mülkiyyət / İcarə» KPI cards            | L-31             |
| Land detail | «Əkmə qeyd et»                                     | plantings, AN-19 |

## Remaining differences and why

| Where              | Prototype                                                              | App                                             | Reason                                                                                           |
| ------------------ | ---------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Top bar            | desktop / phone preview toggle                                         | not shown                                       | prototype-only tooling, excluded by the brief                                                    |
| Brand              | «agri» tile                                                            | Shoomla logo                                    | the brief: logo from the export's `brend/` folder; the prototype still shows the old placeholder |
| Registry sidebar   | İşçilər, Kataloq and other registry groups                             | only Tərəflər                                   | those registry tabs are not built yet                                                            |
| Registry detail    | «Mənbə», «Əlaqəli qeydlər — canlı»                                     | not shown                                       | need AN-3 (related records) and a source field                                                   |
| Land list          | «Meyvə · Sort» with variety band, fruit-group totals                   | fruit only, no group totals                     | need plantings overlay (AN-19) and group rollups (AN-22)                                         |
| Land detail        | Sortlar, Sıxlıq, Yaradan, per-row list                                 | not shown                                       | plantings module and AN-13 / AN-19 / L-27                                                        |
| Land wizard        | owner picker also for Mülkiyyət                                        | hidden for owned land                           | backend rejects an owner on OWNED (L-11)                                                         |
| Land wizard        | label preview «4-cü kvartal», density «~1515 ağac/ha», position select | «yeni kvartal», no density, appended at the end | the frontend must not compute them (L-6, L-21, L-32)                                             |
| Land wizard step 4 | trellis norm lines                                                     | note only                                       | materials module (L-43)                                                                          |
