---
type: component
updated: 2026-12-07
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
| `tone` | `'danger' \| 'primary' \| 'dark'` | `'danger'` | `primary` = green tile and confirm, for restore-type actions; `dark` = prototype's #0f172a confirm (2026-12-05) |
| `icon` | `ReactNode` | `Trash2` (danger) / `Check` (primary) | tile icon, e.g. `RotateCcw` for an undo, `ArchiveRestore`, `Ban` |

## Changes 2026-12-05 (phase CF, audit F2-05)

Source: inventory `docs/inventory/drafts/cf1-confirm-frame.md` (24 callers, variants A-G), questions
`docs/questions/cf.md` Q709 / Q710 (Default a), gate `docs/inventory/gates/cf1-confirm-frame.md` (round 1 fail, round 2
pass); commits `068e5722` (CF1a), `bef8ceea` (CF1b), `9fffd52f` (CF1F).

- `frame` prop: `lot` (P:4463-4495), `shipment` (P:4446), `card` (plain 440: salary start P:4043, irrigation plan
  delete / end, log cancel P:2418 / 2423 / 2445), `lake` (P:3642), `ziyan` (P:6798, 380); values in the `FRAMES` table
  of `src/shared/ui/ConfirmDialog.tsx`. Variant A (registry delete, P:4106) keeps the default frame; it is 880 like the
  prototype (five children widen it).
- No `frame` (the 14 app-only confirms, Q709 a): 400 wide (P:4109); `grows` widens to 880 from 960 px (registry
  deletes, role copy, leave date; lot / shipment reopen). The `width` prop is gone.
- `tone="dark"` (Button `dark`, `bg-ink`) for the prototype's dark confirm; `description` line in the header;
  `confirmClassName`; `Modal` `classNames` per part. «İmtina» = `common.actions.dismiss`.
- Close (Q717 a, replaces the Q710 a `dismissible` prop, removed in `0561214f`): every confirm closes on Escape / outside
  click / «Ləğv et»; one with a typed reason passes `dirty` and asks first ([[UI Patterns]] «Dialog close rule», OB3 `2c1e8a7e`).
- Focus return (confirm-only, `Modal` `returnFocus`): the opener is the clicked control (one document capture-phase
  click listener, kept until the task ends) or the focused element; a confirm that replaces a detail modal in the same
  update takes the closing modal's opener (cleared after the task; a StrictMode guard). Radix returns focus only to a
  `Dialog.Trigger`, which the app does not use. Not on other modals (it re-opened quick-add pickers).
- Kept nits: G-3 (line-height pins are source-text matches), G-5 (shared `Field` label 12.5 vs 12 px).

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
