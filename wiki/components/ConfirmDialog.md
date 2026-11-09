---
type: component
updated: 2026-11-09
tags: [component, dialog]
---
# ConfirmDialog

`src/shared/ui/ConfirmDialog.tsx`, built on [[Modal]] (`width="wide"`, `variant="confirm"`). Confirmation of a cancel,
delete, undo, deactivate or restore (PATTERNS.md section 12; owner rule 2026-10-29 in [[Working Rules]]: these are
never one click): icon tile, secondary Cancel + red (or green) confirm, both `size="lg"`, buttons right. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `open` / `onOpenChange` | `boolean` / `(open) => void` | - | controlled; Cancel calls `onOpenChange(false)` |
| `title` | `string` | - | |
| `children` | `ReactNode` | - | body, stacked with 12px gaps, 13.5px text, line height 1.55 |
| `confirmLabel` | `string` | - | e.g. `t('common.actions.delete')` |
| `onConfirm` | `() => void` | - | |
| `isPending` | `boolean` | `false` | disables confirm and Cancel, sets `aria-busy`, and ignores Escape / outside click while the request runs |
| `isBlocked` | `boolean` | `false` | keeps the dialog readable but disables confirm (open balance) |
| `tone` | `'danger' \| 'primary'` | `'danger'` | `primary` = green tile and confirm, for restore-type actions |
| `icon` | `ReactNode` | `Trash2` (danger) / `Check` (primary) | tile icon, e.g. `RotateCcw` for an undo, `ArchiveRestore`, `Ban` |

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

Restore (green): `<ConfirmDialog tone="primary" icon={<ArchiveRestore aria-hidden className="size-4" />} ...>`
(`ArchivedParcels`).

## Gotchas
- Only for plain yes/no confirmations. Confirmations that need input (reason, date) use [[Modal]] `variant="confirm"`
  with a form (`CancelDialog`, `ArchiveParcelDialog`).
- Close it from the mutation's `onSuccess`, or let the success unmount it (archive restore); it cannot be dismissed
  while pending.
- Text that names what is removed (e.g. the PHI resolution reason) is captured when the dialog opens, so the closing
  frame does not show the new state.
- Tested in `src/shared/ui/primitives.test.tsx` («confirms, cancels, and disables the action when blocked»); each
  caller tests cancel (no request) and confirm.

## Where used
[[Registry]] (`DeletePartyDialog`, `PartyActiveSwitch` deactivation), [[Orchards and Land]] (`ArchivedParcels`
restore), [[Field Work]] (`EntryPhiBlock` «Geri al»).

Source: `src/shared/ui/ConfirmDialog.tsx`, `src/features/registry/components/DeletePartyDialog.tsx`.

## Busy state
Request guard (2026-11-09): the confirm runs `onConfirm` through [[useInFlight]] and shows the spinner until its promise settles; pass the `mutateAsync` promise, not a `mutate` call. Cancel, Escape and outside click wait too.
