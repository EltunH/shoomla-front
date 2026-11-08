# Inventory: land - the material note box of the parcel detail

Status: complete
Prototype: P:578-583 (`landDetail.hasMatNote`, `matNote`)
Gate: docs/inventory/gates/land-material-note.md

Scope (A3-rest gate row LND-04 G-7): the parcel detail's material note is the prototype's sticky-note box, 12px under the
block above. Not here: the note's edit (parcel edit drawer), the lease notice (LND-04, done).

Logic source: `wiki/prototype/Land Kvartal Detail Logic.md` (attributes column) and `docs/design/LAND_SPEC.md:185`.

| id  | element                                                                                                                   | prototype | status | ref                                                   | gap                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | ----------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| I-1 | Box: bg #fffbeb, border 1px #fef3c7, radius 9, padding 9px 12px, flex gap 8, align start; only when the parcel has a note | P:579     | built  | src/features/land/components/ParcelAttributes.tsx:157 | gate G-7: the amber warning callout (`triangle-alert`, #fde68a, radius 10, padding 10px 13px) |
| I-2 | Icon `sticky-note` 14px #b45309, 1px down                                                                                 | P:580     | built  | src/features/land/components/ParcelAttributes.tsx:160 |                                                                                               |
| I-3 | Text 12px #78350f, line height 1.5, the note verbatim                                                                     | P:581     | built  | src/features/land/components/ParcelAttributes.tsx:161 | token `--color-warning-ink` (src/app/styles.css)                                              |
| I-4 | 12px from the block above (`margin-top:12px`)                                                                             | P:579     | built  | src/features/land/components/ParcelAttributes.tsx:158 | gate G-7: 14                                                                                  |
| I-5 | The row groups block under it: 13px gap, 1px #f1f5f9 rule, 12px inside (also with no note)                                | P:602     | built  | src/features/land/components/ParcelAttributes.tsx:166 | gate G-1: 14px, no rule; the chips and caption are LND-28 (gate G-2, `task_plan.md`)          |

## Behaviour table

| row                                                                                                                        | input / action                          | prototype result                                                  | P:line    | test                                                              |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------- | --------- | ----------------------------------------------------------------- |
| for I-1..I-4                                                                                                               | parcel f1k1 with a material note        | the sticky-note box, 38px high at 1280, 12px under the attributes | P:578-583 | land detail: the material note is the prototype sticky-note box … |
| for I-5                                                                                                                    | a parcel with a note and two row groups | the block 13px under the note with a rule                         | P:602     | land detail: the row groups block starts 13px under the note …    |
| for I-1                                                                                                                    | a parcel without a note (f1k1 seed)     | no box                                                            | P:578     | land detail: a parcel without a material note shows no note box   |
| Own live run: `scripts/parity/land/material-note.mjs` 1280 (2026-11-08): h 38, gap above 12, bg rgb(255, 251, 235), border |
| rgb(254, 243, 199), radius 9px, padding 9px 12px, text 12px 400 rgb(120, 53, 15), icon `lucide-sticky-note`; the           |
| prototype values are from the LND-04 gate report G-7 (38px at 1280) and P:579-581.                                         |

Tests: `src/test/land.test.tsx` «land detail: the material note is the prototype sticky-note box …», red before the code
2026-11-08 (no `data-material-note` box). Round 1: the row groups and no-note tests (the first red before the fix). `LAND_SPEC.md:183-188` keeps old P:lines (gate G-5, a design doc, not changed here). Gate G-4 (nit): the own run measured the app side only; the prototype side is the gate's (`scripts/parity/land/gate-note/`).
