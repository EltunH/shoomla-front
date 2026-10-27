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

## RESUME HERE (next session)

Owner rule (2026-10-27): the UI must look exactly like the rendered prototype. Do not design from text specs.
How: serve the export read-only, `python -I -m http.server 8090 --bind 127.0.0.1 --directory
"C:/Users/user/Desktop/Layihə analizi və hesabat"`, open `http://127.0.0.1:8090/agri%20FMS.dc.html` in Playwright
(login button is prefilled), compare with the app (`npm run dev`, 5173) at 1280px and 390px, read sizes with
`browser_evaluate` computed styles and the prototype's own markup/CSS (grep the html). The claude.ai design link
freezes the browser tab; the local export (2026-10-26) is the source.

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
4. Next (default told to the owner 2026-10-27): Plantings iteration 2 per PLANTINGS_SPEC 8.2 - «Sezonlar» panel
   (close / reopen / date PATCH, Sahib only, maya per variety from GET /v1/finance/maya), NEW mode once the sapling
   stock read is settled (AN-32), replant / fill from the Tarixçə loss list, loss cancel (P-27). Machinery only if
   the owner says so. Owner answers 2026-10-27: Q18 wait for the backend guard (delete stays disabled), Q19 accountant stays hidden.
   Working rules this owner set: act without asking; reply in Azerbaijani; run `/code-review` (high) on every
   multi-file change before committing and fix its findings; use installed skills (design-review etc.) proactively;
   do independent work while a subagent runs instead of waiting; measure against the prototype, never guess.
