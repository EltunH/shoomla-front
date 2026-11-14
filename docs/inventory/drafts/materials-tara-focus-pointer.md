# Inventory: materials - the tara type form focuses «Ad» only on a fine pointer (owner Q96 b)

Status: draft
Scope: owner answer Q96 b (`MORNING_QUESTIONS.md` «Owner answers 2026-11-14»): the «Yeni tara növü» / «Tara növü —
redaktə» form moves the focus into «Ad» once its checks load only with a mouse / trackpad (`(pointer: fine)`); on a
touch screen the focus stays where the dialog put it on open (no field focused, so no on-screen keyboard until the user
taps «Ad»). Was: «Ad» on every device (`docs/inventory/materials-tara-type-form.md` I-3, gate B11e2a G-3 / R2-3).
Prototype: P:6332-6340 (opening moves no focus).
Maps: `wiki/prototype/Materials Tara Modals Logic.md`.
Gate: docs/inventory/gates/fw19-owner-answers.md
API: none.

## Elements

| id  | element                                                                                  | prototype   | status | ref                                                               |
| --- | ---------------------------------------------------------------------------------------- | ----------- | ------ | ----------------------------------------------------------------- |
| I-1 | fine pointer: the focus moves into «Ad» when the form's checks answer (new and edit)     | P:6332-6340 | built  | src/features/materials/components/TaraTypeForm.tsx:148 (to build) |
| I-2 | coarse pointer (touch): no field takes the focus; it stays on the dialog's first control | P:6332-6340 | built  | src/features/materials/components/TaraTypeForm.tsx:148 (to build) |
| I-3 | Tab from there reaches «Ad» and the other fields in order                                | P:6333-6377 | built  | src/features/materials/components/TaraTypeForm.tsx                |

## Behaviour table

| id  | input / state                             | expected                                   | source |
| --- | ----------------------------------------- | ------------------------------------------ | ------ |
| B-1 | `(pointer: fine)`, «Yeni tara növü» opens | after the checks load, «Ad» has the focus  | Q96 b  |
| B-2 | `(pointer: coarse)`, the same             | «Ad» never focused; no input has the focus | Q96 b  |
| B-3 | coarse, the edit form                     | as B-2                                     | Q96 b  |
| B-4 | fine, the edit form                       | «Ad» focused                               | Q96 b  |
