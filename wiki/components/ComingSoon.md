---
type: component
updated: 2026-10-28
tags: [component, placeholder]
---
# ComingSoon

`src/shared/ui/ComingSoon.tsx`. Wraps a prototype control whose backend is not ready yet (owner answer Q17 in
[[Open Questions]]): the control stays visible (visual parity) but inert. Catalog: [[Shared UI Catalog]]. Back to
[[index]].

## API
`ComingSoon({ children: ReactNode, className?: string })` renders
`<span title={t('common.soon')} className="inline-flex cursor-not-allowed *:pointer-events-none">`, the children,
and an sr-only `common.soon` («Tezliklə», coming soon) text.

## Usage

```tsx
{/* Sort finder needs per-row varieties (L-35); visible, disabled (owner answer Q17). */}
<ComingSoon className="*:flex-1">
  <Button variant="secondary" size="page" disabled>
    <SlidersHorizontal aria-hidden className="size-[15px]" />
    {t('land.filter')}
  </Button>
</ComingSoon>
```

## Gotchas
- The wrapped control must set `disabled` itself; ComingSoon only adds the tooltip, cursor and sr text.
- Inside [[PageHeader]] actions pass `className="*:flex-1"` so the button keeps its share of the phone row; in a KPI
  grid the same class lets the [[KpiCard]] fill the cell.
- Add a comment naming the API need it waits for, and list it in repo `docs/design/VISUAL_DIFF.md`.

## Where used
Top bar bell count ([[Auth and Shell]], `TopBar`; the global search was built 2026-12-02, AU5), İmport / İxrac ([[Registry]] `PartiesView`,
[[Field Work]] `FieldWorkView`), «Filtr», terminology toggle, «Bağ» and «Mülkiyyət / İcarə» KPI cards, archive
«Səbəb» ([[Orchards and Land]]), planting / loss / seasons controls ([[Plantings and Seasons]]: `ParcelPlantingList`,
`ParcelPlantingPanel`, `PlantingDrawer`, `PlantingKpis`, `SeasonsPanel`, `LossDialog`). Full list with the API need
behind each: repo `docs/design/VISUAL_DIFF.md`. Related: [[Visual Parity]], [[API Needs]].

Source: `src/shared/ui/ComingSoon.tsx`, `src/features/land/components/LandHeader.tsx`, `LandKpis.tsx`; tested in
`src/shared/ui/primitives.test.tsx`.
