# Closeout: finance-driver-pay-record

Date: 2026-11-08
Result: closed

Round 2 (`finance-driver-pay-record.md`) left one bug (G-9). The builder resolved system users in the mock's person names
with a test (red before) and re-ran `npm run verify`.

| id  | fix file:line                                                       | test name                                             |
| --- | ------------------------------------------------------------------- | ----------------------------------------------------- |
| G-1 | src/mocks/handlers/finance.ts:1331 (round 1)                        | driver-pay record round 1: …                          |
| G-2 | src/mocks/handlers/fieldWork.ts:1198 (round 1)                      | same                                                  |
| G-3 | src/mocks/handlers/finance.ts:1492 (round 1)                        | same                                                  |
| G-4 | src/mocks/handlers/finance.ts:1529 (round 1)                        | same                                                  |
| G-5 | src/mocks/handlers/fieldWork.ts:1200 (round 1)                      | same                                                  |
| G-6 | docs/inventory/finance-driver-pay-record.md I-8 (AN-152), I-9 (Q68) | none: api-need / owner                                |
| G-7 | MORNING_QUESTIONS.md Q67                                            | none: owner question                                  |
| G-9 | src/mocks/handlers/finance.ts:59                                    | driver-pay record closeout: the current user picked … |

Nit G-8 recorded (no «Borcu ödə» hover title on any Məsrəf row «Ödə»).
