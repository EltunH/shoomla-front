---
type: component
updated: 2026-10-28
tags: [component, feedback]
---
# Toast

`toast` (`src/shared/ui/toast.ts`) and `Toaster` (`src/shared/ui/Toaster.tsx`), a thin wrapper over `sonner`.
Features import `toast` from `@/shared/ui` only, never from `sonner`. Catalog: [[Shared UI Catalog]]. Back to
[[index]].

## API

| Call | Duration | Left border |
|---|---|---|
| `toast.success(message: string)` | 4 s | `border-l-brand-600` |
| `toast.error(message: string)` | 6 s | `border-l-danger` |
| `toast.warning(message: string)` | 4 s | `border-l-warning-accent` |

`Toaster`: top-right, at most 4 visible (PATTERNS.md section 13); card `rounded-callout border-l-4 bg-surface
text-body font-semibold text-ink shadow-toast`. Mounted once in `src/app/App.tsx` and in `renderApp` for tests.

## Usage

```tsx
onSuccess: (saved) => { toast.success(t('registry.toast.created', { name: saved.name })); onOpenChange(false); },
onError: (error) => { if (!applyServerError(error, form.setError, ...)) toast.error(t(errorMessageKey(error))); },
```

Rule of thumb: an error that belongs to a field goes on the field ([[Field]]); a whole-request error or a success
goes to a toast. Messages are already translated strings.

## Gotchas
- `toast.warning` exists but no feature calls it yet.
- In RTL tests the toast text is found with `screen.findByText(...)` because `renderApp` mounts the Toaster
  (`expect(await screen.findByText(t('plantings.closeDialog.done'))).toBeInTheDocument()` in
  `src/test/plantings.test.tsx`).

## Where used
[[Registry]], [[Orchards and Land]], [[Plantings and Seasons]], [[Field Work]] (every mutation).

Source: `src/shared/ui/toast.ts`, `src/shared/ui/Toaster.tsx`, `src/app/App.tsx`, `src/test/renderApp.tsx`.
