---
type: component
updated: 2026-12-04
tags: [component, feedback]
---
# Toast

`toast` (`src/shared/ui/toast.ts`, a small store) and `Toaster` (`src/shared/ui/Toaster.tsx`), built to the prototype
toast (owner 2026-10-30; `sonner` removed, it cannot draw the icon circle, the bar or the plain top-down stack). Features
import `toast` from `@/shared/ui` only. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## API

| Call | Duration | Accent | Icon | Role |
|---|---|---|---|---|
| `toast.success(message: string)` | 4 s | `brand-600` | ✓ | `status` |
| `toast.error(message: string)` | 6 s | `danger` | ! | `alert` |
| `toast.warning(message: string)` | 4 s | `warning-accent` | ! | `status` |

The prototype has these three kinds, no info. `Toaster` (P:3928, P:7457-7462, PATTERNS.md section 13): top 16, right 16,
`z-[130]`, width `min(360px, 100vw - 32px)`, gap 10, newest at the bottom, at most 4 (the oldest leaves), the same
message within 1.5 s is dropped. Card radius 10, 4px accent edge, 22px round icon, 13px / 600 text, «×», a 3px bar that
runs down the lifetime; slides in from the right, leaves with no animation. A button covers the card: a click anywhere
closes, the keyboard reaches it. Measured against the prototype at 1280: same card box, padding, icon and text.
`Modal` and `Drawer` pass `keepOpenOnToast` to `onInteractOutside`, so closing a toast never closes the form under it.
Mounted once in `src/app/App.tsx` and in `renderApp` for tests; unmounting clears the stack.

## Usage

```tsx
x.mutateAsync(body).then(
  (saved) => { toast.success(t('registry.toast.created', { name: saved.name })); onOpenChange(false); },
  (error) => { if (!applyServerError(error, form.setError, ...)) toast.error(t(errorMessageKey(error))); },
);
```

The toast follows the `mutateAsync` promise, not per-call `mutate(vars, { onSuccess })` callbacks: TanStack drops
those when the caller unmounts or remounts before the mutation settles (group MX 2026-12-04, [[Code Conventions]] «The
answer comes from the `mutateAsync` promise»).

Rule of thumb: an error that belongs to a field goes on the field ([[Field]]); a whole-request error or a success
goes to a toast. Messages are already translated strings.

## Gotchas
- `toast.warning` exists but no feature calls it yet.
- `aria-live` on the stack keeps it out of the `aria-hidden` an open Radix modal puts on the page.
- In RTL tests the toast text is found with `screen.findByText(...)` because `renderApp` mounts the Toaster
  (`expect(await screen.findByText(t('plantings.closeDialog.done'))).toBeInTheDocument()` in
  `src/test/plantings.test.tsx`).

## Where used
[[Registry]], [[Orchards and Land]], [[Plantings and Seasons]], [[Field Work]] (every mutation).

Source: `src/shared/ui/toast.ts`, `src/shared/ui/Toaster.tsx`, `src/app/App.tsx`, `src/test/renderApp.tsx`.
