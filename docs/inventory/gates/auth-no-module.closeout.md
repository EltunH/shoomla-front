# Closeout: auth-no-module

Date: 2026-11-08
Result: closed

Round 2 (`auth-no-module.md`) left one risk (G-6) and the doc risk G-8. The builder fixed G-6 with a test seen red before
the fix, corrected the inventory (G-8, G-9) and the map (G-10), and re-ran the auth tests (11) and the full suite.

| id  | fix file:line                                                                         | test name                                          |
| --- | ------------------------------------------------------------------------------------- | -------------------------------------------------- |
| G-1 | src/pages/LoginPage.tsx:35 (round 1: green success toast)                             | AR-28 (toast role status)                          |
| G-3 | docs/inventory/auth-no-module.md I-7 (deferred Q62)                                   | none: owner Q62                                    |
| G-4 | src/features/auth/components/LoginForm.tsx:90 (round 1: locked while the logout runs) | AR-28 (button disabled until the logout answers)   |
| G-6 | src/pages/LoginPage.tsx:37 (the session ends at once; the lock is global)             | AR-28 (no token while the logout runs, red before) |
| G-8 | docs/inventory/auth-no-module.md I-5, I-7 (deferred Q62)                              | none: inventory                                    |

Owner question: G-2 / G-3 are Q62 / OQ-41. Nits: G-5 rows added, G-7 open (no request timeout, older than this slice),
G-9 refs fixed, G-10 map fixed.
