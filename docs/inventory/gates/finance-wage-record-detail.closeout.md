# Closeout: finance-wage-record-detail

Date: 2026-11-08
Result: closed

Round 2 (`finance-wage-record-detail.md`) left one risk (R2-1) and nits (G-9, R2-2). The builder added the completion test
(seen red without the handler line), fixed the P:line citations and re-ran the finance suite and `npm run verify`.

| id   | fix file:line                                                            | test name                                                                      |
| ---- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| G-1  | src/mocks/handlers/finance.ts:2885, src/mocks/handlers/fieldWork.ts:1193 | wage record detail round 1: author, …; … a line completed now names its author |
| G-2  | src/features/finance/components/ExpenseDetailDialog.tsx:13               | wage record detail round 1: author, … (no `uppercase`)                         |
| G-3  | src/shared/i18n/locales/az.json `finance.expenseDetail.gender`           | wage record detail round 1: author, … («· Kişi»)                               |
| G-4  | MORNING_QUESTIONS.md Q64 (default a, no rate for a piece crew)           | none: owner question                                                           |
| G-5  | src/mocks/handlers/finance.ts:2906                                       | wage record detail round 1: author, … («İşçi — 2 nəfər · aylıq maaşlı»)        |
| G-6  | task_plan.md A3-rest (driver-pay record), AN-152                         | none: filed                                                                    |
| G-7  | task_plan.md A3-rest (void of an auto wage record)                       | none: filed                                                                    |
| G-8  | docs/inventory/finance-wage-record-detail.md behaviour table             | none: inventory                                                                |
| R2-1 | test through `POST /work-entries/{id}/complete` as the Menecer           | wage record detail round 1: a line completed now names its author              |

Nits: G-9 fixed (P:16076 worker line, P:16078 source line, P:16090 `fdCanEdit` in code, tests, inventory, Q64); R2-2
recorded in the inventory (the prototype's own fallback «İşçi»).
