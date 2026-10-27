import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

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
  /** auth: the login screen's larger 13px label (prototype L106); default: in-app forms (12.5px). */
  size?: 'default' | 'auth';
  children: (control: FieldControlProps) => ReactNode;
};

/** Label + control + hint + error, with ids wired for screen readers. */
export function Field({
  label,
  required = false,
  showOptional = false,
  hint,
  error,
  size = 'default',
  children,
}: FieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label
        htmlFor={id}
        className={cn(
          'block font-semibold text-ink-2',
          size === 'auth' ? 'mb-[7px] text-body' : 'mb-1.5 text-compact',
        )}
      >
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
        <p id={errorId} role="alert" className="mt-1.5 text-label text-danger-strong">
          {error}
        </p>
      )}
    </div>
  );
}
