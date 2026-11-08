# Closeout: fieldwork-attendance-gate

Date: 2026-11-08
Result: closed

Round 2 (`fieldwork-attendance-gate.md`) left one bug (R2-1) and one risk (R2-2). The builder fixed each with a test seen
red before the fix, re-ran the FW-12 tests (7) and the full suite.

| id   | fix file:line                                                                                                 | test name                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| G-1  | src/mocks/handlers/fieldWork.ts:142 (round 1: the case order)                                                 | FW-12 round 1: case order …                                          |
| G-2  | src/features/field-work/api/useFieldWorkMutations.ts:111 (round 1: an attendance write refreshes the preview) | FW-12 R2-1, R2-2: the box follows an attendance write …              |
| G-3  | src/features/field-work/components/PlanDrawer.tsx:320 (round 1: no box without a request)                     | FW-12 G-3, G-8                                                       |
| G-4  | src/features/field-work/components/PlanDrawer.tsx:402 (round 1: a toast)                                      | FW-12 I-1 (role alert)                                               |
| G-5  | src/mocks/handlers/fieldWork.ts:897 (round 1: stored only with a day-over)                                    | FW-12 round 1 (no day-over, no reason)                               |
| G-6  | docs/inventory/fieldwork-attendance-gate.md I-7, I-8 (round 1 rows)                                           | FW-12 round 1                                                        |
| R2-1 | src/features/field-work/components/PlanDrawer.tsx:332 (every new answer, also a refetch of the same body)     | FW-12 R2-1, R2-2: the box follows an attendance write … (red before) |
| R2-2 | src/features/field-work/components/PlanDrawer.tsx:474 (a typed reason always goes)                            | FW-12 R2-2: a reason typed before a brigade change … (red before)    |

Nits: R2-3 fixed (refs, behaviour rows), G-7 fixed (toast kinds), G-8 fixed, G-9 fixed, G-10 fixed, G-11 recorded (I-9),
G-12 fixed. Outside this slice, filed in `task_plan.md`: G-13 (the implement and R-17 checks run before the lock) and
O-1 (the plan-created toast «İş qeydi yaradıldı (1 sətir)», the prototype «İş qeydi yaradıldı — Sİ-991», P:14212).
