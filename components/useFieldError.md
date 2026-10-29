---
type: component
updated: 2026-10-28
tags: [component, hook, form, i18n]
---
# useFieldError

`src/shared/i18n/useFieldError.ts`, exported from `@/shared/i18n` together with `VALIDATION_KEYS`,
`isValidationKey`, `ValidationKey`. Turns a react-hook-form error into the text [[Field]] shows. Catalog:
[[Shared UI Catalog]]. Back to [[index]].

## API
`useFieldError(): (error: FieldError | undefined) => string | undefined`. If `error.message` is one of the
`VALIDATION_KEYS` values it is translated with `t()`; any other message (already translated, or a backend message
set with `setError`) passes through unchanged; no error -> `undefined`.

## Why
Zod schemas carry i18n **keys** as messages so they stay language-independent:

```ts
// schemas.ts
name: z.string().trim().min(NAME_MIN, { error: VALIDATION_KEYS.nameTooShort }),
// component
const fieldError = useFieldError();
<Field label={t('registry.form.name')} required error={fieldError(errors.name)}>...</Field>
```

`VALIDATION_KEYS` (`src/shared/i18n/validation.ts`, `as const satisfies Record<string, ParseKeys>`): `required`,
`nameTooShort`, `email`, `phone`, `positiveNumber`, `nonNegativeNumber`, `positiveWhole`, `startPoint`, `dateOrder`,
`rangeOrder`, `nonNegativeWhole`, `reasonTooShort`, `rowSpan` -> `validation.<name>`. A new generic message: add it
here and to both locale files. Feature-specific messages set in code are passed as translated text
(`form.setError(name, { message: t('fieldWork.piece.rowsInvalid') })`).

## Where used
Every form: [[Auth and Shell]], [[Registry]], [[Orchards and Land]], [[Plantings and Seasons]], [[Field Work]].

Source: `src/shared/i18n/useFieldError.ts`, `src/shared/i18n/validation.ts`, `src/shared/i18n/index.ts`.
