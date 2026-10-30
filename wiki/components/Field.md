---
type: component
updated: 2026-10-28
tags: [component, form]
---
# Field

`src/shared/ui/Field.tsx`, exported from `@/shared/ui` with type `FieldControlProps`. Label + control + hint + error
for every form input, with the ids wired for screen readers. The control is a **render prop**: Field creates the id
and hands it, plus the aria attributes and the size, to the child. Catalog: [[Shared UI Catalog]]. Back to [[index]].

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `label` | `string` | - | visible label, `htmlFor` = generated id |
| `required` | `boolean` | `false` | red « *» with title `common.form.requiredMark`; sets `aria-required` |
| `showOptional` | `boolean` | `false` | grey `common.form.optional` («istəyə bağlı», optional) when not required (registry forms) |
| `labelHint` | `string` | - | grey suffix inside the label: « — cərgə 1 haradan sayılır» (land wizard) |
| `labelNote` | `string` | - | grey suffix without the dash: «Tərəf (istəyə görə)» (finance kassa drawer, 17f) |
| `hint` | `string` | - | 11px grey line under the control, linked by `aria-describedby` |
| `error` | `string \| undefined` | - | red 12px text under the control, `role="alert"`, sets `aria-invalid` |
| `size` | `'default' \| 'large' \| 'compact'` | `'default'` | label size and control size (below) |
| `children` | `(control: FieldControlProps) => ReactNode` | - | renders the control |

`FieldControlProps` = `{ id, 'aria-invalid', 'aria-describedby', 'aria-required', controlSize? }`. `controlSize` is set
only for `large` / `compact` and is read by the [[Form Controls]] (`Input`, `Select`, `Textarea`).

## Sizes

| size | Label | Control | Used in |
|---|---|---|---|
| `default` | 12.5px (`text-compact`), mb 6px | 44px floor, 13.5px text, 10px radius | modals: party form, cancel, loss, replant, reopen season |
| `large` | 13px (`text-body`), mb 7px | 14px text, 9px radius, no desktop floor (~40px; 44px on touch) | login, forgot password, land wizard (`StepPlace`, `TenureFields`, `StepMaterial`) |
| `compact` | 12px (`text-label`) | 13.5px text, 9px radius, padding 9px 11px (~36px; 44px on touch) | planting drawer, plan drawer, complete modal |

Prototype refs: large L106 / L5287, compact P:4916. A caller's own `className` on the control still merges on top.

## Usage

```tsx
const fieldError = useFieldError();
<Field label={t('registry.form.name')} required error={fieldError(errors.name)}>
  {(control) => <Input {...control} {...form.register('name')} maxLength={NAME_MAX} />}
</Field>
```

## Gotchas
- Spread `{...control}` **before** `{...form.register(...)}` (every form does it this way).
- Pass errors through `useFieldError()` ([[useFieldError]]): Zod messages are i18n keys, server messages are text.
- [[Checkbox]] and [[Switch]] carry their own label; do not wrap them in Field.
- Errors come from Zod (shape) or a backend 422 mapped onto the field ([[Code Conventions]] section 4).

## Where used
[[Auth and Shell]] (`LoginForm`, `ForgotPasswordFlow`), [[Registry]] (`PartyFormDialog`), [[Orchards and Land]]
(wizard steps `StepPlace`, `StepRows`, `StepSections`, `StepMaterial`, `TenureFields`), [[Plantings and Seasons]]
(`PlantingDrawer`, `LossDialog`, `ReplantDialog`, `ReopenSeasonDialog`), [[Field Work]] (`PlanDrawer`,
`CompleteDialog`, `CancelDialog`). See [[Visual Parity]].

Source: `src/shared/ui/Field.tsx`, `src/shared/ui/controlClasses.ts`,
`src/features/registry/components/PartyFormDialog.tsx`.
