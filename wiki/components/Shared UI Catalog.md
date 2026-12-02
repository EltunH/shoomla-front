---
type: component
updated: 2026-12-03
tags: [component, catalog, shared]
---
# Shared UI Catalog

Every export of `src/shared` with one line each. Search here before writing a new component, hook or helper
(CONTRIBUTING «Before you write code»: reuse or extend; duplicate once is fine, extract on the third occurrence;
`shared/` only for things two or more features use). Conventions: [[Code Conventions]]. Tokens: [[Design System]].
Back to [[index]].

## `@/shared/ui` (barrel `src/shared/ui/index.ts`)

| Export | One line | Page |
|---|---|---|
| `Badge` | status pill, tones success / neutral / danger / pending / progress / info | [[Badge]] |
| `Button`, `type ButtonProps` | primary / secondary / danger / dangerOutline / link; sizes sm / md / page / lg / block; `asChild` | [[Button]] |
| `Callout` | inline note with icon, tones neutral / info / success / warning / danger | [[Callout]] |
| `Card` | white bordered `<section>` panel, no shadow | [[Card]] |
| `Checkbox` | native checkbox with its own label | [[Checkbox]] |
| `ComingSoon` | disabled «tezliklə» wrapper for prototype controls without a backend | [[ComingSoon]] |
| `ConfirmDialog` | destructive yes/no on Modal, `isPending`, `isBlocked` | [[ConfirmDialog]] |
| `Drawer` | right-side form drawer, widths md / ml / lg / xl | [[Drawer]] |
| `EmptyState` | dashed empty card with icon, title, action | [[Data States]] |
| `ErrorState` | red error card from an `ApiError`, with retry | [[Data States]] |
| `Field`, `type FieldControlProps` | label + control render prop + hint + error; sizes default / large / compact | [[Field]] |
| `IconButton` | icon-only button, required `label`; ghost / outline / row | [[IconButton]] |
| `KpiCard`, `kpiCardClasses` | small stat card; frame classes for custom KPI bodies | [[KpiCard]] |
| `ImportModal` + types `ImportField`, `ImportRowStatus`, `ImportRowError`, `ImportRowInput`, `ImportDryRun` | shared import modal «S6»: paste / CSV / `.xlsx`, mapping, backend dry-run preview, «Yaz — N qeyd» (group IM) | [[ImportModal]] |
| `Input` | text input with shared control classes and `controlSize` | [[Form Controls]] |
| `Modal` | centred dialog, `form` / `confirm` variants, 6 widths | [[Modal]] |
| `PageHeader` | page title, subtitle, actions row (primary last) | [[PageHeader]] |
| `SearchInput` | list search with «clear» button | [[SearchInput]] |
| `Select` | native select with shared control classes | [[Form Controls]] |
| `SearchSelect`, `FormSearchSelect` | prototype search picker `mkSel` (search fold, «×», add row); form-bound variant | [[SearchSelect]] |
| `ListSkeleton`, `Skeleton` | loading rows (announced) / one pulsing block | [[Data States]] |
| `Switch` | 40x22 Radix switch with `aria-label` | [[Switch]] |
| `Table`, `TableHead`, `Td`, `Th`, `Tr` | compound table parts; `Tr isDimmed`, `Td isNumeric` | [[Table and CardList]] |
| `Textarea` | textarea with shared control classes, `rows = 3` | [[Form Controls]] |
| `toast` | `toast.success / error / warning(message)`, own store, prototype look | [[Toast]] |
| `Toaster` | toast stack, mounted once in `App.tsx` | [[Toast]] |
| `LanguageToggle` | AZ / EN switch button | [[LanguageToggle]] |
| `Logo` | brand image, variants color / white / mark | [[Logo]] |

Not exported from the barrel: `controlClasses.ts` (`controlClasses`, `controlSizeClasses`, `type ControlSize`), used
inside Input / Select / Textarea only. Tests of the primitives: `src/shared/ui/primitives.test.tsx` (Switch, Drawer,
ConfirmDialog, ComingSoon).

## `@/shared/lib/*` (no barrel, import by file)

| Export | One line | Page |
|---|---|---|
| `cn(...inputs)` (`@/shared/lib/cn`) | clsx + tailwind-merge that knows the custom text and radius tokens; merge every `className` with it | [[Code Conventions]] section 12 |
| `formatNumber`, `formatMoney`, `formatKg`, `formatPerKg`, `formatHectares`, `formatMetres`, `formatDate`, `formatDateLong`, `formatOrdinalAz` (`@/shared/lib/format`) | az-AZ display of backend integers (qepik, gram, m², cm, dates) | [[Format Helpers]] |
| `readImportTable`, `autoMapColumns`, `sheetToText` (`@/shared/lib/importTable`) | import text / sheet parse and the prototype's column auto map (group IM) | [[ImportModal]] |
| `checkImportCaps(body, rows)`, `importCapKey(error)`, `ImportCapError`, `IMPORT_ROWS_MAX` 20 000, `IMPORT_CSV_MAX` 102 400, `IMPORT_BODY_MAX` 100 × 1024 (`@/shared/lib/importCaps`) | the backend's import caps checked before a CSV import is sent (rows, then characters, then UTF-8 bytes of the JSON write body) and the text key of every size refusal, before or after sending (owner Q654 a, FX5b, gate FX5 G-4) | [[ImportModal]] |

## `@/shared/hooks/*` (no barrel)

| Export | One line | Page |
|---|---|---|
| `useDebouncedValue(value, delayMs)` (`@/shared/hooks/useDebouncedValue`) | debounced copy of a value; search and preview bodies (300 ms) | [[useDebouncedValue]] |
| `useInFlight()` (`@/shared/lib/useInFlight`) | one request at a time for a button or form: `{ pending, run }`, the guard of every request button | [[useInFlight]] |

## `@/shared/i18n` (barrel)

| Export | One line | Page |
|---|---|---|
| `initI18n(language)` | one-time i18next init (called in `main.tsx` and `src/test/setup.ts`) | [[Code Conventions]] section 8 |
| `LANGUAGES`, `DEFAULT_LANGUAGE`, `type Language` | `['az', 'en']`, `'az'` | |
| `useLanguageStore` | Zustand + persist (`shoomla.language`): `language`, `setLanguage` | [[LanguageToggle]] |
| `useFieldError()` | translate a form error (validation key) or pass a server message through | [[useFieldError]] |
| `VALIDATION_KEYS`, `isValidationKey`, `type ValidationKey` | i18n keys used as Zod messages | [[useFieldError]] |

`changeLanguage` and `resources` live in `src/shared/i18n/i18n.ts` but are not in the barrel.

## `@/shared/api` (barrel)

| Export | One line |
|---|---|
| `apiRequest(path, schema, options)` | single-object endpoint, returns validated `data` |
| `apiPage(path, itemSchema, options)` | paged list, returns `{ items, meta }` |
| `apiCommand(path, options)` | endpoint without a response body |
| `configureApiAuth(hooks \| null)` | wire token getter / refresh / session-expired from the app (and tests) |
| `type QueryParams` | query object; empty values are dropped |
| `ApiError`, `isApiError`, `type ApiErrorCode` | normalized error: `status`, `code`, `rule`, `details`, `requestId`, getter `field` |
| `pageMetaSchema`, `type Page`, `type PageMeta` | `{page, limit, total, totalCapped}` |
| `errorMessageKey(error)` | i18n key of the generic user message for an error |
| `createQueryClient()` | TanStack QueryClient with the project defaults |

Details: [[Code Conventions]] section 4.

## `@/shared/config/*` (no barrel)

| Export | One line |
|---|---|
| `env` (`@/shared/config/env`) | validated `{ apiBaseUrl, isApiMocking }` from `VITE_API_BASE_URL`, `VITE_API_MOCKING` |
| `MODULES`, `type ModuleId`, `MODULE_PATHS`, `ROUTES`, `PARTY_TABS`, `type PartyTabSegment` (`@/shared/config/routes`) | every route path; components never spell a path string |

Assets: `src/shared/assets/brand/` (three SVGs, used by [[Logo]]).

Source: `src/shared/ui/index.ts`, `src/shared/api/index.ts`, `src/shared/i18n/index.ts`, `src/shared/lib/*.ts`,
`src/shared/hooks/useDebouncedValue.ts`, `src/shared/config/*.ts`.
