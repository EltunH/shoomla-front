# Closeout: finance-opening-balance

Date: 2026-11-10
Result: closed

Round 2 (`finance-opening-balance.md`) left one risk (R2-1, the rest of G-4) and three nits. The builder fixed R2-1 with
a test seen red before the fix, fixed the nits R2-2 and R2-4, recorded R2-3 as an app decision (inventory I-9), and
re-ran the gate scripts `gate-r2-stale.mjs` and `gate-r2-app.mjs` at 1280 and 390 («Yaz» rgb(203, 213, 225) disabled
after a failed re-read; «Bağla» / «Geri» hover filter brightness(1)), the opening tests (18) and the full suite.

| id   | fix file:line                                                                                 | test name                                                                  |
| ---- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| G-1  | src/features/finance/components/OpeningBalanceDialog.tsx:236 (round 1: `variant="danger"`)    | I-18 (gate G-1): «Ləğv et» is the red action once the reason has 3 letters |
| G-2  | src/features/finance/components/OpeningBalanceDialog.tsx:35 (round 1: `_pnum` separators)     | I-9 (gate G-2, G-3): the amount reads like `_pnum`                         |
| G-4  | src/features/finance/components/OpeningBalanceDialog.tsx:331 (round 1: the list error)        | I-24 (gate G-4): a failed list read shows the error and keeps «Yaz» off    |
| G-5  | docs/inventory/finance-opening-balance.md I-25 (api-need AN-167, audit lines)                 | none: api-need AN-167                                                      |
| G-6  | docs/inventory/finance-opening-balance.md I-22, I-23 (rows for behaviour already equal)       | none: measured equal live in round 1 and round 2                           |
| R2-1 | src/features/finance/components/OpeningBalanceDialog.tsx:106 (`!list.data \|\| list.isError`) | I-24 (gate R2-1): a failed re-read after a save keeps «Yaz» off            |

Owner questions: G-3 is Q75, G-7 is Q76 (`MORNING_QUESTIONS.md`, defaults applied). Nits: R2-2 fixed (`Bağla` /
`Geri` `hover:brightness-100`), R2-3 recorded as an app decision in I-9 (half up on the digits; the backend stores
qepik), R2-4 fixed (logic P:lines in the inventory and the code comments), G-10 stays (a stale-list 422 shows the
generic error; after R2-1 «Yaz» is off whenever the list is not current).
