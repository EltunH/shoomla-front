# Closeout: finance-maya-wage-records

Date: 2026-11-08
Result: closed

Round 2 (`finance-maya-wage-records.md`) left three bugs (R2-1..R2-3) and nits. The builder fixed them with one test (red
with the round 2 code), fixed the seed driver number and re-ran `npm run verify`.

| id   | fix file:line                                                                                                       | test name                                 |
| ---- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| G-1  | src/mocks/handlers/finance.ts:1968 (round 1)                                                                        | Maya wage rows round 1: party, persons, … |
| G-2  | src/mocks/handlers/finance.ts:2064 (round 1)                                                                        | same                                      |
| G-3  | src/mocks/handlers/finance.ts:2032 (round 1)                                                                        | same                                      |
| G-4  | src/mocks/handlers/finance.ts:2399 (round 1)                                                                        | same                                      |
| G-5  | src/mocks/handlers/finance.ts:2042 (round 1, also the Məsrəf list and balances)                                     | same                                      |
| G-6  | src/mocks/handlers/finance.ts:1990 (round 1)                                                                        | Maya wage rows round 1: several sorts …   |
| G-7  | src/mocks/handlers/finance.ts:2072 (round 1)                                                                        | Maya wage rows closeout: …                |
| G-8  | docs/inventory/finance-maya-wage-records.md rows I-1..I-7                                                           | none: inventory                           |
| R2-1 | src/mocks/handlers/finance.ts:2052 (the driver record of a Sərmayə line stays)                                      | Maya wage rows closeout: …                |
| R2-2 | src/mocks/handlers/finance.ts:2425 (no «Tam qeydə bax» without a detail; the driver-pay record row in task_plan.md) | same                                      |
| R2-3 | src/mocks/handlers/finance.ts:1968 (P:14185 rule)                                                                   | same; Maya wage rows round 1 (party)      |

Nits: G-9 fixed (MS-079 / MS-104); G-10 recorded in AN-135; G-11 fixed (seed driver MS-060, src/mocks/fieldWork.ts); G-12
filed (salary rows); R2-4 fixed (the driver row's «verən» and crew lines).
