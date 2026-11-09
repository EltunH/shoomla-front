---
type: component
updated: 2026-11-09
tags: [component, button]
---
# Button

`src/shared/ui/Button.tsx`, exported from `@/shared/ui` with type `ButtonProps`. Prototype buttons (PATTERNS.md
section 1), built with `cva`. Icon-only buttons use [[IconButton]] instead. Catalog: [[Shared UI Catalog]]. Back to
[[index]].

## Props
`ButtonProps = ComponentProps<'button'> & { variant?, size?, asChild?: boolean }`. `type` defaults to `"button"`
(pass `type="submit"` explicitly, usually with `form="<form id>"` from a dialog footer). `className` merges last via
`cn`. `asChild` renders the child element (e.g. a router `Link`) with button styles through Radix `Slot`.

Base: `inline-flex items-center justify-center gap-[7px] rounded-control font-semibold whitespace-nowrap`,
`disabled:cursor-not-allowed`, `pointer-coarse:min-h-11` (44px touch target).

## Loading (owner rule 2026-11-09)
`loading` makes the button disabled with `aria-busy`, and puts a 16px `LoaderCircle` spinner over the label; the label
stays, transparent (`opacity-0`, not `invisible`: a hidden label leaves the accessibility tree and the busy button
would have no name), so the width does not jump. Pair it with [[useInFlight]]. `LoadingLabel` (also exported) is the
same inside for a plain `<button>`.

## Variants

| variant | Look | Typical use |
|---|---|---|
| `primary` (default) | `bg-brand-600` white text, hover `brand-700`, disabled `bg-disabled` | save / add / main action |
| `secondary` | white, `border-border`, `text-ink-2`, hover slightly darker | cancel, secondary actions, retry, load more |
| `danger` | `bg-danger` white, hover `danger-strong` | confirm destructive (`ConfirmDialog`, `CancelDialog`, `LossDialog`) |
| `dangerOutline` | white, `border-danger-border`, `text-danger-strong`, hover `danger-tint` | Delete inside an edit form (party form, pushed right with `ml-auto`) |
| `link` | no padding, `text-muted`, hover `ink-2` | text-only action (not used yet) |

## Sizes

| size | Padding / text | Use |
|---|---|---|
| `sm` | 7px 12px, 12px text | small inline actions (search «clear», parcel detail and planting panel actions, attendance) |
| `md` (default) | 8px 14px, 13px | general |
| `page` | 8px 14px, 13px; 10px vertical below `md` | [[PageHeader]] actions (prototype `R.pageActionBtn`) |
| `lg` | 10px 18px, 14px | every [[Modal]] / [[Drawer]] footer button |
| `block` | full width, 12px padding, 15px | login, forgot password submit |

## Usage

```tsx
<Button size="page" onClick={dialogs.openCreate}>
  <Plus aria-hidden className="size-[15px]" />
  {t(`registry.form.newTitle.${type}`)}
</Button>
<Button type="submit" form="party-form" size="lg" disabled={mutation.isPending || !hasName} aria-busy={mutation.isPending}>
  {t(party ? 'common.actions.save' : 'common.actions.add')}
</Button>
<Button asChild size="block" className="mt-6"><Link to={ROUTES.login}>...</Link></Button>
```

## Gotchas
- While a mutation runs: `disabled={mutation.isPending}` plus `aria-busy={mutation.isPending}`.
- Icons inside: lucide, `aria-hidden`, `size-[15px]`; the 7px gap is built in.
- A prototype button without a backend: `disabled` + [[ComingSoon]].

## Where used
Everywhere: app (`RouteErrorBoundary`), pages (`NotFoundPage`), all features. Counts in features: `secondary` x32,
`size="lg"` x30, `page` x7, `sm` x8, `block` x3.

Source: `src/shared/ui/Button.tsx`, `src/features/registry/components/PartyFormDialog.tsx`,
`src/features/registry/components/PartiesView.tsx`, `src/features/auth/components/ForgotPasswordFlow.tsx`.
