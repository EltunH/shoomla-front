# Closeout: finance-crew-pay-names

Date: 2026-11-08
Result: closed

Round 2 (`finance-crew-pay-names.md`) failed on two bugs (R2-1, R2-2) and four risks. The builder fixed the mock text and
the numbering with tests (red with the round 1 code), recorded the backend-only parts in AN-152 and the outside Maya gap
in `task_plan.md`, and re-ran the finance suite and `npm run verify`.

| id   | fix file:line                                                                                                             | test name                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| G-1  | fixed in round 1 (src/mocks/handlers/finance.ts:1232), confirmed by round 2                                               | crew «Ödə»: a wage line reads …                                     |
| G-2  | fixed in round 1 (the 64 cut), confirmed by round 2                                                                       | same                                                                |
| G-3  | round 1 the note; round 2 R2-1 / R2-2 below                                                                               | Məsrəf: a wage row …; Sərmayə: a set-up wage row …                  |
| G-4  | fixed in round 1 (src/mocks/fieldWork.ts seed MS numbers), confirmed by round 2                                           | crew «Ödə»: a wage line reads …                                     |
| G-5  | round 2 R2-5 below                                                                                                        | see R2-5                                                            |
| G-6  | fixed in round 1 (AN-152), confirmed by round 2                                                                           | none: api-need                                                      |
| R2-1 | src/mocks/handlers/finance.ts:1277 (kvNameOf «1-ci kvartal», `fmt`); the Sərmayə row :1452                                | Məsrəf: a wage row …; Məsrəf drawer: a split sends the lines …      |
| R2-2 | src/mocks/handlers/finance.ts:1459 (one target sort, the rows); the split per sort by the kvartal's trees is AN-152       | Məsrəf: a wage row …                                                |
| R2-3 | src/mocks/handlers/finance.ts:1005 (distinct rows); approximate / hand-count / warning variants AN-152                    | crew «Ödə»: a per-worker piece note …                               |
| R2-4 | src/mocks/financeDocNo.ts:7 (one series over finance and wage docs), used by src/mocks/handlers/finance.ts:2943 and :4116 | a manual Məsrəf number never repeats …                              |
| R2-5 | src/test/finance.test.tsx: the Sərmayə, per-worker, tree bracket and numbering tests; the behaviour table 3 rows          | Sərmayə: a set-up wage row …; crew «Ödə»: a per-worker piece note … |
| R2-6 | task_plan.md A3-rest row (Maya Xərc-izahat without wage records), outside this slice                                      | none: filed                                                         |

Notes of the report: the wage detail kvartal number from `parcelNo` (seed takes it from the parcel id suffix) and the
seed driver record MS-001 next to the finance seed's MS-001 are seed data, unchanged (new numbers no longer clash, R2-4).
