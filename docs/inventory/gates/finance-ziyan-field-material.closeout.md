# Closeout: finance-ziyan-field-material

Date: 2026-11-10
Result: closed

Round 2 (`finance-ziyan-field-material.md`) left two bugs (R2-1, R2-2). The builder fixed both with tests seen red
before the fix, re-ran `gate-r2-app.mjs` at 1280 (journal rows «Fuji — Alma bağı · 1-ci kvartal · cərgə 60–62»,
«Rozblov — Alma bağı · 1-ci kvartal · cərgə 10», field row and detail unchanged, «Kvartal/cərgə detalına keç» opens
«1-ci kvartal · Alma»), the slice tests (7), the Ziyan tests in `finance.test.tsx` (10) and the full suite (758).

| id   | fix file:line                                                                                   | test name                                                                |
| ---- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| G-1  | docs/inventory/finance-ziyan-field-material.md I-13 (api-need AN-87)                            | none: api-need AN-87                                                     |
| G-2  | src/mocks/handlers/finance.ts (round 1: manual rows carry `parcelId`)                           | G-2, G-3: the field loss detail goes to its kvartal …                    |
| G-3  | src/features/finance/components/WriteOffDialogs.tsx (round 1: label and warning)                | G-2, G-3: the field loss detail goes to its kvartal …                    |
| G-4  | src/features/finance/components/WriteOffRecordDialog.tsx (round 1: field error)                 | G-4, G-5, G-7, G-10: field read error with retry …                       |
| G-5  | src/features/finance/components/WriteOffRecordDialog.tsx (round 1: field 409 text)              | G-4, G-5, G-7, G-10: field read error with retry …                       |
| G-6  | docs/inventory/finance-ziyan-field-material.md I-14 (api-need AN-87)                            | none: api-need AN-87                                                     |
| R2-1 | src/mocks/handlers/finance.ts (tree and manual rows name the kvartal with `blockText`, P:13726) | R2-1: every journal row names its kvartal like the picker                |
| R2-2 | src/features/finance/components/WriteOffRecordDialog.tsx (stock read error with retry)          | R2-2: a failed stock read offers a retry in «Material» without a kvartal |

Nits: G-9 (the `Field` star before the note, all 20 `labelNote` forms) and R2-3 (decimal quantities «2,50 metr» from
the app-wide `formatQuantity`, the prototype «2.5 metr») stay listed; both are app-wide formats, not this slice.
