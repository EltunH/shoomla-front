# Closeout: registry-party-r1

Date: 2026-11-08
Result: closed

Round 2 (`registry-party-r1.md`) left one bug (R2-1) and one risk (R2-2). The builder fixed R2-1 with a test seen red
before the fix, recorded R2-2 as the backend sort (AN-7), fixed the nits it could and re-ran the Registry tests (14) and
the full suite.

| id   | fix file:line                                                                             | test name                                          |
| ---- | ----------------------------------------------------------------------------------------- | -------------------------------------------------- |
| G-1  | src/features/registry/components/PartyTable.tsx:33 (round 1: the whole header cell)       | R1: a header sorts … (cursor-pointer, select-none) |
| G-2  | src/features/registry/components/PartyBalance.tsx (round 1: the detail title)             | R1: the balance links …                            |
| G-3  | src/features/registry/components/PartyBalance.tsx (round 1: the detail colour)            | R1: the balance links …                            |
| G-4  | src/features/registry/partyFields.ts (round 1: trim before «…»)                           | R1 G-4, G-7 …                                      |
| G-6  | src/mocks/handlers/parties.ts (round 1: the creation order)                               | R1: a header sorts … (off = creation order)        |
| R2-1 | src/features/registry/api/usePartyPickerQuery.ts (landowner pickers by name, `sort=name`) | R1 R2-1: the landowner picker lists by name …      |
| R2-2 | docs/API_NEEDS.md AN-7 (the sort across pages is the backend's), inventory I-1            | none: api-need AN-7                                |

Owner question: G-5 is Q60 / OQ-39. Nits: R2-3 fixed (P:lines), R2-4 fixed (AN-7 text), R2-5 fixed (the name sort
compares the cut text, no title on the name), G-8 open (landowner «0 ₼» in the card line, unreachable), G-13 open
(uppercase «İ» from `lang="az"`, project-wide).
