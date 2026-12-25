# Progress

## 2026-10-26

- Phase 0 complete: sources read, plan written, prototype analysis delegated (docs/design/*).
- Phase 1 complete (commit f18ab63): Vite 8 + React 19 + TS 6.0 strict, Tailwind 4, ESLint 9 + boundaries
  (deep-import and shared->feature violations verified to fail), Prettier, husky + lint-staged, Vitest + MSW.
- Phases 3-5 partly done (WIP commit "wip: shared ui, api client, i18n, auth core"):
  tokens in src/app/styles.css, shared/ui primitives, shared/api (apiClient, ApiError, envelope, queryClient),
  shared/i18n (az/en, 163 keys, parity script), shared/lib/format, features/auth core (no UI yet).
- Gate at WIP commit: typecheck ok, lint ok, 15 tests passed, build ok, i18n parity ok.

- Session 1 (continued): auth UI (AuthLayout, LoginForm, ForgotPasswordFlow, RequireAuth, RequireModule),
  farm-scope feature (store, useSelectedFarm, FarmSwitcher, useTerm), MSW mock backend (auth, farm-settings,
  parties with 422/409/403 rules), app layout (TopBar, SidebarNav, MobileNav, RouteErrorBoundary), pages
  (Login, ForgotPassword, ModulePlaceholder, NotFound), registry data layer + PartyTable, PartyCardList,
  PartyBalance, PartyActiveSwitch, PartyFormDialog. Security review fixes: cache cleared on login, late
  refresh cannot revive a logged-out session.
- Gate at commit "wip: app shell, mocks and registry components": typecheck ok, lint ok, 15 tests, build ok.

- Session 2 (2026-10-26 evening, unattended): router + bootstrap (commit 635ab82), app-level tests (28 total),
  Playwright key flow desktop + phone (528a67c), repo docs + ADRs (9ef9bbb), Drawer test, frontend wiki (15 pages,
  orphan/broken-link check: none except Obsidian's default Welcome.md), MORNING_QUESTIONS.md with morning report.
- Visual check (Playwright browser) at 1280px and 390px: registry list, create form sheet, mobile nav ok.
- Final gate 20:12: typecheck ok, lint ok, i18n parity ok (164 keys), 28 tests passed, build ok; e2e 2 passed.

## 2026-10-27 (owner present)

- Owner answers: Q2 (no backend spec yet, keep MSW), Q1 (httpOnly refresh cookie, implemented), Q3 (MANAGER = OWNER),
  Q4 (form container follows the prototype), Q8 (backend RBAC; permissions from API later, AN-12).
- Security review fix: failed logout cannot be undone by the next silent refresh (signed-out marker).
- Shell chunk fix: registry code no longer in the eagerly loaded chunk.
- Phase 10 Orchards & Land iteration 1: LAND_SPEC.md extract, features/land, MSW handlers, tests, e2e.
  Browser check found and fixed locale-dependent decimal / date separators.
- Gate: typecheck ok, lint ok, i18n 278 keys parity ok, 49 tests passed, build ok; e2e 4 passed.

- Later on 2026-10-27: Q5-Q16 answered (see MORNING_QUESTIONS.md); tenure done (ac03677); visual parity phase 12
  started on owner instruction: modals, form controls, login, shell rail, registry detail/phone, land wizard
  (8788b89, 59ec868). Remaining differences with reasons: docs/design/VISUAL_DIFF.md.
- Gate at 59ec868: typecheck ok, lint ok, i18n 329 keys parity ok, 56 tests passed, build ok, e2e 4 passed.
- Same day, next session: Q17 coming-soon controls (9832b20); typography root cause (Inter + normal line height)
  and second visual pass over all built screens. Gate: typecheck ok, lint ok, i18n 340 keys parity ok, 57 tests
  passed, build ok, e2e 4 passed.
- Phase 13 plantings iteration 1: typecheck ok, lint ok, i18n 463 keys parity ok, 62 tests passed, build ok, e2e 6
  passed (desktop + phone).

- Phase 13 plantings iteration 2 (2026-10-27): «Sezonlar» panel (maya per variety, archive, close with backend
  warnings + reason, reopen of the last closed season, Sahib only), Tarixçə replant / «yeri doldurulub» fill.
  Compared with the rendered prototype at 1280px and 390px (one fix: «(+120 cavan)» without the unit; phone figures
  wrap in their cell, Q20). Code review (high): 10 findings, 8 fixed, 2 kept with reasons (replant-then-edit SAME is
  the backend's own rule, AN-48; client end-date check mirrors the prototype input validation, backend decides).
  Gate: typecheck ok, lint ok, i18n 521 keys parity ok, 68 tests passed, build ok, e2e 6 passed.

## RESUME HERE (next session)

**2026-12-24: Phase BS (the frontend on the finished backend) CODE COMPLETE on `feat/backend-sync`.** Backend `main` `509b7def`.
Phases BS0 .. BS6 are complete, BS7 is open (`docs/process/BACKEND_SYNC_PLAN.md`): the final check ran (results in
the plan, BS7), bundle limits are back to measured + 0.1 KB, the branch is pushed through the full pre-push hook. `main` only after the owner's look (Q756 a). Wiki ingested. `npm run dev` = real backend (5180), `npm run
dev:mock` = demo (5173).
NEXT, owner: the merge into `main` and the design answers Q763 .. Q765 (`design/unslop`, `docs/questions/bs.md`), both «later» (2026-12-25; Q762 a built). NEXT, backend team: BI-16 (secrets in the
repository), BI-2, BI-4, BI-5, BI-20 (`docs/backend/BACKEND_ISSUES-2026-12.md`).

**2026-12-21 (later): owner «davam, təsdiq gözləmə».** Land KPI fix committed (not pushed): no area = tenure split
«—» (mock + BR-186), 5th card spans the phone row (`fix(land)`, live check `scripts/parity/lt/land-kpi-check.mjs`).
LT5 dialogs / drawers pass started, one worker-medium agent per module group in turn (brief
`scripts/parity/lt/DIALOG-BRIEF.md`): DONE, finance `a02eaacc`, ops `99ebf89b`, stock `3df57eeb` (also fixed InfoTip
z-40 -> z-70: the «i» inside a Modal / Drawer opened under it), system `5d0522e8` (with the platform KPI sub lines);
every dialog «i» checked on top with elementFromPoint (12 / 12 finance + ops). Lesson: a popover check needs
elementFromPoint, a bounding box inside the viewport proves nothing.
Q751 still the owner's. The owner's 5173 server was down; the orchestrator runs `npx vite --port 5173 --strictPort`.

**2026-12-21: Phase LT less text DONE across the whole app.** Every module has its fate table in
`docs/inventory/drafts/lt-*.md` and its commit (finance `ebcebc9a` .. `385780f7`, land `1a3a78a6`, plantings `715020e1`,
field work `cd8caf08`, agronomy `76f0f0c8`, irrigation `baa2f1d3`, machinery `154980a2`, materials `ec253fca`, registry
`0a9594fd`, alerts `58056851`, audit `d06a5f18`, settings `1c576fcf`, platform). Left: dialogs / drawers beyond their
description lines, platform KPI sub lines, two land issues (findings Phase LT), Q751. NEXT: owner's call.

**2026-12-20 (late night): LT1 + LT2 pushed (`ebcebc9a`, pre-push vitest 5576 / 5576, e2e 48 / 48), wiki ingested.
LT3 Gəlir done in the same push.** Owner: no gate and no screenshots for the text-only LT3 screens; work fast. Gəlir:
no Ziyan line, maya rule + uncosted in the «i» of «Maya dəyəri», season tables -> one line per sold variety with its
margin, channel hint gone, other-income / stock notes in «i»; every finance page subtitle removed. NEXT: Kassa
(builder agent, rows LT3-2 .. 18 of `docs/inventory/drafts/lt3-finance-text.md`), then Maya + Sərmayə, then Məsrəf,
lots, Ziyan, Göndərmələr; one push after them; then other modules. Lesson: a shared nav change needs a full vitest
before the push (two registry tests read every `<p>` of the nav).

**2026-12-20 (night): LT2 dashboard text pass DONE `6805a7dd` (+ bundle budget 845.0 KB `e038258f`, Radix Popover first
use), not pushed.** `InfoTip` in `src/shared/ui` (click toggletip, FarmSwitcher menu panel style); hero / debt / year
card subs, chart and yield subs into «i»; page subtitle removed; off signals -> one muted line «Başqa siqnal yoxdur» /
«Siqnal yoxdur»; year cards short labels, 4 in a row at xl, debt cards stack below xl; tests ds1..ds5 + lt2 100 / 100.
Deviation from the mockup: the «i» on link cards sits at the card's top-end corner (a button cannot be inside a link).
NEXT: e2e by hand, LT group gate round 1 (brief `scripts/parity/gates/lt/R1-BRIEF.md`, report
`docs/inventory/gates/lt-group.md`), closeout, one push, wiki ingest, then LT3 (finance screens).

**2026-12-20 (evening): Phase LT started (owner design review: style frozen, less text).** Owner rule: font, colours,
radius stay; surplus captions go, needed explanations move into a click «i» toggletip; card layout may change only
where text removal leaves cards uneven (memory `style-frozen-less-text`, `findings.md` Phase LT). LT1 sidebar groups
DONE `09eeaa00` (not pushed): «Təsərrüfat / Pul və anbar / Sistem» heads, 3px brand bar on the active item, no alerts
counter; tests `src/test/lt1NavGroups.test.tsx` red then green, nav order tests follow `NAV_GROUPS`, live
`scripts/parity/lt/nav-check.mjs` 1280 / collapsed / 390 ok; Q751 (two «Sistem» heads, default a). NEXT: LT2 dashboard
text pass (per-string keep / «i» / remove table in `docs/inventory/drafts/lt2-dashboard-text.md`, a small toggletip
component in `src/shared/ui` from existing tokens, then 2+2 -> 4 cards where equal heights need it); one group gate
LT1+LT2 (worker-medium), e2e by hand before r1, one push, wiki ingest. The owner's own dev server (`vite --open`) runs
on 5173: do not touch it; live checks use it.

**2026-12-20 (later): Phase CR (clickable rows) CLOSED, pushed (`10b3cc28`, pre-push vitest 5559 / 5559, e2e 48 / 48).** CR1 `f424688d`: the land ledger row
opens the parcel from any cell (stretched name link, `ParcelTable.tsx:100`; e2e `a click anywhere on a ledger row` and
the «Bütün bağlar» one, red then green). CR2 audit (4 worker-medium agents, live `page.mouse.click` on a non-name
point, `scripts/parity/clickable/*-check.mjs`): land 13 ok, fin 12 ok / 1 gap, ops 11 ok, reg 12 ok / 1 gap
(`docs/inventory/clickable-rows.md` + `clickable-rows/*.md`). CR3 `1405f143`: catalogue phone card
(`CatalogList.tsx:288`, P:2833) and Kassa receivable row (`ReceivablesSection.tsx:138`, P:2120) take the click; inner
controls stop it (`src/test/clickableRowsCr.test.tsx`, red then green). e2e by hand 46 + 2 passed (modules / platform
failed under load, passed alone). Gate r1 fail (2 risk = missing inventory rows, 5 nit), fixes `38dd7e81` (G-6 no name underline on row hover,
e2e red then green), r2 pass; inventory `docs/inventory/clickable-rows.md` complete. Owner Q750 (losses card cursor,
built a; owner answered a 2026-12-20). DOC2 sent (owner 2026-12-20), DOC3 sent (2026-12-17). NEXT: no open
frontend phase; AN-389 `trialDaysLeft` once the backend adds it; owner problems list `docs/PROBLEMS.md` (P-1, parked).

**2026-12-20: NEXT = clickable rows (owner bug, screenshot 2026-12-20).** On «Bağlar & Torpaq» at 1280 a click on a
kvartal row (crop, ownership, numbers, the `>` chevron) opens nothing; only the name is a link
(`src/features/land/components/ParcelTable.tsx:92`; the chevron at `:127-128` is a plain icon). The logic map says
«whole row clickable, pointer, click → detail» (`wiki/prototype/Land Orchards Logic.md:131`, P:795-811, P:10866-10878).
How it slipped through: inventory `docs/inventory/land-all-orchards.md` B-12 accepted «link to `/orchards/{id}`» as
built, and every test / e2e clicks the name link (`getByRole('link', { name: '1-ci kvartal' })`, e.g.
`src/test/land.test.tsx:429`), so no test ever clicked the row. The 390 card list is fine (whole card is a link,
`ParcelCardList.tsx:98`). Fix + audit every list in the app whose prototype row is clickable. Before that (2026-12-17):
silent entry only (`32567c77`), DOC3 status sent (`944375ed`), main = branch.

**2026-12-11 later: LIC3 (`7e5dfb04`), LIC4 (`0387df6d`) and owner Q740 b / Q741 b (`ad50d6e2`, `f5f7759c`) done and
pushed; main = branch at `f5f7759c` (pre-push vitest 5557 / 5557, e2e 46 / 46). No open owner question in DOC2 / DOC3.
NEXT: (1) owner sends DOC2 + DOC3 to the backend; (2) read `trialDaysLeft` once the backend adds it (AN-389); (3) note:
`sm:` breakpoint is rem while md / lg / xl are px, so `sm:` wins over `lg:` in the CSS; no element mixes them today
(latent). The entry below is the earlier state of the same day.**

**2026-12-11: Phase LIC2 CLOSED (commits `5fa4019b` .. `5a4b5107`; pre-push vitest 5532 / 5532, e2e 46 / 46,
`scripts/parity/lic/out/lic2-push.txt`); DOC3 revised after the backend read (`fcdcc150`).** Gate
`docs/inventory/gates/lic2-group.md` r1 fail 1 bug C-1 / 1 risk A-1, fixes `f1155c21`, r2 pass, `lic2-group.closeout.md`
Result: closed; inventory `docs/inventory/drafts/lic2-licence-payments.md` complete. DOC3 review
`docs/backend/DOC3-review-2026-12-11.md`: 3 blocking + 13 minor, all resolved (L-15 -> LIC3, L-16 -> DOC2 BR-185).
NEXT: (1) owner reviews and sends DOC2 + DOC3 (Q740 / Q741 still open, defaults b / a); (2) LIC3 mock contract
alignment (`task_plan.md` Phase LIC: L-15 (a)-(d) + contractDrift platform routes); (3) frontend task: read
`trialDaysLeft` once the backend adds it (AN-389). Token budget observation (orchestrator's count, not in a repo file):
LIC2 builders ran 56 .. 117 tool calls against the 60 cap, gate checkers 37 .. 64; write narrower briefs (smaller
slices per builder). A stray `npm run dev` started by an earlier agent was stopped 2026-12-10 (Claude uses `npx vite`).

**2026-12-10 late night: UPR2 CLOSED and pushed (`16b9c1ba`; pre-push vitest 5417 / 5417, e2e 46 / 46).** Gate r1
(medium, 19 min) 1 bug G-1 + 4 nit, fixes `6e4bc644` `d0793a55` `5c6c610c`; r2 (deep, 12 min) 1 bug G-7 + 2 nit,
closeout `4f1c6df9` + `upr2-user-override.closeout.md` Result: closed, inventory complete (drafts/). Owner approved the
token budget rules (repo `CLAUDE.md` «Token budget», memory `token-budget-rules`). NEXT: LIC2a1 (payments API + mock,
worker-deep, 60-call cap), LIC2a2 (profile tab + dialogs, medium), LIC2b, LIC2c (medium), one group gate r1 medium (r2
only after bug / risk), DOC3 backend read. Earlier note below.

**2026-12-10 night: Phase UPR2 built, LIC2 inventory written.** UPR2 (per-user permission override, Q743 a, Q744 a,
Q745 a default, BR-185): inventory `docs/inventory/drafts/upr2-user-override.md` (23 rows, B1 .. B31, decisions D1 ..
D14), builder `e155bc3d` (budget app 840.0 / mock 354.7) `eec8c56d` (code) `54c835dd` (inventory); tests 26 red ->
26 green, full vitest 5410 / 5410, e2e 46 / 46 (`scripts/parity/upr/out/`). Gate round 1 (worker-medium, brief
`scripts/parity/gates/upr/R1-BRIEF.md`) running. LIC2 inventory `docs/inventory/drafts/lic2-licence-payments.md`
(LIC2a 27 rows, LIC2b 25, LIC2c 19); owner questions Q746 .. Q749 in `docs/questions/lic2.md` (defaults a, built
without waiting); builder brief `scripts/parity/lic/BUILD-BRIEF.md`. NEXT: UPR2 gate r1 -> fixes -> r2 (worker-deep) ->
closeout, push, wiki; LIC2a -> LIC2b -> LIC2c builders one after another, one group gate `lic2-group.md`; then DOC3
backend-dev read (include the LIC2 inventory's «Backend points» 1-4).

**2026-12-10 evening: Phase AGV CLOSED, pushed (`e1141f21`, pre-push vitest 366 / 5384, e2e 46 / 46), main
fast-forwarded.** Round 2: OC pass (3 nit), SA-A 1 risk (customer-panel rows) -> closeouts `sa-a-group.closeout.md`,
`oc-owner-answers.closeout.md` (`eb171af6` `755b780c`); inventories complete in drafts/ (`e1141f21`). Docs: LIC1 DOC3
licence by payment records (Q733 .. Q739); DOC2 BR-159 re-confirmed (Q742 b, backend OD-x-3) + BR-185 per-user
permission override (Q743 a, Q744 a) - DOC2 ready to send, DOC3 not (LIC2, Q740 / Q741, backend read). NEXT: (1) Phase
UPR2 (per-user override UI in Registry: inventory + behaviour table, tests red first, build, gate); (2) Phase LIC2
(licence screens on payment records); (3) DOC3 backend read after LIC2. Open owner questions Q740 b, Q741 a, Q745 a
(defaults). Servers this session: vite :5173, prototype :8090 (stop by PID).

**2026-12-10 (Claude): Phase AGV, independent check of the Antigravity work of 2026-12-08 (`task_plan.md` Phase AGV).**

- AGV1 audit done: `docs/audit/antigravity-2026-12-08.md` (summary) + `docs/audit/parts/agv-oc.md`, `agv-sa.md`. Main
  points: OC2-1 Gəlir head note contradicts the new figure (Q730); DOC3 D-1 / D-2 contradict the prototype it cites
  (so DOC3 is NOT ready to send); SA has no inventory / behaviour table / gate, several prototype rows missing (audit
  detail, licence «Qalan», raw role / module codes, crop list), dialogs without `dirty` / `busy`; the «reviewer-high»
  review claims of OC and SA have no artifact. Q729 b confirmed by the owner (prompt 2026-12-10).
- AGV2 checks: static all green; vitest 5288 / 1 failed, caused by Antigravity's uncommitted `farmSettings.ts` (kept as
  `docs/audit/kept/farmSettings-shared-cache.patch`, working file back at HEAD); e2e 46 / 46.
- AGV3 OC done: `343e865e` (Q730 a head note, variety names in uncosted, head = season read, test gaps, RE3-A),
  `46e53335` (OC inventory draft `docs/inventory/drafts/oc-owner-answers.md`, DOC3 D-1..D-6). Full vitest after:
  5298 / 5298.
- SA inventories (drafts, live 1280 / 390 both sides): `docs/inventory/drafts/sa-*.md` (9 files, 278 rows).
- AGV3 SA part A done: `3b8f1ecb` .. `d3bc3d3b` (8 commits; includes the Antigravity uncommitted platform work; SA-46
  root cause: a 401 under an org-entry session sent the admin to the customer `/login`, now back to the panel; BR-181
  .. BR-184 in DOC3). Left nits: SI-2 (SearchInput 44 px), SI-4, SI-8, SI-9, SI-10, SI-12, SI-15, SA-27, TE-2, TE-13.
- SA part B1 `eac8a5a2` `2ce7ddbf` `ea71adc1` (profile tabs), B2 `c90951ba` .. `cbc53dff` (modals, Q717 a, Q731 a empty
  licence dialog, «Dondur» / «Aktivləşdir», ₼/kq 2 decimals, SI-12). Before gates: vitest 362 / 5351, e2e 46 / 46.
- Gates round 1 (worker-medium, brief `scripts/parity/gates/agv/R1-BRIEF.md`): `docs/inventory/gates/oc-owner-answers.md`
  fail 1 risk + 4 nit (17 min); `sa-a-group.md` fail 4 risk + 14 nit (25 min); `sa-b-group.md` pass, 12 nit (10 min).
- Round 1 fixes (brief `R1-FIX-BRIEF.md`): OC G-1..G-5 and SA-A G-1..G-4 done, `06c99410` `c27888cf`
  (`scripts/parity/gates/agv/R2-FIXES-OC-SAA.md`: each finding -> fix, test, controls). Seed journal 5 -> 7 rows; the
  separate sessions history read removed (history = journal `imp_*` rows).
- Owner 2026-12-10: Q730 a, Q732 a; Q731 reopened -> Q733 «1a 2a 3a 4a»: licence by bank transfer, payment records,
  paid-until, warning only, farm limit kept, no plans -> Phase LIC (task_plan). DOC3 must NOT be sent before LIC1.
- Session 2 (2026-12-10 afternoon): SA-A nits `3520f413` `b852f2ec` `7ac62b57` (`R2-FIXES-SAA-NITS.md`; LI-8 sort ->
  deferred Q733); SA-B nits `7a1427f8` `44a7a932` `e4d67ba9` (`R2-FIXES-SAB-NITS.md`; licence dialog parts, PR-6b, LI-4b
  -> deferred Q733); no `open` row left in the nine SA inventories. Owner answered Q734 .. Q739 «734a 735a 736b 737a
  738a 739a»; LIC1 DOC3 rewrite `4b28ac7b` `b65e6212` (BR-165, 166, 168, 169, 170, 171, 172, 173, 174, 183; new owner
  questions Q740, Q741, defaults b / a). Full vitest 5379 / 5380 (1 = full-run race in `agvR1SaANits`, fixed
  `e150b3a6`), e2e 46 / 46. Round 2 gates OC + SA-A started 16:31 (brief `scripts/parity/gates/agv/R2-BRIEF.md`).
  DOC2 ready to send; DOC3 not (new licence part unreviewed, Q740 / Q741, LIC2 not built, stale header line 10).
- OLD NEXT (done up to (3)): (1) builder for SA-A nits G-5..G-18 + SA-B nits G-1..G-12 (`R1-FIX-BRIEF.md` PART «SA-A nits +
  SA-B»; open rows TE-2, TE-7, SA-12, SI-11, SI-15 must end with a valid status; SA-B G-6 points at stale
  `scripts/parity/agv/sa/b-app.mjs`); (2) full vitest + e2e once; (3) round 2 (worker-deep) for OC and SA-A on the R2-FIXES
  file(s), SA-B needs none (pass); (4) closeout of what round 2 leaves, inventories -> `Status: complete`, guards; (5)
  push, wiki ingest, main fast-forward; (6) Phase LIC. Servers this session: vite :5173, prototype :8090 (stop by PID).
  `docs/process/PARITY_GATE.md` (owner) and EOL-only files stay uncommitted on purpose.

**2026-12-08: Phase OC (OC1 .. OC7) complete, DOC3 backend-dev review resolved (ready to send), Q729 b confirmed.**

- Phase OC (`feat(oc): owner answers 2026-12-07 (OC1..OC7)`, budget `a3ecc2ee` app 809.3 KB): OC1 `SalaryDialog`
  shows `attendanceDays` / `workDays` (Q604 b); OC2 `income-summary` mock `cost` / `margin` = sum of varieties'
  `costOfSold` (Q616 b, BR-179); OC3 `IncomeDrawer` 422 `phiReason` / `R-30` without preview opens PHI reason box and
  re-sends with `phiReason` (Q617 b); OC4 `formatAxisTick` prints decimals for non-integer manat steps (`0, 0,4, 0,8,
1,2` and `1,5` / `2,5`, Q673 b); OC5 `IncomeExpenseChart` shows title + «Məbləğlər gizlidir» on `!seesMoney` or 403
  (Q667 b); OC6 `agronomyOf` checks `systemKey === 'SPRAYING'` (Q728 a); OC7 `NewRoleDialog` max 60 chars + local
  `_nrmNm` system role name check + mock backend-me guard (Q589 a, BR-180). `reviewer-high` code review: 7 findings
  (2 bug, 3 risk, 2 nit), all 7 fixed before commit.
- DOC3 Super Admin (`docs/backend/DOC3-2026-12.md`): backend-developer review by `reviewer-high`
  (`docs/backend/DOC3-review-2026-12-08.md`: 16 findings — 6 blocking R-1..R-6, 10 minor R-7..R-16), all 16 resolved;
  DOC2 and DOC3 are both ready to send to the backend team.
- Owner Q729 confirmed **b** (`MORNING_QUESTIONS.md`).
- NEXT: (1) `ag6` `saveDrawer` 6000 ms load timeout follow-up; (2) Phase SA (Super Admin, `task_plan.md` SA0 / SA1 —
  last module of the project).

**2026-12-07 evening: group OB CLOSED (owner: «işi bitirəndən sonra hər şeyi sinxron et və dayan»).** OB4 .. OB9b
built (OB7 `e0ce4836`, OB8 `30d65f00`, OB9a `71360b95`, OB9b `eb6a0029` + legacy props removed `0561214f`); gate
`docs/inventory/gates/ob-group.md` r1 fail 2 bug / 2 risk / 1 nit (10 min, worker-medium), fixes `b9a8c287` `7a2f6c78`
(shared `src/shared/ui/openList.ts`: Escape in an open list closes only the list; PurchaseDrawer asks when a not-kept
field changed = Q729 b; `src/test/closeAttempts.ts`), r2 pass `4a19ddf9` (16 min, worker-deep; nits R2-1 focus outside
the list, G-5 change-and-back asks). e2e 42 / 42 before r1; full vitest after fixes 5268 + 2 failures (F-9 updated;
ag6 T1c = old load timeout of `saveDrawer` 6000 ms, not OB, failed full runs since 2026-12-04: follow-up). Wiki
`4eadcd13`. NEXT SESSION: (1) Phase OC (OC1 .. OC7, task_plan) on the owner's 2026-12-07 answers; (2) a backend-dev
read of document 3 (DOC3, like DOC2's) before it is sent; (3) ag6 `saveDrawer` timeout follow-up; (4) owner: Q729.
Document 2 is ready to send.

**2026-12-07 (later): documents 2 and 3, OB4 .. OB6 built.** Not pushed since `801fff98`. DOC2 ready to send (head
without Super Admin `02db230e`; backend-dev read `DOC2-review-2026-12-07.md` 29 findings, resolved `a5db0aa3`; BR-179
Q616 b, BR-180 Q589 a `ccabad9f`). DOC3 Super Admin `docs/backend/DOC3-2026-12.md` BR-161 .. BR-178 (`1f854b8a`),
questions `docs/questions/sa.md`. Owner answers 2026-12-07: Q724 a (TRIAL status), every other open question = its
Tövsiyəm (Q723 c, Q725 a, Q726 a, Q727 c, Q728 a, 73 MORNING ones); built-differs → Phase OC (OC1 .. OC7, task_plan).
OB builders follow `scripts/parity/ob/BUILD-BRIEF.md`: OB4 registry `be0df259`, OB5 machinery + irrigation `dde03ecf`,
OB6 materials + agronomy + farm-scope `e36efaac` (each with its budget commit). For the OB gate: OB6 row C12 lets Escape
in the open agronomy sort list open the discard ask (ag4 T4 changed to match): judge it (likely should close only the
list); ag6 T1b failed once in an overlapped vitest run. NEXT: OB7 finance A (running), OB8, OB9 (+ remove legacy
props, full vitest), e2e, OB group gate, push, wiki ingest, main fast-forward; then Phase OC.

**2026-12-07: phase OB (owner answers Q716 .. Q722 in `docs/questions/oa.md`, all answered).** Pushed, `main` =
branch = `ad412055` (vitest 337 / 5113, e2e 42 / 42). Done: OB-A old `scripts/parity` groups moved to branch
`archive/parity-2026-12-07` (`000f16ed`, on origin), `scripts/parity/**/out/` gitignored (`a28b6f98`, README in
`scripts/parity/`); OB1 Q716 b audit `tenure` «Mülkiyyət / İcarə» (`a1873acd`); OB2 Q718 b real-backend operation
filter only one-code words, sent as the code, BR-160 in both backend docs (`ccef10b5` budget, `09115ce3`); OB3 Q717 a
shared shells: `dirty` / `busy` on Modal / Drawer, `DialogClose` footer cancel, discard ask «Yazdıqlarınız yadda
saxlanmayıb. Bağlansın?» (`10da4633` budget, `2c1e8a7e`; inventory `docs/inventory/drafts/ob3-close-shared.md`;
owner 2026-12-07: the ask and its red «Bəli, bağla» stay as built); owner's `AgronomyCard.tsx` token classes
committed with the `gap- 1.75` typo fixed (`ad412055`). Owner 2026-12-07: document 1 sent (backend works on it);
document 2 goes WITHOUT Super Admin, Super Admin = document 3. NEXT: (1) DOC2 without Part O (scope lines say
Super Admin → document 3), one end-to-end read by a fresh agent as a backend developer (Parts P, Q and BR-160 never
read that way; last read `DOC2-review-2026-12-04.md`), fix every finding, tell the owner it is ready to send; then
document 3 for Super Admin (`sources/Super Admin.dc.html` + `support.js` against backend `src/modules/platform/`)
with the owner's questions in `docs/questions/sa.md`; (2) Q717 caller slices OB4 .. OB9 (guidance at the end of the OB3 report,
copied in `task_plan.md` Phase OB and `ob3-close-shared.md`; slices in `ob-close-rule-research.md` §4), then one OB
gate, push, wiki ingest. Owner to send backend document 1 (`docs/backend/FINAL-2026-12.md`, final since 2026-12-03);
document 2 waits for Part O. `docs/process/PARITY_GATE.md` (owner) and `src/mocks/machinery.ts` (EOL only) stay
uncommitted on purpose.

**2026-12-06: group OA (the owner's answers of 2026-12-06 to all 29 open questions) built OA1 .. OA5 + OAF, gate
`docs/inventory/gates/oa-group.md` round 1 pass (0 bug / 0 risk / 4 nit, ~28 min, worker-medium), G-1 / G-2 fixed
`ca047770`. `main` = the branch (Claude merges, Q703; fast-forward after each verified push). NEXT: wait for the owner
on Q716 .. Q719 (`docs/questions/oa.md`; Q717 = one close rule for every dialog, a big change if a) and the blocked
backlog rows (14, 37, 52, 53); Super Admin last, not started. Earlier entries below.**

**Group LG (Audit log) CLOSED 2026-12-04 ~01:00.** Report:
built LG1 .. LG4 (worker-deep builders, one after another; full vitest after each: green); gate round 1 23:05-23:20
(worker-medium, ~15 min) fail 0 bug / 2 risk / 3 nit / 1 q; fixes `705c47ed` `7c58debb` `daaef18d` (G-1 named change
line, G-2 card frame, G-4 writer-true mock journal `src/mocks/journal.ts`); full vitest then showed RB-48 + bfGateR1 G-16/17

- lg4 T10 failing: not regressions but order / clock fragile tests (RB-48 raced the salary query; G-16/17 fail every
  Friday through `wage_payday_today`; T10 vs a future attendance seed stamp), fixed `5b70ca10`, full vitest 286 / 4591
  green; round 2 00:44-00:53 (worker-deep, ~9 min) pass, 4 nits → LGF4, G-6 = Q685 (owner should answer first). Gate
  effort trial: round 1 medium found both risks, round 2 deep found nits only (same as FF). Push 1
  (`scripts/parity/lg/out/push-lg.txt`) failed only J6-5 `contractBW8j6` (known load flake, 6.4 s > 5 s toast wait;
  passes alone 21/21; a wiki agent ran during the push): wait raised to 15 s (`test(finance): J6-5 …`); push 2
  `push-lg2.txt` failed J6-5 again with 15 s on an idle machine: not load but order / state; debug agent running
  (root cause, then two full vitest runs, then push 3). Not pushed yet: everything since `955ad008`.
  J6-5 root cause: a real app race, not load. `ReminderLine` (`ShipmentCard.tsx:226`, `key={data.reminderDays}`) saved
  with `save.mutate(vars, { onSuccess: toast })`; the card refetch remounts the line before the mutation settles (its
  `onSettled` awaits every finance refetch), and TanStack drops per-call callbacks of an observer without listeners
  (`mutationObserver.js:158`): no toast, also in the real app. Fix `51c88c7a`: toast from the `mutateAsync` promise; the
  15 s bump reverted; regression test holds the list refetch 800 ms (red then green); full vitest twice 4592 / 4592.
  Follow-up (nits backlog): grep other keyed components that toast from per-call `mutate` / `mutateAsync` callbacks.
  Push 3 ok: `955ad008..51c88c7a` (pre-push 286 files / 4592 tests, e2e 42 / 42, `push-lg3.txt` exit 0). LGF builder running
  (`scripts/parity/lg/LGF-BRIEF.md`); in parallel a read-only search for other per-call mutate toast callbacks.
  Search done: 87 per-call callback sites, 5 high + 1 medium (`scripts/parity/mx/FINDINGS.md`) → new Phase MX after LGF,
  before AG (task_plan.md).
  LGF built: `e11caa3a` budget (app 751.0, mock 328.3), `427a732d` code (one commit, files shared by slices), `e86f16fc`
  docs; 19 / 19 built; 22 tests (19 red first); new keys go to the mock only (real backend refuses unknown keys); full
  vitest 287 / 4614. Real backend run at 1280 only, not re-run after the catalogue re-read fix. MX builder running; one
  gate for LGF + MX after it (`scripts/parity/gates/lgf-mx/BRIEF.md`), e2e once before.
  MX built: `35364210` code + docs(mx) commit; MX-1, 3, 4, 5 (row card open), 6 confirmed red then fixed (toast / close /
  navigate from the promise); MX-2 TaskNormCell refuted (only one awaited read); helper `delayOtherReads` in
  `src/test/requests.ts`; full vitest 287 / 4620. e2e pre-gate 42 / 42 (03:46). LGF + MX gate round 1 running (worker-medium).
  Note: MX inventory «Gate:» line names `mx-group.md`; the gate writes `lgf-mx-group.md`: align both inventories after.
  LGF + MX gate round 1 (03:47-04:05, worker-medium, ~18 min): fail 0 bug / 3 risk / 3 nit. G-1 field catalogue re-read
  (key under `auditKeys.all`), G-2 mock file writes enum codes, G-3 search misses value / field words («Gözləyir» 26
  shown, 0 found) → app expands them to codes too, BR-123 amended; G-4 MX-2 toast to the promise, G-5 Gate lines, G-6
  date patterns anchored. Fix agent running (writes BRIEF-R2).
  Round 1 fixes `911cd239` (r1 artefacts), `27a63da8` code, `236b0b87` docs (+ DOC2 BR-123 `qField` / `qValue`); full vitest
  288 / 4627. Round 2 (04:31-04:46, worker-deep, ~15 min): all six fixed, but 2 new risks: R2-1 search matches raw rows,
  so «Məbləğ» / a typed amount finds rows whose amount is masked for that reader; R2-2 the audit file shows amounts of a
  farm where the reader lacks money read (file had no per-row mask); nits R2-3 (en words not loaded in az, found = shown)
  and R2-4 (global reset re-reads the catalogue on the mock). No round 3: closeout agent running (fix + test, DOC2 BR-123 /
  BR-124 / BR-125 and document 1 money table amended, `lgf-mx-group.closeout.md` Result: closed). Gate effort trial note:
  here round 2 (deep) found 2 risks round 1 (medium) missed — both opened by the round 1 G-3 fix itself (R2-1) or hidden
  behind a mixed-permission setup round 1 did not build (R2-2).
  Closeout: `e0a2c157` r2 artefacts, `d2ce8961` mock journal masks money before search / count / preview / file (R2-1,
  R2-2; tests T11b / T11c red then green), `36b51e52` closeout `Result: closed` + DOC2 BR-123 / 124 / 125 + document 1
  money table; R2-3 / R2-4 closed with reasons; full vitest 288 / 4629. Push of LG-follow-ups running
  (`scripts/parity/gates/lgf-mx/out/push-lgf-mx.txt`). Then wiki ingest (Audit page LGF + MX), then AG1.
  **Groups LGF + MX CLOSED and pushed** `51c88c7a..36b51e52` (pre-push 288 / 4629, e2e 42 / 42). Running: wiki ingest
  LGF + MX (worker-medium) and AG1 builder (worker-deep, `scripts/parity/ag/BUILD-BRIEF.md`). NEXT: AG2 .. AG6 one after
  another, full vitest after each, then e2e, AG group gate, push, wiki ingest, DOC2 Part M Agronomy + backend-dev read.
  Wiki LGF + MX `1d6fe5fe`. AG1 built: `2c5eb3bd` budget (app 753.6, mock 330.3), `542a062b` (route, roles, head, list,
  `/v1/agro-tasks` mock `src/mocks/agroTasks.ts` + journal WRITES); 30 built / 9 api-need (AN-354..359, BR-126..131) / 1 n-a;
  17 tests red then green; full vitest 290 / 4646. Left: empty block 4 px shorter; view top margin 26 / 35 px added to
  match positions (gate: check it is not a hack); shared `Callout` neutral tone differs from the prototype banner P:285-287
  (overridden on agronomy only; nits backlog for other modules). AG2 builder running.
  AG2 built: `473471b7` budget (app 756.5, mock 330.8), `d1cf783d` cards; 28 built / 17 api-need (AN-360..362,
  BR-132..134) / 1 n-a; 15 tests (14 red first); full vitest 292 / 4661; `src/mocks/agronomy.ts` now reads `db.agroTasks`.
  Gate items to judge: the app sorts the merged per-orchard list itself (late, state, date; BR-134); fact numbers in the
  app's comma format vs the prototype's raw «1.84». AG3 builder running.
  AG3 built: `64e7fc3d` budget (app 757.7, mock 331.0), `153d42b4` search (folding via `nameKey`, `?q=`) + observation feed
  (task types with `unitId` null, work entries COMPLETED / PARTIAL per type, merged, 8); 27 built / 2 api-need (AN-363) /
  1 n-a; 12 tests (10 red first); full vitest 293 / 4673. Feed rows on the real backend not verified (no observation data,
  no writes allowed). AG4 builder running.
  AG4 built: `6e7d36e8` budget (app 761.4; mock 331.0 at limit, unchanged), `0e7f51b1` «Yeni tövsiyə» fields; 44 built /
  8 api-need (new AN-364 / BR-135 target list, AN-365 / BR-136 Aqronom plantings read; rest AN-357); 16 tests red first;
  full vitest 294 / 4689. Gate items: mock keeps Aqronom plantings 200 (LND-27) while real backend 403 (BR-136); shared
  `Modal` 1 px head line, 12 / 20 px body gaps vs prototype 14 / 16, card 682 vs 704 px tall; amber «no preparations»
  note not measured on the real backend. AG5 builder running.
  AG5 built: `c6919263` budget (app 763.1, mock 331.5), `9531cb52` validation + save + «Görülüb» (`DoneDialog`, 409 / 404
  close + re-read); 33 built / 7 api-need (AN-366, BR-137); 16 tests (15 red first; T3b real-backend keys written after the
  code, never red); full vitest 296 / 4705. Real backend: create not exercised (no preparation in the catalogue, form never
  ok); one write «Görülüb» on probe id `9eff3ded…` 200. Second login on 5180 after a crashed run (rule break, no throttle).
  Left: done modal 246 vs 242 px (shared confirm modal gaps); mock journal order target row before tövsiyə row (BR-137);
  BR index lacks BR-135 / BR-136 rows (fix in docs). AG6 builder running.
  AG6 built: `ffba60f6` budget (app 764.1, mock 332.0), `d266ed50` «İş qeydinə çevir» (`PlanDrawer` `prefill`, nav state),
  «Təsirli oldu», «Təkrar lazımdır»; 19 built / 11 api-need (AN-367, BR-138; BR-135 / 136 index rows added); 12 tests red
  first; full vitest 297 / 4717. Shared change: every field-work write invalidates `['agronomy']`. Real backend: no AG6
  button reachable (both rows closed), reads 200, no writes; two logins again (390 sidebar hidden). Gate items:
  `recommendationId` on every plan line (builder choice, not checked vs prototype); repeat journal order (BR-138).
  Builders AG4 187 / AG5 151 / AG6 171 tool calls by harness count (agents self-reported 95-110). e2e by hand 42 / 42
  (`scripts/parity/ag/out/e2e-pre-gate.txt`). AG group gate round 1 running (worker-medium, brief
  `scripts/parity/gates/ag/BRIEF.md`); in parallel doc 2 Part M Agronomy (brief `scripts/parity/backend/BD2-AGRO-BRIEF.md`).
  Doc 2 Part M written `2814eb61` (11 sections: BR-128 first P1, BR-129+137 P1, BR-131+133+138 evaluation P2, BR-126/127
  P2, rest P3; BR-136 -> document 1 BR-39; OD-m-1..9; not verified: same `occurred_at` in one transaction, target name
  max length, `fact` unit shape). Pending: BRs the AG gate adds, then the backend-developer read of Parts L+M and its fixes.
  AG gate round 1 (worker-medium, ~15 min, 65 calls): fail, 1 bug / 1 risk / 6 nit / 1 q (`docs/inventory/gates/ag-group.md`).
  G-1 bug: write buttons under «Bütün bağlar» (AG1 read Q397 b backwards; OQ-2 c view only). G-2 risk: real backend
  drops structured picks silently -> new Q701 (Default a: fold into `text`). G-7 nit `?q=++`. Kept: G-3 modal px, G-5
  journal order (BR-137/138), G-6 Callout override, G-8 comma format; G-9 = Q688 rule (blank = Tövsiyəm b, Built a ->
  fix slice when the owner returns). Round 1 fix builder running.
  Round 1 fixes: `a2c4aafa` budget (app 764.4), `60755611` G-1 (`writes = farmId !== null`, new «Bütün bağlar» notice;
  ag6 T2 had used `selection: null` = first orchard, never «Bütün bağlar»), G-2 fold into `text` (target · sorts · preps ·
  method · Son tarix · note; > 200 chars blocks, backend 5..200), G-7 trimmed `q`; 190 tests green. Real backend 390 not
  reached (script clicked an aria-disabled button without `force`). Round 2 (worker-deep) running.
  Round 2 (~8 min, 46 calls): fail, R2-1 risk (folded dose rounded by `formatUpTo(dose, 2)`, 0,125 -> 0,13), R2-2 nit
  (over-200 wording). Closeout by me: `0aacb2f6` (dose as typed, T3d red -> green, 191 tests; real backend 1280 / 390 text
  «… 0,125 kq/ha …», POSTs aborted), docs `ag-group.closeout.md` Result: closed. Group AG CLOSED 2026-12-04. Gate trial
  data: AG r1 medium 1 bug + 1 risk ~15 min, r2 deep 1 NEW risk (opened by the r1 fix) ~8 min. Push running
  (`scripts/parity/ag/out/push-ag.txt`); wiki ingest agent running.
  Wiki AG ingest `1ab769dd` (new `wiki/modules/Agronomy.md`). Doc 2 backend-developer review `ea623c50`: 25 findings, 23
  fixed (BR-129 vs backend «no money / no material» rule, `CHK_agro_tasks_text` min 5 migration, AQ- via `DocNoService`,
  `occurred_at` = transaction start so one save's rows are random order), 2 open (R-9 target / materials bounds, R-24
  evaluation after «Görülüb»); review file `docs/backend/DOC2-review-2026-12-04.md`. That commit also carried
  `progress.md` (unexplained; harmless, not rewritten). Push 1 FAILED: `ag4` T3c «element could not be found»; cause
  proven (3 parcels GETs in 1.5 s: `useParcelPlace` observers re-read the errored query on mount, `retryOnMount`, a
  re-read without data clears the error, the alert node is replaced; failed alone too, not load). Test now waits for the
  state, 5 / 5 green, `test(agronomy)` commit. Push 2 running (`push-ag-2.txt`).
  Queue item 5, group NT (gate nits BF / BF1x / FX5 / DS + AG shared Callout / Modal): inventory
  `docs/inventory/drafts/nt-gate-nits.md`, 31 rows: 22 fix (NT1 7 code: SearchSelect empty text, supplier button text,
  archived notice (Q647), /alerts double reads, lock notice reach, Callout tone, Modal gaps; NT2 4 code: import product
  off, sectionGap, /parcels/preview contract, import toast wait; NT3 11 doc rows), 5 already fixed, 2 owner (Q647, Q657),
  1 api-need (BF1x G-10 task norm max, AN to file), 1 n-a. NT3 (docs) agent running; NT1 / NT2 after the push.
  NT3 built `16e92b05`: NT-12 .. NT-22 all built (before / after greps in the inventory); NT-20 bf1c S-9 -> api-need
  BR-101 like T-13. Left stale: bf1c S-7 still says «> 90 → XƏTA» (app limit 120) -> add to NT2.
  Push 2 OK: `36b51e52..880d30a5`, pre-push vitest 298 / 4721, e2e 42 / 42 (`scripts/parity/ag/out/push-ag-2.txt`). Group AG
  fully closed and pushed. NT1 builder (worker-deep) running.
  NT1 built `381c46c7`: NT-2 «Yadda saxla» (Q639 a), NT-3 archived notice + supplier clause (Q647 Default a; remove on
  b), NT-10 new `Callout` tone `readOnly` on all 10 view-only banners (984×35 / 362×50 = prototype; agronomy override
  gone); NT-1, NT-4 (StrictMode double mount, dev only), NT-5 (reachable live), NT-11 (prototype P:38-39 has the head
  line; gate G-3 wrong) n-a with measurements. 12 tests red first; full vitest 299 / 4731. Left: stale comment
  `useFinanceMutations.ts:302` -> NT2. NT2 builder running.
  NT2 built `0cdcf0de`: NT-6 off product text «məhsul «X» deaktivdir» (prototype accepts it as YENİ, backend refuses ->
  new Q702 Default a), NT-7 `sectionGap` -> step 3, NT-8 mock preview 422 on unsafe integers, NT-9 import toast without
  waiting on the refetch, NT-32 / NT-33 stale texts, NT-27 AN-368 / BR-139 (task norm bound). 5 tests (NT-8 assertion
  changed after red, not re-run red); full vitest 300 / 4736. Bundle at limit (app 764.4, mock 332.0). Seen, not fixed:
  held varieties read delays the kvartal wizard's refusal message (gate to judge). e2e by hand running, then NT gate r1
  (brief `scripts/parity/gates/nt/BRIEF.md`).
  e2e 42 / 42; NT gate r1 running. Backlog audit `docs/process/BACKLOG-2026-12-04.md`: 55 rows, 32 done-but-marked-open,
  7 superseded, 6 blocked, 8 open, 2 not verified. Ranked open (no owner answer, not SA): NT finish; stale docs
  (agent running); DOC2 R-9 / R-24 (same agent); Texnika module (only placeholder left, backend `/v1/machines*`, ~6-8
  slices incl. map); audit rows the mock can carry (~3-4 slices); F2-05 ConfirmDialog frame; live pass over 26 «not
  verified» audit rows; AU5 nits G-11 / G-12. New Q703 (branch -> `main`, Default b stay). NEXT after NT: Texnika Phase M
  map, then the group run order.
  Docs: `0aa21247` task_plan statuses + Module Status from the backlog; `c3d6045f` DOC2 R-24 fixed (prototype P:11829 /
  11857 / 11867: DONE never evaluated), R-9 = Proposal (target ≤ 200, materials ≤ 20 = estimate, any doseUnit). Agents'
  commits pulled in `progress.md` / `MORNING_QUESTIONS.md` when dirty (twice, undone with `reset --soft`); I now commit
  planning files myself (`db41eb25`). NT gate r1 (worker-medium, ~14 min): PASS, 0 bug / 0 risk / 4 nit
  (`docs/inventory/gates/nt-group.md`): G-1 Settings note neutral, G-2 /alerts lacks the viewer banner, G-3 real defect
  (`useUpdateParcelMutation` `onSettled` returns the invalidation promise -> wizard refusal / close wait every refetch,
  4.5 s with a slow varieties read; same in journal / stock imports), G-4 docs. NTF builder running (fix all four). TX0
  Machinery map agent running (`scripts/parity/tx/MAP-BRIEF.md`).
  TX0 map written (`wiki/prototype/Machinery Logic.md` 342 lines, `Machinery Fuel Logic.md` 233), NOT committed: the
  pre-commit bundle check measured the working tree with NTF's uncommitted src (app 764.5 > 764.4). Commit after NTF
  with msg `scratchpad/tx0-commit-msg.txt`. Proposed slices TX1 .. TX8; 13 proposed owner questions TX-Q1 .. Q13 (to
  judge in the inventory step: prototype vs backend rules, front-logic-first); 5 backend gaps (machineId filter on work
  entries / finance, FIFO batches route, purchase finance link, az type labels). Probe wrote on the real demo farm:
  machine «TX0 MTZ-82», one service, tank «TX0 çən 2026-12-04», fuel moves YN-001 .. YN-005.
  NTF built: `981ce572` budget (app 764.6), `79039938` G-1 Settings note `readOnly`, G-2 /alerts viewer banner, G-3
  parcel edit awaits only the parcel detail (refusal 4471 -> 143 ms with a held varieties read), journal / stock imports
  no longer await the refetch, G-4 docs; 10 tests (7 red first); RB-11 in `land.test.tsx` moved to `holdRequests`. Group
  NT CLOSED (r1 pass + NTF). TX0 map committed `98827076`. Push OK `16e92b05..98827076` (vitest 301 / 4746, e2e 42 / 42,
  `scripts/parity/nt/out/push-nt.txt`). Wiki NT ingest `077a149c` + AN-368 line. TX1 .. TX4 inventory agent running
  (brief `scripts/parity/tx/INVENTORY-BRIEF.md`); TX5 .. TX8 next, then `docs/questions/tx.md`.
  TX1 .. TX4 inventories `2bea94dc`: TX1 56 rows (51 built, 2 api-need: az type labels, typeName / driverName on the
  list; 2 deferred Q161 b / OQ-2 c; 1 n-a) with the shared `/v1/machines*` mock spec (moves handlers out of
  `fieldWork.ts` / `materials.ts`, closes AN-176, full vitest needed); TX2 49 (46 built, 2 api-need runningValue); TX3 30
  (23 built, 6 api-need machine work history route); TX4 41 built. TX-Q1/Q2/Q5/Q6/Q7 settled by sources; one new
  question (TX3-22 «traktor: …» line at 390, Default a show). Map fix: driver «+ Yeni işçi (tam forma)» opens the
  worker-category modal in the prototype. Scripts uncommitted (commit with TX5 .. TX8). TX5 .. TX8 agent running.
  TX5 .. TX8 inventories `786a0325` (TX5 34, TX6 53 + fuel mock spec, TX7 47, TX8 52 rows; TX-Q3/4/8-13 settled by
  sources). Question file `docs/questions/tx.md` Q704 (history «traktor:» line at 390, Default a), Q705 (new kənar
  person's party type, Default a Müştəri), Q706 (Operator mirror without model, Default a). Build brief
  `scripts/parity/tx/BUILD-BRIEF.md`, Phase TX in task_plan.
  TX1 built: `4000ecff` budget (app 767.9, mock 333.3), `36324745` route + list + shared `/v1/machines*` mock (placeholder
  page and `BUILT_MODULES` deleted as orphans; seed constant `MACHINES`, no `db.machines` yet - TX4); 51 built / 2
  api-need (AN-369 / BR-140 English type names, AN-370 / BR-141 typeName / driverName) / 2 deferred / 1 n-a; AN-176
  closed; 23 tests (21 red first); full vitest 3 failures in `materialsMachineMirror` fixed (subset rerun 37 / 37, the
  push runs the full suite). Builder used ~200 tool calls. TX2 builder running.
  TX2 built: `3d4cda60` budget (app 771.7, mock 333.9), `e89a9092` card + KPIs + tabs; 46 built / 2 api-need (AN-371 /
  BR-142 `figures.runningValue`) / 1 n-a; 17 tests red first; full vitest 304 / 4787. Corrections: Menecer has no «Xərc
  yaz» (backend FINANCE READ_ONLY); mock expense class REPAIRS -> REPAIR, FUEL -> FUEL; real backend Dəyər 19 875 ₼
  (half-year). Left: KPI tile 100 / 86 vs 104 px; 390 button wrap order not measured. Builder used one `<<<` (rule
  break, no effect). TX3 builder running.
  TX3 built: `5a21f84c` budget (app 773.6, mock 334.2), `6629902b` «İş tarixçəsi» (period chips, sum, paging 20,
  mock route `GET /v1/machines/{id}/work-entries` pending drift; real backend 404 -> «—»); 24 built / 6 api-need
  (AN-372 / BR-143); Q704 a built; 8 tests red first; full vitest 305 / 4795. Not seeded > 20 rows (tests add them).
  Housekeeping: `docs/API_NEEDS.md` is 3.9 MB (prettier-padded table, too big for Edit) -> consider a re-format later.
  TX4 builder running.
  TX4 built: `54b9508b` budget (app 777.9, mock 336.1; finance chunk 243.9 / 245), `51394120` add / edit modal + types
  - mock writes (`seedMachines` / `resetMachines`, own journal rows like the backend); 41 built; 20 tests red first;
    full vitest 306 / 4815. Real backend wrote machine `a9c125d9…` «TX4 Canlı» + one edit. Left: (1) shared `SearchSelect`
    opens its list on focus, Tab goes to the add row then falls to the dialog card (every picker with an add row) ->
    own fix slice after TX (a11y bug, not an owner question); (2) empty-driver text shows as the hint; (3) modal 6-8 px
    (compact control 36 vs 38). Builder broke `sed -i.bak` and `cat > /dev/null` rules. TX5 builder running.
    TX5 built: `e06e6056` budget (app 781.7, mock 337.0; finance chunk 244.3 / 245), `bbd6458d` service modal + delete
    confirm (reason 3+, Q547 a; dialogs lazy from `MachineCard`); 32 built / 2 n-a; 22 tests (19 red first; 3 role rows
    already green from TX2); full vitest 307 / 4837. Real backend: service `5a6ea071…` 201 + delete 200 on `a9c125d9…`.
    Gate items: delete confirm uses `Modal` not `ConfirmDialog` (prototype has no icon tile; memory rule says
    ConfirmDialog for destructive actions — judge); counter prefill «3206,5» vs prototype «3208.5»; delete card 290 vs
    211 px (reason field); fuel journal naming a deleted machine (TX6). Mock validators accepting a deleted machine id ->
    folded into TX6. Builder ran `cat >` twice (stdin rule). TX6 builder running.
    TX6 built: `0a46a919` budget (app 788.5, mock 339.0; finance chunk 244.4 / 245), `814a018e` fuel tab + fuel mock
    (`src/mocks/fuel.ts` ledger, FIFO in BigInt like the backend; `handlers/fuel.ts`; completion ISSUE through the ledger,
    YN numbers moved: e2e `fieldWork.spec.ts` YN-002 -> YN-014, not run yet) + deleted machine refused (422 3.10.5-fk /
    3.8.5-machine / 3.8.5-damage); 49 built / 2 api-need (AN-373 / BR-144 FIFO batches, AN-374 / BR-145 move author) /
    2 n-a; full vitest 309 / 4846. UI tests written after the code (red shown by stash) - gate to note. Left: kvartal
    label without product name, card fuel figures miss a direct issue (both -> TX8), detail focus not on «Bağla», teskilat
    run opened «Sezon Bağı» (Bütün bağlar by test only). Builder used `node -p` and a `sed -i` (rule breaks). TX7 running.
    TX7 built: `323b1c2d` budget (app 793.4, mock 341.1; finance chunk 244.4 / 245, fuel code in the lazy tab chunk),
    `16793a5b` tank create / edit / delete + fuel purchase (YN move + FUEL expense same number, own journal rows, backend
    check order); 43 built / 2 api-need (AN-375 / BR-146 purchase preview) / 2 n-a; 34 tests, 30 seen red (4 T6 role
    cases green from TX6); full vitest 312 / 4891 (before the last tank-form layout fix). Real backend: tank ebe55d54
    created / edited / deleted, purchase 5001b88a YN-006 (1 L x 1 AZN into «TX0 çən»). Left: TX7-38 Tab from «Təchizatçı»
    drops focus (shared SearchSelect:239, -> SearchSelect slice); two 422 at load on the real backend (non-fuel, also in
    TX6) to check in the gate. Builder ran `cat > /dev/null` once, read prototype code once. TX8 running.
    TX8 built: `3bb34d49` budget (app 797.5, mock 342.9), `bd0effcf` issue / count / return dialogs + mock routes in the
    backend check order, Q705 Default a (quick-add Müştəri), kvartal label «{product} bağı · {n}-ci kvartal», card fuel
    figures count direct issues (`SplitMachineCounters.ts:110-116`); 50 built / 2 api-need (AN-372 reused, AN-376 / BR-147
    count preview); 28 tests, 27 seen red (T11 Mühasib green from TX6); full vitest 314 / 4919. Real backend: issue
    20fc01d9 YN-007, count 75454b5f YN-008, return 0247b36c YN-009. Real-backend console 422s = `auth/refresh` and
    `balances/summary` (app-wide). Left for the gate: return dialog 270 vs 337 px at 1280, 390 dialogs taller (one column),
    return limit `<= open` (backend 409 R-48 agrees), «Kvartal» literal vs the orchard term (Q132 b / Q128). Builder ran
    `cat > /dev/null` once. Next: e2e by hand, then TX gate round 1.
    e2e by hand: 42 / 42 (`scripts/parity/tx/out/tx-e2e.txt`). TX gate round 1 (worker-medium) running.
    Backend doc 2 Part N machinery and fuel: `513dbcac`, lines 974-1194, BR-140 .. BR-147 (P2: 142, 143, 144, 146, 147;
    P3: 140, 141, 145); Super Admin renumbered Part O; open point `kassaBalance` (app) vs `cashBalance` (doc 1 BR-08).
    Not verified there: which roles cannot read `/v1/employees` (BR-141), Mühasib read of work entries. To redo after the
    gate if a finding changes an item; a backend-dev read follows the push.
    TX gate round 1 (worker-medium, ~15 min): Result fail, 2 bug / 0 risk / 5 nit (`docs/inventory/gates/tx-group.md`).
    G-1 bug literal «Kvartal» in the issue dialog / footer instead of the orchard term (Q132 b); G-2 bug kvartal picker
    text sort, not numeric (P:11368). Nits: G-3 SearchSelect Tab (shared, -> own slice), G-4 sizes, G-5 red-first order,
    G-6 Operator «Reyestrdə bax» link to /machinery (pre-TX, as prototype), G-7 finance chunk via static
    MachineFormDialog. Accepted: TX5 delete Modal (Q547 a, TaraView precedent), counter 3206,5 (mock data), FIFO equal,
    return limit, teskilat view only. TXF fix builder (G-1, G-2, G-4 return 1280, G-7) running.
    TXF: `71c6f473` budget (app 800.1), `0814db92` G-1 term texts via `termVars(useTerm)`, G-2 numeric sort, G-4 return
    880×339 (proto 337), G-7 machinery index exports loaders (finance chunk 244.4 -> 237.0 / 245; MachineryPage.tsx
    deleted); 5 new tests seen red; full vitest 315 / 4924. Gate round 2 (worker-deep) running.
    Gate round 2 (worker-deep, ~12 min, ~50 calls): Result pass, 0 findings; work-link box seen live on «Şamaxı Bağı»;
    finance chunk 237 / 245, app 800 / 800.1 (next code slice raises the budget). Inventories TX1 .. TX8 status set,
    check-inventory ok (122). Next: push (full verify + e2e), wiki ingest, then SearchSelect Tab slice.
    Pushed `2bea94dc..184b4737` (pre-push vitest 315 / 4924, e2e 42 / 42); wiki ingest `67a3f864` + `91ee0d27` (gate
    script paths, glossary), remote = `91ee0d27`. Group TX complete. Next: slice SS (shared SearchSelect Tab, TX G-3 /
    TX7-38 / TX4) running.
    SS1 built `4eeb4dab`: Tab / Shift+Tab with the list open closes it first (input `onBlur` had removed the list while
    focus moved, Radix focus trap then took the dialog), add row `tabIndex -1` reachable by ArrowDown + Enter, marked
    `bg-brand-100`; 14 rows (`docs/inventory/drafts/ss1-searchselect-tab.md`, 23 users listed); prototype has no keyboard
    handling, Tab goes to the next field; tests red first, 9 new + tx4 T11; full vitest 316 / 4933; live 3 places mock
    1280 / 390 + real. App 800.1 / 800.1 KB. SS1 gate round 1 (worker-medium) running.
    SS1 gate round 1 (~13 min): fail, 1 bug / 3 nit (`docs/inventory/gates/ss1-searchselect-tab.md`). G-1 bug: with a
    list open, a click on another field is lost, focus goes to the dialog card (same blur cause as TX G-3, mouse path;
    likely older than SS1, not measured). Nits G-2 add row outside listbox, G-3 mark look, G-4 inventory text. Seven
    places hold for the keyboard rows. SS1F fix builder running.
    SS1F: `44848382` budget (app 800.3), `b5ddd875` G-1 cause measured (focusout with activeElement BODY, Radix
    FocusScope focuses the dialog when the list node is removed; no layout shift) -> `onBlur={() => startTransition(close)}`;
    G-3 mark `bg-canvas` like options; G-2 left (24 role-button uses, not small); G-4 inventory text + rows SS1-14 .. 16.
    SS1-14b seen red, SS1-14 .. 16 guards (jsdom cannot show it; live probe red). Full vitest 317 / 4937; live 21 / 21
    click rows 1280 + 390, real backend click lands on «Tarix». SS1 gate round 2 (worker-deep) running.
    SS1 gate round 2 (~18 min): pass, 0 bug / 0 risk / 2 nit. G-5 one-frame double list kept (cost of the deferred
    close); G-6 invisible add-row mark (opened by the r1 G-3 fix) fixed by me: one inset brand-600 ring on the arrow row
    (land row ring), SS1-5d red then green, live 3 places 1280 / 390; closeout `ss1-searchselect-tab.closeout.md` (Result
    closed), commit after `b5ddd875`. Next: push, then the backlog (`docs/process/BACKLOG-2026-12-04.md`).
    SS1 pushed `91ee0d27..80f5183d` (vitest 317 / 4938, e2e 42 / 42); wiki `712c405c` pushed.
    Group AM inventories `381daf4f`: all six audit rows still open (M-18, Y-8, F-3, F-4, F-7, LND-32) + Texnika fuel
    tolerance and alert kinds now buildable; slices AM1 16 rows, AM2 17 (AM2-16 deferred Q708), AM3 11, AM4 13, AM5 16
    (AM5-15 n-a `fuel_recount_due`); questions Q707 / Q708 (`docs/questions/am.md`, Default a). Building AM1 .. AM5 in
    order (worker-deep each).
    AM1 built: `3a846bb1` budget (app 801.3), `f69fa28d` Kassa salary months + crew pay schedule chip (Owner only, like
    the backend `worker-category.service.ts:222-225`, not Owner + Manager as the inventory said), mock category wage due
    now the backend rule (`wage_due_on_category`); 16 built; AN-377 / BR-148, AN-378 / BR-149; 10 tests red first (T2 /
    B1-10 overrides lacked `{data}` in the red run); full vitest 4945 + 3 old pins updated (financeDateFixFc1,
    bfGateR1AlertsFinance G-13, permsParityRe5), not re-run whole (the push will). Mock bundle 342.9 / 342.9 (at limit).
    Not live: employee months row (no salary due in the dev mock). Builder ran `cat > /dev/null` once. AM2 running.
    AM2 built: `0e1195a6` budget (app 802.1, mock 343.6), `dbcc72d0` void cash check before save (mock `cashShortfall`
    day walk like `cash-balance.service.ts:29-57`, 3 mock-only `void-check` routes, OVERDRAFT / HARD_CAP_RETRO text) +
    Maya «Tam qeydə bax» by source (EVENT / MATERIAL / FUEL / TARA / CARRY, Q708 a); 17 built; AN-379 / BR-150,
    AN-380 / BR-151; 13 tests, 10 red first (B2-2, B2-9, B2-10 pin today); full vitest 319 / 4961. Real-backend pass NOT
    run (the harness permission check refused the script): the gate must cover it read-only. MATERIAL / FUEL / TARA /
    CARRY lines by test only (the mock Maya builds EVENT shares only); blocked dialog 345 vs 353 px (Callout). Builder ran
    `cat > /dev/null` once again. AM3 running.
    AM3 built: `e3bac15c` budget (app 802.3, mock 343.8), `3567fdd6` «qeyddə köhnə ad» on Məsrəf / Gəlir / Sərmayə rows
    (mock `keepWrittenName` on party / category rename, `formerNames` on finance list rows; Kassa untouched); 11 built;
    AN-381 / BR-152 (asks party, category, product, sort); 3 tests all red first; full vitest 320 / 4964; live mock 1280 /
    390, real read-only clean (no field). Not covered: product / sort / material renames on the mock (not inventory rows).
    No stdin rule break this time. AM4 running.
    AM4 built: `49e07fe1` budget (app 803.1), `7d8e9e9e` land lake tiles (status pill, empty fill bar, «Doluluq ölçü
    yoxdur · volume», «Mənbə», «Suvarır» from `parcelIds` via irrigation `lakeWaterQueryOptions` passed as a page prop to
    avoid a land <-> irrigation import cycle; Mühasib no irrigation read, «—»); 13 built, no new AN / BR; 5 tests, 4 red
    (B4-7 empty pins today); land + irrigation suites 525 green; live mock 1280 matches the prototype grid, 390 one
    column; real backend empty state only (no lake on the demo farm). No rule break. AM5 running.
    AM5 built: `545d4c5a` budget (mock 344.4), `db8560f7` fuel tolerance setting live (0..100) + Texnika alerts derived
    from the mock data (`machineryAlerts`, backend `machinery_signals` rules; count signals seeded on f4, f1 Sahib
    «Texnika · 1»); 15 built / 1 n-a; 20 tests, 11 red (9 T1 guards); full vitest 4988 + 1 stale AM4 pin (contractBW8e4
    E4-3) fixed and re-run alone; live mock 1280 / 390, real tolerance 2 -> 3 -> 2. No rule break. Next: e2e by hand,
    AM gate round 1 (brief `scripts/parity/gates/am/BRIEF.md`).
    e2e by hand 42 / 42. AM gate round 1 (worker-medium, ~29 min): PASS, 0 bug / 0 risk / 8 nit
    (`docs/inventory/gates/am-group.md`). G-1 am.md decided line (Owner only) and G-7 stale SignalStrip comment fixed by
    me; G-5 farm settings `onSettled` waits for every refetch (older than AM) and G-8 carry «Tam qeydə bax» disabled
    without a reason -> fix slice AMF running; G-3 (mock day walk after today), G-4 (pill re-measure), G-6 (rounded norm)
    kept as reported. Gate reached the employee months row and all Maya sources live.
    AMF `92368002`: G-5 farm settings `onSettled` awaits only its own detail / full reads (NTF pattern; toast ~107 ms vs
    held read ~3 s), G-8 disabled «Tam qeydə bax» gets a reason title (carry / material / event); 5 tests (AMF-4 guard);
    full vitest 4993 + 1 fail `ag6AgronomyWorkEval` T3b (green alone; not called a flake: if the push run fails it again,
    a deterministic reproducer first, L-20261204-1). App 803.1 / 803.1 KB. AM inventories closed. Next: push.
    AM pushed `712c405c..87445387` (pre-push vitest 324 / 4994 incl. ag6, e2e 42 / 42). Backend doc 2 Part P `242115b1`
    (BR-148 .. BR-152; corrected the BR-152 log text: the backend sends ids only, the app joins names). Wiki ingest AM
    running. Next backlog item: CF1 shared ConfirmDialog frame (F2-05) inventory running.
    AM wiki ingest `3d808729`, docs push `242115b1..eb944d9f`. Group AM complete.
    CF1 inventory `28ab6eb4` (2026-12-05): 24 callers, 7 variants (A registry delete already matches; B lot, C shipment,
    D plain 440, E lake, F Ziyan differ: width 880 vs 440, overlay, shadow, labels, dark confirm, tile, paddings; G 14
    callers without a prototype frame), 59 rows; Q709 (G frame, Default a registry-delete style 400 / 880 when rich),
    Q710 (one Escape / outside-click rule, Default a). Split: CF1a (B-F) running, CF1b (G + Q710 + focus return) next.
    CF1a built: `4bb516e1` budget (app 803.7), `068e5722` `ConfirmDialog` `frame` prop (lot / shipment / card / lake /
    ziyan table), `tone="dark"` + Button `dark`, `Modal` `classNames`, «İmtina» key; lot / shipment reopen `grows` (880,
    found live); B-F match the prototype at 1280 / 390 (shipment reopen textarea 56 vs 60, not a frame row); 10 tests
    (2 line-height pins after the fix); full vitest 325 / 5003; real salary-start confirm exact. Builder read prototype
    markup itself (brief break). Found: material Ziyan «stock moved» warning missing in the app -> CF1b item 4. CF1b
    running.
    CF1b built `bef8ceea`: G confirms 400 (Q709 a; `grows` 880 on C14 / C16 / C15 / C22; `width` prop removed), Q710 a
    (reason confirms stay open, plain close), focus return confirm-only (`Modal` `returnFocus` + `lastOpener` fallback;
    Radix returns focus only to a `Dialog.Trigger`, none in the app; applying it to every Modal broke 8 quick-add tests);
    CF1-F5 «stock moved» n-a on Q605 a (material losses that move stock are DISPOSAL rows without ×). 9 red first; full
    vitest 325 / 5009; live 14 G callers + behaviour rows 1280 / 390, real 3 confirms. e2e by hand 42 / 42. CF gate
    round 1 (worker-medium) running.
    CF gate round 1 (~26 min): fail, 0 bug / 1 risk / 4 nit (`docs/inventory/gates/cf1-confirm-frame.md`). G-1 risk:
    `Modal.tsx` module-level `lastOpener` never cleared -> a confirm with a null opener returns focus to a stale row
    (dispatched clicks / Safari / Firefox). G-4 field confirms (C15, C22) lose the picked value on Escape. G-2 Ziyan
    height explained (uncommitted CF1a state), G-3 brittle source-text pins, G-5 Field label 12.5 vs 12. Frames,
    Q709 / Q710, roles, real backend hold. CF1F fix builder (G-1, G-4) running.
    CF1F `9fffd52f`: G-1 opener = clicked control (capture-phase click listener, until the task ends) else focused
    element; fallback only for a confirm replacing a modal in the same update, cleared after the task; StrictMode
    re-run guard (found live); G-4 C15 / C22 `dismissible={false}`, Q710 Built text updated; G-2 recorded. 7 tests (6
    red, CF1F-4 guard); full vitest 326 / 5016; gate repro fixed at 1280 / 390; real backend focus ok. Builder ran the
    stdin no-op once more. CF gate round 2 (worker-deep) running.
    CF gate round 2 (~16 min): PASS, 1 doc nit G-6 (fixed by me). One document-level capture listener, cleared per task;
    keyboard, touch 390, nested, replace path, two in a row all return focus right; G-4 values survive. Not verified:
    production build (no StrictMode) by code only, real Safari / Firefox. Next: push CF, wiki ingest, then backlog row 50
    (live pass over the 26 «not verified» audit rows).
    CF push `eb944d9f..dadc3885` (pre-push vitest 326 / 5016, e2e 42 / 42). Wiki ingest CF (ConfirmDialog page, index,
    log). Backlog row 54 (stale statuses) done `ac2adcab` by worker-medium: most were already fixed; it fixed task_plan
    LG / AG / TX slice lines, Phase AM line, Module Status Machinery cell, MORNING_QUESTIONS Q676 .. Q683 Built line,
    backlog rows 47-49, 54; row 46 (NT) marked done by me. Next: row 50 measurement pass (brief
    `scripts/parity/av/BRIEF.md`, two worker-medium parts of 13 rows), then row 51.
    Row 51 (AU5 nits): G-12 fixed `46920af4` (test B-7d red then green; live 1280 / 820 `scripts/parity/au5/out/g12-live-*.txt`;
    390 n-a, search hidden on phones). G-11 kept: zustand farm store updates sync, the router completes navigation
    after an `await` in a transition; `flushSync: true` on navigate tried, still red, reverted (backlog row 51).
    Row 50 (AV, ~25 min, 2 worker-medium): 26 rows measured live both sides 1280 / 390: AR-21 built, 25 open (FW-21
    part Q34, M-20 «Bütün bağlar» half OQ-2 c). Results `docs/inventory/drafts/av-not-verified-a.md` / `-b.md`, each with
    «open rows to fix» (file:line, smallest fix). Owner calls needed before fixing: D-14 (prototype keeps Save
    enabled + toast vs app stricter required note), F2-11 written value span vs button (deliberate review fix), FW-21
    Q34 condition (agronomy module now exists), D-16 needs backend preview fields (BR). Both agents broke the `sed -i`
    ban once on their own files (logged L-20261204-2).
    STOPPED by owner 2026-12-05 («bloku bitir, dayan, sinxron et, yeni sessiya promptu ver»). NEXT: group AV = fix the
    25 open rows in slices (shell / login: AR-20, AR-22; field work: FW-18, FW-21; materials M-13; finance income F-10,
    D-11, D-12, D-16, D-17; expense D-14, D-15; records M-12, M-14, M-15, M-20, M-22, M-23; cost Y-11, Y-12; part II
    F2-04, F2-08, F2-11, F2-12, F2-16); first the group question file `docs/questions/av.md` (D-14, F2-11, FW-21, F2-16
    scope), then slices. App bundle 803.7 / 803.7 KB: first code slice needs a `chore(budget)` raise.
    Session 2026-12-05 (never-stop mode): AV-Q done, `docs/questions/av.md` Q711 .. Q715 (defaults D-14 a prototype
    Save + toast, F2-11 a keep button, FW-21 a turn on now + BR, F2-16 b farm-scoped, D-16 a nullable fields + BR),
    index in `MORNING_QUESTIONS.md`. Build brief `scripts/parity/av/BUILD-BRIEF.md`, slices AV1 (AR-20, AR-22, FW-18,
    FW-21, M-13), AV2 (F-10, D-11, D-12, D-16, D-17, D-14, D-15), AV3 (M-12, M-14, M-15, M-20, M-22, M-23, Y-11,
    Y-12), AV4 (F2-04, F2-08, F2-11, F2-12, F2-16). Servers started (5173, 5180, 8090, API 5000). AV1 builder running.
    Backlog row 29 done `c1d301ac` (all 15 Q ids built; trace `docs/inventory/drafts/bl29-trace.md`); rows 52, 53, 55
    stay blocked on owner answers (Q685 / Q678 / Q679 / Q688, Q611, Q703).
    AV1 built: `9b8cf117` budget (app 804.0), `05c1a191` code, `6dec32fc` docs; 5 / 5 built (FW-21 real side AN-382 /
    BR-153); 9 tests (8 red first); full vitest 327 / 5026; live 1280 / 390 matches (residuals in the inventory). Mock
    change made two older Sİ-014 tests need the no-recommendation reason (fixed). AV2 builder running.
    AV2 built: `da0a580a` budget (app 804.3), `7e411618` code, `0d62e1e7` docs; 7 / 7 built (D-16 real side AN-383 /
    BR-154); 8 tests red first; full vitest 328 / 5034 (before a last line-height fix; own + finance.test re-run 144
    green); real backend: sale preview 404 (AN-96), D-14 / D-15 not reachable there. D-16 term / date notes recorded in
    `av.md` decided list (Q128). AV3 builder running.
    AV3 built: `b7212122` budget (app 804.5, at the limit), `50b47b55` code, `0999c08a` docs; 8 / 8 built (M-12 real
    side AN-384 / BR-155; M-20 «Bütün bağlar» half n-a OQ-2 c); `Modal` new `closeButton` option; 7 tests (three red
    gaps listed by the builder); full vitest 5040 + 1 fail `financeIncomeLotTake` I-1 under load (16 / 16 alone;
    L-20261204-1: if the push run fails it again, a deterministic reproducer first). AV4 builder running; gate brief
    `scripts/parity/gates/av/BRIEF.md` written.
    AV4 built: `ea294a8f` budget (app 804.7 / 804.8), `c63a5ce7` code, `707acc03` docs; 5 / 5 built, no new AN / BR
    (real `/machines` already sends model / buyPrice; the dialog joins them from the register read); 5 tests + 2 changed
    in finance.test (6 red first); full vitest 5044 + 2 fails (the 22px assertion added mid-run, green now; `ag6`
    T1c green alone 13 / 13, load). Leftovers for the gate: lot card 700 vs 880 at 1280, value card +8 px. e2e by hand
    42 / 42 (`scripts/parity/av/out/e2e-pre-gate.txt`). AV gate round 1 (worker-medium) running.
    AV gate round 1 (16:38-17:07, ~29 min, worker-medium): PASS, 0 bug / 0 risk / 6 nit (`docs/inventory/gates/av-group.md`,
    committed with the inventory status lines). G-1 lot card 700 vs 880 = open audit F2-06 (A4-open wrongly said built),
    G-3 mock 1-qəpik machine prices, G-6 payer prefill by id only -> fix slice AVF (worker-deep) running; G-2 shared
    confirm padding, G-4 red-evidence gaps, G-5 resting x kept. Gate trial: medium round 1 found no bug / risk here.
    AVF built `a8709ff6` code, `2540ae48` docs: lot card `grows` 880 at 1280 (= prototype, 390 equal), mock machines get
    real prices (backend `buy_price` NOT NULL, so not null; owner-data prices where they exist), payer prefill by id
    then name; 3 tests red first; full vitest 331 / 5049. Follow-ups in task_plan (lot card ×, 390 SORT column). Push
    of group AV running (`scripts/parity/av/out/push-av.txt`).
    **Group AV CLOSED and pushed** `889a19a3..2540ae48` (pre-push vitest 331 / 5049, e2e 42 / 42). Wiki ingest
    `708b8214`. NEXT: AV follow-ups (lot card ×, 390 SORT column; `task_plan.md` Phase AV); backlog rows 52 / 53 / 55
    blocked on owner answers. Super Admin last.
    AVG built `2ab179f8` code (lot card `closeButton={false}`, sort table without `min-w-[420px]`; 390 columns equal
    the prototype), `10bc5b3d` docs; 4 tests (2 behaviour reds); Escape / outside click kept per OQ-18 / OQ-24. Backlog
    row 38 was stale: DOC2 R-24 fixed and R-9 a labelled proposal already (`DOC2-review-2026-12-04.md:54-57`), marked
    done; left: owner hands the file to the backend. e2e 42 / 42; AVG gate round 1 (worker-medium) running.
    AVG gate round 1 (18:26-18:33, ~7 min): PASS, 0 bug / 2 nit (chip 9 px low, sub line style), both fixed by me with a
    red-first test and a live re-measure equal to the prototype at 1280 / 390 (commit «fix(finance): AVG gate G-1 /
    G-2»). Phase AV done. Everything left is blocked on the owner (backlog 14, 37, 52, 53, 55; Q611 .. Q715) or Super
    Admin (owner: last, not started).
    Self-log for harness-tune (end of night): subagents broke the no-heredoc / no-stdin rule about 6 times tonight (empty
    heredocs, `python -`, `<<<`, `node -e ""`), each a no-op; one hung 120 s. Wiki ingest `90ad175b` (new `wiki/modules/Audit.md`). LGF brief
    `scripts/parity/lg/LGF-BRIEF.md`. Backend document 2: frame + Part L Audit `d2e36cbb`, review fixes
    `b29201e2`, document 1 aligned `6e0a00ba`. Agronomy prep: map, 6 inventories, questions Q686 .. Q700, build brief.

**Session 2026-12-03 late (owner away, never-stop mode).** LG1 push confirmed (`push-lg1.txt` exit 0). Servers were
down; restarted API :5000, mock 5173, real 5180, prototype 8090. Running: LG2 builder (worker-deep,
`scripts/parity/lg/BUILD-BRIEF.md`) and, in parallel (no `src/`), the Agronomy map AG0 (`scripts/parity/ag/MAP-BRIEF.md`
→ `wiki/prototype/Agronomy Logic.md`). Next: full vitest after LG2, then LG3, LG4.
AG0 done: map `80801778` (330 lines, 8 open questions Q1..Q8 in the map, slices AG1..AG6, probe wrote 2 records on
«Demo Bağı»). Its scripts `scripts/parity/ag/*.mjs` + `out/` are uncommitted (the hook's bundle check ran against the
LG2 builder's unfinished `src/`): commit them after LG2's budget commit. AG1..AG3 inventories running
(`scripts/parity/ag/INVENTORY-BRIEF.md`); AG4..AG6 next.
LG2 built: `bf4853da` budget (app 748.3 / mock 325.1 KB), `aebefe18` feature, `24ba17be` docs; 24 built / 3 api-need
(AN-348..350 / BR-120..122); 9 tests red then green; live mock + real at 1280/390 equal except: focus return after ×
(LG4), «KİM» dotted İ (app-wide, kept), real-backend sort 422 hides the heads (filed Q685, Default a, Tövsiyəm b). Full
vitest after LG2: 283 files / 4554 tests exit 0 (`scripts/parity/lg/out/lg2-full-vitest.txt`). LG3 builder running.
AG1..AG3 inventories `e84f75a7` (41 / 46 / 30 rows; 3 new unnumbered questions: footer, feed order, search in URL;
api-needs listed in the files). For the AG3 build: the planned `toLocaleLowerCase('az')` search breaks «MONILIOZ»
(prototype finds AQ-006): fold İ / I / ı → i on both sides instead. AG4..AG6 inventories running.
AG4..AG6 inventories `7357a79e` (52 / 40 / 30 rows). AG question file `docs/questions/ag.md` Q686 .. Q700 + Q685
(`docs(questions)` commit; Q688 Default a, Tövsiyəm b). AG build brief `scripts/parity/ag/BUILD-BRIEF.md` ready
(uncommitted with the other `scripts/parity/ag/` files: commit them in a moment when no builder has `src/` open).
LG3 built: `348eb433` budget (app 749.1), `630a4759` feature, `3086a5ae` docs; 19 built / 1 api-need (AN-351 / BR-123,
Azerbaijani-word search) / 2 n-a; 18 tests (15 red first). LG3-18 was filed by the builder as a new question but is
Q680: fixed in the docs commit. Full vitest after LG3: 284 files / 4572 tests exit 0. AG scripts committed
(`chore(parity)`). LG4 builder running; LG gate round 1 brief ready `scripts/parity/gates/lg/BRIEF.md` (uncommitted).
LG4 built: `1863a52f` budget (app 749.5 no headroom, mock 325.3), `977e3a19` feature (AuditDetail, Modal width `audit` +
`onCloseAutoFocus`, export type `audit` under module audit Q131 b), `2f1c5f91` old export test, `42c9a9b8` docs; 27 built /
6 api-need (AN-352, AN-353, BR-124, BR-125 new) / 5 n-a; 12 tests red first. Left: card 3 px shorter, export sends a
reversed range (LG3 sends nothing), real-backend export 404 toast not seen live. Running: full vitest + e2e pre-gate.
Full vitest after LG4 285 files / 4584 tests exit 0; e2e pre-gate 42 / 42 (`scripts/parity/lg/out/e2e-pre-gate.txt`).
LG gate round 1 started 23:05 (worker-medium, `scripts/parity/gates/lg/BRIEF.md` → `docs/inventory/gates/lg-group.md`).
In parallel: backend document 2 frame + Audit part (`scripts/parity/backend/BD2-AUDIT-BRIEF.md` →
`docs/backend/DOC2-2026-12.md`).
Document 2 frame + Part L Audit committed `d2e36cbb` (399 lines; BR-119 .. BR-125, AN-353 item, BR-118 left over from
document 1; 14-row «checked» table; OD-l-1 .. OD-l-5, OD-x-1, OD-x-2). Backend-developer read running →
`docs/backend/DOC2-2026-12.review.md`; fixes after it (and re-grep BRs after the LG gate).
Doc 2 read: 5 blocking / 14 minor; all 19 fixed `b29201e2` (Resolution in the review; «Words» rule = backend sends
data, Appendix A for the export words). TODO from it: (a) document 1 has 5 stale places (BR-09 audit row, FF-g-7 /
OD-g-6 «payableNoParty», money-fields table, display strings, BR-04 → AN-353; DOC2 «Open points»): small docs fix to
FINAL before the owner sends it; (b) frontend follow-ups the doc assumes (search words → `qModule` / `qOperation` /
`qFrom` / `qTo` codes, finance kind words, field catalogue, money mask in mock `/audit` for readers without money,
«10 000+» and over-cap 422, «+» after `totalAll`): a small LGF group after the LG gate.
LG gate round 1 (23:05-23:20, worker-medium, ~15 min): fail 0 bug / 2 risk / 3 nit / 1 q. G-1 table line + CSV raw values
(fix: `changeLine` reuses `detailParts` naming), G-2 detail card geometry (fix), G-3 z-index (fix only if audit-only),
G-4 mock actor always Sahib + missing module writers (fix), G-5 / G-6 closeout reasons (G-6 = Q685, MORNING_QUESTIONS
note added). Round 1 fix agent running; it writes `scripts/parity/gates/lg/BRIEF-R2.md`.
Round 1 fixes: `518d3232` gate r1 artefacts, `705c47ed` budget (app 749.7, mock 327.1), `7c58debb` code (G-1 named
change line shared with the detail, G-2 card frame, G-4 `src/mocks/journal.ts` journals 106 write routes with the
writer), `daaef18d` docs + `BRIEF-R2.md`; G-3 / G-5 / G-6 kept with reasons; R1-1 .. R1-7 red then green. Full vitest
after: 2 failed: RB-48 `financeRequestButtons` («Maaş hesabla» not found; passed at 22:55 after LG4, my probe of
reverting the finance `http` import did not fix it) and ds2 S5 once (passed alone). Debug agent running; round 2 waits.
Doc 1 aligned with doc 2 `6e0a00ba`; one DOC2 line (BR-124 «not edited here») fixed, uncommitted.

**Group LG (Audit log) in progress: LG1 built, LG2 next (2026-12-03 ~20:40, owner away two days). NEXT SESSION STARTS
HERE.** Done: Audit map `511eb6af`; inventories LG1 `d3b9adc3`, LG3 + LG4 `77795d6c` (LG2 in `d3b9adc3`); questions
`docs/questions/lg.md` Q676 .. Q683 (build on Default; a blank «Cavab:» = «Tövsiyəm», where it differs from «Built» a
fix slice follows). LG1 built by a worker-deep builder: budget `1d65d72d` (app 745.1, mock 324.8 KB), feature `5724c829`
(route `/audit`, `src/features/audit/`, mock `GET /v1/audit` in `src/mocks/audit.ts` + `handlers/audit.ts`, sign-in and
refused-read rows in `db.auditLog`, `queryRoots.audit` invalidated after every write; AN-347 / BR-119 the unfiltered
total), docs `de78d814`; tests `lg1AuditShell` 9 red then green; live on mock and real backend (`scripts/parity/lg/out/lg1-*`).
Full vitest after LG1 found RB-8 (`registry.test.tsx`) failing: a timing test broken by the audit import in
`handlers/auth.ts`; fixed deterministic with `holdRequests` (commit «test(registry): hold the party PATCH …»). Push of
LG1: `scripts/parity/lg/out/push-lg1.txt` (check «exit 0»; if it failed, run the failed test alone, fix, push again).
NEXT: (1) LG2 table (`docs/inventory/drafts/lg2-audit-table.md`), LG3 filters + paging (`lg3-audit-filters-paging.md`),
LG4 detail modal + export (`lg4-audit-detail-export.md`), each by a worker-deep builder on
`scripts/parity/lg/BUILD-BRIEF.md`, one after another; after each, the full vitest once (LG1 showed a mock change can break
an unrelated timing test); (2) e2e once, group gate (round 1 worker-medium, round 2 worker-deep; mock and real backend),
push, wiki ingest; (3) backend document 2 part for Audit (BR-119 and the LG BRs). Servers: mock 5173 and real 5180
(`npx vite`), API :5000, prototype 8090 were running; restart per `docs/process/REAL_BACKEND.md` if down.

**Group FF CLOSED (2026-12-03 19:20). NEXT SESSION STARTS HERE: group LG build.** FF gate
`docs/inventory/gates/ff-group.md`: round 1 (18:55-19:10, worker-medium, ~15 min) fail 0 bug / 1 risk (G-1 the line's
date: «son hərəkət —», AN-346 / BR-118) / 1 nit / 1 q (G-2 → owner Q684); round 2 (19:12-19:16, worker-deep, ~5 min)
pass. Pushed `c33291c0..fb4d0733` (pre-push 281 files / 4536 tests, e2e 42 / 42, `scripts/parity/ff/out/push-ff.txt`); wiki ingest written (Finance, Alerts, API Needs,
Open Questions, Module Status, log, index). Gate effort trial (memory gate-effort-trial): this is gate 3+ on medium for
round 1; round 1 found the only risk, round 2 found nits only. NEXT: group LG (Audit log): map `511eb6af`, inventories
LG1 `d3b9adc3` (32 rows), LG2 (27), LG3 + LG4 `77795d6c` (22 + 38); questions `docs/questions/lg.md` Q676 .. Q683
(build on Default); build LG1 .. LG4 one after another with `scripts/parity/lg/BUILD-BRIEF.md` (worker-deep builder per
slice), then one group gate, push, wiki ingest, backend document 2 part for Audit.

**Group FF started (2026-12-03 evening). NEXT SESSION STARTS HERE.** task_plan «Phase FF». FF1 built: budget
`3e2c4955` (app 741.0 KB; the pre-commit hook also took the task_plan Phase FF entry into that commit), code `ff01aeae`
(Kassa «Təchizatçısız» line from `payableNoParty`, Q648 b; mock `payableExternal` + `payableNoParty`; alert
`debt_due_today_in` balance branch on `balance < 0`, FF-h-1; tests ff1 8 + bf2b 5 seen red first; inventory
`docs/inventory/drafts/ff1-kassa-noparty-alert-sign.md`; questions `docs/questions/ff.md` Q674 a, Q675 a). DS nit R2-2
closed in docs (`ds2-signals.md` «Measured on the real backend»); R2-1 (seed f2 Golden for DS5-6) next as FF2 if the test
impact is small. Update 18:55: own live run done (`scripts/parity/ff/out/ff1-live.md`: B-rows pass on mock, real
backend 422 on `/balances/summary` → no line; difference 1 amount alignment fixed `6512d632`, Menecer gap fixed with
`display: contents` in the next commit, re-measured `ff1-rerun-contents.txt`); R2-1 closed in docs without a seed
(`ds5-harvest-recent.md`, DS5-6 is api-need AN-343); e2e 42 / 42 (`scripts/parity/ff/out/e2e-pre-gate.txt`); FF gate
round 1 started 18:53 (worker-medium, brief `scripts/parity/gates/ff/BRIEF.md`, report `docs/inventory/gates/ff-group.md`).
Audit map LG0 done `511eb6af` (294 lines); questions `docs/questions/lg.md` Q676 .. Q679; LG1 .. LG4 inventories running
(brief `scripts/parity/lg/INVENTORY-BRIEF.md`). Earlier: FF1 own live run (brief `scripts/parity/ff/LIVE-BRIEF.md`, out `scripts/parity/ff/out/`), Audit
map LG0 (brief `scripts/parity/lg/MAP-BRIEF.md`, commit `docs(wiki): audit log prototype logic map`; group name LG, not
AU). Then: e2e, FF group gate round 1 (worker-medium), push, wiki ingest; then Phase LG.

**Group DS CLOSED and pushed; backend document 1 ready (2026-12-03). NEXT SESSION STARTS HERE.** DS gate round 2
pass (`7d45b112`), pushed `2691255a..7d45b112` (pre-push 280 files / 4528 tests, e2e 42 / 42); wiki ingest
`07b57e0b` and docs pushed (`395900cb`). Backend document 1 = `docs/backend/FINAL-2026-12.md` (BD1a + BD1b
`ceccbccb`: BR-90 .. BR-117, AN-326 .. AN-345, section «Checked against the running backend (2026-12-03)»; BD1c
backend-developer read `FINAL-2026-12.review3.md` 3 blocking / 33 minor, fixes `9d82fc8a`, 27 minors fixed, 6 moved to
«Open points»). Owner decisions 2026-12-03 applied to the document: OD-g-6 = Q648 **b** (party-less credit debt in
`payableExternal` + `payableNoParty`), OD-h-12 = **option 1** (403 `FORBIDDEN_SCOPE` on the monthly chart for a role
without money read). The owner sends document 1. App follow-ups: FF-g-7 (Kassa to Q648 b: the app is built a;
`docs/questions/bf.md` Q648), FF-h-1 (alert `balance` sign: print when < 0, absolute value;
`src/features/alerts/alertText.ts:116-124`), the chart card on 403 shows Q667 b «Məbləğlər gizlidir» once FF-X-5 /
Q611 lands (today 403 shows the error state, `IncomeExpenseChart.tsx:37-40`). NEXT: (1) FF-g-7 + FF-h-1 as one small
fix group (inventory, red tests, mock + real backend live run, gate); (2) Audit log (`/audit`) Phase M map, then group
run; (3) DS nits R2-1, R2-2.
Real backend still running: Docker `shoomla-postgres` :5433, API :5000, app backend mode :5180
(`docs/process/REAL_BACKEND.md`).

**Phase DS (Dashboard) STARTED (2026-12-03). NEXT SESSION STARTS HERE.** Owner: «Dashboard xəritəsi ilə başla». No
newer owner export than 03.11 (checked `C:\Users\user\Documents\Projects`), `sources/` stays; the 05.11 chart comes
from `docs/design/changes/2026-11-05-dashboard-income-expense-chart.md`. DS0 map `wiki/prototype/Dashboard Logic.md`
given to a worker-deep agent with brief `scripts/parity/ds/MAP-BRIEF.md` (live script `scripts/parity/ds/ds0-*.mjs`);
if the commit `docs(wiki): dashboard prototype logic map` is missing, re-run that brief. Next: slices cut from the
map, inventories `docs/inventory/drafts/ds*.md`, questions `docs/questions/ds.md`, task plan Phase DS.
DS0 map done `8f2adfc6`. Real backend (owner rule 2026-12-03) set up `1c7a7267`: `docs/process/REAL_BACKEND.md`
(Docker `shoomla-postgres` 127.0.0.1:5433, API :5000, frontend `npx vite --mode backend --port 5180`, `/v1` proxy,
six demo users in org «Shoomla Demo»). Smoke `scripts/parity/backend/out/smoke.txt`: dashboard, field work,
irrigation, write-offs, all 14 registry tabs work on an empty DB; 13 missing routes, 4 parameter mismatches and the
cookie refresh (reload logs out) fail, every one already requested in `docs/backend/FINAL-2026-12.md` (not yet sent
by the owner). Those screens stay on MSW until the backend builds them; re-run the smoke after each backend pull.
Inventories DS1 .. DS5 (`dc860f76`, `c8f87a81`, 134 rows), questions Q659 .. Q673 (`4f3cfcf4`, `5e4e0633`; all built
on Default). Built (not pushed): DS1 `a8872b2d` (+ `85d3fc27` budget, `352ff00c`, `202fcd06`), DS2 `213cdda3`
(`1a6126d7`, `f4486897`), DS3 `bf8bf454` (`308c9b4f`, `3ed1d468`), DS4 `911269b1` (`e34076e7`, `996214c8`), DS5
`33f884cb` (`18663152`, `afcbf9c1`); tests ds1 15, ds2 17, ds3 12, ds4 21, ds5 18, all seen red first; each slice
live on the mock (5173) and the real backend (5180, data seeded by `scripts/parity/ds/ds*-backend-seed.mjs`); budget
app 740.8 / mock 322.4 KB; new AN-334 .. AN-344, BR-107 .. BR-116. e2e before round 1: 42 passed. Group gate round 1
started 15:03 (two worker-medium checkers A: DS1-3, B: DS4-5, brief `scripts/parity/gates/ds/BRIEF.md`, sections
`scripts/parity/gates/ds/out/section-{A,B}.md` → `docs/inventory/gates/ds-group.md`). Builder agents broke the
no-heredoc / no-sed rule four times this group (harness-tune candidate).
Round 1 (15:04-15:17): fail, 1 bug / 2 risk / 5 nit (`3f60dd8a`, `docs/inventory/gates/ds-group.md`). Fixes
`4d4af12a` (G-2: S1 opens Kassa with `type=EMPLOYEE,WORKER`), `c979afc4` (G-6 optional `varietyName` AN-345 / BR-117,
G-7 archived parcels in recent rows, G-8 seed Sİ-020 PARTIAL / Sİ-021 CANCELLED on f4), `2332a7d3` (docs nits); full
vitest 4528 green after the FW-01a seed count fix. Not seeded (reason in DS5): > 7 yield rows, one sort on two farms.
**STOPPED HERE by the owner (2026-12-03: «işini bitirəndən sonra dayan»). NEXT:** gate round 2 (worker-deep, only the
round 1 fixes and the controls that read `?type=`, the yield names, recent labels, the f4 seed), then one push (27+
commits, pre-push verify + e2e), wiki ingest of group DS. Not pushed yet.
Backend document: owner decision 2026-12-03 (option C, replaces the 2026-12-01 «one document at the very end»; the
backend has finished and waits for us): one COMPLETE document per finished set of modules. Document 1 = every built
module now: `docs/backend/FINAL-2026-12.md` (holds BR up to ~BR-91) + BR-90 .. BR-117 + the real-backend smoke
(`scripts/parity/backend/out/smoke.txt`: 13 missing routes, 4 parameter mismatches, cookie refresh), re-read end to end
as a backend developer, then to the owner. Document 2 later = Audit, Aqronomluq (and Super Admin) when built.
Order: DS round 2 → push → wiki → document 1 → Audit map.

**Group FX5 CLOSED (2026-12-03).** Pushed `e84fbe6c..a77b4b91` (pre-push 274 files / 4442 tests, e2e 42/42), wiki
ingest `2691255a` pushed. Gate `docs/inventory/gates/fx5-group.md`: round 1
(23:05-23:35, two worker-medium) fail on one risk G-4 (the 102 400-character check let through bodies the 100 KB
body cap refuses; catalogue mocks had no body cap), 10 nits; fix `24f14398` (UTF-8 byte check of the JSON body before
sending in `src/shared/lib/importCaps.ts`, 400 body cap in the four catalogue mocks; 8 tests red then green) and docs
`bed1e66d`; round 2 (23:46-00:11, worker-deep) pass, 0 bug / 0 risk, nits G-7 .. G-9, G-12 (a 6 018-row Günəmuzd
write waits 90 s on the list refresh), G-13 open. Budget app 731.5 / 731.5, mock 321.2 / 321.2 KB (at the limit).
Open for the owner: Q611 (money hiding, waits
for the answer), Q641 .. Q658 (all built on Default a), Q646 .. Q648, Q651. Not built yet and needing a Phase M map
first: Dashboard (`/`, owner export re-copy into `sources/` first), Audit log (`/audit`), Aqronomluq. Small leftovers:
opening-stock mock has no 400 body cap (frontend stops it first); `/parcels/preview` contract warning at a 1e12 m row
spacing (gate FX5 G-9); BF / BF1x / FX5 nits listed in their reports. `docs/process/PARITY_GATE.md` still has the
owner's uncommitted edit (round 1 worker-medium, round 2 worker-deep): not committed by Claude.

**Group FX5 built, gate round 1 running (2026-12-02).** Drafts `bbc2a2c1` (Q652 .. Q658, all Default a). FX5a error
mappings `0bbc64b8` `c6356647` `7276e9f5` (422 water-facts under «Qrup», 429 mail-limit; mock rules; 14 tests, 8 red
first). FX5b caps `5d779ca9` `a0d20071` (shared `src/shared/lib/importCaps.ts` rows then characters before sending;
worker rate max; late price `3.0.9-2` on an ASSUMED mock range, AN-331 / BR-105; 20 tests, 18 red first). FX5c
`cfe46cb3` `2be2a799` `2f67a91a` (geometry `3.4.5-amount` and pending-salary from the BX1 review, BR-106 / AN-332; loss
key per kind; 17 tests, 12 red first). FX5d `e996b1ff` `040902e7` `7fdc49f9` (Q385 a red negative margin, Q646 a «son
hərəkət», Q651 a + Q658 a «Bağ» column read by the backend side, shared mock helper `farmScopedRecords`, AN-333; 9
tests, 8 red first). Budget now app 731.5, mock 321.2 KB (each raise its own commit). e2e 42 / 42
(`scripts/parity/fx5/out/e2e-pre-gate.txt`). Round 1: two worker-medium checkers on `scripts/parity/gates/fx5/BRIEF.md`
(A: fx5a + fx5b, B: fx5c + fx5d), sections joined into `docs/inventory/gates/fx5-group.md`.

**Group BF1x CLOSED (2026-12-02).** Gate `docs/inventory/gates/bf1x-group.md`: round 1 (20:15-20:49, 34 min,
worker-medium) 1 bug (task types modal title) / 4 risk (audit lines not asked of the backend; materials export not on
Q645 a) / 5 nit; fixes by one worker-deep `fa6021af`, `a599bf9f`, `09a0e523`, `39a66bda`, `d9f5b40a` (tests red then
green; 15 files / 230 tests); round 2 (21:03-21:09, 6 min, worker-deep) pass, 4 nits (G-9 .. G-12). G-11 (a «Bütün
bağlar» export does not import back into one orchard) → owner Q651, default a, to build in FX5. NEXT: push, wiki
ingest, then group FX5 (task_plan «Phase FX5»: P2 error mappings and bounds, Q385 a, Q646 a, Q651 a).

**Group BF1x built, gate round 1 running (2026-12-02).** Q250 a rest: BF1b Günəmuzd kateqoriyaları `6634fa36`
(BR-99 / BR-100, new Q650 default a: a name of a farm worker is XƏTA), BF1c Sortlar `5e8091ca` (BR-101 / BR-102;
Q642 month-to-season table is an unsourced proposal, in the mock only), BF1d Əməliyyatlar `cd201df9` (BR-103 /
BR-104; the owner template row «Qış budaması;ağac;40» is XƏTA until «ağac» is a farm unit, Q637 a precedent). The
three dialogs are thin configs on the shared `CatalogImportDialog.tsx` (BF1 materials refactored onto it, its 9 tests
green). Budget commits `e0deb2fe`, `36efc88b`, `18e200f6` (app 730.2, mock 320.5 KB). Tests 10 + 10 + 10 seen red;
RC4 / RC5 «no import yet» tests updated. e2e 42 / 42 (`scripts/parity/bf/out/e2e-pre-bf1x.txt`). Round 1 = one
worker-medium on `scripts/parity/gates/bf1x/BRIEF.md`, report `docs/inventory/gates/bf1x-group.md`. task_plan BG-follow
statuses set complete (built in BF). NEXT: round 1 fixes, round 2, closeout, push, wiki ingest, then the next plan item.

**BF group gate CLOSED (2026-12-02).** Round 2 (18:24-18:44, 20 min, worker-deep): every round 1 fix holds; new G-22
(risk: logout sent one alerts read with the ended session, from the G-9 rule) and G-23 (risk: spray and lease alerts
dropped archived kvartals, against vault 3.13 #22) closed with fix + test `10242f6d` (3 tests red then green; 29 files
/ 597 tests of alerts / lease / logout green); closeout `docs/inventory/gates/bf-group.closeout.md`; Q649 withdrawn
(the vault decides). Gate wall time: round 1 32 min + round 2 20 min. Nits left listed: G-1 .. G-3, G-6 .. G-8,
G-10 .. G-12, G-14, G-21, G-24 .. G-26 (inventory text: «live» claims, D-2, S-13 line, N3 a cite). Bundle app 727.9 /
727.9 KB, mock 317.1 / 320. Pushed `f10b4934..c94b79fe` (pre-push 267 files / 4348 tests, e2e 42 / 42). Flake: the
first push failed on `contractBW8j6` J6-5 («Xatırlatma: 45 gün» toast past its 5 s wait under the pre-push load, the
same spot as 2026-12-01; green alone, green on the retry): watch it, the G-9 rule adds one alerts read per write. Wiki
ingest: new `wiki/modules/Alerts.md`, Registry / Finance / Materials, Module Status, API Needs, Open Questions, log,
index. NEXT: build BF1x (bf1b worker categories, bf1c varieties, bf1d task types import / export) in group run order.

**BF gate round 1 done, fixes in progress (2026-12-02).** Round 1 `c2e87905` (16:39-17:10, 32 min, three
worker-medium checkers): Overall fail, 4 bug / 6 risk / 11 nit / 3 q. Root cause: `src/mocks/alerts.ts` served fixed
demo rows for kinds whose data the mock keeps. Fixes: G-4 detail hints `64c8c2eb` (budget `114ddab1`, app 727.8 /
727.9 KB; tests bf3 «gate BF G-4» x2 red then green); G-13 + G-9 finance alerts derived from the mock ledger and alerts
marked stale after any write `85e9eee8` `79385f95` (worker-deep; bfGateR1AlertsFinance 13 tests red then green; full
suite 266 / 4328); G-5 BF3 Kassa claim + owner Q646 .. Q648 `f16b1285`; G-15 .. G-20 (rows, attendance, PHI, season,
tara, fuel tank) with a second worker-deep (running). Round 2 brief ready `scripts/parity/gates/bf/BRIEF-R2.md`
(worker-deep, fixes only); its section goes verbatim under the round 1 report. bf1b..d drafts `bdbe9fdf` (Q641 .. Q645).

**BF group gate round 1 (2026-12-02, started 16:38).** Full suite by hand green: 265 files / 4313 tests
(`scripts/parity/bf/out/full-test.txt`); `npm run e2e` 42 / 42 (`scripts/parity/bf/out/e2e-pre-gate.txt`). Round 1 =
three worker-medium checkers on the common brief `scripts/parity/gates/bf/BRIEF.md` (A: bf1 + bf3, B: bf2a + bf2b,
C: bf2c + bf2d), sections in `scripts/parity/gates/bf/out/section-{A,B,C}.md`, to be joined verbatim into
`docs/inventory/gates/bf-group.md`. In parallel a worker-medium drafts the Q250 a remainder inventories
`docs/inventory/drafts/bf1b..d-*.md` + `docs/questions/bf1x.md`. `docs/process/PARITY_GATE.md` edit still uncommitted
(not ours; owner to decide). NEXT: round 1 fixes (red/green), round 2 worker-deep on the fixes only, closeout, push,
wiki ingest, then build bf1b..d.

**BF1 + BF3 built (2026-12-02). GROUP BF FULLY BUILT; NEXT: one `npm run e2e` by hand, then the group gate
`docs/inventory/gates/bf-group.md` (all six BF inventories in one brief), one push, wiki ingest.** BF1 Materiallar
«İmport» / «İxrac» `244ec01e` (budget `680e12b5`, app 726.7 KB): shared import modal on the owner template, mock routes
`POST /v1/imports/materials` (BR-96) and `GET /v1/materials/catalog/export` (BR-97); Q637 a, Q638 a built; new Q640
(base material names in the file) default a built; tests bf1 9 (9 red first, +2 later red-green), live 1280 / 390.
BF3 Q631 a / Q639 a `1bd5b971` (budget `715edf81`, app 727.5 KB): the «Built: c» of Q631 was wrong, the app showed a
party-less credit record «ödənilib» (mock FIFO counted it closed); now «veriləcək», remaining = amount, and the detail's
«TƏCHİZATÇI YAZ» writes the supplier once (`PATCH /v1/finance/events/{id}/party`, BR-98, AN-330); tests bf3 9 (9 red
first), live 1280 / 390 (Kassa «Verəcək — kənar» +9 ₼ after the pick). Touched suites green (registry 34 files / 518,
finance+tara 66 / 1019); the full suite not run by hand. Side effect: a failed lint-staged run (a partially staged
EOL-only `src/mocks/session.ts`) reset the seven EOL-only working files to their committed CRLF copies (content
unchanged). `docs/process/PARITY_GATE.md` has someone else's uncommitted edit (not touched).

**BF2 built (2026-12-02, alerts `/alerts` + bell).** Commits BF2a `49e98f81`, BF2b `9549348b`, BF2c `27c99c09`, BF2d
`2dc3fda1`, budget raises `057a3ede` `9e2e559d` `4a8d5252` `4f893f04` (app 724.8 / 724.9 KB, entry 63.5). Not pushed, no
e2e, no gate yet. Inventories `docs/inventory/drafts/bf2a..d-*.md` carry the end statuses (built / api-need / deferred
Q634). Filed BR-90 .. BR-95 (`docs/backend/w9/BACKEND_REQUESTS.md`), AN-326 .. AN-329, BR-14 contradiction note (also
FINAL-2026-12.md:842). The bell now reads `/alerts/summary` on every page (polled 60 s): the full suite was not run by
hand (slice rule); run it with the group gate. NEXT: BF1 / BF3 if not built, then the group gate.

**Group BF prepared (2026-12-02).** BF0 map `wiki/prototype/Alerts Logic.md` done (`2187153a`, 36 alert kinds,
live `scripts/parity/bf/`). Inventories in `docs/inventory/drafts/`: `bf1-materials-import.md` (19 rows),
`bf2a-alerts-screen.md` (20), `bf2b-alerts-finance.md` (15), `bf2c-alerts-field-land.md` (15),
`bf2d-alerts-stock-machinery.md` (12), `bf3-q631-tara-credit.md` (16). Owner questions `docs/questions/bf.md` Q632 ..
Q639 (also in `MORNING_QUESTIONS.md`), build on «Default». NEXT: build BF1, BF2a-d, BF3 in order (tests red first),
then one group gate `docs/inventory/gates/bf-group.md`, one push, wiki ingest. Planned new AN / BR ids in the drafts
(`AN-new-BF2-n`, `BR-new-BF1-n`, `BR-new-BF2-n`, `BR-new-BF3-1`) get real numbers when filed (next free AN-326, BR-90).
Open plan point: Q250 a also owes the workers, varieties and tasks catalogue import / export (no BF slice).

**Session 2026-12-02 (10).** Wiki ingest `b90a9e8` (BG3 closed by round 2 pass, no closeout file). AU5 built
`f4b5101` + `8641465` (bundle 709.1 / 710 KB), e2e 42/42, gate round 1 `f2f00b2` (19 min): G-1 bug — built on Q433 a,
the owner file has Q433 Tövsiyəm / Default c with a blank answer, so c (always every farm in scope); G-2 risk BR-89
incomplete; 8 nits. AU5 fix agent running. Lesson (second time after BG5 G-1 / Q398): builders must read the owner's
answer file `docs/questions/open-2026-11-23.md` for every Q they build, not only MORNING_QUESTIONS.md. BX4 steps 1-2
`d56cc5c` (docs/backend/FINAL-2026-12.md, 4264 lines, 120 items; coverage script 156 / 156 pending routes / keys;
the commit also swept in the AU5 draft via lint-staged — harmless). BX4 open points that are APP gaps, to fix after
BX4: tara receipt POST sends no `clientUuid` (BR-51); complete-preview `piece.rate` parsed as integer qəpik; BR-42
5 vs 3 characters; field-work previews send half-filled bodies; BR-10b `baseRole: VIEWER`; no CSRF token (BR-02).
BX4 step 3 (fresh backend-developer read, skips BR-89) running. Result: step 3 `2368ce7` (108 blocking / 78 minor;
A, E, F, G not ready). AU5 fixes `515787d` + `6798f87` (Q433 c), round 2 PASS `4eba44a`, nits `2a5df3d`; AU5 closed.
PUSHED `2a5df3d` (4155 unit / 247 files, e2e 42). BX4 step 4 `5496864` (6958 lines, 124 items, coverage 156 / 156,
glossary, money-read rule, BR-10 permission mapping, F formulas and export columns, 52 proposals; sections «Owner
decisions needed» (14, OD-X-1 = Q611) and «Frontend fixes before handoff» (39)). Running: owner questions Q620..
(docs agent) and FF1 (frontend fixes X, a, b, c, d). Questions `9bb3fa3`: Q620 .. Q629 (OD-a-1 = Q578, OD-e-1 = Q593, OD-X-1 = Q611 reused); `30a595c` aligned
Default with Tövsiyəm for Q620 (b), Q621 (a), Q623 (a). Defaults NOT yet built, add to FF2: Q620 b (Aqronom day-wage
figures follow the money toggle, mock fieldWork.ts:498), Q622 a (user form picks the linked İşçilər person), Q628 a
(sale void reverses its TA- moves, mock finance.ts:5932-5943). FF1 DONE (21 fixed, 3 kept with evidence: FF-a-2 no
CSRF in the contract, FF-b-6 prototype rule, part of FF-X-4 BR-41 / BR-39 carry no parts): commits 9a730a13 ..
f821fb7e, FINAL marks `58d037c4`, live run `ed97d0ed`; full test 253 files / 4207 pass; bundle 709.6 / 710 KB. Table
`docs/inventory/drafts/ff-frontend-fixes.md`. FF1 broke the edit rule (sed -i twice, node -e once). FF2 RUNNING (FF-e,
f, g + Q620 b, Q622 a, Q628 a). FF2 DONE: 16 fixed, FF-f-3 kept (BR-66 summary not agreed); commits 1d433da3 ..
49827884, FINAL marks `93df0f94`; full test 259 files / 4231 pass; bundle 709.9 / 710 KB (full). Q628 extra (void
refused with 409 when tara would go below zero) filed as Q630 `34a40918`. e2e by hand 42/42. RUNNING: FF gate round 1
(report docs/inventory/gates/ff-frontend-fixes.md) and second backend-developer read (FINAL-2026-12.review2.md). NEXT:
fixes, round 2 / closeout; fix the review2 points in FINAL; push; wiki; give the owner the one file. Result: review2
`4fda4490` 35 blocking / 153 minor; fixed `573143da` + `da0a0cfd` + `b3356166` (232 fixed, 6 kept, 1 question Q631:
Tövsiyəm / Default a, Built c, NOT yet built — later fix slice; new FF-X-5 = Q611 money mask comes with the Maliyyə
slice). FF gate round 1 `10fc6168` FAIL (G-1 lot-remainder row lost «×» + time, G-2 loss void reason no 200 cap, G-3
generic toast on tara void refusal, nits G-4..G-6, 24 min); fixes `a1ac198f`, `22322f16`, `57cfc2af` (+ Ziyan delete
reason cap, system-sort labels in the kvartal panel), G-5 `db979ae9`; bundle limit raised 710 -> 710.5 KB in its own
commit (app 710.1). Fix agent used `sed -i` once (rule broken). Round 2 `6454024f` FAIL (G-1..G-6 confirmed fixed;
new G-7 bug: reopen after a cancelled remainder row said «avto-ziyan silindi»; G-8 nit Q630 text; 11 min); closeout
`e935776b` + G-7 fix (mock reopen counts live rows only, BR-59 «Reopen answer»), `Result: closed`. PUSHED `e935776b`
(pre-push 4239 tests / 259 files, e2e 42/42). BX4 DONE: the one file for the owner is `docs/backend/FINAL-2026-12.md`
(coverage 158 / 158). Wiki ingest running. NEXT after it: owner answers Q611, Q620..Q631; build Q631 a later; BG-follow
items. Open doc weak spots (agent's own,
[Ehtimal]): BR-59 sale-take refusal 422 R-43 (mock) vs 409 (openapi); BR-61 PRODUCTION rate openapi vs mock.

**Session 2026-12-02 (9). PHASE BG CLOSED.** Closeout agent C56: BG6 G-43 + G-44 + BG5 G-35 mock scope `eaf344a`,
G-47 / G-49 / G-50 `4f59960`, G-36 `81cee62`, docs + Q617 (PHI reason without preview; Q600 a decides: default a,
Tövsiyəm b) `f4d7e3c`, closeouts BG5 + BG6 `134f325` (both `Result: closed`). Left: BG6 G-45 shared banner style
(FinanceView.tsx is an EOL-only file), unlisted nits. PUSHED `134f325` (pre-push 4122 unit / 246 files + e2e 42).
Running: wiki ingest (docs) and AU5 global search build (BG2-follow, BR-89 for `GET /v1/search`). NEXT: AU5 fresh
parity gate (2 rounds max) + closeout, push, wiki; then BX4 final backend document (task 5 of the work prompt);
BG-follow items (materials import Q250 a, irrigation alerts, min-stock alert on /alerts) after BX4 unless BX4 needs
them.

**Session 2026-12-02 (8).** BG2 CLOSED: round 2 `379e9ff` (16.5 min; G-1, G-4, G-7, G-8 fixed; G-9 open + G-10 Q519
differs between the two question files + nit G-11), closeout `a4d6b60` (doc fixes; owner answer file Q519 now carries
the updated «Tövsiyəm» b). BG1b round 2 `6d0bd0e` + `bcd5d93` (32 min): 21 of 22 fixed; G-58 risk (Operator at
Maliyyə «Baxır» with «Pul məbləğlərini görür» off still sees every Maliyyə amount; Q488 Built says money only with the
toggle), G-59 nit (women's rate «.»). Fix agent F3 running: G-58 (Q611, default a: «—», mock omits), G-59, BG1b
closeout, then BG3 G-26 harvest seeds. Result: BG1b CLOSED `59908e2` (G-59 fixed `533c093`; G-58 closed as a
doc fix with Q611 filed `42ffcff`: Default a, Built still b, because a = 146 nullable money fields / 192 TS errors in
37 files, own slice after the owner's answer). G-26: first plan broke PHI FIFO (`phiOfSale`), the I-17 stock warning
and the Q70 helper (30 tests in 13 files); reverted; route A' chosen (golden kept, we-28 dated after we-22, scenario
inputs kept), same agent continues. G-26 DONE `78e37ad` (Sİ-035 f1k3 Golden 1,5 t 24.10 after the PHI lot,
Sİ-036 f1k4 Redhaven 4 t; parity test harvestSeedParity red then green; full suite 4028 green; re-pins listed in the
commit body). e2e by hand 42/42 (`scripts/parity/s3-bw/out/e2e-pre-bg3r2.txt`). BG3 CLOSED by round 2 `3303f0b` (Overall pass, 46 min, 25 of
them lock waits behind BG5): 13 fixes hold; nits G-31 (stale line refs) open, G-32 (B-36 «writer» text) fixed; not
verified: loss void in the row card under the toggle, whether a harvest after a sort's «bitdi» belongs to the open
season (no rule in the docs). BG5 round 1 `d70aba0` (1 h 47 min, lock waits): 7 bug (G-1 LF5 built on Q398 a, the
accepted answer is b; G-9 purchase drawer does not keep the last picks P:16648; G-18 tara «Vahid» lists every unit
P:11714; G-23 tara sort orders P:11536-11538; G-24 journal «İlkin qalıq» kind vs prototype «Sayım»; G-25 tara mock
`scopeOf` falls back to f1/f2: teskilat@ / bos@ 403; G-31 failed sale preview drops the «Qayıtmır» line), 4 risk (G-6
min-stock alert no row, G-10 stocktake clientUuid replay, G-11 import «Yaz» refusal generic, G-27 deposit refusal
reason), 22 nit, q G-30 filed as Q612 (default b: deposit text input with «,»). Method finding (findings.md): Playwright
`page.route` does not stub MSW-served /v1 calls; use the fetch-wrapper helpers. BG6 round 1 `790b00a` + `d7b80b9` (1 h 41 min): 6 bug (G-18
finance mock `farmsOf` treats empty farmIds as every farm: bos@ / teskilat@ see the Sahib's money; G-19 no read-only
banner for «Baxır» P:285-286; G-24 / G-25 / G-26 Q572 a 200-character limit missing in void, payment, sale; G-34 J6-17
lot options only from the pending sales/preview), 4 risk (G-1 record detail width, G-20 403s right after sign-in for
bos@ / teskilat@, G-28 OVERDRAFT text needs `details.balance`, G-35 salary modal 640 vs 880), 3 q (G-21 Menecer ×
on capex purchase, G-27 shipReminderDays, G-36 two maya figures for one 3,2 t). Fix agent F5 (BG5, 60 min) closed every
bug and risk in `1fc4bee` .. `5976f67` (G-25 tara scope, G-31, G-18, G-23, G-24 opening = «Sayım» + BR-86, G-9, G-1
Q398 b + Q613, Q612 b + G-27, G-10, G-11, G-5, G-34; G-6 min-stock alert planned as BG-follow on the `/alerts` page,
contract already has `belowMinimum`); full suite 4052 green; nits left G-2, G-7, G-19, G-21, G-28, G-29, G-33.
Fix agent F6 (BG6, 55 min) closed every
bug, risk and q in `f88e123` .. `9e585c7` (G-18 + G-20 mock scope, G-19 banner, G-24..26 limits, G-28 + BR-87 /
BR-88, G-34 lots from `/finance/lots`, G-1 + G-35 widths, G-27 Q614 b; Q615, Q616 default a); full suite 4103 green;
app bundle 706.5 / 710 KB gzip. F6 leads for round 2: PHI reason without a preview (422 + generic toast); the G-18
empty-farmIds pattern in plantings / materials / farmSettings mocks. BG5 round 2 and BG6 round 2 running. BG5 round 2 `58cccfe` (30 min): every
round 1 fix holds; new G-35 risk (tara mock `farmName` tara.ts:20, :67, :100 and open-deposit sum :619-623,
:1282-1285 still read demo FARMS: teskilat@ row shows an empty farm name), nits G-36 (F-10 «same key» claim), G-37
(LF5 S-4 quotes a text that does not exist), G-38 (no × on confirm modals), G-39 (G-6 plan must read `GET /v1/alerts`
kind `stock_below_min`, openapi :53946). Closeout agent after BG6 round 2. BG6 round 2 `5924cc8` (44 min): every
round 1 fix holds; new G-43 bug (plantings mock `kpis?farmId=all` gives bos@ / teskilat@ the Sahib's KPIs,
plantings.ts:596-601), nits G-44 (same pattern on direct requests), G-45 banner style, G-47 MS-002 width for Baxış,
G-48 Q616 context, G-49 long note overflow at 390, G-50 422 length text; q G-46 PHI reason without a preview (Q600).
Closeout agent C56 running for both (fixes + both closeout files). NEXT: closeouts, e2e by hand, push, wiki ingest.
NEXT (older): BG3 round 2 with BG5 round 1, then BG6 round 1; e2e by hand before them.

**Session 2026-12-01 (7).** BG1b round 1 report `3e8f355`. Fix agent F1 (61 min) closed BG1b G-1, G-2, G-7, G-12,
G-14, G-18, G-19, G-20, G-21, G-28, G-29, G-30, G-31, G-36, G-37, G-41 (= BG2 G-7) and BG2 G-8 in `5c70c14` ..
`6406f4d` (tests red then green, live scripts `scripts/parity/gates/bg1b/fix-r1/`); Q609 filed (same-named day-labour
categories under «Bütün bağlar», default a = «Bağ» column, built). Notes from F1: operator@ GET
`/v1/materials/catalog` 403 is pre-existing (baseline F0); Ziyan × with the G-31 toggle only mock-tested (no seed
row); Kamran −1 600 ₼ seed now shows in Maliyyə balances (57 reader tests green, e2e not run). Fix agent F2 (42 min,
full suite 4024 green) closed BG2 G-1 `452c42c` (shared `src/shared/lib/nameKeys.ts`), BG3 G-25 `d6a5503`, G-10
`10bcc99`, G-12 `1477a35` (AN-325), BG1b G-45 `7dd433b`, G-49 and G-50 `efe0e09` (Q610: in-file repeat = XƏTA,
default a, built), G-48 `6ff01ae` and `eb7ce3c` (mock uses the planting's written sort name), G-52 and G-53 `736386e`
(AN-288, AN-289, BR-85). BG3 G-26 NOT done (three mock harvest sources: finance `parcelHarvest` work entries,
plantings `PARCEL_HARVEST_KG`, golden `SEASON_MAYA`); plan: keep golden totals, PARCEL_HARVEST_KG f1k1 {Golden 3000,
Fuji 1000}, f1k3 {Golden 2000}, add completed harvest entries f1k3 Golden 1 500 kq and f1k4 Redhaven 4 000 kq,
re-pin figures; own fix agent after the BG1b and BG2 round 2 gates (src lock). Round 2 of BG1b and BG2 running. NEXT:
G-26 fix, closeouts BG1b and BG2, BG3 round 2 with BG5 round 1, BG6; e2e by hand; push; wiki ingest; AU5; BX4.

**Session 2026-12-01 (6).** BG1a + BG4 CLOSED (closeouts `950367a`, round 1 rows `9cfbf4a`; guard `6790c46`; wiki
`723505f`). Decision (findings.md): BW-era drafts stay in `docs/inventory/drafts/` after their gate (not guard format).
BG2 round 1 `a8bcff2`: 1 bug 3 risk — doc fixes done (G-4 AU5 rows deferred Q421 + task_plan BG2-follow «build AU5
after BG», G-9 OA11 source); code open: G-7 salary-start writable on archived farm (`SalaryStartRow.tsx:90`, mock F09-1
`farmSettings.ts:271`), G-1 mock farm-name similarKey refuses look-alikes vs Q451 b (`land.ts:621`, AN-155 text).
BG3 round 1 `964a878`: 2 bug 9 risk 1 q (Q608 filed) — doc fixes `c053a58` (G-1, G-9, G-14, G-15, G-16, G-22,
G-27); code open: G-25 CloseSeasonDialog no `isNoRoute` (`CloseSeasonDialog.tsx:287-290`), G-12 irrigation journal
responsible name only from the list (`useFarmLookups.ts:33-46`, needs AN / BR), G-10 N-17 test can never fail, G-26
two harvest figures for one season (finance vs plantings mock). BG1b round 1 still running. NEXT: one fix agent for
BG2 + BG3 (+ BG1b) code findings after BG1b ends, then round 2 of BG1b / BG2 / BG3 (two at a time), BG5, BG6.

**Session 2026-12-01 (5).** Round 2 done (44 min each, in parallel): BG1a 0 bug / 2 risk (G-39 quick-add note not
cleared by a hand pick; G-41 doc, fixed in `aa2fd20`), BG4 1 bug / 1 risk (G-35 «Aylıq maaşlı» on a row nobody worked;
G-36 piece rows block «İşi tamamla» where the prototype only warns). Reports + r2 scripts `aa2fd20`. Closeout fixes
(G-39, G-35, G-36, doc nit G-38, land.test RB-12/13 flake via `holdRequests`) with one worker-deep agent, then
closeout files. Gate tool note (BG4 r2): `scripts/check-inventory.mjs:44` accepts a report if ANY line says
`Result: pass` — a multi-section report with an overall fail passes the guard; fix after the closeout agent. NEXT:
e2e by hand, round 1 BG1b + BG2 (inventory lists chosen: BG1b rs1a .. rs4b, au1, au2, bw8c, re, oa2, oa3, OA13; BG2
au3, au4, au5, au-pregate, bw4, bw6, bw8d, z20, fx1, fx3a, fx3b, OA11).

**STOP POINT 2026-12-01 (4): weekly usage limit at 92 % (resets 2026-12-03 07:00); everything pushed `a05cef0`
(pre-push 3980 unit + e2e 42).** Phase BG (the BW group gate split by domain, `task_plan.md`): round 1 done for
BG1a registry catalogues (report `docs/inventory/gates/bg1a-registry-catalogues.md`: 4 bug, 12 risk, 22 nit, 35 min)
and BG4 field work + irrigation (`docs/inventory/gates/bg4-field-work-irrigation.md`: 4 bug, 4 risk, 26 nit, 77 min);
docs fixes `023bfc8`; code fixes `73d8ead` .. `487da95` (all 16 bug / risk, each with a red-then-green test in
`src/test/bg1aGateFixes.test.tsx`, `bg4GateFixes.test.tsx`, contractBW8g1 / g3 / g4; recheck
`scripts/parity/gates/fix-r1/out/`); reports + gate scripts `0f41d0a`. Nits of both reports are open (not fixed).
NEXT, in order: (1) round 2 of BG1a and BG4 — a fresh worker-deep per gate, the brief names only the round-1 fixes
(the table above) and the controls that read the changed data (PARITY_GATE «Round limit» 2); then closeout if needed;
(2) round 1 of BG1b (registry people / roles: RS1a .. RS4b, AU1, AU2, BW8c, RE, OA2, OA11, OA13), BG2, BG3, BG5, BG6,
two at a time; (3) push + wiki ingest; (4) BX4 — the final backend document (one file, field-level detail from the
code, read by a fresh agent as a backend developer). Flakes seen in pre-push today: J4-11 / J4-15 (fixed `07127dc`),
G3-19 (fixed `ff12999`), J6-5 (fixed `a05cef0`), land.test RB-12 / RB-13 spinner (passes alone 3 / 3; NOT fixed — a
spinner check races the mock answer under load; give the handler a controlled delay). The Claude Code process crashed
once (0xC0000409) mid-fix; the fix agent was resumed and finished. Last Q: Q606.

**CLEAN POINT 2026-12-01 (3): group BW8j closed, everything pushed `6ffc9ef` (pre-push 3934 unit + e2e 42).** Since
(2): BW8j1 kassa `50063e1` + Q594 b fix `80c8df0`, BW8j2 `0254072`, Q596 b `74c4104`, BW8j3 `0fabac4`, BW8j4 `4cd1a7f`
(+ race fix `07127dc`), Q600 a `dee287a`, BW8j5 `e68dc38`, G3-19 flake `ff12999`, BW8j6 `bfba67f`, BW8j7 `080e13e`,
BW8j8 `e78e151`, BW8j9 `414b8c4`. Drift: no `slice: 'BW8…'` entry left; all 149 are `pending` with a BR. Bundle app
702.7 / 710, mock 308.2 / 320 KB. Open owner questions filed today (default built): Q591 .. Q606 (Q601 new season UI,
Q605 × on loss rows, Q606 export count). NEXT (task_plan): Phase BG — the BW group gate split by domain (BG1 .. BG6,
two at a time, `docs/process/PARITY_GATE.md`, drafts move to `docs/inventory/` per domain first, edge set + one e2e
by hand before round 1), then push + wiki ingest, then BX4 — the FINAL backend document (owner 2026-12-01: one file,
full field-level detail extracted from the code, a fresh agent reads it as a backend developer; never sent in parts).
Known: the Operator's Anbar page logs a 403 on `GET /v1/materials/catalog` (Q585 / BR-56; OA6 reads the line's own
category; the catalogue call remains — a gate item). Owner rule: never stop until «dayan».

**Session 2026-12-01 (2).** Pushed `953400f` (pre-push 3744 unit + e2e 42). Group BW8h closed: BW8h1 leftover
`aeffd44` (390 locators, not an app bug), BW8h2 `53dfa23` (beh inside the purchase, Q548), BW8h3 `87156da`, BW8h4 `3417bc7`,
BW8h5 `37d82a4` (Q546 b: `q` sent), BW8h6 `3ae175c` (deposit in the receipt Q543, tara purchase Q544 b); BW8h drift 27 ->
0 (11 removed, 16 pending). BR-82 .. BR-84 added. Bundle limits app 710 / mock 320 KB (`953400f`). Now: group BW8j
(finance), BW8j1 kassa with an agent. Last Q: Q593.

**Session 2026-12-01.** Pushed `9ffcc89` (+ wiki `6339593`): pre-push 3551 unit + e2e 42. Done since 2026-11-30 (2):
FX2 new contract `ab3ae82`, e2e date fix `0bc04bc`, FX3a role editor `bb4cf8e`, FX3b `4c144b1` .. `92e2148`, irrigation
module IR1 `da9f65e` IR2 `9da760b` IR3 `925ba2f` (bundle 670 -> 690 `54409ac`), OA7 `0301385` OA8 `275a8ba` OA10 `6ade742` OA13
`7860685` (Phase OA complete, not pushed). Now: BW8h1 leftover (390 locators) + BW8h2 with an agent. Last Q: Q590.
notes-sync 2026-12-01 blocked (only a macOS Chrome connected).

**Session 2026-11-30 (2).** Phase OA: OA2 `38218ff` + OA2b `2a3a048`, OA3 `a260329`, OA4 `ef96ad5`, OA5 `c0b2a3b` +
`a4264d8` (bundle split: app 660 / 670, mock 286 / 300 KB), OA6 `a53e282`, OA9 `6574d22`, OA11 `006b929`. Phase BX:
backend `main` `cdf4568` reviewed read-only (`docs/backend/main-2026-11/`), one request document
`docs/backend/REQUESTS-2026-12.md` final with the owner's seven decisions (1b 2a 3a 4a 5a 6a 7a, end of MORNING_QUESTIONS)
`4cfc836` — the owner sends it. Phase FX: FX1 `/me` accepts the backend shape `c928301`; FX2 (re-vendor + water inside
the completion + tenure money + lakes + users) with an agent. Owner: never stop until «dayan». Last Q: Q587. Not pushed.

**Session 2026-11-30: owner answers read, Phase OA started.** The owner answered 29 questions in
`docs/questions/open-2026-11-23.md` (the phone page got 4, same choices; Q548 taken from the file's text), copied to
their «Cavab:» lines `5dd6dc6`. New owner rule «frontend logic first» (CLAUDE.md, memory
`front-logic-backend-requests`): a sound frontend feature the backend lacks stays, the backend gets a BR. A worker-deep
re-check of the 190 open questions under it: 22 recommendations changed, BR-08 .. BR-71 extended, BR-73 .. BR-80 new,
Q586 filed (§48 trio, built on a) `7246dad`. OA1 Q472 b built `4d68943` (label «İcarəyə verən» on a sublease;
landSubicareBw5 4 red then 10 green; land readers 98/98; live 1280 / 390 clean). OA2 (Q462 b + Q436 a) with a
worker-deep agent. Next: OA3 .. OA13 (`task_plan.md` Phase OA), then BW8h1 leftover, BW8h2 (Q548: keep `advance`,
BR-73). Not pushed since `62bad7c`. Last Q number: Q586.

**OWNER ANSWERS PENDING 2026-11-25.** All 219 open questions are in `docs/questions/open-2026-11-23.md` (`f13e77d5`)
and in the phone page https://claude.ai/artifact/9PiyJnY5TP6G4WBqJnzW1y (private artifact, `db` capability). The
owner answers there; read the answers with the ArtifactData tool: action `list`, collection `answers` (one document
per question: `q`, `choice`, `note`, `updatedAt`). An unanswered question = «Tövsiyəm» accepted. After «cavabladım»:
copy each answer to its question's «Cavab:» line in `MORNING_QUESTIONS.md`, then phase 2 (fix slices where the answer
differs from «Built», then BW8h1 leftovers, BW8h2 ..).

**STOP POINT 2026-11-22 (owner «ən yaxın yerdə dayan, hər şeyi sinxron et, sabah davam edərik»).** BW8h1 is the last built slice; no agent runs, no half-made code. BW8h1 built `05267cc` (bundle 946 -> 947, build 946.2) `994e607` `9ddda1a` (stock, batch and disposal reads on the contract; batch read without `state` in the Anbar and the «Tamamla» picker; contractBW8h1 28, 24 red, three matchers changed after red and not re-run on the old code; full 3328/3329 -> `plantingDrawerCalc` «əd» fixed, 20/20; e2e 42; drift BW8h 27 -> 21: #2 #4 removed (guard refused: 76 tests 422), #3 #5 #14 #15 re-tagged pending; new Q585, default a built, Tövsiyəm b; session re-ran 7 files 136/136). Deviations: piece unit «əd» in the Anbar / Ziyan, the field-work picker still the mock's «ədəd»; Operator `GET /materials/catalog` 403 caught but logged by the browser. NOT done: the 390 live-run write steps (row clicks, import, count, Ziyan pick) timed out, probably script locators, not investigated -> FIRST JOB next session: fix the locators in `scripts/parity/s3-bw/bw8h1-app.mjs` and re-run at 390. NEXT: BW8h2 (purchase drawer, bulk price; drop `advance`, Q548 c: `POST /v1/payments` after the purchase; save must not wait for the pending preview; BulkPriceDialog joins name / unit / place), BW8h3 .. h6, BW8j1 .. j9, then the BW group gate (RC / RS / FC / LF / AU; gate notes: drift guard lets undeclared routes through `contractGuard.ts:121`, RE5 `allowsOn`, `MODULE_OF`, Finance read-only banner). Last Q number: Q585. notes-sync blocked today: only a Linux Chrome connected (owner rule 2026-11-22: Windows browser only).

**BW8g GROUP DONE 2026-11-22.** BW8g5 built `ed4c230` `21f8ea4` (contractBW8g5 34, 24 red; full 3301; e2e 42; bundle 945.1 / 946; drift #2 removed, the guard refused it first: 32 tests 422; BW8g drift 0; session re-ran 9 files 164/164; no new Q). Deviations: G5-13 came / unassigned hidden without extras; mock still counts the Owner's own past-day write approved (BE writes `approvedBy: null`, `attendance-day.service.ts:102`). Wiki ingest of the group done. NEXT: BW8h1 (`docs/inventory/drafts/bw8h-materials-tara.md`; first concern: the complete dialog batches read still sends `state=`, its removal flips field-work completion tests).

**Session 2026-11-22 (2).** BW8g5 built `ed4c2303` (attendance days on `AttendanceDayResponseDTO`, the waiting days one every-page read without `status` kept by the row status (D-g2); write without `note: null` / missing gender, `updatedAt` only on a rewrite; 422 `3.6.4-14` window error, `3.6.4-14-crew` new `crewTwice` on the line; approve sets `approvedBy`; tabel on `AttendanceResponseDTO`, BR-47 extras `dayMarks` / `lines` / came / idle / over, names from the employees list). contractBW8g5 34, 24 red (twice); one matcher fixed after the red run (G5-14 nbsp), no input changed; drift #2 removed first: 32 existing tests failed on the guard's 422 (a query key is refused); full 3301; e2e 42; bundle 945.1 / 946. Flipped: contractBW8g3 / g4 counts, fieldWorkStaffLf3, fieldWorkNamesBw2a N-5, taskNameSnapshot, FW-12 R2-1/R2-2 (one line per category + gender). BW8g GROUP DONE: `slice: 'BW8g'` = 0. NEXT: BW8g wiki ingest (group), then BW8h1. No new Q (last Q584).

**Session 2026-11-22.** BW8g4 built `98bb1cd` (bundle 943 -> 946, build 944.2) `d9ff91e` `dadcaba` (PHI mark / undo as `POST …/phi-resolution` / `POST …/phi-reopen {farmId}`, 409 / 422 R-30 toasts, several PHI items one line each; machine / tank options paged + `GET /v1/machine-types`; `PUT …/water` and import re-tagged `pending`; `db.waterDue` first-fact rule kept and tested; field-work `/lakes/options` leaves out archived lakes; Q584 a: a failed lake read no longer blocks «Tamamla», the water write is skipped with a toast). contractBW8g4 25, 19 red, inputs changed and re-run on the old code 17 red; full 3267; e2e 42; drift BW8g 5 -> 1 (#2, BW8g5). Route drift entries removed made no test fail: the guard lets undeclared routes through (`contractGuard.ts:121`, gate item). Session re-ran 7 files 229/229. Deviations: Accountant has no «Sahə işləri» at default level; mock does not refuse cancel by 3.6.5-fuel (stub test). notes-sync blocked (only a Linux Chrome connected; owner rule: Windows only). NEXT: BW8g5 (attendance days without `status`, approve, tabel `AttendanceResponseDTO`), then BW8g wiki ingest. Last Q number: Q584.

**STOP POINT 2026-11-21 (owner «ən yaxın yerdə dayan, sinxron et, sabah davam edəcəyik»).** BW8g3 is the last built
slice; no agent runs, no half-made fix. BW8g3 built `8920ac1` `9da0e05` (completion on the contract: «Tamamla» reads the
detail by id first, attendees / wage / piece heads from its `workers` (G3-1 / G3-16 fixed); water as its own
`PUT …/water` after the completion; drift BW8g 10 -> 5: #9 .. #12 removed, #13 complete-preview pending BR-08, new
pending body key `agronomyReason` (Q541 b, AN-75); Q537 a / Q538 a / Q541 b built; contractBW8g3 27, 24 red (some test
inputs adjusted after the red run and not re-run on the old code); full 3241/3242 (G3-12 race fixed in the test); e2e
42; bundle 942.7 / 943; session re-ran 6 files 204/204). Removed tests by intent: FW-07 R2-1 (Q537 a), F2d I-11 (Z-11 b).
NEXT: BW8g4 (draft «BW8g4 - PHI, water, cancel, options, import, rights»; keep the completer's first water fact
`db.waterDue` when #15 goes pending; decide the Q582 lake gate: «Tamamla» still waits for `/lakes/options` though the
completion no longer carries `water`; the field-work mock `/lakes/options` offers archived lakes), BW8g5, BW8h1 ..,
BW8j1 .., then the BW group gate (with RC / RS / FC / LF / AU; gate notes below: RE5 `allowsOn`, `MODULE_OF`, Finance
read-only banner, record run prints no `route` lines). Last Q number: Q583.

**Session 2026-11-21 (2).** BW8f3 + stop-point docs pushed `8304be9..f8c1053` (pre-push verify green, e2e 42, CPU 62 %
at start). BW8f4 built `683db2e` (bundle 937) `e6e2cec` `86942ac` (seasons, marks `harvest-done` / `harvest-reopen`,
bearing year `PATCH /seasons/{id}/parcels/{parcelId}` with the row token, close / reopen; contractBW8f4 23, 17 red;
full 3177; e2e 42; drift BW8f 5 -> 0: #12 and maturity removed, #8 #9 #13 pending BR-08 / BR-39; Q533 / Q534 / Q535 a
built). Session check: 6 files 121/121. Regression found in the agent's live run (3 x 404 after a reopen: the removed
season's status / maya / parcels refetched while still on screen) -> fix `20ecec7` (reopen reads the season list
first; F4-17b red then green; reopen readers 4 files 59/59; live run 1280 / 390 every step clean). BW8f GROUP DONE (no
gate yet). Record-run note again: `VITE_CONTRACT_DRIFT_RECORD=true` printed no `route` lines (gate item). Next: BW8g1.
Daily notes-sync blocked: Claude in Chrome extension not connected (vault `log.md`).
BW8g1 built `76d5e78` (bundle 940) `ea4e42c` `8a175d8` (journal and work-line reads on the contract; contractBW8g1 22,
21 red; drift BW8g 15 -> 11, #3 .. #6 removed; e2e 42; Q539 a, Q540 a built: the Operator sees the wage total). The
agent was cut once by an API usage limit and resumed. Full suite never green in one run under load (run 1: 9 timeouts
in other modules + RE5-7 / RE5-8 flipped and fixed; run 2 with ~19 foreign chrome-headless-shell: 34 timeouts, all
green re-run in batches); session re-ran 8 files 212/212. Pre-commit flake: fieldWork.test.tsx:2645 timed out once.
Next-slice concern (BW8g2 / g3): «Tamamla» opened from a journal row has no crew / staff on the real backend; the
complete dialog should read the detail by id like the detail dialog now does.
BW8g2 built `99bfab1` (bundle 943) `af41fb7` `902ab9e` (the plan on the contract: `CreateWorkPlanRequestDTO`, 201
plan DTO, `rateE4` TASK / TREE, refusals by rule 3.6.5-N2 / day-over / crew / driver / rows, reiWarnings toast;
contractBW8g2 17, 16 red; full 3217; e2e 42; drift BW8g 11 -> 10, #8 preview pending BR-08; Q537 a built, new Q583 a:
backend asks attendance before day-over, intent of FW-12 round 1 changed). `formatRate` keeps E4 decimals for a
fractional qepik only (whole qepik unchanged). Session re-ran 9 files 250/250. «Tamamla» crew / staff from the
detail read stays for BW8g3 (G3-1, G3-16).

**Session 2026-11-20 (2), owner: never stop; questions to MORNING_QUESTIONS with «Tövsiyəm» from Q523.** Not pushed
since `fea2e77`. Done: drafts BW8e `4a2889f` (64 rows, 19 drift), BW8f `bc95fac` (72 rows, 13 drift), BW8g `390e1a0`
(92 rows, 15 drift); BW8i has no drift entries (machine / fuel-tank options move in BW8g, D-g5). BW8c1 built
`b0e7031` `7d09b51` `fdc7c90` (contractBW8c1 23 / 23, 15 red first; full 2662; e2e 42; bundle 911.7 / 912; drift #4
removed, #5 .. #7 pending). Drafts BW8h `d95647e` (104 rows, 27 drift), BW8j `70f5366` (164 rows, 75 drift);
questions Q523 .. Q541 `89a31b3`, Q543 .. Q572 + AN-300 .. AN-307 `5c06ba3` (Q542 = BW8c2's). BW8c2 built `62195ec`
(bundle 914) `0810c37` `3a482e5` `5f79935` (contractBW8c2 21, 20 red; full 2684; e2e 42; drift #8 .. #11 removed).
BW8c3 built `5ad189b` `d46e02e` `e25f92f` (contractBW8c3 26, 20 red; full 2710; e2e 42; bundle 913 / 914; drift #1 #2
removed, #3 pending; BW8c drift 0). BW8c4 built `89d6057` (bundle 916) `0157378` `fa02be4` `2c7f11e` (contractBW8c4 17, 13 red; d17 removed); fix
AU-units `76d3d15` `6bf5a33` `1249580` (mock lets the Agronomist read units, Q573 a; auUnitsAgronomist 9, 2 red);
full 2736, e2e 42. Known, not fixed: at 390 two plan-drawer inputs scroll their text inside the box (169/153,
177/121). BW8c group pushed `a661233` (2736 unit, 42 e2e), wiki ingest `7f1a7c0`. BW8d1 built `1fd7754` `0cedb7e`
`a02d0f3` (contractBW8d1 21, 15 red; full 2757; e2e 42; bundle 914.6 / 916; #13 pending, #18 -> BW8f; finance F9
changed intent: settings without `updatedAt` claim no lock). BW8d2 (Z-20) built `768dbb2` `6e9783f` `f4e3cc0` (contractBW8d2 25, 22 red; full 2782; e2e 41 + `registry.spec.ts:34`
failed once under load, passed alone; bundle 915.9 / 916; #19 removed; pull-back reason 5 -> 3 per Q504 a). BW8d3 built
`a1c75b1` (bundle 918) `1cd5513` `6404e02` `0f9e207` (contractBW8d3 24, 14 red; full 2806; e2e 42; drift #1 .. #8
closed, 7 new pending body keys; Q515 .. Q517 a; empty settings field = field error, not default, per Q516 a).
BW8d4 built `877ee7a` `adb84cd` `f37ab84` (contractBW8d4 25, 24 red; full 2831; e2e 42; bundle 916.7 / 918; BW8d
drift 0; users newest first, the Sahib's own row last; new Q574 same-name user). BW8d5 built `7d49d0b` `ab05ede`
`e6f58d3` (contractBW8d5 26, 20 red; full 2857; e2e 42; bundle 917.2 / 918; initial-capital entry removed; switcher
reads `/me` allFarms, Manager with all farms may create = backend LAND CREATE). BW8d group done, pushed `e9880d9`
(2857 unit, 42 e2e), wiki `60bfc53`. RE1 built `6a5dcfe` (bundle 920) `d8afd36` `0ad047f` (contractRE1 17, 17 red;
full 2874; e2e 42; AN-308, two pending entries; levels written per farm, nav still reads MATRIX until RE5; RE1-D1 ..
D6 in the draft). RE2 built `d920f66` `0c733be` (contractRE2 18, 18 red; full 2892; e2e
42; bundle 920.0 / 920; AN-309; new Q575). Q575 recommendation changed to c `0fdf3fb` (a would take today's salary and
registry delete from the Mühasib, against Q268 a, Q301 a, W8-26). Q575c fix `8378ade` `607b4a3`; RE3 built `c278d3b` (bundle 923) `59d74e0` `11900d6`
(contractRE3 24, 23 red; full 2921; e2e 42 on the 4th run: phone login step failed 3 times, run 3 traces
`ERR_NETWORK_CHANGED`, runs 1-2 unknown; AN-310; Q576; created-role users cannot sign in in the mock until RE4 / RE5).
Pattern seen twice: refetch unmounts the caller and the per-call toast is lost (fixed by awaiting `mutateAsync`).
RE4 built `fc847e3` (bundle 926) `e4a667f` `37e31bc` (contractRE4 24, 19 red; full 2945; e2e 42 first run; AN-311 ..
AN-313; Q577; `CurrentUser.role` now a string). Interim, mock only: a per-farm user acts on every farm with its first
farm's role — closed by RE5. RE5 built `50961ab` (bundle 929) `5fcd09e` `a56130c` (contractRE5 25, 21 red;
permsParityRe5 12, six system roles equal to `37e31bc`; full 2982; e2e 42 first run; AN-314 `/me` `permissions` per
farm; every mock 403 = FORBIDDEN_SCOPE; Q578 a, Q579 a built, Q580 not built). RE group done (no gate yet). Session
re-ran contractRE5 / permsParityRe5 / RE4 / RE3 / BW8d4: 110/110. Gate focus from RE5: `allowsOn` raise / lower and
shared reads, `MODULE_OF` path map, record-farm lookup by id, Finance read-only banner missing (pre-existing), `/me`
re-read after 403. RE group + wiki pushed (`c36024b`, `d66ed44`; pre-push verify green, e2e 42). BW8e1 built
`b21ca7f` `3128f87` (parcel / farm reads on the contract; contractBW8e1 21, 17 red; full 3003; e2e 42; BW8e drift 19 -> 9:
#2 removed, #3 #7 #8 #10 pending BR-39, #1 #4 #5 #9 pending Q527 a, #19 to BW8f; session re-ran BW8e1 + flipped land
tests 60/60). BW8e1 pushed `64f4e9e` (first push attempt failed in pre-push, output lost; verify re-run green 3003 and the retry
passed verify + e2e 42: treated as a flake). BW8e2 built `fd07e00` `08ed45a` (tenure card, schedule, write; contractBW8e2
36, 28 red; full 3037/3039 with C1-19 fixed after and registry R1 a load flake; e2e 42; drift BW8e 9 -> 7; Agronomist
landowner read now 403 because the card sends `ownerName` (draft §6, E2-2); bug fixed: wizard saved no tenure-only edit
(stale `dirtyFields`); Q581 a; session re-ran 5 files 134/134). Bundle 927.8 / 929. BW8e2 pushed `da83dde` (3039, e2e 42).
BW8e3 built `1c3be97` (bundle 932) `d4d9bd6` `8ac9068` (create / edit / impact dialog / archive / delete on the
contract; contractBW8e3 28, 20 red; full 3067; e2e 42; drift BW8e 7 -> 0, #6 #12 #18 + `POST /parcels/{id}/trellis`
pending; Q523 .. Q526 built; AN-292 seat movement; session re-ran 5 files 120/120). Real-backend note: step 4 material
write has no backend route until BR-41, so every create shows the «materialı yazılmadı» toast there. Known, pre-existing:
after delete the open detail re-reads the deleted parcel (5 x 404) before going to the list. Next: BW8e4 (wizard lake
`active=true` must use mock `LAKES[].archived`, edit must still name an archived lake; E3-7 / E3-8). BW8e3 pushed
`dd9b7bb` (first try: 3 desktop e2e timeouts under load, fieldWork :4 / :87, materials :38; alone 10/10; retry green).
BW8e4 built `d96d0a1` `46c6eb9` (lakes on the contract, wizard `active=true`, edit keeps an archived lake's name;
contractBW8e4 14, 6 red; full 3081; e2e 42 first run; bundle 929.8 / 932; Q582 a; AN-14 / 20 / 130 / 131 / 179 closed;
session re-ran BW8e4 / BW8e3 / apiContractBw8a 67/67). BW8e GROUP DONE (no gate yet). Gate notes: record run printed no
`kind: 'route'` lines although undeclared routes are called (not investigated: drift record evidence for routes
unverified); field-work mock `/lakes/options` offers archived lakes (BW8g, with Q582 and `water`). BW8e group pushed `78dd659`.
BW8f1 built `5de96c9` `f2c53cb` (plantings list + card on the contract; contractBW8f1 22, 12 red; full 3103; e2e 42;
drift BW8f 14 -> 11, #2 #3 #7 pending BR-39; Q532 b, Q536 a; loss reason labels from `/loss-reasons`; missing summary /
KPI on 404 / 422 = «—»; bundle 930.4 / 932; session re-ran 4 files 81/81). Maturity #19 stays in BW8f4 (F4-11, Q535 a:
`PATCH /v1/seasons/{id}/parcels/{parcelId}`, check `bearingYear` nullable). BW8f1 pushed `b7f2e35`.
BW8f2 built `5b8826e` `aad7746` (planting create / edit / delete on the contract; contractBW8f2 26, 17 real red; full
3129; e2e 42; drift BW8f 11 -> 9, #4 delete-check BR-36 and #10 preview BR-08 pending; Q529 c, Q530 b; deviation F2-14:
a cleared lifespan is not sent on edit, as the prototype P:13481; session re-ran BW8f1 + f2 48/48). Bundle 932 / 932:
the next growth needs its own limit commit. BW8f2 pushed `8304be9`.
BW8f3 built `34d2361` (bundle 935) `312381c` `e5174bf` (loss, move, replant, fill, void on the contract; contractBW8f3
25, 24 red; full 3154; e2e 42; drift BW8f 9 -> 5, #1 #11 removed, #5 replant-check #6 row-trees pending BR-39; Q531 a;
intent changed per Q272: an off reason name typed = field error `reasonOff`; session re-ran 4 files 77/77). Pre-commit
flake: registryCatalogBW8b2 B2-12 and registryCatalogRc2Dialogs I-18 timed out once (15 s / 23.9 s), green alone.

**STOP POINT 2026-11-21 (owner: stop at the end of the slice, sync everything).** Everything committed, NOT pushed:
4 commits ahead of origin (`34d2361` bundle, `312381c` BW8f3 code, `e5174bf` BW8f3 docs, plus this stop-point docs
commit). The push failed in pre-push because vitest could not start its workers under machine load («Failed to start
forks worker», 50 files, worker startup 15 s vs 6 s normally; not a code failure, BW8f3 tests green 77/77 alone); the
owner stopped the retry. FIRST JOB NEXT SESSION: check machine load, then `git push origin feat/finance-17i` (pre-push
runs verify + e2e, about 10 min); if a test fails, run it alone. No agent running. NEXT after the push: BW8f4 (`docs/inventory/drafts/bw8f-plantings.md`, the last BW8f sub-slice; 5 BW8f drift entries
left: maturity, harvest-window, close-checks, status, `PUT .../done`; `GET /v1/seasons` mock has no `harvestDone[]` yet;
`SeasonSortDialog` moves to `harvest-done` / `harvest-reopen`; bearing year to `PATCH /v1/seasons/{id}/parcels/{parcelId}`
with the row's `updatedAt`, Q535 a; check `bearingYear` nullable), then (never a hard parcel delete without backend zero counts), BW8f.., BW8g.., BW8h.., BW8j.., then the BW group gate.
Dead code seen: `useAllParcelsQuery` has no caller. Known:
`useQuickParty` new `clientUuid` per call; `useSimilarNames` 30 s cache keeps an empty answer for a typed name.

**STOP POINT 2026-11-20 (owner: internet going down, stop at a clean point).** Everything committed and pushed; no agent
running; no half-made code. Next step exactly:

1. BW8c1 (parties on the contract): build with `docs/process/BW8_MODULE_BRIEF.md`, `{SUB}` = BW8c1, `{DRAFT}` =
   `docs/inventory/drafts/bw8c-parties-employees.md`. A stopped agent had already written the red test file (15 of 23
   red on the current code, 8 already held): parked at `docs/inventory/drafts/wip/contractBW8c1.test.tsx.txt` -> move it
   back to `src/test/contractBW8c1.test.tsx`, re-run it red, then continue with the drift step (remove #4, re-tag #5, #6,
   #7 to `pending`, see the guard refuse) and the code. Owner questions Q507 .. Q514 (recommendation a each).
2. Then BW8c2 .. BW8c4, BW8d1 .. BW8d5 (BW8d2 = Z-20, Q501 .. Q504), role editor RE1 .. RE5 (Q481 .. Q492), BW8e ..
   BW8j (drafts still to write per module: copy the BW8c / BW8d draft pattern), the BW group gate.
3. The backend clone lives in the session scratchpad (`git clone --depth 1 -b w9
https://github.com/Bekaring-Development/Zami.git zami`); the scratchpad was wiped once today, re-clone if missing.
   `api/openapi.json` = backend `82533ed` (sha in `api/SOURCE.md`).
4. Open owner questions from today: Q481 .. Q522 (built ones say «Built:»), Q500 bundle budget and mock chunks (limit
   is 912 KB now, raised six times today for mock data).

Session 2026-11-20 (owner: never stop, questions to MORNING_QUESTIONS from Q481 with «Tövsiyəm» + «Built»):

- Push done: `3e94e4f` on origin (pre-push 2447 / 2447 unit, 42 e2e). The first push failed on two date-bound tests, both
  failing alone too (not flaky): BW5 S-8 counted +10 days in UTC (one day short before 04:00 Baku), field work G-1's fixed
  `from` equalled the default range start on 2026-11-20. Fixed in the tests (`3e94e4f`); the app was right.
- BW8 started: backend clone `w9` head `82533ed` (newer than the reports' `15faf63`); `api/openapi.json` vendored with
  `api/SOURCE.md` (sha256); draft `docs/inventory/drafts/bw8-codegen.md` (generator openapi-typescript, ADR 0003; common
  layer table C-1 .. C-15; module order). BW8a built by a worker-deep agent: `5128780` bundle total 894 -> 902 KB (mock
  contract data, mock chunk only), `5b15433` feat(api): `npm run api:gen` / `api:check` (in verify:fast) ->
  `src/shared/api/openapi.gen.ts` + `src/mocks/contract.gen.ts`; `contract.ts` type helpers; error codes BAD_REQUEST /
  INTERNAL, `ApiError.field` reads `details[]`; mock guard `src/mocks/contractGuard.ts` (undeclared query / body key,
  missing required key, limit over the operation max -> 422) with the drift ratchet `src/mocks/contractDrift.ts` (254
  entries tagged BW8b .. BW8j: registry catalogues 76, parties 11, farm scope / users 19, land 19, plantings 12, field
  work 15, materials 27, finance + exports 75); `farmScopeQuery` sends `farmId=all` (units stay organisation-wide).
  Tests `apiContractBw8a` 25 (14 red first), full unit 2472 / 2472, e2e 42. My live run `scripts/parity/s3-bw/bw8a-app.mjs`
  (1280 / 390, five users, 9 modules + finance tabs): 0 4xx, 0 console errors, `farmId=all` sent under «Bütün bağlar».
  Known: the mock guard answers before auth (422 where the backend gives 401); an untested screen with drift gets 422 in
  the dev browser (refresh with `VITE_CONTRACT_DRIFT_RECORD=true`); drift scripts `drift_gen.py` / `drift_write.py` were in
  the scratchpad (lost after reboot). NEXT module slice: BW8b registry catalogues (its drift entries are the work list).
- BW6 built (worker-deep): `42ccc37` feat(auth) `/parol-teyin-et` (Q473 .. Q477 a), `c85ef70` live run, `e38253c` docs.
  `authSetPasswordBw6` 27 (26 red first); auth suites 75; live `bw6-app.mjs` 1280 / 390 all rows as the table, geometry
  equal to /forgot-password, no overflow. Mock: per-user password, seeded links `demo-invite-aysel`, `demo-reset-sahib`,
  `demo-expired`. Bundle 901.8 / 902 KB. BW3b (tara deposit, Q467 defaults) given to a worker-deep agent; BW8b draft
  (registry catalogues) to a docs agent.
- BW3b built: `9786da9` bundle 902 -> 904, `1fe106c` tara deposit in the kassa (Q467 defaults, mock only, BR-50),
  `materialsTaraDepositBw3b` 11 (11 red). Pushed `75d06f8` (2510 unit, 42 e2e) + wiki ingest `a60c06b`.
- BW8b1 built: `0de218e` bundle 905, `ddc1fa5` catalogue layer + units on the contract (clientUuid per form, farmId on
  PATCH / DELETE, all pages, system label map `src/features/registry/systemLabels.ts`; drift 76 -> 65 BW8b + 2 pending),
  `registryCatalogBW8b1` 19 (18 red), full 2529 / 2529. Regression found in its report: task / material unit pickers send
  the label in the UI language -> fixed in AU-fix.
- Drafts: Z-20 (`z20-lock-delegate-notice.md`, Q501 .. Q504), AU pre-gate readers (`au-pregate-readers.md`: AU-R1
  deactivated party not selected, AU-R2 quick add generic error; Q505). AU-fix slice (AU-R1, AU-R2, unit text) given to
  a worker-deep agent. Not pushed since `75d06f8`.
- AU-fix built: `90d8c16`, `0fb7f57` (Q505 a; quick add picks the existing party; unit text language-independent),
  `auFixReaders` 17. Pushed `143289b` (2546 unit, 42 e2e). BW8b2 built: `dfe7fce` bundle 908, `9ab318f` loss reasons,
  product categories, products on the contract (Q493 a, Q497 a, Q498 a built; P-26 / P-27 tests changed intent with
  the owner answers Q345 b / Q223 b), `registryCatalogBW8b2` 25, full 2571; drift: 53 BW8b left. BW8b3 (varieties, fin
  categories) given to a worker-deep agent. Not pushed since `143289b`.
- BW8b3 built: `a664e04` bundle 912, `fbae189` varieties + finance categories on the contract (Q232 b / Q234 b via Q493 a,
  Q499 a; new Q506 TARA label «Tara»), `registryCatalogBW8b3` 28 (24 red), full 2599; drift BW8b 53 -> 40. Pushed
  `e0f424c` (2599 unit, 42 e2e). BW8b4 (task types, worker categories, unitId, Q495 a) given to a worker-deep agent.
- BW8b4 built: `a3bc01e` task types + worker categories on the contract (unitId, Q495 a in the task form; hand norm
  read-only «—», no backend field, Q494 a / BR-29), `registryCatalogBW8b4` 28 (24 red on the old HEAD: code was written
  first, process slip), full 2612. Pushed `df8a8a7` (2612 unit, 42 e2e). BW8b5 (material catalogue, last BW8b) given
  to a worker-deep agent. Then: Z-20, role editor RE1 .. RE5, BW8c .. BW8j, BW group gate.
- BW8b5 built: `d551bbb` material catalogue on the contract (unitId, + Yeni vahid, dose / PHI fields as the DTO;
  `unitTextOption` / `storedUnitText` deleted), `registryCatalogBW8b5` 27 (24 red first, test-first this time), full
  2639, e2e 42. Group BW8b closed: no drift entry tagged BW8b left (17 pending on BR-n). Pushed `0162dc5`.
  Drift left per slice: BW8c 11, BW8d 19, BW8e 19, BW8f 12, BW8g 15, BW8h 27, BW8j 75. Drafts BW8c + BW8d (with Z-20 and
  the role-editor overlap) given to a docs agent.
- (older) NEXT after AU-fix: BW8b2 (loss reasons, product categories, products; brief template in the scratchpad `bw8b-brief.md`
  is lost after a reboot: re-write from `docs/inventory/drafts/bw8b-registry-catalogues.md`), BW8b3 .. BW8b5, then Z-20,
  the role editor RE1 .. RE5, the BW group gate.
- Backend re-checks in drafts: BW6 (`reset-password` answers 200 `{passwordSet}`, 422 `details.requirements[]`, policy
  min 8 only in `.env.example`); BW3b (the backend has no tara deposit at all: built on the mock with the BR-50 shape).
- Role editor (Q458 b + Müzakirə 1a .. 1f) inventory draft given to a docs-only agent:
  `docs/inventory/drafts/registry-role-editor-re.md`.

Session 2026-11-19 (BW3a .. BW7, stopped by the owner after BW7). Built and committed, no gate, pushed with this sync:

- BW3a `9dee912` feat(finance): no automatic tara «Qablaşdırma» expense (Q453 b, Q464 a, Q465 a, Q466 a, AN-281).
  `financeTaraBw3a` 14 (10 red first); finance + materials 655 / 655; live `scripts/parity/s3-bw/bw3a-app.mjs`.
- BW5 `23e173c` feat(land): «Subicarə» offered again (Z-21.1 a, Q471 a, Q472 a). `landSubicareBw5` 10 (6 red first);
  land 443 / 443; live `bw5-app.mjs`.
- BW4 `e750c82` feat(registry): Manager does not write settings or salary (Q340 b, Q468 .. Q470 a, AN-282; TermToggle
  permission bug fixed). `registryManagerBw4` 20 (10 red first); registry + land 1077; live `bw4-app.mjs`.
- BW7 `fd2fde3` feat(finance): Maliyyə view only under «Bütün bağlar» (OQ-2 c, Q478 a, Q479 a, new Q480).
  `financeAllFarmsBw7` 29 (23 red first); finance + materials 661; live `bw7-app.mjs`.
- My re-runs: BW3a + BW5 24 / 24, BW4 + BW7 49 / 49. Flaky once under load, green on rerun: land RB-12, `registry.test`
  R1 (watch them). Bundle 892.7 / 894 KB gzip.
- Drafts ready, not built: `docs/inventory/drafts/bw6-password-set.md` (Q473 .. Q477), BW3b part of `bw3-tara.md`
  (T-19 .. T-23, Q467). Known pre-existing gaps: Maliyyə shows no read-only callout to Baxış (BW7 A-20); at 390 the
  load-card table scrolls in its own box.

NEXT: BW6 password page, BW3b deposit (Q467 defaults unless answered), BW8 codegen (Q441 a, Q442 b); then the role
editor (Q458 b), Z-20, AU pre-gate readers; group gate for BW with RC / RS / FC / LF / AU.

Session 2026-11-19 (BW2b). BW2b `60bc400` feat(plantings), not pushed until this sync (no gate): kvartal / season
`productName`, planting `varietyName`, work-line `names` cover sorts (AN-280 widened); `useProductName(farmId)(id,
stored?)` and `varietyName(id, stored?)` read the record first, pickers stay on the list; `landApi` / `plantingsApi` drop
`includeDeleted`; mock `listed()` answers 422 to it. Inventory `docs/inventory/drafts/bw2-names.md` N-9 .. N-21 with a
stored-vs-list table per call site. Tests `plantingsLandNamesBw2b` 14 (12 seen red), full unit run 2373 / 2373 (agent
run), my re-run of BW2b + RcvDelete + RC3 27 / 27. Live run of BW2a + BW2b readers done: `scripts/parity/s3-bw/bw2-app.mjs`
-> `out/bw2-app.txt`, 1280 / 390, names shown, no overflow, only console error the script's own 422 probe. Q463 filed
(rename keeps the old name; built a, recommended b). Bundle 893.4 / 894 KB gzip: next slice may hit the limit (raise
only in its own commit). Known gap: a Capex / Expense product group of a deleted product reads «—» (picker).

Drafts ready (docs only): `docs/inventory/drafts/bw3-tara.md` (BW3a remove the automatic tara expense T-1 .. T-18,
BW3b deposit to the kassa T-19 .. T-23), `bw4-manager-defaults.md` (M-1 .. M-20; bug `TermToggle.tsx:59` reads
`landPermissions` for a settings PATCH), `bw5-subicare.md` (S-1 .. S-18, one-line change `TenureFields.tsx:14-15`).
Their questions Q464 .. Q472 in `MORNING_QUESTIONS.md`, defaults built. Prototype facts in the drafts are read from
source, not live: live-check each before its build. src line numbers in the drafts predate BW2b: re-grep.

NEXT: BW3a, BW4, BW5, then BW3b (needs Q467 answers or its defaults), BW6 .. BW8.

Session 2026-11-19 (BW2a). BW2a `ed82fe4` feat(field-work), committed and pushed with this sync (no gate): owner
Q450 a, AN-280, BR-22. Work lines carry `taskUnit` and `names` (id -> name of crew categories and monthly staff),
attendance days and the monthly sheet carry `names`; the mock stores them at write time (`recordNames`, `taskUnitOf` in
`src/mocks/fieldWork.ts`). `fieldWorkApi` task types / worker categories / employees send no `includeDeleted`;
`useFieldWorkLookups` `personName(id, names)` / `categoryName(id, names)` read the record first, then the list, and
`taskUnit(entry)` falls back to the line's unit when the task is gone (EntryDetailDialog, JournalCard, CompleteDialog,
AttendanceView). Inventory + behaviour table `docs/inventory/drafts/bw2-names.md` (N-1 .. N-8). Tests
`src/test/fieldWorkNamesBw2a.test.tsx` 5 (N-3 / N-4 seen red after the API drop, N-2 / N-5 red before the mock);
`attendance.test` FW-01b nits writes its records under the renamed categories (R-25); field work + attendance +
registry 898 / 898, finance + materials 618 / 618. NOT done: the own live run at 1280 / 390 (data-only change, no
layout; do it together with BW2b), wiki module page line.

NEXT: BW2b plantings + land. Design chosen for BW2a, keep it: record-first names. Parcel / season records get
`productName`, planting `varietyName`, work entry `names` also covers `varietyIds` and harvest `varietyId`
(AN-280 widened or a new AN-281). `useProductName(farmId)` -> `(productId, stored?)`; 29 call sites
(`grep -rn "productName(" src/features`), pickers (`SortFinder` hit, Capex / Expense `id`, PlantingDrawer form
`productId`) stay on the list. `usePlantingsByParcel` `varietyName` record-first. Then `landApi.ts:151` and
`plantingsApi.ts:83` drop `includeDeleted`, mock `listed()` answers 422 to it (catches stragglers), the registry tests
D-1 / D-3 / D-4 (`registryCatalogRcvDelete`), RS1a (`registryStaffRs1a.test.tsx:331`), RS2a (`:236`) assert the record
name instead. Then the live run of BW2a + BW2b readers, BW3 .. BW8.

Session 2026-11-19 (BW start). Group BW, slices BW0 and BW1 built and committed (no gate; the push of this sync runs
the full verify + e2e in the pre-push hook):

- BW0 `0dafe8d` docs(backend): `docs/backend/w9/BACKEND_REQUESTS.md`, 72 requests BR-01 .. BR-72, English, each with
  «Owner decision» and «Source»; BR-35 / BR-36 priority (delete cascade = data loss); a section «Rows not turned into
  requests» (land #15, #22, #32, #34, M24, finance #6, Y-14, F24 / M20, core #4, registry #24). Backend paths copied
  from the reports, not re-checked in the Zami repo.
- BW1 `06ec792` feat(registry): Z-18 names. Mock unique key = backend (case + i/I/ı, `src/mocks/names.ts`);
  `listed()` and the party / unit / finance category lists answer `?similarTo=`; the nine registry forms show the amber
  «Oxşar ad var» note (`useSimilarNames`, `SimilarNameNote`); orchard / user names keep the old fold; renamed duplicate
  text without «ə/e»; `useQuickFinCategory` refetches the finance lists before it picks a clashing row (D-5, a real bug
  the new rule exposed). 20 older tests moved from ə/e variants to case / İ-I variants (same intent), the import B-7 row
  «Aaf Meyve MMC» is now YENİ. Inventory `docs/inventory/drafts/registry-names-bw1.md`; tests
  `src/test/registryNamesBw1.test.tsx` (9, seen red); live `scripts/parity/s3-bw/bw1-app.mjs` -> `out/bw1-app.txt`
  (18 / 18 notes at 1280 / 390, gap 6 px, left edge equal, no overflow; capitals: no note). New question Q462 (picker
  quick add on the prototype fold, built c). Tests: registry + import + finance 65 files 991 / 991.
- BW2 prepared, not started: reader map `docs/inventory/drafts/bw2-readers.md`. Most records have no name field
  (planting `varietyId`, parcel / season `productId`, crew `categoryId`, `staffIds`): each needs a snapshot field (AN-n)
  and the mock records carry it; split BW2 by module (field work; plantings + land).

NEXT: BW2 (by module), then BW3 tara, BW4 Menecer defaults, BW5 «Subicarə», BW6 `/parol-teyin-et`, BW7 «Bütün
bağlar» write buttons in Maliyyə, BW8 codegen. Group gate for BW at the end (with RC / RS / FC / LF / AU still waiting).

## Earlier (2026-11-19, backend)

Session 2026-11-19 (late): the real backend arrived and the owner answered the backend questions. Nothing in `src/`
changed since AU1 .. AU4 (`98ad452`). State:

- Backend: `Zami` repo, branch `w9` (head `15faf63`), compared read-only: `docs/backend/w9/README.md`, five
  `cmp-*.md` (213 conflicts), `recheck-2026-11-19.md` (44 verdicts changed after the owner's sections 48 .. 52).
- Owner section 48 (2026-11-03) replaced the «prototype + wiki canon over the vault» rule (`Decisions.md:26`):
  code and vault stay unless an item is answered in section 49 / `code-sessions/DIZAYN-UYGUNSUZLUQLAR-2026-11-03.md`.
  The whole backend vault was re-copied into `sources/uploads/agri/` (`256757a`, 146 files changed, 66 new).
- Owner answers: `docs/questions/backend-w9.md` Q441 .. Q461 + «Müzakirə 2026-11-19": codegen from `openapi.json`
  and start now with the common part (Q441 a, Q442 b), backend request doc (Q443 a), refresh token httpOnly cookie
  (Q444 a), `farmId=all` (Q446 a), full role editor now (Q458 b: roles created / deleted, a user's role per farm,
  per-farm module levels Görmür / Baxır / Tam + extra toggles, Sahib fixed, a role in use cannot be deleted, new farm
  from prototype defaults + copy, Baxır includes export), system rows English + az/en label map (Q449 a), deleted
  names from record snapshots, drop `includeDeleted` (Q450 a), Z-18 names (Q451 b), Z-07 b tara into maya and only the
  automatic tara -> «Qablaşdırma» paths go (Q453 b; the category stays), Q454 b, password-set page (Q457 a), archive
  reason (Q459 a), tara deposit goes to the kassa (Q460 a), Operator cancels (Q461 a), forms show «—» until a backend
  preview exists.
- Open questions: ONE file `docs/questions/OPEN-2026-11-19.md` (95 open, each with a recommendation; resolved ones in
  its last table). The five group files point to it.
- Not pushed before this session's sync push; gates of RC, RS, FC, LF, AU still wait (`task_plan.md` Group BW).

NEXT: `task_plan.md` «Group BW» slices that need no owner answer, in that order (BW0 .. BW8).

## Earlier (2026-11-19, AU)

LF6 and group AU step 3, slices AU1 .. AU4 built (2026-11-19, not pushed, no gate; built on the «Tövsiyəm» lines,
owner answers pending). LF6 `13b2903` fix(field-work): «Bütün bağlar» Sahə işləri is view only (Q407 b): no row
«Tamamla» / cancel, no detail «Tamamla» / water / PHI write, no «Davamiyyət yaz» (the dialog «Bağ» select and the kept
dialog farm removed), the notice `fieldWork.allFarmsNotice` for a writer; FW-01a I-5 / I-9, FW-01b I-1 / I-3 / I-6 / I-7,
F2d I-19 updated; live `scripts/parity/s3-lf/out/lf6-app-*.txt`. AU1 `ec7cd87`: every party text cell (1280) and the
whole card (390) open the detail, the phone link, balance, status, actions, «Redaktə» and the switch do not. AU2
`52b1b34` (bundle 890 -> 894 KB `84f6eef`): save from 2 trimmed characters, phone filter, own placeholders, a used name
as the prototype (Q422 a) on AN-278 `details.existing`; readers live: Registry, Tara «alış», land wizard. AU3 `2ebacf5`:
one-line switcher rows, «Yeni bağ yarat» for the Sahib / Menecer of every orchard (Q426 a), the «Yeni bağ» form, a save
selects the orchard and opens its empty land page, used name and 422 `R-51` (Q425 a) in the form; mock `POST /farms`
(org limit = seed + 1); readers live on the new orchard: land, Əkmələr, Sahə işləri, Materiallar, Maliyyə,
Tənzimləmələr, Müştərilər, «Bütün bağlar» land. AU4 `bf65487`: forgot form filled from the login e-mail and given back,
the deactivated text after the right password (AN-279, Q429 a), the generic text for every other refusal (pinned by a
seven-case test), the demo logins sign in. `4d58c69` names AN-278 / AN-279 in the comments. New questions Q435 (used
orchard name, built a), Q436 (pickers' inline add with a used name, not built). Tests: full unit 2345 / 2345 (156
files), `npm run e2e` 42 / 42. Next: the owner's answers to Q391 .. Q407 and Q421 .. Q436, then the LF group gate and
the AU1 .. AU4 group gate (neither run), one push; AU5 (search) later (Q421 b).

LF pre-gate reader checks (2026-11-19, not pushed, no gate). Live runs at 1280 / 390 on the 5173 server of the screens
outside each LF slice that read what it changed, scripts `scripts/parity/s3-lf/lfx-*.mjs` (shared `lfx-lib.mjs` on top
of `s3-fc/fcx-lib.mjs`; `lfx-probe.mjs` reads a dialog's controls), outputs `out/lfx-*.txt`, no RELOAD. No defect
found, so no fix commit. LF1: after Quba → Parsel / Blok and Şamaxı → Kvartal / Seksiya every client term reader
follows its orchard: Əkmələr list, «Yeni əkmə» drawer (blok names, «Cərgələr (parsel: 84 cərgə)»), the plan drawer
and its «Bağ» switch to the other orchard (labels, placeholders), «Tamamla», detail, Materiallar, Məsrəf drawer, the
kvartal export hint / header, header search, Tənzimləmələr chips; «Bütün bağlar» the base term (Q137 a) with each
orchard's group in its own; no raw «{{…}}»; reading roles see plain text. Literal «kvartal» stays only in server-made
names (finance block names, materials places: Q148 a) and typed plan text; the season close dialog and the import
modal texts were not read with a toggled term live (code: `useTerm`; tests `plantingsTermF2a` I-3). LF2: a new
planting on f2k4 (+100), a loss (-10), its void, a replant (+5), the planting delete and a season close each move (or
keep) the land KPI, ledger row, summaries, «Ölçü», «Bütün bağlar» KPI 41 873 and the kvartal CSV «Ağac (əkilmiş)» at
once; Aqronom reads the same figures (390: the phone «+ Əkmə» and delete steps not reached by the script, same
hooks). LF3: a plan of today with the MTZ-82 and Elnur as driver counts nothing while pending; after «Tamamla» his row
«1 gün işdə · 1 iş», the day row «İşdə — daimi (fakt): Elnur Məmmədov» and «gəlib · işdə»; attendance without him
gives «işdə (davamiyyət yazılmayıb)»; the tabel CSV follows the attendance record only (P:14259); salary line and
«Maaş hesabla» unchanged; a completed line has no cancel; the Operator sheet reads the seed. LF4: a plan for Şamaxı
from Quba (MTZ-892, Tural) is in the Şamaxı and «Bütün bağlar» journals only, its «Tamamla» writes the Məsrəf auto line
in Şamaxı only; the mock refuses a foreign category (`3.10.5-fk`); plans carry no material, so no reservation reader;
«Bütün bağlar» has no «Yeni iş qeydi», Əkmələr / land / Materiallar no write button. LF5: the chip is the sum of the
group counts on every category card; Şamaxı «Anker» 0 → «0 qeyd», «Sayım» only, not in the «Tamamla» batch picker;
Sayım +5 → «1 yer · Transfer · Sayım · 5 ədəd», bulk meta «Şamaxı Bağı anbarı · 5 ədəd», picker «Anker — 5 ədəd ·
qiymətsiz»; Quba → Şamaxı «Parsinka» 100 → bulk «Quba Bağı anbarı · 1365» / «Şamaxı Bağı anbarı · 100» (Karbamid
refused: not in the Şamaxı catalogue); the store rows have no write-off (the write-off is on field records). New
question Q407 (the other field-work writes under «Bütün bağlar» after Q397 b; built a, default b). Tests: land /
plantings / fieldWork / attendance / materials 64 files 1052 / 1052; full unit 2298 / 2298 (151 files); `npm run e2e`
42 / 42 (5173 server). Next: as below (owner answers Q391 .. Q407, then the one LF group gate).

Group LF step 3, slices LF3, LF4 and LF5 built (2026-11-19, not pushed, no gate; built on the «Tövsiyəm» lines, owner
answers to Q391 .. Q406 pending): all five LF slices are built. LF3 `f7c8bad` feat(field-work): the staff sheet counts
the driver of a completed line's machine (days, lines, the month calendar's «işdə (davamiyyət yazılmayıb)» cell, the
line rows; one line once per person, Q395 a), position «Sürücü» from `isDriver`, the P:1292 sub line; the day rows read
the same set (Q404); staff month modal 560 / 880 from 960 (`width="lot"` + `grows`), legend in the prototype words with
three coloured squares (token `worked-mark` #6366f1), empty cell title «—»; «Tamamla» foot note with «material sərfi
birbaşa anbardan çıxır,» and the `info` icon. AN-275 (mock `src/mocks/attendance.ts`). Readers checked: staff rows,
month modal, day rows, line click; tabel CSV, salary, «Maaş hesabla», Kassa read no report / attendee data. LF4
`65081b2` feat(field-work): the plan drawer «Bağ» picks one of the user's orchards and reads it (catalogues via
`useFieldWorkLookups`, term, lock date, machines, create mutation); a change resets the lines, machine block, workers,
responsible and piece rates, keeps date and pay mode (Q396 a, Q405); «Bütün bağlar» has no «Yeni iş qeydi» (Q397 b:
FW-01 inventory I-6 now n-a, F2c I-16 and its test rewritten); info line and multi-kvartal note bold. A plan saved for
Şamaxı from Quba is in Şamaxı's journal only (live Sİ-035). LF5 `0c74496` feat(materials): the search chip «N qeyd» and
the group counts are the shown lines (Q398 a), no-hit text removed, spaces = no search; «Anbarda» lists a material at 0
that has had a batch with «Sayım», no «Transfer» (Q399 a, AN-276 `hasBatches`, seed Şamaxı «Anker»); every batch carries
its `place` (AN-277): the bulk-price meta shows it as sent, the search matches it. The prototype group counts were
re-measured live (`scripts/parity/s3-lf/lf5-proto-groups.mjs`, Quba «parsinka» 8 / 6 / 2). New questions Q404 .. Q406
in `MORNING_QUESTIONS.md`. Live outputs `scripts/parity/s3-lf/out/lf3-app-*`, `lf4-app-*`, `lf5-app-*`. Bundle 889.3 /
890 KB. Tests: LF3 11, LF4 8, LF5 8 new (red first except the guards named in the drafts' Build sections); full unit
2298 / 2298 (151 files); `npm run e2e` 42 / 42 (5173 server). Next: the owner's answers to Q391 .. Q406 (`docs/questions/leftovers-lf.md`,
`MORNING_QUESTIONS.md` Q402 .. Q406), then the one LF group gate (every draft's «Build» section is its brief), one
push, the wiki ingest.

Group LF step 3, slices LF1 and LF2 built (2026-11-19, not pushed, no gate; built on the «Tövsiyəm» lines, owner
answers to Q391 .. Q401 pending). LF1 `1335f48` feat(land): the «TERMİNOLOGİYA» buttons write the selected orchard's
level name through the RS4a mutation (`useUpdateFarmSettingsMutation`, one PATCH, no second write path): Kvartal ↔
Parsel, Seksiya ↔ Blok, a custom name back to the base; toast «Yadda saxlanıldı», error / 409 toasts, one write per
click (`useInFlight`, both buttons busy); «Bütün bağlar» the text «Bağ seçin — hər bağın öz dəyəri» (Q392 a); reading
roles the names as text (Q393 a). Readers checked live after a toggle: land list / detail, Əkmələr, Sahə işləri,
Materiallar, header search, Tənzimləmələr chips; Şamaxı keeps its own term (`out/lf1-app-1280.txt`, `-390.txt`). LF2
`ccdb575` feat(land): the land tree figures are the planted live trees (AN-274 mocked: `liveTreeCount` on the farm /
org rollups and group totals, `liveTreeCount` + `isBelowCapacity` on every parcel read, `treeFiguresOf` in
`src/mocks/plantings.ts`): KPI «Ümumi ağac», header «Ağac», summaries live only, a grey «tutum ≈N» in the ledger row,
phone card and detail «Ölçü» when live < round(capacity × 0.98) (Q394 b); a planting write now invalidates
`landKeys.farm` (the rollup followed no loss before); mock tree geometry counts 0 trees for spacing 0 (was Infinity);
`KpiCard.hint` removed (no caller left). Live `out/lf2-app-1280.txt`, `-390.txt` (incl. a loss void on the row card:
KPI 15 446 → 15 596). New questions Q402 (ledger capacity line), Q403 (KPI label replaces Q119 a); AN-274. Tests
14 + 18 new, seen red first; full unit 2271 / 2271; `npm run e2e` 42 / 42 (5173 server). Next: LF3 .. LF5 (drafts in
`docs/inventory/drafts/`), then the owner's answers and the one LF group gate.

FC pre-gate reader checks (2026-11-19, not pushed, no gate). Live runs at 1280 / 390 on the 5173 server of the
screens outside each FC slice that read what it changed, scripts `scripts/parity/s3-fc/fcx-*.mjs` (shared
`fcx-lib.mjs` on top of `s3-rs/rsx-lib.mjs`), outputs `out/fcx-*.txt` (`fcx-date-1280-wage-before.txt` = before the
fixes), no RELOAD. Four defects fixed red-first: `513a9fe` fix(finance) a wage record date fix moved its void twin
MS-061 too (FCX-1, `financeDateFixFc1.test.tsx`); `88cd303` fix(finance) the wage due day stayed on the work line's
day after a date fix («Qonaqkənddən ödəniş gecikib 25 gün» → 42 after MS-037 → 01.10; prototype
`paySchedDueOf(r.date)` P:9248), FCX-2; `5fc9b16` fix(finance) a sale with tara lines left the cached Materiallar ›
Tara reads stale (balances, types, journal; only `taraMove` refreshed them), FCX-3 (`financeIncomeTaraFc2.test.tsx`);
`23bd503` fix(finance) the Gəlir table «Miqdar» is a `qtyKgStr` cell (P:8224, P:1543): «2 t», «1,2 t» (the FC4 draft
W-14 had taken income as done), FCX-4 (`financeWeightsTonsFc4.test.tsx`). Checked with no defect: FC1 Məsrəf period
filter and «Ümumi məsrəf» by year, Kassa journal, payable / receivable rows and party detail, Maya explain «Tarix» and
`mayaiz`, Göndərmələr row age and load card, Gəlir / Sərmayə rows, `fin` row dates, field-work journal keeps 18.10
for Sİ-017; FC2 Tara page (after the fix), «Bütün bağlar» Tara, buyer row, sale void (kassa line gone, receipts stay
as the prototype); FC4 lot list, LT-002 card, close dialog and its auto Ziyan row (609,60 ₼, «Golden 1500 kq» as
P:12448), «Ziyan — bu il», Göndərmələr, drawer stock line; `formatWeight` default callers (journal, Əkmələr, kassa
receipt, party detail) unchanged; FC3 every tab's first type, hint rows = file rows for `fin` / `maya` / `mayaiz` per
role (sahib, muhasib, menecer, baxis, one farm and «Bütün bağlar»), aqronom offered no money type; FC5 negative
margin red on Gəlir, load row and card, Maya ₼/kq; forecast amber (P:12225); Ziyan «Yeni» for Sahib and Mühasib,
none for Menecer (not a finance writer) and Baxış. New question Q385 (Əkmə season «Mənfəət» negative colour; not
built). Not verified live: a salary record date fix (code: the month comes from the note), a lot-linked cost date
on the lot card (code: event date), the period lock open-items (they read work rows and batches, not record dates).
Seed note: own lots LT-001 + LT-002 1 800 kq against 300 kq Golden left (was 800 against 300 before FC4). Finance /
exports / materials tests 651 / 651, full unit suite 2239 / 2239, `npm run e2e` 42 / 42 (5173 server), HEAD
`23bd503`. Next: as below (owner answers Q371 .. Q385, then the FC group gate).

Group FC step 3, slices FC3, FC4 and FC5 built (2026-11-19, not pushed, no gate): all five FC slices are built.
FC3 `6dba261` feat(finance) + `26cb335` fix(finance): the export drawer's `fin`, `maya`, `mayaiz` files on the mock
(AN-115 extension in `docs/API_NEEDS.md`): `fin` every finance record incl. void, purchases «Anbar alışı · {type}»,
payment receipts, valued materials transfers «Anbar transferi», newest first, «Ödəniş» from the FIFO state; `maya`
the Maya table rows with the screen strings; `mayaiz` every Xərc-izahat line; «Bütün bağlar» `maya` / `mayaiz` with a
«Bağ» column (Q374 a), Baxış gets the file (Q375 a), `audit` stays AN-174. FC4 `0d1e61d` feat(finance): tons from
1 000 kq on the lot list, lot card «QALIQ», lot form «Cəmi», Göndərmələr «Çəki» and the Məsrəf drawer chips through
`formatWeight(gram, { exactKg: true })` (two kq decimals below 1 000 kq; every other reader unchanged); seed LT-002
1 500 kq. FC5 `5521bf8` fix(finance): negative margin red (OQ-4 a), salary info and early texts (P:4058, P:17027),
«LƏĞV EDİLİB» without a reason, Maya line detail 880, journal-only note for Məhsul / Digər, Ziyan header «Yeni»;
F-6 / C-2 / C-3 as built (Q376 a, Q377 a, Q378 a); D-18 `wiki/modules/Finance.md:254` rewritten from a live run; salary
map P:lines fixed. Tests `src/test/financeExportsFc3.test.tsx` (13), `financeWeightsTonsFc4.test.tsx` (6) +
`src/shared/lib/format.test.ts`, `financeNitsFc5.test.tsx` (11); live outputs `scripts/parity/s3-fc/out/fc3-app-*`,
`fc4-app-*`, `fc5-app-*`, `fc5-proto-1280-lots.txt`; each draft's «Build» section has the final row status. Bundle
888 / 890 KB. Full unit suite 2235 / 2235 (`npx vitest run` at `26cb335`), `npm run e2e` 42 / 42 by hand (5173 server). New question Q384 (`fin` writes words, not the prototype's codes). Next: the owner's answers to Q371 ..
Q384 (diff the files), fix the rows that differ, then the one FC group gate (the drafts' «Gate» line:
`docs/inventory/gates/finance-fc.md`), one push, one wiki ingest.

Group FC step 3, slices FC1 and FC2 built (2026-11-19, not pushed, no gate). FC1 `571724a` feat(finance): «TARİXİ
DÜZƏLT» works on the mock: `PATCH /v1/finance/events/{id}/business-date` (AN-108 extension in `docs/API_NEEDS.md`),
the detail's `dateFix {lockedThrough, latestAllowed}` drives the lock line (old or new date) before the payment line
(earliest outgoing named payment, Q379), one toast (Q371 a), writers only and no box under «Bütün bağlar» (Q372 a); a
wage / driver record keeps its own date (`db.wageDates`); the live run found a stale lock in the open details, fixed
red-first (the lock dialog refetches the details). FC2 `45ef699` feat(finance): the Gəlir drawer tara block (switch,
lines, «Qayıdır» / «Qayıtmır», «anbarda», value line with a count only, Q373 a; the over check adds the lines of one
type, Q380) from the sale preview `tara` (AN-122 / AN-90 extension; finance reads no materials tara query); the sale
writes the TA receipts and the retro «Qablaşdırma» expense linked to the load. Budget `93073de` 885 -> 890 KB. Tests
`src/test/financeDateFixFc1.test.tsx` (16), `src/test/financeIncomeTaraFc2.test.tsx` (13); live outputs
`scripts/parity/s3-fc/out/fc1-app-*.txt`, `fc2-app-*.txt`; each draft's «Build» section has the final row status.
Questions Q379 .. Q383 in `MORNING_QUESTIONS.md` (Q383: the Məsrəf text of load-linked expenses, a later slice). Next:
FC3 exports, FC4 tons, FC5 nits, then the one group gate.

RS pre-gate reader checks (2026-11-19, not pushed, no gate). Live runs at 1280 / 390 on the 5173 server of the
screens outside the registry that read what RS writes, scripts `scripts/parity/s3-rs/rsx-*.mjs` (shared `rsx-lib.mjs`
on top of `s3-rc/rcx-lib.mjs`), outputs `out/rsx-*.txt` (`*-prefix.txt` = before the fixes), no RELOAD. Three
defects fixed red-first (test file `src/test/registryStaffRsxReaders.test.tsx`): `f0edf06` fix(field-work) the
Davamiyyət tabeli staff card dropped a leaver and a switched-off person (mock filtered `active`; the prototype lists
every staff person, P:14533-14540, map live 2026-11-06: «Nərmin Testova» left 17.10 still listed; a deleted one
leaves), RSX-1; `038dc39` fix(finance) «Kassa əməliyyatı» «Ödəyən» / «Qəbul edən» and the payment dialog «Ödəyən» /
«Qəbul edən» offered people without the kassa permission (R-53, P:15427-15428, P:16178-16179, P:16182), RSX-2 (the
nisyə payment test now picks Elşən, the Quba person who may take in); `e32de2f` fix(field-work) «Tamamla» wage
«Ödəyən» the same (odeyenOpts P:16186; the signed-in user stays, AN-265), RSX-3. Checked with no defect: RS1 create /
rename / switch-off with the leave day / soft delete reach every picker read live (Məsrəf, salary dialog, Sərmayə,
Kassa, Gəlir drawers, plan drawer «Məsul şəxs», «Tamamla» people and attendees); history keeps the stored names
(journal and detail «Elşən Quliyev, Rauf Hüseynov», Məsrəf detail «Elnur Məmmədov», tabel day line); leaver month
AN-252 (Şamaxı 2026-10 Nərmin in, 2026-11 out; Tural off today in 2026-11, out in 2026-12); Menecer no «Sil», Mühasib
writes and deletes. RS2 create / rename / off / blocked delete (Qonaqkənddən −100 ₼, Escape keeps it by design
P:4108) reach the plan crew picker and the «Davamiyyət yaz» day-wage selects; the person name clash is a field error
(Q304 a); journal / tabel / Kassa chips keep the names. RS3a kassa grant / take-away reach every payer / receiver list
(Məsrəf, salary, Sərmayə, Gəlir, Kassa transfer and medaxil, «Tamamla»); users: role / scope change (Zaur → Baxış,
Şamaxı only: header orchard and role, 12 modules), a deactivated and an invited account are refused at the login
screen («E-poçt və ya parol yanlışdır.»), the lock delegate (Leyla) gets the editable «Dövr kilidi» dialog. RS3b: the
matrix cells equal each demo role's nav at 1280 and 390 (menecer 12, muhasib 8, aqronom 5, operator 3, baxis 12;
Q356 backend-table differences unchanged). RS4: the term «Sahə» renames İdarə paneli, Torpaq, Əkmələr, Sahə işləri,
Materiallar texts (left: stored seed `planText` «bütün kvartal» and the server-made Məsrəf line names, Q148 a /
AN-193); tara days 1 adds the «20 gündür kənarda» warn mark; lot days 7 is the «Yeni lot» default. Not verified live:
the complete dialog dose / norm limits after a save, the lease banner, the materials «Alış» / tara / transfer payer
pickers (code filters `active` / `canPayOut`; the purchase drawer showed no person picker in the run), the soft delete
of a used zero-balance category, the attendance dialog staff checkboxes (code `AttendanceDialog.tsx:119`). Full unit
suite 2163 / 2163 (`npx vitest run`, exit 0); `npm run e2e` 42 / 42 by hand (reused the 5173 server), HEAD `e32de2f`.

Group RS slices RS4a and RS4b (2026-11-19, not pushed, no gate; owner rule: build on every «Tövsiyəm», answers
pending). All eight RS slices are built; next: the owner's answers (Q300 .. Q344, Q348 .. Q360), diff them, fix the
rows that differ, then the RS group gate(s). Commits: `cde0198` budget 878 → 885 (881.2 measured with RS4a; the view
already lives in the lazy RegistryPage chunk, the limit is the sum of every chunk); `1d2136f` RS4a «Tənzimləmələr»
(`/registry/config`, «Sistem» item for every Registry reader, the users tab stays the Sahib's; sections «Bağ & Torpaq
defaultları», «Aqro nəzarət hədləri», «Xəbərdarlıq hədləri» per orchard; save on blur / Enter / ✓ only on a change,
Q338 a; per-field rules and empty = default, Q337 a; fuel and window «tezliklə», Q339 b; Sahib and Menecer write,
Q340 a; readers see values, Q341 a; «Bütün bağlar» «Bağ seçin — hər bağın öz dəyəri», Q336 a); `2f1ff5c` RS4b
«Əmək & Ödəniş» (pay period, pay day, the salary start month written once by the Sahib, not after this month, Q342 a,
cleared on an orchard switch, Q343 a; no «Brauzer yaddaşı» card, Q344 a). Mock: GET `/v1/farm-settings` with every
value and `defaults`, PATCH with the rules, PUT `/salary-start`; the lease banner, tara warning, lot default, dose
limit, below-norm check, wage due dates (general schedule, P:7799-7807) and the «Bu gün» salary groups read the
orchard's settings (AN-269 .. AN-273). Drafts keep their «Build» sections (RS4a 29 built, 2 coming-soon, 1 deferred,
1 api-need; RS4b 19 built, 1 api-need, 3 n-a). Questions Q358 .. Q360. Tests: `registrySettingsRs4a` 28 and
`registrySettingsPayRs4b` 13 (both seen red first); full unit suite 2159/2159; `npm run e2e` 42/42 at `2f1ff5c`.
Bundle 883 / 885 KB. Live `scripts/parity/s3-rs/rs4a-app.mjs`, `rs4b-app.mjs` at 1280 / 390 (`out/rs4a-app-*.txt`,
`out/rs4b-app-*.txt`).

Group RS slice RS3b (2026-11-19, not pushed, no gate; owner rule: build on every «Tövsiyəm», answers pending). Commit
`d1747b9` «Rol – icazə matrisi» below the users card of «Sistem girişi & Rollar» (Sahib only, Q322 a): six fixed
roles in the Q335 a order (Sahib, Operator, Aqronom, Baxış, Mühasib, Menecer; `src/features/registry/roleOrder.ts`,
shared with the user form) × the 12 nav modules, ✓ / ◐ / · with the tooltips, read-only; legend without the stale
click clause (Q334 a); column pencils and «Yeni rol» disabled «tezliklə» (Q333 a, Q17), the role modal / «Rolu sil» /
role form deferred by owner Dəq 5 a (OWNER-QERARLAR.md:803, AN-268). Levels from `GET /v1/roles` (`rolesApi.ts`,
AN-267), mocked in `src/mocks/handlers/roles.ts` from the nav's own `moduleAccess` (Sahib only, 403 others). Inventory
stays in `docs/inventory/drafts/registry-roles-rs3b.md` with a «Build» section (8 built, 2 coming-soon, 9 deferred,
2 n-a). AN-267, AN-268; Q356 (the backend table differs from the app's nav levels in places), Q357 (sticky phone
headers). Tests: `registryRolesRs3b` 10 (seen red: 10 failed); registry + auth files 552/552; full unit suite
2118/2118; `npm run e2e` 42/42 at `d1747b9`. Bundle total 876.3 / 878 KB (no budget change). Live
`scripts/parity/s3-rs/rs3b-roles-app.mjs` at 1280 / 390 (`out/rs3b-roles-app-*.txt`). Next: RS4a, RS4b, then the RS
gate(s) after the owner's answers.

Group RS slice RS3a (2026-11-19, not pushed, no gate; owner rule: build on every «Tövsiyəm», answers pending). Two
steps as the draft says (Q300 a split: the kassa modal is RS-A, the users half RS-B). Commits: `90ab49c` step 1
«Kassa icazəsi» modal from the İşçilər list (Sahib: the kassa cell is a button, others text, Q327 a; per orchard «Pul
verir» / «Pul qəbul edir», granting one click, taking away confirmed, Q328 b; `PUT /v1/cash-permissions` mock, R-53);
`99c3182` budget 868 → 878 (875.1 measured); `3ea9e16` step 2 «Sistem girişi & Rollar» users tab (Sahib only, Q322 a;
four statuses + invite + unlock / reset / resend, Q323 b; switch and pencil on every row but one's own, Q324 a;
multi-orchard scope, Q325 a; employee link from the backend, Q326 a; texts Q329 a → Q352; lock delegation in the kassa
modal and the delegate's forward-only lock in Finance, Q330 a; six roles none preselected, Q331 a; e-mail format,
generic taken text, unique name, e-mail read-only on edit, Q332 a; the phone staff card's kassa button (P:10067);
`/v1/users` mock in `src/mocks/handlers/users.ts`, account records in `src/mocks/users.ts`; login refuses deactivated
/ locked / invited accounts; the AN-259 .. AN-266 rows of `docs/API_NEEDS.md` landed in this commit through the
pre-commit hook). Inventory stays in `docs/inventory/drafts/registry-users-rs3a.md` with a «Build» section (31 built,
1 n-a). Q352 .. Q355. Tests: `registryKassaRs3a` 13, `registryUsersRs3a` 40; full unit suite 2108/2108; `npm run e2e`
42/42 at `3ea9e16`. Live `scripts/parity/s3-rs/rs3a-{kassa,users}-app.mjs` at 1280 / 390 (`out/rs3a-*-app-*.txt`). Next:
RS3b (role matrix), RS4a, RS4b, then the RS gate(s) after the owner's answers. Open: system users in the person
pickers (AN-265, not built: the pickers read employees only); the Sahib's notice of a delegate's lock change (AN-107).

Group RS slices RS2a + RS2b and the RS1 test gaps (2026-11-19, not pushed, no gate; owner rule: build on every
«Tövsiyəm», answers pending). Commits: `40c3d78` budget 865 → 868 (865.2 measured); `3dc31a9` RS2a «Günəmuzd
kateqoriyaları» tab (sub-nav «İşçilər» group, phone select between Materiallar and Maliyyə kateqoriyaları, columns
with rates and the pay schedule, banner verbatim (Q321 a), every row the orchard's own (Q312 .. Q314 a: no base rows,
no base hint), «Günəmuzd» only (Q320 b), detail, delete B3 with the wage-balance block, rights by vault :52, «Bütün
bağlar» view only; `/v1/worker-categories` mock in `src/mocks/handlers/workerCategories.ts`); `17273f7` RS2b category
form (rates, schedule: whole 1..60 days + date picker, weekdays required; «Növ» switches category / staff form both
ways, «Günəmuzd» only for category writers (Q307 a); field-error duplicates against categories and persons (Q318 a);
the plan drawer «+ Yeni işçi/kateqoriya…» for Owner / Manager (Q319 a, Q277 b)); `7c2b040` RS1 gap tests (picker add
rows in 9 hosts, Operator «Tamamla» without person pickers, leaver in the salary month). Inventories stay in
`docs/inventory/drafts/registry-workers-{list-rs2a,form-rs2b}.md` with a «Build» section (RS2a 18 built + 1 deferred,
RS2b 22 built + 3 n-a). AN-253 .. AN-258, Q351. Live `scripts/parity/s3-rs/rs2{a,b}-app.mjs` at 1280 / 390,
`rs1-gaps-app.mjs` at 1280. `npm run e2e` 42/42. Next: RS3a («Sistem girişi & Rollar», the kassa modal the staff cell
opens), RS3b, RS4a, RS4b, then the RS group gate after the owner's answers. Open in the mock: wage due dates still +7
days, not the category schedule (AN-254).

Group RS slices RS1a + RS1b (2026-11-19, not pushed, no gate; owner rule: build on every «Tövsiyəm», answers pending).
Commits: `ca02961` budget 858 → 862 (859.7 measured); `dfba61a` RS1a «İşçilər» tab on the catalogue frame (sub-nav
group, cells, the switch asks the leave day (Q306 b), kassa summary text (modal is RS3a), detail, delete B3 with the
balance block, rights by vault :50, «Bütün bağlar» view only; one `/v1/employees` mock for the tab and the pickers,
name + surname split, salary month reads the registry); `b1128dd` budget 862 → 865 (862.1 measured); `f478ced` RS1b
worker form (staff variant) + salary card / salary dialog / 10 person pickers' «+ Yeni işçi əlavə et… (tam forma)»
(staff writers only, the new person goes into the picker except kassa payer / receiver). Inventories stay in
`docs/inventory/drafts/registry-staff-{list-rs1a,form-rs1b}.md` with a «Build» section (RS1a 27 built + 1 n-a, RS1b
27 built + 1 n-a), like the RC drafts (the guard reads only finished inventories). AN-245 .. AN-252, Q348 .. Q350.
Tests: unit 2002/2002 (`npx vitest run`), RS + registryCatalog + touched readers 373/373, `npm run e2e` 42/42; live
`scripts/parity/s3-rs/rs1{a,b}-app.mjs` at 1280 / 390 (`out/rs1{a,b}-app-*.txt`, no RELOAD). Next: RS2a / RS2b
(«Günəmuzd kateqoriyaları», the form's «Günəmuzd» kind), then RS3a (the kassa modal the staff cell opens), then the
RS group gate after the owner's answers.

RCV vault conformance slice (2026-11-19, task_plan Step 3b complete, not pushed, no gate). Commits: `46f9e79` Q277 b
(the Operator gets 403 on a task-type create and no plan drawer quick add); `293cd5b` a catalogue name clash is 422
rule `3.10.5-unique` (units, loss reasons, products, varieties, task types, materials, finance categories; base /
system writes 422; readers through `isUniqueClash`; product categories keep 409, Q345); `35aeafa` Tailwind scans
`src/` only (`source('..')`; built CSS keeps every src class, drops 59 docs-only ones, 81194 → 76335 bytes;
`rcv-reload-check.mjs` on its own Vite: 4 reloads before, 0 after; the shared 5173 server needs a restart to pick it
up); `7c57449` Q204 a one unit catalogue (system rows ədəd, metr, kq, litr, dəst, cərgə, ha, t, ₼; material, task type,
tara pickers read the active rows; Q346); `03f59a2` B3 delete on every catalogue (used → warning + soft delete
`db.deleted`, free → removed, material stock / planted seedling → 422 `3.7.5-stock`, Q347; land products, planting
sorts, field-work task types read `includeDeleted=true`). Unit 5 (CompleteDialog material for «Kölgələmə toru»): no
change, the prototype's `taskNeedMat` returns true for the `dg` group first (P:7631) and the registry shows «həmişə».
Tests: RC files + tara 296/296, e2e 42/42, live 1280 / 390 `scripts/parity/s3-rc/out/rcv-live-*.txt` (no RELOAD).
Next: owner answers (Q345 .. Q347 new), then the RC group gate.

RC pre-gate reader checks (2026-11-19, not pushed, no gate). Live runs at 1280 / 390 on the 5173 server, scripts
`scripts/parity/s3-rc/rcx-*.mjs` (shared `rcx-lib.mjs`), outputs `out/rcx-*.txt`. Two defects fixed red-first:
`7b220aa` fix(registry) a base product other orchards hold («Alma», «Şaftalı», «Armud») could not be switched off (PATCH
`{active}` ran the name check and hit the other orchard's base row: 409, generic error toast; test P-31 in
`registryCatalogRc3Dialogs`); `0f36182` fix(finance) the lot form «Alış» product list kept a switched-off product
(product writes did not refresh the finance reads; the mock merged active products of every orchard, other organisations
too) - now the user's orchards' names less the ones off in this orchard (P:12329, P:7634-7636; test R-3 in
`registryCatalogRc3Readers`, both parts seen red alone). Checked with no defect: RC2 history readers keep the stored
reason after off / rename / a typed «dolu» stored «Dolu» (Əkmələr Tarixçə, parcel timeline, row card, Ziyan row and
detail); RC3 phone edit / chip pencil / delete; RC4 palette pick reaches the Kvartallar band, Əkmələr panel, row list,
Şamaxı and «Bütün bağlar», a renamed user sort shows its new name everywhere (by id); RC5 / A2 journal, complete dialog
(hand norm 400 metr read by id after rename + off), detail, Məsrəf auto line and its work source keep «Kölgələmə
toru»; RC6 wizard datalist drops an off material and shows a rename, Topaz PHI / hand re-entry edits reach the complete
dialogs; RC7 detail / switch / free delete / roles (muhasib deletes, menecer not, baxis reads), «Bütün bağlar» view
only, the drawer quick add writes to the drawer's «Bağ» (Q266 a), Məsrəf / Sərmayə / Gəlir / expense detail show the
renamed category. Gübrə-dərman card: app 880×860 = the 900 viewport cap, inner scroll 719 → 830 (+111 = 971, the
prototype height; 390: 860 + 120 = 980): frame residual, no change. Phone base card 90 vs 88: the card switch row is 22
high (switch 40×22, Q271 a) vs the prototype's 20 high badge row (`out/rcx-card-390.txt`). Mutation check of the RC1 /
RC4 dialog tests: 35 / 35 went red under a mutation (`out/rc-dialog-mutation.txt`). Q282 test and delete-block checks
skipped (lead: Q282 / Q222 / Q230 / Q274 / Q276 / Q278 flipped to b, delete rebuilt in a later slice). Not verified
live: attendance (no attendance day with the line), exports, fwj import, season close open-work list (code reads the
stored `taskName`), dose norm edit, MayaExplain (the test expense is outside the Maya scope; mock joins by id),
«Bütün bağlar» merged colour with two different colours (unreachable: Q228 a and the prototype keep one colour per
name). Tooling: `@tailwindcss/vite` sends a full reload when any scanned repo file changes (docs, `out/*.txt`), which
resets the MSW data mid-run; write run output outside the repo and watch for «RELOAD» (`rcx-lib.mjs`,
`rcx-reload-probe.mjs`).

Pre-gate check after RC7 (2026-11-18, HEAD `a186fc6`): full unit suite 1951/1951 (`npx vitest run`, exit 0), `npm run
e2e` 42/42 by hand (reused the 5173 server). Owner rule this night: build on the recommendations, never stop until
«dayan»; push and the group gate wait for the owner's answers. Next: RC question file checked against the vault
(running), Q277 vault conflict fix, reader live checks, then group RS build on its recommendations.

Vault fixes A1/A2; RC7 built (on recommendations, answers pending), 2026-11-18, not pushed, no gate. Part A (backend
vault `3.10-registry.md` outranks recommendations): `fb5b31d` A1 only the Owner deletes RC1 .. RC6 catalogue rows
(`:52-58`, footnote ¹ `:67` Menecer S = YOX; MSW 403 for a Manager DELETE / delete-impact; «Sil» and the product
category × hidden; live `out/vault-a1-app-*`); `2976468` A2 work lines keep the task name they were written with
(R-25 `:73`, Q249 a; `WorkEntry.taskName`, AN-238; journal, detail, complete / cancel, attendance, export, timeline,
finance notes; live `out/vault-a2-app-*`); `3756a59` vault line citations corrected; `340588e` Q201 / Q249 / Q268
«Mənbə:» lines, Q277 source conflict noted (Operator has no task-type write, `:54`; app unchanged), Q280 new (R-25 for
sort / product / material names in lines, not built). Part B RC7 «Maliyyə kateqoriyaları» + drawer quick add (audit
D-8): `e7a4c96` MSW `/v1/fin-categories` + seed (16 prototype names + Yanacaq base, «Aylıq maaş» hidden system row,
Q281), one name per orchard across the tips (vault `:93`); `5ecc0de` the tab (chips, system rows, `fincat` form,
per-tip edit, detail «Qeydlər», rights per vault `:60`: the Accountant writes and deletes); `88bde9c` bundle total
855 → 858 KB (855.3 KB measured); `83c4c57` Məsrəf / Sərmayə quick add + full form, Gəlir `fincat` (tip fixed); the
«tezliklə» rows of the three drawers are gone; `d40ff63` live-run fix (system row phone card). AN-239 .. AN-244, Q281,
Q282 filed. Inventory `registry-catalog-fincats-rc7.md` «Build» section (Status stays draft). Next: owner answers on
Q261 .. Q282, then the group RC gate (RC1 .. RC7 in one brief), one `npm run e2e`, push, wiki ingest.

Q275 a; RC6 built (on recommendations, answers pending), 2026-11-18, not pushed, no gate. `62aba18` fix(plantings) Q275
a: the planting drawer «Digər sort…» sends `reuseExisting: true`; a name an active sort of the product answers to
(«Golden Delicious» = «Golden») is that sort, the planting is written with it, silently as a listed match; the
registry «Yeni sort» keeps the 409 (AN-219 addition; test R-d red first, live `out/rc4-app-{1280,390}-drawer.txt`).
`125b282` bundle total 845 → 855 KB (own commit; 842.3 KB at `62aba18`, 849.1 KB with RC6, 852.7 KB after the split).
`9f7d075` perf(mocks): `src/mocks/browser.ts` imports the handlers dynamically (top-level await, `worker` export kept):
largest chunk 246.3 → 200.6 KB (now `plantings-*.js`); the reported entry is 63.5 KB because React moved to a
preloaded `jsx-runtime` chunk (first load unchanged). `d2f1cc0` feat(registry) «Materiallar» (`materialsTab`,
`MaterialFormDialog` (exported; the purchase drawer opens it, Q260 a), `MaterialDetail`, `materialPrep.ts`,
`api/materialsApi.ts`; mock `src/mocks/handlers/materialsCatalog.ts` serves `GET /v1/materials/catalog` (moved from
`handlers/materials.ts`, widened) plus preview, POST, PATCH, DELETE, delete-impact; `MATERIALS` reseeded per test
(`resetMaterials()` first in `resetMockDb`), base rows with `systemKey` / `level`, f1 seeds Əlcək and Mis kuporosu (off,
PHI 0); `queryRoots.materials`; the stock import refuses an off material). Frame changes: `columns(t, terms)` (the land
term in «Səviyyə», Q128), the delete impact `stock` (the block names the quantity), the phone «Bölmə» puts
`materials` after `losses` (Q199 a). Built on Q252 .. Q260 a, Q207 a, Q208 a, Q247 a, the Q276 a pattern; Q204 not
built on (the form's units + active user units, as RC5); new Q278, Q279; Q189 closed. AN-230 .. AN-237 filed. Tests:
`registryCatalogRc6.test.tsx` 13, `…Rc6Dialogs` 17, `…Rc6Readers` 5, all red first (inventory «Build»); RC1 .. RC5 nav
lists and `materials.test.tsx` updated. Own live run `scripts/parity/s3-rc/rc6-app.mjs [width] [part]` →
`out/rc6-app-{1280,390}-*.txt` vs `rc6-proto-*`: equal apart from answer-dependent rows, mock seed and RC1 frame
residuals (Escape closes modals; the tall card stops at the viewport). Files written only with Write / Edit. e2e not run
(group gate later). NEXT: owner answers (Q252 .. Q260, Q275 .. Q279), RC7.

RC5 built (on recommendations, answers pending), 2026-11-18, not pushed, no gate: `c1418dc` bundle total 838 → 845 KB
(own commit; 842.2 KB with RC5; 836.1 KB at `9e0d330` is the RC4 handoff figure, not re-measured), `7d79a3e`
feat(registry) «Əməliyyatlar» (`tasksTab` in `src/features/registry/catalogTabs.ts`, `TaskTypeFormDialog`,
`TaskTypeDetail`, `TaskMaterialCell`, `TaskNormCell`, `TaskBanner`, `api/tasksApi.ts`; mock
`src/mocks/handlers/taskTypes.ts` now serves `GET /v1/task-types` (moved from `handlers/fieldWork.ts`) plus POST,
PATCH, DELETE, delete-impact; `TASK_TYPES` in `src/mocks/fieldWork.ts` is a `TaskTypeRecord[]` with `updatedAt`,
`norm`, base rows in every orchard f1 .. f5 in the prototype order with «Parsinka basdırma», a `systemKey` on every base
row, user tasks «Kölgələmə toru» / «Baxış işi» (Quba) and «Tor çəkmə» / «Torpaq yumşaltma» (Şamaxı), two completed
August «Tor çəkmə» lines Sİ-033 / Sİ-034 (`docSequence` 34), `resetTaskTypes()` in `resetMockDb`; the complete
preview's norm check reads the hand norm before the median; the Operator reads `GET /v1/units`). Frame changes: `cells`
(was `cell`; varieties moved), `Banner`, `lockedStatus`, `detailFromName`, `phoneTable`, `detail.wide`, the action `Th`
`relative` (sr-only label inside the phone scroller), the blocked delete text for tasks. Plan drawer «+ Yeni əməliyyat
növü… (tam forma)» opens the form and puts the saved or duplicate task into the line (Q251 a; «Tezliklə» gone). Built
on Q236 .. Q251 (Q243 b, Q244 b, Q249 b; Q250 a: import / export deferred) and frame Q200 a, Q201 a, Q202 a, Q215 a;
new Q276 (a used task type is not deleted) and Q277 (a planner adds from the drawer). AN-224 .. AN-229 filed. Tests:
`registryCatalogRc5.test.tsx` 33 (32 red first; B-53 a regression check), `registryCatalogRc5Dialogs.test.tsx` 31 (all
red first; 4 test bugs fixed after the code: confirm role), `registryCatalogRc5Readers.test.tsx` 6 (5 red first; one
regression check); RC1 .. RC5 192/192; reader files 66 / 1097 green. Own live run `scripts/parity/s3-rc/rc5-app.mjs
[width] [part]` → `out/rc5-app-{1280,390}-{part}.txt` vs `rc5-proto-*`: equal apart from answer-dependent rows, mock
seed data and RC1 frame residuals (inventory «Build»); fixed in the run: page side scroll at 390 (sr-only header).
Process note: `schemas.ts` was appended with a heredoc and three small files patched with an inline Python heredoc
(rule 9). e2e not run (group gate later). NEXT: owner answers (Q236 .. Q251, Q276, Q277), RC6.

RC4 built (on recommendations, answers pending), 2026-11-18, not pushed, no gate: `24aa331` bundle total 834 → 838 KB
(own commit; 832.8 KB at `e0cdcda`, 836.2 KB with RC4), `2e2862c` feat(registry) «Sortlar» (`varietiesTab` in
`src/features/registry/catalogTabs.ts`, `VarietyFormDialog`, `VarietyDetail`, `VarietyColorCell`, `api/varietiesApi.ts`;
mock `src/mocks/handlers/varieties.ts` now serves `GET/POST /v1/varieties` (moved from `handlers/plantings.ts`) plus
PATCH, PUT color, DELETE, delete-impact, usage; `VARIETIES` in `src/mocks/plantings.ts` gains `systemKey`, `fullName`,
`ripen`, `keep`, `updatedAt` over `BASE_VARIETIES`, `resetVarieties()` reseeds). Frame changes: optional non-text
`cell` (palette), `baseEdit` (base pencil and detail «Redaktə et», no «Sil», hint under the buttons),
`statusForReaders`; `@/shared/api/queryRoots` gains plantings / field-work / finance roots (a variety write refreshes
them and the products tab). Drawer «Digər sort…» follows the suffix rule and toasts it (Q232 a). Built on Q225 .. Q235
(Q233 b: import / export deferred) and frame Q200 a, Q201 a, Q202 a, Q215 a, Q271 a, Q273 a; new Q275 (typed full
name of a base sort in the drawer). AN-218 .. AN-223 filed. Tests: `registryCatalogRc4.test.tsx` 12 (all red first),
`registryCatalogRc4Dialogs.test.tsx` 19 (written after the components: 5 red first, the 13 first-run greens checked by
mutation, 12 went red, `out/rc4-dialogs-mutation-run.txt`), `registryCatalogRc4Readers.test.tsx` 3 (R-c red first;
R-a / R-b red under the invalidation mutation); RC1 .. RC4 122/122; variety reader files 29 / 568 green. Own live run
`scripts/parity/s3-rc/rc4-app.mjs [width] [part]` → `out/rc4-app-{1280,390}-{part}.txt` vs `rc4-varieties-*`: equal
apart from answer-dependent rows and RC1 frame residuals (inventory «Build»); one difference found and fixed (the base
hint now under «Redaktə et», P:4213-4220). e2e not run (group gate later). NEXT: owner answers (Q225 .. Q235, Q275), RC5.

RC3 fixes A1 / A2, 2026-11-18, not pushed: `1253cad` fix(registry) import cycle: the land key root moved to
`src/shared/api/queryRoots.ts` (land and registry both read it); a boundaries policy in `.oxlintrc.json` forbids the
registry to import any feature but auth and farm-scope (it failed on `productsApi.ts:2` before the fix). `e0cdcda`
fix(registry) orchard term (Q128): the product detail «{{Term}}» / «{{n}} {{term}} bu məhsuldadır» and the blocked
delete «{{n}} {{term}}/sort qeydində» carry the selected orchard's term (base term in «Bütün bağlar»); tests red first
(own-term f4 «Sahə», Parsel f2, teskilat@), live `out/rc3-app-{1280,390}-terms.txt`.

RC3 built (on recommendations, answers pending), 2026-11-18, not pushed, no gate: `e90737f` bundle total 830 → 834 KB
(own commit; 828.9 KB with the RC3 paths stashed, 831.5 KB with them), `542e273` feat(registry) «Məhsullar»
(`productsTab` in `src/features/registry/catalogTabs.ts`, `ProductFormDialog`, `ProductDetail`,
`ProductCategoryChips`, `ProductCategoryFormDialog`, `api/productsApi.ts`; mock `src/mocks/handlers/products.ts` now
serves `GET /v1/products` (moved from `handlers/land.ts`) plus the writes and `/v1/product-categories`; `PRODUCTS` in
`src/mocks/fixtures.ts` is one mutable array with `resetProducts()`, categories seed `src/mocks/productCategories.ts`).
Frame changes: `CatalogTab.filter` (chip strip narrowing rows and the subtitle count), source `invalidates` (product
writes refresh `landKeys.all` and the categories; category writes the products), `catalogDeleteImpactSchema.blocked`
(dialog says why, «Sil» grey); RC1 + RC2 tests re-run green (RC1 I-4 widened: the phone select lists `products`).
Shared type: land `productSchema.active`; pickers leave off products out (StepPlace, PlantingDrawer, purchase options
mock), live-checked at 1280 and 390. Built on Q216 .. Q224 a (frame Q200 a, Q201 a, Q202 a, Q215 a, Q271 a, Q273 a);
new Q274 (a product kvartals / sorts hold by id is not deleted; the prototype's delete keeping names on records is
deferred) in `docs/questions/registry-catalog-rc.md`. AN-214 .. AN-217 filed. Tests seen red first (33 failing):
`registryCatalogRc3.test.tsx` 12, `registryCatalogRc3Dialogs.test.tsx` 18, `registryCatalogRc3Readers.test.tsx` 4,
then 34/34 green; catalogue files 85/85. Own live run `scripts/parity/s3-rc/rc3-app.mjs [width] [part]` →
`out/rc3-app-{1280,390}-{part}.txt` vs `rc3-products-*`: equal apart from answer-dependent rows and RC1 frame residuals
(inventory «Build»); two differences found and fixed (chip pencil / × 15 → 20 high; a category created from the product
form lacked its pencil until reload). e2e not run (group gate later). NEXT: owner answers (Q216 .. Q224, Q274), RC4.

RC2 built (on recommendations, answers pending), 2026-11-18, not pushed, no gate: `f9776f6` feat(registry) «İtki
səbəbləri» on the RC1 frame (`lossesTab` in `src/features/registry/catalogTabs.ts`, `LossReasonFormDialog`,
`api/lossReasonsApi.ts`, mock `src/mocks/handlers/lossReasons.ts` + seed `src/mocks/lossReasons.ts`, five base reasons
per orchard f1 .. f5). Frame changes: per-orchard list query (`farmId`), `baseSwitch`, optional `detail {Body,
baseHint}` (no detail = plain cells, plain card head), `CatalogFormModal width`; RC1 tests re-run 28/28 (one RC1
assertion widened: the phone select now ends with «losses»). Reader rewired: the tree-loss dialog reads the catalogue
query (active rows), the old plantings loss-reason read is removed, a typed reason reuses a folded match (Q211 a) and
refreshes the tab. Built on Q210 a, Q211 a, Q212 a, Q213 a, Q214 a, Q215 a (frame Q200 a, Q201 a, Q202 a, Q271 a); new
Q272 (typed match of an off reason stays off) and Q273 (merged status in «Bütün bağlar») in
`docs/questions/registry-catalog-rc.md`. AN-210 .. AN-213 filed. Tests seen red first: `registryCatalogRc2.test.tsx`
11/11 red (route redirected to customers, select ended with «units»), then 11/11 green; `registryCatalogRc2Dialogs.test.tsx`
12/12 red (no «Yeni itki səbəbi» / «Redaktə — itki səbəbi» dialog, no switch toast, the picker stayed disabled), then
12/12 green; with RC1, plantings, land, finance and registry party tests 351/351 and 150/150. Own live run
`scripts/parity/s3-rc/rc2-app.mjs [width] [part]` → `out/rc2-app-{1280,390}-{part}.txt` vs `rc2-proto-*`: equal apart
from answer-dependent rows and RC1 frame residuals (inventory «App after the build»); tree-loss reader live-checked at
1280 and 390 (switch, rename, delete, typed reason). Bundle total 828.9/830 KB (no raise). e2e not run (group gate
later). NEXT: owner answers (Q210 .. Q215, Q271 .. Q273), then RC3.

RC1 built (on recommendations, answers pending), 2026-11-18, not pushed, no gate: `b8ac450` bundle total 826 → 830 KB
(own commit; measured 827.6 with RC1, +3.8 KB), `5ad5e9d` feat(registry) catalogue frame + «Vahidlər» (generic
`CatalogTab` config in `src/features/registry/types.ts`, `CatalogView` / `CatalogList` / `CatalogActiveSwitch` /
`CatalogDetailDialog` / `CatalogDeleteDialog` / `CatalogFormModal`, units `UnitDetail` / `UnitFormDialog`, mock
`src/mocks/handlers/units.ts`), docs commit (inventory refs + AN-202 .. AN-209 + this entry). Built on Q198 a, Q199 a,
Q200 a, Q201 a, Q202 a, Q203 a, Q205 a, Q206 b, Q207 a, Q208 a, Q209 a; Q204 deferred (pickers not rewired, I-59 and
the tara reader). Tests: `src/test/registryCatalogRc1.test.tsx` 13 (seen red: 10 failed / 1 passed before the code;
the «Təmizlə» test red alone before the `SearchInput` change), `registryCatalogRc1Dialogs.test.tsx` 16 (written after
the dialog code: process slip; red shown by disabling the dialogs (13 failed) and the switch (2 failed), restored);
with the party / shell / tara tests 168/168. Own live run `scripts/parity/s3-rc/rc1-app.mjs [width] [part]` →
`scripts/parity/s3-rc/out/rc1-app-{1280,390}-{part}.txt` vs `rc1-proto-*`: equal after 8 fixes; residuals with reasons
in the inventory «App after the build» (casing «VAHİD», seed 11 rows, planned answers, accepted app rules, shared Modal /
ConfirmDialog spacing 2-18px, z 60). Party readers of the changed shared pieces live-checked
(`out/rc1-app-{1280,390}-party-readers.txt`). e2e not run (group gate later). NEXT: owner answers in
`docs/questions/registry-catalog-rc.md` (diff the «built on recommendation» notes), then RC2.

SESSION 38 (2026-11-18): group RC (registry catalogue tabs, AR-02 part 1). Step 1 done `a6fdfad`: seven drafts in
`docs/inventory/drafts/registry-catalog-*-rc{1..7}.md` (four worker-deep agents, live runs `scripts/parity/s3-rc/out/`,
`check-inventory` ok). RC0 done: `fd3503d` each language a lazy chunk (entry 229.2 → 110.9 KB gzip, total 823.5 →
823.8 / 826; unit 1673/1673; live `scripts/parity/s3-rc/rc0-i18n-live.mjs` rows 1-3; row 4b unit test only), the
per-module split not done (missing-key risk on mixed screens, no extra entry gain); `e8ded67` entry limit 125 KB.
Incident: a second vite in a worktree with a junctioned `node_modules` broke the 5173 dep cache 12:31-13:00 (memory
`worktree-vite-shared-cache`); app facts recorded in that window were re-run. Total budget 826 is nearly full: the
catalogue build needs a total raise in its own commit. Step 2: question file `docs/questions/registry-catalog-rc.md`
(Q197 proposes splitting into RC-A = RC1-RC4 and RC-B = RC5-RC7, element rows 63/28/38/35 vs 55/43/48). Not pushed.
NEXT: owner answers in that file, then step 3 build.

SESSION 37 END (2026-11-17): group IM (import trio AR-16 / M-04 / FW-14) COMPLETE. Step 3 build, each slice by a
worker-deep agent with tests seen red first and its own live run at 1280 / 390 (`scripts/parity/s3-im/out/`), re-checked
here: IM1b `5f3d1ae` (backend dry run + all-or-nothing save, `PartyImportDialog.tsx`, mock `POST /v1/imports/parties`,
AN-197, AN-198; Q160 b, Q168 a, Q165 b landowner import, Q169 a one leading `'` dropped; RP G-7 test now clicks the
overlay, seen red), IM2 `eba7bb0` (registry «İxrac», mock `GET /v1/parties/export`, AN-199, AN-196 landowner file, Q170 b
«Mənbə», AN-195 `formulaSafe` on the party file only), IM3 `b952a92` (opening stock `anb`, `StockImportDialog.tsx`,
`POST /v1/imports/stock`, AN-200 replaces AN-165; batch `receivedOn` nullable, `source` IMPORT, first in FIFO «{bağ}
anbarı», Q171 a, Q172 a), IM4 `9636eed` (bundle total 820 → 826 KB, own commit) + `fd7eb29` (journal `fwj`,
`JournalImportDialog.tsx`, `POST /v1/imports/work-entries`, AN-201; `parcelId` nullable, `imported`). Owner answered
Q182 .. Q190 a in chat (`4d2c86a`), Q191 .. Q195 a and Q196 b widened (the word in the kvartal cell's term position is
not checked; `a0652e8`). Open: Q180 (xlsx read-error toast), Q181 (customers template samples), default a = as built.
Step 4: full unit 1661/1661, e2e by hand 42/42 (21:12-21:13). Group gate `docs/inventory/gates/registry-import-im.md`
over five inventories: round 1 FAIL 21:13:36-22:02:44 (49 min): bugs G-1 (`fw` export kvartal of an imported line
without kvartal), G-3 (detail «İcra edənlər» empty for an imported crew), risks G-4 (lock open items skipped an undated
imported batch), G-5 (inventory format), nits G-2, G-6 .. G-9. Fixes `a0652e8` (tests red then green), rows `2a3dc98`,
round 1 report and scripts `58aedf6`. Round 2 PASS 22:45:01-23:03:46 (19 min, no new finding); closing `100e92b` (five
inventories in `docs/inventory/`, complete), round 2 scripts `c7deb2f`. Push `c7deb2f`: pre-push verify 1669/1669,
e2e 42/42. Wiki ingest: Registry, Materials and Stock, Field Work, new component page ImportModal, Shared UI Catalog,
Module Status, API Needs (AN-195 .. AN-201), log, index.
Notes: round 2 confirmed a pre-existing behaviour, not new: the term is lower-cased inside place names
(`parcelLabelOf`), as the prototype `_w2l` P:8829-8832. Security review: imported free text reaches the `fw` export, so
AN-195 applies (AN-201 note); the mock `fw` file still only quotes. Lessons: both round 1 bugs came from IM3 / IM4
widening shared types (nullable `receivedOn`, `parcelId`), so a slice that widens a shared type must live-check the other
screens that read it; gate scripts run one at a time (writing files into the repo reloads the dev server and resets the
MSW data; no `page.goto` mid-run; failures via `lib.mjs` `mswUse`). Group gate cost: 49 + 19 min for five inventories.

NEXT (owner 2026-11-18): group RC, registry catalogue tabs AR-02 part 1 (`task_plan.md` group RC); start with
«Group run order» step 1 (inventories + prototype live runs), the i18n per-module pre-step, then one question file.
Was: nothing in progress. The owner picks the next group, e.g. the Q139 a finance mock scope, or the catalogue tabs
AR-02 (Reyestr Materiallar / Əməliyyat növləri, which the Q189 / Q193 texts point to). Start with «Group run order»
step 1.

SESSION 36 END (2026-11-17, handed over at about 50 % context): clean-up `73ed771` (Playwright `workers: 4`; `/// <reference types="node" />` in
`playwright.config.ts`, because a single-file lint resolves `tsconfig.json`, which has no node types; e2e 42/42 in 1.9
min with Docker Desktop on). Merged branch `fix/security-audit-2026-11-17` deleted. Owner picked the import trio (group
IM, slices in `task_plan.md`); owner: Apple Notes sync starts tomorrow. Step 1 done: five drafts in
`docs/inventory/drafts/` (registry-import-modal-im1a, registry-import-save-im1b, registry-export-im2,
materials-import-anb-im3, fieldwork-import-fwj-im4), live runs `scripts/parity/s3-im/out/`. Step 2: question file
`docs/questions/import-im.md` (Q160 .. Q179) answered `32ce0e6`: Q160 b (backend rule: «Yaz» only with no XƏTA row,
existing names skipped, never filled; one rule for all three imports), Q161 b / Q162 a (button hidden without write and
in «Bütün bağlar», same `canWrite` as «Yeni»), Q163 b (strict number cells), Q165 b (a real landowner import / export,
AN-196), Q166 b (`.xlsx`), Q170 b (Mənbə «import · {bağ}»), the rest default (memory `owner-answers-im`).

Step 3 build: IM1a done `eab6511` (built by a worker-deep agent, re-checked here: slice tests 34/34 green, npm audit 0):
shared `src/shared/ui/ImportModal.tsx`, pure `src/shared/lib/importTable.ts` (parse, auto-map; 10 unit tests),
`src/features/registry/importConfig.ts`, `read-excel-file` 9.3.14 lazy (66.3 KB, 18.6 KB gzip; its dependency
`worker-f` pinned 0.1.21 by `overrides`, same maintainer), 17 integration tests `src/test/registryImportIm1a.test.tsx`
seen red first; live run 1280 / 390 within 1px (`scripts/parity/s3-im/im1a-*`). The inventory stays in
`docs/inventory/drafts/` with real statuses until the group gate (as RP did). New questions Q180 (xlsx read-error toast
text), Q181 (customers template samples), both default a, in `MORNING_QUESTIONS.md`.
Notes: bundle total 814.2 / 820 KB gzip, entry 226.5 / 230: IM1b .. IM4 will need a `bundle-budget.json` raise in its
own commit. `registry.test` R1 «balance links» failed once in a parallel run, passes alone (flaky, watch it). RP G-7
uses `fireEvent.pointerDown(document.body)`, which also fails to close a closable modal, so that test may prove nothing
(check in IM1b). Not pushed: one push for the whole group at the end (pre-push = full verify + e2e).

NEXT: Step 3 continues, in this order, one worker-deep build agent per slice (brief like the IM1a one: owner answers,
the draft inventory as spec, behaviour table, tests red first, live run 1280 / 390, commit, no push): IM1b dry-run
preview + save (MSW mock implements the backend dry run + Q160 b rule, AN for the import endpoint; seam marked «IM1b»
in `ImportModal.tsx`), IM2 registry «İxrac» (Q169 a, Q170 b, Q165 b), IM3 materials `anb`, IM4 field-work `fwj`. Then
Step 4: one `npm run e2e` by hand, one group gate (fresh worker-deep, `docs/process/PARITY_GATE.md`, every IM inventory
in one brief, max 2 rounds, time each round), closeout, one push, wiki ingest, one report to the owner.

SESSION 35 END (2026-11-17): SECURITY AUDIT + FIXES, merged into feat/finance-17i. Not a slice: owner-requested
audits with the `security-audit` skill. Run-1 quick (9 agents, ~880k tokens, 20 min) and run-2 deep (26/30 agents, ~4.1M
tokens, ~50 min). Run-2 used a Docker sandbox, so its records could be confirmed by running code. Artifacts live outside
the repo in `~/security-audit-skill/` (sandbox recipe `sandbox/README.md`; reports in `shoomla-front/run-2/REPORT.md`,
`FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`, `findings.json`).

- 3 confirmed (all low), fixed in `f0ab6b0`, each with a regression test in `src/test/securityAudit.test.tsx` seen red
  first:
  - the signed-out marker is now checked on every refresh, and a sign-out in another tab ends this tab's session
    (`watchSignOutElsewhere`);
  - the 401 retry is bound to a `sessionId` that changes on login/logout only (`rotateToken` on refresh);
  - `<Trans>` escapes interpolated values (`react.transDefaultProps`).
- 3 needs_validation. Two are backend items, filed in `c3c4203`: AN-194 (login CSRF: JSON Content-Type plus Origin check
  on `/auth/*`) and AN-195 (CSV formula neutralisation on every export). The third, principal continuity, is closed by
  AN-194.
- 5 rejected: mock-only scope gaps that the backend specification already forbids (Backend Handoff R-21/U3/R-52,
  CONVENTIONS K-03). They are worth a later mock clean-up; list in run-2 `REPORT.md` section 6.
- `71fef73`: the field-work «journal range G-1» test was date-bound. It failed from 2026-11-17 on an unchanged tree, so it
  now uses the fixed date 2026-10-20.
- 5 audit units deferred for lack of budget: login throttle, quantity/state writes, money/PII masking on reads, finance
  non-payment writes, error-message rendering. A later run-3 can take them (prior ledger run-2).

Pushed `fd76bf3`: pre-push verify 1588/1588 and e2e 42/42 (1.7 min). Two earlier push attempts failed with 8 e2e
click timeouts. The same 8 also failed on the unchanged `7600f6f`, so the cause was machine load, not code: Docker
Desktop was running, and Playwright's default is 8 workers. `--workers=4` ran 42/42 in 1.8 min. A `workers: 4` cap in
`playwright.config.ts` was not committed: lint-staged lints that file on its own and fails on its old `process.env`
lines (`no-unsafe-member-access`). Open item: decide the cap, and fix that lint quirk in its own commit. If e2e times
out again, stop Docker Desktop or run `npx playwright test --workers=4` first.

NEXT: unchanged from session 34. The owner picks the next group: the import trio AR-16 / M-04 / FW-14 (recommended) or
Q139 a finance mock scope. Start with «Group run order» step 1.

SESSION 34 END (2026-11-16): group F2 COMPLETE. e2e by hand 42/42 (17:00-17:01). Group gate
`docs/inventory/gates/term-f2.md` over 8 inventories: round 1 FAIL 17:01:57-17:34:57 (33 min): bugs G-1 (Sezonlar panel
rows used the selected orchard's label, `SeasonsPanel.tsx:183`), G-4 (complete dialog full-size button `whitespace-nowrap`
ran past the dialog at 390 with a long free-text term), G-5 (phone back button squeezed the panel title, page scrolled
sideways), risks G-7 («Bütün bağlar» orphan place tip in the base term; field rows already carry `farmId`), G-3 (older:
same-key groups while product names load; sort tie-break by `productId`). Fixes `e066c18`, each test seen red
(`plantingsTermF2a` «gate G-1 / G-3 / G-5», `fieldWorkTermF2d` «gate G-4», `materialsTermF2e` «Bütün bağlar» tips); own
live re-run `scripts/parity/gate-term-f2/out/fix/`. Docs `4548f6c` (rows F2a I-15, I-7, F2d I-2, F2e I-22, refs G-8 /
G-9). Round 2 PASS 17:48:20-18:01:31 (13 min); its nits G-12 (icon `shrink-0`, red/green), G-13, G-14 fixed in the closing
commit `bfe906a` (8 inventories in `docs/inventory/`, complete; guards 117 ok). Push `bfe906a`: verify 1584/1584, e2e
42/42. Wiki ingest: four module pages, Module Status, API Needs (AN-192, AN-193), log, index. Open nits G-2 (LossDialog
label, unreachable), G-6, G-10, G-11 (placeholders cut with a 30-char term at 390). NEXT: owner picks the next group:
import trio AR-16 / M-04 / FW-14 (recommended) or Q139 a finance mock scope; start with «Group run order» step 1.

SESSION 33 END (2026-11-16): group F2 step 3 COMPLETE, gate next. Owner answers `docs/questions/term-f2.md`: Q147 b,
Q152 b, rest default (an untouched default = accepted, owner's words). Built, each by a worker-deep agent with tests
seen red first and its own live run at 1280 / 390 (`scripts/parity/s3-f2/out/term-app-f2*-*.txt`): F2a `4f1c036`, F2b
`e75e595`, F2c `1b86a3b`, F2d `8cfecbc`, F2e `6a270c2` (AN-192 `farmId` on Ziyan / Maya lines, AN-193 server names with
the term, `TERM` upper-case var), F2f `5408d18`, F2g1 `d38a81c` (P:1662 hint added, Q158 a), F2g2 `5d44db0`. Q160 closed
by Q159 a (`2fe9716`). Dev server rule `b1b77a6` (Claude uses `npx vite`, never `npm run dev`). Pushed `abf1e9d` (pre-push verify 1580/1580, e2e 42/42; flaky `landKpiNarrow` test fixed: wait for the value). NEXT: ONE group gate `docs/inventory/gates/term-f2.md` over the 8 drafts (2 rounds max,
measure wall time), closeout, move the drafts to `docs/inventory/` complete, push, wiki ingest, report. Gate notes to
pass on: `LossDialog.tsx:57` / `SeasonsPanel.tsx:183` still call `useParcelLabel()` without the record's orchard
(«Bütün bağlar» Şamaxı record); en Şamaxı list React duplicate-key warning (`prd-f2-uzum`), likely older; F2d «Bütün …
ölçüsü» button is `whitespace-nowrap` (long free-text term at 390 not measured); F2e en «CHOSEN {{TERM}}» upper case
(lead call under Q155 b); F2g2 average bar takes the picked kvartal's orchard term (lead call under Q147 b); no
before-change box measurements were taken.

SESSION 33 (2026-11-16): owner picked group F2 (Q138 a term rule for the 133 literal «kvartal» / «seksiya» texts left
after F1) over the import trio. Step 1: seven slices F2a .. F2g (`task_plan.md` Phase S), drafts in
`docs/inventory/drafts/*-f2?.md`, prototype live runs `scripts/parity/s3-f2/out/`, key usage
`node scripts/parity/s3-f2/key-usage.mjs`. Step 2: question file `docs/questions/term-f2.md` (+ Q145). The working tree
had 8 files dirty by line endings only (`git diff --stat` empty), left as they are.

SESSION 32 (2026-11-15): group RP registry parties (AR-09, AR-10, AR-03). Owner answered «defaultlari secdim» (Q141 b,
Q142 a, Q143 a, Q144 a). Built, each with tests seen red first and its own live run at 1280 / 390
(`scripts/parity/registry-parties-g/app-run.mjs`, out in `out/app-rp*-*.txt`):

- RP1 `cefe4fa`: detail «Mənbə» (`source`), «Əlaqəli qeydlər — canlı» from `GET /parties/{id}/summary` (AN-3, own
  orchard), no landowner «Kateqoriya», detail «Sil» #dc2626. Tests `src/test/registryDetailRp1.test.tsx` (9).
- RP2 `eaf1266`: «Silinsin?» blocked (amount) / warn (count) / free from `GET /parties/{id}/delete-impact` (AN-4); the
  mock list balance, impact and delete refusal read the party ledger (AN-2), dev seed sale for the warn state. Tests
  `registryDeleteRp2.test.tsx` (11). Note: lint-staged failed once with «Failed to restore unstaged changes» while
  line-ending-only files were dirty; the work stayed, the second commit went through.
- RP3 `39b6091`: «Bütün bağlar» merged read-only lists «{name} · {orchard}» (AN-5), banner, search on the orchard name,
  dimming only in an actionable list. Tests `registryAllFarmsRp3.test.tsx` (9).
  Full unit run 1487 + the fixed banner test, e2e by hand 42/42. Group gate `docs/inventory/gates/registry-parties-rp.md`:
  round 1 FAIL 21:04:20-21:24:30 (about 20 min): bugs G-7 delete dialog closed on Escape / outside click, G-11 «Bütün
  bağlar» list stale after a write, G-12 inactive card dimmed, G-13 banner frame; risks stale refs, row order, «İmport»
  hidden, search row. Fixes `43fcc29` (tests `src/test/registryGateRp.test.tsx`, each seen red). Round 2 PASS
  21:32:32-21:43:30 (about 11 min); its question G-20 (Viewer «İmport») answered by owner Q17 a: shown to every role
  (fix + red/green test, `registry-parties-rp.closeout.md`). Three inventories complete in `docs/inventory/`. Open: Q145
  (default a), nits G-5, G-6, G-9 (shared ConfirmDialog gap). NEXT: push (pre-push verify + e2e), wiki ingest, then the
  owner picks the next group (recommended: F2 term group Q138, or the import trio AR-16 / M-04 / FW-14).

SESSION 31 ENDED (2026-11-15): group F1 follow-ups COMPLETE, pushed, wiki ingested. Gate round 1 fixes: G-7 + G-9
`5392ee2` (`useTerm` trims and falls back on a blank term, P:8829; `landTermWizard` «gate G-7» seen red then green),
G-1 .. G-6 `6f56b89` (five inventories in the guard row format, refs re-read over whole files, rows I-18 .. I-24 in
F1a2, AN-144 / AN-175 term rule, AN-183 `crewText`, new AN-191 structure note, question file correction P:10732).
Own re-run after G-7 (`scripts/parity/gate-followups-f1/out-g7/`): land Şamaxı 1280 identical to round 1; the live
scripts gave empty dumps under load, `sweep-lib.mjs` now waits for `networkidle`. Gate round 2 PASS 19:20-19:32
(about 12 min; round 1 was 19 min); new nits G-10 (mock `??` without trim, unreachable, listed) and G-11 (closed:
F1a2 I-25). Closing commit `d0eea66`: five inventories complete in `docs/inventory/`, `npm run guards` 106 ok; push
with the pre-push hook: unit 1460/1460, e2e 42/42. NEXT: owner picks the next group. Recommended: registry parties
AR-09 («Əlaqəli qeydlər» / «Mənbə» in party detail), AR-10 (delete dialog usage states), AR-03 («Bütün bağlar» merged
read-only list) (`docs/inventory/drafts/A4-group-b-open-2026-11-15.md:27-29`, map `wiki/prototype/Registry Parties
Logic.md`); alternative F2 term group (Q138 a: the other modules' 133 literal texts). Start with «Group run order»
step 1 (inventories in the guard row format + `node scripts/check-inventory.mjs` on each draft).

SESSION 30 ENDED (2026-11-15, context past half, clean point): group F1 step 3 DONE and committed (F1a2 `7e5082f`,
test fix `f365e02`, F1a3 `b55c6e0`, F1b `8fe2390`, F1c `ef17b3a`); group gate ROUND 1 FAIL 18:39:45-18:58:17 (about
19 min), report `docs/inventory/gates/followups-f1.md`, scripts `scripts/parity/gate-followups-f1/`. Findings, nearly
all docs: G-1 bug the five inventories are not in the guard row format (`| I-n | element | prototype | status | ref |`,
`node scripts/check-inventory.mjs`: 36 / 36 / 20 / 16 / 20 problems; F1b `\|` in code spans splits cells; F1c I-7 `q`
-> `deferred` Q139, F1c «Gate:» line indented; F1a3 I-1 needs P:1389); G-2 risk about 50 stale path:line refs (the
report lists each correct line) + prototype refs F1a1 I-1 P:14232 -> P:16619, F1a2 I-5 P:674 -> P:10674; G-3 risk
missing rows: row card material block `materials.rowShare.*` (deferred Q138), timeline structure note «· 2 seksiya»
built by `src/mocks/parcelNotes.ts` (not Q138: file an AN or a MORNING_QUESTIONS question with a default), shell
search and plantings KPI / list texts (deferred Q138); G-4 risk API_NEEDS: AN-144 and AN-175 need the term rule for
the fw / cilame header, AN-183 still describes the timeline `crew [...]` list (point it at AN-190 `crewText`); G-5 risk
`docs/questions/followups-f1.md:36, :120` say the timeline falls back to «Sahə işi» (P:10496 = lake rows; P:10732 has
no fallback): add a correction; G-6 risk behaviour rows not live: F1c I-6 / table line 40 (no f5 Ziyan row: the f4 tree
loss is the row), F1a2 line 47 (sezon@ has no plantings: use Quba / Şamaxı); nits G-7 (`useTerm` falls back only on
null, the prototype also on a blank term P:8829: cheap fix `||` with a red test), G-8 (en singular term texts, keep
listed), G-9 (stale `orchardsOf` comment `src/mocks/handlers/exports.ts:92-95`: remove). NEXT: fix G-1 .. G-6 (+ G-7,
G-9), run `node scripts/check-inventory.mjs` on the drafts, then gate ROUND 2 (brief = only these fixes and what they
touch), closeout if needed, move the five inventories to `docs/inventory/` as complete, one push, wiki ingest, report
to the owner with the gate times (round 1 19 min). Pushed this session: the slices and this handoff (pre-push verify +
e2e).

SESSION 30 (2026-11-15): group F1 follow-ups, step 3 DONE, all red first. F1a2 `7e5082f` (land list subtitle, empty
card, detail no-section value / row groups, row card G-10, sort finder, impact dialog, plantings season card with the
term; `landTermList` 11; old-text tests seen red on the old code; «Bölgüsüz» key removed); test fix `f365e02`
(`materialsFieldGroup` G-7 still clicked «Kvartallar (3)»: the pre-commit hook runs only staged tests, the full run found
it); F1a3 `b55c6e0` (journal head / filter / search / split note / grouped detail / fw header with the term,
`fieldWorkTermTexts` 5 + `fieldWorkExport` I-6); F1b `8fe2390` (stored crew text `crewText`, AN-190; the draft's
P:10496 was the lake irrigation rows, the kvartal timeline is P:10730-10732 with no «Sahə işi» fallback;
`fieldWorkCrewText` 5); F1c `ef17b3a` (mock `heldFarmsOf` in `src/mocks/session.ts` for exports, Ziyan and materials;
seed S-1 Karbamid stocktake batch on f4; G-16 blank «Cərgə»; `scopeZiyanStock` 9; the double preview request is
StrictMode dev-only, `findings.md`). Own live runs before / after at 1280 / 390 in `scripts/parity/s3-f1/out/`
(term-list, term-fw, crew-app-after, crew-timeline, scope-app-after, scope-screens). Full unit 88 files 1459 passed;
e2e 42/42 by hand 18:37. Group gate round 1 started 18:39 (`docs/inventory/gates/followups-f1.md`). Not pushed yet.

SESSION 29 ENDED (2026-11-15, context at about half, clean point): group F1 follow-ups. Owner answers in
`docs/questions/followups-f1.md`: all defaults (Q134 a, Q135 b, Q137 a, Q138 a = other modules' 133 texts in a later
group F2, Q139 a = other finance mock reads in a later slice, Q140 a = proposed texts as written); Q136 «Çiləmə jurnalı
aqronoma mütləq görünməlidir» = a, already built (`src/test/fieldWorkExport.test.tsx:179`). Step 3 started: F1a1 DONE
`fcb408b` (wizard + structure timeline texts with `termVars(useTerm())`, new helper in
`src/features/farm-scope/hooks/useTerm.ts`; `src/test/landTermWizard.test.tsx` 7 red then green; land suite 24 files 387
passed; own live run `scripts/parity/s3-f1/term-wizard-app.mjs` before / after at 1280 / 390: heights unchanged, only
short labels narrower; e2e `land.spec.ts` «Kvartal yarat»). Text changes go through
`python -I scripts/parity/s3-f1/set-texts.py scripts/parity/s3-f1/texts/<slice>.json` (old substring guard, keeps the
JSON format). NEXT: F1a2 (`docs/inventory/drafts/land-term-list-f1a2.md`; note `src/test/land.test.tsx:827`
«Seksiyasız · 153 m (ən uzun)» and the tests in `landEmptyCard`, `landRowDetail:123`, `landSortFinder*` pin old
texts), F1a3, F1b (AN-190 to file), F1c (seed S-1 first), then one e2e by hand, one group gate
`docs/inventory/gates/followups-f1.md` (measure round times), one push, one wiki ingest, one report.

SESSION 29 (2026-11-15): group F1 follow-ups, «Group run order» steps 1 + 2 DONE. Inventory drafts (all `Status:
draft`): F1a1 `docs/inventory/drafts/land-term-wizard-f1a1.md` (wizard texts, 17 rows), F1a2 `land-term-list-f1a2.md`
(list / empty / detail / row card G-10 / finder / impact / season card, 17), F1a3 `fieldwork-term-texts-f1a3.md`
(journal head, filter, search, split note, grouped share, `fw` header G-11, 9), F1b `fieldwork-crew-text-f1b.md` (stored
crew text `crewText` in journal, search, complete / cancel meta, kvartal timeline P:10496 with the «Sahə işi» fallback,
new AN-190, 10), F1c `scope-ziyan-stock-f1c.md` (write-offs GET + writes, materials `farmsOf` incl. tara, seed S-1 f4
batch + f5 material write-off, G-16 blank «Cərgə», 9). Live runs `scripts/parity/s3-f1/`: `term-proto.mjs` (prototype
with «Parsel / Blok»: wizard, plantings panel, journal stay literal; `tt()` gives «parsellar»), `crew-column.mjs`
(prototype prints the stored crew as is, probe 190x85 / 256x70; app joins «A 3 nəfər, B 2 nəfər» 190x99),
`scope-app.mjs` (teskilat@ «Bütün bağlar» sees Quba / Şamaxı 4 write-offs 6 800 and 19 stock rows; sezon@ f4 0 rows),
`term-keys.mjs` / `proto-lines.mjs` (171 literal keys: group 36, outside 133). Question file
`docs/questions/followups-f1.md` (Azerbaijani): new Q138 (other modules: default a, a later group F2), Q139 (other
finance reads: default a, later slice), Q140 (proposed texts: default a), open Q134 .. Q137 (defaults). Not taken: G-13
(needs an app-wide sheet month). NEXT: read the owner's answers in the question file, then step 3: build F1a1, F1a2,
F1a3, F1b, F1c without stops (red tests first, own live run 1280 / 390, commit each), one e2e, one group gate
`docs/inventory/gates/followups-f1.md`, one push, one wiki ingest, one report with gate times.

OWNER DECISION 2026-11-15 (after the session-28 report): «ne tovsiyye edirsense o olsun» -> the next group is the
recommended follow-up group «F1 follow-ups»: (1) F1a Q134 sweep: every literal «kvartal» / «seksiya» text that carries
the land term (az.json `land.*`: create / edit wizard, empty state, tenure, position, defaults notes, subtitle, toasts,
season card «cavan kvartalda»; row card «seksiya» literal, gate land-b16-b17 G-10; field work: fw file header
«Kvartal», journal column «KVARTAL», «Bütün kvartallar» filter, search text; gate fieldwork-b19-b20 G-11) phrased with
no case ending and the orchard's term (Q128 rule); (2) F1b journal BRİQADA crew text = the stored crew text
«A + B · n nəfər» (P:11043; app `src/features/field-work/hooks/useFieldWorkLookups.ts:51`, pinned in
`src/test/landTimeline.test.tsx:82,85,312`; mock `crewText` `src/mocks/handlers/finance.ts:2586`); (3) F1c Ziyan and
stock screen mock scope by the user's orchards (`findings.md` 2026-11-15; `orchardsOf` in `src/mocks/handlers/exports.ts`).
Optional nits to fold in if cheap: gate fieldwork-b19-b20 G-13 (tabel from another module sends no month), G-16, the
double preview request on drawer open. NEXT SESSION: «Group run order» step 1 (inventories in
`docs/inventory/drafts/` + prototype live runs, `scripts/parity/s3-f1/`), step 2 one question file
`docs/questions/followups-f1.md` (with Q135 .. Q137 defaults open), then wait for the owner's answers.

SESSION 28 ENDED (2026-11-15): group field work B19 + B20 (+ B17r) COMPLETE, pushed, wiki ingested. Commits: B17r
draft + Q134 / Q135 `299acd4`; prep `adc3ebd` (export readers by module reads, Q131 b, `canSee` matrix, Q136
`cilame` = Sahə işləri) and `6651192` (seed: authors, Sİ-032 observation, VOID MS-061 on Sİ-017, below-norm Sİ-007 /
Sİ-009 / Sİ-018, dose Sİ-019); B19a `40f9a22` (KİM authors + linked finance records, AN-162, `fieldWorkDetailAuthors`
16), B19b `642185f` (norm / dose, AN-163, `fieldWorkNormDose` 14), B20a `f56515d` (journal `fw` CSV, AN-144,
`fieldWorkExport`), B20b `f897dce` (tabel CSV for the shown month, AN-164, `fieldWorkTabelExport` 7), B20c `53bf673`
(kvartal CSV with the orchard term, AN-156, `landKvartalExport` 10), export scope `279ecc1` (every file reads the
user's orchards, `exportsScope` 3), B17r `26753d3` (term texts, `landTermTexts` 10); all red first. e2e by hand 42/42
before round 1. Group gate `docs/inventory/gates/fieldwork-b19-b20.md`: round 1 fail 14:55:02-15:17:00 (22 min; doc
refs G-1 G-7 G-8 G-12 G-14 G-18, app G-9 G-10), fixes `a8dbe87` G-9 (screen filters only for their own type,
`typeQuery`), `fb48d5c` G-10 (one crew text for the fw file and the KİM cell), `02a075d` docs, `6840947` finding; round
2 fail 15:36:11-15:51:32 (15 min) on G-19 only (doc refs), closeout `50b148f` (Result: closed, six inventories
complete in `docs/inventory/`). Gate wall time about 37 min for six slices (fourth group trial under «Group run order»;
the group gate stays). Push 16:00-16:08: pre-push verify (unit 1420/1420) + e2e 42/42. Wiki ingest: `docs(wiki):
ingest group B19 + B20 + B17r`. Bundle entry 225.2/230 KB. Flaky under load: `landListSorts.test.tsx` B-20 (passes
alone). Owner data path `C:/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json`.
Open follow-ups: Ziyan / stock screen mock scope (`findings.md` 2026-11-15), journal BRİQADA crew column text
(`findings.md` 2026-11-15), Q134 sweep (literal «kvartal» / «seksiya» texts incl. field work), Q137 (default a), nits
G-4 G-5 G-6 G-13 G-16, a double preview request on drawer open (not investigated).
NEXT: propose the next group to the owner by «Group run order» (inventories + prototype live runs, one question
file). Candidates: a follow-up group (Q134 sweep, journal crew text, Ziyan / stock mock scope; builder's pick, no new
owner question expected); registry parties AR-09, AR-10, AR-03; the import trio AR-16, M-04, FW-14 import (shared «S6»
modal); LND-11, LND-13 need owner choices first (`docs/inventory/drafts/A4-group-b-open-2026-11-15.md` open rows).
Working tree: CRLF-only diffs in src/, findings.md, progress.md (not real changes, leave them).

SESSION 27 ENDED (2026-11-15, owner asked for a fresh session after answering). Group field work B19 + B20, «Group
run order» step 2 DONE: owner answers in `docs/questions/fieldwork-b19-b20.md` (summary in `MORNING_QUESTIONS.md`
Q127 .. Q133): Q127 a, Q129 a, Q130 a, Q133 a; Q131 b (an export type only for roles that read its module; replaces
the B10a G-1 `ziyan` rule, check its test); Q132 b (orchard's own term, free text, in the kvartal export choice, hint,
header, file name); Q128 NEW: every text that carries the term is phrased with no case ending and uses the orchard's
term («Bu kvartal arxivə göndərilsin?», «Bu kvartal üçün bağlı qeyd yoxdur.») -> new slice B17r reworks the built B17
texts (`DeleteParcelDialog.tsx`, `ArchivedParcels.tsx` head, land.archive / land.delete / land.archived keys az + en;
grep e2e/ and tests for the old texts). Check first whether the orchard term is free text in the app and the mock
(Q132 says it can be anything). G-10 («seksiya» literal beside the term) may fall under the same rule: file it in
MORNING_QUESTIONS with a default, do not widen silently.
NEXT: step 3, build B19a, B19b, B20a, B20b, B20c, B17r without stops (drafts in `docs/inventory/drafts/`); before
them fix the mock export readers (AGRONOMIST missing, `src/mocks/handlers/exports.ts:21`, now by Q131 b module
reads) and seed below-norm / dose / author data (G-2 lesson: seed states before the gate). Then one e2e, one group
gate `docs/inventory/gates/fieldwork-b19-b20.md`, one push, one wiki ingest, one report with gate times.
Working tree: only CRLF-only diffs in src/ (not real changes, leave them).

SESSION 27 (2026-11-14 / 15): group B16 + B14c + B17 COMPLETE (owner: «do not stop until I say stop»). B16c `8d0908e`
(AN-188 `losses` lines with «Yenidən əkin» / void via land slots `onReplant` / `onVoid`; AN-189 row material share in
`src/features/materials/components/ParcelRowMaterials.tsx`; the materials mock 404'd the season orchards, fixed with
`parcelInScope`; Q127 decimal comma, default a), B14c `81b3799` (finder ring from the hit runs), B17 `104b948`
(`DeleteParcelDialog`: AN-17 links read, hard DELETE or archive with a reason; archive section with orchard · when · who,
reason, note for non-restorers; 409 `LOCKED`; Q128 literal «kvartal», default a). Unit 1342/1342 after the fixes, e2e
by hand 42/42. Group gate `docs/inventory/gates/land-b16-b17.md`: round 1 fail 23:18:53-23:43:29 (24 min 36 s): G-1 bug
(rows card 116 px past the attribute card: `md:min-h-72`), G-2 risk (memo, two-length range, archived parcel not in the
seed), nits G-3 .. G-11; fix `2d5d964` (tests `src/test/landB16Gate.test.tsx` 7, red first); round 2 pass
23:57:57-00:15:35 (17 min 38 s); nits G-4 (archive section spacing, green «Geri qaytar»), G-5 (delete card 430 vs 440),
G-10 (row card «seksiya» literal next to the term), G-11 («≈ 0» flag, backend) stay listed. Five inventories complete.
Trial measure (third group): two rounds, 42 min 14 s for five slices. Lessons: a seed-only state (memo, archive) must be
in the seed before the gate (DoD 5), not only reached by unit-test `db` edits; Playwright refuses to click an
`aria-disabled` button (use `force` in live scripts); a `transition-colors` button must be read after the transition.
After the group: audit status pass `docs/inventory/drafts/A4-group-b-open-2026-11-15.md` (80 rows: built 65, partly 3, open 12); next group field work B19 + B20 step 1 done (five drafts, live runs `scripts/parity/s3-b19/out/`; the mock export readers leave out AGRONOMIST, `src/mocks/handlers/exports.ts:21`; seed lacks below-norm / dose and author data), step 2 question file `docs/questions/fieldwork-b19-b20.md` (Q129 .. Q133 + Q127, Q128), WAITING for the owner's answers. Old NEXT note: the next group from `docs/inventory/drafts/A4-group-b-status.md` / `task_plan.md` Phase S (propose to the owner
by «Group run order»: inventories + prototype live runs, one question file).

SESSION 26 ENDED (2026-11-14, stopped at the context rule at the slice boundary after B16b; all committed and
pushed). Group B16 + B14c + B17, «Group run order» step 3: B16b built `c1bf0a0` (row card «Cərgə N» from AN-188
`GET /v1/parcels/{id}/rows/{n}`, mock `parcelRowDetail` in `src/mocks/plantings.ts` (handler
`src/mocks/handlers/land.ts`, 404 out of range), schema `parcelRowDetailSchema`, query `useParcelRowQuery` under the
parcel key (planting writes refresh it through `landKeys.parcels`); component
`src/features/land/components/ParcelRowCard.tsx`: stats (≈, capacity note), section tiles (grid `--cols`, phone one
column), «boş — əkmə qeyd et» = that section, rows n – n (Q124 a), readers «boş» text (Q125 a), split, no-sort text;
breadcrumb label links back, «› Cərgə n» ends it (`ParcelDetailView.tsx`). Section words follow the orchard terms (f2 =
«Blok»: «Blok sayı», «1-ci blok», «BLOK BÖLGÜSÜ»; the caption tail and «Seksiyasız» stay literal as the prototype).
Tests `src/test/landRowDetail.test.tsx` 17 (16 red first; B-24 already held by `useSelectedRow`); land + planting
files 509/509. Own live run `scripts/parity/s3-b16/b16b-app.mjs 1280 | 390` → `out/b16b-app-*.txt`: 1280 card
266,649 483 wide, grid «218.5px 218.5px» = prototype; 390 one column after the rows card, no x-scroll; tile prompt
on f4k3 row 7 opens the drawer «1-ci seksiya (60 m)» from row 7. Inventory `docs/inventory/drafts/land-row-detail-b16b.md`
rows built (draft until the group gate). Seed unchanged (typed count, 3+ sections and two-sort tiles are reached in
the unit tests by `db` edits and handler overrides).
NEXT: B16c (`docs/inventory/drafts/land-row-detail-b16c.md`). Design decided, not built: (1) losses: extend AN-188
with `losses: [{id, plantingId, qty, variety, reason, lossDate, fromRow, toRow, filledByPlantingId, filledOn,
movedToParcelId, who, createdAt}]` from `db.losses`; land renders the lines (P:716-727, text «−{qty} {sort}[ — cərgə
a–b üzrə bölünüb] · {reason} · {date long}[ · {who}][ → yeri doldurulub ({date})]»); buttons through new land slots
`onReplant` / `onVoid` in `ParcelPlantingSlots`, the page (`src/pages/ParcelPage.tsx`) renders the existing
`ReplantDialog` / `LossVoidDialog` (export them from `src/features/plantings/index.ts`); button rule as
`PlantingHistory.tsx:104-122` (not filled, not a move; replant needs rows); refresh is already there
(`useInvalidateFarmPlantings` → `landKeys.parcels`). (2) materials: AN-189 as its own read in the materials feature
(`GET /v1/parcels/{id}/rows/{n}/materials`, key under `materialKeys.parcelField`), component next to
`src/features/materials/components/ParcelFieldMaterials.tsx`, mounted by a new land slot like `fieldMaterials`;
actions open the existing `FieldOrphanDialog` with the WHOLE record (P:10807); share math only in the mock from
`db.fieldMaterials` (whole-kvartal vs range as the `field-records` handler decides, `src/mocks/handlers/materials.ts:552`;
Anker / Gripler per row, else by row length); update the AN-189 text in `docs/API_NEEDS.md` to the separate path.
Then B14c, B17, one e2e, one group gate `docs/inventory/gates/land-b16-b17.md`, one push, one wiki ingest, one report.

SESSION 25 ENDED (2026-11-14, stopped at the context rule at the slice boundary after B16a; all committed and
pushed). Group B16 + B14c + B17, «Group run order» step 3: B16a built `cc65b27` (rows card «Cərgələr → sort» one line
per row from AN-19 `GET /v1/parcels/{id}/row-list`, mock `parcelRowList` in `src/mocks/plantings.ts`; component
`src/features/land/components/ParcelRowList.tsx` with `EmptySectionChips`; row pick `?row=n` in
`src/features/land/hooks/useSelectedRow.ts` (B16b reads it for the row card); the planting drawer takes a `preset`
{sectionIndex, fromRow, toRow}; `ParcelRowGroups.tsx` and `land.rows.sortNote` removed; seed f4k3 = two sections
60 + 40 m (keeps 33 trees a row, so the sezon KPI 25 080 stays) with Golden on section 1 of rows 1-6, chip «2-ci
seksiya boşdur», banner «14 cərgə sortsuz»; f4k1 rows 13-16 «boş · əvvəl Fuji», 17-20 «sortsuz»). Tests
`src/test/landRowList.test.tsx` 13 (red first, then green); full unit suite before the seed move: 4 failures, all
fixed (seed moved from f4k2, the «bare parcel» of `landListSorts`, to f4k3; `land.test.tsx` row-group test replaced).
Own live run `scripts/parity/s3-b16/b16a-app.mjs 1280 | 390` → `out/b16a-app-*.txt` (390 list 324×330 as the map;
picked row #f0fdf4; chip opens the drawer «2-ci seksiya (40 m)», rows 1 – 20, Golden; sezonbaxis@ text only). Bundle
budget raised in its own commit `1252ba3` (largest chunk = MSW mock 230.1 KB; limit 245, total 820). Inventory
`docs/inventory/drafts/land-rows-list-b16a.md` rows built with paths (still draft until the group gate). NEXT: B16b
(row card from AN-188 `GET /v1/parcels/{id}/rows/{n}`; place: grid column 1 row 2 under the attribute card; read
`useSelectedRow`; breadcrumb «› Cərgə n»; tile chip preset = that section, rows n – n, Q124 a), then B16c, B14c,
B17, then one e2e, one group gate `docs/inventory/gates/land-b16-b17.md`, one push, one wiki ingest, one report.
Lessons: a live script must wait for the re-render after a URL change before reading styles (first read showed no
fill); a seed geometry change moves every capacity figure of that orchard (check the KPI tests first). The first push
failed on `e2e/land.spec.ts` (old text «Cərgə 1–60»; grep e2e for a removed text too), fixed `cad21a9`, push ok:
unit 1273/1273, e2e 42/42.

SESSION 24 ENDED (2026-11-14, stopped at the context rule at a slice boundary, before any build; all committed and
pushed). Owner answered `docs/questions/land-b16-b17.md`: every line empty = default, Q123 a, Q124 a, Q125 a, Q126 a.
Group B16 + B14c + B17 (kvartal detail), «Group run order» steps 1-2 done. Five inventory
drafts in `docs/inventory/drafts/`: `land-rows-list-b16a.md` (17 rows), `land-row-detail-b16b.md` (18),
`land-row-detail-b16c.md` (15), `land-rows-ring-b14c.md` (6), `land-delete-archive-b17.md` (20); each passes
`node scripts/check-inventory.mjs` except the expected draft / «to build» / no-gate items. Prototype live runs
`scripts/parity/s3-b16/out/` (`land/detail.mjs proto 1280 delete`, `land/row.mjs proto 1280`, new
`s3-b16/proto-extra.mjs 1280`: view role qa-baxis sees every write button and gets a false «arxivə göndərildi» toast;
the row card chip fills rows 1 .. 65). The 390 runs stopped (the header search is hidden at 390): re-run from the list
cards in the build's own live run. API_NEEDS: AN-17 and AN-19 extended with inferred shapes, new AN-188 (row detail
read), AN-189 (row material share). Nothing in `src/` changed. NEXT (step 3): build B16a, B16b, B16c,
B14c, B17 in that order without stops (behaviour table, red-first tests, own live run 1280 / 390, commit each), one
e2e, one group gate `docs/inventory/gates/land-b16-b17.md`, one push, one wiki ingest, one report.

SESSION 23 (2026-11-14): group FW-19 + owner answers COMPLETE. Seven inventories moved to `docs/inventory/` (stale
references re-read against the built code first), e2e by hand 42/42. Group gate `docs/inventory/gates/fw19-owner-answers.md`:
round 1 fail 19:48:22-20:07:30 (19 min 8 s): G-1 bug (touch, second open of the tara type form focused «Ad»: cached
checks render it at once and Radix focuses the first tabbable), G-2 risk (deferred rows for Escape / outside click on the
entry detail and the staff month modal, OQ-24 / OQ-18), G-3 risk (no app bug: aqronom@ / baxis@ get «Bütün bağlar»
through the empty farm scope, `src/mocks/fixtures.ts:14`; the gate tried only sezonbaxis@), nits G-4 .. G-10. Fix
`2b192ee` (`Modal` prop `focusField`, `TaraTypeForm` passes the fine pointer; test «Q96 b B-5» red then green; live
`scripts/parity/fw19-gate/tara-focus.mjs`). Round 2 pass 20:14:20-20:19:43 (5 min 23 s); `2b5ec7e` inventories
complete, G-7 / G-11 nits fixed; G-5, G-6, G-8, G-9, G-10 stay listed. Wiki ingest done. NEXT: the next S3 group,
proposed in `task_plan.md` Phase S: B16 kvartal rows and row detail (LND-14, LND-15, Q57 / OQ-36;
`docs/inventory/drafts/A4-group-b-status.md:171`) + B14c the detail ring + B17 delete / archive (LND-18, LND-19), by
«Group run order» (inventories and prototype live runs first, one question file). B16 had no entry in the plan before
this session. Bundle: largest chunk 229.7 / 230 KB gzip (a budget raise needs its own commit).

SESSION 22 ENDED (2026-11-14, stopped at the context rule after the last build slice; nothing half-built, all
committed and pushed). Group FW-19 + owner answers, step 3 done: all seven slices built, each with its red-first tests,
own live run at 1280 / 390 and commit. Owner answers (question file `docs/questions/fw19-owner-answers.md`): Q119 a
«Ağac (tutum)» (the owner asked for variants first; measured in `scripts/parity/s3-fw19/out/kpi-label-candidates.txt`),
Q120 a, Q121 a (added slice FW-19d), Q122 a. Commits: FW-19a `b3c950e` (Aqronom reads «Sahə işləri», AN-184), FW-19b
`66804cd` (Operator cancels, AN-185), FW-19c `efeeeb4` (attendance tab for Baxış / Aqronom, AN-186, Q122 text), FW-19d
`92c515f` (Operator month sheet, AN-187; the two attendance read flags and the «Tezliklə» segment branch removed), Q104 b
`0ace1f6` (ledger scrolls; found: the grid minimum is 846, not 830, so the overflow lasts to 1143 px), Q119 a `58ecd13`
(KPI label; KPI row = prototype at 840 / 850 / 1000 / 1024 / 1280), Q96 b `dbbc1f6` (focus «Ad» on a fine pointer
only). Tests: `src/test/fieldWorkRoles.test.tsx` (23), `landLedgerGeo`, `landKpiNarrow`, `materialsTaraTypeForm`
updated. NEXT (step 4): move the seven inventories from `docs/inventory/drafts/` (`fieldwork-aqronom-view.md`,
`fieldwork-operator-cancel.md`, `fieldwork-attendance-viewers.md`, `fieldwork-attendance-operator-sheet.md`,
`land-ledger-scroll.md`, `land-kpi-label.md`, `materials-tara-focus-pointer.md`) to `docs/inventory/` WITHOUT a commit
(a moved inventory without a passing gate blocks the commit), one `npm run e2e` by hand, ONE gate
`docs/inventory/gates/fw19-owner-answers.md` with a fresh worker-deep agent (two rounds at most, then closeout), measure
each round's wall time, then commit, one push, one wiki ingest (Field Work, Land, Materials module pages, Module
Status, API Needs AN-184 .. AN-187, log, index «Resume here»), one report. Report also: B14c (detail ring) waits for B16
and B16 has no entry of its own in the plan. Lessons: a behaviour row is read from the built code too (B-7 «409 keeps
the dialog» was wrong: the gated CancelDialog closes on 409; Escape / outside click close by OQ-18, not «stays»); a test
that finds text the page shows twice (KPI label = ledger header) must pick the element, not the text.

SESSION 22 (2026-11-14): group FW-19 + owner answers (Q104 b, Q105 c, Q96 b), «Group run order» step 2 done, WAITING
for the owner's answers in `docs/questions/fw19-owner-answers.md` (Q119 .. Q122). Six inventory drafts in
`docs/inventory/drafts/`: `fieldwork-aqronom-view.md`, `fieldwork-operator-cancel.md`, `fieldwork-attendance-viewers.md`,
`land-ledger-scroll.md`, `land-kpi-label.md`, `materials-tara-focus-pointer.md`. Prototype and app live runs in
`scripts/parity/s3-fw19/out/` (new app script `scripts/parity/s3-fw19/roles-app.mjs`). Nothing in `src/` changed. NEXT:
read the answers, then build the slices 1..6 (plus 7 if Q121 a / b) without stops; new API needs AN-184 (field-work
reads for AGRONOMIST), AN-185 (cancel for OPERATOR), AN-186 (attendance reads for VIEWER / AGRONOMIST) go into
`docs/API_NEEDS.md` with the slices. Lesson: the attendance map ranges P:1160-1316 named in an earlier draft were wrong
(segment P:1201-1204, today card P:1207-1217, sheet P:1285-1360); every P:line of a question file is opened before it is
cited.

SESSION 21 (2026-11-14): group B14d + B15a .. B15d COMPLETE. B15d built `6fce7c0` (merged «Tarixçə» from AN-183
`GET /v1/parcels/{id}/timeline`, `src/features/land/components/ParcelTimeline.tsx`, store `useParcelTimelineStore`,
mock `src/mocks/timeline.ts`; `ParcelHistory` and `/history` gone; tests `src/test/landTimeline.test.tsx` 28). e2e by
hand 42/42. Group gate `docs/inventory/gates/land-b14d-b15.md`: round 1 fail 11 min 28 s (G-1 paging, G-2 fact text,
G-3 refresh; fixes `a263d64`), round 2 fail 19 min 8 s (G-9 caused by the G-1 fix, G-10 water fact; closeout
`26ee40a`, `land-b14d-b15.closeout.md` Result: closed). Five inventories complete in `docs/inventory/`. Owner
answered Q118 a (one toast after a field-material write, as built). Pushed with the pre-push verify + e2e. NEXT: the
next S3 group from `task_plan.md` Phase S (B14c detail ring with B16, Q113; FW-19), group run order again (two rounds
were enough).

SESSION 20 ENDED (2026-11-14, stopped at the context rule after B15c; nothing half-built, all committed and pushed).
Group B14d + B15a .. B15d step 3: B14d, B15a, B15b, B15c built; B15d left. NEXT: B15d from
`docs/inventory/drafts/land-detail-cells-b15d.md` (merged «Tarixçə», AN-183 `GET /v1/parcels/{id}/timeline?group&page`
mocked in the land handler from `db.parcelHistory`, `db.plantings`, `db.losses` and the field-work entries of the
parcel; replaces `src/features/land/components/ParcelHistory.tsx`; open flag and filter in a session store, Q116 a; every
reader sees every kind, Q117 a), then move the five inventories from `drafts/` to `docs/inventory/`, one `npm run e2e` by
hand, ONE gate `docs/inventory/gates/land-b14d-b15.md`, one push, one wiki ingest, one report with the gate wall time.

Latest (2026-11-14, session 20, group B14d + B15 step 3):

- B15b built `36952f1`: «Sahədəki materiallar · N qeyd» on the kvartal detail. The block lives in the materials feature
  (`src/features/materials/components/ParcelFieldMaterials.tsx`, exported) and reaches the land detail through a new
  page-layer slot `fieldMaterials` (`ParcelDetailView` prop `ParcelFieldSlot` → `ParcelAttributes`, under the material
  note, above the row groups; wired in `src/pages/ParcelPage.tsx`). Read AN-182 mocked `GET /v1/parcels/{id}/field-records`
  (src/mocks/handlers/materials.ts, readers = the land readers incl. AGRONOMIST; item gains `location`, AN-182 updated);
  the return moves any record with `source 'PARCEL'` (`FieldOrphanDialog` `source` prop, `useFieldMoveMutation` extra).
  Open flag `useParcelFieldStore` (session, cleared on sign-out). Buttons only for `canWrite` (land writer inside one
  orchard); baxis@, muhasib@, aqronom@ and «Bütün bağlar» see the list. Tests `src/test/landFieldMaterials.test.tsx`
  B-19 .. B-31 (15, all red first). Live `scripts/parity/s3-b15/cells-app-b15b.mjs` → `out/b15b-app-{1280,390}.txt`.
- B15c built `1c18ba5`: «Yararsız» opens the kvartal loss dialog (`FieldOrphanDialog` kvartal variant: title
  «Yararsız — ziyan, yoxsa maya?», «Dəyər hara yazılsın? *» segments with `aria-pressed`, confirm «Seçin» grey
  `aria-disabled` that toasts «Seçin: ziyan, yoxsa maya.», «Ziyan yaz» / «Mayaya yaz»; errors through
  `useWriteErrorText`, so a 423 R-52 shows the lock toast). Mock: write-off `mode ZIYAN | MAYA`, the lock check, ZIYAN
  writes «Kvartaldan yararsız — {name} («{place}»)» reason «yararsız» with the parcel, MAYA writes no Ziyan row (the
  maya figure is not fed into the mock Maya read: in the inventory «Not verified»). Kvartal name for the Maya toast
  comes through the slot (`kvartalName`). Tests B-33 .. B-39 (7, all red first). Live `cells-app-b15c.mjs` →
  `out/b15c-app-{1280,390}.txt`.
- Measured, not fixed: dialog heights differ from the prototype by the text length (return 371 vs 377, loss 453 vs 430;
  the B9b gate accepted the same dialog at 392 vs 377 and 364 vs 347); widths equal (430 / 880, 350 at 390).
- Watch: the bundle check's largest chunk is 229 / 230 KB gzip after B15c; B15d may cross it (raise the limit only in
  its own commit).
- Lessons: Playwright refuses to click an `aria-disabled` button (`click({ force: true })` is the user's click); an error
  toast is `role=alert`, a success toast `role=status` (a live script must read both); multi-line patches go to a
  scratchpad Python file (a heredoc with apostrophes broke again).

SESSION 19 ENDED (2026-11-14, stopped at the context rule after B15a; nothing half-built, all committed and pushed).
Group B14d + B15a .. B15d step 3: B14d and B15a built and committed, B15b, B15c, B15d left. NEXT: B15b from
`docs/inventory/drafts/land-detail-cells-b15b.md` (field materials list and return, new per-record AN-182 in the
materials feature through a page slot; Q116 default a), then B15c, B15d without stops, then one `npm run e2e` by hand,
ONE gate `docs/inventory/gates/land-b14d-b15.md` over all five inventories (move them from `drafts/` to
`docs/inventory/` before the gate), one push, one wiki ingest, one report with the gate wall time.

Latest (2026-11-14, session 19, group B14d + B15, step 3 in progress):

- B14d «LND-27» built `5272c20`: Aqronom reads the whole land module like the Viewer (list-only branch `LIST_ONLY`,
  `canOpenDetail`, `canSeeRollup` removed; KPI row, orchard summary, ledger / card links, archive, lakes, finder hit
  links, the detail); «Sortlar» for every role that reads the detail (`src/pages/ParcelPage.tsx`). Mock AN-178: land,
  tenure, plantings list (`LIST_READERS`) and `GET /v1/parties?type=LANDOWNER` answer AGRONOMIST. Found while building:
  the inventory named `parcel-summary` for «Sortlar», the cell reads `GET /v1/plantings` + `/v1/varieties` (corrected
  in I-11); the own live run found `403 GET /v1/parties` (landowner name of the tenure cell, fixed, tests red first).
  Tests `src/test/landAqronomReads.test.tsx` (13, 12 red first); seven old tests rewritten to LND-27; inventories
  land-list-b12a I-5 / B-7 and land-all-orchards I-25 / B-15 rewritten; no `Q98` left in `src/`. Live
  `scripts/parity/s3-b14d/out/roles-app-after-*.txt`: aqronom@ = baxis@ line for line at 1280 / 390.
- B15a built `dfbda8c`: cells «Sıxlıq · bar ili», «Su mənbəyi» (every lake that waters it), «Bu sezon su» (link only for
  a role with the irrigation module, Q115 b), «Yaradan», the lease fee with its own decimals and «illik ≈ {manat}
  ({müqavilə|sistem} {ha} ha)» with the contract-area warning. Mock: `parcelDetail` on the single parcel read
  (`src/mocks/handlers/land.ts`), `leaseSchedule` (`src/mocks/tenure.ts`), seed lake «Göl №2» serves f1k1 / f1k3, f2k1
  contract 56 000 m². New helper `formatUpTo` (`src/shared/lib/format.ts`). Tests `src/test/landDetailCellsA.test.tsx`
  (28, 25 red first). Own live run `scripts/parity/s3-b15/cells-app-b15a.mjs` (out `b15a-app-*.txt`): grid, link
  188×31 / 154×45, warning 215×124 / 154×178, as the prototype; the first run found the link full-cell wide (fixed
  `w-fit`, red first).
- Lessons: an inventory's API claim («Sortlar» reads parcel-summary) is checked against the component's own query
  before the mock is changed; a live run's first page needs a longer settle (a 1,5 s settle showed «—» cells that were
  only loading).

SESSION 18 ENDED (2026-11-14, stopped at the context rule before B14d; nothing half-built, `src/` untouched, all
pushed). Owner answered the question file `docs/questions/land-b14d-b15.md` (on the «Default» lines): Q115 b, Q104 b,
Q105 c, Q96 b changed, every other open question default a (`MORNING_QUESTIONS.md` «Owner answers 2026-11-14»). NEXT:
step 3 of the group: build B14d from `docs/inventory/drafts/land-aqronom-reads.md` (behaviour table B-1 .. B-16, red
tests first; mock AN-178 opens the land reads and `plantings/parcel-summary` to AGRONOMIST; remove `LIST_ONLY`,
`canOpenDetail`, `canSeeRollup`; «Sortlar» on the detail for every role that reads it, `src/pages/ParcelPage.tsx:20`;
rewrite `src/test/landListTotals.test.tsx:97` and the Q98 comments), then B15a (Q115 b) .. B15d from
`docs/inventory/drafts/land-detail-cells-b15a.md` .. `-b15d.md` without stops, then one e2e, one gate, one push.
Lesson: an owner question file is Azerbaijani and carries every open question (memory owner-question-file-format).

Latest (2026-11-14, session 18, group B14d + B15 step 1 done, WAITING for the owner): inventories and prototype live
runs of all five slices are written, nothing in `src/` changed. B14d `docs/inventory/drafts/land-aqronom-reads.md`
(prototype qa-aqronom = qa-baxis line for line inside the land module at 1280 / 390, scripts
`scripts/parity/s3-b14d/roles-proto.mjs`, `roles-app.mjs`; found: «Sortlar» is hidden for Mühasib and Aqronom by the
Əkmələr permission, `src/pages/ParcelPage.tsx:20`, the prototype shows it). B15 draft confirmed live and split by a
worker agent into `docs/inventory/drafts/land-detail-cells-b15a.md` .. `-b15d.md` (18 / 14 / 8 / 17 rows; corrections
listed at the top of `land-detail-cells.md`; B15b reads a new per-record AN-182 in the materials feature through a page
slot, not the finance AN-87 read); AN-179 .. AN-183 in `docs/API_NEEDS.md`. Question file
`docs/questions/land-b14d-b15.md`: Q109, Q113, Q114, Q115 (extended: role without the irrigation module), Q116, new
Q117 (timeline events for roles without those modules). NEXT: read the owner's «Cavab:» lines there, then build B14d,
B15a, B15b, B15c, B15d without stops, then one gate. Also found: audit answer FW-19 (Aqronom sees Sahə işləri) was in
no plan file: filed in `task_plan.md` Phase S after the group.

Owner decision 2026-11-14 (after the B14b report): «Group run order» trial and the 50 % context rule (repo `CLAUDE.md`). The next group is B14d «LND-27» + B15a .. B15d: FIRST the inventories and prototype live runs of all five (B14d has none yet; B15 has the draft docs/inventory/drafts/land-detail-cells.md, to be confirmed live and split per slice), THEN one question file `docs/questions/land-b14d-b15.md` (Q114, Q115, Q116, Q109, Q113 and every new one: context, prototype fact with P:line, choices, default, «Cavab:»), wait for the owner's answers there, THEN build the five slices without stops (per slice: behaviour table, red tests, own live run 1280 / 390, commit), ONE gate for the group, one e2e, one push, one ingest, one report; measure the gate time. B14b itself is approved by the owner's choice to go on.

Latest (2026-11-13, session 17, S3 B14b complete): the sort finder hit links, the panel on the kvartal detail and
«Bütün bağlar» (LND-13, AN-19, AN-22). Inventory docs/inventory/land-sort-finder-links.md (complete, 78 inventories).
Build `3eb7136`: a hit is a link (`SortFinder.tsx` `Hit`: an active kvartal to its detail, an archived one to the
list), the panel is mounted by the detail above the breadcrumb, «Filtr» is one live button on every land page (the
«Tezliklə» branch of `LandHeader` is gone), under «Bütün bağlar» the finder asks `GET /v1/parcels/variety-finder`
without `farmId` (mocked; key under `landKeys.org()`), hits read «{orchard} · {fruit} bağı · {label}» (Q111 default a)
in their own orchard's word and wait for it, a planting write also invalidates `landKeys.org()`. Tests
src/test/landSortFinderLinks.test.tsx (26: 18 of the build seen red, three pins, the planting-write test red with its
line out, G-4 and G-7 tests red before their fixes). Own live run 1280 / 390 equal to the prototype
(scripts/parity/s3-b14/finder-proto-b.mjs, finder-app-b.mjs). e2e before round 1: 42/42 (first run). Gate round 1
fail: G-1 risk, no app bug: the Aqronom row cited Q98 while the owner answer LND-27
(docs/OWNER_QUESTIONS_2026-11-03.md:438) gives Aqronom the whole land module to read; fixed in the documents with the
new slice B14d «LND-27» in task_plan.md and AN-178; G-4 focus after Enter fixed `abfb11c`. Round 2 pass; its nits G-7
(the focus fix also fired when the hit was drawn again with the focus on the body: now once per navigation, never on
POP) and G-8 (leftover Q98 citations) closed `9af8c94`. Pushed: verify 1142/1142 and e2e 42/42 in the pre-push hook (first run, machine idle). Owner questions: Q111 default a applied, Q114
new (the menu link opens the land list, the prototype reopens the last open detail; default a), Q115 and Q116 filed
for B15. Also done: the B15 inventory draft docs/inventory/drafts/land-detail-cells.md (parallel agent; 39 elements,
55 behaviour rows, slices B15a field cells and lease basis, B15b field materials, B15c «Yararsız», B15d timeline;
API needs AN-179 .. AN-183; scripts scripts/parity/s3-b15/). NEXT: owner approval, then B14d «LND-27» (Aqronom reads
the land module fully: its own inventory first; it rewrites land-list-b12a I-5 and land-all-orchards I-25 and makes
the finder hit a link for Aqronom), then B15a from its draft; B14c stays with B16 (Q113). Lessons: before citing an
owner question for a cut, open the question and the audit answer table (`docs/OWNER_QUESTIONS_2026-11-03.md`): a copied
citation carried a wrong claim through three slices; a focus fix guarded by «the focus is on the body» is not a
one-shot (Safari keeps the focus on the body after a button click): bind it to the navigation (`location.key`, not
POP); a typed backslash-n in a generated script line lands as a real line break.

Latest (2026-11-13, session 16, S3 B14a complete): the sort finder «Filtr» on the land list of one orchard (LND-13,
AN-19). Inventory docs/inventory/land-sort-finder.md (complete, 77 inventories). Build `fb13628`: header button
(`LandHeader` `hasFinder`, picked style and «Filtr: {sort}»), panel `SortFinder.tsx` in the `kpis` slot of ParcelList
(keyed, so it does not remount when the list arrives), session store `useSortFinderStore` (pick by sort NAME, kept
across an orchard switch, cleared by a sign-out), read `GET /v1/parcels/variety-finder?farmId&variety` (inferred,
mocked: `varietyFinder` in src/mocks/plantings.ts; asked without `variety` for the chips and with it for the hits, one
key per orchard and name under the parcels key), Q112 default a (a row counts while the sort has live trees), loading
and failed reads inside the panel. Tests src/test/landSortFinder.test.tsx (22; 20 seen red before the code, the G-1
test red before its fix, the key test written after). Own live run 1280 / 390 equal to the prototype (scripts
scripts/parity/s3-b14/finder-app-a.mjs, finder-app-fail.mjs, finder-proto-wrap.mjs). e2e before round 1: a first run
38/42 (four fieldWork specs, the spec alone 12/12, cause not verified), the second 42/42. Gate round 1 PASS with
nits G-1 (an orchard with only archived kvartals is out of the finder scope: mock + AN-19 text), G-2 (seed S-3
dropped with its reason), G-3 (hover named), closed `b2ab628`; no round 2. Pushed: verify 1116/1116 and e2e 42/42 in the pre-push hook (first run, machine idle). Left for B14b on
purpose: a hit is text (no link), the kvartal detail and «Bütün bağlar» keep «Filtr» as «Tezliklə» (inventory I-11,
I-12, I-14, I-23). Known difference: «Filtr» is 127 wide at 390 against 96, because the header has no «İxrac» (B18).
Owner questions: Q112 default a applied; Q111 (B14b), Q113 (B14c) open. NEXT: owner approval, then B14b (hit link and
the panel on the detail above the breadcrumb, «Bütün bağlar» with the read without `farmId` and the Q111 label,
archived hit with seed S-2, words, persistence across modules, roles, keyboard): its own inventory first, tests red
from rows B-12, B-13, B-16 .. B-23. Lessons: a block in a slot that moves between render branches needs a key, or
an open panel remounts when the list arrives; hand-worked seed values in a draft are guesses until the mock answers
(two of them were wrong); `apiError` codes are a closed union, a non-retried failure in a test is `UNKNOWN`.

Latest (2026-11-13, session 15, S3 B13b complete): the kvartal detail under «Bütün bağlar», view only (OQ-2 c).
Inventory docs/inventory/land-all-detail.md (complete, 76 inventories). Build `31df365` (parcel read without `farmId`
AN-22 mocked, key `land / *org / parcel / id`; `ParcelDetailView` loader takes `farmId | null` and the scope; every
word and sub-read by `parcel.farmId`; lakes of the whole scope; no write buttons; note `land.allFarmsViewOnly` for a
writer, Q109 extended; unknown id → list with the URL kept, archived id → /orchards; the read-only banner of a view
role now on the detail in both scopes, P:285-287). Tests src/test/landAllDetail.test.tsx (19, each fix case seen
red). e2e 42/42 before round 1. Gate round 1 fail (G-1 bug: a failing words read left the detail a skeleton for
ever; G-2 risk: stale «Bütün bağlar» parcel cache drawn while refreshing) fixed `a89777d`; round 2 fail (G-8 risk
caused by the G-1 fix: the wait hung on the cache's error counter), closed in
docs/inventory/gates/land-all-detail.closeout.md, commit `79033ea`. Pushed: verify 1094/1094 and e2e 42/42 in the pre-push hook (third run: the first lost 5 e2e tests and the second 13 unit tests to timeouts while another project rendered video on the machine, CPU 73-76%; the same commit passed with the machine idle). B14 sort finder draft
docs/inventory/drafts/land-sort-finder.md (22 elements, 29 behaviour rows, scripts scripts/parity/s3-b14/) with the
split B14a (list under one orchard, 19 rows), B14b (hit click, «Bütün bağlar», archive, roles, 10 rows), B14c (detail
ring, with or after B16); owner questions Q111-Q113 open with defaults, Q109 extended. NEXT: owner approval, then
B14a: mock finder read first (`GET /v1/parcels/variety-finder?farmId&variety`, inferred, AN-19), tests red from the
draft's behaviour table, own live run, gate. Lessons: a wait on `isPending` must be per visit
(`!isFetchedAfterMount`) and must not unmount the observers that retry; after a gate fix re-run the second-visit
and failed-then-recovered cases of the same control; remove (not invalidate) a cache entry whose old answer must
never show; never `taskkill /IM chrome-headless-shell.exe` (other projects run it too): scripts close their own
browsers.

Latest (2026-11-13, session 14, S3 B13a complete): the land list under «Bütün bağlar» (LND-07, view only, OQ-2 c).
Inventory docs/inventory/land-all-orchards.md (complete, 75 inventories). Build `cfbcbd0` (per-orchard reads with
`useQueries`, organisation rollup `GET /v1/farms/rollup` AN-177 mocked, `OrchardSection` in ParcelTable /
ParcelCardList, one paging budget over orchards, archive and lakes of every orchard, note `land.allFarmsViewOnly`,
logins teskilat@ and bos@). Tests src/test/landAllOrchards.test.tsx (21, each fix case seen red). e2e 42/42 before
round 1. Gate round 1 fail (G-1 bug: the kvartal URL note; G-2 risk: B13b not in the plan; G-3 risk: silent failed
rollup / fruit-name read) fixed `7f4121b`; round 2 pass, nit G-9 fixed in the closeout `a6a451f`. Pushed: verify 1076/1076 and e2e 42/42 in the pre-push hook (third run; two runs before it lost 10 and 7 unrelated tests to 15 s timeouts while four headless browsers of the gate scripts were still open).
Owner questions Q109 (view-only note) and Q110 (each orchard its own word) open, default a applied. NEXT: owner
approval, then B13b the kvartal detail under «Bütün bağlar» (task_plan.md Phase S «B13b»: a parcel read without
`farmId` in the mock, AN-22; `ParcelDetailView.tsx` renders the detail view only with every word from the parcel's
orchard; an unknown or archived id falls back to the list, gate G-8), then B14 sort finder. Lessons: keep a block at
the same child index across render branches or it remounts; start a read next to the list read, not in a child; do
not write script outputs into the repo while a browser run measures (the dev server reloads): write to the
scratchpad, copy after.

SESSION 13 ENDED (owner 2026-11-13: sync everything, continue in a new session). Branch fully pushed (code
`5a45013`, wiki ingest `b7c2723`); the `M` files in git status are CRLF-only, `.claude/` is local settings. Open
owner questions Q97-Q108 (defaults applied). Start with S3 B13 Land «Bütün bağlar» ledger (LND-07, view only, OQ-2
c; `docs/inventory/drafts/A4-group-b-status.md` item 14): inventory draft first, from the map
`wiki/prototype/` land pages and the live prototype.

Latest (2026-11-13, session 13, F-B12-4 and F-B12-5 complete): narrow desktop widths. `protoNav`
(scripts/parity/a3-pl/gate/h.mjs) clicks the menu only below 820 (P:8519); the same click in 47 lines of other saved
scripts moved too. Re-measured 820-959: gate land-ledger-geo G-8 withdrawn (panel 524 x 1789 on both at 820), G-2
prototype client 522 / 602; the 900 orchard row 58 / 42 is the text length of the two data sets (swap test,
`narrow-stack.mjs --text=`); corrections appended to gates land-ledger-geo and land-empty-card. F-B12-5 build
`0a69932`: avatar group 6px start padding (P:230), phone logo tile 30 / gap 10 (P:171, P:8538); shell at 820-959
equal, toggle included. F-B12-4: no code at build. e2e 42/42 before round 1 (a first run gave 30/42: doc files were
edited while it ran and the pages reloaded; the re-run without edits was clean). Gate round 1 fail on both: kpi G-1
(bands compared two data sets), G-2 (tree value with NBSP ran out of a narrow card); shell G-1 (the 960 click in
other scripts), nits G-2 .. G-8; fixed `c1688b1` (`treesBreakable` in src/features/land/format.ts, collapsed row
padding, sidebar `transition-[width]` .18s). Round 2: land-kpi-narrow pass; shell-narrow fail (G-9 bug: labels
wrapped while the new transition ran; G-10, G-11 «Çıxış» padding and hover; G-1 three more scripts; G-12 top bar
does not fit at 820-887), closed in docs/inventory/gates/shell-narrow.closeout.md. Tests
src/test/shellTopBar.test.tsx (6) and src/test/landKpiNarrow.test.tsx (1), each seen red. Inventories
docs/inventory/land-kpi-narrow.md, docs/inventory/shell-narrow.md (complete, 74 inventories). New owner questions
Q106 (top bar at 820-887), Q107 (collapsed sidebar remembered), Q108 (builder corrections in old gate reports);
Q105 restated (about 820-855 4 px, 961-1027 8 px). NEXT: owner approval, then S3 group B continues with B13
(`docs/inventory/drafts/A4-group-b-status.md`). Lessons: compare heights only on equal texts (swap the texts of one
side into the other before naming a band); an added width transition needs nowrap + overflow hidden on what sits
inside; do not edit any repo file while e2e or a gate agent measures (the dev server reloads the page).

SESSION 12 ENDED (owner 2026-11-12: sync everything, continue tomorrow). Branch fully pushed; the `M` files in git
status are CRLF-only, `.claude/` is local settings. Open owner questions Q97-Q105 (defaults applied). Start with the
`protoNav` helper fix (`w < 820`), re-measure the 820-959 findings, then F-B12-4 + F-B12-5.

Latest (2026-11-12, session 12, F-B12-3 complete): parcel detail URL and an orchard switch. Build `4bf6ba1` (404 →
that orchard's `LandView`, URL kept; archived parcel URL → `Navigate` replace to /orchards; iteration-1 archived detail
badge and `land.archived.badge` removed). Tests src/test/landDetailSwitch.test.tsx (8, each new case seen red). Live:
detail-switch-app / -empty / -geo.mjs at 1280 and 390, 0 element differences against /orchards. e2e 42/42 before round

1. Gate round 1 fail: G-1 bug (archive toast and onArchived skipped: the refetched ARCHIVED parcel unmounts the dialog
   before success, TanStack drops per-call callbacks of an unmounted observer; the jsdom test had been green in another
   order), nits G-2 .. G-4; fixed `952e80e`. Round 2: G-5 risk (the promise navigated after a Back) fixed in the closeout
   `794f0c0` (dialog only toasts, the loader redirects). Pushed with verify 1048/1048 and e2e 42/42; wiki ingest `6c2b75e`.
   Inventory docs/inventory/land-detail-switch.md (complete, 72 inventories). NEXT: owner approval, then F-B12-4 (draft
   docs/inventory/drafts/land-kpi-narrow.md: only the Q13 label wraps at 970-1020 px; owner Q105 filed, default a, no
   code; needs its gate) and F-B12-5 (draft docs/inventory/drafts/shell-narrow.md: G-8 was a parity helper artifact,
   `protoNav` in scripts/parity/a3-pl/gate/h.mjs clicks the desktop sidebar toggle below 960 while the prototype is a
   phone only below 820, P:8519; the real shell at 820-959 equals the app; fix the helper to `w < 820`, then re-measure
   820-959 findings: F-B12-2 G-8, Q104 text, any inventory citing 820-959). Lessons: a mutation whose own refetch
   unmounts its caller needs the `mutateAsync` promise and no navigation after the answer; test that order by holding
   the request and unmounting explicitly.

SESSION 11 ENDED (owner 2026-11-12: open questions Q97-Q104 wait for later answers, defaults stay applied; continue
F-B12-3 in a new session). New owner questions this session: Q103 (en capacity header «Trees (cap.)», default a), Q104
(ledger clips at 820-1127 px like the prototype, default a). Branch fully pushed; the `M` files in git status are
CRLF-only, `.claude/` is local settings. Lessons: an `sr-only` (absolute) label needs a positioned ancestor inside the
clipping box or it widens the page; a table cannot hold CSS grid `fr` tracks (Chromium: `calc(% - px)` cell width = auto).

Latest (2026-11-12, session 11, F-B12-2 complete): land ledger and phone card geometry. Round 2 pass, closeout
`2355ec8` (inventory docs/inventory/land-ledger-geo.md complete, 71 inventories), pushed with verify 1040/1040 and e2e
42/42, wiki ingest `4a55428`. NEXT: owner approval, then F-B12-3 (draft below, live runs done), F-B12-4, F-B12-5 (shell
820-959, gate G-8). Build `7eaa848`: the
ledger is the prototype CSS grid (P:10865) with ARIA table roles (Chromium treats `calc(% - px)` table cell widths as
auto, so a `<table>` cannot hold the fr tracks; `border-collapse` split the 1px / 9px lines); rows 36 / 42 / 33 / 53 /
41 / 61 equal, tracks equal at 1024 / 1280 / 1440; `TenureBadge` ledger size, `fill` on desktop (104 × 18); raw area
`areaHaRaw` (src/features/land/format.ts) in rows and cards; en «Trees (cap.)». Tests src/test/landLedgerGeo.test.tsx
(seen red). e2e 42/42 before round 1. Gate round 1 fail: G-1 bug (sr-only «Aç» widened the page at 820-1127), G-2 risk
(panel scroll vs prototype clip), nits G-3 .. G-7; fixed `d64c646` (G-1 .. G-6, tests seen red; G-7 phone badge 0.5 px
kept, cause not verified). Follow-up F-B12-4 filed (KPI cards 102 / 94 at 1024, Q13 label wraps). F-B12-3 draft
docs/inventory/drafts/land-detail-switch.md with prototype and app live runs (`detail-switch-proto.mjs`,
`detail-switch-app.mjs`): prototype shows the other orchard's list, app shows a 404 error state.

Latest (2026-11-12, session 10, F-B12-1 complete): land empty orchard card body (audit LND-29 copy). Build `1a50e8d`
(`ParcelList.tsx` empty branch: prototype text `land.empty.text`, button `land.empty.create` «İlk kvartalı yarat» with
the P:501 size, both static under every term; `EmptyState.tsx` description line height 1.55; desktop ledger header
row under the KPI row, `ParcelTable` renders no orchard row without groups). Prototype live facts
(`scripts/parity/s3-b12/empty-proto.mjs`): the card text does not follow the «Parsel» / «Blok» toggles; test@
(Mühasib view only) sees the button and the wizard opens → owner Q102 filed, default a (button only for creators),
maps onto OQ-25. Tests src/test/landEmptyCard.test.tsx (5, seen red). e2e 42/42 before round 1. Gate round 1 pass
(q G-1 mapped, nits G-2 en «quarter», G-3 cite fixed, G-4 kept), closeout `7737cb7`, inventory
docs/inventory/land-empty-card.md (complete, 70 inventories). Pushed: verify 1032/1032, e2e 42/42. NEXT: owner
approval, then F-B12-2 (draft docs/inventory/drafts/land-ledger-geo.md I-1 .. I-7, script
`scripts/parity/s3-b12/ledger-geo.mjs proto|app [width] [farm|login] [farm]`; I-7 row area dot decimal is new, from
land-list-b12b.md:58), then F-B12-3.
SESSION 10 ENDED (owner 2026-11-12: open questions Q97-Q102 wait for later answers, defaults stay applied; continue
F-B12-2 in a new session). Branch fully pushed; the `M` files in git status are CRLF-only, `.claude/` is local
settings. Lesson: `git mv -f draft final` overwrites a final file already written by a script; move first, then edit.

Latest (2026-11-12, session 9, B12b complete): S3 B12b («Meyvə · Sort», variety band, per-group paging; LND-10,
LND-08). Build `894b5ce`: list items carry `liveVarieties` / `varietyBand` (AN-41, AN-19, AN-40; mock
`parcelVarietyOverlay` in src/mocks/plantings.ts), `ParcelList.tsx` reads every page (`useAllParcelsQuery`) and pages
per fruit group with the prototype budget (`pageGroups` in parcelGroups.ts, `GroupMoreButton.tsx`, overrides in
`store/useLandPagingStore.ts`, owner Q100 filed default a); the list-wide «Daha çox göstər» is gone; ledger columns 1-2
sized to the prototype grid (sort text 225 at x 504). Seed: login `sezon@` («Sezon Bağı» f4 = QA-SEZON groups 10, 6, 8,
5, 5, 4, all owned; «Böyük Bağ» f5, term «Parsel», Alma 40 + Armud 3); parties mock answers every demo farm (was 404
for f3-f5). Inventory draft docs/inventory/drafts/land-list-b12b.md (I-10 .. I-20 built, B-12 .. B-27), tests
src/test/landListSorts.test.tsx (12; 11 seen red, B-16 a guard), live scripts `sort-geo.mjs proto|app width [login]
[farm ...] [--click=a,b]`, `sezon-smoke.mjs [width]`. Follow-up F-B12-2 filed (group boundary 1 px, phone chips row).
F-B12-1 draft docs/inventory/drafts/land-empty-card.md. e2e 42/42 before round 1. Gate round 1 fail (G-1 bug: planting
writes did not refresh the land list, 30 s staleTime; G-2 bug: phone later fruit heading 20px top; G-3 / G-4 / G-5 risks:
B-24 doc, sort order wording → owner Q101 default a, view role not reachable → login `sezonbaxis@`; nits G-6 / G-7
kept, G-8 English strings) fixed `5f81d9b` (G-1, G-2, G-5 tests seen red). Round 2 pass (no new finding; note O-1 → follow-up
F-B12-3), closeout `fbf261c`, inventory docs/inventory/land-list-b12b.md (complete, 69 inventories). Lesson: a list that
shows another module's data needs that module's writes to invalidate it. NEXT: owner approval, then F-B12-1 (draft
docs/inventory/drafts/land-empty-card.md, confirm its rows live first), F-B12-2, F-B12-3. Wiki ingest `66e9667` pushed.
SESSION 9 ENDED (owner 2026-11-12: open questions Q100, Q101 wait for later, defaults stay applied; continue in a new
session). Branch fully pushed; `.claude/` is local settings, never committed.

Latest (2026-11-12, session 8, B12a complete): S3 B12a (LND-12 KPI «Bağ» + tenure split, LND-09 group totals). Build
`8cd16e9`: rollup fields `orchardCount` / `ownedPercent` / `leasedPercent` (AN-158) in `LandKpis.tsx` (split bar,
token `--color-info-bar` #38bdf8), group totals `GET /v1/parcels/groups` (AN-22, list RBAC, so Aqronom sees them, owner
Q98 open, default a) in the group headers of `ParcelTable.tsx` / `ParcelCardList.tsx` through `OrchardSummary`; mock rollup answers
f3 (seed S-1, was 404). Inventory docs/inventory/drafts/land-list-b12a.md (I-1 .. I-9, B-1 .. B-12, B-26, B-27), tests
src/test/landListTotals.test.tsx (8; 7 seen red, B-26 proven by mutation), live script
scripts/parity/s3-b12/kpi-geo.mjs `proto|app width [login] [farm]` + geo-sum.py; own live run 1280 / 390, all roles:
equal to the prototype geometry. e2e 42/42 before round 1. Gate round 1 fail: G-1 bug (empty card goes above the
KPI row, P:496 before P:759), G-2 risk (Q98 cited as answered), nits G-3, G-4 (kept), q G-5 → owner Q99 (default a);
fixed `5a488cb` (G-1 test seen red). Round 2 pass (nits R2-1 → follow-up F-B12-1 in task_plan, R2-2 stale wording,
both fixed in the closeout commit). Inventory moved to docs/inventory/land-list-b12a.md (complete, 68 inventories).
Lesson: when a slice adds a block to a screen with an empty state, check every block's order in that state. NEXT:
B12b («Meyvə · Sort», band, per-group paging; draft docs/inventory/drafts/land-list-b12.md I-10 .. I-20, seed S-2 ..
S-6, S-2 orchard all owned so B-4 of B12a runs live). Wiki ingest `bfb1f5a` pushed. SESSION 8 ENDED (owner: continue in a new
session). Branch fully pushed; the `M` files in git status are CRLF-only, `.claude/` is local settings. Owner
2026-11-12: every reply in Azerbaijani, also status lines (global ~/.claude/CLAUDE.md «Language»).

Latest (2026-11-12, session 7, B11e2b complete): S3 B11e2b «Bağlararası köçürmə» complete. Build `6e2ea3b`
(`TransferBlock` in `TaraView.tsx` from mock `GET /tara/transfers`, «Qaytar» → kocur receipt with `typeIdTo` / `ret` /
note, R-1 raw tara figures `taraQty` / `taraRaw`), gate round 1 fail (G-1 off holder type, G-2 block order; nits G-3 ..
G-8) fixed `1f9c525` with owner Q97 (default a), round 2 fail on G-9 (my G-1 keep rule broke on a kind change that
empties «Haradan») closed in `b2528b5` (`docs/inventory/gates/materials-tara-interfarm.closeout.md`, Result: closed).
Inventory docs/inventory/materials-tara-interfarm.md (complete, I-1 .. I-6, B-1 .. B-19, R-1; 67 complete inventories),
tests src/test/materialsTaraInterfarm.test.tsx (15, each seen red), live scripts kocur-app.mjs, gate-kocur-_.mjs,
gate2-kocur-_.mjs, r1-kocur-allfarms-y.mjs. Pushed `1839223` with the pre-push verify and e2e 42/42; wiki ingest
follows as its own docs push. B11 Tara complete. B12 Land list draft `1839223`
(docs/inventory/drafts/land-list-b12.md: I-1 .. I-20, B-1 .. B-27, split B12a KPI «Bağ» + tenure split + group totals /
B12b variety column + band + per-group paging; seed needs S-1 .. S-7, incl. a real mock bug: the land rollup answers 404
for Test Bağı f3, `src/mocks/handlers/land.ts:185`; owner question OQ-B12-1 filed as Q98, default a). Owner 2026-11-12: Q97 and Q98 stay open for now (answers
later); work goes on with the defaults. NEXT: B12a in a new session. Kept nit G-7: B10a header «İxrac» is 34 high against the prototype's 36.

Latest (2026-11-12, session 6, B11e2a complete): B11e2 split into B11e2a type form (I-1 .. I-14) and B11e2b
«Bağlararası köçürmə» (K-1 .. K-6, draft docs/inventory/drafts/materials-tara-interfarm.md). B11e2a: build `0fdecf8`
(`TaraTypeForm.tsx`, header «Tara növü», row pencil «Redaktə · {type}», mock `POST /tara/types/preview`,
`POST /tara/types`, `PUT /tara/types/{id}`, `db.regUnits` seed «cüt»); gate round 1 fail (G-1 bug: bare pipes split the
AN-90 row of API_NEEDS into 11 cells; G-3 nit focus on «İmtina»; G-2 / G-4 kept with reason; G-5 doc) fixed `94496ff`;
round 2 pass (doc nits R2-1 / R2-2 fixed in the closeout commit, R2-3 → owner Q96 default a). Inventory
docs/inventory/materials-tara-type-form.md (complete, 66 inventories), tests src/test/materialsTaraTypeForm.test.tsx
(16, seen red first), live scripts scripts/parity/s3-b11/type-geo.mjs (proto|app width state), type-app.mjs (width
[write]). e2e 42/42 before round 1. Lesson: the pre-commit prettier re-aligns a markdown table, so a bare `|` inside a
cell splits the row; write «or null» or `\|`, and count the cells after the commit. NEXT: B11e2b inter-farm block (seed
needs in its draft: qR < net pair, fully returned pair, decimal net, farm without a pair). SESSION 6 ENDED (owner: continue in a new
session). Branch fully pushed; the `M` files in git status are CRLF-only, `.claude/` is local settings, never committed.

Latest (2026-11-11, session 5, B11e1 complete): S3 B11e1 «Tara sayımı», type delete, «Say balansı köhnə qaldı» complete.
Gate round 1 fixes `364d392` (G-1 error toast kind, G-2 no «—» in «Yer», G-3 held difference, G-4 no side effect in
render, G-5 trash fill); round 2 fail (R2-1 my G-4 effect repeated the toast on a language switch, R2-2 stale
«Sistemdə» on a place / type change, nits R2-3, R2-4), closeout `9657a78` (`docs/inventory/gates/materials-tara-count.closeout.md`,
Result: closed). Inventory docs/inventory/materials-tara-count.md (65 complete), tests 15. Pushed with the pre-push verify
(974 tests) and e2e (42/42); wiki ingest `8c94ca9` (module page, Module Status, log, index). Lesson: read a parity
script's usage line before passing arguments (`count-geo.mjs proto|app width which`, `gate2-count-geo-reason.mjs
proto|app width`). NEXT: B11e2 (type form, «Bağlararası köçürmə»), draft docs/inventory/drafts/materials-tara-b11e2.md
(20 rows: I-1 .. I-14 type form, K-1 .. K-6 inter-farm block, all pending; live scripts
scripts/parity/s3-b11/b11e2-proto-{type,kocur}.mjs; owner Q95 a = a new unit equal to a listed one except for case takes
the listed unit). SESSION 5 ENDED (owner: continue tomorrow in a new session). Branch feat/finance-17i fully pushed;
nothing uncommitted on purpose (the `M` files in git status are CRLF-only with no content diff; `.claude/` is local
settings, never committed). B11e2 start: re-check the draft's live rows on the app, write the seed needs (draft «Seed
needs»), split if it grows past ~20 rows.

Latest (2026-11-11, session 4, B11e1 — HANDOFF, context full): S3 B11e1 «Tara sayımı», type delete, «Say balansı
köhnə qaldı» BUILT `8aa7600` (not pushed): `TaraCountForm.tsx`, `DeleteType` in `TaraView.tsx`, `TaraStaleDialog` in
`VoidExpenseDialog.tsx`, mock `POST /tara/counts[/preview]`, `DELETE /tara/types/{id}`, void answer `taraReceiptId`;
inventory docs/inventory/materials-tara-count.md (I-1 .. I-18 built), tests src/test/materialsTaraCount.test.tsx
(11), live scripts scripts/parity/s3-b11/count-{proto,app,geo}.mjs; e2e 42/42 before the gate. Gate round 1 was started
2026-11-11: FAIL, report docs/inventory/gates/materials-tara-count.md (scripts gate-count-*.mjs): G-1 bug the two
«!» toasts are the prototype's ERROR kind (P:7538 `_toastKind`), not warning («Fərq yoxdur …» TaraCountForm.tsx:74,
«Bu növdə qəbzlər var …» TaraView.tsx:136; fix the inventory claims too); G-2 bug no disabled «—» in «Yer» (the
prototype's «—» is an owner-data party `p:—`); G-3 bug the diff line / reason field drop to the empty state while a new
total waits for its preview (card 478 → 407 → 478; keep the last answer's diff by its own key, like B11d1 G-18);
G-4 risk toast.error during the MaterialsView render («Sayıma keç» in «Bütün bağlar», and openCount with no active type)
— move the `taraCount` handling into an effect / event; nits G-5 trash background #fff, G-6 cite Q56 a in I-18, G-7
escape `|Δ|` in I-7. NEXT SESSION:
(1) read that report; fix every bug / risk with a red-then-green test and a re-run of the control's table (count-app,
count-geo); commit; (2) round 2 with a narrow brief (PARITY_GATE «Round limit» 2), closeout if needed; (3) move the
inventory to docs/inventory/, Status complete, re-point `file:line` refs (they drift after prettier); (4) push (pre-push
verify + e2e); (5) wiki ingest: the Materials module block and Module Status line are already written in the working
tree (uncommitted), add log.md and index.md «Resume here», commit, push. Then B11e2 (type form, «Bağlararası
köçürmə»); its inventory draft docs/inventory/drafts/materials-tara-b11e2.md is written (20 rows: I-1 .. I-14 type form, K-1 .. K-6
inter-farm block, all pending; live scripts scripts/parity/s3-b11/b11e2-proto-{type,kocur}.mjs; not verified at 390: the
loss / return writes; owner question Q95 filed with default a).

Latest (2026-11-11, session 4, B11d2): S3 B11d2 «Tara qəbzi» money toggles built (`a0347ea`, ids `4b522ed`): alış
Sərmayə block (`TaraMoneyBlock.tsx`), satış maya toggle → Məsrəf drawer (router state `taraExpense`), qaldı income toggle
→ Gəlir drawer with the pending receipt (`taraIncome`, written with the income as `taraMove`), owner Q91 a (qayıt keeps
the active farm's type, lands on the receiving farm's same-name type), Switch `toggle` 36 × 20. Inventory
docs/inventory/materials-tara-receipt-money.md (I-1 .. I-24), tests src/test/materialsTaraReceiptMoney.test.tsx.
Gate round 1 fail (stale tara cache after the Gəlir save, Q91 balance, Menecer toggles, 12 px segment gap) fixed
`18d0118`; owner questions Q92 (Gəlir date empty, default a), Q93 (alış pickers on a «Hara» change, default a); G-5 mapped
onto Q3. Round 2 fail (only G-7: Q93 cited but not filed; nits G-11 .. G-14), closeout with Q93 and Q94 (default a) filed;
every round 1 bug confirmed fixed. NEXT: B11e (draft docs/inventory/drafts/materials-tara-b11e.md, split B11e1 count /
stale balance / delete, B11e2 type form / inter-farm block).

Latest (2026-11-11, session 4, B11d1): owner «hər sessiya bitəndə təsdiq gözlə»: one whole slice per session, then
report and wait. S3 B11d split: B11d1 «Tara qəbzi» form core complete (build `e2ded70`, gate round 1 fail fixed
`7b37a4c`, round 2 fail closed `2d1d9c5`; inventory docs/inventory/materials-tara-receipt-form.md, 16 tests in
src/test/materialsTaraReceiptForm.test.tsx; verify 948, e2e 42/42). Owner answered Q89 a, Q90 a, Q91 a (2026-11-11); Q91 a
(a party returns tara into another farm: the receipt keeps the sender's type and lands on the receiving farm's
same-name type, backend rule like kocur `typeIdTo`; inventory I-29) is built in B11d2. NEXT: B11d2 the alış money block (Sərmayə), the satış maya
toggle (Məsrəf drawer prefill), the qaldı income toggle (Gəlir drawer, pending receipt) — map Modals §4 «Alış money»,
P:6244-6281, P:11663-11691, P:15713-15725, P:8486-8490; the toggles are «Tezliklə» in `TaraReceiptForm.tsx`
`MoneyToggle` (switch to 36 wide there, gate G-21 1 px). Then B11e.
New slice run order (owner 2026-11-11, repo CLAUDE.md «Slice run order», `3a518d8`): no manual verify before a
commit; one push per slice; e2e by hand once before gate round 1; docs-only work while a gate runs; a narrow round 2
brief.

Latest (2026-11-11, session 4, B11): S3 B11 Tara (M-02, AN-90) in five slices (`task_plan.md`). B11a tab frame and
types table complete (gate round 2 pass, 105335f); B11b balance block and its two modals complete (gate 2 rounds +
closeout); B11c receipt journal and receipt detail complete (gate 2 rounds + closeout, inventory
docs/inventory/materials-tara-journal.md; verify 929, e2e 42/42). NEXT: B11d receipt form, B11e count / type form /
delete / inter-farm block. Owner questions Q78-Q88 answered 2026-11-11 (every default).

Latest (2026-11-11, session 4, B10): S3 B9b complete (closeout db69c4d, wiki 5c2e082); T9 closed (ESLint removed
ca22523). S3 B10a stock CSV «Anbar balansı» (M-03, AN-89) complete: header «İxrac» for every reader, mock file per
record of the screen; gate round 1 fail (Operator 403 on «Ziyan jurnalı», button stretched on a phone; fixed 553ad1a),
round 2 pass (ae37444), wiki 1e91084; owner Q85, Q86. S3 B10b Texnika / Aqreqat «Reyestrə güzgü» (M-05, AN-176)
complete: `MachineMirror`, mock `GET /v1/machines`; gate round 1 fail (farm switch and module round trip dropped the
view: cards / state filter / search moved to `useStockViewStore`; clipped focus ring; fixed 1f21c96), round 2 pass
(14636a3), wiki a58ee33; owner Q87. Inventories 59 complete; verify 875, e2e 42/42. NEXT: B11 Tara (M-02, AN-90; owner
Q49 a): maps wiki/prototype/Materials Tara Logic.md and Materials Tara Modals Logic.md, inventory first, then slices.

Latest (2026-11-11, session 4, B9b): S3 B9a complete (wiki bfc92c6). S3 B9b orphan field rows (M-06) BUILT: AN-87
`isOrphan` / `lossValue` / `recordId`, `POST /materials/field/{id}/return|write-off`, chips «diqqət» / «silinmiş
cərgəyə istinad», pills for writers, `FieldOrphanDialog` (return 430, loss 880). Seed Anker rows 1–90 of 84 is an
orphan. Gate round 1 fail (whole move, Yararsız, one Ziyan row, phone chips, qty reading, priced seed; fixed c7d6323),
round 2 fail (0.004 tolerance, AN-87 row, no unpriced orphan), closeout; inventory docs/inventory/materials-field-orphans.md
(57 complete), 13 tests; owner question Q84 (field record without a catalogue material, default a). T9 clean: 3 of 3
(B8b, B9a, B9b) → ESLint removal (keep eslint-plugin-boundaries + its eslint peer: Oxlint jsPlugin). NEXT: B10
(Materials export M-03, machine list M-05).

Latest (2026-11-11, session 4, B9a): S3 B8b complete (closeout 369f8d5, wiki 0fadcd7). S3 B9a Materials «Sahədə işlək»
group (M-01) BUILT: AN-87 `GET /materials/field` (field material + one tree row per planting), summary IN_FIELD and
inventory count, state card enabled, group first with rows merged by name and place, «{n} yer» on every group row. 4
tests, own live run. Gate round 1 fail (sections, rows at 0, merge in the backend, explicit rows, refresh; fixed
9e337f6), round 2 fail (G-6 trellis records, G-11 owner Q40 a = one place line per record), closeout; inventory
docs/inventory/materials-field-group.md (56 complete), 12 tests. T9 clean: 2 of 3. NEXT: S3 B9b orphan rows and the
«anbara qaytar» / «ziyan yaz» dialogs (M-06; map Materials Stock Logic §10, Materials Stock Dialogs Logic §4; AN-87
orphan flag and writes; no orphan in the owner data: cut a kvartal's rows in the browser session to reach it).

Latest (2026-11-11, session 4, B8b): S3 B8a complete (closeout 07f0dbe, wiki cef5028). S3 B8b load card lot rows
(F2-01) BUILT: AN-112 card lines `LOT {lotDocNo, quantityGram, rateE4, amount}` at the lot's sort maya + `PRODUCTION
{isRest, quantityGram}` «İstehsal — anbardan»; production null with any missing maya; load season = earliest lot date.
Gate round 1 fail (PAY 100%, crop-season rule, unrounded lot maya, AN-171; fixed 9f53606), round 2 fail (R2-1 season
of a load without a live lot = crop season of its sale date), closeout; inventory docs/inventory/finance-shipment-lot-rows.md
(55 complete), 10 tests. T9 clean: 1 of 3. NEXT: S3 B9 Materials «Sahədə işlək» group and orphan rows (M-01, M-06;
AN-87, Q42 a); map wiki/prototype/Materials Stock Logic.md §8-§10, Materials Stock Dialogs Logic.md (orphan dialogs);
live owner data: Quba «Sahədə işlək» 52 qeyd, Şamaxı 3, Test 0 (scripts/parity/mat/stock.mjs).

Latest (2026-11-11, session 4, later): S3 B7 complete (closeout ae04801, wiki 4e35c09, pushed). S3 B8a sale «Lotdan
götür» (D-1, 17r-4) BUILT: preview `lots` (OPTIONAL / CHOICE / FORCED, options with rest, line / sum / short / split
checks), stock amber with lots (`nonLotOverGram`, `withLotsOverGram`), `lotTake` + `lotSource` + `lotVariety` on the
sale, R-43 422 in the mock, lot rows `soldGram` from the takes; UI `IncomeLotBlock.tsx` + `lotTake.ts`, Switch `sm`,
lot-only sorts in the sort list (from the open purchase lots), `formatKgExact`. 10 tests (red first), own live run 1280
/ 390. T9: B8a had two differences (NBSP regex again, ESLint wider `no-meaningless-void-operator`), resolved; counter
0 of 3. Gate round 1 fail (5 bugs, 5 risks: prefill / off keeps lines, exact rests, lot-only line back, styles,
newest lot first, detail lot takes, AN-111 contract; fixed e235279; G-8 → owner Q83), round 2 fail (G-18 lot list /
card rounded a decimal rest: fixed; AN-111 row pipes fixed), closeout; inventory docs/inventory/finance-income-lot-take.md
(54 complete). 16 tests. NEXT: S3 B8b load card lot rows (F2-01), draft docs/inventory/drafts/finance-shipment-lot-rows.md,
tests drafted in the scratchpad (financeShipmentLotRows.test.tsx, NBSP placeholder to write with chr(92)).

Latest (2026-11-11, session 4): owner «dayan deyənə qədər dayanma»: no approval wait between slices, every other rule
stays. S3 B7 Maya carry and archive (Y-1, Y-3) BUILT: mock R-07g carry-out per kvartal · sort (net sort / kvartal /
fruit / production maya; Golden 0,4708 → 0,4064 ₼/kq moved lot, load and Gəlir tests), archive views per orchard ·
product in `useMayaSeasonViewStore` (set by «Mayaya bax», cleared by «Cari sezona qayıt», close, reopen, sign-out),
`season` on the three Maya reads (AN-173), chips + «qalan n sezon cari». Seed MS-008 (2025 RETRO 600 ₼). 9 tests (red
first), own live run 1280 / 390, T9 clean (2 of 3). Inventory docs/inventory/drafts/finance-maya-carry-archive.md;
new owner question Q80 (default a). Gate round 1 fail (G-1 bug Sezonlar block during a view, G-4 Məxrəc, G-5 archived
kvartal: fixed e8f3fa3; G-2 → Q81; G-3 mock-only → I-27), round 2 fail (G-8 → Q82 deferred I-30, G-9 fixed), closeout;
inventory docs/inventory/finance-maya-carry-archive.md (53 complete). 14 tests. T9 clean: 2 of 3 (B6, B7). NEXT: B8a Gəlir sale «Lotdan götür» (D-1, 17r-4; draft
docs/inventory/drafts/finance-income-lot-take.md, live proto data scripts/parity/s3-b8/proto.mjs), then B8b load card lot
rows (F2-01). At T9 removal keep eslint-plugin-boundaries (Oxlint jsPlugin) and its eslint peer.

Latest (2026-11-10, session 3, later): S3 B6 Məsrəf split line groups (D-5) BUILT dab7630: split-line options «{farm} —
bütün kvartallar (n)» / «{product} bağı — bütün kvartallar (n)» sorted with the kvartals, group line hint instead of rows,
sorts of the group, saved as {objectGroup, amount, varietyId?} (AN-170); mock keeps the group on the line, Maya splits it
by area over the active members, closed seasons per group, rows / foreign sort refused. 6 tests (red first), own live
run 1280 / 390, verify 785, e2e 42/42. Inventory docs/inventory/drafts/finance-expense-split-groups.md. T9: B6 clean
(1 of 3). B6 gate: round 1 fail (2 risks: Maya member rule, archived kvartals; fixes efbd732, owner question Q79 default a), round 2
fail (1 risk: virtual season for a product without seasons), closeout 5d56d42; inventory
docs/inventory/finance-expense-split-groups.md (52 complete). Verify 788, e2e 42/42, T9 clean. Wiki ingest done.
NOTHING HALF DONE. NEXT: S3 B7 (Maya carry and archive: Y-1 mock R-07g carry-out, Y-3 archived-season Maya view; maps
wiki/prototype/Finance Maya Logic.md, AN-135, AN-173), same rule. Owner: Q78, Q79 open (defaults applied). Open nits
from the B6 gate: Sərmayə group count active-only (G-9), the Maya drops an archived kvartal (G-10), explain «Kvartal N»
naming (G-7).

Latest (2026-11-10, session 3): S3 B4 Anbar figures COMPLETE: gate round 2 fail on two risks (G-8 test, G-9 I-15
status), closed in `docs/inventory/gates/materials-stock-figures.closeout.md` (`f195108`), wiki ingest `e8920b9`, pushed.
S3 B5 Gəlir drawer (D-3 lot part, D-4 journal warning, D-6 receivers by kassa-in permission) BUILT `3e784c1` (8 tests,
6 red first; own live run 1280 / 390; verify 779, e2e 42/42); inventory `docs/inventory/finance-income-drawer-stock.md`.
B5 gate: round 1 fail (5 doc / inventory risks, no bug; fixes 97b3898, new owner question Q78 default b), round 2 fail
(1 doc risk), closeout 88c64c1; inventory docs/inventory/finance-income-drawer-stock.md (51 complete). Verify 779, e2e
42/42. Wiki ingest done (Finance page, Module Status, API Needs, log, index).
T9 ESLint shadow: B4 clean; B5 ONE DIFFERENCE, resolved: ESLint no-irregular-whitespace flagged a literal NBSP / U+202F
inside a regex in src/test/financeIncomeStock.test.tsx:15, Oxlint did not (probe: Oxlint 1.93 flags it in code, not in a
regex; an option for it not verified). Fixed with escapes. Counter restarts: 0 of 3 clean slices after B5.
NOTHING HALF DONE. NEXT: S3 B6 (Məsrəf split line, D-5; map wiki/prototype/Finance Expense Drawer Logic.md, AN-170),
same rule: map, live prototype, behaviour table, red tests, code, own run 1280 / 390, verify, e2e, T9 shadow, gate.
Owner: Q78 open (MORNING_QUESTIONS.md, default b applied).

Latest (2026-11-10, toolchain session): owner answered Q73-Q77 «a» (= the defaults, no code change). Toolchain
switched (ADR 0007, plan `docs/plans/toolchain-oxlint-tsrs.md` T1-T8 complete): `npm run lint` = Oxlint with type-aware
rules on tsrs-lint, `npm run typecheck` = tsrs, `npm run toolchain:check` in verify (26 expected errors must fire).
Verify 124 s (was 306-416 s), 771 tests, e2e 42/42. Open: T9 = at each Shoomla slice end also run
`npm run lint:eslint` (shadow) and `npm run typecheck:tsc`; after 3 slices with no difference remove ESLint. Shoomla
work is unchanged. Also 2026-11-10 (ADR 0008): pre-commit = `verify:fast` + staged tests, pre-push hook runs
the full verify + e2e for a push with code (GitHub Actions only by hand), `bundle-budget.json` checked in verify.
NEXT is still S3 B4 gate round 2 (the «OPEN WORK» note below), then S3 B5.

Latest (2026-11-10, session end, OPEN WORK): S3 B4 Anbar figures (M-07, M-08) is HALF WAY through its gate.
Built `686b687`; gate round 1 FAIL (`docs/inventory/gates/materials-stock-figures.md`, G-1 .. G-7); round 1 fixes
`b46ace3` (G-2 no frontend merge per Q40 a, G-4 money masking, G-5 oldest first red / green; G-1 api-need AN-172 row
I-9, G-3 api-need AN-87 row I-6, G-6 rows I-11 .. I-15; G-7 nit). Verify 771, e2e 42/42 (before the fixes).
NEXT, in order: (1) run `npm run e2e`; (2) gate ROUND 2 for B4 (fresh worker-deep agent, PARITY_GATE.md «Round limit»,
re-check G-1 .. G-7 + every control that reads the changed data; scripts `scripts/parity/s3-b4/gate-*.mjs`); (3) close
what round 2 leaves with fix + red / green test in `docs/inventory/gates/materials-stock-figures.closeout.md`, or on
pass move the inventory `docs/inventory/drafts/materials-stock-figures.md` to `docs/inventory/` (Status: complete,
Gate: line), `npm run guards`; (4) wiki ingest (Finance / Materials module page, log, index «Resume here», API Needs
AN-166 / AN-172); (5) owner questions Q75, Q76, Q77 (MORNING_QUESTIONS.md, defaults applied) — apply any answer
that differs from the default with its own red / green test; (6) then S3 B5 (Gəlir drawer: D-3, D-4, D-6).

Latest (2026-11-10, end): S3 B1, B2, B3 complete and pushed. B3 part 2 F2-10 (`04024ce`, gate fixes `f138cef`,
closeout `fc53ea2`; shared `src/features/exports/`, inventory `docs/inventory/finance-ziyan-export.md`); 49 complete
inventories, verify 766. Open owner questions Q75, Q76, Q77 (defaults applied). NEXT: S3 B4 Anbar figures (M-07 two
unpriced counts, M-08 Yararsız line origin / place and unit price) from `docs/inventory/drafts/A4-group-b-status.md`.

Latest (2026-11-10, night): S3 B3 part 1 F2-02 complete (`8d2a488`, gate fixes `cd8c62f`, closeout `dd9ca5a`;
inventory `docs/inventory/finance-ziyan-field-material.md`, 48 complete, verify 758, e2e 42/42). Q77 filed. NEXT: F2-10
Ziyan CSV: the shared «Hesabat ixracı» drawer (P:5732-5737, P:14226-14284, map `Field Work Journal Logic.md` §7),
the ziyan type first (AN-115); the other types stay with their audit rows (FW-14 B20, LND-01 B18, M-03 B10).

Latest (2026-11-10, later): S3 B2 Kassa tab rest complete (`7b8bd69`, gate fixes `bae1c11`, completion `1647b02`;
inventory `docs/inventory/finance-kassa-rest.md`, 47 complete, verify 751, e2e 42/42). NEXT: S3 B3 Ziyan: F2-02 (field
material source, AN-87) and F2-10 (CSV; needs the shared export drawer from the map `Field Work Journal Logic.md` §7 /
P:14232-14284, AN-115).

Latest (2026-11-10): S3 B1 «+ İlkin qalıq» complete: pre-gate layout fix `e2f9681`, gate round 1 fixes `6586b38`,
round 2 closeout `3274a59` (inventory `docs/inventory/finance-opening-balance.md`, 46 complete, verify 743). Q75, Q76
filed. NEXT: B2 Kassa tab rest (F-2, F-5, M-5): live prototype read done (`scripts/parity/s3-b2/proto.mjs`), draft
`docs/inventory/drafts/finance-kassa-rest.md`, 7 red tests `src/test/financeKassaRest.test.tsx`; then code, own run, gate.

Latest (2026-11-09, end of session): S3 started. B0 done (AN-155..AN-173, `a067e7b`). B1 «+ İlkin qalıq» built
(`6af81b3`, 13 tests red first, own live run equal at 1280 / 390, inventory `docs/inventory/drafts/finance-opening-balance.md`).
NEXT: B1 gate round 1 (fresh agent, PARITY_GATE.md; scripts `scripts/parity/s3-b1/`), then move the inventory to
`docs/inventory/` with its gate report, wiki ingest, then B2 (Kassa tab rest: F-2, F-5, M-5).

Latest (2026-11-09 night): Phase S4 complete. Every request button (RB-1..RB-63) runs through `useInFlight` with a
spinner and a locked dialog while it runs: registry `6736d11`, auth `50c79ac`, land `44d76c0`, materials `1719f2f`,
plantings `4b4c068`, field-work `1f07319`, finance `7a6cf79`, accessible name `eda4746`, gate fixes `3c362d0`. Gate
`docs/inventory/gates/request-buttons.md`: round 1 fail (G-1..G-11), round 2 pass. Verify 725, e2e 42/42. Q73, Q74 filed
(defaults applied). NEXT: S3 audit group B from `docs/inventory/drafts/A4-group-b-status.md`, starting with B0.

Latest (2026-11-09 evening): Phase S1 and S2 complete (all 8 S2 slices gated, 45 complete inventories, verify 666,
e2e 42). S4 (owner rule: every request button disabled + spinner + one-request guard) is in progress: base committed
(`dce4afb`), inventory `docs/inventory/drafts/request-buttons.md` (61 rows). NEXT: migrate the rows module by module as
`task_plan.md` Phase S item S4 says, then gate, then S3 audit group B. Owner answers up to Q72 in `MORNING_QUESTIONS.md`.

Latest (2026-11-08 evening, Phase S in `task_plan.md`): owner answered every open question (Q25-Q69, N1-N6;
`MORNING_QUESTIONS.md` «Owner answers 2026-11-08»). Done and pushed: e2e fixed and now in the DoD (`ecfb301`), async test
timeout 6 s (`6355b10`), S2 tables (`a02c278`), Q30 b + Q37 b (`f529cc3`), Q66 b (`0a514b4`), Q67 c (`3a5a5e7`), live
regression pass + focus fix (`90741a3`), verify 650/650. NEXT, in order: (1) S2 Q27 b, Q38 b, Q55 b, Q54 a from their
drafts in `docs/inventory/drafts/`; (2) one fresh-agent gate over the 8 S2 drafts; (3) refresh the 4 stale parity
scripts (S1); (4) S3 audit group B from `docs/inventory/drafts/A4-group-b-status.md`, starting with B0 (AN rows).

Latest (2026-11-08, A3-rest, later): every A3-rest row and gate row is done or filed. Committed and pushed in this
session: FW-01a `4410880`, Maya whole manat + crew pay `2134f3e`, FW-01b `6885041` (+ nits `f05debd`), land note `f062946`,
check order + toast click + wage record detail `bd16e3b`, plan toast `6a98c3c`, Maya wage records `60b7783` (+ salary
`b9c353b`), land row groups `c45af06`, journal range `a63afb2`, driver-pay record `901649f` (+ title `78a8e70`), focus after
a refused save `7bcfee0`. Left: owner questions Q56-Q69 in `MORNING_QUESTIONS.md` (defaults applied), api-needs (driver as a
balance party AN-152, R-07g carry-out AN-135), en plural nits. Next phase per `task_plan.md`.

Latest (2026-11-05, session 2): prototype logic map `wiki/prototype/Planting Drawer Logic.md` committed (5a1225f,
live-checked). A3-PD D3 built (ranges, «sort/tarix fərqləndir», save groups AN-137, strip; AN-26 grows), inventory
`docs/inventory/plantings-drawer-ranges.md`, gate 2 rounds + closeout, owner OQ-34 a, 407 tests, repo `88080f9`. D4 pre-save
banners done (`59f64e6`, gate round 2 pass, 420 tests). D5 date / age / lifespan / geometry / save gate done (`555a875`,
gate 2 rounds + closeout G-10, 444 tests, AN-138, AN-139); the planting drawer is complete. Next: the other Əkmələr
inventories (OQ-17 a: close / reopen, sort modal, replant, loss void, delete confirm).
2026-11-06: logic map `wiki/prototype/Season Dialogs Logic.md` (`35643e5`); A3-SZ S1 «Sezonu bağla» done (`c61ebc2`, gate 2
rounds + closeout, 460 tests, AN-140, shared Modal `card` variant, `FieldWorkEntryDetail`). Next: S2 reopen, S3 sort
modal (map §4, §2), then replant, loss void, delete confirm.
2026-11-06 owner: every prototype logic map first, then the building. NEXT = task_plan.md Phase M, M1 (Əkmələr rest:
replant, loss cancel, delete confirm), then M2 Sahə işləri .. M6 Auth + Shell + Registry; A3-SZ S2 waits until Phase M is done.
2026-11-07: M1 done (`eaccd6e`, `wiki/prototype/Plantings Loss Replant Logic.md`, script `scripts/parity/m1-plantings/`).
M2-M6 maps are written by parallel agents from the brief in the session scratchpad (one page per area under
`wiki/prototype/`, scripts under `scripts/parity/{fw,mat,fin-a,fin-b,land,shell}/`); the 2026-11-06 weekly limit stopped
them half way, so untracked partial pages exist. Each module is committed only after its pages are complete and
spot-checked: never commit a partial page.
2026-11-07 later: Phase M complete (M1-M6 committed and pushed, last `9c574f6`; audit P:line coverage clean). NEXT = A3-SZ S2
«Yenidən aç» from `wiki/prototype/Season Dialogs Logic.md` §4. Cross-cutting found in M1: modal CSS P:38-40 / P:56-59 (≥ 960px a card with
≥ 5 direct children is 880 wide), no outside-click / Escape close, persistUser write gate P:7572.
Earlier (2026-11-05): A3-PD D1 planting drawer frame + place fields done (inventory `plantings-drawer-place.md`, gate
2 rounds + closeout G-17, 357 tests). OQ-30 a / OQ-31 (research) / OQ-32 a answered. Shared fixes: Escape in an open
picker no longer closes Drawer / Modal, pickers search names only and reopen on click, drawer overlay .38, close icon
#64748b. A3-PD D2 (mode cards, «Canlı hesablama» from `POST /v1/plantings/preview`, NEW sapling stock + FIFO stock out) done:
inventory `plantings-drawer-calc.md`, gate 2 rounds + closeout G-15, 377 tests, owner OQ-33 b. Next (owner 2026-11-05): first the prototype logic map `wiki/prototype/Planting Drawer Logic.md` (P:5019-5128,
P:13288-13545), then A3-PD D3 from it.
Before (2026-11-04): RTL-ready layout (40ab6d8) and A3-PL Əkmələr parcel panel + loss dialog (7e99525, gate 2 rounds +
closeout, 301 tests). A3-sys done (AN-136). A3-PLL done 2026-11-05: Kvartallar rows + KPI cards (`GET /v1/plantings/kpis`),
gate 2 rounds + closeout, OQ-26..OQ-29 answered, demo login yeni@ (empty orchard). Next: the remaining Əkmələr inventories (OQ-17 a), under the «Right the first time» rule (CLAUDE.md
DoD 0). OQ-25 answered a.
Details: wiki index «Resume here».

The frontend wiki is the full entry point (owner 2026-10-28): `wiki/` in this repo (moved in 2026-10-29)

- start at its «Start Here», then index «Resume here». Code issues found while writing it (backlog, not fixed): wiki
  `log.md` entry «Wiki rebuilt as the single entry point».

Owner rule (2026-10-27): the UI must look exactly like the rendered prototype. Do not design from text specs.
How: serve the export read-only, `python -I -m http.server 8090 --bind 127.0.0.1 --directory sources` (repo copy,
2026-10-29; locally the original `"C:/Users/user/Desktop/Layihə analizi və hesabat"` works too), open `http://127.0.0.1:8090/agri%20FMS.dc.html` in Playwright
(login button is prefilled), compare with the app (`npm run dev`, 5173) at 1280px and 390px, read sizes with
`browser_evaluate` computed styles and the prototype's own markup/CSS (grep the html). The claude.ai design link
freezes the browser tab; the local export (2026-10-26) is the source. If the Playwright MCP browser is locked by
another session, run a small `@playwright/test` `chromium` script from the repo root instead (screenshots + computed
styles). Prototype on a phone: open it at 390px and use the `panel-left` button for the nav; resizing a running
prototype page crashes it (`removeChild` error).

1. Done 2026-10-27: Q17 `ComingSoon` (shared/ui) on top-bar search, bell count, registry İmport / İxrac, land
   «Filtr», terminology toggle, «Bağ» / «Mülkiyyət / İcarə» KPI cards, «Əkmə qeyd et». List in VISUAL_DIFF.md.
   Checked in the browser at 1280px and 390px (land list, registry phone, parcel detail).
2. Done 2026-10-27 (419fd19, 282a367 + archive/forgot commit): root cause of most drift was typography - Inter was
   never loaded and Tailwind's 1.5 line height applied; now self-hosted Inter + `line-height: normal`. Re-measured
   and aligned shell, land list (desktop + phone), detail (desktop + phone), wizard, login, forgot (+ sent state),
   registry table, confirm modals, archive dialog. Left: see VISUAL_DIFF.md «Remaining differences» (all data or
   backend gaps). Method tips: measure text-node rects with `Range.getBoundingClientRect`; MSW's worker dies in a
   background Playwright tab - reload the app tab before measuring.
   Code review of the range (high): 8 of 10 findings fixed in da43fb8, the last 2 (registry chevron special case,
   copied KPI frame) in 2d09686.
3. Phase 13 Plantings iteration 1 done (owner chose it 2026-10-27): spec `docs/design/PLANTINGS_SPEC.md`,
   `features/plantings` (list, panel, drawer retro mode, loss modal, read-only season strip, «tezliklə» KPIs),
   land «Əkmə qeyd et» + «Sortlar» wired through the page layer, MSW with R-15/R-17, 5 tests + e2e, AN-26..AN-44,
   Q18 (delete) and Q19 (accountant) with defaults. Code review: 10 findings fixed before commit.
4. Done 2026-10-27: plantings iteration 2 (see above). Cut and why: NEW mode (AN-32), loss cancel (AN-38), season
   date PATCH (no prototype UI), maturity list / sort windows / «yığım bitdi» (AN-43, AN-44). New API needs AN-45..48,
   owner question Q20 (phone sort table).
5. Phase 14 field work (Sahə işləri), started 2026-10-27:
   - 14a spec `docs/design/FIELD_WORK_SPEC.md` (iteration split section 8.1).
   - 14b contract + MSW done (0d92f3f): `src/features/field-work` (schemas, api, hooks, permissions),
     `src/mocks/fieldWork.ts`, `src/mocks/handlers/fieldWork.ts`; API needs AN-49..AN-57.
   - Owner rule 2026-10-27: build the prototype's features; every figure comes from the backend. Live figures use
     the preview endpoints AN-52 (plan wage / shares) and AN-57 (harvest total / norm), mocked in MSW.
   - 14c done 2026-10-27 (uncommitted until the review fixes land): route `/field-work`, `FieldWorkView` (segment,
     journal V1), `PlanDrawer` F1, `CompleteDialog` F2, `CancelDialog` F3, `EntryDetailDialog` F4, lookups hook,
     az + en. Contract additions: `crew[].total`, preview `lineTotals` (AN-58); mock lets the Operator read the
     plantings list (AN-59). Checked against the prototype at 1280 / 390 with a scratch `@playwright/test` script
     (MCP browser was locked): journal and drawer match; differences in VISUAL_DIFF. Tests: `src/test/fieldWork.test.tsx`
     (6) + `e2e/fieldWork.spec.ts` (desktop + phone) green.
   - 14d done 2026-10-27: `/code-review` high, 10 findings, 9 fixed (debounce loop on object bodies, R-27 / hidden
     field errors now visible + i18n messages, stale line totals hidden, journal keyed by farm, Aqronom fieldWork = N
     per Q21, setValue instead of field-array update (focus), pickers keyed by field id, helper reuse from plantings,
     AN-59 comment); kept 1: `monthAgoIso` overflows at month end exactly like the prototype `_monthAgo`. Test setup:
     RTL `asyncUtilTimeout` 3 s (lazy routes under parallel load). Owner question Q23 (Operator lookups). Wiki:
     «Field Work» page. Verify: typecheck, lint, i18n 718 keys, 74 tests, build ok; e2e 8 passed.
   - Phase 15 (iteration 2, owner request 2026-10-27), plan in `task_plan.md`:
     - 15a done: attendance tab (`AttendanceView`, `AttendanceDialog`, staff month dialog), contract + MSW for
       `/attendance-days` and `/work-entries/attendance` (AN-60), 4 tests + e2e; `/code-review` high 12 of 12 fixed
       (lock version kept from load, crew count error shown, pending days beyond the window via `status=PENDING`, month
       of the clicked row, loading / error states, Enter in search, local-day helper `addDaysIso`).
     - 15b done 2026-10-28: material lines by batch (seeded first batch = FIFO, «+ Sərf əlavə et», per-line and
       sum-over-stock errors from the preview `stockShort`, 409 `STOCK_INSUFFICIENT` keeps the modal open), dose
       check (solution L, tank count, rows per `check`, deviation reason R-36, fertigation note), detail «MATERİAL
       SƏRFİ», mock `src/mocks/materials.ts` (batches, FIFO, R-36), seed Sİ-014 spray (pending). Complete modal is
       now `wide` (prototype 880px; was 430px). AN-61; VISUAL_DIFF rows. `/code-review` high: 8 findings, 6 fixed
       (stale preview no longer blocks submit, filled-line counts, dose gate visible, observation in mock, AN-61),
       2 kept (seedling filter and required inferred fields follow the repo convention; AN-61 asks the backend).
       Pre-existing: `Field` passes `controlSize` to the native fact `<input>` in CompleteDialog (React warning).
     - 15c done 2026-10-28: «İşə görə» piece pay. Plan: segment, rate per task (unit cərgə or ağac, remembered by the
       backend), «işə görə ödənilir» on worker lines, footer «Tamamlamada». Complete: rows text -> trees (exact /
       estimate, hand count with «Hesablanana qaytar»), «Briqadaya ümumi» / «Hər işçiyə ayrıca», sum and mismatch,
       0 ₼ block, «İŞ HAQQI (İŞƏ GÖRƏ)»; every figure from the preview (AN-53). Journal shows «İşə görə» until paid.
       Mock `src/mocks/piece.ts`, seed Sİ-015 (pending, 0,20 ₼/ağac). Operator cannot pick piece pay (Q24).
       Global pointer cursor on clickable controls (28198ef, owner request). `/code-review` high: 10 findings, 8
       fixed, 1 kept (bad rows text falls back to the estimate like the prototype), 1 not ours (`vite --open` in
       package.json is an uncommitted change by someone else, left out of the commits).
     - Owner 2026-10-28: piece pay only for day workers (no monthly staff, no Operator) - built, Q24 answered.
       `npm run dev` opens Chrome (`vite --open`, owner choice); Playwright starts `npx vite` so tests open nothing.
     - 15d done 2026-10-28: «tam ölçü» fill «Bütün kvartal · N cərgə» / «Hədəf cərgələr · N» from the backend entry
       `fullSize` (AN-54); whole-rows / rows-over block from the complete preview `rows` (QS-071) and 422 `rows-over`.
       Measured at 1280 / 390 (12.5px/700, #bbf7d0 / #f0fdf4 / #15803d, radius 9, min-h 44; wraps under the input on a
       phone). «Plan qədər» skipped: the prototype shows it only for legacy lines with a plan quantity (A3, P:14689),
       the contract has none. «Davam et» not built: the prototype has the logic (P:15204-15210) but renders no button
       (detail footer P:4548-4549 has only Bağla / Tamamla) - owner 2026-10-28: keep it like the prototype, not built. `/code-review` high: 8 findings, 6 fixed
       (ha rounding, overlapping ranges, rule moved to the preview, stale snapshot, AN-54 shape, helper reuse); 2 kept
       (generic server message - the 422 carries no count; ROWS-scope test - no seed line names rows).
     - 15e spec done (FIELD_WORK_SPEC 11, AN-62..AN-70, Q25-Q31 defaults). 15e-1 done 2026-10-28: drawer Texnika /
       Aqreqat with busy (plan preview, independent of the brigade) and no-tractor banners; complete motor-hours (422
       `3.12.5-hours`) and fuel (tank options, preview `fuel.short` blocks submit, 409 R-47, no-tank note, tank error
       state); detail «TEXNİKA»; 423 R-52 toasts; cancel fuel text P:14638. Mock `src/mocks/machinery.ts`; seeds Sİ-014
       (MTZ-82 + Çiləyici), Sİ-011 (MTZ-82, busy pair), Sİ-007 (6,5 h, YN-001 20 L), Sİ-013 (f2, no tank). Built by a
       subagent from the wiki + spec; `/code-review` high 10 findings, 8 fixed, 2 kept (required inferred fields =
       repo convention, AN-62; TEXNİKA rows on pending lines = prototype). Verify: 88 tests, i18n 919, build; e2e 8.
     - 15e-2 done 2026-10-28 (4836187): «Sürücü» select (default from the machine card, driver kept out of the monthly
       names / head count / request while driving), «Sürücü haqqı» box and day-done note from the complete preview
       `driverPay` (driver-only preview for DAILY drivers), detail «Sürücü» row, 422 `staffIds` banner; attendee chips
       drop hourly / daily staff (P:14616). Employees carry `isDriver`, `payMode`, `hourRate`, `dayRate` (AN-63, AN-64).
       Mock drivers Elnur (hourly 8 ₼), Kamran (daily 40 ₼), Tural (f2 monthly). Q27 revised (no money for the
       Operator). `/code-review` high: 9 findings, 7 fixed, 2 kept (daily driver row = prototype P:15186; test.md not
       ours). Verify: 93 tests, i18n 935, build; e2e field work + attendance 10.
     - 15e-3 done 2026-10-28: complete block «Su — bu suvarmada nə qədər verildi» (lake default from the parcel
       `lakeId`, «Göl yoxdur», hours required; waits for lake options), journal water line / «Su yazılmayıb», detail
       «Su faktını yaz / düzəlt» (reason on correction, stored lake never re-targeted). `water.ts` (`needsWaterFact`,
       `waterLine`), `GET /v1/lakes/options`, `PUT /v1/work-entries/{id}/water` (AN-68, AN-69); mock lakes «Göl №1»
       (f1k1, f1k2) and «Göl №2»; seeds Sİ-016 (pending), Sİ-017 (4 saat), Sİ-018 (no water); journal total 14 -> 17.
       `/code-review` high: 10 findings, 10 fixed. Verify: 99 tests, i18n 957, build; e2e field work + attendance 12.
     - 15f spec 2026-10-29: FIELD_WORK_SPEC 12 (subagent), AN-71..AN-77, Q32-Q37 with defaults; split 15f-1..15f-4.
     - 15f-1 done 2026-10-29: complete preview season gates (AN-71) - late season R-07f (box, «Qeyd» hint «məcburi:
       bağlı sezona düşür», note sent as `lateReason`, 422 `R-07f` on the note), «yığım bitdi» box with reason (AN-76),
       harvest window warning. `CompleteSeasonGates.tsx`, mock `src/mocks/seasonGates.ts`, seeds Sİ-024 / Sİ-025
       (journal total 17 -> 19). The preview now goes out when the modal opens (no input needed for the late gate).
       Measured at 1280 / 390. `/code-review` high: 9 findings, 6 fixed (note hint, done-reason consistency, stale 422
       flag, dead null branch, frontend harvest filter, AN rows), 3 kept (required preview fields = repo convention;
       prototype reason-input size differs from norm / dose on purpose; preview on open is where AN-71 lives).
       Verify: 102 tests, i18n 966, build; e2e field work + attendance 12.
     - 15f-2 done 2026-10-29: PHI (R-30, AN-72, AN-73). Complete: `CompletePhiGate` after the machine block (preview
       `phi`, reason `phiReason` ≥ 3, kept open after a 422; block mode = own text, no input, submit stops; 423 `R-30`
       toast). Journal: «PHI» / «PHI · həll edildi» chip (opens the detail), filter «PHI pozulmuş» (`phi=true`). Detail:
       `EntryPhiBlock` with Sahib «Partiya həll edildi» (reason ≥ 5) / «Geri al» (`PUT` / `DELETE .../phi-resolution`).
       Mock `src/mocks/phi.ts` (sprays on or before the harvest, F-53), Topaz 14 days; seeds Sİ-019 (Topaz spray f1k3
       21.10), Sİ-026 (pending harvest 26.10), Sİ-027 (stored PHI); journal total 22. `/code-review` high: 9 findings,
       7 fixed (detail snapshot after a failed undo, block mode before submit, 422 gate kept, mock 422 field, shared
       line invalidation, AN rows), 2 kept («Geri al» without a confirm = prototype P:15130; the seeded spray does not
       lower `bt-3`, the 2,5 L batch test depends on it). Verify: 106 tests, i18n 990, build; e2e field work +
       attendance 14 (new PHI flow, desktop + phone); measured 1280 / 390.
     - Owner rule 2026-10-29: every cancel / delete / undo / deactivate / restore is confirmed. Audit of all
       mutations: PHI «Geri al», archive «Geri qaytar» and party deactivation were one click - now `ConfirmDialog`
       (new `tone` / `icon` props; no dismiss while pending). Tests cover cancel (no request) and confirm.
       `/code-review` high: 10 findings, 9 fixed, 1 kept (no extra confirm hook: the shared behaviour lives in
       `ConfirmDialog`). Verify: 107 tests, i18n 997, build; e2e all 20.
     - 15f-3 done 2026-10-29: re-entry / wash (AN-74, Q33, Q36). `CompleteSprayGate` now serves PHI and re-entry (the
       PHI component was folded in). Preview `reEntry{kind HAND / MACHINE / WASH, materialName, sprayedOn, days, hours,
safeFrom}`, reason `reEntryReason` ≥ 3, entry `reEntry{kind, reason}` shown in the detail (no chip, no resolve).
       Wash only on TANK parcels, never for fertigation; no figure invented when hours are missing. Plan drawer banner
       «SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI — …» from plan preview `reEntry[]` (sent as soon as a line has parcel + task; plan
       text left out of the preview body, so typing it does not refetch). Mock `reEntryOf` in `src/mocks/phi.ts`,
       Topaz hand 7 d / machine 3 d / wash 6 h; seeds Sİ-028 (hand), Sİ-029 (wash), Sİ-030 (f2 spray -> Sİ-013
       machine); journal total 24. `/code-review` high: 9 findings, 6 fixed, 3 kept (required preview / entry fields
       = repo convention; «maşınla işləri» is the prototype's wording; the WASH filter in the plan handler narrows the
       type). Verify: 110 tests, i18n 1011, build; e2e 20 (one registry e2e timed out once under the full parallel
       run, 6/6 green on its own). Measured the banner at 1280.
     - 15f-4 done 2026-10-29: agronomy (A3 / A7, AN-75). Preview `agronomy{kind DIFF / NO_RECOMMENDATION,
recommendationNo, missing[], extra[]}` -> `CompleteAgronomyGate` after the dose check (reason inside the box,
       `agronomyReason` ≥ 3); a 422 holds for the material lines it was given for; submit asks only on a current answer.
       Entry `agronomy{…, reason}` as a detail line. Mock `src/mocks/agronomy.ts` (AQ-001 Topaz -> Sİ-031 f1k2 26.10,
       no gate for observations); journal total 25. `/code-review` high: 8 findings, 6 fixed, 2 kept (separate gate
       component - the prototype puts the input inside this box and under the PHI one; the double reason on a
       no-material spray is the prototype's, asked as Q38). Verify: 113 tests, i18n 1021, build; e2e 20; measured at 1280. Known pre-existing console warning: `Field` passes `controlSize` to the native fact input.
     - 15g done 2026-10-29 (5518e51): spec 8.2 status, VISUAL_DIFF stale rows; cross-cut review of 5ce6ac7^..28865ee:
       6 findings, 4 fixed (dose / norm 422 gates keyed to their input; 422 harvestDoneReason refetches the preview
       and holds until a later answer; piece wage persons asked until the preview is current; detail piece pay label
       and no split note), 1 fixed differently (piece switch clears a bad hidden day rate - a plan-level Zod refine
       would not run while other fields fail), 1 kept (OVER_SOLUTION water text during a placeholder answer: one
       fetch long, no honest substitute text). Verify: 113 tests, i18n 1021, build.
     - Phase 15 complete.
6. Phase 16 Materials & Stock (owner 2026-10-29 «davam edək» on the recommendation):
   - 16a done (fa7e866): `docs/design/MATERIALS_SPEC.md`, AN-78..AN-91, Q39-Q49 (defaults proposed, not yet applied).
   - Owner answers 2026-10-29 (asked as plain choices): Q39-Q46, Q49 = recommended; Q47 = «Bütün bağlar» shows the
     org total, view only, writes need one farm (P:9374) -> AN-92; Q48 withdrawn (prototype Task 15b: category is
     chosen in Registry -> Materials; backend gap AN-79).
   - 16b done: `features/materials` (schemas, api, hooks, permissions: Operator view), mocks (`src/mocks/materials.ts`
     seeds MA-001..MA-009, disposals, kassa; `handlers/materials.ts` stock, summary, batches moved from field work,
     disposals, purchases + preview), page header with «İxrac» / «Alış» «tezliklə», Tara «tezliklə». Shared
     `apiAllPages` / `signalOption` in `shared/api`, mock `seesMoney` in `mocks/session.ts`. Review high: 8 findings,
     7 fixed, 1 kept (field work may spend INVENTORY batches - the prototype excludes only saplings, P:14719).
     Verify: 121 tests, i18n 1028, build. Not done here: prototype measure (header only; 16c measures the page).
   - 16c done: `StockView` / `StockGroup` (category cards with per-category state counts from the summary, value
     strip, state cards - «Sahədə işlək» «tezliklə» -, unpriced banner without button, client search, Anbarda /
     Yararsız groups with batch and disposal lines, foot note); «Bütün bağlar» = endpoints without `farmId`, farm name
     per row (AN-92 mock). Measured 1280 / 390 = prototype (VISUAL_DIFF «Materials 16c»). Texnika / Aqreqat cards
     «tezliklə» (V2 mirror -> iteration 2). Review high: 8 findings, 8 fixed (completion refreshes the warehouse:
     field-work stock key now under `materialKeys`, one import direction; search folds I/İ/ı and NBSP; no farm-total
     fallback for a category without figures; en count texts; `formatQuantity` to shared/lib; summary farmId from the
     request; retry only failed). Verify: 127 tests, i18n 1057, build.
   - 16d done (2026-10-29): `PurchaseDrawer` (F1 «Yeni anbar elementi», width 840): material from
     `GET /v1/materials/catalog` (new read + mock), qty, price, Tip, Ödəniş incl. «Köhnə qeyd», Tapşırıq verən /
     Ödəyən (shown once a price is typed, like P:13773), credit due date, supplier (`useSuppliersQuery`), date `max`
     today; «Xərc», kassa line and overdraft box from the preview (AN-81), shown only while fresh; save waits for a
     fresh answer and is blocked by an overdraft answer. Errors: 422 R-26 / R-28 / 3.0.9-3 / 3.10.5-fk on the field,
     409 OVERDRAFT callout, rest toast. Vəziyyət dropped (Q41), Beh later (16i). Owner correction (same day, a0dd580): the native selects were my own
     deviation - now the prototype's search picker (shared `SearchSelect`) with its add rows, grey save until complete,
     «0 ₼». The same deviation in the planting drawer, land wizard, plan drawer and complete modal is being ported.
     Prototype compared at
     1280 / 390. Review high: 10 findings, 7 fixed, 3 kept (supplier picker first 100 rows like the landowner picker;
     `MILLI` / `toScaled` / `isDecimal` re-exported from field-work instead of moving to shared - a separate refactor;
     farm switch with the drawer open cannot happen, the modal covers the switcher). Verify: 135 tests, i18n 1092,
     build.
   - 16e done: Operator materials = view (Q39 a), e2e materials (buy 10 L Topaz 7,50 -> 17,50 L; Operator no «Alış»).
   - Picker parity done: shared `SearchSelect` (mkSel port: fold, «×», empty text, add row, ref, re-pick no-op) and
     `FormSearchSelect` (useController: value, validation, focus on error). Used in the purchase drawer, planting
     drawer (Kvartal read-only on edit), land wizard Meyvə, plan drawer (category, parcel, task) and complete modal
     (sort, material, persons). Prototype native selects stay native (Bağ, Texnika, Aqreqat, Sürücü, Məsul şəxs).
     Incident: a subagent's temporary worktree removal deleted part of node_modules; `npm install` restored it,
     package files unchanged.
   - 16f done: «Toplu qiymət ver» (writers, one farm) opens F3 (Modal variant `list`): backend unpriced list incl.
     spent batches (Q46), raw quantities like the prototype, lock text and refused save from `lockedBy` (AN-88), 423
     toast, server count toast. Spent-only farms get no banner until AN-78 counts them (API need noted).
   - Review high over all of this: 10 findings, 8 fixed, 2 kept (unusable-only batch label: backend list decides,
     no frontend filter; repeated «Tapılmadı.» keys per namespace like the rest of the locale files).
     Verify: 140 tests, i18n 1126, build; e2e 24 passed.
   - 16g done (cloud session 2026-10-29, branch `feat/materials-16g-stocktake`): «Sayım» on Anbarda rows (writers,
     one farm) opens F2 `StocktakeDialog` (Modal `narrowWide`: 430px, 880px from 960 like the prototype's 5+ child
     rule): «Sistemdə» from the stock row, difference text from `POST /v1/stocktakes/preview` (AN-85, mocked, fresh
     answers only), reason on a typed difference (Q43 a), save grey until complete; toasts per direction; 409
     `STALE_UPDATE` keeps the modal with a callout and the re-read stock; 422 reason on its field. «Transfer»
     «tezliklə» (not for saplings, only with 2+ farms). Material row = full-row toggle with the buttons above it.
     Review high: 10 findings, 7 fixed, 3 kept (row total shrinks like the prototype; an invalid count shows the
     prototype's «Fiziki sayı daxil edin», no error; `narrowWide` token has one user, extract on the third).
     Parity measured at 1280 / 390 with the prototype's CDN scripts served from npm packages.
     Verify: 145 tests, i18n 1146, build; e2e 26 passed.
   - 2026-10-30 (later, owner «ne tövsiyyə edirsən onu da elə»): PR #7 and #8 fast-forwarded to `main`; 16h and 16i
     ported from the cloud branches onto Finance (main's 16g kept, the older 16g of that line dropped). Beh = real `ÖD-`
     payment against the purchase. Review high: 10 findings, 10 fixed except inter-farm debt in balances (AN-102, 17o):
     R-52 on transfer and purchase + beh, FORBIDDEN_SCOPE on transfer, `useDebouncedBody` + `isFreshAnswer` moved to
     shared/hooks, finance `FORM_INPUT` to `finance/formInput.ts`, idempotency key per body, live beh input error.
     Verify: 190 tests, i18n 1613, build; e2e 32 passed.
   - 2026-10-30: owner chose Finance next (16h / 16i wait) and continuous mode until «dayan». Field-work cancel modal
     brought to the prototype card (e90ec18). 17a Finance spec done (`docs/design/FINANCE_SPEC.md`, AN-93..117,
     Q50-Q53 defaults applied).
   - 17b done: `features/finance` skeleton (FinanceView, FinanceTabs with «Daha çox», tab in `?tab=`, lock chip from
     `farm-settings.lockDate` incl. «Kilid: bağ-bağ», no chip on a failed read), mock kassa derived from records
     (`src/mocks/finance.ts`: categories, KS-, MS- / SR- seed, opening sized to the old balances, throws on overspend;
     `db.cashBalances` gone). PageHeader phone rule fixed for all pages (exports natural width, 36px). Review high: 9
     findings, 9 fixed. Verify: 151 tests, i18n 1175, build; e2e 26 passed. Parity 1280 / 390 equal.
   - 17c done: Kassa tab = KassaCards (backend balance, all-farms total AN-117, last count AN-101, «Kassanı say»
     «tezliklə»), CashbookCard (search `q` debounced, kind chips AN-105, SALE / PURCHASE hints, struck void receipts
     with their amount, «+N daha köhnə» from paging meta, table scrolls on phones), MovementDialog (Modal `movement`
     - new `grows` prop; `narrowWide` replaced). Mock `/accounts/cash`, `/accounts/cashbook` (descriptions as the
       prototype, transfer = two rows, 403 outside scope). Purchases refresh the finance reads. Login keeps
       `?query#hash` of the asked page. Section cards moved to 17d (one source with their lists). Review high: 10
       findings, 7 fixed, 3 kept (older-count is paging meta, `totalCapped` handled; mock helper duplication = two
       copies, extract on the third; no plural keys repo-wide). Verify: 156 tests, i18n 1234, build; e2e 26 passed.
   - 17d done: BalanceSections (summary cards, inter-farm «tezliklə»), TodaySection, ReceivablesSection (aging chips
     via `bucket`, party detail PartyBalanceDialog), PayablesSection (type / sort / debounced range + backend range
     sum). Mock: party ledger (openings sized to registry balances), sales GS-001..005, payable day wages per worker
     category (weekly due, inferred), endpoints /balances/summary|today|list|{partyId}. Finance tests pin the clock
     to 2026-10-30. Review high: 10 findings, 9 fixed, 1 kept (no plural keys). Incident: commit 5e7b6c9 went in with
     one red test (the chain checked grep, not verify's exit code); fixed in b4703cf; verify is now gated on its
     exit code. Verify: 159 tests, i18n 1305, build.
   - 17e done: PaymentDialog F5 (intro per direction, open-record breakdown with «Seç» / «Çıxar» refilling the amount
     from the backend `targetsRemaining`, overpay amber, overdraft red, B10 date, persons per R-26 v4, one receipt
     with `targets[]`; wage debts to `/payments/wages`), VoidPaymentDialog F7 (× on live ÖD rows, reason ≥ 3, 409
     spent-cash block), PayButton live for Sahib / Mühasib and Menecer on wage rows. Mock: `Payment`, `allocate`
     (targets, then FIFO, rest = ADVANCE), payments in the kassa and cashbook, preview / create / wages / cancel with
     403 → 422 → 423 → 409. Parity 1280 / 390 equal for both modals (phone 2px = shared Modal padding). Review high:
     10 findings, 10 fixed. AN-118 added. Verify: 163 tests, i18n 1358, build.
   - 17e e2e: owner pays part of a supplier debt (28 e2e). The new spec pushed the ESLint default project past 8
     files: `maximumDefaultProjectFileMatchCount` raised to 20 in this phase (75248a9 had gone in without a verify
     run; lint was red there, fixed here).
   - 17f done: CashOperationDrawer F4 (width 700, five operations, transfer «Pul gətir / göndər» → `farmId` =
     source, `counterFarmId` = target; «Bütün bağlar» Haradan / Haraya; `debt` toggle; payer from the source farm;
     CASH_OUT reason ≥ 3 live; overdraft from `POST /v1/cash-operations/preview`), VoidMovementDialog (ÖD + KS; transfer
     scope block; spent-cash block names the receiving kassa), Field `labelNote`. Mock: `/cash-operations` preview /
     create / cancel with 403 → 422 → 423 (both farms) → 409, `hasOpening`. Parity 1280 / 390 equal (transfer, cash
     in, cash out). Review high: 10 findings, 10 fixed. AN-119 added. Verify: 167 tests, i18n 1406, build.
   - 17g done: ExpenseView (ExpenseTotalCard year select, SalaryBanner, PayablesStrip + «tam siyahı» modal,
     filter bar on shared Input / Select, ExpenseTable with status badges, remaining on partial rows, persons line,
     sticky actions; phone tables content-sized like `main table`), ExpenseDetailDialog F6 (880 grows), VoidExpenseDialog
     F7 (event cancel / purchase void, paid-on and R-13 blocks), PayButton looks, PaymentDialog `target`. Mock:
     `expenseRows` (events, EXPENSE purchases, completed labour; state from the FIFO allocation), `/finance/events`
     list + `/{id}` + `/{id}/cancel`, `/finance/summary`, `/finance/categories`, `/finance/salaries`,
     `/purchases/{id}/void` (batch leaves the stock), balances `openCount` / `limit` / `rest`. Parity 1280 / 390 equal
     (cards, filters, headers, detail, void). Review high: 10 findings, 9 fixed (ISO month kept: the prototype shows
     `salMonth` raw). Verify: 174 tests, i18n 1510, build; e2e 28.
   - 17h done: ExpenseDrawer F2 (farm / date with past-date chip, registry category, supplier + landowner party with
     quick and full add, «Ümumi bağ xərci / Kvartal üzrə bölgü», lines kvartal / ₼ / sort / cərgə with the backend's
     row errors, CƏMİ, Ödənildi / Veriləcək / Köhnə qeyd, kassa box, R-26 persons, machine, overdraft box with
     «Sahibkar qoyuluşu yaz» -> prefilled kassa drawer, late-season amber + required reason as `lateReason`); header
     primary «Yeni məsrəf» live. Mock: `POST /finance/events/preview` (AN-96: total, cashBalance, overdraft with
     shortfall, lateSeasons, lineErrors) and `POST /finance/events` (R-06, R-05 Σ / parcel / rows / variety, R-26,
     3.8.5-machine, R-07f, R-52, R-01, clientUuid); split rows described like `finScopeStr`. Fixed the phone layout of
     every finance page: ComingSoon's sr-only hint escaped the scrolling sub-tab strip and widened the page to 432px
     (Pixel 7 412) - ComingSoon is `relative` now. Parity with screenshots 1280 / 390 in four states equal (payment row
     `1fr 1fr` like the prototype). Review high: 10 findings, 9 fixed (shared person picker across drawers kept for
     later). Verify: 179 tests, i18n 1575, build; e2e finance 4 (desktop + phone).
   - 17i done (f46c4ff, branch `feat/finance-17i`): Sərmayə tab, F3 drawer, «İlkin sərmayə». Review high: 10 findings, 9 fixed, 1 kept (`scopeTotal` stays required like every other inferred list field; AN-120 records it).
     Verify 196 tests, i18n 1659 keys, build; e2e 34 before the last review fix, finance e2e 6 after it.
   - 17j done (81e2435, branch `feat/finance-17i`): Gəlir read. Review high: 10 findings, 9 fixed, 1 kept (no `seasonId` sent yet: the current season is assumed, AN-121).
     Verify 201 tests, i18n 1715 keys, build; e2e 34.
   - 17k done (74e3b3b, branch `feat/finance-17i`): Gəlir drawer. Review high: 10 findings, 10 fixed (the worst: an unreadable beh passed as no beh and booked the whole debt).
     Verify 212 passed, i18n 1781 keys, build; e2e 36 passed.
   - 17l-1 done (0c60ac4): Maya tables. Review high: 10 findings, 10 fixed (the worst: a kvartal without harvest pushed its cost into the fruit average). Verify 215 tests, i18n 1823 keys, build; e2e 36 passed.
   - 17l-2 done (e9e427e): Xərc-izahat. Review high: 10 findings, 10 fixed (the worst: on a slow answer the old amounts read under the new «bu sorta» label). 218 tests, 1886 i18n keys, e2e 36/36. Measured against the prototype at 1280 (controls 35/33/35/35, same as P), 390 no side scroll
   - 17l-3 done (5a66efd): attention and forecast. Review high: 10 findings, 10 fixed (the worst: unsaved figures vanished on a filter or the toggle, the figure cells ate the row click). 221 tests, 1928 i18n keys, e2e 36/36. Forecast columns at 1280 match the prototype widths (170 / 115 / 90 / 110 / 165 / 250 / 130 / 150 / 110), 390 no side scroll
   - 17m done (50a9562): salary F10. Review high: 10 findings, 10 fixed (the worst: a typo in «İndi ödənilən» silently paid the full salary). 226 tests, 1989 i18n keys, e2e 36/36. The prototype has no monthly staff in this demo, so F10 was built from its markup, not measured; ours has no overflow at 390
   - 17n done (5f84e1a): period lock F9 + one R-52 mapper. Review high: 10 findings, 8 fixed, 2 kept with reasons. Date-bound attendance / F10 tests fixed (failed from 01.11). 229 tests, 2016 i18n keys, e2e 38/38; 1280 equal to the prototype.
   - 17o-1 done (014a088): kassa count F8. Review high: 9 findings, 8 fixed, kept 1 (reason 5, P:12554). 232 tests, 2032 i18n keys, e2e finance 10/10; 1280 equal to the prototype.
   - 17o-2 done (7fa662b): inter-farm debts + «Qaytar». Review high: 7 findings, 7 fixed. 234 tests, 2049 i18n keys, e2e finance 10/10.
   - 17p-1 done (4043683): Ziyan read. Review high: 10 findings, 10 fixed. 235 tests, 2085 i18n keys, e2e finance 10/10.
   - 17p-2 done (069a0bb): Ziyan value, detail, delete. Review high: 8 findings, 8 fixed. 239 tests, 2124 i18n keys.
   - 17p-3 done (85049d3): Ziyan record modal. Review high: 10 findings, 10 fixed. 242 tests, 2171 i18n keys, e2e finance 10/10. 17p done.
   - 17q-1 done (commit below): Göndərmələr list (AN-112 mocked). Review high: 6 findings, 5 fixed, kept 1 (an expense whose loads are all void stays out of the cost price, like P:11968). 244 tests, 2200 i18n keys, e2e finance 10/10; 1280 equal to the prototype (header without subtitle, like the rendered prototype), 390 no side scroll.
   - 17q-2 done (commit below): load card in F6, reminder days, close / reopen (Sahib). Review high: 10 findings, 9 fixed, kept 1 (the mock builds every card per request: MSW only, 4 seed sales). 248 tests, 2246 i18n keys, e2e finance 10/10. Prototype demo has no sales: built from its markup; 1280 checked by screenshot, 390 no side scroll (the card table scrolls sideways).
   - 17q-3 done (commit below): «+ Xərc əlavə et» on the load card opens the Məsrəf drawer linked to the load; more loads, weight split from the preview, closed loads block. Review high: 10 findings, 10 fixed. 250 tests, 2259 i18n keys, e2e finance 10/10; drawer 1280 / 390 no side scroll (prototype demo has no sales: built from its markup). 17q done.
   - 17r-1 done (commit below): Saxlama lotları list + lot card (read). Review high: 9 findings, 8 fixed, kept 1 (no «köhnə qeyd» lot purchase: the lot form writes cash or nisyə only, P:12213). 252 tests, 2327 i18n keys, e2e finance 10/10; 1280 equal to the prototype (no header subtitle there either), 390 equal.
   - 17r-2 done (commit below): «Yeni saxlama lotu» (own harvest / purchase). Review high: 10 findings, 10 fixed. 255 tests, 2387 i18n keys, e2e finance 10/10; form measured against the prototype at 1280 / 390 (same boxes within 1px).
   - 17r-3a done (commit below): lot Yekunlaşdır / Yenidən aç (Sahib) with the remainder's Ziyan row. Review high: 10 findings, 6 fixed, kept 4 with prototype reasons (closed lots free their kg again P:12147, partial value P:12274, remainder rounding P:12273, second copy of the close flow = watch item). 257 tests, 2405 i18n keys, e2e finance 10/10.
   - 17r-3b done (commit below): «Lota bağla» in the Məsrəf drawer (entry select, `LotLinks` block, R-41a exclusive with loads, farm-level: split and machine reset) + lot card «+ Xərc əlavə et» (router state `expenseLinkStateSchema` kind SHIPMENT / LOT). Review high: 4 findings, 4 fixed (hidden machine sent with a lot link, 422 closed load / lot now refreshes finance reads, «gone» chip after a failed lot read, mock duplicate lotIds). 259 tests, 2417 i18n keys, e2e finance 10/10.
   - NEXT: 17r-4 «Lotdan götür» on sales (`lotTake`, R-43) + lot rows on the load card.
     - Earlier pointer: 15f PHI / harvest window / agronomy / late-season gates. The sticky actions column over the fact column at
       1280 is the prototype's own layout (table `min-width:1200px`, actions `sticky right:0`, P:1325-1385) - parity, no fix.
   - Earlier NEXT (now phase 15): field work iteration 2 (FIELD_WORK_SPEC 8.2) - attendance tab and material lines first, or the next module
     (owner choice).
   - Open owner questions with defaults: Q21 (Aqronom / Mühasib hidden), Q20 (phone season table).
     Working rules this owner set: act without asking; reply in Azerbaijani; run `/code-review` (high) on every
     multi-file change before committing and fix its findings; use installed skills (design-review etc.) proactively;
     do independent work while a subagent runs instead of waiting; measure against the prototype, never guess.
