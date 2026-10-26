import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export type FieldControlProps = {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
  'aria-required': boolean;
};

type FieldProps = {
  label: string;
  required?: boolean;
  /** Show the grey "(optional)" marker next to optional fields (registry forms do, PATTERNS.md 2.1). */
  showOptional?: boolean;
  hint?: string;
  error?: string | undefined;
  children: (control: FieldControlProps) => ReactNode;
};

/** Label + control + hint + error, with ids wired for screen readers. */
export function Field({
  label,
  required = false,
  showOptional = false,
  hint,
  error,
  children,
}: FieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-label font-semibold text-ink-2">
        {label}
        {required && (
          <span className="text-danger" title={t('common.form.requiredMark')}>
            {' *'}
          </span>
        )}
        {!required && showOptional && (
          <span className="font-medium text-subtle"> {t('common.form.optional')}</span>
        )}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy,
        'aria-required': required,
      })}
      {hint && (
        <p id={hintId} className="mt-[5px] text-[11px] leading-normal text-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-badge font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
