# Inventory: geometry 422, loss retry keys, employee delete 403 (group FX5, slice FX5c)

Status: draft (inventory 2026-12-02, not built)
Gate: docs/inventory/gates/fx5-group.md
Scope: group FX5 (`task_plan.md` «Phase FX5», FX5c): `docs/backend/main-2026-11/FRONTEND_FIXES.md:131` (P2 geometry 422,
source `bx1-c-registry-land-finance.md:79` C 2.4), `:135` (P2 loss `clientUuid`, `bx1-c:81` C 2.6), `:142` (P2 employee
delete, `bx1-c:84` C 2.9).
Contract: geometry: `bx1-c:79` (backend `parcel.service.ts:290-298`, commit 055e8ede): a parcel PATCH of `rowGroups`,
`rowSpacingCm`, `treeSpacingCm`, `sectionLengthsCm`, `sectionGapCm` re-checks the contract's yearly sum, 422
`3.4.5-amount`, `field` = the first geometry field; openapi names `3.4.5-amount` only on the tenure (`api/openapi.json:21995`)
and the fee (`:33906`, `:46717`), not on the parcel PATCH: not verified in openapi. Loss: `api/openapi.json:8933`
(`POST /v1/plantings/{id}/losses`): «Sending the same clientUuid again returns the loss it recorded; a clientUuid another
record used — another farm's, another planting's loss, or a move — is 409 DUPLICATE (details.field clientUuid), a deleted
one included»; `:9054` (moves): «Sending the same clientUuid again returns the move». Employee delete: `bx1-c:84`
(commit 1a5a53e9, `employee.service.ts`): 403 `3.10.5-pending-salary` for a role that does not read salaries while months
are owed; the openapi delete (`api/openapi.json:6573`) names only 422 `3.10.5-balance` and lists a 403 response
(`FORBIDDEN_SCOPE`) without the rule: not verified in openapi.
Prototype: none of the three has a prototype text: the prototype has no contract-sum cap (grep `isSafeInteger`,
`MAX_SAFE`: 0), no retry key (localStorage) and no salary right on delete. Maps: `wiki/prototype/Land Wizard*` (the
wizard was built before maps), `wiki/prototype/Plantings Loss Replant Logic.md`, `wiki/prototype/Registry Staff Logic.md`.
Owner answers used: «confirm destructive actions», «request buttons busy», W8-26 (salary cells; Menecer off by default,
Q575 c), Q494 a (the delete's own refusal still shows). New questions: Q656 (geometry text), Q657 (pending-salary text).

App today:

- Geometry: `src/features/land/wizardErrors.ts:84` maps `3.4.5-amount` to `land.errors.leaseAmount` «Bu məbləğ sistemin
  saxlaya biləcəyindən böyükdür — haqqı və ya müqavilə sahəsini azaldın.» (az.json:1788) under the named field if it is a
  form field. The wire names differ from the form names (`src/features/land/parcelFields.ts:46-47`, `:60-63`): `rowGroups`
  is a form field → the lease text under the row groups (wrong text); `rowSpacingCm`, `treeSpacingCm`,
  `sectionLengthsCm`, `sectionGapCm` are not (`formFieldOf` `:61-62` maps only `contractAreaM2`) → `kind: 'other'` →
  generic toast (`src/features/land/components/ParcelWizard.tsx:158-163`). Mock: `src/mocks/tenure.ts:89` says the rule
  cannot happen with the mock's areas.
- Loss: `src/features/plantings/components/LossDialog.tsx:82-83` one `clientUuid` per open dialog, sent by both the loss
  (`:217-230`) and the move (`:200-216`). A loss sent, its answer lost, then the user switches to «köçür» and sends: the
  same key on a move → 409 DUPLICATE on the real backend. Mock: `src/mocks/handlers/plantings.ts:936-937` (loss) and
  `:1002-1011` (move) look the key up in `db.createdByClient`; a loss with a move's key returns that move's loss as 201
  (no 409).
- Employee delete: `src/features/registry/components/CatalogDeleteDialog.tsx:72-81` maps `3.10.5-balance` (in the dialog),
  `3.7.5-stock`, `3.10.5-driver`; a 403 `3.10.5-pending-salary` falls to `errorMessageKey` → «Bu əməliyyat üçün icazəniz
  yoxdur.» (az.json:37) as a toast. The edit and status mappings (`StaffFormDialog.tsx:217-226`, `StaffStatusCell.tsx:54-56`)
  use the same `errorMessageKey` text, only placed on the field. So the delete already shows the same words as edit /
  status. Mock: the rule is only on the PATCH (`src/mocks/handlers/employees.ts:323-336`); the delete does not refuse it.

Element rows: 15.

| id      | element                                                                                                                        | prototype / contract             | status (planned) | ref (planned)                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ---------------- | ------------------------------------------------------------------------------------------ |
| FX5c-1  | 422 `3.4.5-amount` on `rowSpacingCm` → Q656 text under «Cərgə arası» (step 1)                                                  | bx1-c:79; Q656                   | to-build         | `wizardErrors.ts:61-62` (`formFieldOf`: wire → form name), `:84`                           |
| FX5c-2  | on `treeSpacingCm` → under «Ağac arası» (step 1)                                                                               | bx1-c:79                         | to-build         | same                                                                                       |
| FX5c-3  | on `rowGroups` → under the row groups (step 2), Q656 text, not the lease text                                                  | bx1-c:79                         | to-build         | `wizardErrors.ts:84`                                                                       |
| FX5c-4  | on `sectionLengthsCm` → under the sections (step 3)                                                                            | bx1-c:79                         | to-build         | `formFieldOf` → `sections`                                                                 |
| FX5c-5  | on `sectionGapCm` → under the section gap (step 3)                                                                             | bx1-c:79                         | to-build         | `formFieldOf` → `sectionGap`                                                               |
| FX5c-6  | on `leaseFee` / `contractAreaM2` → the lease text (unchanged)                                                                  | openapi:21995                    | built            | `wizardErrors.ts:84`, `:61-62`                                                             |
| FX5c-7  | a DTO refusal of the groups (no rule, `rowGroups`) → «row length required» (unchanged)                                         | BE app.module.ts:51-57 (comment) | built            | `wizardErrors.ts:117-119`                                                                  |
| FX5c-8  | the wizard jumps to the step of the named field                                                                                | LAND_SPEC 4.4 (comment)          | built            | `ParcelWizard.tsx:164-171`                                                                 |
| FX5c-9  | Loss dialog: one retry key per record kind (loss, move), each fixed while the dialog is open                                   | openapi:8933, :9054              | to-build         | `LossDialog.tsx:82-83`, `:194`                                                             |
| FX5c-10 | A lost-answer retry of the same kind returns the same record (no duplicate loss / move)                                        | openapi:8933, :9054              | built            | key kept per dialog (`LossDialog.tsx:83`); mock `plantings.ts:936-937`                     |
| FX5c-11 | Mock: a loss with a key a move (or another planting's loss) used → 409 DUPLICATE `details.field clientUuid`                    | openapi:8933                     | to-build         | `src/mocks/handlers/plantings.ts:936`                                                      |
| FX5c-12 | 409 DUPLICATE on the loss: a text, the dialog stays                                                                            | openapi:8933                     | to-build         | `LossDialog.tsx:176-188` (generic text is enough after FX5c-9; Q-free)                     |
| FX5c-13 | Employee delete refused 403 `3.10.5-pending-salary`: the dialog shows why (same words as edit / status)                        | bx1-c:84                         | built            | `CatalogDeleteDialog.tsx:79` (toast `common.errors.forbidden`, az.json:37); own text: Q657 |
| FX5c-14 | Mock: the employee delete refuses 403 `3.10.5-pending-salary` for a role without the salary cell while months are owed (DoD 5) | bx1-c:84                         | to-build         | `src/mocks/handlers/employees.ts` (delete), reuse the PATCH test `:323-336`                |
| FX5c-15 | Only custom roles hit it: the default deleters (Sahib, Mühasib) read salaries                                                  | bx1-c:84                         | n-a              | no default role reaches it; a custom role without `registry.SET_SALARY` does (test)        |

## Behaviour table

| row  | input / action                                                                            | expected result                                                                                | source line           |
| ---- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------- |
| C-1  | edit an owned / leased kvartal, raise «Cərgə arası», backend 422 amount on `rowSpacingCm` | step 1, Q656 text under «Cərgə arası», nothing saved                                           | bx1-c:79              |
| C-2  | same on `rowGroups`                                                                       | step 2, Q656 text under the groups                                                             | bx1-c:79              |
| C-3  | same on `sectionLengthsCm` / `sectionGapCm`                                               | step 3, Q656 text on that field                                                                | bx1-c:79              |
| C-4  | 422 amount on `leaseFee`                                                                  | the lease text under the fee (unchanged)                                                       | wizardErrors.ts:84    |
| C-5  | 422 amount with no field                                                                  | generic toast                                                                                  | wizardErrors.ts:126   |
| C-6  | loss sent, network error, retry the loss                                                  | the same key: the loss once                                                                    | openapi:8933          |
| C-7  | loss sent, network error (written), switch to «köçür», send                               | the move goes with its own key: no 409; both records exist (the user saw an error on the loss) | openapi:8933, :9054   |
| C-8  | move sent, network error, retry the move                                                  | the same move key: the move once                                                               | openapi:9054          |
| C-9  | close the dialog, open again, send                                                        | new keys                                                                                       | LossDialog.tsx:83     |
| C-10 | double click the dialog's save button                                                     | one request                                                                                    | owner rule 2026-11-09 |
| C-11 | mock: loss POST with a move's key                                                         | 409 DUPLICATE, field `clientUuid`                                                              | openapi:8933          |
| C-12 | custom role without the salary cell deletes an employee with owed months                  | 403 pending-salary, the toast text (Q657 a: own text), the row stays                           | bx1-c:84              |
| C-13 | Sahib deletes the same employee                                                           | the balance rule decides (422 `3.10.5-balance` shown in the dialog)                            | openapi:6573          |
| C-14 | custom role deletes an employee with no owed month                                        | deleted                                                                                        | bx1-c:84              |

## Slice summary

- FX5c-13 is already covered in substance: the delete shows the same text the edit / status show for this rule (both use
  the generic 403 text); only the mock rule (FX5c-14) and, if the owner picks it, a dedicated text (Q657) remain.
- Built, no work: FX5c-6, FX5c-7, FX5c-8, FX5c-10, FX5c-13.
- To build: the geometry field mapping and text, two retry keys and the mock 409, the mock delete rule.

## Not verified

- The geometry rule and the delete rule exist only in the BX1 review of the backend code (`bx1-c:79`, `:84`); openapi
  does not describe them on those routes.
- Whether the edit wizard sends unchanged geometry fields on a tenure-only edit (if it does, a fee change could come back
  on `rowGroups`): read `useSaveParcel` before building.
- Which field the backend names when a geometry change and a fee change come together.
