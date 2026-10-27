import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';

export type FieldControlProps = {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
  'aria-required': boolean;
  className?: string;
};

// Login and drawer controls (prototype L106, L5287): 14px text, 9px radius and no 44px floor on desktop (40px).
const LARGE_CONTROL = 'min-h-0 rounded-control text-input pointer-coarse:min-h-11';

type FieldProps = {
  label: string;
  required?: boolean;
  /** Show the grey "(optional)" marker next to optional fields (registry forms do, PATTERNS.md 2.1). */
  showOptional?: boolean;
  hint?: string;
  error?: string | undefined;
  /**
   * large: login screen and drawer forms (prototype L106, L5287) - 13px labels and larger controls; default: modals
   * (12.5px labels, 44px controls).
   */
  size?: 'default' | 'large';
  /** Grey suffix inside the label, e.g. «— cərgə 1 haradan sayılır» (prototype kvartal wizard). */
  labelHint?: string;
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
  labelHint,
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
          size === 'large' ? 'mb-[7px] text-body' : 'mb-1.5 text-compact',
        )}
      >
        {label}
        {required && (
          <span className="text-danger" title={t('common.form.requiredMark')}>
            {' *'}
          </span>
        )}
        {labelHint && <span className="font-medium text-subtle"> — {labelHint}</span>}
        {!required && showOptional && (
          <span className="font-medium text-subtle"> {t('common.form.optional')}</span>
        )}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy,
        'aria-required': required,
        ...(size === 'large' ? { className: LARGE_CONTROL } : {}),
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
