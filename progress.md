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

## RESUME HERE (next session)

Do next, in order:

1. DONE in commit "wip: registry views": PartyDetailDialog, DeletePartyDialog, RegistrySectionSelect, PartiesView, RegistryPage (was: handle
   422 rule 3.10.5-balance), RegistrySectionSelect (mobile "Bölmə" select), PartiesView (PageHeader + count,
   all-farms notice, VIEWER read-only banner, SearchInput bound to ?q= with useDebouncedValue 300ms, states:
   ListSkeleton / ErrorState / EmptyState / noMatches, table md+ and cards below md, load more), export
   PartiesView from features/registry/index.ts; pages/RegistryPage.tsx reads :tab via partyTypeFromSegment.
2. src/app/router.tsx (createBrowserRouter: /login, /forgot-password lazy; AppLayout with errorElement
   RouteErrorBoundary; module placeholders wrapped in RequireModule; registry -> redirect to customers,
   registry/:tab -> lazy RegistryPage; * -> NotFound), src/app/App.tsx (QueryClientProvider, Toaster,
   RouterProvider; configureApiAuth(createSessionBridge(() => { queryClient.clear(); router.navigate(login) }))),
   src/main.tsx (initI18n(useLanguageStore.getState().language); if env.isApiMocking await worker.start()).
   Delete src/app/App.test.tsx placeholder and replace with real tests.
3. Tests: Switch/ConfirmDialog primitives, permissions (nav per role, landing), login flow with MSW
   (invalid credentials banner, role redirect), registry (list renders, create, duplicate name 422 shown on
   name field, delete blocked, VIEWER has no write buttons).
4. Visual check in Chrome (allowed by .claude/settings.local.json) at 1280px and 390px against prototype.
5. Phases 2 (docs), 7 (Playwright), 8 (frontend wiki), 9 (MORNING_QUESTIONS.md) of task_plan.md.
   Decisions/questions collected so far are in findings.md (move to MORNING_QUESTIONS.md in phase 9), plus:
   alert count endpoint (AN-6), party balance field (AN-2), all-farms party list (AN-5), import/export deferred,
   mobile active switch added to cards (prototype gap G-25).
