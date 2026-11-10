# Architecture

## Overview

Vite single-page app for a logged-in internal tool (no SEO, ADR 0001). React 19 function components, TypeScript strict,
Tailwind CSS 4 with tokens from the prototype, Radix primitives wrapped in `shared/ui`.

```
main.tsx  -> init i18n -> start MSW (if VITE_API_MOCKING) -> import App
App.tsx   -> QueryClientProvider + RouterProvider + Toaster; wires apiClient auth to the session store
router    -> /login, /forgot-password (lazy) | AppLayout (RequireAuth) -> module routes (RequireModule per role)
```

## Layers and import direction

`app -> pages -> features -> shared`, enforced by `eslint-plugin-boundaries` (run inside Oxlint, ADR 0007). A feature is imported only through its
`index.ts`. `mocks/` (MSW) may import feature entries and `shared`; `test/` may import anything.

| Folder                | Holds                                                                                                                | Example                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `src/app`             | providers, router, layout (TopBar, SidebarNav, mobile drawer), error boundary, global CSS + tokens                   | `router.tsx`                |
| `src/pages`           | thin route components that compose features                                                                          | `RegistryPage.tsx`          |
| `src/features/<name>` | one per product module: `api/` hooks + keys, `components/`, `hooks/`, `store/`, `schemas.ts`, `types.ts`, `index.ts` | `features/registry`         |
| `src/shared`          | `ui` primitives, `api` client, `lib` formatters, `i18n`, `config` (env, routes), generic `hooks`                     | `shared/api/apiClient.ts`   |
| `src/mocks`           | MSW handlers + fixtures = the mock backend, used in dev and tests                                                    | `mocks/handlers/parties.ts` |

## State

| Kind                    | Tool                    | Where                                                                           |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------- |
| Server data             | TanStack Query          | `features/*/api`, query key factories, farm id is part of every farm-scoped key |
| Session (tokens)        | Zustand, memory only    | `features/auth/store/useSessionStore.ts` (ADR 0004)                             |
| Selected orchard        | Zustand + persist       | `features/farm-scope/store/useFarmScopeStore.ts`                                |
| Language                | Zustand + persist       | `shared/i18n/useLanguageStore.ts`                                               |
| Filters / search / tabs | URL                     | `?q=` in the registry, `:tab` path segment                                      |
| Dialogs inside a screen | `useReducer`/`useState` | `features/registry/hooks/usePartyDialogs.ts`                                    |

## Data layer

- `shared/api/apiClient.ts` is the only HTTP entry: base URL from `shared/config/env.ts`, `/v1` prefix, bearer token,
  one refresh-and-retry on 401, response envelope `{data, meta}` / `{error}` unwrapped and validated with Zod,
  every failure normalized into `ApiError` (`code`, `status`, `rule`, `field`).
- Contract source until `openapi.json` arrives: each feature's `schemas.ts` (Zod, built from backend `CONVENTIONS.md`
  and module specs). Swap plan: generate types with openapi-typescript, keep Zod only for form input (ADR 0003).
- Money arrives as integer qepik and is formatted by `shared/lib/format.ts` (`Intl`, `az-AZ`). No arithmetic on
  business values in the frontend (ADR 0002).
- Missing backend fields/endpoints are mocked in MSW, marked in the schema, and listed in `docs/API_NEEDS.md`.

## Roles

`features/auth/permissions.ts` holds the prototype's default role matrix (UX only): it filters nav items, guards routes
(`RequireModule`) and picks the landing module. Write buttons per feature (`features/registry/permissions.ts`) follow
backend RBAC. The backend answers 403 regardless.

## Responsive

Mobile-first. One breakpoint matters: `md` = 820px (prototype `vw < 820`), set in `src/app/styles.css`. Below it: top
bar with menu button, off-canvas nav (`AppLayout` `MobileNav`), card lists instead of tables, full-screen dialogs.

## Testing

- Vitest + RTL + MSW node server (`src/test/server.ts`) against the same handlers as the browser.
- `src/test/renderApp.tsx` renders the real route tree on a memory router; `signInAs(email)` starts a mock session.
- Playwright (`e2e/`) runs the key flow on desktop and phone viewports against the dev server.

## Decisions

See `docs/adr/`.
