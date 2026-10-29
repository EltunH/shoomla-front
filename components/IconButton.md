---
type: component
updated: 2026-10-28
tags: [component, button, a11y]
---
# IconButton

`src/shared/ui/IconButton.tsx`. Icon-only button with a required accessible name. Text buttons: [[Button]]. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Props
`Omit<ComponentProps<'button'>, 'children' | 'aria-label'> & { label: string; icon: ReactNode; variant?; size? }`.
`label` becomes both `aria-label` and `title` (tooltip); `type` defaults to `"button"`. Touch screens get a 44px
square (`pointer-coarse:size-11`).

| variant | Look | Used in |
|---|---|---|
| `ghost` (default) | transparent, `rounded-lg`, `text-ink-3`, hover `bg-divider` | top bar menu / collapse, drawer close, wizard remove-row |
| `outline` | white, border, `rounded-control`, hover `bg-canvas` | plantings panel (`ParcelPlantingPanel`) |
| `row` | white, border, `rounded-chip` (7px) | table row action (party edit pencil) |

| size | Box |
|---|---|
| `sm` | 32px |
| `md` (default) | 34px |
| `lg` | 36px |

## Usage

```tsx
<IconButton variant="row" size="sm" label={`${t('common.actions.edit')}: ${party.name}`}
  icon={<Pencil className="size-[13px]" />} onClick={() => onEdit(party)} />
```

Make the label specific when the same button repeats per row (edit + party name), so screen readers can tell the
rows apart.

## Where used
[[Auth and Shell]] (`TopBar`: open menu, collapse nav), [[Drawer]] (close), [[Orchards and Land]] (`StepRows`,
`StepSections`), [[Plantings and Seasons]] (`ParcelPlantingPanel`, `PlantingDrawer`), [[Registry]] (`PartyTable`).

Source: `src/shared/ui/IconButton.tsx`, `src/app/layout/TopBar.tsx`, `src/features/registry/components/PartyTable.tsx`.
