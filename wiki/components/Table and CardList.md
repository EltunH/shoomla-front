---
type: component
updated: 2026-10-28
tags: [component, list, responsive]
---
# Table and CardList

`src/shared/ui/Table.tsx` exports compound parts `Table`, `TableHead`, `Th`, `Tr`, `Td` (PATTERNS.md section 3; one
file on purpose, the parts only make sense together). Phone card lists are feature components. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Parts

| Part | Props | Renders |
|---|---|---|
| `Table` | `ComponentProps<'table'>` | `<div className="overflow-x-auto"><table className="w-full border-collapse">` |
| `TableHead` | `ComponentProps<'thead'>` | `thead` with `bg-canvas` |
| `Th` | `align?: 'left' \| 'right'` (default left) | `scope="col"`, 11.5px semibold uppercase `text-subtle`, `px-5 py-3`, tracking 0.04em |
| `Tr` | `isDimmed?: boolean` | `border-t border-divider hover:bg-canvas`; `isDimmed` = `opacity-50` (inactive party) |
| `Td` | `align?: 'left' \| 'right'`, `isNumeric?: boolean` | 13px `text-ink-3`, `px-5 py-[13px]`; `isNumeric` = right, nowrap, `tnum` |

`TableHead` takes a plain `<tr>` child; body rows go in a plain `<tbody>` with `Tr`. A screen-reader-only header for
the action column: `<Th><span className="sr-only">{t('registry.columns.actions')}</span></Th>`.

## Responsive pattern (ADR 0006, `md` = 820px)

```tsx
<div className="hidden md:block"><PartyTable ... /></div>
<div className="md:hidden"><PartyCardList ... /></div>
```

Card lists stay feature components (`PartyCardList` = `<ul className="flex flex-col gap-2 p-[10px]">`,
`ParcelCardList`) until a third module repeats one. Paging: a secondary «load more» [[Button]]
(`common.actions.loadMore`, `className="min-h-11"`) under the list when `query.hasNextPage`.

## Gotchas
- Only [[Registry]] uses the shared parts. `ParcelTable` ([[Orchards and Land]]) writes its own `<table>` (rows
  grouped by product, prototype ledger); the field-work journal (`JournalCard`, [[Field Work]]) uses a
  `min-w-[1200px] table-fixed` table that scrolls horizontally on every width and has no card list. Reuse the
  shared parts for a new flat list.
- jsdom renders both table and cards; tests assert on `findByRole('table')`, Playwright switches on `isMobile`.
- Icon actions in rows: [[IconButton]]; status toggle: [[Switch]]; status pill: [[Badge]].

## Where used
[[Registry]] (`PartyTable`, `PartyCardList`). Around them: [[Data States]], [[Card]].

Source: `src/shared/ui/Table.tsx`, `src/features/registry/components/PartyTable.tsx`, `PartyList.tsx`,
`PartyCardList.tsx`, `src/features/land/components/ParcelList.tsx`, `ParcelTable.tsx`,
`src/features/field-work/components/JournalCard.tsx`.
