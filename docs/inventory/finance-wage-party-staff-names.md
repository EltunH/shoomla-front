# Inventory: finance - the wage record party names the monthly staff

Status: complete
Gate: docs/inventory/gates/finance-wage-party-staff-names.md
Prototype: P:14185 (`w.crew` text, party P:15190; the prototype names each worker group by its `who`, P:14016)
Owner answer: Q67 c (2026-11-08, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»): list the monthly staff by name

Scope: the party text of an automatic wage record (Məsrəf list row, record detail, Maya Xərc-izahat row, their search).
Today the monthly staff on a line are counted in «· {n} nəfər» but not named. Not here: the crew lines of the detail
(«İşçi — 2 nəfər · aylıq maaşlı», a separate text), the driver-pay record (party = the driver).

Logic source: `wiki/prototype/Finance Record Detail Logic.md` §4, `wiki/prototype/Field Work Complete Pay Logic.md`.
The text is the backend's (mock `crewText`, `src/mocks/handlers/finance.ts`); AN row to add for the backend.

Format: the prototype's own join, each name once, in line order: categories first, then the staff in pick order:
one name «{A} {n} nəfər», several «{A} + {B} · {n} nəfər» (P:14185). The staff names are the employee names.

| id  | element                                                                         | prototype               | status | ref                                                                                                         | gap                                                                                       |
| --- | ------------------------------------------------------------------------------- | ----------------------- | ------ | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| I-1 | Crew and monthly staff: «Həmyəlidən gələnlər + Elşən Quliyev · 4 nəfər»         | P:14185                 | built  | src/mocks/handlers/finance.ts:2036                                                                          | today «Həmyəlidən gələnlər 4 nəfər»                                                       |
| I-2 | Crew only: unchanged («Həmyəlidən gələnlər 2 nəfər», «A + B · 5 nəfər»)         | P:14185                 | built  | src/mocks/handlers/finance.ts:2036                                                                          | must stay                                                                                 |
| I-3 | Search by a staff name finds the Maya / Məsrəf row                              | P:12613 (input P:1691)  | built  | src/mocks/handlers/finance.ts:2036                                                                          | follows the text; the app search already matches the party (finance.test «Göylərdən · 5») |
| I-4 | Seed: one completed line with a crew and monthly staff (state reachable, DoD 5) | P:14185 (the crew text) | n-a    | reached by the test (staff added to Sİ-009) and in the app by planning a line with a crew and monthly staff | no seed line has both today (probe 2026-11-08)                                            |

## Behaviour table

| row     | input / action                                                                       | expected result                                                  | source                 | test                                                                 |
| ------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------- |
| for I-1 | line with 2 «Həmyəlidən gələnlər» and Elşən Quliyev (monthly), completed «veriləcək» | Məsrəf row party «Həmyəlidən gələnlər + Elşən Quliyev · 3 nəfər» | Q67 c, P:14185         | Q67 c: a wage record party names the monthly staff after the crews … |
| for I-1 | same with two staff (Elşən Quliyev, Rauf Hüseynov)                                   | «Həmyəlidən gələnlər + Elşən Quliyev + Rauf Hüseynov · 4 nəfər»  | Q67 c                  | Q67 c: a wage record party names the monthly staff after the crews … |
| for I-1 | the record detail and the Maya Xərc-izahat row of that line                          | the same party text                                              | P:15190                | Q67 c: a wage record party names the monthly staff after the crews … |
| for I-2 | Sİ-009 (two categories, no staff)                                                    | «Həmyəlidən gələnlər + Göylərdən · 5 nəfər» unchanged            | P:14185                | Məsrəf: the driver-pay record is a row … (Sİ-009 unchanged)          |
| for I-3 | Maya search «Rauf»                                                                   | the row of that line listed                                      | P:12613 (input P:1691) | Q67 c … (search «Rauf»)                                              |
| edge    | a staff id with no employee (removed)                                                | skipped in the names, still counted                              | -                      | Q67 c … (unknown id)                                                 |

Tests: `src/test/finance.test.tsx` «Q67 c: a wage record party names the monthly staff after the crews …» red before the
code 2026-11-08 (received «Həmyəlidən gələnlər + Göylərdən · 7 nəfər»), green after; the detail reads the same
`partyName` as the row. No seed change: the seed has no line with both a crew and monthly staff (probe 2026-11-08);
the test adds staff to Sİ-009 and the app reaches the state by planning one. Backend: AN-154 (new).

Gate round 1 (2026-11-09): Result: pass; its nits (prototype line citations) fixed in the rows above.
