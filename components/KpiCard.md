---
type: component
updated: 2026-10-28
tags: [component, stats]
---
# KpiCard

`src/shared/ui/KpiCard.tsx` exports `KpiCard` and `kpiCardClasses`. Small stat card measured on the land KPI row
(P:719-734): 28px green icon tile (`bg-brand-50 text-brand-700`, `rounded-lg`) and an 11.5px muted label on one
line, the value below in 20px bold `tnum`. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props

| Prop | Type | Meaning |
|---|---|---|
| `icon` | `ReactNode` | lucide icon, `aria-hidden`, `size-[15px]` |
| `label` | `string` | |
| `value` | `string` | **already formatted** by the caller ([[Format Helpers]]); the number itself always comes from the backend |
| `hint` | `string?` | `title` tooltip on the label |

`kpiCardClasses` = `'rounded-[13px] border border-border bg-surface px-[15px] py-[13px]'`: the same frame for a
custom KPI body (e.g. the «tezliklə» tenure placeholder in `LandKpis`).

## Usage

```tsx
<div className="mb-[14px] grid grid-cols-2 gap-3 md:grid-cols-5">
  <ComingSoon className="*:flex-1">
    <KpiCard icon={<Trees aria-hidden className="size-[15px]" />} label={t('land.kpi.orchards')} value="—" />
  </ComingSoon>
  <KpiCard icon={<Grid3x3 aria-hidden className="size-[15px]" />} label={level2} value={formatNumber(parcelCount)} />
  <KpiCard icon={<Ruler aria-hidden className="size-[15px]" />} label={t('land.kpi.area')}
    value={t('land.kpi.hectares', { value: formatHectares(areaM2) })} />
</div>
```

Loading: one `<Skeleton className="mb-[14px] h-[62px]" />` for the row; error: `ErrorState` ([[Data States]]).
Cards without a backend figure: wrap in [[ComingSoon]].

## Where used
[[Orchards and Land]] (`LandKpis`). `PlantingKpis` ([[Plantings and Seasons]]) has its own markup. Dashboard will
reuse KpiCard.

Source: `src/shared/ui/KpiCard.tsx`, `src/features/land/components/LandKpis.tsx`.
