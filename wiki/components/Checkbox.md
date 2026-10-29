---
type: component
updated: 2026-10-28
tags: [component, form]
---
# Checkbox

`src/shared/ui/Checkbox.tsx`. Native checkbox inside its own `<label>`: `inline-flex cursor-pointer items-center gap-2
text-body text-ink-2`; the box is `size-4 accent-brand-600`. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props
`Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode }`. Every other prop (including `react-hook-form`
`register` output) goes to the `<input>`; `className` goes to the label.

## Usage

```tsx
<Checkbox label={t('land.wizard.hasSections', { term: level3 })} {...form.register('hasSections')} />
```

## Gotchas
- Do not wrap in [[Field]]; the label is built in.
- Many field-work and plantings checkboxes are hand-made (styled prototype tiles, e.g. the fertigation box with
  `bg-info-wash`); reuse this component for a plain checkbox.
- Pointer cursor comes from the global base rule (`label:has(> input[type='checkbox'])`).

## Where used
[[Orchards and Land]] (`StepSections`).

Source: `src/shared/ui/Checkbox.tsx`, `src/features/land/components/wizard/StepSections.tsx`, `src/app/styles.css`.
