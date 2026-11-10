---
type: decision
updated: 2026-10-28
tags: [decision, adr]
---
# ADR Index

The six architecture decision records of the repo, each summarised in full (context, decision, consequences). Full
text: `C:\Users\user\Desktop\Shoomla Front\docs\adr\`. All other decisions: [[Decision Log]]. Context:
[[Frontend Overview]]. Back to [[index]].

| ADR | Decision | Status |
|---|---|---|
| 0001 | Vite SPA, one tool per job; TS 6.0, ESLint 9, @hookform/resolvers 5.9 pinned | accepted 2026-10-26 |
| 0002 | Backend calculates, frontend formats | accepted 2026-10-26 |
| 0003 | Zod + MSW contract until `openapi.json` | accepted, temporary, 2026-10-26 |
| 0004 | Access token in memory, refresh token in an httpOnly cookie | accepted 2026-10-26, revised 2026-10-27 |
| 0005 | Registry form is a modal, not a drawer | accepted 2026-10-26, confirmed 2026-10-27 |
| 0006 | Mobile breakpoint 820px, CSS only | accepted 2026-10-26 |
| 0007 | Lint on Oxlint + tsrs-lint, type check on tsrs; gate self-check | accepted 2026-11-10 |
| 0008 | Fast pre-commit, full gate on pre-push, bundle budget | accepted 2026-11-10 |

## 0001 - Vite SPA and one tool per job

- **Status:** accepted (2026-10-26).
- **Context:** a logged-in internal farm-management app; no SEO, no public pages. The team needs one obvious tool per
  concern so code reviews do not argue about libraries.
- **Decision:** Vite + React 19 + TypeScript strict SPA. Zustand (client state), TanStack Query (server state), React
  Router (routing, lazy pages), React Hook Form + Zod (forms), Tailwind 4 + Radix wrapped in `shared/ui`, own `shared/ui` toast (sonner until 2026-10-30, replaced to match the prototype toast, owner request)
  (toasts), lucide-react (icons), react-i18next (az + en), Vitest + RTL + MSW, Playwright.
- **Version pins below "latest":** TypeScript 6.0 (typescript-eslint 8.72 supports < 6.1), ESLint 9
  (eslint-plugin-jsx-a11y peer range), @hookform/resolvers 5.9 (6.0.0 fails to install with ERESOLVE). Q12 closed
  2026-10-27: pins stay until the peer ranges allow; re-check with `npm view` when upgrading.
- **Why:** SSR frameworks add a server and routing model the product does not need; each listed library is the common
  default in its slot.
- **Consequences:** no second UI kit, icon set or overlapping state library; third-party components are wrapped once
  in `shared/ui` ([[Code Conventions]]).

Source: `C:\Users\user\Desktop\Shoomla Front\docs\adr\0001-vite-spa-and-stack.md`; `MORNING_QUESTIONS.md` Q12;
`SHOOMLA_FRONTEND_PROMPT.md` section 1.

## 0002 - The backend calculates, the frontend formats

- **Status:** accepted (2026-10-26, owner decision in the kickoff prompt).
- **Context:** the prototype computes totals, balances, cost price and live previews in browser JS.
- **Decision:** no business arithmetic in the frontend. Values come from the API; the frontend formats them (`Intl`,
  `az-AZ`, integer qepik to AZN) and may sort returned rows. Missing values go to `docs/API_NEEDS.md` and are mocked
  in MSW. CSV files go to and come from the backend.
- **Why:** one source of truth for money and rules R-01..R-36; web and mobile clients cannot disagree.
- **Consequences:** some prototype elements (balance column, related records, footer totals) wait for the backend.
  Extended by the owner on 2026-10-27 (Q22): prototype features are still built, and live figures come from backend
  preview endpoints mocked in MSW (AN-52, AN-57, AN-61) - see [[Decision Log]] section 3.

Source: `docs\adr\0002-backend-calculates.md`; `MORNING_QUESTIONS.md` Q22; memory
`prototype-features-backend-math.md`.

## 0003 - Zod + MSW contract until openapi.json is available

- **Status:** accepted, temporary (2026-10-26). Q2 answered 2026-10-27: backend spec still not available, ADR stays.
- **Context:** the backend generates `openapi.json`, but the backend repo is not on this machine.
- **Decision:** each feature's `schemas.ts` holds Zod schemas built from backend `CONVENTIONS.md` and module specs;
  the same schemas validate responses at the `apiClient` boundary and type the MSW fixtures. Fields the backend lacks
  are marked `NOT IN BACKEND YET` with their API_NEEDS id.
- **Swap plan:** generate types with openapi-typescript, replace response schemas feature by feature, keep Zod for
  form input only. When `openapi.json` arrives: point `VITE_API_BASE_URL` at the dev API and run with
  `VITE_API_MOCKING=false` (Q2).
- **Why:** one place per feature to replace; no hand-written duplicates of the spec once it exists.
- **Consequences:** field names not in the backend docs are inferred and marked; [[API Needs]] AN-0 tracks the
  `openapi.json` dependency.

Source: `docs\adr\0003-zod-msw-contract-until-openapi.md`; `MORNING_QUESTIONS.md` Q2.

## 0004 - Access token in memory, refresh token in an httpOnly cookie

- **Status:** accepted (2026-10-26), revised 2026-10-27 after the owner chose the cookie option (Q1).
- **Context:** backend 3.01 returned access + refresh tokens in the login body; cookie vs header was open (3.1.9).
  With both tokens in memory a reload signed the user out.
- **Decision:** the refresh token lives in an httpOnly, Secure, SameSite cookie set by the backend; JavaScript never
  sees it. Login and refresh return only `{ accessToken }`, kept in a non-persisted Zustand store. Before the first
  render `restoreSession()` calls `POST /v1/auth/refresh` with credentials; success brings the session back after a
  reload. `apiClient` refreshes once on 401; a failed refresh ends the session, clears the query cache and returns to
  login. A session epoch counter makes a late refresh response after logout or re-login a no-op.
- **Why:** no token is readable by an injected script, and the session survives reloads.
- **Consequences:** backend work required (AN-1); until then the MSW mock emulates the cookie
  (`src/mocks/session.ts`). Related hardening: a failed logout cannot be undone by the next silent refresh
  (signed-out marker, commit 7a487ad). Files: `src/features/auth/store/useSessionStore.ts`,
  `src/features/auth/sessionBridge.ts`, `src/features/auth/api/authApi.ts`, `src/shared/api/apiClient.ts`.
  See [[Auth and Shell]].

Source: `docs\adr\0004-tokens-in-memory.md`; `MORNING_QUESTIONS.md` Q1; `progress.md` 2026-10-27.

## 0005 - Registry create / edit form is a modal, not a drawer

- **Status:** accepted (2026-10-26), confirmed by the owner 2026-10-27 (Q4): each module uses what its prototype
  screen uses.
- **Context:** the kickoff prompt says create forms open in a right-side drawer; the prototype's registry uses a
  centred modal (`catAdd`, REGISTRY_SPEC 2.7).
- **Decision:** follow the prototype: `Modal` on desktop, full-screen sheet on phones. `shared/ui/Drawer` exists for
  modules whose prototype screen uses a drawer.
- **Why:** the prompt also says the UI follows the prototype; switching is a one-component change in
  `PartyFormDialog`.
- **Consequences:** the container is chosen per screen from the prototype (for example the land wizard and the field
  work plan form are drawers). See [[Modal]], [[Drawer]], [[Registry]].

Source: `docs\adr\0005-registry-form-modal.md`; `MORNING_QUESTIONS.md` Q4.

## 0006 - Mobile breakpoint at 820px

- **Status:** accepted (2026-10-26).
- **Context:** the prototype switches layout with JS `isMobile = vw < 820`.
- **Decision:** Tailwind `md` breakpoint redefined to 820px in `src/app/styles.css`; layout switches only with CSS
  (no JS media queries for layout).
- **Why:** matches the prototype exactly; CSS switching avoids layout flashes and keeps components free of viewport
  state.
- **Consequences:** desktop / phone variants switch with `md:` classes (for example `src/app/layout/AppLayout.tsx`,
  `TopBar.tsx`, `src/shared/ui/PageHeader.tsx`; the pattern is described in [[Table and CardList]]); parity checks are
  done at 1280px and 390px ([[Visual Parity]]).

Source: `docs\adr\0006-breakpoint-820.md`; `findings.md`.

Question ids: [[Open Questions]].

## 0007 - Lint on Oxlint + tsrs-lint, type check on tsrs

- **Status:** accepted (2026-11-10, owner choice «Variant 2» after measurements).
- **Context:** verify took 306-416 s with a 6.6-6.8 GB peak on this machine; ESLint (97-149 s) ran out of memory on a
  synthetic 8x code base, and typescript-eslint caps TypeScript below 6.1.
- **Decision:** `npm run lint` = Oxlint with type-aware rules on tsrs-lint (`scripts/lint.mjs` names the engine);
  `npm run typecheck` = tsrs (`scripts/typecheck.mjs`); `npm run toolchain:check` in verify proves 26 expected errors
  are still caught. TypeScript 6.0.3 stays for the editor and `typecheck:tsc`; ESLint stays as a shadow
  (`lint:eslint`) for three slices.
- **Result:** verify 124 s on the same machine; ESLint and Oxlint both 0 findings after 9 fixes Oxlint found first.
- Source: `docs/adr/0007-oxlint-tsrs-toolchain.md`, `docs/plans/toolchain-oxlint-tsrs.md`.

## 0008 - Fast pre-commit, full gate on pre-push, bundle budget

- **Status:** accepted (2026-11-10, owner).
- **Decision:** pre-commit = lint-staged (Oxlint, Prettier, staged test files) + `npm run verify:fast` (14 s, includes
  `bundle:check`); the pre-push hook runs `npm run verify` + `npm run e2e` when a push carries code (GitHub Actions only by hand: private-repo
  minutes cost money); a phase still
  ends with a full local verify + e2e. `vitest related` was rejected: nearly every test renders the whole App, so it
  always ran the full suite.
- **Bundle budget** (`bundle-budget.json`, gzip): entry 230 KB, any chunk 230 KB, all JS 800 KB (2026-11-10 size +
  ~10%); raised only in its own commit.
- Source: `docs/adr/0008-fast-precommit-ci-bundle-budget.md`.
