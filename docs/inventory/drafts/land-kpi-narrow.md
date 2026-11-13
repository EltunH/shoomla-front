# Inventory: land - KPI row at narrow desktop widths (follow-up F-B12-4)

Status: draft (2026-11-13, session 13, re-measured with the fixed `protoNav`; no code, awaiting gate round 1)
Gate: docs/inventory/gates/land-kpi-narrow.md
Scope: follow-up F-B12-4 (`task_plan.md`, F-B12-2 own live run): at 1024 the land KPI cards are 102 high against the
prototype's 94 and the ledger starts 8 px lower. Prototype: KPI cards P:10857-10861 (label «Ümumi ağac» P:10861). App:
src/features/land/components/LandKpis.tsx:48 (`land.kpi.capacity` «Ümumi ağac (tutum)», owner Q13).

## Live runs (2026-11-13)

`scripts/parity/s3-b12/kpi-row-1024.mjs proto|app [width] [login]` (prototype owner data QA-SEZON, app sezon@ «Sezon
Bağı»): KPI grid height, prototype / app. Sidebar 236 on both at every width from 820
(`scripts/parity/s3-b12/narrow-stack.mjs`).

| width       | grid h (proto / app) | note                                                                 |
| ----------- | -------------------- | -------------------------------------------------------------------- |
| 1280        | 88 / 88              | equal (B12a)                                                         |
| 1100        | 94 / 94              | equal                                                                |
| 1030        | 94 / 94              | equal                                                                |
| 965 .. 1025 | 94 / 102             | «Ümumi ağac» 2 lines against «Ümumi ağac (tutum)» 3 (1024: card 136) |
| 945 .. 960  | 108 / 108            | equal (the tenure split card is the tallest on both)                 |
| 940         | 108 / 122            | differs                                                              |
| 910 .. 935  | 112 / 122            | differs                                                              |
| 820 .. 905  | 122 / 122            | equal (820, 860, 900, 905)                                           |
| 390         | 294 / 294            | cards 88 / 88, equal                                                 |

The draft of 2026-11-12 had «820: 94 / 122, the shell»: that prototype run went through the old `protoNav` and
measured a collapsed sidebar. With the sidebar at 236 both sides are 122 at 820.

Card padding, value size and the gap are equal at every width; the only cause is the label text, which owner Q13
chose («keep Ağac (tutum)»). Q13 did not consider the wrap, so Q105 asks it (default a, keep).

At 820 the KPI grid starts at y 206 in the prototype against 190 in the app: the page header above it is 62 against
46, because the prototype has a third header button «İxrac» (audit LND-01, S3 B18, pending) that wraps the row. From
860 both start at y 190.

## Behaviour table

| id  | input / state                           | expected                                                                        | source       |
| --- | --------------------------------------- | ------------------------------------------------------------------------------- | ------------ |
| B-1 | about 910-940 and 965-1025 px, any role | KPI row as high as the prototype, or 8-14 px higher with the Q13 label (Q105 a) | P:10861, Q13 |
| B-2 | 820-905, 945-960 and 1030-1280 px       | equal to the prototype (measured)                                               | live         |

## Elements

| id  | element                                                      | prototype | status   | where / why (app)                                                        |
| --- | ------------------------------------------------------------ | --------- | -------- | ------------------------------------------------------------------------ |
| I-1 | KPI row height at about 910-940 and 965-1025 px (label wrap) | P:10861   | deferred | owner Q105 open, default a applied (keep the Q13 label); LandKpis.tsx:48 |
