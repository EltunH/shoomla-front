# Closeout: upr2-user-override

Date: 2026-12-10
Result: closed

Round 2 (`upr2-user-override.md`, «## Round 2») confirmed G-1 .. G-5 fixed and G-6 fixed for the journal, and found
G-7 (bug: the staff month dialog of the attendance tab still crashed in the G-6 state), G-8 (nit: stale DOC2 ref) and
G-9 (nit: the journal counter total counts the hidden rows). G-7 and G-8 are closed here with a fix (G-7 with a test
seen red without it); G-9 stays listed with its reason. The round 1 rows are listed with their fix commit `d0793a55`
(map: `scripts/parity/gates/upr/R2-FIXES.md`).

The inventory stays in `docs/inventory/drafts/` (its rows use `UPR2-n` ids, not the `I-n` rows
`scripts/check-inventory.mjs` reads; as the OB / AGV inventories).

| id  | fix file:line                                                                                                                                                                                                                                   | test name                                                                                                                                                                               |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | `src/features/audit/change.ts` (rights cells in the role editor's words, equal parts without an arrow), `src/mocks/handlers/users.ts` (diff opens with the user name and the farm), az / en `audit.switch`; DOC2 BR-185 journal line (d0793a55) | `src/test/upr2R1Fixes.test.tsx` «G-1 mock: …», «G-1 app: list row and detail read …»                                                                                                    |
| G-2 | inventory B30 wording (5c6c610c)                                                                                                                                                                                                                | doc fix, no test                                                                                                                                                                        |
| G-3 | `src/mocks/handlers/users.ts` PATCH keeps the user before the change for the scope-cut row (d0793a55)                                                                                                                                           | «G-3: the scope cut «təmizləndi» takes «new» from the role held on that farm before the change»                                                                                         |
| G-4 | inventory refs (5c6c610c)                                                                                                                                                                                                                       | doc fix, no test                                                                                                                                                                        |
| G-5 | `src/features/registry/components/UserPermissionsDialog.tsx` «İmtina» disabled while a write runs (d0793a55)                                                                                                                                    | «G-5 save: …», «G-5 reset: …»                                                                                                                                                           |
| G-6 | `src/features/field-work/components/JournalCard.tsx` keeps the rows of the view's farms (d0793a55)                                                                                                                                              | «G-6: «Bütün bağlar» field work with no right left on f2: f1 rows shown, no f2 row, no crash»                                                                                           |
| G-7 | `src/features/field-work/components/AttendanceView.tsx` `StaffMonthDialog` lists only the lines of the view's farms (`farmIds` prop), the same rule as G-6                                                                                      | «G-7 (round 2): the staff month dialog in the same state opens without the f2 lines, no crash» (red: «Error: No catalogues for f2», «Unable to find role="dialog"»; `closeout-red.txt`) |
| G-8 | inventory Scope ref `DOC2-2026-12.md:1865-1973`                                                                                                                                                                                                 | doc fix, no test                                                                                                                                                                        |

G-9 (counter «8 / 32 qeyd» while 28 rows show, in the G-6 state only): stays open. The total is the backend's
`meta.total`; the frontend does not recount it (non-negotiable «the backend calculates everything»). Root: the mock
answers `GET /work-entries?farmId=all` with rows of a farm the user reads no module on; whether the real backend does is
not verified. Follow-up for the backend document: the «Bütün bağlar» read should answer only the farms the caller reads
the module on, and its `meta.total` with them.

Runs: `scripts/parity/upr/out/closeout-red.txt` (1 failed), `closeout-green.txt` (3 files, 61 tests: upr2R1Fixes,
attendance, contractBW8c3), typecheck ok. Full vitest and e2e run in the pre-push hook of this slice's push.
