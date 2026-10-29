---
type: component
updated: 2026-10-28
tags: [component, layout]
---
# Card

`src/shared/ui/Card.tsx`. White bordered panel as a `<section>`: `overflow-hidden rounded-card border border-border
bg-surface`. Cards have **no shadow** in the prototype (TOKENS.md section 5). Catalog: [[Shared UI Catalog]]. Back to
[[index]].

## Props
`ComponentProps<'section'>`; `className` merges last via `cn`, so a caller can strip the frame on phones.

## Usage

```tsx
<Card>
  <div className="border-b border-divider px-4 py-[11px]"><SearchInput ... /></div>
  <PartyList ... />
</Card>

// The phone list has no outer panel in the prototype; only the desktop ledger is framed (ParcelList):
<Card className="max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent">...</Card>
```

## Gotchas
- [[KpiCard]] has its own frame (`kpiCardClasses`, 13px radius), not Card.
- `JournalCard` ([[Field Work]]) spells the same classes on its own `<section>`; prefer `Card` in new code.

## Where used
[[Registry]] (`PartiesView`), [[Orchards and Land]] (`ParcelList`, `ParcelDetailView`, `ParcelRowGroups`,
`ArchivedParcels`, `LakesCard`), [[Plantings and Seasons]] (`ParcelPlantingList`).

Source: `src/shared/ui/Card.tsx`, `src/features/land/components/ParcelList.tsx`,
`src/features/registry/components/PartiesView.tsx`.
