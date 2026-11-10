# Contributing

Short version of the team rules. The reference implementation is `src/features/registry`: copy its shape for a new
module.

## Before you write code

1. Read the module page in the product wiki and the prototype screen (paths in `CLAUDE.md`).
2. Search `src/shared` and the feature for an existing component, hook or util. Reuse or extend it. Duplicate once is
   fine; extract on the third occurrence.
3. If the screen needs a value the backend does not return, add it to `docs/API_NEEDS.md`, mock it in MSW and mark the
   schema field `NOT IN BACKEND YET`. Never compute it in the frontend.

## Structure

- Feature folders: `api/` (query/mutation hooks + key factory), `components/`, `hooks/`, `store/` (only if needed),
  `schemas.ts`, `types.ts`, `index.ts` (public API, the only file others import).
- Import direction `app -> pages -> features -> shared`. Path alias `@/`, no `../../`. The linter (Oxlint, ADR 0007) enforces both.
- No empty folders, no "for later" code. `shared/` only for things two or more features use.

## Naming

- Components `PascalCase.tsx`, one named export per file. Props type `XxxProps`.
- Other files camelCase: `useXxx.ts` hooks, `useXxxStore` stores, `useXxxQuery` / `useXxxMutation` server hooks,
  `xxxApi.ts`, `schemas.ts`, `types.ts`.
- Booleans `is/has/can/should`. Handlers `handleXxx` inside, `onXxx` as props. Types without `I` prefix.
- Domain identifiers in English, one fixed term per Azerbaijani concept: `docs/GLOSSARY.md`. Azerbaijani text only in
  locale files.

## Code rules

- TypeScript strict, no `any`, no `!`, `as` only at a proven boundary with a WHY comment. Status values as unions.
- Components render; fetching and side effects live in hooks. Soft limit ~150 lines per component file.
- Early returns, no nested ternaries in JSX, no magic strings: routes in `shared/config/routes.ts`.
- Comments explain why, not what. Delete dead and commented-out code.
- Styling: Tailwind classes using theme tokens from `src/app/styles.css`. No raw hex in components. No second UI kit
  or icon set (Radix via `shared/ui`, lucide-react).

## State

- Server data only in TanStack Query. Query keys from the feature's key factory; include the farm id.
- Zustand for global client state only; read with selectors (`useStore((s) => s.x)`), `useShallow` for several
  values, actions inside the store, `persist` only for preferences (never tokens), versioned.
- URL search params for filters, search, tabs, paging.
- Mutations invalidate the related keys.

## Forms and errors

- React Hook Form + Zod schema (input shape only: required, format, length). Business validation is the backend's;
  map its 422 `rule` / `field` to the field (see `PartyFormDialog.applyServerError`).
- Every data view has loading (`ListSkeleton`), error (`ErrorState`) and empty (`EmptyState`) states.
- No silent `catch {}`; no `dangerouslySetInnerHTML` (lint error).

## i18n

- Every string through `t()`. Add the key to `az.json` and `en.json` in the same change; `npm run i18n:check`.
- Numbers, money (integer qepik -> AZN), dates via `shared/lib/format.ts`.
- Tenant level names (Kvartal/Parsel, Seksiya/Blok) come from farm settings via `useTerm()`, not from locale files.

## Accessibility

Semantic elements, every input labelled (`Field`), keyboard reachable, visible focus, icon buttons with `label`,
decorative icons `aria-hidden`.

## Tests

Test behaviour through the UI with RTL + MSW (`src/test/renderApp.tsx`). Cover: list renders, create, backend
validation error on its field, permission-hidden actions. Key flows also in Playwright (`e2e/`).

## Git

- Branches `feat/...`, `fix/...`, `chore/...`. Conventional Commits. PRs under ~400 changed lines, with screenshots
  for UI.
- Pre-commit runs lint-staged + typecheck. Run `npm run verify` before pushing.
- PR checklist: typecheck, lint, tests pass; no duplicate helpers; loading/error/empty states; keys in both locales;
  a11y checked; nothing calculated in the frontend.
- Review tags: `bug` / `risk` / `nit` / `q`.
- Architecture decisions as ADRs in `docs/adr/` (context, decision, why).
