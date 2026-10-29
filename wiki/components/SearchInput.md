---
type: component
updated: 2026-10-28
tags: [component, form, list]
---
# SearchInput

`src/shared/ui/SearchInput.tsx`. List search field (PATTERNS.md section 5): plain `type="search"` input without an
icon (measured on the prototype: padding 8px 10px, 12.5px text, `rounded-control`), plus a secondary `sm` «clear»
[[Button]] (`common.actions.clear`) that appears once something is typed. Catalog: [[Shared UI Catalog]]. Back to
[[index]].

## Props
`{ value: string; onChange: (value: string) => void; placeholder: string; label: string }` (`label` = `aria-label`).
Controlled; it does not debounce.

## Usage: URL state + debounce

```tsx
const SEARCH_DEBOUNCE_MS = 300;
const [searchParams, setSearchParams] = useSearchParams();
const search = searchParams.get('q') ?? '';
const q = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
const query = usePartiesQuery(farmId, { type, q });
const handleSearch = (value: string) => setSearchParams(value ? { q: value } : {}, { replace: true });

<SearchInput value={search} onChange={handleSearch}
  label={t('registry.searchLabel')} placeholder={t('registry.searchPlaceholder')} />
```

Search text lives in the URL (`?q=`, ARCHITECTURE «State»), the query uses the debounced value
([[useDebouncedValue]]), and the backend does the matching.

## Where used
[[Registry]] (`PartiesView`, inside the list [[Card]] header).

Source: `src/shared/ui/SearchInput.tsx`, `src/features/registry/components/PartiesView.tsx`.
