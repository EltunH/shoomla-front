---
type: component
updated: 2026-10-28
tags: [component, form]
---
# Form Controls

`Input`, `Select`, `Textarea` (`src/shared/ui/Input.tsx`, `Select.tsx`, `Textarea.tsx`) share one class string from
`src/shared/ui/controlClasses.ts`. Always rendered inside [[Field]], which gives them id, aria attributes and size.
Other inputs: [[Checkbox]], [[Switch]], [[SearchInput]]. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props
Each takes the native element props plus `ControlSize` = `{ controlSize?: 'large' | 'compact' | undefined }`.
`className` merges last via `cn`. `Textarea` defaults `rows = 3` and adds `resize-y leading-normal`. `Select` is a
**native** `<select>` (the prototype uses native selects, PATTERNS.md 2.3); options are plain `<option>` children.

## Shared look (`controlClasses`)
`min-h-11 w-full rounded-input border border-border bg-surface px-[13px] py-[11px] text-control text-ink`,
placeholder `text-subtle`, focus `border-brand-400`, disabled `bg-canvas text-muted`, invalid
(`aria-invalid`) `border-danger-input bg-danger-tint`, 16px font on coarse pointers (prevents iOS zoom).

| Size | Change | Set by |
|---|---|---|
| default | 44px floor, 13.5px, 10px radius | `<Field>` default (modals) |
| `large` | no desktop floor (~40px), 14px (`text-input`), 9px radius; 44px on touch | `<Field size="large">` (login, land wizard) |
| `compact` | no desktop floor (~36px), 9px radius, padding 9px 11px; 44px on touch | `<Field size="compact">` (planting / plan drawers, complete modal) |

`Select` drops the 44px desktop floor at **every** size (`min-h-0 pointer-coarse:min-h-11`; prototype modal select
is 41px).

## Usage

```tsx
<Field label={t('registry.form.legalForm')} showOptional>
  {(control) => (
    <Select {...control} {...form.register('legalForm')}>
      <option value="">{t('registry.legalForm.none')}</option>
      <option value="INDIVIDUAL">{t('registry.legalForm.INDIVIDUAL')}</option>
    </Select>
  )}
</Field>
<Input {...control} {...form.register('phone')} type="tel" inputMode="tel" maxLength={PHONE_MAX} />
<Textarea {...control} {...form.register('note')} placeholder={t('registry.form.notePlaceholder')} />
```

Numeric fields are text inputs holding the typed string, usually with `inputMode="decimal"` (12 uses in features);
conversion to the API's integer scale happens on submit (`toScaled`, see [[Format Helpers]]).

## Gotchas
- `controlClasses.ts` is a separate file so the component files only export components (fast refresh lint rule).
- Some inputs are used without a Field: `AttendanceDialog` grid cells pass `aria-label` themselves;
  `CloseSeasonDialog` wraps the Input in its own `<label>` and sets `aria-invalid` by hand. Either way the input
  must stay labelled.

## Where used
Input: [[Auth and Shell]], [[Registry]], [[Orchards and Land]], [[Plantings and Seasons]], [[Field Work]]. Select:
same minus auth (plus `RegistrySectionSelect`). Textarea: [[Registry]], [[Orchards and Land]] (`StepMaterial`,
`ArchiveParcelDialog`), [[Plantings and Seasons]] (`CloseSeasonDialog`, `ReopenSeasonDialog`).

Source: `src/shared/ui/Input.tsx`, `Select.tsx`, `Textarea.tsx`, `controlClasses.ts`,
`src/features/registry/components/PartyFormDialog.tsx`.
