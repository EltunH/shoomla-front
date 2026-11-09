# Inventory: field work - who corrects the water fact and who resolves a PHI lot (owner Q30 b, Q37 b)

Status: complete
Gate: docs/inventory/gates/fieldwork-water-phi-roles.md
Prototype: P:8588 (`_cwCur`, module write) with P:15315 (`dwCan`, water fact from the detail), P:15306 (`dPhiCan`, PHI
resolve Sahib only). Note: `MORNING_QUESTIONS.md` Q30 / Q37 cite P:15133 / P:15124, which are the norm check
(`wiki/prototype/Field Work Complete Logic.md` §5); the lines above were read from the prototype source 2026-11-08.
Owner answers 2026-11-08 (`MORNING_QUESTIONS.md` «Owner answers 2026-11-08»): Q30 b, Q37 b

Scope: two role rules of the entry detail. Q30 b: only Sahib and Menecer write or correct the water fact from the
detail (was S M O). Q37 b: Sahib and Menecer resolve a PHI harvest lot and undo it (was Sahib only). Not here: the
water fact typed in the «Tamamla» dialog (the Operator completes irrigation and writes it there, unchanged), the
reason rules (≥ 3 for a water correction, ≥ 5 for a PHI resolve, unchanged).

Logic source: `wiki/prototype/Field Work Detail Logic.md`. UX rule in `src/features/field-work/permissions.ts`, backend
rule mirrored in the mock (`src/mocks/handlers/fieldWork.ts` water and phi-resolution handlers); AN-68 and AN-73 get
the new role sets.

| id  | element                                                             | prototype                   | status | ref                                                       | gap                       |
| --- | ------------------------------------------------------------------- | --------------------------- | ------ | --------------------------------------------------------- | ------------------------- |
| I-1 | Detail water block: write / «Düzəlt» shown to Sahib, Menecer        | P:8588, P:15315 (S M O)     | built  | src/features/field-work/permissions.ts:17                 | owner Q30 b: Operator out |
| I-2 | Detail water block for the Operator: the fact read-only, no buttons | P:8588, P:15315             | built  | src/features/field-work/components/EntryWaterBlock.tsx:51 | same                      |
| I-3 | Mock PUT water: Operator 403                                        | P:15315 (`dwCan` role gate) | built  | src/mocks/handlers/fieldWork.ts:1310                      | AN-68 roles               |
| I-4 | «Partiya həll edildi» / «Geri al» shown to Sahib and Menecer        | P:15306 (Sahib only)        | built  | src/features/field-work/permissions.ts:19                 | owner Q37 b               |
| I-5 | Mock PUT / DELETE phi-resolution: Menecer allowed, Operator 403     | P:15306 (`dPhiCan`)         | built  | src/mocks/handlers/fieldWork.ts:1274                      | AN-73 roles               |
| I-6 | The Operator still writes water in «Tamamla»                        | P:4911, P:15153-15161       | built  | src/mocks/handlers/fieldWork.ts:1011                      | must stay                 |

## Behaviour table

| row     | input / action                                               | expected result                                  | source  | test                                                                                        |
| ------- | ------------------------------------------------------------ | ------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------- |
| for I-1 | Menecer opens a completed irrigation line with no water fact | the write form shown                             | Q30 b   | Q30 b: the Menecer writes the water fact from the detail                                    |
| for I-2 | Operator opens the same line                                 | no write form, no «Düzəlt»; a fact shows as text | Q30 b   | Q30 b: the Operator reads the water fact but cannot write it; …                             |
| for I-3 | Operator sends PUT water (API)                               | 403                                              | Q30 b   | same (API 403)                                                                              |
| for I-4 | Menecer opens the PHI harvest Sİ-027 detail                  | «Partiya həll edildi» shown; reason ≥ 5 resolves | Q37 b   | Q37 b: the Menecer resolves a PHI lot too …; Q37 b: the Operator and Baxış get no resolve … |
| for I-4 | Menecer, resolved lot                                        | «Geri al» shown and works                        | Q37 b   | Q37 b: the Menecer resolves a PHI lot too …; Q37 b: the Operator and Baxış get no resolve … |
| for I-4 | Operator, Baxış open the same detail                         | no resolve, no undo                              | P:15306 | Q37 b: the Menecer resolves a PHI lot too …; Q37 b: the Operator and Baxış get no resolve … |
| for I-5 | Operator sends PUT phi-resolution (API)                      | 403                                              | Q37 b   | Q37 b: the Operator and Baxış … (API 403)                                                   |
| for I-6 | Operator completes an irrigation line with lake and hours    | saved with the water fact                        | P:4911  | Q30 b keeps the «Tamamla» path: …                                                           |

Tests: `src/test/fieldWork.test.tsx` «Q37 b: the Menecer resolves …» and «Q30 b: the Operator reads …» red before the
code 2026-11-08 (no «Partiya həll edildi» for the Menecer; the write button shown to the Operator); the Operator /
Baxış PHI test, the Menecer water test and the «Tamamla» test guard rows that must not change (green before and after).
The old test «only the Sahib may resolve a PHI lot» is replaced (owner Q37 b). Backend: AN-68, AN-73 updated.

Gate round 1 (2026-11-09): Result: pass; its nits (prototype line citations) fixed in the rows above.
