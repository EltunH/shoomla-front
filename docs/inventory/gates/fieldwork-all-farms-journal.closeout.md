# Closeout: fieldwork-all-farms-journal

Date: 2026-11-08
Result: closed

Round 2 (`fieldwork-all-farms-journal.md`) failed on two new risks (G-15, G-16), one open risk (G-8) and nits. The builder
fixed them with tests (G-15 / G-16 seen red with the old code), corrected the inventory and re-ran the field-work suite
and `npm run verify`.

| id   | fix file:line                                                                                                               | test name                                                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| G-1  | fixed in round 1 (useFieldWorkLookups.ts `useParcelLabel`), confirmed fixed by round 2                                      | FW-01a round 1                                             |
| G-2  | fixed in round 1 (useFieldWorkMutations.ts, the all-orchards key), confirmed fixed by round 2 (W1-W8)                       | none: live gate check (I-9)                                |
| G-3  | fixed in round 1 (filters as page state), confirmed fixed by round 2                                                        | FW-01a round 1; FW-01a round 2: the search and the dates … |
| G-4  | fixed in round 1 (options from the rows), confirmed fixed by round 2                                                        | FW-01a round 1; FW-01a round 2: equal kvartal names …      |
| G-5  | filed: audit FW-22 (drawer orchard choice), its own slice                                                                   | none: filed                                                |
| G-6  | fixed in round 1 (parallel catalogues), confirmed fixed by round 2                                                          | FW-01a round 2: one orchard catalogue failing …            |
| G-7  | filed: task_plan.md FW-01 row (reversed range keeps pending in the mock, P:11004)                                           | none: filed                                                |
| G-15 | src/features/field-work/components/JournalCard.tsx:90 (a kept name waits for the every-line read: skeleton, no empty state) | FW-01a round 2: a kept kvartal name waits …                |
| G-16 | src/features/field-work/components/JournalCard.tsx:91 (an absent name: 0 lines locally, no `parcelIds=-` read)              | same (`parcelIds` never «-»)                               |
| G-8  | src/test/fieldWork.test.tsx FW-01a round 2 (4 tests) and the behaviour table (7 new rows)                                   | FW-01a round 2: … (I-3, I-8, I-10, I-11, I-12)             |
| G-17 | none: parity with the prototype (P:8652, P:11009), recorded in the I-8 behaviour row                                        | none: parity                                               |
| G-18 | src/features/field-work/components/FieldWorkView.tsx:406 (comment); `fieldWork.allFarmsNotice` removed from az / en         | none: comment and key                                      |
| G-19 | docs/inventory/fieldwork-all-farms-journal.md I-7, the date-dependent row, G-9 filed in `task_plan.md`                      | none: inventory                                            |
| G-20 | docs/API_NEEDS.md AN-150 (distinct names endpoint)                                                                          | none: api-need                                             |

Nits G-9 (filed in task_plan.md), G-10 (phone pinned column, parity nit, unchanged), G-11 / G-13 (fixed in round 1, tests above), G-12 (refs, see G-19), G-14 (an orchard missing from `user.farms`, cannot happen with AN-150 scope, unchanged). Not verified: G-16 against a real backend.
