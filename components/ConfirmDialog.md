---
type: component
updated: 2026-10-28
tags: [component, dialog]
---
# ConfirmDialog

`src/shared/ui/ConfirmDialog.tsx`, built on [[Modal]] (`width="wide"`, `variant="confirm"`). Destructive confirmation
(PATTERNS.md section 12): red trash tile (`Trash2` on `bg-danger-tint`), secondary Cancel + red confirm, both
`size="lg"`, buttons right. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `open` / `onOpenChange` | `boolean` / `(open) => void` | - | controlled; Cancel calls `onOpenChange(false)` |
| `title` | `string` | - | |
| `children` | `ReactNode` | - | body, stacked with 12px gaps, 13.5px text, line height 1.55 |
| `confirmLabel` | `string` | - | e.g. `t('common.actions.delete')` |
| `onConfirm` | `() => void` | - | |
| `isPending` | `boolean` | `false` | disables confirm and sets `aria-busy` while the request runs |
| `isBlocked` | `boolean` | `false` | keeps the dialog readable but disables confirm (open balance) |

## Usage (registry delete, `DeletePartyDialog`)

```tsx
const isBlocked = Boolean(party.balance) || isBalanceBlock(remove.error);   // rule 3.10.5-balance
<ConfirmDialog open onOpenChange={onOpenChange} title={t('registry.delete.title')}
  confirmLabel={t('common.actions.delete')} onConfirm={handleConfirm}
  isPending={remove.isPending} isBlocked={isBlocked}>
  <p><Trans i18nKey="registry.delete.body" values={{ name: party.name, list: ... }} components={{ strong: <strong /> }} /></p>
  {isBlocked && <Callout tone="danger">{t('registry.delete.blocked')}</Callout>}
  <p className="text-label text-muted">{t('registry.delete.advice')}</p>
</ConfirmDialog>
```

The block is known up front when the list carries the balance (AN-2), otherwise learned from the backend's 422
rule; the reason is a [[Callout]] in the body.

## Gotchas
- Only for plain yes/no deletes. Confirmations that need input (reason, date) use [[Modal]] `variant="confirm"`
  with a form (`CancelDialog`, `ArchiveParcelDialog`).
- Tested in `src/shared/ui/primitives.test.tsx` («confirms, cancels, and disables the action when blocked»).

## Where used
[[Registry]] (`DeletePartyDialog`) only.

Source: `src/shared/ui/ConfirmDialog.tsx`, `src/features/registry/components/DeletePartyDialog.tsx`.
