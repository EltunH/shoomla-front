# Progress

## 2026-10-26

- Phase 0 complete: sources read, plan written, prototype analysis delegated (docs/design/*).
- Phase 1 complete (commit f18ab63): Vite 8 + React 19 + TS 6.0 strict, Tailwind 4, ESLint 9 + boundaries
  (deep-import and shared->feature violations verified to fail), Prettier, husky + lint-staged, Vitest + MSW.
- Phases 3-5 partly done (WIP commit "wip: shared ui, api client, i18n, auth core"):
  tokens in src/app/styles.css, shared/ui primitives, shared/api (apiClient, ApiError, envelope, queryClient),
  shared/i18n (az/en, 163 keys, parity script), shared/lib/format, features/auth core (no UI yet).
- Gate at WIP commit: typecheck ok, lint ok, 15 tests passed, build ok, i18n parity ok.

## RESUME HERE (next session)

Do next, in order:

1. src/shared/i18n: replace validation.minLength/maxLength with fixed-count keys (e.g. validation.nameTooShort)
   and add a typed `isValidationKey` helper so zod messages (i18n keys) are translated without `as` casts.
2. eslint.config.js: add element `{ type: 'mocks', pattern: 'src/mocks' }` allowed -> shared + feature entry.
3. features/auth UI: AuthLayout (split, brand gradient, src/shared/assets/brand logos), LoginForm (remember-me),
   ForgotPasswordForm + sent step, RequireAuth, RequireModule; index.ts public API.
4. features/farm-scope: persisted selected farm store, useSelectedFarm, FarmSwitcher (Radix DropdownMenu),
   useTerm (GET /v1/farm-settings).
5. src/mocks: db + handlers for auth (demo users per role, password demo1234), farms (f1 Quba Bağı, f2 Şamaxı
   Bağı), farm-settings, parties (fixtures in docs/design/REGISTRY_SPEC.md section 6); browser.ts started from
   main.tsx when env.isApiMocking.
6. app shell: router (lazy pages), AppLayout (sidebar 236px, top bar 60px, mobile drawer < 820px), nav from
   permissions.ts, language toggle, logout, RouteErrorBoundary; pages/ for login, forgot, registry, placeholder,
   not found.
7. Phase 6 Registry (spec docs/design/REGISTRY_SPEC.md), then phases 2, 7, 8, 9 of task_plan.md.
   Decisions/questions collected so far are in findings.md (move to MORNING_QUESTIONS.md in phase 9):
   TS 6 not 7, ESLint 9 not 10, @hookform/resolvers 5.9 (6.0 ERESOLVE), tokens in memory, modal vs drawer for
   registry form, 6 backend roles vs 4 in prompt, MANAGER nav = OWNER, Aqronom landing (prototype: Bağlar,
   backend spec: Aqronomluq), remember-me (backend has it, prototype not), EN copy written by Claude (prototype has
   no EN dictionary), all-farms party list not supported by backend (G-10), registry import/export deferred.
