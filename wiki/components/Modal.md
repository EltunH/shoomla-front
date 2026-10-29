---
type: component
updated: 2026-10-29
tags: [component, dialog]
---
# Modal

`src/shared/ui/Modal.tsx`, Radix `Dialog` (from the `radix-ui` package). Centred card on **every** screen size, like
the prototype `.agri-modal-card` (L38-59): the overlay has 20px padding and the card is at most `100vh - 40px` tall,
so on phones it is a near-full-width card, not a separate sheet. Header and footer stay put; the middle scrolls
(owner request 11.08). Base of [[ConfirmDialog]]; sibling of [[Drawer]]. Catalog: [[Shared UI Catalog]]. Back to
[[index]].

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `open` / `onOpenChange` | `boolean` / `(open) => void` | - | controlled |
| `title` | `ReactNode` | - | `Dialog.Title` (17px `form`, 16px `confirm`) |
| `description` | `ReactNode` | - | 11px grey line under the title; without it `aria-describedby` is set to undefined on purpose (Radix warning) |
| `icon` | `ReactNode` | - | tile left of the title (delete: red trash tile) |
| `footer` | `ReactNode` | - | button strip under a hairline |
| `width` | see below | `'compact'` | max width |
| `variant` | `'form' \| 'confirm'` | `'form'` | layout |
| `children` | `ReactNode` | - | scrolling body |

## Widths

| width | Value | Prototype / users |
|---|---|---|
| `compact` | 420px | default `.agri-modal-card` |
| `narrow` | 430px | field-work cancel (P:6059) |
| `detail` | 460px | field-work entry detail (P:4415) |
| `medium` | 480px | season reopen (P:1012) |
| `large` | 520px | close season, attendance approve (`AttendanceView`) |
| `narrowWide` | 430px, and `min(880px, 92vw)` from `lg` (960px) | stocktake (P:6079: inline 430px, 5+ children) |
| `wide` | 420px, and `min(880px, 92vw)` from `lg` (960px) | content-rich modals (prototype `:has(> *:nth-child(5))`): party form / detail, archive parcel, loss, complete, attendance day, ConfirmDialog |

## Variants
- `form`: 17px title, close X (label `common.actions.close`), body padding 16 / 16, footer buttons **left**,
  primary first (registry party form: Save, Cancel, then a `dangerOutline` Delete pushed right with `ml-auto`).
- `confirm`: icon tile + 16px title, **no** close button, body 12px under the header and 20px above the buttons,
  footer `justify-end`. Used by most field-work, plantings and land dialogs (`CompleteDialog`, `CancelDialog`,
  `EntryDetailDialog`, `AttendanceView` approve, `LossDialog`, `CloseSeasonDialog`, `ReopenSeasonDialog`,
  `ReplantDialog`, `ArchiveParcelDialog`).

Footer has no `items-center`: buttons stretch to the tallest one, like the prototype. Card padding 16px 24px, from
`lg` 26px 34px. Overlay `z-60`, `bg-overlay-modal`, `animate-fade` (a Modal opened from a [[Drawer]], which is
`z-50`, stacks above it).

## Usage

```tsx
<Modal open onOpenChange={(open) => !open && onClose()} width="wide" variant="confirm" title={...}
  footer={<>
    <Button variant="secondary" size="lg" onClick={onClose}>{t('common.actions.cancel')}</Button>
    <Button type="submit" form="work-complete" size="lg" disabled={complete.isPending}>...</Button>
  </>}>
  <form id="work-complete" noValidate onSubmit={...}>...</form>
</Modal>
```

Dialogs are usually mounted only while open (`{cancelOf && <CancelDialog .../>}`) with `open` fixed to true, so form
state resets on every open. The submit button sits in `footer` and targets the form by its `form="..."` id
(`work-complete`, `work-cancel`, `attendance-day`, `loss-dialog`, `close-season`, `reopen-season`, `party-form`).
Buttons in modals are `size="lg"`.

## Gotchas
- `PartyFormDialog`'s doc comment still says «full-screen sheet on phones»; the code is a centred card on every
  width (this page follows the code).

## Where used
[[Registry]] (party form, party detail, ConfirmDialog delete), [[Orchards and Land]] (archive),
[[Plantings and Seasons]] (loss `wide`, close season `large`, reopen `medium`, replant), [[Field Work]] (complete `wide`,
attendance day `wide`, cancel `narrow`, detail `detail`, approve `large`), [[Materials and Stock]] (bulk price `large` + `list`, stocktake `narrowWide` + `confirm`). Note: the prototype's field-work cancel card also has 5+ children, so it widens to 880px from 960px too; `CancelDialog` still uses `narrow` (pre-existing, not changed in 16g). See [[Visual Parity]].

Source: `src/shared/ui/Modal.tsx`; usages: `grep -rn 'width="' src/features`.
