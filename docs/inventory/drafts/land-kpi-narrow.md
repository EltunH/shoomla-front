# Inventory: land - KPI row between 960 and 1030 px (follow-up F-B12-4)

Status: draft (2026-11-12, session 12, both sides measured live while the F-B12-3 gate ran; no code)
Gate: docs/inventory/gates/land-kpi-narrow.md
Scope: follow-up F-B12-4 (`task_plan.md`, F-B12-2 own live run): at 1024 the land KPI cards are 102 high against the
prototype's 94 and the ledger starts 8 px lower. Prototype: KPI cards P:10857-10861 (label «Ümumi ağac» P:10861). App:
src/features/land/components/LandKpis.tsx:48 (`land.kpi.capacity` «Ümumi ağac (tutum)», owner Q13).

## Live runs

`scripts/parity/s3-b12/kpi-row-1024.mjs proto|app [width] [login]` (prototype owner data QA-SEZON, app sezon@ «Sezon
Bağı»): KPI grid height, prototype / app.

| width | grid h (proto / app) | tallest label (proto / app)                          | note                                         |
| ----- | -------------------- | ---------------------------------------------------- | -------------------------------------------- |
| 1280  | 88 / 88              | 14 / 14                                              | equal (B12a)                                 |
| 1100  | 94 / 94              | -                                                    | equal                                        |
| 1030  | 94 / 94              | -                                                    | equal                                        |
| 1024  | 94 / 102             | «Ümumi ağac» 28 / «Ümumi ağac (tutum)» 42 (136 card) | 3 lines against 2                            |
| 970   | 94 / 102             | -                                                    | differs                                      |
| 960   | 108 / 108            | 28 / 42, tenure split taller on both                 | equal                                        |
| 820   | 94 / 122             | 28 / 42 (card 129.6 / 95.2)                          | the shell, F-B12-5 (sidebar 524 against 696) |
| 390   | 294 / 294            | 14 / 28 (card 175)                                   | cards 88 / 88, equal                         |

Card padding, value size and the gap are equal at every width; the only cause is the label text, which owner Q13
chose («keep Ağac (tutum)»). Q13 did not consider the wrap, so Q105 asks it (default a, keep).

## Behaviour table

| id  | input / state         | expected                                                               | source       |
| --- | --------------------- | ---------------------------------------------------------------------- | ------------ |
| B-1 | 970-1020 px, any role | KPI row 94 high like the prototype, or 102 with the Q13 label (Q105 a) | P:10861, Q13 |
| B-2 | 960 and 1030-1280 px  | equal to the prototype (measured)                                      | live         |

## Elements

| id  | element                                    | prototype | status   | where / why (app)                                                        |
| --- | ------------------------------------------ | --------- | -------- | ------------------------------------------------------------------------ |
| I-1 | KPI row height at 970-1020 px (label wrap) | P:10861   | deferred | owner Q105 open, default a applied (keep the Q13 label); LandKpis.tsx:48 |
