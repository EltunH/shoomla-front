---
type: log
updated: 2026-12-24
tags: [log]
---
# Log

Back to [[index]].

## [2026-10-26] build | Scaffold and tooling
- Vite 8 + React 19 + TS 6.0 strict, Tailwind 4, ESLint 9 + boundaries, Prettier, husky, Vitest, MSW (commit f18ab63).
- Verify: typecheck, lint, test, build green.

## [2026-10-26] build | Shared UI, API client, i18n, auth core, app shell, registry
- WIP commits b63e099, 0bd01e7, d0aa598. Verify at each commit: typecheck, lint, tests, build green.

## [2026-10-26] build | Router, bootstrap, tests, e2e, repo docs
- Router with lazy pages and role guards, MSW browser start, Vitest app-level tests, Playwright flow (desktop + phone),
  repo CLAUDE.md, ARCHITECTURE, CONTRIBUTING, GLOSSARY, API_NEEDS, ADR 0001-0006.
- Commits 635ab82, 528a67c, 9ef9bbb.

## [2026-10-26] ingest | Frontend wiki created
- Pages: [[index]], [[Frontend Overview]], [[Module Status]], [[Auth and Shell]], [[Registry]], [[Field]], [[Modal]],
  [[ConfirmDialog]], [[Drawer]], [[Table and CardList]], [[Data States]], [[ADR Index]], [[API Needs]],
  [[Open Questions]].
- Verify: `npm run verify` green (typecheck, lint, i18n parity 164 keys, 28 tests, build); `npm run e2e` 2 passed.

## [2026-10-27] decision | Q1 and Q2 answered; shell chunk fix
- Q2: no backend spec yet, keep the Zod + MSW contract. Q1: httpOnly refresh cookie; frontend + mock implemented,
  ADR 0004 revised, AN-1 updated. Registry code moved out of the shell chunk (commit c5e209b).
- Pages: [[Auth and Shell]], [[Frontend Overview]], [[ADR Index]], [[Open Questions]], [[API Needs]].
- Verify: vitest 30 passed; e2e 2 passed (incl. reload).

## [2026-10-27] build | Orchards & Land iteration 1
- Feature `features/land`, pages `/orchards` and `/orchards/:parcelId`, MSW land handlers, LAND_SPEC.md extract,
  AN-13..AN-23, Q13-Q16, `shared/ui/KpiCard`, locale-independent number/date separators.
- Pages: [[Orchards and Land]], [[KpiCard]], [[Drawer]], [[Module Status]], [[index]].
- Verify: see the commit gate output in progress.md (typecheck, lint, i18n, tests, build) and e2e 4 passed.

## [2026-10-27] build | Tenure, owner answers Q3-Q17, visual parity
- Tenure (commit ac03677); Q3-Q16 answered; visual parity pass on owner instruction (8788b89, 59ec868); Q17
  answered (disabled «tezliklə» placeholders, next session).
- Pages: [[Orchards and Land]], [[Module Status]], [[Open Questions]], [[Visual Parity]], [[index]], [[API Needs]].
- Verify: typecheck ok, lint ok, i18n 329 keys ok, 56 tests passed, build ok, e2e 4 passed.

## [2026-10-27] build | Q17 placeholders, typography root cause, second visual pass, review fixes
- [[ComingSoon]] on prototype controls without a backend (9832b20). Root cause of most drift: no Inter and a 1.5
  line height; fixed (419fd19) and every built screen re-measured (282a367, 896e467). `/code-review` high on the
  range: 10 findings, all fixed (da43fb8, 2d09686) - e.g. tailwind-merge did not know custom radius tokens.
- Pages: [[ComingSoon]], [[Visual Parity]], [[Field]], [[Modal]], [[Module Status]], [[API Needs]], [[index]].
- Verify: typecheck ok, lint ok, i18n 340 keys ok, 57 tests passed, build ok, e2e 4 passed.

## [2026-10-27] build | Plantings & Seasons iteration 1
- `features/plantings`, route `/plantings`, PLANTINGS_SPEC.md, land «Əkmə qeyd et» + «Sortlar» via the page layer,
  AN-26..AN-44, Q18-Q19; `/code-review` high before commit, 10 findings fixed (commit 58fe4a6).
- Pages: [[Plantings and Seasons]], [[Module Status]], [[index]].
- Verify: typecheck ok, lint ok, i18n 463 keys ok, 62 tests passed, build ok, e2e 6 passed.

## [2026-10-27] build | Plantings iteration 2
- «Sezonlar» panel (maya per variety from `GET /v1/finance/maya`, closed-season archive), F7 close with backend
  422 warnings + reason, F8 reopen (last closed season), F5 replant / «yeri doldurulub» fill; Sahib-only season
  management. Shared: [[Modal]] widths `medium` / `large`, `formatKg` / `formatPerKg`.
- Cut: NEW mode (AN-32), loss cancel (AN-38), season date PATCH (no prototype UI), maturity list / sort windows /
  «yığım bitdi» (AN-43, AN-44). New API needs AN-45..AN-48, owner question Q20, Sezonlar rows in VISUAL_DIFF.md.
- `/code-review` high: 10 findings, 8 fixed, 2 kept with reasons (replant-then-edit SAME is the backend rule, AN-48;
  client end-date check mirrors the prototype input validation) - repo `progress.md`.
- Pages: [[Plantings and Seasons]], [[Module Status]], [[Modal]], [[API Needs]], [[Open Questions]], [[index]].
- Verify: typecheck ok, lint ok, i18n 521 keys parity ok, 68 tests passed, build ok, e2e 6 passed.

## [2026-10-27] build | Field work iteration 1
- Journal V1 (filters, counter, server order, sticky actions), plan drawer F1 with backend preview (day wage, line
  totals, shares), complete F2 (fact / observation / harvest split with backend total and norm check, no-material
  reason, wage step, attendees), cancel F3, detail F4. Contract: `crew[].total`, preview `lineTotals` (AN-58);
  Operator reference read (AN-59, Q23). Aqronom hidden (Q21 default).
- Compared with the prototype at 1280 / 390 (scratch Playwright script); differences in repo VISUAL_DIFF.md.
- `/code-review` high: 10 findings, 9 fixed, 1 kept (month-end overflow mirrors the prototype).
- Pages: [[Field Work]], [[Module Status]], [[Modal]], [[API Needs]], [[Open Questions]], [[index]].
- Verify: typecheck ok, lint ok, i18n 718 keys parity ok, 74 tests passed, build ok, e2e 8 passed.

## [2026-10-27] build | Field work 15a attendance
- Attendance tab: today card, F5 daily record (window, PENDING / approve), month sheet, F6 staff month; AN-60.
- `/code-review` high: 12 findings, 12 fixed. Pages: [[Field Work]], [[API Needs]].
- Verify: typecheck ok, lint ok, i18n 782 keys parity ok, 78 tests passed, build ok, e2e field work + attendance ok.

## [2026-10-27] decision | Session end - resume point
- Done today: field work iteration 1 (63302bd, b29a354) and iteration 2 step 15a attendance (5ce6ac7, 46b3487).
- Resume tomorrow with 15b (complete F2 material lines + dose check); details in [[Field Work]] «Next» and repo
  `progress.md` «RESUME HERE». Open: Q21, Q23, AN-58..AN-60.
- Pages updated: [[Field Work]], [[Module Status]], [[index]], [[API Needs]], [[Open Questions]].

## [2026-10-28] build | Field work 15b - material lines and dose check
- Complete F2: batch lines (FIFO default), stock sum and dose figures from the complete preview (AN-61), dose reason
  (R-36), modal widened to 880px like the prototype; detail lists material use. Repo 54cb2ad, e4d1ea3.
- `/code-review` high: 8 findings, 6 fixed, 2 kept. Verify: typecheck, lint, i18n 826 keys, 79 tests, build ok; e2e 12
  passed. Next: 15c piece pay (AN-53).
- Pages: [[Field Work]], [[API Needs]], [[Modal]].

## [2026-10-28] build | Field work 15c - piece pay, pointer cursor
- Piece pay «İşə görə» in plan and complete (AN-53, Q24); pointer cursor on all clickable controls (owner request).
  Repo 28198ef, 0cda1ac, eab95dd. `/code-review` high: 10 findings, 8 fixed. Verify: i18n 872 keys, 80 tests, build;
  e2e 14 passed. Next: 15d «Plan qədər» / «tam ölçü» (AN-54).
- Pages: [[Field Work]].

## [2026-10-28] build | Field work 15d - full-size fill, rows block
- Complete: «Bütün kvartal» / «Hədəf cərgələr» fill from backend `fullSize`; whole-rows / rows-over block from the
  complete preview and 422 `rows-over` (AN-54, QS-071). «Plan qədər» skipped (legacy only); «Davam et» not built
  (owner decision). Repo 5a7e176, 0ce48eb.
- `/code-review` high: 8 findings, 6 fixed, 2 kept. Verify: typecheck, lint, i18n 880 keys, 81 tests, build ok; e2e
  field work 6 passed. Next: 15e.
- Pages: [[Field Work]], [[Module Status]], [[API Needs]], [[index]] (new «Resume here» section).

## [2026-10-28] ingest | Wiki rebuilt as the single entry point
- Owner: a session reading only this wiki must understand everything. Schema «Goal» added (pages carry content, each
  section names its source). New: Start Here, Working Rules, Decision Log, Code Conventions, Design System, UI Patterns,
  Glossary, Roles and Permissions, Business Rules, Product Map, 17 component pages; rewritten: all module pages, ADR
  Index, Visual Parity, API Needs (AN-0..AN-61), Open Questions, 8 component pages. 50 pages, ~6900 lines.
- Check: no dead wikilinks, every page in [[index]].
- Code issues found while writing (not fixed, backlog): Aqronom lands on /orchards; Accountant sees read-only banner and
  write buttons in Registry; Operator land permissions contradict the module matrix; `font-extrabold` (800) in 5 files
  where the prototype renders 700; Modal has no `shadow-modal`; stale «full-screen sheet» comment in
  PartyFormDialog.tsx; stale «tezliklə» rows in VISUAL_DIFF.md; FIELD_WORK_SPEC 7 seed wage 125 vs 135 in code.

## [2026-10-28] build | Backlog fixes from the wiki rebuild
- Registry: Accountant no longer sees the read-only banner next to its write buttons (G-17); test added.
- VISUAL_DIFF «tezliklə» table: built items removed (seasons panel, «İşə görə»); attendance tab kept for Baxış only.
- Stale «full-screen sheet» comment in PartyFormDialog fixed. Verify: 82 tests, i18n 880, build ok.
- Left for the owner: Aqronom landing (prototype first visible module = Bağlar vs backend 3.01 Aqronomluq).
- Pages: [[Registry]].

## [2026-10-28] ingest | Field work 15e spec
- Repo FIELD_WORK_SPEC section 11 (machinery, fuel, driver, irrigation), AN-62..AN-70, owner questions Q25-Q31 with
  defaults; split 15e-1 / 15e-2 / 15e-3. Repo 03e5b6e. Pages: [[Field Work]], [[API Needs]], [[Open Questions]].

## [2026-10-28] build | Field work 15e-1 - machinery, motor-hours, fuel
- Drawer Texnika / Aqreqat with busy and no-tractor banners; complete motor-hours and fuel (preview balance / short,
  409 R-47); detail «TEXNİKA»; 423 R-52; cancel fuel text. Built by a subagent from this wiki + FIELD_WORK_SPEC 11.
- `/code-review` high: 10 findings, 8 fixed, 2 kept. Verify: 88 tests, i18n 919 keys, build ok; e2e field work 8
  passed; measured 1280 / 390 against the spec values. Repo 78b5927. Next: 15e-2.
- Pages: [[Field Work]], [[index]].

## [2026-10-28] build | Field work 15e-2 - driver select and driver pay
- Driver select with card default and no double counting; driver pay box / day-done note from the complete preview;
  detail driver row; attendee chips without hourly / daily staff. Q27 revised (no money for the Operator).
- `/code-review` high: 9 findings, 7 fixed, 2 kept. Verify: 93 tests, i18n 935 keys, build; e2e field work +
  attendance 10; pay box measured 1280 / 390. Repo 4836187, 90d4017. Pages: [[Field Work]], [[Open Questions]].

## [2026-10-28] build | Field work 15e-3 - irrigation water fact
- Complete water block (lake default from the parcel, hours required), journal water line, detail write / correct
  with reason; lake options and water routes mocked (AN-68, AN-69); hours only (Q26).
- `/code-review` high: 10 findings, 10 fixed. Verify: 99 tests, i18n 957 keys, build; e2e field work + attendance 12;
  measured 1280 / 390 against spec 11.1. Repo c303813. Next: 15f. Pages: [[Field Work]].

## [2026-10-29] build | Field work 15f spec and 15f-1 - season gates
- Spec FIELD_WORK_SPEC 12 (six gates, AN-71..AN-77, Q32-Q37, split 15f-1..4). Built 15f-1: late season R-07f (reason
  in «Qeyd», sent as `lateReason`), «yığım bitdi» with reason, harvest window warning, all from the complete preview;
  mock `seasonGates.ts`, seeds Sİ-024 / Sİ-025.
- `/code-review` high: 9 findings, 6 fixed, 3 kept. Verify: 102 tests, i18n 966 keys, build; e2e field work +
  attendance 12; measured 1280 / 390. Repo d5775c8. Next: 15f-2. Pages: [[Field Work]], [[API Needs]],
  [[Open Questions]], [[Module Status]], [[index]].

## [2026-10-29] build | Field work 15f-2 - PHI gate, chip, Sahib resolve
- Complete PHI gate from the preview (reason, block mode, 423 `R-30`), journal chip and «PHI pozulmuş» filter, detail
  resolve / undo for the Sahib; mock `phi.ts`, seeds Sİ-019 / Sİ-026 / Sİ-027.
- `/code-review` high: 9 findings, 7 fixed, 2 kept. Verify: 106 tests, i18n 990 keys, build; e2e field work +
  attendance 14; measured 1280 / 390. Repo 6038ccf. Next: 15f-3. Pages: [[Field Work]], [[API Needs]],
  [[Module Status]], [[index]].


## [2026-10-29] rule | Confirm every cancel / delete / undo / deactivate / restore
- Owner rule: «ümumiyyətlə ləğv, silmək, geri al falan təsdiqlə olmalıdır». Audit of every mutation: PHI «Geri al»,
  archive «Geri qaytar» and party deactivation were one click - now [[ConfirmDialog]] (tone / icon props, no dismiss
  while pending). Recorded in [[Working Rules]] section 5.
- `/code-review` high: 10 findings, 9 fixed, 1 kept. Verify: 107 tests, i18n 997 keys, build; e2e 20. Repo 3953bcd.

## [2026-10-29] build | Field work 15f-3 - re-entry / wash gate, plan banner
- Complete re-entry / wash gate with its own reason and flag (detail line, no PHI chip), plan drawer banner from the
  plan preview; PHI and re-entry share `CompleteSprayGate`; mock `reEntryOf`, seeds Sİ-028 / Sİ-029 / Sİ-030.
- `/code-review` high: 9 findings, 6 fixed, 3 kept. Verify: 110 tests, i18n 1011 keys, build; e2e 20; banner measured
  at 1280. Repo 1a5a34f. Next: 15f-4. Pages: [[Field Work]], [[API Needs]], [[Module Status]], [[index]].

## [2026-10-29] build | Field work 15f-4 - agronomy recommendation diff
- Complete gate when material use differs from the linked recommendation (reason inside the box), detail line; mock
  recommendation AQ-001 -> Sİ-031; owner question Q38 (double reason on a no-material spray).
- `/code-review` high: 8 findings, 6 fixed, 2 kept. Verify: 113 tests, i18n 1021 keys, build; e2e 20; measured at
  1280. Repo 28865ee. Next: 15g. Pages: [[Field Work]], [[API Needs]], [[Open Questions]], [[Module Status]], [[index]].


## [2026-10-29] build | Field work 15g - docs and final review, phase 15 closed
- Docs: spec 8.2 status (built / not built and why), two stale VISUAL_DIFF rows; API_NEEDS AN-49..AN-77 complete.
- Cross-cut review of the phase range: 6 findings, 5 fixed (422 reason gates keyed to their input, harvest-done
  refetch, piece wage persons until a current preview, detail piece label, bad hidden day rate), 1 kept (OVER_SOLUTION
  water text for one fetch). Verify: 113 tests, i18n 1021 keys, build. Repo 5518e51. Next: owner picks the next
  module. Pages: [[Field Work]], [[Module Status]], [[index]].

## [2026-10-29] spec | Materials 16a - spec, AN-78..AN-91, Q39-Q49
- Owner «davam edək» on the recommendation: Materials & Stock next (MVP-1, feeds Finance). Spec
  `docs/design/MATERIALS_SPEC.md` (594 lines, cites spot-checked against prototype and OWNER-YOXLAMA A17), split
  16b-16i plus iteration 3; AN-78..AN-91; Q39-Q49 with defaults proposed. FIELD_WORK_SPEC framing: R-52 and W5 now on
  `main`. Repo fa7e866. Next: 16b. Pages: [[Materials and Stock]], [[API Needs]], [[Open Questions]],
  [[Module Status]], [[Product Map]], [[index]].

## [2026-10-29] build | Materials 16b - skeleton, mocks, owner answers
- Owner answered Q39-Q49 as plain choices: all recommended except Q47 («Bütün bağlar» = org total, view only, AN-92);
  Q48 withdrawn (the prototype already says the category comes from the catalogue; owner: «Bütün proyekti
  oxumamısan?») - lesson: check sources before asking.
- 16b: materials feature skeleton, mocks (batches handler moved from field work), header and segment «tezliklə».
  Review high: 8 findings, 7 fixed, 1 kept (INVENTORY spend in field work = prototype P:14719). Verify: 121 tests,
  i18n 1028 keys, build. Repo 09201c5. Next: 16c. Pages: [[Materials and Stock]], [[API Needs]],
  [[Open Questions]], [[Module Status]], [[index]].

## [2026-10-29] build | Materials 16c - stock views, all-farms total
- Stock views per spec V1-V8, «Bütün bağlar» org total (AN-92 mock), measured 1280 / 390 = prototype.
- `/code-review`-level review (high): 8 findings, 8 fixed (warehouse refresh after completion via one key tree,
  search folding, category without figures, en count texts, shared formatQuantity). Verify: 127 tests, i18n 1057
  keys, build. Repo 3fa6e69. Next: 16d. Pages: [[Materials and Stock]], [[Module Status]], [[index]].

## [2026-10-29] build | Materials 16d - purchase drawer
- `PurchaseDrawer` (F1) with catalogue read, supplier and employee pickers, pay-method rules, «Xərc» / kassa /
  overdraft from the mocked preview (AN-81, fresh only), server errors on their fields. Compared with the prototype
  at 1280 / 390 (persons appear once a price is typed; no star on Material / price).
- Review high: 10 findings, 7 fixed (scale rounding, preview cache, save during debounce, stale 409 text, close while
  saving, unknown 422 text, duplicated `isDecimal`), 3 kept (supplier picker first 100 rows like landowners; unit
  helpers stay re-exported from field work; farm switch under an open drawer cannot happen). Verify: 135 tests, i18n
  1092 keys, build. Repo 0766935. Next: 16e. Pages: [[Materials and Stock]], [[Module Status]], [[API Needs]],
  [[index]].

## [2026-10-29] build | Prototype search pickers, Materials 16e and 16f
- Owner correction: native selects in place of the prototype's search picker were my own deviation ("özbaşına heç nə
  dəyişmə"). Shared [[SearchSelect]] + `FormSearchSelect` now everywhere the prototype has `mkSel`: purchase drawer
  (repo a0dd580), planting drawer, land wizard Meyvə, plan drawer, complete modal (subagent, reviewed). Rule saved in
  [[SearchSelect]] and [[Working Rules]].
- 16e: Operator materials view (Q39 a), e2e materials. 16f: bulk price modal + mock (AN-88).
- Review high: 10 findings, 8 fixed (re-pick reset, focus on error via useController, comma prices, loading / error
  state, duplicate batch ids, shared refresh helper, i18n / helper duplication via FormSearchSelect), 2 kept.
- Incident: a subagent's temporary worktree removal deleted part of node_modules; `npm install` restored it, package
  files unchanged.
- Verify: 140 tests, i18n 1126 keys, build; e2e 24 passed. Repo d055d60. Next: 16g. Pages: [[Materials and Stock]],
  [[SearchSelect]], [[Shared UI Catalog]], [[Module Status]], [[API Needs]], [[Roles and Permissions]], [[index]].


## [2026-10-29] build | Materials 16g - stocktake modal (cloud session)
- `StocktakeDialog` (F2) from «Sayım» on Anbarda rows; difference text from the mocked preview (AN-85, fresh only),
  reason on a typed difference (Q43 a), 409 `STALE_UPDATE` keeps the modal with the re-read stock; mock write per
  M-n. «Transfer» row button «tezliklə». Full-row toggle with row buttons above it. [[Modal]] width `narrowWide`.
- Parity: prototype served from `sources/` with its unpkg scripts replaced by the same npm package versions (the
  cloud network blocks unpkg); modal pixel-equal at 1280, vertical offsets equal at 390; row total now shrinks like
  the prototype on phones. VISUAL_DIFF «Materials 16g».
- Review high: 10 findings, 7 fixed (mock farm scope, one line per material, one stock figure helper, row snapshot so
  the modal neither vanishes nor reopens, Map lookup, debounced count instead of a JSON round trip, listener cleanup
  in a test), 3 kept (total shrink = prototype; invalid count shows the prototype's grey prompt; `narrowWide` has one
  user).
- Verify: 145 tests, i18n 1146 keys, build; e2e 26 passed (system Chromium via a scratch config). Repo 0231a8e. Next:
  16h. Pages: [[Materials and Stock]], [[Module Status]], [[API Needs]], [[Modal]], [[index]].

## [2026-10-30] decision | Finance next; continuous mode; cancel modal parity
- Owner: «Düzgün struktur nədisə onla davam edək» -> Finance (Phase 17) before Materials 16h / 16i (no backend for
  either). Owner: continue without approval until «dayan» ([[Working Rules]] §2, [[Decision Log]]).
- Field-work cancel modal brought to the prototype card: 880px from 960px ([[Modal]] `narrowWide`), meta under the
  header line, 12px label / 38px input, «Ləğv et» grey until a reason of 3+. Repo e90ec18. Verify: 145 tests, build.
- 17a spec `docs/design/FINANCE_SPEC.md` in progress (subagent).

## [2026-10-30] build | Finance 17a - spec
- `docs/design/FINANCE_SPEC.md` (776 lines, subagent, same structure as MATERIALS_SPEC); scope citation and 5 random
  prototype citations checked. Göndərmələr / Saxlama lotları in scope (owner 11.10). AN-93..AN-117 added to the repo
  `docs/API_NEEDS.md`; Q50-Q53 to `MORNING_QUESTIONS.md` with defaults applied. 14 source contradictions listed in
  [[Finance]]. Next: 17b. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[Open Questions]], [[index]].

## [2026-10-30] build | Finance 17b - skeleton, strip, lock chip, derived kassa; page-header phone fix
- `features/finance` skeleton, tabs in the URL with «Daha çox», lock chip from `farm-settings.lockDate`, derived
  mock kassa (`src/mocks/finance.ts`). [[PageHeader]] phone rule corrected on all pages (measured on five).
- Review high: 9 findings, 9 fixed (failed lock read hides the chip, cross-farm party in the seed, KS numbering,
  overspending seed throws, history comment, dead tooltip, `aria-pressed`, stable `combine`, test DOM coupling).
- Verify: 151 tests, i18n 1175 keys, build; e2e 26 passed. Repo 2ec0013. Next: 17c. Pages: [[Finance]],
  [[PageHeader]], [[Glossary]], [[Module Status]], [[index]].

## [2026-10-30] build | Finance 17c - kassa cards, cashbook, movement detail
- Kassa tab: kassa cards, cashbook (search, kind chips, hints, void receipts, older line, phone scroll), movement
  detail; mock reads with the prototype's descriptions. [[Modal]] `grows` prop + `movement` width. Sign-in keeps the
  query of the asked page ([[Auth and Shell]]). Section cards moved to 17d.
- Review high: 10 findings, 7 fixed, 3 kept (paging-meta count with `totalCapped`; two mock helper copies; no plural
  keys repo-wide). Verify: 156 tests, i18n 1234 keys, build; e2e 26 passed. Repo 76d5505. Next: 17d. Pages:
  [[Finance]], [[Modal]], [[Auth and Shell]], [[Module Status]], [[index]].

## [2026-10-30] build | Finance 17d - Kassa balance sections
- Section cards, «Bu gün», receivables (aging, party detail), payables (type / sort / range); mock party ledger and
  wage debts. Review high: 10 findings, 9 fixed, 1 kept (plural keys). Incident: 5e7b6c9 committed with a red test
  (shell chain checked grep, not the verify exit code), fixed in b4703cf; verify is now gated on its exit code.
- Verify: 159 tests, i18n 1305 keys, build. Repo 4396590. Next: 17e. Session ended here for context (owner: «yeni
  sessiyadan davam etməliyik»). Pages: [[Finance]], [[Module Status]], [[index]].

## [2026-10-30] build | Finance 17e - payments and ÖD void
- Session resumed after `/compact` (owner: «davam elə»). Payment modal F5 with the open-record breakdown, overpay /
  overdraft / B10 date from the preview, one receipt with targets; wage debts to `/payments/wages`; ÖD void F7 from
  the cashbook ×. Mock allocator (targets, FIFO, advance). Parity 1280 / 390 equal for both modals.
- Review high: 10 findings, 10 fixed (wage collect hidden, Menecer 403 told apart by `details.owed`, preview error
  shown, B10 = latest picked record, stale preview during a refetch, advance order, registry refresh, AN-118).
- Verify: 163 tests, i18n 1358 keys, build. Repo afdac70. Next: 17f. Pages: [[Finance]], [[Module Status]],
  [[API Needs]], [[index]].

## [2026-10-30] build | Finance 17e e2e + 17f kassa drawer and KS void
- 17e e2e: owner pays 500 ₼ of Box Pak MMC (28 e2e green). That commit (75248a9) skipped verify and left lint red
  (ESLint default project > 8 files); fixed in 17f by raising the limit. Rule kept: verify before every commit, e2e
  commits included.
- 17f: kassa drawer F4 (five operations, transfer direction, debt toggle, persons per op, overdraft preview), header
  primary live, KS void through the shared void modal. Parity 1280 / 390 equal for three operations.
- Review high: 10 findings, 10 fixed (to = from reset, KS void text, payer of the source farm, schema defaults for
  backend-missing fields, opening option reset, persons reset on farm change, transfer scope block, AN-119, mock
  helper reuse, shared debounced preview hook). Verify: 167 tests, i18n 1406 keys, build; e2e 28. Repo afacb6b.
  Next: 17g. Pages: [[Finance]], [[Field]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] build | Finance 17g - Məsrəf read, record detail, void
- Məsrəf tab: year total, salary banner, Veriləcəklər strip + full list, filters to the backend, «Ödəniləsilər» and
  «Bütün məsrəflər» cards (prototype since 13.07, not per category) with MA- / Sİ- auto rows, row «Ödə» with the record
  picked, record detail F6, void F7 for events and purchases. Parity 1280 / 390 equal for the cards, filters, table
  headers, detail and void modal.
- Review high: 10 findings, 9 fixed (purchase void drops its batch, Menecer one list, loaded list kept on a failed
  group, strip / modal error and loading states, stale year total dimmed, purchase row without source, `matchedTotal`
  from the backend, search on the shown remaining, shared Input / Select); the raw ISO month stays (prototype).
  Verify: 174 tests, i18n 1510 keys, build; e2e 28. Repo 512c0ad. Next: 17h. Pages: [[Finance]], [[Module Status]],
  [[API Needs]], [[index]].

## 2026-10-30 Finance 17h
- Məsrəf drawer F2 (kvartal split, persons, machine, overdraft top-up, late-season reason); preview AN-96 and create
  mocked; ComingSoon phone width fix. Review high: 10 findings, 9 fixed. Verify: 179 tests, i18n 1575 keys, build;
  e2e finance 4. Repo 92bfafd. Next: 17i. Pages: [[Finance]], [[index]].

## [2026-10-30] build | PR #7 and #8 on main, Materials 16h and 16i ported
- Owner: «ne tövsiyyə edirsən onu da elə». `feat/finance` (16g, Finance 17a-17h) fast-forwarded to `main` after verify
  (179 tests) and e2e 30.
- 16h / 16i ported from `claude/materials-16h` / `-16i` onto Finance: main's 16g kept, that line's older 16g dropped.
  The beh now writes a real `ÖD-` payment, since the kassa is derived from Finance records. This reverses the order
  of the 2026-10-30 decision «16h / 16i wait» on the owner's go-ahead; both stay mock-only (AN-86, AN-83).
- Review high: 10 findings, 9 fixed; open: inter-farm debt not in Balanslar until 17o (AN-102). A failing test went into
  the port commit by a chained command, fixed in the next commit before any push.
- Verify: 190 tests, i18n 1613 keys, build; e2e 32. Branches `claude/finance-17a..c` are an older Finance attempt, not
  compared. Backlog: `controlSize` reaches the DOM in the complete modal's `<input {...control}>` (5a7e176).
  Next: 17i. Pages: [[Materials and Stock]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] build | Finance 17i - Sərmayə
- Session resumed from `index.md`. Sərmayə tab (cards, filters, capex events + purchases + capitalised labour), F3 drawer
  with `kind CAPEX`, «İlkin sərmayə» (Sahib, one farm, clear confirmed). Shared Məsrəf bits extracted. Parity 1280 / 390
  equal after two fixes (drawer gap, empty «Obyekt»); shared [[Drawer]] header lost `gap-3`.
- Review high: 10 findings, 9 fixed, 1 kept (`scopeTotal` stays required like every other inferred list field; AN-120 records it). Verify 196 tests, i18n 1659 keys, build; e2e 34 before the last review fix, finance e2e 6 after it.
- Repo f46c4ff on `feat/finance-17i`. Next: 17j. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] build | Finance 17j - Gəlir read
- Summary, Yerli / İxrac, other income, product balance, sales list with backend filters and sort. Sales share F6 / F7;
  F-S3 amber line instead of a block, spent cash red. Field-work writes refresh the finance reads.
- Review high: 10 findings, 9 fixed, 1 kept (no `seasonId` sent yet: the current season is assumed, AN-121). Verify 201 tests, i18n 1715 keys, build; e2e 34.
- Repo 81e2435 on `feat/finance-17i`. Next: 17k. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] build | Toast to the prototype
- Owner: the toast must equal the prototype for every kind. `sonner` could not draw it, so `toast` / `Toaster` are own
  code to P:7453-7462; `sonner` uninstalled, ADR 0001 notes it. Three kinds, no info in the prototype. Closing a toast
  no longer risks the open form (`keepOpenOnToast`). Owner kept the blended-maya removal (Q50). Pages: [[Toast]], [[index]].

## [2026-10-30] build | Finance 17k - Gəlir drawer
- F1 for sales and other income with preview, PHI gate, due date rules, beh receipt; lots hidden, tara «tezliklə».
- Review high: 10 findings, 10 fixed (the worst: an unreadable beh passed as no beh and booked the whole debt). Verify 212 passed, i18n 1781 keys, build; e2e 36 passed.
- Repo 74e3b3b on `feat/finance-17i`. Next: 17l. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] query | Blended maya decision re-read
- 17l reading found owner decision 2026-10-19 (`Decisions.md:26`): the 08.07 «no blend» rule changed, farm × fruit average
  is the main figure. The 17j removal of the Gəlir figure was justified too strongly; Q54 opened. Pages: [[Finance]],
  [[Open Questions]], [[index]].

## [2026-10-30] decision | Q54: the prototype wins
- Owner: «prototip necədirsə proqram elə olmalıdır». Gəlir note «Canlı maya X ₼/kq» restored, İxrac chip colours set to
  the prototype values (`export` tokens). Rule added to [[Working Rules]]. Pages: [[Finance]], [[Open Questions]].

## [2026-10-30] build | Finance 17l-1 - Maya tables
- Season line, fruit table with the ±20% chip, kvartal table. One maya model for the tab and the Gəlir note.
- Review high: 10 findings, 10 fixed (the worst: a kvartal without harvest pushed its cost into the fruit average). Verify 215 tests, i18n 1823 keys, build; e2e 36 passed.
- Repo 0c60ac4 on `feat/finance-17i`. Next: 17l-2. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] build | Finance 17l-2 - Xərc-izahat
- Filters, strip, category bars, records with their split, line detail, paging; variety rows open it.
- Review high: 10 findings, 10 fixed (the worst: on a slow answer the old amounts read under the new «bu sorta» label). 218 tests, 1886 i18n keys, e2e 36/36. Measured against the prototype at 1280 (controls 35/33/35/35, same as P), 390 no side scroll
- Repo e9e427e on `feat/finance-17i`. Next: 17l-3. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] build | Finance 17l-3 - Maya attention and forecast
- Attention accordion, «maya NATAMAM» note, forecast columns with a live preview, expected against real sales. Maya tab done.
- Review high: 10 findings, 10 fixed (the worst: unsaved figures vanished on a filter or the toggle, the figure cells ate the row click). 221 tests, 1928 i18n keys, e2e 36/36. Forecast columns at 1280 match the prototype widths (170 / 115 / 90 / 110 / 165 / 250 / 130 / 150 / 110), 390 no side scroll
- Repo 5a66efd on `feat/finance-17i`. Next: 17m. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-10-30] build | Finance 17m - salary F10
- «Maaş hesabla» modal: amounts, paid or owed, part payment, advance, previous debt, persons, kassa check; one `MW-` per employee.
- Review high: 10 findings, 10 fixed (the worst: a typo in «İndi ödənilən» silently paid the full salary). 226 tests, 1989 i18n keys, e2e 36/36. The prototype has no monthly staff in this demo, so F10 was built from its markup, not measured; ours has no overflow at 390
- Repo 50a9562 on `feat/finance-17i`. Next: 17n. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17n - period lock F9
- Lock chip opens «Dövr kilidi»: one farm or all, last month end, clear, pull back with a reason of 5, open items from a mocked dry run (AN-107); only the Sahib saves.
- One 423 R-52 mapper (`useWriteErrorText`) for finance, materials purchase / transfer, field-work plan and attendance; mocks enforce R-52 there too.
- Review high: 10 findings, 8 fixed (the worst: a stale lock answered 422 instead of 409, so the dialog never re-read). Date-bound attendance / F10 tests fixed. 229 tests, 2016 i18n keys, e2e 38/38; 1280 measured equal to the prototype.
- Repo 5f84e1a on `feat/finance-17i`. Next: 17o. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] decision | 17n review: kept findings re-checked
- Owner asked why 2 of 10 findings stayed. The required `updatedAt` reason was unverified (no openapi.json): made optional, the modal saves only with every token; test added. «Kilidi götür» stays as the prototype (Q54).
- Rule: a review finding is kept only with a verified reason (prototype line or source); a cheap fix of a real risk is made. Pages: [[Finance]], [[Working Rules]].

## [2026-11-02] build | Finance 17o-1 - kassa count F8
- «Kassanı say»: system balance, counted sum, difference from the mocked preview (AN-101), reason 5 on a difference; a COUNT kassa record moves the kassa, shows in the cashbook and as «son sayım», voidable.
- Review high: 9 findings, 8 fixed (the worst: a voided count failed to parse), kept 1 with source (P:12554). 232 tests, 2032 i18n keys, e2e finance 10/10; 1280 equal.
- Repo 014a088 on `feat/finance-17i`. Next: 17o-2. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17o-2 - inter-farm debts
- «Alacaq / Verəcək — bağlararası» cards and sections: NET per farm pair from debt transfers (AN-102, mocked), «Qaytar» opens the reverse transfer filled in.
- Review high: 7 findings, 7 fixed (the worst: the return direction had no test). Slow spray test given 10 s. 234 tests, 2049 i18n keys, e2e finance 10/10.
- Repo 7fa662b on `feat/finance-17i`. Next: 17p. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17p-1 - Ziyan journal read
- Tab «Ziyan»: stat cards, note, category chips, search, date range, rows by month from the mocked journal (AN-110: tree losses + disposals); Gəlir «Ziyan — bu il» from the same rows.
- Review high: 10 findings, 10 fixed (the worst: the reversed-range test proved nothing). 235 tests, 2085 i18n keys, e2e finance 10/10.
- Repo 4043683 on `feat/finance-17i`. Next: 17p-2. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17p-2 - Ziyan value, detail, delete
- Row detail with source and the kvartal link; writers write / change / clear a value and delete non-tree rows through the confirm (stock warning on disposals); mocked AN-110 writes.
- Review high: 8 findings, 8 fixed (the worst: a written value could never be corrected). 239 tests, 2124 i18n keys.
- Repo 069a0bb on `feat/finance-17i`. Next: 17p-3. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17p-3 - Ziyan record modal
- «Yeni qeyd»: category, farm, kvartal with recent works, material from stock (FIFO, unusable, a disposal in Materials), machinery, value, reason; mocked AN-110. Ziyan journal done.
- Review high: 10 findings, 10 fixed (the worst: FIFO value from the purchase price, not the effective one). 242 tests, 2171 i18n keys, e2e finance 10/10.
- Repo 85049d3 on `feat/finance-17i`. Next: 17q. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17q-1 - Göndərmələr list
- Tab «Göndərmələr»: stat tiles, Açıq / Sonlandırılmış / Hamısı with counts, season, search, load rows with full cost, net, margin and the overdue reminder; 20 per page. Mocked AN-112; linked expenses (`shipmentIds`) leave the cost price; seed MS-007 links GS-001 + GS-002. Header primary opens the Gəlir drawer; no subtitle, like the rendered prototype.
- Review high: 6 findings, 5 fixed, kept 1 (all-void loads: expense stays out of maya, P:11968). 244 tests, 2200 i18n keys, e2e finance 10/10; 1280 parity equal, 390 no side scroll.
- Repo ec29572 on `feat/finance-17i`. Next: 17q-2. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17q-2 - load card, reminder, close / reopen
- F6 of a load shows the partiya kartı (production, linked expense shares, totals, per-kq figures), reminder days (writers) and, for the Sahib, close (frozen figures) / reopen with a reason through ConfirmDialog. Mocked AN-112; `formatDateTime` added; card table scrolls sideways on phones.
- Review high: 10 findings, 9 fixed, kept 1 (mock builds every card per request). 248 tests, 2246 i18n keys, e2e finance 10/10.
- Repo 81e1616 on `feat/finance-17i`. Next: 17q-3. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17q-3 - shipment cost links
- «+ Xərc əlavə et» on a load card opens the Məsrəf drawer with the load linked (Logistika, note); more loads, weight split from the preview, closed loads block; farm-level, no machine, no late gate. Mocked AN-112. Göndərmələr (17q) done.
- Review high: 10 findings, 10 fixed (the worst: Back / Forward reopened the prefilled drawer). 250 tests, 2259 i18n keys, e2e finance 10/10.
- Repo 5eaec48 on `feat/finance-17i`. Next: 17r. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-02] build | Finance 17r-1 - Saxlama lotları list and lot card
- Tab «Saxlama lotları»: search, status chips, counts, note, lot rows (remainder, full cost, ₼/kq, age amber); lot card with facts, variety remainder and the live cost card. Mocked AN-111 with two seed lots; tab bodies now an exhaustive switch.
- Review high: 9 findings, 8 fixed, kept 1 (no «köhnə qeyd» lot purchase, P:12213). 252 tests, 2327 i18n keys, e2e finance 10/10; 1280 / 390 equal to the prototype chrome.
- Repo c65cb4d on `feat/finance-17i`. Next: 17r-2. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-03] build | Finance 17r-2 - new storage lot form
- «Yeni saxlama lotu»: own harvest or purchase, variety lines with the backend's free remainder and an over-remainder reason, place, warn days, purchase seller / cash or nisyə / persons with the kassa check; the new lot's card opens. Mocked AN-111 (options, preview, create; purchase record out of the cost price).
- Review high: 10 findings, 10 fixed (the worst: another farm's purchase sum stayed on screen after a farm change). 255 tests, 2387 i18n keys, e2e finance 10/10; form equal to the prototype within 1px at 1280 / 390.
- Repo 5c040da on `feat/finance-17i`. Next: 17r-3. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-03] build | Finance 17r-3a - lot close / reopen
- Sahib finalises or reopens a lot from its card through ConfirmDialog; closing writes the unsold remainder as a valued Ziyan row (Məhsul, `lotId`), reopening removes it. Mocked AN-111.
- Review high: 10 findings, 6 fixed, kept 4 with prototype reasons (P:12147, P:12274, P:12273, watch item). 257 tests, 2405 i18n keys, e2e finance 10/10.
- Repo 232ef5b on `feat/finance-17i`. Next: 17r-3b. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-03] build | Finance 17r-3b - lot costs in the Məsrəf drawer
- Lot card «+ Xərc əlavə et» opens the Məsrəf drawer with the lot linked (router state `expenseLinkStateSchema`, kind SHIPMENT / LOT); «Lota bağla» select while nothing is linked; `LotLinks` block with the backend's weight split; R-41a exclusive with loads; farm-level (split and machine reset); closed / gone / other-farm lot blocks the save. Mocked AN-111 (`lotIds`, preview `lots[]`, 422 `lot-link` / `lot-closed`).
- Review high: 4 findings, 4 fixed (hidden machine sent with a lot link, 422 on a closed load / lot refreshes the reads, «gone» chip after a failed lot read, mock duplicate ids). 259 tests, 2417 i18n keys, e2e finance 10/10; app screenshots 1280 / 390 (prototype has no demo lots).
- Repo 38f3e6a on `feat/finance-17i`. Next: 17r-4. Pages: [[Finance]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-03] decision | Audit and phase guards
- Owner suspected the build after the lot claim (the prototype "had no demo lots": wrong, the owner's data has 10). Seven read-only auditors compared every built module with the 03.11 export and the owner's data: 241 differences, 226 already in the 29.10 version the code was built from (`docs/AUDIT_2026-11-03.md`). Group C became 13 owner questions (`docs/OWNER_QUESTIONS_2026-11-03.md`).
- Owner approved guards (repo 83f9c60): screen inventory before code, fresh-agent parity gate with `Result: pass`, `npm run guards` in `verify`, husky pre-commit runs `verify` when code is staged. Rules in [[Working Rules]] 6a and repo `CLAUDE.md` «Definition of done for a phase».
- Wrong wiki claims found by the audit (no demo lots / no sales / empty Ziyan journal in [[Finance]], card line «kind · phone» in [[Registry]], others in the audit section 5) are fixed with the audit fixes, screen by screen. Next: owner answers OQ-1..OQ-13, then audit group A.

## [2026-11-04] build | A3 LND-02 - kvartal wizard rebuilt
- Bug: «Növbəti» at step 3 became the submit button on the same DOM node, so a real browser created the kvartal
  before step 4. Fixed with distinct keys and the prototype's 400 ms click lock (double click covered by e2e).
- Wizard rebuilt from the screen inventory `docs/inventory/land-parcel-wizard.md` (156 rows); parity gate passed in
  round 10 (`docs/inventory/gates/land-parcel-wizard.md`, nits listed there). Owner answers OQ-18..OQ-24 and the
  «Data start» rule (backend starts empty; system seed data only deactivated, never edited or deleted) in
  `docs/OWNER_QUESTIONS_2026-11-03.md`. ANs AN-127..AN-133 new, AN-15 / AN-18 / AN-21 / AN-23 / AN-128 updated.
- Gate cost: 10 rounds, 110k-400k tokens and 3-28 min each; rounds 1-6 found gaps one by one because the brief did
  not ask for a full pass. [[Working Rules]] gate brief (`docs/process/PARITY_GATE.md` point 5) now asks for one.
- Verify: 281 tests, 2505 i18n keys, e2e land 6/6, build. Repo b8eefb9 on `feat/finance-17i`. Next: Əkmələr parcel
  panel and loss dialog (inventories drafted), then A3-sys. Pages: [[Orchards and Land]], [[Module Status]],
  [[API Needs]], [[index]].

## [2026-11-04] decision | Parity gate round limit
- Owner: «pass gələnə qədər» took 10 rounds on the wizard and costs too much time and tokens. New rule in
  `docs/process/PARITY_GATE.md` «Round limit», repo `CLAUDE.md` DoD 3 and [[Working Rules]] 6a: the builder runs the
  edge set itself before round 1; at most two rounds; after round 2 the builder closes what is left with fix + test in
  `docs/inventory/gates/<name>.closeout.md` (`Result: closed`, accepted by `scripts/check-inventory.mjs`); owner
  questions once per phase, only those no answer covers.
- Drafts of later phases moved to `docs/inventory/drafts/` (not checked), so they no longer block other commits.
- Verify: guard checked on a scratch copy (no closeout: fail; closeout without the G-id: fail; with it: ok).


## [2026-11-04] build | A3-PL plantings parcel panel and loss dialog; RTL-ready layout
- RTL (owner: the app will be sold to Arabic markets): logical Tailwind utilities everywhere, `<html dir>` from
  `i18n.dir()`, `--flip` for shadows and slide-ins, lucide arrows mirrored, `scripts/check-rtl.mjs` in `npm run guards`
  (repo `40ab6d8`). Rule in [[Working Rules]].
- A3-PL (repo `7e99525`): inventories plantings-parcel-panel and plantings-loss-dialog complete. Gate round 1 fail
  (panel 5 bug / 3 risk, loss 3 risk), round 2 fail (panel 3 risk, loss 1 risk: refs, strip without seasons, DOM order
  of «Bütün bağlar»), closed with fix + test in `*.closeout.md`. 301 tests. Owner question OQ-25 (view role write
  buttons). Pages: [[Plantings and Seasons]], [[Module Status]], [[API Needs]], [[index]].
- Lesson: refs drift whenever a file changes after the inventory; recompute them from the element (needle) after the
  last code change, not by hand.

## [2026-11-04] fix | A3-PL gate rounds 3-5, then closeout
- Owner allowed a third round; my own fixes kept bringing in new bugs (G-17..G-19 from the G-15 fix, G-22, G-25..G-27
  from the maturity and error fixes), so rounds 4 and 5 followed. Owner stopped the loop after round 5: three last bugs
  fixed with red/green tests, closeout `docs/inventory/gates/plantings-parcel-panel.closeout.md`, loss dialog pass.
  Repo `bfb5a5e`, 309 tests. OQ-25 answered a.
- Lesson: before handing a fix to the gate, run the edge set on that exact control myself and prove each test red
  without the fix. Pages: [[Plantings and Seasons]], [[index]].

## [2026-11-04] decision | Right the first time
- Owner, after A3-PL: errors came from guessing, not missing input. New binding rule in repo `CLAUDE.md` DoD 0,
  `docs/process/INVENTORY.md`, `PARITY_GATE.md` «Round limit» 6, [[Working Rules]] and the global CLAUDE.md: small
  slices, behaviour table from the prototype source before code, tests red first, own live run before the gate, no
  chained gate rounds. Gate scripts kept in `scripts/parity/a3-pl/` (repo `b4559da`).

## [2026-11-04] check | A3-sys system rows only deactivated
- Owner rule: system seed data (units, the 7 system materials, system categories) is never edited or deleted, only
  deactivated / activated. Code search + live check `scripts/parity/a3-sys.mjs` (Sahib): the app has only the party
  sections in the registry and no edit / delete control on any system row, so nothing to fix. Contract for the future
  Kataloq screens: AN-136 (`systemKey`, `active`, locked keys LABOUR / ORCHARD_PLANTING_LABOUR / HARVEST; backend
  PLAN-registry R-a..R-i). Open for Sortlar: base variety ripening / storage edit (R-m) vs the owner rule.
  Pages: [[Registry]], [[API Needs]], [[index]].

## [2026-11-05] build | A3-PLL Kvartallar list rows and KPI cards
- Inventory `docs/inventory/plantings-parcel-list.md`, behaviour table and 22 tests red first; repo `7ab312b`.
- Gate round 1 fail (2 bugs, 6 risks, 3 nits: group order, Bütün bağlar summary error, search kept across views,
  archived kvartal, missing rows, P-lines); round 2 fail on what the archive fix broke (panel writes, move targets);
  closed in `plantings-parcel-list.closeout.md`. Owner answers OQ-26 a, OQ-27 b, OQ-28 a, OQ-29 a. Gate cost: about
  231k + 179k tokens.
- Lessons: the KPI term was my own call (prototype says «kvartal»), and a renumbering script must never touch gate
  reports (fixed). Pages: [[Plantings and Seasons]], [[Module Status]], [[API Needs]], [[index]].

## [2026-11-05] build | A3-PD planting drawer D1: frame and place fields
- Inventory `docs/inventory/plantings-drawer-place.md` (56 rows), behaviour table, 13 + 4 tests red first; repo
  `481a7f2`. Owner OQ-30 a (draft kept, never from an edit), OQ-31 (researched: place read-only on edit, a physical move
  is «İtki / köçür»), OQ-32 a (Escape: list first).
- Shared fixes: Escape in an open picker closed the whole Drawer / Modal (Radix capture phase); a pick left the focus
  so a click did not reopen the list; pickers matched hidden ids; drawer overlay .45 -> .38, close icon colour.
- Gate round 1 fail (5 bugs, 2 risks, 9 nits: id search, draft of another orchard, typed name cleared, land term after
  a farm switch, stale arrow mark, unreachable inactive sort, missing table lines); round 2 fail on one new bug of the
  same kind as G-5 on the keyboard path (G-17), closed with test in `plantings-drawer-place.closeout.md`. Gate cost
  about 242k + 218k tokens. Lesson: a fix to a shared state (the arrow mark) must reset it in every path that ends the
  state (click, Enter, Escape, blur), not only the one the finding named.
- Verify: `npm run verify` green (357 tests, guards: 5 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[API Needs]], [[Open Questions]], [[SearchSelect]], [[Drawer]], [[Modal]], [[index]].

## [2026-11-05] build | A3-PD planting drawer D2: mode cards and live calculation
- Inventory `docs/inventory/plantings-drawer-calc.md` (30 rows), 12 + 7 tests red first; repo `14a1edf`. The slice took
  the calc box too: the NEW stock line and verdict live in it and read its tree count (P:13423-13440).
- Backend preview `POST /v1/plantings/preview` (AN-26) for rows / trees / area and the NEW sapling stock (AN-32); NEW
  save takes the saplings out FIFO and refreshes the materials screens. Owner OQ-33 b (decimal row number refused).
- Gate round 1 fail (1 bug: a failed read showed a green verdict; risks: a stale count next to a new product, the
  decimal row reading, wrong P-lines); round 2 fail on one risk (a save error stayed after the form changed), closed
  with test in `plantings-drawer-calc.closeout.md`. Gate cost about 220k + 216k tokens.
- Lesson: every later slice moves the lines earlier inventories cite; renumber the refs by line content in the same
  slice, and check duplicate lines by hand.
- Verify: `npm run verify` green (377 tests, guards: 6 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[API Needs]], [[Open Questions]], [[index]].

## [2026-11-05] build | Planting drawer logic map and A3-PD D3: ranges, per-range sort, strip
- Logic map [[Planting Drawer Logic]] (P:5019-5128, P:13288-13551, helpers), live-checked on the owner export; repo
  `5a1225f`. D3 was then built from the map only, with no re-read of the prototype code.
- Inventory `docs/inventory/plantings-drawer-ranges.md` (23 rows), 14 tests red first; repo `88080f9`. AN-26 grows
  (per-range automatic trees, «needs a count», strip runs), AN-137 new (per-range overrides split into plantings).
- Gate round 1 fail (7 bugs: label colour, remove button, empty / half range and 0 refused at save, a hidden range sort
  saved on another product, strip joined on state not colour, rows written «4, 5», a future range date marked on the
  base date; risks: stale per-range answers, unreachable mock states); owner OQ-34 a. Round 2 confirmed them and found
  R2-1 / R2-2, two side effects of my own fixes (range sort cleared on a same-product kvartal; answers of the old form
  after a section / kvartal change), closed with red-then-green tests in `plantings-drawer-ranges.closeout.md`.
- Lesson: a fix that clears or reuses state needs the opposite case tested too (same product keeps, other product
  clears; same form shows, other form hides); round 2 found exactly those. Earlier inventories' refs renumbered by
  line content in the same slice.
- Verify: `npm run verify` green (407 tests, guards: 7 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[API Needs]], [[Open Questions]], [[Planting Drawer Logic]], [[index]].

## [2026-11-05] build | A3-PD planting drawer D4: pre-save banners
- Inventory `docs/inventory/plantings-drawer-checks.md` (16 rows), 12 tests red first; repo `59f64e6`. Built from the
  logic map §5 only; AN-26 grows `checks` (mock `previewChecks`: loss spread per row, capacity, grouped runs).
- Gate round 1 fail on one risk (G-1: on edit the prototype counts the edited planting's own trees in «mövcud» through
  `rowSorts`; the app does not — written as inventory I-16 and an AN-26 note, guard test seen red with the mock counting
  it) and five nits (recorded vs geometric count alone on a row, D3 input rules changing the banner, two unsupported
  claims, a wrong status, map overCap grouping); round 2 pass. Gate cost about 248k + 124k tokens.
- Lesson: the RTL guard reads test files too; an id like `'pl-…'` reads as a physical padding utility.
- Verify: `npm run verify` green (420 tests, guards: 8 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[API Needs]], [[Planting Drawer Logic]], [[index]].

## [2026-11-06] build | A3-PD planting drawer D5: date, age, lifespan, geometry, save gate
- Inventory `docs/inventory/plantings-drawer-save.md` (19 rows), 15 tests red first; repo `555a875`. Built from the logic map
  §7-§8 only. New: AN-138 (parcel `rowLengthCm`), AN-139 (every product returns a default lifespan, 25 when none);
  the product schema carries `lifespanYears` (PLANTINGS_SPEC 6); AN-137 notes the edit lifespan rule.
- Gate round 1 fail: G-1 bug, my own wrong evidence: I claimed a save opens the kvartal panel from a `dblclick` run,
  whose second click hit the list row under the closed drawer; a single click opens nothing (map §8 step 8 corrected).
  G-2 Armud 25, G-4 base + range future date toast, G-5 edit keeps its own lifespan, G-6 audit row, nits. Round 2: the
  G-5 frontend fix spilled the lifespan into split-off groups (G-10), moved to the backend rule and closed in the
  closeout with a red/green test. Gate cost about 232k + 174k tokens.
- Lessons: never take a double click run as evidence of what one click does; renumber inventory refs from the HEAD
  inventory (a second content-based pass against HEAD source corrupts refs already moved); the default 5 s test timeout
  failed under the pre-commit load (1.2 s alone, same as before the slice), so `testTimeout` is 15 s.
- Verify: `npm run verify` green (444 tests, guards: 9 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[API Needs]], [[Planting Drawer Logic]], [[index]].

## [2026-11-06] build | A3-SZ season dialogs: logic map and S1 «Sezonu bağla»
- Logic map [[Season Dialogs Logic]] (`35643e5`): sort modal, close, reopen with their writes, live-checked on the owner
  data (`scripts/parity/a3-sz/dialogs.mjs`).
- S1: inventory `docs/inventory/plantings-season-close.md` (23 rows), 9 tests red first; repo `c61ebc2`. New AN-140 (close
  checks before the save); mock `closeChecks` replaces the old warning subset. Own live run found a crash (a cleared
  date after one with late sales formatted the held answer: RangeError), reproduced red with a delayed answer, fixed.
- Gate round 1 fail: double click closed twice (G-2), money not whole manat (G-3), card frame / field / button styles
  (G-1, G-4, G-5, G-7), the link left Əkmələr (G-6), block order after a close (G-12). Round 2: the G-6 fix had no
  failed-read path (G-14) and no «Tamamla» (G-13), the card did not scroll as a whole (G-1b), two missing rows (G-15);
  closed in the closeout with red/green tests. Gate cost about 225k + 188k tokens.
- Lessons: a probe that returns null is not evidence the app failed (two false alarms here: the dialog detector); a
  jsdom test can miss a browser-only race, so delay the mock answer to make the held state reachable; never write
`||` inside a markdown table cell (it split the AN-139 row).
- Verify: `npm run verify` green (460 tests, guards: 10 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[API Needs]], [[Modal]], [[Field Work]], [[Season Dialogs Logic]], [[index]].

## [2026-11-07] docs | Phase M: prototype logic maps for every built module
- Owner 2026-11-06: every map first, then the building. 49 new map pages (51 with the two earlier ones) in `wiki/prototype/` (listed in [[index]]
  «Prototype logic maps»), each with its P:lines, a «Live checks» section run on the owner export with a saved script
  under `scripts/parity/{m1-plantings,fw,mat,fin-a,fin-b,land,shell}/`, and a «What the app gets from the backend» section.
- Commits: M1 `eaccd6e` ([[Plantings Loss Replant Logic]]), M2 `33c63c1` (Field Work, 9), M4 cost side `0c322e7` (7),
  M3 `a165e35` (Materials, 5), M5 `109ef73` (Land, 4), M4 money side `c9365ad` (13), M6 `9c574f6` (Auth, Shell, Registry 8).
- Phase check: a script compared every P:line cited by the 241 audit rows with the P:lines of all maps and inventories:
  none uncovered. Not proof of completeness: rows without a P:line and screens the audit never named rely on the maps.
- Cross-cutting found: modal CSS P:38-40 / P:56-59 (at ≥ 960px a card with ≥ 5 direct children is `min(880px,92vw)`
  whatever its inline max-width), no overlay closes on an outside click or Escape, every write goes through
  `persistUser` (P:7572: read-only gate, default toast «Yadda saxlanıldı»). The prototype has no «Menecer» role.
- Spec P:lines are stale: `FIELD_WORK_SPEC`, `MATERIALS_SPEC`, `LAND_SPEC`, `FINANCE_SPEC`, `REGISTRY_SPEC` cite older
  exports (about 40-200 lines off); the maps give the current lines and list the wrong audit P:lines per area.
- Process: six parallel agents from one brief; the weekly limit stopped them half way on 2026-11-06, they resumed on
  2026-11-07. Two commits failed only on test timeouts under that load (passed alone, then in the hook).
- Verify: `npm run verify` green at every commit (460 tests).

## [2026-11-07] build | A3-SZ S2 «Yenidən aç»
- Inventory `docs/inventory/plantings-season-reopen.md` (18 rows) from [[Season Dialogs Logic]] §4; live script
  `scripts/parity/a3-sz/reopen.mjs` (both sides, 1280 / 390); 10 tests in `src/test/seasonReopen.test.tsx`, red first for
  I-7, I-4/I-5, I-6/I-10, I-11 and G-1; repo `b513335`.
- Was: `confirm` Modal variant (480 × 351, lines), label with a star, always-amber save, 39px buttons. Now equal to the
  prototype (480 × 301, 358 × 322 at 390). A double click sent two POSTs; react-query keeps only the last `mutate`
  call's callbacks, so the 409 of the second showed: 400 ms submit lock.
- Gate round 1 fail: G-1 bug, a pending save closed by «Ləğv» / Escape lost its toast (callbacks dropped on unmount),
  also in the close dialog: fixed with the mutateAsync promise and a red/green test each; G-2 (423 = the next season has
  a sale, not a period lock), G-3 missing rows, G-4..G-7 refs. Round 2 pass; five nits open in the report (R2-1 second
  save after a cancel gets a 409 toast, R2-2 the text shows a stale date for the refresh time, G-5 mock never sends 423).
  Gate cost about 142k + 181k tokens.
- Also: map §2 fix («Yığım bitdi» shows «Yadda saxlanıldı»), S3 prepared (live `sort.mjs` Sahib + qa-baxis, draft
  inventory, AN-141, Q56 / OQ-35), mock gap noted in repo `findings.md` (two stores of harvest marks).
- Verify: `npm run verify` green (471 tests, 11 complete inventories). Pages: [[Plantings and Seasons]], [[Module Status]],
  [[API Needs]], [[Season Dialogs Logic]], [[index]].

## [2026-11-07] build | A3-SZ S3 sort modal
- Inventory `docs/inventory/plantings-season-sort.md` (21 rows) from [[Season Dialogs Logic]] §2; live `scripts/parity/a3-sz/sort.mjs`
  (Sahib and qa-baxis on the prototype, Sahib / baxis on the app, 1280 / 390); 16 tests in `src/test/seasonSort.test.tsx`,
  red first; repo `63a03f4`. AN-141 (inferred writes); Q56 / OQ-35 default (dates disabled for roles that cannot write).
- Gate round 1 fail: wrong toast key (the maturity toast), keyboard typing lost focus after each save (remount by `key`),
  one-side colour, no row hover, a no-planting sort was a dead row; mock risks: fixed out-of-window seed, a window over
  new year ended. Round 2 fail: G-16, the G-2 fix compared with the last read so retyping back saved nothing; G-17, the
  field-work gates read other mock seeds. Closeout: compare with the last value sent; one marks store for both modules
  (`fieldWork.test.tsx` sets its marks in `beforeEach`). Open: G-9, the season maya and Xərc-izahat mock seeds disagree.
- Lessons: a test that compares with an i18n key passes when the key is wrong, assert the prototype text literally; a
  fix written before its test still needs a red check (revert in place, run, restore).
- Gate cost about 195k + 194k tokens. Verify green (487 tests, 12 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[API Needs]], [[index]].

## [2026-11-07] build | A3-PR D planting delete confirm
- Inventory `docs/inventory/plantings-delete.md` (13 rows) from [[Plantings Loss Replant Logic]] §4; live
  `scripts/parity/a3-pr/delete.mjs` both sides 1280 / 390; tests `src/test/plantingDelete.test.tsx` (8), red first; repo `291eabc`.
- Was `ConfirmDialog` (880 always, 34px tile, «Ləğv et», 39px, disabled blocked «Sil», toast «Əkmə silindi»). Now its own
  Modal: 430 / 880 by the prototype's five-children rule, .44 overlay (new token, `overlay="agri"`), the grey «Sil» click
  toasts the block.
- Gate round 1 fail: double click sent two DELETEs (404 toast); overlay .5; the seasons note unreachable in the mock;
  documents oldest first; missing rows. Round 2: overlay still .5, AN-39 did not ask the order. Closeout: the token, the
  AN-39 order, the Bayanşirə seeds. lint-staged now passes `--no-warn-ignored` so a staged gate helper `.ts` under the
  ESLint-ignored `scripts/` does not fail the commit.
- Gate cost about 226k + 158k tokens. Verify green (495 tests, 13 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[index]].

## [2026-11-07] build | A3-PR R replant dialog
- Inventory `docs/inventory/plantings-replant.md` (20 rows) from [[Plantings Loss Replant Logic]] §2; live `scripts/parity/a3-pr/replant.mjs`
  against `loss-replant-delete.mjs` A / B; tests `src/test/plantingReplant.test.tsx` (13), red first; repo `42539d1`.
- New read AN-31 `GET …/losses/{lossId}/replant-check` (inferred) on open: blocked on open, default min(loss, free), the
  hint and both error texts. The map said both replant cards are 880; live the blocked one is 430 (four children).
- Gate round 1 fail: double click on the mark (two POSTs), the mock spread evenly instead of the prototype rule, the
  «(boş yer)» state unreachable, missing rows. Round 2 pass (nits: shared confirm variant 8px taller, grey cursor,
  «.5», the 140 free places are a seed).
- Gate cost about 220k + 170k tokens. Verify green (508 tests, 14 complete inventories). Pages: [[Plantings and Seasons]],
  [[Module Status]], [[Plantings Loss Replant Logic]], [[index]].

## [2026-11-07] build | A3-PR V loss void
- Inventory `docs/inventory/plantings-loss-void.md` (16 rows) from [[Plantings Loss Replant Logic]] §3; live `scripts/parity/a3-pr/void.mjs`
  against `loss-replant-delete.mjs` C; tests `src/test/plantingLossVoid.test.tsx` (9), red first. New: trash icon, dialog,
  mock 3.05 DELETE with the reason (AN-38).
- Gate round 1 fail: 404 / 409 must close silently (P:13660), missing rows, the move line case (now Q58 / OQ-37).
  Round 2: a pending void could be dismissed and still went through (Working Rules §5); closeout: not dismissible,
  «İmtina» disabled while it runs. «Yenidən əkin» on the same line made 44 high on touch.
- Gate cost about 202k + 177k tokens. Verify green (517 tests, 15 complete inventories). A3-PR complete. Status scan of
  audit group A: 7 of 26 closed, 19 open, planned in `task_plan.md` «A3-rest».

## [2026-11-08] build | A3-rest FW-07 fertigation fact
- Inventory `docs/inventory/fieldwork-fertigation.md` (12 rows) from [[Field Work Complete Materials Logic]] §4; live
  `scripts/parity/a3-fw/fert.mjs` (prototype clones owner Sİ-068 as a pending line); 10 tests in `fieldWork.test.tsx`,
  each red first; repo `0207ef5`. New AN-142 (complete body `fertigation`), AN-143 (catalogue keys of the system and
  legacy fertigation tasks); batches carry their category (AN-79).
- Gate round 1 fail: box not centred, default line, the system / legacy task not told apart, journal suffix. Round 2:
  the first default-line fix keyed on the evening tick; the prototype keys it on the plan flag (P:11026-11031), the
  tick takes the first batch of any category; the system task saved no flag. Closeout with red/green tests.
- Lesson: read the prototype function a default comes from (`_seedConfirmMats`), not the map sentence about it.
- Gate cost about 215k + 220k tokens. Verify green (527 tests, 16 complete inventories).

## [2026-11-08] build | A3-rest FW-02 + FW-03 fact text
- Inventory `docs/inventory/fieldwork-journal-fact.md` (12 rows); shared helper `src/features/field-work/fact.ts`; live
  `scripts/parity/a3-fw/fact.mjs`; tests FW-02, FW-03, G-1, G-3, G-5, each red first.
- Gate round 1 fail: the « · [materialsız: …]» suffix (P:15232-15233, missing in the map too), the number format vs
  OQ-15, search of raw digits, the detail box split into callouts, inventory values copied from the app. Round 2: only
  inventory claims (G-7); closeout fixed them and the cheap nits (orphaned i18n keys, «—» no search hit). AN-144 new.
- Lesson: the behaviour table's prototype column takes the prototype run, never the app run.
- Gate cost about 164k + 181k tokens. Verify green (532 tests).

## [2026-11-08] build | A3-rest FW-04 piece pay block
- Inventory `docs/inventory/fieldwork-piece-detail.md` (11 rows); `PiecePayBlock.tsx`; live `scripts/parity/a3-fw/piece.mjs`
  and the gate scripts; tests FW-04 (9), red first where there is behaviour. AN-145 new.
- Measuring found the detail card 460 wide (built before the map); the prototype card is 880 from 960px (always ≥ 5
  children) and capped at 85vh. Gate round 1: spacing (5 places), completion rows, the finance line, masked amounts,
  duplicate keys. Round 2: the finance line named a seed MS number: the wage doc now takes the next Məsrəf / Sərmayə
  number and names the expense row (one series, as the prototype). Closeout with tests.
- Lesson: a patch replacement without an assert can miss silently (two fixes were lost and found only on the doc step);
  every replacement in a patch script asserts.
- Gate cost about 228k + 233k tokens. Verify green (541 tests).

## [2026-11-08] build | A3-rest FW-08 attendance save rules
- Inventory `docs/inventory/fieldwork-attendance-save.md` (21 rows); live `scripts/parity/a3-fw/att.mjs` and the gate
  scripts `gate-att/`; tests FW-08 (16), each red before its code. AN-146 and owner Q59 / OQ-38 (decimal head count).
- Gate round 1 fail (9 bugs): toast kind (`_toastKind` makes «yoxdur —» red), «SAHİB», pending banner time and «⚠»,
  approve beside the red banner, the record of an out-of-window day, note kept on a date change, last day reopened,
  empty date = today, lock before the other checks, button size. Round 2: the count parser (`_pnum`: «+3», «3abc»,
  «1 000») and a slow per-day read over edits; closeout with tests. Map corrected («text → 0» was wrong).
- Lesson: a toast's kind is a prototype rule too (`_toastKind`), measure colour and role, not only the text.
- Gate cost about 229k + 233k tokens. Verify green (562 tests).

## [2026-11-08] build | A3-rest F1 nisyə sale detail and targeted payments (M-1, M-2, M-3, M-6)
- Inventory `docs/inventory/finance-nisye-detail.md` (18 rows); `NisyeDetailDialog.tsx`; live `scripts/parity/fin-m/nisye.mjs`
  and `gate-f1/`; tests F1 (6 + the salary head), each red before its code.
- Gate round 1 fail (3 bugs, 1 risk): the party detail stays open under the nisyə detail (the prototype replaces it,
  `arDetail:null`), the targeted payment warned and refilled against the party total, a record «Ödə» was not capped by
  the party balance, a due-today suffix copied from the hidden list. Round 2 pass (nits only: shared Modal head /
  overlay, chip margin, «Bağla» colour, the min date after «Çıxar»).
- Lesson: a P:line taken from a hidden block (`kbNisye=false`) is not the rule of the visible one; check the route.
- Gate cost about 320k + 257k tokens. Verify green (569 tests).

## [2026-11-08] build | A3-rest LND-04 lease term and expiry notice
- Inventory `docs/inventory/land-lease-term.md` (5 rows); live `scripts/parity/land/lease-term.mjs` (states seeded in the
  page through the app's own MSW db module, then SPA navigation); tests LND-04 (4) and the expiry tests, red first.
- Gate round 1 fail: the pay part «—» missing, the notice used the amber callout with a second icon, the icon shrank.
  Round 2 pass (nits: icon 1px low, fixed; the column gap to the material note).
- Lesson: an inventory row that cites a P:line range owns every element in that range (the gate checked the pay part
  and the box the rows had left out).
- Gate cost about 162k + 131k tokens. Verify green (570 tests).

## [2026-11-08] build | A3-rest F3 supplier advance (M-4) and R1 registry party table (AR-04, AR-05, AR-06)
- F3: inventory `docs/inventory/finance-supplier-advance.md` (8 rows), AN-147, Q61; tests F3 (6). Round 1: crew wage
  lines missing, coverage by FIFO instead of the prototype pool; round 2: a Sərmayə wage named «Əmək», missing tests;
  closeout with tests. Two older finance gaps filed as plan rows (crew «Ödə» breakdown names, wage record detail).
- R1: inventory `docs/inventory/registry-party-r1.md` (13 rows), Q60, AN-7 note; tests R1 (6). Round 1: header hit
  area, detail link title and colour, the 45 cut trim, «off» = creation order; round 2: the creation order also reached
  the landowner pickers (the prototype sorts those by name), sort on loaded rows only (AN-7); closeout.
- Lesson: changing a shared mock order changes every reader of that list; re-check the pickers in the same slice.
- Lesson: a `sed s///` over a whole file can hit an identical line elsewhere (a `let pool = 0;` in another function);
  restore by line number and diff against HEAD.
- Gate cost: F3 about 221k + 200k, R1 about 246k + 223k tokens. Verify green (582 tests).

## [2026-11-08] build | A3-rest AR-28 sign-in without any module
- Inventory `docs/inventory/auth-no-module.md` (7 rows), AN-148, owner Q62; test `authNoModule.test.tsx` (the landing
  mocked in a fresh module graph: `vi.resetModules` + `vi.doMock`, because the test setup has already loaded auth).
- Round 1: the toast kind (`_toastKind` makes it green), the toast place and role label (Q62), a late logout ending the
  next session. Round 2: the refused user kept a session until the logout answered; now it ends at once and the lock
  is global. Closeout with tests.
- Lesson: a `vi.mock` in a test file is too late for a module the setup file already imported; reset the graph.
- Gate cost about 157k + 130k tokens. Verify green (583 tests).

## [2026-11-08] build | A3-rest FW-12 plan attendance gate and Y-4 Maya chip
- FW-12: inventory `docs/inventory/fieldwork-attendance-gate.md` (9 rows); tests FW-12 (7). Round 1: case order, a stale
  box, the answer as a callout off screen (the prototype toasts, kind from the text), the reason stored without a
  day-over; round 2: a refetch of the same body was ignored (the box keyed on the request, now on every answer) and a
  reason typed before a brigade change was dropped; closeout with tests.
- Y-4: inventory `docs/inventory/finance-maya-pool-only.md` (5 rows); round 1: sortless + no sorts + cost must still be
  `poolOnly`; round 2 pass.
- Lesson: «show the last answer» needs the answer's own time (`dataUpdatedAt`), not the request body: a refetch after an
  invalidation has the same body.
- Gate cost: FW-12 about 218k + 208k, Y-4 about 225k + 180k tokens. Verify green (587 tests).

## [2026-11-08] build | A3-rest FW-01a all-orchards journal
- Inventory `docs/inventory/fieldwork-all-farms-journal.md` (12 rows); round 1: default term on every row, no refresh
  after a PHI / water write, filters reset on a switch, catalogue options instead of row names, serial catalogues;
  round 2: a kept kvartal name showed a false empty journal while the names loaded and an absent name sent
  `parcelIds=-`; closeout with tests (G-15 / G-16 red first), 4 more behaviour tests.
- Lesson: a filter derived from another query must wait for that query, and «no match» must not become a made-up id.
- Verify green (602 tests). Commit `4410880`.

## [2026-11-08] build | A3-rest Maya whole manat and crew pay names (gate rows)
- Maya: inventory `docs/inventory/finance-maya-whole-manat.md`; round 2 risks were the net figures (contract note and
  fixture), closeout. Crew pay: inventory `docs/inventory/finance-crew-pay-names.md`; round 1 the record number, piece
  part, 64 cut and list rows; round 2 the list kvartal / `fmt`, target sort and rows, tree rows counted once, and a
  manual MS repeating a wage number (one shared `nextFinanceDocNo`); closeout with tests (red with the round 1 code).
- Lesson: a mock text the prototype builds from one helper (`finScopeStr`) must be built from one helper in the mock
  too; two numbering paths drift.
- Verify green (608 tests). Commit `2134f3e`.

## [2026-11-08] build | A3-rest FW-01b attendance under «Bütün bağlar»
- Inventory `docs/inventory/fieldwork-all-farms-attendance.md` (7 rows); tests FW-01b (3) + round 1 (3). Round 1: the
  dialog orchard and day were lost on a tab or header change (component state), the today line format, the sheet order;
  round 2 pass with two nits filed.
- Lesson: «kept after a cancel» in the prototype means kept in the page state; a component that unmounts on a tab
  switch loses it.
- Verify green (612 tests). Commit `6885041`.

## [2026-11-08] build | A3-rest gate rows: wage record detail, plan check order, land material note
- Wage record detail (`docs/inventory/finance-wage-record-detail.md`, 2 rounds + closeout): author on every record,
  wage record author / note / date block / labour box; round 1 author, title case, gender, monthly staff; round 2 the
  author test through the real completion.
- Plan check order (`docs/inventory/fieldwork-check-order.md`, 2 rounds, pass): its gate found that a toast click closed
  the drawer under it (Radix modal defers the outside pointer to the click, the toast card is already removed); fixed
  in the shared toast for every drawer and modal.
- Land material note (`docs/inventory/land-material-note.md`, 2 rounds, pass, `f062946`): the sticky-note box and the
  row groups rule.
- Lesson: a jsdom test of an outside click can pass while the browser fails; Radix's deferred `click` path needs a test
  on the detached target.
- Verify green (621 tests). Commits `f062946`, `bd16e3b`.

## [2026-11-08] build | A3-rest plan created toast and journal tie order
- Inventory `docs/inventory/fieldwork-plan-toast.md` (2 rounds + closeout, `6a98c3c`): «İş qeydi yaradıldı — Sİ-n» /
  «{N} iş qeydi yaradıldı» (P:14212); from its gate: lines saved together list the higher number first (mock, AN-50).
- Verify green (624 tests).

## [2026-11-08] build | A3-rest Maya wage records and FW-01b nits
- Maya wage records (`docs/inventory/finance-maya-wage-records.md`, 2 rounds + closeout, `60b7783`): the mock maya books the
  wage and driver records; lots / loads figures moved (Golden 0,3295 → 0,4708 ₼/kq). Round 1: party, persons, crew lines,
  search, yarımçıq, per-sort split; round 2: the driver record of a Sərmayə line, its detail link, the P:14185 crew text.
- FW-01b nits (`f05debd`): crews sorted by the key «{cat}|{gender}», idle / over by name.
- Lesson: one mock source per prototype record keeps every screen that reads it in step.
- Verify green (628 tests).

## [2026-11-08] build | A3-rest land row groups (LND-28) and journal range
- Land row groups (`docs/inventory/land-row-groups.md`, 2 rounds, pass, `c45af06`, AN-153, owner Q65): cuts text with
  per-group section counts, «(ən uzun)», full caption, green chips; the mock follows `clipSegs`' 1 cm rule.
- Journal range (`docs/inventory/fieldwork-journal-range.md`, 2 rounds + closeout, `a63afb2`, AN-50, owner Q66): old
  pending lines only in the untouched default range; the field-work view (dates, filters, search, tab, attendance month,
  dialog orchard / day) is session state, kept across a module visit.
- Lesson: «kept» in the prototype usually means page state for the whole session, not component state.
- Verify green (638 tests).

## [2026-11-08] build | A3-rest driver-pay record
- Inventory `docs/inventory/finance-driver-pay-record.md` (2 rounds + closeout, `901649f`): round 1 the record showed
  settled, shared the crew record's number, named the responsible person, dropped the rows and the author; round 2 a
  system user picked as assigner lost its name. Owner Q67, Q68.
- Lesson: a mock's lookup tables must cover every id a picker can send (employees and system users).
- Verify green (641 tests).

## [2026-11-08] build | A3-rest closing nits; group A complete
- Maya salary rows «Əmək (maaş)» (`b9c353b`), Məsrəf row «Ödə» hover title «Borcu ödə» (`78a8e70`), focus after a refused
  plan save (`7bcfee0`); R-07g carry-out stays an api-need (AN-135, the frontend shows `deferred`); search case owner Q69.
- Audit group A and every gate-originated row are done or filed. Next: phase A4 (audit group B, 80 rows), starting with a
  status scan.
- Verify green (643 tests).

## [2026-11-08] decision | Owner answered every open question (Q25-Q71)
- Owner 2026-11-08 / 11-09 in chat: Q27 b, Q30 b, Q37 b, Q59 a, Q67 c, N6 a, Q70 a, Q71 a, the rest as recommended
  (repo `MORNING_QUESTIONS.md` «Owner answers 2026-11-08», Q70, Q71). Phase S opened in `task_plan.md`: stabilise,
  then the answer changes (S2), then request buttons (S4), then audit group B (S3).

## [2026-11-08] verify | Phase S1: e2e, flaky tests, live regression pass
- Three e2e specs had gone stale for a day (seed and text changes); fixed (`ecfb301`); a green `npm run e2e` is now part
  of the DoD before every gate (repo `CLAUDE.md` DoD 0).
- Flaky unit tests: the first lazy-route heading passed the 3 s async timeout on a busy machine; 6 s (`6355b10`).
- Live regression pass over the 30 slices of 2026-11-07/08 (`docs/inventory/drafts/regression-2026-11-08.md`): 333 ok,
  1 regression (focus after a backend refusal; `7bcfee0` never worked in a browser because Chrome drops a disabled
  button's focus a few ms later), fixed `90741a3` with a test that blurs like the browser.
- Lesson: a jsdom test of focus or timing can pass while the browser fails; measure live.

## [2026-11-09] build | Phase S2: the owner's answers, 8 slices
- Q30 b + Q37 b water fact and PHI resolve by Sahib and Menecer (`f529cc3`); Q66 b sign-out clears the field-work view
  (`0a514b4`); Q67 c monthly staff named in the wage party, AN-154 (`3a5a5e7`); Q55 b Maya explain click scrolls to
  Xərc-izahat (`8a18715`); Q38 b one reason for a spray with no material (`ed5da12`); Q27 b the Operator sees the driver
  pay amount without the rate (`1d35e73`); Q54 a Gəlir live maya per fruit (`c4a39d1`), then per orchard × fruit with
  the sales without a maya out of the margin and named (Q70 a, Q71 a, `11251cb`).
- Gate round 1: 7 pass, 1 fail (Q54: margin took unpriced sales at no cost); nits were wrong prototype lines in the
  questions (P:15124, P:15133, P:14913, P:15001, P:12008 point at other code), re-read from the source (`e4b9e5b`).
- Found on the way: a double submit in season close, planting delete and the parcel wizard (a 400 ms click window let
  a second request through on a busy machine; `5977856`), a React `controlSize` warning in «Tamamla» (`e4b9e5b`).
- Lesson: a time window is not a request guard; an in-flight flag is. Owner rule S4 follows.
- Verify green (661 tests), e2e 42/42.

## [2026-11-09] decision | Request buttons (owner rule)
- Every button that sends a request disables at the click, shows a spinner inside and re-enables after the answer; no
  button sends twice. One shared `Button` loading mode plus an in-flight guard, every request button moved onto it
  (`task_plan.md` Phase S item S4). See [[Working Rules]] «Request buttons».

## [2026-11-09] verify | Phase S2 gate closed
- Q54 round 2 (`docs/inventory/gates/finance-income-maya-per-fruit.md`): G-1 / G-2 fixed; R2-1 a sale of a sort without
  harvest («Alma — Gala») was listed as without a maya: a sale now belongs to its fruit by the product name; the seed
  sale GS-003 «Alma — Mədrəsə» on the grape orchard f2 is «Üzüm — Mədrəsə» (`16277cb`, closeout).
- All 8 S2 inventories complete (45 complete in all). Verify 662, e2e 42/42. Next: S4 request buttons.

## [2026-11-09] build | Phase S4: request buttons
- Every request control (63 rows, repo `docs/inventory/drafts/request-buttons.md`) runs through [[useInFlight]]: the
  guard is taken at the click, before any async validation, and held until the answer; [[Button]] `loading` /
  `LoadingLabel`, [[Switch]] and [[SearchSelect]] `loading` show the spinner; nothing leaves the dialog while it runs
  (owner default Q74 a). Commits per module: `6736d11`, `50c79ac`, `44d76c0`, `1719f2f`, `4b4c068`, `1f07319`, `7a6cf79`.
- Found on the way: double creates (a fresh `clientUuid` per call: party form, quick supplier / customer / seller);
  a busy label hidden with `visibility:hidden` left the button nameless (live check, `eda4746`); two quick adds the
  inventory had missed (RB-62, RB-63).
- Gate (repo `docs/inventory/gates/request-buttons.md`): round 1 fail, five ways out of a busy dialog (G-1..G-5) plus
  two nits, fixed red / green in `3c362d0`; round 2 pass. Q73 (fields that save on blur stay as they are) and Q74 filed.
- Lesson: a jsdom test does not see CSS; a busy state needs one live run with the answer held.
- Verify 725, e2e 42/42. Next: S3 audit group B.

## [2026-11-10] build | S3 B1: «+ İlkin qalıq» (audit F-1)
- [[Finance]] Kassa: party opening debt from before the system (modal, list, cancel with reason; AN-167 mocked).
- Own pre-gate run with a layout script on both sides found six layout differences the first «equal» claim had
  missed (saved / cancel / voided states were never measured); fixed red / green (`e2f9681`).
- Gate round 1 fail (G-1 cancel colour, G-2 amount separators of `_pnum`, G-4 list read failure, missing rows);
  fixed `6586b38`. Round 2: R2-1 (stale list after a failed re-read) closed in the closeout (`3274a59`). Q75, Q76 filed.
- Lesson: measure every state of a dialog (empty, filled, list, cancel view), not only the open one.
- Verify 743, e2e 42/42 (before the round 1 fixes). Next: S3 B2 (Kassa tab rest: F-2, F-5, M-5).

## [2026-11-10] build | S3 B2: Kassa tab rest (audit F-2, F-5, M-5)
- [[Finance]] «Bu gün» pending salary months with «Təsdiqlə», the ÖD sum strip, the receipt detail link lines.
- Own live run found the salary modal closing on Escape (P:4050 keeps it): fixed with `Modal dismissible`.
- Gate round 1 fail (G-1 readers opened an empty salary modal, G-3 a stale sum under the new chip, G-4 silent failure,
  G-2 person prefill = AN-149 / Q63 b), fixed `bae1c11`; round 2 pass, nits fixed in the completion commit.
- Lesson: when a fix removes a placeholder (keepPreviousData), check the layout of the loading frame too.
- Verify 751, e2e 42/42 (e2e receipt number moved to ÖD-005 by the dev demo receipts). Next: S3 B3 (Ziyan F2-02,
  F2-10; F2-10 needs the shared export drawer, which no screen has yet).

## [2026-11-10] build | S3 B3 part 1: Ziyan from a kvartal's field material (audit F2-02)
- [[Finance]] Ziyan «Material» with a kvartal: field material source (AN-87 mocked), FIFO value, row / detail /
  delete source text; over text and tolerance as P:13855 for both sources.
- Gate round 1 fail (G-1 Materials «Yararsız», G-2 kvartal link, G-3 delete text, G-4 / G-5 errors, G-10 Escape);
  fixes `cd8c62f`, G-1 / G-6 api-need AN-87. Round 2: R2-1 (three kvartal name styles in the journal), R2-2 (stock
  read error) closed in the closeout.
- Lesson: a fix that adds a control to existing rows (the kvartal link) puts those rows in scope; check all of them.
- Verify 758, e2e 42/42. Next: F2-10 Ziyan CSV (shared export drawer, AN-115).

## [2026-11-10] build | S3 B3 part 2: Ziyan CSV, shared export drawer (audit F2-10)
- [[Finance]] «Hesabat ixracı» drawer (`features/exports`), Ziyan file through AN-115 (mocked), header «İxrac» live.
- Gate round 1 fail (header still coming-soon, stale row count, file quantity format); fixes `f138cef`. Round 2: Maya
  type and phone width closed in the closeout (`fc53ea2`).
- Lesson: a held-request test helper path without `/v1` held nothing and the test still passed; check that a hold
  really holds (busy state visible) before trusting the test.
- Verify 766, e2e 42/42. Next: S3 B4 Anbar figures (M-07, M-08).

## [2026-11-10] decision | Toolchain: Oxlint + tsrs-lint, tsrs (ADR 0007)
- Measured first (clone, Job Object peaks): ESLint 97-149 s and out of memory at 8x; tsc 26-37 s; vitest default 6.5-6.8
  GB peak. Owner chose «Variant 2»: Oxlint with type-aware rules on tsrs-lint, typecheck on tsrs.
- `npm run toolchain:check` (in verify) writes broken files and fails unless 26 expected errors fire; seen red three
  ways (rule removed, engine missing, strict option off) and once more by itself (a git-ignored probe folder).
- Oxlint found 9 things ESLint did not: 8 async MSW listeners in tests, 1 clock call in a render; fixed.
- Verify 124 s (was 306-416 s), 771 tests, e2e 42/42. ESLint shadow (`lint:eslint`) for three slices, then removal (T9).
- Lesson: Oxlint picks its type-aware engine silently (it switched to tsrs-lint once tsrs was installed); name it.

## [2026-11-10] decision | Fast pre-commit, CI, bundle budget (ADR 0008)
- Owner: bundle budget yes, CI yes, vitest worker limit no. Pre-commit is now `verify:fast` (14 s) + staged tests;
  `.github/workflows/verify.yml` runs the full verify and e2e on every push. Phases still end with a full local verify.
- Lesson: `vitest related` = the full suite here (every test renders the App); measured before choosing.
- Bundle check red at a lowered limit, green at 211 / 215 / 728 KB gzip (entry / largest / total).

## [2026-11-10] decision | Full gate on pre-push, not GitHub Actions (ADR 0008 revised)
- Owner asked why pay for CI when the gate is free locally; option 1 chosen: `.husky/pre-push` runs `npm run verify` +
  `npm run e2e` for a push with code, docs-only pushes skip it; `.github/workflows/verify.yml` runs by hand only.
- Seen: pre-push blocked a failing test, skipped a docs-only range and a branch deletion.
- Lesson: state the cost side (private-repo Actions minutes) before proposing CI; I had called the default spending
  limit «$0» without checking it.

## [2026-11-10] build | S3 B4 Anbar figures complete (M-07, M-08)
- Built `686b687`; gate round 1 fail (G-1 .. G-7), fixes `b46ace3`; round 2 fail on two risks, no bug: G-8 (the money
  mask test could not fail for the unit price half; now holds a priced line, seen red without the mask) and G-9 (I-15
  «{n} yer» api-need AN-80); closeout `f195108`, inventory `docs/inventory/materials-stock-figures.md` (50 complete).
- Verify 771, e2e 42/42; T9 shadow: `lint`, `lint:eslint`, `typecheck:tsc` all clean (slice 1 of 3).
- Lesson: a masking test needs data the mask changes; an all-null answer passes with or without the mask.

## [2026-11-10] build | S3 B5 Gəlir drawer: lot part, journal warning, receivers (D-3, D-4, D-6)
- Built `3e784c1` (8 tests, 6 red first; live 1280 / 390 equal to the prototype rules). Gate round 1 fail on five doc /
  inventory risks (no bug): kind switch carry-over → Q78 (default b), lot remainder definition, statuses, missing rows,
  a wrong P:line; fixed `97b3898`. Round 2 fail on one doc risk (three rows the guard would refuse); closeout `88c64c1`.
- Verify 779, e2e 42/42. T9: ESLint caught a literal NBSP in a regex that Oxlint skips; fixed with escapes, the shadow
  counter restarts (0 of 3).
- Lesson: run the inventory guard on a draft (`scripts/parity/s3-b5/gate-r2-refs.mjs`) before the gate; round 2 was
  spent on three empty cells. And the Write tool turns a typed `\u00a0` into the character.

## [2026-11-10] build | S3 B6 Məsrəf split lines over kvartal groups (D-5)
- Built `dab7630` (6 tests red first; live 1280 / 390). Gate round 1 fail on two risks (no bug): the Maya member rule
  (prototype: not archived and in season on the record date, a sort to every member; owner Q79) and archived kvartals in
  the group count / sorts / closed seasons (OQ-27 b); fixed `efbd732`. Round 2 fail on one risk: a product with no season
  row must be in a virtual open season (P:7262-7266); closeout `5d56d42`.
- Verify 788, e2e 42/42; T9 shadow clean (1 of 3).
- Lesson: a mock rule copied from one map row missed the helper it calls (`seasonAt` and its virtual season); read the
  helpers a prototype rule calls before writing the mock.

## [2026-11-11] build | S3 B7 Maya R-07g carry-out and archived-season view (Y-1, Y-3)
- Built `d0264f2` (9 tests red first; live 1280 / 390). Gate round 1 fail: G-1 bug (the Sezonlar block shows
  «Maya tabında arxiv sezonu seçilib» during a view), G-4 «Məxrəc» per viewed season, G-5 archived kvartals stay; fixed
  `e8f3fa3`; G-2 → Q81, G-3 mock-only (AN-135). Round 2 fail: G-8 → Q82 (deferred), G-9 fixed; closeout `ae04801`.
- Verify 802, e2e 42/42; T9 shadow clean (2 of 3).
- Lesson: the map said the R-07g suffix was not in the owner data; it was (Golden «431 ₼ · −415 ₼»). A «not verified»
  line in a map is a task, not a fact: run it before planning seed work.
- Lesson: a seed fact in another season moves every reader of that fact (journal counts, Gəlir «Bu sezon»), not only
  the screen built; push such facts in the slice tests unless the other readers are season-scoped.

## [2026-11-11] build | S3 B8a sale «Lotdan götür» lot block (D-1, 17r-4)
- Built `6b8ca98` (10 tests red first; live 1280 / 390; the choice and lot-only cases need a purchase lot pushed into
  the page's own mock DB). Gate round 1 fail: 5 bugs (switch prefill and off keeping the lines, exact rests, the
  lot-only line coming back, two style sets), 5 risks (newest lot first, sort change Q83, AN-111 contract, detail lot
  takes); fixed `e235279`. Round 2 fail: G-18 the lot list and card rounded a decimal rest; closeout `07f0dbe`.
- Verify 818, e2e 42/42. T9: two differences (an NBSP regex written through the Write tool again; typescript-eslint's
  wider `no-meaningless-void-operator`), resolved; counter 0 of 3.
- Lesson: a live probe that toggles a control before typing hides the prefill rule (the off state keeps the line); run
  each input order separately before writing a «prototype result» into the table.
- Lesson: an inline code span with «|» inside a markdown table row breaks the row; write «/» there.

## [2026-11-11] build | S3 B8b load card lot rows (F2-01)
- Built `40ebaf6` (6 tests, 4 red first). Gate round 1 fail: PAY «100%» on lot rows without maya, the load season from
  the crop season (not the lot year), the unrounded lot maya, the AN-171 contract; fixed `9f53606`. Round 2 fail: R2-1 a
  load without a live lot takes the crop season of its sale date; closeout `369f8d5`.
- Verify 828, e2e 42/42; T9 clean (1 of 3).
- Lesson: «else the sale year» in a map line hid a second lookup (`seasonAt` on the sale date); read the helper a rule
  calls (`_sIso`, `seasonAt`) before writing the fallback.

## [2026-11-11] build | S3 B9a Anbar «Sahədə işlək» group (M-01)
- Built `5fb48e3` (4 tests red first). Gate round 1 fail: planting sections, rows at 0, the place merge in the frontend,
  explicit row ranges, refresh after planting / kvartal writes; fixed `9e337f6`. Round 2 fail: trellis records per row
  group, and the backend merge contradicted owner Q40 (a) «one row per batch»; closeout.
- Verify 840, e2e 42/42; T9 clean (2 of 3).
- Lesson: an owner answer is quoted from MORNING_QUESTIONS, never from a gate report; round 1 quoted the declined
  alternative of Q40 and the fix followed it.

## [2026-11-11] build | S3 B9b orphan field rows (M-06) and T9 close
- Built `e590367` (6 tests). Gate round 1 fail: a whole move left a 0 record, the loss missed «Yararsız» and wrote two
  Ziyan rows read as a stock move, phone chips wrapped, text in the qty moved everything; fixed `c7d6323`. Round 2 fail:
  the 0.004 tolerance, the AN-87 row still split (a «|» inside a code span), no unpriced orphan in the seed; closeout
  `db69c4d`. Owner question Q84.
- T9: B8b, B9a, B9b clean → ESLint removed `ca22523`; `eslint-plugin-boundaries` stays (Oxlint jsPlugin).
- Verify 853, e2e 42/42.
- Lesson: a doc cell counter must count «|» inside code spans too; markdown splits there.

## [2026-11-11] build | S3 B10a Materials stock CSV export (M-03)
- Built `c5b685e` (7 tests). Gate round 1 fail: the Operator got 403 on «Ziyan jurnalı» from the Materiallar drawer,
  «İxrac» stretched on a phone; the bulk price in the CSV became owner Q86; cancelled purchases were wrongly asked in
  Q85 (the prototype drops them, P:7507). Fixed `553ad1a` (2 tests seen red). Round 2 pass; four doc nits fixed
  `ae37444`.
- Verify 862, e2e 42/42.
- Lesson: widening who reads one export type widens every drawer that offers it; check every role on every screen that
  opens the drawer.

## [2026-11-11] build | S3 B10b Texnika / Aqreqat machine mirror (M-05)
- Built `9b30fbb` (9 tests). Gate round 1 fail: a farm switch and a module round trip dropped the mirror (and the
  category, state filter and search, keyed by the farm since 16c); the row focus ring was clipped by the card. Fixed
  `1f21c96` with a session store `useStockViewStore` (tests seen red). Round 2 pass; nits fixed `14636a3`; owner Q87.
- Verify 875, e2e 42/42.
- Lesson: a `key={farmId}` remount resets every piece of view state, not only the one a slice adds; the prototype's
  state list (map §2) says which ones must survive.

## [2026-11-11] build | S3 B11a Tara tab frame and types table (M-02)
- Built `17ad693` (8 tests): mock tara types / receipts / `taraCalc`, segment, intro, empty card, types table, toggle.
  Gate round 1 fail: the later blocks showed no «Tezliklə» (only a code comment), row cells off the header columns, a
  failed summary read showed nothing; fixed `2fbb857` (5 tests seen red). Round 2 pass; nits `105335f`; owner Q88.
- Verify 887, e2e 42/42.
- Lesson: a coming-soon row needs a visible «Tezliklə» on screen; a code comment is not a placeholder.

## [2026-11-11] build | S3 B11b Tara balance block and its two modals (M-02)
- Built `c8e79d2` (9 tests; seed reaches «bu gün gedib», an age under 30 days, five batches). Gate round 1 fail: two-line
  party row, type filter order, detail total under the name, filters reset on a farm switch; fixed `09ed840`. Round 2
  fail: the G-1 fix cut the party sub on a phone (`truncate`); closeout with tests seen red.
- Verify 904, e2e 42/42.
- Lesson: a layout fix measured at 1280 must be re-measured at 390 before the commit; and a closeout row uses the gate
  report's own id («G-17», not «R2 G-17»).

## [2026-11-11] build | S3 B11d2 Tara receipt money toggles (M-02)
- Built `a0347ea` (10 tests seen red first): the alış Sərmayə block, the satış maya toggle into a prefilled Məsrəf drawer,
  the qaldı income toggle into a prefilled Gəlir drawer with the receipt pending (written with the income, dropped on
  cancel), owner Q91 a (a return into another farm lands on its same-name type), Switch `toggle` 36 × 20. Owner question
  Q92 (Gəlir date empty, default a as the prototype).
- Gate round 1 fail: the Gəlir save left the tara cache stale (journal, and the next pending receipt reused the number),
  the mock balance ignored `typeIdTo` on a qayıt, Menecer got toggles into finance drawers it may not open (owner Q3:
  finance writes Sahib and Mühasib), 12 px extra above «Nağd / Nisyə»; fixed `18d0118`, tests seen red. Round 2 fail on
  one doc risk (Q93 cited but not filed: my docs script stopped half way); closeout `0e22a77` files Q93 and Q94.
- Verify 959, e2e 42/42.
- Lesson: a multi-file docs script must not stop half way unseen — check each file it was meant to change; and a
  navigation into another module's drawer needs the target page to read router state on its first render.

## [2026-11-11] build | S3 B11d1 Tara receipt form core (M-02)
- Built `e2ded70` (12 tests seen red first). B11d split in two (small slices): B11d1 the form, its seven kinds with the
  money toggles off and «Tezliklə», the header «Yeni tara qəbzi» and the location detail «Qaytar»; B11d2 the money parts.
- Gate round 1 fail: «Bütün bağlar» wrote to the first farm (owner OQ-2 c: view only), «Haradan» flashed while typing,
  AN-90 lacked the endpoints, missing rows; owner questions Q89 (type of a place in another farm) and Q90 (hidden
  deposit) with defaults applied; fixed `7b37a4c`. Round 2 fail: two side effects of my own fixes (a hidden deposit still
  checked for one answer, the automatic type switch kept a holder «Haradan») and a stale «Haradan» list on a kind
  change; closeout `2d1d9c5` with tests seen red. Owner question Q91 (a return into another farm).
- Verify 948, e2e 42/42.
- Lesson: a form whose options come from a debounced preview keeps each list by the fields it depends on; never show the
  previous answer's list for new structural input.

## [2026-11-11] build | S3 B11c Tara receipt journal and receipt detail (M-02)
- Built `e4191b0` (9 tests). Gate round 1 fail: cell padding, the I / ı search fold, spaces as a filter, page size reset,
  detail card strips, farm scope leak (a one-farm user read another farm's receipts); fixed `bb3c284`. Round 2 fail: the
  new `sections` card dropped the card frame (and moved the B11b location detail), a voided money record linked, the
  scope fix hid party receipts from a user who may read every farm; closeout with tests seen red. Owner answered Q78-Q88
  with every default.
- Verify 929, e2e 42/42.
- Lesson: a fix to a gate finding is re-measured on every screen that shares the changed component, and a scope rule
  limits who reads, never what the prototype shows to those who may.

## [2026-11-11] build | S3 B11e1 Tara count, type delete, stale balance (M-02)
- Built `8aa7600` (11 tests): «Tara sayımı» (`TaraCountForm.tsx`, preview and save from the backend), the row trash with
  ««{name}» silinsin?», and «Say balansı köhnə qaldı» after a finance void with «Sayıma keç».
- Gate round 1 fail: two «!» toasts were the warning kind instead of the prototype's error kind; a «—» separator in
  «Yer» was a misread of an owner-data party name; the card dropped to the empty state while a new figure loaded; and
  `toast.error` ran during the render. Fixed `364d392`, every fix with a test seen red first.
- Round 2 fail: R2-1, a bug my G-4 fix caused (the effect toast repeated on a language switch); R2-2, a stale «Sistemdə»
  figure while a new place or type loads; nits. Closeout `9657a78`. Inventory docs/inventory/materials-tara-count.md
  (65 complete), 15 tests.
- Lesson: a side effect moved into an effect must depend only on the event that asks for it, never on a value that
  changes for other reasons (here `t`); store the finished text, not a key. And read a parity script's usage line before
  passing it arguments: two of my live runs measured the wrong side or width.

## [2026-11-12] build | S3 B11e2b Tara inter-farm block (M-02)
- Built `6e2ea3b` (11 tests seen red first): «Bağlararası köçürmə» from `GET /v1/tara/transfers` (AN-90), «Qaytar» opens
  the kocur return with `typeIdTo` / `ret` / the return note; the stale B11a «Tezliklə» test removed; B11d1 I-27 built.
  R-1: the live run found tara figures printed «1,50 ədəd» in the journal / balance while the prototype prints «1.5»
  (`x.q + ' ' + unit`); one helper `taraQty` now covers all tara screens (test seen red on the old code).
- Seed unchanged: the decimal net, qR < net and full return are reached by writes in `kocur-app.mjs 1280 write`.
- Gate round 1 fail: G-1 bug (an off holder type: the form's derived type switch kept the return link and wrote Bim as
  a «Qaytarma» landing on Quba's yeşik), G-2 bug (block above the empty card), nits G-3 .. G-8; fixed `1f9c525`, owner
  Q97 filed (default a: the select names the off type). Round 2 fail on G-9 (a bug of my G-1 fix: a kind change through
  alış / qayıt / qaldı dropped the off type); closeout `b2528b5` with a test seen red. Lesson: a rule keyed on «the
  prefilled place» breaks when another rule empties that place; list every handler that writes the key before using it.
- Pushed with the pre-push verify and e2e 42/42. B12 Land list draft written in parallel (`1839223`, split B12a / B12b).

## [2026-11-12] build | S3 B11e2a Tara type form (M-02)
- B11e2 split (20 dense rows): B11e2a type form I-1 .. I-14, B11e2b «Bağlararası köçürmə» K-1 .. K-6 (draft
  `docs/inventory/drafts/materials-tara-interfarm.md`).
- Built `0fdecf8` (15 tests seen red first): `TaraTypeForm.tsx` from the header «Tara növü» and the row pencil, the
  backend checks `POST /v1/tara/types/preview` (duplicate, similar material, units), saves `POST /v1/tara/types` /
  `PUT /v1/tara/types/{id}` with the opening count receipt and a new registry unit (owner Q95 a). Live: the geometry of
  six states and the whole behaviour table equal the prototype at 1280 and 390 (`type-geo.mjs`, `type-app.mjs`).
- Gate round 1 fail: G-1 bug, bare pipes in my AN-90 text split the API_NEEDS row into 11 cells once the pre-commit
  prettier re-aligned the table; G-3 the first focus sat on «İmtina». Fixed `94496ff` (G-3 with a red-then-green test);
  G-2 (integer qepik / milli rounding) and G-4 (shared Button hover) kept with their source reason.
- Round 2 pass; its doc nits fixed in the closeout `5c4a704`, R2-3 (keyboard on a phone) filed as owner Q96, default a.
  Inventory `docs/inventory/materials-tara-type-form.md` (66 complete), 16 tests; push verify 990 tests, e2e 42/42.
- Lesson: never put a bare `|` inside a markdown table cell, even in code; count the cells after the commit.

## [2026-11-12] build | S3 B12a land KPI «Bağ», tenure split, group totals (LND-12, LND-09)
- Built `8cd16e9` (8 tests; 7 seen red first, the failed-read test proven by mutation): KPI «Bağ» and the
  «Mülkiyyət / İcarə» bar from new rollup fields (AN-158), fruit group totals from `GET /v1/parcels/groups` (AN-22,
  list RBAC, Aqronom sees them, owner Q98 open, default a); mock rollup answers the empty orchard f3 (was 404, seed
  S-1). Own live run 1280 / 390, every role (`kpi-geo.mjs`): KPI cards, split card insides and group summary styles
  equal the prototype geometry. e2e 42/42 before round 1.
- Gate round 1 fail: G-1 bug (the empty-orchard card sits above the KPI row in the prototype, P:496 before P:759),
  G-2 risk (Q98 cited as answered), nits G-3 (token name in the inventory), G-4 (hairline #eef2f7, older), q G-5 → owner
  Q99 (default a: keep «ağac»). Fixed `5a488cb` (G-1 with a red-then-green test). The KPI row still sits 18 px higher
  on the empty orchard because the card body is shorter (text, line height, button): audit LND-29, not B12a.
- Lesson: when a slice adds content to a screen that has an empty state, check the order of every block in that empty
  state against the prototype, not only the new block.
- Round 2 pass (nits R2-1 → follow-up F-B12-1, R2-2 stale wording; closeout `5774464`). Pushed with the pre-push
  verify (1013 tests) and e2e 42/42.

## [2026-11-12] build | S3 B12b land «Meyvə · Sort», variety band, per-group paging
- Build `894b5ce`: list items carry live sorts and band runs (AN-41, AN-19, AN-40); the list reads every page and pages
  per fruit group with the prototype budget (10 of 25); opened groups for the session (owner Q100 open, default a);
  ledger columns 1-2 sized to the prototype grid. Seed logins sezon@ / sezonbaxis@. Tests 12 (11 seen red). e2e 42/42
  before round 1.
- Gate round 1 fail: G-1 bug (planting writes did not refresh the list), G-2 bug (phone later fruit heading 20px top),
  risks G-3 (B-24 doc), G-4 (sort order wording → owner Q101, default a), G-5 (view role not reachable → sezonbaxis@),
  nits G-6 / G-7 kept, G-8 English strings. Fixed `5f81d9b` (G-1, G-2, G-5 red then green). Round 2 pass, closeout
  `fbf261c`.
- Lesson: a list that shows data owned by another module (sorts from plantings) needs that module's writes to
  invalidate it; check every write path of the source data, not only the list's own writes.

## [2026-11-12] build | F-B12-1 land empty orchard card body
- Build `1a50e8d`: prototype description and «İlk kvartalı yarat» (static under every term, P:8833-8836 runs `tt()` on
  data only), line height 1.55 in the shared EmptyState, button size on the land card; desktop ledger header row under
  the KPI row on an empty orchard. Owner Q102 filed (prototype shows the button to a view role; default a hides it,
  maps onto OQ-25). Tests 5 (seen red). e2e 42/42 before round 1.
- Gate round 1 pass: q G-1 (Q102 → OQ-25 mapping, done), nits G-2 (en «quarter»), G-3 (P:777 cite) fixed, G-4 kept
  (tenant term in nominative places, app rule). Closeout `7737cb7`; pushed with verify 1032/1032 and e2e 42/42.
- Gate note for F-B12-2: the empty ledger columns are further off than the filled ones (widths from the header text
  alone); measure both.

## [2026-11-12] build | F-B12-2 land ledger and phone card geometry
- Build `7eaa848`: ledger as the prototype CSS grid (P:10865) with ARIA table roles; a `<table>` cannot hold the fr
  tracks (Chromium: `calc(% - px)` table cell width = auto) and `border-collapse` split the 1px / 9px lines. Rows 36 /
  42 / 33 / 41 / 53 / 61 equal to the prototype, tracks equal at 1024 / 1280 / 1440. Tenure badge ledger size, `fill`
  on desktop (104 × 18); phone chips row 18, card 107. Raw area `areaHaRaw` (dot) in rows and cards. Tests 5 (seen red).
  e2e 42/42 before round 1.
- Gate round 1 fail: G-1 bug (sr-only «Aç» without a positioned ancestor widened the page at 820-1127 px), G-2 risk
  (panel scrolled the grid, the prototype clips it), nits G-3 .. G-7; fixed `d64c646` (3 tests seen red). Round 2 pass
  (G-5 cites fixed in the closeout `2355ec8`, G-7 kept, G-8 → F-B12-5). Pushed with verify 1040/1040 and e2e 42/42.
- Lesson: an `sr-only` (absolute) label needs a positioned ancestor inside the clipping box, or it widens the page.

## [2026-11-12] build | F-B12-3 parcel detail URL and an orchard switch
- Build `4bf6ba1`: a detail URL the active orchard does not hold (404) shows that orchard's list with the URL kept, a
  switch back reopens the detail (P:10599-10600); archived parcel URL → /orchards (P:10600, P:13244), the iteration-1
  archived detail badge removed; other errors keep the ErrorState. Live 1280 / 390: the list after the switch has 0
  element differences against /orchards (430 / 388). Tests 6 (4 seen red). e2e 42/42 before round 1.
- Gate round 1 fail: G-1 bug (archive toast and navigation skipped: the refetched ARCHIVED parcel unmounted the dialog
  before success; TanStack drops per-call callbacks of an unmounted observer; the jsdom test was green in another
  order), nits G-2 (`selRowL` row, AN-19), G-3 (B-7 wording), G-4 (AN-22 text); fixed `952e80e`. Round 2: G-5 risk
  (the promise navigated after a Back, replacing that page) fixed in the closeout `794f0c0` (no navigation in the
  dialog; the loader redirects). Pushed with verify 1048/1048 and e2e 42/42.
- F-B12-4 drafted: the KPI row differs only at 970-1020 px, cause the Q13 label; owner Q105 filed (default a, no code).
  F-B12-5 drafted: G-8 was a parity helper artifact (`protoNav` clicks the desktop sidebar toggle below 960, the
  prototype is a phone only below 820, P:8519); the real shell at 820-959 equals the app.
- Lessons: a mutation whose own refetch unmounts its caller needs the promise, not per-call callbacks, and must not
  navigate after the answer; test that order by holding the request and unmounting explicitly. Parity helpers that
  branch on width must use the prototype's own breakpoint (820, not 960).

## [2026-11-13] build | F-B12-4 KPI row and F-B12-5 shell at narrow desktop widths
- Helper fix: `protoNav` opens the phone menu only below 820 (P:8519); the same click in 47 lines of other saved
  scripts moved from 960 to 820. Re-measured 820-959: land-ledger-geo G-8 withdrawn (panel 524 × 1789 on both at 820),
  G-2 prototype client 522 / 602; corrections appended to gates land-ledger-geo and land-empty-card (owner Q108 on
  that practice, default a).
- Build `0a69932`: top bar avatar group `ps-1.5` (P:230), phone logo mark 30px + `ms-1` (P:171, P:8538); language,
  bell and farm button x equal at 1280, 1024, 959 and 390. Shell at 820-959 equal, toggle included. e2e 42/42 before
  round 1 (a first run gave 30/42 because doc files were edited while it ran).
- Gate round 1 fail on both inventories: land-kpi-narrow G-1 (bands compared two data sets), G-2 (tree value with a
  no-break space ran out of a narrow card); shell-narrow G-1 (the 960 click in other scripts), nits G-2 .. G-8. Fixed
  `c1688b1`: `treesBreakable`, collapsed rail row padding, sidebar width transition .18s, Q105 restated on equal
  texts (about 820-855 4 px, 961-1027 8 px), Q107 (collapsed state remembered) filed.
- Round 2: land-kpi-narrow pass. shell-narrow fail: G-9 bug (labels wrapped while the new transition ran), G-10, G-11
  («Çıxış» padding and hover), G-1 (three more scripts), G-12 (top bar does not fit at 820-887, Q106 restated). Closed
  in `docs/inventory/gates/shell-narrow.closeout.md`, commit `5a45013`. Pushed with verify 1055/1055 and e2e 42/42.
- Lessons: compare heights only on equal texts (swap one side's texts into the other before naming a band); an added
  width transition needs nowrap + overflow hidden on what sits inside; do not edit repo files while e2e or a gate
  agent measures (the dev server reloads the page).

## [2026-11-13] build | S3 B13a land list under «Bütün bağlar» (LND-07)
- Inventory first (`docs/inventory/land-all-orchards.md`, I-1 .. I-26, B-1 .. B-27) from the map [[Land Orchards Logic]]
  and a live prototype run (`scripts/parity/s3-b13/all-page.mjs`); 14 tests seen red, then build `cfbcbd0`: per-orchard
  reads with `useQueries`, organisation rollup AN-177, `OrchardSection` in the ledger and the phone cards, one paging
  budget over orchards, archive and lakes of every orchard, logins `teskilat@` and `bos@`.
- Own live run: every ledger row equal in height and borders at 1280 (36 / 42 / 49 with the 7px line / 33 / 41 with
  the 9px line / 53), phone headers 2 / 22 px; the page sits 55 px lower by the view-only note (Q109). e2e 42/42
  before round 1.
- Gate round 1 fail: G-1 bug (the kvartal URL note said the list needs one orchard), G-2 risk (B13b not in the plan),
  G-3 risk (a failed orchard rollup or fruit-name read was silent), nits G-4 .. G-7. Fixed `7f4121b`.
- Round 2 pass; nits G-8 (the note for any id, goes with B13b), G-9 («— bağı» while a failing read is retried; fixed
  in the closeout `a6a451f`: the ledger waits for those reads), G-10 (this wiki's Callout page named the removed key).
- Pushed: verify 1076/1076 and e2e 42/42 in the pre-push hook (third run; two runs before it lost 10 and 7 unrelated tests to 15 s timeouts while four headless browsers of the gate scripts were still open).
- Owner questions Q109 (view-only note), Q110 (words per orchard) open with default a. Next: B13b.
- Lessons: a block that moves between render branches remounts (keep `kpis` at the same child index); a read that
  starts only when a child mounts flashes its fallback (start it next to the list read); the pre-commit lint also
  checks test files (an optional chain on `textContent`).

## [2026-11-13] build | S3 B13b the kvartal detail under «Bütün bağlar»
- View only (owner OQ-2 c). Prototype live at 1280 / 390 (`scripts/parity/s3-b13/all-detail.mjs`): the same detail
  as with one orchard, only the lakes card covers the whole scope. Inventory `docs/inventory/land-all-detail.md`
  (26 elements, 21 behaviour rows; 76 complete inventories), tests
  `src/test/landAllDetail.test.tsx` (19, each fix case seen red). Build `31df365`: the parcel is read without its
  orchard (AN-22, mocked), every word and sub-read from the parcel's orchard, no write button, the list's note for a
  writer (Q109), unknown id → the list with the URL kept, archived id → `/orchards` (gate land-all-orchards G-8
  closed); the read-only banner of a view role now also on the detail (P:285-287). e2e 42/42 before round 1.
- Gate round 1 fail: G-1 bug (a failing words read left the detail a skeleton for ever, read in a loop; the
  one-orchard detail too), G-2 risk (the cached «Bütün bağlar» parcel was drawn stale while it refreshed), nits
  G-3 .. G-7. Fixed `a89777d`.
- Round 2 fail: G-8 risk, caused by the G-1 fix (the wait hung on the cache's error counter, so one old failure
  switched it off for the session). Closed in the closeout `79033ea` (`isFetchedAfterMount`, test red first, the
  whole table of the control re-run live in both scopes). Nits G-3, G-6, G-7, G-9 kept.
- Pushed: verify 1094/1094 and e2e 42/42 in the pre-push hook (third run: the first lost 5 e2e tests and the second 13 unit tests to timeouts while another project rendered video on the machine, CPU 73-76%; the same commit passed with the machine idle).
- Owner questions: Q109 extended to the detail (default a). B14 draft `docs/inventory/drafts/land-sort-finder.md`
  written by a parallel agent while the gate ran (22 elements, 29 behaviour rows; split B14a / B14b / B14c; Q111-Q113
  open with defaults).
- Lessons: a skeleton that waits on `isPending` must not unmount the observers that retry the read, and a wait
  condition must be per visit, not per cache entry; after fixing a gate finding re-run the second-visit and the
  failed-then-recovered cases of the same control; invalidated data is still drawn while it refreshes, remove the
  cache entry when the old answer must never show; `taskkill /IM chrome-headless-shell.exe` also hits other
  projects' browsers: close own browsers in the scripts instead.

## [2026-11-13] build | S3 B14a the sort finder on the land list of one orchard
- LND-13 finder part, AN-19. Inventory `docs/inventory/land-sort-finder.md` (25 elements, 29 behaviour rows, 19 of
  them in B14a; 77 complete inventories), tests `src/test/landSortFinder.test.tsx` (22). Build `fb13628`: header
  button, panel, chips, hits, no-hit text, empty orchard, loading and failed reads; the finder read
  `GET /v1/parcels/variety-finder` mocked (Q112 default a). Own live run at 1280 / 390 equal to the prototype
  (`scripts/parity/s3-b14/finder-app-a.mjs`, `finder-app-fail.mjs`, `finder-proto-wrap.mjs`); found and fixed before
  the gate: the head icon and «Təmizlə ×» must shrink at 390 (12×15, 45×28), the panel remounted when the list
  arrived (keyed slot).
- e2e before round 1: first run 38/42 (four fieldWork specs; the spec alone 12/12; cause not verified), second run
  42/42.
- Gate round 1 pass (`docs/inventory/gates/land-sort-finder.md`), nits G-1 (orchard with only archived kvartals out
  of the scope), G-2 (seed S-3 dropped), G-3 (hover named) closed `b2ab628`. No round 2. Pushed: verify 1116/1116 and e2e 42/42 in the pre-push hook (first run, machine idle).
- Lessons: key a slot that changes its place between render branches; seed values worked out by hand in a draft
  are guesses until the mock answers; a non-retried failure in a test uses the `UNKNOWN` code.

## [2026-11-13] build | S3 B14b sort finder hit links, detail panel, «Bütün bağlar»

- Inventory `docs/inventory/land-sort-finder-links.md` (22 elements, 27 behaviour rows; from the B14b rows of
  `land-sort-finder.md`, whose I-11, I-12, I-14, I-23 now point at it; 78 complete inventories), prototype runs
  `scripts/parity/s3-b14/finder-proto-b.mjs` at 1280 / 390 (the panel is the first block of the detail above the
  breadcrumb; an archived hit clicked on a detail shows the list; hits are not reachable by Tab; a detail stays open
  across modules). Tests `src/test/landSortFinderLinks.test.tsx` (26; 18 of the build seen red before the code, three
  pins of state B14a already held, the planting-write test red with its line taken out, the G-4 and G-7 tests red
  before their fixes). Build `3eb7136`: hit link, the panel on the detail, «Filtr» live on every land page, the finder
  read without `farmId` (AN-22, mocked), orchard name on a «Bütün bağlar» hit (Q111 default a), a planting write
  refreshes `landKeys.org()`.
- Own live run at 1280 / 390 equal to the prototype (`finder-app-b.mjs`); e2e before round 1: 42/42 (first run).
- Gate round 1 fail (`docs/inventory/gates/land-sort-finder-links.md`): no app bug; G-1 risk: the Aqronom row cited
  the open Q98, while the owner answer LND-27 (`docs/OWNER_QUESTIONS_2026-11-03.md:438`) gives Aqronom the whole land
  module to read. LND-27 was in no plan file; it is now slice B14d in `task_plan.md` with AN-178, and Q98 carries a
  note that LND-27 answers it. G-4: focus fell to the body after Enter on a hit, fixed `abfb11c`; G-3, G-5, G-6
  document fixes; G-2 (scroll place on a first open) listed. Round 2 pass; its nits G-7 (the focus fix fired again
  when the hit was drawn anew with the focus on the body: now once per navigation, never on POP) and G-8 (leftover
  Q98 citations) closed `9af8c94`, with the builder's rerun of the gate focus script at 1280 / 390.
- Pushed: verify 1142/1142 and e2e 42/42 in the pre-push hook (first run, machine idle, CPU 9%).
- Parallel to the gate: the B15 inventory draft `docs/inventory/drafts/land-detail-cells.md` (39 elements, 55
  behaviour rows; slices B15a field cells and lease basis, B15b field materials, B15c «Yararsız», B15d timeline;
  Q115, Q116 filed with defaults; AN-179 .. AN-183 drafted; scripts `scripts/parity/s3-b15/`).
- Owner questions: Q111 default a applied; Q114 new (the menu link opens the land list, the prototype reopens the
  last open detail; default a).
- Lessons: open the owner question and the audit answer table before citing a question for a cut (a copied Q98
  citation carried a wrong claim through three slices); a focus fix guarded only by «the focus is on the body» is not
  a one-shot, bind it to the navigation; a typed backslash-n in a generated script line lands as a real line break.

## [2026-11-14] decision | Group run order (trial) and the 50 % context rule

- Owner 2026-11-14: questions of a slice group in one file answered once, the slices built without stops, one parity
  gate per group at the end; each slice keeps its red-first tests and own live run (the owner's first idea, every
  test at the end, was rejected on the measured times and the audit history). Trial group: B14d + B15a .. B15d.
  At about 50 % context the builder reaches a clean point, syncs and hands over the next prompt.
  [[Working Rules]] 6b; repo `CLAUDE.md`, `docs/process/PARITY_GATE.md` point 8.

## [2026-11-14] build | S3 group B14d + B15a .. B15d (first group gate)

- Session 21: B15d built `6fce7c0` (merged «Tarixçə», AN-183 mocked, 20 tests red first; own live run 1280 / 390 found
  the rows 1px short: the prototype's `margin-top:1px` on the sub and who lines, fixed). Five inventories moved to
  `docs/inventory/`; e2e by hand 42/42.
- One group gate `docs/inventory/gates/land-b14d-b15.md`: round 1 fail (11 min 28 s): G-1 bug paging kept after a chip
  or a new visit, G-2 bug the completed line's fact text (harvest split, note, «materialsız», P:15232-15238), G-3 risk
  «Bu sezon su» not refreshed after a field-work write, G-4 .. G-8 doc nits (Q118 filed for the toast). Fixed `a263d64`.
  Round 2 fail (19 min 8 s): G-1 .. G-6 fixed; G-9 bug caused by the G-1 fix (a `setQueriesData` write marked the data
  fresh and dropped the pending refresh), G-10 bug the water-fact write path, G-11, G-12 doc nits. Closed in the
  closeout `26ee40a` (red-first tests, the gate's round 2 scripts re-run on the app).
- Trial measure («Group run order»): one gate of two rounds (30 min 36 s) for five slices, against about 20 min per
  round per slice before; two rounds were enough, so the group gate may stay.
- Lessons: a cache trim with `setQueryData` clears an invalidation (reset instead); an inventory written before the
  build keeps pre-build references until the builder rewrites them (B14d had eight stale rows); test helpers that
  strip NBSP need real ` ` escapes (the Write tool turned them into plain spaces).

## [2026-11-14] build | S3 group FW-19 + owner answers complete

- Slices (session 22): FW-19a `b3c950e` Aqronom reads «Sahə işləri» (AN-184), FW-19b `66804cd` Operator cancels
  (AN-185), FW-19c `efeeeb4` attendance tab for Baxış / Aqronom (AN-186), FW-19d `92c515f` Operator month sheet, ₼
  masked (AN-187), Q104 b `0ace1f6` ledger scroll, Q119 a `58ecd13` KPI label «Ağac (tutum)», Q96 b `dbbc1f6` tara
  focus on a fine pointer only. Pages: [[Field Work]], [[Orchards and Land]], [[Materials and Stock]], [[Module
  Status]], [[API Needs]].
- Session 23: inventory references re-read against the built code (aqronom-view I-3 / I-4 shifted by FW-19d,
  attendance-viewers I-10, KPI I-4); e2e by hand 42/42. Group gate `docs/inventory/gates/fw19-owner-answers.md`: round 1
  fail (19 min 8 s): G-1 bug the tara form focused «Ad» on touch at a second open (cached checks, Radix first
  tabbable), G-2 risk missing deferred rows for Escape / outside click on the detail and the staff month modal (OQ-24 /
  OQ-18), G-3 risk «Bütün bağlar» for a view role (no app bug: aqronom@ / baxis@ have an empty farm scope; the gate
  had tried only sezonbaxis@), 7 nits. Fix `2b192ee` (`Modal` `focusField`, red-first test «Q96 b B-5»). Round 2 pass
  (5 min 23 s); inventories complete `2b5ec7e`. Nits G-5, G-6, G-8, G-9, G-10 listed (pre-existing or outside the
  group).
- Trial measure («Group run order», second group): two rounds, 24 min 31 s for seven slices; the group gate stays.
- Lessons: a fix that changes what renders on a cached second open needs its own test (the first open hid the bug);
  a gate claim about a role should be checked against the user fixtures before acting on it.

## [2026-11-15] build | group B16 + B14c + B17 complete (kvartal rows, row card, ring, delete / archive)

- Built: B16a rows list `cc65b27`, B16b row card `c1bf0a0`, B16c loss lines + row material share `8d0908e`, B14c finder
  ring `81b3799`, B17 «Sil» delete or archive + archive section `104b948` ([[Orchards and Land]]). New API needs AN-188,
  AN-189; AN-17, AN-19 extended ([[API Needs]]). Owner questions Q127 (decimal comma), Q128 (literal «kvartal»), both
  default a, in repo `MORNING_QUESTIONS.md`.
- Verify: unit 1342/1342, e2e by hand 42/42. Group gate `docs/inventory/gates/land-b16-b17.md`: round 1 fail 24 min
  36 s (G-1 bug rows card height, G-2 risk seed states, nits), fix `2d5d964`, round 2 pass 17 min 38 s; nits G-4,
  G-5, G-10, G-11 listed. Gate pass commit `f6119f8`.
- Trial measure («Group run order», third group): two rounds, 42 min 14 s for five slices; the group gate stays.
- Lessons: a state the gate must see live goes into the seed (DoD 5), not only into unit-test `db` edits; Playwright
  will not click an `aria-disabled` button (live scripts use `force`); read a button colour after its transition.

## [2026-11-15] decision | Owner answers group B19 + B20

Q131 b (exports only for roles that read the module), Q132 b (orchard own term in the kvartal export), Q128 new: texts with a term phrased with no case ending, with the orchard term (rework B17 texts as slice B17r); Q127, Q129, Q130, Q133 default a. Source: repo `docs/questions/fieldwork-b19-b20.md`. No code changed.

## [2026-11-15] build | group B19 + B20 + B17r complete (authors, norm / dose, exports, term texts)

- Built: prep `299acd4` (B17r draft, Q134 / Q135), `adc3ebd` (export readers by module reads, Q131 b), `6651192`
  (seed: authors, finance links, norm, dose); B19a detail «KİM» authors + linked finance records `40f9a22`, B19b
  below-norm / dose figures `642185f`, B20a journal `fw` CSV `f56515d`, B20b attendance `tabel` CSV `f897dce`
  ([[Field Work]]); B20c kvartal list CSV with the orchard term `53bf673`, export scope `279ecc1` (every file reads the
  user's orchards), B17r delete / archive texts with the term `26753d3` ([[Orchards and Land]]); shared drawer notes in
  [[Finance]]. API needs AN-144, AN-156, AN-162, AN-163, AN-164 mocked ([[API Needs]]). Owner questions Q134 (widened
  by G-11), Q137 (new, G-17), both default a; Q135 b, Q136 a applied.
- Verify: e2e by hand 42/42 before round 1. Group gate `docs/inventory/gates/fieldwork-b19-b20.md`: round 1 fail
  14:55:02-15:17:00 (22 min; G-1, G-7, G-8, G-12, G-14, G-18 inventory refs, G-9 screen filters sent with every type,
  G-10 two crew texts), fixes `a8dbe87` G-9, `fb48d5c` G-10, `02a075d` docs; round 2 fail 15:36:11-15:51:32 (15 min) on
  G-19 only (doc refs pointing at moved lines); closeout `50b148f` (`.closeout.md`, Result: closed, six inventories
  complete). Push 16:00-16:08 with the pre-push hook: verify (unit 1420/1420) + e2e 42/42. Bundle entry 225.2 / 230 KB.
- Trial measure («Group run order», fourth group): two rounds, about 37 min for six slices; the group gate stays.
- Open follow-ups: Ziyan / stock screen mock scope (`farmsOf`), journal BRİQADA column text, Q134 sweep (literal
  «kvartal» / «seksiya» texts incl. field work), Q137; nits G-4, G-5, G-6, G-13, G-16; a double preview request on
  drawer open (not investigated).
- Lessons: inventory refs must be re-read over the whole file after any later commit moves lines (G-19); a screen
  filter belongs to its own export type only (G-9); one text helper for one stored value (G-10).

## [2026-11-15] build | Group F1 follow-ups complete (term sweep, crew text, Ziyan / stock scope)
- Slices: F1a1 `fcb408b`, F1a2 `7e5082f` (+ `f365e02`), F1a3 `b55c6e0`, F1b `8fe2390` (AN-190), F1c `ef17b3a`; gate
  fixes `5392ee2` (G-7 blank term, G-9) and `6f56b89` (G-1 .. G-6 docs, AN-191), closing `d0eea66`.
- Gate `docs/inventory/gates/followups-f1.md`: round 1 fail 18:39:45-18:58:17 (about 19 min; nearly all documentation:
  inventories not in the guard row format, stale refs, missing rows), round 2 pass 19:20-19:32 (about 12 min). Five
  inventories complete. Push with the pre-push hook: verify (unit 1460/1460) + e2e 42/42.
- Trial measure («Group run order», fifth group): two rounds, about 31 min for five slices.
- Lessons: write inventories in the guard row format from the start and run `node scripts/check-inventory.mjs` on the
  draft before the gate (G-1); fixed waits in live scripts give empty dumps under load: wait for `networkidle`.

## [2026-11-15] build | Group RP registry parties complete (AR-09, AR-10, AR-03)
- Owner answers Q141 b, Q142 a, Q143 a, Q144 a (`docs/questions/registry-parties.md`, all defaults).
- Slices: RP1 `cefe4fa` (detail «Mənbə», «Əlaqəli qeydlər — canlı», AN-3), RP2 `eaf1266` (delete blocked / warn / free,
  AN-4; mock balance from the ledger, AN-2), RP3 `39b6091` («Bütün bağlar» merged read-only lists, AN-5); gate fixes
  `43fcc29`, closing `94fe82b`. See [[Registry]], [[API Needs]].
- Gate `docs/inventory/gates/registry-parties-rp.md`: round 1 fail 21:04-21:24 (about 20 min; bugs: delete dialog
  closed on Escape, merged list stale after a write, inactive card dimmed, banner frame), round 2 pass 21:32-21:43 (about
  11 min); round 2 question G-20 closed by owner Q17 a (closeout). Open: Q145 (default a), nits G-5, G-6, G-9.
- Trial measure («Group run order», sixth group): two rounds, about 31 min for three slices.
- Lessons: re-read inventory refs after prettier reflows a file; a list under a new query key (`all`) needs its own
  invalidation in every mutation; check a claim like «Escape keeps it open» in the app before writing it.

## [2026-11-16] build | Group F2 term texts complete (Q138 a)
- Owner answers `docs/questions/term-f2.md`: Q147 b (`farmId` on Ziyan / Maya lines, AN-192), Q152 b, rest default.
- Slices: F2a `4f1c036`, F2b `e75e595`, F2c `1b86a3b`, F2d `8cfecbc`, F2e `6a270c2` (AN-192, AN-193), F2f `5408d18`,
  F2g1 `d38a81c`, F2g2 `5d44db0`; gate fixes `e066c18`, closing `bfe906a`. See [[Plantings and Seasons]],
  [[Field Work]], [[Materials and Stock]], [[Finance]], [[API Needs]].
- Gate `docs/inventory/gates/term-f2.md` (8 inventories): round 1 fail 17:01:57-17:34:57 (33 min; bugs G-1 Sezonlar
  rows in the selected orchard's term, G-4 full-size button past the dialog at 390, G-5 phone back button squeezing the
  title, risk G-7 «Bütün bağlar» orphan tip, older G-3 same-key groups while names load), round 2 pass
  17:48:20-18:01:31 (13 min). Round 2 nits G-12 .. G-14 fixed in the closing commit. Open nits G-2, G-6, G-10, G-11.
- Push `bfe906a`: verify 1584/1584, e2e 42/42.
- Trial measure («Group run order», seventh group): two rounds, about 46 min for eight slices.
- Lessons: a free-text term (Q132 b) needs a long-term live run at 390 for every button / label holding it, not only
  «Kvartal» / «Parsel»; any per-record label (`useParcelLabel`) needs the record's orchard, check every call site.

## [2026-11-17] audit | Security audit (security-audit skill), fixes
- Run-1 quick (source only), then a Docker sandbox build (`~/security-audit-skill/sandbox/`), then run-2 deep: 26/30
  agents, about 4.1M tokens, about 50 min.
- Confirmed (low) and fixed in `f0ab6b0`, tests `src/test/securityAudit.test.tsx`:
  - signed-out marker checked on every refresh, plus cross-tab sign-out;
  - 401 retry bound to `sessionId`;
  - `<Trans>` escapes values.
- needs_validation, filed as AN-194 (login CSRF) and AN-195 (CSV formulas on every export) in `c3c4203`.
- 5 rejected as mock-only gaps that the backend specification already covers.
- Flaky date-bound field-work journal test fixed in `71fef73`.
- Lessons:
  - Check a mock-only gap against the `sources/` specification before calling it a finding.
  - A deep second pass overturned a quick-run conclusion (Trans attributes).
  - A test that counts dates back from today breaks once seed dates fall out of the window.

## [2026-11-17] build | Group IM step 1-3 start (session 36)
Import trio AR-16 / M-04 / FW-14: five draft inventories + prototype live runs, owner answers Q160 .. Q179
(`docs/questions/import-im.md`), IM1a shared import modal `eab6511` (slice tests 34/34). Not pushed until the group ends.

## [2026-11-17] build | Group IM import trio complete (AR-16, M-04, FW-14)
- Sessions 36-37. Owner answers `docs/questions/import-im.md` Q160 .. Q179 (`32ce0e6`): Q160 b (backend rule, all or
  nothing), Q161 b / Q162 a (no «İmport» without write and in «Bütün bağlar»), Q163 b (strict number cells), Q165 b (a
  real landowner import / export), Q166 b (`.xlsx` via lazy `read-excel-file` 9.3.14), Q170 b («Mənbə» «import ·
  {bağ}»), the rest a. `MORNING_QUESTIONS.md` Q182 .. Q195 a, Q196 b widened (the word in the kvartal cell's term
  position is not checked); open Q180, Q181 (default a = as built).
- Slices: IM1a `eab6511` (shared `src/shared/ui/ImportModal.tsx` + `src/shared/lib/importTable.ts`), IM1b `5f3d1ae`
  (registry dry run + save, `PartyImportDialog.tsx`, mock `POST /v1/imports/parties`, AN-197, AN-198), IM2 `eba7bb0`
  (registry «İxrac», mock `GET /v1/parties/export`, AN-199, AN-196 landowner, AN-195 `formulaSafe` for the party file),
  IM3 `b952a92` (opening stock `anb`, `StockImportDialog.tsx`, `POST /v1/imports/stock`, AN-200; batch `receivedOn`
  nullable, `source` IMPORT, first in FIFO), IM4 `9636eed` (bundle total 820 → 826 KB) + `fd7eb29` (journal `fwj`,
  `JournalImportDialog.tsx`, `POST /v1/imports/work-entries`, AN-201; `parcelId` nullable, `imported`). See
  [[Registry]], [[Materials and Stock]], [[Field Work]], [[ImportModal]], [[API Needs]].
- Gate `docs/inventory/gates/registry-import-im.md` (5 inventories): round 1 fail 21:13:36-22:02:44 (49 min; bugs G-1
  `fw` export kvartal of an imported line, G-3 detail crew of an imported line; risks G-4 lock open-items count, G-5
  inventory format; nits G-2, G-6 .. G-9); fixes `a0652e8` + rows `2a3dc98` (with Q196 b); round 2 pass
  22:45:01-23:03:46 (19 min, no new finding). Closing `100e92b` (five inventories in `docs/inventory/`, complete),
  gate scripts `58aedf6`, `c7deb2f`.
- Push `c7deb2f`: pre-push verify 1669/1669, e2e 42/42.
- Security note: imported free text reaches the `fw` export; AN-195 applies (AN-201 note); the mock `fw` file still
  only quotes.
- Pre-existing, found by round 2, not new: the term is lower-cased inside place names (`parcelLabelOf`), as the
  prototype `_w2l` P:8829-8832.
- Trial measure («Group run order», eighth group): two rounds, 49 + 19 = 68 min for five inventories.
- Lessons:
  - Both round 1 bugs came from IM3 / IM4 widening shared types (nullable `receivedOn`, `parcelId`). A slice that widens
    a shared type must live-check the other screens that read it.
  - Gate scripts run one at a time: writing files into the repo reloads the dev server and resets the MSW data; no
    `page.goto` mid-run (in-app navigation only); failures injected through `lib.mjs` `mswUse`.

## [2026-11-19] analysis | Real backend w9 compared, owner answers
- Zami backend `w9` read-only comparison: `docs/backend/w9/` (213 conflicts; re-checked against owner sections 48 .. 52, which replaced the prototype-canon rule).
- Backend vault re-copied into `sources/uploads/agri/`; owner answers `docs/questions/backend-w9.md`; open questions merged into `docs/questions/OPEN-2026-11-19.md` (95).
- Next: `task_plan.md` Group BW.

## [2026-11-19] build | Group BW: BW0 backend requests, BW1 catalogue names Z-18

- BW0 `0dafe8d`: `docs/backend/w9/BACKEND_REQUESTS.md`, 72 requests (BR-01 .. BR-72) for the backend developer
  (Q443 a), each with the owner decision and source; BR-35 / BR-36 (parcel / planting delete cascade) are priority.
- BW1 `06ec792`: mock unique key = backend `catalogue_name_key` (case + i/I/ı only, `src/mocks/names.ts`); every
  catalogue list answers `?similarTo=` (vault `3.10-registry.md:95`); the nine registry forms show the amber «Oxşar ad
  var: «X». Eyni şeydirsə, mövcudu istifadə edin.» note under the name (`useSimilarNames`, `SimilarNameNote`), the save
  stays on. Orchard and user names keep the old fold. A clashing quick finance category refetches before it picks
  (D-5). Picker quick add stays on the prototype fold: Q462 (MORNING_QUESTIONS). Live `scripts/parity/s3-bw/out/bw1-app.txt`:
  18 / 18 notes at 1280 / 390 (gap 6 px, left edge = input), capitals give no note. Tests: registry + import +
  finance 65 files 991 / 991; full unit run by the test agent before the D-5 fix 2280 + 1. No gate, not pushed yet.
- BW2 reader map (input for the next slice): `docs/inventory/drafts/bw2-readers.md`.

## [2026-11-19] build | BW2a field-work names on the record
- `ed82fe4` feat(field-work): owner Q450 a, BR-22, AN-280. Work lines carry `taskUnit` and `names` (crew categories,
  monthly staff), attendance days and the monthly sheet carry `names`; the mock stores them at write time (R-25). The
  three field-work catalogue reads drop `includeDeleted`; lookups read the record first, then the live list.
- Tests `fieldWorkNamesBw2a` 5 (seen red); suites field work + attendance + registry 898 / 898, finance + materials
  618 / 618. Inventory `docs/inventory/drafts/bw2-names.md`. Live run pending (with BW2b). No gate.

## [2026-11-19] build | BW2b plantings + land names on the record, BW3 .. BW5 drafts
- `60bc400` feat(plantings): owner Q450 a, BR-22, AN-280 widened. Kvartal and season records carry `productName`, the
  planting `varietyName`, work-line `names` also cover `varietyIds` and the harvest split. `useProductName` and
  `usePlantingsByParcel.varietyName` read the stored name first (pickers stay on the live list); `/v1/products` and
  `/v1/varieties` drop `includeDeleted`; mock `listed()` answers 422 to it. Registry D-2 .. D-4, RS1a S-22, RS2a and RC3
  R-5 assert the record name.
- Tests `plantingsLandNamesBw2b` 14 (12 seen red); full unit run 159 files 2373 / 2373. Live run
  `scripts/parity/s3-bw/bw2-app.mjs` (BW2a + BW2b readers, 1280 / 390, deleted product and sort): names shown, no
  overflow. Bundle 893.4 / 894 KB gzip. New owner question Q463 (rename: old records keep the old name, built a,
  recommended b). No gate.
- Drafts for the next slices: `docs/inventory/drafts/bw3-tara.md` (T-1 .. T-25), `bw4-manager-defaults.md`
  (M-1 .. M-20; found `TermToggle.tsx:59` reads land permissions for a settings write), `bw5-subicare.md` (S-1 .. S-18);
  their questions Q464 .. Q472 in `MORNING_QUESTIONS.md` with defaults.

## [2026-11-19] build | BW3a tara expense removed, BW5 Subicarə, drafts BW6 / BW7
- `9dee912` feat(finance): owner Q453 b. No automatic «Qablaşdırma» expense from the sale tara block or the satış tara
  receipt; orphaned code removed; texts per Q464 a / Q466 a; AN-281 (tara in maya, not mocked). Tests
  `financeTaraBw3a` 14 (10 seen red), finance + materials 655 / 655; live `scripts/parity/s3-bw/bw3a-app.mjs` 1280 / 390
  (tara block equal to the prototype at 1280; the 390 gap of 34 px predates BW3a).
- `23e173c` feat(land): owner Z-21.1 a, «Subicarə» offered again. Tests `landSubicareBw5` 10 (6 seen red), land 443 / 443;
  live `bw5-app.mjs`: tenure select equal to the prototype at both widths.
- Drafts `docs/inventory/drafts/bw6-password-set.md` (P-1 .. P-24), `bw7-all-farms-finance.md` (W-1 .. W-26, A-1 ..
  A-23); questions Q473 .. Q479. No gate.

## [2026-11-19] build | BW4 Manager defaults, BW7 Maliyyə view only under «Bütün bağlar»
- `e750c82` feat(registry): owner Q340 b / W8-26. Settings write = Sahib only (`canWriteSettings`), salary and pay day =
  Sahib and Mühasib (`canWriteSalary`); `TermToggle` read the land permission for a settings write (bug, fixed); the
  Manager's staff form shows salary / pay day disabled with a hint (Q469 a), back-dated day refusals under the field
  (Q470 a, AN-282); settings read-only text for every reader (Q468 a). Tests `registryManagerBw4` 20 (10 seen red),
  registry + land 1077 green; live `bw4-app.mjs` 1280 / 390.
- `fd2fde3` feat(finance): owner OQ-2 c. `useFinancePermissions()` turns every Maliyyə write off under «Bütün bağlar»;
  notice `finance.allFarmsNotice` for writers (Q478 a, same box as land / materials); lock dialog read only there
  (Q479 a); the drawers' all-farms branches removed. Tests `financeAllFarmsBw7` 29 (23 seen red), finance + materials
  661 green; live `bw7-app.mjs`: zero write controls on 8 tabs for `teskilat@` / `bos@`. New Q480 (notice for the
  Manager too, built a). No gate.

## [2026-11-20] build | BW8a contract layer, BW6 password page, BW3b tara deposit
- `3e94e4f` test: two date-bound tests failed alone after midnight (BW5 S-8 UTC day, field work G-1 fixed date equal to
  the default range start); fixed in the tests, push green (2447 unit, 42 e2e).
- `5128780`, `5b15433` BW8a (owner Q441 a, Q442 b, Q446 a; ADR 0003): openapi-typescript 7.13.0 types from the vendored
  `api/openapi.json`; `contract.ts` helpers; error codes BAD_REQUEST / INTERNAL, `ApiError.field` reads `details[]`;
  mock guard (undeclared query / body key, missing required key, limit over max -> 422) + drift ratchet (254 entries);
  `farmScopeQuery` sends `farmId=all`. Tests `apiContractBw8a` 25 (14 red first); live `bw8a-app.mjs`: 0 4xx.
- `42ccc37` BW6 `/parol-teyin-et` (Q457 a; Q473 .. Q477 a): backend facts re-read (200 `{passwordSet}`, 401 one text,
  422 `details.requirements[]`). Tests `authSetPasswordBw6` 27 (26 red first); live `bw6-app.mjs` 1280 / 390.
- `9786da9`, `1fe106c` BW3b tara deposit to the kassa (Q460 a, Q467 defaults; the backend has no deposit, BR-50).
  Tests `materialsTaraDepositBw3b` 11 (11 red first); live `bw3b-app.mjs` (kassa +20 / -10 ₼, R-01 refusal).
- Bundle total limit 894 -> 902 -> 904 KB (mock contract data; BW3b), each in its own commit. No gate (group BW).

## [2026-11-20] build | BW8b1 catalogue layer + units on the contract, AU-fix
- `0de218e` bundle 905, `ddc1fa5` [[Registry]] catalogues: `clientUuid` per form, `farmId` on PATCH / DELETE, every page
  read, system label map (`systemLabels.ts`, owner Q449); units are organisation-wide as the backend. Drift 76 -> 65 + 2
  pending (Q494 a, Q496 b). Tests `registryCatalogBW8b1` 19 (18 red first), full 2529.
- `90d8c16`, `0fb7f57` AU-fix after the AU pre-gate reader run (`docs/inventory/drafts/au-pregate-readers.md`): a
  deactivated party's name shows «‹X› söndürülüb — Reyestrdə aktiv edin» (Q505 a, AN-278 `existing.active`); inline quick
  add picks the existing same-type party (P:15493), another type gets the clash text (Z-17, differs from the prototype);
  task / material unit pickers store the language-independent unit text again. Tests `auFixReaders` 17 (14 red first),
  full 2546; live `au-fix-app.mjs` 1280 / 390, az / en. Pushed `143289b` (2546 unit, 42 e2e).

## [2026-11-20] build | BW8b2, BW8b3 catalogues on the contract
- `9ab318f` [[Registry]] loss reasons, product categories, products (Q493 a, Q497 a 3 letters, Q498 a app-side label
  clash check); `fbae189` varieties (no suffix Q232 b, season + months Q234 b, no override marker Q499 a) and finance
  categories (new Q506). Tests `registryCatalogBW8b2` 25, `registryCatalogBW8b3` 28; bundle limit 908, then 912. Pushed
  `e0f424c` (2599 unit, 42 e2e).

## [2026-11-20] build | BW8b4, BW8b5: registry catalogues done on the contract
- `a3bc01e` task types + worker categories (unitId, «+ Yeni vahid» Q495 a, hand norm read-only «—» until BR-29),
  `d551bbb` material catalogue. Tests `registryCatalogBW8b4` 28, `registryCatalogBW8b5` 27. No BW8b drift left. Pushed
  `0162dc5` (2639 unit, 42 e2e).

## [2026-11-20] build | BW8c1 .. BW8c4: parties and employees on the contract, drafts BW8e .. BW8j
- [[Registry]] parties `b0e7031` (sort by name Q507 a, `q` from 2 letters Q508 a, texts 200 Q509 a), import + opening
  balances `0810c37` (backend import rules, Q542), employees `5ad189b` (catalogue delete sends the row `farmId`,
  `cashPay` / `cashReceive`), cash permissions `0157378` (employee / user `cash-permission` routes, R-53 = 403). Fix
  AU-units `76d3d15` (Agronomist reads units, Q573 a). Tests contractBW8c1 .. c4 23 / 21 / 26 / 17, full 2736, e2e 42;
  bundle limit 916. No BW8c drift left.
- Drafts BW8e land + tenure, BW8f plantings, BW8g field work + attendance, BW8h materials + tara, BW8j finance + exports
  (BW8i: no drift). Owner questions Q523 .. Q572, API needs AN-293 .. AN-307.

## [2026-11-20] build | BW8d1 .. BW8d5: farm settings, Z-20, users, farm create on the contract
- [[Registry]] settings read + lock answer `1fd7754` (four nullable open-item counts), Z-20 `768dbb2` (delegate moves the
  lock forward on `/lock-date/forward`, the Sahib's lock notice with «Gördüm», pull-back reason 3 per Q504 a), settings
  write + salary start `1cd5513` (`wagePayPeriod` / `wagePayWeekday`, empty field = field error Q516 a, fuel 0..100
  integer Q517 a), users `877ee7a` (INACTIVE / INVITE_PENDING, `allFarms` / `farmIds`, newest first, Q574), farm create
  + initial investment `7d49d0b` (`clientUuid`, switcher reads `/me` allFarms). Tests contractBW8d1 .. d5 21 / 25 / 24 /
  25 / 26, full 2857, e2e 42; bundle limit 918. No BW8d drift left; AN-107, AN-113, AN-264 closed.

## [2026-11-20] build | RE1 .. RE5: role editor and per-farm permissions
- [[Registry]] role modal with module levels per farm `d8afd36` (AN-308), extra permission toggles `d920f66` (AN-309;
  salary and Reyestr delete leave the «Tam» rule, Q575 c `8378ade`), «Yeni rol» / «Rolu sil» `59d74e0` (AN-310), copy
  from another farm + a role per farm `e4a667f` (AN-311 .. AN-313, Q577), [[Auth and Shell]] effective permissions per
  farm `5fcd09e` (AN-314: `/me` `permissions` `[{farmId, role, modules, toggles}]`; app helpers in
  `src/features/auth/permissions.ts`; mock guard decides per farm; every 403 = `FORBIDDEN_SCOPE`; `/me` re-read after a
  403, a farm switch and window focus; created roles sign in to their first visible module). Six system roles keep
  their menu, landing page and controls (`permsParityRe5`, baseline `37e31bc`). Tests contractRE1 .. RE5 + parity, full
  2982, e2e 42; bundle limit 929 (Q500 open). Q578 a, Q579 a built; Q580 (four «Silə bilər» toggles outside Reyestr) not
  built. No gate yet (BW group gate).

## [2026-11-21] build | BW8e1: parcel and farm reads on the contract
- [[Orchards and Land]] list / detail / archive / «Bütün bağlar» read `GET /v1/parcels` with `farmId, page, limit` only
  (no `status`), farm schema = `FarmResponseDTO` (`b21ca7f`, `3128f87`). Missing area shows «—». Drift BW8e 19 -> 9
  (BR-39 / Q527 a routes `pending`, maturity to BW8f). Tests contractBW8e1 21, full 3003, e2e 42; bundle 926.9 / 929.

## [2026-11-21] build | BW8e2: tenure on the contract
- [[Orchards and Land]] tenure card, payment schedule and tenure write on the backend contract (`fd07e00`, `08ed45a`):
  `contractAreaM2` (was `leaseAreaM2`), landowner name from `ownerName` (no `/parties` join; Agronomist's landowner read
  now 403), field errors for `3.10.5-fk`, `3.4.5-owner`, `3.4.5-period`, `3.4.4-1`; wizard tenure-only edits now save.
  Q523 a, Q581 a built. Tests contractBW8e2 36, full 3037 + 2 explained, e2e 42; bundle 927.8 / 929.

## [2026-11-21] build | BW8e3: kvartal writes on the contract
- [[Orchards and Land]] create (no `null` keys, one `clientUuid` per open wizard, step 4 material as its own request),
  edit, 423 impact dialog (clip list with one «Razıyam», blocks without it; seat move to AN-292), archive and delete
  (200 with the row, `3.3.5-fuel` toast) on the backend contract (`1c3be97` bundle 932, `d4d9bd6`, `8ac9068`). Q523 ..
  Q526 built. Tests contractBW8e3 28, full 3067, e2e 42; BW8e drift 0 (3 entries + trellis route pending BR).

## [2026-11-21] build | BW8e4: lakes on the contract, BW8e group done
- [[Orchards and Land]] lakes read the full `LakeResponseDTO`; the new kvartal wizard offers active lakes only
  (`active=true`, R-25), edit keeps an archived lake's name (`d96d0a1`, `46c6eb9`). Q582 a; AN-14, AN-20, AN-130,
  AN-131, AN-179 closed. Tests contractBW8e4 14, full 3081, e2e 42; bundle 929.8 / 932. Group BW8e done, gate pending.

## [2026-11-21] build | BW8f1: plantings list and card on the contract
- [[Plantings and Seasons]] list, summary, KPI and card read the contract DTOs (`5de96c9`, `f2c53cb`); system loss reasons
  shown from `/loss-reasons` labels, moves as «N ağac · Köçürüldü» (P:13644), one neutral «− N ağac» badge without the
  split counts (Q532 b); missing summary / KPI / lifespan shows «—». Tests contractBW8f1 22, full 3103, e2e 42; bundle
  930.4 / 932.

## [2026-11-21] build | BW8f2: planting create, edit, delete on the contract
- [[Plantings and Seasons]] drawer bodies from `ApiBody` (no null keys on create), R-15 carve ranges, `3.5.5-*` rule
  errors, R-52 lock text, delete answers 200 with the row; delete-check 404 keeps «Sil» as coming soon (Q530 b); AN-137
  warning on a range override refusal (Q529 c) (`5b8826e`, `aad7746`). Tests contractBW8f2 26, full 3129, e2e 42; bundle
  932 / 932.

## [2026-11-21] build | BW8f3: losses, moves, replant, fill, void on the contract
- [[Plantings and Seasons]] loss / move / replant dialogs send `ApiBody` bodies with one `clientUuid` per open dialog,
  `lossReasonId` for a picked reason, rule errors under their field, void as `DELETE ?farmId` with the reason in the body
  (Q531 a), system reasons labelled in replant / void (`useLossReasonText`) (`34d2361` bundle 935, `312381c`,
  `e5174bf`). Tests contractBW8f3 25, full 3154, e2e 42. Session stop point: BW8f4 next.

## [2026-11-21] build | BW8f4: seasons on the contract; BW8f group done
- [[Plantings and Seasons]] season marks from `harvestDone`, written by `POST …/harvest-done` / `harvest-reopen`; bearing
  years from `GET /v1/seasons/{id}/parcels`, written by `PATCH /v1/seasons/{id}/parcels/{parcelId}` with the row token
  (Q535 a); status, close-checks and harvest window stay called (`pending`, BR-39 / BR-08); a 422 R-07a-checks lists the
  backend's four checks (`683db2e` bundle 937, `e6e2cec`, `86942ac`). Fix `20ecec7`: a reopen reads the season list
  first, so the removed season's status / maya / parcels reads no longer 404. Tests contractBW8f4 24, full 3177, e2e 42.
  BW8f drift 0; BW8f group done (no gate yet). Next: BW8g1.

## [2026-11-21] build | BW8g1: field-work journal and work-line reads on the contract
- [[Field Work]] journal reads without `keepPending` / `parcelIds` / `phi`, `limit` <= 100, kvartal filter by
  `parcelId`, detail read by id, the Operator sees the wage total (Q540 a), backend order within a plan (Q539 a)
  (`76d5e78` bundle 940, `ea4e42c`, `8a175d8`). Tests contractBW8g1 22 (21 red), e2e 42; drift BW8g 15 -> 11.

## [2026-11-21] build | BW8g2: field-work plan on the contract
- [[Field Work]] plan body `CreateWorkPlanRequestDTO` (varietyId / varietyIds, `rateE4` TASK / TREE, payMode always),
  201 plan DTO, refusals by backend rule (3.6.5-N2, day-over, crew, driver, rows, R-17), reiWarnings toast, preview
  pending (BR-08); Q537 a, Q583 a (`99bfab1` bundle 943, `af41fb7`, `902ab9e`). Tests contractBW8g2 17 (16 red), full
  3217, e2e 42; drift BW8g 11 -> 10.

## [2026-11-21] build | BW8g3: field-work completion on the contract (stop point)
- [[Field Work]] «Tamamla» reads the line detail by id, attendees / wage / piece heads from `workers`; completion body
  without `fertigation` / `piece` / `reEntryReason` / `water`, water as its own `PUT …/water`; complete-preview pending
  (BR-08), `agronomyReason` pending (Q541 b, AN-75); Q537 a, Q538 a built (`8920ac1`, `9da0e05`). Tests contractBW8g3
  27 (24 red), full 3242, e2e 42; drift BW8g 10 -> 5. Session stop point; next BW8g4.


## [2026-11-22] build | BW8g group done: field work and attendance on the backend contract
- [[Field Work]] BW8g4 (`98bb1cd` bundle 946, `d9ff91e`, `dadcaba`): PHI mark / undo as POST phi-resolution /
  phi-reopen, several PHI items one line each, machine / tank options paged + machine types, water and import
  `pending`, completer first water fact kept, archived lakes left out, Q584 a (failed lake read no longer blocks
  «Tamamla»). Tests contractBW8g4 25 (17 red on old code), full 3267, e2e 42.
- BW8g5 (`ed4c230`, `21f8ea4`): waiting attendance days by one every-page read kept by `status` PENDING,
  `AttendanceDayResponseDTO` rows with name extras, rules 3.6.4-14 / 3.6.4-14-crew, approve sets `approvedBy`,
  tabel `AttendanceResponseDTO` + BR-47 extras (AN-60 stays open). Tests contractBW8g5 34 (24 red), full 3301,
  e2e 42. BW8g drift 15 -> 0. Gate note: the drift guard lets undeclared routes through (`contractGuard.ts:121`).
  Next: BW8h1 (materials / tara), BW8j, then the BW group gate.

## [2026-12-01] ingest | Owner answers, backend main review, Phase FX, Irrigation module
- Owner answered 29 questions (2026-11-30); new rule «frontend logic first» (repo CLAUDE.md); 22 recommendations
  re-decided; OA1 .. OA11 built (`4d68943` .. `006b929`), bundle check split app / mock (`c0b2a3b`).
- Backend `main` `cdf4568` reviewed read-only (`docs/backend/main-2026-11/`); `docs/backend/REQUESTS-2026-12.md`
  final with the owner's seven decisions (1b 2a 3a 4a 5a 6a 7a), BR-81 added for irrigation.
- FX1 `/me` both shapes (`c928301`), FX2 new contract + water inside the completion (`ab3ae82`), FX3a role editor
  (`bb4cf8e`), FX3b FERTIGATION lock, base «Suvarma» out of the plan, lakes subject, archived farm (`4c144b1` ..
  `92e2148`); e2e date fix (`0bc04bc`).
- [[Irrigation]] IR1 `da9f65e`, IR2 `9da760b`, IR3 `925ba2f` from [[Irrigation Logic]]; bundle limit 670 -> 690 KB
  (`54409ac`). Verify: slice tests red then green (30 / 22 / 22), the pre-push full verify + e2e of the push.

## [2026-12-01] build | Groups BW8h and BW8j closed
- Materials / tara (BW8h1 .. h6) and finance / exports (BW8j1 .. j9) on backend `cdf4568`; owner fixes Q594 b, Q596 b, Q600 a;
  two test races fixed (`07127dc`, `ff12999`); bundle limits 710 / 320 KB. Verify: pre-push 3934 unit + e2e 42 at `6ffc9ef`.
  Next: Phase BG (domain gates), then BX4.

## [2026-12-01] build | Gates BG1a and BG4 closed
- Round 2 (44 min each, in parallel, `aa2fd20`): BG1a 0 bug / 2 risk, BG4 1 bug / 1 risk. Closeout fixes with red-then-green
  tests: G-39 hand pick clears the quick-add note (`2bc4dbd`), G-35 no wage line on a DTO row with share 0 (`8f4a672`),
  G-36 unreadable piece rows warn and complete by the estimate, «05» = row 5 (`c39e5b2`, Q607), docs G-41 / G-38;
  closeouts `950367a`; land.test RB-12 / RB-13 flake held with `holdRequests` (`a576215`); the inventory guard judges a
  group report by its last «Overall:» line (`6790c46`). Verify: pre-commit verify:fast each commit, e2e 42 by hand.
  Next: BG1b + BG2 round 1 running, then BG3, BG5, BG6, push, BX4.

## [2026-12-02] build | Phase BG closed
- All seven domain gates over the BW-era work are closed (reports and closeouts `docs/inventory/gates/bg*.md`): BG1a
  registry catalogues and BG4 field work / irrigation (closeout `950367a`), BG1b registry people / roles / settings
  (round 1 10 bug / 12 risk, round 2 32 min, closeout `59908e2`), BG2 auth / shell / settings (round 2 18 min, closeout
  `a4d6b60`), BG3 land / plantings (round 2 `3303f0b` «Overall: pass», 46 min, no closeout), BG5 materials / tara and
  BG6 finance (round 1 1 h 47 min / 1 h 41 min, round 2 32 / about 50 min, closeouts `134f325`). Module pages:
  [[Registry]], [[Auth and Shell]], [[Orchards and Land]], [[Plantings and Seasons]], [[Field Work]], [[Irrigation]],
  [[Materials and Stock]], [[Finance]]; [[Module Status]].
- Owner questions filed: Q607 .. Q617 (all built at their default except Q611, built b until the answer). Backend:
  BR-85 .. BR-88 (`docs/backend/REQUESTS-2026-12.md`), AN-288, AN-289, AN-325 (`docs/API_NEEDS.md`).
- Method (repo `findings.md` 2026-12-02): Playwright `page.route` does not stub requests the MSW service worker
  answers; failed-request rows use the fetch-wrapper helpers (`scripts/parity/gates/bg5/{A/h.mjs, B/blib.mjs,
  C/fail.mjs, D/stub.mjs}`) or the page's own `worker.use`; older scripts that stubbed MSW calls with `page.route`
  count as not verified.
- Verify: pushed `134f325` to `origin/feat/finance-17i`; pre-push 4122 unit tests in 246 files, e2e 42 / 42. App bundle
  706.5 / 710 KB gzip.
- Open: AU5 global search (BG2-follow, in build), materials catalogue import (BG1a-follow, Q250 a), irrigation alerts
  and the min-stock alert on `/alerts` (BG-follow, `GET /v1/alerts` kind `stock_below_min`), Q611 money toggle on
  Maliyyə (owner), shared view-only banner style (BG6 G-45). Next: AU5 build + gate, then BX4 final backend document.

## [2026-12-02] build | AU5 header global search closed
- Built against the mock `f4b51017` + inventory / BR-89 / AN-25 / Q618 / Q619 `8641465d` (app bundle 709.1 / 710 KB,
  e2e 42 / 42, repo `progress.md` session 10). [[Auth and Shell]] «Global search (AU5)».
- Gate `docs/inventory/gates/au5-global-search.md`: round 1 `f2f00b2a` (about 20 min) fail: G-1 bug (built on Q433 a;
  the owner file `docs/questions/open-2026-11-23.md` has Q433 Default / Tövsiyəm c with a blank «Cavab:», so c: every
  farm of the scope), G-2 risk (BR-89 not enough for a backend developer), 8 nits. Fixes `515787d3`, `6798f877`; round 2
  `4eba44ab` (about 26 min) «Overall: pass»; nits G-13, G-14 fixed `2a5df3d6`; G-11, G-12 open.
- Lesson (second time after BG5 G-1 / Q398): a builder reads the owner's answer file for every Q it builds, not only
  `MORNING_QUESTIONS.md`.
- Verify: pushed `2a5df3d` (pre-push 4155 unit tests in 247 files, e2e 42).

## [2026-12-02] build | BX4 final backend document and two backend-developer reads
- Steps 1-2 `d56cc5c0`: `docs/backend/FINAL-2026-12.md` from the code (4264 lines, 120 items; coverage script 156 /
  156 pending routes / keys). Step 3 `2368ce79`: a fresh backend-developer read with only the document and
  `api/openapi.json` (`docs/backend/FINAL-2026-12.review.md`): 108 blocking / 78 minor. Step 4 `5496864f`: answers
  (glossary, money-read rule, BR-10 permission mapping, F formulas and export columns, «Owner decisions needed»,
  «Frontend fixes before handoff»); owner questions Q620 .. Q629 `9bb3fa33` (Default aligned with Tövsiyəm for Q620,
  Q621, Q623 in `30a595c6`).
- Second read `4fda4490` (`docs/backend/FINAL-2026-12.review2.md`, at `34a40918`): 35 blocking / 153 minor, 201
  citations opened (181 ok, 17 partly, 3 wrong). Fixed in `573143da`, `da0a0cfd`, `b3356166`: 232 fixed, 6 kept, 1 owner
  question (Q631); coverage 158 / 158 (review2 «Resolution»).
- The document replaces `docs/backend/REQUESTS-2026-12.md` and `docs/backend/w9/BACKEND_REQUESTS.md` and is the one
  file for the owner (7339 lines at `e935776b`). [[API Needs]], [[Open Questions]].

## [2026-12-02] build | FF1 and FF2 frontend fixes before the handoff
- FF1 (FINAL items FF-X, a, b, c, d): 21 fixed, 3 kept with evidence (FF-a-2 no CSRF in the contract, FF-b-6 prototype
  rule, the part of FF-X-4 whose reads carry no parts); commits `9a730a13` .. `f821fb7e`, FINAL marks `58d037c4`, live
  run `ed97d0ed`; full test 253 files / 4207 pass; bundle 709.6 / 710 KB. The FF1 agent broke the edit rule (sed -i
  twice, node -e once).
- FF2 (items e, f, g and owner defaults Q620 b `cbb4971c`, Q622 a `49827884`, Q628 a `752842ac`): 16 fixed, FF-f-3 kept
  (BR-66 summary not agreed); commits `1d433da3` .. `49827884`, FINAL marks `93df0f94`; full test 259 files / 4231
  pass; bundle 709.9 / 710 KB; Q630 filed `34a40918`; e2e by hand 42 / 42.
- Table `docs/inventory/drafts/ff-frontend-fixes.md`. Pages: [[Field Work]], [[Registry]], [[Orchards and Land]],
  [[Plantings and Seasons]], [[Materials and Stock]], [[Finance]]; [[Module Status]].

## [2026-12-02] build | FF gate round 1 fail
- `docs/inventory/gates/ff-frontend-fixes.md` round 1 `10fc6168`: G-1 bug (the lot remainder Ziyan row lost its × and
  time without an owner answer), G-2 bug (loss void reason has no 200 cap, the mock refuses > 200), G-3 risk (generic
  toast on a sale void refused for its tara), nits G-4 .. G-6; whole suite 259 files / 4231 pass in the gate.
- Fixes `a1ac198f` (G-1 .. G-4, G-6), `22322f16` (live runs), `57cfc2af` (Ziyan cancel reason 200, system sort labels
  in the kvartal panel), G-5 `db979ae9`. The fix agent used `sed -i` once (rule broken).

## [2026-12-02] decision | App bundle limit 710 -> 710.5 KB
- `bd7c1c98` in its own commit: measured 710.1 KB gzip with the FF gate round 1 leftovers (`bundle-budget.json`
  `totalGzipKB` 710.5).

## [2026-12-02] build | FF gate round 2 fail and closeout
- Round 2 `6454024f` (about 12 min): G-1 .. G-6 fixed; new G-7 bug (a reopen after the lot remainder row was cancelled
  said «… — avto-ziyan silindi»), G-8 nit (Q630 «Kontekst» named the generic toast).
- Closeout `e935776b`, `Result: closed`: G-7 fixed in `555fb494` (the mock reopen counts live remainder rows only; backend
  side BR-59 «Reopen answer»), G-8 doc fix.

## [2026-12-02] build | Pushed e935776b
- `origin/feat/finance-17i` = `e935776b` (`git ls-remote`); pre-push 4239 tests in 259 files, e2e 42 / 42 (repo
  `progress.md` session 10). BX4 done: the one file for the owner is `docs/backend/FINAL-2026-12.md`.
- Open: owner answers Q611, Q620 .. Q631; Q631 a not built (built c); BG-follow items (materials catalogue import Q250
  a, irrigation alerts, min-stock alert on `/alerts`); nits BG6 G-45, AU5 G-11 / G-12.

## [2026-12-02] ingest | AU5, BX4 and FF fixes
- Module pages [[Auth and Shell]], [[Finance]], [[Materials and Stock]], [[Field Work]], [[Plantings and Seasons]],
  [[Orchards and Land]], [[Registry]]; [[Module Status]], [[API Needs]], [[Open Questions]], [[index]] «Resume here».

## [2026-12-02] ingest | group BF (alerts, materials import, tara credit) gate closed
- Built (group run order, `git log f10b4934..c94b79fe`): BF0 map [[Alerts Logic]] `2187153a`; inventories and Q632 ..
  Q639 `d6aa9dd5`; BF2a .. BF2d alerts `/alerts` + bell `49e98f81`, `9549348b`, `27c99c09`, `2dc3fda1`; BF1 materials
  catalogue import / export `244ec01e`; BF3 Q631 a party-less credit tara record takes its supplier once `1bd5b971`;
  bundle raises in their own commits (`057a3ede` .. `114ddab1`, app 727.9 / 727.9 KB, mock 317.1 / 320 KB).
- Gate `docs/inventory/gates/bf-group.md`: round 1 `c2e87905` (32 min, three worker-medium checkers) fail 4 bug / 6
  risk / 11 nit, root cause the mock's fixed demo alert rows; fixes `64c8c2eb` (G-4), `85e9eee8` + `79385f95` (G-13,
  G-9), `f16b1285` (G-5, Q646 .. Q648), `eb39c89c` (G-15 .. G-20). Round 2 (20 min, worker-deep) 0 bug / 2 risk:
  G-22 (logout re-read the alerts with the ended session) and G-23 (archived kvartal alerts, vault 3.13 #15 / #22)
  fixed in `10242f6d`; closeout `c94b79fe` `Result: closed`; Q649 withdrawn. Rule: any successful write marks the alerts
  stale, except auth mutations (`queryClient.ts`). Six Texnika kinds stay a fixed mock residual (Q17, G-21).
- Checks: closeout 29 files / 597 tests (alerts, lease, logout, query client) and BF fix suites 89 / 89 green; full
  suite by hand before round 1 265 files / 4313, e2e 42 / 42 (repo `progress.md`). Push: `f10b4934..c94b79fe`
  (pre-push full suite 267 / 4348, e2e 42 / 42; first attempt hit the known load flake `contractBW8j6` J6-5, green
  alone).
- BR-90 .. BR-98, AN-326 .. AN-330; open owner questions Q632 .. Q648 (defaults built), Q641 .. Q645 (BF1x).
- Pages: new [[Alerts]]; [[Registry]], [[Finance]], [[Materials and Stock]], [[Module Status]], [[API Needs]],
  [[Open Questions]], [[index]] «Resume here». Next: BF1x (bf1b worker categories, bf1c varieties, bf1d task types).

## [2026-12-02] ingest | group BF1x (catalogue imports) gate passed
- Built (group run order, `git log 24359ada..4f7f6833`): BF1b Günəmuzd kateqoriyaları `6634fa36` (BR-99 / BR-100,
  Q641 a, Q650 a), BF1c Sortlar `5e8091ca` (BR-101 / BR-102, Q642 a, Q643 a), BF1d Əməliyyatlar `cd201df9` (BR-103 /
  BR-104, Q644 a); all three plus BF1 materials are thin configs on the shared
  `src/features/registry/components/CatalogImportDialog.tsx`; budget raises in their own commits `e0deb2fe`,
  `36efc88b`, `18e200f6`. Tests 10 + 10 + 10 seen red first.
- Gate `docs/inventory/gates/bf1x-group.md`: round 1 (20:15-20:49, 34 min, worker-medium) fail 1 bug / 4 risk / 5 nit:
  G-1 task types modal title (now «İmport — Əməliyyat növləri», P:9416, `fa6021af`), G-3 materials «Bütün bağlar»
  export moved to Q645 a (one row per orchard, «Bağ» last, `a599bf9f`), G-2 / G-4 / G-5 import and export audit lines
  asked of the backend (BR-96 .. BR-104, AN-9, inventory rows W-24 / W-25, S-23 / S-24, T-23 / T-24, M-21 / M-22,
  `09a0e523`), G-6 .. G-8 inventory refs (`39a66bda`); live check `d9f5b40a`; fixes 15 files / 230 tests green (repo
  `progress.md`). Round 2 (21:03-21:09, 6 min, worker-deep) pass, 0 bug / 0 risk / 4 nit (`4f7f6833`); nit G-11 (a
  «Bütün bağlar» file does not import back into one orchard) became owner Q651, default a, to build in FX5.
- Push: `24359ada..4f7f6833` (pre-push full suite 270 files / 4379 tests, e2e 42 / 42).
- Owner questions Q641 .. Q645, Q650 built on default a; Q651 open (built c). Nits left: G-9, G-10, G-12, G-8 second
  half.
- Pages: [[Registry]], [[Module Status]], [[API Needs]], [[Open Questions]], [[index]] «Resume here». Next: group FX5
  (repo `task_plan.md` «Phase FX5»: inventories being drafted, then build).

## [2026-12-03] ingest | group FX5 (contract leftovers, owner defaults) gate passed
- Built (group run order, `git log e84fbe6c..a77b4b91`): drafts and Q652 .. Q658 `bbc2a2c1`; FX5a 422
  `3.10.5-water-facts` under «Qrup» and 429 `3.2.5-mail-limit` on users `c6356647` (Q652 a, Q653 a; 14 tests, 8 red
  first); FX5b import caps before sending in the shared `src/shared/lib/importCaps.ts`, Günəmuzd rate ≤ 1 000 000 ₼,
  late price `3.0.9-2` on an assumed mock range `a0d20071` (Q654 a, Q655 a, AN-331, BR-105; 20 tests, 18 red first);
  FX5c geometry 422 `3.4.5-amount` on the size field's step, loss `clientUuid` per record kind, employee delete 403
  `3.10.5-pending-salary` `2be2a799` (Q656 a, Q657 a, AN-332, BR-106; 17 tests, 12 red first); FX5d red negative
  «Mənfəət» (Q385 a), Kassa «son hərəkət» (Q646 a), «Bağ» column read back on the catalogue imports (Q651 a, Q658 a,
  AN-333, BR-96) `040902e7` (9 tests, 8 red first); budget raises in their own commits `0bbc64b8`, `5d779ca9`,
  `cfe46cb3`, `e996b1ff` (app 731.5 / 731.5, mock 321.2 / 321.2 KB, at the limit).
- Gate `docs/inventory/gates/fx5-group.md`: round 1 `b5a0136f` (2026-12-02 23:05-23:35, two worker-medium) fail 0 bug /
  1 risk / 10 nit: G-4 (a 102 400-character party CSV passed the character check, its 102 465-byte body hit the 100 KB
  400; the catalogue mocks had no body cap); fix `24f14398` (UTF-8 byte check of the JSON write body, 400 body cap in
  the four catalogue mocks; 8 of 23 tests red then green) and docs `bed1e66d` (G-1 .. G-3, G-5, G-6, G-10, G-11).
  Round 2 (23:46-00:11) pass, 0 bug / 0 risk (`a77b4b91`); open nits G-7, G-8, G-9, G-12, G-13.
- Push: `e84fbe6c..a77b4b91` (pre-push 274 files / 4442 tests, e2e 42 / 42, `scripts/parity/fx5/out/push-fx5.txt`).
- Owner questions Q652 .. Q658, Q385, Q646, Q651 built on Default a, «Cavab:» empty. Left: Q611 (waits for the owner);
  the opening-stock mock has no 400 body cap; `/parcels/preview` contract warning at a 1e12 m row spacing (G-9);
  `docs/process/PARITY_GATE.md` owner edit uncommitted (not Claude's).
- Pages: [[Registry]], [[Orchards and Land]], [[Plantings and Seasons]], [[Finance]], [[Materials and Stock]],
  [[Field Work]], [[ImportModal]], [[Shared UI Catalog]], [[Module Status]], [[API Needs]], [[Open Questions]],
  [[index]] «Resume here».

## [2026-12-03] ingest | group DS (Dashboard, `/`) gate passed, real backend
- Map [[Dashboard Logic]] `8f2adfc6` (no newer owner export than 03.11; the 05.11 chart from repo
  `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`). Inventories DS1 .. DS5 `c8f87a81`, `dc860f76`;
  questions Q659 .. Q668 `4f3cfcf4`, Q669 .. Q673 `5e4e0633`, all built on Default.
- Built (group run order, `git log 2691255a..7d45b112`): DS1 head, «İxrac», hero cards, `RequireModule` toast (Q664 a)
  `a8872b2d`; DS2 signal strip `213cdda3`; DS3 «Borclar» and year cards `bf8bf454`; DS4 05.11 chart `911269b1`; DS5
  yield and recent `33f884cb`; budget raises in their own commits `85d3fc27`, `1a6126d7`, `308c9b4f`, `e34076e7`,
  `18663152` (now app 740.8, mock 322.4 KB). Tests ds1 15, ds2 17, ds3 12, ds4 2 + 19, ds5 21, each seen red first.
  AN-334 .. AN-345, BR-107 .. BR-117.
- Real backend (owner rule 2026-12-03): `1c7a7267` (`docs/process/REAL_BACKEND.md`, `/v1` proxy, seed and smoke
  scripts); each slice checked on the mock (5173) and the real backend (5180, data from `scripts/parity/ds/ds*-backend-seed.mjs`).
  Smoke `scripts/parity/backend/out/smoke.txt`: `/`, `/field-work`, write-offs, `/irrigation`, 14 registry tabs work on
  the empty DB; 13 missing routes, 4 refused parameters and the cookie refresh fail.
- Gate `docs/inventory/gates/ds-group.md`: round 1 (15:04-15:17, two worker-medium) fail 1 bug / 2 risk / 5 nit
  (`3f60dd8a`); fixes `4d4af12a` (G-2 S1 opens `type=EMPLOYEE,WORKER`), `c979afc4` (G-6 `varietyName` fallback,
  G-7 archived parcel names, G-8 f4 seed Sİ-020 / Sİ-021), `2332a7d3` (docs); full vitest 280 files / 4528 tests;
  round 2 (16:48-17:08) pass (`7d45b112`), nits R2-1, R2-2. e2e before round 1: 42 passed (repo `progress.md`).
- Owner decision option C (`a77322c3`): backend document per finished module set; document 1 being prepared (phase BD1:
  BD1a merge BR-90 .. BR-117 / AN-326 .. AN-345, BD1b the smoke, BD1c a fresh backend-developer read; all pending).
- Not pushed at ingest time: `origin/feat/finance-17i` is at `2691255a`, 31 local commits ahead (git rev-list, checked
  during this ingest); the push may be running in parallel.
- Pages: [[Dashboard]] (new), [[Real Backend]] (new), [[Module Status]], [[API Needs]], [[Open Questions]],
  [[Decision Log]], [[index]] «Resume here».

## [2026-12-03] build | group FF (Kassa party-less line, alert balance sign)

- FF1: Kassa «Verəcək — kənar» line «Təchizatçısız» from `payableNoParty` (owner Q648 b, OD-g-6, FINAL FF-g-7), mock
  sums the party-less OWED records; alert `debt_due_today_in` balance branch on `balance < 0` (FF-h-1, AN-327). Commits
  `3e2c4955` (budget), `ff01aeae`, `6512d632`, the display-contents fix, the round 1 fix. Tests ff1 8 + bf2b 5, red first.
- Own live run `scripts/parity/ff/out/ff1-live.md` (mock B-rows pass, real backend 422 → no line; two alignment fixes).
- Gate `docs/inventory/gates/ff-group.md`: round 1 (18:55-19:10, worker-medium) fail 0 bug / 1 risk (G-1 the line's
  date) / 1 nit / 1 q (G-2 → Q684); round 2 (19:12-19:16, worker-deep) pass, nits R2-1 (fixed), R2-2 (blank-answer
  rule clarified). e2e before round 1: 42 / 42.
- DS nits closed: R2-2 (`ds2-signals.md` «Measured on the real backend»), R2-1 (`ds5-harvest-recent.md`, no seed: DS5-6
  is api-need AN-343).
- Audit log: map [[Audit Logic]] `511eb6af`; inventories LG1 .. LG4 (`d3b9adc3`, `77795d6c`); questions Q676 .. Q683.
- New AN-346, BR-118; questions Q674, Q675, Q684. Pages: [[Finance]], [[Alerts]], [[API Needs]], [[Open Questions]],
  [[Module Status]], [[index]].

## [2026-12-04] build | group LG (Audit log `/audit`) built and gated, document 2 Audit part, AG prep

- LG1 .. LG4 built 2026-12-03 by worker-deep builders one after another: LG1 `5724c829` (route, roles, head, bar,
  `/v1/audit` mock), LG2 `aebefe18` (table, code words, change line, head sort), LG3 `630a4759` (search, dates,
  reversed badge, «× Təmizlə», paging), LG4 `977e3a19` (detail modal, «Audit jurnalı» export); budget commits
  `1d65d72d`, `bf4853da`, `348eb433`, `1863a52f`. Tests lg1 9, lg2 9, lg3 18, lg4 12, each seen red first. Full vitest
  after every slice green; e2e before round 1 42 / 42.
- Gate `docs/inventory/gates/lg-group.md`: round 1 (23:05-23:20, worker-medium) fail 0 bug / 2 risk / 3 nit / 1 q;
  fixes `705c47ed`, `7c58debb` (G-1 named change line, G-2 card frame, G-4 writer-true mock journal
  `src/mocks/journal.ts`), `daaef18d`; three fragile tests fixed `5b70ca10`, full vitest 286 files / 4591 tests; round
  2 (2026-12-04 00:44-00:53, worker-deep) pass `8c8c5213`, nits R2-1 .. R2-4 → Phase LGF4, G-6 = Q685 / Q678 / Q679
  for the owner.
- Backend document 2 (`docs/backend/DOC2-2026-12.md`): frame + Part L Audit `d2e36cbb` (BR-119 .. BR-125, AN-353,
  BR-118 left over), backend-developer read 5 blocking / 14 minor fixed `b29201e2`, document 1 aligned `6e0a00ba`,
  `cb53955a`. Not sent: waits for Part M Agronomy. Its «Open points» → Phase LGF1 .. LGF3.
- AG prep: map [[Agronomy Logic]] `80801778`, inventories AG1 .. AG6 (`e84f75a7`, `7357a79e`), questions
  `docs/questions/ag.md` Q686 .. Q700 (`77974f8b`), scripts and build brief `10bd95d1` / `scripts/parity/ag/BUILD-BRIEF.md`.
- Push: running at ingest time (`scripts/parity/lg/out/push-lg.txt`, result not yet seen).
- New AN-347 .. AN-353, BR-119 .. BR-125; questions Q676 .. Q683, Q685, Q686 .. Q700. Pages: [[Audit]] (new),
  [[Module Status]], [[API Needs]], [[Open Questions]], [[index]].

## [2026-12-04] build | groups LGF (Audit follow-ups) and MX (mutation callbacks lost on remount), one group gate

- J6-5 root cause `51c88c7a`: `ReminderLine` (`ShipmentCard.tsx`, `key={data.reminderDays}`) remounted before its save
  settled and TanStack dropped the per-call `onSuccess` toast (callbacks run only while the observer has listeners);
  fix: toast from the `mutateAsync` promise, regression test holds the list refetch 800 ms (red then green). Not load:
  the earlier 15 s wait bump was reverted.
- LGF (`task_plan.md` «Phase LGF», inventory `docs/inventory/drafts/lgf-audit-followups.md`): budget `e11caa3a` (app
  751.0 / mock 328.3 KB), build `427a732d`, docs `e86f16fc`. LGF1 search words → `qModule` / `qOperation` / `qFrom` /
  `qTo` (gate G-3 added `qField` / `qValue`), sent on the mock only (the real backend refuses undeclared keys,
  `forbidNonWhitelisted`); LGF2 `finance:<kind>` words, field catalogue `GET /v1/audit/fields` read once per session,
  mock money mask; LGF3 «/ totalAll», «10 000+», file cap 422 toast; LGF4 LG round 2 nits R2-1 .. R2-4. Tests 22 (19
  red first); full vitest 287 / 4614. Real backend run Sahib 1280: `q` alone, catalogue 404, lines as before.
- MX (`task_plan.md` «Phase MX», audit `scripts/parity/mx/FINDINGS.md`: 87 per-call sites, 5 high + 1 medium,
  inventory `docs/inventory/drafts/mx-mutate-remount.md`): `35364210` moves toast / close / navigate to the promise in
  `ArchivedParcels`, `PaymentDialog`, `VoidExpenseDialog`, `FieldOrphanDialog`, `SidebarNav` logout (`.finally`);
  MX-2 `TaskNormCell` refuted in the test, moved anyway after gate G-4. Helper `delayOtherReads` in
  `src/test/requests.ts`; red `scripts/parity/mx/out/mx-red.txt` (5 failed), green 6 / 6; full vitest 287 / 4620.
- Group gate `docs/inventory/gates/lgf-mx-group.md`: e2e before round 1 42 / 42; round 1 (03:47 - 04:05, worker-medium)
  fail 0 bug / 3 risk / 3 nit, artefacts `911cd239`, fixes `27a63da8` / `236b0b87` (catalogue key outside the audit
  root, catalogue words in the mock file, `qField` / `qValue`, anchored dates, MX-2 to the promise, «Gate:» lines; DOC2
  BR-123 amended), full vitest 288 / 4627; round 2 (04:31 - 04:46, worker-deep) `e0a2c157`: G-1 .. G-6 fixed, new risks
  R2-1 (search matched raw rows, a hidden amount was found) and R2-2 (the file had no per-row money mask), nits R2-3 /
  R2-4; closeout `d2ce8961` (mock `readerJournal` masks money before search, count, preview and file; T11b / T11c red
  then green) and `36b51e52` (`Result: closed`, DOC2 BR-123 / 124 / 125, document 1 money table; R2-3, R2-4 closed with
  reasons). Full vitest 288 / 4629. Gate effort trial: round 2 (deep) found two risks round 1 (medium) missed, both
  opened by the G-3 fix or behind a mixed-money setup.
- Push `51c88c7a..36b51e52`: pre-push 288 files / 4629 tests, e2e 42 / 42.
- Pages: [[Audit]] «LGF follow-ups», [[Code Conventions]] «The answer comes from the `mutateAsync` promise» (rule and
  the six sites), [[Toast]], [[useInFlight]], [[Module Status]], [[index]]. NEXT: AG1 .. AG6, AG group gate, DOC2 Part M.

## [2026-12-04] build | group AG (Agronomy `/agronomy`) built, gated and closed; document 2 Part M

- AG1 .. AG6 built by worker-deep builders one after another (`task_plan.md` «Phase AG», repo `progress.md`): AG1
  `542a062b` (budget `2c5eb3bd`), AG2 `d1cf783d` (`473471b7`), AG3 `153d42b4` (`64e7fc3d`), AG4 `0e7f51b1` (`6e7d36e8`),
  AG5 `9531cb52` (`c6919263`), AG6 `d266ed50` (`ffba60f6`). Tests per slice 17 / 15 / 12 / 16 / 16 / 12, red first except
  AG5 T3b (gate G-4); full vitest after each, last 297 files / 4717 tests. e2e before round 1 42 / 42
  (`scripts/parity/ag/out/e2e-pre-gate.txt`). Builder cost AG4 187 / AG5 151 / AG6 171 tool calls by harness count.
- Backend document 2 Part M Agronomy `2814eb61` (BR-126 .. BR-138, BR-128 first; BR-136 → document 1 BR-39; OD-m-1 ..
  9). Not sent: backend-developer read of Parts L + M pending.
- Gate `docs/inventory/gates/ag-group.md`: round 1 (08:23 - 08:38, worker-medium) fail 1 bug / 1 risk / 6 nit / 1 q;
  G-1 bug write buttons under «Bütün bağlar» (OQ-2 c), G-2 risk real backend dropped the picks silently → new Q701
  (Default a fold into `text`), G-7 `?q=++`; fixes `60755611` (budget `a2c4aafa`). Round 2 (08:56 - 09:04, worker-deep)
  fail R2-1 risk (folded dose rounded 0,125 → 0,13), R2-2 nit (over-200 wording); closeout `0aacb2f6` (dose as typed, T3d
  red then green; 10 files / 191 tests), docs `afc91bf6`, `ag-group.closeout.md` `Result: closed`. Kept: G-3, G-4, G-5,
  G-6, G-8; G-9 = Q688 (Tövsiyəm b ≠ built a). Gate effort trial: round 2 (deep) found one new risk opened by the round 1
  fix.
- Push: running at ingest time (`scripts/parity/ag/out/push-ag.txt`, result not seen).
- New AN-354 .. AN-367, BR-126 .. BR-138; question Q701. Pages: [[Agronomy]] (new), [[Module Status]], [[API Needs]],
  [[Open Questions]], [[index]]. NEXT: backend-developer read of document 2 Parts L + M, then the BF / BF1x / FX5 / DS
  gate nits as a small gated group; Super Admin last.

## [2026-12-04] build | group NT (open gate nits of BF / BF1x / FX5 / DS / AG) + NTF, backlog audit, TX0 map

- Inventory `docs/inventory/drafts/nt-gate-nits.md` NT-1 .. NT-33 (later NT-34 .. NT-38): 22 fix (11 code, 11 docs),
  5 already fixed, 2 owner (Q647, Q657), 1 api-need, 1 n-a (its «Count»). Slices: NT3 docs `16e92b05` (NT-12 ..
  NT-22); NT1 `381c46c7` (built NT-2 «Yadda saxla», NT-3 archived notice, NT-10 [[Callout]] `readOnly` tone on the ten
  view-only banners; n-a with measurements NT-1, NT-4, NT-5, NT-11; tests red 12 / green 35); NT2 `0cdcf0de` (NT-6 off
  product text → new Q702 Default a, NT-7 `sectionGap` step 3, NT-8 mock preview 422, NT-9 catalogue import toast,
  NT-32 / NT-33 texts, NT-27 → AN-368 / BR-139; 5 tests, full vitest 300 files / 4 736 passed).
- e2e before the gate 42 / 42 (`scripts/parity/nt/out/e2e-pre-gate.txt`). Gate `docs/inventory/gates/nt-group.md`
  round 1 (one worker-medium checker, about 15 min) `ad51f37d`: **pass**, 0 bug / 0 risk / 4 nit (G-1 Settings note in
  the old frame, G-2 `/alerts` without the viewer banner, G-3 kvartal wizard refusal / close and the journal / stock
  imports waited for every refetch, G-4 docs).
- NTF `79039938` (budget `981ce572`, app 764.4 → 764.6 KB): NT-34 .. NT-38 + G-4, tests `ntfGateNits.test.tsx` 10 (7
  red first), full vitest 4 745 passed / 1 failed (`land.test.tsx` RB-11, fixed with `holdRequests`, green in
  `scripts/parity/nt/out/ntf-green.txt`). Real backend run `ntf-real.txt`: no write sent.
- Backlog audit `docs/process/BACKLOG-2026-12-04.md` (55 rows: 32 done-but-marked-open, 7 superseded, 6 blocked, 8 open,
  2 not verified, per repo `progress.md`); plan statuses `0aa21247`; DOC2 R-9 / R-24 `c3d6045f`; Q701 .. Q703 filed
  `db41eb25`. New owner question Q703 (branch → `main`, Default b stay).
- TX0 map `98827076`: [[Machinery Logic]] and [[Machinery Fuel Logic]] (group TX, Texnika); proposed slices TX1 .. TX8
  and 13 proposed questions TX-Q1 .. Q13 (repo `progress.md`). The probe wrote on the real demo farm (machine «TX0
  MTZ-82», one service, tank «TX0 çən 2026-12-04», fuel moves YN-001 .. YN-005).
- Pages: [[Callout]], [[Finance]] (stale «Təchizatçını yaz» line fixed), [[Registry]], [[Alerts]], [[Orchards and Land]],
  [[Field Work]], [[Materials and Stock]], [[Agronomy]], [[Open Questions]] (Q639 row, Q702, Q703), [[index]].
- Push of NT / NTF: running at ingest time, result not seen by the ingest.
- NEXT: group TX (Texnika): inventories TX1 .. TX8, one question file `docs/questions/tx.md`, build, one group gate;
  Super Admin last, not started.

## [2026-12-04] ingest | group TX (Machinery / Texnika with «Yanacaq») built, gate passed

- Inventories TX1 .. TX4 `2bea94dc`, TX5 .. TX8 `786a0325` (rows 56 / 49 / 30 / 41 / 34 / 53 / 47 / 52); question file
  `docs/questions/tx.md` Q704 .. Q706 (all Default a, «Cavab:» empty); build brief `scripts/parity/tx/BUILD-BRIEF.md`.
- Slices (repo `progress.md`, `task_plan.md` «Phase TX»): TX1 `36324745` (budget `4000ecff`), TX2 `e89a9092`
  (`3d4cda60`), TX3 `6629902b` (`5a21f84c`), TX4 `51394120` (`54b9508b`), TX5 `bbd6458d` (`e06e6056`), TX6 `814a018e`
  (`0a46a919`), TX7 `16793a5b` (`323b1c2d`), TX8 `bd0effcf` (`3bb34d49`). Full vitest after TX8 314 files / 4919 tests;
  e2e by hand before round 1 42 / 42 (`scripts/parity/tx/out/tx-e2e.txt`). Real-backend writes on the demo farm by the
  builders (machine, service, delete, tank, YN-006 .. YN-009); none by the gate.
- Backend document 2 Part N machinery and fuel `513dbcac` (BR-140 .. BR-147; Super Admin renumbered Part O; open point
  `kassaBalance` vs document 1 `cashBalance`).
- Gate `docs/inventory/gates/tx-group.md`: round 1 (16:55 - 17:10, worker-medium) fail 2 bug / 0 risk / 5 nit (G-1
  literal «Kvartal» instead of the orchard term, Q132 b / Q128; G-2 text sort of the kvartal picker, P:11368); TXF
  `0814db92` (budget `71c6f473`, app 800.1 KB): G-1, G-2, G-4 return layout at 1280, G-7 machine form lazy (finance chunk
  244.4 → 237 / 245 KB); 5 tests seen red, full vitest 315 / 4924. Round 2 (17:38 - 17:50, worker-deep) **pass**, 0
  findings. Left as reported: G-3 (shared `SearchSelect` Tab, own slice), G-5, G-6.
- Real backend: every machinery / fuel read ok except the mock-only routes `GET /v1/machines/{id}/work-entries` (404,
  AN-372) and `POST /v1/fuel-moves/purchases/preview` (404, AN-375); `POST /v1/fuel-moves/counts/preview` also mock only
  (AN-376).
- New AN-369 .. AN-376. Pages: [[Machinery]] (new), [[Module Status]], [[API Needs]], [[Open Questions]] (Q704 .. Q706),
  [[index]] (module list, «Resume here»). Push of the group: running at ingest time, result not seen by the ingest.
- NEXT: the `SearchSelect` forward-Tab fix slice (TX G-3), then the backlog `docs/process/BACKLOG-2026-12-04.md`; Super
  Admin last by owner decision, not started.

## [2026-12-04] build | slice SS1 shared SearchSelect keyboard and click-away

- SS1 `4eeb4dab`: Tab / Shift+Tab with the list open closes it first; add row `tabIndex -1`, ArrowDown + Enter.
  Gate `docs/inventory/gates/ss1-searchselect-tab.md` round 1 (worker-medium, ~13 min) fail: G-1 bug, a click on another
  field with a list open was lost (sync blur close, Radix FocusScope focused the dialog); likely older than SS1.
- SS1F `b5ddd875` (budget `44848382`): blur close via `startTransition` (cause measured in `ss1f-cause-1280.txt`),
  G-3 / G-4. Round 2 (worker-deep, ~18 min) pass, 2 nits; G-6 (invisible add-row mark, opened by the r1 G-3 fix) fixed
  in the closeout `c7822a55` with one inset brand-600 ring; G-5 one-frame double list kept.
- Verify: pre-push vitest 317 / 4938, e2e 42 / 42, push `91ee0d27..80f5183d`. TX push `2bea94dc..184b4737` passed.
- Pages: [[SearchSelect]], [[index]] «Resume here». NEXT: group AM (audit rows the mock can carry).

## [2026-12-04] build | group AM audit rows the mock can carry + Texnika leftovers, gate passed

- Inventories AM1 .. AM5 and questions `docs/questions/am.md` Q707, Q708 (`381daf4f`; both «Cavab:» empty, built on
  Default a). `task_plan.md` «Phase AM».
- Slices: AM1 `f69fa28d` (budget `3a846bb1`) Kassa salary months + crew pay schedule chip, Owner only (audit F-3, F-4);
  AM2 `dbcc72d0` (`0e1195a6`) void cash check before the save + Maya «Tam qeydə bax» by source (M-18, Y-8); AM3
  `3567fdd6` (`e3bac15c`) «qeyddə köhnə ad» (F-7); AM4 `7d8e9e9e` (`49e07fe1`) lake tiles, page prop `lakeWater`
  (LND-32); AM5 `db8560f7` (`545d4c5a`) fuel tolerance setting live + Texnika alert kinds from the mock data
  (`fuel_recount_due` n-a). e2e by hand before round 1 42 / 42.
- Gate `docs/inventory/gates/am-group.md` round 1 (worker-medium, ~29 min) **pass**, 0 bug / 0 risk / 8 nit. G-1 (am.md
  decided line, Owner only) and G-7 (stale `SignalStrip.tsx` comment) fixed in `87445387`; G-5 (farm settings
  `onSettled` waited for every refetch) and G-8 (off carry «Tam qeydə bax» without a reason) in AMF `92368002`; G-3,
  G-4, G-6 kept as reported (G-2 evidence note).
- Backend document 2 Part P `242115b1` (BR-148 .. BR-152); BR-152 text corrected `0a79c98f` (backend sends ids only).
  New AN-377 .. AN-381, all open.
- Verify: pre-push vitest 324 files / 4994 tests, e2e 42 / 42, push `712c405c..87445387` (repo `progress.md`; the push
  output itself not re-read by the ingest).
- Pages: [[Finance]], [[Orchards and Land]], [[Machinery]], [[Registry]], [[Alerts]] («Changes 2026-12-04 (group AM)»
  each), [[Module Status]], [[API Needs]], [[Open Questions]] (Q707, Q708), [[index]] «Resume here».
- NEXT: the rest of `docs/process/BACKLOG-2026-12-04.md`: F2-05 shared ConfirmDialog frame (row 49), the live pass over
  the 26 «not verified» audit rows (row 50), AU5 gate nits G-11 / G-12 (row 51). Super Admin last by owner decision,
  not started.

## [2026-12-05] build | phase CF shared ConfirmDialog frame
- Audit F2-05 (backlog row 49): CF1a `068e5722` frames as the prototype (lot / shipment / card / lake / ziyan), CF1b
  `bef8ceea` app-only confirms 400 wide (Q709 a), Escape / outside-click rule (Q710 a), confirm focus return; CF1F
  `9fffd52f` gate fixes (G-1 stale focus fallback, G-4 field confirms stay open). Budget `4bb516e1` (app 803.7 KB).
- Gate `docs/inventory/gates/cf1-confirm-frame.md`: round 1 (medium) fail 1 risk + 4 nit ~26 min, round 2 (deep) pass
  1 doc nit ~16 min. Nits G-3, G-5 kept.
- Pages: [[ConfirmDialog]] «Changes 2026-12-05», [[index]] «Resume here».
- NEXT: backlog row 50 (live pass over the 26 «not verified» audit rows), row 51 (AU5 nits G-11 / G-12).

## [2026-12-05] build | backlog rows 50, 51, 54
- Row 50: 26 audit rows measured live at 1280 / 390 on both sides: AR-21 built, 25 open (FW-21 partly Q34, M-20 half
  OQ-2 c); `docs/inventory/drafts/av-not-verified-a.md`, `-b.md` with the smallest fix per row.
- Row 51: AU5 G-12 fixed `46920af4` (row under a resting pointer keeps its tint while typing, only with no mark); G-11
  kept, reason in the backlog row. [[Module Status]] Auth cell updated.
- Row 54: stale statuses `ac2adcab`.
- NEXT: group AV (fix the 25 open rows), question file first.

## [2026-12-05] build | group AV (the 25 open «not verified» audit rows), gate passed
- Questions `docs/questions/av.md` Q711 .. Q715 («Cavab:» empty, built on Default: Q711 a, Q712 a, Q713 a, Q714 b,
  Q715 a). Inventories `docs/inventory/drafts/av1-shell-fieldwork.md`, `av2-finance-income-expense.md`,
  `av3-finance-records-maya.md`, `av4-finance-part2.md`, `avf-gate-nits.md`.
- Slices: AV1 `05c1a191` (budget `9b8cf117`) shell nav rows AR-20, login column AR-22, journal actions column FW-18,
  FW-21 dose header + no-recommendation box (Q713), materials transfer card M-13; AV2 `7e411618` (`da0a580a`) income
  Ziyan chip, other-income grid, channel segment, PHI entry (Q715), due-late inputs, closed-season save (Q711), farm
  change keeps links; AV3 `50b47b55` (`b7212122`) fuel-stock «Təsvir», record detail without × (new [[Modal]]
  `closeButton`), sale debt lines, kassa sub text, movement «Bağla», card paddings, Maya button and filter colours; AV4
  `c63a5ce7` (`ea294a8f`) Ziyan machine price, lot payer prefill, value card 360 (Q712), lot card 85vh, closed load
  toast (Q714); AVF `a8709ff6` gate nits G-1 (lot card 880 at 1280 = audit F2-06), G-3 (mock machine prices), G-6
  (payer by name); docs `2540ae48`.
- Gate `docs/inventory/gates/av-group.md` round 1 (worker-medium, ~29 min) **pass**, 0 bug / 0 risk / 6 nit; G-1, G-3,
  G-6 fixed in AVF, G-2, G-4, G-5 kept.
- New AN-382 .. AN-384 / BR-153 .. BR-155, all open.
- Verify: full vitest 331 files / 5049 tests (`scripts/parity/av/out/avf-full-vitest.txt`), e2e 42 / 42 (builder
  `scripts/parity/av/out/e2e-pre-gate.txt`, read by the gate). The push was running at ingest time; its result was not
  seen by the ingest.
- Pages: [[Finance]], [[Field Work]], [[Materials and Stock]], [[Auth and Shell]], [[Machinery]] («Changes 2026-12-05»
  each), [[Modal]], [[Module Status]], [[API Needs]], [[Open Questions]] (Q711 .. Q715), [[index]] «Resume here».
- NEXT: AV follow-ups (lot card × the prototype lacks, 390 lot SORT column 46 vs 31; `task_plan.md`); backlog rows 52 /
  53 / 55 blocked on owner answers (Q685 / Q678 / Q679 / Q688, Q611, Q703).

## [2026-12-05] build | slice AVG (lot card head and sort table), gate passed

- Group AV pushed `889a19a3..2540ae48` (pre-push vitest 331 / 5049, e2e 42 / 42).
- AVG `2ab179f8`: lot card without the head ×, sort table without the 420 px min width; gate
  `docs/inventory/gates/avg-lot-card.md` round 1 pass (0 bug / 2 nit: chip 9 px low, sub line style), both fixed after
  it with a red-first test and a live re-measure equal to the prototype. e2e 42 / 42 before the gate. Page [[Finance]].
- Backlog rows 29 (15 questions all built) and 38 (DOC2 R-24 fixed, R-9 a proposal) closed as already done.
- NEXT: nothing unblocked: backlog 14, 37, 52, 53, 55 wait for the owner; Super Admin last, not started.

## [2026-12-06] build | group OA (owner answers 2026-12-06)

- The owner answered all 29 open questions of `docs/questions/owner-open-2026-12-05.md` (filed in each group file,
  `b3a750f6`). Changed from built: Q611 (rule), Q674 b, Q684 b, Q677 b, Q678 b, Q679 b, Q688 b, Q703 (Claude merges:
  `main` fast-forwarded to the branch after each verified push). New questions `docs/questions/oa.md` Q716 .. Q719.
  Plan `task_plan.md` «Phase OA - the owner's answers of 2026-12-06».
- Slices: OA1 `4029eacc` (budget `022ce972`) audit header orchard `farmId` on list + export (Q678 b), detail closes on
  Escape / outside click (Q679 b), «Modul» / «Əməliyyat» / «Yalnız rədd» filters (Q677 b); OA2 `1870350b` (`f7b57fd4`)
  dashboard «Verəcək» counts the party-less debt (Q674 b), Kassa one «Təchizatçısız» line per orchard (Q684 b); OA3
  `9d2ba9f8` (`1abbd180`) optional kvartal «— bütün bağ» (Q688 b); OA4 `0b38ff60` (`758be1b6`) role editor and every
  money reader by the Q611 rule, helper `seesMoneyWith`; OA5 `df75fce0` `lastDate` on the per-orchard lines. Docs
  `b89d86b3`, `040c337d`, `0ed54479`, `502b1e3d`, `2766b4a9`, `e43da43a`, `4c219cb1`; backend document 2 part Q
  `ebd3ef0e`, `107d1e83`.
- Gate `docs/inventory/gates/oa-group.md` round 1 (worker-medium, 21:29 - 21:57, ~28 min) **pass**, 0 bug / 0 risk / 4
  nit / 0 q; all 53 inventory rows walked, mock + real backend at 1280 / 390. Fixes OAF `ca047770` (G-1 mock `totalAll`
  per the `farmId` scope, BR-119 amended; G-2 unknown orchard line «—»), docs `521e2a13`, close `a1f75f57`. G-3 (lost
  finance-row mask test under the Q611 order) and G-4 (some pins green before the code) kept.
- BRs: BR-156 (AN-385 audit `operation` by word), BR-157 (AN-386 dashboard `payable.noParty`), BR-158 (AN-387
  `payableNoPartyByFarm` + `lastDate`, BR-118 too), BR-159 (AN-388 money = Finance rule, 422 `4.3-money-finance`),
  BR-119 amended. OD-X-1 / FF-X-5 superseded by Q611.
- Verify: slice tests red first (`scripts/parity/oa/out/oa*-red.txt`), OAF green 15 files / 416 tests
  (`oaf-green.txt`); full vitest after OA2 334 files / 5072 green, after OA5 5090 / 5091 (one fail
  `ds2DashboardSignals` DS2-18 «Davamiyyət tabeli» at 1153 ms, not an OA file; `oa5-full-vitest.txt`); e2e 42 / 42
  before the gate (`scripts/parity/oa/out/e2e-pre-gate.txt`). The push (pre-push full vitest + e2e) was running at ingest
  time; its result was not seen by the ingest.
- Backlog rows 52 / 53 / 55 done (`a1f75f57`).
- Open: Q716 (audit «Modul» names `tenure` / `platform`), Q717 (one close rule for every dialog; a = unsaved-changes
  guard on 34 Modal + 9 Drawer files, a big change), Q718 (audit operation filter on the real backend, Tövsiyəm b ≠
  Built a), Q719 («bütün bağ» on the card, Built a).
- Pages: [[Audit]], [[Finance]], [[Agronomy]], [[Registry]] («Changes 2026-12-06» each), [[Module Status]],
  [[API Needs]], [[Open Questions]], [[Decision Log]], [[index]] «Resume here».
- NEXT: wait for the owner on Q716 .. Q719 and the blocked backlog rows 14 and 37; Super Admin last, not started.

## [2026-12-07] build | phase OB: owner answers Q716 .. Q722

- Q716 b + a: audit `tenure` reads «Mülkiyyət / İcarə» (`a1873acd`); `platform` stays «Shoomla dəstək».
- Q718 b: real backend «Əməliyyat» filter offers one-code words only, sent as the code (`09115ce3`); BR-160 (audit code
  for every app write) in `docs/backend/w9/BACKEND_REQUESTS.md` and DOC2 Part Q.
- Q717 a + Q720 .. Q722 a: shared close rule in Modal / Drawer / ConfirmDialog / CatalogFormModal / ImportModal
  (`2c1e8a7e`); callers migrate in OB4 .. OB9. Q719 a was built in OA3.
- Old `scripts/parity` groups on branch `archive/parity-2026-12-07`; `out/` gitignored (`a28b6f98`).
- Verify: pre-push vitest 337 / 5113, e2e 42 / 42; `main` = `ad412055`.
- NEXT: Super Admin backend prep (DOC2 Part O, owner questions); OB4 .. OB9; owner sends backend document 1.

## [2026-12-07] build | group OB: one close rule for every dialog (Q717 a)

- Owner Q717 a with Q720 a (footer cancel asks too), Q721 a (drawers that keep their draft close at once), Q722 a
  (prefilled = start values) (`docs/questions/oa.md:46-121`). Rule in [[UI Patterns]] «Dialog close rule».
- Shared OB3 `2c1e8a7e` (`docs/inventory/drafts/ob3-close-shared.md`): `dirty` / `busy` on Modal / Drawer, `dirty` on
  ConfirmDialog / CatalogFormModal, `DialogClose`, `useCloseGuard`, ImportModal's own `dirty`; `useChanged`
  (`src/shared/lib/useChanged.ts`) for `useState` forms.
- Callers: OB4 registry `be0df259`, OB5 machinery + irrigation `dde03ecf`, OB6 materials + agronomy + farm-scope
  `e36efaac`, OB7 finance A `e0ce4836`, OB8 finance B `30d65f00`, OB9a field work + exports + audit `71360b95`, OB9b
  plantings + land `eb6a0029`; legacy `dismissible` / `closeOnEscape` removed `0561214f` (inventories
  `docs/inventory/drafts/ob4-*.md` .. `ob9b-*.md`; `task_plan.md` Phase OB).
- Verify: full vitest 350 files / 5265 tests after the removal (`ob9b-plantings-land-legacy.md` Result); e2e 42 / 42
  as reported by the builder (no output file read by this ingest).
- Wiki lines corrected (were «Escape / outside click keep it»): [[Audit]] detail, [[Machinery]] forms, [[Materials and
  Stock]] tara delete / stocktake / transfer / bulk price, [[Orchards and Land]] kvartal wizard, [[Plantings and
  Seasons]] close season, [[Registry]] party delete / import / role form, [[Finance]] Ziyan dialog / salary modal;
  components [[Modal]], [[Drawer]], [[ConfirmDialog]], [[ImportModal]]; [[Module Status]].
- Group gate round 1 pending (running at ingest time; result not seen).

## [2026-12-07] decision | backend documents 2 and 3

- Document 2 `docs/backend/DOC2-2026-12.md` final, ready to send: Super Admin moved out to document 3 (`02db230e`); the
  backend-developer read `docs/backend/DOC2-review-2026-12-07.md` (29 findings, 5 blocking) resolved in `a5db0aa3`;
  BR-179 (Q616 b, Gəlir cost of sold = Σ varieties' `costOfSold`) and BR-180 (Q589 a, system role name refused) in
  `ccabad9f`.
- Document 3 Super Admin `docs/backend/DOC3-2026-12.md` (BR-161 .. BR-178, `1f854b8a`), owner questions
  `docs/questions/sa.md` Q723 .. Q727, answers in `ccabad9f`. No Super Admin screen built ([[Module Status]]).

## [2026-12-07] decision | owner answers 2026-12-07

- Owner: «q724-a / qalanlari hamisi tovsiyyene uygun» (`docs/questions/sa.md:174`): Q724 a (a third organisation status
  TRIAL, `sa.md:44`); every other open question = its Tövsiyəm: Q723 c, Q725 a, Q726 a, Q727 c, Q728 a and the open
  `MORNING_QUESTIONS.md` ones (Q586 .. Q673) (`ccabad9f`).
- The answers that change built code → `task_plan.md` Phase OC: OC1 Q604 b salary row days, OC2 Q616 b Gəlir cost of
  sold, OC3 Q617 b PHI reason box on 422, OC4 Q673 b chart decimals, OC5 Q667 b chart card without money, OC6 Q728 a
  mock spray rule by `systemKey`, OC7 Q589 a role name 60 / system name refused. All pending.

## [2026-12-07] gate | OB group gate

- Round 1 (worker-medium, 10 min) fail: G-1 / G-2 Escape in an open list asked or closed the dialog (owner OQ-32 a), G-3
  PurchaseDrawer lost typed fields on close (Q721 premise wrong there), G-4 busy test helpers blind, G-5 nit. Fixes
  `b9a8c287` `7a2f6c78` (shared `openList.ts`, Q729 b, `src/test/closeAttempts.ts`). Round 2 (worker-deep, 16 min) pass
  `4a19ddf9`, nits R2-1 / G-5. Pushed `801fff98..4a19ddf9` (vitest 351 / 5270, e2e 42 / 42), `main` fast-forwarded.

## [2026-12-10] build | AGV: independent check of the Antigravity work of 2026-12-08 (closed)

- Audit `docs/audit/antigravity-2026-12-08.md` (+ `parts/agv-oc.md`, `parts/agv-sa.md`): OC 3 bug / 13 risk, SA 7 bug /
  17 risk; no inventory / gate for OC and SA; review claims without artifact; DOC3 D-1 / D-2 against the prototype.
- Checks before fixes: static green; vitest 5288 / 1 failed (uncommitted `farmSettings.ts`, kept as
  `docs/audit/kept/farmSettings-shared-cache.patch`); e2e 46 / 46. Before gates: vitest 362 / 5351, e2e 46 / 46.
- Fixes: OC `343e865e` `46e53335`; SA A `3b8f1ecb`..`d3bc3d3b` (SA-46: a 401 in a support session sent the admin
  to the customer `/login`), B1 `eac8a5a2`..`ea71adc1`, B2 `c90951ba`..`cbc53dff`; inventories `docs/inventory/drafts/sa-*.md`,
  `oc-owner-answers.md`.
- Gates r1 (worker-medium): OC fail 1 risk (17 min), SA-A fail 4 risk (25 min), SA-B pass 12 nit (10 min). Risk fixes
  `06c99410` `c27888cf`. Owner: Q730 a, Q732 a, Q733 1a 2a 3a 4a (licence by bank transfer, Phase LIC).
- Nits: SA-A G-5 .. G-18 `3520f413` `b852f2ec` `7ac62b57` (journal action words and tone pills, crop table headers with
  units, «A — auditli», «Tarixçə», pager «0» on empty lists, export «Detal»; LI-8 sort deferred Q733); SA-B G-1 .. G-12
  `7a1427f8` `44a7a932` `e4d67ba9` (status reason a 44 px input, dialogs 540 px with a sub line and the footer at the
  end, tabs 13 px, head buttons one row at 1280, history 60 rows, note errors as toasts; licence dialog parts deferred
  Q733). Full vitest 5379 / 5380 (one full-run race, fixed `e150b3a6`), e2e 46 / 46.
- Round 2 (worker-deep, brief `scripts/parity/gates/agv/R2-BRIEF.md`): OC pass 3 nit (11 min); SA-A fail 1 risk
  (R2-1: customer-panel extend / end rows read like platform ones), 3 nit (22 min). Closeout `eb171af6` `755b780c`:
  diff `via: CUSTOMER_PANEL` -> «· müştəri panelindən» / «N dəq · müştəri panelindən bitirildi» (FMS P:7567, P:7570, DOC3
  BR-162 / BR-184), licence use «55% dolu», salary dialog keeps its month over a close (P:12051).
  `sa-a-group.closeout.md`, `oc-owner-answers.closeout.md` Result: closed; inventories Status: complete in drafts/
  (screen ids, as OB / FF) `e1141f21`.
- Docs: LIC1 DOC3 licence by bank transfer `4b28ac7b` `b65e6212` (owner Q734 .. Q739); DOC3 not ready before LIC2, Q740 /
  Q741 and a backend read of the new part. Backend objection OD-x-3: owner Q742 b re-confirms BR-159; per-user
  permission override Q743 a / Q744 a -> DOC2 BR-185 `0835a750` `69f78527` (Phase UPR). DOC2 ready to send.

## [2026-12-10] build | UPR2 per-user permission override
- Registry users: «Fərdi icazələr» per user and farm (owner Q743 a, Q744 a, Q745 a), «roldan fərqli» pill, «Rola qaytar»; DOC2 BR-185.
- Commits `e155bc3d` `eec8c56d` `54c835dd` (build), `6e4bc644` `d0793a55` `5c6c610c` (round 1 fixes), `4f1c6df9` (closeout G-7).
- Gate `docs/inventory/gates/upr2-user-override.md` r1 fail 1 bug / 4 nit (19 min, medium), r2 fail 1 bug / 2 nit (12 min, deep); closeout Result: closed.
- Verify: pre-push vitest 5417 / 5417, e2e 46 / 46; pushed `16b9c1ba`.
- Owner token budget rules (repo CLAUDE.md «Token budget»): r2 only after bug / risk, 60-call agents, medium builders, summary-only output, one gate per group.

## [2026-12-11] build | LIC2 licence by bank transfer
- [[Super Admin]]: payment records (record / void with reason), paid-until, farm limit − / + stepper, «Lisenziya» page by paid-until with five KPIs and «Ödəniş» / «Limit» row buttons, İcmal «Bu ay daxil olan», customers sort / column / CSV, alerts PAYMENT_OVERDUE / PAYMENT_DUE / NO_PAYMENT / TRIAL_* (7-day window), status dialog `trialUntil` + trial extension, journal words, customer journal rows under «Bütün bağlar» (Q678 b). Plan fields removed. Owner Q733 .. Q739, Q746 .. Q749 defaults a; Q740 / Q741 open (defaults b / a).
- Commits `5fa4019b` .. `fabadc39` (LIC2a1 .. c3, budget raises), `104f3053` (old SA rows), `f1155c21` (r1 fixes), `d5ce7255` `5a4b5107` (closeout).
- Gate `docs/inventory/gates/lic2-group.md` r1 (medium, three parts, ~15 min) fail 1 bug C-1 (mock UTC «today») / 1 risk A-1 (shared Modal frame) / 18 nit; r2 (medium, ~13 min) pass; `lic2-group.closeout.md` Result: closed. Kept nits: shared Modal frame 350 / 302 at 390, B-6 İcmal grid backlog, B-7 CSV button height.
- Verify: pre-push vitest 5532 / 5532 (376 files), e2e 46 / 46 (`scripts/parity/lic/out/lic2-push.txt`). API need AN-389 (`trialDaysLeft`).

## [2026-12-11] decision | DOC3 revised after backend read (3 blocking, 13 minor)
- `docs/backend/DOC3-review-2026-12-11.md`: 16 findings L-1 .. L-16 (blocking L-1 .. L-3: `lic` row `operation`, void diff shape, organisation row and Q741). All applied to `docs/backend/DOC3-2026-12.md` (several as Proposal) and the matching `BACKEND_REQUESTS.md` BRs, except L-15 (moved to `task_plan.md` Phase LIC «LIC3 mock contract alignment», pending) and L-16 (one line in DOC2 BR-185). Commit `fcdcc150`.
- Next: owner reviews and sends DOC2 + DOC3 (Q740 / Q741 open), then LIC3.

## [2026-12-11] build | LIC3 mock contract, LIC4 leftovers, owner Q740 b / Q741 b
- LIC3 `7e5dfb04` (budget `f4e3f3c4`): the platform mock follows DOC3 (payment entity id, status organisation row, reason 5 .. 500, BR-165 export columns, 13 `contractDrift` route entries).
- LIC4 `0387df6d`: audit export fallback name `shoomla-platforma-auditi.csv`; İcmal KPI grid as the prototype (P:89 auto-fit minmax 150, 6 + 1 cards at 1280, 2 columns at 390). Root cause: `sm` stays rem-based while md / lg / xl are px, so `sm:` rules come after `lg:` in the CSS and win; no other element mixes `sm:` with `md:` / `lg:` today (grep 2026-12-11), latent only.
- Owner 2026-12-11: Q740 b (İcmal money card, already built), Q741 b (payment records only in the platform journal): `ad50d6e2` removes the customer `/audit` and profile «Aktivlik» payment rows, DOC3 BR-170 revised `f5f7759c`.
- Verify: pre-push vitest 5557 / 5557 (379 files), e2e 46 / 46; main at `f5f7759c`.
- Next: owner sends DOC2 + DOC3 (no open questions left); frontend reads `trialDaysLeft` once the backend adds it (AN-389).

## [2026-12-20] build | Phase CR clickable rows (owner bug)
- Bug: «Bağlar & Torpaq» ledger row opened only from its name. Fix `f424688d` (stretched name link), G-6 `38dd7e81`.
- Audit of every prototype list with a row / card `onClick` (4 agents, live `page.mouse.click` on a non-name point): land 13 ok, fin 12 ok / 1 gap, ops 11 ok, reg 12 ok / 1 gap. Gaps fixed `1405f143`: catalogue phone card (P:2833), Kassa receivable row (P:2120).
- Gate `docs/inventory/gates/clickable-rows.md`: r1 fail (0 bug, 2 risk = missing inventory rows, 5 nit), r2 pass. New owner question Q750 (losses card cursor, default a, built a).
- Lesson: «row is clickable» is not «row has a link»; stretched links need real hit testing (e2e), jsdom cannot see them.

## [2026-12-20] build | Phase LT less text: LT1 sidebar groups, LT2 dashboard
- Owner design review: style frozen (font, colours, radius); surplus captions go, needed ones into a click «i» (InfoTip). Memory `style-frozen-less-text`, findings Phase LT.
- LT1 `09eeaa00`: three nav group heads, 3px brand side bar, no alerts counter; Q751 (two «Sistem» heads, default a).
- LT2 `6805a7dd` (+ budget `e038258f`): dashboard subs into «i», off signals one muted line, year cards 4 in a row at xl.
- Gate `docs/inventory/gates/lt-group.md` r1 pass (0 bug, 0 risk, 3 nit, 1 q, 9 min); closeout fixed G-1, G-2.
- Owner 2026-12-20: no parity gate for the text-only LT3+ screens (own live check + owner screenshots); a new interactive element brings a gate back.
- Next: LT3 finance (draft `docs/inventory/drafts/lt3-finance-text.md`, 55 rows; LT3a Kassa first).

## [2026-12-21] build | Phase LT less text across the whole app
- Owner 2026-12-20: «don't wait for my approval, clean the surplus words everywhere»; no gate, no screenshots for text-only screens (findings Phase LT).
- Done per module (one builder each, brief `scripts/parity/lt/BUILD-BRIEF.md`, fate table `docs/inventory/drafts/lt-<module>.md`): finance (Gəlir by hand after the owner's screenshot: no Ziyan line, season tables -> one line per sold variety with its margin), land, plantings, field work, agronomy, irrigation, machinery, materials, registry, alerts, audit, login / exports, platform.
- Rule applied: page subtitles and usage instructions removed; rules and formulas into the click «i» (`InfoTip`, `PageHeader info`); numbers, warnings asking for action, empty states, form hints, permission notices stay.
- Fixes on the way: InfoTip 8 px from the screen edge (`1561ccae`); e2e modules smoke spec timeout 60 s (`d7354f12`); two registry tests skip the nav group heads.
- Left: dialogs / drawers beyond their description lines; platform KPI sub lines; two land issues seen (390 lone KPI card, empty orchard ownership 0 % / 100 %), findings Phase LT.

## [2026-12-21] build | Phase LT5 less text in dialogs and drawers
- Owner: «davam, təsdiq gözləmə». One worker-medium builder per group (brief `scripts/parity/lt/DIALOG-BRIEF.md`): finance `a02eaacc`, ops (land, plantings, field work, agronomy, irrigation) `99ebf89b`, stock (machinery, materials) `3df57eeb`, system (registry, settings, platform, alerts, audit + platform KPI sub lines) `5d0522e8`.
- Bug found: InfoTip panel z-40 sat under Modal (z-60) / Drawer (z-50); now z-70. Live checks now test `elementFromPoint`, 12 / 12 finance + ops «i» on top.
- Land fix `ac4652bd`: no area = tenure split «—» (mock, BR-186); 5th KPI card col-span-2 at phone width.
- Pushed `e4ec65f7`, pre-push vitest 5647 / 5647, e2e 48 / 48. Open: Q751.

## [2026-12-24] ingest | Phase BS: the frontend on the finished backend
- Code complete on `feat/backend-sync` (`c502dd91` .. `e1b8ff5c`), backend `main` `509b7def`: 17 slices (tables in repo `docs/backend/sync-2026-12/`),
  five code reviews, ten scenario specs (`npm run e2e:backend`), security review, `npm run dev` on the real backend (Q753 a).
- Verify: last recorded full vitest 5892 / 5892 in 419 files at the wave 4 merge `0dc15c24` (repo `BACKEND_SYNC_PLAN.md` BS3), before the
  last slices and fixes. The full check of the final code was running at this ingest, its result is not known here. Not pushed.
- Pages: every module page («Backend sync»), [[Real Backend]] rewritten, [[Module Status]], [[API Needs]] (status section),
  [[Decision Log]] section 13 (Q752 .. Q762), [[Open Questions]], [[Roles and Permissions]] section 0, run commands in
  [[Start Here]], [[Frontend Overview]], [[Code Conventions]], [[Working Rules]].
- Corrected: money = the `/me` toggle alone (`seesMoneyWith` is gone), no fold of recommendations into the note, no platform refresh
  call, planting delete works, audit search / sort / export and dashboard fields are live, lake rights follow the Registry level.
- Open: Q762 and three design answers (owner); BI-16, BI-2, BI-4, BI-5, BI-20 (backend team).

## [2026-12-25] build | Q762 a: tara type stays empty when the picked orchard has none of that name
- `TaraReceiptForm`, `TaraCountForm`; two tests red first, a new step in `live-c2.mjs` passed on the real backend. Pages: [[Materials and Stock]],
  [[Decision Log]], [[Open Questions]], [[index]].
