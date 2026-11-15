# Closeout: registry-parties-rp

Date: 2026-11-15
Result: closed

Round 2 passed (no bug or risk open). This file records the one owner question round 2 raised and how it was closed
without asking again (memory rule «map gate questions onto existing answers first»).

| id   | fix file:line                                                                                                                                                                                                                                  | test name                                                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| G-20 | src/features/registry/components/PartiesView.tsx:59 («İmport» for every role, owner Q17 a 2026-10-27: prototype elements without a backend are shown disabled with «tezliklə»; the prototype shows «İmport» to every role, P:271-272, P:17125) | src/test/registryGateRp.test.tsx «G-20 (owner Q17 a): a Viewer also sees the disabled «İmport»» (red before the fix, green after) |

Nits left open as listed in the report: G-5 (detail frame Escape, inventory registry-party-r1), G-6 (caption İ casing),
G-9 rest (the shared ConfirmDialog gap 12px against 8px, P:4114), G-21 (comment line refs, fixed in the inventory),
G-22 (fixed in the inventory). G-19 waits as owner question Q145 (default a built).
