# OA1 - Audit jurnalı: header orchard (Q678 b), detail close (Q679 b), backend filters (Q677 b)

Gate: docs/inventory/gates/oa-group.md

Status: draft (built 2026-12-06, group OA; group gate `docs/inventory/gates/oa-group.md` Result: pass in round 1 (0 bug / 0 risk / 4 nit); G-1 / G-2 fixed in OAF `ca047770`, G-3 / G-4 kept, see the gate report)

Screen `/audit` (`src/features/audit/`). Owner answers of 2026-12-06 (`docs/questions/lg.md` Q677 b, Q678 b, Q679 b);
brief `scripts/parity/oa/BUILD-BRIEF.md`. Map `wiki/prototype/Audit Logic.md` §1-§10; the built state is LG1 .. LG4 +
LGF (`docs/inventory/drafts/lg*.md`). Q677 b and Q678 b have no prototype (the prototype ignores the orchard, P:10122-10182,
and has only dates + search, P:2848-2861): the expected values below are the owner's words and the backend contract.

Backend contract (read only, `C:\Users\user\Desktop\Shoomla Backend\src\modules\audit\`):

- `audit-list-query.dto.ts:47-79`: `module` string[] (repeat the key, at most 50), `operation` ONE string (exact code,
  `IsString`, at most 100), `farmId` uuid, `rejected` `true` / `false`.
- `audit.repo.ts:52-68`: `farm_id = farmId` (a row without a farm is not in an orchard's list), `source_module = ANY(module)`,
  `operation = $` (exact), `rejected` true → `error_code IS NOT NULL`.
- `audit.constant.ts:7-37`: the stored module codes (`land`, `tenure`, `plantings`, `field-work`, `materials`, `finance`,
  `agronomy`, `irrigation`, `machinery`, `fuel`, `registry:*` (11 lists), `registry:users`, `auth`, `report`, `settings:farm`,
  `platform`). Refusal rows store the route's permission subject instead (by design, :3-5): the «Rədd» chip finds them.
- An export writes its own row with the export's `farmId` (`land/services/parcel.service.ts:68-77`).

Operation words: the backend codes are 154 (`scripts/parity/lg/out/lg2-be-operations.txt`); the table already shows them by
the action word (`labels.ts` `operationBadge`: the whole code or its last part). The filter offers those words (the reader
never sees a code). The backend takes one exact code: a word that is the code's last part (`created` for `parcel_created`)
needs the backend (BR-156, AN-385). Until then the real backend gets the first word of the choice as `operation` (the auth
words `login`, `logout`, `password_reset`, `refresh_reuse_detected` are whole codes and work; the others list no row), the
mock answers the BR-156 shape.

## Rows

| id     | element / rule                                                                                                                                                                                   | source                                    | ending           | evidence («Build evidence»)     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ---------------- | ------------------------------- |
| OA1-1  | List query sends `farmId` of the header orchard; «Bütün bağlar» sends none                                                                                                                       | Q678 b, dto :70-73                        | built            |                                 |
| OA1-2  | Header orchard change: a new read with the new `farmId`; the rows asked start at 50 again                                                                                                        | Q678 b «re-read when the orchard changes» | built            |                                 |
| OA1-3  | «İxrac» → «Audit jurnalı»: preview and file send the orchard's `farmId` (none under «Bütün bağlar»); the hint names the orchard                                                                  | Q678 b, LG4-33 (b → the orchard)          | built            |                                 |
| OA1-4  | Mock: `farmId` takes the mock's farm ids (`f<n>`, not uuids); the export's own row carries the export's orchard                                                                                  | parcel.service.ts:68-77                   | built            |                                 |
| OA1-5  | «Audit qeydinin təfsilatı» closes on Escape; focus back on the row's «Bax»                                                                                                                       | Q679 b, LG4-28                            | built            |                                 |
| OA1-6  | Closes on an outside click; focus back on «Bax»; × as before                                                                                                                                     | Q679 b                                    | built            |                                 |
| OA1-7  | «Modul» select, first «Modul — hamısı»; one choice per module word (codes grouped by `moduleLabel`); sends every code of the word as `module`                                                    | Q677 b, dto :47-52, constant :7-37        | built            |                                 |
| OA1-8  | «Əməliyyat» select, first «Əməliyyat — hamısı»; one choice per action word (words shared by two codes are one choice); sends `operation`                                                         | Q677 b, dto :59-63                        | built + api-need | AN-385, BR-156                  |
| OA1-9  | «Yalnız rədd» chip (toggle, `aria-pressed`): on sends `rejected=true`, off sends nothing                                                                                                         | Q677 b, dto :75-79, PATTERNS §5 chips     | built            |                                 |
| OA1-10 | The three combine with each other, the search, the dates and the head sort (all sent together)                                                                                                   | Q677 b                                    | built            |                                 |
| OA1-11 | A change of module, operation, «Rədd» (or the orchard) starts the list at 50 rows again; a date / sort keeps the rows asked as before                                                            | Q677 b «paging back to page 1»; P:17144   | built            |                                 |
| OA1-12 | «× Təmizlə» also clears module, operation and «Rədd»; keeps the sort and the rows asked (P:17145)                                                                                                | Q677 b                                    | built            |                                 |
| OA1-13 | The audit export follows the three filters (same keys as the list)                                                                                                                               | Q677 b, lg.md «sual olmayanlar»           | built            |                                 |
| OA1-14 | Layout 1280: line 1 lock text left, the three new controls right; line 2 search … «× Təmizlə» right as before; no overlap                                                                        | owner «UI nəzərə alınmalıdır»             | built            |                                 |
| OA1-15 | Layout 390: everything wraps inside the 360 card; selects share one line (flex-1); no sideways scroll, no overlap, nothing outside the viewport                                                  | owner «nə mobildə …»                      | built            |                                 |
| OA1-16 | No row for a filter: the empty block (P:2862-2867) as for any empty result                                                                                                                       | LG3                                       | built            |                                 |
| OA1-17 | Every new word in az and en (`audit.filters.*`); aria-labels reuse the table heads «Modul» / «Əməliyyat»                                                                                         | CLAUDE.md                                 | built            |                                 |
| OA1-18 | The count «{n} / {hamısı} qeyd»: both figures in the same orchard scope; the second (`totalAll`) counts the picked orchard's rows (all orchards under «Bütün bağlar»), without the other filters | Q678 b, BR-119 (amended), gate OA G-1     | built + api-need | BR-119; test T1c; `oaf-app.txt` |

The page writes nothing: «Bütün bağlar» view-only is n-a. No request button is added (the selects and the chip only change
the list's query; the list read has its own skeleton / error state).

## Behaviour table

| #     | input / action                                                    | expected                                                                                                             | source                |
| ----- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------- |
| B1-1  | open with header orchard Quba Bağı (`f1`)                         | `GET /v1/audit?…&farmId=f1`                                                                                          | Q678 b                |
| B1-2  | open with «Bütün bağlar»                                          | no `farmId`                                                                                                          | Q678 b                |
| B1-3  | header orchard f1 → f2                                            | one new read with `farmId=f2`; «Daha … göstər» shows 50 again                                                        | Q678 b                |
| B1-4  | «İxrac» → «Audit jurnalı» under f1                                | preview + file `farmId=f1`; hint «Audit jurnalı — Quba Bağı (yuxarıda seçilmiş bağ) · n sətir…»; n = list total      | Q678 b, LG4-33        |
| B1-5  | the same under «Bütün bağlar»                                     | no `farmId`; hint «… — bütün bağlar · n sətir…»                                                                      | Q678 b                |
| B1-6  | export under f1, close                                            | the newest row of the f1 list is the export's own «Hesabat · ixrac»                                                  | parcel.service :68-77 |
| B1-7  | detail open, Escape                                               | closed; focus on that row's «Bax»                                                                                    | Q679 b                |
| B1-8  | detail open, outside click                                        | closed; focus on «Bax»                                                                                               | Q679 b                |
| B1-9  | detail open, Tab ×3                                               | focus stays inside (unchanged)                                                                                       | LG4 T2                |
| B1-10 | «Modul» = «Modul — hamısı» (default)                              | no `module`                                                                                                          | dto :47-52            |
| B1-11 | «Modul» = «Bağlar & Torpaq»                                       | `module=land&module=tenure`; only those rows                                                                         | constant :16, :24     |
| B1-12 | «Modul» = «Reyestr»                                               | every `registry:*` code except `registry:users` (11 keys)                                                            | constant :25-36       |
| B1-13 | «Modul» back to «hamısı»                                          | no `module`                                                                                                          |                       |
| B1-14 | «Əməliyyat» = «yaradıldı»                                         | mock: `operation=created&operation=planned`; rows whose code ends `_created` / `_planned`; real: `operation=created` | BR-156                |
| B1-15 | «Əməliyyat» = «giriş etdi»                                        | `operation=login`; the sign-in rows (works on the real backend too)                                                  | dto :59-63            |
| B1-16 | the operation list                                                | no «rədd edildi» (the chip does that); no word twice                                                                 | labels.ts             |
| B1-17 | «Yalnız rədd» click                                               | `aria-pressed` true, `rejected=true`; only refusal rows                                                              | dto :75-79            |
| B1-18 | «Yalnız rədd» click again                                         | `aria-pressed` false, no `rejected`                                                                                  |                       |
| B1-19 | module + operation + «Rədd» + search «fin» + a date + a head sort | one read with every key                                                                                              | Q677 b                |
| B1-20 | 100 rows shown, then a module chosen                              | the list asks 50 again (one page read, «Daha 50 göstər»)                                                             | Q677 b                |
| B1-21 | filters set, «× Təmizlə»                                          | the three back to default, search / dates default; sort kept                                                         | P:17145               |
| B1-22 | filters set, «İxrac» → «Audit jurnalı»                            | preview + file carry `module`, `operation`, `rejected`                                                               | Q677 b                |
| B1-23 | a filter with no row                                              | the empty block                                                                                                      | P:2862-2867           |
| B1-24 | keyboard: Tab from the lock text                                  | Modul → Əməliyyat → Yalnız rədd → search → dates → «× Təmizlə»                                                       | DOM order             |
| B1-25 | 1280 layout                                                       | 2 control lines, new controls right-aligned on line 1; doc scrollWidth = 1280; no overlap                            | owner                 |
| B1-26 | 390 layout                                                        | doc scrollWidth = 390; no overlap; every control inside 15 .. 375                                                    | owner                 |

## Tests to write first (`src/test/oa1Audit.test.tsx`, plus the LG tests that pin the old answers)

1. T1 B1-1, B1-2, B1-3: `farmId` per orchard, none under «Bütün bağlar», a switch re-reads (new: replaces lg1 T1 / T8 farmId lines).
2. T2 B1-4, B1-5, B1-6: export preview / file `farmId`, hint names the orchard; the export's own row in the f1 list
   (changes lg4 T9 / T10).
3. T3 B1-7, B1-8: Escape and outside click close, focus on «Bax» (changes lg4 T2, lg2 Escape line).
4. T4 B1-10 .. B1-13: module choices, keys, rows.
5. T5 B1-14 .. B1-16: operation choices (no duplicates, no «rədd edildi»), keys on the mock, the real-backend first word.
6. T6 B1-17, B1-18: «Yalnız rədd» toggle, key, rows.
7. T7 B1-19, B1-20, B1-21: combined keys, 50 again after a filter, «× Təmizlə» clears the three.
8. T8 B1-22: export carries the filters.
9. T9 B1-24, OA1-14/15 classes: DOM order and the layout classes (the evidence is the live geometry).
10. Mock: `farmId=f1` is not a 422; `operation` words match by last part.

## Build evidence

- Code: `src/features/audit/api/auditApi.ts` (`AuditFilter`, `filterQuery`), `src/features/audit/labels.ts`
  (`AUDIT_SOURCES`), `src/features/audit/components/AuditView.tsx` (the filter group, `scope` of the rows asked, «×
  Təmizlə», export `typeQuery`), `AuditDetail.tsx` (no `dismissible={false}`), `src/features/exports/components/
ExportDrawer.tsx` (the hint names the orchard for every type; the audit query still skips the screen's `farmId=all`),
  mocks `src/mocks/handlers/audit.ts` (`farmId` not uuid-checked, `operation` repeated words), `src/mocks/handlers/
exports.ts` (the export row's `farmId`), locales `audit.filters.*`.
- Tests: new `src/test/oa1Audit.test.tsx` (T1, T1b, T3, T4, T5, T5b, T6, T6b, T7, T8, T9); the LG tests that pinned
  Q678 a / Q679 a changed to b: lg1 T1, T8; lg2 T6 (Escape line); lg3 T16; lg4 T2, T9, T10 (hint, `farmId`), T11 (hint);
  lgf T14 (hint). Red before the code: `scripts/parity/oa/out/oa1-red.txt` (19 failed: every new test and every changed
  line). T6b (mock `rejected=true`) was added after the code and was green at once: the mock had that filter already, it
  is a guard, not evidence. Test-only fixes after the code (seen failing for a test reason, not a code reason): the
  registry count is 11 (not 12), a cached key is not read again (T4 / T6 / T7 assert the controls and rows instead),
  the outside click goes through `user.click` on the overlay. Green: `scripts/parity/oa/out/oa1-green.txt` (9 files, 101
  tests). Full vitest (shared mocks and `ExportDrawer` changed): `scripts/parity/oa/out/oa1-full-vitest.txt` 333 files,
  5065 tests passed.
- Live, mock 5173 (`scripts/parity/oa/oa1-audit-app.mjs`): 1280 `oa1-app-mock-1280.txt` - 2 control lines (line 1: lock
  text 311..644, Modul 776 w170, Əməliyyat 954 w170, Yalnız rədd 1132 w97, right edge 1229; line 2: search 484 .. ×
  Təmizlə right edge 1229 as before), no overlap, doc scrollWidth 1280; bar height 85 → 100. 390 `oa1-app-mock-390.txt` -
  Modul 35 w156 and Əməliyyat 199 w156 on one line, chip under them, then the old lines; no overlap, nothing outside the
  viewport, doc scrollWidth 390; bar height 199 → 276. Requests: `farmId=f1`, module `finance`, operation
  `created|planned`, `rejected=true`, all together; «× Təmizlə» empties them; Escape and outside click close (0
  dialogs), focus back on «Bax»; export hint «Audit jurnalı — Quba Bağı (yuxarıda seçilmiş bağ) · 0 sətir.», preview
  `farmId=f1 module=finance`; orchard switch f1 → f2 one read `farmId=f2`; «Bütün bağlar» no `farmId` (3 rows),
  «giriş etdi» `operation=login` 1 row, «Yalnız rədd» 0 rows. Before: `oa1-before-1280.txt`, `oa1-before-390.txt`
  (their «rows» used a first, cruder line count; the boxes are the evidence).
- Live, real backend 5180 (one Sahib login, in-app navigation only): `oa1-app-real-1280.txt` - `farmId=<Demo Bağı uuid>`
  200 44 rows; `module=finance` 200 6 rows; `operation=created` 200 0 rows (AN-385 / BR-156 as expected); `rejected=true`
  200; the same geometry as the mock at 1280; Escape / outside click close; export preview 404 (the route does not exist
  on the backend yet, AN-115 / AN-174, not this slice). «Bütün bağlar» on the real backend not run (the run clicked the
  already selected Demo Bağı): not verified there.
- Bundle: app 805.3 KB (was 804.7, limit raised to 805.4 in its own commit), mock 344.4 KB, finance chunk 239.8 KB.
- AN-385, BR-156.
