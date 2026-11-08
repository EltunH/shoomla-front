# Inventory: field work - old pending lines and the journal range

Status: complete
Prototype: P:10998-11004 (`fwIsDefault0`, `fwInRange`)
Gate: docs/inventory/gates/fieldwork-journal-range.md

Scope (A3-rest gate row FW-01 G-7): the journal keeps old «gözləyir» lines visible only while the date range is the
untouched default; a date the user set (also a reversed range) is a plain range. Not here: the search case (G-9 nit,
`task_plan.md`).

Logic source: `wiki/prototype/Field Work Journal Logic.md` §4.

| id  | element                                                                                                      | prototype              | status   | ref                                                      | gap                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------ | ---------------------- | -------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| I-1 | Default range (dates never touched): pending lines of any date are listed                                    | P:10998, P:11004       | built    | src/features/field-work/types.ts:65                      | AN-50 `keepPending`                                                                           |
| I-2 | A from / to date set by the user: only lines in the range, pending or not (a reversed range lists none)      | P:11004                | built    | src/features/field-work/components/JournalCard.tsx:158   | gate G-7: the mock kept every pending line (src/mocks/handlers/fieldWork.ts:758)              |
| I-3 | «Təmizlə»: no range, every line                                                                              | P:11004                | built    | src/features/field-work/components/JournalCard.tsx:101   |                                                                                               |
| I-4 | The dates, filters, kvartal and search stay when the user leaves the module and comes back (session state)   | P:6973, P:11019-11022  | built    | src/features/field-work/store/useJournalViewStore.ts:9   | gate G-1: the view restarted on every mount; the attendance dialog orchard and day go with it |
| I-5 | The tab «Jurnal» / «Davamiyyət tabeli» and the attendance month stay across a module visit and a farm switch | P:14521-14522, P:14546 | built    | src/features/field-work/components/FieldWorkView.tsx:344 | gate G-5, G-6; month at src/features/field-work/components/AttendanceView.tsx:67              |
| I-6 | The next user after a sign-out keeps the view                                                                | P:16719-16735          | deferred | Q66                                                      | gate G-8: parity today (default a)                                                            |

## Behaviour table

| row     | input / action                                                              | prototype result                                                                           | P:line                 | test                                                            |
| ------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------- | --------------------------------------------------------------- |
| for I-1 | open the journal                                                            | an old pending line listed (prototype probe Sİ-998 01.01.2026; app seed Sİ-025 20.12.2025) | P:11004                | journal range: an old pending line stays …                      |
| for I-2 | set «from» to 20 days ago                                                   | Sİ-025 gone                                                                                | P:11004                | same                                                            |
| for I-3 | «Təmizlə»                                                                   | Sİ-025 back                                                                                | P:11004                | same                                                            |
| for I-2 | set «to» to yesterday                                                       | Sİ-025 gone                                                                                | P:11004                | journal range: the to date, a reversed range …                  |
| for I-2 | a reversed range                                                            | the warning, no lines                                                                      | P:11004                | same                                                            |
| for I-2 | a changed range, then «Bütün bağlar»                                        | still a plain range                                                                        | P:8652, P:11004        | same                                                            |
| for I-4 | from 20 days ago + «gözləyir», leave the module, come back                  | both kept, Sİ-025 hidden                                                                   | P:6973, P:11019-11022  | journal range: the dates and filters survive leaving the module |
| for I-5 | «Davamiyyət tabeli», month 2026-10, leave and come back; then a farm switch | the tab and 2026-10 kept                                                                   | P:14521-14522, P:14546 | journal range closeout: the tab and the attendance month …      |
| for I-1 | a future-dated pending line in the default range                            | listed                                                                                     | P:11004                | journal range closeout: an emptied date, …                      |
| for I-2 | «to» emptied                                                                | no upper limit (the future line stays), the old one out                                    | P:11004                | same                                                            |
| for I-2 | a status with the range; a reversed range                                   | only that status; no rows                                                                  | P:11004                | same                                                            |

Tests: `src/test/fieldWork.test.tsx` «journal range: an old pending line stays only while the dates are untouched», red before the code 2026-11-08 (Sİ-025 stayed after a date change). Round 1: the module-leave and plain-range tests (the first red before the store). Nits: G-3 the seed has no future-dated pending line nor an old pending line on Şamaxı (both checked by the gate on one side); G-4 the default range is fixed at the first change for the session (the prototype recomputes it each render; a midnight in an open session only).
