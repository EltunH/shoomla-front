---
type: component
updated: 2026-12-07
tags: [component, dialog]
---
# Drawer

`src/shared/ui/Drawer.tsx`, Radix `Dialog` sliding in from the right (PATTERNS.md section 10, prototype drawer shell
L44-55). Full width on phones, a share of the viewport from `md` (820px). For create / edit flows whose prototype
screen is a drawer. Sibling of [[Modal]]. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `open` / `onOpenChange` | `boolean` / `(open) => void` | - | controlled |
| `title` | `ReactNode` | - | 17px bold |
| `description` | `ReactNode` | - | 12.5px grey line (land wizard: step x of 4, name, farm) |
| `footer` | `ReactNode` | - | button strip, `justify-end`, top border |
| `width` | `'md' \| 'ml' \| 'lg' \| 'xl'` | `'lg'` | desktop width |
| `children` | `ReactNode` | - | scrolling body, content column centred at max 1060px |

| width | Desktop value | Used by |
|---|---|---|
| `md` | `min(80vw, 560px)` | - |
| `ml` | `min(80vw, 950px)` | `PlantingDrawer` (P:8450) |
| `lg` | `80vw` (prototype shell) | `ParcelWizard` (default) |
| `xl` | `min(80vw, 1150px)` | `PlanDrawer` (field-work plan) |

Layout: header `px-6 py-5`, `lg:px-12`, close button = [[IconButton]] (`X`, label `common.actions.close`); body
`px-6 py-[22px]`, `lg:px-12 lg:py-[30px]`; footer `px-6 py-[18px]`. Overlay `z-50 bg-overlay`; panel
`animate-drawer`, `shadow-drawer`.

## Usage

```tsx
<Drawer open onOpenChange={(open) => !open && onClose()} width="xl" title={t('fieldWork.plan.title')}
  footer={<>
    <Button variant="secondary" size="lg" onClick={onClose}>{t('common.actions.cancel')}</Button>
    <Button type="submit" form="work-plan" size="lg" disabled={...}>...</Button>
  </>}>
  <form id="work-plan" noValidate onSubmit={...}>...</form>
</Drawer>
```

Form ids in use: `work-plan`, `planting-drawer`, `parcel-wizard`.

## Gotchas
- A [[Modal]] opened from a drawer stacks above it (Modal overlay is `z-60`).
- Fields inside drawers use `Field size="compact"` (planting, plan) or `size="large"` (land wizard), see [[Field]].
- The [[Registry]] form is a Modal, not a Drawer, because the prototype uses a modal there (ADR 0005 in
  [[ADR Index]], Q4 in [[Open Questions]]).
- Tested in `src/shared/ui/primitives.test.tsx` («a labelled dialog that closes from its close button»).

## Where used
[[Orchards and Land]] (`ParcelWizard`), [[Plantings and Seasons]] (`PlantingDrawer`), [[Field Work]] (`PlanDrawer`).

Source: `src/shared/ui/Drawer.tsx`, `src/features/land/components/ParcelWizard.tsx`,
`src/features/plantings/components/PlantingDrawer.tsx`, `src/features/field-work/components/PlanDrawer.tsx`.

## Changes 2026-11-05 (A3-PD)
- Overlay `--color-overlay-drawer` rgba(15,23,42,.38) like the one prototype drawer shell (P:4977); was .45.
- Close icon #64748b (P:4984); was #475569.
- `onEscapeKeyDown`: an Escape whose target is an open combobox (`[role=combobox][aria-expanded=true]`) does not close
  the drawer; Radix hears Escape in the capture phase, before the field (owner OQ-32 a). `closeOnEscape` was removed
  (`0561214f`): the kvartal wizard now follows the close rule (`dirty` / `busy`, [[UI Patterns]] «Dialog close rule», Q717 a).
- The prototype adds 4px under each drawer body row block from 960px (`.agri-drawer-body > * > div`, P:55); only the
  planting drawer form applies it so far (`lg:*:mb-1`); other drawers not re-measured.
