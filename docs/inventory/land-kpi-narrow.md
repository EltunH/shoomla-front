# Inventory: land - KPI row at narrow desktop widths (follow-up F-B12-4)

Status: complete (2026-11-13, session 13; build `0a69932`, gate round 1 fail fixed `c1688b1`, round 2 pass)
Gate: docs/inventory/gates/land-kpi-narrow.md
Scope: follow-up F-B12-4 (`task_plan.md`, F-B12-2 own live run): at 1024 the land KPI cards are 102 high against the
prototype's 94 and the ledger starts 8 px lower. Prototype: KPI cards P:10857-10861 (label «Ümumi ağac» P:10861, value
`thou` P:8847). App: src/features/land/components/LandKpis.tsx:49 (`land.kpi.capacity` «Ümumi ağac (tutum)», owner
Q13).

## Live runs (2026-11-13, after the round 1 fixes)

The two sides hold different data (prototype QA-SEZON «156,3 ha», «74 640», «Mülkiyyət 83% · İcarə 17%»; app sezon@
«Sezon Bağı» «30,4 ha», «25 080», «Mülkiyyət 100% · İcarə 0%»), so the heights are compared on one text: the
prototype's values put into the app cards, the app keeping only its own label
(`scripts/parity/s3-b12/gate-narrow-kpi-text.mjs proto <w>` and
`app <w> "--values=;;156,3_ha;74_640;Mülkiyyət_83%_·_İcarə_17%"`). Sidebar 236 on both at every width from 820.

| width        | grid h (proto / app, equal texts) | note                                                                 |
| ------------ | --------------------------------- | -------------------------------------------------------------------- |
| 1280         | 88 / 88                           | equal (B12a)                                                         |
| 1028 .. 1100 | 94 / 94                           | equal                                                                |
| 963 .. 1026  | 94 / 102                          | «Ümumi ağac» 2 lines against «Ümumi ağac (tutum)» 3 (1024: card 136) |
| 945 .. 960   | 108 / 108                         | equal (the tenure split card is the tallest on both)                 |
| 940          | 108 / 108                         | equal                                                                |
| 910 .. 925   | 112 / 112                         | equal                                                                |
| 860 .. 905   | 122 / 122                         | equal                                                                |
| 820 .. 850   | 122 / 126                         | label 2 lines against 3, value 2 lines on both («74 640» wraps)      |
| 390          | 294 / 294                         | equal                                                                |

The bands above hold for a 5-digit tree count. With a 6-digit count the value wraps on both sides up to 905 px and
beyond, so the 4 px band (label 3 lines against 2) reaches there too: 126 against 122 at 860 and 905 (gate round 2
G-4).

With its own seed data the app row is 122 at 910-940 (prototype data: 112 / 108): the app caption «Mülkiyyət 100% ·
İcarə 0%» is longer and wraps to 3 lines there. That is the data, not the layout (gate G-1).

The draft of 2026-11-12 had «820: 94 / 122, the shell»: that prototype run went through the old `protoNav` and
measured a collapsed sidebar. The first draft of 2026-11-13 compared the two data sets directly and so named a wrong
band (910-940); corrected above.

At 820-859 the KPI grid starts at y 206 in the prototype against 190 in the app: the page header above it is 62
against 46, because the prototype has a third header button «İxrac» (audit LND-01, S3 B18, pending) that wraps the
row. From 860 both start at y 190.

## Behaviour table

| id  | input / state                                                                                                      | expected                                                                                                 | source          |
| --- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | --------------- |
| B-1 | about 820-855 and 961-1027 px, any role                                                                            | KPI row as high as the prototype (owner Q119 a label)                                                    | P:10861, Q119   |
| B-2 | 860-960 and 1028-1280 px, equal texts                                                                              | equal to the prototype (measured)                                                                        | live            |
| B-3 | tree count that does not fit its card on one line (5 digits: 820 to about 855 px; 6 digits: 820-905 px and beyond) | the thousands split by a breaking space: the value wraps to 2 lines inside the card, as in the prototype | P:8847, P:10861 |
| B-4 | tree count below 1000, or a wide card                                                                              | one line, no change                                                                                      | P:8847          |

Tests: `src/test/landKpiNarrow.test.tsx` (B-3, gate G-2; seen red before the code, 2026-11-13). Live B-3
(`gate-narrow-kpi-overflow.mjs app 820`): «25 080» 2 lines, 24.4 px inside the content box, like the prototype's
«74 640»; example value «124 640» also 2 lines inside. Before the fix the no-break space kept it on one line, 6.8 px
(5 digits) and 19.8 px (6 digits) past the content edge.

## Elements

| id  | element                                                                                                                                                                                | prototype       | status   | where / why (app)                                                                                                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I-1 | KPI row height at about 820-855 and 961-1027 px (label wrap): equal to the prototype with the shorter label «Ağac (tutum)» (owner Q105 c → Q119 a, `docs/inventory/land-kpi-label.md`) | P:10861         | deferred | Q119 (owner 2026-11-14 a); src/features/land/components/LandKpis.tsx:49                                                                                                     |
| I-2 | tree value: thousands split by a breaking space                                                                                                                                        | P:8847, P:10861 | built    | src/features/land/format.ts:13 (`treesBreakable`), src/features/land/components/LandKpis.tsx:50                                                                             |
| I-3 | KPI row y at 820-859 (page header 62 against 46, «İxrac»)                                                                                                                              | P:274-276       | n-a      | not an element of the KPI row: the header button «İxrac» is audit LND-01, planned as S3 B18 (`docs/inventory/drafts/A4-group-b-status.md`), where it gets its own inventory |

## Notes

- The no-break space of `formatNumber` elsewhere on the land screen (ledger rows, summaries) was accepted as a nit in
  docs/inventory/gates/land-row-groups.md G-6 and is not changed here; only the KPI value could run out of its card.
