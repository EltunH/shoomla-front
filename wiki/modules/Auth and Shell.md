---
type: module
updated: 2026-12-24
tags: [module, auth, shell, farm-scope, routing]
---
# Auth and Shell

> **A3-rest AR-28 (2026-11-08): sign-in of a role without any module.** Inventory `docs/inventory/auth-no-module.md`
> (2 rounds + closeout, `60c115a`): the prototype's green toast ««{role}» roluna hələ heç bir modul icazəsi verilməyib —
> Sahib matrisdə açmalıdır.», no session (the local session ends at once), the login form locked while the logout runs
> (`useIsLoggingOut`, global). Owner Q62 (toast on the login screen, role label); AN-148 (sign-in audit rows).

Sign-in, session, role gating, orchard selection and the app frame (top bar, sidebar, mobile menu, routes, error
pages) that every module renders inside. Built in phase 5 (repo commit 635ab82), cookie session in 1968385 and
7a487ad, aligned with the prototype in phase 12. Status row in [[Module Status]]; role rules in
[[Roles and Permissions]]; decisions in [[Decision Log]] and [[ADR Index]].

Backend spec: `C:\Users\user\Desktop\Layihə analizi və hesabat\uploads\agri\texniki-hesabat\03-modullar\3.01-auth.md`.
Product: `C:\Users\user\Desktop\Layihə analizi və hesabat\wiki\` (Users and Roles, Terminology Config).

## Backend sync (Phase BS, 2026-12-24)

Source: repo `docs/backend/sync-2026-12/a1.md`, `a4.md` (search), `bs6-security.md`. Wins over older lines of this page where they differ.

- The cookie session works on the real backend, a reload keeps it. Access token 1 h, idle limit 8 h (checked at refresh).
- Refresh answers 401 `REFRESH_RETRY` when several tabs use one token: wait `Retry-After`, at most 3 attempts. Network,
  429 or 5xx during a refresh keeps the session; 403 `3.1-suspended` goes to sign-in with the reason.
- Money is the `/me` toggle `finance.SEE_MONEY` alone, whatever the Finance level. Hidden money keys are left out of the
  answer, never null or 0: optional in the schema, «—» on screen.
- A level raised to «Baxır» gives no write (`allowsOn`). `VOID_LAKES` is on by default for Sahib, Menecer and Operator.
- Header search: `partyName` may be missing (a salary, for a reader without salaries); at most 100 characters.
- Login, refresh and logout are taken only from the `APP_PUBLIC_URL` origin (403 `3.1-origin`).
- Not seen live: the 8 h idle end, a real invite or reset mail (BI-6: the backend does not say when a mail failed).

## Sidebar groups (Phase LT1, 2026-12-20, `09eeaa00`)

Owner decision: the dashboard first without a head, then «Təsərrüfat» (orchards, plantings, fieldWork, agronomy,
irrigation, machinery), «Pul və anbar» (finance, materials), «Sistem» (registry, alerts, audit); heads use the Registry
sub-nav head style, hide on the collapsed rail and when the role sees none of the group's modules; a 3px `brand-600`
side bar on the active item; no counter on «Xəbərdarlıqlar». `MODULES` order stays (it orders the permission columns);
the sidebar reads `NAV_GROUPS` (`src/app/layout/navItems.ts`). Two «Sistem» heads when Reyestr is open: Q751 (default
a). Gate `docs/inventory/gates/lt-group.md` pass.

## File map

| Area | Path (repo `C:\Users\user\Desktop\Shoomla Front\`) |
|---|---|
| Auth feature barrel | `src/features/auth/index.ts` |
| Contract (Zod) | `src/features/auth/schemas.ts`, types `src/features/auth/types.ts` |
| API + query keys | `src/features/auth/api/authApi.ts` (`authKeys`), `useLoginMutation.ts`, `useLogoutMutation.ts`, `useMeQuery.ts`, `useForgotPasswordMutation.ts` |
| Session store | `src/features/auth/store/useSessionStore.ts` |
| Restore / refresh bridge | `src/features/auth/sessionBridge.ts` |
| Role matrix | `src/features/auth/permissions.ts` |
| Screens | `src/features/auth/components/AuthLayout.tsx`, `LoginForm.tsx`, `ForgotPasswordFlow.tsx` |
| Guards | `src/features/auth/components/RequireAuth.tsx`, `RequireModule.tsx`, hook `hooks/useCurrentUser.ts` |
| Orchard scope | `src/features/farm-scope/` (`store/useFarmScopeStore.ts`, `hooks/useSelectedFarm.ts`, `hooks/useTerm.ts`, `api/farmSettings.ts`, `components/FarmSwitcher.tsx`) |
| App wiring | `src/main.tsx`, `src/app/App.tsx`, `src/app/router.tsx`, `src/app/RouteErrorBoundary.tsx` |
| Layout | `src/app/layout/AppLayout.tsx`, `TopBar.tsx`, `SidebarNav.tsx`, `navItems.ts`, `useNavStore.ts` |
| Pages | `src/pages/LoginPage.tsx`, `ForgotPasswordPage.tsx`, `NotFoundPage.tsx`, `ModulePlaceholderPage.tsx` |
| Paths | `src/shared/config/routes.ts` (`MODULES`, `MODULE_PATHS`, `PARTY_TABS`, `ROUTES`) |
| HTTP client | `src/shared/api/apiClient.ts`, `ApiError.ts`, `envelope.ts`, `errorMessage.ts`, `queryClient.ts` |
| Mock backend | `src/mocks/session.ts`, `src/mocks/handlers/auth.ts`, `src/mocks/handlers/farmSettings.ts`, `src/mocks/fixtures.ts` (`USERS`, `FARMS`, `FARM_SETTINGS`, `MOCK_PASSWORD`) |
| Tests | `src/test/auth.test.tsx`, helpers `src/test/renderApp.tsx` (`renderApp`, `signInAs`) |

Source: the paths above.

## Demo logins (mock only)

Password `demo1234` (`MOCK_PASSWORD`) for every user. Domain `@shoomla.az`.

| E-mail | Name | Role | Farm scope | Lands on |
|---|---|---|---|---|
| `sahib@shoomla.az` | Elçin Şəfa | OWNER (Sahib) | all (`farmIds: []`) | `/` dashboard |
| `muhasib@shoomla.az` | Leyla Məmmədova | ACCOUNTANT (Mühasib) | all | `/` dashboard |
| `menecer@shoomla.az` | Tural Quliyev | MANAGER (Menecer) | all | `/` dashboard |
| `aqronom@shoomla.az` | Zaur Əliyev | AGRONOMIST (Aqronom) | all | `/orchards` |
| `operator@shoomla.az` | Rəşad Hüseynov | OPERATOR | `['f1']` only | `/field-work` |
| `baxis@shoomla.az` | Nigar Həsənova | VIEWER (Baxış) | all | `/` dashboard |

Farms: `f1` «Quba Bağı», `f2` «Şamaxı Bağı», both ACTIVE. The Operator is the only scoped user, so it is the only one
without «Bütün bağlar». Landing column is derived from `landingModule()` (see Roles below), not from a test for every
role: only Owner and Operator landing are tested.

Source: `src/mocks/fixtures.ts`, repo `CLAUDE.md`, `src/features/auth/permissions.ts`.

## Screens

### Login `/login`
- `AuthLayout`: on desktop (md+) a two-column grid `1.1fr / 1fr`; left a green gradient brand panel with the logo,
  headline «Bağ və üzümlüyü tək sistemdə idarə edin.», text «Çox-bağ, tək təşkilat. Torpaq → əkmə → əməliyyat →
  mənfəət.» and the line «12 modul · AZ / EN»; on phones only a slim brand bar with the logo. Right column: max 380px,
  language toggle top right, footer «© {year} Shoomla».
- `LoginForm`: title «Daxil olun», subtitle «Hesabınıza giriş edin»; fields «E-poçt» (placeholder «ad@sirket.az»,
  `autocomplete=username`) and «Parol»; link «Parolu unutmusunuz?» to `/forgot-password`; button «Daxil ol»
  (disabled + `aria-busy` while pending). No «remember me» control: the prototype has none, `rememberMe: true` is sent.
- Error banner (danger `Callout` above the fields): HTTP 401 always shows the one generic «E-poçt və ya parol
  yanlışdır.» (backend never says which part was wrong, 3.01 3.1.4 q1); anything else goes through `errorMessageKey()`,
  so 429 `RATE_LIMITED` shows «Çox sayda cəhd — bir az sonra yenidən yoxlayın.», no network «Serverə qoşulmaq olmadı.
  İnternet bağlantısını yoxlayın.».
- Spacing measured on the prototype (P:105-121): header 28px, fields 16px, link row 14px, button 22px.
- A visitor who already has a session when `/login` mounts is redirected to `/`.

### Forgot password `/forgot-password`
- Form: «Girişə qayıt» link, title «Parolu bərpa et», text «E-poçt ünvanınızı daxil edin — bərpa linkini
  göndərəcəyik.», field «E-poçt», button «Bərpa linki göndər». Error banner via `errorMessageKey()`.
- On success the «sent» state: mail icon tile, «E-poçt göndərildi», «Bərpa linki **{email}** ünvanına göndərildi.
  Gələnlər qutunuzu yoxlayın.», button «Girişə qayıt», line «Link gəlmədi? Yenidən göndər» (resend = same request).
  Shown whatever the backend knows about the address: the response is identical by design (enumeration protection,
  3.01 3.1.4 q7).

### Password-set page `/parol-teyin-et?token=` (BW6, 2026-11-20)
- The target of the invite and the reset mail (`account-mail.service.ts:49`, owner Q457 a); public route outside
  `AppLayout`, so a signed-in visitor sees it too. One neutral page for both (Q473 a): «Girişə qayıt», title «Yeni parol
  təyin edin», text, «Yeni parol» (hint «Ən azı 8 simvol», Q474 a) + «Parolu təkrarla» (Q477 a, never sent), button
  «Parolu təyin et» (busy while the request runs). The forgot screen's frame and spacing (18 / 6 / 49 / 22px measured).
- `POST /v1/auth/reset-password {token, password}` (`ApiBody` of the openapi contract), `skipAuth`: a refused link
  never starts a refresh or a sign-out. 200 → tile «Parol təyin edildi» + «Daxil ol» (`/login`, replace; Q475 a), no
  session (the backend revokes them). 401, a missing or an empty token → one tile «Link etibarsızdır və ya vaxtı keçib»
  with «Yeni bərpa linki istə» (`/forgot-password`) and «Girişə qayıt» (Q476 a). 422 `details.requirements` → each
  requirement in its own words under «Yeni parol» (length, 72 bytes, letter, digit; an unknown one «Parol qəbul
  edilmədi — başqa parol yazın.»); 429 / network / 500 in the danger callout.
- Mock: seeded links `demo-invite-aysel` (72 h), `demo-reset-sahib` (1 h), `demo-expired`; a success sets the
  account's own password (`AccountMeta.password`), accepts the invite and revokes the user's sessions.
  Tests `src/test/authSetPasswordBw6.test.tsx`; live run `scripts/parity/s3-bw/bw6-app.mjs`.

### App frame (every signed-in route)
- `AppLayout` = `RequireAuth` around `Shell`: sticky 60px `TopBar`, desktop sidebar (236px, or 64px icon rail when
  collapsed), `<main>` with `Suspense` + `ListSkeleton`, and `MobileNav`.
- `TopBar` left to right: menu button (phones only) / panel toggle + logo in a fixed 212px block (desktop), square
  brand mark (phones), `FarmSwitcher`, global search «Axtarış: müştəri, kvartal, sənəd №…» (built in AU5 against the
  mock, hidden below 820 px; see «Global search (AU5)» below; was disabled inside [[ComingSoon]] under Q17), spacer,
  language toggle, alerts bell, user chip (initials avatar;
  name and role label visible from `xl`; full text in a `title` and for screen readers).
- Alerts bell: shown only when the role can see `alerts` and is not AGRONOMIST (prototype L16667). The count badge is a
  grey «–» placeholder with title «Tezliklə» until AN-6.
- `SidebarNav`: flat module list filtered by `canSee(role, module)`, icons from `navItems.ts` (lucide, same as the
  prototype). Labels: «İdarə paneli», «Bağlar & Torpaq», «Əkmələr & Mövsümlər», «Sahə işləri», «Materiallar &
  Anbar», «Maliyyə», «Aqronomluq», «Suvarma & Göllər», «Texnika», «Reyestr», «Xəbərdarlıqlar», «Audit jurnalı».
  Reyestr has a chevron button («Reyestr bölmələri») that folds a sub-list with the group heading «Tərəflər» and the
  three party tabs; the sub-list is open by default on `/registry/*`. Bottom: divider and «Çıxış» (logout).
- Desktop collapse: the panel toggle («Menyunu yığ» / «Menyunu aç») shrinks the sidebar to an icon rail; labels move
  to `title` / `aria-label`, Registry sub-items are hidden. Persisted in localStorage `shoomla.nav` (the prototype
  does not store it, P:6955; owner Q107 open, default a applied: keep).
- F-B12-5 (2026-11-13, inventory `docs/inventory/shell-narrow.md`, closeout
  `docs/inventory/gates/shell-narrow.closeout.md`, tests `src/test/shellTopBar.test.tsx`): the shell is a phone only
  below 820 (P:8519, Tailwind `md`); at 820-959 it is the desktop shell, sidebar 236 or 64, equal to the prototype.
  Rail rows, «Çıxış» too, keep `px-3` when collapsed (row 39 × 39 at x 12, icon x 24, P:8606, P:254); «Çıxış» has the
  green nav hover (P:31). The aside animates its width (`transition-[width] duration-[180ms] ease-[ease]`, P:8546)
  and clips sideways (`overflow-x-hidden`); nav labels are `overflow-hidden whitespace-nowrap` (P:8607), so rows
  stay 39 while it runs (gate G-9: without it the labels wrapped and the nav jumped).
  Top bar: the avatar group has `ps-1.5` (P:230, the bell ends 22px before the avatar); the phone logo mark is
  30px with `ms-1` (P:171, P:8538, farm button at x 92). The device toggle is not built (AR-27), so the search box
  is wider than the prototype's above 1024 px. Below about 888 px the row can be too short: the bell shrinks to 20
  and a long orchard name makes the page scroll sideways, as the prototype page does at 820-907 (owner Q106 open,
  default a applied). Toggle hover keeps the app `IconButton` style ([[Design System]]).
- Parity scripts: a helper that opens the phone menu must branch at 820, not 960; `protoNav`
  (`scripts/parity/a3-pl/gate/h.mjs`) and every saved script do since 2026-11-13. Live scripts of the shell:
  `scripts/parity/s3-b12/shell-narrow.mjs`, `topbar-items.mjs`, `gate2-narrow-sidebar.mjs`,
  `gate2-narrow-expand-rows.mjs`, `gate2-narrow-header-fit.mjs`.
- `MobileNav` (below 820px, ADR 0006): Radix Dialog, overlay and a 264px panel starting under the 60px header, no close
  row, closes on every navigation.
- `RouteErrorBoundary`: «Gözlənilməz xəta» / «Səhifə açılarkən xəta baş verdi. Səhifəni yeniləyin; təkrarlansa,
  Sahibə xəbər verin.» + «Səhifəni yenilə»; logs the error to the console.
- `NotFoundPage` (`*` inside the layout, so it needs a session): «Səhifə tapılmadı» + «Ana səhifəyə qayıt».
- `ModulePlaceholderPage` for modules not built: page header with the nav label and an empty state «Bu modul növbəti
  mərhələdə qurulacaq.».

Source: `src/features/auth/components/*.tsx`, `src/pages/*.tsx`, `src/app/layout/*.tsx`, `src/app/RouteErrorBoundary.tsx`,
`src/shared/i18n/locales/az.json` (`auth.*`, `shell.*`, `common.boundary`, `common.notFoundPage`),
`docs/design/VISUAL_DIFF.md`.

## Routes and guards

| Path | Element | Guard |
|---|---|---|
| `/login` | `LoginPage` (lazy) | none |
| `/forgot-password` | `ForgotPasswordPage` (lazy) | none |
| layout route | `AppLayout` | `RequireAuth` |
| `/registry` | redirect to `/registry/customers` | - |
| `/registry/:tab` | `RegistryPage` (lazy) | `RequireModule registry` |
| `/orchards`, `/orchards/:parcelId` | `OrchardsPage`, `ParcelPage` (lazy) | `RequireModule orchards` |
| `/plantings` | `PlantingsPage` (lazy) | `RequireModule plantings` |
| `/field-work` | `FieldWorkPage` (lazy) | `RequireModule fieldWork` |
| `/`, `/materials`, `/finance`, `/agronomy`, `/irrigation`, `/machinery`, `/alerts`, `/audit` | `ModulePlaceholderPage` | `RequireModule <module>` |
| `*` | `NotFoundPage` | `RequireAuth` (inside layout) |

- Built modules are listed in `BUILT_MODULES` in `router.tsx` (`orchards`, `plantings`, `fieldWork`, `registry`);
  every other `MODULES` entry gets a placeholder route automatically. Adding a module = add it to that set and add a
  `moduleRoute(...)` with a lazy page import.
- Lazy routes carry `hydrateFallbackElement` = `ListSkeleton`. Each top-level route has `errorElement`
  `RouteErrorBoundary`.
- `RequireAuth`: no access token -> `<Navigate to="/login" replace state={{ from: pathname }}>` (only the pathname is
  kept, not the query string); `/auth/me` pending -> `ListSkeleton rows=6`; error -> `ErrorState` with retry.
- `RequireModule`: `canSee(role, module)` or redirect to the role's landing module; renders nothing when there is no
  landing module or the landing module is the one denied. UX only: the backend still answers 403.
- Every path string lives in `src/shared/config/routes.ts`; components never spell a path.

Source: `src/app/router.tsx`, `src/features/auth/components/RequireAuth.tsx`, `RequireModule.tsx`,
`src/shared/config/routes.ts`.

## Session lifecycle (ADR 0004)

- **Storage:** access token in memory only (`useSessionStore`, Zustand, not persisted). Refresh token in an httpOnly,
  Secure, SameSite cookie that JavaScript never sees (owner decision Q1, 2026-10-27). No token is ever written to
  localStorage.
- **Start-up:** `main.tsx` initialises i18n, starts MSW when `VITE_API_MOCKING=true`, imports `App`, then awaits
  `restoreSession()` **before the first render**: if the signed-out marker is not set it calls
  `POST /v1/auth/refresh` with credentials; success starts a session, so a reload keeps the user signed in.
- **Login** (`useLoginMutation`): `queryClient.clear()` (nothing of a previous user survives) -> `POST /auth/login` ->
  clear the signed-out marker -> `startSession(accessToken)` -> `GET /auth/me` -> seed the `['auth','me']` cache ->
  `LoginPage` navigates to `location.state.from` or the landing module.
- **Expiry:** `apiClient` on any 401 (not for `skipAuth` calls) runs one shared refresh (`refreshOnce`, concurrent 401s
  share the promise) and retries the request once. If the refresh is refused: `endSession()`, `queryClient.clear()`,
  navigate to `/login` (replace); a network error, 429 or 5xx keeps the session (2026-12-24). Wired in `App.tsx` through `configureApiAuth(createSessionBridge(...))`.
- **Late responses:** the store has an `epoch` bumped on every start / end; a refresh that resolves after a logout or
  a new login is ignored.
- **Logout** (`useLogoutMutation`): sets localStorage `shoomla.signed-out` first, calls `POST /auth/logout` (cookie
  only, no bearer, so it works with an expired access token), then always `endSession()` + `queryClient.clear()` and
  navigates to `/login`, even if the request failed. The marker stops `restoreSession()` from reviving a session
  whose cookie the server did not clear; the next successful login clears it.
- **Query defaults** (`createQueryClient`): retry only `NETWORK` / `UNAVAILABLE`, at most 2; `staleTime` 30 s;
  no refetch on window focus; mutations never retry.

Source: `docs/adr/0004-tokens-in-memory.md`, `src/main.tsx`, `src/app/App.tsx`, `src/features/auth/sessionBridge.ts`,
`src/features/auth/store/useSessionStore.ts`, `src/features/auth/api/*.ts`, `src/shared/api/apiClient.ts`,
`src/shared/api/queryClient.ts`, `MORNING_QUESTIONS.md` Q1.

## Endpoints and shapes

All under `/v1`, envelope `{data, meta}` / `{error: {code, message, details?, requestId?, rule?}}` (CONVENTIONS
K-10). Field names marked (inferred) in `schemas.ts` must be checked against `openapi.json` (AN-0).

| Call | Request | Response `data` | Notes |
|---|---|---|---|
| `POST /auth/login` | `{email, password, rememberMe}` | `{accessToken}` | `skipAuth`, `withCredentials`; sets the refresh cookie |
| `POST /auth/refresh` | no body | `{accessToken}` | cookie only; rotates the cookie |
| `POST /auth/logout` | no body | none (204) | cookie only, idempotent |
| `POST /auth/forgot-password` | `{email}` | none (204) | same answer for any address |
| `GET /auth/me` | bearer | `{id, name, email, role, farmIds: string[], farms: [{id, name, status: ACTIVE\|ARCHIVED}]}` | `farmIds` (inferred) empty = every farm of the organisation |
| `GET /farm-settings?farmId=` | bearer | `{terminologyL2: string\|null, terminologyL3: string\|null}` | (inferred) names from `terminology_l2/l3` |

`role` enum: `OWNER, ACCOUNTANT, MANAGER, AGRONOMIST, OPERATOR, VIEWER`. Form schemas: `loginFormSchema` (email
must be an e-mail -> «E-poçt ünvanı düzgün deyil»; password required -> «Bu sahə məcburidir»; `rememberMe` boolean),
`forgotPasswordFormSchema` (email). Credential checks are the backend's only.

Error-code to message mapping shared by every module (`errorMessageKey`): NETWORK, UNAVAILABLE, FORBIDDEN and
FORBIDDEN_SCOPE (same text «Bu əməliyyat üçün icazəniz yoxdur.»), NOT_FOUND «Qeyd tapılmadı.», STALE_UPDATE «Qeyd
başqa istifadəçi tərəfindən dəyişdirilib — siyahını yeniləyib yenidən cəhd edin.», RATE_LIMITED, LOCKED «Bu dövr
bağlanıb — dəyişiklik edilə bilməz.», UNAUTHORIZED «Sessiyanın vaxtı bitdi — yenidən daxil olun.», everything else
«Xəta baş verdi. Yenidən cəhd edin.». Unknown backend codes parse to `UNKNOWN`; a response that fails its Zod schema
throws `CONTRACT` and logs to the console.

Source: `src/features/auth/schemas.ts`, `src/features/auth/api/authApi.ts`, `src/features/farm-scope/api/farmSettings.ts`,
`src/shared/api/errorMessage.ts`, `src/shared/api/ApiError.ts`, `src/shared/api/envelope.ts`, `docs/API_NEEDS.md` AN-0, AN-1.

## Roles: module matrix and landing

`permissions.ts` is UX only (which nav items and pages exist for a role); the backend enforces every permission.
Matrix from the prototype default `_rolePermDefault`; MANAGER has no prototype row and mirrors OWNER (owner Q3,
2026-10-27); VIEWER row invented as «view everything». Per-feature write rules live in each feature's
`permissions.ts` and follow backend RBAC (for example MANAGER cannot delete parties).

| Module | OWNER | MANAGER | ACCOUNTANT | AGRONOMIST | OPERATOR | VIEWER |
|---|---|---|---|---|---|---|
| dashboard | full | full | view | none | none | view |
| orchards | full | full | view | view | none | view |
| plantings | full | full | none | none | none | view |
| fieldWork | full | full | none | none | full | view |
| materials | full | full | view | none | full | view |
| finance | full | full | full | none | none | view |
| agronomy | full | full | none | full | none | view |
| irrigation | full | full | none | view | full | view |
| machinery | full | full | view | none | none | view |
| registry | full | full | view | none | none | view |
| alerts | full | full | view | view | none | view |
| audit | full | full | view | none | none | view |

- `fieldWork` none for AGRONOMIST: backend gives the Aqronom no field-work read (D26 item 6), owner question Q21.
- `landingModule(role)`: OWNER -> dashboard; every other role -> first module in `MODULES` order it can see
  (prototype L16516). Result: MANAGER, ACCOUNTANT, VIEWER -> `/`, AGRONOMIST -> `/orchards`, OPERATOR -> `/field-work`.
- Deviation to know: the backend notes in `findings.md` say Aqronom should land on Aqronomluq; the code lands it on
  the first visible module (Bağlar & Torpaq). Not decided by the owner; not covered by a test.
- `view` level shows the shared banner «Bu modulda rolunuz yalnız baxışdır — yazı düymələri gizlədilib. Dəyişiklik
  lazımdırsa Sahibə müraciət edin.» on module pages that check it (Registry, Land).
- Long term the UI should read effective permissions from the API (AN-12) instead of this copied matrix.

Source: `src/features/auth/permissions.ts`, `src/shared/config/routes.ts`, `findings.md` (Login errors line),
`MORNING_QUESTIONS.md` Q3, Q8, Q21.

## Orchard scope (farm-scope feature)

- `useSelectedFarm()` returns `{farms, farm, farmId, isAllFarms, canSelectAll, select}`. `farm === null` means
  «Bütün bağlar» (all orchards). `canSelectAll` only when `/auth/me` `farmIds` is empty.
- Stored choice: localStorage `shoomla.farm-scope` (Zustand persist, a UI preference, not a permission: the backend
  scopes every request and answers `FORBIDDEN_SCOPE`). Default after sign-in, and fallback for a stale or out-of-scope
  stored id: the first ACTIVE farm, not «all» (prototype L6868).
- `FarmSwitcher` (top bar, Radix DropdownMenu, 248px): option «Bütün bağlar» with kind «Təşkilat» (only when
  `canSelectAll`), then one option per farm with kind «Bağ» or «arxiv» (ARCHIVED, muted dot). Trigger label truncates
  at 84px (phones) / 140px.
- Every feature puts `farmId` in its query keys, so switching orchard refetches instead of showing another farm's
  rows. Features show a notice instead of a list in all-orchards mode where the backend needs `farmId` (Registry
  AN-5, Land AN-22).
- `useTerm()` returns `{level2, level3}`: tenant names for land levels from `GET /farm-settings` of the selected farm,
  falling back to the i18n base names «Kvartal» / «Seksiya» while loading, when unnamed, or in all-orchards mode
  (query disabled). Mock: `f1` uses the defaults, `f2` uses «Parsel» / «Blok».
- «Yeni bağ» (create orchard from the switcher, LAND_SPEC F4 / L-41) is not built.
- Code says `farm`, UI copy says «bağ» / orchard (owner Q6).

Source: `src/features/farm-scope/**`, `src/mocks/fixtures.ts` (`FARM_SETTINGS`), `MORNING_QUESTIONS.md` Q6,
`docs/design/LAND_SPEC.md` section 7.2.

## Other local preferences

Language: localStorage `shoomla.language` (`useLanguageStore`), az is the default and the source locale. Nav collapse:
`shoomla.nav`. Orchard: `shoomla.farm-scope`. Signed-out marker: `shoomla.signed-out`. Nothing else of the session is
stored.

Source: `src/shared/i18n/useLanguageStore.ts`, `src/app/layout/useNavStore.ts`,
`src/features/farm-scope/store/useFarmScopeStore.ts`, `src/features/auth/sessionBridge.ts`.

## Mock behaviour

- The httpOnly cookie is emulated in **sessionStorage** key `shoomla.mock.refresh-cookie` (`{token, userId}`); only the
  mock handlers read it, the way only a server reads a real httpOnly cookie. It survives a reload like a session
  cookie and disappears when the tab closes.
- `issueSession(userId)` makes a `mock-access-<uuid>` token, stores it in `db.tokens`, rotates the cookie.
- Login: unknown e-mail and wrong password give the same 401 «Invalid credentials»; e-mail is trimmed and lowercased;
  missing fields -> 422. Refresh without a cookie -> 401 (the expected signed-out path on first load; e2e ignores that
  console line). Logout clears the cookie, 204. Forgot password always 204. `/auth/me` -> 401 without a valid bearer.
- `guard(request, roles)` gives every other mock handler 401 (no session) or 403 `FORBIDDEN` (role not allowed).
- `/farm-settings` -> 404 for an unknown farm.
- Swap for the real backend: `VITE_API_MOCKING=false` and `VITE_API_BASE_URL` (`.env.development` has
  `http://localhost:3000`, mocking on). The backend still has to ship AN-1 (cookie, CORS with credentials).

Source: `src/mocks/session.ts`, `src/mocks/handlers/auth.ts`, `src/mocks/handlers/farmSettings.ts`,
`src/shared/config/env.ts`, `.env.development`, `e2e/registry.spec.ts`.

## Decisions and scope cuts

- Cookie refresh instead of body tokens (Q1, ADR 0004): no readable token, session survives reloads.
- Six backend roles, MANAGER = OWNER for visibility (Q3).
- Mobile breakpoint 820px from the prototype, not 480px (ADR 0006, `findings.md`).
- Registry tab list lives in `shared/config/routes.ts`, not in the registry feature, so the sidebar does not pull
  registry code into the eager shell chunk (fix c5e209b; registry is a lazy chunk).
- Elements without a backend are visible but disabled with «Tezliklə» (owner Q17): bell count. The global search
  left this list in AU5 (2026-12-02, Q421 b and the owner rule «frontend logic first»).
- Not built: «Yeni bağ», user / role management, effective permissions from the API (the password-set page: BW6).

Source: `docs/adr/0004-tokens-in-memory.md`, `docs/adr/0006-breakpoint-820.md`, `MORNING_QUESTIONS.md` (Known risks,
Q1, Q3, Q17), `findings.md`.

## Deviations from the prototype

| Prototype | App | Reason |
|---|---|---|
| desktop / phone preview toggle in the top bar | not shown | prototype-only tooling |
| «agri» brand tile | Shoomla logo | brief: logo from the export's `brend/` folder |
| bell with an unread count | grey «–» badge, «Tezliklə» | AN-6 |
| global search over the browser's own data | `GET /v1/search?q=` against the mock, every farm of the caller's scope (AU5) | AN-25, BR-89, Q433 c |
| no MANAGER role | MANAGER sees what OWNER sees | Q3 |
| 404 / placeholder pages | own pages | prototype builds every module |

Source: `docs/design/VISUAL_DIFF.md`, `src/app/layout/TopBar.tsx`.

## Open items

- AN-0, AN-1, AN-6, AN-12 and AN-25 are answered by the backend (2026-12-24, [[API Needs]]); open: BR-185, BR-159.
- Q21 Aqronom / Mühasib access to field work; Aqronom landing module (see Roles) - [[Open Questions]].

Source: `docs/API_NEEDS.md`, `MORNING_QUESTIONS.md`.

## Tests

`src/test/auth.test.tsx` (9 tests): unauthenticated visit goes to `/login`; wrong credentials show the one generic
banner; Owner lands on the dashboard; Operator lands on field work; the nav shows only the role's modules (Operator
has «Sahə işləri», not «Maliyyə» or «Reyestr»); a module outside the role redirects to the landing module; a reload
restores the session from the refresh cookie (`simulateReload()` = unmount + `endSession()`); after logout a reload
does not restore it; a failed logout request (503) still prevents the restore. Every e2e spec signs in through the real
login form; `e2e/registry.spec.ts` also reloads and checks the session survives with no console errors.

Helpers: `renderApp(path)` mounts the real route tree on a memory router with the same auth wiring as `App`;
`signInAs(email)` starts a mock session without the form.

Source: `src/test/auth.test.tsx`, `src/test/renderApp.tsx`, `e2e/registry.spec.ts`.

Related: [[Registry]], [[Orchards and Land]], [[Field]], [[Data States]], [[ComingSoon]], [[Code Conventions]],
[[index]].

- 2026-10-30: `RequireAuth` remembers the whole asked address (`pathname + search + hash`), so a shared link such as
  `/finance?tab=cash` opens that tab after sign-in (test in `src/test/auth.test.tsx`).

## Gate BG2 (Phase BG, 2026-12-02)

Report `docs/inventory/gates/bg2-auth-shell-settings.md` (round 1 40 min: 1 bug / 3 risk / 5 nit; round 2 `379e9ff`,
18 min), closeout `a4d6b60`, `Result: closed`.

- «Yeni bağ» name check (G-1, `452c42c`): a look-alike («Quba Bagi» beside «Quba Bağı») shows the amber note «Oxşar ad
  var: «Quba Bağı». Eyni şeydirsə, mövcudu istifadə edin.» and is created (Q435 a); the same name under the backend key
  (case and İ/I/ı only, «QUBA BAĞI») is the 422 «Bu adda bağ artıq var.» under the field (Q451 b); the key is per
  organisation. The fold lives in `src/shared/lib/nameKeys.ts`, shared with `SearchSelect` and
  `systemLabels.looksLike` (`7dd433b`); AN-155 names the backend key and `?similarTo=`.
- Archived farm (G-7, G-8, `5c70c14`): the salary start row is text without a month input, the mock refuses
  farm-settings writes there with 422 F09-1, and the settings page shows the shell's archived notice, not the role note.
- AU5 global search: the header box is still the disabled «Tezliklə» input; its inventory rows are `deferred` Q421
  (AN-25) and it is built next as `task_plan.md` BG2-follow (G-4, G-11).
- Q519 now reads the same updated «Tövsiyəm» b in `MORNING_QUESTIONS.md` and the owner file
  `docs/questions/open-2026-11-23.md` (G-9, G-10). Nits left: G-2, G-3, G-5, G-6.

## Global search (AU5, 2026-12-02)

Built against the mock (`f4b51017`, docs `8641465d`); the disabled `ComingSoon` box of Q17 is gone (Q421 b, owner rule
«frontend logic first»). Inventory `docs/inventory/drafts/shell-global-search-au5.md`, map
`wiki/prototype/Shell Logic.md` §4, prototype P:205-219, P:14323-14344, P:8539. Code
`src/features/search/` (`components/GlobalSearch.tsx`, `searchApi.ts`, `schemas.ts`), mock
`src/mocks/handlers/search.ts`, tests `src/test/au5GlobalSearch.test.tsx`.

- Request: the trimmed text from 2 characters after a pause sends `GET /v1/search?q=` with no `farmId`; shorter text
  opens no list. The backend matches (case, İ/I/ı and ə/e folded, Q434 a), orders by the prototype's sources (kvartals,
  plantings, materials, work entries, finance records, customers, suppliers), cuts at 8 and drops what the caller may
  not read (AN-25, BR-89). The app only words the rows from the hit fields, cuts `places` to two «+n» (P:14332-14338)
  and formats money / quantity / date.
- Scope (Q433 c, gate G-1): every farm of the caller's scope whatever the header farm; each row names its farm
  (`farmName`); a click on another farm's hit switches the header farm, then opens the screen. Built on Q433 a in
  `f4b51017`; round 1 found the owner file's Default / Tövsiyəm is c with a blank «Cavab:», so c since `515787d3`.
- Roles (Q432 a): each kind only from the farms where the role reads its module (Operator materials and work entries,
  Aqronom kvartals and work entries, Mühasib no work entry and no planting); the finance `amount` only with «Pul
  məbləğlərini görür» (R-63, Q488 a), else «—».
- Clicks: party → `/registry/customers`; kvartal → `/orchards/{id}`; sale / capex / kassa → `/finance?tab=…`;
  planting → `/plantings` with the sort in the list search; material → `/materials` with the group and the row open,
  the Anbar filters cleared (Q619 a, one row per farm); work entry → `/field-work` with the detail open. The box is
  emptied after a click.
- Keys: ArrowDown / ArrowUp mark rows, Enter opens, Escape closes and keeps the text, Tab and an outside click close
  (OQ-18 / OQ-24). One tinted row at a time (G-4); while the next answer is on its way the old rows are dimmed
  (`aria-busy`) and not clickable (G-3). A failed answer shows «Axtarış alınmadı» in the list, no toast (Q618 a).
- Gate `docs/inventory/gates/au5-global-search.md`: round 1 `f2f00b2a` (about 20 min) fail, 1 bug (G-1 scope) / 1 risk
  (G-2 BR-89 not enough for a backend developer) / 8 nits; fixes `515787d3` and `6798f877` (BR-89 complete, AN-25 on
  Q433 c), G-6 n-a (AR-27); round 2 `4eba44ab` (about 26 min) «Overall: pass», new nits G-11 .. G-14; G-13, G-14 fixed
  in `2a5df3d6`. Open nits: G-11 (a hit of another farm clicked on a farm-scoped detail screen lets that screen read
  once more with the new farm: one 404 in the console, no toast), G-12 (a pointer resting on a row loses its tint while
  typing).
- Owner questions Q618, Q619 (built a, blank «Cavab:»). Pushed with `2a5df3d` (pre-push 4155 unit tests in 247 files,
  e2e 42, repo `progress.md` session 10).

## Phone nav rows and login column (AV1, group AV, 2026-12-05)

AV1 `05c1a191`, inventory `docs/inventory/drafts/av1-shell-fieldwork.md` (AR-20, AR-22), gate
`docs/inventory/gates/av-group.md` round 1 pass; tests `av1ShellFieldWork.test.tsx` rows 1-2.

- **AR-20** `SidebarNav.tsx` `itemClasses`: nav rows `py-3` (43 px, pitch 45) on the phone menu, `md:py-[10px]` (39 px)
  from 820, as the prototype P:8606; «Çıxış» keeps 10px 12px. Measured equal at 390 (74 / 119 / 299 / 479) and 1280 for
  all seven roles (gate «Holds»).
- **AR-22** `AuthLayout.tsx`: at 390 the form column is content-tall (no `flex-1`) under the 84 px brand bar (logo
  `h-10 md:h-9`): form 350 × 414 at 110 vs the prototype's 350 × 413 (P:8527, P:8532); 1280 unchanged. Same on the real
  backend. «Parolu bərpa et» (same layout) measured by the gate; the set-password page `/parol-teyin-et` not measured
  (not verified).
