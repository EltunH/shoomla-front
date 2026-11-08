# Inventory: field work - a spray without material on a recommendation-linked line asks one reason (owner Q38 b)

Status: in_progress
Prototype: P:4794 / P:14940 («Materialsız tamamla», `cMatGateOk`) and P:4857-4862 / P:15094-15103 (recommendation diff,
`agDiff`): two reasons. `MORNING_QUESTIONS.md` Q38 cites P:14756 / P:14913-14916; P:14913 is the batch picker text
(map §2), so the lines here come from `wiki/prototype/Field Work Complete Materials Logic.md` §2 and §6.
Owner answer: Q38 b (2026-11-08, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»): the no-material reason also covers
the recommendation diff

Scope: the «Tamamla» dialog of a spray linked to an agronomist recommendation, completed with «Materialsız tamamla».
Today it asks the no-material reason and the recommendation-diff reason (AN-75). After: only the no-material reason;
the backend stores the diff with that reason (`agronomy.reason` = the no-material reason), so the audit keeps it. Not
here: a spray with material that differs from the recommendation (the diff reason stays), the NO_RECOMMENDATION case
(Q34 a, later with the agronomy module).

Logic source: `wiki/prototype/Field Work Complete Materials Logic.md`. Code: `CompleteDialog.tsx` (agronomy box),
mock `src/mocks/handlers/fieldWork.ts` (complete rule, agronomy gate). AN-75 gets the rule.

Decision on form (owner answered «one reason», the form is the builder's): with «Materialsız tamamla» ticked the
recommendation-diff box and its reason are not shown; the box returns when the tick is cleared.

| id  | element                                                                         | prototype                | status   | ref | gap         |
| --- | ------------------------------------------------------------------------------- | ------------------------ | -------- | --- | ----------- |
| I-1 | «Materialsız tamamla» + reason on a linked spray: no diff box, saves            | P:14940, P:15094 (two)   | building |     | owner Q38 b |
| I-2 | Mock complete: no material + no-material reason ≥ 3 → no `agronomyReason` asked | P:15094-15103            | building |     | AN-75       |
| I-3 | Stored entry: the diff kept with the no-material reason (detail shows it)       | P:15094-15103 (`agDiff`) | building |     | audit kept  |
| I-4 | Material that differs from the recommendation: the diff reason still asked      | P:15094-15103            | built    |     | must stay   |
| I-5 | Tick cleared again: the diff box returns while no material line is given        | -                        | building |     | form state  |

## Behaviour table

| row     | input / action                                                                              | expected result                                           | source        | test |
| ------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------- | ---- |
| for I-1 | linked spray, tick «Materialsız tamamla», reason «Dərman birbaşa sahəyə gəlib», İşi tamamla | saved; no recommendation-diff reason field shown          | Q38 b         |      |
| for I-1 | same, no-material reason empty                                                              | the no-material error only (one field)                    | P:14940       |      |
| for I-2 | API complete: no materials, noMaterialReason ok, agronomyReason absent                      | 200                                                       | Q38 b         |      |
| for I-2 | API complete: no materials, noMaterialReason absent                                         | 422 `noMaterialReason`                                    | P:14940       |      |
| for I-3 | the saved line's detail                                                                     | the recommendation diff shown with the no-material reason | P:15094-15103 |      |
| for I-4 | linked spray with another preparation than recommended, no reason                           | 422 / field `agronomyReason` as today                     | P:15094-15103 |      |
| for I-5 | tick, untick                                                                                | the diff box back, its reason asked again                 | -             |      |
