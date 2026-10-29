---
type: component
updated: 2026-10-28
tags: [component, status]
---
# Badge

`src/shared/ui/Badge.tsx`. Status pill, the prototype's status badge helper (PATTERNS.md section 7):
`inline-block rounded-full px-[10px] py-[3px] text-badge font-semibold whitespace-nowrap`. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Props
`{ tone?: 'success' | 'neutral' | 'danger' | 'pending' | 'progress' | 'info'; children: ReactNode }`. No
`className` prop.

| tone | Colours | Meaning in use |
|---|---|---|
| `success` | `bg-brand-100 text-brand-700` | active party, owned land, work «tamamlandı» (completed) |
| `neutral` (default) | `bg-divider text-ink-3` | inactive party |
| `danger` | `bg-danger-soft text-danger-strong` | work «ləğv» (cancelled) |
| `pending` | `bg-pending-soft text-pending` (orange) | work pending / partial («gözləmə») |
| `progress` | `bg-progress-soft text-progress` (blue) | - |
| `info` | `bg-info-soft text-info` | leased land (`TenureBadge`) |

## Usage
Map a status union to a tone in the feature, not inline:

```ts
// features/field-work/format.ts (prototype statusBadge P:8229)
export const STATUS_TONE: Record<WorkStatus, 'success' | 'danger' | 'pending'> = {
  PENDING: 'pending', COMPLETED: 'success', PARTIAL: 'pending', CANCELLED: 'danger',
};
<Badge tone={STATUS_TONE[entry.status]}>{t(`fieldWork.status.${entry.status}`)}</Badge>
```

## Where used
[[Registry]] (`PartyCardList`), [[Orchards and Land]] (`TenureBadge`, `ParcelDetailView`), [[Field Work]]
(`JournalCard`, `EntryDetailDialog`).

Source: `src/shared/ui/Badge.tsx`, `src/features/field-work/format.ts`, `src/features/land/components/TenureBadge.tsx`.
