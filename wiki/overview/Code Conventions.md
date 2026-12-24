---
type: overview
updated: 2026-12-24
tags: [overview, conventions, architecture, code]
---
# Code Conventions

How code in `C:\Users\user\Desktop\Shoomla Front\` is written, read from the code itself (not only from the docs).
Follow this page and new code will fit. Neighbours: [[Frontend Overview]] (stack), [[Working Rules]] (process),
[[Design System]] (tokens), [[Shared UI Catalog]] (every shared export), [[Roles and Permissions]],
[[Business Rules]], [[API Needs]]. Back to [[index]].

## 1. Commands

| Task | Command | Notes |
|---|---|---|
| Install | `npm install` | Node >= 22.12 (`engines`) |
| Dev server | `npm run dev` | real local backend, http://localhost:5180 ([[Real Backend]]) |
| Dev server, demo data | `npm run dev:mock` | `vite --open`, http://localhost:5173, MSW mock backend on (`.env.development`: `VITE_API_MOCKING=true`, `VITE_API_BASE_URL=http://localhost:3000`) |
| Typecheck | `npm run typecheck` | tsrs `--noEmit` on `tsconfig.json` and `tsconfig.node.json` (ADR 0007); `typecheck:tsc` = TypeScript 6 cross-check |
| Lint | `npm run lint` | Oxlint, type-aware rules on tsrs-lint, `--deny-warnings` (import boundaries included, ADR 0007); `lint:eslint` = shadow |
| Format | `npm run format` / `format:check` | Prettier: single quotes, semicolons, trailing commas, `printWidth: 100` |
| Tests | `npm run test` / `test:watch` | Vitest + RTL + MSW (node) |
| i18n parity | `npm run i18n:check` | `scripts/check-i18n.mjs`: every locale has exactly the keys of `az.json` (today: `en: ok (880 keys)`) |
| Build | `npm run build` | output `dist/` |
| Fast gate | `npm run verify:fast` | typecheck + lint + toolchain:check + i18n:check + guards + build + bundle:check; the pre-commit hook (ADR 0008) |
| Full gate | `npm run verify` | verify:fast + all tests; the pre-push hook (with e2e), and at every phase end |
| E2E | `npm run e2e` | Playwright; first run `npx playwright install chromium` |

Demo logins (mock only): `sahib@`, `muhasib@`, `menecer@`, `aqronom@`, `operator@`, `baxis@` + `shoomla.az`, password
`demo1234`.

Source: `package.json`, `.prettierrc.json`, `.env.development`, `CLAUDE.md` (repo).

## 2. Folder layout and import boundaries

```
src/
  main.tsx            init i18n -> start MSW worker if VITE_API_MOCKING -> restoreSession() -> render <App/>
  app/                App.tsx (providers, Toaster, apiClient auth wiring), router.tsx, RouteErrorBoundary.tsx,
                      layout/ (AppLayout, TopBar, SidebarNav, navItems.ts, useNavStore.ts), styles.css (tokens)
  pages/              thin route components: FieldWorkPage = <FieldWorkView/>; RegistryPage reads :tab
  features/<name>/    one folder per product module (auth, farm-scope, registry, land, plantings, field-work)
  shared/             ui/ (primitives), api/ (client), lib/ (cn, format), hooks/ (useDebouncedValue),
                      i18n/ (init, locales, validation keys), config/ (env.ts, routes.ts), assets/brand/
  mocks/              MSW mock backend (handlers, in-memory db, fixtures, backend math for mocks only)
  test/               renderApp.tsx, server.ts, setup.ts, *.test.tsx integration tests
e2e/                  Playwright specs
scripts/              check-i18n.mjs
docs/                 ARCHITECTURE.md, API_NEEDS.md, GLOSSARY.md, adr/, design/ (TOKENS, PATTERNS, *_SPEC, VISUAL_DIFF)
```

Import direction `app -> pages -> features -> shared`, enforced by `eslint-plugin-boundaries` (`boundaries/dependencies`,
default `disallow`):

| From | May import |
|---|---|
| `app` | `pages`, any feature's `index.ts`, `shared` |
| `pages` | feature `index.ts`, `shared` |
| `feature` | its own files, other features **only via `index.ts`**, `shared` |
| `mocks` | feature `index.ts`, `shared` |
| `test` | anything (e.g. `@/mocks/fixtures`, `@/features/farm-scope/store/useFarmScopeStore`) |
| `shared` | only `shared` and external packages |

Other enforced rules: path alias `@/` = `src/` (`vite.config.ts`, `tsconfig.json` `paths`); `../../*` imports are a lint
error (`no-restricted-imports`), so a file in a nested folder imports its own feature by alias
(`features/land/components/wizard/StepPlace.tsx` uses `@/features/land/schemas`); one-level `../api/...` is normal.
`@typescript-eslint/consistent-type-imports` (use `import type`), `no-non-null-assertion` (off in tests),
`dangerouslySetInnerHTML` banned, `react-refresh/only-export-components` (that is why `controlClasses.ts` lives
apart from the components), `typescript-eslint` `strictTypeChecked`, `jsx-a11y` recommended, `react-hooks`
recommended.

TypeScript: `strict`, `noUncheckedIndexedAccess` (array access is `T | undefined`), `noUnusedLocals/Parameters`,
`verbatimModuleSyntax`; `exactOptionalPropertyTypes` is **off**. Code still often spreads optional props
conditionally (`{...(total === undefined ? {} : { subtitle })}`, `...(signal ? { signal } : {})`) - match that style.

Adding a module screen: create `features/<name>/` with an `index.ts`, a page in `pages/`, add the module id to
`BUILT_MODULES` in `src/app/router.tsx` and a `moduleRoute(...)` entry (lazy, wrapped in `RequireModule`). Every path
lives in `shared/config/routes.ts` (`MODULES`, `MODULE_PATHS`, `ROUTES`, `PARTY_TABS`); components never spell a path.

Source: `eslint.config.js`, `tsconfig.json`, `vite.config.ts`, `src/app/router.tsx`, `src/shared/config/routes.ts`,
`docs/ARCHITECTURE.md`.

## 3. Anatomy of a feature

Reference implementations: `src/features/registry` (template module, small) and `src/features/field-work` (largest,
with previews). Layout:

```
features/field-work/
  index.ts                 public API: FieldWorkView, fieldWorkPermissions, exported types only
  schemas.ts               Zod contract (responses) + form schemas; the only place API shapes live
  types.ts                 z.infer types + hand-written request bodies (PlanRequest, CompleteRequest, ...)
  permissions.ts           fieldWorkPermissions(role) -> { canPlan, canComplete, canCancel, seesMoney, ... }
  format.ts                feature display/input helpers (formatQuantity, toScaled, MILLI, STATUS_TONE, ...)
  api/fieldWorkApi.ts      fieldWorkKeys (query key factory) + fieldWorkApi (one function per endpoint)
  api/useFieldWorkQueries.ts    useJournalQuery, usePlanPreviewQuery, useCompletePreviewQuery, ...
  api/useFieldWorkMutations.ts  useCreatePlanMutation, useCompleteMutation, useCancelMutation, ...
  hooks/useFieldWorkLookups.ts  joins catalogues by id (names, labels), no arithmetic
  components/              FieldWorkView (screen), JournalCard, PlanDrawer, CompleteDialog, CancelDialog, ...
```

Registry has the same parts: `schemas.ts`, `types.ts`, `permissions.ts` (`partyPermissions`), `partyFields.ts`
(form <-> API mapping: `toPartyFields`, `toFormValues`), `partyTabs.ts`, `api/partiesApi.ts` (`partyKeys`,
`partiesApi`), `api/usePartiesQuery.ts`, `api/usePartyMutations.ts`, `hooks/usePartyDialogs.ts`, `components/`.

### schemas.ts
Header comment names the backend source (e.g. «backend 3.06 + PLAN-field-work»). Response field names not confirmed
by the backend are marked `(inferred)`; fields the backend does not have yet are documented with the AN number
(`NOT IN BACKEND YET (docs/API_NEEDS.md AN-2)` on `partySchema.balance`). Money and quantities are `z.number().int()`;
masked money is `.nullable()`. Enums are `z.enum([...])` and exported for reuse (`workStatusSchema`). Form schemas
hold **input shape only** (required, format, length) with i18n keys as messages:

```ts
export const partyFormSchema = z.object({
  name: z.string().trim().min(NAME_MIN, { error: VALIDATION_KEYS.nameTooShort }).max(NAME_MAX),
  phone: z.string().trim().max(PHONE_MAX).regex(PHONE_PATTERN, { error: VALIDATION_KEYS.phone }),
  ...
});
```

Numeric form fields are **strings** (what the user typed) validated with `.refine(value => value === '' ||
isDecimal(value), { error: VALIDATION_KEYS.positiveNumber })` and converted on submit with `toScaled(value, MILLI)`.

### types.ts
`export type WorkEntry = z.infer<typeof workEntrySchema>` for every schema; request bodies are plain TS types with doc
comments naming the endpoint (`/** POST /v1/work-entries/{id}/complete (PF F-h..F-m). */`). Create bodies add
`clientUuid` (idempotency, `crypto.randomUUID()` at submit); update bodies carry `updatedAt` (optimistic lock, backend
answers 409 `STALE_UPDATE`).

### api/*Api.ts - keys and endpoint functions
```ts
export const fieldWorkKeys = {
  all: ['field-work'] as const,
  farm: (farmId: string) => [...fieldWorkKeys.all, farmId] as const,       // farm id in every key
  journal: (farmId: string, filters: JournalFilters) => [...fieldWorkKeys.farm(farmId), 'journal', filters] as const,
  ...
};
export const fieldWorkApi = {
  entry: (farmId, entryId, signal?) => apiRequest(`/work-entries/${id(entryId)}`, workEntrySchema, { query: { farmId }, ...signalOption(signal) }),
  createPlan: (body: CreatePlanRequest) => apiRequest('/work-entries', workEntrySchema.array(), { method: 'POST', body }),
  ...
};
```
Every farm-scoped key starts `[feature, farmId, ...]` so switching orchard refetches. Path ids go through
`encodeURIComponent` (local `id()` helper). Lists that the screen shows whole use a local `allPages()` loop with
`limit: 100` (backend max); paged lists use `useInfiniteQuery` (registry, `PAGE_SIZE = 20`). Note: `signalOption` and
`id` are copied in `fieldWorkApi.ts`, `landApi.ts`, `plantingsApi.ts`, and `allPages` in two of them (third
occurrence reached; not extracted yet).

### api/use*Queries.ts / use*Mutations.ts
One hook per query (`useXxxQuery`), `queryFn: ({ signal }) => api.fn(..., signal)`. `placeholderData:
keepPreviousData` keeps a table on screen while filters change; `enabled` for role-gated or farm-less queries;
`skipToken` when the body is null. Mutations invalidate the farm's keys; a write that affects another module
invalidates that module too through its public key factory (`plantingKeys.farm(farmId)` from `@/features/plantings`).
After a 409 the list is also refreshed:

```ts
const refreshAfter = (invalidate) => (_data, error) =>
  !error || (isApiError(error) && error.status === 409) ? invalidate() : undefined;
useMutation({ mutationFn: ..., onSettled: refreshAfter(invalidate) });
```

QueryClient defaults (`createQueryClient`): retry only `NETWORK` / `UNAVAILABLE`, max 2; `staleTime` 30 s;
`refetchOnWindowFocus: false`; mutations never retry.

#### The answer comes from the `mutateAsync` promise, not per-call callbacks (group MX, 2026-12-04)

Rule: a caller's toast, dialog close and navigate follow the promise:
`x.mutateAsync(vars).then(ok, err)` (or `.finally(navigate)`), never `x.mutate(vars, { onSuccess, onError, onSettled })`
or `mutateAsync(vars, { onSuccess })`. Why (J6-5 root cause, `51c88c7a`): TanStack Query 5.105.0 runs per-call
callbacks only while the calling observer still has listeners (`@tanstack/query-core` `mutationObserver.js` ~:158). Our
hooks' `onSettled` awaits the invalidated refetches, so when the host's own read lands first and unmounts or remounts
the caller (a row that leaves the list, a `key` that changes, a card that renders null when empty, a logout guard),
the callbacks are dropped: no toast, no close, also in the real app. Hook-level `onSuccess` / `onSettled` (cache work)
stay in the hook. A resolving `.then(ok, err)` keeps the dialog contract: `useInFlight().run` and [[ConfirmDialog]]
swallow a rejection, and a dialog stays open by not calling `onClose` (repo `docs/inventory/drafts/mx-mutate-remount.md`).

The six sites fixed in MX (`35364210`; MX-2 after gate G-4 in `27a63da8`), model `ShipmentCard.tsx` `ReminderLine`:

| id | site | what was lost |
|---|---|---|
| MX-1 | `src/features/land/components/ArchivedParcels.tsx:25` «Geri qaytar» | restored toast (the row leaves the archive list) |
| MX-2 | `src/features/registry/components/TaskNormCell.tsx:72` norm input | «Yadda saxlanıldı» (refuted in the test, moved anyway: the hook also invalidates field work) |
| MX-3 | `src/features/finance/components/PaymentDialog.tsx:246` from a row «Ödə» | saved toast + close (the party leaves the payables list) |
| MX-4 | `src/features/finance/components/VoidExpenseDialog.tsx:77` other-income card | done toast + close (the card is null after the last row) |
| MX-5 | `src/features/materials/components/FieldOrphanDialog.tsx:90` kvartal field record | saved toast + close (with a row card open) |
| MX-6 | `src/app/layout/SidebarNav.tsx:120` «Çıxış» | navigate to a plain login (the login page kept the last user's `from`) |

Test pattern: `delayOtherReads(host)` (`src/test/requests.ts`) answers every `/v1` GET except the host's own read
800 ms late, so the host read lands first, as in J6-5; each site's test was red before the fix
(`scripts/parity/mx/out/mx-red.txt`). The audit `scripts/parity/mx/FINDINGS.md` lists 81 more per-call sites ranked
low (the caller stays mounted until the mutation settles): move them to the promise when touched.

### hooks/, components/, permissions.ts, index.ts
Components render; fetching and effects live in hooks. Screen-local dialog state is `useState` per dialog
(`FieldWorkView`: `detailOf`, `completeOf`, `cancelOf`) or a reducer (`usePartyDialogs`: `{kind: 'closed' | 'create' |
'edit' | 'detail' | 'delete'}`); dialogs are mounted only while open (`{completeOf && <CompleteDialog .../>}`, `open`
always true inside). `permissions.ts` returns booleans for the role (see section 9). `index.ts` exports the view,
permission function, key factory or schemas other features need, and types - nothing else.

Source: `src/features/field-work/*`, `src/features/registry/*`, `src/shared/api/queryClient.ts`, `CONTRIBUTING.md`.

## 4. API client, envelope and errors

All HTTP goes through `@/shared/api` (`src/shared/api/apiClient.ts`); never call `fetch` elsewhere.

| Function | Use | Returns |
|---|---|---|
| `apiRequest(path, schema, options)` | single object | validated `data` of `{data, meta?}` |
| `apiPage(path, itemSchema, options)` | paged list | `{ items, meta: {page, limit, total, totalCapped} }` |
| `apiCommand(path, options)` | no body (204) | `void` |

`options`: `method` (`GET` default, `POST`, `PATCH`, `PUT`, `DELETE`), `query` (empty / null / undefined values are
dropped), `body` (JSON), `signal`, `skipAuth` (login / refresh), `withCredentials` (only auth endpoints with the
httpOnly refresh cookie). URL = `VITE_API_BASE_URL + '/v1' + path`. Bearer token from the session; on 401 one shared
refresh (`refreshOnce`) then one retry; failed refresh calls `onSessionExpired`. Auth is wired from the app via
`configureApiAuth(createSessionBridge(...))` because `shared` may not import the auth feature.

Envelope: success `{data, meta}`, failure `{error: {code, message, details?, requestId?, rule?}}` (backend
CONVENTIONS K-10). A response that fails the Zod schema throws `ApiError` code `CONTRACT` (logged with
`console.error('[api] Response of ... does not match the contract')`); never render half-parsed data.

`ApiError` (`src/shared/api/ApiError.ts`) fields: `status`, `code` (`ApiErrorCode`: `VALIDATION`, `UNAUTHORIZED`,
`FORBIDDEN`, `FORBIDDEN_SCOPE`, `NOT_FOUND`, `STALE_UPDATE`, `DUPLICATE`, `OVERDRAFT`, `STOCK_INSUFFICIENT`,
`OVERLAP_CONFLICT`, `HARD_CAP_RETRO`, `LAST_OWNER`, `LOCKED`, `RATE_LIMITED`, `UNAVAILABLE`, plus client-side
`NETWORK`, `CONTRACT`, `UNKNOWN`), `rule` (business rule id, e.g. `3.10.5-unique`, `R-17`), `details`, `requestId`,
and getter `field` (= `details.field` when it is a string). Unknown backend codes become `UNKNOWN`.
`isApiError(error)` narrows. `errorMessageKey(error)` gives the i18n key of a generic message
(`common.errors.network`, `.forbidden`, `.notFound`, `.stale`, `.sessionExpired`, ... else `common.errors.generic`).
A write that carries a day (money, stock, field work, attendance) ends its toast with `useWriteErrorText()` from
farm-scope (17n): a 423 R-52 with `details{farmId, lockDate}` (`periodLockOf`) becomes the prototype lock toast
`common.errors.periodLocked` «Dövr bağlıdır ({bağ}): {tarix} …» (P:7649); anything else falls back to `errorMessageKey`.

Mapping a backend 422 onto form fields - two patterns in use:

1. Registry (`PartyFormDialog.applyServerError`): rule first, then `error.field` if it is a key of the form schema
   (`FORM_FIELDS = new Set(Object.keys(partyFormSchema.shape))`), `setError(field, { message: error.message })`;
   returns false -> `toast.error(t(errorMessageKey(error)))`.
2. Field work (`CompleteDialog`): a `SERVER_FIELDS` table from backend `details.field` to form path + i18n key:

```ts
const SERVER_FIELDS: Record<string, { name: Path<CompleteFormValues>; message: ParseKeys }> = {
  actual: { name: 'actual', message: 'fieldWork.complete.actualMissing' },
  doseReason: { name: 'doseReason', message: 'fieldWork.dose.reasonMissing' },
  wage: { name: 'assignedById', message: 'validation.required' },
  ...
};
// onError: specific rules first (error.rule === 'piece-zero' -> toast), then
const target = error.field ? SERVER_FIELDS[error.field] : undefined;
if (target && isShown(target.name)) form.setError(target.name, { message: t(target.message) });
else if (target) toast.error(t(target.message));
// then code-specific: STOCK_INSUFFICIENT -> toast, OVERDRAFT -> setError('paidById'), else toast + close on 409
```

`PlanDrawer.handleError` also maps indexed fields (`/^entries\.(\d+)\.(rows|varietyIds)$/` ->
`lines.${n}.rows`) and a `RULE_ERRORS` table by `error.rule`. Use pattern 2 for new forms with more than a couple of
server fields.

Source: `src/shared/api/apiClient.ts`, `ApiError.ts`, `envelope.ts`, `errorMessage.ts`, `queryClient.ts`,
`src/features/registry/components/PartyFormDialog.tsx`, `src/features/field-work/components/CompleteDialog.tsx`,
`PlanDrawer.tsx`, `src/test/apiClient.test.ts`.

## 5. Integer scales and formatting

The API sends integers only; the UI formats. Scales:

| Value | API unit | Constant | Display helper |
|---|---|---|---|
| money | qepik (1/100 AZN) | `QEPIK_PER_MANAT = 100` | `formatMoney(qepik)` -> «12 400,50 ₼»; `formatRate(qepik)` (field-work) -> «25» |
| quantity of a task | unit x 1000 («milli») | `MILLI = 1000` | `formatQuantity(milli, unit)` (field-work) -> «5 cərgə» |
| harvest / mass | gram | `GRAM_PER_KG = 1000` | `formatKg(gram)` -> «1 500 kq»; `{ unit: false }` drops «kq» |
| unit cost | ₼/kq x 10^4 (`costPerKgE4`) | `RATE_E4` | `formatPerKg(e4)` -> «0,1611 ₼/kq» |
| area | m² | `M2_PER_HECTARE` | `formatHectares(m2, { digits: 1 or 2 })` -> «3,9» |
| length | cm | `CM_PER_METRE` | `formatMetres(cm)` -> «2,2» |
| date | ISO `YYYY-MM-DD` | - | `formatDate` -> «15.03.2026»; `formatDateLong` -> «15 Mart 2026» |

Formatting is always az-AZ whatever the UI language: thousands with a non-breaking space, decimal comma, true minus
sign `−`, assembled from `formatToParts` because Playwright's Chromium lacks full az-AZ data. Typed input goes the
other way with `toScaled('2,5', MILLI)` (accepts comma or dot, rounds) in `features/field-work/format.ts`. Other
feature helpers: `formatRowRanges`, `todayIso` (`features/plantings/format.ts`), `formatRows`, `parseRowList`,
`toRowRanges`, `addDaysIso`, `monthAgoIso`, `daysBefore`, `STATUS_TONE` (field-work). Details: [[Format Helpers]].

Source: `src/shared/lib/format.ts`, `src/shared/lib/format.test.ts`, `src/features/field-work/format.ts`,
`src/features/plantings/format.ts`.

## 6. The backend calculates, the frontend formats

ADR 0002: no business arithmetic in the frontend - totals, balances, wages, shares, norms, stock, dose checks, cost
all come from the API. The frontend may sort and join returned rows by id (`useFieldWorkLookups`: «Joining and
labelling only - no arithmetic»). A missing figure goes to `docs/API_NEEDS.md` (see [[API Needs]]), is mocked in MSW
and marked in the schema; never computed in a component. Unit conversion for display or input (qepik <-> manat,
milli <-> unit) is formatting, not business math.

### Preview-endpoint pattern (live figures in forms)
When a form must show live figures (prototype computed them in JS), the backend gets a `POST .../preview` endpoint
(AN-52 plan preview, AN-57 / AN-61 complete preview). Shape, from `PlanDrawer` and `CompleteDialog`:

```ts
// 1. Build the request body from the form; null while there is nothing to compute.
const previewJson = JSON.stringify(isPreviewable ? toRequest(farmId, values, ...) : null);
// 2. Debounce the SERIALISED body: a fresh object every render would restart the timer forever.
const debouncedJson = useDebouncedValue(previewJson, 300);
const preview = usePlanPreviewQuery(useMemo(() => JSON.parse(debouncedJson) as PlanRequest | null, [debouncedJson]));
// 3. Only trust an answer for the CURRENT input.
const isFresh = debouncedJson === previewJson && !preview.isPlaceholderData;   // CompleteDialog calls it isCurrent
```

The preview query hook: `queryKey: [...keys.farm(farmId), 'plan-preview', body]`, `queryFn: body ? ... : skipToken`,
`placeholderData: keepPreviousData` (old figures stay while the next load), `staleTime: Infinity`. Rules: show
position-mapped figures (line totals) only when `isFresh`; submit gates (stock short, zero pay, dose deviation)
trust only a current answer; if the backend rejects a rule the preview had not reported yet (fast submit), set a
local «gated» flag and show the reason field anyway (`setNormGated(true)`, `setDoseGated(true)`).

Source: `docs/adr/0002-backend-calculates.md`, `src/features/field-work/components/PlanDrawer.tsx` (lines ~186-213),
`CompleteDialog.tsx` (~248-262), `api/useFieldWorkQueries.ts`.

## 7. Forms

React Hook Form + `zodResolver(schema)`; render each input through [[Field]] and the [[Form Controls]]:

```tsx
const fieldError = useFieldError();
const form = useForm<PartyFormValues>({ resolver: zodResolver(partyFormSchema), values: toFormValues(party) });
const { errors } = form.formState;
<form id="party-form" onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-[14px]">
  <Field label={t('registry.form.name')} required error={fieldError(errors.name)}>
    {(control) => <Input {...control} {...form.register('name')} maxLength={NAME_MAX} />}
  </Field>
</form>
// submit button lives in the Modal footer: <Button type="submit" form="party-form" disabled={mutation.isPending} aria-busy={mutation.isPending}>
```

- Zod messages are i18n keys from `VALIDATION_KEYS` (`validation.required`, `.nameTooShort`, `.email`, `.phone`,
  `.positiveNumber`, `.nonNegativeNumber`, `.positiveWhole`, `.startPoint`, `.dateOrder`, `.rangeOrder`,
  `.nonNegativeWhole`, `.reasonTooShort`, `.rowSpan`). `useFieldError()` translates a key, and passes a server
  message (already text) through unchanged. Add a new key to `VALIDATION_KEYS` and both locales.
- `useWatch({ control, name })` for reactive values (e.g. save disabled until the name is filled); `useFieldArray`
  for repeated rows (plan workers / lines).
- Form -> API mapping in a feature helper (`toPartyFields`: empty optional text -> `null`; `toRequest` in PlanDrawer).
- Business validation is the backend's; map its 422 back (section 4).
- Success: `toast.success(t('...'))` then close; failure not on a field: `toast.error(t(errorMessageKey(error)))`.

Source: `src/features/registry/components/PartyFormDialog.tsx`, `src/shared/i18n/validation.ts`,
`useFieldError.ts`, `src/features/field-work/schemas.ts`.

## 8. i18n

- `react-i18next`; `az` is the source and fallback locale (`DEFAULT_LANGUAGE`), `en` second. Files:
  `src/shared/i18n/locales/az.json`, `en.json`. Keys are type-checked against `az.json` (`i18next.d.ts`), so a typo
  in `t('...')` fails `typecheck`.
- Top-level namespaces: `common` (`actions.save/add/cancel/delete/edit/close/retry/clear/loadMore/newRecord/reload/open`,
  `states.loading/errorTitle/errorText/noResults`, `errors.*`, `form.optional/requiredMark`, `readOnlyRole`, `soon`,
  ...), `validation`, `auth`, `shell` (nav, roles, language), `farm` (`terms.level2/level3`), `registry`, `land`,
  `plantings`, `fieldWork`. Inside a module: by screen / dialog (`fieldWork.complete.*`, `fieldWork.plan.errors.*`).
- Interpolation `{{name}}`; no plural suffix keys are used; rich text through `<Trans>` with `<strong>` / `<b>` in the
  string. Typed dynamic keys use template literals over unions (`t(\`registry.tabs.${type}\`)`).
- Every new key in **both** files in the same change, then `npm run i18n:check`.
- Tenant land-level names (Kvartal / Parsel, Seksiya / Blok) come from farm settings via `useTerm()`
  (`@/features/farm-scope`), not from locale files.
- Azerbaijani text appears only in locale files (and in mock fixtures / comments quoting the prototype).
- Language switch: `useLanguageStore` (Zustand + persist `shoomla.language`) -> `changeLanguage` also sets
  `<html lang>`. Numbers and dates are az-AZ in both languages (section 5).

Source: `src/shared/i18n/*`, `scripts/check-i18n.mjs`, `CONTRIBUTING.md` «i18n».

## 9. Roles and money masking

- Module visibility: `features/auth/permissions.ts` matrix -> `moduleAccess(role, module)` (`none | view | full`),
  `canSee`, `landingModule`; routes guarded by `RequireModule`. Details: [[Roles and Permissions]].
- Write buttons: per-feature function returning booleans, UX only (backend answers 403 anyway):
  `partyPermissions(role) -> { canWrite, canDelete }`; `fieldWorkPermissions(role) -> { canPlan, canComplete,
  canCancel, canSetWage, seesMoney, canReadAttendanceReport, canReadAttendance, canWriteAttendance,
  canApproveAttendance }`. Components receive the booleans or `undefined` callbacks (`onCancel={permissions.canCancel
  ? setCancelOf : undefined}`) and hide the action when undefined.
- View-only roles see `<Callout>{t('common.readOnlyRole')}</Callout>`.
- «All orchards» mode (`useSelectedFarm().farmId === null`) is read-only for farm-scoped writes; views show an
  `allFarmsNotice` info Callout.
- Money masking: for roles without finance read (Operator, Aqronom) the backend sends money fields as `null`
  (schema `.nullable()`); the UI hides the figure or shows «—» (`if (entry.wageTotal === null) return null;` in
  `JournalCard`). `seesMoney` additionally keeps rate inputs out of requests and disables piece mode in the plan.
  The mock reproduces the masking (`seesMoney(request)` in `mocks/handlers/fieldWork.ts`).

Source: `src/features/auth/permissions.ts`, `src/features/registry/permissions.ts`,
`src/features/field-work/permissions.ts`, `src/features/registry/components/PartiesView.tsx`,
`src/features/field-work/components/JournalCard.tsx`.

## 10. MSW mock backend

```
src/mocks/
  handlers.ts          combines handlers/*: auth, farmSettings, land, tenure, parties, plantings, fieldWork
  handlers/<area>.ts   http.get/post(`${env.apiBaseUrl}/v1/...`) per endpoint, following backend rules + RBAC
  respond.ts           ok(data, status), page(items, {page, limit, total}), noContent(), apiError(status, code, message, {rule, details})
  session.ts           mock httpOnly refresh cookie (sessionStorage), issueSession, userFromRequest, guard(request, roles)
  db.ts                in-memory db (parties, parcels, plantings, workEntries, stockBatches, tokens, createdByClient...) + resetMockDb()
  fixtures.ts          FARMS (f1 Quba Bağı, f2 Şamaxı Bağı), USERS (one per role), MOCK_PASSWORD, seeds
  land.ts, plantings.ts, fieldWork.ts, piece.ts, materials.ts, attendance.ts, tenure.ts
                       seeds AND the backend's computations (wage split, norm median, piece pay, parcel figures)
  browser.ts           setupWorker(...handlers) for the dev server
```

- Handlers validate the request body with Zod, check roles with `guard(request, ALLOWED_ROLES)` (401 / 403), enforce
  business rules (duplicate name -> 422 `VALIDATION`, `rule: '3.10.5-unique'`, `details: { field: 'name' }`), honour `clientUuid`
  idempotency (`db.createdByClient`) and `updatedAt` locks (409), page with `limit` capped at 100, and mask money by
  role. The point: the UI meets the real error paths.
- Backend math exists **only** in `src/mocks/*` (header comments say «reproduced for the mock only. App code never
  does this»). App code must never import it; mocks import feature types via `index.ts`.
- A new endpoint: add a handler module, register it in `handlers.ts`, seed data in `db.ts` + `resetMockDb()`.

Source: `src/mocks/*`, `docs/adr/0003-zod-msw-contract-until-openapi.md`.

## 11. Tests

- Vitest (`jsdom`, globals, `src/test/setup.ts`, includes `src/**/*.test.{ts,tsx}` and `scripts/**/*.test.mjs`,
  `css: false`). Setup: `initI18n('az')`, `configure({ asyncUtilTimeout: 3000 })` (first visit of a lazy route
  compiles its chunk), MSW node server with `onUnhandledFrame: 'error'`; after each test: cleanup,
  `server.resetHandlers()`, `resetMockDb()`, `configureApiAuth(null)`, end session, reset farm scope, clear storage,
  `vi.restoreAllMocks()`.
- Integration tests through the real app: `signInAs('sahib@shoomla.az')` then `const { user, router } =
  renderApp(path)` (real route tree on a memory router, real query client, Toaster). Query by role and translated
  text: `const t = i18n.t.bind(i18n)`, `screen.findByRole('dialog')`, `within(dialog).getByLabelText(t('...'), {
  exact: false })`. jsdom renders both table and cards; assert on `findByRole('table')`.
- Cover per module: list renders, create, backend validation error on its field, permission-hidden actions
  (e.g. `baxis@` sees no write buttons). Override a handler with `server.use(...)` for edge cases.
- Unit tests next to the code: `src/shared/lib/format.test.ts`, `src/shared/ui/primitives.test.tsx`,
  `src/test/apiClient.test.ts`.
- Playwright `e2e/*.spec.ts` (`registry`, `land`, `plantings`, `fieldWork`, `attendance`): projects `desktop`
  (Desktop Chrome) and `phone` (Pixel 7); `webServer` runs `npx vite --port 5173 --strictPort` (not `npm run dev`,
  which opens a browser); copy matched in Azerbaijani; `registry.spec.ts` also collects console errors and expects
  none; `isMobile` switches between list and table.

Source: `vite.config.ts`, `src/test/setup.ts`, `src/test/renderApp.tsx`, `src/test/registry.test.tsx`,
`playwright.config.ts`, `e2e/registry.spec.ts`.

## 12. Styling

- Tailwind CSS v4, tokens in `@theme` of `src/app/styles.css` (colours `brand-*`, `ink/ink-2/ink-3`, `muted`,
  `subtle`, `border`, `divider`, `canvas`, `surface`, `danger*`, `warning*`, `pending*`, `info*`, ...; radii
  `rounded-input/chip/control/callout/card-sm/card/modal`; text sizes `text-caption` 10.5 ... `text-headline` 34;
  shadows; `animate-fade/drawer/slide-in`). Full table: [[Design System]].
- No raw hex in components; one-off pixel values in arbitrary classes are fine and common (`px-[13px]`,
  `text-[11px]`) because they reproduce prototype measurements ([[Visual Parity]]).
- Breakpoints: `md` = 820px (prototype mobile switch), `lg` = 960px, `xl` = 1200px. Mobile-first: base classes are
  the phone layout. Touch: `pointer-coarse:min-h-11` (44px targets), inputs 16px on coarse pointers.
- `cn(...)` (`@/shared/lib/cn`) = clsx + tailwind-merge extended with the custom radius and text tokens; always use
  it to merge a caller's `className`. Variants with `cva` (`class-variance-authority`): Button, IconButton, Badge,
  Callout.
- Base rules in `@layer base`: `line-height: normal` (prototype), pointer cursor on `button, [role=button], select,
  summary, checkbox, radio, label with checkbox/radio`, `not-allowed` on `:disabled` / `[aria-disabled=true]`, focus
  ring `outline-2 outline-brand-600`, 9px slate scrollbars. Utility `tnum` = tabular numbers (use on figures).
- Icons: `lucide-react` only, `aria-hidden`, usually `className="size-[15px]"`. Radix via `radix-ui` package only
  inside `shared/ui`.

Source: `src/app/styles.css`, `src/shared/lib/cn.ts`, `CONTRIBUTING.md` «Code rules».

## 13. Naming and comment style

- Components `PascalCase.tsx`, one named export per file (no default exports), props type `XxxProps` declared above
  the component (small inline types for private sub-components are common). Other files camelCase:
  `useXxx.ts`, `useXxxStore.ts`, `useXxxQuery` / `useXxxMutation`, `xxxApi.ts`, `schemas.ts`, `types.ts`.
- Booleans `is/has/can/should/sees` (`isPending`, `hasWage`, `canSetWage`, `seesMoney`); handlers `handleXxx`
  inside, `onXxx` as props. Constants `UPPER_SNAKE` (`SEARCH_DEBOUNCE_MS`, `PAGE_SIZE`, `SERVER_FIELDS`).
- Domain identifiers in English, one term per Azerbaijani concept (`docs/GLOSSARY.md`, [[Glossary]]): parcel =
  kvartal (screen label from `useTerm().level2`), planting = əkmə, party = tərəf. Field-work lines are `WorkEntry`
  in code (`/v1/work-entries`); that term is not in the glossary file yet.
- Comments explain **why** and cite the source: prototype line (`P:14697`, `L106`), spec section (`3.06 S6:50`,
  `PF F-12`, `REGISTRY_SPEC.md 2.7`), API need (`AN-53`), owner question (`Q17`, «owner rule 19.10»). A component's
  JSDoc names the prototype screen it reproduces. Azerbaijani UI words in comments go in «guillemets».
- No `any`, no `!`, `as` only at a proven boundary with a why-comment (`JSON.parse(debouncedJson) as PlanRequest |
  null`). No dead or commented-out code. Soft limit ~150 lines per component (large dialogs exceed it today:
  `CompleteDialog.tsx` 1414 lines, `PlanDrawer.tsx` 974).

Source: `CONTRIBUTING.md` «Naming», «Code rules»; observed across `src/features/*`.

## 14. Git and commits

- Conventional Commits with a scope where useful: `feat(field-work): ...`, `fix(ui): ...`, `docs: ...`,
  `chore: ...` (see `git log`). Commit only with a green `npm run verify`.
- Husky `pre-commit`: `npx lint-staged` (Oxlint via `scripts/lint.mjs` + prettier on `*.ts,tsx`; prettier on
  `json,md,css,mjs,js`) then `npm run verify:fast` when code is staged; staged test files run themselves (ADR 0007, 0008).
- Branches `feat/...`, `fix/...`, `chore/...`; review tags `bug / risk / nit / q`; architecture decisions as ADRs in
  `docs/adr/` ([[ADR Index]], [[Decision Log]]).
- A phase is done only when the wiki is updated (see vault `CLAUDE.md` «Ingest»).

Source: `.husky/pre-commit`, `package.json` `lint-staged`, `CONTRIBUTING.md` «Git», `git log`.
