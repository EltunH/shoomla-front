# Closeout: plantings-parcel-panel

Date: 2026-11-04
The owner stopped the gate loop after round 5 (owner 2026-11-04). Findings the report lists as fixed were checked
live by the gate; the three round 5 bugs are closed here with fix and test (each test red without its fix, green
with it, run 2026-11-04).
Result: closed

| id   | fix                                                           | test                                                            |
| ---- | ------------------------------------------------------------- | --------------------------------------------------------------- |
| G-1  | `ParcelPlantingPanel.tsx` border-view-border                  | gate round 3 live (rgb(191,219,254))                            |
| G-2  | `useLossBadge.ts` formatNumber                                | `plantingsPanel.test.tsx` «gate G-2 / G-5»                      |
| G-3  | `PlantingsView.tsx` `useMergedGroups` order                   | `plantingsPanel.test.tsx` «closeout G-14»                       |
| G-4  | `SeasonsPanel.tsx` maturity blur (1901–2199)                  | `plantingsPanel.test.tsx` «gate G-4»                            |
| G-5  | `PlantingsView.tsx` expanded ids on the screen                | `plantingsPanel.test.tsx` «gate G-2 / G-5»                      |
| G-6  | inventory row I-97 (n-a, Y-3)                                 | gate round 3                                                    |
| G-7  | `SeasonStrip.tsx` null without an open season                 | `plantingsPanel.test.tsx` «closeout G-7»                        |
| G-8  | inventory refs recomputed after the last code change          | gate round 5 (all refs checked)                                 |
| G-14 | `PlantingsView.tsx` groups in DOM order                       | `plantingsPanel.test.tsx` «closeout G-14»                       |
| G-17 | `useLandQueries.ts` allParcelsQueryOptions                    | `plantingsPanel.test.tsx` «round 3 G-17»                        |
| G-18 | `PlantingsView.tsx` empty / error states                      | `plantingsPanel.test.tsx` «round 3 G-18 / G-19», «round 4 G-24» |
| G-19 | `PlantingsView.tsx` «Kvartal tapılmadı.» on no match          | `plantingsPanel.test.tsx` «round 3 G-18 / G-19»                 |
| G-22 | `SeasonsPanel.tsx` no save when year and flag unchanged       | `plantingsPanel.test.tsx` «round 4 G-22»                        |
| G-25 | `SeasonsPanel.tsx` blur returns when the text is unchanged    | `plantingsPanel.test.tsx` «round 5 G-25»                        |
| G-26 | `PlantingsView.tsx` an orchard with a failed read is left out | `plantingsPanel.test.tsx` «round 5 G-26» (products, plantings)  |
| G-27 | `SeasonsPanel.tsx` input key includes `matureSource`          | `plantingsPanel.test.tsx` «round 5 G-27»                        |

Open nits: G-15 (tie order under a search, not reachable with the data), G-24 (each orchard's parcels read twice in
«Bütün bağlar»).
