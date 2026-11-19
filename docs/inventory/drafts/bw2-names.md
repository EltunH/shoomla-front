# BW2 - names from the record, no `includeDeleted` (owner Q450 a) - inventory and behaviour table

Status: BW2a (field work) built 2026-11-19; BW2b (plantings + land: variety / product names, mock `listed()`) next.
Reader map: `docs/inventory/drafts/bw2-readers.md`. API need: AN-280 (`docs/API_NEEDS.md`); backend request BR-22
(`docs/backend/w9/BACKEND_REQUESTS.md`).

Rule (Q450 a, vault R-25 `3.10-registry.md:73`, R-55 `Backend Handoff.md:306`): a record shows the name stored on it.
The backend never lists a deleted row and answers 422 to `includeDeleted`; a switched-off (not deleted) row stays in
the list (Q276 b), so the pickers keep filtering `active`. No prototype screen changes: the prototype stores names as
text on its records (P:9696, P:9671), which is what the snapshot reproduces. No new UI text, no layout change.

## BW2a - field work

| #   | input / action                                                                 | expected result                                                                                                                                                                 | source                                                | test                                   |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------- |
| N-1 | Sahə işləri opens (task types, worker categories, staff lists)                 | the three reads carry no `includeDeleted`                                                                                                                                       | BR-22, Q450 a                                         | `fieldWorkNamesBw2a` N-1               |
| N-2 | `GET /v1/work-entries`                                                         | each line has `taskUnit` and `names` for its crew categories and monthly staff                                                                                                  | AN-280                                                | N-2                                    |
| N-3 | a used day-wage category is deleted, then Sİ-007 detail opens                  | «İcra edənlər» names the category as written                                                                                                                                    | R-25; P:15259 (detail crew line)                      | N-3 (red after the API drop)           |
| N-4 | the line's monthly staff and its task are deleted, then Sİ-008 detail opens    | staff names as written; the fact keeps the task's unit («420 metr»)                                                                                                             | R-25; P:15240 fact text                               | N-4 (red after the API drop)           |
| N-5 | a category and a person are deleted, then the October sheet opens              | the «artıq» line and the staff lists name them from the sheet's `names`                                                                                                         | AN-280; P:14540-14543                                 | N-5                                    |
| N-6 | a category is renamed after its records were written                           | old records keep the old name (R-25); `attendance.test` FW-01b nits writes its records under the new names                                                                      | R-25                                                  | `attendance` FW-01b nits               |
| N-7 | pickers (plan drawer, complete dialog, attendance dialog, finance / materials) | live rows only; a deleted person or category is no longer offered (before: `ExpenseDrawer.tsx:311`, `PaymentDialog.tsx:193` offered deleted staff, they had no `active` filter) | Q276 b                                                | finance + materials suites (618 / 618) |
| N-8 | a line or a day without a stored name (older mock records, tests)              | falls back to the list, then «—»                                                                                                                                                | `useFieldWorkLookups.ts` `personName`, `categoryName` | typecheck + suites                     |

Mock: `recordNames` / `taskUnitOf` (`src/mocks/fieldWork.ts`) are taken when a line (seed, plan, import) or an
attendance day is written; the monthly sheet joins its records' `names`. The registry tests that still ask for
`includeDeleted` (D-1, D-3, D-4, RS1a S-21, RS2a) move to the record name in BW2b with the `listed()` change.

Not covered: a still-planned line whose task was deleted completes as a plain task (no `systemKey`, `needsMaterial`
from the line); the backend keeps the FK, so its own completion rules still apply (BR-22).
