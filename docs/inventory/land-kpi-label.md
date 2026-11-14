# Inventory: land - a shorter KPI tree label (owner Q105 c)

Status: complete
Tests: `src/test/landKpiNarrow.test.tsx` «Q119 a …» (1, red first; «gate G-2» now picks the KPI label outside the table, the ledger header has the same words).
Own live run: `node scripts/parity/s3-b12/kpi-row-1024.mjs app 840|850|1000|1024|1280` (`out/kpi-app-after-*.txt`) against `… proto` (`out/kpi-proto-*.txt`): grid h 122 / 122 / 94 / 94 / 88 on both sides; label «Ağac (tutum)» h28, at 1280 h14. Candidates measured before the owner chose: `scripts/parity/s3-fw19/kpi-label-candidates.mjs` (`out/kpi-label-candidates.txt`).
Scope: owner answer Q105 c (`MORNING_QUESTIONS.md` «Owner answers 2026-11-14»): a shorter label for the KPI card «Ümumi
ağac (tutum)», so the KPI row is not 4 / 8 px higher than the prototype at about 820-855 and 961-1027 px. The owner
wrote no label at first; it chose «Ağac (tutum)» (az) / «Trees (capacity)» (en) as Q119 a in the question file
`docs/questions/fw19-owner-answers.md` after the candidates were measured. The hint (`land.capacityHint`) stays.
Prototype: P:10861 label «Ümumi ağac»; KPI card P:10855-10862.
Maps: `wiki/prototype/Land Orchards Logic.md` (KPI row).
Gate: docs/inventory/gates/fw19-owner-answers.md
API: none.

## Live runs (2026-11-14)

- `SHOOMLA_OWNER_DATA=… node scripts/parity/s3-b12/kpi-row-1024.mjs proto 1000` / `app 1000` / `840` / `1280`
  (`scripts/parity/s3-fw19/out/kpi-{proto,app-before}-{840,1000,1280}.txt`): at 1000 the prototype grid is h 94 with
  «Ümumi ağac» h28; the app before is h 102 with «Ümumi ağac (tutum)» h42.

## Elements

| id  | element                                                                                         | prototype               | status   | ref                                                            |
| --- | ----------------------------------------------------------------------------------------------- | ----------------------- | -------- | -------------------------------------------------------------- |
| I-1 | KPI label az «Ağac (tutum)» (owner Q119 a; the prototype word is «Ümumi ağac»)                  | P:10861                 | deferred | Q119 (owner 2026-11-14 a); src/shared/i18n/locales/az.json:258 |
| I-2 | KPI label en «Trees (capacity)»                                                                 | P:10861                 | deferred | Q119 (owner 2026-11-14 a); src/shared/i18n/locales/en.json:258 |
| I-3 | the hint on the card stays («Tutum — cərgə uzunluğu …»)                                         | P:10857-10862 (no hint) | built    | src/features/land/components/LandKpis.tsx:54                   |
| I-4 | the KPI row height equals the prototype's at 840, 850, 1000, 1024, 1280 (label at most 2 lines) | P:10855                 | built    | src/features/land/components/LandKpis.tsx:52                   |
| I-5 | the ledger column header «Ağac (tutum)» unchanged                                               | P:780 («Ağac»)          | built    | src/shared/i18n/locales/az.json:269                            |

## Behaviour table

| id  | input / state  | expected                            | source |
| --- | -------------- | ----------------------------------- | ------ |
| B-1 | az, any width  | card label «Ağac (tutum)»           | Q105 c |
| B-2 | en             | card label «Trees (capacity)»       | Q105 c |
| B-3 | 1000 / 1024 px | KPI grid height 94 (prototype 94)   | live   |
| B-4 | 840 / 850 px   | KPI grid height 122 (prototype 122) | live   |
