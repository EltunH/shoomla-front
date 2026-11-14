# Inventory: land - a shorter KPI tree label (owner Q105 c)

Status: draft
Scope: owner answer Q105 c (`MORNING_QUESTIONS.md` «Owner answers 2026-11-14»): a shorter label for the KPI card «Ümumi
ağac (tutum)», so the KPI row is not 4 / 8 px higher than the prototype at about 820-855 and 961-1027 px. The owner
wrote no label: proposal «Ağac (tutum)» (az) and «Trees (capacity)» (en), to confirm in the question file
`docs/questions/fw19-owner-answers.md` before it is built. The hint (`land.capacityHint`) stays.
Prototype: P:10861 label «Ümumi ağac»; KPI card P:10855-10862.
Maps: `wiki/prototype/Land Orchards Logic.md` (KPI row).
Gate: docs/inventory/gates/fw19-owner-answers.md
API: none.

## Live runs (2026-11-14)

- `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b12/kpi-row-1024.mjs proto 1000` / `app 1000` / `840` / `1280`
  (`scripts/parity/s3-fw19/out/kpi-{proto,app-before}-{840,1000,1280}.txt`): at 1000 the prototype grid is h 94 with
  «Ümumi ağac» h28; the app before is h 102 with «Ümumi ağac (tutum)» h42.

## Elements

| id  | element                                                                              | prototype | status | ref                                            |
| --- | ------------------------------------------------------------------------------------ | --------- | ------ | ---------------------------------------------- |
| I-1 | KPI label az «Ağac (tutum)» (proposal, owner to confirm)                             | P:10861   | built  | src/shared/i18n/locales/az.json:258 (to build) |
| I-2 | KPI label en «Trees (capacity)» (proposal)                                           | P:10861   | built  | src/shared/i18n/locales/en.json:258 (to build) |
| I-3 | the hint on the card stays («Tutum — cərgə uzunluğu …»)                              | -         | built  | src/features/land/components/LandKpis.tsx:54   |
| I-4 | the KPI row height equals the prototype's at 840, 1000, 1280 (label at most 2 lines) | P:10855   | built  | src/features/land/components/LandKpis.tsx:50   |
| I-5 | the ledger column header «Ağac (tutum)» unchanged                                    | -         | built  | src/shared/i18n/locales/az.json:269            |

## Behaviour table

| id  | input / state | expected                                 | source |
| --- | ------------- | ---------------------------------------- | ------ |
| B-1 | az, any width | card label «Ağac (tutum)»                | Q105 c |
| B-2 | en            | card label «Trees (capacity)»            | Q105 c |
| B-3 | 1000 px       | KPI grid height 94 (prototype 94)        | live   |
| B-4 | 840 px        | KPI grid height equal to the prototype's | live   |
