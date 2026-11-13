# Closeout: land-all-detail

Date: 2026-11-13
Result: closed

Round 2 (`land-all-detail.md`) confirmed G-1, G-2, G-4 and G-5 fixed, kept the nits G-3, G-6 and G-7, and found G-8
(risk, caused by the G-1 fix) and the nits G-9 and G-10. The builder closed them here: the code fix has a test seen
red before it, and the whole table of the control (the wait for the orchard's words and fruit names, inventory B-14)
was re-run live under «Bütün bağlar» and under the parcel's own orchard at 1280 and 390
(`closeout-b13b-g8.mjs`, `gate-b13b-words-fail.mjs`, `gate2-b13b-slow.mjs`; outputs
`scripts/parity/s3-b13/out/closeout-*.txt`).

| id   | fix file:line                                                                                                                                                                       | test name                                                                                           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| G-1  | src/features/land/components/ParcelDetailView.tsx:101 (round 1 fix `a89777d`, confirmed fixed in round 2: only the first answer is waited for; the condition changed again for G-8) | gate G-1: the words of the orchard fail under %s: the detail shows with the base word (both scopes) |
| G-2  | src/features/land/api/useParcelMutations.ts:18 (round 1 fix `a89777d`, confirmed fixed in round 2: a parcel write drops the cached «Bütün bağlar» parcel answers)                   | gate G-2: an archived kvartal is not drawn from the «Bütün bağlar» cache while the read runs        |
| G-8  | src/features/land/components/ParcelDetailView.tsx:101 (the wait ends with the first answer of this visit, `isFetchedAfterMount`, not with any older failure)                        | gate G-8: after a failed words read the next detail of that orchard waits again                     |
| G-9  | no code: a nit of the B13a list (the KPI row keeps the cached totals while the organisation rollup refreshes); listed in the report                                                 | none (kept nit)                                                                                     |
| G-10 | docs/inventory/land-all-detail.md (test count 19, the «Not verified live» line of B-21, I-7 now cites the title line :115)                                                          | none (doc)                                                                                          |

Live after the fix: words failing on f2k1, then answering after 2 s on f2k2: the second detail is a skeleton until
«2-ci parsel · Üzüm»; «2-ci kvartal» is in no logged state (both scopes). Words failing alone: the detail shows with
the base word after the retries (about 3.6 s to 5 s) and stays, 7 requests; fruit names failing: «1-ci parsel · —»,
4 requests; a 3 s slow answer: no state with «kvartal» or «· —».

Builder note (PARITY_GATE «Round limit» 7): G-8 came from fixing G-1 without re-running the second-visit case of the
same control. The case is now a test and a saved script.
