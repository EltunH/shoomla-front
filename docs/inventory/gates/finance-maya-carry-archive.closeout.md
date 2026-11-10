# Closeout: finance-maya-carry-archive

Date: 2026-11-11
Result: closed

Round 2 (`finance-maya-carry-archive.md`) failed on one bug and one risk. G-8 (the Sezonlar block's out-of-window count
and young summary follow the Maya view in the prototype) is an owner choice: deferred as I-30 on Q82 with the default
that these close-readiness lines keep the open season. G-9 fixed with a red / green test. Re-run:
`financeMayaCarryArchive.test.tsx` (14 passed), `npm run verify`, `npm run e2e`, `scripts/parity/s3-b7/app.mjs` at 1280.

| id   | fix file:line                                                                                                                | test name                                                                                                          |
| ---- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| G-1  | `src/features/plantings/components/SeasonsPanel.tsx:409` archive text, «—» figures (round 1 `e8f3fa3`), confirmed by round 2 | G-1: while the Maya shows its archive, the Sezonlar block says so and its sort rows show «—» (P:14445, P:14472)    |
| G-3  | doc: inventory I-27 (AN-135, mock-only difference), confirmed by round 2                                                     | - (doc)                                                                                                            |
| G-4  | `src/mocks/handlers/finance.ts:1903` `productBalance` with the views (`e8f3fa3`), confirmed live by round 2                  | G-4: «Məxrəc» compares the harvest and the sales of the season each row shows (P:14392-14398)                      |
| G-5  | `src/mocks/handlers/finance.ts:2401` `mayaParcels` keeps archived kvartals (`e8f3fa3`), confirmed live by round 2            | G-5: an archived kvartal stays in the Maya with its facts (P:7884, P:12106)                                        |
| G-8  | deferred: inventory I-30, owner question Q82 (`MORNING_QUESTIONS.md`), default applied                                       | - (no code change; the default is the current behaviour)                                                           |
| G-9  | `src/features/plantings/components/SeasonsPanel.tsx:380` view = a closed season of this block                                | G-9: a view that is not a closed season of the block (reopened meanwhile) keeps its figures (P:7277-7278, P:14422) |
| G-10 | `docs/API_NEEDS.md` AN-135: both reads give the same sort figures; inventory I-27                                            | - (doc)                                                                                                            |

Nits kept in the report: G-6 (closed, I-23 note updated), G-7 («Mayaya bax» is a link; a ctrl-click also sets the view
in this tab).
