---
type: component
updated: 2026-11-09
tags: [component, form, a11y]
---
# Switch

`src/shared/ui/Switch.tsx`, Radix `Switch`. 40x22 table switch (registry status, PATTERNS.md 2.6) with
`role="switch"`; off `bg-disabled`, on `bg-brand-600`, 18px white knob (`shadow-knob`) sliding 18px. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Props

| Prop | Type | Meaning |
|---|---|---|
| `checked` | `boolean` | controlled |
| `onCheckedChange` | `(checked: boolean) => void` | |
| `label` | `string` | `aria-label` (there is no visible label) |
| `title` | `string?` | tooltip |
| `disabled` | `boolean` (default false) | 60% opacity, not-allowed cursor |

## Usage (`PartyActiveSwitch`)

```tsx
<Switch checked={party.active} onCheckedChange={handleChange} disabled={update.isPending}
  label={t('registry.toggleActive', { name: party.name })}
  title={t(party.active ? 'registry.activeHint' : 'registry.inactiveHint')} />
```

The change is a PATCH with `updatedAt` (optimistic lock) and a toast on success / failure; disable the switch while
the mutation runs.

## Gotchas
- Write-permission gated: viewers do not see it (test «a viewer sees the list without write buttons» checks
  `queryByRole('switch')`).
- Tested in `src/shared/ui/primitives.test.tsx` (click and Space).

## Where used
[[Registry]] (`PartyActiveSwitch` in `PartyTable`).

Source: `src/shared/ui/Switch.tsx`, `src/features/registry/components/PartyActiveSwitch.tsx`,
`src/test/registry.test.tsx`.

## Busy state
`loading` (2026-11-09): disabled, `aria-busy`, a 12px spinner in the knob, for a switch that saves at once ([[useInFlight]]).
