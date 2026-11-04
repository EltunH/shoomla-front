# Closeout: plantings-parcel-panel

Date: 2026-11-04
Round 2 (last) left risks open; each is closed here with its fix and test (PARITY_GATE «Round limit» point 3).
Result: closed

| id   | fix                                                                                                                                              | test                                                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| G-1  | src/features/plantings/components/ParcelPlantingPanel.tsx:391 (border-view-border, #bfdbfe)                                                      | gate round 2 measured rgb(191,219,254) at 1280 / 390                                                                                     |
| G-2  | src/features/plantings/hooks/useLossBadge.ts:11 (formatNumber)                                                                                   | src/test/plantingsPanel.test.tsx «gate G-2 / G-5: the loss badge groups thousands; an open card stays open across tabs»                  |
| G-3  | src/features/plantings/components/PlantingsView.tsx:283 (product-first groups)                                                                   | src/test/plantingsPanel.test.tsx «closeout G-14: «Bütün bağlar» groups are product first in the DOM, so Tab follows the screen»          |
| G-4  | src/features/plantings/components/SeasonsPanel.tsx:246 (1901–2199 kept, else automatic; toast)                                                   | src/test/plantingsPanel.test.tsx «gate G-4: clearing the maturity year goes back to automatic, with the toast»                           |
| G-5  | src/features/plantings/components/PlantingsView.tsx:323 (open cards kept by the screen)                                                          | src/test/plantingsPanel.test.tsx «gate G-2 / G-5: …an open card stays open across tabs»                                                  |
| G-6  | docs/inventory/plantings-parcel-panel.md row I-97 (n-a, Y-3)                                                                                     | doc only; checked in gate round 2                                                                                                        |
| G-7  | src/features/plantings/components/SeasonStrip.tsx:61 (null without an open season)                                                               | src/test/plantingsPanel.test.tsx «closeout G-7: without an open season the strip and «İdarə et ›» are hidden» (MSW override: no seasons) |
| G-8  | docs/inventory/plantings-parcel-panel.md: every built ref recomputed from its element in the code after the last code change; I-56 fixed by hand | ref audit: each built ref's line read back (unmapped rows I-56, I-91, I-92, I-96, I-98 checked), `npm run guards`                        |
| G-14 | src/features/plantings/components/PlantingsView.tsx:283 (DOM order product first; CSS order removed)                                             | src/test/plantingsPanel.test.tsx «closeout G-14: …» (heading order in the DOM)                                                           |

Open nits (listed, not blocking): G-10..G-13 fixed in round 1; G-15 orchard order within one product follows the farm
list (equal with the mock data); G-16 rows I-96..I-98 sit after the «Roles» table. G-9 is owner question OQ-25 (I-94
deferred).
