# Gate: fieldwork-signout-clears-view

Date: 2026-11-09
Checked: owner answer Q66 b (`MORNING_QUESTIONS.md:75`); prototype P:16719-16735 (code read: `login` sets only
`loggedIn` / `view`, `logout` resets `view`, `drawer` and dialogs but not `fwTab` P:14521 / `davAy` P:14522 / the
journal range); app `/field-work` journal and «Davamiyyət tabeli»; widths 1280 / 390; next user Menecer, Operator,
Sahib; owner data not needed
Result: pass

Round 1 of 2. No open finding.

## How it was checked

`node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/gate-s2/signout.mjs <width> <next email> <normal|fail|same>`:
Sahib sets from 2026-10-01, to 2026-10-31, status «Tamamlandı» (`COMPLETED`), search «Sİ-01», tab «Davamiyyət tabeli»,
month 2026-09, then signs out with «Çıxış» (390: via «Menyunu aç») and the next user signs in on the same page.

| row        | measured                                                                                                                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| for I-1    | 1280 Menecer, 390 Sahib, 390 Operator: next view `{"from":"2026-10-09","to":"2026-11-09","status":"","search":""}` (the default), «Jurnal» `aria-pressed=true`                                                                                                                                    |
| for I-2    | 1280 Menecer, 390 Sahib: month `2026-11` (current). The Operator has no sheet month (no «Ay:» on its tab, `canReadAttendanceReport` false)                                                                                                                                                        |
| for I-3    | `same` 1280 and 390: Əkmələr and back without a sign-out → tab attendance, month `2026-09`, journal `{"from":"2026-10-01","to":"2026-10-31","status":"COMPLETED","search":"Sİ-01"}` kept                                                                                                          |
| for I-4    | not verified live (needs a refused refresh); test «Q66 b: the session ending on its own …» green; the bridge calls `endSession()` on a refused refresh (`src/features/auth/sessionBridge.ts:41`), the store subscription resets on `accessToken` non-null → null (`useJournalViewStore.ts:21-25`) |
| edge, fail | `fail` 1280: the page's own MSW worker answers `POST /auth/logout` with a network error (hits 1, console `net::ERR_FAILED`); still on `/login`, next view default, month `2026-11` (`useLogoutMutation.ts:27-30` onSettled)                                                                       |
| edge, null | the store starts null (`useJournalViewStore.ts:14`); every run above signs in fresh and signs out with a changed view; a sign-out with a never-changed view was not run separately (the reset sets null over null)                                                                                |

Page width: `scrollWidth = clientWidth` at 1280 and 390. Console: only the 401 refresh probe before the sign-in (and the
forced `ERR_FAILED` in `fail`).

| id  | severity | finding | prototype | app |
| --- | -------- | ------- | --------- | --- |

Result: pass
