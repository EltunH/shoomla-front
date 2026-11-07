# Closeout: fieldwork-fertigation

Date: 2026-11-08
Result: closed

Round 2 (`fieldwork-fertigation.md`) left three bugs (R2-1, R2-2, R2-4) and two risks (R2-3, R2-5) from one cause: the
default material line keyed on the evening state, not on the plan flag (`_seedConfirmMats` P:11026-11031). The builder
read the prototype lines again, fixed each with a test seen red before the fix and green after, and re-ran the
controls that read the changed code (`fieldWork.test.tsx` 49 tests, `gate/g2.mjs app 1280 tick`, `fert.mjs`).

| id   | fix file:line                                                                                                                | test name                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| G-1  | src/features/field-work/components/CompleteDialog.tsx:1091 (round 1: box centred)                                            | live gate/g1.mjs look: dy 17 / 34 equal                                                           |
| G-2  | src/features/field-work/components/CompleteDialog.tsx:237 (round 2: the plan-keyed rule)                                     | FW-07 G-2: with fertigation the default line is the first agrochemical batch                      |
| G-3  | src/features/field-work/components/CompleteDialog.tsx:128 (legacy task starts ticked)                                        | FW-07 G-3: the legacy task asks too and starts ticked                                             |
| G-4  | src/features/field-work/components/CompleteDialog.tsx:1123 (system task gate, list, no-stock, refusal)                       | FW-07 G-4: the system task «Fertiqasiya» …                                                        |
| R2-1 | src/features/field-work/components/CompleteDialog.tsx:276 (the tick seeds the first batch, also when the list arrives later) | FW-07 R2-1: the evening tick seeds the first batch of any category                                |
| R2-2 | src/features/field-work/components/CompleteDialog.tsx:237 (no line on open for the system task without the plan flag)        | FW-07 R2-2: the system task without the plan flag opens with no line                              |
| R2-3 | src/features/field-work/components/CompleteDialog.tsx:237 (the legacy task without the plan flag: the first batch)           | FW-07 R2-3: the legacy task without the plan flag seeds the first batch                           |
| R2-4 | src/features/field-work/components/CompleteDialog.tsx:754 (every irrigation line sends its fact; the system task true)       | FW-07 R2-4: the system task saves the fertigation flag                                            |
| R2-5 | src/mocks/handlers/fieldWork.ts:953 (the mock refuses the system task without material)                                      | covered through the app by FW-07 G-4 (the app refuses before sending); the mock rule read in code |

Open nits, kept as listed in the report: G-5 (the dose «hədd ±20%» waits for the backend's dose answer), G-8 (empty line
message differs, materials block, out of scope), R2-6 (refusal order: now right after the hours, as P:15219-15220),
R2-7 (the plan drawer offers «Suvarma» and the legacy task; outside FW-07, map Field Work Drawer Logic.md:107).
