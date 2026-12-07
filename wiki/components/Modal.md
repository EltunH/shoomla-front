---
type: component
updated: 2026-12-07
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
| `dirty` / `busy` | `boolean` | `false` | close rule (Q717 a, OB3 `2c1e8a7e`): `dirty` asks «Yazdıqlarınız yadda saxlanmayıb. Bağlansın?» before Escape / outside click / × / `DialogClose` close; `busy` closes nothing. See [[UI Patterns]] «Dialog close rule»; `dismissible` removed (`0561214f`) |

## Widths

| width | Value | Prototype / users |
|---|---|---|
| `compact` | 420px | default `.agri-modal-card` |
| `narrow` | 430px | no current user (field-work cancel moved to `narrowWide` 2026-10-30) |
| `detail` | 460px | field-work entry detail (P:4415) |
| `medium` | 480px | season reopen (P:1012) |
| `large` | 520px | close season, attendance approve (`AttendanceView`) |
| `movement` | 440px | cashbook movement detail (P:3311) |

Prop `grows` (2026-10-30): a prototype card with five or more children widens to `min(880px, 92vw)` from 960px
(`.agri-modal-card:has(> *:nth-child(5))`, L59); used with `narrow` (stocktake, field-work cancel) and `movement`.
`wide` stays as compact + the same rule. The one-off `narrowWide` token was replaced by `narrow` + `grows`.

| `wide` | 420px, and `min(880px, 92vw)` from `lg` (960px) | content-rich modals (prototype `:has(> *:nth-child(5))`): party form / detail, archive parcel, loss, complete, attendance day, ConfirmDialog |

## Variants
- `form`: 17px title, close X (label `common.actions.close`), body padding 16 / 16, footer buttons **left**,
  primary first (registry party form: Save, Cancel, then a `dangerOutline` Delete pushed right with `ml-auto`).
- `confirm`: icon tile + 16px title, **no** close button, body 12px under the header and 20px above the buttons,
  footer `justify-end`. Used by most field-work, plantings and land dialogs (`CompleteDialog`, `CancelDialog`,
  `EntryDetailDialog`, `AttendanceView` approve, `LossDialog`, `CloseSeasonDialog`, `ReopenSeasonDialog`,
  `ReplantDialog`, `ArchiveParcelDialog`).
- `card` (2026-11-06, A3-SZ S1): the prototype's plain fixed cards of the seasons (P:1008-1060): overlay `bg-overlay`
  (.45) with 16px padding, card padding 20, no line under the title or above the buttons, 14px between parts, 16px
  title, no close X, buttons on the right, the whole card scrolls when the screen is short (P:1030). Used by
  `CloseSeasonDialog`; reopen and the sort modal follow in A3-SZ S2 / S3.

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
attendance day `wide`, cancel `narrow` + `grows`, detail `detail`, approve `large`), [[Materials and Stock]] (bulk price `large` + `list`, stocktake `narrow` + `grows` + `confirm`, movement detail `movement` + `grows`). See [[Visual Parity]].

Source: `src/shared/ui/Modal.tsx`; usages: `grep -rn 'width="' src/features`.

## Changes 2026-11-05 (A3-PD)
- Escape in an open search list closes only the list, the dialog stays (owner OQ-32 a); checked live on the
  materials «Transfer» dialog.

## Changes 2026-12-05 (group AV)
- New prop `closeButton?: boolean` (default `true`, `src/shared/ui/Modal.tsx:126-127`, used at `:307`): `false` drops
  the × from the head of a `form` card; Escape and the footer still close. One caller: the finance record detail
  (`ExpenseDetailDialog.tsx`, audit M-14, P:3445; AV3 `50b47b55`). Every other caller keeps its ×.
- Props this page did not list yet (seen in the code 2026-12-05): width `record` (`max-w-[700px]`, finance record
  detail P:3358, `Modal.tsx:24-25`) and `maxHeight` (`'85vh' | '86vh' | '88vh' | '90vh'`, `:108`). AV4 `c63a5ce7` puts
  the lot card on `maxHeight="85vh"` (F2-12); AVF `a8709ff6` gives the lot card `grows` (880 at 1280, audit F2-06),
  `Modal` itself untouched.
- Gate `docs/inventory/gates/av-group.md` round 1 pass; see [[Finance]] «Changes 2026-12-05 (group AV)».
