# Inventory: field work - a sign-out clears the journal and attendance view

Status: complete
Gate: docs/inventory/gates/fieldwork-signout-clears-view.md
Prototype: P:16719-16735 (`logout` / `login` keep the page state; the owner chose otherwise)
Owner answer: Q66 b (2026-11-08, `MORNING_QUESTIONS.md` «Owner answers 2026-11-08»)

Scope: the field-work session view (`useJournalViewStore`: journal dates, filters, search, tab, attendance month) is
reset when the session ends (sign-out, or the session expiring), so the next user of the device starts from the
defaults. Not here: other session stores (plantings search and draft, registry sort; not asked, listed for the owner
in the closeout), the persisted farm choice (`shoomla.farm-scope`, a preference, Q47 era).

Logic source: `wiki/prototype/Field Work Journal Logic.md` (view state); journal range closeout G-8.

| id  | element                                                        | prototype                                      | status | ref                                                     | gap                                    |
| --- | -------------------------------------------------------------- | ---------------------------------------------- | ------ | ------------------------------------------------------- | -------------------------------------- |
| I-1 | Sign-out resets the journal dates, filters, search and the tab | P:16719-16735 (kept there)                     | built  | src/features/field-work/store/useJournalViewStore.ts:21 | owner Q66 b: app differs on purpose    |
| I-2 | Sign-out resets the attendance month                           | P:16719-16735 (kept there)                     | built  | src/features/field-work/store/useJournalViewStore.ts:21 | same                                   |
| I-3 | Leaving the module and coming back, same user, keeps the view  | P:14521-14522, P:14546                         | built  | src/features/field-work/store/useJournalViewStore.ts:10 | journal range I-5, must stay unchanged |
| I-4 | The session expiring (refresh refused) resets the view as well | P:16719-16735 (no session end clears it there) | built  | src/features/field-work/store/useJournalViewStore.ts:21 | same end-of-session path               |

## Behaviour table

| row     | input / action                                                                                            | expected result                                          | source                        | test                                                                        |
| ------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------- |
| for I-1 | Sahib sets dates 2026-10-01..2026-10-31, status «Tamamlandı», search «Sİ-01»; signs out; Menecer signs in | journal shows the default range, no status, empty search | Q66 b                         | Q66 b: a sign-out clears the journal and attendance view …                  |
| for I-1 | same, tab «Davamiyyət tabeli»; sign out; sign in                                                          | tab «Jurnal»                                             | Q66 b                         | Q66 b: a sign-out clears the journal and attendance view …                  |
| for I-2 | attendance month 2026-09; sign out; sign in                                                               | the current month                                        | Q66 b                         | same (the month)                                                            |
| for I-3 | set a filter, open Əkmələr, come back (no sign-out)                                                       | the filter kept                                          | P:14521-14522 (I-5 range)     | journal range: the dates and filters survive leaving the module (unchanged) |
| for I-4 | set a filter; the refresh is refused (session expired) and the user signs in again                        | the default view                                         | session expiry path           | Q66 b: the session ending on its own (refresh refused) clears the view too  |
| edge    | sign out with the view never changed (store still null)                                                   | nothing breaks, default view after sign-in               | -                             |                                                                             |
| edge    | the logout request fails (network)                                                                        | the view still resets (local session always ends)        | `useLogoutMutation` onSettled |                                                                             |

Tests: `src/test/fieldWork.test.tsx` «Q66 b: a sign-out clears …» and «Q66 b: the session ending on its own …» red
before the code 2026-11-08 (the next user opened on «Davamiyyət tabeli»; the store kept the view), green after; the
journal range tests (same user keeps the view) stay green. The edge rows: a never-changed view is null already; a failed
logout request still ends the local session (`useLogoutMutation` onSettled), which triggers the same reset.

Gate round 1 (2026-11-09): Result: pass; its nits (prototype line citations) fixed in the rows above.
