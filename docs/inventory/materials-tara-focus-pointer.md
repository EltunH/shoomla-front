# Inventory: materials - the tara type form focuses «Ad» only on a fine pointer (owner Q96 b)

Status: complete
Tests: `src/test/materialsTaraTypeForm.test.tsx` «I-3 (gate G-3), Q96 b B-1, B-4 …» (mouse) and «Q96 b B-2, B-3 …» (touch, red first); «Q96 b B-5 (gate fw19 G-1) …» (second open on touch, red first).
Own live run (after gate fw19 G-1): `node scripts/parity/fw19-gate/tara-focus.mjs`: mouse 1st / 2nd open «Ad» (new and edit); touch 390 1st / 2nd open the dialog card, Tab → «Ad» → «Vahid» → … . Before: `node scripts/parity/s3-fw19/tara-focus-app.mjs` (`out/tara-focus-app.txt`): mouse 1280 `(pointer: fine)` → focus in «Ad» (input «məs. Bim (böyük yeşik)»); touch 390 (hasTouch + isMobile, `(pointer: coarse)`) → focus on the button «İmtina». Not verified on a real phone.
Scope: owner answer Q96 b (`MORNING_QUESTIONS.md` «Owner answers 2026-11-14»): the «Yeni tara növü» / «Tara növü —
redaktə» form moves the focus into «Ad» once its checks load only with a mouse / trackpad (`(pointer: fine)`); on a
touch screen the focus stays where the dialog put it on open (no field focused, so no on-screen keyboard until the user
taps «Ad»). Was: «Ad» on every device (`docs/inventory/materials-tara-type-form.md` I-3, gate B11e2a G-3 / R2-3).
Prototype: P:6332-6340 (opening moves no focus).
Maps: `wiki/prototype/Materials Tara Modals Logic.md`.
Gate: docs/inventory/gates/fw19-owner-answers.md
API: none.

## Elements

| id  | element                                                                                                                                   | prototype   | status   | ref                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------- | -------- | -------------------------------------------------------------------------------- |
| I-1 | fine pointer: the focus moves into «Ad» when the form's checks answer (new and edit; the prototype moves none)                            | P:6332-6340 | deferred | Q96 (owner 2026-11-14 b); src/features/materials/components/TaraTypeForm.tsx:149 |
| I-2 | coarse pointer (touch): no field takes the focus on any open (also a second open with the checks cached); the focus is on the dialog card | P:6332-6340 | built    | src/shared/ui/Modal.tsx:126                                                      |
| I-3 | Tab from there reaches «Ad» and the other fields in order                                                                                 | P:6333-6377 | built    | src/features/materials/components/TaraTypeForm.tsx:143                           |

## Behaviour table

| id  | input / state                                                                               | expected                                                        | source |
| --- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------ |
| B-1 | `(pointer: fine)`, «Yeni tara növü» opens                                                   | after the checks load, «Ad» has the focus                       | Q96 b  |
| B-2 | `(pointer: coarse)`, the same                                                               | «Ad» never focused; no input has the focus                      | Q96 b  |
| B-3 | coarse, the edit form                                                                       | as B-2                                                          | Q96 b  |
| B-4 | fine, the edit form                                                                         | «Ad» focused                                                    | Q96 b  |
| B-5 | coarse, a second open of the new or the edit form (checks cached, «Ad» in the first render) | the dialog card has the focus, «Ad» not focused (gate fw19 G-1) | Q96 b  |
