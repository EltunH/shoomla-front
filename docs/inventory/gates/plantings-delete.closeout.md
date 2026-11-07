# Closeout: plantings-delete

Date: 2026-11-07
Result: closed

Round 2 (`plantings-delete.md`) left two risks (G-2, G-4b) and nits. The builder closed each risk with a fix and, where
there is behaviour, a test seen red before the fix and green after; then re-ran the controls that read the changed code
(`plantingDelete.test.tsx` 8 tests, `plantingsPanel.test.tsx`, `fieldWork.test.tsx`, `gate-d/plain.mjs app 1280 dbl`,
`gate-d/seasons.mjs app 1280 2 / 3`).

| id   | fix file:line                                                                                                                        | test name                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| G-1  | src/features/plantings/components/DeletePlantingDialog.tsx:59 (round 1 fix, confirmed in round 2)                                    | G-1: a double click on a plain «Sil» deletes once, one toast                  |
| G-2  | src/shared/ui/Modal.tsx:93 and src/app/styles.css:114 (`overlay="agri"`, rgb(15 23 42 / 0.44), DeletePlantingDialog.tsx:81)          | G-2 (round 2): the overlay is the `.agri-modal-card` one (red before the fix) |
| G-3  | src/mocks/plantings.ts:1070 (Bayanşirə seasons seed; round 2 nit G-12: now 2024, 2025 done and 2026 open as the prototype)           | G-3: a planting with seasons and no work entries shows the seasons note       |
| G-4  | src/mocks/handlers/plantings.ts:292 (newest first, round 1 fix)                                                                      | G-4: the block names the newest work entries first (red with the old order)   |
| G-4b | docs/API_NEEDS.md AN-39 and src/features/plantings/schemas.ts:199 (the order is asked of the backend: newest first by business date) | doc only, the mock behaviour is covered by G-4                                |
| G-5  | docs/inventory/plantings-delete.md (rows I-12, I-13 and the behaviour rows)                                                          | the rows name their tests                                                     |

Open nits, kept as listed in the report: G-6 (title gap 10 against 11), G-7 (card 2px taller, side padding 24 against 22
at 390, shared confirm variant), G-11 (focus kept in the card), G-12 (Mədrəsə season cards in the planting Tarixçə: none
in the mock).
