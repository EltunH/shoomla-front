# Inventory: field work - a spray without material on a recommendation-linked line asks one reason (owner Q38 b)

Status: complete
Gate: docs/inventory/gates/fieldwork-no-material-one-reason.md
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

| id  | element                                                                         | prototype                                 | status | ref                                                       | gap         |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------- | ------ | --------------------------------------------------------- | ----------- |
| I-1 | «Materialsız tamamla» + reason on a linked spray: no diff box, saves            | P:14940, P:15094 (two)                    | built  | src/features/field-work/components/CompleteDialog.tsx:411 | owner Q38 b |
| I-2 | Mock complete: no material + no-material reason ≥ 3 → no `agronomyReason` asked | P:15094-15103                             | built  | src/mocks/handlers/fieldWork.ts:1102                      | AN-75       |
| I-3 | Stored entry: the diff kept with the no-material reason (detail shows it)       | P:15094-15103 (`agDiff`)                  | built  | src/mocks/handlers/fieldWork.ts:1238                      | audit kept  |
| I-4 | Material that differs from the recommendation: the diff reason still asked      | P:15094-15103                             | built  | src/mocks/handlers/fieldWork.ts:1104                      | must stay   |
| I-5 | Tick cleared again: the diff box returns while no material line is given        | P:4794 (the «Materialsız tamamla» toggle) | built  | src/features/field-work/components/CompleteDialog.tsx:412 | form state  |

## Behaviour table

| row     | input / action                                                                              | expected result                                           | source        | test                                                                                                 |
| ------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------- |
| for I-1 | linked spray, tick «Materialsız tamamla», reason «Dərman birbaşa sahəyə gəlib», İşi tamamla | saved; no recommendation-diff reason field shown          | Q38 b         | Q38 b: a spray without material asks only the no-material reason …                                   |
| for I-1 | same, no-material reason empty                                                              | the no-material error only (one field)                    | P:14940       | Q38 b: a spray without material asks only the no-material reason …                                   |
| for I-2 | API complete: no materials, noMaterialReason ok, agronomyReason absent                      | 200                                                       | Q38 b         | Q38 b: the API takes a no-material spray with one reason …                                           |
| for I-2 | API complete: no materials, noMaterialReason absent                                         | 422 `noMaterialReason`                                    | P:14940       | Q38 b: the API takes a no-material spray with one reason …                                           |
| for I-3 | the saved line's detail                                                                     | the recommendation diff shown with the no-material reason | P:15094-15103 | Q38 b: a spray without material … (detail «Tövsiyə AQ-001 ilə fərq — səbəb: …»)                      |
| for I-4 | linked spray with another preparation than recommended, no reason                           | 422 / field `agronomyReason` as today                     | P:15094-15103 | a spray that differs from its recommendation asks a reason …; a 422 on the agronomy reason … (Bordo) |
| for I-5 | tick, untick                                                                                | the diff box back, its reason asked again                 | -             | live: scripts/parity/s2/no-material.mjs (untick brings the box back)                                 |

Tests: `src/test/fieldWork.test.tsx` «Q38 b: a spray without material asks only the no-material reason …» (replaces «the
agronomy reason is stored and shown in the detail», which typed both reasons) and «Q38 b: the API takes a no-material
spray …» red before the code 2026-11-09 (the diff reason field shown; the mock 422 «a reason is required»), green after.
«a 422 on the agronomy reason before the preview answered opens the box» now uses Bordo instead of no material (the
no-material path no longer gives that 422). Live 2026-11-09 (`scripts/parity/s2/no-material.mjs` 1280, 390): ticked →
no diff box, 0 reason inputs (only the «Aqronom tövsiyəsi AQ-001: Topaz» header stays); unticked → the box back; saved;
detail «Tövsiyə AQ-001 ilə fərq — səbəb: Hava imkan vermədi». Backend: AN-75 gets the rule.

Gate round 1 (2026-11-09): Result: pass; its nits (prototype line citations) fixed in the rows above.
