---
type: component
updated: 2026-10-28
tags: [component, states]
---
# Data States

Every data view renders three states before its content: loading, error, empty (CONTRIBUTING «Forms and errors»).
Components: `Skeleton`, `ListSkeleton` (`src/shared/ui/Skeleton.tsx`), `ErrorState`, `EmptyState`. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Skeleton / ListSkeleton
- `Skeleton({ className? })`: `aria-hidden` grey pulsing block (`animate-pulse rounded-control bg-divider`); size it
  with `className` (`<Skeleton className="mb-[14px] h-[62px]" />` for the land KPI row).
- `ListSkeleton({ rows = 5 })`: `role="status"`, `aria-live="polite"`, sr-only `common.states.loading`, then `rows`
  40px skeletons in `p-4`. Also the router's `hydrateFallbackElement` and the `RequireAuth` / `AppLayout` loading
  state.

## ErrorState
`ErrorState({ error: unknown, onRetry?: () => void })`: red bordered card, `role="alert"`, `OctagonAlert` icon, title
`common.states.errorTitle`, message `t(errorMessageKey(error))` (maps `ApiError.code` to `common.errors.*`, see
[[Code Conventions]] section 4), and a secondary Retry button (`common.actions.retry`) when `onRetry` is given.

## EmptyState
`EmptyState({ title: string, description?: string, icon?: ReactNode, action?: ReactNode })`: dashed card
(PATTERNS.md section 15), optional 46px green icon tile, bold 15px title, grey description (max 420px), optional
action node (a [[Button]]). Also used by `ModulePlaceholderPage` and `NotFoundPage`.

## Pattern

```tsx
if (query.isPending) return <ListSkeleton />;
if (query.isError)
  return <div className="p-4"><ErrorState error={query.error} onRetry={() => void query.refetch()} /></div>;
const parties = query.data.pages.flatMap((page) => page.items);
if (parties.length === 0)
  return <div className="p-4"><EmptyState icon={<Users aria-hidden className="size-[22px]" />}
    title={t(isSearching ? 'registry.noMatches' : 'registry.empty')} /></div>;
```

Several queries at once: a lookups hook returns `isPending`, `error`, `retry` for all of them
(`useFieldWorkLookups`), and the view does `if (lookups.isPending) return <ListSkeleton rows={6} />; if
(lookups.error) return <ErrorState error={lookups.error} onRetry={lookups.retry} />;`. While filters change, keep
data on screen with `placeholderData: keepPreviousData` instead of a skeleton.

## Where used
ListSkeleton / ErrorState: [[Auth and Shell]], [[Registry]], [[Orchards and Land]], [[Plantings and Seasons]],
[[Field Work]]. Skeleton: land (`LandKpis`, `LakesCard`), plantings (`SeasonStrip`, `SeasonsPanel`,
`PlantingHistory`). EmptyState: [[Registry]] (`PartyList`), [[Orchards and Land]] (`ParcelList`), placeholder and
404 pages. See [[Table and CardList]].

Source: `src/shared/ui/Skeleton.tsx`, `ErrorState.tsx`, `EmptyState.tsx`, `src/shared/api/errorMessage.ts`,
`src/features/registry/components/PartyList.tsx`, `src/features/field-work/components/FieldWorkView.tsx`.
