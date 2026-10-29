---
type: component
updated: 2026-10-28
tags: [component, hook]
---
# useDebouncedValue

`src/shared/hooks/useDebouncedValue.ts`, imported by path: `import { useDebouncedValue } from
'@/shared/hooks/useDebouncedValue'` (there is no `shared/hooks` index). Catalog: [[Shared UI Catalog]]. Back to
[[index]].

## API
`useDebouncedValue<T>(value: T, delayMs: number): T`. Returns `value` after it has stopped changing for `delayMs`
(a `setTimeout` reset on every change, cleared on unmount).

## Uses

1. Search (300 ms): `const q = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);` then the list query uses `q`
   ([[SearchInput]], `PartiesView`).
2. Backend preview (300 ms): debounce the **serialised** request body, never the object:

```ts
const previewJson = JSON.stringify(isPreviewable ? toRequest(...) : null);
const debouncedJson = useDebouncedValue(previewJson, 300);
const preview = usePlanPreviewQuery(useMemo(() => JSON.parse(debouncedJson) as PlanRequest | null, [debouncedJson]));
const isFresh = debouncedJson === previewJson && !preview.isPlaceholderData;
```

A new object every render would restart the timer forever; the string compares by value. `isFresh` /
`isCurrent` tells whether the figures on screen belong to the current input. Full pattern: [[Code Conventions]]
section 6.

## Where used
[[Registry]] (`PartiesView`), [[Field Work]] (`PlanDrawer`, `CompleteDialog`).

Source: `src/shared/hooks/useDebouncedValue.ts`, `src/features/field-work/components/PlanDrawer.tsx`,
`CompleteDialog.tsx`, `src/features/registry/components/PartiesView.tsx`.
