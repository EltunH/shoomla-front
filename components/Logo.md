---
type: component
updated: 2026-10-28
tags: [component, brand, shell]
---
# Logo

`src/shared/ui/Logo.tsx`. Shoomla brand image (`<img alt="Shoomla">`, default `h-8 w-auto`). The brand set comes
from the design export (`brend/shoomla`); the prototype still shows the old «agri» placeholder, so here the code,
not the prototype, is the reference. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props
`{ variant?: 'color' | 'white' | 'mark'; className?: string }` (default `color`).

| variant | File | Use |
|---|---|---|
| `color` | `src/shared/assets/brand/shoomla-loqo.svg` | top bar, light background |
| `white` | `shoomla-loqo-ag.svg` | dark / green background (auth brand panel) |
| `mark` | `shoomla-isare.svg` | square symbol only (phone top bar, `md:hidden`, like the prototype's mobile header) |

## Where used
[[Auth and Shell]]: `TopBar` (`<Logo className="h-7" />`, `<Logo variant="mark" className="size-8" />`),
`AuthLayout` (`<Logo variant="white" className="relative h-9 self-start" />`).

Source: `src/shared/ui/Logo.tsx`, `src/app/layout/TopBar.tsx`, `src/features/auth/components/AuthLayout.tsx`.
