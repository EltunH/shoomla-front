# AV1 - shell nav rows, login column, journal actions column, dose header + no-recommendation box, transfer card

Gate: docs/inventory/gates/av-group.md
Status: draft (built 2026-12-05, group AV; group gate `docs/inventory/gates/av-group.md` Result: pass in round 1 (0 bug / 0 risk / 6 nit); nits handled in AVF or kept, see the gate report)

Slice AV1 of group AV (`scripts/parity/av/BUILD-BRIEF.md`). Rows of `docs/AUDIT_2026-11-03.md` (AR-20 :390, AR-22 :392,
FW-18 :429, FW-21 :431, M-13 materials :442), measured in `docs/inventory/drafts/av-not-verified-a.md` (live outputs
`scripts/parity/av/out/a-<id>.txt`). Owner: `docs/questions/av.md` (AR-20, AR-22, FW-18, M-13 = the prototype's measured
value, no question; FW-21 = Q713 Default a).

## Rows

| id    | what                                                                      | P:line                                      | app file                                                                                        | ending                                                                                             |
| ----- | ------------------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| AR-20 | phone nav rows 43 px (padding 12px), 39 px from 820 px                    | P:8606, Shell Logic.md:137                  | `src/app/layout/SidebarNav.tsx:23` `itemClasses`                                                | built                                                                                              |
| AR-22 | 390 login: form column content-tall (no flex:1), brand bar 84 px          | P:8527, P:8532, P:88 / P:8529, P:90-93      | `src/features/auth/components/AuthLayout.tsx:22`, `:37`                                         | built                                                                                              |
| FW-18 | < 820 px the «Əməliyyat» column scrolls with the table; ≥ 820 pinned      | P:63 (media query of the table scroll box)  | `src/features/field-work/components/JournalCard.tsx:324`, `:433`                                | built                                                                                              |
| FW-21 | «hədd ±{pct}%» whenever the DOZA box shows; no-recommendation box at open | P:4832, P:14917, P:4857-4862, P:15094-15103 | `CompleteDialog.tsx:1436-1440`, `src/mocks/agronomy.ts`, `farm-scope/api/farmSettings.ts:52-59` | built (mock) + api-need AN-382 / BR-153 (real backend: no preview, no `NO_RECOMMENDATION`), Q713 a |
| M-13  | transfer card 880 × 536.5 / 350 × 598; phone side padding 22              | P:6478, P:6501-6508                         | `src/features/materials/components/TransferDialog.tsx:172-179`, `:249`                          | built                                                                                              |

Side finding, n-a: FW-21 footnote «kvartal sahəsi» vs prototype «kvartalın sahəsi»: the app text carries the tenant's
term, which takes no case ending (owner Q128, Q155 b); kept.

## Behaviour table

Layout rows: the expected values are the prototype's measured px (owner data, Sahib; `a-<id>.txt`).

| #   | row   | input / action                                                  | expected (prototype)                                                                                                                                                     | source                        |
| --- | ----- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| 1   | AR-20 | 390, open the menu, nav rows                                    | each row 239 × 43, padding 12px, pitch 45 (İdarə paneli top 74, Bağlar & Torpaq 119, Maliyyə 299)                                                                        | P:8606, `a-AR-20.txt`         |
| 2   | AR-20 | 1280, nav rows                                                  | 211 × 39, padding 10px 12px, pitch 41 (74, 115, 279); Reyestr 44                                                                                                         | P:8606                        |
| 3   | AR-20 | 390 «Çıxış»                                                     | 39 px, padding 10px 12px (not the 12px rows)                                                                                                                             | `a-AR-20.txt`                 |
| 4   | AR-22 | 390 login                                                       | brand bar 0..84, form column 390 × 483 at top 84 (padding 26 20 44), form (380 max) 350 × 413 at top 110, first input 270, submit 443                                    | P:8527, P:8532, `a-AR-22.txt` |
| 5   | AR-22 | 1280 login                                                      | form column 609.5 × 900, form top 243.5 (unchanged: the grid cell stretches)                                                                                             | P:8527                        |
| 6   | FW-18 | 390 journal, scroll the table box 400 px                        | «Əməliyyat» th 184 px at x 950 → 550 (scrolls away), not sticky                                                                                                          | P:63, `a-FW-18.txt`           |
| 7   | FW-18 | 1280 journal, scroll 400 px                                     | th pinned at x 1065 before and after (sticky end)                                                                                                                        | P:63                          |
| 8   | FW-21 | open «Tamamla» of a pending «Dərmanlama» with no recommendation | DOZA box with «hədd ±20%» at open (before any quantity) and the box «Bu dərmanlama aqronom tövsiyəsi olmadan aparılır. Səbəb yazın … — qeydə mane olmur.» + reason input | P:4832, P:14917, map §6       |
| 9   | FW-21 | the farm's «Doza kənarlaşma həddi» is 35                        | header «hədd ±35%» (the farm's setting, the backend's value)                                                                                                             | P:14917 (`cfgDozaPct`)        |
| 10  | FW-21 | type 0,5 used                                                   | header stays «hədd ±20%» (the preview's figure)                                                                                                                          | `a-FW-21.txt`                 |
| 11  | FW-21 | save with no reason                                             | refused: «Səbəb yazın …» error under the reason (ok = trimmed ≥ 3, a warning, never a block once given)                                                                  | map §6 P:4860                 |
| 12  | FW-21 | reason «Təcili sirayət» → save                                  | completed; detail shows the no-recommendation reason line                                                                                                                | map §6 `agNoRec {reason}`     |
| 13  | FW-21 | a spray linked to recommendation AQ-001 (Sİ-031)                | no no-recommendation box (the diff box only when names differ)                                                                                                           | map §6                        |
| 14  | FW-21 | «Materialsız tamamla» ticked, no line                           | no recommendation box (owner Q38 b; the no-material reason covers it)                                                                                                    | owner Q38 b                   |
| 15  | FW-21 | real backend 5180                                               | «hədd ±{dosePct}%» from GET /farm-settings; no no-recommendation box (no preview, AN-382 / BR-153)                                                                       | BR-08, AN-75                  |
| 16  | M-13  | 1280 «Transfer» on a stock row                                  | card 880 × 536.5; «Miqdar / Tarix» row 79 tall (hint line 14 px, line-height normal), next row 12 below                                                                  | P:6478, P:6501-6505           |
| 17  | M-13  | 390                                                             | card 350 × 598, side padding 22 (inputs 147 wide)                                                                                                                        | P:6478                        |

## Tests to write first (`src/test/av1ShellFieldWork.test.tsx`)

1. AR-20: the nav link «İdarə paneli» has `py-3` and `md:py-[10px]`; «Çıxış» keeps `py-[10px]` (rows 1-3; geometry live).
2. AR-22: the login `main` has no `flex-1`; the logo has `h-10 md:h-9` (rows 4-5; geometry live).
3. FW-18: the «Əməliyyat» th and the row's last td are `md:sticky md:end-0`, never plain `sticky` (rows 6-7).
4. FW-21: Sİ-014 (Dərmanlama, no recommendation) at open shows «hədd ±20%» and the no-recommendation text; save without
   a reason shows the reason error; with «Təcili sirayət» it completes and the detail names the reason (rows 8, 11, 12).
5. FW-21: farm f1 `dosePct` 35 → «hədd ±35%» at open (row 9).
6. FW-21: Sİ-031 (linked to AQ-001) at open has no no-recommendation text (row 13).
7. M-13: the transfer dialog card has `max-lg:px-[22px]`; the quantity row has `[&_p]:leading-[normal]` (rows 16-17;
   geometry live).

## Build evidence

Tests: `src/test/av1ShellFieldWork.test.tsx`, 9 tests. 8 seen red before the code
(`scripts/parity/av/out/av1-red.txt`: AR-20 class, AR-22 `flex-1`, FW-18 `sticky`, FW-21 «Bu dərmanlama …» / «hədd ±35%»
/ «hədd ±20%» not found, FW-21 complete answered without the reason (not 422), M-13 class), green after
(`av1-green.txt`). The 9th («the entry detail names the no-recommendation reason», row 12) was added after the code and
pins the existing `EntryDetailDialog` text `detailNoRecommendation`: green without this slice's code, not evidence of a
change. Readers of the changed mock (`agronomyOf`): the 8 test files that complete or
read Sİ-014 (`av1-fw-tests.txt`): 2 failed as expected (they completed Sİ-014 without the new reason), fixed by giving
the reason (`fieldWork.test.tsx` spray flow, `fieldWorkNormDose.test.tsx` B-18), green (`av1-fw-tests-2.txt`);
`e2e/fieldWork.spec.ts` spray flow fills the reason too (not run by hand: the pre-push hook runs e2e). Full vitest once
after the mock change: 327 files, 5026 tests passed (`av1-full-vitest.txt`; run before the 9th AV1 test was added).

Commits: `9b8cf117` chore(budget) app 803.9 KB measured, limit 803.7 → 804.0 (mock 344.4 / 344.4 unchanged);
`05c1a191` fix(ui) code + tests (pre-commit verify:fast green, `av1-commit-code.txt`). Bundle: `av1-bundle.txt`.

Live, prototype 8090 (owner data, Sahib) vs app mock 5173 (sahib@); before = `a-<id>.txt` (measured on the unchanged
code, 2026-12-05) and `av1-before-M-13-row.txt`; after = `av1-after-<id>.txt`:

| row   | width | prototype                                                                  | app before                                           | app after                                                                                       |
| ----- | ----- | -------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| AR-20 | 390   | rows at 74 / 119 / 299 / 479, Çıxış 646 (39 px)                            | 74 / 115 / 279 / 443, Çıxış 598                      | 74 / 119 / 299 / 479, Çıxış 646 (39 px): equal                                                  |
| AR-20 | 1280  | 74 / 115 / 279 / 443, Çıxış 598                                            | same                                                 | same (unchanged)                                                                                |
| AR-22 | 390   | form 350 × 413 at 110, column 483 at 84, input 270, submit 443             | form at 274, column 820 at 80, input 435, submit 608 | form 350 × 414 at 110, column 484 at 84, input 271, submit 444                                  |
| AR-22 | 1280  | form 380 × 413 at 243.5, input 403.5, submit 576.5                         | 380 × 414 at 243, 404, 577                           | same (unchanged)                                                                                |
| FW-18 | 390   | th 184 at x 950 → 550 after a 400 px scroll                                | pinned at 191 → 191 (sticky)                         | x 1031 → 631 (static): scrolls away                                                             |
| FW-18 | 1280  | pinned 1065 → 1065                                                         | 1065 → 1065                                          | 1065 → 1065 (sticky, unchanged)                                                                 |
| FW-21 | 1280  | Sİ-202 at open: DOZA, «hədd ±20%», footnote, no-recommendation text        | Sİ-014 at open: DOZA + footnote only                 | Sİ-014 at open: DOZA, «hədd ±20%», footnote, no-recommendation text; 0,5 used: «hədd ±20%» kept |
| M-13  | 1280  | card 880 × 536.5; qty / date inputs at 381.8; İstəyən 472.8; buttons 653.3 | 880 × 539; 380.5; 474; 654.5                         | 880 × 536.5; 381.8; 472.8; 653.3: equal                                                         |
| M-13  | 390   | card 350 × 598, padding 22; qty 142 / date 152 wide at 373; buttons 694    | 350 × 600.5, padding 24; 145 / 145 at 371.8; 695.3   | 350 × 598, padding 22; 147 / 147 at 373; 694                                                    |

Residuals (not fixed, reason):

- AR-22: the form box is 414 vs 413 tall at both widths (inner text, outside this row); first input and submit 1 px
  lower at 390 for that reason. `AuthLayout` also frames the forgot / reset password pages: not measured after the
  change (same prototype `R.loginWrap`, P:8527, by the map; not verified live).
- FW-18 390: the th's resting x is 1031 vs 950. The prototype's th keeps `position: sticky` at 390 inside a page-level
  scroll (its own scroll box P:63), the app's is static now; both scroll away by the same 400 px. Not verified further
  whether the 81 px is the prototype's sticky offset or a column width difference.
- M-13: the date input is 38 vs 39 px tall (it moves nothing: the row height comes from the quantity column); at 390 the
  prototype's native date input takes 152 px (min-content) and the quantity 142, the app's grid gives 147 / 147.

Real backend 5180 (`av1-real.txt`, one Sahib login, in-app navigation, no write): login 390 form at 110, column 484 at
84, input 271, submit 444 (same as the mock); 1280 nav rows 74 / 115 / 279 / 443; journal 1280 th pinned 1065 → 1065,
390 th 1031 → 631 static; `GET /v1/farm-settings` 200 `dosePct=20`. Not seen live on the real backend: the dose header
and the transfer card (no pending spray entry and no stock row with «Transfer» in the real data; no write made for
them), and the 390 nav rows (the probe looked in the hidden sidebar `nav`; the mock run measured them).
