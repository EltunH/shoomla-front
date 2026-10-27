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

## RESUME HERE (next session)

1. Continue the morning questions one by one: Q5 (hosting / remote), Q6, Q7, Q9-Q16 in MORNING_QUESTIONS.md.
2. Orchards & Land iteration 2: tenure (LAND_SPEC 7.2) - lease card, wizard tenure fields, landowner picker.
3. Next module after land: Plantings (needs land) or Machinery (small gap) - decide with the gap report.
